/* Water App · puntos en el mapa que registran los afiliados.
   Salen para todos apenas se registran y siempre dicen que nadie los ha verificado. No cambian la ruta ni lo que sabe el Capitán.
   Sin señal se ven los últimos que se cargaron, y los nuevos quedan en este celular y se envían cuando vuelva.
   Al acercar el mapa sale el nombre del sitio; quién lo puso, al tocarlo. Quien ayuda gana puntaje, que siempre calcula el servidor (Puntos.gs).
   Marcador cuadrado y oscuro, para que no se confundan con los sitios de la app (redondos) ni parezcan avisos oficiales. */
const PUNTOS = (() => {
  const T = { peligro: ['Peligro', 'aviso', '#f5c451'], fondeo: ['Buen fondeadero', 'anchor', '#bde682'], muelle: ['Muelle o marina', 'pin', '#ebe3d8'], combustible: ['Combustible', 'fuel', '#ebe3d8'], pesca: ['Pesca', 'pez', '#22b5e3'], buceo: ['Buceo o snorkel', 'wave', '#22b5e3'], playa: ['Playa', 'sun', '#bde682'], restaurante: ['Restaurante', 'comer', '#f5c451'], otro: ['Otro', 'idea', '#ebe3d8'] };
  const tipo = p => T[p.t] || T.otro, nombre = p => p.n || tipo(p)[0], cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo;
  const fecha = f => new Date(f).toLocaleDateString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
  let D = null, t = 0, pide = null, enviando = false; const capas = new Set();

  /* lo guardado es de cada persona: si entra otra en el mismo celular, no ve ni envía lo de la anterior */
  const datos = () => { const c = cod(); if (!D || D.c !== c) { const g = ls.get('wa_puntos', null); D = g && g.c === c ? { cola: [], lista: [], ...g } : { c, cola: [], lista: [] }; t = 0; } return D; };
  const guarda = () => ls.set('wa_puntos', D);
  const todos = () => { const d = datos(), ids = new Set(d.lista.map(p => p.id)); return [...d.cola.filter(p => !ids.has(p.id)).map(p => ({ ...p, mio: true, espera: true })), ...d.lista]; };
  const icono = p => L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="pto${p.malo ? ' malo' : ''}" style="border-color:${tipo(p)[2]}${p.espera ? ';opacity:.6' : ''}">${ic(tipo(p)[1], tipo(p)[2], 17)}</div><span class="ptoQ"${p.n ? ' translate="no"' : ''}>${esc(nombre(p))}</span>` });
  const pinta = c => { c.g.clearLayers(); todos().forEach(p => { const m = L.marker([p.lat, p.lon], { icon: icono(p), title: nombre(p), alt: nombre(p), interactive: c.libre, zIndexOffset: p.t === 'peligro' ? 600 : 300 }).addTo(c.g); if (c.libre) m.on('click', () => ver(p.id)); }); };
  const repinta = () => capas.forEach(c => { if (c.m.getContainer().isConnected) pinta(c); else capas.delete(c); });

  function traer(fuerza) {
    const d = datos(); if (pide) return pide; if (!S.token || (!fuerza && Date.now() - t < 120000)) return Promise.resolve();
    return pide = api('appPuntos', S.token).then(r => { if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos cargar los puntos.'); if (D !== d) return; d.lista = r.lista; d.puntaje = r.puntaje || 0; t = Date.now(); guarda(); repinta(); }).finally(() => { pide = null; });
  }
  /* envía lo pendiente; devuelve el error si el servidor no aceptó el punto id */
  async function enviar(id) {
    const d = datos(); if (enviando || !S.token || !d.cola.length) return; enviando = true; let error = '';
    try {
      for (const p of d.cola.slice()) {
        const r = await api('appPuntoGuardar', S.token, { id: p.id, t: p.t, n: p.n, d: p.d, lat: p.lat, lon: p.lon });
        if (D !== d) return;
        d.cola = d.cola.filter(x => x.id !== p.id);
        if (r && r.ok) d.lista.unshift({ ...p, mio: true, rep: 0 }); else { const e = (r && r.error) || 'No pudimos guardar el punto.'; if (p.id === id) error = e; else toast(e); }
        guarda();
      }
    } catch (e) { /* sin señal: queda en la cola */ } finally { enviando = false; repinta(); }
    return error;
  }
  addEventListener('online', () => { if (S.token) enviar(); });

  /* la llama crearMapa: todos los mapas de la app muestran los puntos */
  function capa(m, libre) { const c = { m, libre, g: L.layerGroup().addTo(m) }; capas.add(c); const cerca = () => m.getContainer().classList.toggle('ptoCerca', (m._loaded ? m.getZoom() : 0) >= 13); m.on('zoomend load', cerca); cerca(); pinta(c); traer().catch(() => {}); enviar(); }

  const cabeza = x => `<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px">${x}</h2><button class="ib" data-close aria-label="Cerrar">✕</button></div>`;
  function registrar(centro) {
    elegirEnMapa('¿Dónde está el punto?', centro, l => {
      let sel = '';
      modal(`${cabeza('Marcar punto')}<form id="fPto"><p style="margin:14px 0 8px;font-weight:600;font-size:14px">¿Qué hay ahí?</p>
      <div class="row" style="flex-wrap:wrap;gap:8px">${Object.keys(T).map(k => `<button type="button" class="ch" data-t="${k}" aria-pressed="false" style="min-height:44px;gap:6px">${ic(T[k][1], 'currentColor', 16)}<span>${T[k][0]}</span></button>`).join('')}</div>
      <label class="f">Nombre (opcional)<input class="in" name="n" maxlength="60" placeholder="Ej. Piedra a la salida de la bahía"></label>
      <label class="f">Qué deben saber los demás (opcional)<textarea class="in" name="d" maxlength="300" placeholder="Ej. Con marea baja no se ve. Pasa por fuera."></textarea></label>
      <p class="mut" style="font-size:13px;line-height:1.45;margin:12px 0 0">Lo van a ver todos los afiliados en el mapa, con la fecha y tu apodo de Crew, o tu nombre y la inicial de tu apellido. Ganas 10 puntos por ayudar, y más si lo califican bien.</p>
      <button class="btn aq w" style="margin-top:12px">Publicar punto</button></form>`, m => {
        const f = m.querySelector('#fPto'), b = f.querySelector('.btn');
        f.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { sel = x.dataset.t; f.querySelectorAll('[data-t]').forEach(y => { y.classList.toggle('on', y === x); y.setAttribute('aria-pressed', y === x); }); });
        document.activeElement && document.activeElement.blur();   // que el teclado no tape las opciones
        f.onsubmit = async e => {
          e.preventDefault(); if (!sel) return toast('Elige qué hay en ese punto.');
          b.disabled = true; b.textContent = 'Publicando…';
          const p = { id: 'PT-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(8, '0'), t: sel, n: f.n.value.trim(), d: f.d.value.trim(), lat: l.lat, lon: l.lon, q: String(S.datos.usuario.nombre || '').split(' ')[0], v: 0, f: Date.now() }, d = datos();
          d.cola.push(p); guarda(); track('punto-registrar', sel);
          const error = await enviar(p.id);
          if (error) { toast(error); b.disabled = false; b.textContent = 'Publicar punto'; return; }
          m.remove(); repinta(); toast(d.cola.some(x => x.id === p.id) ? 'Sin señal: guardamos tu punto y se publica cuando vuelva.' : '¡Listo! Ya lo ven todos. Gracias por ayudar.');
        };
      });
    }, 15);
  }

  const ficha = p => `<div class="row" style="gap:12px;align-items:flex-start"><span class="pto" style="border-color:${tipo(p)[2]};width:42px;height:42px;flex:none">${ic(tipo(p)[1], tipo(p)[2], 22)}</span><span style="flex:1;min-width:0"><strong style="display:block;font-size:17px;overflow-wrap:anywhere"${p.n ? ' translate="no"' : ''}>${esc(nombre(p))}</strong>${p.n ? `<span class="mut" style="font-size:14px">${tipo(p)[0]}</span>` : ''}</span></div>${p.d ? `<p translate="no" style="margin:12px 0 0;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere">${esc(p.d)}</p>` : ''}`;
  async function quitar(p, m, b) {
    b.disabled = true; b.textContent = 'Quitando…'; const d = datos();
    try {
      if (d.cola.some(x => x.id === p.id)) d.cola = d.cola.filter(x => x.id !== p.id);
      else { const r = await api('appPuntoQuitar', S.token, p.id); if (!r.ok && !r.falta) throw new Error(r.error); d.lista = d.lista.filter(x => x.id !== p.id); }
      guarda(); repinta(); m.remove(); toast('Punto quitado del mapa.'); return true;
    } catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Quitar del mapa'; }
  }
  function ver(id, luego) {
    const p = todos().find(x => x.id === id); if (!p) return;
    const adm = S.datos.usuario.admin;
    modal(`${cabeza('Punto en el mapa')}<div style="margin-top:14px">${ficha(p)}</div>
    ${p.espera ? '<p class="mut" style="margin:12px 0 0;font-size:14px">Se publica cuando vuelva la señal</p>' : `<div class="row" style="gap:10px;margin-top:12px;align-items:center">${ic('user', 'var(--aqua)', 22)}<span style="flex:1;min-width:0;font-size:15px"><span>Lo puso</span> ${p.u ? `<a href="#/crew/${esc(p.u)}" data-close style="color:var(--aqua);font-weight:700" translate="no">${esc(p.q)}</a>` : `<strong translate="no">${esc(p.q)}</strong>`}${p.pj ? `<span class="mut" style="display:block;font-size:13px">${p.pj} puntos por ayudar</span>` : ''}</span><span class="mut" style="font-size:14px">${fecha(p.f)}</span></div>`}
    <p class="mut" style="margin:8px 0 0;font-size:14px">${coordTxt(p)}</p>
    ${p.espera ? '' : `<div style="margin-top:12px;background:var(--ink2);border-radius:14px;padding:12px 14px"><div class="row" style="justify-content:space-between;gap:10px"><strong style="font-size:15px">${p.mio ? 'Así lo califican' : p.mv ? 'Tu calificación' : '¿Te sirvió este punto?'}</strong><span class="mut" style="font-size:14px;white-space:nowrap">${p.v ? `<span>${p.c}</span> de 5 · ${p.v} ${p.v === 1 ? 'voto' : 'votos'}` : 'Sin calificar'}</span></div>${p.mio ? '' : `<div class="row" id="pVota" style="justify-content:center;gap:4px;margin-top:6px">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n} ${n === 1 ? 'ancla' : 'anclas'}" style="width:46px;height:46px;border:none;background:transparent;cursor:pointer">${ANCLA(32, n <= p.mv ? '#f5c451' : '#777')}</button>`).join('')}</div>`}</div>`}
    ${p.malo ? '<p style="margin:12px 0 0;color:var(--gold);font-weight:700;font-size:14px">La comunidad lo calificó mal. No te confíes de este punto.</p>' : ''}
    ${p.rep ? '<p style="margin:12px 0 0;color:var(--gold);font-weight:700;font-size:14px">Avisaron que este punto puede estar mal o ya no estar.</p>' : ''}
    <p class="mut" style="margin:12px 0 0;font-size:13px;line-height:1.45">Lo puso un afiliado y nadie lo ha verificado. Confirma con la carta náutica y mira bien antes de acercarte.</p>
    ${p.mio || p.yaRep || p.espera ? (p.yaRep ? '<p style="margin:14px 0 0;font-size:14px">Ya nos avisaste. Gracias, lo vamos a revisar.</p>' : '') : `<form id="fRep" hidden><label class="f">¿Qué está mal? (opcional)<textarea class="in" name="x" maxlength="200" placeholder="Ej. Ya no está, o queda más al norte"></textarea></label><button class="btn aq w" style="margin-top:12px">Enviar aviso</button></form><button type="button" class="btn sec w" id="pRep" style="margin-top:14px">Este punto está mal</button>`}
    ${p.mio || adm ? '<button type="button" class="btn sec w" id="pQuita" style="margin-top:10px">Quitar del mapa</button>' : ''}`, m => {
      document.activeElement && document.activeElement.blur();
      const r = m.querySelector('#pRep'), f = m.querySelector('#fRep'), q = m.querySelector('#pQuita');
      m.querySelectorAll('#pVota button').forEach(b => b.onclick = async () => {
        const n = +b.dataset.n, B = [...m.querySelectorAll('#pVota button')], marca = k => B.forEach((x, i) => { x.innerHTML = ANCLA(32, i < k ? '#f5c451' : '#777'); });
        B.forEach(x => { x.disabled = true; }); marca(n);
        try { const x = await api('appPuntoCalificar', S.token, p.id, n); if (!x.ok) throw new Error(x.error); track('punto-calificar', String(n)); await traer(true).catch(() => {}); toast('¡Gracias por calificar!'); if (m.isConnected) { m.remove(); ver(id, luego); } }
        catch (err) { toast(err.message); marca(p.mv); B.forEach(x => { x.disabled = false; }); }
      });
      if (r) r.onclick = () => { r.remove(); f.hidden = false; f.x.focus(); };
      if (f) f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Enviando…'; try { const x = await api('appPuntoReportar', S.token, p.id, f.x.value.trim()); if (!x.ok && !x.falta) throw new Error(x.error); track('punto-reportar'); m.remove(); toast('Gracias por avisar. Lo vamos a revisar.'); traer(true).catch(() => {}); } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Enviar aviso'; } };
      if (q) { let seguro = false; q.onclick = async () => { if (!seguro) { seguro = true; q.textContent = 'Toca otra vez para quitarlo'; return; } if (await quitar(p, m, q) && luego) luego(); }; }
    });
  }

  /* enlace #/mapa/PT-…: centra el mapa en el punto y abre su ficha */
  async function abrir(id, m) {
    const hay = () => todos().find(x => x.id === id);
    if (!hay()) await traer(true).catch(() => {});
    if (!m.getContainer().isConnected) return; const p = hay(); if (!p) return toast('Ese punto ya no está en el mapa.');
    m.setView([p.lat, p.lon], 15, { animate: false }); ver(id);
  }
  /* los puntos que ha puesto una persona, para cualquier perfil. el: dónde va · es: { mio: true }, { cp: ID del capitán } o { u: CU-… de Crew }. Sin puntos no pinta nada. */
  function lista(el, es) {
    if (!el) return; const k = Object.keys(es)[0]; let todo = false;
    const pintaL = () => {
      if (!el.isConnected) return; const l = es[k] ? todos().filter(p => p[k] === es[k]).sort((a, b) => b.f - a.f) : [];
      el.innerHTML = l.length ? `<div class="cd" style="margin-top:12px;padding:14px"><div class="row" style="justify-content:space-between;gap:10px"><strong>Puntos en el mapa</strong><span class="mut" style="font-size:14px">${l.length}</span></div>
      ${l.slice(0, todo ? l.length : 3).map(p => `<a class="row" href="#/mapa/${esc(p.id)}" style="gap:12px;min-height:56px;padding:8px 0;border-top:1px solid #4a4a4a;margin-top:8px;color:inherit;text-decoration:none"><span class="pto" style="border-color:${tipo(p)[2]};flex:none">${ic(tipo(p)[1], tipo(p)[2], 17)}</span><span style="flex:1;min-width:0"><strong style="display:block;font-size:15px;overflow-wrap:anywhere"${p.n ? ' translate="no"' : ''}>${esc(nombre(p))}</strong><span class="mut" style="font-size:13px">${p.n ? `<span>${tipo(p)[0]}</span> · ` : ''}${fecha(p.f)}</span></span>${p.v ? `<span class="row" style="gap:4px;font-size:14px;flex:none">${ANCLA(16, p.malo ? '#777' : '#f5c451')}<span>${p.c}</span></span>` : ''}</a>`).join('')}
      ${l.length > 3 && !todo ? '<button type="button" class="btn sec w" style="margin-top:8px">Ver todos</button>' : ''}</div>` : '';
      const b = el.querySelector('button'); if (b) b.onclick = () => { todo = true; pintaL(); };
    };
    pintaL(); traer().then(pintaL).catch(() => {});
  }

  /* en Mi perfil: mi puntaje y cómo se gana */
  const fila = () => `<button type="button" class="cd lnk" id="misPuntos" style="margin-top:12px;width:100%;align-items:center;font:inherit;color:inherit;text-align:left;cursor:pointer;border:none">${ic('pin', 'var(--lime)')}<strong style="flex:1">Mis puntos por ayudar</strong><strong id="misPuntosN" style="font-size:18px">${datos().puntaje || 0}</strong></button><div id="misPtos"></div>`;
  const montarFila = () => {
    const b = $('#misPuntos'); if (!b) return;
    lista($('#misPtos'), { mio: true });
    traer(true).then(() => { const n = $('#misPuntosN'); if (n) n.textContent = datos().puntaje || 0; lista($('#misPtos'), { mio: true }); }).catch(() => {});
    b.onclick = () => modal(`${cabeza('Puntos por ayudar')}<p class="disp" style="margin:14px 0 0;font-size:44px;line-height:1;color:var(--lime)">${datos().puntaje || 0}</p>
    <ul style="margin:14px 0 0;padding-left:20px;line-height:1.55;font-size:15px"><li>Ganas 10 cada vez que marcas un punto en el mapa, hasta 5 veces al día.</li><li>Ganas 2 más cada vez que alguien le da 4 o 5 anclas.</li><li>Si un punto se quita o lo califican mal, deja de sumar.</li></ul>
    <a class="btn aq w" href="#/mapa" data-close style="margin-top:16px">Ir al mapa</a>`);
  };

  /* pantalla de administradores: primero los reportados */
  const vista = () => S.datos.usuario.admin ? `${cab('Puntos del mapa', 'perfil')}<div class="pad" id="ptAdm"><div class="empty">Cargando los puntos…</div></div>` : `${cab('Puntos del mapa', 'mapa')}<div class="empty">Solo los administradores pueden ver esta lista.</div>`;
  vista.mount = async () => {
    if (!S.datos.usuario.admin) return; const C = $('#ptAdm');
    const pintaLista = () => {
      if (!C.isConnected) return; const l = datos().lista.slice().sort((a, b) => (b.rep > 0 || b.malo) - (a.rep > 0 || a.malo) || b.f - a.f);
      C.innerHTML = l.length ? `<div class="list">${l.map(p => `<div class="cd" style="padding:14px${p.rep || p.malo ? ';border:1.5px solid var(--gold)' : ''}">${ficha(p)}<p class="mut" style="margin:10px 0 0;font-size:13px"><span translate="no">${esc(p.quien || p.q)}</span> · ${fecha(p.f)}${p.v ? ` · <span>${p.c} de 5 · ${p.v} ${p.v === 1 ? 'voto' : 'votos'}</span>` : ''}</p>
      ${(p.reportes || []).map(x => `<p style="margin:8px 0 0;font-size:14px;line-height:1.4;color:var(--gold)" translate="no">${esc(x.n)}: ${esc(x.t || 'Puede estar mal')}</p>`).join('')}
      <div class="row" style="gap:8px;margin-top:12px"><button type="button" class="btn sec" data-ver="${esc(p.id)}" style="flex:1;padding:0 10px;font-size:12px">Ver o quitar</button><a class="btn sec" target="_blank" rel="noopener" href="https://maps.google.com/?t=k&q=${p.lat},${p.lon}" style="flex:1;padding:0 10px;font-size:12px">Ver satélite</a></div>${p.rep ? `<button type="button" class="btn aq w" data-ok="${esc(p.id)}" style="margin-top:8px;font-size:12px">Está bien, dejarlo</button>` : ''}</div>`).join('')}</div>` : '<div class="empty">Todavía nadie ha marcado puntos.</div>';
      C.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => ver(b.dataset.ver, pintaLista));
      C.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => { b.disabled = true; try { const r = await api('appPuntoOk', S.token, b.dataset.ok); if (!r.ok && !r.falta) throw new Error(r.error); await traer(true); pintaLista(); } catch (e) { toast(e.message); b.disabled = false; } });
    };
    try { if (pide) await pide.catch(() => {}); await traer(true); } catch (e) { toast(e.message); }
    pintaLista();
  };
  return { capa, registrar, vista, fila, montarFila, abrir, lista };
})();
