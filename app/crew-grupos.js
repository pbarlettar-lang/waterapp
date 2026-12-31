/* Water App · Crew: Groups por deporte. Un grupo por deporte y adentro se escoge la ciudad. Lo del grupo también sale en New. */
const GRUPOS = (() => {
  const G = {
    kite: ['Kite', 'var(--aqua)', '<path d="M2.5 10C5 3 19 3 21.5 10c-5-2.6-14-2.6-19 0z"/><path d="M2.5 10L12 20l9.5-10M12 8v12"/>'],
    pesca: ['Pesca', 'var(--gold)', '<path d="M3 12c4-6 11-6 15 0-4 6-11 6-15 0z"/><path d="M18 12l4-4v8zM8 11h.01"/>'],
    buceo: ['Buceo', 'var(--lime)', '<rect x="3" y="7" width="18" height="9" rx="4"/><path d="M10 16c0-2 4-2 4 0M7 20h.01M12 21h.01"/>'],
    vela: ['Vela', 'var(--sand)', '<path d="M12 3v14M12 4l7 12h-7M10 8l-5 8h5M3 19c3 2 15 2 18 0"/>'],
    surf: ['Surf', 'var(--coral)', '<path d="M2 17c4-9 12-11 17-7-4-1-7 1-7 4s4 4 10 3"/>']
  };
  const CIU = ['Barranquilla', 'Cartagena', 'Santa Marta', 'San Andrés', 'Coveñas', 'Tolú', 'Guatapé'];
  const css = document.createElement('style');
  css.textContent = `.grT{display:flex;gap:10px;overflow-x:auto;padding:16px 18px 4px;scrollbar-width:none}.grT::-webkit-scrollbar{display:none}.grT a{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;border-radius:8px;background:var(--card);padding:0 15px 0 11px;font-weight:700;color:var(--sand);text-decoration:none}.grT a.to{background:none;color:var(--aqua);padding:0 6px}.grF{display:flex;gap:14px;align-items:center;padding:13px 0;border-bottom:1px solid var(--li)}.grF>a{flex:1;min-width:0;display:flex;gap:14px;align-items:center;color:var(--sand);text-decoration:none;line-height:1.3}.grF i{width:58px;height:58px;border-radius:10px;color:#10303d;display:grid;place-items:center;flex:none}.grF strong{display:block;font-size:18px}.grF small{display:block;color:var(--muted);font-size:16px}.grF .btn{min-height:44px;padding:0 16px;font-size:15px;flex:none}.grC{border-radius:10px;background:linear-gradient(150deg,#22b5e3,#1b6f8e);padding:18px;color:#fff;display:flex;gap:14px;align-items:center}.grC>span{flex:1;min-width:0;line-height:1.35}.grC strong{display:block;font-size:18px}.grC .btn{background:#10303d;color:#fff;min-height:44px;flex:none}`;
  document.head.appendChild(css);
  const dib = (k, s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[k][2]}</svg>`;
  const de = a => (/^g-([a-z]+)$/.exec(a || '') || [])[1], es = a => a === 'grupos' || !!G[de(a)];
  const gente = n => n === 1 ? '1 persona' : `${n} personas`, posts = n => n === 1 ? '1 post esta semana' : `${n} posts esta semana`;
  let L = null, ciudad = {}; const llave = k => 'g-' + k + '|' + (ciudad[k] || '');
  const cargo = t => `<div class="empty">${t || 'Cargando…'}</div>`;
  /* fila de New: mis groups y la entrada a todos */
  const tira = mios => `<nav class="grT" aria-label="Groups">${(mios || []).filter(k => G[k]).map(k => `<a href="#/crew/g-${k}"><span style="color:${G[k][1]};display:flex">${dib(k, 22)}</span>${G[k][0]}</a>`).join('')}<a class="to" href="#/crew/grupos">${mios && mios.length ? 'Groups' : 'Únete a un group'}</a></nav>`;
  const nombre = k => G[k] ? G[k][0] : '';
  /* campo para publicar o corregir */
  const campo = (k, c) => `<label class="f">Group (opcional)<select class="in" name="gr"><option value="">Sin group</option>${Object.keys(G).map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${G[x][0]}</option>`).join('')}</select></label><label class="f" data-gc${k ? '' : ' hidden'}>Ciudad del group<select class="in" name="gc"><option value="">Todas</option>${CIU.map(x => `<option translate="no"${x === c ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
  const oyeCampo = f => { if (f.gr) f.gr.onchange = () => { f.querySelector('[data-gc]').hidden = !f.gr.value; }; };
  const lista = () => !L ? cargo() : `<p class="mut" style="margin:0 0 6px;line-height:1.45">Únete a los tuyos y mira solo lo de tu deporte.</p>${L.map(x => `<div class="grF"><a href="#/crew/g-${x.k}"><i style="background:${G[x.k][1]}">${dib(x.k, 30)}</i><span><strong>${G[x.k][0]}</strong><small>${x.n ? `<span>${gente(x.n)}</span>` : '<span>Sé la primera persona</span>'}${x.p ? ` · <span>${posts(x.p)}</span>` : ''}</small></span></a><button type="button" class="btn ${x.yo ? 'sec' : 'aq'}" data-jo="${x.k}" aria-label="${x.yo ? 'Salir de' : 'Unirme a'} ${G[x.k][0]}">${x.yo ? 'Joined' : 'Join'}</button></div>`).join('')}<p class="mut" style="font-size:16px;line-height:1.45;margin:16px 0 0">Los demás ven cuántas personas hay, no quiénes son.</p>`;
  const cuerpo = k => {
    const x = CREW.PER.get(llave(k)), c = ciudad[k] || ''; if (!x) return cargo(); const g = x.g;
    return `<div class="pad" style="padding-bottom:12px"><div class="grC">${dib(k, 46)}<span><strong>${g.n ? gente(g.n) : 'Group nuevo'}</strong>${g.nc ? `<span>${`${g.nc} en ${c}`}</span>` : g.yo ? '<span>Ya estás adentro</span>' : '<span>Únete para verlo en tu Crew</span>'}</span><button type="button" class="btn" ${g.yo ? 'data-po' : `data-jo="${k}"`}>${g.yo ? 'Post' : 'Join'}</button></div></div>
      ${g.ciu.length ? `<div class="chips" role="group" aria-label="Ciudad">${['', ...g.ciu].map(y => `<button type="button" class="ch ${y === c ? 'on' : ''}" style="min-height:44px" data-ci="${y}" aria-pressed="${y === c}"${y ? ' translate="no"' : ''}>${y || 'Todas'}</button>`).join('')}</div>` : ''}
      ${x.lista.length ? x.lista.map(CREW.post).join('') + (x.mas ? '<div class="pad" style="padding-top:18px"><button type="button" class="btn sec w" data-ms>Ver más</button></div>' : '<p class="empty">Ya viste todo.</p>') : '<div class="empty"><strong style="display:block;color:var(--sand);font-size:19px;margin-bottom:6px">Todavía no hay posts aquí</strong>Sube el primero y estrena el group.</div>'}`;
  };
  const vista = (a, cab) => a === 'grupos' ? `${cab('Groups', 'crew')}<div class="pad" id="grL">${lista()}</div>` : `${cab(nombre(de(a)), 'crew/grupos')}<div id="grG">${cuerpo(de(a))}</div>`;
  async function entrar(k, b, si) {
    if (!si && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Salir?'; setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.seguro; b.textContent = 'Joined'; } }, 4000); return; }
    b.disabled = true;
    try { const r = await api('appCrewGrupo', S.token, k, si); if (!r.ok) throw new Error(r.error); track('crew-group-' + (si ? 'join' : 'salir'), k); CREW.misGrupos(r.mios); const x = L && L.find(y => y.k === k); if (x && x.yo !== si) { x.yo = si; x.n += si ? 1 : -1; } CREW.PER.forEach((v, q) => { if (q.startsWith('g-' + k + '|') && v.g.yo !== si) { v.g.yo = si; v.g.n += si ? 1 : -1; } }); if (si) toast(`Ya estás en ${nombre(k)}.`); return true; }
    catch (e) { toast(e.message); b.disabled = false; delete b.dataset.seguro; b.textContent = si ? 'Join' : 'Joined'; }
  }
  function montarLista() {
    const C = $('#grL'), pinta = () => { if (C.isConnected) C.innerHTML = lista(); };
    C.onclick = async e => { const b = e.target.closest('[data-jo]'); if (!b) return; const x = L.find(y => y.k === b.dataset.jo); if (await entrar(x.k, b, !x.yo)) pinta(); };
    api('appCrewGrupos', S.token).then(r => { if (!r.ok) throw new Error(r.error); L = r.lista; pinta(); }).catch(e => { if (!L && C.isConnected) C.innerHTML = cargo(esc(e.message)); });
  }
  async function montarGrupo(k) {
    const C = $('#grG'); let q = llave(k);
    const pinta = () => { if (!C.isConnected || q !== llave(k)) return; C.innerHTML = cuerpo(k); CREW.oye(C); CREW.fotos(C);
      const b = s => C.querySelector(s), jo = b('[data-jo]'), po = b('[data-po]'), ms = b('[data-ms]');
      if (jo) jo.onclick = async () => { if (await entrar(k, jo, true)) pinta(); }; if (po) po.onclick = () => CREW.publicar('', { k, c: ciudad[k] || '' });
      if (ms) ms.onclick = () => { ms.disabled = true; ms.textContent = 'Cargando…'; trae(CREW.PER.get(q).lista.at(-1).f); };
      C.querySelectorAll('[data-ci]').forEach(x => x.onclick = () => { ciudad[k] = x.dataset.ci; q = llave(k); pinta(); trae(0); }); };
    const trae = async antes => { const de = q; try { const r = await api('appCrew', S.token, antes, 'G:' + de.slice(2)); if (!r.ok) throw new Error(r.error); const v = CREW.PER.get(de), ya = new Set(antes && v ? v.lista.map(p => p.id) : []); CREW.PER.set(de, { g: r.g || v.g, lista: antes ? [...v.lista, ...r.lista.filter(p => !ya.has(p.id))] : r.lista, mas: r.mas }); pinta(); } catch (e) { if (!C.isConnected || de !== q) return; if (CREW.PER.get(q)) { toast(e.message); pinta(); } else C.innerHTML = cargo(esc(e.message)); } };
    pinta(); trae(0);
  }
  const montar = a => a === 'grupos' ? montarLista() : montarGrupo(de(a));
  return { es, vista, montar, tira, nombre, campo, oyeCampo, salir: () => { L = null; ciudad = {}; } };
})();
