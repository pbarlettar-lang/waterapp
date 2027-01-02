/**
 * Cursos y estrellas de Water App (pantalla "Aprende"). Archivo "Cursos" del proyecto de Apps Script.
 * Pestaña "Cursos" (se crea sola): una fila por persona y curso, con su mejor resultado.
 * La persona decide si sale en el top; mientras no lo active, su nombre no se le entrega a nadie.
 *
 * Funciones de la API (agregarlas a "permitidas" de api_() en WhatsApp.gs):
 *   appCursos, appExamen, appCursosVisible
 */
const CURSOS_IDS = ['seguro', 'paso', 'coral', 'nudos', 'agua'];   // los mismos id de app/cursos.js
const CURSOS_N = 5;              // preguntas por examen
const cursosHoja_ = () => hoja_('Cursos', ['Fecha', 'Código', 'Nombre', 'Curso', 'Aciertos', 'Estrellas', 'Sale en el top (Sí/No)']);
const cursosFilas_ = sh => { const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, 7).getValues(); };
const cursosTope_ = codigo => 'cursos_top_' + codigo;

/** Códigos y correos de los capitanes aprobados → nombre público de capitán. */
function capitanesAprobados_() {
  const out = {};
  filasPost_().map(postObj_).forEach(p => {
    if (!/aprob/i.test(p.estado) || !p.idProv || !/^Licencia:/m.test(String(p.mensaje))) return;
    const n = String(p.empresa || p.nombre);
    if (p.codigo) out[p.codigo] = n;
    if (norm_(p.correo)) out[norm_(p.correo)] = n;
  });
  return out;
}

/** Los 200 primeros, solo quienes lo activaron: [{ cod, nombre, estrellas, cap }]. El código nunca sale de aquí. También lo usa Base.gs. */
function cursosTop_(filas) {
  const sum = {};
  filas.forEach(r => {
    if (!si_(r[6])) return;
    const cod = String(r[1]), s = sum[cod] = sum[cod] || { n: 0, f: '' };
    s.n += Number(r[5]) || 0;
    const f = fmtF_(r[0]); if (f > s.f) s.f = f;   // cuándo llegó a ese puntaje: desempata quien llegó antes
  });
  const caps = capitanesAprobados_();
  return filas_().filter(a => sum[a[2]] && sum[a[2]].n > 0).map(a => {
    const cap = caps[a[2]] || caps[norm_(a[6])], ape = String(a[4] || '').trim();
    return { cod: String(a[2]), nombre: cap || (String(a[3]).trim().split(' ')[0] + (ape ? ' ' + ape[0].toUpperCase() + '.' : '')), estrellas: sum[a[2]].n, cap: !!cap, f: sum[a[2]].f };
  }).sort((x, y) => y.estrellas - x.estrellas || (x.f < y.f ? -1 : x.f > y.f ? 1 : 0)).slice(0, 200);
}

/** Mis resultados, si salgo en el top, y el top (solo quienes lo activaron). */
function appCursos(token) {
  return conSesion_(token, u => {
    const filas = cursosFilas_(cursosHoja_()), mios = {}, visible = PropertiesService.getScriptProperties().getProperty(cursosTope_(u.codigo)) === 'Sí';
    filas.forEach(r => { if (String(r[1]) === u.codigo) mios[String(r[3])] = Number(r[4]) || 0; });
    return { ok: true, mios: mios, visible: visible, top: cursosTop_(filas).map(x => ({ nombre: x.nombre, estrellas: x.estrellas, cap: x.cap, yo: x.cod === u.codigo })) };
  });
}

/** Guarda un examen; solo cambia la hoja si mejora lo anterior. Las estrellas las calcula el servidor. */
function appExamen(token, curso, aciertos) {
  return conSesion_(token, u => {
    const n = Math.floor(Number(aciertos));
    if (CURSOS_IDS.indexOf(String(curso)) < 0 || !(n >= 0 && n <= CURSOS_N)) return { ok: false, error: 'Examen no válido.' };
    const est = Math.max(0, n - 2), lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sh = cursosHoja_(), filas = cursosFilas_(sh), i = filas.findIndex(r => String(r[1]) === u.codigo && String(r[3]) === curso);
      if (i >= 0 && Number(filas[i][4]) >= n) return { ok: true, estrellas: Number(filas[i][5]) };
      const vis = PropertiesService.getScriptProperties().getProperty(cursosTope_(u.codigo)) === 'Sí' ? 'Sí' : 'No';
      const fila = [hoy_(), u.codigo, limpio_(u.nombre, 120), curso, n, est, vis];
      if (i >= 0) sh.getRange(i + 2, 1, 1, 7).setValues([fila]); else sh.appendRow(fila);
    } finally { lock.releaseLock(); }
    return { ok: true, estrellas: est };
  });
}

/** La persona decide si su nombre sale en el top. */
function appCursosVisible(token, visible) {
  return conSesion_(token, u => {
    const v = visible === true ? 'Sí' : 'No', lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      PropertiesService.getScriptProperties().setProperty(cursosTope_(u.codigo), v);
      const sh = cursosHoja_();
      cursosFilas_(sh).forEach((r, i) => { if (String(r[1]) === u.codigo) sh.getRange(i + 2, 7).setValue(v); });
    } finally { lock.releaseLock(); }
    return { ok: true, visible: v === 'Sí' };
  });
}
