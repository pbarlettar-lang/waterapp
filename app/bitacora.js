/* Water App · Bitácora del bote: el dueño, su capitán y su marina anotan en el mismo bote.
   - Todo llega en una sola respuesta de appBita (apps-script/BitacoraBote.gs). Quién ve qué lo decide el servidor; aquí solo se pinta.
   - Lo último se guarda en el celular (wa_bita) para abrir al instante; por detrás se pone al día.
   - #/bitacora = mis botes (con uno solo, entra directo) · #/bitacora/ID = un bote · #/bitacora/gente-ID = quién la lleva · #/bitacora/cosas-ID = inventario (inventario.js) · #/bitacora/motor-ID = horas de los motores (motores.js) · #/bitacora/ubica-ID = dónde está (ubicacion.js) · #/bitacora/inv-CLAVE = invitación por enlace.
   - En Inicio sale una sola tarjeta, y solo a quien comparte una bitácora (tarjeta). */
const BITA = (() => {
  /* P (los íconos) nace después que este archivo */
  const iconos = () => { if (!P.salio) Object.assign(P, { salio: '<path d="M6 18L18 6M9 6h9v9"/>', volvio: '<path d="M18 6L6 18M15 18H6V9"/>', gota: '<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>', archivo: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v5h4M10 13h5M10 17h5"/>' }); };
  const T = { Zarpe: ['salio', 'var(--aqua)', 'Salió'], Regreso: ['volvio', 'var(--aqua)', 'Volvió'], Combustible: ['fuel', 'var(--gold)', 'Tanqueó'], Lavada: ['gota', 'var(--aqua)', 'Lavada'], Arreglo: ['wrench', 'var(--lime)', 'Arreglo'], 'Daño': ['aviso', 'var(--coral)', 'Daño'], Compra: ['shop', 'var(--gold)', 'Compra'], Pedido: ['bell', 'var(--gold)', 'Pedido'], Inventario: ['check', 'var(--lime)', 'Inventario'], Motores: ['wrench', 'var(--lime)', 'Horas de los motores'], Mantenimiento: ['wrench', 'var(--lime)', 'Mantenimiento'] };
  const tp = t => T[t] || ['book', 'var(--aqua)', t || 'Otro'], ROL = { dueno: 'Dueño', capitan: 'Capitán', marina: 'Marina' };
  const vacio = () => ({ botes: [], invitaciones: [], sel: {} });
  let D = null, pidiendo = 0, ver = '';
  const yo = () => (S.datos && S.datos.usuario && S.datos.usuario.codigo) || '';
  const datos = () => { if (!D || D.yo !== yo()) { const g = ls.get('wa_bita', null); D = g && g.yo === yo() ? g : { yo: yo(), t: 0, ...vacio() }; } return D; };
  const poner = r => {
    if (!r || !r.ok) { const e = new Error((r && r.error) || 'No pudimos conectarnos. Intenta de nuevo.'); e.r = r; throw e; }
    if (r.sel && r.sel.ubi && r.sel.ubi.p) r.sel.ubi.p.t = Date.now() - r.sel.ubi.p.hace * 1000;
    if (r.sel && !(r.botes.find(b => b.ref === r.sel.ref).donde || {}).e?.startsWith('fuera') && UBI.activo(r.sel.ref)) UBI.soltar();   // ya volvió
    const d = datos(), sel = { ...d.sel }; if (r.sel) sel[r.sel.ref] = r.sel; Object.keys(sel).forEach(k => { if (!r.botes.some(b => b.ref === k)) delete sel[k]; });
    D = { yo: yo(), t: Date.now(), botes: r.botes, invitaciones: r.invitaciones, archivos: r.archivos, sel };
    ls.set('wa_bita', { ...D, sel: Object.fromEntries(Object.entries(sel).map(([k, v]) => [k, { ...v, ubi: v.ubi && { e: v.ubi.e }, registros: v.registros.slice(0, 20).map(x => ({ ...x, arch: x.arch.map(a => ({ n: a.n, t: a.t })) })) }])) });   // los enlaces de los archivos vencen y la ubicación cambia: no se guardan
    return r;
  };
  const traer = async ref => poner(await api('appBita', S.token, ref || ''));
  const salir = () => { D = null; INV.soltar(); UBI.soltar(); ls.set('wa_bita', null); };

  /* ---------- fechas ---------- */
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hora = h => { if (!/^\d\d:\d\d/.test(h || '')) return ''; const [a, b] = h.split(':'); return `${+a % 12 || 12}:${b} ${+a < 12 ? 'AM' : 'PM'}`; };
  const dia = f => { const h = new Date(); if (f === iso(h)) return 'Hoy'; h.setDate(h.getDate() - 1); if (f === iso(h)) return 'Ayer'; const d = new Date(f + 'T12:00:00'); return isNaN(d) ? f : d.toLocaleDateString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
  const cuando = (f, h) => `<span>${esc(dia(f))}</span>${hora(h) ? `<span translate="no">, ${hora(h)}</span>` : ''}`;

  /* ---------- piezas ---------- */
  const nom = t => `<span translate="no">${esc(t)}</span>`;
  const ico = (i, c) => `<span style="width:44px;height:44px;border-radius:50%;background:var(--sea);display:flex;align-items:center;justify-content:center;flex:none">${ic(i, c)}</span>`;
  const donde = b => { const e = b.donde && b.donde.e; return !e ? '' : `<span style="flex:none;border-radius:99px;padding:5px 11px;font-weight:700;font-size:13px;color:#1d2b20;background:${e === 'fuera' ? 'var(--gold)' : e === 'taller' ? 'var(--coral)' : 'var(--lime)'}">${e === 'fuera' ? 'Afuera' : e === 'taller' ? 'En taller' : b.marina || b.rol === 'marina' ? 'En marina' : 'En puerto'}</span>`; };
  const ultimo = b => b.ult ? `<span>${tp(b.ult.tipo)[2]}</span> · ${cuando(b.ult.fecha, b.ult.hora)}` : '<span>Sin registros todavía</span>';
  const fila = b => `<a class="cd lnk" href="#/bitacora/${esc(b.ref)}" style="margin-top:8px;padding:12px 14px;align-items:center">${ico('bote', 'var(--aqua)')}<span style="flex:1;min-width:0"><strong style="display:block;overflow-wrap:anywhere" translate="no">${esc(b.nombre)}</strong><span class="mut" style="font-size:14px;line-height:1.35">${ultimo(b)}</span></span>${donde(b)}</a>`;
  const pedidos = (b, con) => b.pide.map(x => x.ubi ? UBI.pedido(b, x, con) : `<div class="cd row" style="margin-top:8px;border-left:4px solid var(--gold);align-items:center"><span style="flex:1;min-width:0"><strong style="display:block">${x.por ? `${nom(x.por)} <span>pide</span>` : 'Pediste'}</strong><span style="font-size:15px;line-height:1.35;overflow-wrap:anywhere" translate="no">${con ? esc(b.nombre) + ': ' : ''}${esc(x.t)}</span></span><button type="button" class="btn ${x.por ? 'aq' : 'sec'}" data-m="${x.por ? 'listo' : 'anular'}" data-id="${esc(x.id)}" data-ref="${esc(b.ref)}" style="flex:none;min-height:44px">${x.por ? 'Listo' : 'Quitar'}</button></div>`).join('');
  const invita = x => `<div class="cd" style="margin-top:8px;padding:18px;text-align:center">${ic('bote', 'var(--aqua)', 48)}<p class="disp" style="font-size:21px;margin:8px 0 4px" translate="no">${esc(x.bote)}</p><p style="margin:0;line-height:1.45;font-size:16px">${nom(x.de)} <span>te invita a llevar la bitácora de su bote.</span></p>
${x.como ? `<p class="mut" style="margin:6px 0 0;font-size:14px"><span>Como</span> ${nom(x.como)}</p>` : ''}<ul style="text-align:left;line-height:1.45;font-size:15px;padding-left:20px;margin:14px 0"><li>${x.rol === 'marina' ? 'Anotas salidas, regresos, lavadas y arreglos.' : 'Anotas salidas, regresos, tanqueadas y arreglos.'}</li><li>${x.rol === 'marina' ? 'Ves dónde está el bote solo si el dueño o el capitán lo permiten.' : 'Tú decides si compartes tu ubicación cuando vas a bordo.'}</li><li>El dueño ve lo que anotes, con tu nombre y la hora. Se queda en el bote aunque dejes de llevarlo.</li>${x.con.length ? `<li><span>En este bote también está</span> ${nom(x.con.join(', '))}. <span>Ven lo que anota cada uno.</span></li>` : ''}</ul>
<button type="button" class="btn aq w" data-inv="${esc(x.id)}">Aceptar</button><button type="button" class="btn sec w" data-inv="${esc(x.id)}" data-no style="margin-top:10px">Ahora no</button></div>`;
  const adj = a => a.u ? `<a href="${esc(a.u)}" target="_blank" rel="noopener" ${/^image/.test(a.t) ? `style="flex:none"><img src="${esc(a.u)}" alt="Foto del registro" loading="lazy" style="width:76px;height:76px;object-fit:cover;border-radius:12px;display:block;background:var(--ink2)">` : `style="display:inline-flex;gap:6px;align-items:center;min-height:44px;max-width:100%;background:var(--card);border-radius:12px;padding:7px 12px;font-size:14px;font-weight:600;color:var(--sand);text-decoration:none">${ic('archivo', 'var(--aqua)', 18)}<span translate="no" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(a.n)}</span>`}</a>` : '';
  const reg = (r, b) => {
    const [i, c, t] = tp(r.tipo), nulo = /^Anulado/.test(r.estado), ab = r.arch.map(adj).join(''), n = [r.destino && `<span>Hacia</span> ${nom(r.destino)}`, r.personas && `<span>${r.personas === 1 ? '1 persona' : r.personas + ' personas'}</span>`, r.detalle && nom(r.detalle), r.taller && nom(r.taller), MOT.reg(r), r.costo && nom(cop(r.costo))].filter(Boolean).join(' · ');
    return `<div class="row" style="align-items:flex-start;gap:12px;padding:13px 0;border-bottom:1px solid #444;${nulo ? 'opacity:.6' : ''}">${ico(i, c)}<div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between"><strong style="${nulo ? 'text-decoration:line-through' : ''}">${esc(t)}</strong><span class="mut" style="font-size:13px" translate="no">${hora(r.hora)}</span></div>${n ? `<p style="margin:3px 0 0;font-size:15px;line-height:1.4;overflow-wrap:anywhere;${nulo ? 'text-decoration:line-through' : ''}">${n}</p>` : ''}${ab && !nulo ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${ab}</div>` : ''}
<div class="row" style="justify-content:space-between;margin-top:6px"><span class="mut" style="font-size:13px">${nulo ? '<span>Anulado</span> · ' : /^Listo/.test(r.estado) ? '<span>Listo</span> · ' : ''}${r.por ? `<span>Anotó</span> ${nom(r.por)}${r.rol === 'marina' ? '' : `, <span>${(ROL[r.rol] || '').toLowerCase()}</span>`}` : '<span>Lo anotaste tú</span>'}${r.tarde ? ` · <span>anotado después:</span> ${cuando(r.tarde)}` : ''}</span>${r.id && !r.estado.replace('Taller', '') && !/^(Pedido|Inventario|Motores)$/.test(r.tipo) && (r.mio || b.rol === 'dueno') ? `<button type="button" class="mut" data-m="anular" data-id="${esc(r.id)}" data-ref="${esc(b.ref)}" style="background:none;border:none;font-size:13px;text-decoration:underline;min-height:44px;margin:-12px 0;padding:0 0 0 10px;cursor:pointer">Anular</button>` : ''}</div></div></div>`;
  };

  /* ---------- pantallas ---------- */
  const unico = () => { const d = datos(); return d.botes.length === 1 && !d.invitaciones.length ? d.botes[0].ref : ''; };
  const cargando = '<div class="empty">Cargando…</div>';
  const deArg = arg => /^(gente|cosas|ubica|motor)-/.test(arg) ? arg.slice(6) : arg || unico();
  function pantalla(arg) {
    iconos();
    const d = datos(); if (/^inv-/.test(arg)) return `${cab('Invitación', 'bitacora')}<div class="pad" id="biC">${cargando}</div>`;
    const gente = /^gente-/.test(arg), ref = deArg(arg), b = d.botes.find(x => x.ref === ref);
    if (gente) return cab(b ? nom(b.nombre) : 'Bitácora', 'bitacora/' + esc(ref)) + `<div class="pad" id="biC">${b && d.sel[ref] ? quienes(b, d.sel[ref]) : cargando}</div>`;
    if (/^motor-/.test(arg)) return cab('Motores', 'bitacora/' + esc(ref)) + `<div class="pad" id="biC">${b && d.sel[ref] ? MOT.pantalla(b, d.sel[ref]) : cargando}</div>`;
    if (/^ubica-/.test(arg)) return cab(b ? nom(b.nombre) : 'Bitácora', 'bitacora/' + esc(ref)) + `<div class="pad" id="biC">${b && d.sel[ref] && (d.sel[ref].ubi || {}).p ? UBI.pantalla(b, d.sel[ref]) : cargando}</div>`;
    if (/^cosas-/.test(arg)) { const r = arg.slice(6), x = d.botes.find(y => y.ref === r); return cab('Inventario', 'bitacora/' + esc(r)) + `<div class="pad" id="biC">${x && d.sel[r] ? INV.pantalla(x, d.sel[r].inv) : cargando}</div>`; }
    if (ref) return cab(b ? nom(b.nombre) : 'Bitácora', d.botes.length > 1 ? 'bitacora' : 'herramientas') + `<div class="pad" id="biC">${b && d.sel[ref] ? bote(b, d.sel[ref]) : cargando}</div>`;
    return cab('Bitácora', 'herramientas') + `<div class="pad" id="biC">${d.t ? lista(d) : cargando}</div>`;
  }
  function lista(d) {
    const G = [['dueno', 'Mis botes'], ['capitan', 'Los que llevas como capitán'], ['marina', 'Los que cuida tu marina']].map(([k, t]) => [t, d.botes.filter(b => b.rol === k)]).filter(x => x[1].length), P2 = d.botes.filter(b => b.rol !== 'dueno').map(b => pedidos(b, true)).join('');
    if (!d.botes.length && !d.invitaciones.length) return `<div class="cd" style="padding:20px"><p class="disp" style="margin:0;font-size:20px;line-height:1.25">Todo lo de tu bote, en un solo lugar</p><p style="line-height:1.5;margin:10px 0 16px">Salidas, lavadas, arreglos, compras y facturas. Tú, tu capitán y tu marina anotan en la misma bitácora.</p><button type="button" class="btn aq w" id="biB">Registrar mi bote</button><p class="mut" style="font-size:14px;line-height:1.45;margin:14px 0 0">¿Eres capitán o trabajas en una marina? Pídele al dueño del bote que te invite desde su bitácora.</p></div>`;
    return d.invitaciones.map(invita).join('') + P2 + G.map(([t, l]) => `${G.length > 1 || l[0].rol !== 'dueno' ? `<h2 class="gru">${t}</h2>` : ''}${l.sort((x, y) => ((y.donde && y.donde.e === 'fuera') || 0) - ((x.donde && x.donde.e === 'fuera') || 0)).map(fila).join('')}`).join('') + `<div style="margin-top:14px">${ad('bitacora')}</div>`;
  }
  function bote(b, s) {
    let ant = ''; const hay = s.registros.some(r => r.tipo === 'Compra'); if (!hay && ver === 'Compra') ver = ''; const L = s.registros.filter(r => (r.tipo !== 'Pedido' || r.estado) && (!ver || r.tipo === ver || (ver === 'Arreglo' && r.tipo === 'Mantenimiento'))), hist = L.map(r => { const t = r.fecha === ant ? '' : `<h2 style="font-size:17px;margin:20px 0 0">${esc(dia(ant = r.fecha))}</h2>`; return t + reg(r, b); }).join('');
    const conq = s.gente.filter(x => !x.espera && x.rol !== 'dueno'), afuera = b.donde && b.donde.e === 'fuera';
    return `<div class="cd row" style="background:var(--sea);gap:12px">${ic('bote', 'var(--aqua)', 32)}<span style="flex:1;min-width:0"><strong style="display:block">${b.donde ? (afuera ? 'Está afuera' : b.donde.e === 'taller' ? 'Está en el taller' : 'Está en su puesto') : 'Aún no hay registros'}</strong>${b.donde ? `<span style="font-size:14px"><span>Desde</span> ${cuando(b.donde.f, b.donde.h)}</span>` : ''}</span>${donde(b)}</div>
<div class="g2" style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px"><button type="button" class="btn ${afuera ? 'sec' : 'aq'}" data-a="Zarpe">${ic('salio', 'currentColor', 18)}<span>Salió</span></button><button type="button" class="btn ${afuera ? 'aq' : 'sec'}" data-a="Regreso">${ic('volvio', 'currentColor', 18)}<span>Volvió</span></button></div>
<button type="button" class="btn sec w" data-a="" style="margin-top:10px">${ic('plus', 'currentColor', 18)}<span>Lavada, arreglo, compra u otro</span></button>
${pedidos(b)}${UBI.tarjeta(b, s)}${b.rol === 'marina' ? '' : MOT.tarjeta(b, s)}
<a class="cd lnk" href="#/bitacora/gente-${esc(b.ref)}" style="margin-top:10px;align-items:center;min-height:60px">${ic('user', 'var(--lime)')}<span style="flex:1;min-width:0"><strong style="display:block">${b.rol === 'dueno' && !conq.length ? 'Invita a tu capitán o a tu marina' : 'Quién lleva la bitácora'}</strong><span class="mut" style="font-size:14px" ${conq.length || b.rol !== 'dueno' ? 'translate="no"' : ''}>${b.rol === 'dueno' ? conq.map(x => esc(x.nombre)).join(', ') || 'Ellos anotan y tú lo ves todo' : s.gente.map(x => esc(x.nombre)).join(', ')}</span></span><span style="color:var(--aqua);font-size:22px" aria-hidden="true">›</span></a>
${b.rol === 'marina' ? '' : `<a class="cd lnk" href="#/bitacora/cosas-${esc(b.ref)}" style="margin-top:10px;align-items:center;min-height:60px">${ic('check', 'var(--lime)')}<span style="flex:1;min-width:0"><strong style="display:block">Inventario</strong><span class="mut" style="font-size:14px">${INV.resumen(s.inv)}</span></span><span style="color:var(--aqua);font-size:22px" aria-hidden="true">›</span></a>`}
${hay ? `<div class="chips" style="padding:16px 0 0">${[['', 'Todo'], ['Compra', 'Compras'], ['Arreglo', 'Arreglos']].map(([k, t]) => `<button type="button" class="ch${ver === k ? ' on' : ''}" data-v="${k}" aria-pressed="${ver === k}" style="min-height:44px">${t}</button>`).join('')}</div>` : ''}${hist || `<div class="empty">${ver ? 'No hay registros de este tipo.' : 'Aquí queda todo lo que le pase al bote.'}</div>`}${s.total > s.registros.length ? `<p class="mut" style="font-size:14px;text-align:center;margin-top:14px">Se ven los últimos ${s.registros.length} registros.</p>` : ''}<div style="margin-top:14px">${ad('bitacora')}</div>`;
  }
  function quienes(b, s) {
    const q = x => `<div class="cd row" style="margin-top:8px;padding:12px 14px;gap:12px">${ico(x.rol === 'marina' ? 'anchor' : x.rol === 'dueno' ? 'bote' : 'user', x.rol === 'marina' ? 'var(--lime)' : x.rol === 'dueno' ? 'var(--gold)' : 'var(--aqua)')}<span style="flex:1;min-width:0"><strong style="display:block;overflow-wrap:anywhere">${x.nombre ? nom(x.nombre) : ROL[x.rol]}</strong><span class="mut" style="font-size:14px"><span>${ROL[x.rol]}</span>${x.quien ? ` · ${nom(x.quien)}` : ''}${x.espera ? ' · <span>Esperando que acepte</span>' : ''}</span>${x.clave ? `<br><a href="${esc(wa(x.clave, x.rol, b.nombre))}" target="_blank" rel="noopener" style="font-size:14px;font-weight:700;display:inline-block;padding:10px 0 4px">Mandar otra vez</a>` : ''}</span>${b.rol === 'dueno' ? `<button type="button" class="ib" data-q="${esc(x.id)}" aria-label="Quitar" style="background:var(--ink2)">${ic('trash', 'var(--coral)', 20)}</button>` : ''}</div>`;
    if (b.rol !== 'dueno') return `<h2 class="gru" style="margin-top:4px">Quién lleva la bitácora</h2>${s.gente.map(q).join('')}${b.rol === 'capitan' ? UBI.permisos(s) : ''}<p class="mut" style="font-size:14px;line-height:1.45;margin:16px 0">Todos ven lo que anotas aquí. Los costos y las facturas solo los ven el dueño y quien los anotó.</p><button type="button" class="btn sec w" data-q="${esc(b.ref)}">Dejar de llevar este bote</button>`;
    return `<h2 class="gru" style="margin-top:4px">¿Quién lleva la bitácora?</h2><div class="cd row" style="padding:12px 14px;gap:12px">${ico('bote', 'var(--gold)')}<span><strong style="display:block">Tú</strong><span class="mut" style="font-size:14px">Dueño. Ves todo, siempre</span></span></div>${s.gente.map(q).join('')}${UBI.permisos(s)}
<button type="button" class="btn aq w" data-i="capitan" style="margin-top:20px">Invitar a mi capitán</button><button type="button" class="btn sec w" data-i="marina" style="margin-top:10px">Invitar a mi marina</button>
<details class="det" style="margin-top:14px"><summary><span>Quién ve qué</span></summary><ul style="padding-left:20px;line-height:1.5;font-size:15px;margin:0"><li>Tú ves todo.</li><li>Tu capitán ve todo, también el inventario y lo de antes, menos los costos y las facturas que no puso él.</li><li>La marina ve, desde que acepta, salidas, regresos, lavadas, arreglos y daños. No ve el inventario, el destino, quién va a bordo, las tanqueadas, las compras ni los costos de otros.</li><li>La marina ve dónde está el bote solo si tú o tu capitán lo permiten, y lo pueden quitar cuando quieran.</li><li>Si quitas a alguien, lo que anotó se queda en tu bote.</li></ul></details>
<button type="button" class="btn sec w" id="biE" style="margin-top:10px;border:none">Editar datos del bote</button>`;
  }
  const link = c => `${location.origin}/app/#/bitacora/inv-${c}`;
  function wa(c, rol, bote) {
    const en = window.WA_LANG === 'en', reg = S.datos.usuario.link || location.origin;
    return 'https://wa.me/?text=' + encodeURIComponent(en ? `Let's keep the logbook of ${bote} in Water App: trips, washes and repairs, with photos. Accept here: ${link(c)}\n\nNo account yet? Join free first: ${reg}` : `Vamos a llevar la bitácora de ${bote} en Water App: salidas, lavadas y arreglos, con fotos. Acepta aquí: ${link(c)}\n\n¿No tienes cuenta? Afíliate gratis primero: ${reg}`);
  }

  /* ---------- acciones ---------- */
  async function montar(arg) {
    const c = $('#biC'), aqui = () => c.isConnected; if (/^inv-/.test(arg)) return enlace(c, arg.slice(4));
    const ref = deArg(arg); botones(c, arg);
    if (!datos().botes.some(b => b.ref === ref) && !ref && !datos().t) c.innerHTML = cargando;
    const n = ++pidiendo;
    try { const r = await traer(ref); if (n !== pidiendo || !aqui()) return; if (r.ido) { toast('Ya no tienes acceso a la bitácora de ese bote.'); location.hash = '#/bitacora'; return; }
      if (/^ubica-/.test(arg)) { const b = datos().botes.find(x => x.ref === ref), s = datos().sel[ref]; c.innerHTML = UBI.pantalla(b, s); return UBI.montar(b, s, async () => { await traer(ref); return datos().sel[ref]; }); }
      if (!arg && !ref && unico()) return montarUno(); pinta(arg);
    } catch (e) { if (aqui() && n === pidiendo) { if (c.querySelector('.empty') && !datos().t) c.innerHTML = `<div class="empty"><span>No pudimos conectarnos.</span><br><button type="button" class="btn" style="margin-top:14px" onclick="render()">Reintentar</button></div>`; else toast('Sin conexión. Ves lo último que se guardó.'); } }
  }
  const montarUno = () => render();
  const pinta = arg => { const y = window.scrollY, v = document.createElement('div'); v.innerHTML = pantalla(arg); const h = $('#app header h1'), h2 = v.querySelector('header h1'); if (h && h2) h.innerHTML = h2.innerHTML; const c = $('#biC'); if (!c) return; c.innerHTML = v.querySelector('#biC').innerHTML; botones(c, arg); window.scrollTo(0, y); };
  /* hace algo, guarda la respuesta y vuelve a pintar */
  const hacer = async (b, f, bien) => { if (b) b.disabled = true; try { const r = await f(); poner(r); if (bien) toast(bien); return r; } catch (e) { if (e.r && e.r.ido) location.hash = '#/bitacora'; if (!e.r || !e.r.sinCuenta) toast(e.message); if (b) b.disabled = false; throw e; } };
  const dosVeces = (b, t) => { if (b.dataset.s) return true; const v = b.innerHTML; b.dataset.s = 1; b.textContent = t; b.style.width = 'auto'; b.style.borderRadius = '99px'; b.style.padding = '0 12px'; setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.s; b.innerHTML = v; b.style.padding = b.style.width = ''; } }, 4000); return false; };
  function botones(c, arg) {
    const ref = deArg(arg), nada = () => {}, on = (q, f) => c.querySelectorAll(q).forEach(b => { b.onclick = () => f(b); });
    on('[data-v]', b => { ver = b.dataset.v; pinta(arg); });
    if (/^motor-/.test(arg) && datos().sel[ref]) MOT.montar(c, datos().sel[ref], o => hacer(null, () => api('appBitaMotores', S.token, ref, o), 'Horas guardadas').then(() => { track('bitacora-motores'); location.hash = '#/bitacora/' + ref; cargar(true).catch(() => {}); }));
    UBI.botones(c, ref, { hacer, pinta: () => pinta(arg), traer: () => traer(ref) });
    on('[data-a]', b => anotar(ref, b.dataset.a));
    on('[data-m]', b => { if (b.dataset.m === 'anular' && !dosVeces(b, 'Toca otra vez')) return; hacer(b, () => api('appBitaMarcar', S.token, b.dataset.ref, b.dataset.id, b.dataset.m), b.dataset.m === 'listo' ? 'Listo, ya le avisamos' : '').then(() => pinta(arg), nada); });
    on('[data-inv]', b => { const si = !('no' in b.dataset); hacer(b, () => api('appBitaResponder', S.token, b.dataset.inv, si), si ? 'Listo, ya puedes anotar' : '').then(r => { if (r.sel) location.hash = '#/bitacora/' + r.sel.ref; else render(); }, nada); });
    on('[data-q]', b => { if (!dosVeces(b, 'Toca otra vez')) return; const yo2 = b.dataset.q === ref; hacer(b, () => api('appBitaQuitar', S.token, b.dataset.q, yo2 ? '' : ref)).then(() => { if (yo2) location.hash = '#/bitacora'; else pinta(arg); }, nada); });
    if (/^cosas-/.test(arg) && datos().sel[ref]) INV.montar(c, datos().botes.find(x => x.ref === ref), datos().sel[ref].inv, () => pinta(arg), o => hacer(null, () => api('appBitaInventario', S.token, ref, o), 'Inventario guardado'));
    on('[data-i]', b => invitar(ref, b.dataset.i, arg));
    const e = c.querySelector('#biE'), n = c.querySelector('#biB'); if (e) e.onclick = () => BOTES.form(BOTES.lista().find(x => x.id === ref), () => { if (BOTES.lista().some(x => x.id === ref)) render(); else location.hash = '#/bitacora'; });
    if (n) n.onclick = () => BOTES.form(null, () => { D.t = 0; render(); });
  }
  async function enlace(c, clave) {
    let r; const dice = t => { if (c.isConnected) c.innerHTML = `<div class="cd" style="padding:18px;line-height:1.5"><p style="margin:0">${t}</p><a class="btn aq w" href="#/bitacora" style="margin-top:14px">Ir a la bitácora</a></div>`; };
    try { r = await api('appBita', S.token, '', clave); } catch (e) { return dice('No pudimos conectarnos. Revisa tu señal y abre el enlace otra vez.'); }
    if (!r.ok) return dice(esc(r.error)); if (r.enlace.mia) return dice('Esta es tu invitación. Mándasela a la otra persona para que la acepte.');
    if (!c.isConnected) return; c.innerHTML = invita(r.enlace); botones(c, 'inv-');
    c.querySelector('[data-no]').onclick = () => { location.hash = '#/'; };
  }

  /* ---------- invitar ---------- */
  function invitar(ref, rol, arg) {
    const b = datos().botes.find(x => x.ref === ref), marina = rol === 'marina', op = (k, v, i, t, d) => `<button type="button" class="cd lnk" data-${k}="${esc(v)}" style="width:100%;margin-top:8px;align-items:center;font:inherit;color:inherit;text-align:left;border:none;min-height:60px;cursor:pointer">${ic(i, 'var(--lime)')}<span style="flex:1;min-width:0"><strong style="display:block" translate="no">${esc(t)}</strong>${d ? `<span class="mut" style="font-size:13px" translate="no">${esc(d)}</span>` : ''}</span></button>`;
    const L = marina ? (S.datos.proveedores || []).filter(p => !esCapitan(p) && /marina|amarre|n[aá]utico/i.test([p.tipo, p.nombre, ...(p.servicios || [])].join(' '))).sort(provOrden).slice(0, 12).map(p => op('p', p.id, 'anchor', p.nombre, p.ciudad)).join('') : miGente().gente.map(g => op('g', g.id, 'user', g.nombre)).join('');
    modal(`<h2 class="t" style="font-size:22px">${marina ? 'Invitar a mi marina' : 'Invitar a mi capitán'}</h2>
<form id="biI" style="margin-top:6px">${marina ? '<label class="f">Nombre de la marina o club<input class="in" name="nombre" maxlength="60" autocomplete="off" required></label>' : '<p class="mut" style="margin:6px 0 0;line-height:1.45">Le mandas un enlace personal. Lo abre, acepta y ya puede anotar.</p>'}<button class="btn aq w" style="margin-top:12px">${ic('wa', 'currentColor', 18)}<span>Invitar por WhatsApp</span></button></form><div id="biW" role="status"></div>
${L ? `<h3 style="font-size:16px;margin:20px 0 0">${marina ? 'O escógela del Directorio' : 'O escógelo de tu gente'}</h3><div style="max-height:38vh;overflow:auto">${L}</div>` : ''}<button type="button" class="btn sec w" data-close style="margin-top:14px">Cerrar</button>`, m => {
      const F = m.querySelector('#biI'), W = m.querySelector('#biW'), pedir = (bt, d) => hacer(bt, () => api('appBitaInvitar', S.token, ref, { rol, ...d }));
      /* el enlace se abre con un segundo toque: así el celular no lo bloquea como ventana emergente */
      F.onsubmit = async e => { e.preventDefault(); const bt = F.querySelector('button'); try { const r = await pedir(bt, { nombre: marina ? F.nombre.value.trim() : '' }); track('bitacora-invitar', rol); F.hidden = true; W.innerHTML = `<p style="line-height:1.45"><strong style="color:var(--lime)">Tu enlace está listo.</strong> <span>Sirve para una persona y vence en 7 días.</span></p><a class="btn aq w" target="_blank" rel="noopener" href="${esc(wa(r.clave, rol, b.nombre))}">${ic('wa', 'currentColor', 18)}<span>Abrir WhatsApp</span></a>`; W.querySelector('a').onclick = () => setTimeout(() => m.remove(), 400); pinta(arg); } catch (x) {} };
      m.querySelectorAll('[data-g],[data-p]').forEach(x => x.onclick = async () => { try { await pedir(x, x.dataset.g ? { gente: x.dataset.g } : { prov: x.dataset.p }); track('bitacora-invitar', rol); m.remove(); toast('Invitación enviada'); pinta(arg); } catch (e) { if (e.r && e.r.sinCuenta) { x.disabled = false; F.nombre.value = e.r.nombre; toast('Esa marina todavía no entra a la app. Invítala por WhatsApp.'); F.scrollIntoView({ block: 'center' }); } } });
    });
    const i = document.querySelector('.modal:last-child input'); if (i) i.blur();
  }

  /* ---------- anotar ---------- */
  const TIPO_ARCH = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
  /* las fotos se achican en el celular antes de subir */
  const achicar = f => new Promise((ok, mal) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { URL.revokeObjectURL(u); const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : mal(new Error('No pudimos abrir esa foto.')), 'image/jpeg', .8); }; i.onerror = () => { URL.revokeObjectURL(u); mal(new Error('No pudimos abrir esa foto.')); }; i.src = u; });
  function anotar(ref, tipo) {
    const b = datos().botes.find(x => x.ref === ref), marina = b.rol === 'marina', A = [], uid = [...crypto.getRandomValues(new Uint8Array(10))].map(x => x.toString(16).padStart(2, '0')).join(''); let pase = null;
    const ops = [...(marina ? ['Zarpe', 'Regreso', 'Lavada', 'Arreglo', 'Daño', 'Compra'] : ['Zarpe', 'Regreso', 'Combustible', 'Lavada', 'Arreglo', 'Daño', 'Compra']), ...(b.marina || b.capitan || b.rol !== 'dueno' ? ['Pedido'] : [])];
    modal(`<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:21px">¿Qué pasó?</h2><button type="button" class="ib" data-close aria-label="Cerrar">✕</button></div><p class="mut" style="margin:0 0 10px" translate="no">${esc(b.nombre)}</p>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px" id="biT">${ops.map(k => `<button type="button" class="cd" data-t="${k}" style="padding:12px 4px;border:2px solid transparent;font:inherit;color:inherit;cursor:pointer;min-height:78px">${ic(T[k][0], T[k][1], 28)}<span style="display:block;margin-top:4px;font-weight:700;font-size:15px">${k === 'Pedido' ? 'Pedir algo' : T[k][2]}</span></button>`).join('')}</div>
<form id="biF" novalidate hidden><div id="biD"></div>
<div id="biAr" ${datos().archivos ? '' : 'hidden'}><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px"><label class="btn sec" style="padding:0 8px">${ic('foto', 'currentColor', 20)}<span>Foto</span><input type="file" accept="image/*" multiple data-f="0" class="vo"></label><label class="btn sec" style="padding:0 8px">${ic('archivo', 'currentColor', 20)}<span>Factura</span><input type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" multiple data-f="1" class="vo"></label></div><p class="mut" style="font-size:13px;line-height:1.4;margin:8px 0 0">Las facturas y los archivos solo los ven el dueño y quien los sube.</p><div id="biL" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"></div></div>
<details class="det" id="biO" style="margin-top:6px"><summary><span>Fue en otro momento</span></summary><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f" style="margin:0">Fecha<input class="in" type="date" name="fecha" max="${iso(new Date())}"></label><label class="f" style="margin:0">Hora<input class="in" type="time" name="hora"></label></div></details>
<p id="biErr" role="alert" style="color:var(--gold);font-size:15px;margin:10px 0 0"></p><button class="btn aq w" id="biG" style="margin-top:8px">Guardar</button><p class="mut" id="biH" style="font-size:14px;text-align:center;margin:10px 0 0">La fecha y la hora se ponen solas.</p></form>
<style>.vo{position:absolute;opacity:0;width:1px;height:1px}label.btn:focus-within{outline:3px solid var(--aqua)}</style>`, m => {
      const F = m.querySelector('#biF'), Q = m.querySelector('#biD'), E = m.querySelector('#biErr'), G = m.querySelector('#biG'), LI = m.querySelector('#biL');
      const c = (k, t, ph, x) => `<label class="f">${t}<input class="in" name="${k}" placeholder="${ph || ''}" ${x || 'maxlength="300" autocomplete="off"'}></label>`, num = 'type="number" inputmode="decimal" min="0" step="any"', dos = (x, y) => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end">${x}${y}</div>`;
      const s0 = datos().sel[ref], horas = MOT.campos(s0), costo = c('costo', 'Costo (COP)', 'Opcional', num);
      const campos = { Zarpe: marina ? '' : c('destino', '¿A dónde va?', 'Opcional', 'maxlength="80" autocomplete="off"') + c('personas', 'Personas a bordo', 'Opcional', 'type="number" inputmode="numeric" min="1"') + UBI.casilla(b, datos().sel[ref]), Regreso: horas + c('detalle', '¿Alguna novedad?', 'Opcional'), Combustible: costo + horas + c('detalle', '¿Cuánto y dónde?', 'Ej. 40 galones en la marina'),
        Lavada: c('detalle', '¿Qué se lavó?', 'Ej. Casco y cubierta') + costo, Arreglo: c('detalle', '¿Qué se hizo?', 'Ej. Cambio de aceite y filtros') + horas + MOT.hecho(s0) + dos(costo, c('taller', '¿Quién lo hizo?', 'Opcional', 'maxlength="80" autocomplete="off"')) + '<label class="f" style="display:flex;align-items:center;gap:10px;min-height:44px;margin:0"><input type="checkbox" name="sigue" style="width:22px;height:22px"><span>El bote sigue en el taller</span></label>', Compra: c('detalle', '¿Qué se compró?', 'Ej. Radio VHF') + dos(costo, c('taller', '¿Dónde?', 'Opcional', 'maxlength="80" autocomplete="off"')), 'Daño': c('detalle', '¿Qué daño tiene?', 'Ej. La bomba de achique no prende'), Pedido: c('detalle', '¿Qué necesitas?', 'Ej. El bote listo mañana a las 8 AM') };
      const poner2 = k => { tipo = k; const v = Object.fromEntries(new FormData(F)); m.querySelectorAll('[data-t]').forEach(x => { const s = x.dataset.t === k; x.setAttribute('aria-pressed', s); x.style.borderColor = s ? 'var(--aqua)' : 'transparent'; }); Q.innerHTML = campos[k]; MOT.elegir(Q, s0); Object.keys(v).forEach(n => { const i = Q.querySelector(`[name=${n}]`); if (i && i.type !== 'checkbox') i.value = v[n]; }); F.hidden = false; const p = k === 'Pedido'; m.querySelector('#biO').hidden = m.querySelector('#biH').hidden = p; m.querySelector('#biAr').hidden = p || !datos().archivos; G.textContent = p ? 'Pedir' : 'Guardar'; E.textContent = ''; };
      m.querySelectorAll('[data-t]').forEach(x => x.onclick = () => poner2(x.dataset.t)); if (tipo) poner2(tipo);
      F.fecha.onchange = () => { if (!F.hora.value) F.hora.value = '12:00'; };
      /* archivos: suben mientras la persona escribe */
      const pinta2 = () => { LI.innerHTML = A.map((a, i) => `<span class="row" style="gap:6px;background:var(--ink2);border-radius:12px;padding:0 0 0 12px;font-size:14px;font-weight:600;max-width:100%">${ic(a.f ? 'archivo' : 'foto', a.e === 'mal' ? 'var(--coral)' : 'var(--aqua)', 18)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" translate="no">${esc(a.n)}</span><span class="mut" style="font-weight:400">${a.e === 'sube' ? 'Subiendo…' : a.e === 'mal' ? 'No subió' : '✓'}</span><button type="button" data-x="${i}" aria-label="Quitar" style="background:none;border:none;color:var(--sand);min-width:44px;min-height:44px;cursor:pointer">✕</button></span>`).join(''); LI.querySelectorAll('[data-x]').forEach(x => x.onclick = () => { A.splice(+x.dataset.x, 1); pinta2(); }); };
      const subir = async (a, f) => {
        try {
          let cuerpo = f; const ext = (f.name.split('.').pop() || '').toLowerCase(); a.t = /^image\//.test(f.type) || /^(jpe?g|png|webp|heic|heif)$/.test(ext) ? 'image/jpeg' : TIPO_ARCH[ext];
          if (!a.t) throw new Error('Ese tipo de archivo no se puede subir.'); if (a.t === 'image/jpeg') cuerpo = await achicar(f); else if (f.size > 15 * 1048576) throw new Error('El archivo pesa más de 15 MB.');
          pase = pase || api('appBitaPase', S.token, ref).then(r => { if (!r.ok) throw new Error(r.error); return r; }); const p = await pase, k = p.claves.shift(); if (!k) throw new Error('Puedes subir hasta 6 archivos en cada registro.');
          const r = await fetch(`${p.url}/s?a=${encodeURIComponent(k)}&x=${encodeURIComponent(p.pase)}`, { method: 'PUT', headers: { 'content-type': a.t }, body: cuerpo }), j = await r.json(); if (!j.ok) throw new Error(j.error); a.k = k; a.e = 'ok';
        } catch (e) { a.e = 'mal'; if (!a.k && pase) pase.catch(() => { pase = null; }); E.textContent = e instanceof TypeError ? 'No subió: revisa tu señal, quítalo e intenta de nuevo.' : e.message; }
        if (m.isConnected) pinta2();
      };
      m.querySelectorAll('.vo').forEach(i => i.onchange = () => { E.textContent = ''; for (const f of i.files) { if (A.length >= 6) { E.textContent = 'Puedes subir hasta 6 archivos en cada registro.'; break; } const a = { n: f.name.slice(0, 60), f: +i.dataset.f, e: 'sube' }; A.push(a); a.p = subir(a, f); } i.value = ''; pinta2(); });
      F.onsubmit = async e => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(F)); E.textContent = '';
        if ((tipo === 'Daño' || tipo === 'Compra' || tipo === 'Pedido') && !(f.detalle || '').trim()) { E.textContent = tipo === 'Pedido' ? 'Escribe qué necesitas.' : tipo === 'Compra' ? 'Escribe qué se compró.' : 'Cuenta qué pasó.'; return F.detalle.focus(); }
        if (!f.fecha !== !f.hora) { E.textContent = 'Pon la fecha y la hora.'; return; }
        G.disabled = true; if (A.some(a => a.e === 'sube')) G.textContent = 'Subiendo…'; await Promise.all(A.map(a => a.p)); G.textContent = tipo === 'Pedido' ? 'Pedir' : 'Guardar';
        if (A.some(a => a.e === 'mal')) { G.disabled = false; E.textContent = E.textContent || 'Un archivo no subió. Quítalo o intenta de nuevo.'; return; }
        G.textContent = 'Guardando…';
        try { await hacer(null, () => api('appBitaAnotar', S.token, ref, { ...f, ...MOT.leer(f), tipo, uid, sigue: !!f.sigue, arch: tipo === 'Pedido' ? [] : A.map(a => ({ k: a.k, n: a.n, t: a.t, f: a.f })) })); track('bitacora-anotar', tipo); m.remove(); toast(tipo === 'Pedido' ? 'Listo, ya le avisamos' : 'Guardado en la bitácora'); cargar(true).catch(() => {}); if (tipo === 'Regreso' && UBI.activo(ref)) UBI.soltar(); if (tipo === 'Zarpe' && f.ubica && !f.fecha) UBI.empezar(ref).then(() => traer(ref)).then(() => { if (/^#\/bitacora(\/[^-]*)?$/.test(location.hash)) pinta(decodeURIComponent(location.hash.replace(/^#\/bitacora\/?/, ''))); }).catch(() => {}); const h = location.hash.replace(/^#\/?bitacora\/?/, ''); if (/^#\/bitacora/.test(location.hash)) pinta(decodeURIComponent(h)); if (tipo === 'Regreso') alVolver(ref); }
        catch (x) { G.disabled = false; G.textContent = tipo === 'Pedido' ? 'Pedir' : 'Guardar'; E.textContent = x.message; }
      };
    });
    const i = document.querySelector('.modal:last-child input'); if (i) i.blur();   // primero los botones, sin teclado
  }

  /* al volver: ¿cambió algo del inventario? Solo si el bote ya tiene uno */
  function alVolver(ref) {
    const s = datos().sel[ref]; if (!s || !s.inv || !s.inv.act) return;
    modal(`<h2 class="t" style="font-size:22px">¿Cambió algo del inventario?</h2><p style="line-height:1.45;margin:8px 0 16px">Algo que se gastó, se dañó, se perdió o se quedó en otro lado.</p><button type="button" class="btn aq w" id="avN">Todo sigue igual</button><button type="button" class="btn sec w" id="avS" style="margin-top:10px">Sí, algo cambió</button>`, m => {
      m.querySelector('#avN').onclick = e => hacer(e.currentTarget, () => api('appBitaInventario', S.token, ref, { igual: true }), 'Listo, inventario revisado').then(() => { m.remove(); render(); }, () => {});
      m.querySelector('#avS').onclick = () => { m.remove(); INV.soltar(); location.hash = '#/bitacora/cosas-' + ref; };
    });
  }

  /* ---------- Inicio: una sola tarjeta, solo a quien comparte una bitácora ---------- */
  const mios = () => datos().botes.filter(b => b.rol !== 'dueno' || b.marina || b.capitan);
  function tarjeta() {
    const l = mios();
    /* quien todavía no comparte bitácora ve la puerta para empezarla; quien ya comparte, cómo está su bote */
    if (!l.length) return `<a class="pta" href="#/bitacora" style="background:#ff9b9d;margin-top:12px;min-height:0;flex-direction:row;align-items:center;gap:14px">${ic('book', '#10303d', 34)}<span style="flex:1;min-width:0"><span class="disp" style="display:block;margin:0;padding:0">Bitácora del bote</span><small style="display:block">Tú, tu capitán y tu marina, en un solo lugar</small></span></a>`;
    const pide = l.reduce((n, b) => n + b.pide.filter(x => x.por).length, 0), uno = l.length === 1 ? l[0] : null, f = l.filter(b => b.donde && b.donde.e === 'fuera').length;
    return `<a class="cd lnk" href="#/bitacora${uno ? '/' + esc(uno.ref) : ''}" style="margin-top:12px;align-items:center;padding:12px 14px">${ico('bote', 'var(--aqua)')}<span style="flex:1;min-width:0"><strong style="display:block;overflow-wrap:anywhere">${uno ? nom(uno.nombre) : `${l.length} botes en tu bitácora`}</strong><span class="mut" style="font-size:14px;line-height:1.35">${pide ? `<span style="color:var(--gold);font-weight:700">${pide === 1 ? 'Te pidieron algo' : `Te pidieron ${pide} cosas`}</span>` : uno ? ultimo(uno) + (UBI.activo(uno.ref) ? ' · <span style="color:var(--lime);font-weight:700">Compartes ubicación</span>' : '') : `<span>${f ? (f === 1 ? '1 está afuera' : `${f} están afuera`) : 'Ninguno está afuera'}</span>`}</span></span>${uno ? donde(uno) : ic('book', 'var(--muted)', 20)}</a>`;
  }
  function montarTarjeta() {
    if (!mios().length || Date.now() - datos().t < 3e5) return;   // quien no comparte bitácora no gasta ni una consulta
    const d = datos().t; api('appBita', S.token, '').then(r => { if (datos().t !== d) return; poner(r); const c = $('#biIni'); if (c) c.innerHTML = tarjeta(); }).catch(() => {});
  }
  return { pantalla, montar, tarjeta, montarTarjeta, salir };
})();
