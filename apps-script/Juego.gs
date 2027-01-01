/**
 * Water App – El juego: un solo total de puntos por todo lo que la persona aporta, y su actividad.
 *
 * Reglas aprobadas por Paolo el 29 de diciembre de 2026. Nada se guarda: el total se calcula siempre de las hojas,
 * así que lo que se borra, se quita o queda mal calificado deja de sumar solo.
 *   Capitán aprobado que llegó con su enlace 50 · persona invitada que entró 20 · punto en el mapa 10 (máximo 5 al día, PUNTAJE de Puntos.gs)
 *   cada estrella de la Escuela 10 · publicar en Crew 5 (máximo 3 al día; las historias de 24 horas no) · 4 o 5 anclas en un punto suyo 2
 *   foto en un punto del mapa 2 (máximo 5 al día) · recibir un Cool o una nota de 8 a 10: 1 (máximo 20 por publicación) · comentar o calificar 1 (máximo 5 al día entre todo).
 *   ruta hecha a mano para todos 10 (máximo 3 al día) y 4 o 5 anclas en ella 2 (RUTAS_PUNTAJE de RutasGente.gs).
 *   Daily challenge: acertar 2, responder 1 y 5 más por cada 7 días seguidos (RETO_PUNTOS de Reto.gs).
 *   El SOS y navegar nunca dan puntos.
 * Quién dio Cool se ve solo si la persona lo dio desde una versión de la app que se lo avisa (columna "Con nombre" de "Crew votos").
 * Las notas del 1 al 10 y las anclas son anónimas: se entrega el número y el día, nunca quién ni la hora. Las notas de menos de CREW_BAJA van sin número.
 *
 * API (lista "permitidas" de WhatsApp.gs): appJuego. Avisos al celular: ejecutar UNA vez prenderAvisosJuego desde el editor.
 */
const JUEGO = { capitan: 50, invitado: 20, estrella: 10, crew: 5, crewDia: 3, cool: 1, coolMax: 20, hacer: 1, hacerDia: 5, foto: 2, fotoDia: 5 };
const juegoDia_ = ms => Math.floor((ms - 18e6) / 864e5);   // día de Colombia (UTC-5)
const juegoMs_ = v => { const m = Date.parse(fmtF_(v).slice(0, 16).replace(' ', 'T') + ':00-05:00'); return isNaN(m) ? 0 : m; };

/** código → lista de { k, n (puntos), f (milisegundos) y datos de cada tipo }. rec: lo dieron otros (sirve para el aviso). */
function juegoTodos_() {
  const J = {}, pon = (c, e) => { if (c) (J[c] = J[c] || []).push(e); }, hechos = [];
  /* mapa */
  const F = puntosFilas_(puntosHoja_()).filter(r => r[9] === 'Publicado').sort((a, b) => Number(a[12]) - Number(b[12])), V = puntosVotos_(''), punto = {}, dia = {}, buenos = {};
  F.forEach(r => {
    const id = String(r[0]), c = String(r[2]), malo = puntoMalo_(V[id]), k = c + '|' + juegoDia_(Number(r[12]));
    let suma = false; if (!malo) { dia[k] = (dia[k] || 0) + 1; suma = dia[k] <= PUNTAJE.alDia; }
    punto[id] = { c: c, suma: suma, t: puntoLee_(r[5]), ti: String(r[4]) };
    pon(c, { k: 'punto', n: suma ? PUNTAJE.punto : 0, f: Number(r[12]), t: punto[id].t, ti: punto[id].ti, id: id });
  });
  puntosVotosFilas_(puntosVotosHoja_()).forEach(r => {
    const p = punto[String(r[0])], a = Number(r[2]) || 0, quien = String(r[1]), f = Number(r[3]) || 0; if (!p || !a || quien === p.c) return;
    const b = p.suma && a >= 4; if (b) buenos[r[0]] = (buenos[r[0]] || 0) + 1;
    pon(p.c, { k: 'anclas', n: b && buenos[r[0]] <= PUNTAJE.votos ? PUNTAJE.voto : 0, f: f, a: a, t: p.t, ti: p.ti, id: String(r[0]), rec: true });
    hechos.push({ c: quien, f: f });
  });
  /* fotos de los puntos: solo las que ya se ven, en puntos que siguen en el mapa */
  const diaF = {};
  puntosFotosFilas_(puntosFotosHoja_()).filter(r => r[6] === 'Publicado' && punto[String(r[2])]).sort((a, b) => Number(a[10]) - Number(b[10])).forEach(r => {
    const c = String(r[3]), f = Number(r[10]) || 0, k = c + '|' + juegoDia_(f), p = punto[String(r[2])]; diaF[k] = (diaF[k] || 0) + 1;
    pon(c, { k: 'foto', n: diaF[k] <= JUEGO.fotoDia ? JUEGO.foto : 0, f: f, t: p.t, ti: p.ti, id: String(r[2]) });
  });
  /* rutas hechas a mano */
  const RT = rutasFilas_(rutasHoja_()), RF = RT.filter(r => r[8] === 'Publicada' && r[7] === 'Todos').sort((a, b) => Number(a[11]) - Number(b[11])), RV = rutasVotos_(RT, ''), ruta = {}, diaR = {}, buenasR = {};
  RF.forEach(r => {
    const id = String(r[0]), c = String(r[2]), k = c + '|' + juegoDia_(Number(r[11]));
    let suma = false; if (!puntoMalo_(RV[id])) { diaR[k] = (diaR[k] || 0) + 1; suma = diaR[k] <= RUTAS_PUNTAJE.alDia; }
    ruta[id] = { c: c, suma: suma, t: puntoLee_(r[4]) };
    pon(c, { k: 'ruta', n: suma ? RUTAS_PUNTAJE.ruta : 0, f: Number(r[11]), t: ruta[id].t, id: id });
  });
  rutasVotosVale_(RF).forEach(r => {
    const id = String(r[0]), p = ruta[id], a = Number(r[2]), quien = String(r[1]), f = Number(r[3]) || 0; if (quien === p.c) return;
    const b = p.suma && a >= 4; if (b) buenasR[id] = (buenasR[id] || 0) + 1;
    pon(p.c, { k: 'anclasR', n: b && buenasR[id] <= RUTAS_PUNTAJE.votos ? RUTAS_PUNTAJE.voto : 0, f: f, a: a, t: p.t, id: id, rec: true });
    hechos.push({ c: quien, f: f });
  });
  /* Crew */
  const post = {}, diaC = {}, cool = {};
  crewF_(crewH_('p')).map(crewPost_).filter(p => p.id && p.est === 'Publicado' && crewViva_(p)).sort((a, b) => a.f - b.f).forEach(p => {
    post[p.id] = p; if (p.tipo === 'historia') return;
    const k = p.cod + '|' + juegoDia_(p.f); diaC[k] = (diaC[k] || 0) + 1;
    pon(p.cod, { k: 'crew', n: diaC[k] <= JUEGO.crewDia ? JUEGO.crew : 0, f: p.f, ti: p.tipo, t: p.lu, id: p.id });
  });
  crewF_(crewH_('v')).forEach(r => {
    const p = post[String(r[0])], v = Number(r[2]) || 0, quien = String(r[1]), f = Number(r[3]) || 0; if (!p || !v || quien === p.cod) return;
    const b = p.tipo !== 'historia' && (!p.nota || v >= 8); if (b) cool[p.id] = (cool[p.id] || 0) + 1;
    pon(p.cod, { k: p.nota ? 'nota' : 'cool', n: b && cool[p.id] <= JUEGO.coolMax ? JUEGO.cool : 0, f: f, a: p.nota ? v : 0, de: p.nota ? '' : quien, ver: si_(r[4]), ti: p.tipo, t: p.lu, id: p.id, rec: true });
    if (p.tipo !== 'historia') hechos.push({ c: quien, f: f });
  });
  crewF_(crewH_('c')).map(crewCom_).forEach(c => {
    const p = post[c.post]; if (c.est !== 'Publicado' || !p || p.cod === c.cod) return; hechos.push({ c: c.cod, f: c.f });
    pon(p.cod, { k: 'com', n: 0, f: c.f, de: c.cod, ver: true, x: c.t.replace(/\s+/g, ' ').slice(0, 90), ti: p.tipo, t: p.lu, id: p.id, rec: true });
  });
  crewF_(crewH_('e')).forEach(r => { const p = post[String(r[0])]; if (p && (r[2] === 'Sí' || r[2] === 'Pendiente')) pon(String(r[1]), { k: 'etiqueta', n: 0, f: Number(r[4]) || 0, de: String(r[3]), ver: true, ti: p.tipo, t: p.lu, id: p.id, rec: true }); });
  /* quién empezó a seguirme: sale en Actividad, no da puntos */
  crewSeguidoresNuevos_().forEach(s => pon(s.c, { k: 'sigue', n: 0, f: s.f, de: s.de, ver: true, rec: true }));
  /* comentar y calificar: un renglón por día */
  const porDia = {}; hechos.forEach(h => { const k = h.c + '|' + juegoDia_(h.f), x = porDia[k] = porDia[k] || { c: h.c, m: 0, f: 0 }; x.m++; x.f = Math.max(x.f, h.f); });
  Object.keys(porDia).forEach(k => { const x = porDia[k]; pon(x.c, { k: 'hacer', n: Math.min(x.m, JUEGO.hacerDia) * JUEGO.hacer, f: x.f, a: x.m }); });
  /* Daily challenge (Reto.gs) */
  retoJuego_(pon);
  /* Escuela */
  cursosFilas_(cursosHoja_()).forEach(r => { const e = Number(r[5]) || 0; if (e > 0) pon(String(r[1]), { k: 'escuela', n: e * JUEGO.estrella, f: juegoMs_(r[0]), a: e, id: String(r[3]) }); });
  /* invitados y capitanes */
  const A = filas_(), hay = {}; A.forEach(f => { hay[String(f[2])] = f; });
  A.forEach(f => { const c = String(f[13] || '').trim().toUpperCase(); if (hay[c] && c !== String(f[2])) pon(c, { k: 'invitado', n: JUEGO.invitado, f: juegoMs_(f[0]), t: nombreCorto_(f), rec: true }); });
  capitanesReferidos_().forEach(x => { const c = x.ref && x.ref.codigo; if (x.aprobado && hay[c] && x.claves.indexOf(c) < 0) pon(c, { k: 'capitan', n: JUEGO.capitan, f: juegoMs_(x.aprobado), t: String(x.nombre || '').trim().split(/\s+/)[0], rec: true }); });
  return J;
}
const juegoSuma_ = l => (l || []).reduce((s, e) => s + e.n, 0);

/** código → total, para mostrarlo junto a cada punto del mapa. Se guarda 10 minutos porque lee varias pestañas. */
function juegoTotales_() {
  const cache = CacheService.getScriptCache(); let g = null; try { g = JSON.parse(cache.get('juego_totales') || 'null'); } catch (e) {} if (g) return g;
  const J = juegoTodos_(), o = {}; Object.keys(J).forEach(c => { o[c] = juegoSuma_(J[c]); });
  try { cache.put('juego_totales', JSON.stringify(o), 600); } catch (e) { console.error(e); }
  return o;
}

/** Mi total y mi actividad, lo más reciente primero. De lo anónimo (notas, anclas y Cool sin nombre) solo sale el día, nunca la hora.
 *  rec: cuánto le han dado los demás, para el puntico de Crew. Para agregar otro tipo (por ejemplo, "empezó a seguirte"): pon(código, { k, n: 0, f, de, ver: true, rec: true }) en juegoTodos_ y su texto en COMO de app/juego.js. */
function appJuego(token) {
  return conSesion_(token, u => {
    const yo = String(u.codigo), L = (juegoTodos_()[yo] || []).sort((a, b) => b.f - a.f), P = crewPerfiles_(), oc = crewOcultos_(crewF_(crewH_('b')), yo), de = {};
    filas_().forEach(f => { de[String(f[2])] = f; });
    const V = L.filter(e => !(e.de && oc[e.de])), lista = V.slice(0, 100).map(e => {
      const o = { k: e.k, n: e.n, d: juegoDia_(e.f) }; ['t', 'ti', 'id', 'x'].forEach(x => { if (e[x]) o[x] = e[x]; });
      if (e.a && !(e.k === 'nota' && e.a < CREW_BAJA)) o.a = e.a;
      if (e.de && e.ver && de[e.de]) { const p = P[e.de] || {}; o.q = p.apodo || nombreCorto_(de[e.de]); o.av = p.av || ''; o.u = crewPid_(e.de); }
      if (e.k !== 'reto' && e.k !== 'nota' && e.k !== 'anclas' && e.k !== 'anclasR' && !(e.k === 'cool' && !o.q)) o.m = e.f;
      return o;
    });
    return { ok: true, total: juegoSuma_(L), hoy: juegoDia_(Date.now()), lista: lista, rec: V.filter(e => e.rec).length };
  });
}

/* ---------- tabla de posiciones, rangos y "Está pasando" ---------- */
const JUEGO_RANGOS = [0, 100, 300, 800, 2000, 5000];   // igual que NIV en app/juego.js
const juegoRango_ = n => JUEGO_RANGOS.reduce((a, x, i) => n >= x ? i : a, 0);

/** Lo mismo para todos, guardado 10 minutos: gente [código, id público, nombre visible, foto, total, semana] y novedades. Los códigos nunca salen de aquí.
 *  Solo entra quien aceptó las reglas de Crew, con el nombre que se ve allí. */
function juegoGente_() {
  const cache = CacheService.getScriptCache(); let g = null; try { g = JSON.parse(cache.get('juego_gente') || 'null'); } catch (e) {} if (g) return g;
  const J = juegoTodos_(), P = crewPerfiles_(), dentro = {}, ahora = Date.now(), lunes = crewLunes_(ahora), L = [], pasa = [], nom = {};
  crewF_(crewH_('a')).forEach(r => { dentro[String(r[0])] = 1; });
  filas_().forEach(f => {
    const c = String(f[2]), l = J[c]; if (!dentro[c] || !l) return;
    const total = juegoSuma_(l); if (!total) return; nom[c] = (P[c] && P[c].apodo) || nombreCorto_(f);
    L.push([c, crewPid_(c), nom[c], (P[c] && P[c].av) || '', total, juegoSuma_(l.filter(e => e.f >= lunes))]);
    /* cuándo llegó a su rango de hoy */
    const r = juegoRango_(total); let s = 0, f0 = 0; if (r) l.slice().sort((a, b) => a.f - b.f).some(e => { s += e.n; f0 = e.f; return s >= JUEGO_RANGOS[r]; });
    if (r && ahora - f0 < 3 * 864e5) pasa.push({ k: 'sube', c: c, r: r, f: f0 });
    /* puntos y fotos: uno por persona, y el punto solo tres horas después, para no decir dónde está alguien ahora */
    const u = k => l.filter(e => e.k === k && ahora - e.f < 2 * 864e5 && (k !== 'punto' || ahora - e.f > 108e5)).sort((a, b) => b.f - a.f)[0], pt = u('punto'), ft = u('crew');
    if (pt) pasa.push({ k: 'punto', c: c, t: pt.t, ti: pt.ti, id: pt.id, f: pt.f });
    if (ft) pasa.push({ k: 'crew', c: c, ti: ft.ti, id: ft.id, f: ft.f });
  });
  L.sort((a, b) => b[4] - a[4]);
  g = { L: L.slice(0, 400), pasa: ['sube', 'punto', 'crew'].reduce((o, k) => o.concat(pasa.filter(x => x.k === k).sort((a, b) => b.f - a.f).slice(0, 4)), []) };
  try { cache.put('juego_gente', JSON.stringify(g), 600); } catch (e) { console.error(e); }
  return g;
}

/** Los 50 primeros de la semana y del total, mi puesto, el rango de cada persona de Crew y lo último que pasó. Sin los bloqueados ni los suspendidos. */
function appJuegoTabla(token) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return { ok: true, semana: [], general: [], yo: {}, rangos: {}, pasa: [] };
    const yo = String(u.codigo), B = crewF_(crewH_('b')), oc = crewOcultos_(B, yo), g = juegoGente_(), quien = {}; B.forEach(r => { if (r[0] === '*') oc[String(r[1])] = 1; });
    const L = g.L.filter(x => !oc[x[0]]), rangos = {}; L.forEach(x => { quien[x[0]] = x; rangos[x[1]] = [juegoRango_(x[4]), x[4]]; });
    const tabla = i => L.filter(x => x[i] > 0).sort((a, b) => b[i] - a[i] || b[4] - a[4]), fila = i => x => { const o = { u: x[1], q: x[2], av: x[3], n: x[i], r: juegoRango_(x[4]) }; if (x[0] === yo) o.yo = true; return o; };
    const S = tabla(5), G = tabla(4), mio = (T, i) => { const p = T.findIndex(x => x[0] === yo); return p < 0 ? null : Object.assign({ p: p + 1 }, fila(i)(T[p])); };
    const pasa = g.pasa.filter(x => quien[x.c]).map(x => { const o = { k: x.k, q: quien[x.c][2], u: quien[x.c][1] }; ['r', 't', 'ti', 'id'].forEach(y => { if (x[y]) o[y] = x[y]; }); return o; });
    return { ok: true, semana: S.slice(0, 50).map(fila(5)), general: G.slice(0, 50).map(fila(4)), yo: { semana: mio(S, 5), general: mio(G, 4) }, rangos: rangos, pasa: pasa };
  });
}

/* ---------- aviso al celular: uno solo, agrupado ---------- */
/** La corre el activador al mediodía y a las 6 p. m.: máximo dos al día y nunca de noche. Avisa si otros le dieron puntos desde la vez anterior.
 *  No le llega a quien pidió ayuda por SOS en las últimas 12 horas ni a quien apagó los avisos de Crew sobre lo suyo. */
function avisoJuego() {
  const props = PropertiesService.getScriptProperties(), ahora = Date.now(), hora = new Date(ahora - 18e6).getUTCHours(), desde = Number(props.getProperty('JUEGO_AVISO')) || 0;
  if (!desde || hora < 8 || hora >= 20) return 0;
  const J = juegoTodos_(), aj = crewAjustes_(), sos = {}, B = crewF_(crewH_('b'));
  filasDe_('sos').forEach(r => { if (ahora - juegoMs_(r[1]) < 12 * 36e5) sos[String(r[2])] = 1; });
  props.setProperty('JUEGO_AVISO', String(ahora));
  const para = Object.keys(J).filter(c => { if (sos[c] || !aj(c).conmigo) return false; const oc = crewOcultos_(B, c); return J[c].some(e => e.rec && e.n > 0 && e.f > desde && e.f <= ahora && !oc[e.de]); });
  if (!para.length) return 0;
  try { return enviarAviso_({ codigo: '', nombre: 'Juego' }, '¡Ganaste puntos en Water App!', 'Toca para ver quién te los dio.', '/app/#/actividad', false, '', false, para).enviados || 0; } catch (e) { console.error(e); return 0; }
}
/** Ejecutar UNA vez desde el editor. Lo ganado hasta ahora no se avisa. */
function prenderAvisosJuego() { soloEditor_();
  PropertiesService.getScriptProperties().setProperty('JUEGO_AVISO', String(Date.now()));
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'avisoJuego').forEach(t => ScriptApp.deleteTrigger(t));
  [12, 18].forEach(h => ScriptApp.newTrigger('avisoJuego').timeBased().everyDays(1).atHour(h).inTimezone(ZONA).create());
  console.log('Listo: los puntos ganados se avisan al mediodía y a las 6 p. m.');
}
