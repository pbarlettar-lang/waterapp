/**
 * Water App – Crew: mensajes directos.
 *
 * Los mensajes NO pasan por aquí ni quedan en la hoja: viven en Cloudflare (servidor-chat/worker.js). Aquí se decide quién es cada persona
 * y quién le puede escribir a quién, y se firma con CHAT_SECRETO, que solo conocen los dos servidores.
 *
 * Propiedades: CHAT_URL (dirección del Worker, sin / al final) · CHAT_SECRETO (la crea prepararChat, nadie la escribe a mano) ·
 *   CREW_MENSAJES: "Admin" = solo administradores (prueba), "Sí" = todos, vacío = apagado. Necesita también CREW_SEGUIR.
 * API (lista "permitidas" de WhatsApp.gs): appChatPase, appChatAbrir, appChatBloquear, appChatReportar, appChatReportes, appChatResolver, chatAviso.
 *
 * Avisos: NO se escriben en la pestaña "Avisos" (el celular solo mira los últimos 30 y un SOS podría quedar por fuera). Van en
 * "Crew avisos de mensajes", una fila por persona, y nunca se muestran por encima de un SOS o un trayecto que el celular no ha recibido.
 */
const CHAT_AV_COLS = ['Código', 'ID', 'Título', 'Texto', 'Enlace', 'Milisegundos'], CHAT_AV_DIA = 4000;   // tope de avisos al día, para que nunca se acabe el cupo de Google que usa el SOS
const chatP_ = k => String(PropertiesService.getScriptProperties().getProperty(k) || '').trim();
const chatPara_ = u => !!(chatP_('CHAT_URL') && chatP_('CHAT_SECRETO')) && crewModo_('CREW_MENSAJES', u) && crewSegPara_(u);
const chatHmac_ = c => Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(c, chatP_('CHAT_SECRETO'))).replace(/=+$/, '');
const chatFirma_ = o => { const c = Utilities.base64EncodeWebSafe(JSON.stringify(o), Utilities.Charset.UTF_8).replace(/=+$/, ''); return c + '.' + chatHmac_(c); };
function chatLeeFirma_(x, k) {
  try { const p = String(x || '').split('.'); if (!chatP_('CHAT_SECRETO') || p.length !== 2 || chatHmac_(p[0]) !== p[1]) return null; const o = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0] + '==='.slice((p[0].length + 3) % 4))).getDataAsString('UTF-8')); return o.k === k && o.exp > Date.now() ? o : null; }
  catch (e) { return null; }
}
/** Una orden para el Worker. Devuelve su respuesta o null. */
function chatOrden_(op, x) {
  if (!chatP_('CHAT_URL') || !chatP_('CHAT_SECRETO')) return null;
  try { const r = UrlFetchApp.fetch(chatP_('CHAT_URL') + '/interno', { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: chatFirma_(Object.assign({}, x, { k: 'int', op: op, exp: Date.now() + 120000 })) }); if (r.getResponseCode() !== 200) { console.error('chat ' + op + ' ' + r.getResponseCode()); return null; } return JSON.parse(r.getContentText()); }
  catch (e) { console.error('chat ' + op + ': ' + e); return null; }
}
/** Le manda al Worker todos los bloqueos y suspensiones. Se llama cada vez que cambian; si falla, se repite la próxima vez que alguien abra sus mensajes. */
function chatSinc_() {
  if (!chatP_('CHAT_URL')) return true;
  const m = {}, r = chatOrden_('sinc', { l: crewF_(crewH_('b')).map(x => [x[0] === '*' ? '*' : crewPidDe_(m, String(x[0])), crewPidDe_(m, String(x[1]))]) }), ok = !!(r && r.ok);
  PropertiesService.getScriptProperties().setProperty('CHAT_PENDIENTE', ok ? 'No' : 'Sí'); return ok;
}
/** Ejecutar UNA vez desde el editor, con CHAT_URL ya puesta: crea la clave y la registra en el Worker. CHAT_APP: la dirección /exec?api=1 que usa la app. */
function prepararChat() { soloEditor_();
  const p = PropertiesService.getScriptProperties(); if (!chatP_('CHAT_URL') || !chatP_('CHAT_APP')) throw new Error('Faltan CHAT_URL y CHAT_APP.'); if (chatP_('CHAT_SECRETO')) throw new Error('Ya está preparado.');
  const s = [1, 2, 3, 4].map(() => Utilities.getUuid().replace(/-/g, '')).join(''), r = JSON.parse(UrlFetchApp.fetch(chatP_('CHAT_URL') + '/clave', { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: JSON.stringify({ s: s, app: chatP_('CHAT_APP') }) }).getContentText());
  if (!r.ok) throw new Error(r.error); p.setProperty('CHAT_SECRETO', s); console.log(chatSinc_() ? 'Listo: los dos servidores se reconocen.' : 'La clave quedó, pero falló la primera prueba.');
}
const CHAT_NO = { ok: false, cerrada: true, error: 'Los mensajes no están disponibles en este momento.' };
const chatYo_ = u => { const yo = String(u.codigo), p = crewPerfiles_()[yo] || {}; return { u: crewPid_(yo), q: p.apodo || crewNombre_(u), av: p.av || '', cap: !!capitanesAprobados_()[yo] }; };

/** Con esto la app habla directo con el Worker durante una hora. */
function appChatPase(token) {
  return conSesion_(token, u => {
    if (crewCerrada_() || !chatPara_(u)) return CHAT_NO; if (crewSuspendido_(u.codigo)) return CREW_ERR.sus;
    if (chatP_('CHAT_PENDIENTE') !== 'No' && !chatSinc_()) return CHAT_NO;   // sin los bloqueos al día no se abre
    const y = chatYo_(u), exp = Date.now() + 36e5; return { ok: true, url: chatP_('CHAT_URL'), pase: chatFirma_(Object.assign({ k: 'pase', exp: exp }, y)), exp: exp, yo: y.u, acepto: crewAceptadas_(u.codigo) };
  });
}
/** Permiso para escribirle a alguien por primera vez. Va directo si esa persona me sigue o es de mi gente; si no, como solicitud, con el texto revisado. */
function appChatAbrir(token, cu, texto, acepta) {
  return conSesion_(token, u => {
    if (crewCerrada_() || !chatPara_(u)) return CHAT_NO;
    const yo = String(u.codigo), R = crewRel_(yo), otro = crewCodDe_(cu, R.dentro), t = String(texto || '').trim().slice(0, 1000); if (crewSuspendido_(yo)) return CREW_ERR.sus;
    if (!otro || otro === yo || R.oc[otro]) return { ok: false, falta: true, error: 'No puedes escribirle a esta persona.' };
    if (!t) return { ok: false, error: 'Escribe tu mensaje.' };
    if (!crewAceptar_(u, acepta)) return { ok: false, reglas: true, error: 'Acepta las reglas de Crew para escribir.' };
    const mia = genteFilas_().some(r => r[4] === 'aceptado' && ((String(r[1]) === yo && String(r[2]) === otro) || (String(r[1]) === otro && String(r[2]) === yo))), directo = mia || R.sigue(otro, yo);
    if (!directo) {
      if (/https?:|www\.|\b[\w-]+\.(com|co|net|org|io|me|app|link|ly)\b/i.test(t)) return { ok: false, error: 'El primer mensaje no puede llevar enlaces.' };
      const cache = CacheService.getScriptCache(), k = 'chatsol_' + yo, n = Number(cache.get(k)) || 0; if (n >= 20) return { ok: false, error: 'Ya enviaste muchas solicitudes hoy. Sigue mañana.' }; cache.put(k, String(n + 1), 21600);
      const ia = crewRevisaIA_(t, null); if (!ia) return { ok: false, error: 'No pudimos enviarlo ahora. Intenta en un rato.' }; if (!ia.ok) return { ok: false, error: 'Ese mensaje no va con las reglas de Crew. Cámbialo e intenta de nuevo.' };
    }
    return { ok: true, abrir: chatFirma_({ k: 'abrir', de: crewPid_(yo), para: String(cu), directo: directo, t: directo ? '' : t, per: Object.assign(crewCara_(R, crewPerfiles_(), otro), { cap: !!capitanesAprobados_()[otro] }), exp: Date.now() + 300000 }) };
  });
}
/** Bloquea desde una conversación o un perfil. Es el mismo bloqueo de Crew. */
function appChatBloquear(token, cu) {
  return conSesion_(token, u => {
    const yo = String(u.codigo), m = {}, otro = filas_().map(f => String(f[2])).find(c => c && crewPidDe_(m, c) === String(cu)); if (!otro || otro === yo) return CREW_ERR.ido;
    crewLock_(() => { const sh = crewH_('b'); if (!crewF_(sh).some(r => String(r[0]) === yo && String(r[1]) === otro)) sh.appendRow([yo, otro, 'CB-' + Utilities.getUuid().slice(0, 8), hoy_()]); });
    chatSinc_(); return { ok: true };
  });
}
function appChatReportar(token, cu, motivo) {
  return conSesion_(token, u => {
    if (!chatPara_(u)) return CHAT_NO;
    const mot = CREW_MOTIVOS.indexOf(motivo) >= 0 ? motivo : 'Otra cosa', r = chatOrden_('reportar', { de: crewPid_(u.codigo), contra: String(cu), mot: mot }); if (!r) return CHAT_NO; if (!r.ok) return r;
    if (!r.ya) pushAdmins_('Crew: reportaron una conversación', mot + '. Toca para revisarla.', '/app/#/crew/revisar'); return { ok: true };
  });
}
/** Administradores: las conversaciones reportadas, con la copia de sus últimos mensajes. Es lo único que el equipo puede leer. */
function appChatReportes(token) {
  return conSesion_(token, u => { if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden revisar.' }; if (!chatPara_(u)) return { ok: true, lista: [] }; const r = chatOrden_('reportes', {}); return r && r.ok ? { ok: true, lista: r.l } : CHAT_NO; });
}
/** accion: 'ok' (está bien) o 'suspender' (no puede escribir ni publicar). En los dos casos se borra la copia. */
function appChatResolver(token, id, accion) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden revisar.' };
    const r = chatOrden_('resolver', { id: String(id) }); if (!r) return CHAT_NO; if (!r.ok) return r;
    if (accion === 'suspender') { const m = {}, c = filas_().map(f => String(f[2])).find(x => x && crewPidDe_(m, x) === r.contra); if (c) { crewLock_(() => { const sb = crewH_('b'); if (!crewF_(sb).some(x => x[0] === '*' && String(x[1]) === c)) sb.appendRow(['*', c, 'CB-' + Utilities.getUuid().slice(0, 8), hoy_()]); }); chatSinc_(); } }
    return { ok: true };
  });
}

/* ---------- aviso al celular ---------- */
const chatAvH_ = () => hoja_('Crew avisos de mensajes', CHAT_AV_COLS);
/** La llama el Worker cuando alguien recibe un mensaje y no tiene la conversación abierta. El aviso dice quién escribió, nunca qué. */
function chatAviso(x) {
  const o = chatLeeFirma_(x, 'aviso'); if (!o) return { ok: false };
  const cache = CacheService.getScriptCache(), k = 'chatav_' + new Date(Date.now() - 18e6).toISOString().slice(0, 10), n = Number(cache.get(k)) || 0; if (n >= CHAT_AV_DIA || crewCerrada_()) return { ok: false };
  let cod = cache.get('cu_' + o.para); if (!cod) { cod = crewCodDe_(o.para); if (!cod) return { ok: false }; cache.put('cu_' + o.para, cod, 21600); }
  if (!crewAjustes_()(cod).mensajes) return { ok: false };
  const subs = pushFilas_().filter(r => si_(r[7]) && String(r[1]) === cod).map(r => String(r[3])); if (!subs.length) return { ok: false };
  cache.put(k, String(n + subs.length), 21600);
  const ms = Date.now(), fila = [cod, 'CH-' + ms, puntoTexto_(o.q + (o.sol ? ' te quiere escribir' : ' te escribió'), 60), o.sol ? 'Toca para ver su solicitud.' : 'Toca para leer el mensaje.', '/app/#/crew/' + String(o.de).replace(/^CU-/, 'MS-'), ms];
  crewLock_(() => { const sh = chatAvH_(), i = crewF_(sh).findIndex(r => String(r[0]) === cod); if (i >= 0) sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila); });
  const res = enviarPush_(subs, false, 'mensaje'); if (res.some(r => r.code === 404 || r.code === 410)) { const F = pushFilas_(); res.forEach((r, i) => { const j = F.findIndex(f => String(f[3]) === subs[i]); if (j >= 0 && (r.code === 404 || r.code === 410)) pushHoja_().getRange(j + 2, 8, 1, 2).setValues([['No', 'Vencida ' + hoy_()]]); }); }
  return { ok: true };
}
/** La usa Push.gs: el aviso de mensaje de esta persona en las últimas 24 horas, o null. */
function chatAvisoDe_(codigo) { const r = crewF_(chatAvH_()).find(x => String(x[0]) === String(codigo)); return r && Number(r[5]) > Date.now() - 864e5 ? { ms: Number(r[5]), aviso: { id: String(r[1]), titulo: puntoLee_(r[2]), texto: String(r[3]), url: String(r[4]) } } : null; }

/* ---------- eliminar una cuenta ---------- */
/** Borra los mensajes, a quién sigue y sus avisos. Ejecutar crewBorrarSocial_('WA-…') ANTES de borrar la fila de "Afiliados". */
function crewBorrarSocial_(codigo) {
  codigo = String(codigo); const r = chatP_('CHAT_URL') ? chatOrden_('borrar', { u: crewPid_(codigo) }) : { ok: true }; if (!r || !r.ok) throw new Error('No se pudieron borrar los mensajes. Intenta de nuevo.');
  crewLock_(() => [[crewSegH_(), [0, 1]], [crewAmigosH_(), [0]], [chatAvH_(), [0]]].forEach(x => { const F = crewF_(x[0]); for (let i = F.length - 1; i >= 0; i--) if (x[1].some(j => String(F[i][j]) === codigo)) x[0].deleteRow(i + 2); }));
  CacheService.getScriptCache().remove('cu_' + crewPid_(codigo)); console.log('Listo: ' + codigo + ' ya no tiene mensajes ni seguidores.');
}
/** Para hacerlo desde el editor: escribir el código en la propiedad CREW_BORRAR y ejecutar esta función. */
function borrarSocialDePropiedad() { soloEditor_(); const p = PropertiesService.getScriptProperties(), c = chatP_('CREW_BORRAR'); if (!/^WA-/.test(c)) throw new Error('Escribe el código en la propiedad CREW_BORRAR.'); crewBorrarSocial_(c); p.deleteProperty('CREW_BORRAR'); }
