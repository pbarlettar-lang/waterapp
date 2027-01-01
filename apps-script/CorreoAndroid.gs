/**
 * "Water App ya está en Google Play": aviso al celular y correo para quienes tienen Android.
 * Se corre a mano desde el editor (no es parte de la API):
 *   1. pruebaAndroid()     → correo y aviso SOLO para ADMIN_CORREO (Paolo).
 *   2. programarAndroid()  → con el OK de Paolo y el botón de Google Play ya publicado: deja listos el aviso (una vez) y el correo (por tandas, 7 p. m.).
 *   Para frenar todo: quitarAndroid().
 * A quién: el aviso, a quien activó los avisos en un Android. El correo, a quien tiene "Acepta novedades" = Sí, menos quien solo tiene iPhone
 * (en la pestaña Push). De los demás no se sabe qué celular tienen: por eso el correo dice "si tu celular es Android".
 * Sale SIEMPRE de @waterpro.com.co por Resend; si falla, se detiene. Queda en "Correos novedades"; el tope por noche se comparte
 * con los demás correos masivos para dejarles cupo a los códigos de ingreso.
 */
const ANDROID_OK = true;   // OK de Paolo: 31 dic 2026, 9:02 p. m. En false solo sale la prueba
const ANDROID_LOTE = 'android-2027-01';
const ANDROID_AVISO_HORA = '2027-01-01T10:00:00-05:00';
const ANDROID_MAX_DIA = 58;
const ANDROID_URL = 'https://play.google.com/store/apps/details?id=co.com.waterpro.app';
const ANDROID_AVISO = ['Water App ya está en Google Play', 'Descárgala gratis. Después borra el ícono viejo: es la misma app, con tu misma cuenta.'];

function pruebaAndroid() { soloEditor_();
  const r = correoAndroidA_(ADMIN_CORREO, 'Paolo'), f = filas_().find(x => norm_(x[6]) === norm_(ADMIN_CORREO));
  const a = f ? enviarAviso_({ codigo: String(f[2]), nombre: 'Paolo' }, ANDROID_AVISO[0], ANDROID_AVISO[1], ANDROID_URL, true) : { ok: false, error: 'sin afiliado' };
  console.log('Correo: ' + (r.ok ? 'enviado' : 'falló ' + r.error) + ' · Aviso: ' + JSON.stringify(a) + ' · Si se aprueba: ' + pendientesAndroid_().lista.length + ' correos y ' + androides_().con.length + ' personas con aviso');
}
function programarAndroid() { soloEditor_();
  if (!ANDROID_OK) return console.log('ANDROID_OK está en false: falta el OK de Paolo.');
  quitarAndroid_();
  const cuando = new Date(ANDROID_AVISO_HORA), ya = PropertiesService.getScriptProperties().getProperty('ANDROID_AVISADO');
  if (!ya && cuando.getTime() > Date.now()) ScriptApp.newTrigger('avisoAndroid').timeBased().at(cuando).create();
  ScriptApp.newTrigger('enviarCorreoAndroid').timeBased().everyDays(1).atHour(19).nearMinute(30).create();
  console.log('Aviso: ' + (ya ? 'ya salió' : cuando.getTime() > Date.now() ? 'programado' : 'esa hora ya pasó, NO quedó programado') + ' · Correo cada día hacia las 7:30 p. m. Pendientes: ' + pendientesAndroid_().lista.length);
}
function quitarAndroid() { soloEditor_(); quitarAndroid_(); console.log('Aviso y correo de Android frenados.'); }
function quitarAndroid_() { ScriptApp.getProjectTriggers().filter(t => ['avisoAndroid', 'enviarCorreoAndroid'].indexOf(t.getHandlerFunction()) >= 0).forEach(t => ScriptApp.deleteTrigger(t)); }

/** con: códigos con avisos activos en un Android. soloIphone: los que alguna vez activaron avisos en iPhone y nunca en Android. */
function androides_() {
  const a = {}, i = {}, act = {};
  pushFilas_().forEach(r => { const c = String(r[1]), d = String(r[6]); if (/^android/.test(d)) { a[c] = 1; if (si_(r[7])) act[c] = 1; } else if (/^iphone/.test(d)) i[c] = 1; });
  return { con: Object.keys(act), todos: a, soloIphone: new Set(Object.keys(i).filter(c => !a[c])) };
}

/** La llama el activador, una sola vez. Va persona por persona: así no les llega a los iPhone. */
function avisoAndroid() {
  const p = PropertiesService.getScriptProperties();
  if (!ANDROID_OK || p.getProperty('ANDROID_AVISADO') || Math.abs(Date.now() - new Date(ANDROID_AVISO_HORA).getTime()) > 2 * 36e5) return;   // nunca dos veces ni fuera de su hora
  p.setProperty('ANDROID_AVISADO', hoy_());
  androides_().con.forEach(c => {
    try { console.log(c + ' ' + JSON.stringify(enviarAviso_({ codigo: '', nombre: 'Water App' }, ANDROID_AVISO[0], ANDROID_AVISO[1], ANDROID_URL, false, c))); } catch (e) { console.error(c, e); }
    Utilities.sleep(1100);   // el ID del aviso lleva la hora con segundos: uno distinto por persona
  });
}

function pendientesAndroid_() {
  const sh = hoja_('Correos novedades', ['Fecha', 'Lote', 'Código', 'Correo', 'Estado']), n = sh.getLastRow();
  const reg = n < 2 ? [] : sh.getRange(2, 1, n - 1, 5).getValues(), cel = androides_(), rev = norm_(PropertiesService.getScriptProperties().getProperty('REVISOR_CORREO'));
  const vistos = new Set(reg.filter(r => r[1] === ANDROID_LOTE && r[4] === 'Enviado').map(r => norm_(r[3])));
  const hoy = hoy_().slice(0, 10), dia = v => v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : String(v).slice(0, 10), lista = [];
  filas_().forEach(f => {
    const correo = String(f[6] || '').trim(), c = norm_(correo), cod = String(f[2]);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || /@example\.|@ejemplo\./.test(c) || c === rev || !si_(f[15]) || vistos.has(c) || cel.soloIphone.has(cod)) return;
    vistos.add(c); lista.push({ codigo: cod, nombre: String(f[3] || '').trim(), correo, and: cel.todos[cod] ? 0 : 1 });
  });
  return { sh, lista: lista.sort((a, b) => a.and - b.and), hoy: reg.filter(r => dia(r[0]) === hoy && r[4] === 'Enviado').length };   // primero los que sí tienen Android
}

/** La llama el activador cada noche; se apaga sola al terminar. */
function enviarCorreoAndroid() {
  if (!ANDROID_OK) return;
  const p = pendientesAndroid_(), t0 = Date.now(); let cupo = ANDROID_MAX_DIA - p.hoy, ok = 0, mal = 0;
  for (const a of p.lista) {
    if (cupo <= 0 || Date.now() - t0 > 4 * 60e3) break;
    const r = correoAndroidA_(a.correo, a.nombre);
    p.sh.appendRow([hoy_(), ANDROID_LOTE, a.codigo, a.correo, r.ok ? 'Enviado' : 'Error ' + r.error]);
    if (r.ok) { ok++; cupo--; } else { mal++; if (r.code === 429 || mal >= 5) break; }
    Utilities.sleep(700);   // Resend: máximo 2 por segundo
  }
  if (p.lista.length === ok) quitarAndroid_();
  console.log('Enviados: ' + ok + ' · fallidos: ' + mal + ' · faltan: ' + (p.lista.length - ok));
}

/* Colores medios en el botón: se leen también cuando el correo del celular está en modo oscuro. */
function correoAndroid_(nombre) {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = String(nombre || '').trim().split(/\s+/)[0], hola = (n ? n + ', ya' : 'Ya') + ' estamos en Google Play';
  const puntos = [['¿Ya tenías el ícono de Water App?', 'Vas a ver dos. Borra el de antes y quédate con el nuevo. Es la misma app, con tu misma cuenta.'], ['¿Tienes iPhone?', 'No tienes que hacer nada. Sigue usándola igual.']];
  const html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + e(hola) + '</title></head><body style="margin:0;padding:0;background:#ebe3d8">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ebe3d8"><tr><td align="center" style="padding:20px 12px;font-family:Helvetica,Arial,sans-serif">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">' +
    '<tr><td align="center" style="padding:30px 24px 0"><img src="https://www.waterpro.com.co/icon-192.png" width="96" height="96" alt="Water App" style="display:block;width:96px;height:96px;border:0;border-radius:20px"></td></tr>' +
    '<tr><td style="padding:22px 24px 0;color:#333333"><h1 style="margin:0;font-size:28px;line-height:1.2;color:#333333">' + e(hola) + '</h1>' +
    '<p style="margin:12px 0 0;font-size:18px;line-height:1.5;color:#333333">Si tu celular es Android, descarga Water App gratis desde la tienda, como cualquier otra app.</p></td></tr>' +
    '<tr><td align="center" style="padding:22px 24px 4px"><a href="' + ANDROID_URL + '" style="display:block;background:#0b7fa5;color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:17px 20px">Descargar en Google Play</a></td></tr>' +
    '<tr><td style="padding:0 24px 26px;font-size:16px;line-height:1.5;color:#555555">' +
    puntos.map(p => '<p style="margin:18px 0 0;font-size:16px;line-height:1.45;color:#555555"><strong style="color:#333333">' + p[0] + '</strong><br>' + p[1] + '</p>').join('') +
    '<p style="margin:18px 0 0">Si te pide entrar, usa este mismo correo.</p><p style="margin:18px 0 0">¡Buena mar!<br><strong style="color:#333333">Capitán Monkey · Water App</strong></p></td></tr></table>' +
    '<p style="max-width:540px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#555555">Te llega porque aceptaste recibir novedades de Water Pro. <a href="mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades" style="color:#345c82">No quiero recibir más novedades</a>.</p></td></tr></table></body></html>';
  const texto = hola + '\n\nSi tu celular es Android, descarga Water App gratis desde la tienda, como cualquier otra app.\n\nDescargar en Google Play: ' + ANDROID_URL + '\n\n' + puntos.map(p => p[0] + '\n' + p[1]).join('\n\n') + '\n\nSi te pide entrar, usa este mismo correo.\n\n¡Buena mar!\nCapitán Monkey · Water App\n\nTe llega porque aceptaste recibir novedades. Para no recibir más, responde "No más novedades".';
  return { asunto: 'Water App ya está en Google Play', html, texto };
}

function correoAndroidA_(correo, nombre) {
  try {
    const props = PropertiesService.getScriptProperties(), key = props.getProperty('RESEND_API_KEY'), dir = (/<([^>]+)>/.exec(props.getProperty('CORREO_REMITENTE') || '') || [0, props.getProperty('CORREO_REMITENTE') || ''])[1];
    if (!key || !/@waterpro\.com\.co$/i.test(dir)) return { ok: false, error: 'Falta la clave de Resend o el remitente no es de waterpro.com.co' };
    const m = correoAndroid_(nombre), res = UrlFetchApp.fetch('https://api.resend.com/emails', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
      payload: JSON.stringify({ from: 'Capitán Monkey · Water App <' + dir + '>', to: [correo], reply_to: ADMIN_CORREO, subject: m.asunto, html: m.html, text: m.texto, headers: { 'List-Unsubscribe': '<mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades>' } })
    }), code = res.getResponseCode();
    return code < 300 ? { ok: true } : { ok: false, code, error: code + ' ' + res.getContentText().slice(0, 150) };
  } catch (err) { return { ok: false, error: String(err).slice(0, 150) }; }
}
