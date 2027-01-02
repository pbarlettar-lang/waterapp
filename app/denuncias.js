/* Water App · Denuncias de contaminación y daños a la naturaleza (#/denuncias). Se carga solo al entrar. Servidor: apps-script/Denuncias.gs.
   Sale en la lista para todos, con nombre o anónima. Nada de track() aquí: las estadísticas llevan el código de la persona y delatarían una anónima.
   A la autoridad solo se dice "enviada" cuando el servidor confirma que salió (cra = 2).
   Canales: páginas oficiales de cada entidad, revisadas el 2 de enero de 2027. Nada entra sin fuente oficial. */
window.DENUNCIAS = (() => {
  const T = { basura: ['Basura o plástico', 'trash'], derrame: ['Derrame de aceite o combustible', 'fuel'], aguas: ['Aguas negras o vertimiento', 'wave'], mangle: ['Tala o relleno de mangle', 'hoja'], fauna: ['Daño a animales', 'pez'], quema: ['Quema o humo', 'wind'], otro: ['Otro daño', 'aviso'],
    limpieza: ['Limpieza o recolección', 'trash', 1], siembra: ['Siembra de mangle o árboles', 'hoja', 1], rescate: ['Rescate de animales', 'pez', 1], obra: ['Obra o acción de la CRA', 'star', 1], bien: ['Otra buena acción', 'sun', 1] }, buena = k => !!T[k][2];
  /* clave: [zona, autoridad, correo, teléfono para mostrar, teléfono para marcar, formulario oficial] */
  const Z = {
    atl: ['Atlántico', 'CRA', 'peticiones@crautonoma.gov.co', '01 8000 931 075', '018000931075', 'https://orfeo.crautonoma.gov.co/formularioWeb/preguntas.php'],   // crautonoma.gov.co, Canales de atención
    baq: ['Barranquilla', 'EPA Barranquilla Verde', 'info@barranquillaverde.gov.co', '605 311 2470', '+576053112470', 'https://barranquillaverde.gov.co/ventanilla-radicacion/'],   // su página de contacto; el correo, de un oficio de la ANLA de 2026
    ctg: ['Cartagena', 'EPA Cartagena', 'atencionalciudadano@epacartagena.gov.co', '605 642 1316', '+576056421316', 'https://epacartagena.gov.co/web/'],   // informe de PQRSD, primer semestre de 2026
    bol: ['Islas y norte de Bolívar', 'Cardique', 'contactenos@cardique.gov.co', '01 8000 413 697', '018000413697', 'https://www.cardique.gov.co/'],   // cardique.gov.co, Canales de atención
    mag: ['Magdalena', 'Corpamag', 'contactenos@corpamag.gov.co', '605 438 0200', '+576054380200', 'https://mail.corpamag.gov.co/pqr/PQR_Form.php'],   // corpamag.gov.co, Atención a la ciudadanía
    otro: ['Otro lugar', 'la autoridad ambiental', '', '01 8000 112 998', '018000112998', 'http://vital.minambiente.gov.co/silpa_ut_pre/QuejasDenuncias/QuejasDenuncias.aspx?Ubic=Ext']   // VITAL y línea de la ANLA
  };
  /* sitios de referencia para proponer la zona; la persona la puede cambiar */
  const REF = [['baq', 10.98, -74.8], ['baq', 11.03, -74.83], ['atl', 11, -74.95], ['atl', 11.04, -74.9], ['atl', 10.91, -74.78], ['atl', 10.86, -74.78], ['atl', 10.94, -75.03], ['atl', 10.83, -75.05], ['atl', 10.75, -75.11], ['atl', 10.61, -75.14], ['atl', 10.49, -75.12], ['atl', 10.45, -74.96], ['atl', 10.33, -74.9], ['atl', 10.63, -74.92], ['atl', 10.64, -74.76], ['atl', 10.79, -74.77],
    ['bol', 10.79, -75.26], ['bol', 10.6, -75.3], ['ctg', 10.41, -75.53], ['ctg', 10.48, -75.49], ['bol', 10.35, -75.57], ['bol', 10.22, -75.6], ['bol', 10.17, -75.74], ['bol', 10.25, -75.35], ['mag', 10.96, -74.7], ['mag', 10.77, -74.7], ['mag', 10.98, -74.35], ['mag', 11.01, -74.25], ['mag', 11.24, -74.21], ['mag', 11.32, -74.07], ['mag', 11.26, -73.75]];
  const km = (a, b) => Math.hypot((a.lat - b[1]) * 111, (a.lon - b[2]) * 111 * Math.cos(a.lat * Math.PI / 180));
  const zonaDe = p => { const r = REF.slice().sort((a, b) => km(p, a) - km(p, b))[0]; return km(p, r) <= 30 ? r[0] : 'otro'; };
  const LL = 'wa_denuncias', mem = new Map(), cod = () => S.datos.usuario.codigo;
  let D = null, bueno = false;   // false: lo malo · true: lo bueno
  const guarda = () => ls.set(LL, D), ventana = (h, f) => { const m = modal(h, f); addEventListener('hashchange', () => m && m.remove(), { once: true }); return m; };
  const cabeza = x => `<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px">${x}</h2><button class="ib" data-close aria-label="Cerrar">✕</button></div>`;
  const mapa = p => `https://maps.google.com/?q=${p.lat},${p.lon}`, aCRA = z => z === 'atl' || z === 'baq';
  const ver = (b, p) => { const i = new Image(); i.alt = 'Foto de la publicación'; i.src = p; i.style.cssText = 'display:block;width:100%;max-height:340px;object-fit:contain;border-radius:12px'; b.replaceChildren(i); };

  const estado = p => p.cra === 2 ? `<p style="margin:12px 0 0;font-size:15px;font-weight:700;display:flex;gap:8px;align-items:center">${ic('ok', 'var(--lime)', 20)}<span>La CRA ya tiene la copia</span></p>` : p.cra === 1 ? `<p style="margin:12px 0 0;font-size:15px;display:flex;gap:8px;align-items:center">${ic('send', 'var(--aqua)', 20)}<span>La copia para la CRA está por salir</span></p>` : '';
  const una = p => `<article class="cd" style="margin-top:12px;padding:16px"><div class="row" style="gap:12px;align-items:flex-start"><span class="ico" style="flex:none">${ic(T[p.t][1], 'var(--lime)', 23)}</span><span style="flex:1;min-width:0"><strong style="display:block;font-size:17px;line-height:1.25">${T[p.t][0]}</strong><span class="mut" style="font-size:14px"><span>${Z[p.z][0]}</span> · <span>${CREW.hace(p.f)}</span></span></span></div>
    <p translate="no" style="margin:12px 0 0;font-size:16px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere">${esc(p.d)}</p>${p.p ? `<span data-df="${esc(p.id)}" class="mut" style="display:block;margin-top:12px;min-height:60px;font-size:14px">Cargando foto…</span>` : ''}
    <p class="mut" style="margin:12px 0 0;font-size:14px">${p.q ? `<span>${buena(p.t) ? 'Lo contó' : 'Denunció'}</span> <strong translate="no">${esc(p.q)}</strong>` : '<span>Anónimo</span>'}</p>${estado(p)}
    ${p.seg ? `<p style="margin:12px 0 0;font-size:15px;line-height:1.45"><strong>Qué ha pasado:</strong> <span translate="no">${esc(p.seg)}</span></p>` : ''}${p.esc ? '<p style="margin:12px 0 0;color:var(--gold);font-weight:700;font-size:14px">Está escondida porque varias personas la reportaron.</p>' : ''}
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px"><a class="ch" style="min-height:44px" href="${mapa(p)}" target="_blank" rel="noopener">Ver el sitio</a>${p.mio && !buena(p.t) ? `<button type="button" class="ch" style="min-height:44px" data-au="${esc(p.id)}">Enviar a la autoridad</button>` : ''}${p.esc && S.datos.usuario.admin ? `<button type="button" class="ch" style="min-height:44px" data-vu="${esc(p.id)}">Volver a mostrar</button>` : ''}${p.mio || S.datos.usuario.admin ? `<button type="button" class="ch" style="min-height:44px" data-bo="${esc(p.id)}">Borrar</button>` : p.ya ? '<span class="mut" style="font-size:14px;line-height:44px">Ya nos avisaste. Gracias.</span>' : `<button type="button" class="ch" style="min-height:44px" data-re="${esc(p.id)}">Reportar</button>`}</div></article>`;
  const como = () => `<details class="cd" style="margin-top:12px;padding:4px 16px"><summary style="cursor:pointer;font-weight:700;font-size:16px;min-height:48px;display:flex;align-items:center">¿Cómo funciona una denuncia?</summary><ol style="margin:0 0 14px;padding-left:22px;font-size:16px;line-height:1.5"><li>Di qué pasa, dónde y desde cuándo. Una foto ayuda mucho.</li><li>Puedes hacerla con tu nombre o anónima. Las anónimas también sirven, sobre todo con foto y lugar exacto.</li><li>La autoridad ambiental la radica y decide si va a revisar. Por ley tiene 15 días hábiles para contestarte si dejas tus datos.</li><li>Si no le toca a esa autoridad, la debe pasar a la que sí.</li><li>Es gratis y no necesitas abogado.</li></ol>
    <p style="margin:0 0 14px;font-size:16px;line-height:1.5"><strong>¿Está pasando ya mismo?</strong> <span>Llama a la Policía:</span> <a href="tel:123">123</a>. <span>Para delitos, la Fiscalía:</span> <a href="tel:122">122</a>.</p></details>`;

  function pinta(el) {
    if (!el.isConnected) return; const L = D.lista.filter(p => buena(p.t) === bueno), n = b => D.lista.filter(p => buena(p.t) === b).length;
    el.innerHTML = `<div class="cd" style="padding:18px 16px"><p style="margin:0;font-size:18px;font-weight:700;line-height:1.35">¿Qué viste en el agua o la naturaleza?</p><p class="mut" style="margin:6px 0 0;font-size:15px;line-height:1.45">Denuncia lo malo y cuenta lo bueno, con tu nombre o anónimo.</p><button type="button" class="btn aq w" data-nu="" style="margin-top:14px;min-height:56px">Hacer una denuncia</button><button type="button" class="btn sec w" data-nu="1" style="margin-top:10px;min-height:56px">Contar algo bueno</button>${D.patro ? '<p style="margin:12px 0 0;text-align:center;font-size:15px;font-weight:700">Patrocinado por la CRA</p>' : ''}</div>${como()}
    <h2 class="gru" style="margin-top:22px">Lo que ha contado la gente</h2><div class="grid2" style="gap:10px;margin-top:10px">${[false, true].map(b => `<button type="button" class="ch${b === bueno ? ' on' : ''}" data-ve="${b ? 1 : ''}" aria-pressed="${b === bueno}" style="min-height:50px;justify-content:center;gap:6px;font-size:16px"><span>${b ? 'Buenas obras' : 'Denuncias'}</span><span>${n(b)}</span></button>`).join('')}</div>
    ${L.length ? L.map(una).join('') : `<p class="mut" style="margin:14px 0 0;line-height:1.45">${bueno ? 'Todavía nadie ha contado algo bueno.' : 'Todavía no hay denuncias.'}</p>`}<p class="mut" style="font-size:14px;line-height:1.45;margin:18px 0 0">Las cuenta la gente y Water App no las ha verificado.</p>`;
    el.querySelectorAll('[data-nu]').forEach(b => b.onclick = () => nueva(el, !!b.dataset.nu));
    el.querySelectorAll('[data-ve]').forEach(b => b.onclick = () => { bueno = !!b.dataset.ve; pinta(el); });
    el.querySelectorAll('[data-au]').forEach(b => b.onclick = () => autoridad(D.lista.find(p => p.id === b.dataset.au)));
    const dos = (q, txt, fn) => el.querySelectorAll(q).forEach(b => { let s = false; b.onclick = async () => { if (!s) { s = true; b.textContent = txt; return; } b.disabled = true; try { await fn(b); guarda(); pinta(el); } catch (e) { toast(e.message); b.disabled = false; } }; }), ok = r => { if (!r.ok && !r.falta) throw new Error(r.error); };
    dos('[data-bo]', 'Toca otra vez para borrar', async b => { ok(await api('appDenunciaBorrar', S.token, b.dataset.bo)); D.lista = D.lista.filter(p => p.id !== b.dataset.bo); toast('Borrada.'); });
    dos('[data-re]', 'Toca otra vez para reportar', async b => { ok(await api('appDenunciaReportar', S.token, b.dataset.re)); const p = D.lista.find(x => x.id === b.dataset.re); if (p) p.ya = true; toast('Gracias por avisar.'); });
    dos('[data-vu]', 'Toca otra vez para mostrarla', async b => { ok(await api('appDenunciaReportar', S.token, b.dataset.vu, true)); const p = D.lista.find(x => x.id === b.dataset.vu); if (p) delete p.esc; });
    const trae = async e => { const id = e.dataset.df; if (!mem.has(id)) try { const r = await api('appDenunciaFoto', S.token, id); if (!r.ok || !r.foto) throw 0; mem.set(id, r.foto); } catch (x) { e.textContent = 'No pudimos cargar la foto'; return; } if (e.isConnected) ver(e, mem.get(id)); };
    const o = 'IntersectionObserver' in window && new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { o.unobserve(x.target); trae(x.target); } }));
    el.querySelectorAll('[data-df]').forEach(e => mem.has(e.dataset.df) ? ver(e, mem.get(e.dataset.df)) : o ? o.observe(e) : trae(e));
  }

  /* lo que la persona le manda a la autoridad, siempre en español */
  const carta = p => `Denuncia ambiental\n\nQué pasa: ${T[p.t][0]}\nDónde: ${Z[p.z][0]} (${p.lat}, ${p.lon})\nMapa: ${mapa(p)}\nCuándo lo vi: ${new Date(p.f).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long', timeStyle: 'short' })}\nHechos: ${p.d}${p.quien ? `\nPosible responsable: ${p.quien}` : ''}\n\nPido que se revise y que me informen el número de radicado.`;
  function autoridad(p, recien) {
    if (!p) return; const z = Z[p.z], an = !p.q, conf = p.cra === 2;
    ventana(`${cabeza(recien ? 'Denuncia publicada' : 'Enviar a la autoridad')}${recien ? '<p style="margin:12px 0 0;font-size:16px;line-height:1.45">Ya la ven los demás en la lista.</p>' : ''}${estado(p)}
    <p style="margin:16px 0 0;font-size:16px;line-height:1.45">${conf && p.z === 'atl' ? 'No tienes que hacer nada más. Si quieres tu propio radicado, también la puedes enviar tú.' : p.z === 'otro' ? 'Envíala a la autoridad ambiental de ese lugar. La página oficial VITAL la recibe y la reparte.' : 'Para que la revisen, envíala también a la autoridad de esa zona:'}</p>${p.z === 'otro' ? '' : `<p style="margin:6px 0 0;font-size:18px;font-weight:700" translate="no">${z[1]}</p>`}
    ${an || !z[2] ? '' : `<a class="btn aq w" style="margin-top:14px" href="mailto:${z[2]}?subject=${encodeURIComponent('Denuncia ambiental: ' + T[p.t][0])}&body=${encodeURIComponent(carta(p))}">Enviar desde mi correo</a>${p.p ? '<p class="mut" style="margin:8px 0 0;font-size:14px">Agrega la foto al correo antes de enviarlo.</p>' : ''}`}
    ${an ? `<p class="mut" style="margin:10px 0 0;font-size:14px;line-height:1.45">${p.z === 'atl' ? 'En el formulario de la CRA escoge “Anónimo”.' : 'Si la mandas desde tu correo, verán tu dirección. Por eso aquí solo sale el formulario.'}</p>` : ''}
    <button type="button" class="btn ${an || !z[2] ? 'aq' : 'sec'} w" id="denF" style="margin-top:12px">Copiar y abrir el formulario oficial</button><a class="btn sec w" style="margin-top:10px" href="tel:${z[4]}">${ic('phone', 'currentColor', 18)}<span>${z[3]}</span></a>
    <button type="button" class="btn sec w" data-close style="margin-top:10px">Listo</button>`, m => {
      document.activeElement && document.activeElement.blur();
      m.querySelector('#denF').onclick = () => { const w = navigator.clipboard ? navigator.clipboard.writeText(carta(p)) : Promise.reject(); w.then(() => toast('Texto copiado. Pégalo en el formulario.')).catch(() => toast('No pudimos copiar el texto. Escríbelo en el formulario.')); window.open(z[5], '_blank', 'noopener'); };
    });
  }

  function nueva(el, bu) {
    let t = '', z = '', lugar = null, foto = null, an = null; const id = 'DN-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(8, '0');
    const h3 = x => `<p style="margin:20px 0 8px;font-weight:700;font-size:16px">${x}</p>`, ch = (a, v, x) => `<button type="button" class="ch" data-${a}="${v}" aria-pressed="false" style="min-height:48px;font-size:15px;white-space:normal;text-align:left">${x}</button>`;
    ventana(`${cabeza(bu ? 'Contar algo bueno' : 'Hacer una denuncia')}<form id="fDen">${h3(bu ? '1. ¿Qué hicieron?' : '1. ¿Qué está pasando?')}<div class="row" style="flex-wrap:wrap;gap:8px">${Object.keys(T).filter(k => buena(k) === bu).map(k => ch('t', k, T[k][0])).join('')}</div>
    ${h3('2. ¿Dónde?')}<div class="grid2" style="gap:10px"><button type="button" class="btn sec" id="dnG" style="padding:0 8px;font-size:14px">Estoy aquí</button><button type="button" class="btn sec" id="dnM" style="padding:0 8px;font-size:14px">Marcar en el mapa</button></div><div id="dnL" aria-live="polite" hidden><p style="margin:12px 0 8px;font-size:15px;display:flex;gap:8px;align-items:center">${ic('ok', 'var(--lime)', 20)}<span>Sitio marcado. ¿Es en esta zona?</span></p><div class="row" style="flex-wrap:wrap;gap:8px">${Object.keys(Z).map(k => ch('z', k, Z[k][0])).join('')}</div></div>
    ${h3('3. Una foto, si puedes')}<label class="crFi" style="margin:0">${ic('foto', 'var(--aqua)', 22)}<span>Agregar foto</span><input type="file" accept="image/*"></label><div id="dnV" style="margin-top:10px"></div><p class="mut" style="font-size:14px;margin:8px 0 0">Que no se vea la cara de la gente.</p>
    <label class="f" style="font-size:16px;font-weight:700;margin-top:20px">4. Cuenta qué viste<textarea class="in" name="d" maxlength="600" style="min-height:110px" placeholder="${bu ? 'Ej. Limpiaron la playa y sacaron 20 bolsas de basura' : 'Ej. Sale agua negra de un tubo hacia la playa desde ayer'}"></textarea></label>${bu ? '' : `<p class="mut" style="font-size:14px;line-height:1.45;margin:8px 0 0">No escribas nombres de personas ni empresas aquí: esto lo lee todo el mundo.</p>
    <label class="f" style="font-size:16px;margin-top:16px">¿Quién crees que fue? (opcional)<input class="in" name="q" maxlength="200" autocomplete="off"></label><p class="mut" style="font-size:14px;margin:8px 0 0">No sale en la lista. Solo es para la autoridad.</p>`}
    ${h3('5. ¿Con tu nombre o anónimo?')}<div class="row" style="flex-wrap:wrap;gap:8px">${ch('a', '0', 'Con mi nombre')}${ch('a', '1', 'Anónimo')}</div><p id="dnA" style="font-size:15px;line-height:1.45;margin:10px 0 0" aria-live="polite" hidden></p>
    <label class="crK" style="margin-top:20px"><input type="checkbox" name="v"><span>Lo que cuento es verdad y acepto que se publique en Water App.</span></label><button class="btn aq w" style="margin-top:16px;min-height:56px">Publicar</button></form>`, m => {
      const f = m.querySelector('#fDen'), b = f.querySelector('.btn.aq'), fi = f.querySelector('[type=file]'); setTimeout(() => fi.blur());   // modal() enfoca el primer campo
      const marca = (a, v) => f.querySelectorAll(`[data-${a}]`).forEach(x => { const on = x.dataset[a] === v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      const copia = () => !bu && D.copia && aCRA(z), texto = () => { const e = m.querySelector('#dnA'); e.hidden = an === null; e.textContent = an === null ? '' : an ? (copia() ? 'Tu nombre no sale en la lista ni le llega a la CRA.' : 'Tu nombre no sale en la lista.') : copia() ? 'En la lista sale tu nombre corto o tu apodo. La CRA recibe tu nombre completo y tu correo para contestarte.' : 'En la lista sale tu nombre corto o tu apodo.'; };
      const sitio = l => { lugar = l; z = zonaDe(l); marca('z', z); m.querySelector('#dnL').hidden = false; texto(); };
      f.querySelectorAll('[data-t]').forEach(x => x.onclick = () => marca('t', t = x.dataset.t)); f.querySelectorAll('[data-z]').forEach(x => x.onclick = () => { marca('z', z = x.dataset.z); texto(); }); f.querySelectorAll('[data-a]').forEach(x => x.onclick = () => { an = x.dataset.a === '1'; marca('a', x.dataset.a); texto(); });
      m.querySelector('#dnG').onclick = async e => { const g = e.currentTarget; g.disabled = true; g.textContent = 'Buscando…'; const p = await posicion(10000) || (S.posNo ? null : await posicion(7000, true)); g.disabled = false; g.textContent = 'Estoy aquí'; if (!m.isConnected) return; if (!p) return sinPermiso(); sitio({ lat: p.lat, lon: p.lon }); };
      m.querySelector('#dnM').onclick = () => elegirEnMapa('¿Dónde es?', lugar, sitio, 15);
      fi.onchange = async () => { const a = fi.files[0]; if (!a) return; b.disabled = true; try { foto = await CREW.achicar(a); ver(m.querySelector('#dnV'), foto.d); fi.previousElementSibling.textContent = 'Cambiar foto'; } catch (e) { toast('No pudimos abrir esa foto. Prueba con otra.'); } b.disabled = false; fi.value = ''; };
      f.onsubmit = async e => {
        e.preventDefault(); const d = f.d.value.trim();
        if (!t) return toast(bu ? 'Elige qué hicieron.' : 'Elige qué está pasando.'); if (!lugar) return toast('Marca dónde es.'); if (d.length < 10) return toast('Cuenta qué viste en unas palabras.'); if (an === null) return toast('Elige si va con tu nombre o anónimo.'); if (!f.v.checked) return toast('Confirma que es verdad lo que cuentas.');
        b.disabled = true; b.textContent = 'Publicando…';
        try {
          const r = await api('appDenunciar', S.token, { id, t, z, d, quien: bu ? '' : f.q.value.trim(), lat: +lugar.lat.toFixed(5), lon: +lugar.lon.toFixed(5), foto: foto && foto.d, an, verdad: true }); if (!r.ok) throw new Error(r.error);
          if (foto) mem.set(id, foto.d); D.lista = [r.r, ...D.lista.filter(p => p.id !== id)]; bueno = bu; guarda(); m.remove(); pinta(el); if (bu) toast('¡Publicado! Gracias por contar lo bueno.'); else autoridad(r.r, true);
        } catch (err) { toast(err.red ? 'Sin señal: todavía no se envió. Deja esta ventana abierta e intenta de nuevo.' : err.message); b.disabled = false; b.textContent = 'Publicar'; }
      };
    });
  }

  async function montar(el) {
    const g = ls.get(LL, null); D = g && g.c === cod() ? g : null; bueno = false; if (D) pinta(el);
    try { const r = await api('appDenuncias', S.token); if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos cargar las denuncias.'); r.c = cod(); const igual = D && JSON.stringify(D) === JSON.stringify(r); D = r; guarda(); if (!igual && el.isConnected) pinta(el); }
    catch (e) { if (D || !el.isConnected) return toast(e.message); el.innerHTML = `<div class="empty"><span>${esc(e.message)}</span><br><button type="button" class="btn" style="margin-top:14px">Reintentar</button></div>`; el.querySelector('button').onclick = () => { el.innerHTML = '<div class="empty">Cargando…</div>'; montar(el); }; }
  }
  return { montar, zonaDe };
})();
