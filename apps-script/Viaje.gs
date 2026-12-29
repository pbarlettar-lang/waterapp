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
 * API (lista "permitidas" de WhatsApp.gs): appViajeIniciar, appViajePunto, appViajeTerminar (con sesión) y appViajeVer (pública).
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
const viajeVencido_ = (r, ahora) => r[3] === 'activo' && (ahora - Number(r[4] || r[2]) > VIAJE_VENCE || ahora - Number(r[2]) > VIAJE_MAX);
/** Cierra el viaje y borra la ruta y las posiciones. Quedan el nombre, el destino y el estado, para que el enlace diga qué pasó. */
function viajeCerrar_(sh, fila, r, estado) {
  let d = {}; try { d = JSON.parse(r[5]); } catch (e) {}
  sh.getRange(fila, 4, 1, 4).setValues([[estado, Date.now(), JSON.stringify({ nombre: d.nombre, destino: { n: (d.destino || {}).n } }), '[]']]);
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
    const ahora = Date.now(), min = viajeNum_(d.minutos, 4320), bote = filasDe_('botes').find(r => r[0] === u.codigo);
    const datos = { nombre: String(u.nombre || '').trim().slice(0, 40), bote: bote ? String(bote[1] || '').slice(0, 60) : '', destino: { n: String(de.n || 'Destino').slice(0, 80), lat: lat, lon: lon }, ruta: ruta, llega: min > 0 ? ahora + min * 6e4 : null };
    const clave = 'f' + Utilities.getUuid().replace(/-/g, '').toLowerCase().slice(1);   // empieza por letra: la hoja no la confunde con un número
    return viajeConLock_(() => {
      const sh = viajesHoja_(), n = sh.getLastRow();
      // un solo viaje activo por persona; de paso se borran las posiciones de los que ya vencieron
      if (n > 1) sh.getRange(2, 1, n - 1, VIAJES_COLS.length).getValues().forEach((r, i) => {
        if (r[3] === 'activo' && String(r[1]) === String(u.codigo)) viajeCerrar_(sh, i + 2, r, 'dejó de compartir');
        else if (viajeVencido_(r, ahora)) viajeCerrar_(sh, i + 2, r, 'venció');
      });
      sh.appendRow([clave, u.codigo, ahora, 'activo', '', JSON.stringify(datos), '[]']);
      return { ok: true, clave: clave };
    });
  });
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
      if (!f || String(f.r[1]) !== String(u.codigo) || f.r[3] !== 'activo') return { ok: true, activo: false };
      if (viajeVencido_(f.r, ahora)) { viajeCerrar_(sh, f.fila, f.r, 'venció'); return { ok: true, activo: false }; }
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
    return viajeConLock_(() => {
      const sh = viajesHoja_(), f = viajeFila_(sh, clave);
      if (f && String(f.r[1]) === String(u.codigo) && f.r[3] === 'activo') viajeCerrar_(sh, f.fila, f.r, llego ? 'llegó' : 'dejó de compartir');
      return { ok: true };
    });
  });
}

/** Pública: lo que ve quien tiene el enlace. */
function appViajeVer(clave) {
  if (!viajeClaveOk_(clave)) return { ok: false };
  const cache = CacheService.getScriptCache(), k = 'vj_' + clave, ahora = Date.now();
  let v = null; const c = cache.get(k); if (c) v = JSON.parse(c);
  if (!v) {
    const sh = viajesHoja_(), f = viajeFila_(sh, clave); if (!f) return { ok: false };
    let r = f.r;
    if (viajeVencido_(r, ahora)) viajeConLock_(() => { const g = viajeFila_(sh, clave); if (g && viajeVencido_(g.r, ahora)) viajeCerrar_(sh, g.fila, g.r, 'venció'); r = viajeFila_(sh, clave).r; });
    v = { ok: true, estado: r[3], inicio: Number(r[2]), fin: r[3] === 'activo' ? null : Number(r[4]), d: JSON.parse(r[5] || '{}'), puntos: JSON.parse(r[6] || '[]') };
    try { cache.put(k, JSON.stringify(v), 60); } catch (e) {}   // con muchos puntos puede no caber: se lee de la hoja
  }
  v.ahora = ahora; return v;
}
