/* Water App · Inventario del bote (se abre desde la bitácora: #/bitacora/cosas-ID).
   LISTA: equipo obligatorio de naves de recreo, no comerciales y de bandera colombiana. Fuente: REMAC 4, artículo 4.2.5.2.2, según la
   Resolución DIMAR 0733 del 26 de junio de 2025 (leída el 30 de diciembre de 2026; la 1071 de 2026 solo le agregó Jet Car y Jet Board).
   Los nombres de las aguas (hasta 6 y 25 millas) salen de la Resolución DIMAR 220 de 2012. No agregar aquí nada que no esté en la norma. */
const INV = (() => {
  const FUENTE = 'https://www.dimar.mil.co/sites/default/files/normatividad/PDFA-Resolucion-733-de-26-junio-2025.pdf';
  const ZONAS = { P: ['Bahías y aguas tranquilas', 'Aguas protegidas'], N: ['Cerca de la costa, hasta 6 millas', 'Aguas no protegidas'], C: ['Hasta 25 millas de la costa', 'Navegación costanera'], A: ['Más de 25 millas', 'Navegación de altura'] };
  /* [clave, nombre, en qué aguas lo piden, nota (una, o { zona: nota }), cantidad que piden { zona: n }, c = depende del bote (no cuenta como faltante)] */
  const LISTA = [
    ['Seguridad', [
      ['chaleco', 'Chalecos salvavidas', 'PNCA', 'Uno por persona a bordo, con tallas para niños. Marcados con nombre y matrícula, y con cinta reflectiva.'],
      ['aro', 'Aros salvavidas', 'NCA', { N: 'Con driza de 27,5 metros.', C: 'Con driza de 27,5 metros.', A: 'Con driza de 27,5 metros. Uno, con luz automática.' }, { N: 1, C: 2, A: 2 }],
      ['extintor', 'Extintor multipropósito de 10 libras', 'PNCA', { P: 'También sirven dos de 5 libras.', N: 'También sirven dos de 5 libras.' }, { P: 1, N: 1, C: 3, A: 3 }],
      ['botiquin', 'Botiquín', 'PNCA', ''], ['pito', 'Silbato o pito', 'PNCA', ''], ['linterna', 'Linterna', 'PNCA', ''], ['espejo', 'Espejo de señales o heliógrafo', 'PNCA', ''],
      ['reflector', 'Reflector de mano', 'NCA', ''], ['bengala', 'Bengalas de socorro', 'CA', { A: 'Al menos 2 con paracaídas.' }, { C: 4, A: 8 }], ['epirb', 'Radiobaliza EPIRB', 'CA', ''],
      ['achicador', 'Achicador', 'P', ''], ['bomba', 'Bomba de achique', 'NCA', ''], ['balsa', 'Balsa salvavidas', 'CA', 'Para todas las personas autorizadas. Si el tamaño lo permite, puede ser un bote auxiliar.'],
      ['fondeo', 'Ancla con cadena o cabo', 'PNC', 'El peso depende de la eslora.'], ['energia', 'Batería de emergencia', 'NCA', 'Para los equipos de navegación y el radio.'], ['llaves', 'Juego de herramientas', 'NC', ''],
      ['remo', 'Remos', 'PN', 'Si el bote mide menos de 7 metros y sirven.', { P: 2, N: 2 }, 1], ['bichero', 'Bichero', 'PN', 'Si el bote mide menos de 7 metros y sirve.', 0, 1]]],
    ['Navegación y radio', [
      ['compas', 'Compás magnético', 'PNCA', ''], ['luces', 'Luces de navegación', 'PNCA', ''], ['vhfp', 'Radio VHF portátil', 'P', ''], ['vhf', 'Radio VHF base con llamada digital y GPS', 'NCA', ''], ['gps', 'GPS', 'NCA', ''], ['sonda', 'Ecosonda', 'NCA', ''],
      ['radar', 'Radar de 9 GHz', 'CA', ''], ['ais', 'AIS clase B', 'CA', ''], ['satelital', 'Seguimiento satelital', 'A', ''], ['hf', 'Radio HF o teléfono satelital', 'CA', ''], ['cartas', 'Cartas de navegación', 'CA', 'Las de la zona donde navegas.'], ['puntas', 'Compás de puntas', 'CA', ''], ['reglas', 'Reglas paralelas', 'CA', ''], ['binoculares', 'Binoculares', 'CA', '']]],
    ['Identificación y basura', [
      ['bandera', 'Bandera de Colombia', 'PNCA', ''], ['marcas', 'Nombre y matrícula pintados', 'PNCA', 'El nombre, con letras de 14 centímetros o más.'], ['nic', 'Número del casco (NIC)', 'PNCA', ''], ['basura', 'Recipiente para basura', 'PNCA', ''], ['aguas', 'Tanque de aguas sucias', 'N', 'Si el bote tiene baño.', 0, 1]]]
  ];
  const de = z => LISTA.map(([t, l]) => [t, l.filter(x => x[2].includes(z))]).filter(x => x[1].length);
  const pide = (x, z) => (x[4] && x[4][z]) || 1;
  /* lo que falta de la lista oficial */
  const faltan = v => v && v.zona ? de(v.zona).flatMap(x => x[1]).filter(x => !x[5] && !((v.items[x[0]] || 0) >= pide(x, v.zona))).length : 0;
  const resumen = v => !v || !v.act ? 'Lo que pide la DIMAR y lo que tú quieras' : v.zona && faltan(v) ? (faltan(v) === 1 ? 'Falta 1 cosa de la lista oficial' : `Faltan ${faltan(v)} cosas de la lista oficial`) : 'Al día';

  /* borrador: lo que se va marcando y todavía no se guarda */
  let B = null;
  const borrador = (ref, v) => { if (!B || B.ref !== ref) B = { ref, zona: (v && v.zona) || '', items: { ...((v && v.items) || {}) }, extras: ((v && v.extras) || []).map(x => ({ ...x })), c: false }; return B; };
  const soltar = () => { B = null; };
  const fila = (id, n, nota, q, min, ex) => `<div class="row" data-r="${esc(id)}" style="gap:4px 12px;padding:10px 0;border-bottom:1px solid var(--li);align-items:center;flex-wrap:wrap"><button type="button" role="checkbox" aria-checked="${q > 0}" aria-label="${esc(n)}" data-ck style="flex:none;width:44px;height:44px;border-radius:8px;border:2px solid ${q > 0 ? 'var(--lime)' : '#8a979d'};background:${q > 0 ? 'var(--limeF)' : 'transparent'};color:#10303d;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0">${q > 0 ? ic('ok', '#10303d', 24) : ''}</button>
<span style="flex:1;min-width:0"><strong style="display:block;font-size:17px;line-height:1.25;overflow-wrap:anywhere" ${ex ? 'translate="no"' : ''}>${esc(n)}</strong>${min > 1 ? `<span style="font-size:15px;color:${q >= min ? 'var(--muted)' : 'var(--gold)'}">Piden ${min}.</span>` : ''}</span>
${q > 0 ? `<span class="row" style="gap:0;flex:none"><button type="button" class="ib" data-d="-1" aria-label="Uno menos" style="background:var(--ink2)">−</button><input type="number" inputmode="numeric" min="0" max="9999" value="${q}" data-q aria-label="Cantidad" style="width:46px;height:44px;text-align:center;background:transparent;border:none;font-size:18px;font-weight:700;padding:0;-moz-appearance:textfield;appearance:textfield"><button type="button" class="ib" data-d="1" aria-label="Uno más" style="background:var(--ink2)">+</button></span>` : ex ? `<button type="button" class="ib" data-del aria-label="Quitar" style="background:var(--ink2)">${ic('trash', 'var(--coral)', 18)}</button>` : ''}${nota ? `<span class="mut" style="flex:0 0 100%;box-sizing:border-box;padding-left:56px;font-size:15px;line-height:1.35">${nota}</span>` : ''}</div>`;
  const zonas = z => Object.keys(ZONAS).map(k => `<button type="button" class="cd lnk" data-z="${k}" aria-pressed="${z === k}" style="width:100%;margin-top:8px;align-items:center;font:inherit;color:var(--sand);text-align:left;cursor:pointer;min-height:60px;border:2px solid ${z === k ? 'var(--aqua)' : 'transparent'}"><span style="flex:1"><strong style="display:block">${ZONAS[k][0]}</strong><span class="mut" style="font-size:16px">${ZONAS[k][1]}</span></span></button>`).join('');

  function pantalla(b, v) {
    const d = borrador(b.ref, v), jet = /jet/i.test(b.tipo || ''), f = faltan(d);
    const oficial = d.zona ? `<div class="cd row" style="gap:12px;margin-top:4px;background:var(--sea)">${ic('shield', f ? 'var(--gold)' : 'var(--lime)', 28)}<span style="flex:1"><strong style="display:block">${f ? (f === 1 ? 'Falta 1 cosa de la lista oficial' : `Faltan ${f} cosas de la lista oficial`) : 'Tienes todo lo de la lista oficial'}</strong><span style="font-size:16px">${ZONAS[d.zona][0]}</span></span><button type="button" class="btn sec" id="ivZ" style="flex:none;min-height:44px;padding:0 14px">Cambiar</button></div>
${de(d.zona).map(([t, l]) => `<h2 class="gru">${t}</h2>${l.map(x => fila(x[0], x[1], typeof x[3] === 'string' ? x[3] : x[3][d.zona] || '', d.items[x[0]] || 0, pide(x, d.zona))).join('')}`).join('')}`
      : `<h2 class="gru" style="margin-top:4px">¿Para qué aguas está registrado el bote?</h2><p class="mut" style="margin:6px 0 4px;line-height:1.45">La DIMAR pide cosas distintas según por dónde navega.</p>${zonas('')}`;
    return `${oficial}<h2 class="gru">Lo demás del bote</h2>${d.extras.map(x => fila(x.id, x.n, '', x.q, 0, 1)).join('')}
<form id="ivA" class="row" style="gap:8px;margin-top:12px"><input class="in" name="n" maxlength="50" autocomplete="off" placeholder="Ej. Vasos, toallas, nevera" aria-label="Agregar algo del bote" style="flex:1;min-width:0;margin:0"><button class="btn sec" style="flex:none;padding:0 16px">Agregar</button></form>
${d.zona ? `<p class="mut" style="font-size:15px;line-height:1.5;margin:20px 0 0"><span>Esta lista es para botes de recreo con bandera de Colombia y sin fines comerciales. Si haces paseos pagos o charter te piden otra: confírmala en tu Capitanía de Puerto.</span>${jet ? ' <span>La norma no trae una lista aparte para jet ski: confirma también cuáles te aplican.</span>' : ''} <a href="${FUENTE}" target="_blank" rel="noopener">Ver la norma (Resolución DIMAR 0733 de 2025)</a></p>` : ''}
${v && v.act ? `<p class="mut" style="font-size:15px;margin:12px 0 0"><span>Última revisión:</span> <span translate="no">${esc(v.act.slice(0, 10).split('-').reverse().join('/'))} · ${esc(v.por)}</span></p>` : ''}
<div id="ivG" ${d.c ? '' : 'hidden'} style="position:sticky;bottom:calc(84px + env(safe-area-inset-bottom));padding:12px 76px 12px 0;z-index:3"><button type="button" class="btn aq w" style="box-shadow:0 6px 24px #000a">Guardar inventario</button></div>`;
  }
  /* pinta: vuelve a dibujar · guarda(cambios): lo manda y devuelve una promesa */
  function montar(c, b, v, pinta, guarda) {
    const d = borrador(b.ref, v), cambio = () => { d.c = true; pinta(); };
    c.querySelectorAll('[data-z]').forEach(x => x.onclick = () => { d.zona = x.dataset.z; cambio(); });
    const z = c.querySelector('#ivZ'); if (z) z.onclick = () => modal(`<h2 class="t" style="font-size:22px">¿Para qué aguas está registrado el bote?</h2>${zonas(d.zona)}<button type="button" class="btn sec w" data-close style="margin-top:14px">Cerrar</button>`, m => m.querySelectorAll('[data-z]').forEach(x => x.onclick = () => { d.zona = x.dataset.z; m.remove(); cambio(); }));
    c.querySelectorAll('[data-r]').forEach(r => {
      const id = r.dataset.r, x = d.extras.find(e => e.id === id), pon = n => { n = Math.max(0, Math.min(9999, Math.round(+n) || 0)); if (x) x.q = n; else d.items[id] = n; cambio(); }, q = () => (x ? x.q : d.items[id]) || 0;
      r.querySelector('[data-ck]').onclick = () => pon(q() ? 0 : 1); r.querySelectorAll('[data-d]').forEach(y => y.onclick = () => pon(q() + +y.dataset.d)); const i = r.querySelector('[data-q]'); if (i) { i.onfocus = () => i.select(); i.onchange = () => pon(i.value); }
      const del = r.querySelector('[data-del]'); if (del) del.onclick = () => { x.x = 1; d.fuera = [...(d.fuera || []), x]; d.extras = d.extras.filter(e => e !== x); cambio(); };
    });
    c.querySelector('#ivA').onsubmit = e => { e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return; const ya = d.extras.find(x => x.n.toLowerCase() === n.toLowerCase()); if (ya) ya.q++; else d.extras.push({ id: 'x' + [...crypto.getRandomValues(new Uint8Array(5))].map(y => y.toString(16).padStart(2, '0')).join(''), n, q: 1 }); cambio(); const i = document.querySelector('#ivA input'); if (i) i.focus(); };
    const g = c.querySelector('#ivG button'); g.onclick = () => {
      const a = v || {}, o = { items: {}, extras: [], nombres: {} }; LISTA.forEach(l => l[1].forEach(x => { const n = d.items[x[0]] || 0; if (n !== ((a.items || {})[x[0]] || 0)) { o.items[x[0]] = n; o.nombres[x[0]] = x[1]; } }));
      d.extras.forEach(x => { const y = (a.extras || []).find(e => e.id === x.id); if (!y || y.q !== x.q) o.extras.push({ id: x.id, n: x.n, q: x.q }); }); (d.fuera || []).forEach(x => { if ((a.extras || []).some(e => e.id === x.id)) o.extras.push({ id: x.id, n: x.n, x: 1 }); }); if (d.zona !== a.zona) o.zona = d.zona;
      g.disabled = true; g.textContent = 'Guardando…'; guarda(o).then(() => { B = null; pinta(); }, () => { g.disabled = false; g.textContent = 'Guardar inventario'; });
    };
  }
  return { pantalla, montar, resumen, faltan, soltar, LISTA };
})();
