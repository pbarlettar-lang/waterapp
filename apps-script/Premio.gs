/**
 * Water App – Premio de la semana: quien más aporta gana algo que pone un proveedor.
 *
 * APAGADO. Se prende con la propiedad PREMIO (Admin = solo administradores, Sí = todos, vacía = apagado) y solo muestra una semana
 * que tenga su renglón completo en la pestaña "Premios", con la aceptación escrita del proveedor. Sin eso la app no dice nada de premios.
 *
 * El puntaje del premio NO es el total del juego: solo cuenta lo que otra persona aprobó, para que nadie gane inflando su puntaje.
 *   - Punto del mapa, ruta o publicación de Crew de esta semana: sus puntos de siempre, si otra persona le dio Cool, 8 a 10, o 4 o 5 anclas.
 *   - Cada Cool, nota de 8 a 10 o calificación de 4 o 5 anclas recibida: 1 punto, máximo PREMIO.porPersona de la misma persona en la semana.
 *   - No cuentan: comentar o calificar, invitar, capitanes, estrellas de la Escuela (la nota la manda el celular), fotos de los puntos ni nada que no esté en PREMIO.aporte.
 *     Un tipo nuevo de puntos (por ejemplo, el reto del día) queda por fuera hasta que se agregue aquí a propósito.
 *   - Solo aprueba quien ya tenía cuenta PREMIO.cuenta días antes del lunes, no está suspendido, y no invitó ni fue invitado por esa persona.
 *   - Máximo PREMIO.dia puntos por aportes propios al día y mínimo PREMIO.gente personas distintas que aprueben.
 * Empate: gana quien llegó primero al puntaje. NUNCA se sortea: con azar sería un juego promocional y necesita permiso de Coljuegos.
 * Nadie gana solo: el lunes un administrador revisa y confirma. Lo decidido queda escrito y no cambia.
 *
 * API (lista "permitidas" de WhatsApp.gs): appPremio, appPremioEntrar, appPremioRevision, appPremioResolver.
 */
const PREMIO = { dia: 30, porPersona: 3, gente: 3, cuenta: 7, descanso: 4, reclamo: 30, bases: '2026-12-30', aporte: { punto: 1, ruta: 1, crew: 1 } };
const PREMIO_SEM = 6048e5;
const premioHoja_ = () => hoja_('Premios', ['Semana', 'Lunes (AAAA-MM-DD)', 'Proveedor', 'Premio', 'Valor en pesos', 'Condiciones para usarlo', 'Cómo reclamarlo', 'Aceptación del proveedor (quién y fecha)', 'Listo (Sí/No)', 'Resultado', 'Código de quien ganó', 'Puntos', 'Clave del premio', 'Decidió', 'Fecha del resultado', 'Descartados']);
const premioGenteHoja_ = () => hoja_('Premios participantes', ['Semana', 'Código', 'Fecha', 'Versión de las bases', 'Dijo que es mayor de 18 y aceptó las bases']);
const premioPara_ = u => crewModo_('PREMIO', u);
const premioLunes_ = v => { const t = v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : puntoLee_(v).trim(), m = Date.parse(t + 'T00:00:00-05:00'); return isNaN(m) ? 0 : crewLunes_(m); };
/** Los renglones completos. Al que le falte un dato, el valor o la aceptación del proveedor, no existe para la app. */
function premioFilas_() {
  return crewF_(premioHoja_()).map((r, i) => ({ fila: i + 2, sem: premioLunes_(r[1]), prov: puntoLee_(r[2]).trim(), que: puntoLee_(r[3]).trim(), valor: Number(r[4]) || 0, cond: puntoLee_(r[5]).trim(), como: puntoLee_(r[6]).trim(), acepta: puntoLee_(r[7]).trim(), listo: si_(r[8]), res: String(r[9] || ''), cod: String(r[10] || ''), pts: Number(r[11]) || 0, clave: String(r[12] || ''), desc: String(r[15] || '').split('\n').filter(String) }))
    .filter(p => p.sem && p.prov && p.que && p.valor > 0 && p.cond && p.como && p.acepta && p.listo);
}
const premioDe_ = (P, sem) => P.find(p => p.sem === sem) || null;

/** Quiénes no pueden ganar, sin contar lo que se revisa a mano. */
function premioFuera_(P, sem) {
  const o = {}, A = filas_(), rev = crewRevisor_(A), tarde = sem - PREMIO.cuenta * 864e5;
  A.forEach(f => { const c = String(f[2]), f0 = juegoMs_(f[0]); if (c === rev || esAdmin_({ correo: f[6] })) o[c] = 'equipo'; else if (!f0 || f0 > tarde) o[c] = 'nueva'; });
  crewF_(crewH_('b')).forEach(r => { if (r[0] === '*') o[String(r[1])] = 'suspendida'; });
  P.forEach(p => { if (p.res === 'Ganó' && p.sem < sem && p.sem >= sem - PREMIO.descanso * PREMIO_SEM && !o[p.cod]) o[p.cod] = 'gano'; });
  return o;
}

/** Puntaje limpio de la semana, de mayor a menor: [{ c, n, g (personas que aprobaron), r (de esas, a cuántas aprobó de vuelta), x (aprobaciones que no contaron), f (cuándo llegó a su puntaje) }]. */
function premioTabla_(sem, P) {
  const fin = sem + PREMIO_SEM, J = juegoTodos_(), A = filas_(), inv = {}, desde = {}, rev = crewRevisor_(A), susp = {}, den = {};
  A.forEach(f => { const c = String(f[2]); inv[c] = String(f[13] || '').trim().toUpperCase(); desde[c] = juegoMs_(f[0]); });
  crewF_(crewH_('b')).forEach(r => { if (r[0] === '*') susp[String(r[1])] = 1; });
  crewF_(premioGenteHoja_()).forEach(r => { if (Number(r[0]) === sem) den[String(r[1])] = 1; });
  const fuera = premioFuera_(P, sem), vale = (q, c) => q !== c && desde[q] && desde[q] <= sem - PREMIO.cuenta * 864e5 && !susp[q] && q !== rev && inv[q] !== c && inv[c] !== q;
  const buena = e => e.w && e.f >= sem && e.f < fin && (e.k === 'cool' || (e.k === 'nota' && e.a >= 8) || ((e.k === 'anclas' || e.k === 'anclasR') && e.a >= 4));
  const dio = {}; Object.keys(J).forEach(c => J[c].filter(buena).forEach(e => { (dio[e.w] = dio[e.w] || {})[c] = 1; }));
  return Object.keys(den).filter(c => J[c] && !fuera[c]).map(c => {
    const R = J[c].filter(buena).sort((a, b) => a.f - b.f), B = R.filter(e => vale(e.w, c)), ok = {}, por = {}, sube = [], dia = {};
    B.forEach(e => { if (!ok[e.id]) ok[e.id] = e.f; por[e.w] = (por[e.w] || 0) + 1; if (e.n > 0 && por[e.w] <= PREMIO.porPersona) sube.push([e.f, 1]); });
    J[c].filter(e => PREMIO.aporte[e.k] && e.n > 0 && e.f >= sem && e.f < fin && ok[e.id]).sort((a, b) => a.f - b.f).forEach(e => {
      const d = juegoDia_(e.f), n = Math.min(e.n, PREMIO.dia - (dia[d] || 0)); if (n > 0) { dia[d] = (dia[d] || 0) + n; sube.push([Math.max(e.f, ok[e.id]), n]); }
    });
    const quien = Object.keys(por);
    return { c: c, n: sube.reduce((s, x) => s + x[1], 0), g: quien.length, r: quien.filter(q => (dio[c] || {})[q]).length, x: R.length - B.length, f: sube.reduce((m, x) => Math.max(m, x[0]), 0) };
  }).filter(x => x.n > 0).sort((a, b) => b.n - a.n || a.f - b.f);
}
function premioTablaCache_(sem, P) {
  const cache = CacheService.getScriptCache(), k = 'premio_' + sem; try { const g = JSON.parse(cache.get(k) || 'null'); if (g) return g; } catch (e) {}
  const T = premioTabla_(sem, P).slice(0, 200); try { cache.put(k, JSON.stringify(T), 600); } catch (e) { console.error(e); } return T;
}
const premioNombres_ = () => { const o = {}, P = crewPerfiles_(); filas_().forEach(f => { const c = String(f[2]), p = P[c] || {}; o[c] = { u: crewPid_(c), q: p.apodo || nombreCorto_(f), av: p.av || '' }; }); return o; };

/** Lo que ve la persona. Apagado o sin premio completo: { ok, premio: null }. Nunca salen códigos WA-. */
function appPremio(token) {
  return conSesion_(token, u => {
    const nada = { ok: true, premio: null, antes: null }; if (!premioPara_(u) || crewCerrada_()) return nada;
    const yo = String(u.codigo), P = premioFilas_(), sem = crewLunes_(Date.now()), p = premioDe_(P, sem), a = premioDe_(P, sem - PREMIO_SEM); if (!p && !a) return nada;
    const N = premioNombres_(), out = { ok: true, premio: null, antes: null };
    if (p) {
      const T = premioTablaCache_(sem, P), oc = crewOcultos_(crewF_(crewH_('b')), yo), i = T.findIndex(x => x.c === yo), G = crewF_(premioGenteHoja_()).filter(r => Number(r[0]) === sem);
      out.premio = { sem: sem, fin: sem + PREMIO_SEM, prov: p.prov, que: p.que, valor: p.valor, cond: p.cond, como: p.como, dentro: G.some(r => String(r[1]) === yo), n: G.length, no: premioFuera_(P, sem)[yo] || (crewAceptadas_(yo) ? '' : 'crew'),
        yo: i < 0 ? null : { p: i + 1, n: T[i].n, g: T[i].g }, lista: T.slice(0, 5).filter(x => N[x.c] && !oc[x.c]).map(x => Object.assign({ n: x.n, yo: x.c === yo }, N[x.c])),
        reglas: { dia: PREMIO.dia, porPersona: PREMIO.porPersona, gente: PREMIO.gente, cuenta: PREMIO.cuenta, descanso: PREMIO.descanso, reclamo: PREMIO.reclamo } };
    }
    if (a) {
      out.antes = { prov: a.prov, que: a.que, res: a.res === 'Ganó' ? 'gano' : a.res ? 'desierto' : 'revision' };
      if (a.res === 'Ganó' && N[a.cod]) Object.assign(out.antes, N[a.cod]); if (a.res === 'Ganó' && a.cod === yo) out.antes.mio = { clave: a.clave, como: a.como, cond: a.cond };
      if (!a.res && esAdmin_(u)) out.revisar = a.sem;
    }
    return out;
  });
}

/** Participar es voluntario y se pide cada semana, porque cambian el premio y sus condiciones. */
function appPremioEntrar(token, sem, acepta) {
  return conSesion_(token, u => {
    const yo = String(u.codigo), hoy = crewLunes_(Date.now()), P = premioPara_(u) ? premioFilas_() : [];
    if (Number(sem) !== hoy || !premioDe_(P, hoy)) return { ok: false, error: 'Este premio ya no está disponible.' };
    if (acepta !== true) return { ok: false, error: 'Marca la casilla para participar.' };
    if (premioFuera_(P, hoy)[yo] || !crewAceptadas_(yo)) return { ok: false, error: 'Esta semana no puedes participar.' };
    crewLock_(() => { const sh = premioGenteHoja_(); if (!crewF_(sh).some(r => Number(r[0]) === hoy && String(r[1]) === yo)) sh.appendRow([hoy, yo, hoy_(), PREMIO.bases, 'Sí']); });
    CacheService.getScriptCache().put('premio_' + hoy, '', 1); return { ok: true };
  });
}

/** Administradores: la semana pasada, con lo que hay que mirar antes de confirmar. */
function appPremioRevision(token) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden revisar.' };
    const P = premioFilas_(), sem = crewLunes_(Date.now()) - PREMIO_SEM, p = premioDe_(P, sem); if (!p || p.res) return { ok: true, sem: 0, lista: [] };
    const N = premioNombres_(), fuera = p.desc.map(x => x.split(' ')[0]);
    return { ok: true, sem: sem, prov: p.prov, que: p.que, gente: PREMIO.gente, lista: premioTabla_(sem, P).filter(x => fuera.indexOf(x.c) < 0 && N[x.c]).slice(0, 10).map(x => Object.assign({ n: x.n, g: x.g, r: x.r, x: x.x, vale: x.g >= PREMIO.gente }, N[x.c])) };
  });
}
/** accion: 'gana' (solo quien va primero y cumple), 'descartar' (con motivo) o 'desierto' (nadie cumple). */
function appPremioResolver(token, sem, cu, accion, motivo) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden revisar.' };
    sem = Number(sem); const mot = String(motivo || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (['gana', 'descartar', 'desierto'].indexOf(accion) < 0 || sem !== crewLunes_(Date.now()) - PREMIO_SEM) return { ok: false, error: 'Acción no válida.' };
    if (accion === 'descartar' && mot.length < 5) return { ok: false, error: 'Escribe el motivo.' };
    const r = crewLock_(() => {
      const P = premioFilas_(), p = premioDe_(P, sem); if (!p || p.res) return { ok: false, error: 'Este premio ya se decidió.' };
      const fuera = p.desc.map(x => x.split(' ')[0]), T = premioTabla_(sem, P).filter(x => fuera.indexOf(x.c) < 0), bien = T.filter(x => x.g >= PREMIO.gente), sh = premioHoja_(), x = T.find(y => crewPid_(y.c) === String(cu));
      const cierra = (res, c, n, clave) => sh.getRange(p.fila, 10, 1, 6).setValues([[res, c, n, clave, String(u.codigo), hoy_()]]);
      if (accion === 'desierto') { if (bien.length) return { ok: false, error: 'Todavía hay alguien que cumple.' }; cierra('Desierto', '', '', ''); return { ok: true }; }
      if (!x) return { ok: false, error: 'Esa persona ya no está en la lista.' };
      if (accion === 'descartar') { sh.getRange(p.fila, 16).setValue(p.desc.concat(x.c + ' ' + mot).join('\n')); return { ok: true }; }
      if (!bien.length || bien[0].c !== x.c) return { ok: false, error: 'Solo se puede confirmar a quien va primero.' };
      cierra('Ganó', x.c, x.n, 'WP-' + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase()); return { ok: true, cod: x.c };
    });
    if (r.cod) try { enviarAviso_({ codigo: '', nombre: 'Premio' }, '¡Ganaste el premio de la semana!', 'Toca para ver cómo reclamarlo.', '/app/#/premio', false, '', false, [r.cod]); } catch (e) { console.error(e); }
    return r.ok ? { ok: true } : r;
  });
}
