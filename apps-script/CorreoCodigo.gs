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
      const enviar = () => UrlFetchApp.fetch('https://api.resend.com/emails', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + llave },
        payload: JSON.stringify({ from: de, to: [u.correo], subject: asunto, html: html, text: texto })
      });
      let r = enviar();
      if (r.getResponseCode() === 429 && !/quota/i.test(r.getContentText())) { Utilities.sleep(1200); r = enviar(); }   // muchos en el mismo segundo: se repite una vez
      if (r.getResponseCode() < 300) { avisoCupo_(r); return 'Resend'; }
      console.error('Resend ' + r.getResponseCode() + ': ' + r.getContentText());
      alertaCorreo_('Resend respondió ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
    } catch (e) { console.error(e); alertaCorreo_('Error llamando a Resend: ' + String(e).slice(0, 300)); }
  } else {
    alertaCorreo_('Faltan las propiedades RESEND_API_KEY o CORREO_REMITENTE.');
  }
  /* Gmail también tiene 100 correos al día y es el respaldo del SOS: los códigos nunca gastan los últimos RESERVA_SOS_. */
  if (MailApp.getRemainingDailyQuota() <= RESERVA_SOS_) throw new Error('cupo-correo');
  MailApp.sendEmail({ to: u.correo, name: 'Water App by Water Pro', subject: asunto, body: texto, htmlBody: html });
  return 'Gmail (respaldo)';
}
const RESERVA_SOS_ = 40;

/** Plan gratis de Resend (100 al día): al llegar a 80 avisa a los administradores, una vez al día. En el plan pago Resend no manda este dato y no hace nada. */
function avisoCupo_(r) {
  try {
    const h = r.getHeaders(), k = Object.keys(h).find(x => x.toLowerCase() === 'x-resend-daily-quota'), usados = k ? Number(h[k]) : 0;
    const cache = CacheService.getScriptCache();
    if (!(usados >= 80) || cache.get('cupo_correo')) return;
    cache.put('cupo_correo', '1', 21600);
    pushAdmins_('Correos: van ' + usados + ' de 100 hoy', 'Si se acaban, los códigos salen por Gmail y pueden caer en spam. El cupo se renueva a las 7 p. m.', '/app/');
  } catch (e) { console.error('avisoCupo_: ' + e); }
}

/**
 * Alarma: si Resend no envía un código, avisa a los administradores (push + correo a ADMIN_CORREO)
 * como máximo una vez cada 3 horas, para que el problema no pase en silencio.
 * El código igual sale por MailApp (Gmail), pero ese suele caer en spam.
 */
function alertaCorreo_(detalle) {
  try {
    const cache = CacheService.getScriptCache();
    if (cache.get('alerta_correo')) return;
    cache.put('alerta_correo', '1', 3 * 60 * 60);
    const titulo = '⚠️ Los códigos de Water App no salen por Resend';
    const texto = 'Resend rechazó un código de ingreso. Los códigos están saliendo de respaldo desde Gmail y pueden caer en spam.\n\n' +
      'Detalle: ' + detalle + '\n\nRevisa resend.com > Domains (waterpro.com.co) y los registros DNS en Hostinger.';
    MailApp.sendEmail({ to: ADMIN_CORREO, name: 'Water App · Alarma', subject: titulo, body: texto });
    if (typeof pushAdmins_ === 'function') pushAdmins_('Alarma: códigos de ingreso', 'Resend no está enviando los códigos. Revisa el correo de alarma.', '/app/');
  } catch (e) { console.error('alertaCorreo_: ' + e); }
}

/**
 * Revisión diaria (activador de tiempo, 1 vez al día): manda un correo de prueba a la casilla
 * de pruebas de Resend (delivered@resend.dev, no le llega a nadie). Si Resend lo rechaza
 * (dominio sin verificar, clave mala, cupo), suena la alarma aunque nadie haya pedido código.
 */
function revisarCorreoDiario() {
  const props = PropertiesService.getScriptProperties();
  const llave = props.getProperty('RESEND_API_KEY'), de = props.getProperty('CORREO_REMITENTE');
  if (!llave || !de) return alertaCorreo_('Faltan las propiedades RESEND_API_KEY o CORREO_REMITENTE.');
  try {
    const r = UrlFetchApp.fetch('https://api.resend.com/emails', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + llave },
      payload: JSON.stringify({ from: de, to: ['delivered@resend.dev'], subject: 'Revisión diaria Water App', text: 'ok' })
    });
    if (r.getResponseCode() >= 300) alertaCorreo_('Revisión diaria: Resend respondió ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
  } catch (e) { alertaCorreo_('Revisión diaria: ' + String(e).slice(0, 300)); }
}

/** Ejecutar UNA vez desde el editor para crear el activador diario (8 a. m.). */
function crearRevisionDiariaCorreo() { soloEditor_();
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'revisarCorreoDiario').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('revisarCorreoDiario').timeBased().everyDays(1).atHour(8).create();
}
