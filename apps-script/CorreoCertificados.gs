/**
 * Correo a los afiliados: "Nuevos proveedores Water Pro Certified".
 * Archivo "CorreoCertificados" del proyecto de Apps Script de Water App.
 *
 * Se corre a mano desde el editor (no es parte de la API de la app):
 *   1. pruebaCorreoCertificados()  → le llega SOLO a ADMIN_CORREO (Paolo). No marca nada como enviado.
 *   pruebaPushCertificado()      → el aviso push del último certificado, SOLO a los celulares de ADMIN_CORREO.
 *   2. enviarCorreoCertificados()  → a todos los afiliados que aceptaron novedades (columna P "Acepta novedades" = Sí).
 *      Se puede volver a correr: no le repite el correo a quien ya lo recibió (pestaña "Correos novedades").
 *      Manda máximo CORREO_NOV_MAX_DIA al día (deja cupo de Resend para los códigos de ingreso);
 *      si quedan pendientes, se corre otra vez al día siguiente y sigue donde iba.
 *
 * "Nuevos" = proveedores certificados y activos que todavía no se anunciaron por correo
 * (propiedad del script CORREO_CERT_ANUNCIADOS). Al terminar el envío completo, quedan marcados.
 * Cada proveedor sale con su logo (imagen en línea, cid) y un botón a su perfil en la app.
 * Los enlaces llevan ?inst=1: la app le muestra a la persona cómo instalarla y le pide activar los avisos.
 * Se envía solo por Resend (admin@waterpro.com.co); nunca por Gmail.
 */

const CORREO_NOV_COLS = ['Fecha', 'Lote', 'Código', 'Correo', 'Estado'];
const CORREO_NOV_MAX_DIA = 60;   // Resend gratis = 100 correos/día: se dejan ~40 libres para los códigos de ingreso
const URL_APP_CORREO_ = 'https://www.waterpro.com.co/app/';

function pruebaCorreoCertificados() { soloEditor_();
  const provs = certificadosNuevos_();
  if (!provs.length) return console.log('No hay proveedores certificados nuevos para anunciar.');
  const r = correoCertificadosA_(ADMIN_CORREO, 'Paolo', provs);
  console.log('Prueba a ' + ADMIN_CORREO + ': ' + (r.ok ? 'enviada' : 'falló ' + r.error) + ' · proveedores: ' + provs.map(p => p.nombre).join(', '));
}

/** Prueba del aviso push "Nuevo proveedor Water Pro Certified" (del último certificado): solo a los celulares de ADMIN_CORREO. */
function pruebaPushCertificado() { soloEditor_();
  const yo = filas_().find(f => norm_(f[6]) === norm_(ADMIN_CORREO));
  const sh = H('proveedores'), n = sh.getLastRow();
  const filas = sh.getRange(2, 1, n - 1, T.proveedores.length).getValues();
  let i = filas.length - 1; while (i >= 0 && !si_(filas[i][6])) i--;
  if (!yo || i < 0) return console.log('No encontramos al administrador o a un proveedor certificado.');
  const a = avisoCertificado_({ fila: i + 2, r: filas[i] });
  console.log(JSON.stringify(enviarAviso_({ codigo: String(yo[2]), nombre: String(yo[3]) }, a.titulo, a.texto, a.url, true)) + ' · ' + a.titulo + ' · ' + a.texto);
}

function enviarCorreoCertificados() { soloEditor_();
  const provs = certificadosNuevos_();
  if (!provs.length) return console.log('No hay proveedores certificados nuevos para anunciar.');
  const lote = provs.map(p => p.id).sort().join(',');
  const sh = hoja_('Correos novedades', CORREO_NOV_COLS), n = sh.getLastRow();
  const ya = new Set(n < 2 ? [] : sh.getRange(2, 1, n - 1, 5).getValues().filter(r => r[1] === lote && r[4] === 'Enviado').map(r => norm_(r[3])));
  const vistos = new Set(), lista = [];
  filas_().forEach(f => {
    const correo = String(f[6] || '').trim(), c = norm_(correo);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || !si_(f[15]) || vistos.has(c)) return;
    vistos.add(c); if (!ya.has(c)) lista.push({ codigo: String(f[2]), nombre: String(f[3] || '').trim(), correo });
  });
  const hoy = hoy_().slice(0, 10);
  let cupo = CORREO_NOV_MAX_DIA - (n < 2 ? 0 : sh.getRange(2, 1, n - 1, 5).getValues().filter(r => (r[0] instanceof Date ? Utilities.formatDate(r[0], ZONA, 'yyyy-MM-dd') : String(r[0]).slice(0, 10)) === hoy && r[4] === 'Enviado').length);
  const t0 = Date.now(); let enviados = 0, fallidos = 0, parado = '';
  for (const a of lista) {
    if (cupo-- <= 0) { parado = 'cupo del día (' + CORREO_NOV_MAX_DIA + ')'; break; }
    if (Date.now() - t0 > 5 * 60e3) { parado = 'tiempo'; break; }
    const r = correoCertificadosA_(a.correo, a.nombre, provs);
    sh.appendRow([hoy_(), lote, a.codigo, a.correo, r.ok ? 'Enviado' : 'Error ' + r.error]);
    if (r.ok) enviados++; else { fallidos++; if (r.code === 429) { parado = 'límite de Resend'; break; } }
    Utilities.sleep(700);   // Resend: máximo 2 por segundo
  }
  const faltan = lista.length - enviados - fallidos;
  if (!parado && !fallidos) {
    const props = PropertiesService.getScriptProperties();
    const prev = String(props.getProperty('CORREO_CERT_ANUNCIADOS') || '').split(',').filter(Boolean);
    props.setProperty('CORREO_CERT_ANUNCIADOS', prev.concat(provs.map(p => p.id)).join(','));
  }
  console.log('Enviados: ' + enviados + ' · fallidos: ' + fallidos + ' · faltan: ' + faltan + (parado ? ' · se detuvo por ' + parado + ': vuelve a correrla para seguir' : ''));
}

/** Proveedores certificados y activos que aún no se anunciaron por correo. */
function certificadosNuevos_() {
  const anunciados = new Set(String(PropertiesService.getScriptProperties().getProperty('CORREO_CERT_ANUNCIADOS') || '').split(','));
  const sh = H('proveedores'), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, T.proveedores.length).getValues()
    .filter(r => /^PV-/.test(String(r[0])) && si_(r[6]) && !/^no$/i.test(String(r[12]).trim()) && !anunciados.has(String(r[0])))
    .map(r => ({
      id: String(r[0]), nombre: String(r[2]).replace(/\s+/g, ' ').trim(), ciudad: String(r[4]).trim(),
      tipo: /^(Licencia|Disponible en):/m.test(String(r[3])) ? 'Capitán' : String(r[1]).trim(),
      logo: LOGO_OK_(String(r[9])) ? String(r[9]) : ''
    }));
}

function correoCertificadosA_(correo, nombre, provs) {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enlace = h => URL_APP_CORREO_ + '?inst=1' + h;
  const adj = [];
  const tarjetas = provs.map((p, i) => {
    let img = '<img src="' + URL_APP_CORREO_ + 'sello.jpg" width="96" alt="Water Pro Certified" style="display:block;margin:0 auto;width:96px;height:auto">';
    if (p.logo) {
      const m = p.logo.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/);
      const cid = 'logo' + i;
      adj.push({ filename: cid + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]), content: m[2], content_id: cid });
      img = '<img src="cid:' + cid + '" width="200" alt="Logo de ' + e(p.nombre) + '" style="display:block;margin:0 auto;max-width:200px;max-height:100px;width:auto;height:auto">';
    }
    return '<tr><td style="padding:0 0 14px">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#123b4f" style="background:#123b4f;border:1px solid #e3b64a;border-radius:14px"><tr><td align="center" style="padding:16px">' +
      '<table role="presentation" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="background:#ffffff;border-radius:10px"><tr><td align="center" width="240" height="110" style="padding:8px">' + img + '</td></tr></table>' +
      '<p style="margin:12px 0 0;font-size:20px;font-weight:bold;color:#ffffff">' + e(p.nombre) + '</p>' +
      '<p style="margin:4px 0 0;font-size:14px;color:#7fd6f0">' + e(p.tipo) + (p.ciudad ? ' · ' + e(p.ciudad) : '') + '</p>' +
      '<p style="margin:6px 0 0;font-size:12px;font-weight:bold;letter-spacing:1px;color:#f2cf63">WATER PRO CERTIFIED</p>' +
      '<p style="margin:12px 0 0"><a href="' + enlace('#/p/' + encodeURIComponent(p.id)) + '" style="color:#22b5e3;font-weight:bold;font-size:15px;text-decoration:none">Ver su perfil en Water App →</a></p>' +
      '</td></tr></table></td></tr>';
  }).join('');
  const hola = nombre ? '¡Hola, ' + e(nombre.split(' ')[0]) + '!' : '¡Hola!';
  const asunto = provs.length === 1 ? 'Nuevo proveedor Water Pro Certified: ' + provs[0].nombre : 'Nuevos proveedores Water Pro Certified en Water App';
  const html =
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0a2230" style="background:#0a2230"><tr><td align="center" style="padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0c2a3a" style="max-width:560px;background:#0c2a3a;border:2px solid #e3b64a;border-radius:18px"><tr><td align="center" style="padding:26px 20px;color:#ebe3d8">' +
    '<img src="' + URL_APP_CORREO_ + 'sello.jpg" width="150" alt="Sello Water Pro Certified" style="display:block;margin:0 auto 6px;width:150px;height:auto">' +
    '<p style="margin:0;color:#e3b64a;font-weight:bold;letter-spacing:2px;font-size:12px">WATER PRO CERTIFIED</p>' +
    '<h1 style="margin:8px 0 0;font-size:26px;line-height:1.2;color:#f2cf63">' + (provs.length === 1 ? 'Nuevo proveedor certificado' : 'Nuevos proveedores certificados') + '</h1>' +
    '<p style="font-size:16px;line-height:1.5;margin:12px 0 18px">' + hola + ' ' + (provs.length === 1 ? 'Este proveedor ya tiene' : 'Estos proveedores ya tienen') + ' el sello <strong style="color:#ffffff">Water Pro Certified</strong>: son de confianza en el agua. Encuéntralos en el Directorio de Water App.</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + tarjetas + '</table>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px auto 0"><tr><td align="center" bgcolor="#22b5e3" style="background:#22b5e3;border-radius:999px">' +
    '<a href="' + enlace('#/directorio') + '" style="display:inline-block;padding:16px 34px;font-size:18px;font-weight:bold;color:#0c2a3a;text-decoration:none">Abrir Water App</a></td></tr></table>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#123b4f" style="background:#123b4f;border-radius:12px;margin-top:20px"><tr><td style="padding:14px 16px;font-size:14px;line-height:1.5;color:#ebe3d8;text-align:left">' +
    '<strong style="color:#c6f24e">Tip:</strong> agrega Water App a la pantalla de inicio de tu celular y activa los avisos. Así te enteras primero cuando llega un nuevo proveedor certificado.</td></tr></table>' +
    '<p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#c9c0b4">Te llega este correo porque eres de la familia Water Pro y aceptaste recibir novedades. Si ya no quieres recibirlas, respóndenos "No más novedades".</p>' +
    '</td></tr></table></td></tr></table>';
  const texto = hola.replace(/&#39;/g, "'") + ' ' + (provs.length === 1 ? 'Este proveedor ya tiene' : 'Estos proveedores ya tienen') + ' el sello Water Pro Certified:\n\n' +
    provs.map(p => '• ' + p.nombre + ' (' + p.tipo + (p.ciudad ? ', ' + p.ciudad : '') + '): ' + enlace('#/p/' + encodeURIComponent(p.id))).join('\n') +
    '\n\nAbrir Water App: ' + enlace('#/directorio') + '\n\nTip: agrega Water App a la pantalla de inicio y activa los avisos.\n\nTe llega porque aceptaste recibir novedades. Para no recibir más, responde "No más novedades".';
  try {
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('RESEND_API_KEY'), de = props.getProperty('CORREO_REMITENTE');
    if (!key || !de) return { ok: false, error: 'Falta RESEND_API_KEY o CORREO_REMITENTE' };
    const payload = { from: de, to: [correo], reply_to: ADMIN_CORREO, subject: asunto, text: texto, html: html };
    payload.headers = { 'List-Unsubscribe': '<mailto:' + ADMIN_CORREO + '?subject=No%20m%C3%A1s%20novedades>' };
    if (adj.length) payload.attachments = adj;
    const res = UrlFetchApp.fetch('https://api.resend.com/emails', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key }, payload: JSON.stringify(payload)
    });
    const code = res.getResponseCode();
    return code < 300 ? { ok: true } : { ok: false, code, error: code + ' ' + res.getContentText().slice(0, 150) };
  } catch (err) { return { ok: false, error: String(err).slice(0, 150) }; }
}
