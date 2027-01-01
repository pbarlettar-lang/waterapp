/**
 * Licencias de los capitanes: foto y fecha de vencimiento obligatorias, y renovación.
 * Archivo "Licencias" del proyecto de Apps Script de Water App.
 *
 * Postulaciones guarda, después de P y Q (Referidos.gs):
 *   R  Acepta que quien lo invitó vea su nombre (Sí)
 *   S  Licencia vigente hasta (AAAA-MM-DD)
 *   T  Foto de licencia: "Sí" si salió el correo con la foto, "No llegó" si falló
 *   U  Licencia nueva por revisar: la fecha de la licencia que subió el capitán y falta aprobar
 *   V  Avisos de licencia enviados ("AAAA-MM-DD:30" y "AAAA-MM-DD:0"), para no repetirlos
 * Las fotos no se guardan en la hoja: llegan al administrador por correo.
 *
 * Avisos al capitán: 30 días antes y el día que vence. No sale ninguno mientras la propiedad LICENCIA_AVISOS no sea "Sí".
 * Vencida sin renovar: nadie ve su contacto hasta que se apruebe la nueva. Se apaga con la propiedad LICENCIA_PAUSA en "No".
 */
const LIC_COL = 18;
const LIC_TITULOS = ['Acepta que quien lo invitó vea su nombre', 'Licencia vigente hasta', 'Foto de licencia', 'Licencia nueva por revisar (vence)', 'Avisos de licencia'];
const LIC_URL = 'https://www.waterpro.com.co/app/#/licencia';
const licHoy_ = () => Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
const licEsCapitan_ = mensaje => /^Licencia:/m.test(String(mensaje || ''));
const licBonita_ = v => String(v).split('-').reverse().join('/');
const licDias_ = v => Math.round((Date.parse(v) - Date.parse(licHoy_())) / 864e5);
const licProp_ = k => /^s[ií]$/i.test(String(PropertiesService.getScriptProperties().getProperty(k) || '').trim());

const licPausaOn_ = () => !/^no$/i.test(String(PropertiesService.getScriptProperties().getProperty('LICENCIA_PAUSA') || '').trim());   // decisión de Paolo (29 dic 2026)

/** Fecha válida como AAAA-MM-DD, o ''. Acepta fecha de la hoja, AAAA-MM-DD y DD/MM/AAAA. */
function licDia_(v) {
  if (v instanceof Date) return isNaN(v) ? '' : Utilities.formatDate(v, ZONA, 'yyyy-MM-dd');
  const s = String(v || '').trim(), a = s.match(/^(\d{4})-(\d{2})-(\d{2})/), b = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const p = a ? [a[1], a[2], a[3]] : b ? [b[3], ('0' + b[2]).slice(-2), ('0' + b[1]).slice(-2)] : null;
  if (!p) return '';
  const d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  return d.getUTCMonth() === +p[1] - 1 && d.getUTCDate() === +p[2] && +p[0] > 2000 && +p[0] < 2100 ? p.join('-') : '';
}
const licDelMensaje_ = mensaje => { const m = String(mensaje || '').match(/^N° licencia:.*vence (\d{1,2}\/\d{1,2}\/\d{4})/m); return m ? licDia_(m[1]) : ''; };

function licTitulos_(sh) {
  const fin = LIC_COL + LIC_TITULOS.length - 1;
  if (sh.getMaxColumns() < fin) sh.insertColumnsAfter(sh.getMaxColumns(), fin - sh.getMaxColumns());
  if (sh.getRange(1, LIC_COL).getValue() !== LIC_TITULOS[0]) sh.getRange(1, LIC_COL, 1, LIC_TITULOS.length).setValues([LIC_TITULOS]).setFontWeight('bold');
}
// el apóstrofo evita que la hoja cambie la fecha de formato
const licPoner_ = (sh, fila, col, v) => sh.getRange(fila, LIC_COL + col).setValue(v ? "'" + v : '');

/** Por cada fila de Postulaciones: { ve, vence, foto, nueva, avisos }. */
function licenciasPost_() {
  const sh = H('postulaciones'), n = sh.getLastRow();
  if (n < 2) return [];
  const hay = sh.getMaxColumns() >= LIC_COL + LIC_TITULOS.length - 1;
  const x = hay ? sh.getRange(2, LIC_COL, n - 1, LIC_TITULOS.length).getValues() : [], men = sh.getRange(2, 8, n - 1, 1).getValues();
  const limpia = v => String(v || '').replace(/^'/, '').trim();
  return men.map((m, i) => {
    const r = x[i] || [];
    const dia = v => licDia_(v instanceof Date ? v : limpia(v));
    return { ve: /^s/i.test(limpia(r[0])), vence: dia(r[1]) || licDelMensaje_(m[0]), foto: limpia(r[2]), nueva: dia(r[3]), avisos: limpia(r[4]) };
  });
}

/** appPostular: '' si la licencia sirve, o el mensaje para el capitán. */
function licErrorInscripcion_(d) {
  const fotos = (Array.isArray(d.licencia) ? d.licencia : [d.licencia]).filter(DOC_OK_);
  if (!fotos.length) return 'Sube la foto de tu licencia. Sin ella no podemos inscribirte.';
  const v = licDia_(d.vence) || licDelMensaje_(d.mensaje);
  if (!v) return 'Escribe hasta qué día está vigente tu licencia.';
  if (v < licHoy_()) return 'Tu licencia venció el ' + licBonita_(v) + '. Renuévala y vuelve a inscribirte.';
  return '';
}

/** guardarExtrasPostulacion_ la llama al llegar la inscripción. fotoOk: salió el correo con la foto. */
function guardarLicencia_(d, fotoOk) {
  const sh = H('postulaciones'), n = sh.getLastRow();
  const desde = Math.max(2, n - 20), filas = sh.getRange(desde, 1, n - desde + 1, 8).getValues();
  let i = filas.length - 1;
  while (i >= 0 && !(dig_(filas[i][5]) === dig_(d.celular) && licEsCapitan_(filas[i][7]))) i--;
  if (i < 0) return;
  licTitulos_(sh);
  const v = licDia_(d.vence) || licDelMensaje_(d.mensaje);
  sh.getRange(desde + i, LIC_COL, 1, 3).setValues([[d.veNombre ? 'Sí' : '', v ? "'" + v : '', fotoOk ? 'Sí' : 'No llegó']]);
}

/** appRevisarPostulacion, al aprobar un capitán: exige foto vista y fecha vigente. Devuelve '' o el error, y guarda la fecha. */
function licAprobar_(sh, fila, mensaje, opt) {
  if (!licEsCapitan_(mensaje)) return '';
  if (opt.licVista !== true) return 'Confirma que viste la foto de la licencia. Si no ves esa casilla, cierra y abre la app.';
  const v = licDia_(opt.vence) || (licenciasPost_()[fila - 2] || {}).vence;
  if (!v) return 'Escribe hasta qué día está vigente la licencia.';
  if (v < licHoy_()) return 'La licencia venció el ' + licBonita_(v) + '. Pídele la nueva antes de aprobar.';
  licTitulos_(sh); licPoner_(sh, fila, 1, v);
  return '';
}

/* ---------- renovación ---------- */
const licMias_ = u => {
  const c = correoDe_(u), L = licenciasPost_();
  return filasPost_().map(postObj_).map((p, i) => Object.assign(p, { lic: L[i] || {} })).filter(p => /aprob/i.test(p.estado) && licEsCapitan_(p.mensaje)
    && ((p.codigo && p.codigo === u.codigo) || (c && norm_(p.correo) === c)));
};

/** El capitán ve hasta cuándo está vigente su licencia y si la nueva está en revisión. */
function appMiLicencia(token) {
  return conSesion_(token, u => {
    const p = licMias_(u).pop();
    return p ? { ok: true, capitan: true, vence: p.lic.vence || '', nueva: p.lic.nueva || '' } : { ok: true, capitan: false };
  });
}

/** El capitán sube su licencia nueva. No reemplaza la fecha hasta que un administrador vea la foto. */
function appRenovarLicencia(token, d) {
  return conSesion_(token, u => {
    d = d || {};
    const p = licMias_(u).pop();
    if (!p) return { ok: false, error: 'No encontramos tu perfil de capitán publicado.' };
    const fotos = [].concat(d.licencia || []).filter(DOC_OK_).slice(0, 2), v = licDia_(d.vence);
    if (!fotos.length) return { ok: false, error: 'Sube la foto de tu licencia nueva.' };
    if (!v) return { ok: false, error: 'Escribe hasta qué día está vigente tu licencia nueva.' };
    if (v < licHoy_()) return { ok: false, error: 'Esa licencia venció el ' + licBonita_(v) + '. Sube la que está vigente.' };
    if (p.lic.vence && v <= p.lic.vence) return { ok: false, error: 'Esa fecha no es posterior a la que ya tenemos (' + licBonita_(p.lic.vence) + '). Revisa la fecha de la licencia nueva.' };
    const cache = CacheService.getScriptCache(), k = 'licren_' + u.codigo, usados = +(cache.get(k) || 0);
    if (usados >= 5) return { ok: false, error: 'Ya la enviaste varias veces hoy. Intenta mañana.' };
    cache.put(k, String(usados + 1), 21600);
    try {
      correoLicenciaCapitan_({ renovacion: true, licencia: fotos, nombre: p.nombre, celular: p.celular, correo: p.correo, ciudad: p.ciudad,
        mensaje: 'Renovación de licencia\nLa anterior vence: ' + (p.lic.vence ? licBonita_(p.lic.vence) : 'sin fecha') + '\nLa nueva vence: ' + licBonita_(v) });
    } catch (err) { console.error(err); return { ok: false, error: 'No pudimos enviar la foto. Intenta de nuevo en un rato.' }; }
    const sh = H('postulaciones'); licTitulos_(sh); licPoner_(sh, p.fila, 3, v);
    CacheService.getScriptCache().remove('prov_extras');
    try { pushAdmins_('Licencia nueva por revisar', 'Un capitán subió su licencia renovada.', '/app/#/solicitudes'); } catch (e) { console.error(e); }
    return { ok: true, nueva: v };
  });
}

/** El administrador aprueba o devuelve la licencia nueva. */
function appLicenciaRevisar(token, fila, aprobar, vence) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden revisar licencias.' };
    const lock = LockService.getScriptLock(); lock.waitLock(15000);
    try {
      fila = Number(fila);
      const l = licenciasPost_()[fila - 2];
      if (!l || !l.nueva) return { ok: false, error: 'Esa licencia ya fue revisada.' };
      const sh = H('postulaciones');
      if (aprobar) {
        const v = licDia_(vence) || l.nueva;
        if (v < licHoy_()) return { ok: false, error: 'Esa licencia venció el ' + licBonita_(v) + '.' };
        licPoner_(sh, fila, 1, v);
      }
      licPoner_(sh, fila, 3, '');
      CacheService.getScriptCache().remove('prov_extras');
      return { ok: true };
    } finally { lock.releaseLock(); }
  });
}

/** Por ID de proveedor, para extrasProveedores_: { vence, nueva, codigo, correo }. */
function licPorProveedor_() {
  const L = licenciasPost_(), o = {};
  filasPost_().map(postObj_).forEach((p, i) => { if (p.idProv && /aprob/i.test(p.estado) && licEsCapitan_(p.mensaje)) o[String(p.idProv)] = { vence: L[i].vence, nueva: L[i].nueva, codigo: String(p.codigo || ''), correo: norm_(p.correo) }; });
  return o;
}
const licPausado_ = l => !!(l && l.vence && l.vence < licHoy_() && licPausaOn_());
/** appDatos: la licencia de quien abre la app, para pedirle la nueva. */
function licDe_(EXP, u) {
  const c = correoDe_(u), l = Object.keys(EXP).map(k => EXP[k].lic).filter(x => x && ((x.codigo && x.codigo === u.codigo) || (c && x.correo === c))).pop();
  return l ? { vence: l.vence, nueva: l.nueva, pausa: licPausado_(l) } : null;
}

/* ---------- avisos al capitán: 30 días antes y el día que vence ---------- */
function licMensaje_(nombre, vence) {
  const dias = licDias_(vence), f = licBonita_(vence), n = String(nombre || '').trim().split(' ')[0] || 'capitán';
  const cuando = dias > 1 ? 'vence en ' + dias + ' días' : dias === 1 ? 'vence mañana' : dias === 0 ? 'vence hoy' : 'venció el ' + f;
  const luego = licPausaOn_() ? 'Si se vence sin renovar, tu perfil sigue en el Directorio pero nadie verá tu contacto hasta que aprobemos la nueva.' : 'Así tu perfil de capitán sigue al día en el Directorio.';
  const asunto = 'Capitán, tu licencia ' + cuando, titulo = 'Tu licencia ' + cuando;
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p1 = 'La licencia que tenemos de ti ' + (dias < 0 ? 'venció' : 'está vigente hasta') + ' el ' + f + '. Cuando tengas la nueva, súbela desde la app con una foto. Toma un minuto.';
  const texto = '¡Buena mar, ' + n + '!\n\n' + p1 + '\n\n' + luego + '\n\nSubir mi licencia nueva: ' + LIC_URL + '\n\nEl equipo de Water App by Water Pro';
  const html = '<div style="background:#2e2e2e;padding:24px 12px;font-family:Arial,Helvetica,sans-serif"><div style="max-width:560px;margin:0 auto;background:#3a3a3a;border-radius:18px;padding:24px;color:#ebe3d8">' +
    '<p style="margin:0;color:#bde682;font-weight:bold;letter-spacing:1px;font-size:12px">WATER APP BY WATER PRO</p>' +
    '<h1 style="margin:8px 0 0;font-size:24px;color:#ffffff">' + e(titulo) + '</h1>' +
    '<p style="font-size:16px;line-height:1.5">¡Buena mar, ' + e(n) + '! ' + e(p1) + '</p><p style="font-size:16px;line-height:1.5">' + e(luego) + '</p>' +
    '<p style="margin:22px 0 0"><a href="' + LIC_URL + '" style="display:inline-block;background:#22b5e3;color:#10303d;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Subir mi licencia nueva</a></p>' +
    '<p style="margin:22px 0 0;font-size:12px;color:#c9c0b4">Recibes este correo porque tienes un perfil de capitán en Water App.</p></div></div>';
  return { asunto: asunto, titulo: titulo, texto: texto, html: html, push: 'Toca aquí para subir la foto de tu licencia nueva.' };
}

/** Activador diario. Avisa una sola vez por cada fecha y momento. */
function revisarLicencias() {
  if (!licProp_('LICENCIA_AVISOS')) return console.log('Avisos de licencia apagados: falta el OK de Paolo (propiedad LICENCIA_AVISOS = Sí).');
  const sh = H('postulaciones'), L = licenciasPost_(), hechos = [];
  filasPost_().map(postObj_).forEach((p, i) => {
    const l = L[i];
    if (!/aprob/i.test(p.estado) || !licEsCapitan_(p.mensaje) || !l.vence || l.nueva) return;
    const dias = licDias_(l.vence), tipo = dias <= 0 ? '0' : dias <= 30 ? '30' : '';
    if (!tipo || l.avisos.indexOf(l.vence + ':' + tipo) >= 0) return;
    const m = licMensaje_(p.nombre, l.vence);
    let ok = false;
    try { if (correoOk_(String(p.correo || ''))) ok = enviarCorreoProv_(String(p.correo), m.asunto, m.texto, m.html); } catch (e) { console.error(e); }
    try { if (p.codigo) { const r = enviarAviso_({ codigo: p.codigo, nombre: 'Licencias' }, m.titulo, m.push, '/app/#/licencia', false, p.codigo); ok = ok || !!(r && r.ok && r.enviados); } } catch (e) { console.error(e); }
    if (!ok) return;   // se intenta de nuevo mañana
    licTitulos_(sh); licPoner_(sh, p.fila, 4, (l.avisos + ' ' + l.vence + ':' + tipo).trim());
    hechos.push(p.nombre + ' (' + licBonita_(l.vence) + ')');
  });
  if (hechos.length) console.log('Avisados: ' + hechos.join(', '));
}

/** Prueba: los dos correos, solo a Paolo. No le escribe a ningún capitán. */
function probarAvisoLicencia() { soloEditor_();
  [30, 0].forEach(d => {
    const v = Utilities.formatDate(new Date(Date.parse(licHoy_() + 'T12:00:00Z') + d * 864e5), ZONA, 'yyyy-MM-dd'), m = licMensaje_('Paolo', v);
    enviarCorreoProv_(ADMIN_CORREO, '[Prueba] ' + m.asunto, m.texto, m.html);
  });
}

/** Ejecutar UNA vez desde el editor, con el OK de Paolo a la prueba: prende los avisos (9 a. m.). */
function prenderAvisosLicencia() { soloEditor_();
  PropertiesService.getScriptProperties().setProperty('LICENCIA_AVISOS', 'Sí');
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'revisarLicencias').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('revisarLicencias').timeBased().everyDays(1).atHour(9).inTimezone(ZONA).create();
}
