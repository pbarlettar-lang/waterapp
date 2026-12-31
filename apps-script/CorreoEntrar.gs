/**
 * Correo para quien se inscribió y nunca entró: un solo botón que lo deja adentro, sin código. Se maneja desde el editor (no es parte de la API).
 *   1. pruebaCorreoEntrar()   → le llega SOLO a ADMIN_CORREO (Paolo).
 *   2. verCorreoEntrar()      → muestra a quiénes les iría. No manda nada.
 *   3. Con el OK de Paolo: ENTRAR_OK = true y programarCorreoEntrar() → cada día a las 10 a. m., máximo ENTRAR_MAX, UNA vez por persona.
 *      Queda prendido para los que se inscriban después. Frenar: quitarCorreoEntrar().
 * Es un mensaje sobre su cuenta, sin promociones: va también a quien no aceptó novedades. Sale solo de @waterpro.com.co, por Resend.
 * Cupo: el día de Resend cambia a las 7 p. m. Los correos masivos salen a las 9 p. m. (hasta 58); estos salen la mañana siguiente, dentro del mismo cupo: 58 + 11 dejan 31 para los códigos.
 * Queda anotado en "Ingresos" y no en "Correos novedades", para no quitarle turno a los envíos de la noche.
 */
const ENTRAR_OK = true;   // OK de Paolo: 30 dic 2026, 12:41 a. m. En false no sale nada
const ENTRAR_MAX = 11;
const ENTRAR_HORAS = 12;   // le da tiempo a la persona de entrar sola

/** Los más recientes primero. */
function pendientesEntrar_() {
  const lim = Date.now() - ENTRAR_HORAS * 36e5, t = s => new Date(s.replace(' ', 'T') + ':00-05:00').getTime();
  return sinEntrar_().filter(p => !p.aviso && correoOk_(p.correo) && t(p.f) < lim).sort((a, b) => a.f < b.f ? 1 : -1);
}
function verCorreoEntrar() { soloEditor_(); const l = pendientesEntrar_(); console.log(l.length + ' por enviar\n' + l.map(p => p.f + ' · ' + p.n + ' · ' + p.correo + ' · ' + p.estado).join('\n')); }
function pruebaCorreoEntrar() { soloEditor_(); const r = correoEntrarA_({ nombre: 'Paolo', correo: ADMIN_CORREO }, 'https://www.waterpro.com.co/app/#/hoy'); console.log('Prueba: ' + (r.ok ? 'enviada' : 'falló ' + r.error)); }
function programarCorreoEntrar() { soloEditor_();
  if (!ENTRAR_OK) return console.log('ENTRAR_OK está en false: falta el OK de Paolo.');
  quitarTrigger_('enviarCorreoEntrar');
  ScriptApp.newTrigger('enviarCorreoEntrar').timeBased().everyDays(1).atHour(10).create();
  console.log('Programado cada día hacia las 10 a. m. Pendientes: ' + pendientesEntrar_().length);
}
function quitarCorreoEntrar() { soloEditor_(); quitarTrigger_('enviarCorreoEntrar'); console.log('Correo de entrada frenado.'); }

function enviarCorreoEntrar() {
  if (!ENTRAR_OK) return;
  let ok = 0, mal = 0;
  for (const p of pendientesEntrar_().slice(0, ENTRAR_MAX)) {
    const r = correoEntrarA_(p, enlaceEntrar_(p.c, p.correo));
    ingresoNota_(p.c, r.ok ? 'Bienvenida enviada' : 'Bienvenida no salió', r.error || '');
    if (r.ok) ok++; else { mal++; if (r.code === 429 || mal >= 3) break; }
    Utilities.sleep(700);   // Resend: máximo 2 por segundo
  }
  console.log('Enviados: ' + ok + ' · fallidos: ' + mal);
}

function correoEntrar_(nombre, enlace) {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = String(nombre || '').trim().split(/\s+/)[0], N = n ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : '', hola = (N ? N + ', ya' : 'Ya') + ' tienes tu puesto a bordo';
  const p1 = 'Tu cuenta de Water App está lista y solo falta que entres. Toca el botón: no necesitas código.', p2 = 'Al entrar, escoge tu zona y prende los avisos. Cada mañana te contamos cómo está el mar.';
  const html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + e(hola) + '</title></head><body style="margin:0;padding:0;background:#ebe3d8">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ebe3d8"><tr><td align="center" style="padding:20px 12px;font-family:Helvetica,Arial,sans-serif">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">' +
    '<tr><td><img src="https://www.waterpro.com.co/app/crew-correo.jpg" width="560" alt="El mar desde un bote" style="display:block;width:100%;height:auto;border:0"></td></tr>' +
    '<tr><td style="padding:26px 24px 8px;color:#333333"><h1 style="margin:0;font-size:28px;line-height:1.2;color:#333333">' + e(hola) + '</h1>' +
    '<p style="margin:12px 0 0;font-size:17px;line-height:1.5;color:#333333">' + p1 + '</p><p style="margin:12px 0 0;font-size:17px;line-height:1.5;color:#333333">' + p2 + '</p></td></tr>' +
    '<tr><td align="center" style="padding:22px 24px 8px"><a href="' + e(enlace) + '" style="display:block;background:#0b7fa5;color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:16px 20px">Entrar a Water App</a></td></tr>' +
    '<tr><td style="padding:8px 24px 26px;font-size:14px;line-height:1.5;color:#555555">El botón es solo tuyo, sirve una vez y vence en ' + ENLACE_DIAS + ' días. No lo reenvíes.<br><br>¡Buena mar!<br><strong style="color:#333333">Capitán Monkey · Water App</strong></td></tr></table>' +
    '<p style="max-width:540px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#555555">Te llega una sola vez, porque creaste una cuenta en www.waterpro.com.co. Si no fuiste tú, respóndenos y la borramos.</p></td></tr></table></body></html>';
  const texto = hola + '\n\n' + p1.replace('Toca el botón', 'Abre este enlace') + '\n\nEntrar a Water App: ' + enlace + '\n\n' + p2 + '\n\nEl enlace es solo tuyo, sirve una vez y vence en ' + ENLACE_DIAS + ' días. No lo reenvíes.\n\n¡Buena mar!\nCapitán Monkey · Water App\n\nTe llega una sola vez, porque creaste una cuenta en www.waterpro.com.co. Si no fuiste tú, respóndenos y la borramos.';
  return { asunto: (N ? N + ', tu' : 'Tu') + ' cuenta de Water App está lista: entra sin código', html, texto };
}
function correoEntrarA_(p, enlace) {
  try {
    const props = PropertiesService.getScriptProperties(), key = props.getProperty('RESEND_API_KEY'), de = props.getProperty('CORREO_REMITENTE') || '', dir = (/<([^>]+)>/.exec(de) || [0, de])[1];
    if (!key || !/@waterpro\.com\.co$/i.test(dir)) return { ok: false, error: 'Falta la clave de Resend o el remitente no es de waterpro.com.co' };
    const m = correoEntrar_(p.nombre, enlace), res = UrlFetchApp.fetch('https://api.resend.com/emails', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
      payload: JSON.stringify({ from: 'Capitán Monkey · Water App <' + dir + '>', to: [p.correo], reply_to: ADMIN_CORREO, subject: m.asunto, html: m.html, text: m.texto })
    }), code = res.getResponseCode();
    return code < 300 ? { ok: true } : { ok: false, code, error: code + ' ' + res.getContentText().slice(0, 100) };
  } catch (err) { return { ok: false, error: String(err).slice(0, 100) }; }
}
