/* Water App · buscador de toda la app (#/buscar).
   Busca en el celular, sin enviar lo que se escribe: secciones, capitanes, proveedores, lugares y puntos del mapa, rutas públicas, cursos y personas de Crew.
   Nunca muestra bitácoras, mensajes, contactos ni viajes. Las personas salen solo si quien busca ya entró a Crew (la misma lista del buscador de Crew).
   Solo sale del celular al tocar "Buscar en el mapa" (el buscador de lugares) o "Pregúntale al Capitán".
   AL AGREGAR UNA SECCIÓN NUEVA A LA APP: añádela a SEC, con las palabras que usaría alguien que no conoce su nombre. */
const BUSCAR = (() => {
  const css = document.createElement('style');
  css.textContent = `.buB{display:flex;align-items:center;gap:10px;min-height:50px;padding:0 16px;border-radius:99px;background:var(--sand);color:#4b463f;text-decoration:none;font-size:16px}.buB svg{flex:none}.buB>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.buB input{flex:1;min-width:0;height:50px;border:0;background:none;color:#2e2e2e;font:inherit;outline:0;-webkit-appearance:none;appearance:none}.buB input::placeholder{color:#6b645b;opacity:1}.buB:focus-within{outline:3px solid var(--aqua)}
.buI{display:flex;align-items:center;gap:13px;width:100%;min-height:62px;padding:8px 0;border:0;border-bottom:1px solid #454545;background:none;color:var(--sand);font:inherit;text-align:left;text-decoration:none;cursor:pointer}.buI>span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.3}.buI strong{display:block;font-size:16px}.buI small{display:block;font-size:14px;color:var(--muted)}.buI .ico{overflow:hidden}.buI .ico img{width:44px;height:44px;object-fit:cover}`;
  document.head.appendChild(css);
  /* [ruta, título, qué es, ícono, color, otras palabras] */
  const SEC = [
    ['sos', 'SOS · Botón de pánico', 'Pide ayuda ya', 'shield', 'var(--coral)', 'auxilio emergencia ayuda socorro me hundo hundiendo naufragio accidente herido hombre al agua guardacostas 146 mayday panico rescate help emergency sinking'],
    ['mapa', 'Map', 'Dónde estoy y cómo llego', 'mira', 'var(--lime)', 'mapa gps ubicacion brujula velocidad nudos coordenadas satelite navegar location compass speed'],
    ['bitacora', 'Bitácora del bote', 'Tú, tu capitán y tu marina, en un solo lugar', 'book', 'var(--coral)', 'libro registro dueno marina capitan salidas regresos zarpes salir volver salio volvio zarpar zarpo arribar arribo arribos llegar llegue mantenimiento lavadas arreglos facturas compras gastos inventario horas motor aceite danos malo testigo testigos codigo error luz tablero alarma check engine temperatura bateria cotizacion presupuesto fotos quote damage logbook maintenance invoice engine hours'],
    ['botes', 'My boats', 'Los datos de tu bote', 'bote', 'var(--aqua)', 'mis botes barco lancha yate velero jet ski matricula eslora boat vessel'],
    ['clima', 'Reporte del tiempo', 'Viento y olas por horas', 'wind', 'var(--aqua)', 'clima mar viento olas oleaje pronostico lluvia marea sol douglas weather wind waves forecast'],
    ['hoy', 'El mar de hoy', 'El aviso de cada mañana', 'sun', 'var(--gold)', 'notificacion aviso manana diario olas viento daily morning sea'],
    ['live', 'Sea live', 'La gente cuenta cómo está el mar', 'wave', 'var(--aqua)', 'mar en vivo reporte playa muelle ahora report beach'],
    ['ruta', 'Revisar mi ruta', 'Distancia, mar y gasolina', 'route', 'var(--aqua)', 'viaje distancia destino combustible gasolina tanquear zarpar travesia navegar trip route distance fuel'],
    ['rutas', 'Rutas de la gente', 'Navega las de los demás', 'pin', 'var(--lime)', 'trazar compartir gpx recorridos shared routes'],
    ['checklist', 'Checklist', 'Que no se quede nada', 'check', 'var(--lime)', 'lista antes de zarpar chalecos equipo revisar before departure'],
    ['dimar', 'DIMAR', 'Zarpe y pronóstico oficial', 'anchor', 'var(--aqua)', 'capitania puerto zarpe permiso torre control sitmar telefono autoridad harbor clearance'],
    ['seguridad', 'Seguridad', 'Recomendaciones y líneas de emergencia', 'shield', 'var(--coral)', 'emergencia chaleco 146 112 123 policia telefonos safety'],
    ['ripa', 'Guía RIPA', 'Quién da paso, luces y sonidos', 'book', 'var(--aqua)', 'reglamento abordaje colreg reglas prioridad collision rules'],
    ['contactos', 'Mis contactos de emergencia', 'A quién le avisa tu SOS', 'user', 'var(--lime)', 'familia sos avisar emergency contacts'],
    ['ancla', 'Alarma de ancla', 'Te avisa si el bote se mueve', 'anchor', 'var(--lime)', 'fondear fondeo garrear ancle anchor alarm'],
    ['senales', 'Señales', 'Boyas, banderas y radio', 'radio', 'var(--gold)', 'boya bandera vhf canal 16 alfabeto fonetico marcas buoys flags phonetic'],
    ['pesca', 'Fishing', 'Qué está picando y vedas', 'pez', 'var(--aqua)', 'pesca pescar pescado pez veda talla fish id especies'],
    ['denuncias', 'Denuncias', 'Lo bueno y lo malo que ves', 'hoja', 'var(--lime)', 'denunciar contaminacion basura plastico derrame aceite aguas negras vertimiento mangle tala quema animales medio ambiente cra cardique corpamag buenas obras limpieza siembra rescate pollution cleanup report spill trash environment'],
    ['capitanes', 'Capitanes', 'Con licencia verificada', 'anchor', 'var(--gold)', 'capitan contratar marinero piloto patron licencia captain skipper hire'],
    ['directorio', 'Proveedores certificados', 'Talleres, marinas, charters', 'wrench', 'var(--aqua)', 'directorio empresa taller mecanico marina repuestos alquiler charter servicio providers mechanic rental'],
    ['crew', 'Crew', 'La red social de la gente del mar', 'foto', 'var(--gold)', 'fotos historias stories amigos red social videos votar photos friends'],
    ['crew/reto', 'Challenge de la semana', 'La mejor foto en Crew', 'star', 'var(--coral)', 'reto concurso foto atardecer contest photo'],
    ['crew/grupos', 'Groups', 'Kite, pesca, buceo, vela y surf', 'user', 'var(--gold)', 'grupos kite surf vela buceo sailing diving'],
    ['reto', 'Daily challenge', 'Una pregunta al día', 'idea', 'var(--gold)', 'reto diario pregunta racha practicar daily question streak quiz'],
    ['aprende', 'Escuela Water Pro', 'Cursos cortos con estrellas', 'star', 'var(--gold)', 'aprender cursos examen clases estudiar estrellas top learn courses exam'],
    ['juego', 'Mis puntos', 'Tu nivel y cómo ganar más', 'star', 'var(--gold)', 'puntaje nivel ranking posiciones score level points'],
    ['gente', 'Mi gente en Water App', 'Familia y amigos que ven tu viaje', 'user', 'var(--aqua)', 'amigos familia invitar compartir viaje llegada family friends trip'],
    ['chat', 'Capitán Monkey', 'Pregúntale lo que quieras', 'chat', 'var(--lime)', 'chat ayuda ia asistente preguntar mono hablar llamar assistant ask help'],
    ['perfil', 'Mi perfil', 'Tu cuenta, idioma y ajustes', 'user', 'var(--sand)', 'cuenta idioma ingles espanol language notificaciones cerrar sesion eliminar cuenta invitar settings account log out'],
    ['permisos', 'Mis autorizaciones', 'Lo que aceptaste sobre tus datos', 'cert', 'var(--aqua)', 'datos privacidad permisos privacy consent'],
    ['buzon', 'Buzón de sugerencias', 'Cuéntanos qué falta', 'idea', 'var(--lime)', 'queja problema error soporte contacto suggestions support feedback']
  ];
  const IDEAS = ['clima', 'bitacora', 'capitanes', 'ruta', 'mapa', 'aprende', 'pesca', 'crew'];
  let q = '', gente = null, abre = {};
  const llano = s => sinTilde(s).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const tr = s => (window.WA_LANG === 'en' && window.WA_EN && window.WA_EN[s]) || '';
  const VACIAS = new Set('de del la el los las un una en a al y o para por con mi que the of to my for in'.split(' '));
  const partes = s => { const w = llano(s).split(' ').filter(Boolean), u = w.filter(x => !VACIAS.has(x)); return u.length ? u : w; };
  /* 0 = no sale. Cada palabra escrita debe empezar alguna palabra del título (vale más) o de lo demás. */
  const nota = (W, titulo, resto) => {
    const T = ' ' + llano(titulo), R = ' ' + llano(resto); let n = 0;
    for (const w of W) { const raiz = w.length > 4 ? w.replace(/(es|s)$/, '') : w; if (T.includes(' ' + w)) n += 10; else if (T.includes(' ' + raiz)) n += 8; else if (R.includes(' ' + raiz)) n += 4; else if (w.length > 3 && T.includes(w)) n += 2; else return 0; }
    return n / W.length + (T.trim() === W.join(' ') ? 5 : 0);
  };
  const saca = (L, f) => L.map(x => ({ x, n: f(x) })).filter(o => o.n).sort((a, b) => b.n - a.n);
  const caja = (i, c) => `<span class="ico">${ic(i, c || 'var(--aqua)', 23)}</span>`;
  const it = (h, i, t, d, propio) => `<a class="buI" href="#/${h}">${i}<span><strong${propio ? ' translate="no"' : ''}>${esc(t)}</strong>${d}</span></a>`;
  const sub = (d, propio) => d ? `<small${propio ? ' translate="no"' : ''}>${esc(d)}</small>` : '';
  const seccion = s => it(s[0], caja(s[3], s[4]), s[1], sub(s[2]));
  let LUG = [];
  const lugar = (l, d) => { LUG.push(l); return `<button type="button" class="buI" data-lu="${LUG.length - 1}">${caja('pin', 'var(--lime)')}<span><strong translate="no">${esc(l.n)}</strong>${sub(d)}</span></button>`; };
  const guardado = (k, campo) => { const g = ls.get(k, null); return g && S.datos && g.c === S.datos.usuario.codigo ? g[campo] || [] : []; };

  function grupos() {
    const W = partes(q), G = [], pon = (t, L, f) => { if (L.length) G.push({ t, n: L[0].n, L: L.map(o => f(o.x)) }); }; LUG = [];
    const ps = S.datos.proveedores || [], dp = p => [p.ciudad, p.tipo, (p.servicios || []).join(' '), String(p.desc || '').replace(/^Licencia:.*$/gm, '')].join(' ');   // el número de licencia no se busca
    pon('En la app', saca(SEC, s => { const n = nota(W, s[1] + ' ' + tr(s[1]), s[2] + ' ' + s[5]); return n && s[0] === 'sos' ? n + 20 : n; }), seccion);
    pon('Capitanes', saca(ps.filter(esCapitan), p => nota(W, p.nombre, dp(p) + ' capitan captain')), p => it('p/' + encodeURIComponent(p.id), p.foto ? `<span class="ico"><img src="${esc(p.foto)}" alt=""></span>` : caja('anchor', 'var(--gold)'), p.nombre, sub(p.ciudad, true), true));
    pon('Proveedores', saca(ps.filter(p => !esCapitan(p)), p => nota(W, p.nombre, dp(p))), p => it('p/' + encodeURIComponent(p.id), p.foto ? `<span class="ico" style="background:#fff"><img src="${esc(p.foto)}" alt=""></span>` : caja('wrench'), p.nombre, `<small><span>${esc(tipoEmpresa(p))}</span> · <span translate="no">${esc(p.ciudad)}</span></small>`, true));
    pon('Lugares', saca([...RUTAS.SITIOS, ...LUGARES.filter(l => !RUTAS.SITIOS.some(s => llano(s.n) === llano(l.n)))], l => nota(W, l.n, [(l.a || []).join(' '), l.z, l.t && RUTAS.TIPO[l.t], l.comb && 'gasolina combustible diesel fuel tanquear'].filter(Boolean).join(' '))), l => lugar({ n: l.n, lat: l.lat, lon: l.lon }, l.t ? RUTAS.TIPO[l.t] : ''));
    pon('Puntos que marcó la gente', saca(guardado('wa_puntos', 'lista').filter(p => p.n), p => nota(W, p.n, PUNTOS.tipo(p.t)[0] + ' ' + (p.d || ''))), p => { const t = PUNTOS.tipo(p.t); return it('mapa/' + esc(p.id), caja(t[1], t[2]), p.n, sub(t[0]), true); });
    pon('Rutas de la gente', saca(guardado('wa_rutas', 'lista'), r => nota(W, r.n, r.d || '')), r => it('rutas/' + esc(r.id), caja('route'), r.n, sub('Ruta hecha a mano'), true));
    pon('Cursos', saca(APRENDE.cursos(), c => nota(W, c.titulo + ' ' + tr(c.titulo), 'curso course ' + c.palabras)), c => it('aprende/' + c.id, caja('star', 'var(--gold)'), c.titulo, sub(c.sub)));
    if (gente) pon('Gente de Crew', saca(gente, x => nota(W, x.q, '')), x => `<a class="buI" href="#/crew/${esc(x.u)}">${CREW.cara(x.q, x.av)}<span><strong translate="no">${esc(x.q)}</strong>${x.cap ? '<small>Capitán</small>' : ''}</span></a>`);
    return G.sort((a, b) => b.n - a.n);
  }
  function html() {
    if (!llano(q)) return `<h2 class="gru" style="margin-top:20px">Lo que más se usa</h2>${IDEAS.map(k => seccion(SEC.find(s => s[0] === k))).join('')}`;
    const G = grupos();
    return (G.length ? G.map(g => { const todo = abre[g.t], v = todo ? g.L.slice(0, 60) : g.L.slice(0, 4); return `<h2 class="gru" style="margin-top:20px;font-size:16px">${g.t}</h2>${v.join('')}${g.L.length > v.length && !todo ? `<button type="button" data-mas="${g.t}" style="background:none;border:0;color:var(--aqua);font:inherit;font-weight:700;min-height:44px;padding:0;cursor:pointer">Ver más</button>` : ''}`; }).join('') : '<p class="mut" style="margin:20px 0 6px;line-height:1.45">No encontramos eso en la app. Prueba con otra palabra o busca así:</p>')
      + `<div style="margin-top:14px"><button type="button" class="buI" data-ir="mapa">${caja('mapa', 'var(--lime)')}<span><strong>Buscar en el mapa</strong><small>Clubes, playas, islas y pueblos</small></span></button><button type="button" class="buI" data-ir="cap"><span class="ico"><img src="${CAP}" alt=""></span><span><strong>Pregúntale al Capitán</strong><small>Te contesta por el chat</small></span></button></div>`;
  }
  const pinta = () => { const e = $('#buL'); if (e) e.innerHTML = html(); };
  const ficha = l => modal(`<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px;overflow-wrap:anywhere" translate="no">${esc(l.n)}</h2><button class="ib" data-close aria-label="Cerrar">✕</button></div><button type="button" class="btn aq w" id="buVa" style="margin-top:18px;gap:8px">${ic('route', '#10303d', 20)}<span>Cómo llegar</span></button><button type="button" class="btn sec w" id="buMar" style="margin-top:10px;gap:8px">${ic('wave', 'var(--sand)', 20)}<span>Ver el mar ahí</span></button>`, m => {
    const b = m.querySelector('#buVa'); b.onclick = () => irHacia(l, b);
    m.querySelector('#buMar').onclick = () => { S.lugar = l; S.wx = null; m.remove(); location.hash = '#/clima'; };
  });
  async function enMapa(b) {
    const t = q.trim(), s = b.querySelector('small'); b.disabled = true; s.textContent = 'Buscando…';
    let L = null; try { L = await buscarEnMapa(t); } catch (e) {}
    if (!b.isConnected || t !== q.trim()) return;
    b.disabled = false; if (!L || !L.length) { s.textContent = L ? 'No encontramos ese lugar.' : 'No pudimos buscar. Revisa tu señal.'; return; }
    b.outerHTML = `<h2 class="gru" style="margin-top:20px;font-size:16px">En el mapa</h2>${L.map(l => { LUG.push({ n: l.n, lat: l.lat, lon: l.lon }); return `<button type="button" class="buI" data-lu="${LUG.length - 1}">${caja('mapa', 'var(--lime)')}<span translate="no"><strong>${esc(l.n)}</strong>${sub(l.z)}</span></button>`; }).join('')}`;
  }
  /* En iPhone el teclado solo sale si se enfoca algo durante el toque: una casilla invisible lo abre y luego pasa a la de verdad. */
  let puente = null;
  const barra = () => `<a class="buB" id="buIr" href="#/buscar" role="search" style="margin-top:14px">${ic('dir', '#4b463f', 22)}<span>Busca en toda la app</span></a>`;
  const montarBarra = () => { const a = $('#buIr'); if (a) a.onclick = () => { q = ''; abre = {}; puente = document.createElement('input'); puente.setAttribute('aria-hidden', 'true'); puente.style.cssText = 'position:fixed;top:0;left:0;opacity:0;width:1px;height:1px;font-size:16px'; document.body.appendChild(puente); puente.focus({ preventScroll: true }); setTimeout(() => { if (puente) { puente.remove(); puente = null; } }, 1500); }; };
  const vista = () => `${cab('Buscar', 'inicio')}<div class="pad"><form id="buF" role="search" action="#"><label class="buB">${ic('dir', '#4b463f', 22)}<input type="search" id="buQ" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60" placeholder="Capitán, lugar, curso, clima…" aria-label="Busca en toda la app" value="${esc(q)}"></label></form><div id="buL" aria-live="polite">${html()}</div></div>`;
  function montar() {
    const I = $('#buQ'); if (puente) { I.focus({ preventScroll: true }); puente.remove(); puente = null; } else if (!q && matchMedia('(hover:hover)').matches) I.focus();
    I.oninput = () => { q = I.value; abre = {}; pinta(); };
    $('#buF').onsubmit = e => { e.preventDefault(); I.blur(); };
    $('#buL').onclick = e => {
      const l = e.target.closest('[data-lu]'), m = e.target.closest('[data-mas]'), i = e.target.closest('[data-ir]');
      if (l) ficha(LUG[+l.dataset.lu]); else if (m) { abre[m.dataset.mas] = 1; pinta(); }
      else if (i && i.dataset.ir === 'mapa') enMapa(i); else if (i) { S.chat.push({ role: 'user', content: q.trim() }); ls.set('wa_chat', S.chat); location.hash = '#/chat'; }
    };
    gente = null; const c = S.datos.usuario.codigo;
    CREW.personas().then(L => { if (S.datos && c === S.datos.usuario.codigo) { gente = L; if (llano(q)) pinta(); } }).catch(() => {});
  }
  return { barra, montarBarra, vista, montar };
})();
