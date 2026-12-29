/**
 * Water App – Crew: Groups por deporte. Un grupo por deporte y adentro se escoge la ciudad.
 *
 * - Lo que se publica en un grupo también sale en New: el grupo es un filtro, no un sitio aparte.
 * - Cada quien entra y sale cuando quiera. Quien publica en un grupo queda adentro. Nadie ve la lista de quiénes están, solo cuántos son.
 * - Cuántos hay en una ciudad se dice solo si son 3 o más (sale de la ciudad del registro).
 * - El grupo de cada publicación va en la columna 17 de "Crew", como "kite|Barranquilla" (sin ciudad: "kite|").
 *
 * Pestaña (se crea sola): "Crew grupos". API (lista "permitidas" de WhatsApp.gs): appCrewGrupos, appCrewGrupo.
 * Lo publicado en un grupo se pide con appCrew(token, antes, 'G:kite|Barranquilla').
 */
const CREWG = ['kite', 'pesca', 'buceo', 'vela', 'surf'], CREWG_CIU = ['Barranquilla', 'Cartagena', 'Santa Marta', 'San Andrés', 'Coveñas', 'Tolú', 'Guatapé'];
const crewGrH_ = () => hoja_('Crew grupos', ['Código', 'Grupo', 'Estado (Sí/No)', 'Milisegundos']);
/** Lo que se guarda en la publicación; vacío si no es un grupo de la lista. */
const crewGrVal_ = (g, c) => CREWG.indexOf(String(g || '')) < 0 ? '' : g + '|' + (CREWG_CIU.indexOf(String(c || '')) < 0 ? '' : c);
const crewGrLlano_ = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** grupo → { código: 1 }, con el último Sí o No de cada quien. */
function crewGrGente_() { const o = {}; CREWG.forEach(g => { o[g] = {}; }); crewF_(crewGrH_()).forEach(r => { if (!o[r[1]]) return; if (r[2] === 'Sí') o[r[1]][String(r[0])] = 1; else delete o[r[1]][String(r[0])]; }); return o; }
const crewGrLee_ = yo => { const G = crewGrGente_(); return CREWG.filter(g => G[g][yo]); };
const crewGrCache_ = (yo, l) => { try { CacheService.getScriptCache().put('crew_gr_' + yo, JSON.stringify(l), 21600); } catch (e) { console.error(e); } return l; };
/** Mis grupos, con memoria de 6 horas para no leer otra hoja cada vez que se abre el muro. */
const crewGrMios_ = yo => { try { const c = CacheService.getScriptCache().get('crew_gr_' + yo); if (c) return JSON.parse(c); } catch (e) { console.error(e); } return crewGrCache_(yo, crewGrLee_(yo)); };
function crewGrPon_(yo, g, si) {
  return crewLock_(() => {
    const sh = crewGrH_(), i = crewF_(sh).findIndex(r => String(r[0]) === yo && r[1] === g);
    if (i >= 0) sh.getRange(i + 2, 3, 1, 2).setValues([[si ? 'Sí' : 'No', Date.now()]]); else if (si) sh.appendRow([yo, g, 'Sí', Date.now()]);
    SpreadsheetApp.flush(); return crewGrCache_(yo, crewGrLee_(yo));
  });
}
/** Al publicar o corregir: escribe el grupo en la publicación y deja adentro a quien publica. */
function crewGrPost_(id, yo, v) {
  crewLock_(() => { const sh = crewH_('p'), i = crewF_(sh).findIndex(r => String(r[0]) === id && String(r[2]) === yo); if (i < 0) return; if (sh.getLastColumn() < 17) sh.getRange(1, 17).setValue('Grupo'); sh.getRange(i + 2, 17).setValue(v); });
  const g = v.split('|')[0]; if (g && !crewCasa_(yo) && crewGrMios_(yo).indexOf(g) < 0) crewGrPon_(yo, g, true);
}
/** Lo de la cabecera de un grupo. vis: las publicaciones que esta persona puede ver. */
function crewGrInfo_(g, ciudad, yo, vis) {
  const D = crewDentro_(), G = crewGrGente_()[g], l = Object.keys(G).filter(c => D[c]), en = ciudad ? l.filter(c => crewGrLlano_(D[c][8]) === crewGrLlano_(ciudad)).length : 0, hay = {};
  vis.forEach(p => { if (p.g === g && p.gc) hay[p.gc] = 1; }); const mia = D[yo] && CREWG_CIU.find(c => crewGrLlano_(c) === crewGrLlano_(D[yo][8])); if (mia) hay[mia] = 1; if (ciudad) hay[ciudad] = 1;
  return { k: g, n: l.length, nc: en >= 3 ? en : 0, yo: !!G[yo], ciu: CREWG_CIU.filter(c => hay[c]) };
}
function appCrewGrupos(token) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return CREW_ERR.cer;
    const yo = String(u.codigo), D = crewDentro_(), G = crewGrGente_(), oc = crewOcultos_(crewF_(crewH_('b')), yo), s = Date.now() - 6048e5, n = {};
    crewF_(crewH_('p')).map(crewPost_).forEach(p => { if (p.g && p.est === 'Publicado' && p.f > s && !oc[p.cod]) n[p.g] = (n[p.g] || 0) + 1; });
    return { ok: true, lista: CREWG.map(g => ({ k: g, n: Object.keys(G[g]).filter(c => D[c]).length, p: n[g] || 0, yo: !!G[g][yo] })) };
  });
}
/** si: true entra, false sale. */
function appCrewGrupo(token, g, si) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return CREW_ERR.cer; const yo = String(u.codigo); if (CREWG.indexOf(String(g)) < 0) return { ok: false, error: 'No encontramos ese group.' };
    if (crewSuspendido_(yo)) return CREW_ERR.sus; if (si && !crewAceptadas_(yo)) return { ok: false, reglas: true, error: 'Entra a Crew y acepta las reglas primero.' };
    return { ok: true, mios: crewGrPon_(yo, String(g), !!si) };
  });
}
