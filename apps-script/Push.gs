/**
 * Notificaciones push de Water App (Web Push con VAPID, sin servicios externos).
 * Archivo "Push" del proyecto de Apps Script de Water App.
 *
 * Cómo funciona:
 *  - La app pide permiso y guarda la suscripción del celular en la pestaña "Push" de la hoja.
 *  - El administrador escribe el aviso en la app (#/avisos). Se guarda en la pestaña "Avisos"
 *    y se manda un "toque" a cada celular suscrito. El celular abre el aviso más reciente y lo muestra.
 *
 * Propiedades del script (se crean solas la primera vez, no hay que escribirlas a mano):
 *   PUSH_VAPID_PUBLICA, PUSH_VAPID_PRIVADA. Si las borras, todos tendrían que volver a activar
 *   las notificaciones, así que no las borres.
 *
 * Funciones de la API (agregarlas a la lista "permitidas" de api_()):
 *   appPushClave, appPushGuardar, appPushQuitar, appPushUltimo, appPushEstado, appPushEnviar, appPushCertificado
 */

const PUSH_SUJETO = 'https://www.waterpro.com.co';
const PUSH_COLS = ['Fecha', 'Código', 'Nombre', 'Endpoint', 'Clave p256dh', 'Clave auth', 'Dispositivo', 'Activo (Sí/No)', 'Último error'];
const AVISO_COLS = ['Fecha', 'ID', 'Título', 'Mensaje', 'Enlace', 'Tipo', 'Enviados', 'Fallidos', 'Enviado por'];
const PUSH_FCM = /^fcm:[\w:-]{20,400}$/;   // app de iPhone de la tienda: token de Firebase Cloud Messaging
const PUSH_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com|wns2-[a-z0-9-]+\.notify\.windows\.com)\//i;

const pushHoja_ = () => hoja_('Push', PUSH_COLS);
const avisosHoja_ = () => hoja_('Avisos', AVISO_COLS);
const pushFilas_ = () => { const sh = pushHoja_(), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, PUSH_COLS.length).getValues(); };
const esAdminPush_ = u => esAdmin_(u);   // mismos administradores que la analítica

/* ---------- API de la app ---------- */

/** Clave pública VAPID para que el celular se suscriba. */
function appPushClave(token) {
  return conSesion_(token, () => ({ ok: true, clave: clavesPush_().publica }));
}

/** Guarda (o actualiza) la suscripción de este celular. */
function appPushGuardar(token, sub, dispositivo) {
  return conSesion_(token, u => {
    const ep = String(sub && sub.endpoint || '');
    if (!(PUSH_HOSTS.test(ep) || PUSH_FCM.test(ep)) || ep.length > 1000) return { ok: false, error: 'Suscripción no válida.' };
    const k = sub.keys || {};
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sh = pushHoja_(), filas = pushFilas_();
      const i = filas.findIndex(r => r[3] === ep);
      const fila = [hoy_(), u.codigo, u.nombre, ep, String(k.p256dh || '').slice(0, 200), String(k.auth || '').slice(0, 100), limpio_(dispositivo, 60), 'Sí', ''];
      if (i >= 0) sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]);
      else sh.appendRow(fila);
    } finally { lock.releaseLock(); }
    return { ok: true };
  });
}

/** El afiliado apagó las notificaciones en este celular. */
function appPushQuitar(token, endpoint) {
  return conSesion_(token, u => {
    const filas = pushFilas_(), i = filas.findIndex(r => r[3] === String(endpoint) && r[1] === u.codigo);
    if (i >= 0) pushHoja_().getRange(i + 2, 8).setValue('No');
    return { ok: true };
  });
}

/** El celular la llama al recibir el toque, para saber qué mostrar: el último aviso que es para él.
 *  Los avisos a una sola persona (tipo "Persona WA-XXXXX") solo se le entregan a ella.
 *  Los avisos de administradores (traen nombres y sugerencias) y las pruebas solo se entregan a sus dueños.
 *  Una versión vieja de la app no manda su endpoint: si el último aviso no es para todos, recibe un texto genérico. */
function appPushUltimo(endpoint) {
  const sh = avisosHoja_(), n = sh.getLastRow();
  if (n < 2) return { ok: true, aviso: null };
  const filas = sh.getRange(Math.max(2, n - 29), 1, Math.min(30, n - 1), AVISO_COLS.length).getValues().reverse();
  const aviso = r => ({ id: String(r[1]), titulo: String(r[2]), texto: String(r[3]), url: String(r[4] || '/app/') });
  const sub = endpoint ? pushFilas_().find(r => String(r[3]) === String(endpoint)) : null;
  if (!sub) {
    const r = filas[0];
    return { ok: true, aviso: String(r[5]) === 'Todos' ? aviso(r) : { id: String(r[1]), titulo: 'Water App', texto: 'Tienes una novedad en Water App. Toca para verla.', url: '/app/' } };
  }
  const f = filas_().find(x => String(x[2]) === String(sub[1])), admin = !!f && esAdmin_({ correo: f[6] });
  const mio = x => { const t = String(x[5]); return t === 'Todos' || t === 'Persona ' + sub[1] || (admin && (t === 'Administradores' || (t === 'Prueba' && String(x[8]) === String(sub[2])))); };
  let mar = null;   // El mar de hoy (Mar.gs): el texto de la zona de esta persona
  let r = filas.find(x => mio(x) || crewEsPara_(x[5], sub[1]) || (String(x[5]) === 'Mar' && (mar = marAviso_(String(x[1]), sub[1]))));
  /* un aviso de Crew, de un mensaje o del mar nunca le tapa a nadie un SOS o un trayecto que su celular todavía no ha recibido */
  const hora = ms => 'AV-' + Utilities.formatDate(new Date(ms), ZONA, 'yyyyMMddHHmmss');
  const urgente = () => {
    const desde = hora(Date.now() - 864e5), u = filas.find(x => mio(x) && ['SOS', 'Trayecto', 'Water App'].indexOf(String(x[8])) >= 0 && String(x[1]) >= desde); if (!u) return null;
    const sl = lectHoja_(), k = sl.getLastRow(), L = k < 2 ? [] : sl.getRange(Math.max(2, k - 1999), 2, Math.min(2000, k - 1), 6).getValues(); return L.some(l => String(l[0]) === String(u[1]) && String(l[5]) === String(endpoint)) ? null : u;
  };
  let ch = null; try { ch = chatAvisoDe_(sub[1]); } catch (e) { console.error(e); }   // los mensajes van aparte (CrewChat.gs)
  if (ch && (!r || hora(ch.ms) >= String(r[1]))) { const u = urgente(); return { ok: true, aviso: u ? aviso(u) : ch.aviso }; }
  if (r && (/^(Crew|Mar$)/.test(r[5]) || String(r[8]) === 'Bitácora')) r = urgente() || r;
  return { ok: true, aviso: r ? (String(r[5]) === 'Mar' ? mar : aviso(r)) : null };
}

/** Panel del administrador: cuántos están suscritos y los últimos avisos. */
function appPushEstado(token) {
  return conSesion_(token, u => {
    if (!esAdminPush_(u)) return { ok: false, error: 'Solo el administrador puede enviar notificaciones.' };
    const act = pushFilas_().filter(r => si_(r[7]));
    const disp = {};
    act.forEach(r => { const d = String(r[6] || 'otro').split('-')[0]; disp[d] = (disp[d] || 0) + 1; });
    const sh = avisosHoja_(), n = sh.getLastRow();
    const avisos = n < 2 ? [] : sh.getRange(Math.max(2, n - 9), 1, Math.min(10, n - 1), AVISO_COLS.length).getValues().reverse()
      .map(r => ({ fecha: String(r[0]), titulo: String(r[2]), texto: String(r[3]), tipo: String(r[5]), enviados: r[6], fallidos: r[7] }));
    return {
      ok: true, suscritos: act.length, personas: new Set(act.map(r => r[1])).size, dispositivos: disp,
      mios: act.filter(r => r[1] === u.codigo).length, avisos,
      gente: Object.entries(act.reduce((g, r) => { g[r[1]] = String(r[2]); return g; }, {})).map(([codigo, nombre]) => ({ codigo, nombre }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre))
    };
  });
}

/** Envía un aviso. d = { titulo, texto, url, prueba, para }. Con prueba: true solo le llega al administrador.
 *  Con para (código de afiliado, ej. WA-AB123) solo le llega a esa persona; sin para, a todos. */
function appPushEnviar(token, d) {
  return conSesion_(token, u => {
    if (!esAdminPush_(u)) return { ok: false, error: 'Solo el administrador puede enviar notificaciones.' };
    const titulo = String(d && d.titulo || '').trim().slice(0, 60), texto = String(d && d.texto || '').trim().slice(0, 200);
    let url = String(d && d.url || '/app/').trim();
    if (!/^\/app\/(#\/[\w\/-]*)?$/.test(url) && !/^https:\/\/[^\s"<>]+$/.test(url)) url = '/app/';
    if (!titulo || !texto) return { ok: false, error: 'Escribe el título y el mensaje.' };
    return enviarAviso_(u, titulo, texto, url, !!(d && d.prueba), String(d && d.para || '').trim());
  });
}

/** Manda un aviso a todos los suscritos (con prueba, solo a los celulares de quien lo envía; con para, solo a los de ese código). */
/** crew: lista de códigos. El aviso es de Crew y solo va a ellos. Si trae { muro: true, codigos }, queda como novedad del muro. */
function enviarAviso_(u, titulo, texto, url, prueba, para, urgente, crew) {
  const solo = crew ? (crew.codigos || crew).map(String) : null;
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const subs = pushFilas_().map((r, i) => ({ fila: i + 2, codigo: r[1], ep: String(r[3]), activo: si_(r[7]) }))
      .filter(s => s.activo && (solo ? solo.indexOf(String(s.codigo)) >= 0 : prueba ? s.codigo === u.codigo : !para || s.codigo === para));
    if (!subs.length) return { ok: false, error: prueba ? 'Activa primero las notificaciones en este celular para recibir la prueba.' : para ? 'Esa persona no tiene las notificaciones activadas.' : 'Todavía no hay nadie suscrito a las notificaciones.' };

    const id = 'AV-' + Utilities.formatDate(new Date(), ZONA, 'yyyyMMddHHmmss');
    const sh = avisosHoja_();
    sh.appendRow([hoy_(), id, limpio_(titulo, 60), limpio_(texto, 200), url, solo ? (crew.muro ? 'Crew' : 'Crew ' + solo.join(' ')) : prueba ? 'Prueba' : para ? 'Persona ' + para : 'Todos', '', '', u.nombre]);
    const filaAviso = sh.getLastRow();
    SpreadsheetApp.flush();   // el celular lee el aviso apenas recibe el toque

    const res = enviarPush_(subs.map(s => s.ep), urgente, solo ? 'crew' : '');
    const ph = pushHoja_();
    res.forEach((r, i) => {
      if (r.ok) return;
      if (r.code === 404 || r.code === 410) ph.getRange(subs[i].fila, 8, 1, 2).setValues([['No', 'Vencida ' + hoy_()]]);
      else ph.getRange(subs[i].fila, 9).setValue(r.code + ' ' + hoy_());
    });
    const enviados = res.filter(r => r.ok).length, fallidos = res.length - enviados;
    sh.getRange(filaAviso, 7, 1, 2).setValues([[enviados, fallidos]]);
    return { ok: true, enviados, fallidos, total: res.length };
  } finally { lock.releaseLock(); }
}

/* ---------- Aviso a todos: nuevo proveedor certificado ---------- */

/** Texto del aviso "Nuevo proveedor Water Pro Certified". Al tocarlo abre el perfil del proveedor. */
function avisoCertificado_(p) {
  const nombre = String(p.r[2]).replace(/\s+/g, ' ').trim();
  const capitan = /^(Licencia|Disponible en):/m.test(String(p.r[3]));   // igual que esCapitan() en la app
  return {
    titulo: capitan ? 'Nuevo capitán Water Pro Certified' : 'Nuevo proveedor Water Pro Certified',
    texto: (capitan ? 'El capitán ' + nombre : nombre) + ' ya tiene el sello Water Pro Certified. Toca para ver su perfil.',
    url: '/app/?inst=1#/p/' + String(p.r[0])
  };
}

/** Administrador: manda el aviso de un proveedor certificado. Con prueba: true solo llega a sus propios celulares. */
function appPushCertificado(token, id, prueba) {
  return conSesion_(token, u => {
    if (!esAdminPush_(u)) return { ok: false, error: 'Solo el administrador puede enviar notificaciones.' };
    const p = filaProveedor_(id);
    if (!p) return { ok: false, error: 'No encontramos ese proveedor.' };
    if (!prueba && !si_(p.r[6])) return { ok: false, error: 'Este proveedor todavía no está certificado.' };
    const a = avisoCertificado_(p);
    return enviarAviso_(u, a.titulo, a.texto, a.url, !!prueba);
  });
}

/** Para probar desde el editor: crea las claves si faltan y muestra cuántos suscritos hay. */
function probarPush() {
  const k = clavesPush_();
  console.log('Clave pública: ' + k.publica);
  console.log('Suscripciones activas: ' + pushFilas_().filter(r => si_(r[7])).length);
}

/* ---------- Envío ---------- */

/** Reparte: Web Push para la app web y Firebase para la app de iPhone de la tienda. Devuelve un resultado por endpoint, en el mismo orden. */
function enviarPush_(endpoints, urgente, tema) {   // urgente: el SOS despierta el celular aunque esté en ahorro de batería
  const out = new Array(endpoints.length), web = [], fcm = [];
  endpoints.forEach((ep, i) => (PUSH_FCM.test(String(ep)) ? fcm : web).push(i));
  if (web.length) enviarWebPush_(web.map(i => endpoints[i]), urgente, tema).forEach((r, j) => { out[web[j]] = r; });
  if (fcm.length) enviarFcm_(fcm.map(i => String(endpoints[i])), urgente).forEach((r, j) => { out[fcm[j]] = r; });
  return out;
}

/** Avisos a la app de iPhone por Firebase Cloud Messaging (API HTTP v1).
 *  APAGADO hasta que exista la propiedad FCM_PROYECTO (water-app-91feb) y el permiso firebase.messaging (ver apps-script/LEEME.md).
 *  El texto es el mismo que la app web lee con appPushUltimo, así cada persona recibe solo lo que es para ella. */
function enviarFcm_(eps, urgente) {
  const proyecto = PropertiesService.getScriptProperties().getProperty('FCM_PROYECTO');
  if (!proyecto) return eps.map(() => ({ ok: false, code: 0 }));
  const url = 'https://fcm.googleapis.com/v1/projects/' + proyecto + '/messages:send';
  const auth = 'Bearer ' + ScriptApp.getOAuthToken(), out = [];
  for (let i = 0; i < eps.length; i += 50) {
    const lote = eps.slice(i, i + 50);
    const reqs = lote.map(ep => {
      const a = (appPushUltimo(ep) || {}).aviso || { titulo: 'Water App', texto: 'Tienes una novedad en Water App. Toca para verla.', url: '/app/' };
      const msg = { token: ep.slice(4), notification: { title: String(a.titulo || 'Water App'), body: String(a.texto || '') },
        data: { url: String(a.url || '/app/'), id: String(a.id || '') },
        apns: { headers: { 'apns-priority': '10' }, payload: { aps: { sound: 'default', 'thread-id': 'wa-' + (a.id || 'aviso'), 'interruption-level': urgente ? 'time-sensitive' : 'active' } } } };
      return { url: url, method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: auth }, payload: JSON.stringify({ message: msg }) };
    });
    let resp;
    try { resp = UrlFetchApp.fetchAll(reqs); }
    catch (e) { console.error(e); resp = lote.map(() => null); }
    resp.forEach(r => {
      let c = r ? r.getResponseCode() : 0;
      if (r && c >= 300) { const t = r.getContentText(); console.warn('fcm ' + c + ' ' + t.slice(0, 200)); if (c === 404 || /UNREGISTERED/.test(t)) c = 410; }   // token vencido: se apaga como en Web Push
      out.push({ ok: c >= 200 && c < 300, code: c });
    });
  }
  return out;
}

function enviarWebPush_(endpoints, urgente, tema) {
  const k = clavesPush_(), jwts = {};
  const out = [];
  for (let i = 0; i < endpoints.length; i += 50) {
    const lote = endpoints.slice(i, i + 50);
    const reqs = lote.map(ep => {
      const aud = ep.match(/^https:\/\/[^\/]+/)[0];
      jwts[aud] = jwts[aud] || jwtVapid_(aud, k);
      const headers = { Authorization: 'vapid t=' + jwts[aud] + ', k=' + k.publica, TTL: tema === 'mar' ? '14400' : '86400', Urgency: urgente || /push\.apple\.com/i.test(aud) ? 'high' : 'normal' };   // Apple solo entrega de inmediato con "high"; con "normal" el iPhone puede guardarlo para después
      if (!/push\.apple\.com/i.test(aud)) headers.Topic = tema || 'aviso';   // Apple rechaza el Topic (400 BadWebPushTopic): sin esto no les llegaba nada a los iPhone
      return { url: ep, method: 'post', muteHttpExceptions: true, followRedirects: false, headers: headers };
    });
    let resp;
    try { resp = UrlFetchApp.fetchAll(reqs); }
    catch (e) { console.error(e); resp = lote.map(() => null); }
    resp.forEach(r => { const c = r ? r.getResponseCode() : 0; out.push({ ok: c >= 200 && c < 300, code: c }); if (r && c >= 300) console.warn('push ' + c + ' ' + r.getContentText().slice(0, 200)); });
  }
  return out;
}

function jwtVapid_(aud, k) {
  const b64 = s => pushB64u_(pushUtf8_(s));
  const datos = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' +
    b64(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: PUSH_SUJETO }));
  return datos + '.' + pushB64u_(p256Firmar_(pushUtf8_(datos), BigInt('0x' + pushHex_(pushB64uDec_(k.privada)))));
}

function clavesPush_() {
  const props = PropertiesService.getScriptProperties();
  let pub = props.getProperty('PUSH_VAPID_PUBLICA'), priv = props.getProperty('PUSH_VAPID_PRIVADA');
  if (pub && priv) return { publica: pub, privada: priv };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    pub = props.getProperty('PUSH_VAPID_PUBLICA'); priv = props.getProperty('PUSH_VAPID_PRIVADA');
    if (pub && priv) return { publica: pub, privada: priv };
    // 256 bits al azar: UUID v4 de Java (SecureRandom) pasados por SHA-256
    let semilla = '';
    for (let i = 0; i < 6; i++) semilla += Utilities.getUuid();
    const d = BigInt('0x' + pushHex_(pushSha256_(pushUtf8_(semilla + Date.now())))) % (P256.n - B1_) + B1_;
    const Q = p256Mul_(d, [P256.gx, P256.gy]);
    priv = pushB64u_(pushBytes_(d, 32));
    pub = pushB64u_([4].concat(pushBytes_(Q[0], 32), pushBytes_(Q[1], 32)));
    props.setProperties({ PUSH_VAPID_PUBLICA: pub, PUSH_VAPID_PRIVADA: priv });
    return { publica: pub, privada: priv };
  } finally { lock.releaseLock(); }
}

/* ---------- ECDSA P-256 (ES256) con BigInt ---------- */
// Apps Script no acepta literales BigInt (1n), por eso se crean así
const B0_ = BigInt(0), B1_ = BigInt(1), B2_ = BigInt(2), B3_ = BigInt(3), B4_ = BigInt(4), B8_ = BigInt(8);

const P256 = {
  p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
  n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  gx: BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),
  gy: BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')
};
const pushMod_ = (a, m) => { const r = a % m; return r < B0_ ? r + m : r; };
function pushInv_(a, m) {   // inverso modular (Euclides extendido)
  let [r0, r1, s0, s1] = [pushMod_(a, m), m, B1_, B0_];
  while (r1 !== B0_) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  return pushMod_(s0, m);
}
// Coordenadas jacobianas [X, Y, Z]; Z = 0 es el punto al infinito
function jDoble_(P) {
  const p = P256.p, [X, Y, Z] = P;
  if (Z === B0_ || Y === B0_) return [B0_, B1_, B0_];
  const YY = Y * Y % p, S = B4_ * X * YY % p, ZZ = Z * Z % p;
  const M = B3_ * (X - ZZ) * (X + ZZ) % p;   // a = -3
  const X3 = pushMod_(M * M - B2_ * S, p);
  return [X3, pushMod_(M * (S - X3) - B8_ * YY * YY, p), B2_ * Y * Z % p];
}
function jSuma_(P, Q) {
  const p = P256.p;
  if (P[2] === B0_) return Q; if (Q[2] === B0_) return P;
  const Z1Z1 = P[2] * P[2] % p, Z2Z2 = Q[2] * Q[2] % p;
  const U1 = P[0] * Z2Z2 % p, U2 = Q[0] * Z1Z1 % p;
  const S1 = P[1] * Q[2] % p * Z2Z2 % p, S2 = Q[1] * P[2] % p * Z1Z1 % p;
  if (U1 === U2) return S1 === S2 ? jDoble_(P) : [B0_, B1_, B0_];
  const H = pushMod_(U2 - U1, p), R = pushMod_(S2 - S1, p), HH = H * H % p, HHH = H * HH % p, V = U1 * HH % p;
  const X3 = pushMod_(R * R - HHH - B2_ * V, p);
  return [X3, pushMod_(R * (V - X3) - S1 * HHH, p), P[2] * Q[2] % p * H % p];
}
function p256Mul_(k, G) {
  let R = [B0_, B1_, B0_], A = [G[0], G[1], B1_];
  while (k > B0_) { if (k & B1_) R = jSuma_(R, A); A = jDoble_(A); k >>= B1_; }
  const zi = pushInv_(R[2], P256.p), zi2 = zi * zi % P256.p;
  return [R[0] * zi2 % P256.p, R[1] * zi2 % P256.p * zi % P256.p];
}
/** Firma ES256: devuelve r||s (64 bytes). k determinístico según RFC 6979. */
function p256Firmar_(msg, d) {
  const n = P256.n, h = pushSha256_(msg), e = BigInt('0x' + pushHex_(h)) % n;
  const x = pushBytes_(d, 32), h1 = pushBytes_(e, 32);
  let V = new Array(32).fill(1), K = new Array(32).fill(0);
  K = pushHmac_(K, V.concat([0], x, h1)); V = pushHmac_(K, V);
  K = pushHmac_(K, V.concat([1], x, h1)); V = pushHmac_(K, V);
  for (;;) {
    V = pushHmac_(K, V);
    const k = BigInt('0x' + pushHex_(V));
    if (k > B0_ && k < n) {
      const r = p256Mul_(k, [P256.gx, P256.gy])[0] % n;
      const s = pushInv_(k, n) * (e + r * d) % n;
      if (r !== B0_ && s !== B0_) return pushBytes_(r, 32).concat(pushBytes_(s, 32));
    }
    K = pushHmac_(K, V.concat([0])); V = pushHmac_(K, V);
  }
}

/* ---------- bytes (0..255) ---------- */
const pushSgn_ = a => a.map(b => b > 127 ? b - 256 : b);
const pushUns_ = a => Array.from(a, b => b & 255);
const pushUtf8_ = s => pushUns_(Utilities.newBlob(s).getBytes());
const pushSha256_ = a => pushUns_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, pushSgn_(a)));
const pushHmac_ = (k, a) => pushUns_(Utilities.computeHmacSha256Signature(pushSgn_(a), pushSgn_(k)));
const pushHex_ = a => a.map(b => ('0' + b.toString(16)).slice(-2)).join('');
const pushBytes_ = (x, len) => { const h = x.toString(16).padStart(len * 2, '0'); const o = []; for (let i = 0; i < len * 2; i += 2) o.push(parseInt(h.substr(i, 2), 16)); return o; };
const pushB64u_ = a => Utilities.base64EncodeWebSafe(pushSgn_(a)).replace(/=+$/, '');
const pushB64uDec_ = s => pushUns_(Utilities.base64DecodeWebSafe(s + '==='.slice((s.length + 3) % 4)));

/* ---------- Aviso a los administradores (nueva solicitud de proveedor) ---------- */

/** Manda un toque solo a los celulares de los administradores. No lleva datos personales: el texto es genérico. */
function pushAdmins_(titulo, texto, url) {
  try {
    const correoDe = {};
    filas_().forEach(f => { correoDe[String(f[2])] = f[6]; });
    const subs = pushFilas_().map((r, i) => ({ fila: i + 2, codigo: String(r[1]), ep: String(r[3]), activo: si_(r[7]) }))
      .filter(s => s.activo && esAdmin_({ correo: correoDe[s.codigo] }));
    if (!subs.length) return 0;
    const sh = avisosHoja_();
    sh.appendRow([hoy_(), 'AV-' + Utilities.formatDate(new Date(), ZONA, 'yyyyMMddHHmmss'), limpio_(titulo, 60), limpio_(texto, 200), url || '/app/', 'Administradores', '', '', 'Water App']);
    const filaAviso = sh.getLastRow();
    SpreadsheetApp.flush();
    const res = enviarPush_(subs.map(s => s.ep));
    const ph = pushHoja_();
    res.forEach((r, i) => { if (!r.ok && (r.code === 404 || r.code === 410)) ph.getRange(subs[i].fila, 8, 1, 2).setValues([['No', 'Vencida ' + hoy_()]]); });
    const enviados = res.filter(r => r.ok).length;
    sh.getRange(filaAviso, 7, 1, 2).setValues([[enviados, res.length - enviados]]);
    return enviados;
  } catch (e) { console.error('pushAdmins_: ' + e); return 0; }
}
