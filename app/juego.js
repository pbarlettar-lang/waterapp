/* Water App · el juego: un solo total de puntos por todo lo que la persona aporta, su nivel y su actividad.
   El total siempre lo calcula el servidor (apps-script/Juego.gs); aquí solo se muestra. Pantallas: #/juego, #/actividad y #/ganar.
   Al aportar, la app llama a JUEGO.gano('…'): vuelve a pedir el total y, si subió, sale la tarjeta. Nunca sale durante un SOS. */
const JUEGO = (() => {
  const css = document.createElement('style');
  css.textContent = `.jgAv{width:44px;height:44px;border-radius:12px;background:var(--card);display:grid;place-items:center;flex:none}.jgI{display:flex;align-items:center;gap:12px;min-height:65px;padding:10px 0;border-bottom:1px solid #454545;color:var(--sand);text-decoration:none}.jgI>span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere}.jgI strong{display:block;font-size:16px;line-height:1.25}.jgI small{display:block;color:var(--muted);font-size:14px}.jgI>b{font-family:'Bowlby One',sans-serif;font-weight:400;font-size:17px;color:var(--lime);flex:none}.jgI .crI{width:44px;height:44px;font-size:15px}.jgCa{display:block;text-decoration:none;width:44px;flex:none}.jgCa.dos{position:relative;height:48px}.jgCa.dos .crI{position:absolute;width:33px;height:33px;font-size:12px;border:2px solid var(--ink);box-sizing:border-box;left:0;top:0}.jgCa.dos .crI+.crI{left:auto;top:auto;right:-3px;bottom:0}.jgI .jgL{flex:1;min-width:0;display:flex;align-items:center;gap:12px;color:var(--sand);text-decoration:none;min-height:46px}.jgT{flex:1;min-width:0;line-height:1.35;overflow-wrap:anywhere}.jgT small{margin-top:1px}.jgT .mas{color:var(--lime);font-weight:800}.jgM{flex:none}.jgM .crF{width:46px;height:46px;border-radius:10px}.jgCb{display:flex;align-items:center;gap:8px;margin:14px 18px 0}.jgCb .crSeg{flex:1;margin:0;min-width:0}.jgP{position:absolute;width:11px;height:11px;border-radius:50%;background:var(--coral);border:2px solid var(--ink2);box-sizing:content-box}
.jgB{height:12px;border-radius:9px;background:var(--ink2);margin-top:16px;overflow:hidden}.jgB i{display:block;height:100%;min-width:12px;border-radius:9px;background:var(--lime)}.jgN{display:flex;align-items:center;gap:14px;height:58px;padding:0 14px;border-radius:12px;color:var(--muted)}.jgN strong{flex:1;font-weight:600}.jgN.si{color:var(--sand)}.jgN.act{background:var(--card)}.jgN.act strong{font-weight:800}
#jgGana{position:fixed;left:max(16px,calc((100vw - 528px)/2));right:max(16px,calc((100vw - 528px)/2));bottom:calc(100px + env(safe-area-inset-bottom));z-index:45;display:flex;align-items:center;gap:16px;padding:16px 18px;border-radius:18px;background:var(--lime);color:#2e2e2e;text-decoration:none;box-shadow:0 8px 24px #0008;animation:jgSube .35s ease}#jgGana b{font-family:'Bowlby One',sans-serif;font-weight:400;font-size:34px;line-height:1}#jgGana strong,#jgGana small{display:block;font-size:16px;line-height:1.3}#jgGana small{font-size:14px;margin-top:2px}@keyframes jgSube{from{opacity:0;transform:translateY(24px)}}.jgR{display:inline-block;vertical-align:-3px;margin-left:5px}.jgPf{display:inline-flex;align-items:center;gap:10px;margin-top:12px;color:var(--sand);text-decoration:none;text-align:left}.jgPf strong,.jgPf small{display:block;line-height:1.25}.jgPf small{color:var(--lime);font-weight:700;font-size:14px}.jgF{display:flex;align-items:center;gap:11px;min-height:62px;padding:7px 12px;border-radius:14px;color:var(--sand);text-decoration:none}.jgF>b{width:26px;text-align:center;color:var(--muted);font-size:16px;flex:none}.jgF>b.jgTop{font-family:'Bowlby One',sans-serif;font-weight:400;color:var(--gold);font-size:19px}.jgF>span:not(.crI){flex:1;min-width:0}.jgF strong{display:block;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jgF small{display:block;color:var(--muted);font-size:13px}.jgF em{font:400 16px 'Bowlby One',sans-serif;color:var(--lime);min-width:44px;text-align:right}.jgF .crI{width:42px;height:42px;font-size:14px;flex:none}.jgF.jgMio{background:var(--card)}.jgYo{position:fixed;left:max(12px,calc((100vw - 536px)/2));right:max(12px,calc((100vw - 536px)/2));bottom:calc(98px + env(safe-area-inset-bottom));z-index:20}.jgYo .jgF{background:var(--card);border:2px solid var(--lime);box-shadow:0 8px 24px #0008}.jgAs{display:flex;align-items:center;gap:12px;margin:14px 18px 0;padding:10px 14px;border-radius:14px;background:var(--card);color:var(--sand);text-decoration:none;line-height:1.3}.jgAs small{display:block;color:var(--muted);font-size:13px}.jgPa{display:flex;align-items:center;gap:10px;height:44px;margin-top:12px;padding:0 12px;border-radius:12px;background:var(--card);color:var(--sand);text-decoration:none;font-size:15px}.jgPa>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(max-width:379px){.jgCb{gap:5px;margin-left:12px;margin-right:12px}.jgCb .crSeg a{font-size:12.5px;white-space:nowrap;padding-left:2px;padding-right:2px}.jgCb .ib{width:40px;min-width:40px}}@media(prefers-reduced-motion:reduce){#jgGana{animation:none}}`;
  document.head.appendChild(css);
  const NIV = [['Marinero', 0], ['Timonel', 100], ['Navegante', 300], ['Comodoro', 800], ['Almirante', 2000], ['Leyenda del mar', 5000]];
  /* insignia de cada nivel: sello redondo con costura, como los de la marca. Desde Comodoro va lleno */
  const giro = (n, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n)).join(''), astro = (x, y, r) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * .42 : r; return (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }).join('L')}Z" stroke="none"/>`;
  const galon = n => Array.from({ length: n }, (_, i) => `<path d="M31 ${70 - i * 8}h38" stroke-width="4.5"/>`).join('');
  const SELLO = [
    ['#c9c0b4', '<circle cx="50" cy="31" r="5.5" fill="none"/><path d="M50 37v35M38 46h24M28 56c1 11 10 17 22 17s21-6 22-17" fill="none"/>'],
    ['#22b5e3', `<circle cx="50" cy="50" r="15" fill="none"/><circle cx="50" cy="50" r="4" stroke="none"/>${giro(8, a => `<path d="M50 44V24" transform="rotate(${a} 50 50)"/>`)}`],
    ['#bde682', `<circle cx="50" cy="50" r="19" fill="none" stroke-width="2.5"/>${giro(4, a => `<path d="M50 22l6 22-6 6-6-6z" stroke="none" transform="rotate(${a} 50 50)"/>`)}${giro(4, a => `<path d="M50 35l3.5 11h-7z" stroke="none" transform="rotate(${a + 45} 50 50)"/>`)}`],
    ['#f5c451', astro(50, 38, 14) + galon(2), 1],
    ['#f5c451', astro(33, 36, 9) + astro(50, 31, 10) + astro(67, 36, 9) + galon(3), 1],
    ['#f5797c', '<svg x="22" y="33" width="56" height="34" viewBox="686 376 546 312"><path stroke="none" d="M849.2 675.9C849.2 675.9 903.9 660 945.1 627.1 986.3 594.1 1034.5 610.6 1042.2 628.2 1042.2 628.2 999.8 622.4 1005.1 657.7 1009.8 688.8 1066.7 700.3 1123.7 667.3L1229 381.2C1214.8 379.8 1200.1 379 1184.9 379 989.3 379 781.6 501.8 689.3 663.5 719.3 680 775.5 699.8 849.2 675.9"/></svg>', 1]
  ];
  const sello = (i, px, si = true) => { const [c, d, lleno] = SELLO[i], k = si ? c : '#8d877f', f = si && lleno, t = f ? '#2e2e2e' : k; return `<svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true" style="flex:none;display:block"><circle cx="50" cy="50" r="47" fill="${f ? c : '#262626'}" stroke="${k}" stroke-width="4"/><circle cx="50" cy="50" r="40" fill="none" stroke="${t}" stroke-width="1.8" stroke-dasharray="5 4"/><g fill="${t}" stroke="${t}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`; };
  const nivel = t => NIV.reduce((a, x, i) => t >= x[1] ? i : a, 0), miles = n => Number(n).toLocaleString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { useGrouping: 'always' });
  let D = null, t = 0, pide = null, reloj = 0, texto = '';
  const cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo;
  const datos = () => { const c = cod(); if (!D || D.c !== c) { const g = ls.get('wa_juego', null); D = g && g.c === c ? g : { c, total: null, lista: [] }; t = Math.min(D.tg || 0, Date.now()); } return D; };
  function traer(fuerza) {
    const d = datos(); if (pide) return pide; if (!S.token || !d.c || (!fuerza && Date.now() - t < 6e5)) return Promise.resolve();
    return pide = api('appJuego', S.token).then(r => { if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos cargar tus puntos.'); if (D !== d || d.c !== cod()) return; Object.assign(d, { total: r.total, hoy: r.hoy, lista: r.lista, rec: r.rec || 0 }); t = d.tg = Date.now(); puntico(); ls.set('wa_juego', d); }).finally(() => { pide = null; });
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
  const enCrew = () => { puntico(); traer().catch(() => {}); traerT().then(() => { const E = $('#jgAsc'); if (E) E.innerHTML = ascensos(); }).catch(() => {}); };
  const callado = () => !S.token || S.sos || /^#\/(sos|ripa|senales|ancla|juego|actividad)\b/.test(location.hash);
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
    sigue: (e, g) => { const q = gente(g); return [caras(g, caja(ic('user', 'var(--aqua)'))), `${nombres(q)} <span>${q.n > 1 ? 'empezaron a seguirte' : 'empezó a seguirte'}</span>`, q.v.length === 1 ? '#/crew/' + q.v[0].u : '', '']; },
    etiqueta: (e, g) => [caras(g, caja(ic('user', 'var(--aqua)'))), `${nombres(gente(g))} <span>te etiquetó</span>`, aPost(e), mini(e)],
    nota: (e, g) => { const a = g.filter(x => x.a).map(x => x.a); return [caja(ic('wave', 'var(--gold)')), `<span>${a.length && a.length === g.length ? 'Nota para' : g.length > 1 ? `${g.length} personas calificaron` : 'Calificaron'} ${TU[e.ti]}${a.length === g.length ? ':' : ''}</span>${a.length === g.length ? ` <b>${a.join(', ')}</b>` : ''}`, aPost(e), mini(e)]; },
    anclas: (e, g) => [caja(ANCLA(22, 'var(--gold)')), `<span>${g.length > 1 ? `${g.length} personas calificaron tu punto` : 'Calificaron tu punto'}</span> ${sitio(e)}<span>:</span> <b>${g.map(x => x.a).join(', ')}</b> <span>${g.length === 1 && e.a === 1 ? 'ancla' : 'anclas'}</span>`, '#/mapa/' + e.id, pin(e)],
    punto: (e, g) => [pin(e), g.length > 1 ? `<span>${`Marcaste ${g.length} puntos en el mapa`}</span>` : `<span>Marcaste un punto:</span> ${sitio(e)}`, g.length > 1 ? '#/perfil' : '#/mapa/' + e.id, ''],
    foto: (e, g) => [pin(e), `<span>${g.length > 1 ? `Subiste ${g.length} fotos a un punto:` : 'Subiste una foto a un punto:'}</span> ${sitio(e)}`, '#/mapa/' + e.id, ''],
    ruta: (e, g) => [caja(ic('route', 'var(--lime)')), g.length > 1 ? `<span>${`Compartiste ${g.length} rutas`}</span>` : `<span>Compartiste una ruta:</span> <b translate="no">${esc(e.t)}</b>`, g.length > 1 ? '#/rutas' : '#/rutas/' + e.id, ''],
    anclasR: (e, g) => [caja(ANCLA(22, 'var(--gold)')), `<span>${g.length > 1 ? `${g.length} personas calificaron tu ruta` : 'Calificaron tu ruta'}</span> <b translate="no">${esc(e.t)}</b><span>:</span> <b>${g.map(x => x.a).join(', ')}</b> <span>${g.length === 1 && e.a === 1 ? 'ancla' : 'anclas'}</span>`, '#/rutas/' + e.id, caja(ic('route', 'var(--lime)'))],
    crew: (e, g) => [caja(ic('foto', 'var(--aqua)')), `<span>${g.length > 1 ? `Publicaste ${g.length} veces en Crew` : { foto: 'Publicaste una foto', video: 'Publicaste un video' }[e.ti] || 'Contaste una anécdota'}</span>`, aPost(e), g.length > 1 ? '' : mini(e)],
    reto: e => [caja(ic('star', 'var(--gold)')), `<span>${e.a ? `Completaste ${e.a} días seguidos de Daily challenge` : 'Respondiste el Daily challenge'}</span>`, '#/reto', ''],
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
    return `<div class="cd" style="text-align:center;padding:24px 18px"><div style="display:grid;place-items:center;margin-bottom:14px">${sello(i, 104)}</div><p class="disp" style="margin:0;font-size:52px;line-height:1;color:var(--lime)">${miles(d.total)}</p><p class="disp" style="margin:10px 0 0;font-size:24px">${NIV[i][0]}</p>${s ? `<div class="jgB" aria-hidden="true"><i style="width:${Math.round((d.total - NIV[i][1]) / (s[1] - NIV[i][1]) * 100)}%"></i></div><p class="mut" style="margin:10px 0 0;font-size:15px">${`Te faltan ${miles(s[1] - d.total)} para ser ${s[0]}`}</p>` : ''}</div>
    <a class="btn aq w" href="#/tabla" style="margin-top:12px">Ver posiciones</a><div class="grid2" style="margin-top:10px"><a class="btn sec" href="#/ganar" style="padding:0 8px">Cómo ganar</a><a class="btn sec" href="#/actividad" style="padding:0 8px">Actividad</a></div>
    <h3 class="k mut" style="margin:24px 0 4px">Niveles</h3>${NIV.map(([n, x], j) => `<div class="jgN${j <= i ? ' si' : ''}${j === i ? ' act' : ''}">${sello(j, 42, j <= i)}<strong>${n}</strong><span>${miles(x)}</span></div>`).join('')}`;
  });
  const actividad = pantalla('Actividad', () => /^#\/crew/.test(HIST[HIST.length - 2] || '') ? 'crew' : 'juego', d => {
    if (!d.lista.length) return '<div class="empty">Todavía no hay nada. Marca un punto en el mapa o publica en Crew.<br><a class="btn aq" href="#/ganar" style="margin-top:16px">Cómo ganar</a></div>';
    let dia = null; return juntar(d.lista).map(x => (x.d === dia ? '' : `<h3 class="k mut" style="margin:${dia == null ? 6 : 22}px 0 2px">${fechaDia(dia = x.d, d.hoy)}</h3>`) + renglon(x.g, d.hoy)).join('');
  }, () => { ls.set('wa_juego_a', { c: cod(), n: datos().rec || 0 }); puntico(); });
  /* ---------- tabla de posiciones, rango junto al nombre y "Está pasando" ---------- */
  const COPA = c => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v6a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 15v3M8.5 20.5h7M10 18h4"/></svg>`, IR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  let T = null, tT = 0, pideT = null, cual = 'semana', turno = 0, gira = 0;
  const tabla = () => { const c = cod(); if (!T || T.c !== c) { const g = ls.get('wa_juego_t', null); T = g && g.c === c ? g : { c, semana: null, general: [], yo: {}, rangos: {}, pasa: [] }; tT = Math.min(T.tg || 0, Date.now()); } return T; };
  function traerT(fuerza) {
    const d = tabla(); if (pideT) return pideT; if (!S.token || !d.c || (!fuerza && Date.now() - tT < 6e5)) return Promise.resolve();
    return pideT = api('appJuegoTabla', S.token).then(r => { if (!r || !r.ok) throw new Error('x'); if (T !== d) return; ['semana', 'general', 'yo', 'rangos', 'pasa'].forEach(k => { d[k] = r[k]; }); tT = d.tg = Date.now(); ls.set('wa_juego_t', d); }).finally(() => { pideT = null; });
  }
  /* junto al nombre en el muro: desde Timonel. En el perfil: rango y puntos */
  const rango = u => { const x = u && tabla().rangos[u]; return x && x[0] ? `<span class="jgR" title="${NIV[x[0]][0]}">${sello(x[0], 18)}</span>` : ''; };
  const enPerfil = u => { const x = u && tabla().rangos[u]; return x ? `<a class="jgPf" href="#/tabla">${sello(x[0], 34)}<span><strong>${NIV[x[0]][0]}</strong><small>${`${miles(x[1])} puntos`}</small></span></a>` : ''; };
  const puesto = (x, p) => `<a class="jgF${x.yo ? ' jgMio' : ''}" href="#/crew/${esc(x.u)}"><b class="${p < 4 ? 'jgTop' : ''}">${p}</b>${CREW.cara(x.q, x.av)}<span><strong translate="no">${esc(x.q)}</strong><small>${NIV[x.r][0]}</small></span>${sello(x.r, 28)}<em>${miles(x.n)}</em></a>`;
  const pintaT = () => {
    const d = tabla(); if (!d.semana) return `<div class="empty">${cargando}</div>`; const L = d[cual], m = d.yo[cual];
    return `${L.length ? L.map((x, i) => puesto(x, i + 1)).join('') : '<div class="empty">Esta semana nadie ha sumado todavía. Sé el primero.</div>'}${m && m.p < 7 ? '' : `<div class="jgYo">${m ? puesto(m, m.p) : `<a class="jgF" href="#/ganar"><span><strong>Todavía no sales en la tabla</strong><small>Entra a Crew y gana puntos</small></span><em>${IR}</em></a>`}</div>`}`;
  };
  const posiciones = a => { cual = a === 'general' ? a : 'semana'; return `${cab('Posiciones', 'crew')}<div class="crSeg" style="margin:4px 18px 10px">${[['semana', 'Esta semana'], ['general', 'General']].map(([k, n]) => `<a href="#/tabla${k === 'semana' ? '' : '/general'}" class="${cual === k ? 'on' : ''}"${cual === k ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</div><div class="pad" id="jgTb" style="padding-bottom:120px">${pintaT()}</div>`; };
  posiciones.mount = () => {
    const C = $('#jgTb'), pon = () => { if (C.isConnected) { C.innerHTML = pintaT(); CREW.fotos(C); } }; CREW.fotos(C);
    traerT(true).then(pon).catch(() => { if (C.isConnected && !tabla().semana) C.innerHTML = falla; });
  };
  const copa = () => `<a class="ib" href="#/tabla" aria-label="Posiciones">${COPA('var(--gold)')}</a>`;
  /* ascensos en el muro: un solo renglón, con los más recientes */
  const ascensos = () => { const A = (tabla().pasa || []).filter(x => x.k === 'sube'); if (!A.length) return ''; const a = A[0], n = A.length - 1; return `<a class="jgAs" href="#/tabla">${sello(a.r, 40)}<span><strong translate="no">${esc(a.q)}</strong> <span>${`subió a ${NIV[a.r][0]}`}</span>${n ? `<small>${n === 1 ? 'y 1 persona más subió de rango' : `y ${n} personas más subieron de rango`}</small>` : ''}</span></a>`; };
  /* Inicio: una línea que va cambiando */
  const linea = x => { if (x.k === 'reto') return [COPA('var(--gold)'), `<span>Reto de la semana:</span> <b>${esc(x.t)}</b>`, '#/crew/reto']; const q = `<b translate="no">${esc(x.q || '')}</b>`; return x.k === 'sube' ? [sello(x.r, 24), `${q} <span>${`subió a ${NIV[x.r][0]}`}</span>`, '#/tabla'] : x.k === 'punto' ? [ic(PUNTOS.tipo(x.ti)[1], PUNTOS.tipo(x.ti)[2], 22), `${q} <span>marcó</span> ${sitio(x)}`, '#/mapa/' + x.id] : [ic(x.ti === 'texto' ? 'chat' : 'foto', 'var(--aqua)', 22), `${q} <span>${{ foto: 'publicó una foto', video: 'publicó un video' }[x.ti] || 'contó una anécdota'}</span>`, '#/crew/' + x.id]; };
  /* un aporte de cada tipo por turno; el reto lo trae Crew */
  const novedades = () => { const P = tabla().pasa || [], R = CREW.reto && CREW.reto(), o = []; ['sube', 'crew', 'punto'].forEach(k => P.filter(x => x.k === k).forEach((x, i) => o.push([i, x]))); if (R && R.tema && !(R.fin < Date.now())) o.push([0, { k: 'reto', t: R.tema }]); return o.sort((a, b) => a[0] - b[0]).map(x => x[1]); };
  const pasando = () => { const L = novedades(); if (!L.length) return ''; const [i, t, h] = linea(L[turno % L.length]); return `<a class="jgPa" href="${esc(h)}" aria-label="Está pasando">${i}<span>${t}</span>${IR}</a>`; };
  const montarPasando = () => { clearInterval(gira); const pon = () => { const E = $('#jgPasa'); if (!E) return clearInterval(gira); E.innerHTML = pasando(); }; pon(); traerT().then(pon).catch(() => {}); gira = setInterval(() => { if (document.hidden) return; turno++; pon(); }, 6000); };

  const ganar = () => `${cab('Cómo ganar', 'juego')}<div class="pad">${[
    [ic('user', 'var(--lime)'), 'Traer a un capitán aprobado', 50, '#/perfil'], [ic('user', 'var(--aqua)'), 'Invitar a alguien que entra', 20, '#/perfil'], [ic('pin', 'var(--lime)'), 'Marcar un punto en el mapa', 10, '#/mapa'], [ic('route', 'var(--lime)'), 'Compartir una ruta hecha por ti', 10, '#/rutas'], [APRENDE.estrella(22, true), 'Cada estrella de la Escuela', 10, '#/aprende'], [ic('star', 'var(--gold)'), 'Responder el Daily challenge 7 días seguidos', 5, '#/reto'],
    [ic('foto', 'var(--aqua)'), 'Publicar en Crew', 5, '#/crew'], [ANCLA(22, 'var(--gold)'), 'Que tu punto o tu ruta reciba 4 o 5 anclas', 2, '#/mapa'], [ic('foto', 'var(--lime)'), 'Subir una foto a un punto del mapa', 2, '#/mapa'], [ic('star', 'var(--gold)'), 'Acertar el Daily challenge', 2, '#/reto'], [ic('wave', 'var(--aqua)'), 'Recibir un Cool o una nota de 8 a 10', 1, '#/crew'], [ic('chat', 'var(--sand)'), 'Comentar o calificar', 1, '#/crew']
  ].map(([i, x, n, h]) => `<a class="jgI" href="${h}">${caja(i)}<span><strong>${x}</strong></span><b>${n}</b></a>`).join('')}
  <p class="mut" style="font-size:14px;line-height:1.45;margin:18px 0 0">Hay un máximo por día. Si algo se borra, sus puntos se restan.</p></div>`;

  /* en Mi perfil */
  const fila = () => { const n = datos().total; return `<a class="cd lnk" href="#/juego" style="margin-top:12px;align-items:center"><span id="jgSel">${sello(nivel(n || 0), 40)}</span><span style="flex:1"><strong style="display:block">Mis puntos</strong><span class="mut" id="jgNiv" style="font-size:13px">${n == null ? '' : NIV[nivel(n)][0]}</span></span><strong id="jgTot" style="font-size:18px">${n == null ? '' : miles(n)}</strong></a>`; };
  const montarFila = () => traer(true).then(() => { const a = $('#jgTot'), n = datos().total; if (a && n != null) { a.textContent = miles(n); $('#jgNiv').textContent = NIV[nivel(n)][0]; $('#jgSel').innerHTML = sello(nivel(n), 40); } }).catch(() => {});
  /* la primera vez que alguien da Cool en este celular, se le dice que su nombre se va a ver */
  const avisaCool = () => { if (ls.get('wa_cool_nombre', 0)) return; ls.set('wa_cool_nombre', 1); toast('Quien publicó verá que fuiste tú.'); };
  return { gano, alAbrir, nivelDe: n => NIV[nivel(n)][0], total, actividad, ganar, fila, montarFila, avisaCool, campana, enCrew, puntico, posiciones, copa, rango, enPerfil, traerT, ascensos, pasando, montarPasando };
})();
