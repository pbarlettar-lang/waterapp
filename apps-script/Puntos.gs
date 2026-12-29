/**
 * Water App – Puntos en el mapa que registran los afiliados.
 *
 * Cada punto sale para todos apenas se registra (decisión de Paolo, 28 de diciembre de 2026), siempre marcado como
 * "sin verificar", con el primer nombre de quien lo puso y la fecha. No entra al cálculo de la ruta ni a lo que dice el Capitán.
 * Cualquiera puede avisar que un punto está mal; lo quitan quien lo registró o un administrador. Nada se borra de la hoja:
 * queda con el estado "Quitado".
 *
 * API (lista "permitidas" de WhatsApp.gs): appPuntos, appPuntoGuardar, appPuntoReportar, appPuntoQuitar, appPuntoOk.
 */
const PUNTOS_COLS = ['ID', 'Fecha', 'Código', 'Nombre', 'Tipo', 'Título', 'Detalle', 'Latitud', 'Longitud', 'Estado', 'Reportes', 'Quitado por', 'Milisegundos'];
const PUNTOS_TIPOS = ['peligro', 'fondeo', 'muelle', 'combustible', 'pesca', 'buceo', 'playa', 'otro'];
const PUNTOS_POR_DIA = 20, PUNTOS_MAX = 1500;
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
    const adm = esAdmin_(u);
    const lista = puntosFilas_(puntosHoja_()).filter(r => r[9] === 'Publicado').slice(-PUNTOS_MAX).reverse().map(r => {
      const rep = puntoReportes_(r[10]), nombre = puntoLee_(r[3]);
      const p = { id: String(r[0]), t: String(r[4]), n: puntoLee_(r[5]), d: puntoLee_(r[6]), lat: Number(r[7]), lon: Number(r[8]), q: nombre.split(' ')[0], f: Number(r[12]), mio: String(r[2]) === String(u.codigo), rep: rep.length, yaRep: rep.some(x => x.c === String(u.codigo)) };
      if (adm) { p.quien = nombre + ' · ' + r[2]; p.reportes = rep.map(x => ({ n: x.n, t: x.t, f: x.f })); }
      return p;
    });
    return { ok: true, admin: adm, lista: lista };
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
