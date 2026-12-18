/**
 * Correo automático al proveedor cuando un administrador lo aprueba.
 * Archivo "Proveedores" del proyecto de Apps Script de Water App.
 *
 * Lo llama appRevisarPostulacion (WhatsApp.gs) justo después de aprobar:
 *     if (accion === 'aprobar' && opt.correo !== false) correoProveedorAprobado_(r, idProv);
 * r es la fila de la pestaña Postulaciones (Nombre en r[1], Empresa r[2], Correo r[6]).
 *
 * Le pide al proveedor lo que falta para completar su perfil en el Directorio.
 * Las respuestas llegan a ADMIN_CORREO (Paolo). Si existen las propiedades RESEND_API_KEY y
 * CORREO_REMITENTE, sale por Resend desde el dominio propio; si no, por MailApp.
 */
const provResponderA_ = () => ADMIN_CORREO;   // las respuestas de los proveedores le llegan a Paolo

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
        payload: JSON.stringify({ from: de, to: [correo], reply_to: provResponderA_(), subject: asunto, text: texto, html: html })
      });
      if (res.getResponseCode() < 300) return true;
      console.warn('Resend ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
    }
    MailApp.sendEmail({ to: correo, subject: asunto, body: texto, htmlBody: html, name: 'Water App by Water Pro', replyTo: provResponderA_() });
    return true;
  } catch (err) { console.error(err); return false; }
}

/* ---------- Perfil completo del proveedor: logo, web, redes y correo ----------
 * Columnas extra de la pestaña Proveedores (después de "Activo"): N Página web, O Redes, P Correo.
 * El logo se guarda en "Foto (URL)" como imagen pequeña (data URL, < 45 KB), sin usar Drive.
 * En Postulaciones, el logo queda en la columna O (15).
 */
const PROV_EXTRA_COLS = ['Página web', 'Redes', 'Correo'];
const LOGO_OK_ = s => typeof s === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(s) && s.length < 45000;
const urlOk_ = s => { s = String(s || '').trim(); if (!s) return ''; if (!/^https?:\/\//i.test(s)) s = 'https://' + s; return /^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(s) ? s.slice(0, 200) : ''; };
const lineaDe_ = (txt, k) => { const m = String(txt || '').match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : ''; };

/** appPostular la llama después de guardar la fila: guarda el logo en la columna O. */
function guardarExtrasPostulacion_(d) {
  if (!d || !LOGO_OK_(d.logo)) return;
  const sh = H('postulaciones'); const n = sh.getLastRow();
  if (sh.getRange(1, 15).getValue() !== 'Logo') sh.getRange(1, 15).setValue('Logo').setFontWeight('bold');
  sh.getRange(n, 15).setValue(d.logo);
}

/** appRevisarPostulacion la llama al aprobar, después de agregar la fila del proveedor. */
function completarProveedor_(idProv, filaPost, r, opt) {
  const ps = H('proveedores'), pp = H('postulaciones');
  const cols = T.proveedores.length;   // 13: los extras van desde la 14
  if (ps.getRange(1, cols + 1).getValue() !== PROV_EXTRA_COLS[0]) ps.getRange(1, cols + 1, 1, PROV_EXTRA_COLS.length).setValues([PROV_EXTRA_COLS]).setFontWeight('bold');
  const n = ps.getLastRow();
  if (String(ps.getRange(n, 1).getValue()) !== idProv) return;
  const logo = String(pp.getRange(filaPost, 15).getValue() || '');
  if (LOGO_OK_(logo)) ps.getRange(n, 10).setValue(logo);
  const web = urlOk_(opt.web != null ? opt.web : lineaDe_(r[7], 'Web'));
  const redes = limpio_(opt.redes != null ? opt.redes : lineaDe_(r[7], 'Redes'), 200);
  ps.getRange(n, cols + 1, 1, 3).setValues([[web, redes, limpio_(r[6], 120)]]);
  CacheService.getScriptCache().remove('prov_extras');
}

/** appDatos: datos extra de cada proveedor por ID. */
function extrasProveedores_() {
  const cache = CacheService.getScriptCache(), c = cache.get('prov_extras');
  if (c) return JSON.parse(c);
  const sh = H('proveedores'), n = sh.getLastRow(), cols = T.proveedores.length, out = {};
  if (n >= 2 && sh.getLastColumn() > cols) {
    sh.getRange(2, 1, n - 1, cols + 3).getValues().forEach(r => {
      if (!r[0]) return;
      const redes = String(r[cols + 1] || '').split(/[,\s]+/).filter(String).slice(0, 4).map(x => {
        if (/^https?:\/\//i.test(x)) return x;
        if (/^@/.test(x)) return 'https://instagram.com/' + encodeURIComponent(x.slice(1));
        return urlOk_(x);
      }).filter(String);
      out[String(r[0])] = { web: urlOk_(r[cols]), redes: redes, correo: String(r[cols + 2] || '') };
    });
  }
  try { cache.put('prov_extras', JSON.stringify(out), 600); } catch (e) {}
  return out;
}
