/* Water App · Crew: próximo zarpe. Cada quien cuenta a dónde va y qué día sale. Sin cupos ni inscripciones.
   Decir cuándo sales también dice cuándo no estás en tu casa: por defecto lo ve solo tu gente, y la hora exacta y el lugar de salida van apagados.
   No es el zarpe oficial ni activa el aviso de llegada: eso empieza al tocar "Voy a zarpar" en Revisar mi ruta. */
const ZARPES = (() => {
  const css = document.createElement('style');
  css.textContent = `.zaT{margin:2px 0 16px}.zaT h2{margin:0 18px 10px;font-size:18px;font-weight:400}.zaL{display:flex;gap:10px;overflow-x:auto;padding:0 18px 2px;scrollbar-width:none}.zaL::-webkit-scrollbar{display:none}
.zaC{flex:none;width:248px;display:flex;align-items:center;gap:13px;border:0;border-radius:18px;background:var(--sea);color:var(--sand);padding:12px 14px 12px 12px;font:inherit;text-align:left;cursor:pointer}.zaC:only-child{width:100%}.zaC>span:last-child{flex:1;min-width:0;line-height:1.3}.zaC strong{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:17px;overflow-wrap:anywhere}.zaC small{display:block;font-size:14px;color:#c9d6da;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.zaF{flex:none;width:58px;border-radius:13px;background:var(--sand);color:#10303d;text-align:center;padding:7px 0 8px;line-height:1.1}.zaF b{display:block;font-family:'Bowlby One',sans-serif;font-weight:400;font-size:24px}.zaF i{display:block;font-style:normal;font-weight:700;font-size:13px}.zaF.hoy{background:var(--gold)}
.zaQ{display:flex;align-items:center;gap:11px;color:var(--sand);text-decoration:none;margin-top:14px}.zaQ .crI{flex:none}.zaD p{margin:12px 0 0;line-height:1.45;overflow-wrap:anywhere}.zaB{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}.zaB button{min-height:48px;border:1.5px solid #6a6a6a;border-radius:14px;background:none;color:var(--sand);font:inherit;font-weight:700;cursor:pointer;padding:6px}.zaB button[aria-pressed=true]{background:var(--sand);border-color:var(--sand);color:#10303d}
.zaS{display:flex;align-items:center;gap:12px;min-height:48px;margin-top:8px;cursor:pointer}.zaS input{width:22px;height:22px;flex:none;accent-color:var(--aqua)}.zaP{margin:18px 0 0;font-weight:600;font-size:14px}`;
  document.head.appendChild(css);
  const FR = [['madrugada', 'Madrugada', 'en la madrugada'], ['mañana', 'Mañana', 'en la mañana'], ['tarde', 'Tarde', 'en la tarde'], ['noche', 'Noche', 'en la noche']];
  const NOTA = 'No es el zarpe oficial. Ese se tramita ante la Capitanía de Puerto, cuando aplique.';
  const loc = () => window.WA_LANG === 'en' ? 'en-US' : 'es-CO', dia = f => new Date(f + 'T12:00:00');
  const largo = f => { const t = dia(f).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''); return t[0].toUpperCase() + t.slice(1); };
  const corto = (f, o) => dia(f).toLocaleDateString(loc(), o).replace('.', '').slice(0, 3);
  const cuando = z => z.h ? hora12(`${z.f}T${z.h}:00`) : FR.find(x => x[0] === z.fr)[2];
  const vigentes = () => CREW.zarpes().filter(z => z.f >= hoyISO());
  const poner = r => { if (!r.ok) throw Object.assign(new Error(r.error), { falta: r.falta }); CREW.ponZarpes(r.zarpes); pinta(); };

  /* ---------- la franja en Crew: solo sale si hay alguno ---------- */
  const tarjeta = z => `<button type="button" class="zaC" data-za="${esc(z.id)}"><span class="zaF ${z.f === hoyISO() ? 'hoy' : ''}"><i>${z.f === hoyISO() ? 'Hoy' : corto(z.f, { weekday: 'short' })}</i><b>${+z.f.slice(8)}</b><i>${corto(z.f, { month: 'short' })}</i></span><span><strong translate="no">${esc(z.d)}</strong><small>${z.estado ? 'Escondido por reportes' : z.mio ? 'Tu zarpe' : `<span translate="no">${esc(z.q)}</span>`}</small><small>${cuando(z)}</small></span></button>`;
  const tira = () => { const L = vigentes(); return L.length ? `<section class="zaT" aria-label="Next zarpes"><h2 class="disp">Next zarpes</h2><div class="zaL">${L.map(tarjeta).join('')}</div></section>` : ''; };
  function pinta() { const T = $('#crZa'); if (!T) return; const h = tira(); if (T.dataset.h !== h) { T.dataset.h = h; T.innerHTML = h; } T.onclick = e => { const b = e.target.closest('[data-za]'); if (b) ver(b.dataset.za); }; }

  /* ---------- un zarpe ---------- */
  function ver(id) {
    const z = vigentes().find(x => x.id === id); if (!z) return pinta(); const hoy = z.f === hoyISO(), adm = S.datos.usuario.admin, s = RUTAS.SITIOS.find(x => CREW.llano(x.n) === CREW.llano(z.d));
    const quien = z.mio ? `<p class="mut" style="font-size:15px">${z.todos ? 'Lo ve todo Crew' : 'Lo ve solo tu gente'}</p>` : `<a class="zaQ" href="#/crew/${esc(z.u)}" data-close>${CREW.cara(z.q, z.av)}<span style="line-height:1.25"><strong translate="no">${esc(z.q)}</strong>${z.cap ? '<small style="display:block;color:var(--gold);font-weight:700;font-size:14px">Capitán</small>' : ''}</span></a>`;
    const buena = () => `<span style="display:inline-flex;align-items:center;gap:9px">${ic('wave', 'currentColor', 22)}<span>${z.v ? 'Good vibes enviadas' : 'Good vibes'}</span></span>`;
    modal(`${CREW.cabeza('Next zarpe')}<div class="zaD">${quien}
      <h3 class="disp" translate="no" style="font-size:25px;font-weight:400;line-height:1.15;margin:16px 0 0;overflow-wrap:anywhere">${esc(z.d)}</h3>
      <p style="font-size:18px;font-weight:600"><span>${hoy ? 'Hoy' : largo(z.f)}</span>, <span>${cuando(z)}</span></p>
      ${z.de ? `<p><span class="mut">Sale de</span> <span translate="no">${esc(z.de)}</span></p>` : ''}${z.t ? `<p translate="no">${esc(z.t)}</p>` : ''}
      ${z.mio && z.n ? `<p style="display:flex;gap:9px">${ic('wave', 'var(--aqua)', 22)}<span style="flex:1"><span>Te mandan good vibes:</span> <span translate="no">${esc(z.quienes.join(', '))}</span></span></p>` : ''}
      ${z.estado ? '<p style="color:var(--gold)">Varias personas lo reportaron y está escondido mientras lo revisamos.</p>' : ''}
      ${z.mio ? `<button type="button" class="btn aq w" data-ru style="margin-top:18px">Revisar mi ruta</button><p class="mut" style="font-size:14px">El día que salgas, toca “Voy a zarpar” en tu ruta. Ahí escoges quién te ve en vivo y a quién avisarle si no confirmas que llegaste. Publicarlo aquí no lo activa.</p>
      <div style="display:flex;gap:10px;margin-top:14px">${z.estado ? '' : '<button type="button" class="btn sec" data-ed style="flex:1">Edit</button>'}<button type="button" class="btn sec" data-qu style="flex:1">Delete</button></div>`
      : `${z.estado ? '' : `<button type="button" class="btn ${z.v ? 'sec' : 'aq'} w" data-bm aria-pressed="${!!z.v}" style="margin-top:18px">${buena()}</button>`}${adm && z.estado ? '<button type="button" class="btn sec w" data-ok style="margin-top:10px">Está OK, mostrarlo</button>' : ''}${adm ? '<button type="button" class="btn sec w" data-qu style="margin-top:10px">Delete</button>' : ''}
      <div style="display:flex;justify-content:space-between;margin-top:10px"><button type="button" class="crL" data-re style="padding-left:0">Report</button><button type="button" class="crL" data-bl style="padding-right:0">Block</button></div>`}
      <p class="mut" style="font-size:13px">${NOTA}</p></div>`, m => {
      CREW.fotos(m); const q = x => m.querySelector(x), haz = (b, f) => { if (b) b.onclick = async () => { b.disabled = true; try { await f(b); } catch (e) { toast(e.message); if (e.falta) { m.remove(); CREW.ponZarpes(CREW.zarpes().filter(x => x.id !== id)); pinta(); } else b.disabled = false; } }; };
      const seguro = (b, txt) => { if (b.dataset.s) return true; b.dataset.s = 1; b.textContent = txt; b.disabled = false; return false; };
      if (q('[data-ru]')) q('[data-ru]').onclick = () => { m.remove(); if (s) RT.d = s; location.hash = '#/ruta'; };
      if (q('[data-ed]')) q('[data-ed]').onclick = () => { m.remove(); publicar(z); };
      haz(q('[data-qu]'), async b => { if (!seguro(b, 'Toca otra vez')) return; poner(await api('appZarpeQuitar', S.token, id)); m.remove(); toast('Listo, ya no se ve.'); });
      haz(q('[data-ok]'), async () => { poner(await api('appZarpeOk', S.token, id)); m.remove(); toast('Listo, ya se ve otra vez.'); });
      haz(q('[data-bm]'), async b => { const r = await api('appZarpeBuenaMar', S.token, id, !z.v); if (!r.ok) throw Object.assign(new Error(r.error), { falta: r.falta }); z.v = r.v; z.n = r.n; CREW.ponZarpes(CREW.zarpes()); b.className = `btn ${z.v ? 'sec' : 'aq'} w`; b.setAttribute('aria-pressed', z.v); b.innerHTML = buena(); b.disabled = false; track('zarpe-buena-mar', z.v ? 'si' : 'no'); });
      haz(q('[data-bl]'), async b => { if (!seguro(b, 'Toca otra vez para bloquear')) return; const r = await api('appCrewBloquear', S.token, 'zarpe', id); if (!r.ok) throw new Error(r.error); m.remove(); toast('Listo, ya no se ven en Crew.'); CREW.alBloquear(); });
      if (q('[data-re]')) q('[data-re]').onclick = () => { m.remove(); reportar(id); };
    });
  }
  const reportar = id => modal(`${CREW.cabeza('¿Qué pasa con este zarpe?')}<div style="margin-top:8px">${CREW.MOTIVOS.map((x, i) => `<button type="button" class="crO" data-m="${i}">${x}</button>`).join('')}</div>`, m => m.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => {
    m.querySelectorAll('[data-m]').forEach(x => { x.disabled = true; });
    try { poner(await api('appZarpeReportar', S.token, id, CREW.MOTIVOS[b.dataset.m])); m.remove(); toast('Gracias. Ya no lo verás.'); track('zarpe-reportar'); } catch (e) { toast(e.message); m.querySelectorAll('[data-m]').forEach(x => { x.disabled = false; }); }
  }));

  /* ---------- publicar o cambiar ---------- */
  function publicar(z) {
    const id = z ? z.id : 'CZ-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(8, '0'); let fr = z ? z.fr : '', todos = !!(z && z.todos);
    const ops = (at, l, v) => l.map(x => `<button type="button" data-${at}="${x[0]}" aria-pressed="${x[0] === v}">${x[1]}</button>`).join('');
    modal(`${CREW.cabeza(z ? 'Edit zarpe' : 'Next zarpe')}<form>
      <label class="f">¿A dónde vas?<input class="in" name="d" maxlength="60" list="zaSi" autocomplete="off" placeholder="Ej. Cholón" value="${esc(z ? z.d : '')}"></label><datalist id="zaSi" translate="no">${RUTAS.SITIOS.filter(x => x.t !== 'guardacostas' && x.t !== 'combustible').map(x => `<option value="${esc(x.n)}">`).join('')}</datalist>
      <label class="f">¿Qué día sales?<input class="in" type="date" name="f" min="${hoyISO()}" max="${hoyISO(60)}" value="${z ? z.f : ''}"></label>
      <div id="zaFr"><p class="zaP">¿En qué parte del día?</p><div class="zaB">${ops('fr', FR, fr)}</div></div>
      <p class="zaP">¿Quién lo puede ver?</p><div class="zaB">${ops('ve', [['0', 'Solo mi gente'], ['1', 'Todo Crew']], todos ? '1' : '0')}</div><p id="zaVe" style="margin:10px 0 0;font-size:14px;line-height:1.45"></p>
      <details class="det" style="margin-top:12px"${z && (z.h || z.de || z.t) ? ' open' : ''}><summary><span>Add details (opcional)</span></summary>
      <label class="zaS"><input type="checkbox" name="ch"${z && z.h ? ' checked' : ''}><span>Mostrar la hora exacta</span></label><input class="in" type="time" name="h" aria-label="Hora exacta" value="${z && z.h ? z.h : ''}">
      <label class="zaS"><input type="checkbox" name="cd"${z && z.de ? ' checked' : ''}><span>Mostrar de dónde salgo</span></label><input class="in" name="de" maxlength="60" autocomplete="off" aria-label="De dónde sales" placeholder="Ej. Club de Pesca" value="${esc((z && z.de) || '')}">
      <label class="f">Nota<textarea class="in" name="t" maxlength="200" style="min-height:70px" placeholder="Ej. Vamos a pescar en familia">${esc((z && z.t) || '')}</textarea></label></details>${CREW.acepta()}
      <p class="mut" style="font-size:14px;line-height:1.45;margin:14px 0 0">${NOTA} Se borra solo al terminar ese día.</p>
      <button class="btn aq w" style="margin-top:14px">${z ? 'Save' : 'Post'}</button></form>`, m => {
      CREW.sinTeclado(); const f = m.querySelector('form'), b = f.querySelector('.btn.aq'), V = m.querySelector('#zaVe');
      const pintaF = () => {
        m.querySelectorAll('[data-fr]').forEach(x => x.setAttribute('aria-pressed', x.dataset.fr === fr)); m.querySelectorAll('[data-ve]').forEach(x => x.setAttribute('aria-pressed', (x.dataset.ve === '1') === todos));
        [[f.h, f.ch.checked], [f.de, f.cd.checked], [m.querySelector('#zaFr'), !f.ch.checked]].forEach(([x, si]) => { x.style.display = si ? '' : 'none'; });
        const n = miGente().gente.length; V.className = todos ? '' : 'mut'; V.style.color = todos ? 'var(--gold)' : '';
        V.innerHTML = todos ? 'Cualquiera en Crew sabrá qué día no estás en casa. No escribas cuándo vuelves.' : n ? `${n === 1 ? 'Tu gente: 1 persona. Lo ve cuando entra a Crew.' : `Tu gente: ${n} personas. Lo ven cuando entran a Crew.`}` : 'Todavía no tienes a nadie en tu gente. <a href="#/gente" data-close style="color:var(--aqua)">Agregar personas</a>';
      };
      pintaF(); GENTE.traer().then(() => m.isConnected && pintaF()).catch(() => {});
      m.querySelectorAll('[data-fr]').forEach(x => x.onclick = () => { fr = x.dataset.fr; pintaF(); }); m.querySelectorAll('[data-ve]').forEach(x => x.onclick = () => { todos = x.dataset.ve === '1'; pintaF(); });
      f.ch.onchange = f.cd.onchange = pintaF;
      f.onsubmit = async e => {
        e.preventDefault(); const h = f.ch.checked ? f.h.value.slice(0, 5) : '';
        if (f.d.value.trim().length < 3) return toast('Escribe a dónde vas.'); if (!f.f.value) return toast('Escoge el día.'); if (f.ch.checked && !h) return toast('Escribe la hora o quita “Mostrar la hora exacta”.'); if (!f.ch.checked && !fr) return toast('Escoge en qué parte del día sales.');
        if (f.cd.checked && !f.de.value.trim()) return toast('Escribe de dónde sales o quita esa opción.'); if (!todos && !miGente().gente.length) return toast('Agrega a alguien a tu gente o escoge Todo Crew.'); if (f.acepta && !f.acepta.checked) return toast('Acepta las reglas para publicar.');
        b.disabled = true; b.textContent = z ? 'Guardando…' : 'Publicando…';
        try { poner(await api('appZarpePublicar', S.token, { id, d: f.d.value, f: f.f.value, fr, h, de: f.cd.checked ? f.de.value : '', t: f.t.value, todos, acepta: true })); track('zarpe-publicar', todos ? 'todos' : 'gente'); m.remove(); toast(todos ? 'Listo, ya lo ven en Crew.' : 'Listo, ya lo ve tu gente.'); window.scrollTo(0, 0); }
        catch (x) { toast(x.message); b.disabled = false; b.textContent = z ? 'Save' : 'Post'; }
      };
    });
  }
  return { tira: () => { try { return tira(); } catch (e) { console.warn(e); return ''; } }, pinta, publicar, ver };
})();
