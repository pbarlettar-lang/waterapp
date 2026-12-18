/**
 * Correo automático al proveedor cuando un administrador lo aprueba.
 * Archivo "Proveedores" del proyecto de Apps Script de Water App.
 *
 * Lo llama appRevisarPostulacion (WhatsApp.gs) justo después de aprobar:
 *     if (accion === 'aprobar' && opt.correo !== false) correoProveedorAprobado_(r, idProv);
 * r es la fila de la pestaña Postulaciones (Nombre en r[1], Empresa r[2], Correo r[6]).
 *
 * Le pide al proveedor lo que falta para completar su perfil en el Directorio.
 * Las respuestas llegan a PROV_RESPONDER_A. Si existen las propiedades RESEND_API_KEY y
 * CORREO_REMITENTE, sale por Resend desde el dominio propio; si no, por MailApp.
 */
const PROV_RESPONDER_A = 'fundacionwaterpro@gmail.com';

function correoProveedorAprobado_(r, idProv) {
  const correo = String(r[6] || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return false;
  const nombre = String(r[1] || '').trim().split(' ')[0] || 'capitán';
  const empresa = String(r[2] || r[1] || '').trim();
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pide = [
    ['Logo', 'en buena calidad (PNG o JPG).'],
    ['3 a 6 fotos', 'de tu trabajo, tu taller, tu bote o tu equipo.'],
    ['Brochure o portafolio', '(PDF), si lo tienes.'],
    ['Página web y redes', '(Instagram, Facebook, TikTok).'],
    ['Descripción corta', 'de lo que haces y qué te diferencia.'],
    ['Servicios y precios de referencia', '("desde $…").'],
    ['Zona y horario', 'de atención (ciudad, marina o puerto).'],
    ['Si eres capitán o alquilas botes', ': licencia de la DIMAR, matrícula del bote y seguro vigente.']
  ];
  const asunto = '¡Bienvenido a Water App, ' + empresa + '! Completa tu perfil';
  const texto =
    '¡Buena mar, ' + nombre + '!\n\n' +
    'Ya aprobamos a ' + empresa + ' como proveedor de Water App by Water Pro. Muy pronto los afiliados te van a encontrar en el Directorio de la app.\n\n' +
    'Para que tu perfil quede completo y atraiga más clientes, respóndenos este correo con:\n' +
    pide.map(p => '- ' + p[0] + ' ' + p[1]).join('\n') + '\n\n' +
    'Con eso armamos tu perfil y te avisamos cuando esté listo.\n\n' +
    '— El equipo de Water App by Water Pro\nhttps://www.waterpro.com.co/app/#/directorio\n(Código de proveedor: ' + idProv + ')';
  const html =
    '<div style="background:#2e2e2e;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="max-width:560px;margin:0 auto;background:#3a3a3a;border-radius:18px;padding:24px;color:#ebe3d8">' +
    '<p style="margin:0;color:#bde682;font-weight:bold;letter-spacing:1px;font-size:12px">WATER APP BY WATER PRO</p>' +
    '<h1 style="margin:8px 0 0;font-size:24px;color:#ffffff">¡Buena mar, ' + e(nombre) + '!</h1>' +
    '<p style="font-size:16px;line-height:1.5">Ya aprobamos a <strong>' + e(empresa) + '</strong> como proveedor de Water App. Muy pronto los afiliados te van a encontrar en el Directorio de la app.</p>' +
    '<p style="font-size:16px;line-height:1.5">Para que tu perfil quede completo y atraiga más clientes, <strong>respóndenos este correo</strong> con:</p>' +
    '<ul style="font-size:15px;line-height:1.6;padding-left:20px">' + pide.map(p => '<li><strong>' + e(p[0]) + '</strong> ' + e(p[1]) + '</li>').join('') + '</ul>' +
    '<p style="font-size:16px;line-height:1.5">Con eso armamos tu perfil y te avisamos cuando esté listo.</p>' +
    '<p style="margin:22px 0 0"><a href="https://www.waterpro.com.co/app/#/directorio" style="display:inline-block;background:#22b5e3;color:#10303d;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Ver el Directorio</a></p>' +
    '<p style="margin:22px 0 0;font-size:12px;color:#c9c0b4">Código de proveedor: ' + e(idProv) + '. Recibes este correo porque te postulaste como proveedor en Water App.</p>' +
    '</div></div>';
  try {
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('RESEND_API_KEY'), de = props.getProperty('CORREO_REMITENTE');
    if (key && de) {
      const res = UrlFetchApp.fetch('https://api.resend.com/emails', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
        payload: JSON.stringify({ from: de, to: [correo], reply_to: PROV_RESPONDER_A, subject: asunto, text: texto, html: html })
      });
      if (res.getResponseCode() < 300) return true;
      console.warn('Resend ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
    }
    MailApp.sendEmail({ to: correo, subject: asunto, body: texto, htmlBody: html, name: 'Water App by Water Pro', replyTo: PROV_RESPONDER_A });
    return true;
  } catch (err) { console.error(err); return false; }
}
