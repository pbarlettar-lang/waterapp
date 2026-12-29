/**
 * Water App – ¿Ya llegó? Aviso si alguien zarpa y no confirma su llegada.
 *
 * Corre en el servidor cada 5 minutos (revisarLlegadas), así funciona aunque el celular esté apagado o sin señal:
 *   1. A la hora prevista le pregunta a la persona si ya llegó.
 *   2. A los 30 minutos le pregunta otra vez (si no tiene notificaciones, por correo).
 *   3. A los 60 minutos les avisa a sus contactos de emergencia y a las personas que eligió para ese viaje.
 *   4. Si después responde (llegó, se demora más o cierra el viaje), les avisa a los mismos.
 * El aviso dice que "no ha confirmado", nunca que hay una emergencia. A Guardacostas no le llega nada automático.
 *
 * Pedir ayuda a todos: solo después del paso 3, un contacto de emergencia puede mandar una notificación a todos los
 * usuarios desde el enlace personal de su aviso. Necesita ese enlace, los 4 últimos números de su propio celular y
 * confirmar que ya llamó. Una vez por viaje, y solo si la persona lo aceptó al zarpar.
 *
 * INSTALAR: ejecutar una vez crearRevisionLlegadas desde el editor. Mientras no corra, la app no promete el aviso.
 * TIEMPOS: propiedades del script LLEGADA_RECUERDA_MIN (30) y LLEGADA_ALERTA_MIN (60). Los viajes ya empezados conservan los suyos.
 * Estos correos no entran en el tope de 30 al día de los de "zarpó". Si Resend no tiene cupo, salen por Gmail, y si nada sale se reintenta.
 *
 * API (lista "permitidas" de WhatsApp.gs): appViajeDemora (con sesión), appAyudaParar (administradores), appAyudaPedir y appAyudaVer (públicas, con clave).
 *
 * En los datos del viaje (d): lleg = { rec, ale: minutos, com: aceptó pedir ayuda a todos, p1, p2: cuándo se preguntó, alerta: cuándo se avisó,
 * toma, n: intento en curso, fin, ok: a quién le llegó ("correo|x" o "app|WA-1"), no: a quién no se pudo, ll: enlaces personales };
 * cierre = { tipo, falta: a quién falta decirle que respondió }; ay = { pub, t, por, ok, fin }: ayuda pedida a todos.
 */
const LLEGADAS_COLS = ['Fecha', 'Código', 'Tipo', 'Para', 'Canal', 'Resultado'];
const LLEG_TOMA = 9 * 6e4, LLEG_INTENTOS = 12, LLEG_MAX = 7 * 864e5;

/* ---------- Tiempos y activador ---------- */
function llegadaTiempos_() {
  const p = PropertiesService.getScriptProperties(), n = (k, def) => { const v = Number(p.getProperty(k)); return v >= 5 && v <= 1440 ? Math.round(v) : def; };
  const rec = n('LLEGADA_RECUERDA_MIN', 30); return { rec: rec, ale: Math.max(rec + 5, n('LLEGADA_ALERTA_MIN', 60)) };
}
/** Tiempos si la revisión está corriendo; null si no (la app no promete lo que no se va a cumplir). */
function llegadaConfig_() {
  return Date.now() - Number(PropertiesService.getScriptProperties().getProperty('LLEGADA_VIVE') || 0) < 30 * 6e4 ? llegadaTiempos_() : null;
}
/** Ejecutar UNA vez desde el editor. */
function crearRevisionLlegadas() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'revisarLlegadas').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('revisarLlegadas').timeBased().everyMinutes(5).create();
  revisarLlegadas();
}

/** Hasta cuándo hay que mantener vivo el viaje para alcanzar a avisar (0 si no se vigila). */
function llegadaHasta_(datos) { try { const d = JSON.parse(datos); return d.lleg && d.llega ? d.llega + d.lleg.ale * 6e4 : 0; } catch (e) { return 0; } }

/* ---------- Revisión cada 5 minutos ---------- */
function revisarLlegadas() {
  const t0 = Date.now(), sh = viajesHoja_(), n = sh.getLastRow(), tareas = [];
  if (n > 1) sh.getRange(2, 1, n - 1, 6).getValues().forEach(r => {
    let d; try { d = JSON.parse(r[5]); } catch (e) { return; }
    const c = String(r[0]);
    if (d.cierre && d.cierre.falta.length) tareas.push(() => llegadaCierre_(c));
    if (r[3] !== 'activo') return;
    if (d.ay && !d.ay.ok && !d.ay.fin) tareas.push(() => ayudaEnviar_(c));
    if (d.lleg && d.llega && !d.lleg.fin && !d.sos && t0 >= d.llega) tareas.push(() => llegadaPaso_(c));
  });
  for (const f of tareas) { if (Date.now() - t0 > 4 * 6e4) break; try { f(); } catch (e) { console.error('llegada: ' + e); } }   // lo que falte, en la próxima
  PropertiesService.getScriptProperties().setProperty('LLEGADA_VIVE', String(Date.now()));
}

/** Lee un viaje, lo cambia con el lock tomado y lo guarda. fn(d, fila) devuelve lo que se necesite; null = no guardar. */
function llegadaCambia_(clave, fn) {
  return viajeConLock_(() => {
    const sh = viajesHoja_(), f = viajeFila_(sh, clave); if (!f) return null;
    const d = JSON.parse(f.r[5]), x = fn(d, f.r); if (x == null) return null;
    sh.getRange(f.fila, 6).setValues([[JSON.stringify(d)]]); CacheService.getScriptCache().remove('vj_' + clave); return x;
  });
}

/** Un paso de un viaje atrasado: preguntar, volver a preguntar o avisar. */
function llegadaPaso_(clave) {
  const x = llegadaCambia_(clave, (d, r) => {
    const L = d.lleg, ahora = Date.now(); if (r[3] !== 'activo' || !L || L.fin || d.sos) return null;
    const min = (ahora - d.llega) / 6e4; let paso = '';
    if (min >= L.ale) {
      if (L.toma && ahora - L.toma < LLEG_TOMA) return null;   // otra ejecución lo está enviando
      L.toma = ahora; L.n = (L.n || 0) + 1; L.alerta = L.alerta || ahora; L.ok = L.ok || []; L.no = L.no || []; paso = 'alerta';
    } else if (min >= L.rec) { if (L.p2) return null; L.p2 = ahora; paso = 'p2'; }
    else if (min >= 0) { if (L.p1) return null; L.p1 = ahora; paso = 'p1'; }
    else return null;
    return { paso: paso, d: d, codigo: String(r[1]), inicio: Number(r[2]), pts: String(r[6] || '[]') };
  });
  if (!x) return;
  const f = filas_().find(a => String(a[2]) === x.codigo); if (!f) return;
  const pts = JSON.parse(x.pts), s = { d: x.d, clave: clave, codigo: x.codigo, nombre: nombreFila_(f), cel: String(f[5]).replace(/\D/g, ''), correo: norm_(f[6]), inicio: x.inicio, ult: pts[pts.length - 1] || null };
  if (x.paso !== 'alerta') return llegadaPreguntar_(s, x.paso);
  llegadaAvisar_(s);
}

function llegadaPreguntar_(s, paso) {
  const destinos = llegadaDestinos_(s), hora = llegHora_(s.d.llega + s.d.lleg.ale * 6e4), log = [];
  let ok = false;
  try {
    const r = enviarAviso_({ codigo: s.codigo, nombre: 'Trayecto' }, ('¿Ya llegaste a ' + s.d.destino.n).slice(0, 58) + '?', destinos.length ? 'Toca para responder. Si no respondes antes de las ' + hora + ', les avisamos a tus contactos.' : 'Toca para responder.', '/app/#/viaje', false, s.codigo, true);
    ok = !!(r.ok && r.enviados); log.push([paso, s.codigo, 'App', ok ? 'Enviado' : 'No llegó']);
  } catch (e) { console.error(e); }
  // segunda pregunta sin notificaciones: por correo, para no asustar a la familia por un olvido
  if (!ok && paso === 'p2' && destinos.length && correoOk_(s.correo)) { const r = enviarCorreosSOS_([s.correo], mensajeLlegada_('pregunta', s), s.correo, 'Water App')[0]; log.push([paso, s.correo, 'Correo', r.ok ? 'Enviado (' + r.via + ')' : 'Falló: ' + r.error]); }
  llegadaLog_(s.codigo, log);
}

/** A quién se le avisa: contactos de emergencia (correo, y notificación si tienen la app) y personas elegidas (notificación; si no les llega, correo). */
function llegadaDestinos_(s) {
  const todos = filas_(), out = [], pon = x => { if (!out.some(y => y.id === x.id)) out.push(x); };
  const cs = contactosSOS_(s.codigo).filter(c => c.correo !== s.correo);
  cs.forEach(c => { if (c.correo) pon({ id: 'correo|' + c.correo, c: c }); });
  cs.forEach(c => { const a = todos.find(f => (c.correo && norm_(f[6]) === c.correo) || (c.cel && dig_(f[5]) === dig_(c.cel))); if (a && String(a[2]) !== s.codigo) pon({ id: 'app|' + a[2], c: c }); });
  (s.d.con || []).forEach(cod => { const a = todos.find(f => String(f[2]) === cod); if (a) { const m = norm_(a[6]); pon({ id: 'app|' + cod, respaldo: correoOk_(m) && !out.some(y => y.id === 'correo|' + m) ? m : '' }); } });
  return out;
}

function llegadaAvisar_(s) {
  const ciclo = s.d.lleg.alerta, destinos = llegadaDestinos_(s), log = [];
  const vigente = (d, r) => r[3] === 'activo' && d.lleg && d.lleg.alerta === ciclo;
  // cada contacto de emergencia recibe un enlace propio: es lo que le permite pedir ayuda a todos
  if (s.d.lleg.com) {
    const L = llegadaCambia_(s.clave, (d, r) => {
      if (!vigente(d, r)) return null; const ll = d.lleg.ll = d.lleg.ll || {};
      destinos.forEach(x => { if (x.c && !Object.keys(ll).some(k => ll[k].cel === dig_(x.c.cel))) ll[Utilities.getUuid().replace(/-/g, '').toLowerCase()] = { n: x.c.nombre, cel: dig_(x.c.cel) }; });
      return d.lleg;
    });
    if (!L) return; s.d.lleg = L;
  }
  const llave = c => c && s.d.lleg.ll ? Object.keys(s.d.lleg.ll).find(k => s.d.lleg.ll[k].cel === dig_(c.cel)) || '' : '';
  const correo = (para, ll) => { const r = enviarCorreosSOS_([para], mensajeLlegada_('tarde', s, ll), s.correo, 'Water App')[0]; log.push(['alerta', para, 'Correo', r.ok ? 'Enviado (' + r.via + ')' : 'Falló: ' + r.error]); return r.ok; };
  let falto = false;
  for (const x of destinos) {
    if (s.d.lleg.ok.concat(s.d.lleg.no).indexOf(x.id) >= 0) continue;
    const f = viajeFila_(viajesHoja_(), s.clave); if (!f || !vigente(JSON.parse(f.r[5]), f.r)) break;   // respondió mientras se enviaba
    const v = x.id.split('|')[1], ll = llave(x.c); let id = '', no = '';
    if (x.id.indexOf('correo|') === 0) { if (correo(v, ll)) id = x.id; }
    else {
      let ok = false; const m = mensajeLlegada_('tarde', s, ll);
      try { const r = enviarAviso_({ codigo: v, nombre: 'Trayecto' }, m.titulo, m.corto, m.ruta, false, v, true); ok = !!(r.ok && r.enviados); } catch (e) { console.error(e); }
      log.push(['alerta', v, 'App', ok ? 'Enviado' : 'No llegó']);
      if (ok) id = x.id; else if (!x.respaldo) no = x.id; else if (correo(x.respaldo, '')) { id = 'correo|' + x.respaldo; no = x.id; }
    }
    if (!id && !no) { falto = true; continue; }
    llegadaCambia_(s.clave, (d, r) => {
      if (vigente(d, r)) { if (id) d.lleg.ok.push(id); if (no) d.lleg.no.push(no); return true; }
      if (!id) return null;   // respondió justo ahora: a esta persona también hay que decirle que está bien
      d.cierre = d.cierre || { tipo: r[3] === 'activo' ? 'demora' : r[3] === 'llegó' ? 'llego' : 'cerro', falta: [], llega: d.llega }; d.cierre.falta.push(id); return true;
    });
  }
  llegadaLog_(s.codigo, log);
  const fin = llegadaCambia_(s.clave, (d, r) => { if (!vigente(d, r) || (falto && d.lleg.n < LLEG_INTENTOS)) return null; d.lleg.fin = true; return { ok: d.lleg.ok.length }; });
  if (fin && !fin.ok && destinos.length) pushAdmins_('No pudimos avisar', s.nombre + ' no ha confirmado su llegada a ' + s.d.destino.n + ' y a sus contactos no les llegó el aviso.', '/app/viaje.html#' + s.clave);
}

/* ---------- La persona respondió ---------- */
/** Deja anotado a quién hay que decirle que ya respondió. Se llama con el lock tomado. */
function llegadaRespondio_(d, tipo, llega) {
  const L = d.lleg || {}, a = ((d.cierre || {}).falta || []).concat(L.alerta ? L.ok || [] : []);
  if (tipo === 'salvo') a.length = 0;   // cerró un SOS: a ellos ya les avisa ContactosSOS.gs
  if (d.ay && !d.ay.fin) { d.ay.fin = Date.now(); if (d.ay.ok) a.push('todos|'); }
  if (a.length) d.cierre = { tipo: tipo, falta: a.filter((x, i) => a.indexOf(x) === i), llega: llega || null }; else delete d.cierre;
}
/** Empieza a contar otra vez con una hora de llegada nueva. */
function llegadaReinicia_(d, llega, tipo) { llegadaRespondio_(d, tipo, llega); d.llega = llega; const L = d.lleg; d.lleg = { rec: L.rec, ale: L.ale, com: L.com }; }

/** Avisa que la persona respondió a quienes se les había avisado. Si algo falla, la revisión lo reintenta. */
function llegadaCierre_(clave) {
  const x = llegadaCambia_(clave, (d, r) => {
    const c = d.cierre, ahora = Date.now(); if (!c || !c.falta.length || (c.toma && ahora - c.toma < LLEG_TOMA)) return null;
    c.toma = ahora; c.n = (c.n || 0) + 1; return { c: c, d: d, codigo: String(r[1]) };
  });
  if (!x) return;
  const f = filas_().find(a => String(a[2]) === x.codigo), log = [];
  const s = { d: x.d, clave: clave, codigo: x.codigo, nombre: f ? nombreFila_(f) : x.d.nombre, cel: f ? String(f[5]).replace(/\D/g, '') : '', correo: f ? norm_(f[6]) : ADMIN_CORREO, llega: x.c.llega };
  const m = mensajeLlegada_(x.c.tipo, s), hechos = [];
  x.c.falta.forEach(id => {
    const v = id.split('|')[1]; let ok = false;
    try {
      if (id.indexOf('correo|') === 0) ok = enviarCorreosSOS_([v], m, s.correo, 'Water App')[0].ok;
      else if (id === 'todos|') ok = enviarAviso_({ codigo: '', nombre: 'Water App' }, m.titulo, 'Ya respondió en la app. Gracias a todos por estar pendientes.', '/app/', false, '').ok;
      else { enviarAviso_({ codigo: v, nombre: 'Trayecto' }, m.titulo, m.corto, '/app/', false, v); ok = true; }
    } catch (e) { console.error(e); }
    log.push([x.c.tipo, v || 'Todos', id.split('|')[0], ok ? 'Enviado' : 'Falló']); if (ok) hechos.push(id);
  });
  llegadaCambia_(clave, d => { const c = d.cierre; if (!c) return null; c.falta = c.n >= LLEG_INTENTOS ? [] : c.falta.filter(i => hechos.indexOf(i) < 0); c.toma = 0; if (!c.falta.length) delete d.cierre; return true; });
  llegadaLog_(s.codigo, log);
}

/** "Me demoro más": nueva hora de llegada, en minutos desde ahora. */
function appViajeDemora(token, clave, minutos) {
  return conSesion_(token, u => {
    const min = viajeNum_(minutos, 1440); if (!viajeClaveOk_(clave) || !(min >= 1)) return { ok: false, error: 'Elige cuánto más te demoras.' };
    const r = llegadaCambia_(clave, (d, f) => {
      if (String(f[1]) !== String(u.codigo)) return null;
      if (f[3] !== 'activo') { if (f[3] !== 'venció' || !d.lleg) return null; llegadaRespondio_(d, 'cerro'); delete d.lleg; return { activo: false }; }
      const llega = Math.min(Date.now() + min * 6e4, Number(f[2]) + LLEG_MAX);
      if (d.lleg) llegadaReinicia_(d, llega, 'demora'); else d.llega = llega;
      return { activo: true, llega: llega };
    });
    if (!r) return { ok: true, activo: false };
    try { llegadaCierre_(clave); } catch (e) { console.error(e); }
    return Object.assign({ ok: true }, r);
  });
}

/* ---------- Pedir ayuda a todos los usuarios ---------- */
/** La llama un contacto de emergencia desde su enlace personal. d = { cel4, llame, guarda }. */
function appAyudaPedir(clave, llave, d) {
  d = d || {}; if (!viajeClaveOk_(clave) || !viajeClaveOk_(llave)) return { ok: false, error: 'Este enlace no sirve para pedir ayuda. Usa el del aviso que te llegó.' };
  if (!d.llame || !d.guarda) return { ok: false, error: 'Primero llama a la persona y al 146.' };
  const cache = CacheService.getScriptCache(), k = 'ayuda_' + llave, n = Number(cache.get(k) || 0);
  if (n >= 5) return { ok: false, error: 'Demasiados intentos. Llama al 146.' };
  let error = '';
  const x = llegadaCambia_(clave, (v, r) => {
    const L = v.lleg, c = L && L.ll && L.ll[llave];
    if (!c || !L.com) { error = 'Este enlace no sirve para pedir ayuda. Usa el del último aviso que te llegó.'; return null; }
    if (r[3] !== 'activo' || !L.alerta) { error = 'Ya respondió en la app. No hace falta pedir ayuda.'; return null; }
    if (String(d.cel4 || '').replace(/\D/g, '') !== c.cel.slice(-4)) { cache.put(k, String(n + 1), 3600); error = 'Esos no son los últimos 4 números de tu celular registrado.'; return null; }
    if (v.ay) { error = 'Ya se pidió ayuda en este viaje.'; return null; }
    v.ay = { pub: Utilities.getUuid().replace(/-/g, '').toLowerCase(), t: Date.now(), por: c.n }; return v.ay;
  });
  if (!x) return { ok: false, error: error || 'No encontramos ese trayecto.' };
  const e = ayudaEnviar_(clave);
  return { ok: true, enviados: e && e.enviados || 0 };
}
function ayudaEnviar_(clave) {
  let ini = false;
  const x = llegadaCambia_(clave, (d, r) => { const a = d.ay, ahora = Date.now(); if (r[3] !== 'activo' || !a || a.fin || a.ok || (a.toma && ahora - a.toma < LLEG_TOMA) || a.n >= 3) return null; ini = !a.n; a.toma = ahora; a.n = (a.n || 0) + 1; return { d: d, codigo: String(r[1]), pts: String(r[6] || '[]') }; });
  if (!x) return null;
  const f = filas_().find(a => String(a[2]) === x.codigo), nombre = f ? nombreFila_(f) : x.d.nombre, p = JSON.parse(x.pts).pop(), url = '/app/viaje.html#ayuda-' + x.d.ay.pub;
  if (ini) {
    pushAdmins_('Pidieron ayuda a todos', x.d.ay.por + ' pidió ayuda para encontrar a ' + nombre + '. Toca para verlo o cerrarlo.', url);
    avisar_('Pidieron ayuda a todos los usuarios: ' + nombre, x.d.ay.por + ' (contacto de emergencia) pidió ayuda porque ' + nombre + ' no ha confirmado su llegada a ' + x.d.destino.n + '.\nVer o cerrar el aviso: https://www.waterpro.com.co' + url);
  }
  let r = { ok: false }; try { r = enviarAviso_({ codigo: '', nombre: 'Water App' }, ('🆘 ¿Has visto a ' + nombre).slice(0, 58) + '?', ('No ha confirmado su llegada a ' + String(x.d.destino.n).slice(0, 60) + '.' + (p ? ' Última posición: ' + llegHace_(p[2]) + '.' : '') + ' Si navegas cerca, toca para ver cómo ayudar.').slice(0, 200), url, false, '', true); } catch (e) { console.error(e); }
  if (r.ok) llegadaCambia_(clave, d => { if (!d.ay) return null; d.ay.ok = true; if (d.ay.fin) d.cierre = d.cierre || { tipo: 'cerro', falta: ['todos|'] }; return true; });
  llegadaLog_(x.codigo, [['ayuda', 'Todos', 'App', r.ok ? 'Enviado a ' + r.enviados : 'Falló: ' + (r.error || '')]]);
  return r;
}
/** Pública: lo que ve quien toca el aviso de ayuda. Solo la última posición, nunca el recorrido ni el enlace del viaje. */
function appAyudaVer(pub) {
  if (!viajeClaveOk_(pub)) return { ok: false };
  const cache = CacheService.getScriptCache(), k = 'ay_' + pub, c = cache.get(k), ahora = Date.now(); if (c) return Object.assign(JSON.parse(c), { ahora: ahora });
  const sh = viajesHoja_(), n = sh.getLastRow(); if (n < 2) return { ok: false };
  let d; const r = sh.getRange(2, 1, n - 1, VIAJES_COLS.length).getValues().find(x => { if (String(x[5]).indexOf(pub) < 0) return false; d = JSON.parse(x[5]); return d.ay && d.ay.pub === pub; });
  if (!r) return { ok: false };
  const activa = r[3] === 'activo' && !d.ay.fin, f = filas_().find(a => String(a[2]) === String(r[1])), nombre = f ? nombreFila_(f) : d.nombre, p = activa ? JSON.parse(r[6] || '[]').pop() : null;
  const v = activa ? { ok: true, activa: true, nombre: nombre, bote: d.bote, destino: d.destino, llega: d.llega, ult: p ? [p[0], p[1], p[2]] : null } : { ok: true, activa: false, nombre: nombre, bien: !d.ay.parada && r[3] !== 'venció' };
  cache.put(k, JSON.stringify(v), 45); v.ahora = ahora; return v;
}
/** Administrador: cierra un aviso de ayuda y se lo dice a todos. */
function appAyudaParar(token, pub) {
  return conSesion_(token, u => {
    if (!esAdmin_(u) || !viajeClaveOk_(pub)) return { ok: false, error: 'Solo un administrador puede cerrar el aviso.' };
    const sh = viajesHoja_(), n = sh.getLastRow(), i = n < 2 ? -1 : sh.getRange(2, 6, n - 1, 1).getValues().findIndex(r => String(r[0]).indexOf(pub) >= 0); if (i < 0) return { ok: false, error: 'No encontramos ese aviso.' };
    const x = llegadaCambia_(String(sh.getRange(i + 2, 1, 1, 1).getValues()[0][0]), d => { if (!d.ay || d.ay.pub !== pub || d.ay.fin) return null; d.ay.fin = Date.now(); d.ay.parada = true; return { nombre: d.nombre, ok: d.ay.ok }; });
    CacheService.getScriptCache().remove('ay_' + pub);
    if (x && x.ok) enviarAviso_({ codigo: '', nombre: 'Water App' }, 'Cerramos el aviso sobre ' + x.nombre, 'Su ubicación ya no está a la vista. Si sabes algo de esta persona, llama al 146.', '/app/', false, '');
    return { ok: true };
  });
}

/* ---------- Mensajes ---------- */
const llegHora_ = t => Utilities.formatDate(new Date(t), ZONA, Utilities.formatDate(new Date(t), ZONA, 'yyyyMMdd') === Utilities.formatDate(new Date(), ZONA, 'yyyyMMdd') ? 'h:mm a' : 'dd/MM, h:mm a');
const llegHace_ = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)), h = Math.floor(m / 60); return m < 60 ? 'hace ' + m + ' min' : 'hace ' + h + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); };
const llegMillas_ = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return 6880.1 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); };
function llegadaLog_(codigo, l) { if (!l.length) return; const sh = hoja_('Llegadas – Avisos', LLEGADAS_COLS); sh.getRange(sh.getLastRow() + 1, 1, l.length, LLEGADAS_COLS.length).setValues(l.map(x => [hoy_(), codigo, x[0], limpio_(x[1], 120), x[2], limpio_(x[3], 200)])); }

/** tipo: 'tarde' | 'llego' | 'demora' | 'cerro' (a los contactos) | 'pregunta' (a la persona). s = { d, clave, nombre, cel, inicio, ult, llega }. */
function mensajeLlegada_(tipo, s, llave, prueba) {
  const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const d = s.d, nombre = s.nombre || 'Un afiliado', primero = nombre.split(' ')[0], dest = (d.destino || {}).n || 'su destino', tel = s.cel ? '+' + (s.cel.length === 10 ? '57' + s.cel : s.cel) : '';
  const u = s.ult, ruta = '/app/viaje.html#' + s.clave + (llave ? '.' + llave : ''), web = 'https://www.waterpro.com.co', cerca = tipo === 'tarde' && u && llegMillas_(u[0], u[1], d.destino.lat, d.destino.lon) < 0.5;
  const M = {
    tarde: { t: '⏰ ' + nombre + ' no ha confirmado su llegada', color: '#f5c451', letra: '#24404a',
      p: [nombre + ' zarpó hacia ' + dest + (tipo === 'tarde' ? ' y esperaba llegar a las ' + llegHora_(d.llega) : '') + '. Le preguntamos en la app si ya llegó y no ha respondido.',
        cerca ? 'Su última posición está junto al destino: lo más probable es que haya llegado y se le olvidó avisar.' : 'No quiere decir que haya una emergencia. Muchas veces es falta de señal, el celular sin batería o un olvido.'],
      datos: tipo !== 'tarde' ? [] : [['Celular', tel], ['Bote', d.bote], ['Zarpó', llegHora_(s.inicio)], ['Última posición', u ? u[0].toFixed(5) + ', ' + u[1].toFixed(5) : 'Su celular no alcanzó a enviarla'], ['Recibida', u ? llegHora_(u[2]) + ' (' + llegHace_(u[2]) + ')' : '']],
      boton: ['Ver su última posición', web + ruta],
      pasos: ['Llama a ' + primero + (tel ? ' al ' + tel : '') + '. Si va con alguien más, llama también a esa persona.', 'Si no contesta, llama al sitio a donde iba y pregunta si ya llegó.', 'Si no logras saber de ' + primero + ', llama a Guardacostas al 146 (24 horas) y dales estos datos. Fuera de Colombia, llama a la línea de emergencias del lugar.'].concat(llave ? ['Si ya hiciste todo eso, desde el botón de arriba puedes pedir ayuda a todos los usuarios de Water App.'] : []),
      nota: 'Las horas son de Colombia. Este aviso es automático y Guardacostas no lo recibe. Si ' + primero + ' responde en la app, te avisamos.', corto: (tel ? 'Llámale al ' + tel + '. ' : '') + 'Puede ser solo falta de señal. Toca para ver su última posición y qué hacer.' },
    llego: { t: '✅ ' + nombre + ' ya llegó', color: '#2f7d4f', p: [nombre + ' confirmó en Water App que llegó' + (d.destino && d.destino.n ? ' a ' + dest : '') + '. Gracias por estar pendiente.'], corto: 'Confirmó que llegó a ' + dest + '.' },
    demora: { t: '✅ ' + nombre + ' respondió: se demora más', color: '#2f7d4f', p: [nombre + ' respondió en Water App: sigue en camino a ' + dest + ' y ahora espera llegar a las ' + llegHora_(s.llega || Date.now()) + ' (hora de Colombia).', 'Si a esa hora tampoco confirma, te volvemos a avisar.'], corto: 'Sigue en camino a ' + dest + '. Ahora espera llegar a las ' + llegHora_(s.llega || Date.now()) + '.' },
    cerro: { t: '✅ ' + nombre + ' respondió en la app', color: '#2f7d4f', p: [nombre + ' volvió a usar Water App y cerró su viaje, pero no marcó que llegó. Si quieres estar tranquilo, llámale' + (tel ? ' al ' + tel : '') + '.'], corto: 'Cerró su viaje, pero no marcó que llegó. Si tienes dudas, llámale.' },
    salvo: { t: '✅ ' + nombre + ' está a salvo', color: '#2f7d4f', p: [nombre + ' indicó en Water App que está a salvo.'] },
    pregunta: { t: '¿Ya llegaste a ' + dest + '?', color: '#10303d', p: ['Hola, ' + primero + '. Tu hora de llegada era ' + llegHora_(d.llega || 0) + ' y no nos has contado si llegaste.', 'Entra a la app y toca “Ya llegué” o “Me demoro más”. Si no respondes antes de las ' + llegHora_((d.llega || 0) + ((d.lleg || {}).ale || 60) * 6e4) + ' (hora de Colombia), les avisamos a tus contactos.'], boton: ['Responder en la app', web + '/app/#/viaje'] }
  }[tipo];
  const pre = prueba ? 'PRUEBA · ' : '', banda = 'ESTO ES UNA PRUEBA. Nadie está perdido. Así les llegaría el aviso a tus contactos.', datos = (M.datos || []).filter(x => x[1]);
  const pie = tipo === 'pregunta' ? 'Recibes este correo porque compartiste tu viaje en Water App.' : prueba ? 'A tus contactos no se les envió nada.' : 'Recibes este correo porque ' + nombre + ' te registró como contacto de emergencia o te eligió para este viaje en Water App. ' + (tipo === 'tarde' ? 'No lo reenvíes: el enlace es solo para ti. ' : '') + 'Si no quieres recibirlos, pídeselo o escribe a admin@waterpro.com.co.';
  const texto = (prueba ? banda + '\n\n' : '') + M.p.join('\n\n') + (datos.length ? '\n\n' + datos.map(x => x[0] + ': ' + x[1]).join('\n') : '') + (M.boton ? '\n\n' + M.boton[0] + ': ' + (prueba ? 'apagado en la prueba' : M.boton[1]) : '') + (M.pasos ? '\n\nQUÉ HACER\n' + M.pasos.map((x, i) => (i + 1) + '. ' + x).join('\n') : '') + (M.nota ? '\n\n' + M.nota : '') + '\n\n' + pie;
  const td = (x, st) => '<tr><td style="' + st + '">' + x + '</td></tr>';
  const html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + esc(pre + M.t) + '</title></head><body style="margin:0;padding:0;background:#eef3f5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f5"><tr><td align="center" style="padding:20px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#24404a">' +
    (prueba ? td(esc(banda), 'background:#10303d;padding:14px 24px;font-size:15px;line-height:1.4;font-weight:bold;color:#ffffff') : '') +
    td(esc(M.t), 'background:' + M.color + ';padding:22px 24px;font-size:22px;line-height:1.3;font-weight:bold;color:' + (M.letra || '#ffffff')) +
    td(M.p.map(esc).join('<br><br>'), 'padding:20px 24px ' + (datos.length || M.boton ? 6 : 22) + 'px;font-size:16px;line-height:1.5') +
    (datos.length ? td('<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + datos.map(x => '<tr><td style="padding:7px 10px 7px 0;font-size:14px;color:#6b7f87;vertical-align:top;border-bottom:1px solid #e6edf0">' + esc(x[0]) + '</td><td style="padding:7px 0;font-size:16px;font-weight:bold;border-bottom:1px solid #e6edf0">' + (x[0] === 'Celular' ? '<a href="tel:' + tel + '" style="color:#0b7fa5">' + tel + '</a>' : esc(x[1])) + '</td></tr>').join('') + '</table>', 'padding:10px 24px') : '') +
    (M.boton ? '<tr><td align="center" style="padding:14px 24px 20px"><a' + (prueba ? '' : ' href="' + esc(M.boton[1]) + '"') + ' style="display:block;background:#22b5e3;color:#10303d;text-decoration:none;font-weight:bold;font-size:18px;padding:15px 20px;border-radius:999px">' + esc(M.boton[0] + (prueba ? ' (apagado en la prueba)' : '')) + '</a></td></tr>' : '') +
    (M.pasos ? td('<b>Qué hacer</b><ol style="margin:6px 0 0;padding-left:22px">' + M.pasos.map(x => '<li style="margin:6px 0">' + esc(x) + '</li>').join('') + '</ol>', 'padding:0 24px 8px;font-size:16px;line-height:1.5') : '') +
    (M.nota ? td(esc(M.nota), 'padding:8px 24px 20px;font-size:14px;line-height:1.5;color:#51666e') : '') +
    td(esc(pie) + '<br>Water App by Water Pro', 'background:#f5f8f9;padding:14px 24px;font-size:12px;line-height:1.5;color:#6b7f87') + '</table></td></tr></table></body></html>';
  return { asunto: pre + M.t, titulo: (pre + M.t).slice(0, 60), corto: (M.corto || '').slice(0, 200), texto: texto, html: html, ruta: ruta };
}
