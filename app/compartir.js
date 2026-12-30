/* Water App · Compartir.
   1) De Crew hacia afuera: tu foto, tu video o tu historia salen como archivo por el menú Compartir del celular (Instagram, WhatsApp y las demás).
      De lo que publicó otra persona solo sale el enlace: la foto y el video son de quien los publicó.
   2) Del celular hacia Crew (Android, con la app instalada): sw.js guarda lo que mandaron y aquí se abre "Publicar en Crew" con eso ya puesto. En iPhone lo tendrá que hacer la app de la App Store. */
const COMPARTIR = (() => {
  const css = document.createElement('style');
  css.textContent = `.coV{position:relative;display:grid;place-items:center;min-height:170px;margin-top:14px;border-radius:16px;overflow:hidden;background:var(--ink2);color:var(--muted);text-align:center}.coV img,.coV video{display:block;width:100%;max-height:44vh;object-fit:contain}.coV b{position:absolute;right:10px;top:10px;background:#000a;color:#fff;border-radius:99px;padding:3px 11px;font-size:13px}.coN{font-size:14px;line-height:1.45;margin:12px 0 0;color:var(--muted)}`;
  document.head.appendChild(css);
  const CACHE = 'wa-recibir', LIMITE = 36e5, WEB = 'waterpro.com.co';
  const cabeza = x => `<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:21px">${x}</h2><button type="button" class="ib" data-close aria-label="Cerrar">✕</button></div>`;
  const enlace = p => `${location.origin}/app/#/crew/${p.id}`;
  const copiar = t => { try { return navigator.clipboard.writeText(t).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } };
  const pausa = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- de Crew hacia afuera ---------- */
  async function mandarEnlace(p) {
    const text = 'Mira esto en Crew, la red social de la gente del mar:', url = enlace(p); track('crew-compartir', 'enlace');
    if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    toast(await copiar(`${text} ${url}`) ? 'Copiamos el enlace. Pégalo donde quieras.' : 'No pudimos compartir. Intenta de nuevo.');
  }
  const imagen = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No pudimos cargar la foto. Revisa tu señal e intenta de nuevo.')); i.src = src; });
  let logo = null;
  /* Instagram no recibe bien el formato en que guardamos las fotos: sale en JPG. La marca va pequeña, abajo a la derecha. */
  async function jpg(blob, marca, n) {
    const u = URL.createObjectURL(blob);
    try {
      const im = await imagen(u), c = document.createElement('canvas'), W = c.width = im.naturalWidth, H = c.height = im.naturalHeight, x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0);
      if (marca) {
        logo = logo || await imagen('/app/logo.svg').catch(() => null);
        if (logo) { const w = Math.round(Math.min(W, H) * .24), h = Math.round(w * 500 / 1360), m = Math.round(w * .1), a = W - w - m * 3, b = H - h - m * 3; x.fillStyle = 'rgba(16,41,59,.72)'; x.beginPath(); if (x.roundRect) x.roundRect(a, b, w + m * 2, h + m * 2, m * 1.6); else x.rect(a, b, w + m * 2, h + m * 2); x.fill(); x.drawImage(logo, a + m, b + m, w, h); }
      }
      const s = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); if (!s) throw new Error('No pudimos preparar la foto. Intenta de nuevo.');
      return new File([s], `water-app-crew-${n}.jpg`, { type: 'image/jpeg' });
    } finally { URL.revokeObjectURL(u); }
  }
  async function mp4(p, sigue) {
    for (let i = 0; i < 40 && sigue(); i++) {
      const r = await api('appCrewVideoBajar', S.token, p.id); if (!r.ok && !r.espera) throw new Error(r.error);
      if (r.ok) { let b; try { const q = await fetch(r.url); if (!q.ok) throw 0; b = await q.blob(); } catch (e) { throw Object.assign(new Error('No pudimos traer el video hasta aquí. Guárdalo en tu celular y súbelo desde Instagram.'), { url: r.url + '?download=water-app-crew.mp4' }); } return new File([b], 'water-app-crew.mp4', { type: 'video/mp4' }); }
      await pausa(4000);
    }
    throw new Error('El video se demora más de lo normal. Intenta en un rato.');
  }
  function mio(p) {
    const vi = p.tipo === 'video' || !!p.video, n = 1 + (Number(p.x) || 0), que = vi ? 'video' : n > 1 ? 'fotos' : 'foto', texto = `${p.t ? p.t + '\n\n' : ''}📲 Haz parte: descarga Water App en ${WEB}`;
    let archivos = null, blobs = null, url = '';
    const m = modal(`${cabeza(vi ? 'Compartir tu video' : n > 1 ? 'Compartir tus fotos' : 'Compartir tu foto')}<div class="coV" role="status"><span>${vi ? 'Preparando el video…' : 'Preparando la foto…'}</span></div>
      ${vi ? '' : `<label class="crK"><input type="checkbox" id="coM"${ls.get('wa_co_marca', 1) ? ' checked' : ''}><span>Con el logo de Water App</span></label>`}
      <p class="coN">Escoge Instagram, WhatsApp o la app que quieras. Copiamos tu texto para que lo pegues allá.</p>
      <button type="button" class="btn aq w" id="coS" style="margin-top:14px" disabled>Compartir</button><button type="button" class="btn sec w" id="coL" style="margin-top:10px">Mandar solo el enlace</button>`);
    const V = m.querySelector('.coV'), B = m.querySelector('#coS'), M = m.querySelector('#coM');
    if (document.activeElement) document.activeElement.blur();
    const soltar = () => { if (url) URL.revokeObjectURL(url); url = ''; };
    new MutationObserver((l, o) => { if (!m.isConnected) { o.disconnect(); soltar(); } }).observe(document.body, { childList: true });
    const muestra = () => { soltar(); url = URL.createObjectURL(archivos[0]); const e = document.createElement(vi ? 'video' : 'img'); if (vi) { e.controls = true; e.muted = true; e.playsInline = true; e.setAttribute('playsinline', ''); } else e.alt = 'Así sale tu foto'; e.src = url; V.replaceChildren(e); if (n > 1) V.insertAdjacentHTML('beforeend', `<b translate="no">1/${n}</b>`); };
    let turno = 0;
    const prepara = async () => {
      const yo = ++turno; B.disabled = true;
      try {
        let l; if (vi) l = [await mp4(p, () => m.isConnected)];
        else { blobs = blobs || await CREW.archivos(p); l = []; for (let i = 0; i < blobs.length; i++) l.push(await jpg(blobs[i], M.checked, i + 1)); }
        if (!m.isConnected || yo !== turno) return; archivos = l; muestra(); B.disabled = false;
      } catch (e) {
        if (!m.isConnected || yo !== turno) return; V.innerHTML = `<div style="padding:18px"><p style="margin:0;line-height:1.45">${esc(e.message)}</p>${e.url ? `<a class="btn" style="margin-top:14px" href="${esc(e.url)}" target="_blank" rel="noopener">Guardar el video</a>` : '<button type="button" class="btn" style="margin-top:14px">Reintentar</button>'}</div>`;
        const r = V.querySelector('button'); if (r) r.onclick = () => { V.innerHTML = `<span>${vi ? 'Preparando el video…' : 'Preparando la foto…'}</span>`; prepara(); };
      }
    };
    if (M) M.onchange = () => { ls.set('wa_co_marca', M.checked ? 1 : 0); prepara(); };
    m.querySelector('#coL').onclick = () => mandarEnlace(p);
    /* El menú del celular solo se abre si se pide justo al tocar: por eso el archivo ya está listo y no se espera nada antes. */
    B.onclick = async () => {
      const o = { files: archivos }; let puede = false; try { puede = !!navigator.canShare && navigator.canShare(o); } catch (e) {}
      const sale = puede ? navigator.share(o) : null; copiar(texto); track('crew-compartir', que);
      if (sale) { try { await sale; m.remove(); return; } catch (e) { if (e.name === 'AbortError') return; } }
      archivos.forEach(f => { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); });
      toast('Lo guardamos en tu equipo. Súbelo desde la app que quieras.');
    };
    prepara();
  }
  const abrir = p => p.mio && p.tipo !== 'texto' ? mio(p) : mandarEnlace(p);

  /* ---------- del celular hacia Crew ---------- */
  let ocupado = false;
  const borrar = () => caches.delete(CACHE).catch(() => {});
  const poner = (input, l) => { const d = new DataTransfer(); (input.multiple ? l.slice(0, 5) : l.slice(0, 1)).forEach(f => d.items.add(f)); input.files = d.files; input.dispatchEvent(new Event('change')); };
  /* publicar(tipo): abre la pantalla de Crew. hayVideo: si los videos están abiertos para esta persona. */
  async function recibir(publicar, hayVideo) {
    if (ocupado || !('caches' in window) || document.querySelector('.modal')) return; ocupado = true;
    try {
      if (!(await caches.has(CACHE))) return; const c = await caches.open(CACHE), r = await c.match('/recibir/datos'); if (!r) return;
      const d = await r.json(); if (Date.now() - d.t > LIMITE) return void borrar();
      const l = []; for (let i = 0; i < d.n; i++) { const x = await c.match('/recibir/' + i); if (x) { const b = await x.blob(), a = d.a[i]; l.push(new File([b], a.nombre || 'archivo', { type: a.tipo || b.type })); } }
      const fotos = l.filter(f => /^image\//.test(f.type)), video = l.find(f => /^video\//.test(f.type));
      if (!l.length && !d.error) { soloEnlace(publicar, hayVideo); borrar(); return; }
      if (!fotos.length && !video) { toast('No pudimos recibir ese archivo. Prueba escogiéndolo desde aquí.'); borrar(); return; }
      if (!fotos.length && !hayVideo) { toast('Por ahora solo recibimos fotos.'); borrar(); return; }
      const vi = !fotos.length; publicar(vi ? 'video' : 'foto'); const f = document.querySelector('#crF'); if (!f) return;
      if (d.texto && !/https?:|www\./i.test(d.texto)) f.t.value = d.texto.slice(0, 300);
      f.querySelector('.btn.aq').insertAdjacentHTML('beforebegin', `<label class="crK" style="border:1.5px solid var(--gold);border-radius:14px;padding:12px"><input type="checkbox" required><span>${vi ? 'Este video es mío o su dueño me dio permiso' : fotos.length > 1 ? 'Estas fotos son mías o su dueño me dio permiso' : 'Esta foto es mía o su dueño me dio permiso'}</span></label>`);
      poner(f.querySelector(vi ? '#crVi input' : '#crFi1 input'), vi ? [video] : fotos); track('crew-recibir', vi ? 'video' : 'foto'); borrar();
    } catch (e) { console.warn(e); } finally { ocupado = false; }
  }
  function soloEnlace(publicar, hayVideo) {
    track('crew-recibir', 'enlace');
    modal(`${cabeza('Solo llegó el enlace')}<p style="line-height:1.5;margin:12px 0 0">Instagram, TikTok y otras apps mandan el enlace, no el video.</p><p style="line-height:1.5;margin:10px 0 0">Si es tuyo, búscalo en tu galería y publícalo en Crew. Si es de otra persona, pídele permiso primero.</p><button type="button" class="btn aq w" id="coG" style="margin-top:16px">Escoger de mi galería</button>`, m => { m.querySelector('#coG').onclick = () => { m.remove(); publicar(hayVideo ? 'video' : 'foto'); }; });
  }
  return { abrir, recibir, salir: borrar };
})();
