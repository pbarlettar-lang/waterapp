/**
 * Water App – base de datos. Etapa 1: Crew y puntaje. Etapa 2: mapa, rutas, cursos y mar. Corre en Cloudflare (Worker "waterapp-datos" + base D1 "waterapp-datos").
 *
 * En esta etapa la hoja de Google sigue siendo la principal: todo se guarda allá, Apps Script (Base.gs) manda aquí cada cambio y la app
 * lee de aquí porque es mucho más rápido. Si algo falla, la app vuelve sola a la hoja.
 *
 * Papeles firmados con la clave que solo conocen los dos servidores (igual que servidor-chat):
 *   - base: quién soy (mi CU- y mi nombre corto). Lo da appBasePase y dura 7 días. Aquí solo se lee; nada se cambia con él.
 *   - int:  órdenes de Apps Script. Dura 2 minutos.
 * Las respuestas son idénticas a las de las funciones de F (etapa 1: Crew y puntaje) y F2 (etapa 2: mapa, rutas, cursos y mar): prueba.mjs las compara una por una.
 * Si se cambia una de esas funciones, hay que cambiarla también aquí.
 *
 * Se configura en Cloudflare: DB (la base D1, creada con esquema.sql). La clave la registra prepararBase() UNA vez.
 */
const COLS = {
  persona: 'u,nom,ap,av,cap,est,dentro,acepto,amigo,adm,ciu,cp', pub: 'id,u,q,tipo,t,lu,p,nota,est,mot,f,x,vid,dur,g,gc,pv,casa', voto: 'id,u,n,f,ver', com: 'id,post,u,q,t,est,f,a', etiq: 'post,u,est,de,f',
  rep: 'tipo,id,de,est,sin', blq: 'a,b', sigue: 'a,b,si,f', retofoto: 'id,sem', noti: 'id,te,me,en,pu,re', guarda: 'u,id,f', vista: 'id,n', grupo: 'u,g,si', pfoto: 'punto,u,est,f,id,p', ruta: 'id,u,t,f,ve,d,p,q', rvoto: 'id,u,a,f', punto: 'id,u,ti,t,est,f,d,lat,lon,q', pvoto: 'id,u,a,f', logro: 'u,k,n,f,a,id,t',
  gente: 'u,q,av,n,s', pasa: 'x', total: 'u,n', reporta: 'id,u', curso: 'u,k,n', cvis: 'u', tope: 'u,q,n,cap', mar: 'u,z,si', pron: 'z,dia,x'
};
for (const t in COLS) COLS[t] = COLS[t].split(',');
const VIEJA = 40 * 6e4;   // Apps Script pone todo al día cada 10 minutos: si pasan 40 sin noticias, la app vuelve a la hoja
const CREW = { MIN: 1, BAJA: 6, PAGINA: 12 }, JUEGO = { crew: 5, crewDia: 3, cool: 1, coolMax: 20, hacer: 1, hacerDia: 5, foto: 2, fotoDia: 5 }, PUNTAJE = { punto: 10, alDia: 5, voto: 2, votos: 10 }, RUTA = { ruta: 10, alDia: 3, voto: 2, votos: 10 }, MALO = { n: 3, prom: 2.5 }, RANGOS = [0, 100, 300, 800, 2000, 5000], PUNTOS_MAX = 1500, RUTAS_LISTA = 300;
const GRUPOS = ['kite', 'pesca', 'buceo', 'vela', 'surf'], CIUDADES = ['Barranquilla', 'Cartagena', 'Santa Marta', 'San Andrés', 'Coveñas', 'Tolú', 'Guatapé'];   // iguales a CrewGrupos.gs
const CU = /^CU-[a-f0-9]{18}$/, DIA = 864e5, SEM = 6048e5;

const enc = new TextEncoder(), dec = new TextDecoder(), J = JSON.stringify;
const deB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
let llave = null;   // no cambia nunca: prepararBase la registra una sola vez
async function leerFirma(env, x, k) {
  try {
    const [c, f] = String(x || '').split('.'); if (!c || !f) return null;
    if (!llave) { const q = await env.DB.prepare('SELECT s FROM clave WHERE id=1').first(); if (!q) return null; llave = await crypto.subtle.importKey('raw', enc.encode(q.s), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']); }
    if (!await crypto.subtle.verify('HMAC', llave, deB64(f), enc.encode(c))) return null;
    const o = JSON.parse(dec.decode(deB64(c))); return o.k === k && o.exp > Date.now() ? o : null;
  } catch (e) { return null; }
}
async function registrar(env, x) {
  let d; try { d = JSON.parse(x); } catch (e) { d = {}; } if (!/^[a-f0-9]{64,200}$/.test(d.s || '')) return { ok: false, error: 'No autorizado.' };
  const r = await env.DB.prepare('INSERT INTO clave (id,s) VALUES (1,?) ON CONFLICT(id) DO NOTHING RETURNING id').bind(d.s).first(); return r ? { ok: true } : { ok: false, error: 'Ya estaba registrada.' };
}

/* ---------- lo que manda Apps Script ---------- */
/** d: { v: cuándo se leyó la hoja, l: [{ t: tabla, d: primera fila, n: cuántas abarca, F: filas }], tot: { tabla: cuántas filas hay }, est: estado general }.
 *  Solo escribe lo que cambió. Si llega tarde algo más viejo que lo guardado, no lo toca. */
async function poner(db, d) {
  const L = (d.l || []).filter(x => COLS[x.t]), T = Object.keys(d.tot || {}).filter(t => COLS[t]), A = [];
  const viejo = async (t, k) => { const r = await db.prepare('SELECT v FROM trozo WHERE t=? AND d=?').bind(t, k).first(); return r && r.v > d.v; };
  const marca = (t, k) => A.push(db.prepare('INSERT INTO trozo (t,d,v) VALUES (?,?,?) ON CONFLICT(t,d) DO UPDATE SET v=excluded.v WHERE excluded.v>v').bind(t, k, d.v));
  for (const x of L) {
    if (await viejo(x.t, x.d)) continue; const C = COLS[x.t];
    const hay = {}; (await db.prepare(`SELECT * FROM ${x.t} WHERE fila>=? AND fila<?`).bind(x.d, x.d + x.n).all()).results.forEach(r => { hay[r.fila] = J(C.map(c => r[c])); });
    const cambia = x.F.map((f, i) => [x.d + i, ...f]).filter(f => hay[f[0]] !== J(f.slice(1)));
    if (cambia.length) A.push(db.prepare(`INSERT INTO ${x.t} (fila,${C}) SELECT ${[0, ...C].map((_, i) => `json_extract(value,'$[${i}]')`)} FROM json_each(?) WHERE true ON CONFLICT(fila) DO UPDATE SET ${C.map(c => `${c}=excluded.${c}`)}`).bind(J(cambia)));
    marca(x.t, x.d);
  }
  for (const t of T) if (!await viejo(t, -1)) { A.push(db.prepare(`DELETE FROM ${t} WHERE fila>?`).bind(d.tot[t])); marca(t, -1); }
  if (d.est) A.push(db.prepare('INSERT INTO estado (id,x,v) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET x=excluded.x, v=excluded.v WHERE excluded.v>=v').bind(J(d.est), d.v));
  if (A.length) await db.batch(A); return { ok: true };
}

/* ---------- Crew ---------- */
const uno = n => Math.round(n * 10) / 10, publica = (n, s) => n >= CREW.MIN && s / n >= CREW.BAJA ? uno(s / n) : 0;
const lunesDe = ms => { const d = new Date(ms - 18e6), dia = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia) + 18e6; };
/* ?1 siempre soy yo. Quienes no se ven entre sí, y lo que yo reporté */
const OCULTOS = "(SELECT b FROM blq WHERE a=?1 UNION SELECT a FROM blq WHERE b=?1 AND a<>'*')", REPORTE = "(SELECT id FROM rep WHERE de=?1 AND tipo<>'persona')";
const PUB = 'p.*, g.ap, g.av, g.cap, g.est AS estrella, COALESCE(c.n,0) AS vn, COALESCE(c.s,0) AS vs, c.id AS vhay FROM pub p LEFT JOIN persona g ON g.u=p.u LEFT JOIN cuenta c ON c.id=p.id';
const VE_ = est => `p.u NOT IN ${OCULTOS} AND p.id NOT IN ${REPORTE}${est.news ? '' : " AND p.casa<>'N'"}`,   // casa: 'N' = News, 'W' = Water Pro, '' = una persona
  casa = p => p.casa === 'W' ? { q: 'Water Pro', av: 'WP', u: p.u } : p.casa === 'N' ? { q: 'News', av: '', u: '' } : { q: p.ap || p.q, av: p.av || '', u: p.u }, MIAS = "(p.est='Publicado' OR (p.u=?1 AND p.est IN ('En revisión','Escondido','Quitado')))";
const NO = { ok: false, falta: true, error: 'No encontramos a esa persona en Crew.' }, IDO = { ok: false, falta: true, error: 'Esa publicación ya no está.' };

/** '*': videos en pausa por el freno de Mux. */
const video = (o, p) => { if (p.vid) { if (p.vid === '*') o.pausa = true; else o.vid = p.vid; o.dur = p.dur; } return o; };
/** Convierte las publicaciones de la base en lo que espera la app: trae de una vez mis votos, comentarios y etiquetas. */
async function armar(db, yo, posts) {
  const ids = J([...new Set(posts.map(p => p.id))]), C = {}, E = {}, mio = {}, guardado = {}, N = {};
  if (posts.length) {
    const [v, c, e, gu, no] = await db.batch([
      db.prepare('SELECT id,n FROM voto WHERE u=?1 AND n<>0 AND id IN (SELECT value FROM json_each(?2)) ORDER BY fila').bind(yo.u, ids),
      db.prepare(`SELECT m.id,m.post,m.u,m.q,m.t,m.f,m.a,g.ap,g.av,COALESCE(c.n,0) AS vn,(SELECT n FROM voto WHERE id=m.id AND u=?1 AND n<>0 ORDER BY fila DESC LIMIT 1) AS mv FROM com m LEFT JOIN persona g ON g.u=m.u LEFT JOIN cuenta c ON c.id=m.id
        WHERE m.post IN (SELECT value FROM json_each(?2)) AND m.est='Publicado' AND m.u NOT IN ${OCULTOS} AND m.id NOT IN ${REPORTE} ORDER BY m.fila`).bind(yo.u, ids),
      db.prepare(`SELECT e.post,e.u,e.est,e.de,g.nom,g.ap FROM etiq e JOIN persona g ON g.u=e.u WHERE e.post IN (SELECT value FROM json_each(?2)) AND e.est IN ('Sí','Pendiente') AND g.nom<>'' AND e.u NOT IN ${OCULTOS} ORDER BY e.fila`).bind(yo.u, ids),
      db.prepare('SELECT id FROM guarda WHERE u=?1 AND id IN (SELECT value FROM json_each(?2))').bind(yo.u, ids),
      db.prepare('SELECT * FROM noti WHERE id IN (SELECT value FROM json_each(?)) ORDER BY fila').bind(J(posts.filter(p => p.casa).map(p => p.id)))
    ]);
    v.results.forEach(r => { mio[r.id] = r.n; }); gu.results.forEach(r => { guardado[r.id] = 1; }); no.results.forEach(r => { N[r.id] = { te: r.te, me: r.me, en: r.en, pu: r.pu, re: r.re }; });
    c.results.forEach(r => (C[r.post] = C[r.post] || []).push({ id: r.id, t: r.t, f: r.f, mio: r.u === yo.u, a: r.a, n: r.vn, v: r.mv || 0, q: r.ap || r.q, av: r.av || '', u: r.u }));
    e.results.forEach(r => (E[r.post] = E[r.post] || []).push({ u: r.u, q: r.ap || r.nom, id: r.de === yo.u ? r.u : '', est: r.est }));
  }
  return p => {
    const soy = p.u === yo.u || (!!yo.p.adm && p.casa === 'W'), w = casa(p), cs = C[p.id] || [], v = mio[p.id] || 0;
    const o = { id: p.id, ...w, cap: !!p.cap, est: p.estrella || 0, tipo: p.tipo, t: p.t, lu: p.lu, p: p.p, nota: !!p.nota, f: p.f, mio: soy, n: p.vn, v, cs: cs.slice(-40), nc: cs.length };
    if (p.x) o.x = p.x; if (guardado[p.id]) o.g = 1; if (p.g) { o.gr = p.g; o.gc = p.gc; } video(o, p);
    if (N[p.id]) o.no = N[p.id];
    if (p.nota && (soy || v)) o.prom = publica(p.vn, p.vs);
    const et = E[p.id]; if (et) { o.et = et.filter(e => e.est === 'Sí' || soy).map(e => soy ? { q: e.q, u: e.u, id: e.id, pend: e.est !== 'Sí' } : { q: e.q, u: e.u }); const m = et.find(e => e.u === yo.u); if (m) o.yoEt = m.est; }
    if (p.est !== 'Publicado') { o.estado = p.est; o.mot = p.mot; }
    return o;
  };
}
/** ¿a sigue a b? Lo que cada quien cambió manda; si no, son amigos los del primer día. A, B: columnas SQL con el CU-, y ga/gb sus personas. */
const SIGUE = (s, ga, gb) => `COALESCE(${s}.si, ${ga}.amigo AND ${gb}.amigo)`;
const relacion = (db, yo, cod) => db.prepare(`SELECT g.u,g.nom,g.ap,g.av,${SIGUE('s1', 'g', 'o')} AS lo, ${SIGUE('s2', 'o', 'g')} AS el FROM persona g JOIN persona o ON o.u=?2
  LEFT JOIN sigue s1 ON s1.a=g.u AND s1.b=?2 LEFT JOIN sigue s2 ON s2.a=?2 AND s2.b=g.u WHERE g.dentro=1 AND g.u<>?2 AND g.u NOT IN ${OCULTOS}`).bind(yo, cod);
const directo = (db, a, b) => db.prepare(`SELECT ${SIGUE('s', 'x', 'y')} AS si FROM persona x JOIN persona y ON y.u=?2 LEFT JOIN sigue s ON s.a=?1 AND s.b=?2 WHERE x.u=?1`).bind(a, b);

async function perfil(db, yo, est, una, T0) {
  const VE = VE_(est);
  const [r, g, oc] = await db.batch([
    db.prepare(`SELECT ${PUB} WHERE p.u=?2 AND p.tipo<>'historia' AND (?3 OR p.tipo<>'video') AND ${VE} AND ${MIAS} ORDER BY p.f DESC, p.fila`).bind(yo.u, una, est.vid ? 1 : 0),
    db.prepare('SELECT * FROM persona WHERE u=?').bind(una), db.prepare(`SELECT 1 AS x WHERE ?2 IN ${OCULTOS}`).bind(yo.u, una)]);
  const S = r.results, per = g.results[0], mio = una === yo.u; if ((!S.length && !per) || oc.results.length || (!S.length && !mio && !per.acepto)) return NO;
  const pub = S.filter(p => p.est === 'Publicado'), resto = T0 ? S.filter(p => p.f < T0) : S, sale = await armar(db, yo, resto.slice(0, 30)), P = per || {}, c0 = S.length && S[0].casa ? casa(S[0]) : null; let sg = null;   // c0: Water Pro o News, no se siguen ni se les escribe
  if (est.sg && !c0) { const [l, a, b] = await db.batch([relacion(db, yo.u, una), directo(db, yo.u, una), directo(db, una, yo.u)]), L = l.results; sg = { seg: L.filter(x => x.lo).length, sdos: L.filter(x => x.el).length, sigo: !mio && !!(a.results[0] || {}).si, mesigue: !mio && !!(b.results[0] || {}).si, esta: !!P.dentro }; }
  return { ok: true, persona: { u: una, q: c0 ? c0.q : P.ap || (S.length ? S[0].q : P.nom || yo.q), av: c0 ? c0.av : P.av || '', cap: !!P.cap, est: P.est || 0, mio, n: pub.length, cool: pub.reduce((s, p) => s + (p.nota ? 0 : p.vn), 0), mejor: pub.reduce((m, p) => p.nota ? Math.max(m, publica(p.vn, p.vs)) : m, 0), sg, men: !c0 && est.men }, lista: resto.slice(0, 30).map(sale), mas: resto.length > 30 };
}

async function crew(db, yo, est, args) {
  const T0 = Number(args[0]) || 0, una = String(args[1] || ''), adm = !!yo.p.adm, ahora = Date.now(), lunes = lunesDe(ahora), vid = est.vid ? 1 : 0, VE = VE_(est);
  if (/^CU-/.test(una)) return perfil(db, yo, est, una, T0);
  const muro = "p.tipo<>'historia' AND (?2 OR p.tipo<>'video') AND " + VE, sql = (q, ...x) => db.prepare(`SELECT ${PUB} WHERE ${q}`).bind(yo.u, ...x), pagina = `${muro} AND p.tipo<>'noticia' AND ${MIAS} AND (?3=0 OR p.f<?3)`, fin = ` ORDER BY p.f DESC, p.fila LIMIT ${CREW.PAGINA + 1}`;
  if (una === 'guardadas') {
    const l = (await db.prepare(`SELECT ${PUB} JOIN guarda s ON s.id=p.id AND s.u=?1 WHERE p.est='Publicado' AND ${muro} ORDER BY s.f DESC, s.fila DESC`).bind(yo.u, vid).all()).results, sale = await armar(db, yo, l);
    return { ok: true, lista: l.map(sale) };
  }
  const sig = una === 'SIG' && est.sg, gru = /^G:([a-z]+)\|(.*)$/.exec(una); if (gru) return grupo(db, yo, est, gru[1], CIUDADES.includes(gru[2]) ? gru[2] : '', T0, vid, sql, pagina, fin);
  if (una === 'NEWS') {
    if (!est.news) return { ok: false, error: 'News todavía no está abierta.' };
    const l = (await sql(`${muro} AND p.casa<>'' AND p.est='Publicado' AND (?3=0 OR p.f<?3)${fin}`, vid, T0).all()).results, a = l.slice(0, CREW.PAGINA); return { ok: true, lista: a.map(await armar(db, yo, a)), mas: l.length > CREW.PAGINA };
  }
  if (una && !sig) {
    const p = await db.prepare(`SELECT ${PUB} WHERE p.id=?2 AND p.tipo<>'historia' AND (?3 OR p.tipo<>'video') AND p.est<>'Borrado' AND (p.est='Publicado' OR p.u=?1) AND ${VE}`).bind(yo.u, una, vid).first();
    return p ? { ok: true, post: (await armar(db, yo, [p]))(p) } : IDO;
  }
  if (sig) {
    const l = (await sql(`${pagina} AND (p.u=?1 OR COALESCE((SELECT si FROM sigue WHERE a=?1 AND b=p.u), ?4 AND g.amigo))${fin}`, vid, T0, yo.p.amigo ? 1 : 0).all()).results, a = l.slice(0, CREW.PAGINA), sale = await armar(db, yo, a);
    return { ok: true, lista: a.map(sale), mas: l.length > CREW.PAGINA };
  }
  const Q = [sql(pagina + fin, vid, T0), db.prepare('SELECT g FROM grupo WHERE u=? AND si=1').bind(yo.u)], R = est.reto || {}, gano = R[lunes - SEM] || {}, BUENA = `p.est='Publicado' AND p.tipo='foto' AND p.nota=1 AND c.n>=${CREW.MIN} AND c.s*1.0/c.n>=${CREW.BAJA} AND ${VE}`, ORDEN = ' ORDER BY (c.s+21)*1.0/(c.n+3) DESC, p.f DESC, p.fila LIMIT ';
  if (!T0) Q.push(
    sql(`p.id IN (SELECT post FROM etiq WHERE u=?1 AND est='Pendiente') AND p.est='Publicado' AND ${muro} ORDER BY p.fila DESC LIMIT 5`, vid),
    sql(`p.tipo='historia' AND p.f>?2 AND (?3 OR p.pv=0) AND (p.est='Publicado' OR (p.u=?1 AND p.est='En revisión')) AND ${VE} ORDER BY p.f, p.fila`, ahora - DIA, vid),
    sql(`p.f>=?2 AND ${BUENA}${ORDEN}10`, lunes), sql(`p.f>=?2 AND p.f<?3 AND ${BUENA}${ORDEN}1`, lunes - SEM, lunes),
    sql(`p.f>=?2 AND p.est='Publicado' AND p.tipo='texto' AND c.id IS NOT NULL AND ${VE} ORDER BY c.n DESC, p.fila LIMIT 1`, lunes),
    sql(`p.id IN (SELECT id FROM retofoto WHERE sem=?2) AND p.tipo='foto' AND ${VE} ORDER BY p.fila`, lunes),
    sql(`p.id=?2 AND p.est='Publicado' AND p.tipo<>'historia' AND (?3 OR p.tipo<>'video') AND ${VE}`, String(gano.g || ''), vid),
    db.prepare("SELECT id FROM voto WHERE u=?1 AND n<>0 AND id IN (SELECT id FROM retofoto WHERE sem=?2)").bind(yo.u, lunes),
    db.prepare("SELECT id,n FROM vista WHERE id IN (SELECT id FROM pub WHERE u=? AND tipo='historia')").bind(yo.u));
  if (!T0 && adm) Q.push(db.prepare(`SELECT id FROM pub p WHERE p.est='En revisión' AND (?2 OR p.tipo<>'video') AND ${VE}`).bind(yo.u, vid),
    db.prepare(`SELECT DISTINCT r.tipo||r.id AS k FROM rep r WHERE r.est='Pendiente' AND (r.sin=1 OR r.id IN (SELECT id FROM com WHERE est='Escondido') OR r.id IN (SELECT p.id FROM pub p WHERE p.est='Escondido' AND (?2 OR p.tipo<>'video') AND ${VE}))`).bind(yo.u, vid));
  const r = (await db.batch(Q)).map(x => x.results), lista = r[0].slice(0, CREW.PAGINA), P = yo.p, mios = r[1].map(x => x.g);
  const out = { ok: true, min: CREW.MIN, news: !!est.news, acepto: !!P.acepto, videos: !!est.vid, sg: !!est.sg, men: !!est.men, gr: GRUPOS.filter(g => mios.includes(g)), yo: { q: P.ap || yo.q, av: P.av || '', u: yo.u } };
  if (T0) { const sale = await armar(db, yo, lista); return { ...out, lista: lista.map(sale), mas: r[0].length > CREW.PAGINA }; }
  const [, , etiq, hist, mej, gana, cuento, reto, g, votadas, vistas] = r, vio = Object.fromEntries(vistas.map(x => [x.id, x.n])), ya = new Set(votadas.map(x => x.id)), falta = p => p.u !== yo.u && !ya.has(p.id) ? 1 : 0;
  const L = reto.filter(p => p.est === 'Publicado' && p.nota).sort((a, b) => falta(b) - falta(a) || a.vn - b.vn || b.f - a.f), L40 = L.slice(0, 40);
  const sale = await armar(db, yo, [...lista, ...etiq, ...hist, ...mej, ...gana, ...cuento, ...L40, ...g]), conNota = p => ({ ...sale(p), prom: publica(p.vn, p.vs) });
  Object.assign(out, { lista: lista.map(sale), mas: r[0].length > CREW.PAGINA, etiquetas: etiq.reverse().map(sale), mejores: mej.map(conNota), cuento: cuento[0] ? sale(cuento[0]) : null, ganadora: gana[0] ? conNota(gana[0]) : null });
  const grupos = new Map(); hist.forEach(p => { const x = grupos.get(p.u); if (x) x.push(p); else grupos.set(p.u, [p]); });
  out.historias = [...grupos].map(([u, l]) => { const q = l[0].ap || l[0].q, av = l[0].av || '', mio = u === yo.u; return { u, q, av, cap: !!l[0].cap, mio, f: l[l.length - 1].f, l: l.map(p => { const o = { id: p.id, u, q, av, tipo: 'historia', t: p.t, lu: p.lu, p: p.p, f: p.f, mio, n: p.vn, v: sale(p).v }; if (mio) o.vi = vio[p.id] || 0; if (p.pv) { o.video = true; if (est.vid) video(o, p); } if (p.est !== 'Publicado') o.estado = p.est; return o; }) }; }).sort((a, b) => b.mio - a.mio || b.f - a.f);
  out.reto = { tema: (R[lunes] || {}).t || '', fin: lunes + SEM, n: L.length, min: est.retoMin, lista: L40.map(sale), mia: reto.some(p => p.u === yo.u && !/^(Borrado|Quitado)$/.test(p.est)) };
  if (g[0]) out.reto.gano = { tema: gano.t, nota: gano.n || 0, post: sale(g[0]) };
  if (adm) { out.reto.sigue = (R[lunes + SEM] || {}).t || ''; out.revisar = new Set([...r[11].map(x => 'post' + x.id), ...r[12].map(x => x.k)]).size; }
  return out;
}

/** Lo publicado en un group. La cabecera dice cuántos hay, nunca quiénes; los de una ciudad, solo si son 3 o más. */
async function grupo(db, yo, est, g, ci, T0, vid, sql, pagina, fin) {
  if (!GRUPOS.includes(g)) return { ok: false, error: 'No encontramos ese group.' };
  const Q = [sql(`${pagina} AND p.g=?4 AND (?5='' OR p.gc=?5)${fin}`, vid, T0, g, ci)];
  if (!T0) Q.push(db.prepare('SELECT COUNT(*) AS n, SUM(p.ciu=?2) AS nc FROM grupo m JOIN persona p ON p.u=m.u WHERE m.g=?1 AND m.si=1 AND p.dentro=1').bind(g, ci), db.prepare('SELECT 1 AS x FROM grupo WHERE u=? AND g=? AND si=1').bind(yo.u, g),
    db.prepare(`SELECT DISTINCT p.gc FROM pub p WHERE p.g=?3 AND p.gc<>'' AND p.tipo<>'historia' AND (?2 OR p.tipo<>'video') AND ${VE_(est)} AND ${MIAS}`).bind(yo.u, vid, g));
  const [l, c, m, h] = (await db.batch(Q)).map(x => x.results), a = l.slice(0, CREW.PAGINA), sale = await armar(db, yo, a); let cab = null;
  if (!T0) { const hay = new Set([...h.map(x => x.gc), yo.p.dentro ? yo.p.ciu : '', ci]), nc = ci ? c[0].nc || 0 : 0; cab = { k: g, n: c[0].n, nc: nc >= 3 ? nc : 0, yo: !!m.length, ciu: CIUDADES.filter(x => hay.has(x)) }; }
  return { ok: true, g: cab, lista: a.map(sale), mas: l.length > CREW.PAGINA };
}

const nombres = (a, b) => a.q.localeCompare(b.q);
async function personas(db, yo) {
  const r = await db.prepare(`SELECT g.u,g.nom,g.ap,g.av,g.cap FROM persona g WHERE g.dentro=1 AND g.u<>?1 AND g.u NOT IN ${OCULTOS} ORDER BY g.fila`).bind(yo.u).all();
  return { ok: true, lista: r.results.map(g => ({ u: g.u, q: g.ap || g.nom, av: g.av, cap: !!g.cap })).filter(x => x.q).sort(nombres) };
}
async function seguidores(db, yo, est, args) {
  const cod = String(args[0] || ''); if (!est.sg) return null;
  const [o, l] = await db.batch([db.prepare(`SELECT 1 AS x FROM persona WHERE u=?2 AND dentro=1 AND u NOT IN ${OCULTOS}`).bind(yo.u, cod), relacion(db, yo.u, cod)]); if (!o.results.length) return NO;
  const x = k => l.results.filter(g => g[k]).map(g => ({ u: g.u, q: g.ap || g.nom, av: g.av })).filter(g => g.q).sort(nombres).slice(0, 500);
  return { ok: true, seguidores: x('lo'), siguiendo: x('el') };
}

/* ---------- el juego: las mismas reglas de Juego.gs ---------- */
const diaDe = ms => Math.floor((ms - 18e6) / DIA);
async function juego(db, yo) {
  const u = yo.u, vive = Date.now() - DIA, VIVA = "p.est='Publicado' AND (p.tipo<>'historia' OR p.f>?2)", q = (s, ...x) => db.prepare(s).bind(u, ...x), L = [], hechos = [], pon = e => L.push(e);
  const [pt, pv, mpv, po, vo, co, et, mv, mc, lo, oc, pf, se, ru, rv, mrv] = (await db.batch([
    q("SELECT id,ti,t,f FROM punto WHERE u=?1 AND est='Publicado' ORDER BY f, fila"), q("SELECT v.id,v.u,v.a,v.f FROM pvoto v JOIN punto p ON p.id=v.id WHERE p.u=?1 AND p.est='Publicado' AND v.a<>0 ORDER BY v.fila"),
    q("SELECT v.f FROM pvoto v JOIN punto p ON p.id=v.id WHERE v.u=?1 AND p.u<>?1 AND p.est='Publicado' AND v.a<>0 ORDER BY v.fila"),
    q(`SELECT p.id,p.tipo,p.lu,p.nota,p.f FROM pub p WHERE p.u=?1 AND ${VIVA} ORDER BY p.f, p.fila`, vive), q(`SELECT v.id,v.u,v.n,v.f,v.ver FROM voto v JOIN pub p ON p.id=v.id WHERE p.u=?1 AND v.u<>?1 AND v.n<>0 AND ${VIVA} ORDER BY v.fila`, vive),
    q(`SELECT m.post,m.u,m.t,m.f FROM com m JOIN pub p ON p.id=m.post WHERE p.u=?1 AND m.u<>?1 AND m.est='Publicado' AND ${VIVA} ORDER BY m.fila`, vive),
    q(`SELECT e.de,e.f,p.id,p.tipo,p.lu FROM etiq e JOIN pub p ON p.id=e.post WHERE e.u=?1 AND e.est IN ('Sí','Pendiente') AND ${VIVA} ORDER BY e.fila`, vive),
    q("SELECT v.f FROM voto v JOIN pub p ON p.id=v.id WHERE v.u=?1 AND p.u<>?1 AND v.n<>0 AND p.est='Publicado' AND p.tipo<>'historia' ORDER BY v.fila"),
    q(`SELECT m.f FROM com m JOIN pub p ON p.id=m.post WHERE m.u=?1 AND p.u<>?1 AND m.est='Publicado' AND ${VIVA} ORDER BY m.fila`, vive),
    q('SELECT k,n,f,a,id,t FROM logro WHERE u=?1 ORDER BY fila'), q(`SELECT u FROM persona WHERE u IN ${OCULTOS}`),
    q("SELECT x.punto AS id,x.f,p.t,p.ti FROM pfoto x JOIN punto p ON p.id=x.punto WHERE x.u=?1 AND x.est='Publicado' AND p.est='Publicado' ORDER BY x.f, x.fila"), q('SELECT a,f FROM sigue WHERE b=?1 AND si=1 ORDER BY fila'),
    q('SELECT id,t,f FROM ruta WHERE u=?1 AND ve=1 ORDER BY f, fila'), q('SELECT v.id,v.u,v.a,v.f FROM rvoto v JOIN ruta r ON r.id=v.id WHERE r.u=?1 ORDER BY v.fila'), q('SELECT v.f FROM rvoto v JOIN ruta r ON r.id=v.id WHERE v.u=?1 AND r.u<>?1')
  ])).map(x => x.results);
  /* mapa */
  const punto = {}, V = {}, dia = {}, buenos = {}; pv.forEach(v => { const x = V[v.id] = V[v.id] || { n: 0, s: 0 }; x.n++; x.s += v.a; });
  pt.forEach(p => { const v = V[p.id], malo = v && v.n >= MALO.n && v.s / v.n < MALO.prom, d = diaDe(p.f); let suma = false; if (!malo) { dia[d] = (dia[d] || 0) + 1; suma = dia[d] <= PUNTAJE.alDia; } punto[p.id] = { ...p, suma }; pon({ k: 'punto', n: suma ? PUNTAJE.punto : 0, f: p.f, t: p.t, ti: p.ti, id: p.id }); });
  pv.forEach(v => { const p = punto[v.id]; if (v.u === u) return; const b = p.suma && v.a >= 4; if (b) buenos[v.id] = (buenos[v.id] || 0) + 1; pon({ k: 'anclas', n: b && buenos[v.id] <= PUNTAJE.votos ? PUNTAJE.voto : 0, f: v.f, a: v.a, t: p.t, ti: p.ti, id: v.id, rec: true }); });
  const diaF = {}; pf.forEach(x => { const d = diaDe(x.f); diaF[d] = (diaF[d] || 0) + 1; pon({ k: 'foto', n: diaF[d] <= JUEGO.fotoDia ? JUEGO.foto : 0, f: x.f, t: x.t, ti: x.ti, id: x.id }); });
  /* rutas hechas a mano: como los puntos */
  const ruta = {}, RV = {}, diaR = {}, buenasR = {}; rv.forEach(v => { const x = RV[v.id] = RV[v.id] || { n: 0, s: 0 }; x.n++; x.s += v.a; });
  ru.forEach(r => { const v = RV[r.id], d = diaDe(r.f); let suma = false; if (!(v && v.n >= MALO.n && v.s / v.n < MALO.prom)) { diaR[d] = (diaR[d] || 0) + 1; suma = diaR[d] <= RUTA.alDia; } ruta[r.id] = { t: r.t, suma }; pon({ k: 'ruta', n: suma ? RUTA.ruta : 0, f: r.f, t: r.t, id: r.id }); });
  rv.forEach(v => { if (v.u === u) return; const r = ruta[v.id], b = r.suma && v.a >= 4; if (b) buenasR[v.id] = (buenasR[v.id] || 0) + 1; pon({ k: 'anclasR', n: b && buenasR[v.id] <= RUTA.votos ? RUTA.voto : 0, f: v.f, a: v.a, t: r.t, id: v.id, rec: true }); });
  /* Crew */
  const post = {}, diaC = {}, cool = {};
  po.forEach(p => { post[p.id] = p; if (p.tipo === 'historia') return; const d = diaDe(p.f); diaC[d] = (diaC[d] || 0) + 1; pon({ k: 'crew', n: diaC[d] <= JUEGO.crewDia ? JUEGO.crew : 0, f: p.f, ti: p.tipo, t: p.lu, id: p.id }); });
  vo.forEach(v => { const p = post[v.id], b = p.tipo !== 'historia' && (!p.nota || v.n >= 8); if (b) cool[p.id] = (cool[p.id] || 0) + 1; pon({ k: p.nota ? 'nota' : 'cool', n: b && cool[p.id] <= JUEGO.coolMax ? JUEGO.cool : 0, f: v.f, a: p.nota ? v.n : 0, de: p.nota ? '' : v.u, ver: !!v.ver, ti: p.tipo, t: p.lu, id: p.id, rec: true }); });
  co.forEach(c => { const p = post[c.post]; pon({ k: 'com', n: 0, f: c.f, de: c.u, ver: true, x: c.t.replace(/\s+/g, ' ').slice(0, 90), ti: p.tipo, t: p.lu, id: p.id, rec: true }); });
  et.forEach(e => pon({ k: 'etiqueta', n: 0, f: e.f, de: e.de, ver: true, ti: e.tipo, t: e.lu, id: e.id, rec: true }));
  se.forEach(s => pon({ k: 'sigue', n: 0, f: s.f, de: s.a, ver: true, rec: true }));
  /* comentar y calificar: un renglón por día */
  const porDia = new Map(); [...mpv, ...mrv, ...mv, ...mc].forEach(h => { const d = diaDe(h.f), x = porDia.get(d) || { m: 0, f: 0 }; x.m++; x.f = Math.max(x.f, h.f); porDia.set(d, x); });
  porDia.forEach(x => pon({ k: 'hacer', n: Math.min(x.m, JUEGO.hacerDia) * JUEGO.hacer, f: x.f, a: x.m }));
  lo.forEach(e => pon({ k: e.k, n: e.n, f: e.f, a: e.a, id: e.id, t: e.t, rec: e.k !== 'escuela' && e.k !== 'reto' }));
  const fuera = new Set(oc.map(x => x.u)), total = L.reduce((s, e) => s + e.n, 0), R = L.sort((a, b) => b.f - a.f).filter(e => !(e.de && fuera.has(e.de))), cien = R.slice(0, 100), Q = {};
  const quienes = [...new Set(cien.filter(e => e.de && e.ver).map(e => e.de))]; if (quienes.length) (await db.prepare('SELECT u,nom,ap,av FROM persona WHERE u IN (SELECT value FROM json_each(?))').bind(J(quienes)).all()).results.forEach(g => { Q[g.u] = g; });
  return { ok: true, total, hoy: diaDe(Date.now()), rec: R.filter(e => e.rec).length, lista: cien.map(e => {
    const o = { k: e.k, n: e.n, d: diaDe(e.f) }; for (const x of ['t', 'ti', 'id', 'x']) if (e[x]) o[x] = e[x];
    if (e.a && !(e.k === 'nota' && e.a < CREW.BAJA)) o.a = e.a;
    const g = e.de && e.ver && Q[e.de]; if (g) { o.q = g.ap || g.nom; o.av = g.av; o.u = e.de; }
    if (e.k !== 'reto' && e.k !== 'nota' && e.k !== 'anclas' && e.k !== 'anclasR' && !(e.k === 'cool' && !o.q)) o.m = e.f;
    return o;
  }) };
}

/* ---------- tabla de posiciones: la calcula Juego.gs cada 10 minutos; aquí se quitan los bloqueados y se busca mi puesto ---------- */
const rango = n => RANGOS.reduce((a, x, i) => n >= x ? i : a, 0);
async function tabla(db, yo) {
  const [L, N] = (await db.batch([db.prepare(`SELECT u,q,av,n,s FROM gente WHERE u NOT IN ${OCULTOS} AND u NOT IN (SELECT b FROM blq WHERE a='*') ORDER BY fila`).bind(yo.u), db.prepare('SELECT x FROM pasa ORDER BY fila')])).map(x => x.results), rangos = {}, quien = {};
  L.forEach(x => { quien[x.u] = x; rangos[x.u] = [rango(x.n), x.n]; });
  const orden = k => L.filter(x => x[k] > 0).sort((a, b) => b[k] - a[k] || b.n - a.n), fila = k => x => { const o = { u: x.u, q: x.q, av: x.av, n: x[k], r: rango(x.n) }; if (x.u === yo.u) o.yo = true; return o; };
  const S = orden('s'), G = orden('n'), mio = (T, k) => { const p = T.findIndex(x => x.u === yo.u); return p < 0 ? null : { p: p + 1, ...fila(k)(T[p]) }; };
  const pasa = N.map(r => JSON.parse(r.x)).filter(x => quien[x.u]).map(x => { const o = { k: x.k, q: quien[x.u].q, u: x.u }; for (const y of ['r', 't', 'ti', 'id']) if (x[y]) o[y] = x[y]; return o; });
  return { ok: true, semana: S.slice(0, 50).map(fila('s')), general: G.slice(0, 50).map(fila('n')), yo: { semana: mio(S, 's'), general: mio(G, 'n') }, rangos, pasa };
}

/* ---------- etapa 2: mapa, rutas, cursos y mar. Solo con BASE_MAPA prendida ---------- */
/* Lo que solo ven los administradores (nombre completo, código, qué reportaron) no está en la base: su respuesta sale con parcial: true y la app la completa con la hoja. */
const SOLO = { solo: true };   // esta consulta se le hace a la hoja; las demás siguen aquí
const votosDe = (db, t, u) => db.prepare(`SELECT id, SUM(a<>0) AS n, SUM(a) AS s, SUM(a>=4) AS b, MAX(CASE WHEN u=?1 THEN a END) AS mio FROM ${t} GROUP BY id HAVING SUM(a<>0)>0`).bind(u);
const malo = v => !!v && v.n >= MALO.n && v.s / v.n < MALO.prom, porId = l => Object.fromEntries(l.map(x => [x.id, x]));
const autor = r => ({ q: r.gu ? r.ap || r.nom : r.q || '', u: r.acepto ? r.u : '' }), AUTOR = 'g.u AS gu, g.nom, g.ap, g.acepto, g.cp';
const reportes = l => { const o = {}; l.forEach(r => { (o[r.id] = o[r.id] || []).push(r.u); }); return o; };
async function puntos(db, yo) {
  const u = yo.u, adm = !!yo.p.adm;
  const [pt, v, rp, ft, tp] = (await db.batch([
    db.prepare(`SELECT p.*, ${AUTOR}, COALESCE(t.n,0) AS pj FROM punto p LEFT JOIN persona g ON g.u=p.u LEFT JOIN total t ON t.u=p.u WHERE p.est='Publicado' ORDER BY p.fila DESC LIMIT ${PUNTOS_MAX}`), votosDe(db, 'pvoto', u),
    db.prepare('SELECT id,u FROM reporta ORDER BY fila'),
    db.prepare(`SELECT f.*, ${AUTOR} FROM pfoto f LEFT JOIN persona g ON g.u=f.u WHERE f.u NOT IN ${OCULTOS} AND (f.est='Publicado' OR (f.est IN ('En revisión','Escondido') AND (?2 OR f.u=?1))) ORDER BY f.fila`).bind(u, adm ? 1 : 0),
    db.prepare("SELECT id,f FROM punto WHERE u=? AND est='Publicado' ORDER BY f, fila").bind(u)])).map(x => x.results);
  const V = porId(v), R = reportes(rp), FT = {}, dia = {}; let mios = 0;
  ft.forEach(f => { const o = { id: f.id, p: f.p, ...autor(f), f: f.f, mio: f.u === u }; if (f.est !== 'Publicado') o.est = f.est; if ((R[f.id] || []).includes(u)) o.yaRep = true; (FT[f.punto] = FT[f.punto] || []).push(o); });
  tp.forEach(p => { const x = V[p.id], d = diaDe(p.f); if (malo(x)) return; dia[d] = (dia[d] || 0) + 1; if (dia[d] <= PUNTAJE.alDia) mios += PUNTAJE.punto + (x ? Math.min(x.b, PUNTAJE.votos) * PUNTAJE.voto : 0); });
  const r = { ok: true, admin: adm, acepto: !!yo.p.acepto, puntaje: mios, lista: pt.map(p => {
    const x = V[p.id], rep = R[p.id] || [], o = { id: p.id, t: p.ti, n: p.t, d: p.d, lat: p.lat, lon: p.lon, ...autor(p), cp: p.ap ? '' : p.cp || '', pj: p.pj, v: x ? x.n : 0, c: x ? uno(x.s / x.n) : 0, mv: x && x.mio || 0, malo: malo(x), f: p.f, mio: p.u === u, rep: rep.length, yaRep: rep.includes(u) };
    if (FT[p.id]) o.ft = FT[p.id]; return o;
  }) };
  if (adm) r.parcial = true; return r;
}
const RUTAS = `SELECT r.*, ${AUTOR}, COALESCE(t.n,0) AS pj FROM ruta r LEFT JOIN persona g ON g.u=r.u LEFT JOIN total t ON t.u=r.u WHERE r.ve=1`;
const rutaDe = (u, V, R) => r => { const v = V[r.id], rep = R[r.id] || []; return { id: r.id, n: r.t, d: r.d, p: JSON.parse(r.p || '[]'), ...autor(r), pj: r.pj, v: v ? v.n : 0, c: v ? uno(v.s / v.n) : 0, mv: v && v.mio || 0, malo: malo(v), f: r.f, mio: r.u === u, rep: rep.length, yaRep: rep.includes(u) }; };
async function rutas(db, yo) {
  const u = yo.u, [mias, l, v, rp] = (await db.batch([db.prepare('SELECT 1 AS x FROM ruta WHERE u=? AND ve=0 LIMIT 1').bind(u),
    db.prepare(`${RUTAS} AND (r.u=?1 OR r.u NOT IN ${OCULTOS}) ORDER BY r.fila DESC LIMIT ${RUTAS_LISTA}`).bind(u), votosDe(db, 'rvoto', u), db.prepare('SELECT id,u FROM reporta ORDER BY fila')])).map(x => x.results);
  if (mias.length) return SOLO;   // tiene rutas privadas o escondidas: esas no están aquí
  const r = { ok: true, admin: !!yo.p.adm, lista: l.map(rutaDe(u, porId(v), reportes(rp))).filter(o => o.p.length > 1) }; if (yo.p.adm) r.parcial = true; return r;
}
async function ruta(db, yo, est, args) {
  if (yo.p.adm) return SOLO; const id = String(args[0]);
  const [l, v, rp] = (await db.batch([db.prepare(`${RUTAS} AND r.id=?`).bind(id), votosDe(db, 'rvoto', yo.u), db.prepare('SELECT id,u FROM reporta WHERE id=? ORDER BY fila').bind(id)])).map(x => x.results);
  const r = l.length && rutaDe(yo.u, porId(v), reportes(rp))(l[0]); return r && r.p.length > 1 ? { ok: true, ruta: r } : SOLO;
}
async function cursos(db, yo) {
  const [m, v, t] = (await db.batch([db.prepare('SELECT k,n FROM curso WHERE u=? ORDER BY fila').bind(yo.u), db.prepare('SELECT 1 AS x FROM cvis WHERE u=?').bind(yo.u), db.prepare('SELECT * FROM tope ORDER BY fila')])).map(x => x.results);
  return { ok: true, mios: Object.fromEntries(m.map(x => [x.k, x.n])), visible: !!v.length, top: t.map(x => ({ nombre: x.q, estrellas: x.n, cap: !!x.cap, yo: x.u === yo.u })) };
}
/** Desde las 5 p. m. se muestra el de mañana, igual que en Mar.gs. Si el pronóstico de esa zona no ha llegado, contesta la hoja, que lo pide a Open-Meteo. */
async function mar(db, yo, est, args) {
  if (args[0]) return SOLO;
  const h = new Date(Date.now() - 18e6), dia = new Date(+h + (h.getUTCHours() >= 17 ? DIA : 0)).toISOString().slice(0, 10), [e, p] = (await db.batch([db.prepare('SELECT z,si FROM mar WHERE u=?').bind(yo.u), db.prepare('SELECT p.x FROM pron p JOIN mar m ON m.z=p.z WHERE m.u=? AND p.dia=?').bind(yo.u, dia)])).map(x => x.results);
  if (!e.length || !est.zonas || (e[0].z && !p.length)) return SOLO;
  return { ok: true, zona: e[0].z, on: !!e[0].si, zonas: est.zonas, mar: p.length ? JSON.parse(p[0].x) : null };
}

const F = { appCrew: crew, appCrewPersonas: personas, appCrewSeguidores: seguidores, appJuego: (db, yo) => juego(db, yo), appJuegoTabla: tabla };
const F2 = { appPuntos: puntos, appRutas: rutas, appRuta: ruta, appCursos: cursos, appMar: mar };
const vuelve = x => ({ base: false, ...x });   // la app entiende: esta vez, pídeselo a la hoja

export default {
  async fetch(req, env) {
    const H = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' };
    const sale = o => new Response(J(o), { headers: H }), ruta = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: H });
    if (req.method !== 'POST') return sale({ ok: true, base: 'Water App' });
    try {
      const cuerpo = await req.text();
      if (ruta === '/clave') return sale(await registrar(env, cuerpo));
      if (ruta === '/interno') { const o = cuerpo.length < 3e6 && await leerFirma(env, cuerpo, 'int'); return sale(o && o.op === 'poner' ? await poner(env.DB, o) : { ok: false, error: 'No autorizado.' }); }
      if (cuerpo.length > 4000) return sale(vuelve());
      const d = JSON.parse(cuerpo), y = await leerFirma(env, d.pase, 'base'); if (!y || !CU.test(y.u)) return sale(vuelve({ pase: true }));
      const dos = Object.hasOwn(F2, d.fn); if (!dos && !Object.hasOwn(F, d.fn)) return sale(vuelve());
      const [e, p] = await env.DB.batch([env.DB.prepare('SELECT x,v FROM estado WHERE id=1'), env.DB.prepare('SELECT * FROM persona WHERE u=?').bind(y.u)]), E = e.results[0], P = p.results[0];
      if (!E || Date.now() - E.v > VIEJA) return sale(vuelve({ vieja: true })); if (!P) return sale(vuelve({ pase: true }));
      if (!y.a) P.adm = 0;   // solo es administrador quien ya confirmó su correo (esAdmin_ en Apps Script)
      const x = JSON.parse(E.x), si = m => m === 's' || (m === 'a' && !!P.adm); if (!si(x.modo)) return sale(vuelve({ pase: true })); if (dos && !si(x.mapa)) return sale(vuelve(SOLO)); if (x.cerrada) return sale(vuelve(dos ? SOLO : {}));
      const r = await (dos ? F2 : F)[d.fn](env.DB, { u: y.u, q: y.q, p: P }, { sg: si(x.sg), men: si(x.men), vid: si(x.vid), news: si(x.news), reto: x.reto, retoMin: x.retoMin, zonas: x.zonas }, Array.isArray(d.args) ? d.args : []);
      return sale(r === SOLO ? vuelve(SOLO) : r ? { r } : vuelve());
    } catch (e) { console.error(e); return sale(vuelve()); }
  }
};
