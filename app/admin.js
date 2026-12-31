/* Water App – panel privado de analítica (solo administrador) */
(function () {
  const C = { s1: '#338ced', s2: '#e76624', s3: '#00a888', txt: '#262626', mut: '#4d4842', grid: '#d3d9db', surf: '#fbf8f3' };
  const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const NOMBRE_SEC = { inicio: 'Inicio', directorio: 'Directorio', prov: 'Perfil proveedor', herramientas: 'Herramientas', clima: 'Clima', ruta: 'Ruta y zarpe', checklist: 'Checklist', seguridad: 'Seguridad', bitacora: 'Bitácora', reservas: 'Reservas', tienda: 'Tienda', chat: 'Chat Capitán', sos: 'SOS', perfil: 'Perfil', login: 'Ingreso', 'chat-mensaje': 'Mensajes al Capitán', 'sos-activado': 'SOS activados' };
  let D = null, RC = null, F = { rango: '30', ciudad: '', perfil: '' }, charts = [], mapa = null;
  const loadScript = src => new Promise((ok, err) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = err; document.head.appendChild(s); });
  const loadCss = href => { if (!document.querySelector(`link[href="${href}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); } };
  const dia = f => String(f || '').slice(0, 10);
  const desde = () => F.rango === 'todo' ? '0000' : new Date(Date.now() - (+F.rango - 1) * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const cuenta = (arr, fn) => { const m = new Map(); arr.forEach(x => { String(fn(x) || 'Sin dato').split(/\s*,\s*/).forEach(k => { k = k.trim() || 'Sin dato'; m.set(k, (m.get(k) || 0) + 1); }); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const csv = (nombre, filas) => { const enc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; const txt = '\ufeff' + filas.map(r => r.map(enc).join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = nombre; a.click(); };

  function filtrados() {
    const d0 = desde();
    const afAll = D.afiliados.filter(a => (!F.ciudad || a.ciudad === F.ciudad) && (!F.perfil || String(a.perfil).includes(F.perfil)));
    const codigos = new Set(afAll.map(a => a.c));
    const af = afAll.filter(a => dia(a.f) >= d0);
    const ev = D.eventos.filter(e => dia(e.f) >= d0 && codigos.has(e.c));
    const otros = {}; Object.entries(D.otros).forEach(([k, v]) => { otros[k] = v.filter(f => f >= d0).length; });
    return { afAll, af, ev, otros, d0 };
  }

  const tile = (t, v, sub) => `<div class="cd" style="padding:14px"><p class="mut" style="margin:0;font-size:15px">${t}</p><p class="disp" style="margin:4px 0 0;font-size:28px">${v}</p>${sub ? `<p class="mut" style="margin:2px 0 0;font-size:14px">${sub}</p>` : ''}</div>`;
  const panel = (titulo, cuerpo, id) => `<section class="cd" style="margin-top:14px"${id ? ` id="${id}"` : ''}><h2 class="k" style="margin:0 0 12px;color:var(--lime)">${titulo}</h2>${cuerpo}</section>`;
  const lista = (pares, total) => pares.length ? `<table style="width:100%;border-collapse:collapse;font-size:16px">${pares.slice(0, 12).map(([k, n]) => `<tr><td style="padding:6px 0;border-bottom:1px solid var(--li)">${esc(k)}</td><td style="padding:6px 0;border-bottom:1px solid var(--li);text-align:right;font-weight:700">${n}${total ? ` <span class="mut" style="font-weight:500">(${Math.round(n * 100 / total)}%)</span>` : ''}</td></tr>`).join('')}</table>` : '<p class="mut">Sin datos en este rango.</p>';

  // quién trajo a cada capitán (para el incentivo): inscritos y aprobados por persona
  const refCaps = () => {
    if (!RC) return '<p class="mut" style="margin:0">Cargando…</p>';
    if (!RC.lista) return '<p class="mut" style="margin:0">No se pudo cargar. Toca Actualizar.</p>';
    const pie = RC.sinReferido ? `<p class="mut" style="font-size:14px;margin:10px 0 0">Capitanes sin referido: ${RC.sinReferido}</p>` : '';
    if (!RC.lista.length) return `<p class="mut" style="margin:0">Todavía ningún capitán ha llegado por referido.</p>${pie}`;
    return RC.lista.map(p => { const ok = p.capitanes.filter(c => c.aprobado).length; return `<details style="border-bottom:1px solid var(--li);padding:8px 0"><summary style="cursor:pointer;font-size:16px"><strong>${esc(p.nombre)}</strong> <span class="mut">${esc(p.codigo || 'sin identificar')}</span><br><span class="mut">Inscritos: ${p.capitanes.length} · Aprobados: </span><strong style="color:var(--lime)">${ok}</strong>${p.pago ? `<br><span class="mut">Ganado: </span><strong>$${p.pago.total.toLocaleString('es-CO')}</strong><span class="mut"> · por pagar $${Math.max(0, p.pago.total - p.pago.pagado).toLocaleString('es-CO')}</span>` : ''}</summary>${p.capitanes.map(c => `<p style="margin:8px 0 0;font-size:15px;line-height:1.4">${esc(c.nombre)}${c.ciudad ? ' · ' + esc(c.ciudad) : ''}<br><span class="mut">Inscrito ${esc(dia(c.f))} · ${c.aprobado ? 'aprobado ' + esc(dia(c.aprobado)) : esc(c.estado)}</span></p>`).join('')}</details>`; }).join('') + pie + '<button class="btn sec w" id="xRc" style="margin-top:12px">Descargar lista (CSV)</button>';
  };

  // los que faltan por entrar, con un WhatsApp listo para invitarlos (lo manda el administrador)
  const sinEntrar = l => l.length ? `<div style="max-height:320px;overflow:auto">${l.map(p => { const cel = waNum(p.cel), t = 'Hola ' + p.nombre + ', soy del equipo de Water App. Tu cuenta ya está lista y solo falta que entres: https://www.waterpro.com.co/app/?id=' + encodeURIComponent(p.c); return `<div class="row" style="justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--li);font-size:16px"><span style="min-width:0"><strong translate="no">${esc(p.n)}</strong><br><span class="mut" style="font-size:15px">${esc(dia(p.f))}${p.estado ? ' · <span>' + esc(p.estado) + '</span>' : ''}${p.aviso ? ' · <span>Ya le escribimos</span>' : ''}</span></span>${cel.length > 9 ? `<a class="btn sec" style="flex:none;min-height:38px;padding:0 14px;font-size:15px" target="_blank" rel="noopener" href="https://wa.me/${cel}?text=${encodeURIComponent(t)}">WhatsApp</a>` : ''}</div>`; }).join('')}</div>` : '<p class="mut" style="margin:0">Todos han entrado.</p>';

  V.admin = () => {
    if (!S.datos.usuario.admin) return `${cab('Analítica','inicio')}<div class="empty">Solo el administrador puede ver esta sección.</div>`;
    if (!D) return `${cab('Analítica','inicio')}<div class="empty">Cargando la analítica…</div>`;
    const { afAll, af, ev, otros } = filtrados();
    const activos = new Set(ev.map(e => e.c)).size;
    const ciudades = [...new Set(D.afiliados.map(a => a.ciudad).filter(String))].sort();
    const perfiles = [...new Set(D.afiliados.flatMap(a => String(a.perfil).split(/\s*,\s*/)).filter(String))].sort();
    const sel = (id, opts, val, todos) => `<select class="in" id="${id}" style="margin:0;min-height:42px;flex:1;min-width:120px"><option value="">${todos}</option>${opts.map(o => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    const refs = cuenta(D.afiliados.filter(a => a.ref), a => a.ref).map(([c, n]) => { const p = D.afiliados.find(x => x.c === c); return [(p ? p.nom : c) + ' · ' + c, n]; });
    return `${cab('Analítica','inicio', `<span class="row" style="gap:8px"><a class="ib" href="#/avisos" aria-label="Enviar notificación">${ic('bell')}</a><button class="ib" id="recargar" aria-label="Actualizar">${ic('wave')}</button></span>`)}<div class="pad">
<div class="row" style="gap:8px;align-items:center;margin:0 0 10px"><p class="mut" style="margin:0;font-size:15px;flex:1">Privado · datos del ${esc(D.generado)} a las ${esc(D.hora || '')}</p><button class="btn sec" id="recargar2" style="min-height:36px;padding:0 14px;font-size:16px;width:auto">Actualizar</button></div>
<div class="row" style="flex-wrap:wrap;gap:8px"><select class="in" id="rango" style="margin:0;min-height:42px;flex:1;min-width:120px">${[['7','Últimos 7 días'],['30','Últimos 30 días'],['90','Últimos 90 días'],['todo','Todo']].map(([v,t]) => `<option value="${v}" ${F.rango===v?'selected':''}>${t}</option>`).join('')}</select>${sel('ciudad', ciudades, F.ciudad, 'Todas las ciudades')}${sel('perfil', perfiles, F.perfil, 'Todos los perfiles')}</div>
<div class="grid2" style="margin-top:14px;gap:10px">${tile('Afiliados', afAll.length, 'total con estos filtros')}${tile('Nuevos', af.length, 'en el rango')}${tile('Usuarios activos', activos, 'abrieron la app')}${tile('Visitas a secciones', ev.filter(e => !/-/.test(e.s)).length)}${tile('Mensajes al Capitán', otros.chats)}${tile('SOS activados', otros.sos, otros.sos ? 'revisa la pestaña SOS – Registro' : '')}</div>
${D.sinEntrar ? panel('Se inscribieron y no han entrado (' + D.sinEntrar.length + ')', sinEntrar(D.sinEntrar)) : ''}
${panel('Registros por día', '<div style="height:220px"><canvas id="cReg" role="img" aria-label="Registros por día"></canvas></div>')}
${panel('Total de afiliados acumulado', '<div style="height:200px"><canvas id="cAcu" role="img" aria-label="Afiliados acumulados"></canvas></div>')}
${panel('Secciones más usadas', '<div style="height:280px"><canvas id="cSec" role="img" aria-label="Secciones más usadas"></canvas></div>')}
${panel('Mapa de calor: ¿cuándo usan la app?', '<div id="heat"></div>')}
${panel('Mapa de calor: ¿dónde usan la app?', '<div id="mapa" style="height:300px;border-radius:8px;overflow:hidden;background:#454545"></div><p class="mut" style="font-size:14px;margin:8px 0 0">Solo aparecen quienes dieron permiso de ubicación (clima, ruta o SOS). Ubicación aproximada, redondeada a ~1 km.</p>')}
${panel('Uso de las funciones (en el rango)', lista([['Mensajes al Capitán', otros.chats], ['Calificaciones', otros.calificaciones], ['Registros de bitácora', otros.bitacora], ['Reservas', otros.reservas], ['Pedidos', otros.pedidos], ['Postulaciones de proveedores', otros.postulaciones], ['SOS', otros.sos]]))}
${panel('Perfil náutico', lista(cuenta(afAll, a => a.perfil), afAll.length))}
${panel('Ciudades', lista(cuenta(afAll, a => a.ciudad), afAll.length))}
${panel('¿Cómo nos conocieron?', lista(cuenta(afAll, a => a.fuente), afAll.length))}
${panel('¿Tienen embarcación?', lista(cuenta(afAll, a => a.bote), afAll.length))}
${panel('Capitanes por referido', refCaps())}
${panel('Top referidores', lista(refs))}
${panel('Dispositivos', lista(cuenta(ev, e => e.dev), ev.length))}
${panel('Afiliados (' + afAll.length + ')', `<div style="overflow-x:auto;max-height:360px"><table style="width:100%;border-collapse:collapse;font-size:15px;white-space:nowrap"><thead><tr>${['N°','Fecha','Nombre','Ciudad','Perfil','Bote','Fuente'].map(h => `<th style="text-align:left;padding:6px;border-bottom:1px solid var(--li);position:sticky;top:0;background:var(--card)">${h}</th>`).join('')}</tr></thead><tbody>${afAll.slice().reverse().map(a => `<tr>${[a.n, dia(a.f), a.nom, a.ciudad, a.perfil, a.bote, a.fuente].map(v => `<td style="padding:6px;border-bottom:1px solid var(--li)">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)}
<div class="grid2" style="margin-top:14px"><button class="btn aq" id="xAf">Descargar afiliados (Excel/CSV)</button><button class="btn sec" id="xEv">Descargar actividad (CSV)</button></div>
<p class="mut" style="font-size:14px;margin-top:12px">Los datos completos (celulares y correos) están en tu hoja «Water App – Afiliados».</p></div>`;
  };

  // Siempre datos frescos: al salir de Analítica se olvidan, y al volver a la app (estaba en segundo plano) se recargan.
  addEventListener('hashchange', () => { if (!/^#\/admin/.test(location.hash)) D = null; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && /^#\/admin/.test(location.hash) && D) { D = null; render(); } });

  V.admin.mount = async () => {
    if (!S.datos.usuario.admin) return;
    if (!D) {
      try { const r = await api('appAdmin', S.token); if (!r.ok) throw new Error(r.error); RC = await api('appReferidosCapitanes', S.token).catch(() => ({})) || {}; D = r; D.hora = new Date().toLocaleTimeString('es-CO', { timeZone: 'America/Bogota', hour: 'numeric', minute: '2-digit' }); } catch (e) { toast(e.message); return; }
      return render();
    }
    $('#recargar').onclick = $('#recargar2').onclick = () => { D = null; render(); };
    ['rango', 'ciudad', 'perfil'].forEach(id => { $('#' + id).onchange = e => { F[id] = e.target.value; render(); }; });
    const { afAll, af, ev, d0 } = filtrados();
    $('#xAf').onclick = () => csv('water-app-afiliados.csv', [['N° fundador','Fecha','Código','Nombre','País','Ciudad','Perfil','Embarcación','Tipo','Fuente','Invitado por','Novedades','Voluntario'], ...afAll.map(a => [a.n, a.f, a.c, a.nom, a.pais, a.ciudad, a.perfil, a.bote, a.tipo, a.fuente, a.ref, a.nov, a.vol])]);
    if ($('#xRc')) $('#xRc').onclick = () => csv('capitanes-por-referido.csv', [['Referido por','Código','Capitán','Ciudad','Inscrito','Aprobado','Estado'], ...RC.lista.flatMap(p => p.capitanes.map(c => [p.nombre, p.codigo, c.nombre, c.ciudad, c.f, c.aprobado, c.estado]))]);
    $('#xEv').onclick = () => csv('water-app-actividad.csv', [['Fecha','Código','Sección','Detalle','Dispositivo'], ...ev.map(e => [e.f, e.c, NOMBRE_SEC[e.s] || e.s, e.d, e.dev])]);

    // mapa de calor día x hora (CSS)
    const M = Array.from({ length: 7 }, () => Array(24).fill(0));
    ev.forEach(e => { const t = new Date(String(e.f).replace(' ', 'T')); if (!isNaN(t)) M[(t.getDay() + 6) % 7][t.getHours()]++; });
    const max = Math.max(1, ...M.flat());
    $('#heat').innerHTML = `<div style="overflow-x:auto"><div style="display:grid;grid-template-columns:34px repeat(24,minmax(12px,1fr));gap:2px;min-width:420px;font-size:12px">
<span></span>${Array.from({ length: 24 }, (_, h) => `<span class="mut" style="text-align:center">${h % 3 ? '' : h}</span>`).join('')}
${M.map((fila, d) => `<span class="mut" style="align-self:center">${DIAS[d]}</span>` + fila.map((n, h) => `<span title="${DIAS[d]} ${h}:00 · ${n} visitas" style="height:18px;border-radius:3px;background:${n ? `rgba(51,140,237,${0.15 + 0.85 * n / max})` : '#e9eff3'}"></span>`).join('')).join('')}
</div></div><p class="mut" style="font-size:14px;margin:8px 0 0">Más oscuro = más visitas. Hora de Colombia. Pasa el dedo o el mouse sobre una casilla para ver el número.</p>`;

    // gráficas
    loadCss('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css');
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js');
    charts.forEach(c => c.destroy()); charts = [];
    Chart.defaults.color = C.mut; Chart.defaults.font.family = 'Barlow, sans-serif'; Chart.defaults.borderColor = C.grid;
    const base = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { backgroundColor: '#fff', titleColor: C.txt, bodyColor: C.txt, borderColor: '#555', borderWidth: 1 } }, interaction: { mode: 'index', intersect: false } };
    // serie de días
    const inicio = F.rango === 'todo' ? (afAll.map(a => dia(a.f)).sort()[0] || d0) : d0;
    const dias = []; for (let t = new Date(inicio + 'T12:00:00'); dias.length < 400; t.setDate(t.getDate() + 1)) { const k = t.toLocaleDateString('en-CA'); dias.push(k); if (k >= new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })) break; }
    const porDia = dias.map(k => afAll.filter(a => dia(a.f) === k).length);
    const previos = afAll.filter(a => dia(a.f) < inicio).length; let acc = previos;
    const acum = porDia.map(n => (acc += n));
    const etiquetas = dias.map(k => k.slice(5).split('-').reverse().join('/'));
    charts.push(new Chart($('#cReg'), { type: 'bar', data: { labels: etiquetas, datasets: [{ label: 'Nuevos afiliados', data: porDia, backgroundColor: C.s1, borderRadius: 4, maxBarThickness: 22 }] }, options: { ...base, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } } }));
    charts.push(new Chart($('#cAcu'), { type: 'line', data: { labels: etiquetas, datasets: [{ label: 'Afiliados', data: acum, borderColor: C.s3, backgroundColor: C.s3, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: .25 }] }, options: { ...base, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } } }));
    const secs = cuenta(ev.filter(e => !/-/.test(e.s)), e => NOMBRE_SEC[e.s] || e.s).slice(0, 10);
    charts.push(new Chart($('#cSec'), { type: 'bar', data: { labels: secs.map(x => x[0]), datasets: [{ label: 'Visitas', data: secs.map(x => x[1]), backgroundColor: C.s1, borderRadius: 4, maxBarThickness: 20 }] }, options: { ...base, indexAxis: 'y', interaction: { mode: 'nearest', intersect: true }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } } }));

    // mapa de calor geográfico
    try {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js');
      await loadScript('https://cdn.jsdelivr.net/npm/leaflet.heat@0.2.0/dist/leaflet-heat.js');
      if (mapa) { mapa.remove(); mapa = null; }
      const pts = ev.filter(e => e.lat && e.lon).map(e => [Number(e.lat), Number(e.lon), 1]);
      mapa = L.map('mapa', { attributionControl: true }).setView(pts.length ? [pts[0][0], pts[0][1]] : [10.9, -74.8], pts.length ? 9 : 6);
      // Mapa de OpenStreetMap (sin clave, uso liviano con atribución según su política); se oscurece con un filtro
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'osm-oscuro', attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(mapa);
      if (!document.getElementById('osmOscuroCss')) { const st = document.createElement('style'); st.id = 'osmOscuroCss'; st.textContent = '.osm-oscuro{filter:invert(1) hue-rotate(180deg) brightness(.95) contrast(.9) saturate(.6)}'; document.head.appendChild(st); }
      if (pts.length) { L.heatLayer(pts, { radius: 25, blur: 18, maxZoom: 12 }).addTo(mapa); mapa.fitBounds(pts.map(p => [p[0], p[1]]), { maxZoom: 11, padding: [20, 20] }); }
      else L.popup().setLatLng([10.9, -74.8]).setContent('Aún no hay ubicaciones registradas').openOn(mapa);
    } catch (e) { $('#mapa').innerHTML = '<p class="mut" style="padding:20px">No se pudo cargar el mapa.</p>'; }
  };
})();
