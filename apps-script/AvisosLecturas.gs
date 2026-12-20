/**
 * Lecturas de los avisos push: quién lo recibió en el celular y quién lo tocó.
 * Archivo NUEVO "AvisosLecturas" del proyecto de Apps Script (no cambia Push.gs).
 *
 * Cómo funciona:
 *  - Cuando el aviso llega al celular, la app (sw.js, evento "push") llama appPushVisto(endpoint, id, 'recibido').
 *  - Cuando la persona toca el aviso (evento "notificationclick") llama appPushVisto(endpoint, id, 'abierto').
 *  - Se guarda una fila por aviso, celular y tipo en la pestaña "Lecturas avisos" (sin repetir).
 *  - El panel de Notificaciones (#/avisos) llama appPushLecturas(token) y muestra
 *    "12 lo recibieron · 7 lo abrieron" con los nombres, también para los avisos solo a administradores.
 *  - Ver un aviso sin tocarlo no se puede medir: el celular no avisa eso.
 *
 * El celular se identifica por su suscripción (endpoint), que ya está en la pestaña "Push".
 * No hace falta sesión: el endpoint es una dirección secreta de cada celular y solo se aceptan los que están en "Push".
 *
 * Agregar a la lista "permitidas" de api_() (WhatsApp.gs):  appPushVisto: appPushVisto, appPushLecturas: appPushLecturas
 */

const LECT_COLS = ['Fecha', 'Aviso ID', 'Tipo', 'Código', 'Nombre', 'Dispositivo', 'Endpoint'];
const lectHoja_ = () => hoja_('Lecturas avisos', LECT_COLS);

/** Lo llama el celular (service worker). tipo: 'recibido' o 'abierto'. */
function appPushVisto(endpoint, avisoId, tipo) {
  const ep = String(endpoint || ''), id = String(avisoId || ''), t = tipo === 'abierto' ? 'Abierto' : 'Recibido';
  if (!PUSH_HOSTS.test(ep) || ep.length > 1000 || !/^AV-\d{14}$/.test(id)) return { ok: false };
  const cache = CacheService.getScriptCache(), clave = 'lv_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, ep + '|' + id + '|' + t)).slice(0, 22);
  if (cache.get(clave)) return { ok: true };
  const sub = pushFilas_().find(r => String(r[3]) === ep);
  if (!sub) return { ok: false };
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('LECTURAS_DESDE')) props.setProperty('LECTURAS_DESDE', id);   // primer aviso medido
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = lectHoja_(), n = sh.getLastRow();
    const ya = n < 2 ? [] : sh.getRange(Math.max(2, n - 1999), 2, Math.min(2000, n - 1), 6).getValues();   // Aviso ID … Endpoint
    if (!ya.some(r => String(r[0]) === id && r[1] === t && String(r[5]) === ep)) {
      sh.appendRow([hoy_(), id, t, sub[1], sub[2], sub[6], ep]);
    }
    cache.put(clave, '1', 21600);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/** Panel del administrador: por cada uno de los últimos 10 avisos, cuántos lo recibieron y cuántos lo abrieron, y quiénes. */
function appPushLecturas(token) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores ven las lecturas.' };
    const props = PropertiesService.getScriptProperties();
    let desde = props.getProperty('LECTURAS_DESDE');
    if (!desde) { desde = 'AV-' + Utilities.formatDate(new Date(), ZONA, 'yyyyMMddHHmmss'); props.setProperty('LECTURAS_DESDE', desde); }

    const sa = avisosHoja_(), na = sa.getLastRow();
    const avisos = na < 2 ? [] : sa.getRange(Math.max(2, na - 9), 1, Math.min(10, na - 1), AVISO_COLS.length).getValues().reverse();
    const ids = {};
    avisos.forEach(a => { ids[String(a[1])] = { rec: {}, abr: {}, recCel: 0, abrCel: 0 }; });

    const sl = lectHoja_(), nl = sl.getLastRow();
    const lect = nl < 2 ? [] : sl.getRange(2, 1, nl - 1, 7).getValues();
    const visto = {};
    lect.forEach(r => {
      const x = ids[String(r[1])]; if (!x) return;
      const cel = String(r[6]), quien = String(r[3]), nombre = String(r[4] || 'Sin nombre').split(' ')[0];
      const marcar = (lado, cnt) => { const kk = String(r[1]) + lado + cel; if (visto[kk]) return; visto[kk] = 1; x[cnt]++; x[lado][quien] = nombre; };
      if (r[2] === 'Abierto') { marcar('abr', 'abrCel'); marcar('rec', 'recCel'); }   // si lo abrió, también le llegó
      else marcar('rec', 'recCel');
    });

    return {
      ok: true, desde,
      avisos: avisos.map(a => {
        const id = String(a[1]), x = ids[id];
        return {
          id, fecha: String(a[0]), titulo: String(a[2]), tipo: String(a[5]), enviados: a[6],
          medido: id >= desde,
          recibieron: Object.keys(x.rec).length, abrieron: Object.keys(x.abr).length,
          celRecibieron: x.recCel, celAbrieron: x.abrCel,
          quienRecibio: Object.values(x.rec), quienAbrio: Object.values(x.abr)
        };
      })
    };
  });
}
