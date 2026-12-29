// node --experimental-sqlite servidor-chat/prueba.mjs  · corre el Worker de verdad sobre SQLite
import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs'; import crypto from 'node:crypto'; import A from 'node:assert';
const D = new URL('.', import.meta.url), T = fs.mkdtempSync('/tmp/chat-') + '/worker.mjs'; fs.copyFileSync(new URL('worker.js', D), T); const W = (await import(T)).default;
const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(new URL('esquema.sql', D), 'utf8'));
const st = (q, v = []) => { const go = () => { const s = db.prepare(q); return /^\s*SELECT|RETURNING/i.test(q) ? s.all(...v) : (s.run(...v), []); }; return { bind: (...x) => st(q, x), first: async () => go()[0] ?? null, all: async () => ({ results: go() }), run: async () => ({ results: go() }), _go: go }; };
const S3 = 'a3'.repeat(40), env = { DB: { prepare: q => st(q), batch: async l => l.map(x => ({ results: x._go() })) } };
const firma = o => { const c = Buffer.from(JSON.stringify(o)).toString('base64url'); return c + '.' + crypto.createHmac('sha256', S3).update(c).digest('base64url'); };
const avisos = []; globalThis.fetch = async (u, o) => { avisos.push(JSON.parse(Buffer.from(JSON.parse(o.body).args[0].split('.')[0], 'base64url'))); return {}; };
let ahora = Date.now(); Date.now = () => ahora; const min = n => { ahora += n * 6e4; };
const cu = n => 'CU-' + String(n).repeat(18), N = { 1: 'Ana R.', 2: 'Ñoño P.', 3: 'Caro' }, per = n => ({ u: cu(n), q: N[n], av: '', cap: n === 1 });
const pase = n => firma({ k: 'pase', ...per(n), exp: ahora + 36e5 }), abrir = (a, b, directo, t) => firma({ k: 'abrir', de: cu(a), para: cu(b), directo, t, per: per(b), exp: ahora + 1e5 });
const w = []; const manda = async (cuerpo, ruta = '/') => { const r = await W.fetch(new Request('https://chat.test' + ruta, { method: 'POST', body: cuerpo }), env, { waitUntil: p => w.push(p) }); await Promise.all(w.splice(0)); return r.json(); };
const pide = (n, fn, b, x = {}) => manda(JSON.stringify({ pase: pase(n), fn, con: b && cu(b), ...x })), int = (op, x = {}) => manda(firma({ k: 'int', op, exp: ahora + 1e4, ...x }), '/interno');
let k = 0; const id = () => 'CM-prueba000' + (++k), env1 = (a, b, t, x) => pide(a, 'enviar', b, { id: id(), t, ...x });
let r;
// la clave se registra una sola vez
A(!(await manda('{"s":"corta"}', '/clave')).ok); A(!(await int('reportes')).ok); { const c = JSON.stringify({ s: S3, app: 'https://script.google.com/macros/s/AKf-x_1/exec?api=1' }); A((await manda(c, '/clave')).ok); A(!(await manda(c.replace('a3', 'b3'), '/clave')).ok); }
// firmas
A((await manda(JSON.stringify({ pase: pase(1).slice(0, -3) + 'abc', fn: 'lista' }))).pase); A((await manda(JSON.stringify({ pase: firma({ k: 'aviso', ...per(1), exp: ahora + 1e5 }), fn: 'lista' }))).pase); A((await manda(JSON.stringify({ pase: firma({ k: 'pase', ...per(1), exp: ahora - 1 }), fn: 'lista' }))).pase);
A.equal((await manda(pase(1), '/interno')).error, 'No autorizado.'); A.equal((await pide(1, 'constructor', 2)).error, 'No autorizado.');
// solicitud
A((await env1(1, 2, 'hola')).abrir); A((await env1(1, 2, 'hola', { abrir: abrir(3, 2, true) })).abrir);
r = await env1(1, 2, 'otra cosa', { abrir: abrir(1, 2, false, 'Hola, ¿dónde fondeaste?') }); A.equal(r.est, 'espera'); A.equal(r.m.t, 'Hola, ¿dónde fondeaste?'); A.equal(avisos.length, 1); A(avisos[0].sol);
A((await env1(1, 2, 'insisto')).abrir); A((await env1(1, 2, 'insisto', { abrir: abrir(1, 2, false, 'x') })).espera);
r = await pide(2, 'lista'); A.equal(r.sol.length, 1); A.equal(r.l.length, 0); A.equal(r.sol[0].q, 'Ana R.'); A.equal(r.sol[0].n, 1);
r = await pide(1, 'lista'); A(r.l[0].espera); A.equal(r.l[0].q, 'Ñoño P.'); A.equal(r.l[0].n, 0);
// no acepta: quien escribió no se entera; si luego lo siguen, entra directo
A((await pide(1, 'responder', 2, { si: true })).ido); A((await pide(2, 'responder', 1, { si: false })).ok); A.equal((await pide(2, 'lista')).sol.length, 0); A((await pide(1, 'lista')).l[0].espera); A.equal((await pide(1, 'leer', 2)).est, 'espera'); A.equal((await pide(2, 'leer', 1)).est, 'nueva');
A((await env1(1, 2, 'x', { abrir: abrir(1, 2, false, 'x') })).espera); A.equal((await env1(1, 2, 'ahora sí', { abrir: abrir(1, 2, true) })).est, 'abierta');
// leer, nuevos, repetido
r = await pide(2, 'lista'); A.equal(r.l[0].n, 2); r = await pide(2, 'leer', 1); A.deepEqual(r.l.map(m => m.mio), [false, false]); A.equal((await pide(2, 'lista')).l[0].n, 0);
const u = id(); r = await pide(2, 'enviar', 1, { id: u, t: 'Barú 🌊' }); A.equal((await pide(2, 'enviar', 1, { id: u, t: 'Barú 🌊' })).m.n, r.m.n); A.equal((await pide(1, 'leer', 2, { desde: 2 })).l[0].t, 'Barú 🌊');
A.equal((await pide(3, 'leer', 1)).l.length, 0);
// avisos: ninguno con la conversación abierta, uno hasta que lea o pasen 10 minutos
let a = avisos.length; await env1(2, 1, 'a'); A.equal(avisos.length, a); min(2); await env1(2, 1, 'b'); await env1(2, 1, 'c'); A.equal(avisos.length, a + 1); min(11); await env1(2, 1, 'd'); A.equal(avisos.length, a + 2); await pide(1, 'leer', 2); min(2); await env1(2, 1, 'e'); A.equal(avisos.length, a + 3);
// borrar lo mío
let cam = (await pide(1, 'leer', 2)).cam; await pide(1, 'borrar', 2, { id: u }); A.equal((await pide(1, 'leer', 2)).cam, cam); await pide(2, 'borrar', 1, { id: u }); r = await pide(1, 'leer', 2); A.equal(r.cam, cam + 1); A.equal(r.l.find(m => m.id === u).t, null);
// reportes
A((await int('reportar', { de: cu(1), contra: cu(2), mot: 'Es ofensivo' })).ok); A((await int('reportar', { de: cu(1), contra: cu(2), mot: 'x' })).ya); r = await int('reportes'); A.equal(r.l.length, 1); A.equal(r.l[0].qcontra, 'Ñoño P.'); A(r.l[0].l.some(m => m.suyo)); A.equal((await int('resolver', { id: r.l[0].id })).contra, cu(2)); A.equal((await int('reportes')).l.length, 0);
// bloqueo y suspensión
await int('sinc', { l: [[cu(2), cu(1)]] }); A((await env1(1, 2, 'x')).ido); A((await env1(2, 1, 'x')).ido); A.equal((await pide(1, 'lista')).l.length, 0); A((await pide(1, 'leer', 2)).ido);
await int('sinc', { l: [['*', cu(1)]] }); A((await env1(1, 2, 'x')).ido); A.equal((await pide(2, 'lista')).l.length, 0); await int('sinc', { l: [] }); A.equal((await pide(1, 'lista')).l.length, 1);
// páginas
for (let i = 0; i < 50; i++) await env1(1, 2, 'm' + i); r = await pide(2, 'leer', 1); A.equal(r.l.length, 40); A(r.mas); A.equal((await pide(2, 'leer', 1, { antes: r.l[0].n })).l.at(-1).n, r.l[0].n - 1);
// quitar: vuelve si escriben; si los dos la quitan, se borra
await pide(1, 'quitar', 2); A.equal((await pide(1, 'lista')).l.length, 0); await env1(2, 1, 'sigo aquí'); A.equal((await pide(1, 'leer', 2)).l.length, 1); await pide(1, 'quitar', 2); await pide(2, 'quitar', 1); A.equal(db.prepare('SELECT COUNT(*) c FROM msg').get().c, 0);
// topes
let s = 0; for (let i = 0; i < 12; i++) { db.exec('DELETE FROM conv'); if ((await env1(3, 1, 'x', { abrir: abrir(3, 1, false, 'hola') })).ok) s++; } A.equal(s, 10);
// eliminar la cuenta
await env1(1, 2, 'x', { abrir: abrir(1, 2, true) }); await int('borrar', { u: cu(1) }); A.equal(db.prepare('SELECT COUNT(*) c FROM conv').get().c, 0); A.equal(db.prepare("SELECT COUNT(*) c FROM gente WHERE u=?").get(cu(1)).c, 0);
// si la base falla, no se cae
console.error = () => {}; env.DB = { prepare() { throw Error('cupo') } }; A(/no están disponibles/.test((await pide(1, 'lista')).error));
console.log('mensajes, servidor: todo bien');
