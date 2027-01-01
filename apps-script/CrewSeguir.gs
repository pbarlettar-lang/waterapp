/**
 * Water App – Crew: seguir gente.
 *
 * - Todos los afiliados que ya estaban el día que salió arrancan siguiéndose ("todos los que estamos aquí somos amigos", Paolo, 29 de diciembre
 *   de 2026). Cuenta apenas los dos entran a Crew. No se guarda una fila por
 *   cada pareja: la lista de ese día va en la pestaña "Crew amigos" y en "Crew seguidores" solo lo que cada quien cambia después.
 * - Los nuevos escogen a quién seguir. Seguir no pide permiso; bloquear corta todo (crewOcultos_).
 * - Nunca salen el código, el celular, el correo ni el nombre real de quien usa apodo. La cuenta del revisor de las tiendas no sale.
 *
 * Propiedad CREW_SEGUIR: "Admin" = solo administradores (prueba), "Sí" = todos, vacío = apagado. La pone prenderSeguirCrew().
 * API (lista "permitidas" de WhatsApp.gs): appCrewSeguir, appCrewSeguidores. Usa crewDentro_ de CrewBuscar.gs.
 */
const CREWSG_COLS = ['Código', 'Sigue a', 'Estado (Sí/No)', 'Milisegundos'], CREWSG_DIA = 100;
const crewSegH_ = () => hoja_('Crew seguidores', CREWSG_COLS);
const crewAmigosH_ = () => hoja_('Crew amigos', ['Código', 'Fecha']);
const crewModo_ = (k, u) => { const m = String(PropertiesService.getScriptProperties().getProperty(k) || '').trim(); return /^admin/i.test(m) ? esAdmin_(u) : si_(m); };
const crewSegPara_ = u => crewModo_('CREW_SEGUIR', u);
/** Devuelve sigue(a, b): ¿a sigue a b? Mientras se prueba (nadie en "Crew amigos"), todos los que están en Crew son amigos. */
function crewSigue_(dentro) {
  const m = {}, am = {}; crewF_(crewSegH_()).forEach(r => { m[r[0] + '|' + r[1]] = r[2] === 'Sí'; });
  const A = crewF_(crewAmigosH_()); if (A.length) A.forEach(r => { am[String(r[0])] = 1; }); else Object.keys(dentro || crewDentro_()).forEach(c => { am[c] = 1; });
  return (a, b) => { const k = a + '|' + b; return a !== b && (k in m ? m[k] : !!(am[a] && am[b])); };
}
/** De CU-… a código. */
function crewCodDe_(cu, dentro) { const m = {}; return Object.keys(dentro || crewDentro_()).find(c => crewPidDe_(m, c) === String(cu)) || ''; }
/** Todo lo que hace falta para decidir entre dos personas, leído una sola vez. */
function crewRel_(yo) { const dentro = crewDentro_(); return { dentro: dentro, sigue: crewSigue_(dentro), oc: crewOcultos_(crewF_(crewH_('b')), String(yo)) }; }
const crewCara_ = (R, P, c) => ({ u: crewPid_(c), q: (P[c] && P[c].apodo) || nombreCorto_(R.dentro[c]), av: (P[c] && P[c].av) || '' });

/** Para el perfil en appCrew: cuántos lo siguen (de los que yo puedo ver), si lo sigo y si me sigue. */
function crewSegPerfil_(yo, cod) {
  const R = crewRel_(yo), l = Object.keys(R.dentro).filter(c => !R.oc[c] && R.sigue(c, cod));
  return { seg: l.length, sdos: Object.keys(R.dentro).filter(c => !R.oc[c] && R.sigue(cod, c)).length, sigo: R.sigue(yo, cod), mesigue: R.sigue(cod, yo), esta: !!R.dentro[cod] };
}
/** si: true sigue, false deja de seguir. */
function appCrewSeguir(token, cu, si, acepta) {
  return conSesion_(token, u => {
    if (crewCerrada_() || !crewSegPara_(u)) return CREW_ERR.cer;
    const yo = String(u.codigo), R = crewRel_(yo), otro = crewCodDe_(cu, R.dentro); if (crewSuspendido_(yo)) return CREW_ERR.sus;
    if (!otro || otro === yo || R.oc[otro]) return { ok: false, falta: true, error: 'No encontramos a esa persona en Crew.' };
    if (si === true && !crewAceptar_(u, acepta)) return { ok: false, reglas: true, error: 'Acepta las reglas de Crew para seguir gente.' };
    const r = crewLock_(() => {
      const sh = crewSegH_(), F = crewF_(sh), i = F.findIndex(x => String(x[0]) === yo && String(x[1]) === otro), est = si === true ? 'Sí' : 'No'; if (R.sigue(yo, otro) === (si === true)) return '';
      if (si === true && F.filter(x => String(x[0]) === yo && x[2] === 'Sí' && Date.now() - Number(x[3]) < 864e5).length >= CREWSG_DIA) return 'Ya seguiste a muchas personas hoy. Sigue mañana.';
      if (i >= 0) sh.getRange(i + 2, 3, 1, 2).setValues([[est, Date.now()]]); else sh.appendRow([yo, otro, est, Date.now()]); return '';
    });
    return r ? { ok: false, error: r } : Object.assign({ ok: true }, crewSegPerfil_(yo, otro));
  });
}
/** Quién sigue a esta persona y a quién sigue. */
function appCrewSeguidores(token, cu) {
  return conSesion_(token, u => {
    if (crewCerrada_() || !crewSegPara_(u)) return CREW_ERR.cer;
    const yo = String(u.codigo), R = crewRel_(yo), P = crewPerfiles_(), cod = crewCodDe_(cu, R.dentro); if (!cod || R.oc[cod]) return { ok: false, falta: true, error: 'No encontramos a esa persona en Crew.' };
    const l = f => Object.keys(R.dentro).filter(c => !R.oc[c] && f(c)).map(c => crewCara_(R, P, c)).filter(x => x.q).sort((a, b) => a.q.localeCompare(b.q)).slice(0, 500);
    return { ok: true, seguidores: l(c => R.sigue(c, cod)), siguiendo: l(c => R.sigue(cod, c)) };
  });
}
/** Para la pantalla de Actividad (Juego.gs): solo quienes empezaron a seguir después, no los amigos del primer día. [{ c: a quién, de: quién, f }] */
const crewSeguidoresNuevos_ = () => crewF_(crewSegH_()).filter(r => r[2] === 'Sí').map(r => ({ c: String(r[1]), de: String(r[0]), f: Number(r[3]) || 0 }));

/** Ejecutar UNA vez desde el editor, con el visto bueno de Paolo: guarda quiénes son amigos desde el primer día y prende seguir para todos. */
function prenderSeguirCrew() { soloEditor_();
  const n = crewLock_(() => { const sh = crewAmigosH_(); if (sh.getLastRow() > 1) return sh.getLastRow() - 1; const F = filas_(), rev = crewRevisor_(F), l = F.map(f => String(f[2])).filter(c => c && c !== rev); if (l.length) sh.getRange(2, 1, l.length, 2).setValues(l.map(c => [c, hoy_()])); return l.length; });
  PropertiesService.getScriptProperties().setProperty('CREW_SEGUIR', 'Sí'); console.log('Listo: ' + n + ' personas arrancan siguiéndose.');
}
