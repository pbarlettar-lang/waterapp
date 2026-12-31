/* Crew: mensajes directos. Los mensajes viven en el servidor de Cloudflare (servidor-chat/worker.js) y aquí solo en memoria: no se guardan en el celular.
   Apps Script dice quién soy (appChatPase) y si le puedo escribir a alguien por primera vez (appChatAbrir); lo demás va directo al Worker. */
const CHAT = (() => {
  const css = document.createElement('style');
  css.textContent = `#chH{position:sticky;top:0;z-index:14;background:var(--ink)}.chF{display:flex;gap:10px;align-items:center;margin:0 0 14px}.chF .crBu{flex:1;margin:0;min-width:0}.chI{position:relative;background:var(--ink2);flex:none;width:46px;height:46px}.chN{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;border-radius:8px;background:var(--aquaF);color:#10303d;font-size:14px;font-weight:700;display:grid;place-items:center}
.chL{display:flex;align-items:center;gap:13px;min-height:70px;padding:9px 0;border-bottom:1px solid var(--li);color:var(--sand);text-decoration:none}.chL>span:nth-child(2){flex:1;min-width:0}.chL strong{display:block;font-size:18px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.chL small{display:block;color:var(--muted);font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.chL.nu strong{font-weight:700}.chL.nu small{color:var(--sand);font-weight:600}.chL time{color:var(--muted);font-size:15px;flex:none;text-align:right}.chL .chN{position:static;margin:5px 0 0 auto;width:max-content}
.chH{display:flex;align-items:center;gap:10px;flex:1;min-width:0;color:var(--sand);text-decoration:none;min-height:44px}.chH strong{font-size:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media(max-width:360px){#chH .top{padding-left:12px;padding-right:12px;gap:6px}#chH .sos{padding-left:12px;padding-right:12px}}.chH>:first-child{flex:none}
.chM{display:flex;flex-direction:column;gap:4px;padding:6px 18px 138px}.chM>div,.chM>button{max-width:80%;padding:10px 14px;border-radius:10px;font:inherit;font-size:17px;line-height:1.38;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left;border:0}.chM .chE{align-self:flex-start;background:var(--card);color:var(--sand);border-bottom-left-radius:6px}.chM .chY{align-self:flex-end;background:#1c5f78;color:#fff;border-bottom-right-radius:6px;cursor:pointer}.chM .bo.bo{background:none;border:1px solid #5a5a5a;color:var(--muted);font-style:italic;cursor:default}.chM .va{opacity:.6}.chM p{align-self:center;color:var(--muted);font-size:15px;margin:14px 0 6px}.chM .ma{align-self:flex-end;background:none;color:var(--gold);font-size:16px;padding:4px 0;cursor:pointer}
.chC textarea.in{flex:1;min-width:0;margin:0;min-height:48px;max-height:130px;height:48px;resize:none;padding:12px 16px;border-radius:12px;line-height:1.4}.chC form{align-items:flex-end}.chA{padding:14px 18px;text-align:center}`;
  document.head.appendChild(css);
  const $ = s => document.querySelector(s), cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo;
  const uid = () => 'CM-' + [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  const hora = f => new Date(f).toLocaleTimeString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { hour: 'numeric', minute: '2-digit' });
  const dia = f => { const d = new Date(f), h = new Date(), a = new Date(Date.now() - 864e5); return d.toDateString() === h.toDateString() ? 'Hoy' : d.toDateString() === a.toDateString() ? 'Ayer' : d.toLocaleDateString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'long' }); };
  let P = null, B = null, reloj = 0, ficha = 0; const CON = new Map();   // pase · bandeja · conversaciones
  const salir = () => { P = B = null; CON.clear(); clearTimeout(reloj); ficha++; };

  async function pase(nuevo) {
    const c = cod(); if (!nuevo && P && P.c === c && P.exp - Date.now() > 12e4) return P;
    const r = await api('appChatPase', S.token); if (!r.ok) throw new Error(r.error); if (c !== cod()) throw new Error('Vuelve a intentar.'); return P = { c, url: r.url, pase: r.pase, exp: r.exp };
  }
  async function pide(fn, x, otra) {
    const p = await pase(otra), ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000); let r;
    try { r = await (await fetch(p.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...x, fn, pase: p.pase }), signal: ac.signal })).json(); }
    catch (e) { throw new Error('No pudimos conectarnos. Revisa tu señal e intenta de nuevo.'); } finally { clearTimeout(t); }
    return r.pase && !otra ? pide(fn, x, true) : r;
  }
  const enRuta = r => location.hash.replace(/^#\/?/, '') === 'crew/' + r;
  /* repite mientras esa pantalla esté abierta y a la vista; se va espaciando si no pasa nada */
  function cada(ruta, hacer, base) {
    clearTimeout(reloj); const f = ++ficha, t0 = { n: Date.now() };
    const vuelta = async () => { if (f !== ficha || !enRuta(ruta)) return; const q = Date.now() - t0.n; if (q > 6e5) return; if (document.visibilityState === 'visible') try { if (await hacer()) t0.n = Date.now(); } catch (e) {} if (f === ficha) reloj = setTimeout(vuelta, q > 12e4 ? base * 2.5 : base); };
    reloj = setTimeout(vuelta, base); return () => { if (f !== ficha) return; const dormido = Date.now() - t0.n > 6e5; t0.n = Date.now(); if (dormido) vuelta(); };
  }
  let despertar = () => {}; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && /^#\/crew\/(MS-|mensajes|solicitudes)/.test(location.hash)) despertar(); });

  /* ---------- bandeja ---------- */
  const sinLeer = () => B && B.c === cod() ? B.l.filter(x => x.n).length + B.sol.length : 0;
  const icono = () => `<a class="ib chI" id="chI" href="#/crew/mensajes" aria-label="Mensajes">${ic('send', 'var(--sand)', 21)}${sinLeer() ? `<span class="chN">${sinLeer()}</span>` : ''}</a>`;
  async function traer() { const c = cod(), r = await pide('lista', {}); if (!r.ok) throw new Error(r.error); if (c !== cod()) return false; const h = JSON.stringify([r.l, r.sol]), otro = !B || B.h !== h; B = { c, t: Date.now(), h, l: r.l, sol: r.sol }; return otro; }
  /* al abrir Crew: cuántos tengo sin leer */
  async function globo() { if (B && B.c === cod() && Date.now() - B.t < 45000) return; try { await traer(); const I = $('#chI'); if (I) I.outerHTML = icono(); } catch (e) {} }
  const linea = x => `<a class="chL ${x.n ? 'nu' : ''}" href="#/crew/MS-${esc(x.u.slice(3))}">${CREW.cara(x.q, x.av)}<span><strong translate="no">${esc(x.q)}</strong><small>${x.t == null ? 'Mensaje borrado' : `${x.mia ? '<span>Tú:</span> ' : ''}<span translate="no">${esc(x.t)}</span>`}</small></span><time>${CREW.hace(x.f)}${x.n ? `<span class="chN">${x.n > 19 ? '20+' : x.n}</span>` : ''}</time></a>`;
  function bandejaHTML(sol) {
    if (!B || B.c !== cod()) return '<div class="empty">Cargando…</div>';
    if (sol) return B.sol.length ? `<p class="mut" style="margin:0 0 6px;line-height:1.45">No saben que viste su mensaje hasta que aceptes.</p>${B.sol.map(linea).join('')}` : '<div class="empty">No tienes solicitudes.</div>';
    const S0 = B.sol.length ? `<a class="chL nu" href="#/crew/solicitudes"><span class="ib" style="background:var(--card);flex:none">${ic('user', 'var(--gold)', 21)}</span><span><strong>Solicitudes</strong><small>Personas que no sigues</small></span><span class="chN" style="margin:0">${B.sol.length}</span></a>` : '';
    return S0 + (B.l.length ? B.l.map(linea).join('') : `<div class="empty"><strong style="display:block;color:var(--sand);font-size:19px;margin-bottom:6px">Escríbele a tu gente</strong>Abre el perfil de alguien y toca Mensaje.<br><a class="btn aq" href="#/crew/buscar" style="margin-top:16px">Buscar personas</a></div>`);
  }
  async function bandeja(sol) {
    const L = $('#chB'), pinta = () => { if (L.isConnected) { L.innerHTML = bandejaHTML(sol); CREW.fotos(L); } }; pinta();
    const hacer = async () => { const n = await traer(); if (n) pinta(); return n; }; despertar = cada(sol ? 'solicitudes' : 'mensajes', hacer, 20000);
    try { await traer(); pinta(); } catch (e) { if (L.isConnected && !B) { L.innerHTML = `<div class="empty">${esc(e.message)}<br><button type="button" class="btn" style="margin-top:14px">Reintentar</button></div>`; L.querySelector('button').onclick = () => bandeja(sol); } }
  }

  /* ---------- conversación ---------- */
  const conv = u => { let c = CON.get(u); if (!c) CON.set(u, c = { u, l: [], va: [], est: '', cam: 0, mas: false, per: (B && [...B.l, ...B.sol].find(x => x.u === u)) || CREW.quien(u), txt: '' }); return c; };
  const mensajes = c => {
    let d = ''; const sep = f => { const x = dia(f); if (x === d) return ''; d = x; return `<p><span>${x}</span> ${hora(f)}</p>`; };
    return (c.mas ? '<p><button type="button" class="crL" id="chMas">Ver anteriores</button></p>' : '') + c.l.map(m => sep(m.f) + (m.t == null ? `<div class="${m.mio ? 'chY' : 'chE'} bo">Mensaje borrado</div>` : m.mio ? `<button type="button" class="chY" translate="no" data-m="${esc(m.id)}">${esc(m.t)}</button>` : `<div class="chE" translate="no">${esc(m.t)}</div>`)).join('')
      + c.va.map(m => `<div class="chY ${m.mal ? '' : 'va'}" translate="no">${esc(m.t)}</div>${m.mal ? `<button type="button" class="ma" data-r="${m.id}">No se envió. Toca para reintentar</button>` : ''}`).join('');
  };
  const pie = c => c.est === 'solicitud' ? `<div class="wrap chA"><p style="margin:0 0 12px;line-height:1.45"><strong translate="no">${esc(c.per ? c.per.q : '')}</strong> <span>te quiere escribir.</span></p><div class="grid2" style="gap:10px"><button type="button" class="btn aq" data-s="si">Aceptar</button><button type="button" class="btn sec" data-s="no">Eliminar</button></div><button type="button" class="crL" data-s="bl" style="margin-top:6px">Bloquear o reportar</button></div>`
    : c.est === 'espera' ? '<p class="wrap chA mut" style="margin:0;line-height:1.45">Le enviaste una solicitud. Cuando la acepte, pueden seguir hablando.</p>'
    : c.est === 'ido' ? '<p class="wrap chA mut" style="margin:0">Esta conversación ya no está.</p>'
    : `<form class="wrap row pad" id="chF"><textarea class="in" name="t" rows="1" maxlength="1000" placeholder="Mensaje…" aria-label="Mensaje">${esc(c.txt)}</textarea><button class="ib" aria-label="Enviar" style="background:var(--aquaF);flex:none;width:48px;height:48px">${ic('send', '#10303d')}</button></form>`;
  const cabezaCon = c => `<header class="top"><a class="ib back" href="#/crew/mensajes" aria-label="Volver">${ic('back')}</a><a class="chH" href="#/crew/${esc(c.u)}">${c.per ? `${CREW.cara(c.per.q, c.per.av)}<strong translate="no">${esc(c.per.q)}</strong>` : ''}</a><button type="button" class="ib" id="chO" aria-label="Opciones">•••</button><a class="sos" href="#/sos" aria-label="Botón de pánico SOS">SOS</a></header>`;
  const abajo = () => setTimeout(() => window.scrollTo(0, document.body.scrollHeight)), cerca = () => document.body.scrollHeight - window.scrollY - innerHeight < 160;
  function pintaCon(c, baja) {
    const M = $('#chM'); if (!M || M.dataset.u !== c.u) return; const b = baja || cerca(); M.innerHTML = mensajes(c);
    const K = $('#chP'), k = c.est + (c.per ? c.per.q : ''); if (K.dataset.k !== k) { K.dataset.k = k; K.innerHTML = pie(c); oyePie(c); } const H = $('#chH'), h = c.per ? c.per.q + c.per.av : ''; if (H.dataset.k !== h) { H.dataset.k = h; H.innerHTML = cabezaCon(c); CREW.fotos(H); $('#chO').onclick = () => opciones(c); }
    if (b) abajo();
  }
  async function leer(c, todo) {
    const ult = c.l.length ? c.l[c.l.length - 1].n : 0, r = await pide('leer', { con: c.u, desde: todo ? 0 : ult }); if (r.ido) { c.est = 'ido'; c.l = []; c.va = []; pintaCon(c); return true; } if (!r.ok) throw new Error(r.error);
    if (!todo && ult && r.cam !== c.cam) return leer(c, true);
    const ya = new Set(c.l.map(m => m.id)), n = r.l.filter(m => !ya.has(m.id)), cambio = !!n.length || r.est !== c.est || todo || (r.per && (!c.per || r.per.q !== c.per.q || r.per.av !== c.per.av));
    if (todo || !ult) { c.l = r.l; c.mas = r.mas; } else c.l.push(...n); c.cam = r.cam; c.est = r.est; if (r.per) c.per = r.per; const en = new Set(c.l.map(m => m.id)); c.va = c.va.filter(m => !en.has(m.id)); if (n.length) B = B && { ...B, t: 0 };
    if (cambio) pintaCon(c, n.some(m => m.mio)); return !!n.length;
  }
  async function enviar(c, m, acepto) {
    m.mal = false; pintaCon(c, true);
    try {
      let r = await pide('enviar', { con: c.u, id: m.id, t: m.t });
      if (r.abrir) {
        const a = await api('appChatAbrir', S.token, c.u, m.t, acepto === true);
        if (a.reglas) { m.mal = true; pintaCon(c); return modal(`${CREW.cabeza('Antes de escribir')}<form>${CREW.acepta()}<button class="btn aq w" style="margin-top:14px">Enviar</button></form>`, x => { document.activeElement.blur(); x.querySelector('form').onsubmit = e => { e.preventDefault(); if (e.target.acepta && !e.target.acepta.checked) return toast('Acepta las reglas para escribir.'); x.remove(); enviar(c, m, true); }; }); }
        if (!a.ok) { c.va = c.va.filter(y => y !== m); c.txt = m.t; if (a.falta) c.est = 'ido'; else { const K = $('#chP'); if (K) K.dataset.k = ''; } pintaCon(c); return toast(a.error); }
        r = await pide('enviar', { con: c.u, id: m.id, t: m.t, abrir: a.abrir });
      }
      if (r.ido) { c.est = 'ido'; c.va = []; return pintaCon(c); } if (r.espera) { c.va = c.va.filter(y => y !== m); c.est = 'espera'; pintaCon(c); return toast(r.error); } if (!r.ok) throw new Error(r.error);
      track('crew-mensaje', r.est === 'espera' ? 'solicitud' : ''); c.va = c.va.filter(y => y !== m); if (!c.l.some(y => y.id === r.m.id)) { c.l.push(r.m); c.l.sort((x, y) => x.n - y.n); } c.est = r.est; if (B) B.t = 0; pintaCon(c, true); despertar();
    } catch (e) { m.mal = true; pintaCon(c, true); toast(e.message); }
  }
  function oyePie(c) {
    const F = $('#chF');
    if (F) {
      const T = F.t, alto = () => { T.style.height = '48px'; T.style.height = Math.min(130, T.scrollHeight) + 'px'; }; T.oninput = () => { c.txt = T.value; alto(); despertar(); }; if (c.txt) alto();
      T.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); F.requestSubmit(); } };
      F.onsubmit = e => { e.preventDefault(); const t = T.value.trim(); if (!t) return; if (c.est !== 'abierta' && c.va.length) return; T.value = c.txt = ''; alto(); T.focus(); const m = { id: uid(), t }; c.va.push(m); enviar(c, m); };
    }
    document.querySelectorAll('#chP [data-s]').forEach(b => b.onclick = async () => {
      if (b.dataset.s === 'bl') return opciones(c); const si = b.dataset.s === 'si'; b.disabled = true;
      try { const r = await pide('responder', { con: c.u, si }); if (!r.ok && !r.ido) throw new Error(r.error); track('crew-solicitud', si ? 'si' : 'no'); if (B) { B.t = 0; B.sol = B.sol.filter(x => x.u !== c.u); } if (si) { c.est = 'abierta'; pintaCon(c, true); } else { CON.delete(c.u); location.hash = '#/crew/mensajes'; } } catch (e) { toast(e.message); b.disabled = false; }
    });
  }
  /* tocar dos veces para confirmar */
  const seguro = (b, texto, hacer) => b.onclick = async () => { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.firstElementChild.textContent = texto; return; } b.disabled = true; try { await hacer(); } catch (e) { toast(e.message); b.disabled = false; } };
  const fuera = c => { CON.delete(c.u); if (B) { B.t = 0; B.l = B.l.filter(x => x.u !== c.u); B.sol = B.sol.filter(x => x.u !== c.u); } location.hash = '#/crew/mensajes'; };
  function opciones(c) {
    modal(`${CREW.cabeza('Opciones')}${c.l.length ? '<button type="button" class="crO" id="chRe" style="margin-top:10px"><span>Reportar</span><small>El equipo de Water Pro verá los últimos mensajes de esta conversación</small></button>' : ''}<button type="button" class="crO" id="chBl" style="margin-top:10px"><span>Bloquear</span><small>No se podrán escribir ni ver en Crew. No le avisamos</small></button>${c.l.length ? '<button type="button" class="crO" id="chEl" style="margin-top:10px"><span>Eliminar conversación</span><small>Se quita solo para ti</small></button>' : ''}`, m => {
      document.activeElement && document.activeElement.blur(); const R = m.querySelector('#chRe'), E = m.querySelector('#chEl');
      if (R) R.onclick = () => { m.remove(); reportar(c); };
      seguro(m.querySelector('#chBl'), 'Toca otra vez para bloquear', async () => { const r = await api('appChatBloquear', S.token, c.u); if (!r.ok) throw new Error(r.error); track('crew-chat-bloquear'); CREW.olvida(c.u); m.remove(); fuera(c); toast('Listo. Ya no se pueden escribir.'); });
      if (E) seguro(E, 'Toca otra vez para eliminar', async () => { const r = await pide('quitar', { con: c.u }); if (!r.ok) throw new Error(r.error); m.remove(); fuera(c); toast('Conversación eliminada.'); });
    });
  }
  const reportar = c => modal(`${CREW.cabeza('¿Qué pasa?')}<div style="margin-top:12px">${CREW.MOTIVOS.map(t => `<button type="button" class="crO" data-mo="${t}">${t}</button>`).join('')}</div>`, m => {
    document.activeElement && document.activeElement.blur();
    m.querySelectorAll('[data-mo]').forEach(b => b.onclick = async () => { m.querySelectorAll('button').forEach(y => y.disabled = true); try { const r = await api('appChatReportar', S.token, c.u, b.dataset.mo); if (!r.ok) throw new Error(r.error); track('crew-chat-reportar'); m.remove(); toast('Gracias. El equipo la revisa. Si quieres, también puedes bloquear a esta persona.'); } catch (e) { toast(e.message); m.querySelectorAll('button').forEach(y => y.disabled = false); } });
  });
  async function conversacion(u) {
    const c = conv(u); $('#chP').dataset.k = '?'; $('#chH').dataset.k = '?'; pintaCon(c, true);
    $('#chM').onclick = e => {
      const r = e.target.closest('[data-r]'), m = e.target.closest('[data-m]'), a = e.target.closest('#chMas'); if (r) { const x = c.va.find(y => y.id === r.dataset.r); if (x) enviar(c, x); return; }
      if (a) { a.disabled = true; return pide('leer', { con: u, antes: c.l[0].n }).then(r => { if (!r.ok) throw new Error(r.error); const h = document.body.scrollHeight - window.scrollY; c.l.unshift(...r.l); c.mas = r.mas; $('#chM').innerHTML = mensajes(c); window.scrollTo(0, document.body.scrollHeight - h); }).catch(e => { toast(e.message); a.disabled = false; }); }
      if (m) modal(`${CREW.cabeza('Tu mensaje')}<button type="button" class="crO" style="margin-top:10px"><span>Borrar para los dos</span><small>Desaparece de la conversación</small></button>`, w => seguro(w.querySelector('.crO'), 'Toca otra vez para borrar', async () => { const r = await pide('borrar', { con: u, id: m.dataset.m }); if (!r.ok) throw new Error(r.error); const x = c.l.find(y => y.id === m.dataset.m); if (x) x.t = null; w.remove(); pintaCon(c); }));
    };
    despertar = cada('MS-' + u.slice(3), () => leer(c), 4000);
    try { await leer(c, !c.l.length); if (!c.per) { const r = await api('appCrew', S.token, 0, u); if (r.ok) c.per = r.persona; else c.est = 'ido'; pintaCon(c, true); } }
    catch (e) { const M = $('#chM'); if (M && M.dataset.u === u && !c.l.length) { M.innerHTML = `<p style="font-size:17px;text-align:center">${esc(e.message)}<br><button type="button" class="btn" style="margin-top:14px">Reintentar</button></p>`; M.querySelector('button').onclick = () => conversacion(u); } }
  }

  /* ---------- administradores: conversaciones reportadas ---------- */
  async function reportes(C) {
    let L; try { const r = await api('appChatReportes', S.token); if (!r.ok || !C.isConnected) return; L = r.lista; } catch (e) { return; }
    C.innerHTML = L.length ? `<h2 class="disp" style="font-size:19px;margin:26px 0 0">Conversaciones reportadas</h2>${L.map((x, i) => `<div class="cd" data-i="${i}" style="margin-top:14px"><p style="margin:0;line-height:1.45"><strong translate="no">${esc(x.qde || 'Alguien')}</strong> <span>reportó a</span> <strong translate="no">${esc(x.qcontra || 'Alguien')}</strong></p><p style="margin:4px 0 10px;color:var(--gold);font-size:16px">${esc(x.mot)}</p><div style="max-height:260px;overflow:auto">${x.l.map(m => `<p style="margin:6px 0;line-height:1.4;overflow-wrap:anywhere"><strong translate="no">${esc((m.suyo ? x.qcontra : x.qde) || 'Alguien')}:</strong> ${m.t == null ? '<span class="mut">Mensaje borrado</span>' : `<span translate="no">${esc(m.t)}</span>`}</p>`).join('')}</div><div class="grid2" style="margin-top:12px;gap:8px"><button type="button" class="btn aq" data-c="ok" style="padding:0 8px;font-size:14px">Está bien</button><button type="button" class="btn sec" data-c="suspender" style="padding:0 8px;font-size:14px">Suspender</button></div></div>`).join('')}` : '';
    C.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => { if (b.dataset.c === 'suspender' && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro?'; return; } const d = b.closest('[data-i]'); d.querySelectorAll('button').forEach(y => y.disabled = true); try { const r = await api('appChatResolver', S.token, L[d.dataset.i].id, b.dataset.c); if (!r.ok) throw new Error(r.error); d.remove(); if (!C.querySelector('[data-i]')) C.innerHTML = ''; } catch (e) { toast(e.message); d.querySelectorAll('button').forEach(y => y.disabled = false); } });
  }

  const es = a => a === 'mensajes' || a === 'solicitudes' || /^MS-[a-f0-9]{18}$/.test(a);
  const vista = a => { if (a === 'mensajes' || a === 'solicitudes') return `${cab(a === 'mensajes' ? 'Mensajes' : 'Solicitudes', a === 'mensajes' ? 'crew' : 'crew/mensajes', '<a class="sos" href="#/sos" aria-label="Botón de pánico SOS">SOS</a>')}<div class="pad" id="chB">${bandejaHTML(a !== 'mensajes')}</div>`; const u = 'CU-' + a.slice(3); return `<div id="chH"></div><div class="chM" id="chM" data-u="${u}" role="log" aria-live="polite"><p>Cargando…</p></div><div class="composer chC" id="chP"></div>`; };
  const montar = a => a === 'mensajes' ? bandeja() : a === 'solicitudes' ? bandeja(true) : conversacion('CU-' + a.slice(3));
  return { es, vista, montar, icono, globo, reportes, salir };
})();
