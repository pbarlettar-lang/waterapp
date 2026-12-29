/* Water App · el juego: un solo total de puntos por todo lo que la persona aporta, su nivel y su actividad.
   El total siempre lo calcula el servidor (apps-script/Juego.gs); aquí solo se muestra. Pantallas: #/juego, #/actividad y #/ganar.
   Al aportar, la app llama a JUEGO.gano('…'): vuelve a pedir el total y, si subió, sale la tarjeta. Nunca sale durante un SOS. */
const JUEGO = (() => {
  const css = document.createElement('style');
  css.textContent = `.jgAv{width:44px;height:44px;border-radius:12px;background:var(--card);display:grid;place-items:center;flex:none}.jgI{display:flex;align-items:center;gap:12px;min-height:65px;padding:10px 0;border-bottom:1px solid #454545;color:var(--sand);text-decoration:none}.jgI>span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere}.jgI strong{display:block;font-size:16px;line-height:1.25}.jgI small{display:block;color:var(--muted);font-size:14px}.jgI>b{font-family:'Bowlby One',sans-serif;font-weight:400;font-size:17px;color:var(--lime);flex:none}.jgI .crI{width:44px;height:44px;font-size:15px}.jgCa{display:block;text-decoration:none;width:44px;flex:none}.jgCa.dos{position:relative;height:48px}.jgCa.dos .crI{position:absolute;width:33px;height:33px;font-size:12px;border:2px solid var(--ink);box-sizing:border-box;left:0;top:0}.jgCa.dos .crI+.crI{left:auto;top:auto;right:-3px;bottom:0}.jgI .jgL{flex:1;min-width:0;display:flex;align-items:center;gap:12px;color:var(--sand);text-decoration:none;min-height:46px}.jgT{flex:1;min-width:0;line-height:1.35;overflow-wrap:anywhere}.jgT small{margin-top:1px}.jgT .mas{color:var(--lime);font-weight:800}.jgM{flex:none}.jgM .crF{width:46px;height:46px;border-radius:10px}.jgCb{display:flex;align-items:center;gap:8px;margin:14px 18px 0}.jgCb .crSeg{flex:1;margin:0;min-width:0}.jgP{position:absolute;width:11px;height:11px;border-radius:50%;background:var(--coral);border:2px solid var(--ink2);box-sizing:content-box}
.jgB{height:12px;border-radius:9px;background:var(--ink2);margin-top:16px;overflow:hidden}.jgB i{display:block;height:100%;min-width:12px;border-radius:9px;background:var(--lime)}.jgN{display:flex;align-items:center;gap:12px;height:46px;padding:0 14px;border-radius:12px;color:var(--muted)}.jgN strong{flex:1;font-weight:600}.jgN i{width:14px;height:14px;border-radius:50%;border:2px solid #777}.jgN.si{color:var(--sand)}.jgN.si i{background:var(--lime);border-color:var(--lime)}.jgN.act{background:var(--card)}.jgN.act strong{font-weight:800}
#jgGana{position:fixed;left:max(16px,calc((100vw - 528px)/2));right:max(16px,calc((100vw - 528px)/2));bottom:calc(84px + env(safe-area-inset-bottom));z-index:45;display:flex;align-items:center;gap:16px;padding:16px 18px;border-radius:18px;background:var(--lime);color:#2e2e2e;text-decoration:none;box-shadow:0 8px 24px #0008;animation:jgSube .35s ease}#jgGana b{font-family:'Bowlby One',sans-serif;font-weight:400;font-size:34px;line-height:1}#jgGana strong,#jgGana small{display:block;font-size:16px;line-height:1.3}#jgGana small{font-size:14px;margin-top:2px}@keyframes jgSube{from{opacity:0;transform:translateY(24px)}}@media(prefers-reduced-motion:reduce){#jgGana{animation:none}}`;
  document.head.appendChild(css);
  const NIV = [['Caballito de mar', 0], ['Tortuga', 100], ['Delfín', 300], ['Mantarraya', 800], ['Ballena', 2000], ['Leyenda del mar', 5000]];
  const nivel = t => NIV.reduce((a, x, i) => t >= x[1] ? i : a, 0), miles = n => Number(n).toLocaleString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { useGrouping: 'always' });
  let D = null, t = 0, pide = null, reloj = 0, texto = '';
  const cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo;
  const datos = () => { const c = cod(); if (!D || D.c !== c) { const g = ls.get('wa_juego', null); D = g && g.c === c ? g : { c, total: null, lista: [] }; t = 0; } return D; };
  function traer(fuerza) {
    const d = datos(); if (pide) return pide; if (!S.token || !d.c || (!fuerza && Date.now() - t < 6e5)) return Promise.resolve();
    return pide = api('appJuego', S.token).then(r => { if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos cargar tus puntos.'); if (D !== d || d.c !== cod()) return; Object.assign(d, { total: r.total, hoy: r.hoy, lista: r.lista, rec: r.rec || 0 }); t = Date.now(); puntico(); ls.set('wa_juego', d); }).finally(() => { pide = null; });
  }
  /* se guarda aparte lo último que la persona ya vio, para poder decirle cuánto subió */
  const visto = n => { const v = ls.get('wa_juego_v', null), mio = v && v.c === cod() ? v.n : null; if (n != null) ls.set('wa_juego_v', { c: cod(), n }); return mio; };
  /* puntico: hay algo que le dieron los demás y todavía no ha abierto Actividad. Sale en la campana de Crew y en la pestaña */
  const nuevo = () => { const d = datos(), v = ls.get('wa_juego_a', null); if (d.rec == null) return false; if (!v || v.c !== d.c || d.rec < v.n) { ls.set('wa_juego_a', { c: d.c, n: d.rec }); return false; } return d.rec > v.n; };
  function puntico() {
    document.querySelectorAll('.jgP').forEach(x => x.remove()); if (!S.token || !S.datos || !nuevo()) return; const p = '<i class="jgP" style="top:6px;right:8px"></i>', b = $('#jgCamp'), a = document.querySelector('#tabsin a[href="#/crew"]');
    if (b) { b.insertAdjacentHTML('beforeend', p); b.setAttribute('aria-label', 'Actividad: hay algo nuevo'); }
    if (a && !a.querySelector('.crGl') && !/^#\/crew/.test(location.hash)) { a.style.position = 'relative'; a.insertAdjacentHTML('beforeend', '<i class="jgP" style="top:7px;left:calc(50% + 7px)"></i>'); }
  }
  const campana = () => `<a class="ib" id="jgCamp" href="#/actividad" aria-label="Actividad" style="position:relative">${ic('bell', 'var(--sand)', 22)}</a>`;
  const enCrew = () => { puntico(); traer().catch(() => {}); };
  const callado = () => !S.token || S.sos || /^#\/(sos|ripa|ancla|juego|actividad)\b/.test(location.hash);
  let espera = 0;
  function tarjeta(txt, van = 0) {
    clearTimeout(espera); const n = datos().total, antes = visto(); if (n == null) return; if (antes == null || n <= antes) return void visto(n); if (callado()) return;   // sale la próxima vez
    if (document.querySelector('.modal,.llamada')) { if (van < 120) espera = setTimeout(() => tarjeta(txt, van + 1), 1000); return; }   // sale al cerrar la ventana
    visto(n); const sube = nivel(n) > nivel(antes), v = $('#jgGana'); if (v) v.remove();
    document.body.insertAdjacentHTML('beforeend', `<a id="jgGana" href="#/actividad" role="status"><b>+${miles(n - antes)}</b><span><strong>${sube ? `¡Ahora eres ${NIV[nivel(n)][0]}!` : txt}</strong><small>${`Llevas ${miles(n)} puntos`}</small></span></a>`);
    const a = $('#jgGana'), pos = () => { a.style.animation = 'none'; const c = a.getBoundingClientRect(); document.querySelectorAll('a[href="#/sos"],button.sos').forEach(b => { const x = b.getBoundingClientRect(); if (x.height && x.top < c.bottom + 8 && x.bottom > c.top - 8 && x.left < c.right && x.right > c.left) a.style.bottom = innerHeight - x.top + 14 + 'px'; }); };
    pos(); addEventListener('scroll', pos, { passive: true }); setTimeout(() => removeEventListener('scroll', pos), 5000);   // nunca tapa el botón de SOS
    a.onclick = () => a.remove(); setTimeout(() => a.remove(), 5000);
  }
  addEventListener('hashchange', () => { const a = $('#jgGana'); if (a && callado()) a.remove(); });
  /* la llama quien aporta. Espera un momento para juntar varios aportes seguidos y no tapar el mensaje de "listo" */
  function gano(txt) { texto = txt; clearTimeout(reloj); reloj = setTimeout(() => { const x = texto; (pide || Promise.resolve()).catch(() => {}).then(() => traer(true)).then(() => tarjeta(x)).catch(() => {}); }, 2500); }
  /* en Inicio: lo que los demás le dieron desde la última visita */
  const alAbrir = () => { if (S.sos || !S.token) return; traer().then(() => tarjeta('Ganaste desde tu última visita')).catch(() => {}); };

  const caja = x => `<span class="jgAv" aria-hidden="true">${x}</span>`;
  /* varios del mismo día sobre lo mismo van en un renglón. g: los aportes juntos, el más reciente primero */
  const juntar = l => { const o = []; l.forEach(e => { if (!COMO[e.k]) return; const c = e.k === 'punto' || e.k === 'ruta' || e.k === 'crew' ? e.k : e.k + '|' + (e.id || e.t || ''), g = o.find(x => x.d === e.d && x.c === c); if (g) g.g.push(e); else o.push({ d: e.d, c, g: [e] }); }); return o; };
  const lista = a => a.length < 2 ? String(a[0]) : `<span translate="no">${a.slice(0, -1).join(', ')}</span> <span>y</span> <span translate="no">${a[a.length - 1]}</span>`;
  /* quiénes: con nombre los que se pueden ver, los demás solo se cuentan */
  const gente = g => { const v = new Map(); let otros = 0; g.forEach(e => { if (e.q) v.set(e.u, e); else otros++; }); return { v: [...v.values()], n: v.size + otros }; };
  const nombres = ({ v, n }) => { if (!v.length) return `<b>${n === 1 ? 'Alguien' : `${n} personas`}</b>`; const a = v.slice(0, 2).map(e => `<b translate="no">${esc(e.q)}</b>`), r = n - a.length; return r ? `${a.join(', ')} <span>${`y ${r} más`}</span>` : lista(a); };
  const caras = (g, si) => { const { v } = gente(g); if (!v.length) return si; const c = v.slice(0, 2).map(e => CREW.cara(e.q, e.av)).join(''); return `<a class="jgCa${v.length > 1 ? ' dos' : ''}" href="#/crew/${esc(v[0].u)}" aria-label="Ver perfil">${c}</a>`; };
  const TU = { foto: 'tu foto', video: 'tu video', texto: 'tu anécdota', historia: 'tu historia' };
  const mini = e => e.ti === 'foto' || e.ti === 'historia' ? `<span class="crF" data-foto="${esc(e.id)}" data-alt=""></span>` : caja(ic(e.ti === 'video' ? 'foto' : 'chat', 'var(--muted)'));
  const sitio = e => e.t ? `<b translate="no">${esc(e.t)}</b>` : `<b>${PUNTOS.tipo(e.ti)[0]}</b>`, pin = e => caja(ic(PUNTOS.tipo(e.ti)[1], PUNTOS.tipo(e.ti)[2]));
  const aPost = e => e.ti === 'historia' ? '#/crew' : '#/crew/' + e.id;
  /* tipo → [foto o ícono, texto, a dónde va, miniatura] */
  const COMO = {
    cool: (e, g) => { const q = gente(g), v = q.n > 1; return [caras(g, caja(ic('wave', 'var(--aqua)'))), `${nombres(q)} <span>${e.ti === 'texto' ? (v ? 'dijeron buena historia en' : 'dijo buena historia en') : v ? 'dieron Cool a' : 'dio Cool a'} ${TU[e.ti]}</span>`, aPost(e), mini(e)]; },
    com: (e, g) => { const q = gente(g); return [caras(g, ''), q.n > 1 ? `${nombres(q)} <span>${`comentaron ${TU[e.ti]}`}</span>` : `${nombres(q)} <span>comentó:</span> <span translate="no">${esc(e.x)}</span>`, aPost(e), mini(e)]; },
    etiqueta: (e, g) => [caras(g, caja(ic('user', 'var(--aqua)'))), `${nombres(gente(g))} <span>te etiquetó</span>`, aPost(e), mini(e)],
    nota: (e, g) => { const a = g.filter(x => x.a).map(x => x.a); return [caja(ic('wave', 'var(--gold)')), `<span>${a.length && a.length === g.length ? 'Nota para' : g.length > 1 ? `${g.length} personas calificaron` : 'Calificaron'} ${TU[e.ti]}${a.length === g.length ? ':' : ''}</span>${a.length === g.length ? ` <b>${a.join(', ')}</b>` : ''}`, aPost(e), mini(e)]; },
    anclas: (e, g) => [caja(ANCLA(22, 'var(--gold)')), `<span>${g.length > 1 ? `${g.length} personas calificaron tu punto` : 'Calificaron tu punto'}</span> ${sitio(e)}<span>:</span> <b>${g.map(x => x.a).join(', ')}</b> <span>${g.length === 1 && e.a === 1 ? 'ancla' : 'anclas'}</span>`, '#/mapa/' + e.id, pin(e)],
    punto: (e, g) => [pin(e), g.length > 1 ? `<span>${`Marcaste ${g.length} puntos en el mapa`}</span>` : `<span>Marcaste un punto:</span> ${sitio(e)}`, g.length > 1 ? '#/perfil' : '#/mapa/' + e.id, ''],
    ruta: (e, g) => [caja(ic('route', 'var(--lime)')), g.length > 1 ? `<span>${`Compartiste ${g.length} rutas`}</span>` : `<span>Compartiste una ruta:</span> <b translate="no">${esc(e.t)}</b>`, g.length > 1 ? '#/rutas' : '#/rutas/' + e.id, ''],
    anclasR: (e, g) => [caja(ANCLA(22, 'var(--gold)')), `<span>${g.length > 1 ? `${g.length} personas calificaron tu ruta` : 'Calificaron tu ruta'}</span> <b translate="no">${esc(e.t)}</b><span>:</span> <b>${g.map(x => x.a).join(', ')}</b> <span>${g.length === 1 && e.a === 1 ? 'ancla' : 'anclas'}</span>`, '#/rutas/' + e.id, caja(ic('route', 'var(--lime)'))],
    crew: (e, g) => [caja(ic('foto', 'var(--aqua)')), `<span>${g.length > 1 ? `Publicaste ${g.length} veces en Crew` : { foto: 'Publicaste una foto', video: 'Publicaste un video' }[e.ti] || 'Contaste una anécdota'}</span>`, aPost(e), g.length > 1 ? '' : mini(e)],
    hacer: () => [caja(ic('chat', 'var(--sand)')), '<span>Comentaste o calificaste</span>', '#/crew', ''],
    escuela: e => [caja(APRENDE.estrella(22, true)), `<span>${e.a === 1 ? 'Ganaste 1 estrella en' : `Ganaste ${e.a} estrellas en`}</span> <b>${APRENDE.titulo(e.id)}</b>`, '#/aprende', ''],
    invitado: e => [caja(ic('user', 'var(--aqua)')), `<b translate="no">${esc(e.t)}</b> <span>entró con tu invitación</span>`, '', ''],
    capitan: e => [caja(ic('user', 'var(--lime)')), `<span>Aprobaron al capitán</span> <b translate="no">${esc(e.t)}</b>`, '', '']
  };
  const fechaDia = (d, hoy) => d === hoy ? 'Hoy' : d === hoy - 1 ? 'Ayer' : new Date(d * 864e5 + 432e5).toLocaleDateString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const renglon = (g, hoy) => {
    const [a, b, h, m] = COMO[g[0].k](g[0], g), n = g.reduce((s, e) => s + e.n, 0), f = g[0].d === hoy && g[0].m ? CREW.hace(g[0].m) : '', et = h ? 'a' : 'span';
    const dentro = `<span class="jgT">${b}${f || n ? `<small>${f ? `<span>${f}</span>` : ''}${f && n ? ' · ' : ''}${n ? `<b class="mas">+${n}</b>` : ''}</small>` : ''}</span>${m ? `<span class="jgM">${m}</span>` : ''}`;
    return `<div class="jgI">${a}<${et} class="jgL"${h ? ` href="${esc(h)}"` : ''}>${dentro}</${et}></div>`;
  };
  const cargando = 'Cargando tus puntos…', falla = '<div class="empty">No pudimos cargar tus puntos. Revisa tu señal e intenta de nuevo.</div>';
  /* pinta lo guardado al instante y lo pone al día por detrás */
  const pantalla = (titulo, atras, pinta, luego = () => {}) => {
    const v = () => `${cab(titulo, typeof atras === 'function' ? atras() : atras)}<div class="pad" id="jgC">${datos().total == null ? `<div class="empty">${cargando}</div>` : pinta(datos())}</div>`;
    v.mount = () => { const C = $('#jgC'), listo = () => { CREW.fotos(C); visto(datos().total); luego(); }; if (datos().total != null) listo(); traer(true).then(() => { if (C.isConnected && datos().total != null) { C.innerHTML = pinta(datos()); listo(); } }).catch(() => { if (C.isConnected && datos().total == null) C.innerHTML = falla; }); };
    return v;
  };
  const total = pantalla('Mis puntos', 'perfil', d => {
    const i = nivel(d.total), s = NIV[i + 1];
    return `<div class="cd" style="text-align:center;padding:24px 18px"><p class="disp" style="margin:0;font-size:64px;line-height:1;color:var(--lime)">${miles(d.total)}</p><p class="disp" style="margin:14px 0 0;font-size:21px">${NIV[i][0]}</p>${s ? `<div class="jgB" aria-hidden="true"><i style="width:${Math.round((d.total - NIV[i][1]) / (s[1] - NIV[i][1]) * 100)}%"></i></div><p class="mut" style="margin:10px 0 0;font-size:15px">${`Te faltan ${miles(s[1] - d.total)} para ser ${s[0]}`}</p>` : ''}</div>
    <div class="grid2" style="margin-top:12px"><a class="btn aq" href="#/ganar" style="padding:0 8px">Cómo ganar</a><a class="btn sec" href="#/actividad" style="padding:0 8px">Actividad</a></div>
    <h3 class="k mut" style="margin:24px 0 4px">Niveles</h3>${NIV.map(([n, x], j) => `<div class="jgN${j <= i ? ' si' : ''}${j === i ? ' act' : ''}"><i></i><strong>${n}</strong><span>${miles(x)}</span></div>`).join('')}`;
  });
  const actividad = pantalla('Actividad', () => /^#\/crew/.test(HIST[HIST.length - 2] || '') ? 'crew' : 'juego', d => {
    if (!d.lista.length) return '<div class="empty">Todavía no hay nada. Marca un punto en el mapa o publica en Crew.<br><a class="btn aq" href="#/ganar" style="margin-top:16px">Cómo ganar</a></div>';
    let dia = null; return juntar(d.lista).map(x => (x.d === dia ? '' : `<h3 class="k mut" style="margin:${dia == null ? 6 : 22}px 0 2px">${fechaDia(dia = x.d, d.hoy)}</h3>`) + renglon(x.g, d.hoy)).join('');
  }, () => { ls.set('wa_juego_a', { c: cod(), n: datos().rec || 0 }); puntico(); });
  const ganar = () => `${cab('Cómo ganar', 'juego')}<div class="pad">${[
    [ic('user', 'var(--lime)'), 'Traer a un capitán aprobado', 50, '#/perfil'], [ic('user', 'var(--aqua)'), 'Invitar a alguien que entra', 20, '#/'], [ic('pin', 'var(--lime)'), 'Marcar un punto en el mapa', 10, '#/mapa'], [ic('route', 'var(--lime)'), 'Compartir una ruta hecha por ti', 10, '#/rutas'], [APRENDE.estrella(22, true), 'Cada estrella de la Escuela', 10, '#/aprende'],
    [ic('foto', 'var(--aqua)'), 'Publicar en Crew', 5, '#/crew'], [ANCLA(22, 'var(--gold)'), 'Que tu punto o tu ruta reciba 4 o 5 anclas', 2, '#/mapa'], [ic('wave', 'var(--aqua)'), 'Recibir un Cool o una nota de 8 a 10', 1, '#/crew'], [ic('chat', 'var(--sand)'), 'Comentar o calificar', 1, '#/crew']
  ].map(([i, x, n, h]) => `<a class="jgI" href="${h}">${caja(i)}<span><strong>${x}</strong></span><b>${n}</b></a>`).join('')}
  <p class="mut" style="font-size:14px;line-height:1.45;margin:18px 0 0">Hay un máximo por día. Si algo se borra, sus puntos se restan.</p></div>`;

  /* en Mi perfil */
  const fila = () => { const n = datos().total; return `<a class="cd lnk" href="#/juego" style="margin-top:12px;align-items:center">${ic('wave', 'var(--lime)')}<span style="flex:1"><strong style="display:block">Mis puntos</strong><span class="mut" id="jgNiv" style="font-size:13px">${n == null ? '' : NIV[nivel(n)][0]}</span></span><strong id="jgTot" style="font-size:18px">${n == null ? '' : miles(n)}</strong></a>`; };
  const montarFila = () => traer(true).then(() => { const a = $('#jgTot'), n = datos().total; if (a && n != null) { a.textContent = miles(n); $('#jgNiv').textContent = NIV[nivel(n)][0]; } }).catch(() => {});
  /* la primera vez que alguien da Cool en este celular, se le dice que su nombre se va a ver */
  const avisaCool = () => { if (ls.get('wa_cool_nombre', 0)) return; ls.set('wa_cool_nombre', 1); toast('Quien publicó verá que fuiste tú.'); };
  return { gano, alAbrir, nivelDe: n => NIV[nivel(n)][0], total, actividad, ganar, fila, montarFila, avisaCool, campana, enCrew, puntico };
})();
