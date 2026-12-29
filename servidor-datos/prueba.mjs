// node --experimental-sqlite servidor-datos/prueba.mjs [semilla]
// Corre los .gs de verdad sobre hojas simuladas con gente inventada y el Worker de verdad sobre SQLite, y compara cada respuesta: tienen que ser idénticas.
import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs'; import vm from 'node:vm'; import crypto from 'node:crypto'; import A from 'node:assert/strict';
const D = new URL('.', import.meta.url), G = new URL('../apps-script/', D), T = fs.mkdtempSync('/tmp/datos-') + '/worker.mjs'; fs.copyFileSync(new URL('worker.js', D), T); const W = (await import(T)).default;
let sem = Number(process.argv[2]) || 7; const az = () => { sem = (sem * 1103515245 + 12345) % 2147483648; return sem / 2147483648; }, ent = n => Math.floor(az() * n), de = l => l[ent(l.length)], si = p => az() < p;
let ahora = Date.UTC(2027, 0, 7, 18); const RD = Date; globalThis.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(ahora); } static now() { return ahora; } };

/* D1 sobre SQLite */
const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(new URL('esquema.sql', D), 'utf8')); let consultas = 0, escritas = 0;
const st = (q, v = []) => { const go = () => { consultas++; const s = db.prepare(q); if (/^\s*SELECT|RETURNING/i.test(q)) return s.all(...v); escritas += Number(s.run(...v).changes); return []; }; return { bind: (...x) => st(q, x), first: async () => go()[0] ?? null, all: async () => ({ results: go() }), _go: go }; };
const env = { DB: { prepare: q => st(q), batch: async l => { db.exec('BEGIN'); try { const r = l.map(x => ({ results: x._go() })); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } } };
const manda = async (cuerpo, ruta = '/') => JSON.parse(JSON.stringify(await (await W.fetch(new Request('https://base.test' + ruta, { method: 'POST', body: cuerpo }), env)).json()));

/* Google */
const H = {}, cache = {}, props = { CREW_CLAVE: 'k', BASE_URL: 'https://base.test', CREW_SEGUIR: 'Sí', CREW_MENSAJES: 'Sí', CHAT_URL: 'x', CHAT_SECRETO: 'x', MUX_TOKEN_ID: 'x', CREW_VIDEOS: 'Sí', REVISOR_CORREO: 'rev@x.co', CREW_LIMPIA: '' };
const lee = x => typeof x === 'string' ? x.replace(/^'/, '') : x;
const hoja = h => { const d = [h.slice()]; return { d, getLastRow: () => d.length, getMaxColumns: () => 30, getLastColumn: () => Math.max(...d.map(r => r.length)), appendRow: r => d.push(r.map(lee)), deleteRow: i => d.splice(i - 1, 1), getRange: (r, c, nr = 1, nc = 1) => ({ getValues: () => d.slice(r - 1, r - 1 + nr).map(x => Array.from({ length: nc }, (_, i) => x[c - 1 + i] ?? '')), getValue: () => d[r - 1][c - 1] ?? '', setValue: v => { d[r - 1][c - 1] = lee(v); }, setValues: V => V.forEach((x, i) => x.forEach((y, j) => { (d[r - 1 + i] = d[r - 1 + i] || [])[c - 1 + j] = lee(y); })), clearContent() {} }) }; };
const cola = []; let caido = false; const sg = a => [...a].map(x => x > 127 ? x - 256 : x), us = a => typeof a === 'string' ? a : Buffer.from(a.map(x => x & 255));
const g = { console: { log() {}, error: (...x) => { if (!caido) console.error(...x); } }, Date: globalThis.Date, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; }, getAll: l => Object.fromEntries(l.filter(k => k in cache).map(k => [k, cache[k]])), putAll: o => { Object.assign(cache, o); } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, SpreadsheetApp: { flush() {} }, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create() {} }) }) }) },
  UrlFetchApp: { fetch: (u, o) => { if (caido) throw Error('sin red'); A.ok(u.startsWith('https://base.test/')); cola.push([o.payload, new URL(u).pathname]); return { getResponseCode: () => 200, getContentText: () => '{"ok":true}' }; } },
  Utilities: { Charset: { UTF_8: 'u' }, DigestAlgorithm: { MD5: 'md5' }, getUuid: () => crypto.randomUUID(), base64Encode: b => Buffer.from(us(b)).toString('base64'), base64EncodeWebSafe: b => Buffer.from(us(b)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), computeHmacSha256Signature: (a, b) => sg(crypto.createHmac('sha256', us(b)).update(us(a)).digest()), computeDigest: (d, a) => sg(crypto.createHash(d).update(us(a)).digest()), formatDate: d => new RD(+d - 18e6).toISOString().slice(0, 16).replace('T', ' ') },
  ZONA: 'x', norm_: s => String(s || '').trim().toLowerCase(), dig_: s => String(s || '').replace(/\D/g, '').slice(-10), hoja_: (n, h) => H[n] = H[n] || hoja(h), H: n => H[n] = H[n] || hoja(['Fecha']), si_: v => /^s[ií]/i.test(String(v).trim()), hoy_: () => new RD(ahora - 18e6).toISOString().slice(0, 16).replace('T', ' '),
  esAdmin_: u => u.correo === 'adm@x.co', POST_COLS: 14, fmtF_: v => String(v || ''), pushAdmins_() {}, filas_: () => gente.map(x => x.slice()), nombreCorto_: f => { const p = String(f[3] || '').trim().split(/\s+/)[0] || '', a = String(f[4] || '').trim(); return p + (a ? ' ' + a[0].toUpperCase() + '.' : ''); },
  conSesion_: (t, f) => { const x = gente.find(y => y[2] === t); return f({ codigo: x[2], nombre: x[3], correo: x[6] }); }, genteFilas_: () => [], genteCodigos_: () => [] };
g.filasPost_ = () => { const h = g.H('postulaciones'), n = h.getLastRow(); return n < 2 ? [] : h.getRange(2, 1, n - 1, 14).getValues(); };
g.postObj_ = r => ({ f: String(r[0]), nombre: r[1], empresa: r[2], ciudad: r[4], celular: String(r[5]), correo: r[6], mensaje: r[7], estado: r[8], codigo: r[9], fRev: String(r[11] || ''), idProv: r[12] });
g.crewAvisar_ = () => {};
const N = Number(process.env.GENTE) || 40, NOM = ['Ana', 'Ñoño', 'Caro', 'José', 'Álvaro', 'Mario', 'Sara', 'Óscar'], gente = Array.from({ length: N }, (_, i) => { const r = Array(16).fill(''); r[0] = '2026-12-' + (10 + i % 20) + ' 10:0' + i % 10; r[2] = 'WA-' + String(1000 + i); r[3] = de(NOM) + ' ' + 'x'.repeat(i % 3); r[4] = si(.9) ? de(['Ruiz', 'díaz', 'Ñañez']) : ''; r[5] = '300' + i; r[8] = de(['Cartagena', 'cartagena ', 'Bogotá', 'San Andres', '']); r[6] = i === 0 ? 'adm@x.co' : i === 1 ? 'rev@x.co' : `p${i}@x.co`; r[13] = i > 5 && si(.4) ? 'wa-' + (1000 + ent(6)) : ''; return r; });
vm.createContext(g); const arch = f => fs.readFileSync(new URL(f, G), 'utf8'), corre = x => vm.runInContext(x, g);
corre(['Crew.gs', 'CrewVideo.gs', 'CrewBuscar.gs', 'CrewSeguir.gs', 'CrewReto.gs', 'CrewChat.gs', 'CrewGrupos.gs', 'CrewGuardar.gs', 'CrewVistas.gs', 'Zarpes.gs', 'Puntos.gs', 'RutasGente.gs', 'Cursos.gs', 'Referidos.gs', 'Juego.gs', 'Base.gs'].map(arch).join('\n') + '\ncrewRevisaIA_ = () => ({ ok: true, personas: false }); crewAvisar_ = () => {}; chatSinc_ = () => true; crewFotoGuardar_ = () => 0; enviarAviso_ = () => ({});');
const llama = (f, ...a) => JSON.parse(JSON.stringify(corre(f)(...a) ?? null)), pone = (h, ...r) => corre(h).appendRow(r), cods = gente.map(x => x[2]), cu = c => llama('crewPid_', c);
const vacia = async () => { while (cola.length) { const [c, r] = cola.shift(), x = await manda(c, r); A.ok(x.ok, JSON.stringify(x)); } };

/* datos inventados */
const M = Number(process.env.PUBS) || 160, id = (p, i) => p + '-' + String(i).padStart(9, '0'), hace = d => ahora - Math.floor(az() * d * 864e5) - 1000, EST = ['Publicado', 'Publicado', 'Publicado', 'Publicado', 'Publicado', 'Publicado', 'En revisión', 'Escondido', 'Quitado', 'Borrado'], pubs = [], coms = [];
cods.forEach(c => { if (si(.7)) pone("crewH_('a')", c, 'n', 'f', 't'); if (si(.3)) pone('crewPerfHoja_()', c, 'CF-' + c.slice(3) + 'abc', si(.8) ? 'Capi ' + c.slice(-2) : '', si(.6) ? 1700000 + ent(99) : '', 'f', ''); if (si(.2)) pone('crewAmigosH_()', c, 'f'); });
for (let i = 0; i < M; i++) { const tipo = de(['foto', 'foto', 'foto', 'texto', 'historia', 'video']), c = de(cods), p = [id('CR', i), 'f', c, 'Nombre ' + c.slice(-2), tipo, de(['Hola "mar" 🌊', '', "l'agua", '3-4']), de(['Barú', '', 'Cholón']), tipo === 'foto' ? 0 : tipo === 'historia' && si(.4) ? 'video' : '', de([1, .75, 1.33]), tipo === 'foto' && si(.7) ? 'Sí' : 'No', 'No', de(EST), si(.1) ? 'motivo' : '', '', tipo === 'historia' ? hace(2) : hace(18), tipo === 'foto' && si(.2) ? 'a0,a0' : '', tipo !== 'historia' && si(.4) ? de(['kite', 'pesca']) + '|' + de(['', 'Cartagena', 'Tolú']) : '']; pubs.push(p); pone("crewH_('p')", ...p); if (tipo === 'video' || p[7] === 'video') pone('crewViH_()', p[0], 'f', c, '', '', '', 'ver' + i, 0, de([12, 0, 7.5]), de(['Listo', 'Listo', 'Preparando']), '', p[14], '{}'); if (tipo === 'foto' && si(.4)) pone('crewRetoFotos_()', p[0], llama('crewLunes_', p[14]), c, p[14]); }
for (let i = 0; i < M; i++) { const p = de(pubs), k = [id('CC', i), 'f', p[0], de(cods), 'Com ' + i, 'Texto  ' + i, de(EST), '', hace(10), i > 9 && si(.2) ? id('CC', ent(i)) : '']; coms.push(k); pone("crewH_('c')", ...k); }
const ya = new Set(), voto = (x, c, n) => { if (ya.has(x + c)) return; ya.add(x + c); pone("crewH_('v')", x, c, n, hace(9), de(['Sí', 'No', ''])); };
for (let i = 0; i < M * 8; i++) { const p = de(pubs), c = de(cods); if (c !== p[2]) voto(p[0], c, p[9] === 'Sí' ? ent(5) + 6 - (si(.3) ? 5 : 0) : si(.9) ? 1 : 0); if (si(.2)) voto(de(coms)[0], c, si(.9) ? 1 : 0); }
/* casos a propósito: quien publica mucho el mismo día, y dos fotos que casi empatan con pocos y con más votos */
for (let i = 0; i < 6; i++) pone("crewH_('p')", id('CR', 900 + i), 'f', cods[7], 'Nombre', 'foto', 'x', '', 0, 1, 'Sí', 'No', 'Publicado', '', '', ahora - 9e7 + i, '');
[10].forEach((n, i) => voto(id('CR', 900), cods[20 + i], n)); [9, 8, 8, 8].forEach((n, i) => voto(id('CR', 901), cods[20 + i], n));
const et = new Set(); for (let i = 0; i < M; i++) { const p = de(pubs), c = de(cods); if (c !== p[2] && !et.has(p[0] + c)) { et.add(p[0] + c); pone("crewH_('e')", p[0], c, de(['Sí', 'Sí', 'Pendiente', 'Quitada']), p[2], hace(9)); } }
for (let i = 0; i < 12; i++) { const com = si(.3), x = com ? de(coms) : de(pubs); pone("crewH_('r')", 'RC-' + i, 'f', de([com ? 'com' : 'post', com ? 'com' : 'post', 'persona']), x[0], de(cods), 'n', de(['Otra cosa', 'Sale un menor o alguien sin permiso']), de(['Pendiente', 'Resuelto']), 'c'); }
for (let i = 0; i < 14; i++) { const a = i < 2 ? '*' : de(cods), b = de(cods); if (a !== b) pone("crewH_('b')", a, b, 'CB-' + i, 'f'); }
const sgs = new Set(); for (let i = 0; i < N * 4; i++) { const a = de(cods), b = de(cods); if (a !== b && !sgs.has(a + b)) { sgs.add(a + b); pone('crewSegH_()', a, b, de(['Sí', 'Sí', 'No']), hace(5)); } }
for (let i = 0; i < 90; i++) pone('puntosHoja_()', id('PT', i), 'f', de(cods.slice(0, 12)), 'n', de(['fondeo', 'muelle']), 'Punto ' + i, 'd', 10, -75, de(['Publicado', 'Publicado', 'Publicado', 'Quitado']), '', '', hace(6));
const pv = new Set(); for (let i = 0; i < 400; i++) { const a = id('PT', ent(90)), b = de(cods); if (!pv.has(a + b)) { pv.add(a + b); pone('puntosVotosHoja_()', a, b, ent(6), hace(6)); } }
for (let i = 0; i < N; i++) pone('cursosHoja_()', '2026-12-2' + i % 10 + ' 09:3' + i % 10, de(cods), 'n', 'curso' + i % 3, 5, ent(4), de(['Sí', 'No']));
for (let i = 0; i < 6; i++) { const r = Array(16).fill(''); Object.assign(r, { 0: '2026-12-20 10:00', 1: 'Capitán ' + i, 2: 'Emp', 4: 'Cartagena', 5: '31000000' + i, 6: `p${i + 8}@x.co`, 7: 'Licencia: 1', 8: de(['Aprobado', 'En verificación']), 9: cods[i + 8], 11: '2026-12-2' + i + ' 11:00', 12: 'PR-' + i, 14: cods[ent(6)], 15: 'x' }); corre('H')('postulaciones').appendRow(r); }
{ const L = llama('crewLunes_', ahora), f = pubs.find(p => p[4] === 'foto' && p[11] === 'Publicado'); pone('crewRetoHoja_()', L - 6048e5, 'd', 'El reto anterior', '', f[0], 8.7, 5, 'f'); }

for (let i = 0; i < N * 2; i++) pone('crewGuardaH_()', de(cods), pubs[i % M][0], hace(5)); for (let i = 0; i < 60; i++) pone('crewVistasH_()', de(pubs.filter(p => p[4] === 'historia'))[0], de(cods), hace(1));
cods.forEach(c => ['kite', 'pesca', 'vela'].forEach(g => { if (si(.4)) pone('crewGrH_()', c, g, de(['Sí', 'Sí', 'No']), hace(5)); }));
for (let i = 0; i < 70; i++) pone('puntosFotosHoja_()', id('PF', i), 'f', id('PT', ent(90)), de(cods.slice(0, 8)), 0, 1, de(['Publicado', 'Publicado', 'Borrado']), '', '', '', hace(4)); for (let i = 0; i < 14; i++) pone('puntosFotosHoja_()', id('PF', 200 + i), 'f', id('PT', i), cods[7], 0, 1, 'Publicado', '', '', '', ahora - 9e7 + i);

for (let i = 0; i < 40; i++) pone('rutasHoja_()', id('RT', i), 'f', i < 6 ? cods[7] : de(cods.slice(0, 10)), 'n', i % 5 ? 'Ruta ' + i : 'Ruta secreta', 'd', '[[10.1234,-75.4321],[10.2,-75.5]]', i % 5 ? 'Todos' : 'Enlace', i < 6 || si(.8) ? 'Publicada' : 'Quitada', '', '', i < 6 ? ahora - 9e7 + i : hace(5), si(.3) ? hace(2) : '');
const rvs = new Set(); for (let i = 0; i < 300; i++) { const a = id('RT', ent(40)), b = de(cods); if (!rvs.has(a + b)) { rvs.add(a + b); pone('rutasVotosHoja_()', a, b, ent(6), hace(4)); } }

/* preparar y comparar */
let n = 0, tG = 0, tW = 0;
const pase = c => JSON.stringify({ ...llama('appBasePase', c) }), PA = {}; const lee1 = async (c, fn, ...args) => { PA[c] = PA[c] || JSON.parse(pase(c)); return manda(JSON.stringify({ pase: PA[c].pase, fn, args })); };
const orden = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, orden(o[k])])) : Array.isArray(o) ? o.map(orden) : o;
const igual = async (c, fn, ...args) => { let a = performance.now(); const x = llama(fn, c, ...args); if (fn === 'appCrew') delete x.zarpes; tG += performance.now() - a; a = performance.now(); const y = await lee1(c, fn, ...args); tW += performance.now() - a; n++; if (process.env.VER) try { A.deepEqual(orden(y.r), orden(x)); } catch (e) { for (const k in x) if (JSON.stringify(orden(x[k])) !== JSON.stringify(orden(y.r[k]))) console.log(k, 'HOJA', JSON.stringify(orden(x[k])).slice(0, 400), '\nBASE', JSON.stringify(orden(y.r[k])).slice(0, 400)); } A.deepEqual(orden(y.r), orden(x), `${fn} ${c} ${args}`); return x; };
const todo = async L => { for (const c of L) {
  let m = await igual(c, 'appCrew', 0), v = 0; while (m.mas && v++ < 4) m = await igual(c, 'appCrew', m.lista.at(-1).f);
  await igual(c, 'appCrew', 0, 'guardadas'); for (const g of ['kite|', 'kite|Cartagena', 'pesca|Tolú', 'vela|Marte', 'surf|', 'golf|']) { const r = await igual(c, 'appCrew', 0, 'G:' + g); if (r.mas) await igual(c, 'appCrew', r.lista.at(-1).f, 'G:' + g); }
  await igual(c, 'appCrew', 0, 'SIG'); await igual(c, 'appJuego'); await igual(c, 'appCrewPersonas'); await igual(c, 'appCrew', 0, de(pubs)[0]); await igual(c, 'appCrew', 0, 'CR-noexiste0');
  for (const o of [c, de(cods), de(cods), cods[1]]) { const r = await igual(c, 'appCrew', 0, cu(o)); if (r.mas) await igual(c, 'appCrew', r.lista.at(-1).f, cu(o)); await igual(c, 'appCrewSeguidores', cu(o)); } await igual(c, 'appCrew', 0, 'CU-' + 'f'.repeat(18)); } };
A.deepEqual(await manda(JSON.stringify({ pase: 'a.b', fn: 'appCrew' })), { base: false, pase: true });
llama('prepararBase'); await vacia(); A.throws(() => llama('prepararBase')); A.equal((await manda(JSON.stringify({ s: 'ab'.repeat(40) }), '/clave')).ok, false);
A.equal(llama('appBasePase', cods[5]).ok, false); A.equal(llama('appBasePase', cods[0]).ok, true); await igual(cods[0], 'appCrew', 0);   // en "Admin" solo entra el administrador
props.BASE_CREW = 'Sí'; llama('baseReloj'); await vacia(); await todo(cods);
for (const [k, v] of [['CREW_VIDEOS', 'Admin'], ['CREW_SEGUIR', ''], ['CREW_SEGUIR', 'Admin']]) { props[k] = v; llama('baseReloj'); await vacia(); for (const c of cods.slice(0, 4)) { await igual(c, 'appCrew', 0); await igual(c, 'appCrew', 0, cu(de(cods))); } } Object.assign(props, { CREW_VIDEOS: 'Sí', CREW_SEGUIR: 'Sí' });
/* freno de Mux: los videos en pausa se ven igual por los dos lados */
props.CREW_GASTO = JSON.stringify({ t: ahora, nivel: 3 }); llama('baseReloj'); await vacia(); A.ok(db.prepare("SELECT COUNT(*) n FROM pub WHERE vid='*'").get().n > 0); for (const c of cods.slice(0, 6)) await igual(c, 'appCrew', 0);
delete props.CREW_GASTO; llama('baseReloj'); await vacia(); await igual(cods[1], 'appCrew', 0);

/* nada que no deba salir */
const volcado = ['persona', 'pub', 'voto', 'com', 'etiq', 'rep', 'blq', 'sigue', 'guarda', 'vista', 'grupo', 'pfoto', 'ruta', 'rvoto', 'punto', 'pvoto', 'logro', 'estado'].map(t => JSON.stringify(db.prepare('SELECT * FROM ' + t).all())).join(''); A.ok(!/secreta|75\.4321|WA-|@|"300\d+"|"3100000/.test(volcado));

/* la app hace cosas: cada una pasa por la hoja, llega a la base y se tiene que leer igual */
llama('baseReloj'); await vacia(); escritas = 0; llama('baseReloj'); await vacia(); A.ok(escritas <= 40, 'repasar sin cambios no debe reescribir datos: ' + escritas);
const hace1 = async (fn, c, ...a) => { ahora += 5000; const r = llama(fn, c, ...a); A.equal(llama('baseDespues_', fn, r), r.ok === false ? null : true); await vacia(); return r; };
const vivos = cods.slice(2).filter(c => !llama('crewSuspendido_', c)), foto = 'data:image/jpeg;base64,AAAA'; let hechos = 0;
for (let i = 0; i < 60; i++) {
  const c = de(vivos), p = de(pubs), r = await de([() => hace1('appCrewPublicar', c, { id: id('CR', 5000 + i), tipo: de(['foto', 'texto', 'historia']), t: 'Una historia larga ' + i, lu: 'Barú', foto, acepta: true, reto: si(.3), gr: de(['', 'kite', 'surf']), gc: de(['', 'Cartagena']) }), () => hace1('appCrewVotar', c, p[0], p[9] === 'Sí' ? 1 + ent(10) : ent(2), true), () => hace1('appCrewComentar', c, { id: id('CC', 5000 + i), post: p[0], t: '¡Qué bien!', acepta: true }), () => hace1('appCrewComCool', c, de(coms)[0], si(.6)), () => hace1('appCrewBorrar', p[2], 'post', p[0]), () => hace1('appCrewBloquear', c, 'post', p[0]), () => hace1('appCrewReportar', c, 'post', p[0], 'Otra cosa'), () => hace1('appCrewSeguir', c, cu(de(cods)), si(.6), true), () => hace1('appCrewEntrar', c, true), () => hace1('appCrewGuardar', c, p[0], si(.7)), () => hace1('appCrewGrupo', c, de(['kite', 'vela']), si(.6)), () => hace1('appCrewVio', c, pubs.filter(x => x[4] === 'historia').map(x => x[0]).slice(0, 40)), () => hace1('appCrewEditar', p[2], p[0], { t: 'Texto cambiado ' + i, lu: 'Barú', gr: de(['', 'pesca']), gc: 'Tolú' }), () => hace1('appCrewPerfilGuardar', c, { apodo: 'Marea ' + i, acepta: true }), () => hace1('appCrewRetoTema', cods[0], 'proxima', 'Tema ' + i)])();
  hechos += r.ok ? 1 : 0; await igual(c, 'appCrew', 0); await igual(c, 'appJuego'); await igual(de(cods), 'appCrew', 0); await igual(c, 'appCrew', 0, 'guardadas'); await igual(c, 'appCrew', 0, 'G:kite|Cartagena'); await igual(p[2], 'appCrew', 0);
}
{ const f = corre("crewH_('b')").d.slice(1).find(r => r[0] !== '*'); await hace1('appCrewBloqueados', f[0], f[2]); }   // borra una fila: todas las de abajo se corren
await todo(cods.slice(0, 8)); A.ok(hechos > 25, 'muy pocas acciones salieron: ' + hechos);

/* fallas: la app tiene que volver a la hoja */
caido = true; { const r = llama('appCrewVotar', vivos[0], pubs.find(p => p[2] !== vivos[0] && p[11] === 'Publicado' && p[9] === 'Sí' && p[4] === 'foto')[0], 9); A.equal(llama('baseDespues_', 'appCrewVotar', { ok: true }), false); } caido = false; llama('baseReloj'); await vacia(); await igual(vivos[0], 'appCrew', 0);
{ corre("crewH_('v')").appendRow(['CR-x', cods[3], 1, ahora, 'No']); llama('baseSinc_', ['voto']); const tarde = cola.splice(0); ahora += 1000; corre("crewH_('v')").d.pop(); llama('baseSinc_', ['voto']); await vacia(); for (const [c, r] of tarde) await manda(c, r); A.equal(db.prepare("SELECT COUNT(*) AS n FROM voto WHERE id='CR-x'").get().n, 0); }   // lo viejo que llega tarde no pisa lo nuevo
A.equal(db.prepare('SELECT COUNT(*) AS n FROM voto').get().n, corre("crewH_('v')").d.length - 1);
props.CREW_CERRADA = 'Sí'; llama('baseReloj'); await vacia(); A.deepEqual(await lee1(cods[0], 'appCrew', 0), { base: false }); props.CREW_CERRADA = ''; llama('baseReloj'); await vacia();
A.deepEqual(await lee1(cods[0], 'appDatos'), { base: false }); A.deepEqual(await lee1(cods[0], 'constructor'), { base: false });
{ const p = JSON.parse(pase(cods[0])).pase; A.ok((await manda(p, '/interno')).ok === false); A.equal((await manda(JSON.stringify({ pase: p.slice(0, -3) + 'abc', fn: 'appCrew' }))).pase, true); }
ahora += 41 * 6e4; A.deepEqual(await lee1(cods[0], 'appCrew', 0), { base: false, vieja: true }); llama('baseReloj'); await vacia(); await igual(cods[0], 'appCrew', 0);
llama('apagarBase'); await vacia(); A.equal((await lee1(cods[0], 'appCrew', 0)).base, false); A.equal(llama('baseDespues_', 'appCrewVotar', { ok: true }), null);
props.BASE_CREW = 'Sí'; ahora += 1000; llama('baseReloj'); await vacia(); ahora += 7 * 864e5; llama('baseReloj'); await vacia(); A.equal((await lee1(cods[0], 'appCrew', 0)).pase, true);   // el pase se vence
gente.splice(5, 1); PA[cods[5]] = JSON.parse(pase(cods[6])); llama('baseReloj'); await vacia(); A.equal(db.prepare('SELECT COUNT(*) AS n FROM persona').get().n, gente.length);
console.log(`base: bien · ${n} respuestas idénticas · ${hechos} cambios · consultas SQL ${consultas}`);
