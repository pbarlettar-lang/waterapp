/* Water App · Fishing y Sea live. Sea live (#/live): cualquiera cuenta con un toque y una foto cómo está el mar en su zona.
   Fishing: reporte en vivo de los pescadores (qué está picando y cómo está el mar), "Fish ID" y vedas y tallas.
   Se carga solo al abrir #/pesca, para no pesar en el arranque. Servidor: apps-script/Pesca.gs.
   Reglas: solo se muestra la zona, nunca un punto ni coordenadas (la ubicación no sale del celular). Los reportes duran 24 horas.
   Las vedas y tallas salen SOLO de VEDAS y ESP, con norma y fecha; la IA solo reconoce la especie. Nunca se dice si un pez se puede comer. */
window.PESCA = (() => {
  // Al cambiar de pantalla (o tocar Atrás) la ventana abierta se cierra.
  const ventana = (h, f) => { const m = modal(h, f); addEventListener('hashchange', () => m && m.remove(), { once: true }); return m; };
  const css = document.createElement('style');
  css.textContent = `.psM{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.psM button{min-height:62px;border-radius:14px;border:2px solid #555;background:var(--ink2);color:var(--sand);font-weight:700;font-size:15px;cursor:pointer}.psM button.on{border-color:var(--c);background:var(--c);color:#1d1d1d}.psT{display:inline-block;border-radius:99px;padding:4px 12px;font-weight:800;font-size:14px;color:#1d1d1d}.psE{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.psE span{border:1.5px solid var(--aqua);color:var(--aqua);border-radius:99px;padding:3px 10px;font-weight:700;font-size:14px}.psR+.psR{margin-top:10px}.psF{display:block;width:100%;border-radius:12px;margin-top:10px;overflow:hidden;background:var(--ink2);color:var(--muted);text-align:center;font-size:14px}.psF:empty{min-height:120px}.psF img{display:block;width:100%;max-height:340px;object-fit:cover}.psV{display:flex;gap:12px;align-items:flex-start;padding:14px 0;border-top:1px solid #4a4a4a}.psV>span:first-child{flex:1;min-width:0}.psV:first-child{border-top:0}.slO{display:flex;width:100%;align-items:center;gap:10px;min-height:62px;padding:8px 0;background:none;border:0;color:var(--sand);text-align:left;font:inherit;cursor:pointer}.psL{background:none;border:0;color:var(--muted);text-decoration:underline;font-size:14px;min-height:44px;padding:0 4px;cursor:pointer}`;
  document.head.appendChild(css);
  const MAR3 = { c: ['Calmado', '#bde682'], m: ['Movido', '#f5c451'], p: ['Peligroso', '#ff8a5c'] };
  /* clave: [nombre, nombre científico, talla recomendada en cm (0 = sin dato)]. Las claves son las mismas de PEZ_CLAVES (Pesca.gs).
     Tallas: AUNAP y Universidad del Magdalena, "Tamaños que deberíamos pescar" (2015), longitud total. Son recomendadas, no obligatorias. */
  const ESP = {
    sierra: ['Sierra', 'Scomberomorus cavalla', 64], carite: ['Carite', 'Scomberomorus brasiliensis', 52], jurel: ['Jurel', 'Caranx hippos', 51], cojinua: ['Cojinúa', 'Caranx crysos', 35],
    bonito: ['Bonito', 'Euthynnus alletteratus', 38], cachorreta: ['Cachorreta', 'Auxis thazard', 31], palmero: ['Pargo palmero', 'Lutjanus analis', 49], rayado: ['Pargo rayado', 'Lutjanus synagris', 25],
    mulato: ['Pargo mulato', 'Lutjanus griseus', 31], amarillo: ['Pargo ojo amarillo', 'Lutjanus vivanus', 45], cunaro: ['Pargo cunaro', 'Rhomboplites aurorubens', 25], coroncoro: ['Coroncoro', 'Micropogonias furnieri', 26.5],
    machuelo: ['Machuelo', 'Opisthonema oglinum', 21.6], ojogordo: ['Ojo gordo', 'Selar crumenophthalmus', 21], sable: ['Sable', 'Trichiurus lepturus', 80], bocacolora: ['Bocacolorá', 'Haemulon plumieri', 19], coco: ['Cocó', 'Conodon nobilis', 20.7],
    pargo: ['Pargo', 'Lutjanus', 0], dorado: ['Dorado', 'Coryphaena hippurus', 0], atun: ['Atún', 'Thunnus', 0], wahoo: ['Wahoo', 'Acanthocybium solandri', 0], robalo: ['Róbalo', 'Centropomus', 0], sabalo: ['Sábalo', 'Megalops atlanticus', 0],
    barracuda: ['Barracuda', 'Sphyraena barracuda', 0], medregal: ['Medregal', 'Seriola', 0], marlin: ['Marlín', 'Makaira y Kajikia', 0], vela: ['Pez vela', 'Istiophorus', 0], lebranche: ['Lebranche', 'Mugil liza', 0], mero: ['Mero', 'Epinephelidae', 0],
    loro: ['Pez loro', 'Scarus y Sparisoma', 0], cirujano: ['Pez cirujano', 'Acanthurus', 0], angel: ['Pez ángel', 'Pomacanthidae', 0], mariposa: ['Pez mariposa', 'Chaetodon', 0], leon: ['Pez león', 'Pterois volitans', 0], globo: ['Pez globo', 'Tetraodontidae', 0],
    tiburon: ['Tiburón', 'Selachimorpha', 0], raya: ['Raya', 'Batoidea', 0], langosta: ['Langosta espinosa', 'Panulirus', 0], caracol: ['Caracol pala', 'Aliger gigas (Strombus gigas)', 0]
  };
  const PICA = ['sierra', 'carite', 'jurel', 'cojinua', 'pargo', 'bonito', 'dorado', 'atun', 'wahoo', 'robalo', 'sabalo', 'barracuda', 'medregal'];
  const nomE = k => k === 'otro' ? 'Otro pez' : k === 'nada' ? 'No pica nada' : (ESP[k] || [''])[0];
  /* Solo entra lo que tenga norma. [especies, título, zona, desde MMDD, hasta MMDD (sin fechas = todo el año), qué dice, norma, enlace]. Al cambiar algo, actualizar REVISADO. */
  const REVISADO = '29 de diciembre de 2026', CADUCA = Date.parse('2027-12-29T00:00:00-05:00'), A26 = 'https://aunap.gov.co/colombia-reafirma-su-compromiso-en-la-lucha-contra-la-pesca-ilegal-no-declarada-y-no-reglamentada/';
  const VEDAS = [
    { e: ['tiburon', 'raya'], t: 'Tiburones y rayas', z: 'Todo el mar de Colombia', q: 'La pesca dirigida está prohibida todo el año. Si cae uno vivo, devuélvelo al agua.', n: 'AUNAP, Resolución 0766 de 2024', l: 'https://www.minambiente.gov.co/wp-content/uploads/2026/08/Anexo-7.6.1.-Resolucion-0766-AUNAP_2024.pdf' },
    { e: ['langosta'], t: 'Langosta espinosa', z: 'San Andrés, Providencia y costa Caribe', d: 301, h: 630, f: '1 de marzo al 30 de junio', q: 'Nadie la puede capturar en esas fechas, ni de forma artesanal.', n: 'AUNAP, Resolución 790 de 2016', l: 'https://faolex.fao.org/docs/pdf/col157830.pdf' },
    { e: ['caracol'], t: 'Caracol pala', z: 'San Andrés, Providencia y Santa Catalina', d: 601, h: 1031, f: '1 de junio al 31 de octubre', q: 'No se puede capturar, vender ni consumir en esas fechas.', n: 'Resolución 179 de 1995. AUNAP, boletín del 5 de junio de 2026', l: A26 },
    { e: ['loro', 'cirujano', 'angel', 'mariposa'], t: 'Pez loro, cirujano, ángel y mariposa', z: 'San Andrés, Providencia y Santa Catalina', q: 'Coralina restringe su captura todo el año, con cualquier arte de pesca.', n: 'Coralina, Resolución 369 de 2019', l: 'https://www.coralina.gov.co/publicaciones/1139/restricciones-para-captura-y-comercializacion-del-pez-loro/' },
    { e: [], t: 'Camarón', z: 'Pacífico: Chocó, Valle, Cauca y Nariño', d: 115, h: 315, f: '15 de enero al 15 de marzo', q: 'Veda del camarón de aguas someras y profundas.', n: 'AUNAP, Resoluciones 1889 y 2259 de 2016', l: 'https://aunap.gov.co/inicia-temporada-de-veda-de-camaron-en-el-pacifico-colombiano/' }
  ];
  const CARTILLA = 'https://aunap.gov.co/documentos/OGCI/cartilla-tamaos-que-deberiamos-pescar.pdf';
  const mmdd = ms => { const d = new Date(ms - 18e6); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };   // día de Colombia
  /* 'prohibida' todo el año · 'veda' hoy · 'fuera' de las fechas de veda (que no es un permiso) · 'vieja' si la lista lleva más de un año sin revisar */
  const estado = (v, ms = Date.now()) => ms > CADUCA ? 'vieja' : !v.d ? 'prohibida' : mmdd(ms) >= v.d && mmdd(ms) <= v.h ? 'veda' : 'fuera';
  const EST = { prohibida: ['Todo el año', '#ff8a5c'], veda: ['En veda hoy', '#ff8a5c'], fuera: ['Sin veda hoy', '#ebe3d8'], vieja: ['Confirma', '#f5c451'] };
  const sello = v => { const s = EST[estado(v)]; return `<b class="psT" style="background:${s[1]};flex:none">${s[0]}</b>`; };
  const norma = v => `<a href="${v.l}" target="_blank" rel="noopener" style="font-size:13px;display:inline-block;padding:6px 0">${v.n}</a>`;
  const filaV = v => `<div class="psV"><span><strong style="display:block;font-size:16px">${v.t}</strong><span class="mut" style="font-size:14px;display:block">${v.z}</span>${v.f ? `<span style="font-size:15px;display:block;margin-top:4px">${v.f}</span>` : ''}<span style="font-size:14px;display:block;margin-top:4px;line-height:1.4">${v.q}</span>${norma(v)}</span>${sello(v)}</div>`;
  const cm = n => String(n).replace('.', window.WA_LANG === 'en' ? '.' : ',');

  /* ---------- reporte en vivo ---------- */
  /* M = pantalla abierta: 'f' Fishing o 's' Sea live. Cada una guarda sus datos; D son los de la pantalla abierta. */
  let D = null, M = 'f'; const ST = {}, TT = { f: 0, s: 0 }, LL = { f: 'wa_pesca', s: 'wa_live' }, mem = new Map(), guarda = () => ls.set(LL[M], D);
  const cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo, zonaN = k => ((D && D.zonas || []).find(z => z.k === k) || {}).n || '';
  const hace = f => CREW.hace(f), vive = r => Date.now() - r.f < 864e5;
  async function traer() {
    const m = M, r = await (m === 's' ? api('appPesca', S.token, 'mar') : api('appPesca', S.token)); if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos cargar el reporte.');
    r.c = cod(); const v = ST[m]; if (v && v.c === r.c && v.eleg) { r.zona = v.zona; r.eleg = 1; } ST[m] = r; TT[m] = Date.now(); ls.set(LL[m], r); if (M === m) D = r;
  }
  /* lo más prudente manda: si alguien dijo "peligroso" en las últimas 3 horas, eso se muestra. Después de 6 horas ya no se dice cómo está el mar. */
  function resumen(l) {
    const h = r => (Date.now() - r.f) / 36e5, m = l.filter(r => r.m), ya = m.filter(r => h(r) <= 3), k = ['p', 'm', 'c'].find(x => ya.some(r => r.m === x)), mar = k ? ya.find(r => r.m === k) : m.find(r => h(r) <= 6), n = {};
    l.forEach(r => r.e.forEach(x => { if (x !== 'nada' && x !== 'otro') n[x] = (n[x] || 0) + 1; }));
    return { mar, pica: Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 5) };
  }
  const DESDE = { p: ['Playa', 'desde la playa'], m: ['Muelle', 'desde el muelle'], a: ['En el agua', 'desde el agua'] };
  const uno = (r, z) => `<div class="cd psR"><div class="row" style="justify-content:space-between;gap:10px"><span style="min-width:0"><strong translate="no">${esc(r.q)}</strong> <span class="mut" style="font-size:14px">${z ? `<span>${esc(zonaN(r.z))}</span> · ` : ''}<span>${hace(r.f)}</span>${M === 's' ? ` · <span>${DESDE[r.l || 'a'][1]}</span>` : ''}</span></span>${r.m ? `<b class="psT" style="background:${MAR3[r.m][1]}">${MAR3[r.m][0]}</b>` : ''}</div>
    ${r.e.length && M === 'f' ? `<div class="psE">${r.e.map(x => `<span>${nomE(x)}</span>`).join('')}</div>` : ''}${r.t ? `<p translate="no" style="margin:10px 0 0;line-height:1.45;overflow-wrap:anywhere">${esc(r.t)}</p>` : ''}${r.p ? `<span class="psF" data-ps="${esc(r.id)}"></span>` : ''}
    <div style="text-align:right;margin:4px 0 -10px">${r.mio || S.datos.usuario.admin ? `<button type="button" class="psL" data-bo="${esc(r.id)}">Borrar</button>` : r.ya ? '<span class="mut" style="font-size:14px;line-height:44px">Ya nos avisaste. Gracias.</span>' : `<button type="button" class="psL" data-re="${esc(r.id)}">Reportar</button>`}</div></div>`;
  const tile = (h, i, a, b) => `<a class="cd" href="${h}" style="display:block;color:var(--sand);text-decoration:none;padding:16px 14px">${ic(i, 'var(--aqua)', 26)}<strong style="display:block;margin-top:8px;font-size:17px">${a}</strong><span class="mut" style="font-size:14px;line-height:1.35;display:block;margin-top:2px">${b}</span></a>`;
  const pinta = () => M === 's' ? pintaS() : pintaF();
  function pintaF() {
    const el = $('#psC'); if (!el || !D) return;
    const l = D.lista.filter(vive).sort((a, b) => b.f - a.f), mia = l.filter(r => r.z === D.zona), otras = l.filter(r => r.z !== D.zona), s = resumen(mia);
    el.innerHTML = `<div class="wx"><div class="row" style="justify-content:space-between"><p style="margin:0;font-size:15px;font-weight:700">${ic('pin', '#10303d', 15)} <span>${D.zona ? esc(zonaN(D.zona)) : 'Escoge tu zona'}</span></p><button type="button" class="chg" id="psZ">Cambiar</button></div>
    ${s.mar ? `<p style="margin:14px 0 0;font-size:14px">Los pescadores dicen que el mar está</p><p style="margin:2px 0 0;font-family:'Bowlby One',sans-serif;font-size:27px;line-height:1.15">${MAR3[s.mar.m][0]}</p><p style="margin:2px 0 0;font-size:14px">${hace(s.mar.f)}</p>` : `<p style="margin:14px 0 0;font-size:17px;font-weight:700;line-height:1.35">${D.zona ? 'Nadie ha contado cómo está el mar en las últimas 6 horas.' : 'Así ves primero lo que pasa cerca de ti.'}</p>`}
    ${s.pica.length ? `<p style="margin:12px 0 0;font-size:14px">Está picando</p><p style="margin:2px 0 0;font-size:19px;font-weight:800;line-height:1.3">${s.pica.map(x => `<span>${nomE(x)}</span>`).join(', ')}</p>` : ''}
    <button type="button" class="btn w dk" id="psN" style="margin-top:16px;font-size:15px">+ Live report</button></div>
    <div class="grid2" style="margin-top:12px">${tile('#/pesca/fishid', 'pez', 'Fish ID', '¿Qué pez es este?')}${tile('#/pesca/vedas', 'book', 'Vedas y tallas', 'Qué no se puede sacar hoy')}</div>
    ${mia.length ? `<h3 class="k mut" style="margin:22px 0 10px">Últimas 24 horas</h3>${mia.map(r => uno(r)).join('')}` : ''}
    ${otras.length ? `<h3 class="k mut" style="margin:22px 0 10px">Otras zonas</h3>${otras.map(r => uno(r, 1)).join('')}` : ''}
    <a class="cd lnk" href="#/crew/g-pesca" style="align-items:center;margin-top:18px"><span class="ico">${ic('foto', 'var(--gold)', 24)}</span><span style="flex:1"><strong style="display:block">Fishing group</strong><span class="mut" style="font-size:14px">Fotos y gente de la pesca en Crew</span></span></a>
    <p class="mut" style="font-size:13px;line-height:1.45;margin:18px 0 0">Lo cuenta la gente y nadie lo ha verificado. Antes de salir mira el <a href="https://www.dimar.mil.co/pronosticos-del-mar" target="_blank" rel="noopener">pronóstico oficial de la DIMAR</a>.</p>`;
    $('#psZ').onclick = () => zonas(pinta); $('#psN').onclick = () => D.zona ? nuevo() : zonas(() => { pinta(); nuevo(); });
    botones(el);
  }
  function botones(el) {
    el.querySelectorAll('[data-bo]').forEach(b => dos(b, 'Toca otra vez para borrar', 'appPescaBorrar', () => { D.lista = D.lista.filter(r => r.id !== b.dataset.bo); toast('Reporte borrado.'); }, b.dataset.bo));
    el.querySelectorAll('[data-re]').forEach(b => dos(b, 'Toca otra vez para reportar', 'appPescaDenunciar', () => { const r = D.lista.find(x => x.id === b.dataset.re); if (r) r.ya = true; toast('Gracias por avisar.'); }, b.dataset.re));
    fotos(el);
  }
  const dos = (b, txt, fn, ok, id) => { let s = false; b.onclick = async () => { if (!s) { s = true; b.textContent = txt; return; } b.disabled = true; try { const r = await api(fn, S.token, id); if (!r.ok && !r.falta) throw new Error(r.error); ok(); guarda(); pinta(); } catch (e) { toast(e.message); b.disabled = false; } }; };
  function fotos(el) {
    const pon = e => { const i = new Image(); i.alt = 'Foto del reporte'; i.src = mem.get(e.dataset.ps); e.replaceChildren(i); };
    const trae = async e => { const id = e.dataset.ps; if (!mem.has(id)) try { const r = await api('appPescaFoto', S.token, id); if (!r.ok || !r.foto) throw 0; mem.set(id, r.foto); } catch (x) { e.textContent = 'No pudimos cargar la foto'; return; } if (e.isConnected) pon(e); };
    const o = 'IntersectionObserver' in window && new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { o.unobserve(x.target); trae(x.target); } }));
    el.querySelectorAll('[data-ps]').forEach(e => mem.has(e.dataset.ps) ? pon(e) : o ? o.observe(e) : trae(e));
  }
  const cabeza = x => `<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px">${x}</h2><button class="ib" data-close aria-label="Cerrar">✕</button></div>`;
  function zonas(listo) {
    ventana(`${cabeza('Tu zona')}<button type="button" class="btn sec w" id="pzG" style="margin:14px 0">${ic('pin', 'var(--aqua)', 18)}<span>La más cercana a mí</span></button><div style="display:flex;flex-wrap:wrap;gap:8px">${D.zonas.map(z => `<button type="button" class="ch${z.k === D.zona ? ' on' : ''}" data-z="${z.k}" style="min-height:44px">${esc(z.n)}</button>`).join('')}</div>`, m => {
      const pon = k => { D.zona = k; D.eleg = 1; guarda(); m.remove(); listo(); };
      m.querySelectorAll('[data-z]').forEach(b => b.onclick = () => pon(b.dataset.z));
      m.querySelector('#pzG').onclick = async e => {
        const b = e.currentTarget; b.disabled = true; const p = await ubicar(); b.disabled = false; if (!m.isConnected) return; if (!p) return toast('No pudimos encontrar tu ubicación. Elige tu zona de la lista.');
        const km = z => Math.hypot((z.lat - p.lat) * 111, (z.lon - p.lon) * 111 * Math.cos(p.lat * Math.PI / 180)), z = D.zonas.slice().sort((a, b) => km(a) - km(b))[0];
        if (km(z) > 80) return toast('Estás lejos de las zonas que tenemos. Elige una de la lista.'); pon(z.k);
      };
    });
  }
  function nuevo() {
    let mar = '', foto = null; const sel = new Set(), id = 'RP-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(8, '0');
    ventana(`${cabeza('Live report')}<p class="mut" style="margin:6px 0 0;font-size:15px">${ic('pin', 'var(--aqua)', 15)} <span>${esc(zonaN(D.zona))}</span></p><form id="fPs"><p style="margin:14px 0 8px;font-weight:700">¿Cómo está el mar?</p><div class="psM">${Object.keys(MAR3).map(k => `<button type="button" data-m="${k}" aria-pressed="false" style="--c:${MAR3[k][1]}">${MAR3[k][0]}</button>`).join('')}</div>
    <p style="margin:18px 0 8px;font-weight:700">¿Qué está picando?</p><div style="display:flex;flex-wrap:wrap;gap:8px">${[...PICA, 'otro', 'nada'].map(k => `<button type="button" class="ch" data-e="${k}" aria-pressed="false" style="min-height:44px">${nomE(k)}</button>`).join('')}</div>
    <label class="f" style="margin-top:18px">Cuéntanos más (opcional)<input class="in" name="t" maxlength="140" autocomplete="off" placeholder="Ej. Picó temprano, con carnada viva"></label>
    <label class="crFi" style="margin-top:12px">${ic('foto', 'var(--aqua)', 20)}<span>Agregar foto</span><input type="file" accept="image/*"></label><div id="psVe"></div>
    ${D.acepto ? '' : `<label class="crK"><input type="checkbox" name="acepta"><span>Tengo 18 años o más, lo que publico es mío o tengo permiso, y acepto las <a href="#/crew/reglas" data-close>reglas de Crew</a>. Otros afiliados verán mi nombre y la inicial de mi apellido, o mi apodo.</span></label>`}
    <p class="mut" style="font-size:14px;line-height:1.45;margin:14px 0 0">Tu punto queda en secreto: solo se ve la zona. Se borra en 24 horas.</p><button class="btn aq w" style="margin-top:12px">Publicar</button></form>`, m => {
      const f = m.querySelector('#fPs'), b = f.querySelector('.btn'), fi = f.querySelector('[type=file]'); document.activeElement && document.activeElement.blur();
      const marca = (x, on) => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); };
      f.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { mar = mar === x.dataset.m ? '' : x.dataset.m; f.querySelectorAll('[data-m]').forEach(y => marca(y, y.dataset.m === mar)); });
      f.querySelectorAll('[data-e]').forEach(x => x.onclick = () => { const k = x.dataset.e; if (sel.has(k)) sel.delete(k); else { if (k === 'nada') sel.clear(); else sel.delete('nada'); if (sel.size >= 6) return toast('Máximo 6.'); sel.add(k); } f.querySelectorAll('[data-e]').forEach(y => marca(y, sel.has(y.dataset.e))); });
      fi.onchange = async () => { const a = fi.files[0]; if (!a) return; b.disabled = true; try { foto = await CREW.achicar(a); const i = new Image(); i.src = foto.d; i.alt = 'Tu foto'; i.style.cssText = 'display:block;width:100%;max-height:240px;object-fit:contain;border-radius:14px;margin-top:10px;background:var(--ink2)'; m.querySelector('#psVe').replaceChildren(i); fi.previousElementSibling.textContent = 'Cambiar foto'; } catch (e) { toast('No pudimos abrir esa foto. Prueba con otra.'); } b.disabled = false; };
      f.onsubmit = async e => {
        e.preventDefault(); if (!mar && !sel.size) return toast('Di cómo está el mar o qué está picando.'); if (f.acepta && !f.acepta.checked) return toast('Acepta las reglas para publicar.');
        b.disabled = true; b.textContent = 'Publicando…';
        try {
          const r = await api('appPescaReportar', S.token, { id, z: D.zona, m: mar, e: [...sel], t: f.t.value.trim(), foto: foto && foto.d, acepta: !f.acepta || f.acepta.checked });
          if (!r.ok) { if (r.reglas) D.acepto = false; throw new Error(r.error); }
          track('pesca-reporte', r.r.z); if (foto) mem.set(id, foto.d); const X = ST.f; X.acepto = true; X.lista = [r.r, ...X.lista.filter(x => x.id !== id)]; ls.set(LL.f, X); m.remove(); toast('¡Listo! Ya lo ven los demás.'); if (M === 'f') pinta();
        } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Publicar'; }
      };
    });
  }

  /* ---------- Sea live ---------- */
  const tresM = sel => `<div class="psM">${Object.keys(MAR3).map(k => `<button type="button" data-m="${k}" aria-pressed="${k === sel}"${k === sel ? ' class="on"' : ''} style="--c:${MAR3[k][1]}">${MAR3[k][0]}</button>`).join('')}</div>`;
  function pintaS() {
    const el = $('#slC'); if (!el || !D) return;
    const l = D.lista.filter(vive).sort((a, b) => b.f - a.f), mia = l.filter(r => r.z === D.zona), s = resumen(mia).mar, z = D.zonas.find(x => x.k === D.zona), pel = !!s && s.m === 'p';
    const otras = D.zonas.filter(x => x.k !== D.zona).map(x => { const a = l.filter(r => r.z === x.k); return { x, s: resumen(a).mar, n: a.length }; }).filter(o => o.s).sort((a, b) => b.s.f - a.s.f);
    el.innerHTML = `<div class="wx"><div class="row" style="justify-content:space-between"><p style="margin:0;font-size:15px;font-weight:700">${ic('pin', '#10303d', 15)} <span>${z ? esc(z.n) : 'Escoge tu zona'}</span></p><button type="button" class="chg" id="slZ">Cambiar</button></div>
    ${s ? `<p style="margin:14px 0 0;font-size:14px">La gente dice que el mar está</p><p style="margin:2px 0 0;font-family:'Bowlby One',sans-serif;font-size:27px;line-height:1.15">${MAR3[s.m][0]}</p><p style="margin:2px 0 0;font-size:14px"><span>${hace(s.f)}</span> · <span>${DESDE[s.l || 'a'][1]}</span></p>` : ''}
    <p style="margin:16px 0 8px;font-size:17px;font-weight:700">¿Cómo está el mar ahí?</p>${tresM('')}</div>
    ${pel ? `<div class="alert" role="alert" style="margin-top:12px">${ic('aviso', 'var(--gold)', 24)}<span style="flex:1;font-size:15px;line-height:1.45">Alguien reportó peligro en esta zona. No entres al agua y hazle caso al salvavidas.</span></div>` : ''}
    ${mia.length ? `<h3 class="k mut" style="margin:22px 0 10px">Últimas 24 horas</h3>${mia.map(r => uno(r)).join('')}` : z ? '<p class="mut" style="margin:16px 0 0;line-height:1.45">Nadie ha contado nada aquí hoy. Si estás cerca, sé el primero.</p>' : ''}
    ${otras.length ? `<h3 class="k mut" style="margin:22px 0 10px">Otras zonas</h3><div class="cd" style="padding:2px 16px">${otras.map((o, i) => `<button type="button" class="slO" data-oz="${o.x.k}"${i ? ' style="border-top:1px solid #4a4a4a"' : ''}><span style="flex:1;min-width:0"><strong style="display:block;font-size:16px">${esc(o.x.n)}</strong><span class="mut" style="font-size:14px">${hace(o.s.f)}</span></span><b class="psT" style="background:${MAR3[o.s.m][1]}">${MAR3[o.s.m][0]}</b></button>`).join('')}</div>` : ''}
    ${z ? dimarBoton(z.lat, z.lon, pel) : ''}
    <p class="mut" style="font-size:14px;line-height:1.45;margin:16px 0 0">Calmado no quiere decir seguro: mira las banderas y pregúntale al salvavidas. Esto lo cuenta la gente y nadie lo ha verificado.</p>`;
    $('#slZ').onclick = () => zonas(pinta);
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => D.zona ? nuevoS(b.dataset.m) : zonas(() => { pinta(); nuevoS(b.dataset.m); }));
    el.querySelectorAll('[data-oz]').forEach(b => b.onclick = () => { D.zona = b.dataset.oz; D.eleg = 1; guarda(); pinta(); scrollTo(0, 0); });
    botones(el);
  }
  function nuevoS(mar, foto = null, txt = '') {
    const id = 'RP-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(8, '0'), B = D; let desde = ls.get('wa_live_desde', '');
    ventana(`${cabeza('Sea live')}<form id="fSl"><div class="row" style="justify-content:space-between;margin-top:6px"><span style="font-size:16px;font-weight:700">${ic('pin', 'var(--aqua)', 16)} <span>${esc(zonaN(D.zona))}</span></span><button type="button" class="psL" id="slC2">No estoy aquí</button></div>
    ${tresM(mar)}<p id="slSos" style="margin:12px 0 0;line-height:1.45" hidden>¿Hay alguien en peligro ahora? <a href="#/sos" style="font-weight:700;color:var(--coral)">Abre el SOS</a></p>
    <p style="margin:18px 0 8px;font-weight:700">¿Desde dónde lo ves?</p><div style="display:flex;flex-wrap:wrap;gap:8px">${Object.keys(DESDE).map(k => `<button type="button" class="ch${k === desde ? ' on' : ''}" data-l="${k}" aria-pressed="${k === desde}" style="min-height:44px">${DESDE[k][0]}</button>`).join('')}</div>
    <label class="crFi" style="margin-top:18px">${ic('foto', 'var(--aqua)', 22)}<span>Tomar foto</span><input type="file" accept="image/*" capture="environment"></label><p class="mut" style="font-size:14px;margin:8px 0 0">Que se vea el mar, no la gente.</p><div id="slV"></div>
    <label class="f" style="margin-top:16px">¿Qué playa o muelle es? (opcional)<input class="in" name="t" maxlength="140" autocomplete="off" placeholder="Ej. El Rodadero, bandera amarilla"></label>
    ${D.acepto ? '' : `<label class="crK"><input type="checkbox" name="acepta"><span>Tengo 18 años o más, lo que publico es mío o tengo permiso, y acepto las <a href="#/crew/reglas" data-close>reglas de Crew</a>. Otros afiliados verán mi nombre y la inicial de mi apellido, o mi apodo.</span></label>`}
    <button class="btn aq w" style="margin-top:16px">Publicar</button><p class="mut" style="font-size:14px;line-height:1.45;margin:10px 0 0">Se ve la zona y lo que escribas, no tu ubicación. Se borra en 24 horas.</p></form>`, m => {
      const f = m.querySelector('#fSl'), b = f.querySelector('.btn'), fi = f.querySelector('[type=file]'), V = m.querySelector('#slV'); f.t.value = txt; document.activeElement && document.activeElement.blur();
      const marca = (x, on) => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }, sos = () => { m.querySelector('#slSos').hidden = mar !== 'p'; }; sos();
      const ver = () => { if (!foto) return; const i = new Image(); i.src = foto.d; i.alt = 'Tu foto'; i.style.cssText = 'display:block;width:100%;max-height:260px;object-fit:contain;border-radius:14px;margin-top:10px;background:var(--ink2)'; V.replaceChildren(i); fi.previousElementSibling.textContent = 'Tomar otra foto'; }; ver();
      f.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { mar = x.dataset.m; f.querySelectorAll('[data-m]').forEach(y => marca(y, y === x)); sos(); });
      f.querySelectorAll('[data-l]').forEach(x => x.onclick = () => { desde = x.dataset.l; f.querySelectorAll('[data-l]').forEach(y => marca(y, y === x)); });
      m.querySelector('#slC2').onclick = () => { const x = f.t.value; m.remove(); zonas(() => { pinta(); nuevoS(mar, foto, x); }); };
      fi.onchange = async () => { const a = fi.files[0]; if (!a) return; b.disabled = true; try { foto = await CREW.achicar(a); ver(); } catch (e) { toast('No pudimos abrir esa foto. Prueba con otra.'); } b.disabled = false; fi.value = ''; };
      f.onsubmit = async e => {
        e.preventDefault(); if (!desde) return toast('Di desde dónde lo ves.'); if (f.acepta && !f.acepta.checked) return toast('Acepta las reglas para publicar.');
        b.disabled = true; b.textContent = 'Publicando…'; const zo = B.zona;
        try {
          const r = await api('appPescaReportar', S.token, { id, z: zo, m: mar, l: desde, t: f.t.value.trim(), foto: foto && foto.d, acepta: !f.acepta || f.acepta.checked });
          if (!r.ok) { if (r.reglas) B.acepto = false; throw new Error(r.error); }
          track('sea-live', zo); ls.set('wa_live_desde', desde); if (foto) mem.set(id, foto.d); const X = ST.s || B; X.acepto = true; X.lista = [r.r, ...X.lista.filter(x => x.id !== id)]; ls.set(LL.s, X); m.remove(); toast('¡Listo! Ya lo ven los demás.'); if (M === 's') pinta();
        } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Publicar'; }
      };
    });
  }

  /* ---------- Fish ID ---------- */
  const aviso = `<div class="alert" style="margin-top:12px">${ic('aviso', 'var(--gold)', 24)}<span style="flex:1;font-size:15px;line-height:1.45">Es una ayuda y se puede equivocar. No la uses para decidir si un pez se come: algunos son venenosos y se parecen a otros.</span></div>`;
  const fishid = () => `<div class="cd" style="text-align:center;padding:26px 18px">${ic('pez', 'var(--aqua)', 46)}<p style="margin:10px 0 0;font-size:18px;font-weight:700;line-height:1.35">Tómale una foto de lado, completo y con buena luz</p>
    <label class="crFi" style="margin-top:16px;justify-content:center">${ic('foto', 'var(--aqua)', 22)}<span>Escoger foto</span><input type="file" accept="image/*" id="piF"></label></div>${aviso}<div id="piR" aria-live="polite"></div>`;
  function resultado(r) {
    if (!r.pez) return `<div class="cd" style="margin-top:12px"><strong style="font-size:18px">No vemos un pez en esa foto</strong><p class="mut" style="margin:4px 0 0">Prueba con otra, más cerca y con luz.</p></div>`;
    const e = ESP[r.k], v = VEDAS.filter(x => x.e.includes(r.k)), otras = (r.otras || []).map(x => `<span translate="no">${esc(x)}</span>`).join(', '), duda = r.seg !== 'alta';
    return `<div class="cd" style="margin-top:12px"><p class="mut" style="margin:0;font-size:14px">${r.seg === 'baja' ? 'No estamos seguros. Se parece a' : duda ? 'Puede ser' : 'Parece ser'}</p><p class="disp" style="margin:4px 0 0;font-size:25px;line-height:1.15">${e ? e[0] : `<span translate="no">${esc(r.n)}</span>`}</p><p class="mut" translate="no" style="margin:4px 0 0;font-style:italic">${esc(r.c)}</p>
    ${otras ? `<p style="margin:12px 0 0;font-size:15px;line-height:1.4"><span>También podría ser:</span> ${otras}</p>` : ''}</div>
    <div class="cd" style="margin-top:10px">${v.length ? v.map(filaV).join('') : '<p style="margin:0;line-height:1.45">No tenemos una veda registrada para este pez. Eso no quiere decir que se pueda sacar: confirma con la <a href="https://aunap.gov.co" target="_blank" rel="noopener">AUNAP</a>.</p>'}
    ${e && e[2] ? `<p style="margin:12px 0 0;line-height:1.45"><span>Si mide menos de</span> <strong>${cm(e[2])} cm</strong><span>, mejor devuélvelo: a esa talla la mayoría no se ha reproducido.</span> <a href="${CARTILLA}" target="_blank" rel="noopener" style="font-size:13px">AUNAP y Unimagdalena, 2015</a></p>` : ''}
    ${duda && v.some(x => ['prohibida', 'veda'].includes(estado(x))) ? '<p style="margin:12px 0 0;font-weight:700;color:var(--gold)">Si tienes duda, devuélvelo al agua.</p>' : ''}</div>`;
  }
  function montarId() {
    const f = $('#piF'), R = $('#piR'); f.onchange = async () => {
      const a = f.files[0]; if (!a) return; const T = f.previousElementSibling; f.disabled = true; T.textContent = 'Mirando la foto…'; R.innerHTML = '';
      try { const x = await CREW.achicar(a), r = await api('appPez', S.token, x.d); if (!r.ok) throw new Error(r.error); track('pesca-fishid', r.k || ''); if (R.isConnected) { R.innerHTML = `<img src="${x.d}" alt="Tu foto" style="display:block;width:100%;max-height:300px;object-fit:contain;border-radius:16px;background:var(--ink2);margin-top:12px">${resultado(r)}`; R.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
      catch (e) { toast(e.message === 'imagen' || e.message === 'grande' ? 'No pudimos abrir esa foto. Prueba con otra.' : e.message); }
      f.disabled = false; f.value = ''; T.textContent = 'Escoger otra foto';
    };
  }

  /* ---------- vedas y tallas ---------- */
  const vedas = () => { const o = { prohibida: 0, veda: 0, vieja: 1, fuera: 2 }, l = VEDAS.slice().sort((a, b) => o[estado(a)] - o[estado(b)]); return `<div class="cd" style="padding:2px 16px">${l.map(filaV).join('')}</div>
    <h3 class="k mut" style="margin:24px 0 6px">Talla recomendada</h3><p class="mut" style="margin:0 0 10px;font-size:14px;line-height:1.45">Más pequeños que esto, la mayoría no se ha reproducido. Se mide el largo total. Es una recomendación, no una norma.</p>
    <div class="cd" style="padding:4px 16px">${Object.values(ESP).filter(e => e[2]).sort((a, b) => a[0].localeCompare(b[0], 'es')).map((e, i) => `<div class="row" style="justify-content:space-between;min-height:46px;${i ? 'border-top:1px solid #4a4a4a' : ''}"><span>${e[0]}</span><strong>${cm(e[2])} cm</strong></div>`).join('')}</div>
    <p style="margin:8px 0 0"><a href="${CARTILLA}" target="_blank" rel="noopener" style="font-size:13px">AUNAP y Universidad del Magdalena, 2015</a></p>
    <div class="cd" style="margin-top:18px"><strong>Si pescas por turismo</strong><p style="margin:6px 0 0;line-height:1.45;font-size:15px">La Corte Constitucional prohibió la pesca deportiva (sentencia C-148 de 2022). La <a href="https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=188313" target="_blank" rel="noopener">Ley 2501 de 2025</a> creó la pesca de turismo, y quien presta el servicio necesita permiso de la AUNAP. Pregunta allá antes de salir.</p></div>
    <p class="mut" style="margin:14px 0 0;font-size:13px;line-height:1.45"><span>Revisado el ${REVISADO}.</span> <span>Puede haber otras vedas que no están aquí. Confirma con la</span> <a href="https://aunap.gov.co" target="_blank" rel="noopener">AUNAP</a>.</p>`; };

  const vista = a => a === 'live' ? `${cab('Sea live', 'herramientas')}<div class="pad" id="slC"><div class="empty">Cargando el reporte…</div></div>` : a === 'fishid' ? `${cab('Fish ID', 'pesca')}<div class="pad" id="psI"></div>` : a === 'vedas' ? `${cab('Vedas y tallas', 'pesca')}<div class="pad">${vedas()}</div>` : `${cab('Fishing', 'herramientas')}<div class="pad" id="psC"><div class="empty">Cargando el reporte…</div></div>`;
  async function montar(a) {
    if (a === 'vedas') return;
    M = a === 'live' ? 's' : 'f'; D = ST[M];
    if (!D || D.c !== cod()) { const g = ls.get(LL[M], null); D = ST[M] = g && g.c === cod() ? g : null; TT[M] = 0; }
    if (a === 'fishid') { const el = $('#psI'), ya = () => { if (el.isConnected) { el.innerHTML = D && D.pez ? fishid() : '<div class="empty">Fish ID llega muy pronto.</div>'; if (D && D.pez) montarId(); } }; if (D) return ya(); el.innerHTML = '<div class="empty">Cargando…</div>'; try { await traer(); } catch (e) {} return ya(); }
    pinta(); if (Date.now() - TT[M] < 60000) return;
    try { await traer(); if (!document.querySelector('.modal')) pinta(); } catch (e) { const el = $('#psC') || $('#slC'); if (el && !D && M === 's') el.innerHTML = '<div class="empty">No pudimos cargar el reporte. Revisa tu señal.</div>'; else if (el && !D) el.innerHTML = '<div class="empty">No pudimos cargar el reporte. Revisa tu señal.<br><a class="btn aq" href="#/pesca/vedas" style="margin-top:16px">Vedas y tallas</a></div>'; }
  }
  return { vista, montar, resumen, estado, VEDAS, ESP, PICA };
})();
