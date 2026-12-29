/**
 * Water App – mensajes directos de Crew. Corre en Cloudflare (Worker "waterapp-chat" + base D1 "waterapp-chat").
 *
 * Quién es cada persona, a quién sigue y a quién bloqueó lo decide Apps Script (CrewChat.gs) y llega aquí en papeles firmados:
 *   - pase:  quién soy. Dura 1 hora.
 *   - abrir: permiso para escribirle a alguien por primera vez. Dice si va directo o como solicitud.
 *   - int:   órdenes de Apps Script (bloqueos, reportes, borrar una cuenta). Dura 2 minutos.
 * Aquí nunca llegan códigos WA-, celulares ni correos: solo el CU-, el nombre o apodo de Crew y los mensajes.
 *
 * Lo único que se configura en Cloudflare: DB (la base D1) y un Cron Trigger diario (17 8 * * *).
 * La clave compartida la crea Apps Script (prepararChat) y la registra aquí UNA sola vez en la tabla "clave"; después nadie la puede cambiar desde afuera.
 */
const TXT = 1000, DIA = 300, SOL_DIA = 10, PAG = 40, QUIETO = 60000, REAVISO = 600000;
const CU = /^CU-[a-f0-9]{18}$/, UID = /^CM-[a-z0-9]{8,40}$/;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
let llave = null, deQuien = '', K = null;
/** La clave y la dirección de Apps Script. Mientras no estén registradas, no abre nada. */
const claves = async env => K || (K = await env.DB.prepare("SELECT s,app FROM clave WHERE id=1").first());
async function registrar(env, x) {
  let d; try { d = JSON.parse(x); } catch (e) { d = {}; } if (!/^[a-f0-9]{64,200}$/.test(d.s || '') || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?api=1$/.test(d.app || '')) return mal('No autorizado.');
  const r = await env.DB.prepare('INSERT INTO clave (id,s,app) VALUES (1,?,?) ON CONFLICT(id) DO NOTHING RETURNING id').bind(d.s, d.app).first(); return r ? { ok: true } : mal('Ya estaba registrada.');
}
async function clave(s) { if (!llave || deQuien !== s) { llave = await crypto.subtle.importKey('raw', enc.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); deQuien = s; } return llave; }
async function firmar(env, o) { const c = b64(enc.encode(JSON.stringify(o))); return c + '.' + b64(await crypto.subtle.sign('HMAC', await clave((await claves(env)).s), enc.encode(c))); }
async function leerFirma(env, x, k) {
  try {
    const [c, f] = String(x || '').split('.'); const q = c && f && await claves(env); if (!q) return null;
    if (!await crypto.subtle.verify('HMAC', await clave(q.s), deB64(f), enc.encode(c))) return null;
    const o = JSON.parse(dec.decode(deB64(c))); return o.k === k && o.exp > Date.now() ? o : null;
  } catch (e) { return null; }
}
const par = (x, y) => [x, y].sort(), ide = (x, y) => par(x, y).join('.');
const mal = (error, x) => ({ ok: false, error, ...x });
const NO = 'No puedes escribirle a esta persona.', ESPERA = 'Ya le escribiste. Espera a que acepte tu solicitud.', GRANDE = 'Llegaste al máximo de mensajes por hoy. Sigue mañana.';

/* ---------- lo que pide la app ---------- */
const bloqueados = (db, x, y) => db.prepare("SELECT 1 FROM blq WHERE (a=? AND b=?) OR (a=? AND b=?) OR (a='*' AND b IN (?,?)) LIMIT 1").bind(x, y, y, x, x, y).first();
const conv = (db, x, y) => db.prepare('SELECT * FROM conv WHERE id=?').bind(ide(x, y)).first();
const lado = (c, yo) => c.a === yo ? ['a', 'b'] : ['b', 'a'];
async function poner(db, p) {
  const v = await db.prepare('SELECT q,av,cap FROM gente WHERE u=?').bind(p.u).first(), cap = p.cap ? 1 : 0;
  if (!v || v.q !== p.q || v.av !== p.av || v.cap !== cap) await db.prepare('INSERT INTO gente (u,q,av,cap) VALUES (?,?,?,?) ON CONFLICT(u) DO UPDATE SET q=excluded.q, av=excluded.av, cap=excluded.cap').bind(p.u, p.q, p.av || '', cap).run();
}

const F = {
  /** Mis conversaciones y mis solicitudes. */
  async lista(env, yo) {
    const r = await env.DB.prepare(`SELECT c.*, g.q, g.av, g.cap,
      (SELECT COUNT(*) FROM (SELECT 1 FROM msg m WHERE m.con=c.id AND m.n>MAX(CASE WHEN c.a=?1 THEN c.la ELSE c.lb END, CASE WHEN c.a=?1 THEN c.oa ELSE c.ob END) AND m.de<>?1 AND m.t IS NOT NULL LIMIT 20)) AS nuevos
      FROM conv c LEFT JOIN gente g ON g.u=(CASE WHEN c.a=?1 THEN c.b ELSE c.a END)
      WHERE (c.a=?1 OR c.b=?1) AND c.n>(CASE WHEN c.a=?1 THEN c.oa ELSE c.ob END)
        AND NOT EXISTS (SELECT 1 FROM blq WHERE (a=c.a AND b=c.b) OR (a=c.b AND b=c.a) OR (a='*' AND b=(CASE WHEN c.a=?1 THEN c.b ELSE c.a END)))
      ORDER BY c.ult DESC LIMIT 100`).bind(yo.u).all();
    const l = [], sol = [];
    for (const c of r.results) {
      const mia = c.de === yo.u; if (c.est === 'cerrada' && !mia) continue;   // la solicitud que yo no acepté
      const x = { u: c.a === yo.u ? c.b : c.a, q: c.q || 'Alguien', av: c.av || '', cap: !!c.cap, t: c.txt, mia: c.ude === yo.u, f: c.ult, n: c.nuevos };
      if (c.est !== 'abierta' && mia) x.espera = true;
      (c.est === 'solicitud' && !mia ? sol : l).push(x);
    }
    return { ok: true, l, sol };
  },
  /** Una conversación. desde: último número que ya tengo · antes: para ver más arriba. */
  async leer(env, yo, d) {
    const db = env.DB, c = await conv(db, yo.u, d.con); if (await bloqueados(db, yo.u, d.con)) return mal('Esta conversación ya no está.', { ido: true });
    const g = await db.prepare('SELECT u,q,av,cap FROM gente WHERE u=?').bind(d.con).first(), per = g ? { ...g, cap: !!g.cap } : null;
    if (!c || (c.est === 'cerrada' && c.de !== yo.u)) return { ok: true, est: 'nueva', per, l: [], cam: 0 };
    const [m] = lado(c, yo.u), oc = c['o' + m], desde = Number(d.desde) || 0, antes = Number(d.antes) || 0; let l;
    if (desde) l = (await db.prepare('SELECT n,uid,de,t,f FROM msg WHERE con=? AND n>? ORDER BY n LIMIT 200').bind(c.id, Math.max(desde, oc)).all()).results;
    else l = (await db.prepare('SELECT n,uid,de,t,f FROM msg WHERE con=? AND n>? AND n<? ORDER BY n DESC LIMIT ?').bind(c.id, oc, antes || 9e15, PAG + 1).all()).results;
    let mas = false; if (!desde) { mas = l.length > PAG; l = l.slice(0, PAG).reverse(); }
    const ya = Date.now(); if (!antes && (c.n > c['l' + m] || ya - c['v' + m] > QUIETO / 2)) await db.prepare(`UPDATE conv SET l${m}=MAX(l${m},?), v${m}=? WHERE id=?`).bind(c.n, ya, c.id).run();
    const mia = c.de === yo.u;
    return { ok: true, est: c.est === 'abierta' ? 'abierta' : mia ? 'espera' : 'solicitud', per, cam: c.cam, mas, l: l.map(x => ({ n: x.n, id: x.uid, mio: x.de === yo.u, t: x.t, f: x.f })) };
  },
  /** Escribir. La primera vez, o si no me han aceptado, hace falta el papel "abrir" que da Apps Script. */
  async enviar(env, yo, d, ctx) {
    const db = env.DB, uid = String(d.id || ''), p = d.abrir ? await leerFirma(env, d.abrir, 'abrir') : null, vale = p && p.de === yo.u && p.para === d.con, directo = !!(vale && p.directo);
    let t = String(d.t || '').trim().slice(0, TXT); if (!UID.test(uid) || !t || d.con === yo.u) return mal('Escribe tu mensaje.');
    if (await bloqueados(db, yo.u, d.con)) return mal(NO, { ido: true });
    const c = await conv(db, yo.u, d.con), id = ide(yo.u, d.con);
    if (c) { const ya = await db.prepare('SELECT n,uid,t,f FROM msg WHERE con=? AND uid=? AND de=?').bind(id, uid, yo.u).first(); if (ya) return { ok: true, m: { n: ya.n, id: uid, mio: true, t: ya.t, f: ya.f }, est: c.est === 'abierta' || c.de !== yo.u ? 'abierta' : 'espera' }; }
    let est = 'abierta';
    if (!c) { if (!vale) return mal('', { abrir: true }); if (!directo) est = 'solicitud'; }
    else if (c.est !== 'abierta' && c.de === yo.u && !directo) return vale ? mal(ESPERA, { espera: true }) : mal('', { abrir: true });
    if (est === 'solicitud') t = String(p.t || '').slice(0, TXT) || t;   // la solicitud sale con el texto que ya revisó Apps Script
    const dia = new Date(Date.now() - 18e6).toISOString().slice(0, 10), u = await db.prepare('SELECT n,s FROM uso WHERE u=? AND d=?').bind(yo.u, dia).first() || { n: 0, s: 0 };
    if (u.n >= DIA) return mal(GRANDE); if (est === 'solicitud' && u.s >= SOL_DIA) return mal('Ya enviaste muchas solicitudes hoy. Sigue mañana.');
    const f = Date.now(), [a, b] = par(yo.u, d.con), [m, o] = a === yo.u ? ['a', 'b'] : ['b', 'a'], L = [];
    if (vale && p.per) await poner(db, p.per); await poner(db, yo);
    if (!c) L.push(db.prepare('INSERT INTO conv (id,a,b,est,de) VALUES (?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id, a, b, est, yo.u));
    L.push(db.prepare('INSERT INTO msg (con,de,uid,t,f) VALUES (?,?,?,?,?)').bind(id, yo.u, uid, t, f));
    L.push(db.prepare(`UPDATE conv SET est=?, ult=?, ude=?, txt=?, n=(SELECT MAX(n) FROM msg WHERE con=?), l${m}=(SELECT MAX(n) FROM msg WHERE con=?), v${m}=? WHERE id=?`).bind(est, f, yo.u, t.slice(0, 120), id, id, f, id));
    L.push(db.prepare('INSERT INTO uso (u,d,n,s) VALUES (?,?,1,?) ON CONFLICT(u,d) DO UPDATE SET n=n+1, s=s+excluded.s').bind(yo.u, dia, est === 'solicitud' ? 1 : 0));
    L.push(db.prepare('SELECT n FROM msg WHERE con=? AND uid=?').bind(id, uid));
    const r = await db.batch(L), n = r[r.length - 1].results[0].n;
    /* aviso al celular: uno, y no otro hasta que lea o pasen 10 minutos; ninguno si tiene la conversación abierta */
    const vio = c ? c['v' + o] : 0, avise = c ? c['p' + o] : 0;
    if (f - vio > QUIETO && (vio >= avise || f - avise > REAVISO)) {
      await db.prepare(`UPDATE conv SET p${o}=? WHERE id=?`).bind(f, id).run();
      ctx.waitUntil(firmar(env, { k: 'aviso', para: d.con, de: yo.u, q: yo.q, sol: est === 'solicitud', exp: f + 120000 })
        .then(x => fetch(K.app, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ fn: 'chatAviso', args: [x] }) })).catch(e => console.error('aviso', e)));
    }
    return { ok: true, est: est === 'solicitud' ? 'espera' : 'abierta', m: { n, id: uid, mio: true, t, f } };
  },
  /** La solicitud que me mandaron. Si no acepto, la otra persona no se entera y no puede volver a escribir. */
  async responder(env, yo, d) {
    const c = await conv(env.DB, yo.u, d.con); if (!c || c.est !== 'solicitud' || c.de === yo.u) return mal('Esa solicitud ya no está.', { ido: true });
    await env.DB.prepare('UPDATE conv SET est=? WHERE id=?').bind(d.si === true ? 'abierta' : 'cerrada', c.id).run(); return { ok: true };
  },
  /** Borra un mensaje mío para los dos. */
  async borrar(env, yo, d) {
    const c = await conv(env.DB, yo.u, d.con); if (!c) return { ok: true };
    const r = await env.DB.prepare('UPDATE msg SET t=NULL WHERE con=? AND uid=? AND de=? RETURNING n').bind(c.id, String(d.id), yo.u).first(); if (!r) return { ok: true };
    await env.DB.prepare('UPDATE conv SET cam=cam+1, txt=CASE WHEN n=? THEN NULL ELSE txt END WHERE id=?').bind(r.n, c.id).run(); return { ok: true };
  },
  /** Quita la conversación de mi lista. Cuando los dos la quitan, se borra de verdad. */
  async quitar(env, yo, d) {
    const db = env.DB, c = await conv(db, yo.u, d.con); if (!c) return { ok: true }; const [m, o] = lado(c, yo.u);
    if (c['o' + o] >= c.n && c.est === 'abierta') await db.batch([db.prepare('DELETE FROM msg WHERE con=?').bind(c.id), db.prepare('DELETE FROM conv WHERE id=?').bind(c.id)]);
    else await db.prepare(`UPDATE conv SET o${m}=n, l${m}=n WHERE id=?`).bind(c.id).run();
    return { ok: true };
  }
};

/* ---------- lo que pide Apps Script ---------- */
/** Reportes resueltos o de más de 30 días (la política de privacidad lo promete) y contadores viejos. También corre sola una vez al día (Cron Trigger). */
const limpiar = db => [db.prepare("DELETE FROM rep WHERE est<>'Pendiente' OR f<?").bind(Date.now() - 30 * 864e5), db.prepare('DELETE FROM uso WHERE d<?').bind(new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10))];
const I = {
  /** Todos los bloqueos, de una vez. ["*", CU] = suspendido. */
  async sinc(db, d) {
    await db.batch([db.prepare('DELETE FROM blq'), db.prepare("INSERT OR IGNORE INTO blq (a,b) SELECT json_extract(value,'$[0]'), json_extract(value,'$[1]') FROM json_each(?)").bind(JSON.stringify(d.l)),
      ...limpiar(db)]);
    return { ok: true };
  },
  /** Guarda para el equipo una copia de los últimos 30 mensajes de esa conversación. */
  async reportar(db, d) {
    const id = ide(d.de, d.contra), ya = await db.prepare("SELECT id FROM rep WHERE con=? AND de=? AND est='Pendiente'").bind(id, d.de).first(); if (ya) return { ok: true, ya: true };
    const l = (await db.prepare('SELECT de,t,f FROM msg WHERE con=? ORDER BY n DESC LIMIT 30').bind(id).all()).results.reverse(); if (!l.length) return mal('Esa conversación ya no está.');
    await db.prepare("INSERT INTO rep (id,con,de,contra,mot,f,copia,est) VALUES (?,?,?,?,?,?,?,'Pendiente')").bind('RM-' + crypto.randomUUID().slice(0, 13), id, d.de, d.contra, d.mot, Date.now(), JSON.stringify(l)).run(); return { ok: true };
  },
  async reportes(db) { const r = await db.prepare("SELECT r.*, x.q AS qde, y.q AS qcontra FROM rep r LEFT JOIN gente x ON x.u=r.de LEFT JOIN gente y ON y.u=r.contra WHERE r.est='Pendiente' ORDER BY r.f LIMIT 50").all(); return { ok: true, l: r.results.map(x => ({ id: x.id, de: x.de, contra: x.contra, qde: x.qde, qcontra: x.qcontra, mot: x.mot, f: x.f, l: JSON.parse(x.copia).map(m => ({ suyo: m.de === x.contra, t: m.t, f: m.f })) })) }; },
  async resolver(db, d) { const r = await db.prepare("UPDATE rep SET est='Resuelto', copia='[]' WHERE id=? RETURNING contra").bind(d.id).first(); return r ? { ok: true, contra: r.contra } : mal('Ese reporte ya no está.'); },
  /** Una cuenta eliminada: se van sus conversaciones completas, también para la otra persona. */
  async borrar(db, d) {
    await db.batch([db.prepare('DELETE FROM msg WHERE con IN (SELECT id FROM conv WHERE a=?1 OR b=?1)').bind(d.u), db.prepare('DELETE FROM conv WHERE a=?1 OR b=?1').bind(d.u), db.prepare('DELETE FROM rep WHERE de=?1 OR contra=?1').bind(d.u),
      db.prepare('DELETE FROM gente WHERE u=?').bind(d.u), db.prepare('DELETE FROM uso WHERE u=?').bind(d.u)]);
    return { ok: true };
  }
};

export default {
  async scheduled(ev, env) { await env.DB.batch(limpiar(env.DB)); },
  async fetch(req, env, ctx) {
    const H = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' };
    const sale = o => new Response(JSON.stringify(o), { headers: H });
    if (req.method === 'OPTIONS') return new Response(null, { headers: H });
    if (req.method !== 'POST') return sale({ ok: true, chat: 'Water App' });
    try {
      const cuerpo = await req.text();
      if (new URL(req.url).pathname === '/clave') return sale(await registrar(env, cuerpo));
      if (new URL(req.url).pathname === '/interno') {
        const o = cuerpo.length < 9e5 && await leerFirma(env, cuerpo, 'int'); if (!o || !Object.hasOwn(I, o.op)) return sale(mal('No autorizado.'));
        return sale(await I[o.op](env.DB, o));
      }
      if (cuerpo.length > 9000) return sale(mal('Ese mensaje es muy largo.'));
      const d = JSON.parse(cuerpo), yo = await leerFirma(env, d.pase, 'pase'); if (!yo) return sale(mal('Vuelve a intentar.', { pase: true }));
      if (!Object.hasOwn(F, d.fn) || (d.fn !== 'lista' && !CU.test(d.con))) return sale(mal('No autorizado.'));
      return sale(await F[d.fn](env, yo, d, ctx));
    } catch (e) { console.error(e); return sale(mal('Los mensajes no están disponibles en este momento. Intenta en un rato.')); }
  }
};
