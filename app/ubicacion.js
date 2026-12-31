/* Water App · Dónde está el bote, para la marina que lo cuida (bitácora del bote).
   - Apagado de entrada. Lo prenden y lo apagan el dueño o el capitán; la marina solo puede pedirlo. Todo lo decide el servidor (appBitaUbicar).
   - La posición sale del celular de quien dice "voy a bordo", con la app abierta: así nadie comparte la suya si no va en el bote.
   - wa_ubi: el bote que este celular está compartiendo. Se suelta al volver, al parar, al salir de la cuenta o a las 24 horas. */
const UBI = (() => {
  const nom = t => `<span translate="no">${esc(t)}</span>`, yo = () => (S.datos && S.datos.usuario && S.datos.usuario.codigo) || '';
  let v = null, yendo = false, reloj = 0, mapa = null;
  const marinas = s => s.gente.filter(x => x.rol === 'marina' && !x.espera), con = s => marinas(s).filter(x => x.ubi === 'si');
  const activo = ref => { v = v || ls.get('wa_ubi', null); if (v && Date.now() - v.t0 > 864e5) soltar(); return !!(v && v.ref === ref && (!yo() || v.yo === yo())); };
  const soltar = () => { v = null; ls.set('wa_ubi', null); };
  const hace = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 2 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h ${m % 60} min`; };

  /* ---------- mandar la posición ---------- */
  const leer = () => new Promise((si, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(si, no, { enableHighAccuracy: true, maximumAge: 30000, timeout: 25000 }) : no({ code: 2 }));
  async function mandar(primera) {
    if (!v || yendo || !S.token) return; yendo = true; const ref = v.ref;
    try {
      const g = await leer(); if (!v || v.ref !== ref) return;
      if (g.coords.accuracy > 500) { v.mal = true; return; }   // ubicación por antenas: engañaría a quien mira
      const r = await api('appBitaUbicar', S.token, ref, { que: 'punto', lat: +g.coords.latitude.toFixed(5), lon: +g.coords.longitude.toFixed(5), hace: Math.max(0, Math.round((Date.now() - g.timestamp) / 1000)) });
      if (!v || v.ref !== ref) return;
      if (r.ido || (r.ok && !r.activo)) { soltar(); toast('Ya no compartes la ubicación del bote.'); if (/^#\/bitacora/.test(location.hash)) render(); return; }
      if (r.ok) { v.ult = Date.now(); v.mal = false; }
    } catch (e) { if (e && e.code === 1) { soltar(); toast('Tu celular no deja usar la ubicación. Actívala en los ajustes.'); if (/^#\/bitacora/.test(location.hash)) render(); } else if (v) { v.mal = true; if (primera) toast('Todavía no pudimos leer tu ubicación. Seguimos intentando.'); } }
    finally { yendo = false; if (v) ls.set('wa_ubi', v); }
  }
  const pulso = () => { if (v && !document.hidden && activo(v.ref) && Date.now() - (v.ult || 0) > 110000) mandar(); };
  setInterval(pulso, 30000); document.addEventListener('visibilitychange', pulso); setTimeout(() => { v = v || ls.get('wa_ubi', null); pulso(); }, 1200);   // ls nace después que este archivo
  const empezar = async ref => { v = { ref, yo: yo(), t0: Date.now(), ult: 0 }; ls.set('wa_ubi', v); ls.set('wa_ubi_si', yo()); await mandar(true); };

  /* ---------- en la pantalla del bote ---------- */
  const caja = (t, d, bts, c) => `<div class="cd" style="margin-top:10px;${c ? `border-left:4px solid ${c}` : ''}"><div class="row" style="gap:12px;align-items:center">${ic('pin', 'var(--aqua)')}<span style="flex:1;min-width:0"><strong style="display:block">${t}</strong><span class="mut" style="font-size:14px;line-height:1.4">${d}</span></span></div>${bts || ''}</div>`;
  const bt = (k, t, c) => `<button type="button" class="btn ${c || 'aq'} w" data-u="${k}" style="margin-top:12px">${t}</button>`;
  const verla = (b, p) => `<a class="btn aq w" href="#/bitacora/ubica-${esc(b.ref)}" style="margin-top:12px">Ver en el mapa</a>`;
  function tarjeta(b, s) {
    const u = s.ubi || {}, fuera = b.donde && b.donde.e === 'fuera', p = fuera && u.p;
    if (b.rol === 'marina') {
      if (p) return caja('Dónde está el bote', `<span>Última ubicación:</span> <span>${hace(p.t)}</span>`, verla(b), 'var(--lime)');
      if (u.e === 'si') return caja('Puedes ver dónde está', fuera ? 'Todavía no han compartido la ubicación de esta salida.' : 'La ves aquí cuando el bote esté afuera.', fuera ? bt('pedir', 'Pedir que la compartan', 'sec') : '');
      return u.e === 'pide' ? caja('Pediste ver dónde está el bote', 'Falta que el dueño o el capitán lo permita.') : caja('¿Necesitas saber dónde está?', 'El dueño o el capitán deciden si la puedes ver.', bt('pedir', 'Pedir ubicación', 'sec'));
    }
    if (!con(s).length || !fuera) return '';
    const q = con(s).map(x => nom(x.nombre)).join(', ');
    if (activo(b.ref)) return caja('Compartes la ubicación del bote', `<span>La ve</span> ${q}. <span>Deja la app abierta: si la cierras, queda la última.</span>`, (p ? verla(b) : '') + bt('parar', 'Dejar de compartir', 'sec'), 'var(--lime)');
    return caja(p ? 'Dónde está el bote' : '¿Vas a bordo?', p ? `<span>Última ubicación:</span> <span>${hace(p.t)}</span>` : `<span>Comparte tu ubicación con</span> ${q} <span>mientras el bote esté afuera.</span>`, (p ? verla(b) : '') + bt('va', 'Compartir mi ubicación', p ? 'sec' : 'aq'));
  }
  /* un permiso por marina, en "Quién lleva la bitácora" */
  const permisos = s => marinas(s).map(x => `<label class="cd row" style="margin-top:8px;gap:12px;align-items:center;min-height:60px;cursor:pointer">${ic('pin', x.ubi === 'si' ? 'var(--lime)' : 'var(--muted)')}<span style="flex:1;min-width:0"><strong style="display:block"><span translate="no">${esc(x.nombre)}</span> <span>puede ver dónde está el bote</span></strong><span class="mut" style="font-size:14px;line-height:1.4">Solo cuando está afuera y quien va a bordo comparte su ubicación.</span></span><input type="checkbox" role="switch" data-ub="${esc(x.id)}" ${x.ubi === 'si' ? 'checked' : ''} style="width:26px;height:26px;flex:none"></label>`).join('');
  /* al anotar que salió: la decisión es de quien va a bordo. Viene marcada solo si la vez pasada dijo que sí en este celular */
  const casilla = (b, s) => b.rol === 'marina' || !s || !con(s).length ? '' : `<label class="cd row" style="gap:12px;margin-top:14px;cursor:pointer;align-items:center"><input type="checkbox" name="ubica" ${ls.get('wa_ubi_si', '') === yo() ? 'checked' : ''} style="width:24px;height:24px;flex:none"><span style="line-height:1.4"><strong style="display:block">Voy a bordo: compartir mi ubicación</strong><span style="font-size:14px"><span>La ven el dueño, el capitán y</span> ${con(s).map(x => nom(x.nombre)).join(', ')} <span>hasta que anotes que arribó. Deja la app abierta.</span></span></span></label>`;

  /* f.hacer(botón, llamada, aviso) guarda la respuesta; f.pinta() vuelve a dibujar */
  function botones(c, ref, f) {
    const pide = (b, d, t) => f.hacer(b, () => api('appBitaUbicar', S.token, ref, d), t);
    c.querySelectorAll('[data-u]').forEach(b => b.onclick = async () => {
      const k = b.dataset.u;
      try {
        if (k === 'pedir') await pide(b, { que: 'pedir' }, 'Listo, ya les preguntamos');
        else if (k === 'parar') { soltar(); ls.set('wa_ubi_si', ''); await pide(b, { que: 'parar' }, 'Dejaste de compartir'); }
        else { b.disabled = true; b.textContent = 'Buscando tu ubicación…'; await empezar(ref); if (activo(ref)) await f.traer(); }
      } catch (e) {} f.pinta();
    });
    c.querySelectorAll('[data-ub]').forEach(b => b.onchange = async () => { const si = b.checked; try { await pide(b, { que: si ? 'si' : 'no', id: b.dataset.ub }, si ? 'Listo, ya le avisamos' : 'Ya no la puede ver'); track('bitacora-ubicacion', si ? 'si' : 'no'); } catch (e) {} f.pinta(); });
    c.querySelectorAll('[data-up]').forEach(b => b.onclick = async () => { const si = b.dataset.up === 'si'; try { await f.hacer(b, () => api('appBitaUbicar', S.token, b.dataset.ref, { que: b.dataset.up, id: b.dataset.id }), si ? 'Listo, ya le avisamos' : 'Listo, no la puede ver'); track('bitacora-ubicacion', b.dataset.up); } catch (e) {} f.pinta(); });
  }
  const pedido = (b, x, con) => `<div class="cd" style="margin-top:8px;border-left:4px solid var(--gold)"><strong style="display:block;line-height:1.35">${nom(x.por)} <span>pide ver dónde está el bote</span>${con ? ` ${nom(b.nombre)}` : ''}</strong><span class="mut" style="font-size:14px;line-height:1.4">La vería solo cuando esté afuera. Lo puedes quitar cuando quieras.</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">${[['si', 'Permitir', 'aq'], ['no', 'Ahora no', 'sec']].map(([k, t, c]) => `<button type="button" class="btn ${c}" data-up="${k}" data-id="${esc(x.id)}" data-ref="${esc(b.ref)}">${t}</button>`).join('')}</div></div>`;

  /* ---------- el mapa ---------- */
  const texto = p => `<strong style="display:block;font-size:18px"><span>Última ubicación:</span> <span>${hace(p.t)}</span></strong><span class="mut" style="font-size:14px"><span>Desde el celular de</span> ${nom(p.por)} · <span translate="no">${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}</span></span>`;
  const pantalla = (b, s) => { const p = s.ubi && s.ubi.p; return p ? `<div class="mapa" style="position:relative;height:min(56vh,460px);border-radius:16px;overflow:hidden"><div id="ubM"></div></div><div class="cd" id="ubT" style="margin-top:10px">${texto(p)}</div><p class="mut" style="font-size:14px;line-height:1.45;margin:14px 0 0">Se actualiza cada 2 minutos si quien va a bordo tiene la app abierta y señal. Si se queda quieta, puede ser falta de señal. En una emergencia llama a Guardacostas: 146.</p>` : '<div class="empty">Ahora no hay una ubicación para mostrar.</div>'; };
  async function montar(b, s, traer) {
    clearInterval(reloj); const el = $('#ubM'); if (!el) return; let p = s.ubi.p;
    try { await cargarMapa(); } catch (e) { el.innerHTML = '<div class="empty">No pudimos abrir el mapa. Revisa tu señal.</div>'; return; }
    if (!el.isConnected) return; if (mapa) try { mapa.remove(); } catch (e) {}
    const m = mapa = L.map(el).setView([p.lat, p.lon], 12); MAPAS.fondo(m, true);
    const k = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', iconSize: [44, 44], iconAnchor: [22, 22], html: `<span style="width:44px;height:44px;border-radius:50%;background:#10303d;border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,.45);box-sizing:border-box">${ic('bote', '#7fd6e6', 24)}</span>` }), title: b.nombre }).addTo(m);
    reloj = setInterval(async () => {
      if (!el.isConnected) return clearInterval(reloj); if (document.hidden) return;
      try { const n = await traer(); if (!el.isConnected) return; if (!n || !n.ubi || !n.ubi.p) { clearInterval(reloj); return render(); } p = n.ubi.p; k.setLatLng([p.lat, p.lon]); m.panTo([p.lat, p.lon]); $('#ubT').innerHTML = texto(p); } catch (e) { $('#ubT').innerHTML = texto(p); }
    }, 60000);
  }
  return { tarjeta, permisos, casilla, botones, pedido, pantalla, montar, empezar, soltar, activo };
})();
