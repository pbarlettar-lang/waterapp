/* Water App · Lo que está malo y las cotizaciones de la marina (bitácora del bote).
   - Un daño queda a la vista del dueño, el capitán y la marina hasta que se anota su arreglo.
   - El dueño o el capitán piden la cotización, la marina la manda y solo el dueño acepta. El capitán ve en qué va, sin precios (lo decide appBitaCotizar en BitacoraBote.gs).
   - Aquí no se cobra nada: el pago lo acuerdan entre ellos. */
const COT = (() => {
  const nom = t => `<span translate="no">${esc(t)}</span>`, area = 'width:100%;min-height:96px;resize:vertical;font:inherit';
  const marinas = s => s.gente.filter(x => x.rol === 'marina' && !x.espera && x.id), abierta = q => /^(pedida|enviada|aceptada)$/.test(q.e);
  const bt = (k, id, t, c) => `<button type="button" class="btn ${c || 'sec'}" data-c="${k}" data-id="${esc(id)}" style="flex:1 1 130px;min-height:46px">${t}</button>`, fila = l => l.some(Boolean) ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${l.filter(Boolean).join('')}</div>` : '';
  const precio = q => `<strong style="display:block;font-size:22px;margin-top:4px" translate="no">${esc(cop(q.precio))}</strong><p style="margin:4px 0 0;line-height:1.45;font-size:16px;overflow-wrap:anywhere">${nom(q.incluye)}</p>${q.dias ? `<p class="mut" style="margin:4px 0 0;font-size:16px">${q.dias === 1 ? 'Tarda 1 día' : `Tarda ${q.dias} días`}</p>` : ''}`;
  function una(q, b, adj) {
    const m = b.rol === 'marina', d = b.rol === 'dueno', t = { pedida: m ? 'Te piden una cotización' : 'Falta que mande la cotización', enviada: d ? 'Mandó su cotización' : m ? 'El dueño la está revisando' : 'Mandó la cotización. El dueño decide.', aceptada: m ? 'Aceptaron tu cotización' : 'Cotización aceptada', rechazada: m ? 'No aceptaron tu cotización' : 'Cotización no aceptada', no: m ? 'Dijiste que no puedes hacerlo' : 'No puede hacerlo' }[q.e];
    const c = q.e === 'aceptada' ? 'var(--lime)' : q.e === 'rechazada' || q.e === 'no' ? 'var(--muted)' : 'var(--gold)';
    return `<div data-cot="${esc(q.id)}" style="margin-top:12px;padding:10px 0 0 12px;border-left:3px solid ${c}">${m ? '' : `<strong style="display:block">${nom(q.marina)}</strong>`}<span style="font-size:16px;color:${c === 'var(--muted)' ? 'var(--sand)' : c}">${t}</span>${q.precio ? precio(q) : ''}${q.nota ? `<p style="margin:4px 0 0;font-size:16px;line-height:1.4">${/^Escogieron otra cotización\.$/.test(q.nota) ? `<span>${esc(q.nota)}</span>` : nom(q.nota)}</p>` : ''}${q.arch && q.arch.length ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${q.arch.map(adj).join('')}</div>` : ''}
${m ? fila(q.e === 'pedida' ? [bt('mandar', q.id, 'Mandar cotización', 'aq'), bt('no', q.id, 'No puedo')] : q.e === 'enviada' ? [bt('mandar', q.id, 'Cambiar'), bt('cancelar', q.id, 'Retirar')] : q.e === 'aceptada' ? [bt('hecho', q.id, 'Ya quedó listo', 'aq')] : [bt('mandar', q.id, 'Mandar otra')])
      : fila([d && q.e === 'enviada' && bt('aceptar', q.id, 'Aceptar', 'aq'), d && q.e === 'enviada' && bt('rechazar', q.id, 'No, gracias'), q.e === 'pedida' && bt('cancelar', q.id, 'Cancelar pedido'), d && q.e === 'aceptada' && bt('cancelar', q.id, 'Cancelar')])}</div>`;
  }
  /* en la pantalla del bote */
  function tarjeta(b, s, adj, cuando) {
    const malo = s.malo || [], Q = s.cots || [], sueltas = Q.filter(q => !q.dano || !malo.some(r => r.id === q.dano)), marina = b.rol === 'marina', M = marinas(s);
    return (malo.length ? `<h2 class="gru" id="coM">Qué está malo</h2>${malo.map(r => {
      const q = Q.filter(x => x.dano === r.id), pedir = marina ? !q.length && bt('mandar', r.id, 'Mandar cotización') : M.some(x => !q.some(y => y.mid === x.id && abierta(y))) && !q.some(y => y.e === 'aceptada') && bt('pedir', r.id, q.some(abierta) ? 'Pedir otra cotización' : 'Pedir cotización', q.some(abierta) ? 'sec' : 'aq'), f = r.arch.map(adj).join('');
      return `<div class="cd" data-malo="${esc(r.id)}" style="display:block;margin-top:8px;border-left:4px solid var(--coral)"><strong style="display:block;font-size:18px;line-height:1.35;overflow-wrap:anywhere" translate="no">${esc(r.detalle)}</strong><span class="mut" style="font-size:16px"><span>Desde</span> ${cuando(r.fecha, r.hora)} · ${r.por ? `<span>Anotó</span> ${nom(r.por)}` : '<span>Lo anotaste tú</span>'}</span>${f ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${f}</div>` : ''}${q.map(x => una(x, b, adj)).join('')}${q.some(x => x.e === 'aceptada' && marina) ? '' : fila([pedir, bt('arreglo', r.id, 'Ya se arregló')])}</div>`;
    }).join('')}` : '') + (sueltas.length ? `<h2 class="gru">Cotizaciones</h2>${sueltas.map(q => `<div class="cd" style="display:block;margin-top:8px"><strong style="display:block;font-size:18px;line-height:1.35;overflow-wrap:anywhere" translate="no">${esc(q.que)}</strong>${una(q, b, adj)}</div>`).join('')}` : '');
  }
  /* lo que espera a esta persona, arriba de todo o en la lista de botes */
  const pedido = (b, x) => `<a class="cd row lnk" href="#/bitacora/${esc(b.ref)}" data-ir="1" style="margin-top:8px;border-left:4px solid ${x.cot === 'aceptada' ? 'var(--lime)' : 'var(--gold)'};align-items:center;min-height:60px"><span style="flex:1;min-width:0"><strong style="display:block">${nom(x.por)} <span>${x.cot === 'pedida' ? 'pide una cotización' : x.cot === 'aceptada' ? 'aceptó tu cotización' : 'te mandó una cotización'}</span></strong><span style="font-size:16px;line-height:1.35;overflow-wrap:anywhere" translate="no">${esc(b.nombre)}: ${esc(x.t)}</span></span><span style="color:var(--aqua);font-size:22px" aria-hidden="true">›</span></a>`;

  const cabeza = (t, x) => `<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:21px">${t}</h2><button type="button" class="ib" data-close aria-label="Cerrar">✕</button></div>${x ? `<p style="margin:6px 0 0;font-size:17px;line-height:1.4;overflow-wrap:anywhere" translate="no">${esc(x)}</p>` : ''}`;
  const err = '<p data-e role="alert" style="color:var(--gold);font-size:16px;margin:12px 0 0"></p>';
  /* o: { hacer(d, bien) → promesa, subidor() → subir(archivo, foto), anotar(pre) } */
  function form(m, f) { const F = m.querySelector('form'), E = m.querySelector('[data-e]'), G = F.querySelector('button:not([type=button])'); F.oninput = () => { E.textContent = ''; }; F.onsubmit = async e => { e.preventDefault(); E.textContent = ''; G.disabled = true; try { await f(F, E); m.remove(); } catch (x) { if (x && x.message) E.textContent = x.message; } G.disabled = false; }; }
  function pedir(b, s, r, o) {
    const Q = (s.cots || []).filter(q => r && q.dano === r.id && abierta(q)), M = marinas(s).filter(x => !Q.some(q => q.mid === x.id));
    modal(`${cabeza('Pedir cotización', r ? r.detalle : '')}<form novalidate>${r ? '' : `<label class="f">¿Qué quieres cotizar?<textarea class="in" name="detalle" maxlength="300" placeholder="Ej. Pintura del casco" style="${area}"></textarea></label>`}
${M.length > 1 ? `<fieldset style="border:none;padding:0;margin:14px 0 0"><legend style="font-weight:600;padding:0">¿A quién?</legend>${M.map(x => `<label style="display:flex;align-items:center;gap:10px;min-height:46px"><input type="checkbox" name="m" value="${esc(x.id)}" checked style="width:22px;height:22px">${nom(x.nombre)}</label>`).join('')}</fieldset>` : `<p style="margin:12px 0 0;font-size:17px"><span>Se la pides a</span> <strong translate="no">${esc(M[0].nombre)}</strong></p>`}
<p class="mut" style="margin:10px 0 0;font-size:16px;line-height:1.45">${b.rol === 'dueno' ? 'Te avisamos cuando la mande. Tú decides si la aceptas.' : 'El dueño recibe el precio y decide si la acepta.'}</p>${err}<button class="btn aq w" style="margin-top:8px">Pedir</button></form>`, m => form(m, async F => {
      const det = r ? '' : F.detalle.value.trim(), a = M.length > 1 ? [...F.querySelectorAll('[name=m]:checked')].map(x => x.value) : [M[0].id]; if (!r && !det) throw new Error('Escribe qué quieres cotizar.'); if (!a.length) throw new Error('Escoge a qué marina.');
      await o.hacer({ que: 'pedir', dano: r ? r.id : '', detalle: det, marinas: a }, 'Listo, ya le avisamos');
    }));
  }
  function mandar(b, q, r, o) {
    const A = []; q = q || {}; const viejos = q.arch || [], libre = !q.que && !r;
    modal(`${cabeza('Mandar cotización', libre ? '' : q.que || r.detalle)}<form novalidate>${libre ? `<label class="f">¿Qué vas a cotizar?<textarea class="in" name="detalle" maxlength="300" placeholder="Ej. Pintura del casco" style="${area}"></textarea></label>` : ''}<label class="f">Precio total (COP)<input class="in" name="precio" type="text" inputmode="numeric" autocomplete="off" maxlength="18" value="${q.precio ? q.precio.toLocaleString('es-CO') : ''}" placeholder="Ej. 850.000"></label>
<label class="f">¿Qué incluye?<textarea class="in" name="incluye" maxlength="500" placeholder="Ej. Bomba nueva, instalación y prueba" style="${area}">${esc(q.incluye || '')}</textarea></label><label class="f">¿Cuántos días tarda?<input class="in" name="dias" type="number" inputmode="numeric" min="1" max="999" value="${q.dias || ''}" placeholder="Opcional"></label>
${o.archivos ? `<label class="btn sec w" style="margin-top:14px;position:relative">${ic('archivo', 'currentColor', 20)}<span>${viejos.length ? 'Cambiar el archivo' : 'Agregar PDF o foto'}</span><input type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" multiple style="position:absolute;opacity:0;width:1px;height:1px"></label><div data-l style="font-size:16px;line-height:1.7;margin-top:6px;overflow-wrap:anywhere"></div>` : ''}
<p class="mut" style="margin:10px 0 0;font-size:16px;line-height:1.45">El precio solo lo ve el dueño del bote. La app no cobra: el pago lo acuerdan ustedes.</p>${err}<button class="btn aq w" style="margin-top:8px">Mandar</button></form>`, m => {
      const I = m.querySelector('input[type=file]'), L = m.querySelector('[data-l]'), subir = o.archivos && o.subidor();
      const pinta = () => { L.innerHTML = A.length ? A.map(a => `${nom(a.n)} <span class="mut">${a.e === 'sube' ? 'Subiendo…' : a.e === 'mal' ? 'No subió' : '✓'}</span>`).join('<br>') : viejos.map(a => nom(a.n)).join('<br>'); };
      if (I) { pinta(); I.onchange = () => { A.length = 0; [...I.files].slice(0, 3).forEach(f => { const a = { n: f.name.slice(0, 60), f: 0, e: 'sube' }; A.push(a); a.p = subir(a, f).then(pinta); }); I.value = ''; pinta(); }; }
      const P1 = m.querySelector('[name=precio]'); P1.oninput = () => { const n = P1.value.replace(/\D/g, ''); P1.value = n ? Number(n).toLocaleString('es-CO') : ''; };
      form(m, async F => {
        const p = Number(F.precio.value.replace(/\D/g, '')), det = libre ? F.detalle.value.trim() : ''; if (libre && !det) throw new Error('Escribe qué vas a cotizar.'); if (!p) throw new Error('Escribe el precio.'); if (!F.incluye.value.trim()) throw new Error('Escribe qué incluye.');
        await Promise.all(A.map(a => a.p)); const mal = A.find(a => a.e === 'mal'); if (mal) throw new Error(mal.error || 'Un archivo no subió. Intenta de nuevo.');
        await o.hacer({ que: 'mandar', id: q.id || '', dano: r ? r.id : '', detalle: det, precio: p, incluye: F.incluye.value.trim(), dias: F.dias.value, conserva: true, arch: A.map(a => ({ k: a.k, n: a.n, t: a.t })) }, 'Cotización enviada');
      });
    });
  }
  const razon = (tit, q, que, boton, o, bien) => modal(`${cabeza(tit, q.que)}<form novalidate><label class="f">¿Quieres decir por qué?<textarea class="in" name="nota" maxlength="200" placeholder="Opcional" style="${area}"></textarea></label>${err}<button class="btn aq w" style="margin-top:8px">${boton}</button></form>`, m => form(m, F => o.hacer({ que, id: q.id, nota: F.nota.value.trim() }, bien)));
  const aceptar = (q, o) => modal(`${cabeza('Aceptar cotización', q.que)}<form novalidate><p style="margin:12px 0 0;font-size:17px"><strong translate="no">${esc(q.marina)}</strong></p>${precio(q)}<p style="margin:14px 0 0;line-height:1.45;font-size:16px">La app no te cobra nada. El pago lo acuerdas con la marina.</p>${err}<button class="btn aq w" style="margin-top:8px">Sí, aceptar</button><button type="button" class="btn sec w" data-close style="margin-top:10px">Todavía no</button></form>`, m => form(m, () => o.hacer({ que: 'aceptar', id: q.id, precio: q.precio }, 'Listo, ya le avisamos')));
  function botones(c, b, s, o) {
    c.querySelectorAll('[data-ir]').forEach(a => a.onclick = e => { const t = c.querySelector('[data-cot],[data-malo]'); if (t) { e.preventDefault(); (c.querySelector('[data-cot]') || t).scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
    if (!b || !s) return; const Q = s.cots || [], malo = s.malo || [];
    c.querySelectorAll('[data-c]').forEach(x => x.onclick = () => {
      const k = x.dataset.c, q = Q.find(y => y.id === x.dataset.id), r = malo.find(y => y.id === (q ? q.dano : x.dataset.id));
      if (k === 'pedir') return pedir(b, s, r, o); if (k === 'mandar') return mandar(b, q, r, o); if (k === 'aceptar') return aceptar(q, o);
      if (k === 'rechazar') return razon('No aceptar la cotización', q, 'rechazar', 'No aceptar', o, 'Listo, ya le avisamos'); if (k === 'no') return razon('No puedo hacerlo', q, 'no', 'Avisar', o, 'Listo, ya le avisamos');
      if (k === 'cancelar') { if (o.dosVeces(x, 'Toca otra vez')) o.hacer({ que: 'cancelar', id: q.id }).catch(e => toast(e.message)); return; }
      if (k === 'arreglo') return o.anotar({ dano: r.id, detalle: r.detalle }); if (k === 'hecho') return o.anotar({ dano: q.dano, cot: q.id, detalle: q.que, costo: q.precio });
    });
  }
  /* al anotar un arreglo: cuál de los daños quedó listo */
  const cuales = (s, pre) => { const l = (s && s.malo) || []; return l.length ? `<fieldset style="border:none;padding:0;margin:14px 0 0;min-width:0"><legend style="font-weight:600;font-size:16px;padding:0">¿Qué daño quedó arreglado?</legend>${l.map(r => `<label style="display:flex;align-items:center;gap:10px;min-height:46px;line-height:1.35"><input type="checkbox" data-dn="${esc(r.id)}" ${pre && pre.dano === r.id ? 'checked' : ''} style="width:22px;height:22px;flex:none"><span style="min-width:0;overflow-wrap:anywhere" translate="no">${esc(r.detalle)}</span></label>`).join('')}</fieldset>` : ''; };
  return { tarjeta, pedido, pedir, mandar, botones, cuales, marinas };
})();
