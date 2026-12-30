/* Water App · My boats: los botes de la persona y en cuál va hoy.
   - S.datos.botes trae la lista; S.datos.bote es siempre el bote en uso, así el resto de la app (Inicio, ancla, bitácora) no cambia.
   - El bote elegido se recuerda en este celular (wa_bote). Si hay varios y no ha elegido, se le pregunta: no se adivina.
   - Nadie está obligado a tener un bote ni a saber sus datos: sin velocidad se calcula con una aproximada según el tipo (CRUCERO) y se dice que es aproximada.
   - "Otro bote, sin guardarlo" (otro) dura mientras la app esté abierta: no se recuerda, para que la próxima vez no salga un viaje sin el nombre del bote.
   - Durante un viaje compartido manda el bote con el que zarpó (VIAJE.v.bote). */
const BOTES = (() => {
  const TIPOS = ['Lancha', 'Velero', 'Yate', 'Catamarán', 'Jet ski', 'Bote de pesca', 'Bote inflable', 'Kayak', 'Otro'];
  /* velocidad de crucero aproximada, en nudos, para quien no sabe la suya */
  const CRUCERO = { 'Lancha': 20, 'Velero': 5, 'Yate': 18, 'Catamarán': 7, 'Jet ski': 25, 'Bote de pesca': 18, 'Bote inflable': 15, 'Kayak': 3 };
  let otro = false;
  const lista = () => { const d = S.datos || {}; return d.botes || (d.bote ? [{ id: 'B0', ...d.bote }] : []); };
  const elegido = () => { const v = VIAJE.v; if (v && v.bote !== undefined) return v.bote; if (otro) return null; const l = lista(), id = ls.get('wa_bote', ''); return l.find(b => b.id === id) || (l.length === 1 ? l[0] : null); };
  const aplica = d => { if (d && d.botes) { const e = elegido(); d.bote = (e && d.botes.find(b => b.id === e.id)) || d.botes[0] || null; } return d; };
  const poner = r => { if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos guardarlo. Intenta de nuevo.'); S.datos.botes = r.botes; aplica(S.datos); ls.set('wa_cache', S.datos); };
  const usar = b => { otro = false; ls.set('wa_bote', b.id); aplica(S.datos); ls.set('wa_cache', S.datos); };
  const nom = b => `<span translate="no">${esc(b.nombre || 'Mi bote')}</span>`;
  const datos = b => [b.tipo && `<span>${esc(b.tipo)}</span>`, b.eslora && `<span translate="no">${esc(b.eslora)}</span>`, b.vel && `<span>${esc(b.vel)} nudos</span>`, b.gasto && `<span translate="no">${esc(b.gasto)} L/h</span>`].filter(Boolean).join(' · ');
  const nuevoB = () => `<button type="button" class="btn sec w" data-bn style="margin-top:12px">${ic('plus', 'currentColor', 18)}<span>Nuevo bote</span></button>`;

  /* ficha: arriba lo que sirve para la ruta; lo demás, plegado */
  function form(b, listo, motor) {
    b = b || {}; const nuevo = !b.id, tipos = b.tipo && !TIPOS.includes(b.tipo) ? [b.tipo, ...TIPOS] : TIPOS;
    const c = (k, t, ph, x) => `<label class="f">${t}<input class="in" name="${k}" value="${esc(b[k] || '')}" placeholder="${ph || ''}" ${x || 'maxlength="40"'}></label>`, num = 'type="number" inputmode="decimal" min="0" step="any"';
    const m = modal(`<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px">${nuevo ? 'Nuevo bote' : 'Editar bote'}</h2><button type="button" class="ib" data-close aria-label="Cerrar">✕</button></div>
<form id="fb" novalidate>${c('nombre', 'Nombre del bote', 'Ej. La Negra', 'maxlength="60"')}
<div class="grid2"><label class="f">Tipo<select class="in" name="tipo"><option value="">Elige</option>${tipos.map(t => `<option value="${esc(t)}"${t === b.tipo ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>${c('eslora', 'Eslora', 'Ej. 24 pies', 'maxlength="20"')}
${c('vel', 'Velocidad (nudos)', 'Ej. 22', num)}${c('gasto', 'Gasto (litros por hora)', 'Ej. 60', num)}</div>
<p class="mut" style="font-size:13px;line-height:1.4;margin:8px 0 0">La velocidad a la que navegas normalmente y lo que gastas a esa velocidad. Con eso calculamos tu ruta. Si no los sabes, déjalos vacíos.</p>
<details class="det" style="margin-top:10px"><summary><span>Más specs (opcional)</span></summary>${c('motores', 'Motores', 'Ej. 2 x 150 HP fuera de borda', 'maxlength="80"')}<div class="grid2">${c('tanque', 'Tanque (litros)', 'Ej. 300', num)}${c('matricula', 'Matrícula', '', 'maxlength="30" autocapitalize="characters"')}</div></details>
<details class="det"${motor ? ' open' : ''}><summary><span>Horas de motor y aceite</span></summary>${c('horas', 'Horas de motor actuales', '0', num)}${c('intervalo', 'Cambio de aceite cada (horas)', '100', num)}${c('ultimoAceite', 'Horas en el último cambio de aceite', '0', num)}</details>
<p id="fbE" role="alert" style="color:var(--gold);font-size:14px;margin:10px 0 0"></p><button class="btn aq w" style="margin-top:6px">Guardar bote</button>${nuevo ? '' : '<button type="button" class="btn sec w" id="fbQ" style="margin-top:10px">Quitar este bote</button>'}</form>`);
    const F = m.querySelector('#fb'), bs = x => m.querySelectorAll('form button').forEach(y => { y.disabled = x; }), err = t => { m.querySelector('#fbE').textContent = t; bs(false); };
    F.onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(F)); if (!f.nombre.trim()) { err('Escribe el nombre del bote.'); return F.nombre.focus(); }
      bs(true); try { const r = await api('appBote', S.token, nuevo ? { ...f, nuevo: true } : { ...f, id: b.id }); poner(r); m.remove(); toast('Bote guardado'); listo(lista().find(x => x.id === r.id), true); } catch (x) { err(x.message); } };
    const q = m.querySelector('#fbQ'); if (q) q.onclick = () => { if (!q.dataset.s) { q.dataset.s = 1; q.textContent = 'Toca otra vez para quitarlo'; return; } bs(true); api('appBoteQuitar', S.token, b.id).then(r => { poner(r); m.remove(); toast('Quitamos el bote de tu lista.'); listo(null); }).catch(x => err(x.message)); };
  }

  /* "¿En qué bote vas?". sin: también se puede seguir sin bote (al zarpar) */
  function elegir(cb, sin) {
    if (VIAJE.v) return toast('Estás en un viaje. Cuando llegues puedes cambiar de bote.');
    const nuevo = m => form(null, b => { if (m) m.remove(); if (b) { usar(b); cb(b); } }); if (!lista().length && !sin) return nuevo();
    const e = elegido(), m = modal(`<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px">¿En qué bote vas?</h2><button type="button" class="ib" data-close aria-label="Cerrar">✕</button></div>${sin ? '<p class="mut" style="margin:8px 0 0;font-size:15px;line-height:1.45">Tus contactos verán el nombre del bote. Si algo pasa, ayuda a encontrarte.</p>' : ''}
<div style="margin-top:6px">${lista().map(b => fila(b, e && e.id === b.id)).join('')}</div>${nuevoB()}${sin ? '' : '<button type="button" class="btn sec w" data-bo style="margin-top:10px;border:none">Otro bote, sin guardarlo</button>'}${sin ? '<button type="button" class="btn sec w" data-bs style="margin-top:10px;border:none">Seguir sin decir el bote</button>' : ''}`);
    m.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const b = lista().find(y => y.id === x.dataset.b); m.remove(); usar(b); cb(b); });
    m.querySelector('[data-bn]').onclick = () => nuevo(m); const o = m.querySelector('[data-bo]'); if (o) o.onclick = () => { m.remove(); otro = true; cb(null); }; const s = m.querySelector('[data-bs]'); if (s) s.onclick = () => { m.remove(); cb(null); };
  }
  const fila = (b, on) => `<button type="button" class="cd row" data-b="${esc(b.id)}" aria-pressed="${!!on}" style="width:100%;margin-top:8px;padding:12px 14px;gap:12px;font:inherit;color:inherit;text-align:left;cursor:pointer;border:1.5px solid ${on ? 'var(--aqua)' : 'transparent'}"><span class="ico" style="width:40px;height:40px;border-radius:12px">${ic('bote', 'var(--aqua)', 22)}</span><span style="flex:1;min-width:0"><strong style="display:block;overflow-wrap:anywhere">${nom(b)}</strong><span class="mut" style="font-size:13px">${datos(b)}</span></span>${on ? ic('ok', 'var(--aqua)') : ''}</button>`;

  /* pantalla de ruta. Con botes guardados se escoge arriba; sin botes (o en otro) basta decir en qué va, y tampoco es obligatorio */
  const texto = () => { const b = elegido(); return b ? nom(b) : otro ? '<span>Otro bote, sin guardarlo</span>' : '<span class="mut">Elige el bote</span>'; };
  const suyo = () => { const b = elegido(); return b && (lista().find(x => x.id === b.id) || b); };
  const mios = () => { const b = suyo(), m = ls.get('wa_ruta_d', null) || {}; return m.id === (b ? b.id : '') ? m : {}; };   // lo último que escribió para ese bote
  const valores = () => { const b = suyo() || {}, m = mios(); return { v: b.vel || m.v || '', c: b.gasto || m.c || '', t: b.id ? b.tipo : m.t || '' }; };
  const tipoF = () => { const b = suyo(), s = $('#bT'); return b ? b.tipo : s ? s.value : valores().t; };
  /* la velocidad para calcular: la que escribió o la aproximada de su tipo de bote */
  const vel = () => { const F = $('#fruta'), v = F ? +F.v.value : +valores().v; return v > 0 ? { v, ap: false } : { v: CRUCERO[tipoF()] || 20, ap: true }; };
  const aNudos = x => `${x.ap ? 'a unos' : 'a'} ${x.v} nudos`;
  const recordar = () => { const F = $('#fruta'), b = suyo(); ls.set('wa_ruta_d', { id: b ? b.id : '', t: tipoF() || '', v: +F.v.value || '', c: +F.c.value || '' }); ls.set('wa_vel', vel().v); };
  const campo = () => lista().length ? `<label class="f">¿En qué bote vas?</label><button type="button" class="pick" id="pB">${ic('bote', 'var(--aqua)')}<span id="tB" style="flex:1;min-width:0;overflow-wrap:anywhere">${texto()}</span></button>` : '';
  const specs = () => { const x = valores(), i = (n, t, ph, max) => `<label class="f" style="margin-top:0">${t}<input class="in" type="number" inputmode="decimal" name="${n}" min="1" max="${max}" step="any" placeholder="${ph}" value="${x[n]}"></label>`;
    return `<div id="bTipo"></div><details class="det" id="bEsp" style="margin-top:12px;background:var(--ink2);border-radius:12px;padding:0 14px"><summary style="align-items:center"><span><span style="display:block">Velocidad y gasto</span><span class="mut" id="bRes" style="display:block;font-size:13px;font-weight:400;margin-top:2px"></span></span></summary>
<p class="mut" style="font-size:14px;line-height:1.45;margin:0 0 10px">Es opcional. Si no los sabes, déjalos vacíos y calculamos con una velocidad aproximada. Un nudo es casi 2 km por hora.</p>
<div class="grid2">${i('v', 'Velocidad (nudos)', 'No sé', 60)}${i('c', 'Gasto (litros por hora)', 'No sé', 2000)}</div><div id="bDatos" style="padding-bottom:6px"></div></details>`; };
  function montar(cambio) {
    const F = $('#fruta');
    const resumen = () => { const x = vel(), c = +F.c.value; $('#bRes').innerHTML = `<span>${x.ap ? 'Aproximada' : 'La tuya'}</span>: <span>${x.v} nudos</span> (${Math.round(x.v * 1.852)} km/h)${c ? ` · <span translate="no">${c} L/h</span>` : ''}`; };
    const pinta = nuevo => { if (!F.isConnected) return; const b = suyo(), x = valores();
      if (nuevo) { F.v.value = x.v; F.c.value = x.c; } if ($('#tB')) $('#tB').innerHTML = texto();
      $('#bTipo').innerHTML = b || (lista().length && !otro) ? '' : `<label class="f">¿En qué vas? (opcional)<select class="in" id="bT"><option value="">No sé o solo quiero mirar</option>${TIPOS.map(t => `<option value="${esc(t)}"${t === x.t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
      const s = $('#bT'); if (s) s.onchange = () => { recordar(); resumen(); cambio(); };
      $('#bDatos').innerHTML = b && b.vel && b.gasto ? '' : `<button type="button" id="bFalta" style="background:none;border:none;padding:10px 0;min-height:44px;font:inherit;font-size:14px;color:var(--aqua);text-align:left;cursor:pointer">${b ? 'Guardar estos datos en mi bote' : 'Guardar mi bote para la próxima vez'}</button>`;
      const f = $('#bFalta'); if (f) f.onclick = () => form({ ...(b || { tipo: tipoF() }), vel: F.v.value || '', gasto: F.c.value || '' }, y => { if (!y) return; usar(y); if (!b && !$('#pB')) { recordar(); return render(); } pinta(true); });
      resumen(); if (nuevo) { recordar(); cambio(); } };
    F.v.addEventListener('input', resumen); F.c.addEventListener('input', resumen);
    F.addEventListener('invalid', e => { if (e.target.closest('#bEsp')) $('#bEsp').open = true; }, true);   // un campo plegado con error no se puede señalar
    const p = $('#pB'); if (p) p.onclick = () => elegir(() => pinta(true)); pinta();
  }
  const abrirGasto = () => { $('#bEsp').open = true; $('#fruta').c.focus(); };
  /* aviso corto si el tanque no da para la ruta (ida, vuelta y reserva) */
  const tanque = litros => { const b = elegido(), t = b && (lista().find(x => x.id === b.id) || b).tanque; return !t || !litros || litros * 3 <= t ? '' : `<p style="font-size:14px;line-height:1.4;margin:0 0 6px;color:var(--gold)">${litros > t ? `Tu tanque es de ${t} L y no alcanza para llegar. Planea dónde tanquear.` : litros * 2 > t ? `Tu tanque es de ${t} L y no alcanza para ir y volver. Planea dónde tanquear.` : `Tu tanque es de ${t} L: alcanza para ir y volver, pero sin la reserva completa.`}</p>`; };

  /* pantalla My boats */
  const vista = () => { const l = lista(), e = elegido(); return `${cab('My boats', 'perfil')}<div class="pad"><p class="mut" style="margin:0;font-size:15px;line-height:1.45">${l.length ? 'Toca un bote para ver o cambiar sus datos.' : 'Guarda tus botes una vez. Después solo escoges en cuál vas y la ruta se llena sola.'}</p>${l.map(b => fila(b, l.length > 1 && e && e.id === b.id)).join('')}${nuevoB()}</div>`; };
  vista.mount = () => { document.querySelectorAll('#app [data-b]').forEach(x => x.onclick = () => form(lista().find(y => y.id === x.dataset.b), render)); $('#app [data-bn]').onclick = () => form(null, (b) => { if (lista().length === 1) usar(b); render(); }); };
  const enlace = () => `<a class="cd lnk" href="#/botes" style="margin-top:12px;align-items:center">${ic('bote', 'var(--aqua)')}<strong style="flex:1">My boats</strong><span class="mut">${lista().length || ''}</span></a>`;

  /* bitácora: cada bote lleva la suya */
  let mira = '';
  const enBitacora = () => { const l = lista(); return l.find(b => b.id === mira) || (S.datos.bote && l.find(b => b.id === S.datos.bote.id)) || l[0] || null; };
  const fichas = () => { const l = lista(), a = enBitacora(); return l.length < 2 ? '' : `<div class="chips" style="padding:0 0 12px">${l.map(b => `<button type="button" class="ch${b.id === a.id ? ' on' : ''}" data-bb="${esc(b.id)}" aria-pressed="${b.id === a.id}" style="min-height:44px" translate="no">${esc(b.nombre)}</button>`).join('')}</div>`; };
  const registros = () => { const l = lista(), a = enBitacora(); return S.datos.bitacora.filter(r => l.length < 2 || !r.bote || r.bote === a.id); };
  const montarFichas = () => document.querySelectorAll('[data-bb]').forEach(b => b.onclick = () => { mira = b.dataset.bb; render(); });

  /* SOS: si hay varios botes se ve cuál va en la alerta y se puede corregir */
  const sos = () => { const l = lista(), e = elegido(); return l.length < (otro ? 1 : 2) || VIAJE.v ? '' : `<label class="f" style="text-align:left">Bote en el que vas<select class="in" id="sosBote">${e ? '' : '<option value="">Elige el bote</option>'}${l.map(b => `<option translate="no" value="${esc(b.id)}"${e && e.id === b.id ? ' selected' : ''}>${esc(b.nombre)}</option>`).join('')}</select></label>`; };
  const montarSos = () => { const s = $('#sosBote'); if (s) s.onchange = () => { const b = lista().find(x => x.id === s.value); if (b) usar(b); }; };
  const olvidar = () => { ls.set('wa_bote', ''); ls.set('wa_ruta_d', null); otro = false; mira = ''; };
  return { get otro() { return otro; }, lista, elegido, aplica, form, elegir, campo, specs, montar, vel, aNudos, abrirGasto, recordar, tanque, vista, enlace, enBitacora, fichas, registros, montarFichas, sos, montarSos, olvidar };
})();
