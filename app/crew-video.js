/* Water App · Videos cortos en Crew (hasta 30 segundos). El archivo sube directo del celular a Mux, sin pasar por nuestra hoja.
   Nada se descarga hasta que la persona toca el video: así no gasta datos en el agua. Solo suena uno a la vez. */
const CREWVID = (() => {
  const SEG = 30, LARGO = 180, MAX_MB = 200, HLS = '/app/vendor/hls-1.7.5.min.js';
  const css = document.createElement('style');
  css.textContent = `.cvB{position:absolute;inset:0;width:100%;height:100%;border:0;padding:0;background:none;color:#fff;cursor:pointer}.crF .cvB i{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:#000a;display:grid;place-items:center}.crF .cvT{inset:auto 10px 10px auto;background:#000a;color:#fff;border-radius:99px;padding:3px 10px;font-size:13px;font-weight:700;display:block}
.crF video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}.crF video~.cvT{display:none}.cvP{display:block;width:100%;max-height:300px;border-radius:14px;margin-top:10px;background:#000}.cvR{width:100%;height:44px;accent-color:var(--gold);margin:6px 0 0}.cvL{display:flex;justify-content:space-between;gap:10px;font-size:14px}`;
  document.head.appendChild(css);
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const tri = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
  const okId = v => /^[A-Za-z0-9]{10,100}$/.test(v || '');
  const poster = (v, w) => `https://image.mux.com/${v}/thumbnail.webp?width=${w}`;

  /* cuadro de un video; con "toca" se puede reproducir ahí mismo */
  function marco(p, alto, toca) {
    const est = alto || `aspect-ratio:1/${p.p}`;
    if (p.pausa) return `<span class="crF" style="${est}"><span>Los videos están en pausa unos días. Vuelven pronto.</span></span>`;
    if (!okId(p.vid)) return `<span class="crF" style="${est}"><span>Preparando el video…</span></span>`;
    const im = `<img src="${poster(p.vid, toca ? 720 : 360)}" alt="${esc(p.t || 'Video de Crew')}" loading="lazy">`;
    return `<span class="crF" style="${est}">${im}${toca ? `<button type="button" class="cvB" data-video="${p.vid}" aria-label="Ver el video"><i>${tri}</i></button>` : `<span style="color:#fff">${tri}</span>`}${toca && p.dur ? `<span class="cvT">${mmss(p.dur)}</span>` : ''}</span>`;
  }

  /* ---------- ver ---------- */
  let cargando = null, activo = null;
  const traeHls = () => window.Hls ? Promise.resolve(window.Hls) : cargando = cargando || new Promise((ok, mal) => { const s = document.createElement('script'); s.src = HLS; s.onload = () => ok(window.Hls); s.onerror = () => { cargando = null; s.remove(); mal(new Error('hls')); }; document.head.appendChild(s); });
  const parar = () => { if (!activo) return; const a = activo; activo = null; try { a.v.pause(); if (a.h) a.h.destroy(); a.v.removeAttribute('src'); a.v.load(); } catch (e) {} if (a.b.parentNode === null && a.v.parentNode) a.v.replaceWith(a.b); };
  async function ver(b) {
    parar(); const url = `https://stream.mux.com/${b.dataset.video}.m3u8`, v = document.createElement('video'), yo = activo = { v, b, h: null };
    v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.poster = poster(b.dataset.video, 720); v.onended = () => { if (activo === yo) parar(); };
    const falla = () => { if (activo === yo) { parar(); toast('No pudimos cargar el video. Revisa tu señal e intenta de nuevo.'); } };
    b.replaceWith(v);
    const apple = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent) && v.canPlayType('application/vnd.apple.mpegurl');
    try {
      if (apple) { v.src = url; v.onerror = falla; }
      else {
        const H = await traeHls(); if (activo !== yo) return; if (!H.isSupported()) throw new Error('hls');
        const h = yo.h = new H({ capLevelToPlayerSize: true, maxBufferLength: 10 }); h.on(H.Events.ERROR, (e, d) => { if (d.fatal) falla(); }); h.loadSource(url); h.attachMedia(v);
      }
      v.play().catch(() => {});
      if (typeof track === 'function') track('crew-ver-video', '');
    } catch (e) { falla(); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-video]'); if (b) { e.preventDefault(); ver(b); } });
  window.addEventListener('hashchange', parar);
  new MutationObserver(() => { if (activo && !activo.v.isConnected) parar(); }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- dentro de una story ----------
     Un solo <video> para toda la tanda: así el iPhone deja seguir con sonido. Solo carga el que se está viendo, nunca el siguiente. */
  function story(cambia) {
    const v = document.createElement('video'); let h = null, turno = 0, mudo = false; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true;
    const o = { fin: false, mal: false, get mudo() { return v.muted; }, get va() { return v.duration && isFinite(v.duration) ? Math.min(1, v.currentTime / v.duration) : 0; } };
    const suelta = () => { turno++; v.onerror = v.onended = null; v.pause(); if (h) { h.destroy(); h = null; } v.removeAttribute('src'); v.load(); v.remove(); };
    const anda = () => { const yo = turno; v.play().catch(e => { if (yo === turno && e.name === 'NotAllowedError' && !v.muted) { v.muted = true; cambia(); v.play().catch(() => {}); } }); };
    o.pon = async (caja, id) => {
      suelta(); o.fin = o.mal = false; const yo = turno, falla = () => { if (yo === turno) { suelta(); o.mal = true; cambia(); } }, url = `https://stream.mux.com/${id}.m3u8`; v.muted = mudo; v.poster = poster(id, 720); v.onended = () => { if (yo === turno) o.fin = true; }; caja.appendChild(v);
      try {
        if (/AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent) && v.canPlayType('application/vnd.apple.mpegurl')) { v.onerror = falla; v.src = url; }
        else { const H = await traeHls(); if (yo !== turno) return; if (!H.isSupported()) return falla(); h = new H({ capLevelToPlayerSize: true, maxBufferLength: 10 }); h.on(H.Events.ERROR, (e, d) => { if (d.fatal) falla(); }); h.loadSource(url); h.attachMedia(v); }
        if (!o.quieto) anda();
      } catch (e) { falla(); }
    };
    o.pausa = q => { if (o.quieto === q) return; o.quieto = q; if (!v.isConnected) return; if (q) v.pause(); else if (!o.fin) anda(); };
    o.sonido = () => { mudo = v.muted = !v.muted; cambia(); };
    o.suelta = suelta; return o;
  }

  /* ---------- escoger y recortar ---------- */
  function campo(caja, cambia) {
    const o = { archivo: null, ini: 0, dur: 0, p: 1 }; let url = '';
    caja.innerHTML = `<label class="crFi">${ic('plus', 'var(--aqua)', 20)}<span>Escoger video</span><input type="file" accept="video/*"></label><p class="mut" style="font-size:13px;margin:6px 0 0">Hasta 30 segundos. Mejor con wifi.</p><div></div>`;
    const T = caja.querySelector('.crFi span'), D = caja.lastElementChild;
    o.soltar = () => { if (url) URL.revokeObjectURL(url); url = ''; };
    caja.querySelector('input').onchange = e => {
      const a = e.target.files[0]; e.target.value = ''; if (!a) return;
      if (a.size > MAX_MB * 1048576) return toast('Ese video pesa mucho. Escoge uno más corto.');
      o.soltar(); Object.assign(o, { archivo: a, ini: 0, dur: 0, p: 1 }); url = URL.createObjectURL(a); T.textContent = 'Cambiar video';
      D.innerHTML = '<video class="cvP" muted playsinline controls preload="metadata"></video><div></div>'; const v = D.firstElementChild, R = D.lastElementChild;
      v.onloadedmetadata = () => {
        o.dur = isFinite(v.duration) ? v.duration : 0; if (v.videoWidth) o.p = +(v.videoHeight / v.videoWidth).toFixed(2);
        if (o.dur > LARGO + 1) { o.soltar(); o.archivo = null; D.innerHTML = ''; T.textContent = 'Escoger video'; return toast('Ese video dura más de 3 minutos. Escoge uno más corto.'); }
        if (o.dur <= SEG + .9) return;
        const tope = Math.floor(o.dur - SEG);
        R.innerHTML = `<input type="range" class="cvR" min="0" max="${tope}" step="1" value="0" aria-label="Desde dónde empieza"><div class="cvL"><span class="mut">Mueve para escoger tu mejor parte</span><strong style="color:var(--lime);white-space:nowrap" translate="no"></strong></div>`;
        const r = R.firstElementChild, x = R.querySelector('strong'), pinta = () => { o.ini = +r.value; x.textContent = `${mmss(o.ini)} – ${mmss(o.ini + SEG)}`; };
        r.oninput = () => { pinta(); v.currentTime = o.ini; }; pinta();
      };
      v.onerror = () => { if (!v.src) return; D.innerHTML = '<p class="mut" style="font-size:14px;margin:10px 0 0">Tu celular no muestra la vista previa, pero el video se puede subir. Si dura más de 30 segundos, sale el comienzo.</p>'; };
      v.src = url; cambia && cambia();
    };
    return o;
  }

  /* ---------- subir ---------- */
  const poner = (url, archivo, avance) => new Promise((ok, mal) => {
    const x = new XMLHttpRequest(); x.open('PUT', url); x.upload.onprogress = e => { if (e.lengthComputable) avance(Math.min(99, Math.round(e.loaded / e.total * 100))); };
    x.onload = () => x.status >= 200 && x.status < 300 ? ok() : mal(new Error('No pudimos subir el video. Intenta de nuevo.')); x.onerror = x.ontimeout = x.onabort = () => mal(new Error('Se cortó la subida. Revisa tu señal e intenta de nuevo.')); x.send(archivo);
  });
  /** d: lo mismo que una foto. o: lo que devuelve campo(). avance(n): porcentaje. Repetir con el mismo id es seguro. */
  async function subir(d, o, avance) {
    if (!o.subido) { const r = await api('appCrewVideoSubir', S.token, { ...d, p: o.p, ini: o.ini }); if (!r.ok) throw new Error(r.error); await poner(r.url, o.archivo, avance); o.subido = true; }
    for (let i = 0; ; i++) { const r = await api('appCrewVideoListo', S.token, d.id); if (r.ok) return r; if (!r.espera || i >= 4) { if (!r.espera) o.subido = false; throw new Error(r.error); } await new Promise(x => setTimeout(x, 2500)); }
  }

  /** Después de subir: pregunta cada 8 segundos, máximo 6 minutos, hasta saber si salió. Si cierran la app, el servidor sigue solo y avisa. */
  async function seguir(id, luego, hi) {
    for (let i = 0; i < 45; i++) {
      await new Promise(x => setTimeout(x, 8000)); if (!S.token) return; if (document.hidden) continue;
      let r; try { r = await api('appCrewVideoListo', S.token, id); } catch (e) { continue; }
      if (!r.ok) { if (r.falta) return; continue; } if (r.estado === 'En revisión') continue;
      toast(r.estado === 'Publicado' ? hi ? '¡Listo! Tu story ya se ve.' : '¡Listo! Tu video ya está en Crew.' : hi ? `Tu story no salió. ${r.mot || ''}` : 'Tu video no salió. En Crew te decimos por qué.'); return luego(r.estado === 'Publicado');
    }
  }

  /* lo que ve el administrador debajo del video, solo si la revisión automática no contestó o si alguien lo reportó */
  const revision = x => {
    if (!x.vid) return '<p class="mut" style="margin:10px 0 0;font-size:14px">Se está preparando. En un momento lo puedes ver.</p>';
    const f = (bien, t) => `<p style="margin:8px 0 0;font-size:14px;font-weight:600;color:${bien ? 'var(--lime)' : 'var(--gold)'}">${t}</p>`, a = x.ia || {};
    return (a.ok === true ? f(1, 'Revisión automática: sin problema') : f(0, a.ok === false ? 'Revisión automática: tiene dudas' : 'La revisión automática no pudo leerlo')) + (a.oyo ? '' : f(0, 'No se revisó el sonido: escúchalo antes de publicar'));
  };
  return { marco, story, okId, campo, subir, seguir, revision, parar, viendo: () => !!activo };
})();
