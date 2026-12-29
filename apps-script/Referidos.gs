/**
 * Referidos de capitanes: quién trajo a cada capitán.
 * Archivo "Referidos" del proyecto de Apps Script de Water App.
 *
 * Cada afiliado comparte www.waterpro.com.co/capitan/?ref=SU-CÓDIGO. Al inscribirse el capitán, la hoja
 * Postulaciones guarda en P el código de quien lo refirió y en Q su nombre. La fecha de inscripción es la
 * columna A y la de aprobación la L, así que se puede pagar el incentivo por cualquiera de los dos momentos.
 *
 * Orden para saber quién lo trajo: 1) el enlace con código (o el código/nombre que escribió el capitán),
 * 2) quien lo invitó cuando creó su cuenta (Afiliados, columna N).
 * Si escribió un nombre que no coincide con un solo afiliado, queda el texto en Q y P vacía: el
 * administrador escribe el código en P a mano.
 */
const REF_COL = 16;   // P: código · Q: nombre
const REF_TITULOS = ['Referido por (código)', 'Referido por (nombre)'];
const sinTilde_ = s => norm_(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
const nomAf_ = r => (String(r[3]).trim() + ' ' + String(r[4]).trim()).trim();

/** Resuelve un código o nombre a { codigo, nombre }. excluye: código del propio capitán (nadie se refiere a sí mismo). */
function resolverReferido_(texto, excluye, todas) {
  const t = String(texto || '').trim().slice(0, 80);
  if (!t) return null;
  const m = t.toUpperCase().match(/WA-[A-Z0-9]{3,6}/);
  let af = m ? todas.filter(r => r[2] === m[0]) : [];
  if (!m) {
    const partes = sinTilde_(t).split(' ');
    if (partes.length > 1) af = todas.filter(r => { const n = sinTilde_(nomAf_(r)).split(' '); return partes.every(p => n.indexOf(p) >= 0); });
  }
  if (af.length === 1) return af[0][2] === excluye ? null : { codigo: af[0][2], nombre: nomAf_(af[0]) };
  return { codigo: '', nombre: t };
}

/** guardarExtrasPostulacion_ (Proveedores.gs) la llama al llegar la inscripción de un capitán. */
function guardarReferidoCapitan_(d) {
  const sh = H('postulaciones'), n = sh.getLastRow();
  if (n < 2) return;
  // la fila más reciente con su celular (no solo la última: dos personas pueden enviar a la vez)
  const desde = Math.max(2, n - 20), filas = sh.getRange(desde, 1, n - desde + 1, 10).getValues();
  let i = filas.length - 1;
  while (i >= 0 && !(dig_(filas[i][5]) === dig_(d.celular) && /^capit/i.test(filas[i][3]))) i--;
  if (i < 0) return;
  const todas = filas_(), cod = String(filas[i][9] || '');
  const yo = todas.find(r => cod && r[2] === cod);
  let ref = resolverReferido_(d.ref, cod, todas);
  if ((!ref || !ref.codigo) && yo && yo[13]) ref = resolverReferido_(yo[13], cod, todas) || ref;
  if (!ref) return;
  titulosReferidos_(sh);
  sh.getRange(desde + i, REF_COL, 1, 2).setValues([[ref.codigo, limpio_(ref.nombre, 80)]]);
}

function titulosReferidos_(sh) {
  if (sh.getMaxColumns() < REF_COL + 1) sh.insertColumnsAfter(sh.getMaxColumns(), REF_COL + 1 - sh.getMaxColumns());
  if (sh.getRange(1, REF_COL).getValue() !== REF_TITULOS[0]) sh.getRange(1, REF_COL, 1, 2).setValues([REF_TITULOS]).setFontWeight('bold');
}

/** Por cada fila de Postulaciones: { codigo, nombre } de quien refirió, o null. */
function referidosPost_() {
  const sh = H('postulaciones'), n = sh.getLastRow();
  if (n < 2) return [];
  if (sh.getMaxColumns() < REF_COL + 1) return Array(n - 1).fill(null);
  return sh.getRange(2, REF_COL, n - 1, 2).getValues().map(r => {
    const c = String(r[0] || '').trim().toUpperCase(), nom = String(r[1] || '').trim();
    return c || nom ? { codigo: c, nombre: nom } : null;
  });
}

/** Un renglón por capitán: { claves (código, correo y celular), nombre, ciudad, f, aprobado, estado, ref }. La usan este archivo y Juego.gs. */
function capitanesReferidos_() {
  const refs = referidosPost_(), caps = [];
  filasPost_().map(postObj_).forEach((p, i) => {
    if (!p.nombre || !/^Licencia:/m.test(String(p.mensaje))) return;   // solo el formulario de capitanes, no empresas
    const claves = [p.codigo, norm_(p.correo), dig_(p.celular)].filter(String);
    let c = caps.find(x => x.claves.some(k => claves.indexOf(k) >= 0));
    if (!c) { c = { claves: [], nombre: p.nombre, ciudad: p.ciudad, f: p.f, aprobado: '', estado: p.estado, ref: null }; caps.push(c); }
    c.claves = c.claves.concat(claves);
    if (!c.ref && refs[i]) c.ref = refs[i];
    if (/aprob/i.test(p.estado)) { if (!c.aprobado) c.aprobado = p.fRev || p.f; c.estado = 'Aprobado'; }
    else if (!c.aprobado) c.estado = p.estado;
  });
  return caps;
}

/**
 * Para todos: cuántos capitanes trajo la persona. Para administradores: además la lista por persona.
 * Un capitán que envió el formulario varias veces cuenta una sola vez, para quien lo trajo primero.
 */
function appReferidosCapitanes(token) {
  return conSesion_(token, u => {
    const caps = capitanesReferidos_();
    const mios = caps.filter(c => c.ref && c.ref.codigo && c.ref.codigo === u.codigo);
    const out = { ok: true, inscritos: mios.length, aprobados: mios.filter(c => c.aprobado).length };
    if (esAdmin_(u)) {
      const nombres = {}; filas_().forEach(r => { nombres[r[2]] = nomAf_(r); });
      const g = {};
      caps.filter(c => c.ref).forEach(c => {
        const k = c.ref.codigo || '?' + sinTilde_(c.ref.nombre);
        g[k] = g[k] || { codigo: c.ref.codigo, nombre: nombres[c.ref.codigo] || c.ref.nombre, capitanes: [] };
        g[k].capitanes.push({ nombre: c.nombre, ciudad: c.ciudad, f: c.f, aprobado: c.aprobado, estado: c.estado });
      });
      out.lista = Object.keys(g).map(k => g[k]).sort((a, b) => b.capitanes.length - a.capitanes.length);
      out.sinReferido = caps.filter(c => !c.ref).length;
    }
    return out;
  });
}
