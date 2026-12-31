/**
 * Water App – archivos de la bitácora del bote. Corre en Cloudflare (Worker "waterapp-archivos" + R2 "waterapp-archivos", enlazado como ARCHIVOS).
 *
 * El bucket es privado. Nadie sube ni abre nada sin un permiso firmado por Apps Script (BitacoraBote.gs), que decide quién puede:
 *   sube:   seis nombres de archivo exactos, 30 minutos. Un nombre se usa una sola vez.
 *   ve:     un archivo, 6 horas.
 *   borrar: la carpeta de un bote, cuando se elimina una cuenta.
 * La clave compartida se registra UNA sola vez (prepararArchivos) y después nadie la puede cambiar desde afuera.
 */
const MB = 1048576, MAX = 15 * MB;
/* Lo que se abre en el navegador; lo demás solo se descarga. */
const TIPOS = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1, 'application/pdf': 1, 'application/msword': 0, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 0, 'application/vnd.ms-excel': 0, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 0 };
const enc = new TextEncoder(), dec = new TextDecoder();
const deB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
let llave = null;
async function clave(env) {
  if (!llave) { const o = await env.ARCHIVOS.get('_clave'); if (!o) return null; llave = await crypto.subtle.importKey('raw', enc.encode(await o.text()), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']); }
  return llave;
}
async function leer(env, x, k) {
  try {
    const [c, f] = String(x || '').split('.'), q = c && f && await clave(env); if (!q || !await crypto.subtle.verify('HMAC', q, deB64(f), enc.encode(c))) return null;
    const o = JSON.parse(dec.decode(deB64(c))); return o.k === k && o.exp > Date.now() ? o : null;
  } catch (e) { return null; }
}
export default {
  async fetch(req, env) {
    const H = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, PUT, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
    const sale = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...H, 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' } });
    const no = (error, status) => sale({ ok: false, error }, status), u = new URL(req.url), R = env.ARCHIVOS;
    if (req.method === 'OPTIONS') return new Response(null, { headers: H });
    try {
      if (req.method === 'PUT' && u.pathname === '/s') {
        const p = await leer(env, u.searchParams.get('x'), 'sube'), a = u.searchParams.get('a'), t = (req.headers.get('content-type') || '').split(';')[0].trim(), n = Number(req.headers.get('content-length'));
        if (!p || !p.l.includes(a)) return no('El permiso venció. Vuelve a intentar.', 403);
        if (!Object.hasOwn(TIPOS, t)) return no('Ese tipo de archivo no se puede subir.', 415);
        if (n > MAX) return no('El archivo pesa más de 15 MB.', 413);
        const b = await req.arrayBuffer(); if (!b.byteLength || b.byteLength > MAX) return no('El archivo pesa más de 15 MB.', 413);
        await R.put(a, b, { httpMetadata: { contentType: t }, onlyIf: { etagDoesNotMatch: '*' } });   // si ya estaba, se queda el primero
        return sale({ ok: true });
      }
      if (req.method === 'GET' && u.pathname === '/v') {
        const p = await leer(env, u.searchParams.get('x'), 've'); if (!p) return new Response('Este enlace venció. Vuelve a abrir la bitácora en Water App.', { status: 403, headers: { 'content-type': 'text/plain;charset=utf-8' } });
        const o = await R.get(p.a); if (!o) return new Response('Este archivo ya no está.', { status: 404, headers: { 'content-type': 'text/plain;charset=utf-8' } });
        const t = o.httpMetadata.contentType;
        return new Response(o.body, { headers: { ...H, 'content-type': t, 'content-length': o.size, 'content-disposition': `${TIPOS[t] ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(p.n)}`, 'cache-control': 'private, max-age=21600', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' } });
      }
      if (req.method === 'POST' && u.pathname === '/borrar') {
        const p = await leer(env, await req.text(), 'borrar'); if (!p || !/^[0-9a-f]{18}$/.test(p.c)) return no('No autorizado.', 403);
        for (;;) { const l = await R.list({ prefix: p.c + '/' }); if (!l.objects.length) break; await R.delete(l.objects.map(x => x.key)); }
        return sale({ ok: true });
      }
      if (req.method === 'POST' && u.pathname === '/clave') {
        const s = await req.text(); if (!/^[0-9a-f]{128}$/.test(s)) return no('No autorizado.', 403);
        return await R.put('_clave', s, { onlyIf: { etagDoesNotMatch: '*' } }) ? sale({ ok: true }) : no('Ya estaba registrada.', 409);
      }
      return sale({ ok: true, archivos: 'Water App' });
    } catch (e) { console.error(e); return no('No pudimos con ese archivo. Intenta en un rato.', 500); }
  }
};
