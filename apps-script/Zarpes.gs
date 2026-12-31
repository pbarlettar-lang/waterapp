/**
 * Water App – Crew: próximo zarpe.
 *
 * Cada quien publica a dónde va y qué día sale (Paolo, 29 de diciembre de 2026). No hay cupos ni inscripciones.
 * NO es el zarpe oficial: ese se tramita ante la Capitanía de Puerto. Tampoco vigila la llegada: eso empieza al tocar "Voy a zarpar" (Viaje.gs, Llegada.gs).
 *
 * Cuidado con la seguridad: decir cuándo sale alguien también dice cuándo no está en su casa. Por eso:
 *   - La persona escoge quién lo ve: su gente (Mi gente, aceptada por los dos) o todos en Crew. Si algo falta, queda solo para su gente.
 *   - Se ve el día y la parte del día. La hora exacta y el lugar de salida solo si la persona los agrega.
 *   - Nunca se pregunta cuándo vuelve ni se guardan coordenadas.
 *   - Al terminar ese día se borra la fila completa: no queda un historial de salidas.
 *
 * Pestaña "Zarpes" (se crea sola). La lista va dentro de appCrew (out.zarpes), para no hacer otra llamada.
 * API (lista "permitidas" de WhatsApp.gs): appZarpePublicar, appZarpeQuitar, appZarpeBuenaMar, appZarpeReportar, appZarpeOk.
 */
const ZARPES_COLS = ['ID', 'Código', 'Nombre', 'Destino', 'Día', 'Parte del día', 'Hora exacta', 'Sale de', 'Nota', 'Quién lo ve', 'Estado', 'Buena mar', 'Reportes', 'Milisegundos'];
const ZARPES_MAX = 3, ZARPES_DIAS = 60, ZARPES_FRANJAS = ['madrugada', 'mañana', 'tarde', 'noche'];
const zarpesHoja_ = () => hoja_('Zarpes', ZARPES_COLS);
/** Hoy en Colombia (UTC-5 todo el año), más n días: AAAA-MM-DD. */
const zarpeDia_ = n => new Date(Date.now() - 18e6 + (n || 0) * 864e5).toISOString().slice(0, 10);
const zarpeCods_ = s => puntoLee_(s).split(' ').filter(Boolean);
const zarpe_ = r => ({ id: String(r[0]), cod: String(r[1]), q: puntoLee_(r[2]), d: puntoLee_(r[3]), f: puntoLee_(r[4]), fr: String(r[5]), h: puntoLee_(r[6]), de: puntoLee_(r[7]), t: puntoLee_(r[8]), todos: r[9] === 'Todos', est: String(r[10]), bm: zarpeCods_(r[11]), rep: zarpeCods_(r[12]), ms: Number(r[13]) || 0 });
/** Con quién está conectada una persona en Mi gente (aceptado por los dos): { código: 1 }. */
function zarpeGente_(yo) { const o = {}; genteFilas_().forEach(r => { if (r[4] !== 'aceptado') return; if (String(r[1]) === yo) o[String(r[2])] = 1; else if (String(r[2]) === yo) o[String(r[1])] = 1; }); return o; }
/** Borra lo que ya pasó. Se llama con el candado tomado. */
function zarpesLimpiar_(sh) { const hoy = zarpeDia_(), F = crewF_(sh); for (let i = F.length - 1; i >= 0; i--) if (puntoLee_(F[i][4]) < hoy) sh.deleteRow(i + 2); }

/** ¿Esta persona lo puede ver? c = { yo, adm, oc: bloqueos, sus: suspendidos, gente }. */
function zarpeVe_(z, c) {
  if (z.f < zarpeDia_()) return false; if (z.cod === c.yo) return true;
  if (c.oc[z.cod] || c.sus[z.cod]) return false;
  if (z.est !== 'Publicado') return c.adm;   // escondido por reportes: solo su autor y los administradores
  return z.rep.indexOf(c.yo) < 0 && (z.todos || !!c.gente[z.cod]);
}
function zarpeCon_(u) {
  const yo = String(u.codigo), B = crewF_(crewH_('b')), sus = {}; B.forEach(r => { if (r[0] === '*') sus[String(r[1])] = 1; });
  return { yo: yo, adm: esAdmin_(u), oc: crewOcultos_(B, yo), sus: sus, gente: zarpeGente_(yo) };
}
/** Los próximos zarpes que puede ver esta persona, el más cercano primero. */
function zarpesPara_(u) {
  const sh = zarpesHoja_(), Z = crewF_(sh).map(zarpe_), hoy = zarpeDia_(); if (!Z.length) return [];
  if (Z.some(z => z.f < hoy)) try { crewLock_(() => zarpesLimpiar_(sh)); } catch (e) { console.error(e); }
  const c = zarpeCon_(u), P = crewPerfiles_(), caps = capitanesAprobados_(), orden = z => z.f + (z.h || ['03:00', '09:00', '15:00', '21:00'][ZARPES_FRANJAS.indexOf(z.fr)]);
  const L = Z.filter(z => zarpeVe_(z, c)).sort((a, b) => orden(a) < orden(b) ? -1 : 1), nom = {};
  if (L.some(z => z.cod === c.yo && z.bm.length)) filas_().forEach(f => { nom[String(f[2])] = nombreCorto_(f); });
  return L.slice(0, 30).map(z => {
    const p = P[z.cod] || {}, mio = z.cod === c.yo, bm = z.bm.filter(x => !c.oc[x] && !c.sus[x]);
    const o = { id: z.id, q: p.apodo || z.q, av: p.av || '', u: crewPid_(z.cod), cap: !!caps[z.cod], mio: mio, d: z.d, f: z.f, fr: z.fr, n: bm.length };
    if (z.h) o.h = z.h; if (z.de) o.de = z.de; if (z.t) o.t = z.t;
    if (mio) { o.todos = z.todos; o.quienes = bm.slice(-20).map(x => (P[x] && P[x].apodo) || nom[x] || 'Alguien'); } else o.v = z.bm.indexOf(c.yo) >= 0;
    if (z.est !== 'Publicado') o.estado = z.est;
    return o;
  });
}
const zarpesOk_ = u => ({ ok: true, zarpes: zarpesPara_(u) });
/** Con la base de datos prendida (Base.gs), appCrew llega de allá sin zarpes: dicen cuándo alguien no está en su casa y no deben quedar en copias de seguridad. La app los pide aquí aparte. */
function appZarpes(token) { return conSesion_(token, u => crewCerrada_() ? CREW_ERR.cer : zarpesOk_(u)); }
/** Busca uno que esta persona pueda ver y le pasa a fn la hoja, el número de fila y el zarpe, con el candado tomado. */
function zarpeEn_(u, id, fn) {
  const c = zarpeCon_(u);
  return crewLock_(() => { const sh = zarpesHoja_(), F = crewF_(sh), i = F.findIndex(r => String(r[0]) === String(id)), z = i < 0 ? null : zarpe_(F[i]); return z && zarpeVe_(z, c) ? fn(sh, i + 2, z, c) : { ok: false, falta: true, error: 'Ese zarpe ya no está.' }; });
}

/** d: { id, d: destino, f: AAAA-MM-DD, fr, h: HH:MM o '', de: de dónde sale o '', t: nota, todos, acepta }. Con el id de uno mío, lo corrige. */
function appZarpePublicar(token, d) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return CREW_ERR.cer;
    d = d || {}; const yo = String(u.codigo), id = String(d.id || ''), s = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
    const des = s(d.d, 60), de = s(d.de, 60), t = s(d.t, 200), f = String(d.f || ''), h = /^([01]\d|2[0-3]):[0-5]\d$/.test(d.h) ? d.h : '', fr = h ? ZARPES_FRANJAS[Math.floor(Number(h.slice(0, 2)) / 6)] : ZARPES_FRANJAS.indexOf(d.fr) >= 0 ? d.fr : '';
    if (!crewId_(id, 'CZ')) return { ok: false, error: 'No pudimos publicar. Actualiza la app e intenta de nuevo.' };
    if (des.length < 3) return { ok: false, error: 'Escribe a dónde vas.' };
    if (!/^\d{4}-\d\d-\d\d$/.test(f) || isNaN(new Date(f)) || new Date(f).toISOString().slice(0, 10) !== f || f < zarpeDia_() || f > zarpeDia_(ZARPES_DIAS)) return { ok: false, error: 'Escoge un día entre hoy y los próximos ' + ZARPES_DIAS + ' días.' };
    if (!fr) return { ok: false, error: 'Escoge en qué parte del día sales.' };
    if (crewSuspendido_(yo)) return CREW_ERR.sus;
    if (!crewAceptar_(u, d.acepta)) return { ok: false, reglas: true, error: 'Acepta las reglas para publicar.' };
    const cache = CacheService.getScriptCache(), k = 'zarpe_' + yo, n = Number(cache.get(k) || 0); if (n >= 15) return { ok: false, error: 'Ya publicaste mucho hoy. Sigue mañana.' };
    const ia = crewFiltro_('Próximo zarpe a: ' + des + (de ? '\nSale de: ' + de : '') + (t ? '\n' + t : ''), null); if (!ia.ok) return ia;
    cache.put(k, String(n + 1), 21600); const nombre = crewNombre_(u);
    const r = crewLock_(() => {
      const sh = zarpesHoja_(); zarpesLimpiar_(sh); const F = crewF_(sh), i = F.findIndex(x => String(x[0]) === id), v = i < 0 ? null : zarpe_(F[i]);
      if (v && (v.cod !== yo || v.est !== 'Publicado')) return { ok: false, error: 'Ese zarpe ya no se puede cambiar.' };
      if (!v && F.filter(x => String(x[1]) === yo).length >= ZARPES_MAX) return { ok: false, error: 'Puedes tener ' + ZARPES_MAX + ' zarpes publicados. Quita uno para publicar otro.' };
      const fila = [puntoTexto_(des, 60), "'" + f, fr, h ? "'" + h : '', puntoTexto_(de, 60), puntoTexto_(t, 200), d.todos === true ? 'Todos' : 'Mi gente'];
      if (v) sh.getRange(i + 2, 4, 1, fila.length).setValues([fila]); else sh.appendRow([id, yo, puntoTexto_(nombre, 60)].concat(fila, ['Publicado', '', '', Date.now()]));
      return { ok: true };
    });
    return r.ok ? zarpesOk_(u) : r;
  });
}
/** Lo quita su autor o un administrador. */
function appZarpeQuitar(token, id) {
  return conSesion_(token, u => { const r = zarpeEn_(u, id, (sh, n, z, c) => { if (z.cod !== c.yo && !c.adm) return { ok: false, error: 'Solo lo puede quitar quien lo publicó.' }; sh.deleteRow(n); return { ok: true }; }); return r.ok ? zarpesOk_(u) : r; });
}
/** Desearle buena mar (o quitarlo). No manda aviso ni suma puntos. */
function appZarpeBuenaMar(token, id, si) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return CREW_ERR.cer;
    if (crewSuspendido_(u.codigo)) return CREW_ERR.sus;
    return zarpeEn_(u, id, (sh, n, z, c) => {
      if (z.cod === c.yo) return { ok: false, error: 'Ese zarpe es tuyo.' };
      const l = z.bm.filter(x => x !== c.yo); if (si === true) l.push(c.yo); sh.getRange(n, 12).setValue(puntoTexto_(l.join(' '), 40000));
      return { ok: true, v: si === true, n: l.filter(x => !c.oc[x] && !c.sus[x]).length };
    });
  });
}
/** Quien lo reporta deja de verlo. Con CREW_ESCONDE personas se esconde para todos y se les avisa a los administradores. */
function appZarpeReportar(token, id, motivo) {
  return conSesion_(token, u => {
    let esc = false; const m = CREW_MOTIVOS.indexOf(motivo) >= 0 ? motivo : 'Otra cosa';
    const r = zarpeEn_(u, id, (sh, n, z, c) => {
      if (z.cod === c.yo) return { ok: false, error: 'Ese zarpe es tuyo.' };
      const l = z.rep.filter(x => x !== c.yo).concat(c.yo); sh.getRange(n, 13).setValue(puntoTexto_(l.join(' '), 5000));
      if (l.length >= CREW_ESCONDE && z.est === 'Publicado') { sh.getRange(n, 11).setValue('Escondido'); esc = true; } return { ok: true };
    });
    if (esc) try { pushAdmins_('Crew: se escondió un zarpe', 'Tres personas lo reportaron. Último motivo: ' + m + '.', '/app/#/crew'); } catch (e) { console.error(e); }
    return r.ok ? zarpesOk_(u) : r;
  });
}
/** Un administrador lo revisó y está bien: vuelve a salir. */
function appZarpeOk(token, id) {
  return conSesion_(token, u => { if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden revisar.' }; const r = zarpeEn_(u, id, (sh, n) => { sh.getRange(n, 11).setValue('Publicado'); sh.getRange(n, 13).setValue(''); return { ok: true }; }); return r.ok ? zarpesOk_(u) : r; });
}
