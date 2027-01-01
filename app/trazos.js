/* Water App · rutas hechas a mano por los afiliados.
   Se tocan los puntos en el mapa, se les pone nombre y salen para todos (o solo para quien reciba el enlace), sin que nadie las autorice.
   Siempre dicen quién las hizo y que nadie las ha verificado. No cambian la ruta que calcula la app ni lo que sabe el Capitán.
   El celular revisa si cruzan tierra o una zona prohibida (RUTAS.revisar). Para navegarlas pasan a "Revisar mi ruta" con su propio trazado (RT.m).
   Sin señal se ven las últimas que se cargaron, y las nuevas se envían cuando vuelva. Servidor: apps-script/RutasGente.gs.
   Pantallas: #/rutas (lista), #/rutas/nueva (trazar) y #/rutas/RU-… (una ruta). */
const TRAZOS = (() => {
  const css = document.createElement('style');
  css.textContent = `.rtI{display:flex;align-items:center;gap:14px;padding:12px;color:var(--sand);text-decoration:none}.rtI>span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere}.rtI strong{display:block;font-size:17px;line-height:1.25}.rtI small{display:block;color:var(--muted);font-size:16px;margin-top:2px}.rtM{width:72px;height:72px;border-radius:8px;background:#345c82;flex:none;display:block}
.rtV{display:flex;align-items:center;justify-content:center;width:44px;height:44px}.rtV i{width:18px;height:18px;border-radius:50%;background:#fff;border:4px solid #345c82;box-shadow:0 1px 5px rgba(0,0,0,.5)}.rtV.m i{width:14px;height:14px;border-width:2px;background:rgba(255,255,255,.75)}.rtV b{display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;border:2.5px solid #fff;color:#262626;font:800 13px/1 Barlow,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.45)}.rtV.mal i{border-color:var(--coral)}
.mapa.rtE{height:max(230px,calc(100vh - 326px - var(--st) - env(safe-area-inset-bottom)));height:max(230px,calc(100dvh - 326px - var(--st) - env(safe-area-inset-bottom)));border-radius:0}.mapa.rtE .leaflet-container{cursor:crosshair}.mapa.rtD{height:min(46vh,380px);border-radius:0}`;
  document.head.appendChild(css);
  const NUEVA = 'nueva', MAX = 100, ES = /^RU-[a-z0-9]+$/;
  const cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo, nuevoId = () => 'RU-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  const fecha = f => new Date(f).toLocaleDateString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
  const pts = p => p.map(x => ({ lat: x[0], lon: x[1] })), millas = r => RUTAS.largo(pts(r.p));
  let D = null, t = 0, pide = null, enviando = false, mias = false;
  /* lo guardado es de cada persona, como en los puntos. sueltas: las que abrió desde un enlace */
  const datos = () => { const c = cod(); if (!D || D.c !== c) { const g = ls.get('wa_rutas', null); D = { cola: [], lista: [], sueltas: [], ...(g && g.c === c ? g : {}), c }; t = 0; } return D; };
  const guarda = () => ls.set('wa_rutas', D);
  const todas = () => { const d = datos(), en = new Set(d.cola.map(r => r.id)); return [...d.cola.map(r => ({ ...r, mio: true, espera: true })), ...d.lista.filter(r => !en.has(r.id))]; };
  const busca = id => todas().find(r => r.id === id) || datos().sueltas.find(r => r.id === id);

  function traer(fuerza) {
    const d = datos(); if (pide) return pide; if (!S.token || (!fuerza && Date.now() - t < 120000)) return Promise.resolve();
    return pide = api('appRutas', S.token).then(r => { if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos cargar las rutas.'); if (D !== d) return; d.lista = r.lista; const hay = new Set(r.lista.map(x => x.id)); d.sueltas = d.sueltas.filter(x => !hay.has(x.id)); t = Date.now(); guarda(); }).finally(() => { pide = null; });
  }
  async function traerUna(id) {
    const d = datos(), r = await api('appRuta', S.token, id); if (D !== d) return;
    const i = d.lista.findIndex(x => x.id === id); d.sueltas = d.sueltas.filter(x => x.id !== id);
    if (r.ok) { if (i >= 0) d.lista[i] = r.ruta; else d.sueltas = [r.ruta, ...d.sueltas].slice(0, 20); } else if (r.falta) d.lista = d.lista.filter(x => x.id !== id); else throw new Error(r.error);
    guarda();
  }
  /* envía lo pendiente; devuelve el error si el servidor no aceptó la ruta id */
  async function enviar(id) {
    const d = datos(); if (enviando || !S.token || !d.cola.length) return; enviando = true; let error = '';
    try {
      for (const r of d.cola.slice()) {
        const x = await api('appRutaGuardar', S.token, { id: r.id, n: r.n, d: r.d, p: r.p, enl: !!r.enl });
        if (D !== d) return; d.cola = d.cola.filter(y => y.id !== r.id);
        if (x && x.ok) { const i = d.lista.findIndex(y => y.id === r.id), n = { ...(i >= 0 ? d.lista[i] : {}), ...r, mio: true }; if (i >= 0) d.lista[i] = n; else d.lista.unshift(n); }
        else { const e = (x && x.error) || 'No pudimos guardar la ruta.'; if (r.id === id) error = e; else toast(e); }
        guarda();
      }
    } catch (e) { /* sin señal: queda en la cola */ } finally { enviando = false; }
    return error;
  }
  addEventListener('online', () => { if (S.token) enviar(); });

  /* ---------- lista ---------- */
  const mini = p => { const k = Math.cos(p[0][0] * Math.PI / 180), X = p.map(x => x[1] * k), Y = p.map(x => -x[0]), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0, e = 48 / (Math.max(w, h) || 1), q = p.map((_, i) => [(12 + (48 - w * e) / 2 + (X[i] - x0) * e).toFixed(1), (12 + (48 - h * e) / 2 + (Y[i] - y0) * e).toFixed(1)]), u = q[q.length - 1]; return `<svg class="rtM" viewBox="0 0 72 72" aria-hidden="true"><polyline points="${q.join(' ')}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${q[0][0]}" cy="${q[0][1]}" r="5" fill="#00bae4" stroke="#fff" stroke-width="2"/><circle cx="${u[0]}" cy="${u[1]}" r="5" fill="#88e874" stroke="#fff" stroke-width="2"/></svg>`; };
  const ojo = r => !!r.esc || !!(S.datos.usuario.admin && r.rep);
  const estado = r => r.espera ? 'Se publica cuando vuelva la señal' : r.esc ? 'Escondida por reportes' : r.enl ? 'Solo con el enlace' : r.malo ? 'Mal calificada' : '';
  const renglon = r => { const e = estado(r); return `<a class="cd rtI" href="#/rutas/${esc(r.id)}"${ojo(r) ? ' style="border:1.5px solid var(--gold)"' : ''}>${mini(r.p)}<span><strong translate="no">${esc(r.n)}</strong><small>${una(millas(r))} mn${r.lejos != null ? ` · <span>${`a ${una(r.lejos)} mn de ti`}</span>` : ''}</small>${r.mio ? '' : `<small translate="no">${esc(r.q)}</small>`}${e ? `<small style="color:var(--gold)">${e}</small>` : ''}</span>${r.v ? `<span class="row" style="gap:4px;font-size:16px;flex:none">${ANCLA(16, r.malo ? 'var(--li)' : 'var(--gold)')}<span>${r.c}</span></span>` : ''}</a>`; };
  const vLista = () => `${cab('Rutas', 'mapa')}<div class="pad"><a class="btn w" href="#/rutas/${NUEVA}" style="background:var(--limeF);color:#262626">${ic('plus', '#262626', 18)}<span>Crear ruta</span></a><div id="rtC" style="margin-top:14px"></div></div>`;
  function mLista() {
    const C = $('#rtC'); let carga = !datos().lista.length, fallo = false;
    const pinta = () => {
      if (!C.isConnected) return; const T = todas(), hayMias = T.some(r => r.mio), otras = T.some(r => !r.mio); if (!hayMias) mias = false;
      const l = T.filter(r => !mias || r.mio).map(r => ({ ...r, lejos: S.pos ? RUTAS.junto(S.pos, pts(r.p)).d : null }));
      l.sort((a, b) => ojo(b) - ojo(a) || !!a.malo - !!b.malo || (S.pos ? a.lejos - b.lejos : b.f - a.f));
      C.innerHTML = (hayMias && otras ? `<div class="row" style="margin-bottom:12px;gap:8px">${[['Todas', false], ['Mis rutas', true]].map(([x, v]) => `<button type="button" class="ch${v === mias ? ' on' : ''}" data-m="${v ? 1 : ''}" aria-pressed="${v === mias}" style="min-height:44px">${x}</button>`).join('')}</div>` : '')
        + (l.length ? `<div class="list">${l.map(renglon).join('')}</div><p class="mut" style="font-size:15px;line-height:1.45;margin:14px 0 0">Las hacen los afiliados y nadie las ha verificado.</p>` : `<div class="empty">${carga ? 'Cargando las rutas…' : fallo ? 'No pudimos conectarnos. Revisa tu señal e intenta de nuevo.' : 'Todavía no hay rutas. Haz la primera.'}</div>`);
      C.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mias = !!b.dataset.m; pinta(); });
    };
    pinta(); enviar().then(() => traer()).then(() => { carga = false; pinta(); }).catch(() => { carga = false; fallo = true; pinta(); });
  }

  /* ---------- trazar ---------- */
  /* borrador: { id, n, d, enl, p, edita }. Queda guardado por si se cierra la app a medio camino */
  const borrador = () => { const b = ls.get('wa_trazo', null); return b && b.c === cod() ? b : null; };
  const vNueva = () => { const b = borrador(); return `${cab(b && b.edita ? 'Cambiar ruta' : 'Crear ruta', 'rutas')}<div class="mapa rtE"><div></div><button type="button" class="amp" id="rtB">Buscar lugar</button></div><div class="pad">
    <div id="rtT" role="status" style="min-height:66px;padding-top:12px"></div>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn sec" id="rtU" disabled style="flex:1;padding:0 10px">Deshacer</button><button type="button" class="btn" id="rtG" disabled style="flex:1.4;background:var(--limeF);color:#262626">Listo</button></div>
    <button type="button" id="rtX" hidden style="display:block;margin:6px auto 0;min-height:44px;background:none;border:0;color:var(--sand);text-decoration:underline;font:600 15px Barlow,sans-serif;cursor:pointer"></button></div>`; };
  async function mNueva() {
    const caja = document.querySelector('#app .mapa'), B = borrador() || { c: cod(), id: nuevoId(), n: '', d: '', enl: false, p: [] }, atras = []; let rev = null, turno = 0, linea = null, capa = null;
    const bT = $('#rtT'), bU = $('#rtU'), bG = $('#rtG'), bX = $('#rtX');
    try { await cargarMapa(); } catch (e) { if (caja.isConnected) toast('No pudimos cargar el mapa. Revisa tu conexión.'); return; }
    if (!caja.isConnected) return;
    const m = crearMapa(caja.firstElementChild, true, true); m.doubleClickZoom.disable();
    if (B.p.length > 1) m.fitBounds(L.latLngBounds(B.p), { padding: [50, 50], maxZoom: 14, animate: false }); else { const c = B.p[0] ? { lat: B.p[0][0], lon: B.p[0][1] } : S.pos; m.setView(c ? [c.lat, c.lon] : [10.7, -75.2], c ? 13 : 8); }
    capa = L.layerGroup().addTo(m); linea = L.layerGroup().addTo(m); enVivo(m, { boton: true });
    const red = ll => [+ll.lat.toFixed(5), +ll.lng.toFixed(5)];
    const cambia = p => { if (p.length > MAX) return toast('Una ruta puede tener máximo 100 puntos.'); atras.push(B.p); if (atras.length > 60) atras.shift(); B.p = p; al(); };
    const al = () => { ls.set('wa_trazo', B.p.length || B.edita ? B : null); pinta(); revisa(); };
    const trazo = p => { linea.clearLayers(); if (p.length < 2) return; const mal = rev && rev.p === p ? rev.mal : new Set(), o = { interactive: false }; L.polyline(p, { ...o, color: '#fff', weight: 8, opacity: .9 }).addTo(linea); p.slice(1).forEach((x, i) => L.polyline([p[i], x], { ...o, color: mal.has(i) ? '#e5484d' : '#345c82', weight: 4 }).addTo(linea)); };
    const punta = (h, cl) => L.divIcon({ className: '', iconSize: [44, 44], iconAnchor: [22, 22], html: `<div class="rtV${cl || ''}">${h}</div>` });
    function pinta() {
      if (!caja.isConnected) return; const p = B.p, n = p.length; capa.clearLayers(); trazo(p);
      const arrastra = (mk, arma) => { mk.on('drag', e => trazo(arma(red(e.target.getLatLng())))).on('dragend', e => cambia(arma(red(e.target.getLatLng())))); };
      p.forEach((x, i) => {
        const mk = L.marker(x, { draggable: true, zIndexOffset: 1600 + (i === 0 || i === n - 1 ? 200 : 0), icon: punta(i === 0 ? '<b style="background:#00bae4">A</b>' : i === n - 1 ? '<b style="background:#88e874">B</b>' : '<i></i>'), title: i === 0 ? 'Salida' : i === n - 1 ? 'Llegada' : 'Punto ' + (i + 1) }).addTo(capa);
        arrastra(mk, y => p.map((z, k) => k === i ? y : z));
        mk.on('click', () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn dk'; b.style.cssText = 'min-height:44px;padding:0 14px;font-size:14px'; b.textContent = 'Quitar este punto'; b.onclick = () => { m.closePopup(); cambia(p.filter((_, k) => k !== i)); }; L.popup({ closeButton: false, offset: [0, -14] }).setLatLng(x).setContent(b).openOn(m); });
      });
      /* a mitad de cada tramo hay un punto claro: al moverlo, la ruta se dobla por ahí */
      if (n < MAX) p.slice(1).forEach((x, i) => { if (m.latLngToContainerPoint(p[i]).distanceTo(m.latLngToContainerPoint(x)) < 90) return; const mk = L.marker(m.containerPointToLatLng(m.latLngToContainerPoint(p[i]).add(m.latLngToContainerPoint(x)).divideBy(2)), { draggable: true, zIndexOffset: 900, icon: punta('<i></i>', ' m'), title: 'Mueve para doblar la ruta' }).addTo(capa), arma = y => [...p.slice(0, i + 1), y, ...p.slice(i + 1)]; arrastra(mk, arma); mk.on('click', e => cambia(arma(red(e.target.getLatLng())))); });
      const nota = !rev || rev.p !== p ? '' : rev.tierra ? 'El tramo rojo cruza tierra.' : rev.zonas.length ? 'Pasa por una zona que se debe rodear:' : '';
      bT.innerHTML = n < 2 ? `<p style="margin:0;font-size:17px;line-height:1.4"><strong>${n ? 'Ahora toca por dónde sigue.' : 'Toca el mapa donde empieza tu ruta.'}</strong></p>` : `<strong style="font-size:22px">${una(RUTAS.largo(pts(p)))} mn</strong> <span class="mut" style="font-size:16px">${`${n} puntos`}</span><p style="margin:4px 0 0;font-size:16px;line-height:1.35;${nota ? 'color:var(--coral);font-weight:700' : 'color:var(--muted)'}">${nota ? `<span>${nota}</span>${!rev.tierra ? ` <span translate="no">${esc(rev.zonas.join(', '))}</span>` : ''}` : 'Arrastra un punto para moverlo. Tócalo para quitarlo.'}</p>`;
      bU.disabled = !atras.length; bG.disabled = n < 2; bX.hidden = !n; bX.style.display = n ? 'block' : 'none'; bX.textContent = B.edita ? 'Dejarla como estaba' : 'Borrar todo';
    }
    async function revisa() { const p = B.p, v = ++turno; if (p.length < 2) return; const r = await RUTAS.revisar(pts(p)); if (v !== turno || !caja.isConnected) return; rev = { ...r, p }; pinta(); }
    m.on('click', e => cambia([...B.p, red(e.latlng)])); m.on('zoomend', pinta);
    bU.onclick = () => { if (atras.length) { B.p = atras.pop(); al(); } };
    let seguro = false; bX.onclick = () => { if (!seguro && !B.edita) { seguro = true; bX.textContent = 'Toca otra vez para borrar'; return; } seguro = false; if (B.edita) { ls.set('wa_trazo', null); location.hash = '#/rutas/' + B.id; } else cambia([]); };
    $('#rtB').onclick = () => elegirLugar('¿Dónde es tu ruta?', true, l => { if (caja.isConnected) m.setView([l.lat, l.lon], 13); });
    bG.onclick = () => publicar(B, rev && rev.p === B.p ? rev : null);
    al();
  }
  const cerca = x => { const s = RUTAS.SITIOS.map(y => ({ y, d: RUTAS.dist({ lat: x[0], lon: x[1] }, y) })).sort((a, b) => a.d - b.d)[0]; return s.d < 0.8 ? s.y.n : ''; };
  function publicar(B, rev) {
    const a = cerca(B.p[0]), z = cerca(B.p[B.p.length - 1]), idea = a && z && a !== z ? `${a} ${window.WA_LANG === 'en' ? 'to' : 'a'} ${z}`.slice(0, 60) : ''; let enl = !!B.enl;
    const nota = () => enl ? 'Solo la ve quien reciba el enlace. No sale en la lista ni suma puntos.' : 'La ven todos los afiliados, con la fecha y tu apodo de Crew, o tu nombre y la inicial de tu apellido. Ganas 10 puntos.';
    modal(`<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px">Tu ruta</h2><button class="ib" data-close aria-label="Cerrar">✕</button></div>
    ${rev && rev.mal.size ? `<div class="alert" style="margin-top:12px">${ic('shield', 'var(--coral)')}<p style="margin:0;flex:1;font-size:16px;line-height:1.4">${rev.tierra ? 'Parece que un tramo cruza tierra. Revísalo antes de guardarla.' : `<span>Pasa por una zona que se debe rodear:</span> <span translate="no">${esc(rev.zonas.join(', '))}</span>`}</p></div>` : ''}
    <form id="fRt"><label class="f">Nombre de la ruta<input class="in" name="n" maxlength="60" required placeholder="Ej. A Puerto Velero por fuera" value="${esc(B.n || idea)}"></label>
    <label class="f">Qué deben saber los demás (opcional)<textarea class="in" name="d" maxlength="400" placeholder="Ej. Con brisa fuerte, ábrete más de la costa.">${esc(B.d)}</textarea></label>
    <p style="margin:14px 0 8px;font-weight:600;font-size:16px">¿Quién la puede ver?</p><div class="grid2" style="gap:8px">${[['Todos', 0], ['Solo con el enlace', 1]].map(([x, v]) => `<button type="button" class="ch" data-e="${v}" style="min-height:48px;justify-content:center;padding:0 8px">${x}</button>`).join('')}</div>
    <p class="mut" id="rtN" style="font-size:15px;line-height:1.45;margin:10px 0 0;min-height:38px"></p><button class="btn w" style="margin-top:12px;background:var(--limeF);color:#262626"></button></form>`, m => {
      const f = m.querySelector('#fRt'), b = f.querySelector('.btn'), pon = () => { f.querySelectorAll('[data-e]').forEach(x => { const s = !!+x.dataset.e === enl; x.classList.toggle('on', s); x.setAttribute('aria-pressed', s); }); f.querySelector('#rtN').textContent = nota(); b.textContent = B.edita ? 'Guardar cambios' : enl ? 'Guardar ruta' : 'Publicar ruta'; };
      if (f.n.value) f.n.blur(); f.querySelectorAll('[data-e]').forEach(x => x.onclick = () => { enl = !!+x.dataset.e; pon(); }); pon();
      f.oninput = () => { B.n = f.n.value; B.d = f.d.value; ls.set('wa_trazo', B); };
      f.onsubmit = async e => {
        e.preventDefault(); const n = f.n.value.trim(); if (!n) return toast('Ponle un nombre a la ruta.'); b.disabled = true; b.textContent = 'Guardando…';
        const d = datos(), r = { id: B.id, n, d: f.d.value.trim(), p: B.p, enl, q: String(S.datos.usuario.nombre || '').split(' ')[0], v: 0, c: 0, f: B.f || Date.now() };
        d.cola = [...d.cola.filter(x => x.id !== r.id), r]; guarda(); track('ruta-crear', enl ? 'enlace' : 'todos');
        while (enviando) await new Promise(y => setTimeout(y, 200));
        const error = await enviar(r.id); if (error) { toast(error); b.disabled = false; pon(); return; }
        ls.set('wa_trazo', null); m.remove(); const espera = d.cola.some(x => x.id === r.id);
        toast(espera ? 'Sin señal: guardamos tu ruta y se publica cuando vuelva.' : enl ? 'Ruta guardada. Ya puedes compartir el enlace.' : '¡Listo! Ya la ven todos.'); if (!enl && !espera && !B.edita) JUEGO.gano('Gracias por compartir tu ruta');
        location.replace('#/rutas/' + r.id);
      };
    });
  }

  /* ---------- una ruta ---------- */
  const vUna = id => `${cab('Ruta', 'rutas')}<div id="rtU1" data-id="${esc(id)}"></div>`;
  async function mUna(id) {
    const C = $('#rtU1'); let alReves = false;
    const vacio = x => { C.innerHTML = `<div class="empty">${x}<br><a class="btn aq" href="#/rutas" style="margin-top:16px">Ver las rutas</a></div>`; };
    const puntas = r => { const p = pts(alReves ? r.p.slice().reverse() : r.p), a = p[0], z = p[p.length - 1], nom = (x, y) => cerca([x.lat, x.lon]) || y; return { p, o: { ...a, n: nom(a, 'Salida de la ruta') }, d: { ...z, n: nom(z, 'Final de la ruta') } }; };
    async function pinta() {
      const r = busca(id), adm = S.datos.usuario.admin; if (!r) return; const L_ = millas(r), vel = +ls.get('wa_vel', 20) || 20;
      C.innerHTML = `<div class="mapa rtD"><div></div><button type="button" class="amp" id="rtR" style="min-height:44px">Invertir</button></div><div class="pad">
      <h2 translate="no" style="font-size:22px;line-height:1.2;margin:16px 0 0;overflow-wrap:anywhere">${esc(r.n)}</h2>
      <p style="margin:6px 0 0;font-size:16px">${r.mio ? '<span>La hiciste tú</span>' : `<span>La hizo</span> ${r.u ? `<a href="#/crew/${esc(r.u)}" style="color:var(--aqua);font-weight:700" translate="no">${esc(r.q)}</a>` : `<strong translate="no">${esc(r.q)}</strong>`}${r.pj ? ` · <span class="mut">${JUEGO.nivelDe(r.pj)}</span>` : ''}`} · <span class="mut">${fecha(r.f)}</span></p>
      ${estado(r) ? `<p style="margin:8px 0 0;color:var(--gold);font-weight:700;font-size:16px">${r.malo ? 'La comunidad la calificó mal. No te confíes de esta ruta.' : estado(r)}</p>` : ''}
      ${r.d ? `<p translate="no" style="margin:12px 0 0;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere">${esc(r.d)}</p>` : ''}
      <div class="duo"><div><span>Distancia</span><strong>${una(L_)} mn</strong></div><div><span>${`Tiempo a ${vel} nudos`}</span><strong>${durac(L_ / vel)}</strong></div></div>
      <div id="rtA"></div>
      <button type="button" class="btn aq w" id="rtZ" style="margin-top:14px">${ic('mira', '#262626', 18)}<span>Navegar esta ruta</span></button>
      ${r.espera ? '' : `<button type="button" class="btn sec w" id="rtS" style="margin-top:10px">${ic('send', 'var(--sand)', 18)}<span>Compartir</span></button>
      <div style="margin-top:14px;background:var(--ink2);border-radius:8px;padding:12px 14px"><div class="row" style="justify-content:space-between;gap:10px"><strong style="font-size:16px">${r.mio ? 'Así la califican' : r.mv ? 'Tu calificación' : '¿Te sirvió esta ruta?'}</strong><span class="mut" style="font-size:16px;white-space:nowrap">${r.v ? `<span>${r.c}</span> de 5 · ${r.v} ${r.v === 1 ? 'voto' : 'votos'}` : 'Sin calificar'}</span></div>${r.mio ? '' : `<div class="row" id="rtK" style="justify-content:center;gap:4px;margin-top:6px">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n} ${n === 1 ? 'ancla' : 'anclas'}" style="width:46px;height:46px;border:none;background:transparent;cursor:pointer">${ANCLA(32, n <= r.mv ? 'var(--gold)' : 'var(--li)')}</button>`).join('')}</div>`}</div>`}
      <p class="mut" style="margin:14px 0 0;font-size:15px;line-height:1.45">La hizo un afiliado y nadie la ha verificado. No mira la profundidad: confirma con la carta náutica antes de zarpar.</p>
      ${adm && r.rep ? `<div class="cd" style="margin-top:14px;padding:14px;border:1.5px solid var(--gold)"><p class="mut" style="margin:0;font-size:15px" translate="no">${esc(r.quien)}</p>${(r.reportes || []).map(x => `<p translate="no" style="margin:8px 0 0;font-size:16px;color:var(--gold)">${esc(x.n)}: ${esc(x.t || 'Puede estar mal')}</p>`).join('')}<button type="button" class="btn aq w" id="rtO" style="margin-top:12px">Está bien, dejarla</button></div>` : ''}
      ${r.mio ? '<button type="button" class="btn sec w" id="rtC1" style="margin-top:14px">Cambiar ruta</button>' : r.yaRep ? '<p style="margin:14px 0 0;font-size:16px">Ya nos avisaste. Gracias.</p>' : `<form id="rtF" hidden><label class="f">¿Qué está mal? (opcional)<textarea class="in" name="x" maxlength="200" placeholder="Ej. Pasa por encima de un bajo"></textarea></label><button class="btn aq w" style="margin-top:12px">Enviar aviso</button></form><button type="button" class="btn sec w" id="rtP" style="margin-top:14px">Esta ruta está mal</button>`}
      ${r.mio || adm ? '<button type="button" class="btn sec w" id="rtQ" style="margin-top:10px">Quitar ruta</button>' : ''}</div>`;
      const caja = C.querySelector('.mapa'), en = (q, f) => { const e = C.querySelector(q); if (e) e.onclick = () => f(e); };
      let m = null; const dibuja = () => { const x = puntas(r); if (m) m.remove(); caja.querySelectorAll('.loc').forEach(e => e.remove()); const v = document.createElement('div'); caja.firstElementChild.replaceWith(v); m = dibujarRuta(v, x.o, x.d, { pts: x.p, agua: true }, null, true); enVivo(m, { boton: true }); };
      en('#rtR', () => { alReves = !alReves; if (m) dibuja(); });
      cargarMapa().then(() => { if (caja.isConnected) dibuja(); }).catch(() => { caja.hidden = true; });
      RUTAS.revisar(pts(r.p)).then(x => { const A = C.querySelector('#rtA'); if (A) A.innerHTML = avisos(r, x); });
      en('#rtZ', async b => {
        b.disabled = true; const x = puntas(r), v = await RUTAS.revisar(x.p); if (!C.isConnected) return; track('ruta-navegar', id);
        RT.o = x.o; RT.d = x.d; RT.m = { o: x.o, d: x.d, n: r.n, ya: true, tz: { pts: x.p, agua: true, lejos: 0, bajos: v.bajos, mano: true, tierra: v.tierra, fuera: v.fuera } }; location.hash = '#/ruta';
      });
      en('#rtS', async () => {
        track('ruta-compartir', id); const link = `${location.origin}/app/#/rutas/${id}`, txt = `${window.WA_LANG === 'en' ? 'Look at this boating route on Water App' : 'Mira esta ruta en Water App'}: ${r.n} (${una(L_)} mn)`;
        if (navigator.share) { try { await navigator.share({ title: r.n, text: txt, url: link }); } catch (e) {} return; }
        window.open('https://wa.me/?text=' + encodeURIComponent(txt + '\n' + link), '_blank', 'noopener');
      });
      en('#rtC1', () => { const b = borrador(); const abre = () => { ls.set('wa_trazo', { c: cod(), id: r.id, n: r.n, d: r.d, enl: !!r.enl, p: r.p, f: r.f, edita: true }); location.hash = '#/rutas/' + NUEVA; }; if (b && b.p.length && !b.edita) modal(`<h2 class="t" style="font-size:20px">Tienes una ruta sin terminar</h2><p style="line-height:1.45">Si cambias esta, se borra la que estabas trazando.</p><a class="btn aq w" data-close href="#/rutas/${NUEVA}">Terminar la otra</a><button type="button" class="btn sec w" data-close id="rtSi" style="margin-top:10px">Cambiar esta</button>`, m => { m.querySelector('#rtSi').onclick = abre; }); else abre(); });
      const accion = (q, fn, f, dos) => en(q, async b => { if (dos && !b.dataset.si) { b.dataset.si = 1; b.textContent = dos; return; } b.disabled = true; try { const x = await fn(); if (x && !x.ok && !x.falta) throw new Error(x.error); await f(); } catch (e) { toast(e.message); b.disabled = false; } });
      accion('#rtQ', () => { const d = datos(), solo = d.cola.some(x => x.id === id) && !d.lista.some(x => x.id === id); return solo ? null : api('appRutaQuitar', S.token, id); }, () => { const d = datos(); ['cola', 'lista', 'sueltas'].forEach(k => { d[k] = d[k].filter(x => x.id !== id); }); guarda(); toast('Ruta quitada.'); location.replace('#/rutas'); }, 'Toca otra vez para quitarla');
      accion('#rtO', () => api('appRutaOk', S.token, id), async () => { await traerUna(id); pinta(); });
      en('#rtP', b => { b.remove(); const f = C.querySelector('#rtF'); f.hidden = false; f.x.focus(); });
      const F = C.querySelector('#rtF'); if (F) F.onsubmit = async e => { e.preventDefault(); const b = F.querySelector('button'); b.disabled = true; b.textContent = 'Enviando…'; try { const x = await api('appRutaReportar', S.token, id, F.x.value.trim()); if (!x.ok && !x.falta) throw new Error(x.error); track('ruta-reportar'); toast('Gracias por avisar.'); await traerUna(id).catch(() => {}); if (!C.isConnected) return; if (busca(id)) pinta(); else location.replace('#/rutas'); } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Enviar aviso'; } };
      const K = [...C.querySelectorAll('#rtK button')], marca = k => K.forEach((x, i) => { x.innerHTML = ANCLA(32, i < k ? 'var(--gold)' : 'var(--li)'); });
      K.forEach(b => b.onclick = async () => { const n = +b.dataset.n; K.forEach(x => { x.disabled = true; }); marca(n); try { const x = await api('appRutaCalificar', S.token, id, n); if (!x.ok) throw new Error(x.error); track('ruta-calificar', String(n)); toast('¡Gracias por calificar!'); JUEGO.gano('Gracias por calificar'); await traerUna(id).catch(() => {}); if (C.isConnected) { const y = window.scrollY; pinta(); window.scrollTo(0, y); } } catch (e) { toast(e.message); marca(r.mv); K.forEach(x => { x.disabled = false; }); } });
    }
    if (busca(id)) pinta(); else C.innerHTML = '<div class="empty">Cargando la ruta…</div>';
    const antes = JSON.stringify(busca(id)); if ((busca(id) || {}).espera) { await enviar(); if (C.isConnected && JSON.stringify(busca(id)) !== antes) pinta(); return; }
    try { await traerUna(id); } catch (e) { if (C.isConnected && !busca(id)) vacio(e.message); return; }
    if (!C.isConnected) return; if (!busca(id)) return vacio('Esa ruta ya no está.'); if (JSON.stringify(busca(id)) !== antes) pinta();
  }
  /* lo que el celular encontró en el trazado: primero lo grave; el resto sale en "Revisar mi ruta" */
  function avisos(r, x) {
    const z = RUTAS.zonas(pts(r.p)), l = [...(x.tierra ? [['Parece cruzar tierra', 'Mira bien el mapa antes de seguirla.']] : []), ...z.filter(y => y.tipo === 'prohibido').map(y => [y.t, y.d, true]), ...(x.bajos ? [['Arrecifes o bajos', 'La ruta pasa por zona de arrecife o poco fondo. Baja la velocidad y mira la carta náutica.']] : []), ...z.filter(y => y.tipo === 'peligro').map(y => [y.t, y.d])].slice(0, 4);
    return (l.length ? `<div class="alert" style="margin-top:12px">${ic('shield', 'var(--coral)')}<div style="flex:1">${l.map((y, i) => `<p style="margin:${i ? 10 : 0}px 0 0;font-size:16px;line-height:1.4"><strong style="display:block">${y[2] ? '<span>Prohibido</span>: ' : ''}<span>${y[0]}</span></strong><span>${y[1]}</span></p>`).join('')}</div></div>` : '')
      + (x.fuera ? '<p class="mut" style="font-size:15px;margin:10px 0 0">Aquí no tenemos el mapa de la costa: no pudimos revisar si cruza tierra.</p>' : '');
  }
  const vista = a => a === NUEVA ? vNueva() : ES.test(a || '') ? vUna(a) : vLista();
  vista.mount = a => a === NUEVA ? mNueva() : ES.test(a || '') ? mUna(a) : mLista();
  const completa = r => { datos().lista = r.lista; guarda(); };   // los administradores: lo que faltaba (base.js)
  return { completa, vista };
})();
