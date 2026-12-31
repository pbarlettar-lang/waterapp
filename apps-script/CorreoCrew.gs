/**
 * Lanzamiento de Crew: el aviso al celular para todos y el correo. Se corre a mano desde el editor (no es parte de la API).
 * Aviso (OK de Paolo: 29 dic 2026, 1:54 a. m.):
 *   programarAvisoCrew()   → lo deja listo para hoy a las 10 a. m. Sale una sola vez. Para frenarlo: quitarAvisoCrew().
 * Correo:
 *   1. pruebaCorreoCrew()    → le llega SOLO a ADMIN_CORREO (Paolo).
 *   2. programarCorreoCrew() → con el OK de Paolo: manda por tandas en las noches permitidas y se apaga solo al terminar.
 * Sale SIEMPRE de @waterpro.com.co por Resend; si falla, se detiene. Solo a quienes tienen "Acepta novedades" = Sí.
 * Queda en "Correos novedades"; el tope por noche se comparte con los demás correos masivos para dejarles cupo a los códigos de ingreso.
 */
const AVISOCREW_HORA = '2026-12-29T10:00:00-05:00';
const AVISOCREW = ['Crew: la red social de la gente del mar', 'Sube tus fotos, sigue a tus amigos y gana puntos. Entra y busca a tu gente.', '/app/#/crew'];
const CORREOCREW_OK = true;   // OK de Paolo: 29 dic 2026, 2:05 a. m. En false solo sale la prueba
const CORREOCREW_LOTE = 'crew-2027-01';
/* Noches permitidas (Paolo, 29 dic): 29 y 30 de dic. Del 31 al 2 sale KROBI; si algo queda pendiente, sigue desde el 3 de enero. */
const correoCrewNoche_ = d => d === '2026-12-29' || d === '2026-12-30' || d >= '2027-01-03';
const CORREOCREW_MAX_DIA = 58;
const CORREOCREW_URL = 'https://www.waterpro.com.co/app/#/crew';

const quitarTrigger_ = f => ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === f).forEach(t => ScriptApp.deleteTrigger(t));

function programarAvisoCrew() { soloEditor_();
  if (PropertiesService.getScriptProperties().getProperty('CREW_LANZADO')) return console.log('El aviso ya salió: no se repite.');
  const cuando = new Date(AVISOCREW_HORA);
  if (cuando.getTime() < Date.now()) return console.log('Esa hora ya pasó: no se programa.');
  quitarTrigger_('avisoCrewLanzamiento');
  ScriptApp.newTrigger('avisoCrewLanzamiento').timeBased().at(cuando).create();
  console.log('Programado para ' + Utilities.formatDate(cuando, ZONA, 'yyyy-MM-dd HH:mm') + '.');
}
function quitarAvisoCrew() { soloEditor_(); quitarTrigger_('avisoCrewLanzamiento'); console.log('Aviso de Crew frenado.'); }
function avisoCrewLanzamiento() {
  const p = PropertiesService.getScriptProperties();
  quitarTrigger_('avisoCrewLanzamiento');
  if (p.getProperty('CREW_LANZADO') || Math.abs(Date.now() - new Date(AVISOCREW_HORA).getTime()) > 2 * 36e5) return;   // nunca dos veces ni fuera de su hora
  p.setProperty('CREW_LANZADO', hoy_());
  const r = enviarAviso_({ codigo: '', nombre: 'Water App' }, AVISOCREW[0], AVISOCREW[1], AVISOCREW[2], false, '');
  console.log(JSON.stringify(r));
}

function pruebaCorreoCrew() { soloEditor_();
  const r = correoCrewA_(ADMIN_CORREO, 'Paolo');
  console.log('Prueba: ' + (r.ok ? 'enviada' : 'falló ' + r.error) + ' · Destinatarios si se aprueba: ' + pendientesCorreoCrew_().lista.length);
}
function programarCorreoCrew() { soloEditor_();
  if (!CORREOCREW_OK) return console.log('CORREOCREW_OK está en false: falta el OK de Paolo.');
  quitarTrigger_('enviarCorreoCrew');
  ScriptApp.newTrigger('enviarCorreoCrew').timeBased().everyDays(1).atHour(21).create();
  console.log('Programado cada noche hacia las 9 p. m. Pendientes: ' + pendientesCorreoCrew_().lista.length);
}

function pendientesCorreoCrew_() {
  const sh = hoja_('Correos novedades', ['Fecha', 'Lote', 'Código', 'Correo', 'Estado']), n = sh.getLastRow();
  const reg = n < 2 ? [] : sh.getRange(2, 1, n - 1, 5).getValues();
  const vistos = new Set(reg.filter(r => r[1] === CORREOCREW_LOTE && r[4] === 'Enviado').map(r => norm_(r[3])));
  const hoy = hoy_().slice(0, 10), dia = v => v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : String(v).slice(0, 10), lista = [];
  filas_().forEach(f => {
    const correo = String(f[6] || '').trim(), c = norm_(correo);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || !si_(f[15]) || vistos.has(c)) return;
    vistos.add(c); lista.push({ codigo: String(f[2]), nombre: String(f[3] || '').trim(), correo });
  });
  return { sh, lista, hoy: reg.filter(r => dia(r[0]) === hoy && r[4] === 'Enviado').length };
}

function enviarCorreoCrew() {
  if (!CORREOCREW_OK || !correoCrewNoche_(hoy_().slice(0, 10))) return;
  const p = pendientesCorreoCrew_(), t0 = Date.now(); let cupo = CORREOCREW_MAX_DIA - p.hoy, ok = 0, mal = 0;
  for (const a of p.lista) {
    if (cupo <= 0 || Date.now() - t0 > 4 * 60e3) break;
    const r = correoCrewA_(a.correo, a.nombre);
    p.sh.appendRow([hoy_(), CORREOCREW_LOTE, a.codigo, a.correo, r.ok ? 'Enviado' : 'Error ' + r.error]);
    if (r.ok) { ok++; cupo--; } else { mal++; if (r.code === 429 || mal >= 5) break; }
    Utilities.sleep(700);   // Resend: máximo 2 por segundo
  }
  if (p.lista.length === ok) quitarTrigger_('enviarCorreoCrew');
  console.log('Enviados: ' + ok + ' · fallidos: ' + mal + ' · faltan: ' + (p.lista.length - ok));
}

/* Colores medios en botón y encabezado: se leen también cuando el correo del celular está en modo oscuro. */
function correoCrew_(nombre) {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = String(nombre || '').trim().split(/\s+/)[0], hola = (n ? n + ', ya' : 'Ya') + ' llegó Crew';
  const puntos = [['Sube tus fotos y stories', 'Tus días de mar, tu gente y tus anécdotas.'], ['Sigue a tus amigos', 'Búscalos por su nombre y mira lo que publican.'], ['Gana puntos', 'Sumas por aportar en Water App y subes de nivel.'], ['Entra al challenge de la semana', 'Manda tu mejor foto y que la gente la califique.']];
  const html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + e(hola) + '</title></head><body style="margin:0;padding:0;background:#ebe3d8">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ebe3d8"><tr><td align="center" style="padding:20px 12px;font-family:Helvetica,Arial,sans-serif">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">' +
    '<tr><td><img src="https://www.waterpro.com.co/app/crew-correo.jpg" width="560" alt="El mar desde un bote" style="display:block;width:100%;height:auto;border:0"></td></tr>' +
    '<tr><td style="padding:26px 24px 8px;color:#333333"><h1 style="margin:0;font-size:28px;line-height:1.2;color:#333333">' + e(hola) + '</h1>' +
    '<p style="margin:12px 0 0;font-size:17px;line-height:1.5;color:#333333">Es la red social de la gente del mar, y está dentro de Water App.</p>' +
    puntos.map(p => '<p style="margin:16px 0 0;font-size:16px;line-height:1.45;color:#555555"><strong style="color:#333333">' + p[0] + '</strong><br>' + p[1] + '</p>').join('') + '</td></tr>' +
    '<tr><td align="center" style="padding:22px 24px 8px"><a href="' + CORREOCREW_URL + '" style="display:block;background:#0b7fa5;color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:16px 20px">Entrar a Crew</a></td></tr>' +
    '<tr><td style="padding:8px 24px 26px;font-size:14px;line-height:1.5;color:#555555">Si te pide entrar, usa este mismo correo.<br><br>¡Buena mar!<br><strong style="color:#333333">Capitán Monkey · Water App</strong></td></tr></table>' +
    '<p style="max-width:540px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#555555">Te llega porque aceptaste recibir novedades de Water Pro. <a href="mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades" style="color:#345c82">No quiero recibir más novedades</a>.</p></td></tr></table></body></html>';
  const texto = hola + '\n\nEs la red social de la gente del mar, y está dentro de Water App.\n\n' + puntos.map(p => '- ' + p[0] + '. ' + p[1]).join('\n') + '\n\nEntrar a Crew: ' + CORREOCREW_URL + '\nSi te pide entrar, usa este mismo correo.\n\n¡Buena mar!\nCapitán Monkey · Water App\n\nTe llega porque aceptaste recibir novedades. Para no recibir más, responde "No más novedades".';
  return { asunto: 'Ya llegó Crew, la red social de la gente del mar', html, texto };
}

function correoCrewA_(correo, nombre) {
  try {
    const props = PropertiesService.getScriptProperties(), key = props.getProperty('RESEND_API_KEY'), dir = (/<([^>]+)>/.exec(props.getProperty('CORREO_REMITENTE') || '') || [0, props.getProperty('CORREO_REMITENTE') || ''])[1];
    if (!key || !/@waterpro\.com\.co$/i.test(dir)) return { ok: false, error: 'Falta la clave de Resend o el remitente no es de waterpro.com.co' };
    const m = correoCrew_(nombre), res = UrlFetchApp.fetch('https://api.resend.com/emails', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
      payload: JSON.stringify({ from: 'Capitán Monkey · Water App <' + dir + '>', to: [correo], reply_to: ADMIN_CORREO, subject: m.asunto, html: m.html, text: m.texto, headers: { 'List-Unsubscribe': '<mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades>' } })
    }), code = res.getResponseCode();
    return code < 300 ? { ok: true } : { ok: false, code, error: code + ' ' + res.getContentText().slice(0, 150) };
  } catch (err) { return { ok: false, error: String(err).slice(0, 150) }; }
}
