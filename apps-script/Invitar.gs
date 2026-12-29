/**
 * Water App – Invitaciones por enlace, para mandar por WhatsApp (o por donde la persona quiera).
 *
 * Cada enlace es personal, sirve para UNA persona y vence a los 7 días. Quien lo recibe lo abre, entra (o se afilia gratis) y acepta:
 *   gente – los dos quedan en "Mi gente" (Gente.gs)
 *   sos   – queda como contacto de emergencia de quien lo invitó (ContactosSOS.gs), con el celular y el correo de su afiliación
 * Antes de aceptar solo ve el nombre de quien lo invita. Los contactos del teléfono nunca llegan aquí: la app solo usa el que la persona escoge.
 *
 * API (lista "permitidas" de WhatsApp.gs): appInvitarEnlace, appInvitacion, appInvitacionAceptar.
 */
const INVITA_COLS = ['Clave', 'De', 'Tipo', 'Vence (ms)', 'Fecha', 'Aceptó'];
const INVITA_DIAS = 7;
const invitaHoja_ = () => hoja_('Invitaciones', INVITA_COLS);
const invitaFilas_ = () => filasHoja_(invitaHoja_(), INVITA_COLS.length);

function appInvitarEnlace(token, tipo) {
  return conSesion_(token, u => {
    tipo = tipo === 'sos' ? 'sos' : 'gente';
    if (tipo === 'sos' && contactosSOS_(u.codigo).length >= MAX_CONTACTOS) return { ok: false, error: 'Puedes registrar hasta ' + MAX_CONTACTOS + ' contactos.' };
    const cache = CacheService.getScriptCache(), k = 'invita_' + u.codigo, n = Number(cache.get(k) || 0);
    if (n >= 20) return { ok: false, error: 'Ya invitaste a muchas personas hoy. Intenta mañana.' };
    cache.put(k, String(n + 1), 21600);
    const clave = Utilities.getUuid().replace(/-/g, '');
    invitaHoja_().appendRow(['i' + clave, u.codigo, tipo, Date.now() + INVITA_DIAS * 864e5, hoy_(), '']);
    return { ok: true, clave: 'i' + clave };
  });
}

/** La invitación si todavía sirve: { i, r } o null. */
function invitaVigente_(clave) {
  if (!/^i[0-9a-f]{32}$/.test(String(clave))) return null;
  const f = invitaFilas_(), i = f.findIndex(r => String(r[0]) === String(clave));
  return i >= 0 && !f[i][5] && Number(f[i][3]) > Date.now() ? { i: i, r: f[i] } : null;
}
const INVITA_MAL = { ok: false, vencida: true, error: 'Esta invitación ya se usó o venció. Pide que te manden otra.' };

function appInvitacion(token, clave) {
  return conSesion_(token, u => {
    const v = invitaVigente_(clave); if (!v) return INVITA_MAL;
    if (String(v.r[1]) === String(u.codigo)) return { ok: true, mia: true, tipo: String(v.r[2]) };
    const de = nombreCompleto_({ codigo: v.r[1], nombre: '' }); if (!de) return INVITA_MAL;
    return { ok: true, de: de, tipo: String(v.r[2]) };
  });
}

function appInvitacionAceptar(token, clave) {
  return conSesion_(token, u => {
    let v = null, err = '';
    viajeConLock_(() => {
      v = invitaVigente_(clave); if (!v || String(v.r[1]) === String(u.codigo)) { v = null; return; }
      const de = String(v.r[1]), yo = String(u.codigo);
      if (v.r[2] === 'sos') {
        const f = filas_().find(x => String(x[2]) === yo), correo = norm_(f[6]), cel = String(f[5]).replace(/\D/g, ''), mias = contactosSOS_(de);
        if (!mias.some(c => (c.correo && c.correo === correo) || dig_(c.cel) === dig_(cel))) {
          if (mias.length >= MAX_CONTACTOS) { err = 'Ya tiene ' + MAX_CONTACTOS + ' contactos. Pídele que quite a alguien primero.'; return; }
          const g = contactosFilas_(), i = g.findIndex(r => String(r[0]) === de && String(r[8]) === yo);   // ya la había invitado por la lista
          if (i >= 0) { contactosHoja_().getRange(i + 2, 6, 1, 2).setValues([['Sí, en la app', hoy_()]]); contactosHoja_().getRange(i + 2, 10).setValue('aceptado'); }
          else contactosHoja_().appendRow([de, limpio_(nombreFila_(f), 60), '', '', '', 'Sí, en la app', hoy_(), 'C' + Utilities.getUuid().replace(/-/g, '').slice(0, 14), yo, 'aceptado']);
        }
      } else {
        const sh = genteHoja_(), g = genteFilas_(), i = g.findIndex(r => (String(r[1]) === de && String(r[2]) === yo) || (String(r[1]) === yo && String(r[2]) === de));
        if (i >= 0) sh.getRange(i + 2, 5, 1, 2).setValues([['aceptado', hoy_()]]);
        else sh.appendRow(['G' + Utilities.getUuid().replace(/-/g, '').slice(0, 14), de, yo, 'Enlace', 'aceptado', hoy_()]);
      }
      invitaHoja_().getRange(v.i + 2, 6).setValue(yo + ' · ' + hoy_());
      SpreadsheetApp.flush();
    });
    if (err) return { ok: false, error: err };
    if (!v) return INVITA_MAL;
    const sos = v.r[2] === 'sos';
    try { enviarAviso_({ codigo: v.r[1], nombre: 'Invitaciones' }, nombreCompleto_(u) + ' aceptó', sos ? 'Ya es tu contacto de emergencia.' : 'Ya está en tu gente. La puedes elegir cuando zarpes.', sos ? '/app/#/contactos' : '/app/#/gente', false, String(v.r[1])); } catch (e) { console.error(e); }
    return Object.assign({ ok: true, tipo: String(v.r[2]) }, sos ? {} : { gente: genteDe_(u.codigo) });
  });
}
