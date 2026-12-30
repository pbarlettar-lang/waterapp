/**
 * Water App – Capitán Monkey por WhatsApp (API oficial de Meta, Cloud API).
 * Este archivo es SOLO de Water App. No toca nada de FranLu / CityHub.
 *
 * Propiedades del script que usa:
 *   WA_VERIFY    – texto secreto para que Meta verifique el webhook (lo crea configurarWhatsApp)
 *   WA_HOOK_KEY  – clave que va en la URL del webhook (?k=...) (la crea configurarWhatsApp)
 *   WA_TOKEN     – token permanente del usuario del sistema de Meta (se pega a mano)
 *   WA_PHONE_ID  – identificador del número de Water App en Meta (se pega cuando el número exista)
 */

const WA_API = 'https://graph.facebook.com/v21.0/';
const SITIO = 'https://www.waterpro.com.co';

/** Ejecutar UNA vez desde el editor: crea las claves del webhook y muestra la URL que va en Meta. */
function configurarWhatsApp() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('WA_VERIFY')) p.setProperty('WA_VERIFY', 'wa-' + Utilities.getUuid());
  if (!p.getProperty('WA_HOOK_KEY')) p.setProperty('WA_HOOK_KEY', Utilities.getUuid().replace(/-/g, ''));
  const url = ScriptApp.getService().getUrl() + '?k=' + p.getProperty('WA_HOOK_KEY');
  Logger.log('URL del webhook (va en el número de Water App en Meta): ' + url);
  Logger.log('Token de verificación: ' + p.getProperty('WA_VERIFY'));
  Logger.log('WA_TOKEN configurado: ' + (p.getProperty('WA_TOKEN') ? 'sí' : 'NO'));
  Logger.log('WA_PHONE_ID configurado: ' + (p.getProperty('WA_PHONE_ID') ? 'sí' : 'NO'));
}

/** Meta llama aquí (GET) una sola vez para verificar el webhook. */
function verificarWebhook_(e) {
  const q = e.parameter || {};
  const p = PropertiesService.getScriptProperties();
  if (q['hub.mode'] === 'subscribe' && q['hub.verify_token'] && q['hub.verify_token'] === p.getProperty('WA_VERIFY')) {
    return ContentService.createTextOutput(q['hub.challenge'] || '');
  }
  return ContentService.createTextOutput('no');
}

/** Meta llama aquí (POST) cada vez que alguien le escribe al número de Water App. */
function doPost(e) {
  if (e && e.parameter && e.parameter.api) return api_(e);   // la página publicada en www.waterpro.com.co
  const p = PropertiesService.getScriptProperties();
  if (!e || !e.parameter || e.parameter.k !== p.getProperty('WA_HOOK_KEY')) {
    return ContentService.createTextOutput('no');
  }
  try {
    const body = JSON.parse(e.postData.contents);
    (body.entry || []).forEach(en => (en.changes || []).forEach(ch => {
      const v = ch.value || {};
      // Seguridad extra: solo atender mensajes que llegan al número de Water App.
      if (p.getProperty('WA_PHONE_ID') && v.metadata && v.metadata.phone_number_id !== p.getProperty('WA_PHONE_ID')) return;
      const nombres = {};
      (v.contacts || []).forEach(c => { nombres[c.wa_id] = c.profile && c.profile.name; });
      (v.messages || []).forEach(m => atenderMensaje_(m, nombres[m.from]));
    }));
  } catch (err) {
    console.error(err);
  }
  return ContentService.createTextOutput('ok');
}

function atenderMensaje_(m, nombrePerfil) {
  const cache = CacheService.getScriptCache();
  if (cache.get('wa_vist_' + m.id)) return;        // Meta a veces reenvía el mismo mensaje
  cache.put('wa_vist_' + m.id, '1', 21600);

  const de = m.from;                                 // ej. 573001234567
  let texto = '';
  if (m.type === 'text') texto = m.text && m.text.body;
  else if (m.type === 'button') texto = m.button && m.button.text;
  else if (m.type === 'interactive') {
    const i = m.interactive || {};
    texto = (i.button_reply && i.button_reply.title) || (i.list_reply && i.list_reply.title);
  }
  marcarLeido_(m.id);

  if (!texto) {
    enviarWA_(de, '¡Buena mar! 🐒⚓ Por ahora solo leo mensajes de texto. Escríbeme tu pregunta y te ayudo.');
    return;
  }

  const u = buscar_(de);
  if (!u) {
    enviarWA_(de,
      '¡Buena mar! 🐒⚓ Soy el Capitán Monkey de Water App by Water Pro.\n\n' +
      'Para hablar conmigo primero únete a la tripulación fundadora (es gratis) con este mismo número de celular:\n' +
      SITIO + '\n\nApenas te afilies, vuelve a escribirme aquí y zarpamos. 🌊');
    return;
  }

  const kHist = 'wa_hist_' + de;
  const hist = JSON.parse(cache.get(kHist) || '[]');
  hist.push({ role: 'user', content: String(texto).slice(0, 1500) });

  const r = chatCapitan(u.codigo, hist);
  if (!r.ok) {
    enviarWA_(de, r.error);
    hist.pop();
    return;
  }
  hist.push({ role: 'assistant', content: r.text });
  cache.put(kHist, JSON.stringify(hist.slice(-12)), 21600);
  enviarWA_(de, r.text);
}

function enviarWA_(para, texto) {
  const p = PropertiesService.getScriptProperties();
  const token = p.getProperty('WA_TOKEN'), phoneId = p.getProperty('WA_PHONE_ID');
  if (!token || !phoneId) { console.error('Falta WA_TOKEN o WA_PHONE_ID'); return false; }
  const res = UrlFetchApp.fetch(WA_API + phoneId + '/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify({
      messaging_product: 'whatsapp', to: para, type: 'text',
      text: { preview_url: true, body: String(texto).slice(0, 4000) }
    }),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) console.error('WhatsApp ' + res.getResponseCode() + ': ' + res.getContentText());
  return res.getResponseCode() === 200;
}

function marcarLeido_(id) {
  const p = PropertiesService.getScriptProperties();
  const token = p.getProperty('WA_TOKEN'), phoneId = p.getProperty('WA_PHONE_ID');
  if (!token || !phoneId) return;
  UrlFetchApp.fetch(WA_API + phoneId + '/messages', {
    method: 'post', contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify({ messaging_product: 'whatsapp', status: 'read', message_id: id }),
    muteHttpExceptions: true
  });
}

/** Página de privacidad que exige Meta: <URL de la app>?p=privacidad */
function paginaPrivacidad_() {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Política de privacidad – Water App by Water Pro</title>
<style>body{font-family:Barlow,Arial,sans-serif;max-width:760px;margin:0 auto;padding:28px 20px;color:#333;line-height:1.55;background:#f4f0eb}
h1,h2{font-family:"Arial Black",Arial,sans-serif}h1{font-size:28px}h2{font-size:18px;margin-top:28px}a{color:#0b7fa8}</style></head><body>
<h1>Política de tratamiento de datos personales – Water App by Water Pro</h1>
<p><b>Responsable:</b> ILTS S.A.S., NIT 901.085.717-5, Calle 93 #43-41, Barranquilla, Colombia, operadora de Water App by Water Pro.
Contacto: fundacionwaterpro@gmail.com. Última actualización: diciembre de 2026.</p>
<h2>1. Qué datos recogemos</h2>
<p>Los que nos das al afiliarte (nombre, apellido, celular, correo, país, ciudad, perfil náutico y datos de tu embarcación),
los mensajes que le escribes al Capitán Monkey en la página o por WhatsApp, y el nombre de perfil y número que WhatsApp nos comparte cuando nos escribes.</p>
<h2>2. Para qué los usamos</h2>
<p>Para registrarte en la comunidad Water App, responderte por chat y por WhatsApp, avisarte del lanzamiento, eventos y jornadas de la Fundación Water Pro
(solo si lo autorizaste) y mejorar el servicio. No vendemos tus datos.</p>
<h2>3. Con quién los compartimos</h2>
<p>Con los proveedores que hacen funcionar el servicio: Google (almacenamiento), Meta / WhatsApp (mensajería) y Anthropic (el asistente con inteligencia artificial
que responde como Capitán Monkey). Ellos procesan los datos solo para prestar ese servicio.</p>
<h2>4. Tus derechos</h2>
<p>Según la Ley 1581 de 2012 y el Decreto 1377 de 2013, puedes conocer, actualizar, rectificar y pedir que eliminemos tus datos, y revocar tu autorización.
Escríbenos a fundacionwaterpro@gmail.com o por el WhatsApp de Water App con el asunto "Mis datos". Respondemos en los plazos de la ley.</p>
<h2>5. Seguridad y conservación</h2>
<p>Guardamos los datos en cuentas protegidas y solo el tiempo necesario para las finalidades anteriores o mientras sigas en la comunidad.</p>
<p><a href="${SITIO}">Volver a Water App</a></p></body></html>`;
  return HtmlService.createHtmlOutput(html).setTitle('Política de privacidad – Water App by Water Pro')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** API para la página publicada fuera de Google (GitHub Pages): POST ?api=1 con {fn, args}. */
function api_(e) {
  const permitidas = { contar: contar, contarProveedores: contarProveedores, registrar: registrar, ingresar: ingresar, appEntrarEnlace: appEntrarEnlace, chatCapitan: chatCapitan,
    appPedirCodigo: appPedirCodigo, appVerificar: appVerificar, appDatos: appDatos, appCalificar: appCalificar,
    appBote: appBote, appBoteQuitar: appBoteQuitar, appBitacora: appBitacora, appBita: appBita, appBitaAnotar: appBitaAnotar, appBitaMarcar: appBitaMarcar, appBitaInvitar: appBitaInvitar, appBitaResponder: appBitaResponder, appBitaQuitar: appBitaQuitar, appBitaPase: appBitaPase, appBitaInventario: appBitaInventario, appBitaUbicar: appBitaUbicar, appBitaMotores: appBitaMotores, appBitaCotizar: appBitaCotizar, appReservar: appReservar, appPedido: appPedido, appSOS: appSOS, appSOSChat: appSOSChat,
    appGuardarContactos: appGuardarContactos, appContactoInvitar: appContactoInvitar, appContactoResponder: appContactoResponder, appContactoQuitar: appContactoQuitar, appContactosEstado: appContactosEstado, appLista: appLista, appListaPermiso: appListaPermiso, appAutorizar: appAutorizar, appAutorizaciones: appAutorizaciones, appAutorizaRetirar: appAutorizaRetirar, appAvisarSOS: appAvisarSOS, appProbarSOS: appProbarSOS,
    appLlamada: appLlamada, appChat: appChat, appPostular: appPostular, appEvento: appEvento, appAdmin: appAdmin, appPostulaciones: appPostulaciones, appMiLicencia: appMiLicencia, appRenovarLicencia: appRenovarLicencia, appLicenciaRevisar: appLicenciaRevisar, appMisPostulaciones: appMisPostulaciones, appMiDisponibilidad: appMiDisponibilidad, appPerfilProv: appPerfilProv, appPerfilProvGuardar: appPerfilProvGuardar, appLeerLicencia: appLeerLicencia, appRevisarPostulacion: appRevisarPostulacion, appCertificar: appCertificar, appCertificado: appCertificado,
    appPushClave: appPushClave, appPushGuardar: appPushGuardar, appPushQuitar: appPushQuitar, appPushUltimo: appPushUltimo, appPushEstado: appPushEstado, appPushEnviar: appPushEnviar, appPushCertificado: appPushCertificado,
    appSugerir: appSugerir, appSugerencias: appSugerencias, appPushVisto: appPushVisto, appPushLecturas: appPushLecturas,
    appInvitarEnlace: appInvitarEnlace, appInvitacion: appInvitacion, appInvitacionAceptar: appInvitacionAceptar,
    appGente: appGente, appGenteInvitar: appGenteInvitar, appGenteResponder: appGenteResponder, appGenteQuitar: appGenteQuitar,
    appViajeIniciar: appViajeIniciar, appViajeAvisar: appViajeAvisar, appViajePunto: appViajePunto, appViajeTerminar: appViajeTerminar, appViajeVer: appViajeVer, appViajeDemora: appViajeDemora, appAyudaPedir: appAyudaPedir, appAyudaVer: appAyudaVer, appAyudaParar: appAyudaParar, appReferidosCapitanes: appReferidosCapitanes,
    appJuego: appJuego, appReto: appReto, appBasePase: appBasePase, appZarpes: appZarpes,
    appJuegoTabla: appJuegoTabla,
    appPesca: appPesca, appPescaReportar: appPescaReportar, appPescaFoto: appPescaFoto, appPescaBorrar: appPescaBorrar, appPescaDenunciar: appPescaDenunciar, appPez: appPez,
    appCursos: appCursos, appExamen: appExamen, appCursosVisible: appCursosVisible,
    appPuntos: appPuntos, appPuntoGuardar: appPuntoGuardar, appPuntoReportar: appPuntoReportar, appPuntoQuitar: appPuntoQuitar, appPuntoOk: appPuntoOk, appPuntoCalificar: appPuntoCalificar, appMar: appMar,
    appPuntoFoto: appPuntoFoto, appPuntoFotos: appPuntoFotos, appPuntoFotoBorrar: appPuntoFotoBorrar, appPuntoFotoReportar: appPuntoFotoReportar, appPuntoFotoOk: appPuntoFotoOk,
    appRutas: appRutas, appRuta: appRuta, appRutaGuardar: appRutaGuardar, appRutaCalificar: appRutaCalificar, appRutaReportar: appRutaReportar, appRutaQuitar: appRutaQuitar, appRutaOk: appRutaOk,
    appCrewVio: appCrewVio, appCrewVistas: appCrewVistas, appCrewGuardar: appCrewGuardar, appCrewGrupos: appCrewGrupos, appCrewGrupo: appCrewGrupo,
    appCrew: appCrew, appCrewFotos: appCrewFotos, appCrewPublicar: appCrewPublicar, appCrewVotar: appCrewVotar, appCrewComentar: appCrewComentar, appCrewBorrar: appCrewBorrar, appCrewReportar: appCrewReportar, appCrewBloquear: appCrewBloquear, appCrewBloqueados: appCrewBloqueados, appCrewRevision: appCrewRevision, appCrewResolver: appCrewResolver, appCrewVideoSubir: appCrewVideoSubir, appCrewVideoListo: appCrewVideoListo, appCrewVideoBajar: appCrewVideoBajar, appCrewPerfil: appCrewPerfil, appCrewPerfilGuardar: appCrewPerfilGuardar, appCrewGente: appCrewGente, appCrewEtiquetar: appCrewEtiquetar, appCrewEtiqueta: appCrewEtiqueta, appCrewAjustes: appCrewAjustes, appCrewPersonas: appCrewPersonas, appCrewComCool: appCrewComCool, appCrewRetoTema: appCrewRetoTema, appCrewEditar: appCrewEditar, appZarpePublicar: appZarpePublicar, appZarpeQuitar: appZarpeQuitar, appZarpeBuenaMar: appZarpeBuenaMar, appZarpeReportar: appZarpeReportar, appZarpeOk: appZarpeOk, appCrewEntrar: appCrewEntrar, appCrewSeguir: appCrewSeguir, appCrewSeguidores: appCrewSeguidores,
    appChatPase: appChatPase, appChatAbrir: appChatAbrir, appChatBloquear: appChatBloquear, appChatReportar: appChatReportar, appChatReportes: appChatReportes, appChatResolver: appChatResolver, chatAviso: chatAviso };
  let out;
  try {
    const b = JSON.parse(e.postData.contents || '{}');
    const f = permitidas[b.fn];
    if (f && REVISOR_BLOQUEADAS_.indexOf(b.fn) >= 0 && esSesionRevisor_(b.args || [])) {
      out = { r: { ok: false, error: 'Cuenta de demostración: esta acción avisa a personas reales y está desactivada para revisores.' } };
    } else {
      out = f ? { r: f.apply(null, b.args || []) } : { error: 'Función no permitida' };
      if (f) { const al = baseDespues_(b.fn, out.r); if (al !== null) out.base = al; }   // Base.gs: el cambio también va a la base de datos
    }
  } catch (err) {
    console.error(err);
    out = { error: 'Error del servidor' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}


/**
 * Water App – API de la app (www.waterpro.com.co/app)
 * Todo se guarda en la hoja "Water App – Afiliados". Cada pestaña se crea sola la primera vez.
 * Las listas (Proveedores, Productos, Pauta) se administran escribiendo directo en la hoja.
 */

const ADMIN_CORREO = 'pbarlettar@gmail.com';   // recibe avisos de SOS, reservas, pedidos y postulaciones
const SESION_DIAS = 3650;   // la sesión queda abierta (10 años)

const T = {
  proveedores: ['ID', 'Tipo', 'Nombre', 'Descripción', 'Ciudad', 'WhatsApp', 'Certificado Water Pro (Sí/No)', 'Vigencia certificado', 'Servicios (separados por coma)', 'Foto (URL)', 'Precio desde (COP)', 'Reservable (Sí/No)', 'Activo (Sí/No)'],
  productos: ['ID', 'Nombre', 'Categoría', 'Precio (COP)', 'Descripción', 'Foto (URL)', 'Vendedor', 'Activo (Sí/No)'],
  pauta: ['ID', 'Espacio (inicio/directorio/bitacora/checklist/tienda)', 'Marca', 'Título', 'Texto', 'Botón', 'Enlace', 'Activo (Sí/No)', 'Logo (URL)', 'Imagen (URL)'],
  calificaciones: ['Fecha', 'Código', 'Nombre', 'ID proveedor', 'Estrellas', 'Comentario'],
  bitacora: ['Registrado', 'Código', 'Fecha', 'Tipo', 'Detalle', 'Horas de motor', 'Costo (COP)', 'Proveedor', 'ID bote', 'ID', 'Hora', 'Anotó', 'Rol', 'Destino', 'Personas', 'Archivos', 'Estado', 'Horas por motor', 'Fotos que faltaron', 'Horas usadas'],
  botes: ['Código', 'Nombre del bote', 'Tipo', 'Eslora', 'Motores', 'Horas de motor', 'Cambio de aceite cada (h)', 'Último cambio de aceite (h)', 'Contacto de emergencia', 'Celular contacto', 'Actualizado', 'ID', 'Velocidad crucero (nudos)', 'Gasto (L/h)', 'Tanque (L)', 'Matrícula', 'Quitado', 'Motores (horas y próximo mantenimiento)'],
  reservas: ['Fecha', 'Código', 'Nombre', 'Celular', 'ID', 'Lugar', 'Fecha deseada', 'Personas', 'Nota', 'Estado'],
  pedidos: ['Fecha', 'Código', 'Nombre', 'Celular', 'Productos', 'Total (COP)', 'Estado'],
  sos: ['ID', 'Fecha', 'Código', 'Nombre', 'Celular', 'Latitud', 'Longitud', 'Bote', 'Personas a bordo', 'Nota'],
  soschat: ['ID SOS', 'Fecha', 'Código', 'Quién', 'Mensaje', 'Latitud', 'Longitud'],
  sesiones: ['Token', 'Código', 'Creada', 'Cómo entró'],
  postulaciones: ['Fecha', 'Nombre', 'Empresa', 'Tipo', 'Ciudad', 'Celular', 'Correo', 'Mensaje']
};
const H = k => hoja_({ proveedores: 'Proveedores', productos: 'Productos', pauta: 'Pauta', calificaciones: 'Calificaciones', bitacora: 'Bitácora', botes: 'Botes', reservas: 'Reservas', pedidos: 'Pedidos', sos: 'SOS', soschat: 'SOS – Registro', sesiones: 'Sesiones', postulaciones: 'Postulaciones' }[k], T[k]);
const filasDe_ = k => { const sh = H(k), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, T[k].length).getValues(); };
const si_ = v => /^s[ií]/i.test(String(v).trim());
const hoy_ = () => Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd HH:mm');
const avisar_ = (asunto, cuerpo) => { try { MailApp.sendEmail(ADMIN_CORREO, '[Water App] ' + asunto, cuerpo); } catch (e) { console.error(e); } };

/** Instala las pestañas (ejecutar una vez desde el editor). */
function instalarApp() { Object.keys(T).forEach(H); }

/* ---------- Cuenta de demostración para revisores de las tiendas ----------
   Se activa con las propiedades REVISOR_CORREO y REVISOR_CODIGO (borrarlas la apaga).
   Esa cuenta no puede avisar ni escribir a personas reales. */
const REVISOR_BLOQUEADAS_ = ['appSOS', 'appAvisarSOS', 'appProbarSOS', 'appSOSChat', 'appGenteInvitar', 'appContactoInvitar', 'appGuardarContactos',
  'appReservar', 'appPedido', 'appPostular', 'appPerfilProvGuardar', 'appRenovarLicencia', 'appViajeIniciar', 'appViajeAvisar', 'appViajeDemora', 'appInvitarEnlace', 'appListaPermiso',
  'appPuntoGuardar', 'appPuntoCalificar', 'appPuntoFoto', 'appRutaGuardar', 'appRutaCalificar', 'appRutaReportar', 'appCalificar', 'appPushEnviar', 'appCrewVideoSubir', 'appCrewPublicar', 'appCrewComentar', 'appCrewEtiquetar', 'appZarpePublicar', 'appZarpeBuenaMar', 'appCrewSeguir', 'appChatAbrir', 'appCrewVio', 'appPescaReportar', 'appPez', 'appBitaInvitar', 'appBitaUbicar', 'appBitaCotizar'];
function esSesionRevisor_(args) {
  const correo = String(PropertiesService.getScriptProperties().getProperty('REVISOR_CORREO') || '').trim().toLowerCase();
  if (!correo) return false;
  const u = buscar_(correo);
  if (!u) return false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (typeof a === 'string' && a.length >= 30) { try { if (sesion_(a).codigo === u.codigo) return true; } catch (e) {} }
  }
  return false;
}

/* ---------- Ingreso con código por correo ---------- */
function appPedirCodigo(id) {
  const u = buscar_(id);
  if (!u) return { ok: false, error: 'No encontramos ese correo o celular. Afíliate gratis en waterpro.com.co' };
  const cache = CacheService.getScriptCache();
  const intentos = Number(cache.get('otpn_' + u.codigo) || 0);
  if (intentos >= 5) return { ok: false, error: 'Pediste muchos códigos. Intenta en 10 minutos.' };
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const anterior = cache.get('otp_' + u.codigo);
  if (anterior) cache.put('otpp_' + u.codigo, anterior, 600); // el código anterior sigue sirviendo
  cache.put('otp_' + u.codigo, otp, 600);
  cache.put('otpn_' + u.codigo, String(intentos + 1), 600);
  cache.remove('otpf_' + u.codigo); // código nuevo = intentos nuevos
  try { ingresoNota_(u.codigo, 'Pidió código', correoCodigo_(u, otp)); }
  catch (e) {
    console.error(e); ingresoNota_(u.codigo, 'Código no salió', String(e)); cache.put('otpn_' + u.codigo, String(intentos), 600);   // no salió: ese intento no cuenta
    return { ok: false, error: 'Hoy entró muchísima gente y no pudimos enviar tu código. Tu cuenta está guardada: intenta más tarde.' };
  }
  const c = String(u.correo), at = c.indexOf('@');
  return { ok: true, correo: c.slice(0, 2) + '•••' + c.slice(at) };
}

function appVerificar(id, otp) {
  const u = buscar_(id);
  if (!u) return { ok: false, error: 'Afiliado no encontrado.' };
  const cache = CacheService.getScriptCache();
  const fallos = Number(cache.get('otpf_' + u.codigo) || 0);
  if (fallos >= 5) return { ok: false, error: 'Demasiados intentos. Pide un código nuevo en 10 minutos.' };
  const dado = String(otp).replace(/\D/g, '');
  /* Cuenta de prueba para los revisores de Google Play y App Store: solo ese correo, con el código fijo de las propiedades REVISOR_CORREO y REVISOR_CODIGO. Sin esas propiedades no hace nada. */
  const pr = PropertiesService.getScriptProperties(), revCorreo = String(pr.getProperty('REVISOR_CORREO') || '').trim().toLowerCase(), revCodigo = String(pr.getProperty('REVISOR_CODIGO') || '').replace(/\D/g, '');
  const esRevisor = revCorreo && revCodigo.length >= 6 && String(u.correo).trim().toLowerCase() === revCorreo && dado === revCodigo;
  if (!dado || (!esRevisor && dado !== cache.get('otp_' + u.codigo) && dado !== cache.get('otpp_' + u.codigo))) {
    cache.put('otpf_' + u.codigo, String(fallos + 1), 600); ingresoNota_(u.codigo, 'Código incorrecto', '');
    return { ok: false, error: 'Código incorrecto.' };
  }
  cache.removeAll(['otp_' + u.codigo, 'otpp_' + u.codigo, 'otpf_' + u.codigo, 'otpn_' + u.codigo]);
  try { cerrarSinConfirmar_(u.codigo); } catch (e) { console.error('cerrarSinConfirmar_: ' + e); }
  const token = nuevoToken_();
  H('sesiones').appendRow([token, u.codigo, hoy_(), 'código']);
  return { ok: true, token: token };
}

function sesion_(token) {
  if (!token || String(token).length < 30) throw new Error('sesion');
  const cache = CacheService.getScriptCache();
  let codigo = cache.get('ses_' + token);
  if (!codigo) {
    const f = filasDe_('sesiones').find(r => r[0] === token);
    if (!f) throw new Error('sesion');
    const creada = f[2] instanceof Date ? f[2] : new Date(String(f[2]).replace(' ', 'T'));
    const edad = (new Date() - creada) / 864e5;
    if (edad > SESION_DIAS) throw new Error('sesion');
    codigo = f[1] + (f[3] === 'registro' ? '|r' : '');
    cache.put('ses_' + token, codigo, 21600);
  }
  const u = buscar_(String(codigo).split('|')[0]);
  if (!u) throw new Error('sesion');
  if (/\|r$/.test(codigo)) u.sinConfirmar = true;   // entró al inscribirse y todavía no ha confirmado el correo (Entrada.gs)
  return u;
}
const conSesion_ = (token, fn) => {
  try { return fn(sesion_(token)); }
  catch (e) { if (e.message === 'sesion') return { ok: false, sesion: false, error: 'Tu sesión venció. Entra de nuevo.' }; console.error(e); return { ok: false, error: 'Error del servidor' }; }
};

/* ---------- Datos de la app ---------- */
/** Pública: cuántos proveedores activos hay (sin los capitanes, igual que el Directorio). Solo devuelve el número. */
function contarProveedores() {
  return filasDe_('proveedores').filter(r => r[0] && si_(r[12]) && !/^(Licencia|Disponible en):/m.test(String(r[3] || ''))).length;
}

function appDatos(token) {
  return conSesion_(token, u => {
    const cal = filasDe_('calificaciones');
    const prom = {};
    cal.forEach(r => { const id = String(r[3]); (prom[id] = prom[id] || []).push(Number(r[4]) || 0); });
    const EXP = extrasProveedores_();
    const proveedores = filasDe_('proveedores').filter(r => r[0] && si_(r[12])).map(r => {
      const p = prom[String(r[0])] || [];
      const ex = EXP[String(r[0])] || {}, licVencida = licPausado_(ex.lic), ocup = !!ex.ocupado || licVencida;   // capitán ocupado o con la licencia vencida: no se entrega su contacto
      return {
        id: String(r[0]), tipo: r[1], nombre: r[2], desc: r[3], ciudad: r[4], wa: ocup ? '' : String(r[5]).replace(/\D/g, ''), ocupado: ocup, licVencida: licVencida, mia: perfilEsDe_(ex.dueno, u),
        cert: si_(r[6]), vigencia: r[7] ? String(r[7]) : '', servicios: String(r[8] || '').split(/,(?![^(]*\))/).map(s => s.trim()).filter(String),
        foto: r[9], desde: r[10], reservable: !ocup && si_(r[11]), web: ocup ? '' : ex.web || '', redes: ocup ? [] : ex.redes || [], correo: ocup ? '' : ex.correo || '',
        estrellas: p.length ? Math.round(p.reduce((a, b) => a + b, 0) / p.length * 10) / 10 : null, votos: p.length,
        resenas: cal.filter(c => String(c[3]) === String(r[0]) && c[5]).slice(-5).reverse().map(c => ({ nombre: String(c[2]).split(' ')[0], estrellas: c[4], texto: c[5] }))
      };
    });
    const productos = filasDe_('productos').filter(r => r[0] && si_(r[7])).map(r => ({ id: String(r[0]), nombre: r[1], cat: r[2], precio: Number(r[3]) || 0, desc: r[4], foto: r[5], vendedor: r[6] }));
    const pauta = filasDe_('pauta').filter(r => r[0] && (si_(r[7]) || (/^demo/i.test(String(r[7]).trim()) && esAdmin_(u)))).map(r => ({ id: String(r[0]), espacio: String(r[1]).toLowerCase().trim(), marca: r[2], titulo: r[3], texto: r[4], boton: r[5], url: r[6], logo: r[8] || '', img: r[9] || '', etiqueta: /destac/i.test(String(r[7])) ? 'Destacado' : 'Patrocinado' }));
    const botesF = botesFilas_(u.codigo), botes = botesDe_(u.codigo, botesF), bote = botes[0] || null, boteViejo = botesF.length ? boteId_(botesF[0].r) : '';   // lo anotado antes de tener varios es del primero
    const bit = filasDe_('bitacora').filter(r => r[1] === u.codigo && r[3] !== 'Pedido' && r[3] !== 'Inventario' && r[3] !== 'Motores' && !/^Anulado/.test(r[16])).map(r => ({ fecha: bitaDia_(r[2]), tipo: r[3], detalle: puntoLee_(r[4]), horas: r[5], costo: r[6], proveedor: r[7], bote: String(r[8] || boteViejo) })).reverse();
    const mias = {};
    cal.filter(r => r[1] === u.codigo).forEach(r => { mias[String(r[3])] = Number(r[4]); });
    return { ok: true, autoriza: (() => { try { return autorizaVersion_(u.codigo); } catch (e) { console.error(e); return undefined; } })(), usuario: { nombre: u.nombre, numero: u.numero, codigo: u.codigo, link: u.link, referidos: u.referidos, admin: esAdmin_(u), sinConfirmar: u.sinConfirmar ? String(u.correo) : '' }, miLicencia: (() => { try { return licDe_(EXP, u); } catch (e) { console.error(e); return null; } })(), proveedores, productos, pauta, bitacora: bit, bote, botes, contactoBote: boteContacto_(botesF), misCalificaciones: mias, contactosSOS: contactosSOS_(u.codigo), llegada: llegadaConfig_(), contactosApp: (() => { try { return contactosApp_(u.codigo); } catch (e) { console.error(e); return null; } })(), enLista: (() => { try { return listaPermiso_(u.codigo); } catch (e) { console.error(e); return false; } })(), gente: (() => { try { return genteDe_(u.codigo); } catch (e) { console.error(e); return null; } })() };
  });
}

function appCalificar(token, id, estrellas, comentario) {
  return conSesion_(token, u => {
    const n = Math.round(Number(estrellas));
    if (!(n >= 1 && n <= 5)) return { ok: false, error: 'Calificación inválida.' };
    const sh = H('calificaciones'), filas = filasDe_('calificaciones');
    const i = filas.findIndex(r => r[1] === u.codigo && String(r[3]) === String(id));
    const fila = [hoy_(), u.codigo, limpio_(u.nombre, 60), limpio_(id, 40), n, limpio_(comentario, 400)];
    if (i >= 0) sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
    return { ok: true };
  });
}

function appBitacora(token, d) {
  return conSesion_(token, u => {
    d = d || {};
    if (!d.tipo || !d.fecha) return { ok: false, error: 'Falta el tipo o la fecha.' };
    const sh = H('botes'), F = botesFilas_(u.codigo), act = F.filter(x => !x.r[16]), x = (d.bote && act.find(y => boteId_(y.r) === String(d.bote))) || act[0];
    hojaAlDia_('bitacora').appendRow([hoy_(), u.codigo, limpio_(d.fecha, 10), limpio_(d.tipo, 30), limpio_(d.detalle, 300), Number(d.horas) || '', Number(d.costo) || '', limpio_(d.proveedor, 80), x ? boteId_(x.r) : '']);
    // actualiza horas del bote y el último cambio de aceite
    if (x && Number(d.horas)) {
      if (Number(d.horas) > Number(x.r[5])) sh.getRange(x.fila, 6).setValue(Number(d.horas));
      if (d.aceite) sh.getRange(x.fila, 8).setValue(Number(d.horas));
    }
    return { ok: true };
  });
}

function appReservar(token, d) {
  return conSesion_(token, u => {
    d = d || {};
    H('reservas').appendRow([hoy_(), u.codigo, limpio_(u.nombre, 60), "'" + u.celular, limpio_(d.id, 40), limpio_(d.lugar, 80), limpio_(d.fecha, 20), Number(d.personas) || '', limpio_(d.nota, 300), 'Nueva']);
    avisar_('Nueva solicitud de reserva', u.nombre + ' (' + u.celular + ') quiere reservar ' + d.lugar + ' para el ' + d.fecha + ', ' + (d.personas || '?') + ' personas.\nNota: ' + (d.nota || '-'));
    return { ok: true };
  });
}

function appPedido(token, items) {
  return conSesion_(token, u => {
    const cat = {}; filasDe_('productos').forEach(r => { cat[String(r[0])] = r; });
    let total = 0; const lineas = [];
    (items || []).forEach(it => { const p = cat[String(it.id)]; const n = Math.max(1, Math.min(99, Number(it.cant) || 1)); if (p && si_(p[7])) { total += (Number(p[3]) || 0) * n; lineas.push(n + ' x ' + p[1]); } });
    if (!lineas.length) return { ok: false, error: 'El carrito está vacío.' };
    H('pedidos').appendRow([hoy_(), u.codigo, limpio_(u.nombre, 60), "'" + u.celular, limpio_(lineas.join('; '), 500), total, 'Nuevo']);
    avisar_('Nuevo pedido en la tienda', u.nombre + ' (' + u.celular + ')\n' + lineas.join('\n') + '\nTotal: ' + total + ' COP');
    return { ok: true, total: total };
  });
}

function appSOS(token, d) {
  return conSesion_(token, u => {
    d = d || {};
    const id = 'SOS-' + Utilities.formatDate(new Date(), ZONA, 'yyMMddHHmmss') + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
    H('sos').appendRow([id, hoy_(), u.codigo, limpio_(u.nombre, 60), "'" + u.celular, Number(d.lat) || '', Number(d.lon) || '', limpio_(d.bote, 80), Number(d.personas) || '', limpio_(d.nota, 200)]);
    H('soschat').appendRow([id, hoy_(), u.codigo, 'Sistema', 'Alerta SOS activada. Bote: ' + (d.bote || '-') + '. A bordo: ' + (d.personas || '-'), Number(d.lat) || '', Number(d.lon) || '']);
    const mapa = d.lat ? 'https://maps.google.com/?q=' + d.lat + ',' + d.lon : 'sin ubicación';
    avisar_('🚨 SOS de ' + u.nombre, 'ID: ' + id + '\nAfiliado: ' + u.nombre + ' · ' + u.celular + '\nBote: ' + (d.bote || '-') + '\nA bordo: ' + (d.personas || '-') + '\nUbicación: ' + mapa + '\nHora: ' + hoy_() + '\n\nEl registro completo queda en la pestaña "SOS – Registro" de la hoja.');
    // El aviso a los contactos (y a Guardacostas, cuando autorice un canal) sale unos segundos después: appAvisarSOS en ContactosSOS.gs.
    return { ok: true, id: id };
  });
}

// Señales de peligro del RIPA (COLREG 1972, Regla 37 y Anexo IV). La misma lista que ve la persona en la app (app/ripa.js).
const SENALES_RIPA = `- Para pedir ayuda y que lo vean, básate en las señales de peligro del RIPA (Regla 37 y Anexo IV). Pregunta qué tiene a bordo y recomienda una o dos, no la lista completa:
  · Radio: "MAYDAY" por el canal 16 de VHF, o alerta digital de socorro (DSC, canal 70) si el radio tiene el botón rojo.
  · Sin equipo: subir y bajar despacio y varias veces los brazos extendidos a los lados.
  · Luz o sonido: SOS en morse con linterna o pito (tres cortas, tres largas, tres cortas), o un pito, bocina o señal de niebla sonando sin parar.
  · Pirotecnia, cuando alguien pueda verla: bengala roja de mano o con paracaídas, cohetes de estrellas rojas, humo naranja.
  · Otras: radiobaliza (EPIRB), bandera cuadrada con una bola encima o debajo, banderas N y C.
- El RIPA no trata cómo manejar un incendio, una vía de agua, un herido ni un hombre al agua: para eso usa la guía práctica de arriba y no digas que viene del RIPA.
- Esas señales son solo para peligro real. Si fue falsa alarma, pídele que no las use y que avise si ya usó alguna.
- Si pregunta quién debe apartarse o qué luces mostrar, responde según el RIPA y recuérdale que en la app está la guía (botón "Señales de auxilio").`;

const PROMPT_SOS = `Eres el Capitán Monkey de Water App y estás acompañando a un navegante que acaba de activar el botón de pánico (SOS) en el mar o en un río. Tu trabajo es mantenerlo calmado y guiarlo paso a paso mientras llega la ayuda.

Reglas:
- Responde MUY corto: máximo 3 frases o 3 viñetas, en español sencillo, con tono sereno y firme. Nada de chistes ni frases de marinero.
- Una sola pregunta a la vez, la más importante primero.
- Prioridades, en este orden: 1) que todos tengan el chaleco salvavidas puesto, 2) que llame al 146 (Guardacostas, 24 horas) o use el radio VHF canal 16 y diga "MAYDAY" tres veces con su posición, 3) saber si hay heridos, si entra agua, si hay fuego o si alguien cayó al agua, 4) qué hacer según la respuesta.
- EXCEPCIÓN: si la persona ya dijo cuál es el peligro (alguien en el agua, entra agua, fuego, un herido), tu PRIMERA frase es qué hacer ya mismo con ese peligro. Después, en una sola frase, chaleco para todos y llamar al 146 o MAYDAY por el canal 16 si no lo ha confirmado. No respondas solo con una pregunta.
- Guía práctica: quedarse con la embarcación (se ve más fácil que una persona en el agua), contar a las personas a bordo, si alguien cayó al agua no perderlo de vista y lanzarle algo que flote, si entra agua activar la bomba de achique y tapar la entrada si es posible, si hay fuego apagar el motor y cortar el combustible, ahorrar batería del celular, usar bengalas o espejo solo cuando vea un barco o aeronave cerca, mantenerse hidratado y a la sombra.
${SENALES_RIPA}
- No inventes que Guardacostas ya viene en camino ni des tiempos de llegada. Water App registró la alerta y su ubicación, pero la llamada al 146 o el canal 16 es lo que activa el rescate: recuérdalo si la persona no ha confirmado que llamó.
- Si alguien está inconsciente, sangra mucho o no respira, dile que lo diga de primero al 146 y da primeros auxilios básicos (posición lateral de seguridad, presión directa sobre la herida).
- Si dice que fue una falsa alarma o que ya está a salvo, alégrate, confirma y pídele que avise al 146 si había llamado.`;

/** Prueba en el editor: respuestas del Capitán en un SOS. No registra ni avisa a nadie. */
function probarRespuestasSOS() {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  const out = ['No tengo radio, ¿cómo hago para que me vean? Tengo una linterna y un pito', 'Entra agua al bote', 'Tengo bengalas, ¿las prendo ya? No veo a nadie', 'Alguien cayó al agua', 'Fue una falsa alarma, estamos bien'].map(q => {
    const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: MODELO, max_tokens: 1500, output_config: { effort: 'low' }, system: PROMPT_SOS + '\n\nLa persona se llama Will.', messages: [{ role: 'user', content: 'Activé el SOS. Personas a bordo: 2. Ubicación: 11.02217, -74.85709.\n' + q }] })
    });
    const d = JSON.parse(res.getContentText());
    return '>>> ' + q + ' [' + d.stop_reason + ']\n' + ((d.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n') || res.getContentText().slice(0, 300));
  }).join('\n\n');
  console.log(out);
  return out;
}

function appSOSChat(token, idSOS, mensajes, lat, lon) {
  return conSesion_(token, u => {
    const msgs = (mensajes || []).slice(-20)
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.content)
      .map(m => ({ role: m.role, content: String(m.content).slice(0, 1000) }));
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return { ok: false, error: 'Mensaje vacío.' };
    const log = H('soschat');
    log.appendRow([limpio_(idSOS, 40), hoy_(), u.codigo, u.nombre, limpio_(msgs[msgs.length - 1].content, 1000), Number(lat) || '', Number(lon) || '']);
    const respaldo = 'Ponte el chaleco salvavidas y que todos a bordo lo tengan puesto. Llama al 146 de Guardacostas o usa el VHF canal 16 y di "MAYDAY" tres veces con tu posición. Quédate con el bote. ¿Hay alguien herido o entra agua?';
    let texto = respaldo;
    const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
    if (key) {
      const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        payload: JSON.stringify({ model: MODELO, max_tokens: 1500, output_config: { effort: 'low' }, system: PROMPT_SOS + '\n\nLa persona se llama ' + u.nombre + '.', messages: msgs })
      });
      if (res.getResponseCode() === 200) {
        const t = (JSON.parse(res.getContentText()).content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
        if (t) texto = t;
      } else console.error(res.getContentText());
    }
    log.appendRow([limpio_(idSOS, 40), hoy_(), u.codigo, 'Capitán Monkey', limpio_(texto, 2000), '', '']);
    return { ok: true, text: texto };
  });
}

function appChat(token, mensajes) {
  return conSesion_(token, u => chatCapitan(u.codigo, mensajes));
}

function appPostular(d, token) {
  d = d || {};
  if (!d.nombre || !d.celular) return { ok: false, error: 'Falta nombre o celular.' };
  if (d.capitan || licEsCapitan_(d.mensaje)) { const mal = licErrorInscripcion_(d); if (mal) return { ok: false, error: mal }; }   // Licencias.gs
  H('postulaciones').appendRow([hoy_(), limpio_(d.nombre, 60), limpio_(d.empresa, 80), limpio_(d.tipo, 40), limpio_(d.ciudad, 60), "'" + String(d.celular).slice(0, 20), limpio_(d.correo, 120), limpio_(d.mensaje, 1200), 'En verificación', (function(){ try { if (!token) return ''; const r = conSesion_(token, u => ({ ok: true, c: u.codigo })); return (r && r.c) || ''; } catch (e) { return ''; } })()]);
  guardarExtrasPostulacion_(d);
  avisar_('Nueva postulación de proveedor', JSON.stringify(Object.assign({}, d, { logo: d.logo ? '(logo adjunto)' : '' }), null, 1));
  pushAdmins_('Nuevo proveedor por revisar', 'Llegó una solicitud al Registro de proveedores.', '/app/#/solicitudes');
  return { ok: true };
}


/** Prueba que el permiso de correo esté activo (no envía nada). */
function probarPermisoCorreo() { Logger.log('Correos disponibles hoy: ' + MailApp.getRemainingDailyQuota()); }


/* ---------- Analítica: eventos de uso y panel privado del administrador ---------- */
T.eventos = ['Fecha', 'Código', 'Sección', 'Detalle', 'Dispositivo', 'Latitud', 'Longitud'];
const hojaEventos_ = () => hoja_('Eventos', T.eventos);

function appEvento(token, evs) {
  return conSesion_(token, u => {
    const filas = (Array.isArray(evs) ? evs : [evs]).slice(0, 30).filter(e => e && e.s).map(e => [
      e.t ? Utilities.formatDate(new Date(e.t), ZONA, 'yyyy-MM-dd HH:mm:ss') : hoy_(), u.codigo, limpio_(e.s, 30), limpio_(e.d, 80), limpio_(e.dev, 20),
      e.lat ? Math.round(Number(e.lat) * 100) / 100 : '', e.lon ? Math.round(Number(e.lon) * 100) / 100 : '']);
    if (filas.length) { const sh = hojaEventos_(); sh.getRange(sh.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas); }
    return { ok: true };
  });
}

function appAdmin(token) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo el administrador puede ver la analítica.' };
    const fmt = v => v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd HH:mm') : String(v || '');
    const af = filas_().map(r => ({ f: fmt(r[0]), n: r[1], c: r[2], nom: (r[3] + ' ' + r[4]).trim(), pais: r[7], ciudad: r[8], perfil: r[9], bote: r[10], tipo: r[11], fuente: r[12], ref: r[13], nov: r[15], vol: r[16] }));
    const sh = hojaEventos_(), n = sh.getLastRow();
    const ev = n < 2 ? [] : sh.getRange(Math.max(2, n - 19999), 1, Math.min(n - 1, 20000), 7).getValues().map(r => ({ f: fmt(r[0]), c: r[1], s: r[2], d: r[3], dev: r[4], lat: r[5], lon: r[6] }));
    const fechas = (nombre, col) => { const s = SpreadsheetApp.openById(HOJA_ID).getSheetByName(nombre); if (!s || s.getLastRow() < 2) return []; return s.getRange(2, col, s.getLastRow() - 1, 1).getValues().map(r => fmt(r[0]).slice(0, 10)); };
    const otros = {
      chats: fechas('Chats', 1), calificaciones: fechas('Calificaciones', 1), bitacora: fechas('Bitácora', 1), reservas: fechas('Reservas', 1),
      pedidos: fechas('Pedidos', 1), sos: fechas('SOS', 2), postulaciones: fechas('Postulaciones', 1)
    };
    let sin = null; try { sin = sinEntrar_().reverse(); } catch (e) { console.error(e); }
    return { ok: true, afiliados: af, eventos: ev, otros: otros, sinEntrar: sin, generado: hoy_() };
  });
}


/** Administradores: tú + los correos de la pestaña Administradores de la hoja. */
function esAdmin_(u) {
  const c = correoDe_(u);
  if (!c) return false;
  if (c === ADMIN_CORREO) return true;
  const cache = CacheService.getScriptCache();
  let lista = cache.get('admins');
  if (lista == null) {
    const sh = hoja_('Administradores', ['Correo', 'Nombre', 'Agregado']);
    const n = sh.getLastRow();
    lista = n < 2 ? '' : sh.getRange(2, 1, n - 1, 1).getValues().map(r => norm_(r[0])).filter(String).join(',');
    cache.put('admins', lista, 300);
  }
  return lista.split(',').indexOf(c) >= 0;
}

/* ---------- Proveedores: postulación → En verificación → aprobación por un administrador ---------- */
const POST_COLS = 14; // Fecha … Mensaje (8) + Estado, Código afiliado, Revisado por, Fecha revisión, ID proveedor, Nota
function filasPost_() { const sh = H('postulaciones'), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, POST_COLS).getValues(); }
const fmtF_ = v => v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd HH:mm') : String(v || '');
const postObj_ = (r, i) => ({ fila: i + 2, f: fmtF_(r[0]), nombre: r[1], empresa: r[2], tipo: r[3], ciudad: r[4], celular: String(r[5]).replace(/^'/, ''), correo: r[6], mensaje: r[7], estado: r[8] || 'En verificación', codigo: r[9], por: r[10], fRev: fmtF_(r[11]), idProv: r[12], nota: r[13] });

function appPostulaciones(token) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden aprobar proveedores.' };
    // Incluye el logo o foto (columna O) para revisar la solicitud antes de aprobarla.
    const sh = H('postulaciones'), n = sh.getLastRow(), logos = n < 2 || sh.getMaxColumns() < 15 ? [] : sh.getRange(2, 15, n - 1, 1).getValues(), refs = referidosPost_(), lics = licenciasPost_();
    return { ok: true, lista: filasPost_().map((r, i) => Object.assign(postObj_(r, i), { logo: String((logos[i] || [])[0] || ''), ref: refs[i] || null, lic: lics[i] ? { vence: lics[i].vence, foto: lics[i].foto, nueva: lics[i].nueva } : null })).filter(p => p.nombre).reverse() };
  });
}

function appMisPostulaciones(token) {
  return conSesion_(token, u => {
    const c = correoDe_(u);
    const lista = filasPost_().map(postObj_).filter(p => p.nombre && ((p.codigo && p.codigo === u.codigo) || (c && norm_(p.correo) === c)))
      .map(p => ({ f: p.f, empresa: p.empresa || p.nombre, tipo: p.tipo, estado: p.estado, idProv: String(p.idProv || ''), nota: /Rechazado|En espera/.test(p.estado) ? p.nota : '' })).reverse();
    return { ok: true, lista };
  });
}

function appRevisarPostulacion(token, fila, accion, opt) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden aprobar proveedores.' };
    if (accion !== 'aprobar' && accion !== 'rechazar' && accion !== 'espera') return { ok: false, error: 'Acción no válida.' };
    opt = opt || {};
    const sh = H('postulaciones'); fila = Number(fila);
    if (!(fila >= 2 && fila <= sh.getLastRow())) return { ok: false, error: 'No encontramos esa postulación.' };
    const lock = LockService.getScriptLock(); lock.waitLock(15000);
    try {
      const r = sh.getRange(fila, 1, 1, POST_COLS).getValues()[0];
      // Solo una aprobada queda cerrada. Las que están "En espera" o "Rechazado" se pueden aprobar después.
      if (/aprob/i.test(String(r[8]))) return { ok: false, error: 'Ya fue aprobada por ' + r[10] + '.' };
      if (accion === 'rechazar' && /rechaz/i.test(String(r[8]))) return { ok: false, error: 'Ya fue rechazada por ' + r[10] + '.' };
      let idProv = '';
      if (accion === 'aprobar') {
        const mal = licAprobar_(sh, fila, r[7], opt); if (mal) return { ok: false, error: mal };   // capitanes: licencia vista y vigente
        const m = String(r[7]).match(/^Servicios:\s*(.*)$/m);
        const servicios = limpio_(opt.servicios || (m ? m[1] : r[3]), 300);
        const desc = limpio_(opt.descripcion || String(r[7]).replace(/^Servicios:.*\n?/m, '').trim() || servicios, 400);
        const tipo = String(servicios).split(',')[0].trim() || String(r[3]);
        idProv = 'PV-' + Utilities.formatDate(new Date(), ZONA, 'yyMMddHHmmss');
        H('proveedores').appendRow([idProv, tipo, r[2] || r[1], desc, r[4], "'" + String(r[5]).replace(/^'/, ''), opt.certificado === false ? 'No' : 'Sí', limpio_(opt.vigencia || '', 30), servicios, '', '', /capit/i.test(servicios) ? 'Sí' : 'No', 'Sí']);
        completarProveedor_(idProv, fila, r, opt);
      }
      sh.getRange(fila, 9, 1, 6).setValues([[accion === 'aprobar' ? 'Aprobado' : accion === 'espera' ? 'En espera' : 'Rechazado', r[9] || '', u.correo, hoy_(), idProv, limpio_(opt.nota || (accion === 'aprobar' ? '' : r[13]) || '', 300)]]);
      if (accion === 'espera') return { ok: true };
      avisar_('Proveedor ' + (accion === 'aprobar' ? 'APROBADO' : 'rechazado') + ': ' + (r[2] || r[1]), 'Revisado por ' + u.correo + (idProv ? '\nID en el directorio: ' + idProv : '') + (opt.nota ? '\nNota: ' + opt.nota : ''));
      const correo = accion === 'aprobar' && opt.correo !== false ? correoProveedorAprobado_(r, idProv) : false;
      return { ok: true, idProv, correo };
    } finally { lock.releaseLock(); }
  });
}
