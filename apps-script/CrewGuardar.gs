/**
 * Water App – Crew: guardar publicaciones para verlas después. Solo la persona ve lo que guardó; nadie más se entera.
 * Pestaña (se crea sola): "Crew guardados". API (lista "permitidas" de WhatsApp.gs): appCrewGuardar.
 * La lista se lee con appCrew(token, 0, 'guardadas') y cada publicación trae g: 1 si está guardada.
 */
const CREW_GUARDA_MAX = 300, crewGuardaH_ = () => hoja_('Crew guardados', ['Código', 'Publicación', 'Milisegundos']);
/** Los ID que guardó, de lo más viejo a lo más nuevo. Con memoria de 6 horas, para no leer otra hoja cada vez que se abre el muro. */
const crewGuardaLee_ = yo => crewF_(crewGuardaH_()).filter(r => String(r[0]) === yo).sort((a, b) => a[2] - b[2]).map(r => String(r[1]));
const crewGuardaCache_ = (yo, l) => { try { CacheService.getScriptCache().put('crew_g_' + yo, JSON.stringify(l), 21600); } catch (e) { console.error(e); } return l; };
const crewGuardaMias_ = yo => { try { const c = CacheService.getScriptCache().get('crew_g_' + yo); if (c) return JSON.parse(c); } catch (e) { console.error(e); } return crewGuardaCache_(yo, crewGuardaLee_(yo)); };

function appCrewGuardar(token, id, si) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return CREW_ERR.cer;
    const yo = String(u.codigo), oc = crewOcultos_(crewF_(crewH_('b')), yo); id = String(id || '');
    if (si) { const p = crewF_(crewH_('p')).map(crewPost_).find(x => x.id === id); if (!p || p.est !== 'Publicado' || p.tipo === 'historia' || oc[p.cod]) return CREW_ERR.ido; }
    return crewLock_(() => {
      const sh = crewGuardaH_(), F = crewF_(sh), i = F.findIndex(r => String(r[0]) === yo && String(r[1]) === id);
      if (si && i < 0) { if (F.filter(r => String(r[0]) === yo).length >= CREW_GUARDA_MAX) return { ok: false, error: 'Ya tienes 300 guardadas. Quita alguna para guardar otra.' }; sh.appendRow([yo, id, Date.now()]); }
      if (!si && i >= 0) sh.deleteRow(i + 2);
      SpreadsheetApp.flush(); crewGuardaCache_(yo, crewGuardaLee_(yo)); return { ok: true, g: si ? 1 : 0 };
    });
  });
}
