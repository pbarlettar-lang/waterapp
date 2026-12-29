/**
 * Water App – Rutas trazadas a mano por los afiliados y compartidas con los demás.
 *
 * Igual que los puntos del mapa (Puntos.gs, de donde usa varias funciones): salen de una vez, sin que nadie las autorice, siempre
 * marcadas como "sin verificar", con quien la hizo y la fecha. No entran a la ruta que calcula la app ni a lo que dice el Capitán.
 * "Quién la ve": Todos = sale en la lista; Enlace = solo quien reciba el enlace (y su autor). Si alguien la edita, las calificaciones
 * anteriores a la edición dejan de contar, porque eran de otro trazado. Con CREW_ESCONDE reportes se esconde sola y ahí se les avisa a los administradores.
 * Nada se borra de la hoja: queda con el estado "Quitada". Si pasa por tierra o por una zona prohibida lo revisa el celular (RUTAS.revisar en app/rutas.js).
 *
 * Puntos (los suma Juego.gs): RUTAS_PUNTAJE.ruta por cada ruta para todos, máximo RUTAS_PUNTAJE.alDia premiadas al día, más RUTAS_PUNTAJE.voto
 * por cada calificación de 4 o 5, hasta RUTAS_PUNTAJE.votos por ruta. Las quitadas, escondidas o mal calificadas no suman.
 *
 * API (lista "permitidas" de WhatsApp.gs): appRutas, appRuta, appRutaGuardar, appRutaCalificar, appRutaReportar, appRutaQuitar, appRutaOk.
 */
const RUTAS_COLS = ['ID', 'Fecha', 'Código', 'Nombre', 'Título', 'Detalle', 'Trazado', 'Quién la ve', 'Estado', 'Reportes', 'Quitada por', 'Milisegundos', 'Cambiada'];
const RUTAS_POR_DIA = 10, RUTAS_LISTA = 300, RUTAS_PTS = 100;
const RUTAS_PUNTAJE = { ruta: 10, alDia: 3, voto: 2, votos: 10 };
const rutasHoja_ = () => hoja_('Rutas', RUTAS_COLS);
const rutasFilas_ = sh => { const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, RUTAS_COLS.length).getValues(); };
const rutasVotosHoja_ = () => hoja_('Rutas votos', ['Ruta', 'Código', 'Anclas', 'Milisegundos']);
/** Votos que cuentan: los puestos después de la última edición de la ruta. */
const rutasVotosVale_ = F => { const de = {}; F.forEach(r => { de[String(r[0])] = Number(r[12]) || 0; }); return puntosVotosFilas_(rutasVotosHoja_()).filter(r => de[String(r[0])] != null && Number(r[2]) && Number(r[3]) >= de[String(r[0])]); };
/** votos por ruta: id → { n, s (suma), b (buenos), mio } */
function rutasVotos_(F, codigo) {
  const V = {};
  rutasVotosVale_(F).forEach(r => { const v = V[r[0]] = V[r[0]] || { n: 0, s: 0, b: 0, mio: 0 }, n = Number(r[2]); v.n++; v.s += n; if (n >= 4) v.b++; if (String(r[1]) === String(codigo)) v.mio = n; });
  return V;
}
/** Trazado limpio: [[lat, lon], …] con 5 decimales, o null si no sirve. */
function rutaTrazado_(p) {
  if (!Array.isArray(p) || p.length < 2 || p.length > RUTAS_PTS) return null;
  const l = p.map(x => Array.isArray(x) && typeof x[0] === 'number' && typeof x[1] === 'number' && Math.abs(x[0]) <= 90 && Math.abs(x[1]) <= 180 ? [Math.round(x[0] * 1e5) / 1e5, Math.round(x[1] * 1e5) / 1e5] : null);
  return l.indexOf(null) >= 0 ? null : l;
}
const rutaLee_ = s => { try { return JSON.parse(puntoLee_(s)); } catch (e) { return []; } };
function rutaVer_(r, u, adm, A, J, V) {
  const rep = puntoReportes_(r[9]), a = A[String(r[2])], v = V[String(r[0])], yo = String(u.codigo);
  const o = { id: String(r[0]), n: puntoLee_(r[4]), d: puntoLee_(r[5]), p: rutaLee_(r[6]), q: a.q, u: a.u, pj: J[String(r[2])] || 0, v: v ? v.n : 0, c: v ? Math.round(v.s / v.n * 10) / 10 : 0, mv: v ? v.mio : 0, malo: puntoMalo_(v), f: Number(r[11]), mio: String(r[2]) === yo, rep: rep.length, yaRep: rep.some(x => x.c === yo) };
  if (r[7] === 'Enlace') o.enl = true; if (r[8] === 'Escondida') o.esc = true;
  if (adm) { o.quien = puntoLee_(r[3]) + ' · ' + r[2]; o.reportes = rep.map(x => ({ n: x.n, t: x.t })); }
  return o;
}
function rutasArma_(F, todas, u) {
  let J = {}; try { J = juegoTotales_(); } catch (e) { console.error(e); }   // sin el total del juego, las rutas salen igual
  const adm = esAdmin_(u), A = puntosAutores_(F), V = rutasVotos_(todas, u.codigo);
  return F.map(r => rutaVer_(r, u, adm, A, J, V)).filter(o => o.p.length > 1);
}

/** Las rutas para todos y las propias, la más reciente primero. Los administradores ven además las escondidas y qué reportaron. */
function appRutas(token) {
  return conSesion_(token, u => {
    const yo = String(u.codigo), adm = esAdmin_(u), T = rutasFilas_(rutasHoja_()), oc = crewOcultos_(crewF_(crewH_('b')), yo);
    const F = T.filter(r => r[8] !== 'Quitada' && (String(r[2]) === yo || (!oc[String(r[2])] && r[7] === 'Todos' && (r[8] === 'Publicada' || adm))));
    return { ok: true, admin: adm, lista: rutasArma_(F.slice(-RUTAS_LISTA).reverse(), T, u) };
  });
}
/** Una sola: la que se abre desde un enlace. */
function appRuta(token, id) {
  return conSesion_(token, u => {
    const T = rutasFilas_(rutasHoja_()), r = T.find(x => String(x[0]) === String(id));
    if (!r || r[8] === 'Quitada' || (r[8] === 'Escondida' && String(r[2]) !== String(u.codigo) && !esAdmin_(u))) return { ok: false, falta: true, error: 'Esa ruta ya no está.' };
    const l = rutasArma_([r], T, u); return l.length ? { ok: true, ruta: l[0] } : { ok: false, falta: true, error: 'Esa ruta ya no está.' };
  });
}

/** Busca la ruta dentro de un candado y le pasa a fn la hoja, el número de fila y los valores. */
function rutaCon_(id, fn) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = rutasHoja_(), F = rutasFilas_(sh), i = F.findIndex(r => String(r[0]) === String(id));
    if (i < 0 || F[i][8] === 'Quitada') return { ok: false, falta: true, error: 'Esa ruta ya no está.' };
    return fn(sh, i + 2, F[i]);
  } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}

/** d: { id, n, d, p: [[lat, lon], …], enl }. El id lo pone el celular: si un envío se repite no se duplica, y si la ruta ya es suya, la cambia. */
function appRutaGuardar(token, d) {
  return conSesion_(token, u => {
    d = d || {}; const id = String(d.id || ''), p = rutaTrazado_(d.p), n = String(d.n || '').trim(), yo = String(u.codigo), ve = d.enl ? 'Enlace' : 'Todos';
    if (!/^RU-[a-z0-9]{8,40}$/.test(id)) return { ok: false, error: 'No pudimos guardar la ruta. Actualiza la app e intenta de nuevo.' };
    if (!p) return { ok: false, error: 'Marca al menos dos puntos en el mapa.' };
    if (!n) return { ok: false, error: 'Ponle un nombre a la ruta.' };
    const lock = LockService.getScriptLock(); lock.waitLock(15000);
    try {
      const sh = rutasHoja_(), F = rutasFilas_(sh), ahora = Date.now(), i = F.findIndex(r => String(r[0]) === id), t = "'" + JSON.stringify(p);
      if (i >= 0) {
        const r = F[i]; if (String(r[2]) !== yo) return { ok: false, error: 'Solo la puede cambiar quien la hizo.' };
        if (r[8] === 'Quitada') return { ok: false, falta: true, error: 'Esa ruta ya no está.' };
        const otra = JSON.stringify(rutaLee_(r[6])) !== JSON.stringify(p);
        sh.getRange(i + 2, 5, 1, 4).setValues([[puntoTexto_(n, 60), puntoTexto_(d.d, 400), t, ve]]); if (otra) sh.getRange(i + 2, 13).setValue(ahora);
        return { ok: true };
      }
      if (F.filter(r => String(r[2]) === yo && ahora - Number(r[11]) < 864e5).length >= RUTAS_POR_DIA) return { ok: false, error: 'Ya guardaste ' + RUTAS_POR_DIA + ' rutas hoy. Sigue mañana.' };
      sh.appendRow([id, hoy_(), u.codigo, puntoTexto_(u.nombre, 80), puntoTexto_(n, 60), puntoTexto_(d.d, 400), t, ve, 'Publicada', '', '', ahora, ahora]);
      return { ok: true };
    } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
  });
}

/** De 1 a 5 anclas, una por persona y nunca en la propia. Si ya la había calificado, cambia su nota. */
function appRutaCalificar(token, id, anclas) {
  return conSesion_(token, u => {
    const n = Number(anclas), yo = String(u.codigo); if ([1, 2, 3, 4, 5].indexOf(n) < 0) return { ok: false, error: 'Elige de 1 a 5 anclas.' };
    return rutaCon_(id, (sh, fila, r) => {
      if (String(r[2]) === yo) return { ok: false, error: 'No puedes calificar tu propia ruta.' };
      const vs = rutasVotosHoja_(), i = puntosVotosFilas_(vs).findIndex(x => String(x[0]) === String(id) && String(x[1]) === yo);
      if (i >= 0) vs.getRange(i + 2, 3, 1, 2).setValues([[n, Date.now()]]); else vs.appendRow([String(id), yo, n, Date.now()]);
      return { ok: true };
    });
  });
}

/** Avisar que una ruta está mal: una vez por persona. Los administradores solo reciben aviso cuando se esconde. */
function appRutaReportar(token, id, texto) {
  return conSesion_(token, u => {
    const yo = String(u.codigo); let escondida = '';
    const x = rutaCon_(id, (sh, fila, r) => {
      if (String(r[2]) === yo) return { ok: false, error: 'Esa ruta es tuya. La puedes cambiar o quitar.' };
      const rep = puntoReportes_(r[9]); if (rep.some(y => y.c === yo)) return { ok: true };
      if (rep.length < 50) { rep.push({ c: yo, n: String(u.nombre || '').slice(0, 60), t: String(texto || '').trim().slice(0, 200), f: hoy_() }); sh.getRange(fila, 10).setValue("'" + JSON.stringify(rep)); }
      if (rep.length >= CREW_ESCONDE && r[8] === 'Publicada') { sh.getRange(fila, 9).setValue('Escondida'); escondida = puntoLee_(r[4]); }
      return { ok: true };
    });
    if (escondida) try { pushAdmins_('Se escondió una ruta por reportes', escondida, '/app/#/rutas/' + id); } catch (e) {}
    return x;
  });
}

/** La quita quien la hizo o un administrador. */
function appRutaQuitar(token, id) {
  return conSesion_(token, u => rutaCon_(id, (sh, fila, r) => {
    if (String(r[2]) !== String(u.codigo) && !esAdmin_(u)) return { ok: false, error: 'Solo la puede quitar quien la hizo.' };
    sh.getRange(fila, 9).setValue('Quitada'); sh.getRange(fila, 11).setValue(puntoTexto_(hoy_() + ' · ' + u.nombre, 100)); return { ok: true };
  }));
}

/** Un administrador la revisó y está bien: vuelve a salir y se limpian los reportes. */
function appRutaOk(token, id) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden revisar los reportes.' };
    return rutaCon_(id, (sh, fila) => { sh.getRange(fila, 9, 1, 2).setValues([['Publicada', '']]); return { ok: true }; });
  });
}
