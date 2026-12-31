/* Water App · Fotos del bote al salir y al volver (bitácora del bote).
   - Seis, una por una: de frente, de atrás, cada lado y las dos cubiertas. Se puede guardar sin alguna; queda anotado cuál faltó.
   - Si el capitán y la marina anotan la misma salida o el mismo regreso, al segundo solo se le piden las que falten.
   - #/bitacora/fotos-REF las compara con las de la vez anterior. Las ven el dueño, el capitán y la marina. */
const FOT = (() => {
  const V = [['fr', 'Frente'], ['at', 'De atrás'], ['ba', 'Lado babor'], ['es', 'Lado estribor'], ['ad', 'Cubierta de adelante'], ['ct', 'Cubierta de atrás']], nom = v => (V.find(x => x[0] === v) || [])[1];
  /* el bote visto desde arriba, con la parte que toca resaltada */
  const dib = (v, c) => { const o = { fr: 'M12 2l4 5H8z', at: 'M7 19h10v3H7z', ba: 'M2 9h3v9H2z', es: 'M19 9h3v9h-3z', ad: 'M12 5c2 2 3 4 3.5 6h-7C9 9 10 7 12 5z', ct: 'M8 13h8v5H8z' }[v]; return `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M12 3c4 3 5 7 5 11v6H7v-6c0-4 1-8 5-11z" fill="none" stroke="var(--muted)" stroke-width="1.5"/><path d="${o}" fill="${c || 'var(--gold)'}"/></svg>`; };
  /* las horas de la bitácora son de Colombia */
  const min = r => Date.parse(`${r.fecha}T${r.hora || '00:00'}:00Z`) / 6e4;
  /* las salidas y regresos con fotos, lo más nuevo primero; lo que anotaron dos personas con menos de 3 horas es uno solo */
  function grupos(regs) {
    const G = []; let ult = null;
    regs.filter(r => (r.tipo === 'Zarpe' || r.tipo === 'Regreso') && !/^Anulado/.test(r.estado)).forEach(r => {
      if (!ult || ult.tipo !== r.tipo || ult.min - min(r) > 180) G.push(ult = { tipo: r.tipo, fecha: r.fecha, hora: r.hora, min: min(r), ids: [], f: {}, faltan: [] });
      ult.ids.push(r.id); ult.min = min(r); r.arch.forEach(a => { if (a.v && !ult.f[a.v]) ult.f[a.v] = a; }); ult.faltan.push(...(r.faltan || []));
    });
    G.forEach(g => { g.faltan = V.map(x => x[0]).filter(v => g.faltan.includes(v) && !g.f[v]); }); return G;
  }
  const hay = g => Object.keys(g.f).length > 0;
  /* las que ya tomó otra persona de esta misma salida o regreso */
  const tomadas = (s, tipo) => { const a = Date.now() / 6e4 - 300, g = grupos(s ? s.registros : [])[0]; return g && g.tipo === tipo && a - g.min < 180 ? Object.keys(g.f) : []; };
  /* debajo de un registro */
  function reg(r, b, s) {
    const n = r.arch.filter(a => a.v && a.u), g = r.faltan || n.length ? grupos(s.registros).find(x => x.ids.includes(r.id)) : null; if (!g || !n.length && !g.faltan.length) return '';
    return `${n.length ? `<a href="#/bitacora/fotos-${esc(b.ref)}" data-fg="${esc(r.id)}" style="display:block;margin-top:8px;color:inherit;text-decoration:none"><span style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px">${n.map(a => `<img src="${esc(a.u)}" alt="${nom(a.v)}" loading="lazy" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;display:block;background:var(--ink2)">`).join('')}</span><span style="display:flex;align-items:center;min-height:44px;color:var(--aqua);font-weight:700;font-size:16px">Ver y comparar las fotos</span></a>` : ''}${g.faltan.length ? `<p style="margin:4px 0 0;font-size:16px;line-height:1.4;color:var(--gold)"><span>Faltaron fotos:</span> ${g.faltan.map(v => `<span>${nom(v)}</span>`).join(', ')}</p>` : ''}`;
  }
  let sel = '';
  const elegir = id => { sel = id; };
  function pantalla(b, s, cuando) {
    const T = { Zarpe: 'Al zarpar', Regreso: 'Al arribar' }, G = grupos(s.registros).filter(hay); if (!G.length) return '<div class="empty">Todavía no hay fotos del bote. Se toman al anotar que zarpó o que arribó.</div>';
    const i = Math.max(0, G.findIndex(g => g.ids.includes(sel))), a = G[i], z = G[i + 1], c = (g, v) => g && (g.f[v] ? `<a href="${esc(g.f[v].u)}" target="_blank" rel="noopener"><img src="${esc(g.f[v].u)}" alt="${nom(v)}, ${T[g.tipo].toLowerCase()}" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;display:block;background:var(--ink2)"></a>` : '<span class="mut" style="display:flex;align-items:center;justify-content:center;aspect-ratio:4/3;border-radius:8px;background:var(--ink2);font-size:16px">Sin foto</span>'), t = g => `<span style="line-height:1.35"><strong style="display:block">${T[g.tipo]}</strong><span class="mut" style="font-size:16px">${cuando(g.fecha, g.hora)}</span></span>`, col = `display:grid;grid-template-columns:${z ? 'repeat(2,minmax(0,1fr))' : '1fr'};gap:10px`;
    return `<p style="margin:0 0 14px;line-height:1.45;font-size:17px">${z ? 'Mira si algo cambió. Toca una foto para verla grande.' : 'Cuando haya fotos de otra salida o regreso, aquí las comparas.'}</p><div style="${col}">${z ? t(z) : ''}${t(a)}</div>${V.filter(([v]) => a.f[v] || z && z.f[v]).map(([v, n]) => `<h2 style="font-size:17px;margin:18px 0 8px">${n}</h2><div style="${col}">${z ? c(z, v) : ''}${c(a, v)}</div>`).join('')}
${G.length > 1 ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px"><button type="button" class="btn sec" data-fi="${G[i + 1] ? esc(G[i + 1].ids[0]) : ''}" ${G[i + 2] ? '' : 'disabled'}>Anteriores</button><button type="button" class="btn sec" data-fi="${i ? esc(G[i - 1].ids[0]) : ''}" ${i ? '' : 'disabled'}>Siguientes</button></div>` : ''}`;
  }
  /* al anotar. o: { ya: las que tomó otra persona, abierto, subir(archivo, foto) } → { lista, faltan } */
  function pedir(c, o) {
    const L = V.filter(([v]) => !o.ya.includes(v)), F = {}; let cual = L.length ? L[0][0] : '';
    if (!L.length) { c.innerHTML = `<p style="margin:14px 0 0;display:flex;gap:8px;align-items:center;font-size:16px">${ic('check', 'var(--lime)', 20)}<span>Las fotos del bote ya están. No hay que repetirlas.</span></p>`; return { lista: () => [], faltan: () => [] }; }
    const sigue = () => { const i = L.findIndex(x => x[0] === cual), r = [...L.slice(i + 1), ...L.slice(0, i + 1)].find(x => !F[x[0]]); cual = r ? r[0] : ''; }, n = () => L.filter(x => F[x[0]]).length;
    const pinta = () => {
      const cu = `<p class="mut" style="margin:4px 0 10px;font-size:16px;line-height:1.4">${o.ya.length ? 'Las otras ya las tomaron. Solo faltan estas.' : 'Sirven para comparar si algo cambió. Que salga el bote, no la gente.'}</p>
${cual ? `<button type="button" class="btn aq w" data-ft="${cual}" style="min-height:64px;gap:10px"><span style="background:var(--ink);border-radius:10px;display:flex;padding:3px">${dib(cual)}</span><span style="text-align:left;line-height:1.25"><span style="display:block;font-size:15px;font-weight:600">Foto ${n() + 1} de ${L.length}</span><span style="display:block">${nom(cual)}</span></span></button>` : `<p style="margin:0;display:flex;gap:8px;align-items:center;font-size:16px">${ic('check', 'var(--lime)', 20)}<span>Listas todas las fotos</span></p>`}
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px">${L.map(([v, t]) => { const f = F[v]; return `<button type="button" data-ft="${v}" aria-label="${t}" style="border:2px solid ${f ? f.e === 'mal' ? 'var(--coral)' : f.e === 'ok' ? 'var(--lime)' : 'var(--muted)' : v === cual ? 'var(--aqua)' : 'transparent'};background:var(--ink2);border-radius:8px;padding:0 0 6px;font:inherit;color:var(--sand);cursor:pointer;overflow:hidden;min-width:0"><span style="display:flex;align-items:center;justify-content:center;height:62px;${f ? `background:url(${f.url}) center/cover` : ''}">${f ? '' : dib(v)}</span><span style="display:block;font-size:12.5px;line-height:1.25;margin-top:5px;padding:0 4px">${f && f.e !== 'ok' ? f.e === 'mal' ? 'No subió. Repetir' : 'Subiendo…' : t}</span></button>`; }).join('')}</div>`;
      const d = c.querySelector('details'), ab = d ? d.open : o.abierto;
      c.innerHTML = `<details class="det" style="margin-top:14px"${ab ? ' open' : ''}><summary><span>Fotos del bote</span>${n() ? ` <span class="mut" translate="no">${n()}/${L.length}</span>` : ''}</summary>${cu}</details><input type="file" accept="image/*" capture="environment" class="vo" tabindex="-1" aria-hidden="true">`;
      const I = c.querySelector('input'); c.querySelectorAll('[data-ft]').forEach(b => b.onclick = () => { cual = b.dataset.ft; I.click(); });
      I.onchange = () => { const x = I.files[0]; if (!x) return; if (F[cual]) URL.revokeObjectURL(F[cual].url); const v = cual, f = F[v] = { v, n: nom(v) + '.jpg', t: 'image/jpeg', f: 0, e: 'sube', url: URL.createObjectURL(x) }; f.p = o.subir(f, x).then(() => { if (c.isConnected && F[v] === f) pinta(); }); sigue(); pinta(); };
    };
    pinta();
    return { lista: () => Object.values(F), faltan: () => o.abierto || n() ? L.map(x => x[0]).filter(v => !F[v] || F[v].e !== 'ok') : [] };
  }
  return { pedir, tomadas, reg, pantalla, elegir, grupos };
})();
