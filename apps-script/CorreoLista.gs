/**
 * Correo del Capitán Monkey para invitar a los afiliados a aparecer en la lista ("¿Quién te cuida en el mar?").
 * Se corre a mano desde el editor (no es parte de la API):
 *   1. pruebaCorreoLista()     → le llega SOLO a ADMIN_CORREO (Paolo).
 *   2. programarCorreoLista()  → con el OK de Paolo: manda por tandas cada noche y se apaga solo al terminar.
 * Sale SIEMPRE de @waterpro.com.co por Resend: si Resend falla, no se manda desde otro correo, se detiene.
 * Solo a quienes tienen "Acepta novedades" = Sí y todavía no han respondido si quieren aparecer.
 * Queda anotado en "Correos novedades"; el tope por noche se comparte con los demás correos masivos para dejarle cupo a los códigos de ingreso.
 */
const CORREOLISTA_OK = true;       // OK de Paolo: 28 dic 2026, 10:45 p. m.
const CORREOLISTA_LOTE = 'lista-2026-12';
const CORREOLISTA_MAX_DIA = 50;
const CORREOLISTA_URL = 'https://www.waterpro.com.co/app/#/aparecer';

function pruebaCorreoLista() { soloEditor_();
  const r = correoListaA_(ADMIN_CORREO, 'Paolo');
  console.log('Prueba a ' + ADMIN_CORREO + ': ' + (r.ok ? 'enviada' : 'falló ' + r.error) + ' · Destinatarios si se aprueba: ' + pendientesLista_().lista.length);
}

function programarCorreoLista() { soloEditor_();
  if (!CORREOLISTA_OK) return console.log('CORREOLISTA_OK está en false: falta el OK de Paolo.');
  quitarTriggerLista_();
  ScriptApp.newTrigger('enviarCorreoLista').timeBased().everyDays(1).atHour(21).create();
  console.log('Programado cada noche hacia las 9 p. m. Pendientes: ' + pendientesLista_().lista.length);
}
function quitarTriggerLista_() { ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'enviarCorreoLista').forEach(t => ScriptApp.deleteTrigger(t)); }

function pendientesLista_() {
  const sh = hoja_('Correos novedades', ['Fecha', 'Lote', 'Código', 'Correo', 'Estado']), n = sh.getLastRow();
  const reg = n < 2 ? [] : sh.getRange(2, 1, n - 1, 5).getValues();
  const yaRespondio = new Set(listaFilas_().map(r => String(r[0])));
  const vistos = new Set(reg.filter(r => r[1] === CORREOLISTA_LOTE && r[4] === 'Enviado').map(r => norm_(r[3])));
  const hoy = hoy_().slice(0, 10), dia = v => v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : String(v).slice(0, 10), lista = [];
  filas_().forEach(f => {
    const correo = String(f[6] || '').trim(), c = norm_(correo);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || !si_(f[15]) || vistos.has(c) || yaRespondio.has(String(f[2]))) return;
    vistos.add(c); lista.push({ codigo: String(f[2]), nombre: String(f[3] || '').trim(), correo });
  });
  return { sh, lista, hoy: reg.filter(r => dia(r[0]) === hoy && r[4] === 'Enviado').length };
}

function enviarCorreoLista() {
  if (!CORREOLISTA_OK) return console.log('CORREOLISTA_OK está en false: falta el OK de Paolo.');
  const p = pendientesLista_(), t0 = Date.now(); let cupo = CORREOLISTA_MAX_DIA - p.hoy, ok = 0, mal = 0;
  for (const a of p.lista) {
    if (cupo <= 0 || Date.now() - t0 > 5 * 60e3) break;
    const r = correoListaA_(a.correo, a.nombre);
    p.sh.appendRow([hoy_(), CORREOLISTA_LOTE, a.codigo, a.correo, r.ok ? 'Enviado' : 'Error ' + r.error]);
    if (r.ok) { ok++; cupo--; } else { mal++; if (r.code === 429 || mal >= 5) break; }
    Utilities.sleep(700);   // Resend: máximo 2 por segundo
  }
  const faltan = p.lista.length - ok;
  if (!faltan) quitarTriggerLista_();
  console.log('Enviados: ' + ok + ' · fallidos: ' + mal + ' · faltan: ' + faltan);
}

function correoLista_(nombre) {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = String(nombre || '').trim().split(/\s+/)[0], hola = n ? n + ', ¿quién te cuida en el mar?' : '¿Quién te cuida en el mar?';
  const punto = (t, d) => '<tr><td width="30" valign="top" style="padding:12px 0 0;color:#d9ff57;font-size:20px;line-height:1.3">&#9679;</td><td style="padding:12px 0 0;font-size:16px;line-height:1.5;color:#dfd7cd"><strong style="color:#ffffff">' + t + '</strong><br>' + d + '</td></tr>';
  const html =
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#dfd7cd" style="background:#dfd7cd"><tr><td align="center" style="padding:20px 10px;font-family:Helvetica,Arial,sans-serif">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#333333" style="max-width:560px;background:#333333"><tr><td style="padding:24px">' +
    '<table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="76" valign="middle"><img src="https://www.waterpro.com.co/capitan.jpg" width="64" height="64" alt="Capitán Monkey" style="display:block;width:64px;height:64px;border-radius:32px"></td>' +
    '<td valign="middle" style="color:#dfd7cd;font-size:14px;line-height:1.4"><strong style="color:#ffffff;font-size:17px">Capitán Monkey</strong><br>Water App</td></tr></table>' +
    '<h1 style="margin:20px 0 0;font-size:28px;line-height:1.2;color:#ffffff">' + e(hola) + '</h1>' +
    '<p style="margin:12px 0 0;font-size:17px;line-height:1.5;color:#dfd7cd">En Water App ya puedes escoger a tus <strong style="color:#ffffff">contactos de emergencia</strong> de una lista. Di que sí a aparecer, para que tu gente también te encuentre a ti.</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">' +
    punto('Se cuidan entre todos', 'Si alguien que te escogió activa el SOS, te llega su ubicación.') +
    punto('Tú decides', 'Eres contacto de alguien solo si aceptas.') +
    punto('Tus datos, protegidos', 'En la lista solo se ve tu nombre, la inicial de tu apellido y tu ciudad. Nunca tu celular ni tu correo.') + '</table>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:26px"><tr><td align="center"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#d9ff57" style="background:#d9ff57"><a href="' + CORREOLISTA_URL + '" style="display:inline-block;padding:17px 28px;font-size:18px;font-weight:bold;color:#111111;text-decoration:none">Sí, quiero aparecer</a></td></tr></table>' +
    '<p style="margin:14px 0 0;font-size:14px;line-height:1.5;color:#dfd7cd">Se abre Water App y ahí lo confirmas con un toque. Si te pide entrar, usa este mismo correo.</p></td></tr></table>' +
    '<p style="margin:24px 0 0;font-size:17px;color:#ffffff">¡Buena mar!<br><strong>Capitán Monkey</strong></p></td></tr></table>' +
    '<p style="max-width:540px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#555555">Te llega porque eres de la familia Water Pro y aceptaste recibir novedades. <a href="mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades" style="color:#345c82">No quiero recibir más novedades</a>.</p>' +
    '</td></tr></table>';
  const texto = hola + '\n\nSoy el Capitán Monkey. En Water App ya puedes escoger a tus contactos de emergencia de una lista. Di que sí a aparecer, para que tu gente también te encuentre a ti.\n\n' +
    '- Si alguien que te escogió activa el SOS, te llega su ubicación.\n- Eres contacto de alguien solo si aceptas.\n- En la lista solo se ve tu nombre, la inicial de tu apellido y tu ciudad. Nunca tu celular ni tu correo.\n\n' +
    'Sí, quiero aparecer: ' + CORREOLISTA_URL + '\nSi te pide entrar, usa este mismo correo.\n\n¡Buena mar!\nCapitán Monkey\n\nTe llega porque aceptaste recibir novedades. Para no recibir más, responde "No más novedades".';
  return { asunto: '¿Quién te cuida en el mar?', html, texto };
}

function correoListaA_(correo, nombre) {
  try {
    const props = PropertiesService.getScriptProperties(), key = props.getProperty('RESEND_API_KEY'), de = props.getProperty('CORREO_REMITENTE');
    const dir = (/<([^>]+)>/.exec(de || '') || [0, de || ''])[1];
    if (!key || !/@waterpro\.com\.co$/i.test(dir)) return { ok: false, error: 'Falta la clave de Resend o el remitente no es de waterpro.com.co' };
    const m = correoLista_(nombre);
    const res = UrlFetchApp.fetch('https://api.resend.com/emails', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
      payload: JSON.stringify({ from: 'Capitán Monkey · Water App <' + dir + '>', to: [correo], reply_to: ADMIN_CORREO, subject: m.asunto, html: m.html, text: m.texto,
        headers: { 'List-Unsubscribe': '<mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades>' } })
    });
    const code = res.getResponseCode();
    return code < 300 ? { ok: true } : { ok: false, code, error: code + ' ' + res.getContentText().slice(0, 150) };
  } catch (err) { return { ok: false, error: String(err).slice(0, 150) }; }
}
