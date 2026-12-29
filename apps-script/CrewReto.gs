/**
 * Water App – Crew: el reto de la semana.
 * Reglas (Paolo, 29 de diciembre de 2026):
 *   - Va de lunes a domingo (hora de Colombia). El tema lo escogen los administradores; si nadie lo cambia, sale el siguiente de CREW_RETOS.
 *   - Cada persona entra con una foto por semana. Las fotos con gente no compiten, porque llevan Cool y no nota.
 *   - El lunes desde las 7 a. m. se escoge la ganadora: la mejor nota, con mínimo CREW_RETO_MIN votos recibidos hasta el domingo. Queda guardada y no cambia.
 * Pestañas (se crean solas): "Crew retos" (un renglón por semana, solo si se cambió el tema o ya hay resultado) y "Crew reto fotos" (qué foto entró en qué semana).
 * La llaman Crew.gs (appCrew, appCrewPublicar y avisoCrewCadaHora) y la app con appCrewRetoTema (lista "permitidas" de WhatsApp.gs).
 */
const CREW_RETO_MIN = 3, CREW_RETO_BASE = Date.UTC(2026, 11, 28, 5);   // lunes 28 de diciembre de 2026, medianoche en Colombia
const CREW_RETOS = ['Tu mejor atardecer', 'La pesca más grande', 'El agua más azul', 'Un animal del mar', 'Tu bote, el más bonito', 'Tu playa favorita', 'Tu mejor amanecer', 'Bajo el agua', 'Tu fondeadero favorito', 'El mejor plato del mar', 'Un muelle con historia', 'Una vela en el horizonte'];
const crewRetoHoja_ = () => hoja_('Crew retos', ['Semana', 'Lunes', 'Tema', 'Quién lo cambió', 'Ganadora', 'Nota', 'Votos', 'Fecha del resultado']);
const crewRetoFotos_ = () => hoja_('Crew reto fotos', ['Publicación', 'Semana', 'Código', 'Milisegundos']);
const crewRetoDia_ = ms => new Date(ms - 18e6).toISOString().slice(0, 10);
const crewRetoFila_ = (F, sem) => F.findIndex(r => Number(r[0]) === sem);
/** El tema de la semana que empieza ese lunes. */
const crewRetoTema_ = (F, sem) => { const i = crewRetoFila_(F, sem), t = i < 0 ? '' : puntoLee_(F[i][2]), n = CREW_RETOS.length; return t || CREW_RETOS[((Math.round((sem - CREW_RETO_BASE) / 6048e5) % n) + n) % n]; };

/** Anota la foto en el reto. Devuelve si entró: una por persona cada semana; si borró la anterior, puede entrar con otra. */
function crewRetoEntra_(id, codigo) {
  const sem = crewLunes_(Date.now());
  return crewLock_(() => {
    const sh = crewRetoFotos_(), F = crewF_(sh); if (F.some(r => String(r[0]) === id)) return true;
    const mias = F.filter(r => Number(r[1]) === sem && String(r[2]) === codigo).map(r => String(r[0]));
    if (mias.length && crewF_(crewH_('p')).some(r => mias.indexOf(String(r[0])) >= 0 && !/^(Borrado|Quitado)$/.test(String(r[11])))) return false;
    sh.appendRow([id, sem, codigo, Date.now()]); return true;
  });
}

/** Cierra la semana pasada, una sola vez y desde las 7 a. m. del lunes. Le avisa a quien ganó. */
function crewRetoCerrar_() {
  const ahora = Date.now(), lunes = crewLunes_(ahora), sem = lunes - 6048e5;
  if (ahora - lunes < 7 * 36e5) return;
  const listo = F => { const i = crewRetoFila_(F, sem); return i >= 0 && F[i][4] !== ''; };
  if (listo(crewF_(crewRetoHoja_()))) return;
  const g = crewLock_(() => {
    const sh = crewRetoHoja_(), F = crewF_(sh); if (listo(F)) return null;
    const ids = {}; crewF_(crewRetoFotos_()).forEach(r => { if (Number(r[1]) === sem) ids[String(r[0])] = { n: 0, s: 0 }; });
    if (!Object.keys(ids).length) return null;
    crewF_(crewH_('v')).forEach(r => { const x = ids[String(r[0])], n = Number(r[2]) || 0; if (x && n && Number(r[3]) < lunes) { x.n++; x.s += n; } });
    const prom = p => ids[p.id].s / ids[p.id].n;
    const G = crewF_(crewH_('p')).map(crewPost_).filter(p => ids[p.id] && p.est === 'Publicado' && p.nota && ids[p.id].n >= CREW_RETO_MIN && prom(p) >= CREW_BAJA).sort((a, b) => prom(b) - prom(a) || ids[b.id].n - ids[a.id].n || a.f - b.f)[0];
    const i = crewRetoFila_(F, sem), res = [G ? G.id : '-', G ? Math.round(prom(G) * 10) / 10 : '', G ? ids[G.id].n : '', hoy_()], tema = crewRetoTema_(F, sem);
    if (i >= 0) sh.getRange(i + 2, 5, 1, 4).setValues([res]); else sh.appendRow([sem, crewRetoDia_(sem), puntoTexto_(tema, 40), ''].concat(res));
    return G ? { id: G.id, cod: G.cod, tema: tema } : null;
  });
  if (g) try { enviarAviso_({ codigo: '', nombre: 'Crew' }, '¡Ganaste el challenge de la semana!', 'Tu foto fue la mejor en "' + g.tema + '". Toca para verla en Crew.', '/app/#/crew/' + g.id, false, '', false, [g.cod]); } catch (e) { console.error(e); }
}

/** Lo que muestra la app. c: { todos, V, sale, conNota, yo, adm, lunes } de appCrew; "todos" ya viene sin personas bloqueadas ni reportadas. */
function crewReto_(c) {
  const F = crewF_(crewRetoHoja_()), en = {}; crewF_(crewRetoFotos_()).forEach(r => { if (Number(r[1]) === c.lunes) en[String(r[0])] = 1; });
  const l = c.todos.filter(p => en[p.id] && p.tipo === 'foto'), L = l.filter(p => p.est === 'Publicado' && p.nota), v = p => c.V[p.id] || { n: 0, mio: 0 };
  /* primero las que esta persona no ha votado y, entre ellas, las que tienen menos votos: así todas reciben */
  const falta = p => p.cod !== c.yo && !v(p).mio; L.sort((a, b) => falta(b) - falta(a) || v(a).n - v(b).n || b.f - a.f);
  const o = { tema: crewRetoTema_(F, c.lunes), fin: c.lunes + 6048e5, n: L.length, min: CREW_RETO_MIN, lista: L.slice(0, 40).map(c.sale), mia: l.some(p => p.cod === c.yo && !/^(Borrado|Quitado)$/.test(p.est)) };
  const i = crewRetoFila_(F, c.lunes - 6048e5), g = i >= 0 && c.todos.find(p => p.id === String(F[i][4]) && p.est === 'Publicado');
  if (g) o.gano = { tema: crewRetoTema_(F, c.lunes - 6048e5), nota: Number(F[i][5]) || 0, post: c.sale(g) };
  if (c.adm) o.sigue = crewRetoTema_(F, c.lunes + 6048e5);
  return o;
}

/** Administradores: cambia el tema. cual: 'esta' (solo si nadie ha entrado todavía) o 'proxima'. */
function appCrewRetoTema(token, cual, tema) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden cambiar el challenge.' };
    const t = String(tema || '').replace(/\s+/g, ' ').trim().slice(0, 40), lunes = crewLunes_(Date.now()), sem = cual === 'proxima' ? lunes + 6048e5 : lunes;
    if (t.length < 4) return { ok: false, error: 'Escribe el tema.' };
    return crewLock_(() => {
      if (sem === lunes && crewF_(crewRetoFotos_()).some(r => Number(r[1]) === sem)) return { ok: false, error: 'Ya hay fotos en este challenge. Cambia el de la próxima semana.' };
      const sh = crewRetoHoja_(), i = crewRetoFila_(crewF_(sh), sem);
      if (i >= 0) sh.getRange(i + 2, 3, 1, 2).setValues([[puntoTexto_(t, 40), String(u.codigo)]]); else sh.appendRow([sem, crewRetoDia_(sem), puntoTexto_(t, 40), String(u.codigo), '', '', '', '']);
      return { ok: true };
    });
  });
}
