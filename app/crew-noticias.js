/* Water App · Crew: News. Las noticias del agua (salen solas del servidor, CrewNoticias.gs) y lo que publica Water Pro con su nombre. */
const NOTICIAS = (() => {
  const T = {   // tema → color y dibujo. No se usan fotos de otros medios
    rio: ['var(--aqua)', '<path d="M3 7c3-3 6 3 9 0s6 3 9 0M3 12.5c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0"/>'],
    mar: ['var(--sand)', '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21M7 11h10M4 14c0 9 16 9 16 0"/>'],
    playa: ['var(--gold)', '<path d="M3 20h18M12 20V9M4 10c2-8 14-8 16 0z"/>'],
    fauna: ['var(--coral)', '<path d="M3 12c4-6 11-6 15 0-4 6-11 6-15 0z"/><path d="M18 12l4-4v8zM8 11h.01"/>'],
    ambiente: ['var(--lime)', '<path d="M5 19C3 9 10 4 20 4c0 10-5 17-15 15zM5 19c2-5 5-8 9-10"/>']
  };
  const css = document.createElement('style');
  css.textContent = `.noA{display:flex;align-items:center;gap:11px;padding:0 6px 10px 18px}.noA>span{flex:1;min-width:0;line-height:1.25}.noA small{display:block;color:var(--muted);font-size:14px}.noA i{width:42px;height:42px;border-radius:13px;color:#10303d;display:grid;place-items:center;flex:none}.noH{margin:0 0 5px;font-size:21px;line-height:1.2;font-weight:800;overflow-wrap:anywhere}.noR{margin:0;font-size:16px;line-height:1.4;overflow-wrap:anywhere}.noP{display:flex;align-items:center;margin:4px -9px 0 0}.noL{flex:1;min-width:0;min-height:46px;display:flex;align-items:center;color:var(--aqua);font-weight:700;font-size:16px;text-decoration:none;overflow-wrap:anywhere}.noP button{border:0;background:none;color:var(--sand);min-width:44px;min-height:46px;padding:0 9px;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-weight:700;font-size:16px;cursor:pointer}.noP button.on{color:var(--gold)}.crOf{color:var(--aqua);font-weight:700;font-size:14px}.crSeg a:first-child:nth-last-child(4),.crSeg a:first-child:nth-last-child(4)~a{flex:1 1 auto;padding:0 5px;font-size:14.5px}.crI.wp{background:var(--ink2);overflow:hidden}.crI.wp img{width:100%;height:100%;object-fit:cover}`;
  document.head.appendChild(css);
  const segura = u => /^https:\/\//.test(u || '') ? esc(u) : '';
  /* el día en que la publicó el medio, no el día en que salió aquí */
  const dia = f => { const d = x => new Date(x).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }); return !f ? '' : d(f) === d(Date.now()) ? 'hoy' : d(f) === d(Date.now() - 864e5) ? 'ayer' : new Date(f).toLocaleDateString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short', timeZone: 'America/Bogota' }); };
  const puntos = '<button type="button" class="ib" style="background:none" data-menu aria-label="Opciones de esta publicación"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>';
  function dentro(p, marca) {
    const n = p.no || {}, t = T[n.te] || T.ambiente, u = segura(n.en);
    return `<div class="noA"><i style="background:${t[0]}"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t[1]}</svg></i><span><strong translate="no">${esc(n.me)}</strong><small>${p.lu ? `<span translate="no">${esc(p.lu)}</span> · ` : ''}<span>${dia(n.pu)}</span></small></span>${puntos}</div>
      <div class="crB"><h3 class="noH">${esc(p.t)}</h3><p class="noR">${esc(n.re)}</p><div class="noP">${u ? `<a class="noL" href="${u}" target="_blank" rel="noopener" data-noti><span><span>Leer en</span> <span translate="no">${esc(n.me)}</span></span></a>` : '<span class="noL"></span>'}<button type="button" data-com aria-label="Comentarios">${ic('chat', 'currentColor', 24)}${p.nc ? `<span>${p.nc}</span>` : ''}</button><button type="button" data-sh aria-label="Compartir">${ic('send', 'currentColor', 23)}</button><button type="button" data-gu class="${p.g ? 'on' : ''}" aria-pressed="${!!p.g}" aria-label="Guardar">${marca(p.g, 24)}</button></div></div>`;
  }
  /* enlace de una publicación de Water Pro */
  const enlace = p => { const u = p.av === 'WP' && p.no ? segura(p.no.en) : ''; return u ? `<a class="noL" href="${u}" target="_blank" rel="noopener" data-noti>Abrir el enlace</a>` : ''; };
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-noti]'); if (a) track('crew-news-leer', a.hostname); });
  const X = () => CREW.PER.get('news');
  const lista = mas => { const x = X(); return !x ? '<div class="empty">Cargando…</div>' : x.lista.length ? x.lista.map(CREW.post).join('') + (x.mas ? mas : '<p class="empty">Ya viste todo.</p>') + '<p class="pad mut" style="font-size:14px;line-height:1.45;margin:14px 0 0;text-align:center">Los resúmenes los hace una inteligencia artificial y pueden tener errores. La noticia completa está en el enlace.</p>' : '<div class="empty">Todavía no hay noticias.</div>'; };
  const visto = {};
  async function traer(antes) {
    const x = X(); if (!antes && x && Date.now() - (visto.t || 0) < 60000) return false;
    const r = await api('appCrew', S.token, antes || 0, 'NEWS'); if (!r.ok) throw new Error(r.error);
    const v = antes && X() ? X().lista : [], ya = new Set(v.map(p => p.id)); CREW.PER.set('news', { lista: [...v, ...r.lista.filter(p => !ya.has(p.id))], mas: r.mas }); if (!antes) visto.t = Date.now(); return true;
  }
  async function quitar(p, b) {
    if (!b.dataset.seguro) { b.dataset.seguro = 1; b.firstElementChild.textContent = 'Toca otra vez para quitarla'; return false; }
    b.disabled = true; try { const r = await api('appCrewResolver', S.token, 'post', p.id, 'quitar', ''); if (!r.ok && !r.falta) throw new Error(r.error); track('crew-news-quitar'); toast('Listo, ya no sale en News.'); return true; } catch (e) { toast(e.message); b.disabled = false; return false; }
  }
  return { dentro, enlace, lista, traer, quitar, olvida: () => { visto.t = 0; } };
})();
