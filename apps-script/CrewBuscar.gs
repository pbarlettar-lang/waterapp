/**
 * Water App – Crew: buscar personas por nombre o apodo para ver su perfil.
 *
 * Salen todos los que están en Crew (aceptaron las reglas), aunque no hayan publicado. No salen las personas bloqueadas en cualquiera de los
 * dos sentidos, las suspendidas ni la cuenta del revisor de las tiendas. Quien usa apodo sale solo con el apodo: su nombre real no se envía.
 * API (lista "permitidas" de WhatsApp.gs): appCrewPersonas.
 */
/** Código de la cuenta de los revisores de las tiendas ('' si no hay). */
const crewRevisor_ = F => { const c = norm_(PropertiesService.getScriptProperties().getProperty('REVISOR_CORREO') || ''), f = c && (F || filas_()).find(r => norm_(r[6]) === c); return f ? String(f[2]) : ''; };
/** Quiénes están hoy en Crew: aceptaron las reglas, su cuenta existe y no están suspendidos. código → fila de afiliado */
function crewDentro_() {
  const F = filas_(), ac = {}, o = {}, rev = crewRevisor_(F); crewF_(crewH_('a')).forEach(r => { ac[String(r[0])] = 1; }); crewF_(crewH_('b')).forEach(r => { if (r[0] === '*') delete ac[String(r[1])]; });
  F.forEach(f => { const c = String(f[2]); if (ac[c] && c !== rev) o[c] = f; }); return o;
}
/** Entrar a Crew por primera vez: acepta las reglas. */
function appCrewEntrar(token, acepta) { return conSesion_(token, u => crewCerrada_() ? CREW_ERR.cer : crewAceptar_(u, acepta) ? { ok: true } : { ok: false, reglas: true, error: 'Acepta las reglas para entrar.' }); }
/** Las personas de Crew. La app filtra lo que se escribe. */
function appCrewPersonas(token) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return CREW_ERR.cer;
    const yo = String(u.codigo), D = crewDentro_(), oc = crewOcultos_(crewF_(crewH_('b')), yo), P = crewPerfiles_(), caps = capitanesAprobados_();
    return { ok: true, lista: Object.keys(D).filter(c => c !== yo && !oc[c]).map(c => ({ u: crewPid_(c), q: (P[c] && P[c].apodo) || nombreCorto_(D[c]), av: (P[c] && P[c].av) || '', cap: !!caps[c] })).filter(x => x.q).sort((a, b) => a.q.localeCompare(b.q)) };
  });
}
