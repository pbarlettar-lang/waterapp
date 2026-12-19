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
  const asunto = '¡Bienvenido a la familia Water Pro, ' + empresa + '! Inicia tu certificación';
  const texto =
    '¡Buena mar, ' + nombre + '!\n\n' +
    'Con esta bienvenida, ' + empresa + ' inicia su proceso de certificación Water Pro. Ya apareces en el Directorio de Water App como proveedor en proceso de certificación.\n\n' +
    'Para completar tu perfil y recibir tu sello Water Pro Certified, respóndenos este correo con:\n' +
    pide.map(p => '- ' + p[0] + ' ' + p[1]).join('\n') + '\n\n' +
    'Con eso completamos tu perfil y, cuando cumplas el proceso, te enviamos tu sello Water Pro Certified y tu certificado de proveedor certificado.\n\n' +
    '— El equipo de Water App by Water Pro\nhttps://www.waterpro.com.co/app/#/directorio\n(Código de proveedor: ' + idProv + ')';
  const html =
    '<div style="background:#2e2e2e;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="max-width:560px;margin:0 auto;background:#3a3a3a;border-radius:18px;padding:24px;color:#ebe3d8">' +
    '<p style="margin:0;color:#bde682;font-weight:bold;letter-spacing:1px;font-size:12px">WATER APP BY WATER PRO</p>' +
    '<h1 style="margin:8px 0 0;font-size:24px;color:#ffffff">¡Buena mar, ' + e(nombre) + '!</h1>' +
    '<p style="font-size:16px;line-height:1.5">Con esta bienvenida, <strong>' + e(empresa) + '</strong> inicia su proceso de certificación Water Pro. Ya apareces en el Directorio de Water App como proveedor en proceso de certificación.</p>' +
    '<p style="font-size:16px;line-height:1.5">Para completar tu perfil y recibir tu <strong>sello Water Pro Certified</strong>, <strong>respóndenos este correo</strong> con:</p>' +
    '<ul style="font-size:15px;line-height:1.6;padding-left:20px">' + pide.map(p => '<li><strong>' + e(p[0]) + '</strong> ' + e(p[1]) + '</li>').join('') + '</ul>' +
    '<p style="font-size:16px;line-height:1.5">Con eso completamos tu perfil y, cuando cumplas el proceso, te enviamos tu sello Water Pro Certified y tu certificado de proveedor certificado.</p>' +
    '<p style="margin:22px 0 0"><a href="https://www.waterpro.com.co/app/#/directorio" style="display:inline-block;background:#22b5e3;color:#10303d;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Ver el Directorio</a></p>' +
    '<p style="margin:22px 0 0;font-size:12px;color:#c9c0b4">Código de proveedor: ' + e(idProv) + '. Recibes este correo porque te postulaste como proveedor en Water App.</p>' +
    '</div></div>';
  return enviarCorreoProv_(correo, asunto, texto, html);
}

/** Envía un correo a un proveedor (Resend si está configurado, si no MailApp). adjuntos: [Blob]. Las respuestas llegan a Paolo. */
function enviarCorreoProv_(correo, asunto, texto, html, adjuntos) {
  adjuntos = adjuntos || [];
  try {
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('RESEND_API_KEY'), de = props.getProperty('CORREO_REMITENTE');
    if (key && de) {
      const payload = { from: de, to: [correo], reply_to: provResponderA_(), subject: asunto, text: texto, html: html };
      if (adjuntos.length) payload.attachments = adjuntos.map(b => ({ filename: b.getName(), content: Utilities.base64Encode(b.getBytes()) }));
      const res = UrlFetchApp.fetch('https://api.resend.com/emails', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
        payload: JSON.stringify(payload)
      });
      if (res.getResponseCode() < 300) return true;
      console.warn('Resend ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
    }
    const m = { to: correo, subject: asunto, body: texto, htmlBody: html, name: 'Water App by Water Pro', replyTo: provResponderA_() };
    if (adjuntos.length) m.attachments = adjuntos;
    MailApp.sendEmail(m);
    return true;
  } catch (err) { console.error(err); return false; }
}

/* ---------- Perfil completo del proveedor: logo, web, redes y correo ----------
 * Columnas extra de la pestaña Proveedores (después de "Activo"): N Página web, O Redes, P Correo.
 * El logo se guarda en "Foto (URL)" como imagen pequeña (data URL, < 45 KB), sin usar Drive.
 * En Postulaciones, el logo queda en la columna O (15).
 */
const PROV_EXTRA_COLS = ['Página web', 'Redes', 'Correo', 'Disponibilidad'];   // Disponibilidad: solo capitanes (Disponible / Ocupado)
const ocupado_ = v => /ocup|contrat|no disp/i.test(String(v || ''));
const LOGO_OK_ = s => typeof s === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(s) && s.length < 45000;
const urlOk_ = s => { s = String(s || '').trim(); if (!s) return ''; if (!/^https?:\/\//i.test(s)) s = 'https://' + s; return /^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(s) ? s.slice(0, 200) : ''; };
const lineaDe_ = (txt, k) => { const m = String(txt || '').match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : ''; };

/** appPostular la llama después de guardar la fila: guarda el logo en la columna O
 *  y, si es un capitán, le manda al administrador las fotos de la licencia. */
function guardarExtrasPostulacion_(d) {
  if (d && d.licencia) { try { correoLicenciaCapitan_(d); } catch (err) { console.error(err); } delete d.licencia; }
  if (!d || !LOGO_OK_(d.logo)) return;
  const sh = H('postulaciones'); const n = sh.getLastRow();
  if (sh.getRange(1, 15).getValue() !== 'Logo') sh.getRange(1, 15).setValue('Logo').setFontWeight('bold');
  sh.getRange(n, 15).setValue(d.logo);
}

/* ---------- Capitanes: fotos de la licencia ----------
 * El formulario "Inscríbete como capitán" manda en d.licencia 1 o 2 fotos (frente y reverso) como data URL JPEG.
 * No se guardan en la hoja ni se publican: le llegan al administrador por correo, adjuntas, con la ficha del capitán.
 * Se borran de d antes del aviso general para que ese correo no traiga el texto de las imágenes.
 */
const DOC_OK_ = s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s) && s.length < 800000;
function correoLicenciaCapitan_(d) {
  const fotos = (Array.isArray(d.licencia) ? d.licencia : [d.licencia]).filter(DOC_OK_).slice(0, 2);
  if (!fotos.length) return false;
  const nombre = limpio_(d.nombre, 60), lados = ['frente', 'reverso'];
  const adj = fotos.map((f, i) => {
    const m = f.match(/^data:image\/(\w+);base64,(.*)$/);
    return Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], 'Licencia ' + lados[i] + ' - ' + nombre + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]));
  });
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ficha = String(d.mensaje || '');
  const asunto = 'Licencia del capitán ' + nombre + ' (por verificar)';
  const texto = 'Nueva inscripción de capitán en Water App.\n\n' + nombre + '\nCelular: ' + (d.celular || '') + '\nCorreo: ' + (d.correo || '') + '\nCiudad: ' + (d.ciudad || '') + '\n\n' + ficha +
    '\n\nAdjuntamos la foto de la licencia. Verifícala antes de aprobarlo en Registro de proveedores: https://www.waterpro.com.co/app/#/solicitudes';
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px"><h2 style="margin:0 0 8px">Capitán por verificar: ' + e(nombre) + '</h2>' +
    '<p>Celular: ' + e(d.celular || '') + '<br>Correo: ' + e(d.correo || '') + '<br>Ciudad: ' + e(d.ciudad || '') + '</p>' +
    '<pre style="white-space:pre-wrap;font-family:inherit;background:#f3f3f3;padding:12px;border-radius:8px">' + e(ficha) + '</pre>' +
    '<p>La foto de la licencia va adjunta. Verifícala antes de aprobarlo en <a href="https://www.waterpro.com.co/app/#/solicitudes">Registro de proveedores</a>.</p></div>';
  MailApp.sendEmail({ to: ADMIN_CORREO, subject: asunto, body: texto, htmlBody: html, name: 'Water App by Water Pro', attachments: adj });
  return true;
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
  if (ps.getRange(1, cols + 4).getValue() !== PROV_EXTRA_COLS[3]) ps.getRange(1, cols + 4).setValue(PROV_EXTRA_COLS[3]).setFontWeight('bold');
  const disp = /^Licencia:/m.test(String(r[7])) ? (ocupado_(lineaDe_(r[7], 'Disponibilidad')) ? 'Ocupado' : 'Disponible') : '';
  ps.getRange(n, cols + 1, 1, 4).setValues([[web, redes, limpio_(r[6], 120), disp]]);
  CacheService.getScriptCache().remove('prov_extras');
}

/** appDatos: datos extra de cada proveedor por ID. */
function extrasProveedores_() {
  const cache = CacheService.getScriptCache(), c = cache.get('prov_extras');
  if (c) return JSON.parse(c);
  const sh = H('proveedores'), n = sh.getLastRow(), cols = T.proveedores.length, out = {};
  if (n >= 2 && sh.getLastColumn() > cols) {
    sh.getRange(2, 1, n - 1, cols + 4).getValues().forEach(r => {
      if (!r[0]) return;
      const redes = String(r[cols + 1] || '').split(/[,\s]+/).filter(String).slice(0, 4).map(x => {
        if (/^https?:\/\//i.test(x)) return x;
        if (/^@/.test(x)) return 'https://instagram.com/' + encodeURIComponent(x.slice(1));
        return urlOk_(x);
      }).filter(String);
      out[String(r[0])] = { web: urlOk_(r[cols]), redes: redes, correo: String(r[cols + 2] || ''), ocupado: ocupado_(r[cols + 3]) };
    });
  }
  try { cache.put('prov_extras', JSON.stringify(out), 600); } catch (e) {}
  return out;
}


/* ---------- Sello Water Pro Certified: certificación del proveedor ----------
 * Un administrador toca "Certificar con el sello Water Pro" en el perfil del proveedor (appCertificar).
 * Queda "Sí" en Certificado (G) y "desde el <fecha>" en Vigencia (H), y le llega un correo de felicitación
 * con el sello, el sello adjunto en PNG y el enlace a su certificado (/app/certificado.html?id=PV-…), que se puede
 * descargar en PDF. appCertificado es pública: sirve para ver y verificar el certificado.
 */
const CERT_BASE = 'https://www.waterpro.com.co/app/';
const MESES_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaLarga_ = d => d.getDate() + ' de ' + MESES_[d.getMonth()] + ' de ' + d.getFullYear();

function filaProveedor_(id) {
  const sh = H('proveedores'), n = sh.getLastRow();
  if (n < 2 || !/^PV-\w+$/.test(String(id || ''))) return null;
  const filas = sh.getRange(2, 1, n - 1, T.proveedores.length).getValues();
  const i = filas.findIndex(r => String(r[0]) === String(id));
  return i < 0 ? null : { fila: i + 2, r: filas[i] };
}

/** Pública: datos del certificado, solo si el proveedor está activo y certificado. */
function appCertificado(id) {
  const p = filaProveedor_(id);
  if (!p || !si_(p.r[12]) || !si_(p.r[6])) return { ok: false, error: 'Este certificado no existe o ya no está vigente.' };
  const fecha = String(p.r[7] || '').replace(/^desde (el )?/i, '');
  const logo = String(p.r[9] || '');
  return { ok: true, id: String(p.r[0]), nombre: String(p.r[2]), tipo: String(p.r[1] || ''), ciudad: String(p.r[4] || '').trim(), fecha: fecha, logo: LOGO_OK_(logo) ? logo : '' };
}

/** Administradores: certifica al proveedor y le envía el correo con el sello Water Pro Certified. */
function appCertificar(token, id, enviar, avisar) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden certificar proveedores.' };
    const p = filaProveedor_(id);
    if (!p) return { ok: false, error: 'No encontramos ese proveedor.' };
    const fecha = fechaLarga_(new Date());
    const sh = H('proveedores');
    sh.getRange(p.fila, 7, 1, 2).setValues([['Sí', 'desde el ' + fecha]]);
    const extra = sh.getLastColumn() >= T.proveedores.length + 3 ? sh.getRange(p.fila, T.proveedores.length + 3).getValue() : '';
    const correo = enviar === false ? false : correoCertificado_(String(extra || ''), String(p.r[2]), String(p.r[0]), fecha);
    // aviso push a todos los usuarios: "Nuevo proveedor Water Pro Certified" (abre su perfil)
    let push = null;
    if (avisar === true) {
      try { const a = avisoCertificado_(p); push = enviarAviso_(u, a.titulo, a.texto, a.url, false); }
      catch (err) { console.error('push certificado: ' + err); push = { ok: false, error: String(err) }; }
    }
    avisar_('Proveedor CERTIFICADO: ' + p.r[2], 'Certificado por ' + u.correo + ' el ' + fecha + '\nCertificado: ' + CERT_BASE + 'certificado.html?id=' + p.r[0] + '\nCorreo enviado: ' + (correo ? 'sí' : 'no') + '\nAviso push: ' + (push && push.ok ? push.enviados + ' celulares' : 'no'));
    return { ok: true, correo: correo, fecha: fecha, push: push && push.ok ? push.enviados : 0 };
  });
}

function correoCertificado_(correo, empresa, id, fecha) {
  correo = String(correo || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return false;
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const url = CERT_BASE + 'certificado.html?id=' + encodeURIComponent(id);
  const asunto = '¡Felicitaciones, ' + empresa + '! Ya eres Water Pro Certified';
  const texto =
    '¡Felicitaciones, ' + empresa + '!\n\n' +
    'Completaste el proceso de certificación Water Pro y hoy recibes tu sello Water Pro Certified. Ya eres proveedor certificado de la familia Water Pro.\n\n' +
    'Tu certificado: ' + url + ' (puedes descargarlo en PDF y bajar tu imagen para redes, con tu logo, lista para publicar).\n' +
    'Te adjuntamos el sello Water Pro Certified para que lo uses en tus redes, tu página y tu punto de atención.\n' +
    'En el Directorio de Water App tu perfil ya muestra el sello de proveedor certificado.\n\n' +
    '— El equipo de Water App by Water Pro\n(Código de proveedor: ' + id + ' · certificado el ' + fecha + ')';
  const html =
    '<div style="background:#2e2e2e;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="max-width:560px;margin:0 auto;background:#0c2a3a;border:2px solid #e3b64a;border-radius:18px;padding:28px 24px;color:#ebe3d8;text-align:center">' +
    '<p style="margin:0;color:#e3b64a;font-weight:bold;letter-spacing:2px;font-size:12px">WATER PRO CERTIFIED</p>' +
    '<h1 style="margin:8px 0 0;font-size:28px;color:#f2cf63">¡Felicitaciones, ' + e(empresa) + '!</h1>' +
    '<p style="font-size:16px;line-height:1.5;margin:10px 0 0">Completaste el proceso de certificación y hoy recibes tu</p>' +
    '<img src="' + CERT_BASE + 'sello.jpg" width="240" alt="Sello Water Pro Certified" style="display:block;margin:16px auto 6px;width:240px;max-width:70%;height:auto">' +
    '<p style="margin:0;font-size:22px;font-weight:bold;color:#ffffff">Water Pro Certified</p>' +
    '<p style="font-size:16px;line-height:1.5">Ya eres proveedor certificado de la familia Water Pro. En el Directorio de Water App tu perfil ya muestra el sello.</p>' +
    '<p style="margin:20px 0 0"><a href="' + url + '" style="display:inline-block;background:#e3b64a;color:#10303d;text-decoration:none;font-weight:bold;padding:13px 24px;border-radius:999px">Ver y descargar mi certificado</a></p>' +
    '<p style="font-size:14px;line-height:1.5;margin:12px 0 0">En la misma página bajas tu <strong>imagen para redes</strong> con tu logo, lista para publicar en Instagram (post e historia).</p>' +
    '<p style="font-size:14px;line-height:1.5;color:#c9c0b4;margin:18px 0 0">Te adjuntamos el sello <strong>Water Pro Certified</strong> para que lo uses en tus redes, tu página y tu punto de atención.</p>' +
    '<p style="margin:22px 0 0;font-size:12px;color:#c9c0b4">Código de proveedor: ' + e(id) + ' · Certificado el ' + e(fecha) + '</p>' +
    '</div></div>';
  const adj = [];
  try { adj.push(UrlFetchApp.fetch(CERT_BASE + 'sello_water_pro.png').getBlob().setName('Sello Water Pro Certified.png')); } catch (err) { console.warn('sello: ' + err); }
  return enviarCorreoProv_(correo, asunto, texto, html, adj);
}


/* ---------- Capitanes: disponibilidad ----------
 * El capitán se marca "Ocupado" (con contrato fijo) o "Disponible" desde Mi perfil.
 * Ocupado: sigue en el registro con su certificación, pero appDatos no entrega su WhatsApp, correo ni redes,
 * y no se puede reservar. Columna "Disponibilidad" (la 4.ª extra) de la pestaña Proveedores.
 */
function appMiDisponibilidad(token, ocupado) {
  return conSesion_(token, u => {
    const c = norm_(u.correo);
    const ids = filasPost_().map(postObj_).filter(p => /aprob/i.test(p.estado) && p.idProv && /^Licencia:/m.test(String(p.mensaje))
      && ((p.codigo && p.codigo === u.codigo) || (c && norm_(p.correo) === c))).map(p => String(p.idProv));
    if (!ids.length) return { ok: false, error: 'No encontramos tu perfil de capitán publicado.' };
    const sh = H('proveedores'), cols = T.proveedores.length, n = sh.getLastRow();
    if (sh.getRange(1, cols + 4).getValue() !== PROV_EXTRA_COLS[3]) sh.getRange(1, cols + 4).setValue(PROV_EXTRA_COLS[3]).setFontWeight('bold');
    const idsHoja = sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0]));
    idsHoja.forEach((id, i) => { if (ids.indexOf(id) >= 0) sh.getRange(i + 2, cols + 4).setValue(ocupado ? 'Ocupado' : 'Disponible'); });
    CacheService.getScriptCache().remove('prov_extras');
    return { ok: true, ocupado: !!ocupado };
  });
}
