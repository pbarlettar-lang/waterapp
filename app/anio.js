/* Water App · Tu año en el mar (#/anio).
   Una imagen para compartir con las fotos, los puntos y las salidas de la persona. Se arma toda en su celular: no se sube ni se guarda nada.
   Solo salen datos reales y solo los que tiene; a quien todavía no tiene ninguno le sale su número de fundador, y puede poner una foto de su galería.
   index.html la carga cuando se abre esta pantalla, no al abrir la app. */
const ANIO = (() => {
  const css = document.createElement('style');
  css.textContent = `.anV{display:grid;place-items:center;margin:0 auto;background:var(--ink2);overflow:hidden;color:var(--muted);text-align:center}.anV img{display:block;width:100%;height:100%}.anF{display:flex;gap:10px;overflow-x:auto;padding:4px 18px 2px;margin:14px -18px 0;scrollbar-width:none}.anF::-webkit-scrollbar{display:none}.anF button,.anF label{position:relative;flex:none;width:72px;height:72px;border-radius:12px;overflow:hidden;border:3px solid transparent;padding:0;background:var(--sea);cursor:pointer}.anF label{border:1.5px dashed var(--aqua);background:none;color:var(--aqua);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:13px;font-weight:700;line-height:1.1;text-align:center}.anF label:focus-within{outline:2px solid var(--aqua)}.anF input{position:absolute;opacity:0;width:1px;height:1px}.anF img{width:100%;height:100%;object-fit:cover;display:block;opacity:.45}.anF .si{border-color:var(--lime)}.anF .si img{opacity:1}.anH{display:flex;margin-top:14px;background:var(--ink2);border-radius:99px;padding:4px}.anH button{flex:1;min-height:44px;border:0;border-radius:99px;background:none;font-weight:700;font-size:15px;color:var(--muted);cursor:pointer}.anH .on{background:var(--sand);color:var(--ink)}`;
  document.head.appendChild(css);
  const C = { gris: '#333333', arena: '#dfd7cd', azul: '#0098ce', claro: '#00bae4', verde: '#88e874', coral: '#ff7376' }, MAX = 3, WEB = 'waterpro.com.co';
  const OLA = 'M-1500 88V52C-1380 28-1270 26-1140 46S-880 66-740 44-480 24-380 44C-250 70-80-4 0 40.8 12.8 47.8 36.7 56.2 68.1 46.1c0 0 23.2-6.8 40.8-20.8s38.1-7 41.3.5c0 0-15.6-2.2-15.9 9.7l-1.2-.1s.4 2 1.7 4.7c.9 2.7 2.8 5.1 5.5 6.9 5.3 4.2 14.2 6.9 29.2 2 5-1.4 10.2-3.5 15.4-6.5l.1-.3C212.9 27.4 225.2 15.3 230.6 8.2V88z';
  const ALETA = 'M849.2 675.9C849.2 675.9 903.9 660 945.1 627.1 986.3 594.1 1034.5 610.6 1042.2 628.2 1042.2 628.2 999.8 622.4 1005.1 657.7 1009.8 688.8 1066.7 700.3 1123.7 667.3L1229 381.2C1214.8 379.8 1200.1 379 1184.9 379 989.3 379 781.6 501.8 689.3 663.5 719.3 680 775.5 699.8 849.2 675.9';
  const T = s => window.WA_T ? WA_T(s) : s, cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo;
  /* en diciembre, el año que termina; el resto del año, el que pasó */
  const cual = () => { const h = new Date(); return h.getMonth() === 11 ? h.getFullYear() : h.getFullYear() - 1; };
  const delAnio = f => new Date(f).getFullYear() === cual();
  const imagen = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  let dueno = null, datos = null, fotos = [], alto = 1920;   // fotos: { id, im, src, si }

  /* ---------- los datos: los mismos que ya ve en la app ---------- */
  /* la fecha del zarpe la escribe la persona; de la hoja puede volver como 2026-12-20 o como "Sun Dec 20 2026 …" */
  const anioDe = f => +((/^(\d{4})-/.exec(f) || /\b(20\d\d)\b/.exec(f) || [])[1] || 0);
  const salidas = () => (S.datos.bitacora || []).filter(r => /zarpe/i.test(r.tipo) && anioDe(String(r.fecha)) === cual()).length;
  /* con qué se pide su perfil de Crew: casi siempre ya está guardado, y así se ahorra una ida al servidor */
  const miU = async c => { const g = ls.get('wa_crew', null), y = g && g.c === c && g.d && g.d.yo; if (y && y.u) return y.u; const r = await api('appCrew', S.token, 0); if (!r.ok) throw 0; return r.yo && r.yo.u; };
  async function traer() {
    const c = cod(), o = { fotos: [], n: 0, puntos: 0, cool: 0, nivel: '', falta: false };
    const [cr, pu, ju] = await Promise.allSettled([
      miU(c).then(u => u ? api('appCrew', S.token, 0, u) : null),
      api('appPuntos', S.token), api('appJuego', S.token)]);
    if (c !== cod()) return null;
    const P = cr.value && cr.value.ok ? cr.value : null;
    if (P) { const l = P.lista.filter(p => !p.estado && delAnio(p.f)), f = l.filter(p => p.tipo === 'foto'); o.n = f.reduce((s, p) => s + 1 + (Number(p.x) || 0), 0); o.fotos = f.sort((a, b) => (b.prom || 0) - (a.prom || 0) || b.n - a.n).slice(0, 8); o.cool = l.reduce((s, p) => s + (p.nota ? 0 : p.n), 0); }
    if (pu.value && pu.value.ok) o.puntos = pu.value.lista.filter(p => p.mio && delAnio(p.f)).length;
    if (ju.value && ju.value.ok) o.nivel = JUEGO.nivelDe(ju.value.total);
    o.falta = cr.status === 'rejected' || (cr.value && !cr.value.ok) || !(pu.value && pu.value.ok);
    return o;
  }
  /* las fotos de Crew ya vistas están guardadas en el celular; las demás se piden de a tres, como en Crew */
  async function bajar(l) {
    const out = []; let c = null; try { c = await caches.open('wa-crew-fotos'); } catch (e) {}
    const falta = [];
    for (const p of l) { let r = null; try { r = c && await c.match('/crew-foto/' + p.id); } catch (e) {} if (r) out.push([p.id, await r.blob()]); else falta.push(p.id); }
    for (let i = 0; i < falta.length; i += 3) try { const r = await api('appCrewFotos', S.token, falta.slice(i, i + 3)); if (r.ok) for (const k in r.fotos) if (r.fotos[k]) out.push([k, await (await fetch(r.fotos[k])).blob()]); } catch (e) {}
    const res = []; for (const p of l) { const x = out.find(y => y[0] === p.id); if (x) try { res.push(await nueva(x[1], p.id)); } catch (e) {} }
    return res;
  }
  async function nueva(blob, id) { const src = URL.createObjectURL(blob); try { return { id, src, im: await imagen(src), si: false }; } catch (e) { URL.revokeObjectURL(src); throw e; } }
  /* las de la galería pueden pesar mucho: se achican para no llenar la memoria del celular */
  async function deGaleria(file) {
    const g = await nueva(file, 'G' + Math.random()); const e = Math.min(1, 1600 / Math.max(g.im.naturalWidth, g.im.naturalHeight)); if (e === 1) return g;
    const c = document.createElement('canvas'); c.width = Math.round(g.im.naturalWidth * e); c.height = Math.round(g.im.naturalHeight * e); c.getContext('2d').drawImage(g.im, 0, 0, c.width, c.height); URL.revokeObjectURL(g.src);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); if (!b) throw 0; return nueva(b, g.id);
  }

  /* ---------- el dibujo ---------- */
  let fuentes = null, piezas = null;
  const letras = () => fuentes = fuentes || new Promise(ok => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Climate+Crisis&family=Inter:wght@600;800&display=swap'; const fin = () => ok();
    l.onload = () => Promise.all(['60px "Climate Crisis"', '600 40px Inter', '800 40px Inter'].map(f => document.fonts.load(f))).then(fin, fin); l.onerror = () => { fuentes = null; fin(); }; setTimeout(fin, 6000); document.head.appendChild(l);
  });
  const TI = t => `400 ${t}px "Climate Crisis","Bowlby One",sans-serif`, TX = (t, w = 600) => `${w} ${t}px Inter,Barlow,sans-serif`;
  const cabe = (x, txt, f, max, t) => { do x.font = f(t); while (x.measureText(txt).width > max && (t -= 2) > 20); return t; };
  const cubre = (x, im, a, b, w, h) => { const W = im.naturalWidth, H = im.naturalHeight, e = Math.max(w / W, h / H), sw = w / e, sh = h / e; x.drawImage(im, (W - sw) / 2, (H - sh) * .45, sw, sh, a, b, w, h); };
  const trazo = (x, d, vb, a, b, e, col) => { x.save(); x.translate(a, b); x.scale(e, e); x.translate(-vb[0], -vb[1]); x.fillStyle = col; x.fill(new Path2D(d)); x.restore(); };
  /* el título va debajo de las fotos, casi todo sobre el agua: en una selfie, las caras quedan justo abajo a la izquierda */
  const cuadros = (n, W, H) => { const g = 10, m = (W - g) / 2, h = Math.round(H * .56); return n < 2 ? [[0, 0, W, H]] : n === 2 ? [[0, 0, m, H], [m + g, 0, m, H]] : [[0, 0, m, h], [m + g, 0, m, h], [0, h + g, W, H - h - g]]; };
  /* hasta tres datos, y solo los que no están en cero */
  const cifras = d => [[salidas(), 'salida', 'salidas'], [d.n, 'foto en Crew', 'fotos en Crew'], [d.puntos, 'punto en el mapa', 'puntos en el mapa'], [d.cool, 'Cool recibido', 'Cool recibidos'], [APRENDE.total(), 'estrella', 'estrellas']].filter(c => c[0] > 0).slice(0, 3).map(c => [c[0], T(c[0] === 1 ? c[1] : c[2])]);
  async function dibujar(d, H) {
    await letras(); piezas = piezas || await Promise.all([imagen('/historia/logo.png'), imagen('/portada-mar.webp')]).catch(() => null); if (!piezas) throw new Error('No pudimos armar la imagen. Revisa tu señal e intenta de nuevo.');
    const W = 1080, c = document.createElement('canvas'), x = c.getContext('2d'), u = S.datos.usuario, his = H > 1500, F = his ? 900 : 560, B0 = his ? 1130 : 750; c.width = W; c.height = H;
    const si = fotos.filter(f => f.si).slice(0, MAX), l = si.length ? si.map(f => f.im) : [piezas[1]];
    x.fillStyle = C.arena; x.fillRect(0, 0, W, H); cuadros(l.length, W, F).forEach((q, i) => cubre(x, l[i], ...q));
    /* el agua corta la foto, como en los banners del libro de marca */
    const eo = W / 900; trazo(x, OLA, [-669.4, 8], 0, F - 96, eo, C.claro); trazo(x, OLA, [-669.4, 8], 0, F - 70, eo, C.azul); x.fillStyle = C.azul; x.fillRect(0, F + 20, W, H - F - 20);
    /* título en un bloque plano con costura */
    x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    const t1 = T('My year').toUpperCase(), t2 = T('en el mar').toUpperCase(), bw = his ? 640 : 520, tt = Math.min(cabe(x, t1, TI, bw - 90, 92), cabe(x, t2, TI, bw - 90, 92)), bh = tt * 2.25 + 128, bx = 60, by = F - 34;
    x.fillStyle = C.gris; x.fillRect(bx, by, bw, bh); x.strokeStyle = C.arena; x.lineWidth = 3; x.setLineDash([14, 10]); x.strokeRect(bx + 14, by + 14, bw - 28, bh - 28); x.setLineDash([]);
    x.font = TI(44); x.fillStyle = C.claro; x.fillText(String(cual()), bx + 45, by + 82);
    x.font = TI(tt); x.fillStyle = C.arena; x.fillText(t1, bx + 45, by + 82 + tt * 1.12); x.fillText(t2, bx + 45, by + 82 + tt * 2.2);
    trazo(x, ALETA, [686, 376], bx + bw - 135, by - 52, .3, C.coral);
    /* nombre y nivel */
    const nombre = String(u.nombre || '').trim().split(/\s+/)[0].toUpperCase(), y0 = B0 + (his ? 150 : 105); x.fillStyle = C.arena; const tn = cabe(x, nombre, TI, W - 120, his ? 70 : 58); x.fillText(nombre, 60, y0 + tn * .3);
    const fun = u.numero ? `${T('Fundador')} N° ${String(u.numero).replace(/^#/, '')}` : '', N = cifras(d); x.font = TX(36, 800); x.fillStyle = C.gris; x.fillText([d.nivel && N.length ? T(d.nivel) : '', fun].filter(Boolean).join(' · '), 60, y0 + tn * .3 + 56);
    /* cifras, o la frase de quien apenas se sube */
    const y1 = y0 + tn * .3 + (his ? 108 : 86), hc = his ? 210 : 172;
    if (N.length) { const w = (W - 120) / N.length, z = Math.min(...N.map(c => cabe(x, c[1], q => TX(q, 800), w - 50, 36))); N.forEach(([n, q], i) => { const a = 60 + w * i; if (i) { x.strokeStyle = C.arena; x.lineWidth = 3; x.setLineDash([12, 9]); x.beginPath(); x.moveTo(a, y1 + 10); x.lineTo(a, y1 + hc - 14); x.stroke(); x.setLineDash([]); } const p = a + (i ? 34 : 0), t = String(n); cabe(x, t, TI, w - 60, his ? 120 : 98); x.fillStyle = C.arena; x.fillText(t, p, y1 + (his ? 122 : 100)); x.font = TX(z, 800); x.fillText(q, p, y1 + (his ? 180 : 150)); }); }
    else { const a = T('This year').toUpperCase(), b = T('me subí a bordo').toUpperCase(), k = Math.min(cabe(x, a, TI, W - 120, his ? 82 : 66), cabe(x, b, TI, W - 120, his ? 82 : 66)); x.font = TI(k); x.fillStyle = C.arena; x.fillText(a, 60, y1 + k); x.fillText(b, 60, y1 + k * 2.12); }
    /* la invitación */
    const y2 = y1 + hc + (his ? 20 : 14), h2 = his ? 170 : 140, lh = h2 - 50, lw = lh * piezas[0].width / piezas[0].height;
    x.fillStyle = C.gris; x.fillRect(60, y2, W - 120, h2); x.drawImage(piezas[0], 88, y2 + 25, lw, lh); const p = 88 + lw + 36, m = W - 60 - p - 30;
    x.fillStyle = C.arena; const g = T('Join us: baja la app gratis'); cabe(x, g, z => TX(z, 600), m, 34); x.fillText(g, p, y2 + h2 / 2 - 14); x.fillStyle = C.verde; cabe(x, WEB, z => TX(z, 800), m, 54); x.fillText(WEB, p, y2 + h2 / 2 + 40);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); if (!b) throw new Error('No pudimos armar la imagen. Intenta de nuevo.');
    return new File([b], `mi-ano-en-el-mar-${cual()}.jpg`, { type: 'image/jpeg' });
  }

  /* ---------- pantalla ---------- */
  const html = () => `${cab('My year en el mar', 'inicio')}<div class="pad"><div class="anV" id="anV" role="status"><span>Armando tu imagen…</span></div>
    <div class="anF" id="anF"></div><p class="mut" id="anN" style="margin:10px 0 0;font-size:14px;line-height:1.45" hidden></p>
    <div class="anH"><button type="button" data-h="1920">Story</button><button type="button" data-h="1350">Post</button></div>
    <button type="button" class="btn aq w" id="anS" style="margin-top:14px" disabled>Share</button></div>`;
  async function montar() {
    const V = $('#anV'), Z = $('#anF'), B = $('#anS'), N = $('#anN'); let archivo = null, url = '', turno = 0; const vivo = () => V.isConnected, c = cod();
    if (dueno !== c) { fotos.forEach(f => URL.revokeObjectURL(f.src)); dueno = c; datos = null; fotos = []; }
    const talla = () => { V.style.aspectRatio = `1080/${alto}`; V.style.width = `min(100%,calc(44vh*${1080 / alto}))`; document.querySelectorAll('[data-h]').forEach(b => { const s = +b.dataset.h === alto; b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); }); };
    const tira = () => {
      Z.innerHTML = `<label>${ic('foto', 'currentColor', 24)}<span>Tu foto</span><input type="file" accept="image/*" multiple aria-label="Poner fotos de tu galería"></label>${fotos.map((f, i) => `<button type="button" data-i="${i}" class="${f.si ? 'si' : ''}" aria-pressed="${f.si}" aria-label="Foto ${i + 1}"><img src="${f.src}" alt=""></button>`).join('')}`;
      Z.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const f = fotos[+b.dataset.i]; if (!f.si && fotos.filter(x => x.si).length >= MAX) return toast('Caben hasta 3 fotos.'); f.si = !f.si; b.classList.toggle('si', f.si); b.setAttribute('aria-pressed', f.si); pinta(); });
      Z.querySelector('input').onchange = async e => {
        const l = [...e.target.files].slice(0, MAX); let mal = 0; for (const a of l) try { const f = await deGaleria(a), s = fotos.filter(x => x.si); if (s.length >= MAX) s[s.length - 1].si = false; f.si = true; fotos.unshift(f); } catch (x) { mal++; }
        if (mal) toast('No pudimos abrir esa foto. Prueba con otra.'); if (vivo() && l.length > mal) { track('anio', 'foto'); tira(); pinta(); }
      };
    };
    const pinta = async () => {
      const yo = ++turno; B.disabled = true;
      try { const f = await dibujar(datos, alto); if (!vivo() || yo !== turno) return; archivo = f; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); const i = new Image(); i.src = url; i.alt = 'My year en el mar'; V.replaceChildren(i); B.disabled = false; }
      catch (e) { if (!vivo() || yo !== turno) return; V.innerHTML = `<div style="padding:18px"><p style="margin:0;line-height:1.45">${esc(e.message)}</p><button type="button" class="btn" style="margin-top:14px">Reintentar</button></div>`; V.querySelector('button').onclick = pinta; }
    };
    talla(); document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { alto = +b.dataset.h; talla(); if (datos) pinta(); });
    /* El menú del celular solo se abre si se pide justo al tocar: el archivo ya está listo y no se espera nada antes. Igual que al compartir desde Crew. */
    B.onclick = async () => {
      const o = { files: [archivo] }; let puede = false; try { puede = !!navigator.canShare && navigator.canShare(o); } catch (e) {}
      const sale = puede ? navigator.share(o) : null; track('anio', 'compartir'); try { navigator.clipboard.writeText(`${T('My year en el mar')} 🌊\n\n${T('📲 Join us: descarga Water App en')} ${WEB}`).catch(() => {}); } catch (e) {}
      if (sale) { try { await sale; return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = url; a.download = archivo.name; a.click(); toast('Lo guardamos en tu equipo. Súbelo desde la app que quieras.');
    };
    track('anio', 'abrir');
    if (!datos || datos.falta) {   // si faltó algo por la señal, al volver a entrar se pide otra vez
      const d = await traer(); if (!d || c !== cod()) return; const l = await bajar(d.fotos); if (c !== cod()) return;
      const ya = fotos.map(f => f.id); let hay = fotos.filter(f => f.si).length; l.filter(f => !ya.includes(f.id)).forEach(f => { f.si = hay++ < MAX; fotos.push(f); }); datos = d;
    }
    if (!vivo()) return; tira(); await pinta();
    if (vivo()) { N.hidden = false; N.textContent = datos.falta ? 'No pudimos traer todos tus datos. Entra de nuevo cuando tengas mejor señal.' : fotos.length ? 'Toca las fotos para ponerlas o quitarlas.' : 'Pon una foto tuya del mar. No se sube a ninguna parte.'; }
  }
  return { html, montar };
})();
