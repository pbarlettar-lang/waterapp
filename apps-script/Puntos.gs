/**
 * Water App – Puntos en el mapa que registran los afiliados.
 *
 * Cada punto sale para todos apenas se registra (decisión de Paolo, 28 de diciembre de 2026), siempre marcado como
 * "sin verificar", con quien lo puso (su apodo de Crew, o nombre e inicial del apellido) y la fecha. No entra al cálculo de la ruta ni a lo que dice el Capitán.
 * Cualquiera puede avisar que un punto está mal; lo quitan quien lo registró o un administrador. Nada se borra de la hoja:
 * queda con el estado "Quitado".
 *
 * Calificación: de 1 a 5 anclas, una por persona y nunca en el propio (pestaña "Puntos votos"). Con PUNTOS_MALO.n votos o más y
 * promedio menor a PUNTOS_MALO.prom, el punto sale marcado como mal calificado.
 * Puntaje de quien ayuda (nada se guarda, se calcula siempre de las hojas): PUNTAJE.punto por cada punto en el mapa, máximo
 * PUNTAJE.alDia puntos premiados al día, más PUNTAJE.voto por cada calificación de 4 o 5, hasta PUNTAJE.votos por punto.
 * Los puntos quitados o mal calificados no suman, así que poner puntos falsos no sirve.
 *
 * API (lista "permitidas" de WhatsApp.gs): appPuntos, appPuntoGuardar, appPuntoReportar, appPuntoQuitar, appPuntoOk, appPuntoCalificar.
 */
const PUNTOS_COLS = ['ID', 'Fecha', 'Código', 'Nombre', 'Tipo', 'Título', 'Detalle', 'Latitud', 'Longitud', 'Estado', 'Reportes', 'Quitado por', 'Milisegundos'];
const PUNTOS_TIPOS = ['peligro', 'fondeo', 'muelle', 'combustible', 'pesca', 'buceo', 'playa', 'restaurante', 'otro'];
const PUNTOS_POR_DIA = 20, PUNTOS_MAX = 1500;
const PUNTAJE = { punto: 10, alDia: 5, voto: 2, votos: 10 }, PUNTOS_MALO = { n: 3, prom: 2.5 };
const puntosVotosHoja_ = () => hoja_('Puntos votos', ['Punto', 'Código', 'Anclas', 'Milisegundos']);
const puntosVotosFilas_ = sh => { const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, 4).getValues(); };
/** votos por punto: id → { n, s (suma), b (buenos), mio } */
function puntosVotos_(codigo) {
  const V = {};
  puntosVotosFilas_(puntosVotosHoja_()).forEach(r => { const v = V[r[0]] = V[r[0]] || { n: 0, s: 0, b: 0, mio: 0 }, n = Number(r[2]) || 0; if (!n) return; v.n++; v.s += n; if (n >= 4) v.b++; if (String(r[1]) === String(codigo)) v.mio = n; });
  return V;
}
const puntoMalo_ = v => !!v && v.n >= PUNTOS_MALO.n && v.s / v.n < PUNTOS_MALO.prom;
/** código → puntaje. F: filas publicadas. Los días son los de Colombia (UTC-5). */
function puntaje_(F, V) {
  const S = {}, dia = {};
  F.slice().sort((a, b) => Number(a[12]) - Number(b[12])).forEach(r => {
    const v = V[r[0]], c = String(r[2]), k = c + '|' + Math.floor((Number(r[12]) - 18e6) / 864e5); if (puntoMalo_(v)) return;
    dia[k] = (dia[k] || 0) + 1; if (dia[k] > PUNTAJE.alDia) return;
    S[c] = (S[c] || 0) + PUNTAJE.punto + (v ? Math.min(v.b, PUNTAJE.votos) * PUNTAJE.voto : 0);
  });
  return S;
}
/** código → cómo se ve quien puso el punto: { q (apodo de Crew, o nombre e inicial), u (con qué se abre su perfil de Crew, solo si entró), cp (ID de su perfil de capitán) }.
 * Con apodo no se manda cp: el perfil de capitán lleva el nombre completo y dejaría ver de quién es el apodo. Nunca sale el código. */
function puntosAutores_(F) {
  const P = crewPerfiles_(), dentro = {}, cap = {}, A = {}, de = {};
  crewF_(crewH_('a')).forEach(r => { dentro[String(r[0])] = 1; });
  filasPost_().map(postObj_).forEach(p => { if (!/aprob/i.test(p.estado) || !p.idProv || !/^Licencia:/m.test(String(p.mensaje))) return; if (p.codigo) cap[p.codigo] = String(p.idProv); if (norm_(p.correo)) cap[norm_(p.correo)] = String(p.idProv); });
  filas_().forEach(f => { de[String(f[2])] = f; });
  F.forEach(r => {
    const c = String(r[2]), f = de[c], apodo = (P[c] || {}).apodo; if (A[c]) return;
    A[c] = { q: apodo || (f ? nombreCorto_(f) : puntoLee_(r[3]).split(' ')[0]), u: dentro[c] ? crewPid_(c) : '', cp: apodo ? '' : cap[c] || (f && norm_(f[6]) && cap[norm_(f[6])]) || '' };
  });
  return A;
}
const puntosHoja_ = () => hoja_('Puntos', PUNTOS_COLS);
/* El apóstrofo obliga a la hoja a guardarlo como texto: ni fórmulas ni fechas inventadas (por ejemplo "3-4"). */
const puntoTexto_ = (s, max) => { const t = String(s == null ? '' : s).trim().slice(0, max); return t ? "'" + t : ''; };
const puntoLee_ = s => String(s == null ? '' : s).replace(/^'/, '');
const puntoReportes_ = s => { try { const l = JSON.parse(puntoLee_(s) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
const puntosFilas_ = sh => { const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, PUNTOS_COLS.length).getValues(); };

/** Busca el punto dentro de un candado y le pasa a fn la hoja, el número de fila y los valores. */
function puntoCon_(id, fn) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = puntosHoja_(), F = puntosFilas_(sh), i = F.findIndex(r => String(r[0]) === String(id));
    if (i < 0 || F[i][9] !== 'Publicado') return { ok: false, falta: true, error: 'Ese punto ya no está en el mapa.' };
    return fn(sh, i + 2, F[i]);
  } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}

/** Todos los puntos publicados, el más reciente primero. Los administradores ven además el nombre completo y qué reportaron. */
function appPuntos(token) {
  return conSesion_(token, u => {
    const adm = esAdmin_(u), F = puntosFilas_(puntosHoja_()).filter(r => r[9] === 'Publicado'), V = puntosVotos_(u.codigo), S = puntaje_(F, V);
    let J = S; try { J = juegoTotales_(); } catch (e) { console.error(e); }   // pj es el total del juego (Juego.gs); si fallara, el mapa sale igual
    const A = puntosAutores_(F);
    const lista = F.slice(-PUNTOS_MAX).reverse().map(r => {
      const rep = puntoReportes_(r[10]), nombre = puntoLee_(r[3]), cod = String(r[2]), v = V[r[0]];
      const p = { id: String(r[0]), t: String(r[4]), n: puntoLee_(r[5]), d: puntoLee_(r[6]), lat: Number(r[7]), lon: Number(r[8]), q: A[cod].q, u: A[cod].u, cp: A[cod].cp, pj: J[cod] || 0, v: v ? v.n : 0, c: v && v.n ? Math.round(v.s / v.n * 10) / 10 : 0, mv: v ? v.mio : 0, malo: puntoMalo_(v), f: Number(r[12]), mio: String(r[2]) === String(u.codigo), rep: rep.length, yaRep: rep.some(x => x.c === String(u.codigo)) };
      if (adm) { p.quien = nombre + ' · ' + r[2]; p.reportes = rep.map(x => ({ n: x.n, t: x.t, f: x.f })); }
      return p;
    });
    return { ok: true, admin: adm, puntaje: S[String(u.codigo)] || 0, lista: lista };
  });
}

/** d: { id, t, n, d, lat, lon }. El id lo pone el celular: si un envío se repite por mala señal, no se duplica. */
function appPuntoGuardar(token, d) {
  return conSesion_(token, u => {
    d = d || {}; const lat = d.lat, lon = d.lon, id = String(d.id || '');
    if (!/^PT-[a-z0-9]{8,40}$/.test(id)) return { ok: false, error: 'No pudimos guardar el punto. Actualiza la app e intenta de nuevo.' };
    if (typeof lat !== 'number' || typeof lon !== 'number' || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return { ok: false, error: 'Marca el punto en el mapa.' };
    if (PUNTOS_TIPOS.indexOf(d.t) < 0) return { ok: false, error: 'Elige qué hay en ese punto.' };
    const lock = LockService.getScriptLock(); lock.waitLock(15000);
    try {
      const sh = puntosHoja_(), F = puntosFilas_(sh), ahora = Date.now();
      if (F.some(r => String(r[0]) === id)) return { ok: true };
      if (F.filter(r => String(r[2]) === String(u.codigo) && ahora - Number(r[12]) < 864e5).length >= PUNTOS_POR_DIA) return { ok: false, error: 'Ya registraste ' + PUNTOS_POR_DIA + ' puntos hoy. Sigue mañana.' };
      sh.appendRow([id, hoy_(), u.codigo, puntoTexto_(u.nombre, 80), d.t, puntoTexto_(d.n, 60), puntoTexto_(d.d, 300), Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5, 'Publicado', '', '', ahora]);
      return { ok: true };
    } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
  });
}

/** Avisar que un punto está mal o ya no está: una vez por persona. Les llega a los administradores. */
function appPuntoReportar(token, id, texto) {
  return conSesion_(token, u => {
    let titulo = '';
    const r = puntoCon_(id, (sh, fila, f) => {
      const rep = puntoReportes_(f[10]);
      if (rep.some(x => x.c === String(u.codigo))) return { ok: true };
      if (rep.length < 50) { rep.push({ c: String(u.codigo), n: String(u.nombre || '').slice(0, 60), t: String(texto || '').trim().slice(0, 200), f: hoy_() }); sh.getRange(fila, 11).setValue("'" + JSON.stringify(rep)); }
      titulo = puntoLee_(f[5]) || f[4]; return { ok: true };
    });
    if (titulo) try { pushAdmins_('Reportaron un punto del mapa', titulo + ': ' + (String(texto || '').trim().slice(0, 100) || 'puede estar mal'), '/app/#/puntos'); } catch (e) {}
    return r;
  });
}

/** Calificar un punto de otra persona, de 1 a 5 anclas. Si ya lo había calificado, cambia su nota. */
function appPuntoCalificar(token, id, anclas) {
  return conSesion_(token, u => {
    const n = Number(anclas), yo = String(u.codigo); if ([1, 2, 3, 4, 5].indexOf(n) < 0) return { ok: false, error: 'Elige de 1 a 5 anclas.' };
    return puntoCon_(id, (sh, fila, f) => {
      if (String(f[2]) === yo) return { ok: false, error: 'No puedes calificar tu propio punto.' };
      const vs = puntosVotosHoja_(), i = puntosVotosFilas_(vs).findIndex(r => String(r[0]) === String(id) && String(r[1]) === yo);
      if (i >= 0) vs.getRange(i + 2, 3, 1, 2).setValues([[n, Date.now()]]); else vs.appendRow([String(id), yo, n, Date.now()]);
      return { ok: true };
    });
  });
}

/** Lo quita quien lo registró o un administrador. */
function appPuntoQuitar(token, id) {
  return conSesion_(token, u => {
    const adm = esAdmin_(u);
    return puntoCon_(id, (sh, fila, f) => {
      if (!adm && String(f[2]) !== String(u.codigo)) return { ok: false, error: 'Solo lo puede quitar quien lo registró.' };
      sh.getRange(fila, 10).setValue('Quitado'); sh.getRange(fila, 12).setValue(puntoTexto_(hoy_() + ' · ' + u.nombre, 100));
      return { ok: true };
    });
  });
}

/** Un administrador revisó los reportes y el punto está bien: se limpian. */
function appPuntoOk(token, id) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden revisar los reportes.' };
    return puntoCon_(id, (sh, fila) => { sh.getRange(fila, 11).setValue(''); return { ok: true }; });
  });
}
