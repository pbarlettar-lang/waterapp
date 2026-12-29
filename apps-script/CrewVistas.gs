/**
 * Water App – Crew: quién vio tu historia.
 * - Solo quien publicó la historia ve la lista, mientras la historia dura (24 horas). Después se borra.
 * - Salen con nombre solo quienes ya aceptaron las reglas de Crew; los demás solo cuentan.
 * - La app le avisa una vez a cada persona que quien publica sabrá que vio su historia.
 * Pestaña (se crea sola): "Crew vistas". API (lista "permitidas" de WhatsApp.gs): appCrewVio, appCrewVistas.
 */
const crewVistasH_ = () => hoja_('Crew vistas', ['Historia', 'Código', 'Milisegundos']);

/** ids: las historias que la persona acaba de ver. Las suyas no cuentan. */
function appCrewVio(token, ids) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return { ok: true };
    const yo = String(u.codigo); ids = (Array.isArray(ids) ? ids : []).slice(0, 40).map(String).filter(i => /^CR-/.test(i)); if (!ids.length) return { ok: true };
    const oc = crewOcultos_(crewF_(crewH_('b')), yo), vale = {};
    crewF_(crewH_('p')).map(crewPost_).forEach(p => { if (ids.indexOf(p.id) >= 0 && p.tipo === 'historia' && p.est === 'Publicado' && crewViva_(p) && p.cod !== yo && !oc[p.cod]) vale[p.id] = 1; });
    return crewLock_(() => {
      const sh = crewVistasH_(); crewF_(sh).forEach(r => { if (String(r[1]) === yo) delete vale[String(r[0])]; });
      Object.keys(vale).forEach(i => sh.appendRow([i, yo, Date.now()]));
      return { ok: true };
    });
  });
}

/** Quién vio una historia propia: lo más nuevo primero. */
function appCrewVistas(token, id) {
  return conSesion_(token, u => {
    const yo = String(u.codigo), p = crewF_(crewH_('p')).map(crewPost_).find(x => x.id === String(id));
    if (!p || p.cod !== yo || p.tipo !== 'historia' || p.est === 'Borrado' || !crewViva_(p)) return CREW_ERR.ido;
    const oc = crewOcultos_(crewF_(crewH_('b')), yo), P = crewPerfiles_(), dentro = {}, nom = {}, cool = {};
    crewF_(crewH_('a')).forEach(r => { dentro[String(r[0])] = 1; }); filas_().forEach(f => { nom[String(f[2])] = f; });
    crewF_(crewH_('v')).forEach(r => { if (String(r[0]) === p.id && Number(r[2])) cool[String(r[1])] = 1; });
    const F = crewF_(crewVistasH_()).filter(r => String(r[0]) === p.id && nom[String(r[1])]).sort((a, b) => b[2] - a[2]);
    const lista = F.map(r => String(r[1])).filter(c => dentro[c] && !oc[c]).slice(0, 200).map(c => ({ u: crewPid_(c), q: (P[c] && P[c].apodo) || nombreCorto_(nom[c]), av: (P[c] && P[c].av) || '', v: cool[c] || 0 }));
    return { ok: true, n: F.length, lista: lista };
  });
}

/** La limpieza de historias la llama: borra las vistas de las que ya no existen. */
function crewVistasLimpiar_(ids) {
  const sh = crewVistasH_(), F = crewF_(sh); for (let i = F.length - 1; i >= 0; i--) if (ids.indexOf(String(F[i][0])) >= 0) sh.deleteRow(i + 2);
}
