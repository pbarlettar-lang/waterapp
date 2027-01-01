/**
 * Correo a los socios fundadores con la promoción de un proveedor (KROBI), firmado por el Capitán Monkey.
 * Archivo "CorreoPromo" del proyecto de Apps Script de Water App. Se corre a mano desde el editor (no es parte de la API):
 *   1. pruebaCorreoPromo()     → le llega SOLO a ADMIN_CORREO (Paolo).
 *   2. programarCorreoPromo()  → con el OK de Paolo: manda PROMO_MAX_DIA cada noche hacia las 9 p. m. y se apaga solo al terminar.
 * Solo a quienes tienen "Acepta novedades" = Sí. No repite: queda anotado en la pestaña "Correos novedades".
 * El plan gratis de Resend son 100 correos al día, compartidos con los códigos de ingreso y el SOS: por eso el tope.
 */
const PROMO_LISTA = false;        // candado: en false no se envía a nadie más que a Paolo
const PROMO_DESDE = '2026-12-31';   // fecha que eligió Paolo: antes de ese día no sale nada
const PROMO_LOTE = 'promo-krobi-2026-12';
const PROMO_MAX_DIA = 50;
const PROMO_IMG = 'https://www.waterpro.com.co/app/pauta/krobi-correo.jpg';
/* El botón abre el WhatsApp de KROBI con el mensaje listo; ellos le dan el código a la persona. */
const PROMO_WA = '573212576465';   // WhatsApp con el que KROBI se registró (el de su página es 573016579544)
const PROMO_TIENDA = 'https://krobi.co/collections/all';   // descuento por cantidad de la tienda: abierto a todos, 40% de 6 a 11 productos
const PROMO_BOTON = { texto: 'Pedir mi bono por WhatsApp', nota: 'KROBI te da tu código por el chat.',
  url: 'https://wa.me/' + PROMO_WA + '?text=' + encodeURIComponent('¡Hola! Vengo de Water App, soy socio fundador y quiero mi bono.') };

function pruebaCorreoPromo() { soloEditor_();
  const r = correoPromoA_(ADMIN_CORREO, 'Paolo');
  console.log('Prueba a ' + ADMIN_CORREO + ': ' + (r.ok ? 'enviada' : 'falló ' + r.error));
}

/** Muestra pedida por Paolo antes del envío general: solo a estos códigos. Queda anotada, así no se les repite. */
function muestraCorreoPromo() { soloEditor_();
  const p = pendientesPromo_();
  ['WA-YRIG6', 'WA-2QEWC', 'WA-NO1PR'].forEach(c => {
    const a = p.lista.find(x => x.codigo === c);
    if (!a) return console.log(c + ': ya lo recibió o no acepta novedades');
    const r = correoPromoA_(a.correo, a.nombre);
    p.sh.appendRow([hoy_(), PROMO_LOTE, a.codigo, a.correo, r.ok ? 'Enviado' : 'Error ' + r.error]);
    console.log(a.nombre + ' ' + a.correo + ': ' + (r.ok ? 'enviado' : 'falló ' + r.error));
    Utilities.sleep(700);
  });
}

function programarCorreoPromo() { soloEditor_();
  if (!PROMO_LISTA) return console.log('PROMO_LISTA está en false: falta el OK de Paolo.');
  quitarTriggerPromo_();
  ScriptApp.newTrigger('enviarCorreoPromo').timeBased().everyDays(1).atHour(21).create();
  console.log('Programado cada noche hacia las 9 p. m. Pendientes: ' + pendientesPromo_().lista.length);
}
function quitarTriggerPromo_() { ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'enviarCorreoPromo').forEach(t => ScriptApp.deleteTrigger(t)); }

function pendientesPromo_() {
  const sh = hoja_('Correos novedades', ['Fecha', 'Lote', 'Código', 'Correo', 'Estado']), n = sh.getLastRow();
  const reg = n < 2 ? [] : sh.getRange(2, 1, n - 1, 5).getValues();
  const ya = new Set(reg.filter(r => r[1] === PROMO_LOTE && r[4] === 'Enviado').map(r => norm_(r[3])));
  const hoy = hoy_().slice(0, 10), dia = v => v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : String(v).slice(0, 10);
  const vistos = new Set(), lista = [];
  filas_().forEach(f => {
    const correo = String(f[6] || '').trim(), c = norm_(correo);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || !si_(f[15]) || vistos.has(c)) return;
    vistos.add(c); if (!ya.has(c)) lista.push({ codigo: String(f[2]), nombre: String(f[3] || '').trim(), correo });
  });
  return { sh, lista, hoy: reg.filter(r => dia(r[0]) === hoy && r[4] === 'Enviado').length };
}

function enviarCorreoPromo() {
  if (hoy_().slice(0, 10) < PROMO_DESDE) return console.log('Todavía no: empieza el ' + PROMO_DESDE + '.');
  if (!PROMO_LISTA) return console.log('PROMO_LISTA está en false: falta el OK de Paolo.');
  const p = pendientesPromo_(), t0 = Date.now(); let cupo = PROMO_MAX_DIA - p.hoy, ok = 0, mal = 0;
  for (const a of p.lista) {
    if (cupo <= 0 || Date.now() - t0 > 5 * 60e3) break;
    const r = correoPromoA_(a.correo, a.nombre);
    p.sh.appendRow([hoy_(), PROMO_LOTE, a.codigo, a.correo, r.ok ? 'Enviado' : 'Error ' + r.error]);
    if (r.ok) { ok++; cupo--; } else { mal++; if (r.code === 429 || mal >= 5) break; }
    Utilities.sleep(700);   // Resend: máximo 2 por segundo
  }
  const faltan = p.lista.length - ok;
  if (!faltan) quitarTriggerPromo_();
  console.log('Enviados: ' + ok + ' · fallidos: ' + mal + ' · faltan: ' + faltan);
}

function correoPromo_(nombre) {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const b = PROMO_BOTON, n = String(nombre || '').trim().split(/\s+/)[0];
  const hola = n ? '¡Buenas noticias, ' + n + '!' : '¡Buenas noticias!';
  const html =
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#dfd7cd" style="background:#dfd7cd"><tr><td align="center" style="padding:20px 10px;font-family:Helvetica,Arial,sans-serif">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#333333" style="max-width:560px;background:#333333">' +
    '<tr><td style="padding:24px 24px 20px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>' +
    '<td width="76" valign="middle"><img src="https://www.waterpro.com.co/capitan.jpg" width="64" height="64" alt="Capitán Monkey" style="display:block;width:64px;height:64px;border-radius:32px"></td>' +
    '<td valign="middle" style="color:#dfd7cd;font-size:14px;line-height:1.4"><strong style="color:#ffffff;font-size:17px">Capitán Monkey</strong><br>Water App</td></tr></table>' +
    '<h1 style="margin:20px 0 0;font-size:28px;line-height:1.2;color:#ffffff">' + e(hola) + '</h1>' +
    '<p style="margin:10px 0 0;font-size:17px;line-height:1.5;color:#dfd7cd">Por ser <strong style="color:#ffffff">socio fundador</strong> de Water App tienes <strong style="color:#ffffff">15% en un chaleco KROBI</strong>, de neopreno y hecho en Colombia.</p></td></tr>' +
    '<tr><td><a href="' + e(b.url) + '"><img src="' + PROMO_IMG + '" width="560" alt="15% de bono en KROBI por ser fundador. 40% desde 6 chalecos en su tienda." style="display:block;width:100%;max-width:560px;height:auto;border:0;background:#d9ff57;color:#111111;font-size:22px;font-weight:bold"></a></td></tr>' +
    '<tr><td align="center" style="padding:24px">' +
    '<table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#d9ff57" style="background:#d9ff57"><a href="' + e(b.url) + '" style="display:inline-block;padding:17px 28px;font-size:18px;font-weight:bold;color:#111111;text-decoration:none">' + e(b.texto) + '</a></td></tr></table>' +
    '<p style="margin:14px 0 0;font-size:14px;line-height:1.5;color:#dfd7cd">' + e(b.nota) + '</p>' +
    '<p style="margin:20px 0 0;padding:18px 0 0;border-top:2px dashed #777777;font-size:16px;line-height:1.5;color:#dfd7cd"><strong style="color:#ffffff">¿Necesitas 6 o más?</strong> La tienda de KROBI da 40% directo, sin código.<br><a href="' + PROMO_TIENDA + '" style="color:#d9ff57;font-weight:bold">Ver la tienda</a></p>' +
    '<p style="margin:22px 0 0;font-size:17px;color:#ffffff">¡Buena mar!<br><strong>Capitán Monkey</strong></p></td></tr></table>' +
    '<p style="max-width:540px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#555555">Te llega porque eres de la familia Water Pro y aceptaste recibir novedades. <a href="mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades" style="color:#345c82">No quiero recibir más novedades</a>.</p>' +
    '</td></tr></table>';
  const texto = hola + '\n\nSoy el Capitán Monkey. Por ser socio fundador de Water App tienes 15% en un chaleco KROBI, de neopreno y hecho en Colombia.\n\n' + b.texto + ': ' + b.url + '\n' + b.nota + '\n\n¿Necesitas 6 o más? La tienda de KROBI da 40% directo, sin código: ' + PROMO_TIENDA +
    '\n\n¡Buena mar!\nCapitán Monkey\n\nTe llega porque aceptaste recibir novedades. Para no recibir más, responde "No más novedades".';
  return { asunto: '🎉 Buenas noticias por ser socio fundador: tu bono en KROBI', html, texto };
}

function correoPromoA_(correo, nombre) {
  try {
    const props = PropertiesService.getScriptProperties(), key = props.getProperty('RESEND_API_KEY'), de = props.getProperty('CORREO_REMITENTE');
    if (!key || !de) return { ok: false, error: 'Falta RESEND_API_KEY o CORREO_REMITENTE' };
    const m = correoPromo_(nombre), dir = (/<([^>]+)>/.exec(de) || [0, de])[1];
    const res = UrlFetchApp.fetch('https://api.resend.com/emails', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
      payload: JSON.stringify({ from: 'Capitán Monkey · Water App <' + dir + '>', to: [correo], reply_to: ADMIN_CORREO, subject: m.asunto, html: m.html, text: m.texto,
        headers: { 'List-Unsubscribe': '<mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades>' } })
    });
    const code = res.getResponseCode();
    return code < 300 ? { ok: true } : { ok: false, code, error: code + ' ' + res.getContentText().slice(0, 150) };
  } catch (err) { return { ok: false, error: String(err).slice(0, 150) }; }
}
