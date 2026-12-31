/**
 * Water App – Compartir el trayecto en vivo.
 *
 * Al zarpar, la persona comparte un enlace privado (/app/viaje.html#clave). Quien lo abre ve hacia dónde va,
 * por dónde ha pasado y la última posición, con hace cuánto llegó. No necesita cuenta.
 *
 * Privacidad: la clave son más de 120 bits al azar y solo la tiene quien reciba el enlace. Cuando la persona llega o deja de
 * compartir, la ruta y las posiciones se borran. Si nadie cierra el viaje, vence 24 horas después de la última
 * posición (así, si algo pasa, la última posición sigue a la vista ese tiempo) y a los 3 días como máximo.
 *
 * A quién se le avisa (d.con): personas de "Mi gente" (notificación y lo ven dentro de la app) y contactos de emergencia
 * (correo con el enlace). Si durante el trayecto se activa el SOS, ContactosSOS.gs les avisa también a las personas elegidas.
 *
 * API (lista "permitidas" de WhatsApp.gs): appViajeIniciar, appViajeAvisar, appViajePunto, appViajeTerminar (con sesión) y appViajeVer (pública).
 */
const VIAJES_COLS = ['Clave', 'Código', 'Inicio', 'Estado', 'Última posición', 'Datos', 'Puntos'];
const VIAJE_VENCE = 24 * 36e5, VIAJE_MAX = 72 * 36e5, VIAJE_PUNTOS = 900;
const viajesHoja_ = () => hoja_('Viajes en vivo', VIAJES_COLS);
const viajeNum_ = (v, max) => typeof v === 'number' && isFinite(v) && Math.abs(v) <= max ? v : null;
const viajeClaveOk_ = c => /^[0-9a-f]{32}$/.test(String(c));

/** Fila de un viaje: { fila, r } o null. */
function viajeFila_(sh, clave) {
  const n = sh.getLastRow(); if (n < 2) return null;
  const i = sh.getRange(2, 1, n - 1, 1).getValues().findIndex(r => String(r[0]) === clave);
  return i < 0 ? null : { fila: i + 2, r: sh.getRange(i + 2, 1, 1, VIAJES_COLS.length).getValues()[0] };
}
// si se vigila la llegada, no vence antes de poder avisar ni en las 24 horas siguientes
const viajeVencido_ = (r, ahora) => { if (r[3] !== 'activo') return false; const h = llegadaHasta_(r[5]); return ahora - Math.max(Number(r[4] || r[2]), h) > VIAJE_VENCE || ahora > Math.max(Number(r[2]) + VIAJE_MAX, h + VIAJE_VENCE); };
/** Cierra el viaje y borra la ruta y las posiciones. Quedan el nombre, el destino y el estado, para que el enlace diga qué pasó. */
function viajeCerrar_(sh, fila, r, estado) {
  let d = {}; try { d = JSON.parse(r[5]); } catch (e) {}
  const x = { nombre: d.nombre, destino: { n: (d.destino || {}).n } };
  // si ya se les había avisado que no llegaba, hay que decirles que respondió (Llegada.gs). Si solo venció, se guarda a quién, por si responde después
  if (estado === 'venció') { if (d.lleg && d.lleg.alerta) x.lleg = { alerta: d.lleg.alerta, ok: d.lleg.ok }; if (d.cierre) x.cierre = d.cierre; }
  else { llegadaRespondio_(d, estado === 'llegó' ? 'llego' : 'cerro'); if (d.cierre) x.cierre = d.cierre; }
  if (d.ay) x.ay = d.ay;
  sh.getRange(fila, 4, 1, 4).setValues([[estado, Date.now(), JSON.stringify(x), '[]']]);
  CacheService.getScriptCache().remove('vj_' + r[0]);
}
function viajeConLock_(fn) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { return fn(); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}

function appViajeIniciar(token, d) {
  return conSesion_(token, u => {
    d = d || {}; const de = d.destino || {}, lat = viajeNum_(de.lat, 90), lon = viajeNum_(de.lon, 180);
    if (lat == null || lon == null) return { ok: false, error: 'Elige primero tu destino.' };
    const ruta = (Array.isArray(d.ruta) ? d.ruta : []).slice(0, 400).map(p => [viajeNum_((p || [])[0], 90), viajeNum_((p || [])[1], 180)]).filter(p => p[0] != null && p[1] != null);
    const ahora = Date.now(), min = viajeNum_(d.minutos, 4320), bote = boteDe_(u.codigo, d.bote) || boteCapitan_(u, d.bote);
    const datos = { nombre: String(u.nombre || '').trim().slice(0, 40), bote: bote ? bote.nombre.slice(0, 60) : '', destino: { n: String(de.n || 'Destino').slice(0, 80), lat: lat, lon: lon }, ruta: ruta, llega: min > 0 ? ahora + min * 6e4 : null };
    const con = d.con || {}, cels = (Array.isArray(con.contactos) ? con.contactos : []).map(dig_);
    datos.con = genteCodigos_(u.codigo, con.gente).slice(0, 30);
    datos.contactos = contactosSOS_(u.codigo).filter(c => cels.indexOf(dig_(c.cel)) >= 0).map(c => ({ nombre: c.nombre, correo: c.correo }));
    const vigila = d.llegada && datos.llega ? llegadaConfig_() : null;   // solo si la app ya le dijo que esto pasa
    if (vigila) datos.lleg = { rec: vigila.rec, ale: vigila.ale, com: !!d.comunidad };
    const clave = 'f' + Utilities.getUuid().replace(/-/g, '').toLowerCase().slice(1);   // empieza por letra: la hoja no la confunde con un número
    return viajeConLock_(() => {
      const sh = viajesHoja_(), n = sh.getLastRow();
      // un solo viaje activo por persona; de paso se borran las posiciones de los que ya vencieron
      if (n > 1) sh.getRange(2, 1, n - 1, VIAJES_COLS.length).getValues().forEach((r, i) => {
        if (r[3] === 'activo' && String(r[1]) === String(u.codigo)) viajeCerrar_(sh, i + 2, r, 'dejó de compartir');
        else if (viajeVencido_(r, ahora)) viajeCerrar_(sh, i + 2, r, 'venció');
      });
      sh.appendRow([clave, u.codigo, ahora, 'activo', '', JSON.stringify(datos), '[]']);
      return { ok: true, clave: clave, vigila: vigila };
    });
  });
}

const VIAJE_CORREOS_DIA = 30;   // los correos salen del mismo cupo (100 al día) que los códigos de ingreso: esos van primero
/** Avisa que zarpó. Se puede repetir: a quien ya le llegó no se le manda otra vez. */
function appViajeAvisar(token, clave) {
  return conSesion_(token, u => {
    if (!viajeClaveOk_(clave)) return { ok: false };
    const f = viajeFila_(viajesHoja_(), clave); if (!f || String(f.r[1]) !== String(u.codigo) || f.r[3] !== 'activo') return { ok: false, error: 'Ese trayecto ya no se está compartiendo.' };
    const d = JSON.parse(f.r[5]), hechos = d.avisos || {}, todos = filas_(), nombre = nombreCompleto_(u), primero = nombre.split(' ')[0], out = [];
    const cache = CacheService.getScriptCache(), hoy = hoy_().slice(0, 10), kT = 'vjc_' + hoy, kU = 'vjcu_' + u.codigo + hoy;
    let nT = Number(cache.get(kT) || 0), nU = Number(cache.get(kU) || 0);
    (d.con || []).forEach(cod => {
      const a = todos.find(x => String(x[2]) === cod); if (!a) return;
      let ok = !!hechos[cod];
      if (!ok) try { const r = enviarAviso_({ codigo: cod, nombre: 'Trayecto' }, '⛵ ' + primero + ' zarpó', 'Toca para ver en vivo hacia dónde va y por dónde va.', '/app/#/gente', false, cod); ok = !!(r.ok && r.enviados); } catch (e) { console.error(e); }
      hechos[cod] = ok; out.push({ nombre: nombreFila_(a), app: ok });
    });
    (d.contactos || []).forEach(c => {
      let ok = !!hechos[c.correo];
      if (c.correo && !ok && nT < VIAJE_CORREOS_DIA && nU < 10) { ok = enviarCorreoViaje_(c.correo, mensajeViaje_(d, nombre, clave), u.correo); if (ok) { nT++; nU++; } }
      if (c.correo) hechos[c.correo] = ok;
      out.push({ nombre: c.nombre, correo: c.correo ? ok : null });
    });
    cache.put(kT, String(nT), 21600); cache.put(kU, String(nU), 21600);
    viajeConLock_(() => { const sh = viajesHoja_(), g = viajeFila_(sh, clave); if (g && g.r[3] === 'activo') { const x = JSON.parse(g.r[5]); x.avisos = hechos; sh.getRange(g.fila, 6).setValues([[JSON.stringify(x)]]); } });
    return { ok: true, avisos: out };
  });
}
/** Correo "zarpó": { asunto, texto, html }.
    Colores de los correos de viaje, llegada y SOS: algunos correos en modo oscuro cambian la letra y dejan el fondo. Por eso los fondos con letra son
    de tono medio (#0b7fa5, #a65a05, #666e7a, rojo y verde): se leen con letra blanca y también si el correo la vuelve oscura. */
function mensajeViaje_(d, nombre, clave) {
  const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const primero = nombre.split(' ')[0], url = 'https://www.waterpro.com.co/app/viaje.html#' + clave, llega = d.llega ? Utilities.formatDate(new Date(d.llega), ZONA, 'h:mm a') : '';
  const datos = [['Hacia', d.destino.n], ['Bote', d.bote], ['Llegada prevista', llega ? llega + ' (hora de Colombia)' : '']].filter(x => x[1]);
  const p1 = nombre + ' zarpó y quiere que veas su trayecto en vivo.', p2 = 'No necesitas tener la app. Si se queda sin señal, verás su última posición y hace cuánto fue: es normal mar adentro.';
  const p3 = 'Si pasa mucho tiempo de la hora de llegada y no contesta, llama a Guardacostas: 146.', pie = 'Recibes este correo porque ' + nombre + ' te registró como contacto de emergencia en Water App y te eligió para este viaje. No reenvíes el enlace: quien lo tenga puede ver dónde está. Si no quieres recibirlo, pídeselo o escribe a admin@waterpro.com.co.';
  return { asunto: '⛵ ' + nombre + ' zarpó: mira por dónde va',
    texto: p1 + '\n\n' + datos.map(x => x[0] + ': ' + x[1]).join('\n') + '\n\nVer en vivo: ' + url + '\n\n' + p2 + '\n' + p3 + '\n\n' + pie,
    html: '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:#eef3f5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f5"><tr><td align="center" style="padding:20px 12px">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#24404a">' +
      '<tr><td style="background:#0b7fa5;padding:22px 24px;font-size:22px;line-height:1.3;font-weight:bold;color:#ffffff">⛵ ' + esc(primero) + ' zarpó</td></tr><tr><td style="padding:20px 24px 4px;font-size:16px;line-height:1.5">' + esc(p1) + '</td></tr>' +
      '<tr><td style="padding:10px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + datos.map(x => '<tr><td style="padding:7px 10px 7px 0;font-size:14px;color:#6b7f87;border-bottom:1px solid #e6edf0">' + esc(x[0]) + '</td><td style="padding:7px 0;font-size:16px;font-weight:bold;border-bottom:1px solid #e6edf0">' + esc(x[1]) + '</td></tr>').join('') + '</table></td></tr>' +
      '<tr><td align="center" style="padding:14px 24px"><a href="' + url + '" style="display:block;background:#0b7fa5;color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:15px 20px;border-radius:999px">Ver por dónde va</a></td></tr>' +
      '<tr><td style="padding:6px 24px 20px;font-size:15px;line-height:1.5">' + esc(p2) + '<br><br><b>' + esc(p3) + '</b></td></tr><tr><td style="background:#f5f8f9;padding:14px 24px;font-size:12px;line-height:1.5;color:#6b7f87">' + esc(pie) + '<br>Water App by Water Pro</td></tr></table></td></tr></table></body></html>' };
}
function enviarCorreoViaje_(para, m, responderA) {
  const p = PropertiesService.getScriptProperties(), llave = p.getProperty('RESEND_API_KEY'), de = p.getProperty('CORREO_REMITENTE');
  if (!llave || !de) return false;
  try {
    const r = UrlFetchApp.fetch('https://api.resend.com/emails', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + llave },
      payload: JSON.stringify({ from: de, to: [para], reply_to: responderA, subject: m.asunto, html: m.html, text: m.texto }) });
    if (r.getResponseCode() < 300) return true; console.warn('viaje correo ' + r.getResponseCode());
  } catch (e) { console.error(e); }
  return false;
}

/** Viaje activo de una persona: { fila, r, d } o null. */
function viajeActivo_(sh, codigo) {
  const n = sh.getLastRow(); if (n < 2) return null; const ahora = Date.now();
  const v = sh.getRange(2, 1, n - 1, VIAJES_COLS.length).getValues(), i = v.findIndex(r => r[3] === 'activo' && String(r[1]) === String(codigo) && !viajeVencido_(r, ahora));
  return i < 0 ? null : { fila: i + 2, r: v[i], d: JSON.parse(v[i][5]) };
}
/** Códigos de las personas que eligió para el viaje activo (los usa el SOS). */
function viajeAcompanantes_(codigo) { const v = viajeActivo_(viajesHoja_(), codigo); return v ? v.d.con || [] : []; }
/** Quien mira el trayecto ve que hay un SOS activo (o que ya pasó). */
function viajeMarcarSOS_(codigo, activo) {
  viajeConLock_(() => { const sh = viajesHoja_(), v = viajeActivo_(sh, codigo); if (!v) return; v.d.sos = activo ? v.d.sos || Date.now() : null; if (!activo && v.d.lleg) llegadaReinicia_(v.d, Math.max(v.d.llega, Date.now() + 36e5), 'salvo'); sh.getRange(v.fila, 6).setValues([[JSON.stringify(v.d)]]); CacheService.getScriptCache().remove('vj_' + v.r[0]); });
}
/** Trayectos activos que otras personas le comparten a este afiliado. */
function viajesPara_(codigo) {
  const sh = viajesHoja_(), n = sh.getLastRow(); if (n < 2) return []; const ahora = Date.now();
  return sh.getRange(2, 1, n - 1, 6).getValues().filter(r => r[3] === 'activo' && !viajeVencido_(r, ahora)).map(r => ({ r: r, d: JSON.parse(r[5]) })).filter(x => (x.d.con || []).indexOf(String(codigo)) >= 0)
    .map(x => ({ clave: String(x.r[0]), nombre: x.d.nombre, destino: x.d.destino.n, llega: x.d.llega, sos: !!x.d.sos }));
}
/** Saca a una persona del viaje activo de otra. Se llama con el lock ya tomado. */
function viajeQuitarA_(dueno, codigo) {
  const sh = viajesHoja_(), v = viajeActivo_(sh, dueno); if (!v || (v.d.con || []).indexOf(codigo) < 0) return;
  v.d.con = v.d.con.filter(c => c !== codigo); sh.getRange(v.fila, 6).setValues([[JSON.stringify(v.d)]]);
}

/** puntos: [[lat, lon, segundos desde que se tomó, nudos, rumbo], …]. Llegan juntos los que se guardaron sin señal. */
function appViajePunto(token, clave, puntos) {
  return conSesion_(token, u => {
    if (!viajeClaveOk_(clave)) return { ok: false, activo: false };
    const ahora = Date.now();
    const nuevos = (Array.isArray(puntos) ? puntos : []).slice(-300).map(p => { p = p || []; const e = viajeNum_(p[2], 3 * 86400); return [viajeNum_(p[0], 90), viajeNum_(p[1], 180), e == null || e < 0 ? ahora : Math.round(ahora - e * 1000), viajeNum_(p[3], 200), viajeNum_(p[4], 360)]; })
      .filter(p => p[0] != null && p[1] != null).sort((a, b) => a[2] - b[2]);
    return viajeConLock_(() => {
      const sh = viajesHoja_(), f = viajeFila_(sh, clave);
      if (!f || String(f.r[1]) !== String(u.codigo)) return { ok: true, activo: false };
      if (viajeVencido_(f.r, ahora)) { viajeCerrar_(sh, f.fila, f.r, 'venció'); f.r = viajeFila_(sh, clave).r; }
      if (f.r[3] !== 'activo') return { ok: true, activo: false, porConfirmar: f.r[3] === 'venció' && !!JSON.parse(f.r[5]).lleg };   // sus contactos siguen esperando noticias
      let pts = JSON.parse(f.r[6] || '[]'), ult = pts.length ? pts[pts.length - 1][2] : 0;
      nuevos.forEach(p => { if (p[2] > ult + 1500) { pts.push(p); ult = p[2]; } });   // si se repite un envío, no se duplica
      while (pts.length > VIAJE_PUNTOS) pts = pts.filter((p, i) => i === 0 || i % 2 || i > pts.length - 60);   // lo viejo se aligera, lo reciente queda completo
      if (pts.length) sh.getRange(f.fila, 5, 1, 3).setValues([[ult, f.r[5], JSON.stringify(pts)]]);
      CacheService.getScriptCache().remove('vj_' + clave);
      return { ok: true, activo: true };
    });
  });
}

function appViajeTerminar(token, clave, llego) {
  return conSesion_(token, u => {
    if (!viajeClaveOk_(clave)) return { ok: false, error: 'No encontramos ese trayecto.' };
    let con = [];
    viajeConLock_(() => {
      const sh = viajesHoja_(), f = viajeFila_(sh, clave);
      if (!f || String(f.r[1]) !== String(u.codigo)) return; const d = JSON.parse(f.r[5]);
      if (f.r[3] === 'activo') { const ya = (d.lleg || {}).ok || []; if (llego) con = (d.con || []).filter(c => ya.indexOf('app|' + c) < 0); viajeCerrar_(sh, f.fila, f.r, llego ? 'llegó' : 'dejó de compartir'); }
      else if (f.r[3] === 'venció' && d.lleg) viajeCerrar_(sh, f.fila, f.r, llego ? 'llegó' : 'dejó de compartir');
    });
    try { llegadaCierre_(clave); } catch (e) { console.error(e); }
    con.forEach(cod => { try { enviarAviso_({ codigo: cod, nombre: 'Trayecto' }, '✅ ' + String(u.nombre).trim().split(' ')[0] + ' ya llegó', 'Terminó su trayecto y ya no comparte su ubicación.', '/app/#/gente', false, cod); } catch (e) { console.error(e); } });
    return { ok: true };
  });
}

/** Lo que puede ver quien tiene el enlace: nunca a quién más se le avisó. */
const viajePublico_ = d => ({ nombre: d.nombre, bote: d.bote, destino: d.destino, ruta: d.ruta, llega: d.llega, sos: d.sos || null, tarde: !!(d.lleg && d.lleg.alerta), pide: !!(d.lleg && d.lleg.alerta && d.lleg.com && !d.ay), ayuda: !!(d.ay && !d.ay.fin) });
/** Pública: lo que ve quien tiene el enlace. */
function appViajeVer(clave) {
  if (!viajeClaveOk_(clave)) return { ok: false };
  const cache = CacheService.getScriptCache(), k = 'vj_' + clave, ahora = Date.now();
  let v = null; const c = cache.get(k); if (c) v = JSON.parse(c);
  if (!v) {
    const sh = viajesHoja_(), f = viajeFila_(sh, clave); if (!f) return { ok: false };
    let r = f.r;
    if (viajeVencido_(r, ahora)) viajeConLock_(() => { const g = viajeFila_(sh, clave); if (g && viajeVencido_(g.r, ahora)) viajeCerrar_(sh, g.fila, g.r, 'venció'); r = viajeFila_(sh, clave).r; });
    v = { ok: true, estado: r[3], inicio: Number(r[2]), fin: r[3] === 'activo' ? null : Number(r[4]), d: viajePublico_(JSON.parse(r[5] || '{}')), puntos: JSON.parse(r[6] || '[]') };
    try { cache.put(k, JSON.stringify(v), 60); } catch (e) {}   // con muchos puntos puede no caber: se lee de la hoja
  }
  v.ahora = ahora; return v;
}
