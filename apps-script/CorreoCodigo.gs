/**
 * Correo con el código de ingreso a Water App.
 *
 * Lo llama appPedirCodigo (WhatsApp.gs) en lugar de MailApp.sendEmail:
 *     correoCodigo_(u, otp);
 *
 * - El código va al inicio del asunto (se ve en la notificación sin abrir el correo)
 *   y solo, grande y seleccionable en el cuerpo (Gmail muestra su botón "Copiar código").
 * - Botón "Entrar con un toque": abre la app con el código ya puesto, sin copiar nada.
 * - Siempre va con versión en texto plano.
 * - Si existen las propiedades del script RESEND_API_KEY y CORREO_REMITENTE
 *   (p. ej. "Water App <codigo@waterpro.com.co>"), envía por Resend desde el dominio
 *   propio, que es lo que de verdad saca el correo del spam. Si no, usa MailApp como hoy.
 */
const APP_URL_ = 'https://www.waterpro.com.co/app/';

function correoCodigo_(u, otp) {
  const nombre = String(u.nombre || '').split(' ')[0] || 'marinero';
  const link = APP_URL_ + '?u=' + encodeURIComponent(u.codigo) + '&c=' + otp;
  const asunto = otp + ' es tu código de Water App';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const texto =
    '¡Buena mar, ' + nombre + '!\n\n' +
    'Tu código para entrar a Water App es:\n\n' +
    otp + '\n\n' +
    'O entra con un toque: ' + link + '\n\n' +
    'Vence en 10 minutos. Si no pediste este código, puedes ignorar este correo.\n\n' +
    '— El Capitán Monkey, Water App by Water Pro\n' +
    'Recibes este correo porque pediste entrar a Water App con tu cuenta de afiliado. www.waterpro.com.co';

  const html =
'<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
'<title>' + otp + ' es tu código de Water App</title></head>' +
'<body style="margin:0;padding:0;background:#eef3f5">' +
'<div style="display:none;max-height:0;overflow:hidden">Tu código es ' + otp + '. Vence en 10 minutos.</div>' +
'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f5"><tr><td align="center" style="padding:24px 12px">' +
'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#24404a">' +
  '<tr><td style="background:#24404a;padding:20px 28px;font-size:20px;font-weight:bold;color:#ffffff">Water App <span style="color:#bde682;font-weight:normal;font-size:14px">by Water Pro</span></td></tr>' +
  '<tr><td style="padding:28px 28px 8px;font-size:16px;line-height:1.5">¡Buena mar, ' + esc(nombre) + '!<br>Tu código para entrar a Water App es:</td></tr>' +
  '<tr><td align="center" style="padding:12px 28px">' +
    '<div style="display:inline-block;background:#eef8fc;border:2px solid #22b5e3;border-radius:12px;padding:14px 26px;font-family:\'Courier New\',Courier,monospace;font-size:38px;font-weight:bold;letter-spacing:6px;color:#24404a;user-select:all;-webkit-user-select:all">' + otp + '</div>' +
    '<div style="font-size:13px;color:#6b7f87;padding-top:8px">Mantén presionado el código para copiarlo.</div>' +
  '</td></tr>' +
  '<tr><td align="center" style="padding:18px 28px 6px">' +
    '<a href="' + esc(link) + '" style="display:inline-block;background:#bde682;color:#24404a;text-decoration:none;font-weight:bold;font-size:17px;padding:14px 30px;border-radius:999px">Entrar con un toque</a>' +
  '</td></tr>' +
  '<tr><td style="padding:18px 28px 26px;font-size:14px;line-height:1.5;color:#6b7f87">Vence en 10 minutos. Si no pediste este código, puedes ignorar este correo: nadie puede entrar sin él.<br><br>— El Capitán Monkey</td></tr>' +
  '<tr><td style="background:#f5f8f9;padding:16px 28px;font-size:12px;line-height:1.5;color:#8a9aa0">Recibes este correo porque pediste entrar a Water App con tu cuenta de afiliado.<br>Water App by Water Pro · <a href="https://www.waterpro.com.co" style="color:#22b5e3">www.waterpro.com.co</a></td></tr>' +
'</table></td></tr></table></body></html>';

  const props = PropertiesService.getScriptProperties();
  const llave = props.getProperty('RESEND_API_KEY'), de = props.getProperty('CORREO_REMITENTE');
  if (llave && de) {
    try {
      const r = UrlFetchApp.fetch('https://api.resend.com/emails', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + llave },
        payload: JSON.stringify({ from: de, to: [u.correo], subject: asunto, html: html, text: texto })
      });
      if (r.getResponseCode() < 300) return;
      console.error('Resend ' + r.getResponseCode() + ': ' + r.getContentText());
    } catch (e) { console.error(e); }
  }
  MailApp.sendEmail({ to: u.correo, name: 'Water App by Water Pro', subject: asunto, body: texto, htmlBody: html });
}
