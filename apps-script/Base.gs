/**
 * Water App – base de datos, etapa 1: Crew y puntaje (Paolo, 29 de diciembre de 2026: "importante tener una base de datos real").
 *
 * La hoja sigue siendo la principal: todo se guarda aquí como siempre. Después de cada cambio, baseSinc_ manda a Cloudflare
 * (servidor-datos/) solo lo que cambió, y la app lee de allá porque es mucho más rápido. Cada 10 minutos baseReloj repasa todo,
 * también lo que alguien cambie a mano en la hoja. Si Cloudflare no contesta, la app vuelve sola a la hoja.
 *
 * Nunca salen de aquí códigos WA-, celulares, correos ni la posición de los puntos: cada persona va como CU- (crewPid_).
 *
 * Propiedades: BASE_CREW: "Admin" = solo administradores (prueba), "Sí" = todos, vacío = apagada · BASE_URL (dirección del Worker, sin / al final) ·
 *   BASE_SECRETO (la crea prepararBase, nadie la escribe a mano).
 * Para apagarla ya: ejecutar apagarBase(). Las tablas y su orden están en servidor-datos/esquema.sql y en COLS de worker.js.
 * API (lista "permitidas" de WhatsApp.gs): appBasePase. api_ llama a baseDespues_ al terminar cada función de BASE_TOCA.
 */
const BASE_TROZO = 100, BASE_PASE = 7 * 864e5;
/** Qué tablas cambia cada función de la app. Lo que no esté aquí llega con el repaso de cada 10 minutos. */
const BASE_TOCA = {
  appCrewPublicar: ['pub', 'etiq', 'retofoto', 'persona', 'grupo', 'noti'], appCrewVotar: ['voto'], appCrewComentar: ['com', 'persona'], appCrewComCool: ['voto'], appCrewEditar: ['pub', 'grupo'], appCrewBorrar: ['pub', 'com', 'vista'],
  appCrewReportar: ['rep', 'pub', 'com'], appCrewBloquear: ['blq'], appCrewBloqueados: ['blq'], appCrewResolver: ['rep', 'pub', 'com', 'blq', 'persona'], appCrewVideoSubir: ['pub', 'persona'], appCrewVideoListo: ['pub', 'grupo'],
  appCrewVio: ['vista'], appCrewGuardar: ['guarda'], appCrewGrupo: ['grupo'], appRutaGuardar: ['ruta', 'rvoto', 'reporta', 'persona', 'total'], appRutaCalificar: ['rvoto'], appRutaReportar: ['ruta', 'rvoto', 'reporta'], appRutaQuitar: ['ruta', 'rvoto', 'reporta'], appRutaOk: ['ruta', 'rvoto', 'reporta'], appPuntoFoto: ['pfoto', 'persona', 'reporta'], appPuntoFotoBorrar: ['pfoto', 'reporta'], appPuntoFotoReportar: ['pfoto', 'reporta'], appPuntoFotoOk: ['pfoto', 'reporta'],
  appCrewPerfilGuardar: ['persona'], appCrewEtiquetar: ['etiq', 'persona'], appCrewEtiqueta: ['etiq'], appCrewEntrar: ['persona'], appCrewSeguir: ['sigue', 'persona'], appCrewRetoTema: ['reto'],
  appChatBloquear: ['blq'], appChatResolver: ['blq', 'persona'], appPuntoGuardar: ['punto', 'persona', 'total'], appPuntoReportar: ['punto', 'reporta'], appPuntoQuitar: ['punto', 'reporta'], appPuntoOk: ['punto', 'reporta'], appPuntoCalificar: ['pvoto'],
  appReto: ['logro'], appExamen: ['logro', 'persona', 'curso', 'tope'], appCursosVisible: ['persona', 'cvis', 'tope'], appRevisarPostulacion: ['logro', 'persona', 'tope'], appMar: ['mar', 'pron']
};
const baseP_ = k => String(PropertiesService.getScriptProperties().getProperty(k) || '').trim();
const baseModo_ = k => { const m = baseP_(k); return /^admin/i.test(m) ? 'a' : si_(m) ? 's' : ''; };
const baseLista_ = () => !!(baseP_('BASE_URL') && baseP_('BASE_SECRETO'));
function baseFirma_(o) {
  const b = x => Utilities.base64EncodeWebSafe(x).replace(/=+$/, ''), c = Utilities.base64EncodeWebSafe(JSON.stringify(o), Utilities.Charset.UTF_8).replace(/=+$/, '');
  return c + '.' + b(Utilities.computeHmacSha256Signature(c, baseP_('BASE_SECRETO')));
}

/** Con esto la app lee de la base durante 7 días. Solo sirve para leer lo que esa persona ya puede ver. */
function appBasePase(token) {
  return conSesion_(token, u => {
    const m = baseModo_('BASE_CREW'); if (!baseLista_() || !(m === 's' || (m === 'a' && esAdmin_(u)))) return { ok: false };
    const exp = Date.now() + BASE_PASE; return { ok: true, url: baseP_('BASE_URL'), exp: exp, pase: baseFirma_({ k: 'base', u: crewPid_(u.codigo), q: crewNombre_(u), a: esAdmin_(u) ? 1 : 0, exp: exp }) };
  });
}

/** Etapa 2: mapa, rutas, cursos y mar. BASE_MAPA: Admin / Sí / vacía (apagada). Mientras esté apagada, ni las coordenadas ni nada de esas tablas sale de la hoja. */
const baseMapa_ = () => !!baseModo_('BASE_MAPA');
const basePuntos_ = () => puntosFilas_(puntosHoja_()).filter(r => r[9] === 'Publicado');
const baseCapId_ = () => { const o = {}; filasPost_().map(postObj_).forEach(p => { if (!/aprob/i.test(p.estado) || !p.idProv || !/^Licencia:/m.test(String(p.mensaje))) return; if (p.codigo) o[p.codigo] = String(p.idProv); if (norm_(p.correo)) o[norm_(p.correo)] = String(p.idProv); }); return o; };   // igual que puntosAutores_
/** Si quien lo puso ya no está en la app, de su nombre solo queda la primera palabra, como en puntosAutores_. */
const baseSinDueno_ = () => { const hay = {}; filas_().forEach(f => { hay[String(f[2])] = 1; }); return (c, n) => hay[String(c)] ? '' : puntoLee_(n).split(' ')[0]; };
const baseRutas_ = () => rutasFilas_(rutasHoja_()).filter(r => r[8] === 'Publicada' && r[7] === 'Todos');   // las mismas que suman en Juego.gs
/** tabla → sus filas, en el mismo orden de la hoja. pid: código → CU-. */
const BASE_TABLAS = {
  persona: pid => {
    const F = filas_(), P = crewPerfiles_(), D = crewDentro_(), caps = capitanesAprobados_(), si = {}, est = {}, sale = {}, am = {};
    crewF_(crewH_('a')).forEach(r => { si[String(r[0])] = 1; });
    crewF_(cursosHoja_()).forEach(r => { if (si_(r[6])) est[String(r[1])] = (est[String(r[1])] || 0) + (Number(r[5]) || 0); });
    const A = crewF_(crewAmigosH_()); if (A.length) A.forEach(r => { am[String(r[0])] = 1; }); else Object.keys(D).forEach(c => { am[c] = 1; });   // igual que crewSigue_
    /* el nombre corto solo viaja si la persona ya se ve en Crew: entró, publicó, votó, comentó o la etiquetaron */
    [['p', [2]], ['v', [1]], ['c', [3]], ['e', [1, 3]]].forEach(x => crewF_(crewH_(x[0])).forEach(r => x[1].forEach(i => { sale[String(r[i])] = 1; })));
    const mapa = baseMapa_(), cap = mapa ? baseCapId_() : {}; if (mapa) { basePuntos_().concat(baseRutas_()).forEach(r => { sale[String(r[2])] = 1; }); puntosFotosFilas_(puntosFotosHoja_()).forEach(r => { sale[String(r[3])] = 1; }); }   // en el mapa sale quién puso cada punto
    return F.filter(f => f[2]).map(f => { const c = String(f[2]), p = P[c] || {}; return [pid(c), si[c] || sale[c] ? nombreCorto_(f) : '', p.apodo || '', p.av || '', caps[c] ? 1 : 0, est[c] || 0, D[c] ? 1 : 0, si[c] || 0, am[c] || 0, esAdmin_({ correo: f[6] }) ? 1 : 0, D[c] ? CREWG_CIU.find(x => crewGrLlano_(x) === crewGrLlano_(f[8])) || '' : '', p.apodo ? '' : cap[c] || (norm_(f[6]) && cap[norm_(f[6])]) || '']; });
  },
  pub: pid => { const L = crewF_(crewH_('p')).map(crewPost_), V = crewVideoMapa_(L); return L.map(p => { const v = V[p.id] || {}; return [p.id, pid(p.cod), p.q, p.tipo, p.t, p.lu, p.p, p.nota ? 1 : 0, p.est, p.mot, p.f || 0, p.x.length, v.pausa ? '*' : v.vid || '', v.dur || 0, p.g, p.gc, p.pv ? 1 : 0, p.cod === CREW_NEWS ? 'N' : p.cod === CREW_WP ? 'W' : '']; }); },
  noti: () => crewF_(notiH_()).map(r => [String(r[0]), String(r[2]), puntoLee_(r[3]), String(r[4]), Number(r[5]) || 0, puntoLee_(r[6])]),
  voto: pid => crewF_(crewH_('v')).map(r => [String(r[0]), pid(r[1]), Number(r[2]) || 0, Number(r[3]) || 0, si_(r[4]) ? 1 : 0]),
  com: pid => crewF_(crewH_('c')).map(crewCom_).map(c => [c.id, c.post, pid(c.cod), c.q, c.t, c.est, c.f || 0, c.a]),
  etiq: pid => crewF_(crewH_('e')).map(r => [String(r[0]), pid(r[1]), String(r[2]), pid(r[3]), Number(r[4]) || 0]),
  rep: pid => crewF_(crewH_('r')).map(r => [String(r[2]), String(r[3]), pid(r[4]), String(r[7]), /sin permiso/.test(r[6]) ? 1 : 0]),
  blq: pid => crewF_(crewH_('b')).map(r => [r[0] === '*' ? '*' : pid(r[0]), pid(r[1])]),
  sigue: pid => crewF_(crewSegH_()).map(r => [pid(r[0]), pid(r[1]), r[2] === 'Sí' ? 1 : 0, Number(r[3]) || 0]),
  retofoto: () => crewF_(crewRetoFotos_()).map(r => [String(r[0]), Number(r[1]) || 0]),
  guarda: pid => crewF_(crewGuardaH_()).map(r => [pid(r[0]), String(r[1]), Number(r[2]) || 0]),
  /* de las stories solo viaja cuántos la vieron; quiénes fueron se le sigue preguntando a la hoja */
  vista: () => { const n = {}; crewF_(crewVistasH_()).forEach(r => { n[String(r[0])] = (n[String(r[0])] || 0) + 1; }); return Object.keys(n).map(k => [k, n[k]]); },
  grupo: pid => crewF_(crewGrH_()).map(r => [pid(r[0]), String(r[1]), r[2] === 'Sí' ? 1 : 0]),
  pfoto: pid => puntosFotosFilas_(puntosFotosHoja_()).map(r => [String(r[2]), pid(r[3]), String(r[6]), Number(r[10]) || 0, String(r[0]), Number(r[5]) || 1]),
  /* solo las rutas que ya ve todo el mundo. Por dónde pasan solo va con la etapa 2; de las privadas o escondidas solo se dice que esa persona tiene alguna, para que su lista la conteste la hoja */
  ruta: pid => {
    const mapa = baseMapa_(), q = mapa && baseSinDueno_(), L = baseRutas_().map(r => [String(r[0]), pid(r[2]), puntoLee_(r[4]), Number(r[11]) || 0, 1].concat(mapa ? [puntoLee_(r[5]), JSON.stringify(rutaLee_(r[6])), q(r[2], r[3])] : ['', '', '']));
    if (!mapa) return L; const o = {}; rutasFilas_(rutasHoja_()).forEach(r => { if (r[8] !== 'Quitada' && !(r[8] === 'Publicada' && r[7] === 'Todos')) o[String(r[2])] = 1; });
    return L.concat(Object.keys(o).map(c => ['', pid(c), '', 0, 0, '', '', '']));
  },
  rvoto: pid => rutasVotosVale_(baseRutas_()).map(r => [String(r[0]), pid(r[1]), Number(r[2]), Number(r[3]) || 0]),
  punto: pid => { const mapa = baseMapa_(), q = mapa && baseSinDueno_(); return puntosFilas_(puntosHoja_()).map(r => [String(r[0]), pid(r[2]), String(r[4]), puntoLee_(r[5]), String(r[9]), Number(r[12]) || 0].concat(mapa && r[9] === 'Publicado' ? [puntoLee_(r[6]), Number(r[7]), Number(r[8]), q(r[2], r[3])] : ['', null, null, ''])); },
  pvoto: pid => puntosVotosFilas_(puntosVotosHoja_()).map(r => [String(r[0]), pid(r[1]), Number(r[2]) || 0, Number(r[3]) || 0]),
  /* lo mismo que suma juegoTodos_ (Juego.gs) y no sale de Crew ni del mapa */
  logro: pid => {
    const L = [], A = filas_(), hay = {}; A.forEach(f => { hay[String(f[2])] = f; });
    retoJuego_((c, e) => { L.push([pid(c), 'reto', e.n, e.f, e.a || 0, '', '']); });   // Daily challenge
    cursosFilas_(cursosHoja_()).forEach(r => { const e = Number(r[5]) || 0; if (e > 0 && r[1]) L.push([pid(r[1]), 'escuela', e * JUEGO.estrella, juegoMs_(r[0]), e, String(r[3]), '']); });
    A.forEach(f => { const c = String(f[13] || '').trim().toUpperCase(); if (hay[c] && c !== String(f[2])) L.push([pid(c), 'invitado', JUEGO.invitado, juegoMs_(f[0]), 0, '', nombreCorto_(f)]); });
    capitanesReferidos_().forEach(x => { const c = x.ref && x.ref.codigo; if (x.aprobado && hay[c] && x.claves.indexOf(c) < 0) L.push([pid(c), 'capitan', JUEGO.capitan, juegoMs_(x.aprobado), 0, '', String(x.nombre || '').trim().split(/\s+/)[0]]); });
    return L;
  },
  /* la tabla de posiciones y "Está pasando", tal como las calcula Juego.gs */
  gente: () => juegoGente_().L.map(x => x.slice(1)),
  pasa: pid => juegoGente_().pasa.map(x => { const o = { k: x.k, u: pid(x.c) }; ['r', 't', 'ti', 'id'].forEach(y => { if (x[y]) o[y] = x[y]; }); return [JSON.stringify(o)]; }),
  /* etapa 2: vacías mientras BASE_MAPA esté apagada, así que apagarla también las borra */
  total: pid => { if (!baseMapa_()) return []; const J = juegoTotales_(), o = {}; basePuntos_().concat(baseRutas_()).forEach(r => { o[String(r[2])] = 1; }); return Object.keys(o).map(c => [pid(c), J[c] || 0]); },
  /* quién reportó qué, para que no lo reporte dos veces. Lo que escribió solo lo ven los administradores y se le pide a la hoja */
  reporta: pid => { if (!baseMapa_()) return []; const L = [], pon = (F, i) => F.forEach(r => puntoReportes_(r[i]).forEach(x => { L.push([String(r[0]), pid(x.c)]); })); pon(basePuntos_(), 10); pon(baseRutas_(), 9); pon(puntosFotosFilas_(puntosFotosHoja_()), 8); return L; },
  curso: pid => baseMapa_() ? cursosFilas_(cursosHoja_()).filter(r => r[1]).map(r => [pid(r[1]), String(r[3]), Number(r[4]) || 0]) : [],
  cvis: pid => { if (!baseMapa_()) return []; const P = PropertiesService.getScriptProperties().getProperties(); return filas_().filter(f => P[cursosTope_(f[2])] === 'Sí').map(f => [pid(f[2])]); },
  tope: pid => baseMapa_() ? cursosTop_(cursosFilas_(cursosHoja_())).map(x => [pid(x.cod), x.nombre, x.estrellas, x.cap ? 1 : 0]) : [],
  mar: pid => { if (!baseMapa_()) return []; const E = marEstados_(); return Object.keys(E).filter(String).map(c => [pid(c), E[c].zona, E[c].on ? 1 : 0]); },
  /* el pronóstico que ya se pidió hoy: aquí no se le pide nada nuevo a Open-Meteo */
  pron: () => {
    if (!baseMapa_()) return []; const L = [], Z = Object.keys(MAR_ZONAS), dias = [0, 864e5].map(x => Utilities.formatDate(new Date(Date.now() + x), ZONA, 'yyyy-MM-dd')), G = CacheService.getScriptCache().getAll([].concat.apply([], dias.map(d => Z.map(z => 'mar_' + z + d))));
    dias.forEach(d => Z.forEach(z => { const x = G['mar_' + z + d]; if (x) L.push([z, d, x]); })); return L;
  }
};
/** Lo que no es una tabla: qué está prendido y el reto de esta semana y las vecinas. */
function baseEstado_() {
  const F = crewF_(crewRetoHoja_()), lunes = crewLunes_(Date.now()), reto = {}, seg = baseModo_('CREW_SEGUIR'), men = baseP_('CHAT_URL') && baseP_('CHAT_SECRETO') ? baseModo_('CREW_MENSAJES') : '';
  [-1, 0, 1, 2].forEach(k => { const sem = lunes + k * 6048e5, i = crewRetoFila_(F, sem); reto[sem] = { t: crewRetoTema_(F, sem), g: i < 0 ? '' : String(F[i][4]), n: i < 0 ? 0 : Number(F[i][5]) || 0 }; });
  return { modo: baseModo_('BASE_CREW'), mapa: baseModo_('BASE_MAPA'), zonas: baseMapa_() ? marZonas_() : null, cerrada: crewCerrada_(), sg: seg, men: !seg || !men ? '' : seg === 'a' ? 'a' : men, vid: baseP_('MUX_TOKEN_ID') ? baseModo_('CREW_VIDEOS') : '', news: baseModo_('CREW_NEWS'), retoMin: CREW_RETO_MIN, reto: reto };
}
function baseManda_(o) {
  const r = UrlFetchApp.fetch(baseP_('BASE_URL') + '/interno', { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: baseFirma_(Object.assign({ k: 'int', op: 'poner', exp: Date.now() + 120000 }, o)) });
  if (r.getResponseCode() !== 200 || !JSON.parse(r.getContentText()).ok) throw new Error('base ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 200));
}
/** Manda los pedazos que cambiaron desde la última vez. todo: manda todo aunque parezca igual. Devuelve true, false (falló) o null (apagada). */
function baseSinc_(tablas, todo) {
  if (!baseLista_() || !baseModo_('BASE_CREW')) return null;
  try {
    const v = Date.now(), cache = CacheService.getScriptCache(), m = {}, pid = c => c === '' || c == null ? '' : crewPidDe_(m, String(c)), tot = {}, L = [], huellas = {};
    tablas.filter(t => BASE_TABLAS[t]).forEach(t => {
      const F = BASE_TABLAS[t](pid), K = []; tot[t] = F.length;
      for (let i = 0; i < F.length; i += BASE_TROZO) K.push({ t: t, d: i + 1, n: BASE_TROZO, F: F.slice(i, i + BASE_TROZO) });
      const claves = K.map(x => 'bs_' + t + '_' + x.d), ya = todo || !K.length ? {} : cache.getAll(claves);
      K.forEach((x, i) => { const s = JSON.stringify(x.F), h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8)); if (ya[claves[i]] !== h) { x.largo = s.length; L.push(x); huellas[claves[i]] = h; } });
    });
    let g = [], n = 0; const limpio = l => l.map(x => ({ t: x.t, d: x.d, n: x.n, F: x.F }));
    L.forEach(x => { if (g.length && n + x.largo > 700000) { baseManda_({ v: v, l: limpio(g) }); g = []; n = 0; } g.push(x); n += x.largo; });
    baseManda_({ v: v, l: limpio(g), tot: tot, est: baseEstado_() });   // el estado va de último: con él la base cuenta como al día
    if (L.length) cache.putAll(huellas, 21600);
    return true;
  } catch (e) { console.error('baseSinc_: ' + e); return false; }
}
/** La llama api_ (WhatsApp.gs) al terminar cada función. */
function baseDespues_(fn, r) { try { return BASE_TOCA[fn] && r && r.ok !== false ? baseSinc_(BASE_TOCA[fn]) : null; } catch (e) { console.error('baseDespues_: ' + e); return false; } }   // el cambio ya quedó en la hoja: nunca se daña por esto

/** El repaso de cada 10 minutos. */
function baseReloj() {
  if (!baseLista_() || !baseModo_('BASE_CREW')) return;
  try { crewHistLimpiar_(); } catch (e) { console.error(e); }   // antes lo hacía appCrew al abrir Crew
  baseSinc_(Object.keys(BASE_TABLAS));
}
/** Ejecutar UNA vez desde el editor, con BASE_URL ya puesta: crea la clave, la registra y copia los datos. Queda en "Admin": solo la usan los administradores. */
function prepararBase() { soloEditor_();
  const p = PropertiesService.getScriptProperties(); if (!baseP_('BASE_URL')) throw new Error('Falta BASE_URL.'); if (baseP_('BASE_SECRETO')) throw new Error('Ya está preparada.');
  const s = [1, 2, 3, 4].map(() => Utilities.getUuid().replace(/-/g, '')).join(''), r = JSON.parse(UrlFetchApp.fetch(baseP_('BASE_URL') + '/clave', { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: JSON.stringify({ s: s }) }).getContentText());
  if (!r.ok) throw new Error(r.error); p.setProperty('BASE_SECRETO', s); p.setProperty('BASE_CREW', 'Admin');
  if (!baseSinc_(Object.keys(BASE_TABLAS), true)) throw new Error('La clave quedó, pero falló la copia. Mira el registro.');
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'baseReloj').forEach(t => ScriptApp.deleteTrigger(t)); ScriptApp.newTrigger('baseReloj').timeBased().everyMinutes(10).create();
  console.log('Listo: base copiada y prendida solo para administradores.');
}
/** Etapa 2. Ejecutar solo con el visto bueno de Paolo y con la etapa 1 ya andando: copia mapa, rutas, cursos y mar, y los prende solo para administradores. Para todos: BASE_MAPA = Sí. */
function prepararMapa() { soloEditor_();
  if (!baseLista_() || !baseModo_('BASE_CREW')) throw new Error('Primero va la etapa 1 (prepararBase).');
  const p = PropertiesService.getScriptProperties(); p.setProperty('BASE_MAPA', 'Admin');
  if (!baseSinc_(Object.keys(BASE_TABLAS), true)) { p.setProperty('BASE_MAPA', ''); throw new Error('Falló la copia y quedó apagada. Mira el registro.'); }
  console.log('Listo: mapa, rutas, cursos y mar en la base, solo para administradores.');
}
/** Apaga solo la etapa 2 y borra de la base lo que era de ella. Crew y el puntaje siguen. */
function apagarMapa() { soloEditor_(); PropertiesService.getScriptProperties().setProperty('BASE_MAPA', ''); console.log(baseSinc_(Object.keys(BASE_TABLAS), true) ? 'Apagada y borrada de la base.' : 'Apagada aquí. Cloudflare no contestó: ejecútala otra vez.'); }
/** La apaga ya mismo para todos: la app vuelve a la hoja en la siguiente consulta. */
function apagarBase() { soloEditor_(); const p = PropertiesService.getScriptProperties(); p.setProperty('BASE_CREW', 'No'); try { baseManda_({ v: Date.now(), est: { modo: '' } }); console.log('Apagada.'); } catch (e) { console.log('Apagada aquí. Cloudflare no contestó; en máximo 40 minutos la app vuelve sola a la hoja. ' + e); } }
