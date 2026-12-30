/**
 * Water App – "My boats": los botes de cada afiliado.
 *
 * Pestaña "Botes": una fila por bote (antes era una por persona). La fila vieja no tiene ID y vale como 'B0'.
 * Al quitar un bote la fila no se borra: queda la fecha en "Quitado" y así no se pierde el historial de la bitácora.
 * Las columnas nuevas se agregan solas la primera vez que alguien guarda.
 *
 * API (lista "permitidas" de WhatsApp.gs): appBote, appBoteQuitar.
 * La usan appDatos y appBitacora (WhatsApp.gs), appViajeIniciar (Viaje.gs) y appProbarSOS (ContactosSOS.gs).
 */
const BOTES_MAX = 10;
const boteId_ = r => String(r[11] || 'B0');
const botePos_ = (v, max) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return n > 0 && n <= max ? Math.round(n * 10) / 10 : ''; };

/** Hoja con los encabezados completos: si es de antes, agrega los que falten al final. */
function hojaAlDia_(k) {
  const sh = H(k), n = sh.getLastColumn(), c = T[k];
  if (n < c.length) sh.getRange(1, n + 1, 1, c.length - n).setValues([c.slice(n)]);
  return sh;
}
/** Todas las filas de una persona, también las quitadas: [{ fila, r }]. */
const botesFilas_ = codigo => filasDe_('botes').map((r, i) => ({ fila: i + 2, r: r })).filter(x => String(x.r[0]) === String(codigo));
/** Las horas de cada motor y a cuántas le toca el próximo mantenimiento: [{ h, p }]; p = null si no lo han dicho. Los botes de antes tienen un solo número en las columnas viejas. */
function boteMot_(r) {
  try { const l = JSON.parse(puntoLee_(r[17]) || 'null'); if (Array.isArray(l) && l.length) return l; } catch (e) {}
  const h = Number(r[5]) || 0; return h ? [{ h: h, p: (Number(r[7]) || 0) + (Number(r[6]) || 100) }] : [];
}
/** Los números de antes (horas, cada cuánto, último cambio), sacados del motor al que le falta menos: los usan Inicio y las apps sin actualizar. */
function boteHoras_(r) {
  const cada = Number(r[6]) || 100, m = boteMot_(r), c = m.filter(x => x.p != null).sort((a, b) => a.p - a.h - (b.p - b.h))[0] || m.filter(x => x.h).map(x => ({ h: x.h, p: x.h + cada }))[0];
  return { horas: c ? c.h : 0, intervalo: cada, ultimoAceite: c ? Math.round((c.p - cada) * 10) / 10 : 0, mot: m };
}
/** Guarda los motores y deja al día las columnas viejas, que lee el equipo en la hoja. */
function boteMotGuarda_(fila, r, mot, cada) {
  const sh = hojaAlDia_('botes'), n = r.slice(); n[6] = cada || Number(r[6]) || 100; n[17] = JSON.stringify(mot); const v = boteHoras_(n);
  sh.getRange(fila, 6, 1, 3).setValues([[v.horas, v.intervalo, v.ultimoAceite]]); sh.getRange(fila, 18).setValue("'" + n[17]);
}
/** El contacto que se guardaba con el bote: vale aunque ese bote ya no esté. */
const boteContacto_ = F => { const x = F.find(y => String(y.r[9]).replace(/\D/g, '')); return x ? { contacto: x.r[8], contactoCel: String(x.r[9]) } : { contacto: '', contactoCel: '' }; };

function botesDe_(codigo, filas) {
  const F = filas || botesFilas_(codigo), c = boteContacto_(F);
  return F.filter(x => !x.r[16]).map(x => { const b = x.r, hm = boteHoras_(b); return { id: boteId_(b), nombre: String(b[1]), tipo: String(b[2]), eslora: String(b[3]), motores: String(b[4]), horas: hm.horas, intervalo: hm.intervalo, ultimoAceite: hm.ultimoAceite, mot: hm.mot, motOk: !!String(b[17] || ''),
    vel: Number(b[12]) || 0, gasto: Number(b[13]) || 0, tanque: Number(b[14]) || 0, matricula: String(b[15] || ''), contacto: c.contacto, contactoCel: c.contactoCel }; });
}
/** Un bote de la persona. Sin id (app de antes) es el primero; con id vacío la persona dijo que sigue sin bote. */
function boteDe_(codigo, id) { const l = botesDe_(codigo); return id == null ? l[0] || null : l.find(b => b.id === String(id)) || null; }

/** Crea (d.nuevo) o corrige un bote. Lo que no venga en d queda como estaba. */
function appBote(token, d) {
  return conSesion_(token, u => {
    d = d || {};
    return viajeConLock_(() => {
      const sh = hojaAlDia_('botes'), F = botesFilas_(u.codigo), act = F.filter(x => !x.r[16]);
      const x = d.nuevo ? null : d.id ? act.find(y => boteId_(y.r) === String(d.id)) : act[0];
      if (d.id && !d.nuevo && !x) return { ok: false, error: 'Ese bote ya no está en tu lista.' };
      if (!x && act.length >= BOTES_MAX) return { ok: false, error: 'Puedes tener hasta ' + BOTES_MAX + ' botes. Quita uno para agregar otro.' };
      const r = x ? x.r : [], id = x ? boteId_(x.r) : F.length ? 'B' + Utilities.getUuid().slice(0, 8) : 'B0';
      const v = (k, i, f) => k in d ? f(d[k]) : r[i] == null ? '' : r[i], t = m => s => limpio_(String(s == null ? '' : s).trim(), m), n = def => s => Math.max(0, Number(s) || 0) || def;
      const nombre = v('nombre', 1, t(60)); if (!nombre) return { ok: false, error: 'Escribe el nombre del bote.' };
      const cel = v('contactoCel', 9, s => String(s || '').slice(0, 20)), mat = v('matricula', 15, t(30));
      const fila = [u.codigo, nombre, v('tipo', 2, t(40)), v('eslora', 3, t(20)), v('motores', 4, t(80)), v('horas', 5, n(0)) || 0, v('intervalo', 6, n(100)) || 100, v('ultimoAceite', 7, n(0)) || 0,
        v('contacto', 8, t(60)), "'" + cel, hoy_(), id, v('vel', 12, s => botePos_(s, 80)), v('gasto', 13, s => botePos_(s, 2000)), v('tanque', 14, s => botePos_(s, 100000)), mat ? "'" + mat : '', ''];
      if (x) sh.getRange(x.fila, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
      SpreadsheetApp.flush();
      return { ok: true, id: id, botes: botesDe_(u.codigo) };
    });
  });
}

function appBoteQuitar(token, id) {
  return conSesion_(token, u => viajeConLock_(() => {
    const sh = hojaAlDia_('botes'), x = botesFilas_(u.codigo).find(y => !y.r[16] && boteId_(y.r) === String(id));
    if (x) { sh.getRange(x.fila, 17).setValue(hoy_()); SpreadsheetApp.flush(); }
    return { ok: true, botes: botesDe_(u.codigo) };
  }));
}
