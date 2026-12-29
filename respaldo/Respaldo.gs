/**
 * Water App – copia diaria del código del servidor (idea traída de FranLu, el bot de CityHub).
 *
 * Va en un proyecto de Apps Script APARTE ("Water App – Respaldo del código"), nunca dentro del proyecto en vivo:
 * así ni un error ni un permiso nuevo de esta copia pueden tocar el ingreso o el SOS.
 * Solo LEE el proyecto en vivo. Guarda en Drive un JSON con todos sus archivos, y solo si algo cambió.
 * Las claves no quedan en la copia: viven en Propiedades del script, que la exportación no incluye.
 *
 * Instalar: pegar este archivo, correr instalarRespaldo() una vez y aceptar el permiso.
 */
const PROYECTO = '13NRM5QXh-y5fnFwx0LRYEETjR7hFVNfMIRszFDgbaXF6Ow_4DGbXAQfh';   // "Water App – Registro y Capitán Marea"
const CARPETA = 'Respaldos código Water App', ZONA = 'America/Bogota', DIAS = 90, MINIMO = 10;

/** Lo corre el activador diario. Si falla, le llega un correo al dueño del proyecto. */
function respaldarCodigo() {
  try { return respaldar_(); }
  catch (e) {
    console.error(e);
    MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), name: 'Water App · Alarma', subject: '⚠️ No se pudo copiar el código de Water App',
      body: 'La copia de hoy falló. La app sigue funcionando normal; solo falta la copia.\n\nDetalle: ' + String(e.message || e).slice(0, 300) });
    return 'falló';
  }
}

function respaldar_() {
  const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + PROYECTO + '/export?mimeType=' + encodeURIComponent('application/vnd.google-apps.script+json'),
    { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Google respondió ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  const json = r.getContentText(), archivos = JSON.parse(json).files || [];
  if (!archivos.length) throw new Error('La copia llegó vacía.');
  const sp = PropertiesService.getScriptProperties();
  const huella = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, json, Utilities.Charset.UTF_8));
  if (sp.getProperty('HUELLA') === huella) { console.log('Sin cambios desde la última copia.'); return 'sin cambios'; }

  const dir = carpeta_(sp), nombre = 'WaterApp_codigo_' + Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd_HHmm') + '.json';
  dir.createFile(nombre, json, MimeType.PLAIN_TEXT);
  sp.setProperty('HUELLA', huella);
  limpiar_(dir);
  console.log(nombre + ': ' + archivos.length + ' archivos.');
  return nombre;
}

function carpeta_(sp) {
  const id = sp.getProperty('CARPETA_ID');
  if (id) try { const d = DriveApp.getFolderById(id); if (!d.isTrashed()) return d; } catch (e) { console.warn('La carpeta anterior no abre; se crea otra.'); }
  const d = DriveApp.createFolder(CARPETA); sp.setProperty('CARPETA_ID', d.getId()); return d;
}

/** Manda a la papelera las copias de más de 90 días, pero siempre deja las 10 más nuevas. */
function limpiar_(dir) {
  const limite = Date.now() - DIAS * 86400000, todas = [], it = dir.getFiles();
  while (it.hasNext()) { const f = it.next(); if (/^WaterApp_codigo_/.test(f.getName())) todas.push({ f, t: f.getDateCreated().getTime() }); }
  todas.sort((a, b) => b.t - a.t).slice(MINIMO).filter(x => x.t < limite).forEach(x => x.f.setTrashed(true));
}

/** Correr una vez: deja la copia diaria a las 11 p. m. y hace la primera ya mismo. */
function instalarRespaldo() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'respaldarCodigo') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('respaldarCodigo').timeBased().everyDays(1).atHour(23).inTimezone(ZONA).create();
  console.log(respaldar_());
}
