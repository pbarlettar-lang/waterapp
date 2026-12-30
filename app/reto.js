/* Water App · Daily challenge: una pregunta al día, con racha de días seguidos, y práctica por rondas de 10 (#/reto y #/reto/practica).
   La misma pregunta para todos: la escoge el día de Colombia. Cuenta responder, no acertar: así equivocarse no rompe la racha.
   Sin señal también sirve: la respuesta queda en el celular y se envía después (hasta 7 días). Puntos: apps-script/Reto.gs. Preguntas: reto-banco.js. */
const RETO = (() => {
  const css = document.createElement('style');
  css.textContent = `.rtV{opacity:0;transition:opacity .7s}.rtSi .rtV{opacity:1}.rtD{position:relative}.rtS{position:absolute;right:10px;bottom:10px;display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 16px;border:0;border-radius:99px;background:#10303d;color:#fff;font-weight:700;cursor:pointer}
.rtQ{font-size:22px;line-height:1.25;margin:0 0 14px}.rtOp{display:grid;gap:9px;margin-top:14px}.rtOp .apOp{display:flex;align-items:center;justify-content:space-between;gap:10px}.rtR{margin-top:14px;padding:16px;border-radius:18px;background:var(--card);line-height:1.45;border-left:6px solid var(--lime)}.rtR.no{border-color:var(--coral)}.rtR strong{display:block;font-size:18px;margin-bottom:4px}
.rtC{margin-top:12px;padding:18px 16px;border-radius:18px;background:var(--ink2);text-align:center}.rtN{display:flex;align-items:center;justify-content:center;gap:8px;font:400 40px/1 'Bowlby One',sans-serif;color:var(--gold)}.rtSe{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:16px}.rtSe span{font-size:13px;font-weight:700;color:var(--muted)}.rtSe i{display:grid;place-items:center;width:34px;height:34px;margin:5px auto 0;border-radius:50%;background:#444;font-style:normal}.rtSe i.si{background:var(--gold)}.rtSe i.hoy{box-shadow:0 0 0 2px var(--ink2),0 0 0 4px var(--gold)}
.rtP{display:inline-flex;align-items:center;gap:3px;font:400 17px 'Bowlby One',sans-serif;color:var(--gold);flex:none}.jgPa>.rtP{flex:none}.jgPa.rtFa{border:1.5px solid var(--gold)}.rtAv{display:flex;align-items:center;gap:12px;margin:0 0 16px;font-size:15px;font-weight:700}.rtAv i{flex:1;height:8px;border-radius:9px;background:#4a4a4a;overflow:hidden}.rtAv b{display:block;height:100%;border-radius:9px;background:var(--lime)}.rtAv span{flex:none}.rtPr{margin:0 0 10px;font-size:14px;font-weight:700;color:var(--lime)}.rtRe{display:grid;grid-template-columns:96px minmax(0,1fr);gap:14px;padding:14px;align-items:start;font-size:15px;line-height:1.4}.rtRe p{margin:0}.rtRe strong{display:block;margin:4px 0;font-size:16px;color:var(--lime)}.rtMi svg{border-radius:10px!important}.rtCo{display:block;margin:6px auto 0;min-height:44px;padding:0 16px;border:0;background:none;color:var(--sand);font-family:inherit;font-size:15px;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer}@media(prefers-reduced-motion:reduce){.rtV{transition:none}}`;
  document.head.appendChild(css);
  const LLAMA = (s, c = 'var(--gold)') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}" aria-hidden="true" style="flex:none"><path d="M12.8 1.8c.7 3.6-.6 5.6-2.4 7.6-.9-.7-1.3-1.7-1.3-3C6 8.7 4.3 11.6 4.3 14.6 4.3 19 7.7 22.2 12 22.2s7.7-3.2 7.7-7.6c0-5-3.2-7.6-6.9-12.8zM12 20c-2 0-3.500-1.400-3.500-3.400 0-1.900 1.300-3 2.700-5 .3 1.300.9 2 1.900 2.600.4-.5.6-1 .6-1.700 1.200 1.300 1.900 2.500 1.900 4.100 0 2-1.600 3.400-3.600 3.400z"/></svg>`;
  const OK = c => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>`, X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="4" stroke-linecap="round" aria-hidden="true" style="flex:none"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const BASE = 20817, VIEJO = 7;   // BASE: 30 de diciembre de 2026
  const hoy = () => Math.floor((Date.now() - 18e6) / 864e5);   // día de Colombia, igual que juegoDia_ en Juego.gs
  const clave = () => 'wa_reto_' + (S.datos && S.datos.usuario && S.datos.usuario.codigo || '');

  /* lo mío: { desde: primer día, d: una letra por día (S acertó, N falló, - no respondió), pend: respuestas por enviar, t: última vez que contestó el servidor } */
  const mio = () => { const g = ls.get(clave(), null); return g && typeof g.d === 'string' && Array.isArray(g.pend) ? g : { desde: 0, d: '', pend: [], t: 0 }; };
  const dias = (g = mio()) => { const m = new Map(); [...g.d].forEach((c, i) => { if (c !== '-') m.set(g.desde + i, c); }); g.pend.forEach(p => { if (!m.has(p[0])) m.set(p[0], p[2] ? 'S' : 'N'); }); return m; };
  const racha = (m = dias()) => { let d = hoy(), n = 0; if (!m.has(d)) d--; while (m.has(d)) { n++; d--; } return n; };
  const mejor = m => { let b = 0, n = 0, a = null; [...m.keys()].sort((x, y) => x - y).forEach(d => { n = d - 1 === a ? n + 1 : 1; a = d; b = Math.max(b, n); }); return b; };
  let yendo = null;
  function sincronizar() {
    if (yendo) return yendo; const k = clave(), g = mio(); if (!S.token || !S.datos || (!g.pend.length && Date.now() - g.t < 36e5)) return Promise.resolve(false);
    const van = g.pend.slice(0, 10);
    return yendo = api('appReto', S.token, van).then(r => {
      if (!r || !r.ok || clave() !== k) return false;
      const a = mio(); ls.set(k, { desde: r.desde, d: r.d, pend: a.pend.filter(p => !van.some(v => v[0] === p[0])), t: Date.now() }); return van.length > 0;
    }).catch(() => false).finally(() => { yendo = null; });
  }
  function responder(id, ok) {
    const g = mio(), d = hoy(); if (dias(g).has(d)) return; g.pend.push([d, id, ok ? 1 : 0]); g.pend = g.pend.filter(p => p[0] > d - VIEJO); ls.set(clave(), g); track('reto', id + (ok ? ' si' : ' no'));
    (yendo || Promise.resolve()).then(sincronizar).then(si => { if (si) JUEGO.gano('Daily challenge listo'); });
  }

  /* ---------- Inicio: un solo renglón ---------- */
  const nDias = n => n === 1 ? '1 día' : `${n} días`;
  const inicio = () => { const m = dias(), ya = m.has(hoy()), n = racha(m); return `<a class="jgPa${ya ? '' : ' rtFa'}" href="#/reto">${LLAMA(22)}<span><b>Daily challenge</b> · <span>${ya ? 'Listo por hoy' : n ? 'No pierdas tu racha' : 'Responde en 20 segundos'}</span></span>${n ? `<span class="rtP" role="img" aria-label="${`Racha: ${nDias(n)}`}">${n}</span>` : ''}</a>`; };
  const montarInicio = () => { const pon = () => { const e = $('#rtIni'); if (e) e.innerHTML = inicio(); }; sincronizar().then(si => { pon(); if (si) JUEGO.gano('Daily challenge listo'); }); };

  /* ---------- la pregunta ---------- */
  let carga = null;
  const banco = () => window.RETO_BANCO ? Promise.resolve() : carga = carga || new Promise((ok, mal) => { const s = document.createElement('script'); s.src = '/app/reto-banco.js'; s.onload = ok; s.onerror = () => { carga = null; s.remove(); mal(new Error('red')); }; document.head.appendChild(s); });
  const delDia = d => { const L = RETO_BANCO.orden; return L[((d - BASE) % L.length + L.length) % L.length]; };
  /* las respuestas cambian de lugar, pero el mismo día siempre salen igual */
  const mezcla = s => { const o = [0, 1, 2]; let x = s * 7919 + 13; for (let i = 2; i > 0; i--) { x = (x * 1103515245 + 12345) % 2147483648; const j = Math.floor(x / 65536) % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  /* bocina: corta y larga, como en el agua pero más breve */
  let ctx = null;
  function sonar(s) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (ctx) ctx.close(); ctx = new A(); if (ctx.resume) ctx.resume(); let t = ctx.currentTime + .05;
    [...s].forEach(c => { const l = c === '-' ? 2.6 : .55, g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .06); g.gain.setValueAtTime(.22, t + l - .1); g.gain.linearRampToValueAtTime(0, t + l); [185, 233].forEach(h => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(t); o.stop(t + l); }); f.connect(g); g.connect(ctx.destination); t += l + .4; });
  }
  addEventListener('hashchange', () => { if (ctx) { ctx.close(); ctx = null; } });
  const tema = q => RETO_BANCO.TEMAS.find(t => t[0] === q.tema)[1];
  /* e: { q, o (orden), r (posición elegida, null si falta, -1 si ya respondió otro día u otro celular), ok } */
  const pregunta = e => { const { q, o, r } = e, ya = r != null;
    return `<p class="k" style="margin:0 0 6px;color:var(--gold)">${tema(q)}</p><h2 class="rtQ">${q.p}</h2><div class="rtD${ya ? ' rtSi' : ''}">${q.dib()}${q.son ? `<button type="button" class="rtS" data-son>${ic('radio', '#fff', 18)}<span>Escuchar</span></button>` : ''}</div>
    <div class="rtOp">${o.map((k, i) => `<button type="button" class="apOp${ya && k === 0 ? ' si' : ya && i === r ? ' no' : ''}" data-op="${i}"${ya ? ' disabled' : ''}><span>${q.op[k]}</span>${ya && k === 0 ? OK('var(--lime)') : ya && i === r ? X : ''}</button>`).join('')}</div>
    ${ya ? `<div class="rtR${e.ok ? '' : ' no'}" id="rtRes" role="status"><strong>${e.ok ? '¡Eso es!' : 'Esta vez no'}</strong><span>${q.por}</span></div>` : ''}`; };
  const semana = m => { const h = hoy(), l = h - (h + 3) % 7, N = window.WA_LANG === 'en' ? 'MTWTFSS' : 'LMXJVSD'; return `<div class="rtSe" aria-hidden="true">${[...N].map((x, i) => `<span translate="no">${x}<i class="${m.has(l + i) ? 'si' : ''}${l + i === h ? ' hoy' : ''}">${m.has(l + i) ? OK('#2e2e2e') : ''}</i></span>`).join('')}</div>`; };
  const cuadroRacha = () => { const m = dias(), n = racha(m), b = mejor(m), f = 7 - n % 7;
    return `<div class="rtC"><div class="rtN">${LLAMA(38)}<span>${n}</span></div><strong style="display:block;margin-top:8px;font-size:18px">${n === 1 ? 'día de racha' : 'días seguidos'}</strong>${semana(m)}<p class="mut" style="margin:16px 0 0;font-size:15px;line-height:1.45">${n % 7 ? (f === 1 ? 'Vuelve mañana y gana 5 puntos extra' : `En ${f} días ganas 5 puntos extra`) : '¡Semana completa! Ganaste 5 puntos extra'}</p>${b > n ? `<p class="mut" style="margin:4px 0 0;font-size:14px">${`Tu mejor racha: ${nDias(b)}`}</p>` : ''}</div>`; };

  let H = null, E = null, filtro = '', R = null;
  const mensajeReto = q => { const l = S.datos.usuario.link; return window.WA_LANG === 'en' ? `I challenge you: "${WA_T(q.p)}" Answer the Daily challenge on Water App: ${l}` : `Te reto: "${q.p}" Responde el Daily challenge en Water App: ${l}`; };
  function pintaHoy(el) {
    const d = hoy(), q = delDia(d), m = dias(), ya = m.get(d);
    if (!H || H.d !== d || H.c !== clave()) H = { d, c: clave(), q, o: mezcla(d), r: null, ok: false };
    if (ya && H.r == null) { H.r = -1; H.ok = ya === 'S'; }
    el.innerHTML = `${pregunta(H)}${ya ? `${cuadroRacha()}<a class="btn aq w" href="#/reto/practica" style="margin-top:14px">Seguir practicando</a><a class="btn sec w" id="rtAm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(mensajeReto(H.q))}" style="margin-top:10px">${ic('wa', 'currentColor', 18)}<span>Retar a un amigo</span></a><button type="button" class="rtCo" id="rtCo">Copiar enlace</button>` : ''}`;
    if (ya) { $('#rtAm').onclick = () => track('reto-amigo'); $('#rtCo').onclick = async () => { track('reto-amigo', 'copiar'); try { await navigator.clipboard.writeText(S.datos.usuario.link); toast('Enlace copiado.'); } catch (e) { toast('No pudimos copiar el enlace.'); } }; }
  }
  /* ---------- práctica: rondas de 10 ----------
     v: preguntas ya vistas, la más reciente al final. Siempre sale primero lo que no ha salido y después lo más viejo: nada se repite hasta pasar por todo el tema.
     f: las que falló. Hasta 3 vuelven en las rondas siguientes, marcadas "Para repasar", hasta que las acierte. */
  const DE = () => window.WA_LANG === 'en' ? 'of' : 'de';
  const RONDA = 10, REPASO = 3;
  const kPr = () => clave().replace('wa_reto_', 'wa_retopr_');
  const visto = () => { const g = ls.get(kPr(), null); return g && Array.isArray(g.v) && Array.isArray(g.f) ? g : { v: [], f: [] }; };
  const revuelve = L => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function nuevaRonda() {
    const g = visto(), hoyNo = dias().has(hoy()) ? null : delDia(hoy()), L = RETO_BANCO.orden.filter(q => (!filtro || q.tema === filtro) && q !== hoyNo), n = Math.min(RONDA, L.length);
    const rep = revuelve(L.filter(q => g.f.includes(q.id))).slice(0, REPASO), resto = L.filter(q => !rep.includes(q) && !g.f.includes(q.id)), nunca = revuelve(resto.filter(q => !g.v.includes(q.id))), antes = resto.filter(q => g.v.includes(q.id)).sort((a, b) => g.v.indexOf(a.id) - g.v.indexOf(b.id));
    const qs = [...rep, ...nunca, ...antes].slice(0, n); if (qs.length < n) qs.push(...L.filter(q => !qs.includes(q)).slice(0, n - qs.length));
    R = { qs: revuelve(qs), rep: new Set(rep.map(q => q.id)), i: 0, mal: [] }; ponE();
  }
  const ponE = () => { E = { q: R.qs[R.i], o: mezcla(Math.floor(Math.random() * 1e5)), r: null, ok: false }; };
  function anota(q, ok) { const g = visto(); g.v = g.v.filter(x => x !== q.id).concat(q.id); g.f = g.f.filter(x => x !== q.id); if (!ok) { g.f.push(q.id); R.mal.push(q); } ls.set(kPr(), g); }
  const NOTA = '<p class="mut" style="margin:16px 0 0;text-align:center;font-size:13px;line-height:1.45">Practicar no da puntos. No reemplaza el reglamento ni la carta náutica.</p>';
  function pintaPractica(el) {
    if (!R) nuevaRonda(); const n = R.qs.length;
    if (R.i >= n) {
      const b = n - R.mal.length;
      el.innerHTML = `<div class="rtC" style="margin-top:0"><div class="rtN"><span translate="no">${b} ${DE()} ${n}</span></div><strong id="rtFin" tabindex="-1" style="display:block;margin-top:8px;font-size:18px;outline:none">${b === n ? '¡Ronda perfecta!' : b >= n * .7 ? '¡Muy bien!' : b >= n * .4 ? 'Vas aprendiendo' : 'Esta ronda estuvo difícil'}</strong></div>
      <button type="button" class="btn aq w" id="rtOtra" style="margin-top:14px">Otra ronda</button><a class="btn sec w" href="#/" style="margin-top:10px">Salir de la práctica</a>
      ${R.mal.length ? `<h2 style="font-size:20px;line-height:1.25;margin:26px 0 4px">Repasa las que fallaste</h2><p class="mut" style="margin:0 0 12px;font-size:15px;line-height:1.45">Vuelven a salir en otra ronda.</p><div style="display:grid;gap:10px">${R.mal.map(q => `<div class="cd rtRe"><div class="rtMi rtSi" aria-hidden="true">${q.dib()}</div><div><p>${q.p}</p><strong>${q.op[0]}</strong><p class="mut">${q.por}</p></div></div>`).join('')}</div>` : ''}${NOTA}`;
      $('#rtOtra').onclick = () => { nuevaRonda(); pintaPractica(el); scrollTo(0, 0); }; return;
    }
    el.innerHTML = `<div class="chips" style="margin:0 -18px 14px;padding:0 18px 4px">${[['', 'Todo'], ...RETO_BANCO.TEMAS].map(t => `<button type="button" class="ch${filtro === t[0] ? ' on' : ''}" data-tema="${t[0]}" aria-pressed="${filtro === t[0]}">${t[1]}</button>`).join('')}</div>
    <div class="rtAv"><i role="progressbar" aria-label="Avance de la ronda" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${R.i + 1}"><b style="width:${(R.i + (E.r != null ? 1 : 0)) / n * 100}%"></b></i><span translate="no">${R.i + 1} ${DE()} ${n}</span></div>${R.rep.has(E.q.id) ? '<p class="rtPr">Para repasar: antes la fallaste</p>' : ''}
    ${pregunta(E)}${E.r != null ? `<button type="button" class="btn aq w" id="rtSig" style="margin-top:14px">${R.i + 1 < n ? 'Siguiente' : 'Ver resultado'}</button>` : ''}${NOTA}`;
    const s = $('#rtSig'); if (s) s.onclick = () => { const x = el.querySelector('.chips').scrollLeft; R.i++; if (R.i < n) ponE(); pintaPractica(el); scrollTo(0, 0); const c = el.querySelector('.chips'); if (c) c.scrollLeft = x; else $('#rtFin').focus({ preventScroll: true }); };
  }
  const vista = a => `${cab(a === 'practica' ? 'Practicar' : 'Daily challenge', a === 'practica' ? 'reto' : 'inicio')}<div class="pad" id="reto"><div class="empty">Cargando…</div></div>`;
  async function montar(a) {
    const el = $('#reto'), pr = a === 'practica', pinta = () => pr ? pintaPractica(el) : pintaHoy(el);
    try { await banco(); } catch (e) { if (el.isConnected) el.innerHTML = '<div class="empty">No pudimos abrir esta pantalla. Revisa tu señal.</div>'; return; }
    if (!el.isConnected) return; if (pr) R = null;
    el.addEventListener('click', ev => {
      const t = ev.target.closest('[data-tema]'), o = ev.target.closest('[data-op]'), e = pr ? E : H;
      if (ev.target.closest('[data-son]')) return sonar(e.q.son);
      if (t) { filtro = t.dataset.tema; const x = t.parentNode.scrollLeft; R = null; pintaPractica(el); el.querySelector('.chips').scrollLeft = x; return; }
      if (!o || !e || e.r != null) return;
      if (!pr && H.d !== hoy()) return pinta();   // pasó la medianoche con la pantalla abierta
      e.r = Number(o.dataset.op); e.ok = e.o[e.r] === 0;
      if (pr) anota(e.q, e.ok); else responder(e.q.id, e.ok);
      const v = el.querySelector('.rtD'); v.classList.add('rtSi');   // el bote aparece en el mismo dibujo
      pinta(); $('#rtRes').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    });
    pinta(); if (!pr) sincronizar().then(() => { if (el.isConnected && H.r == null && dias().has(H.d)) pinta(); });
  }
  return { inicio, montarInicio, vista, montar };
})();
