/* Water App · Señales: boyas y balizas, frases para el radio y alfabeto. Funciona sin internet (va en la caché de la app).
   Fuentes: Manual de Ayudas a la Navegación para Colombia (DIMAR): laterales de la Región B; IALA R1001 (formas, topes y ritmos);
   Resolución 434 de 2018 de la DIMAR (canal 16, MAYDAY, PAN-PAN, SECURITÉ); MCA del Reino Unido (orden del mensaje de socorro).
   Banderas: Código Internacional de Señales (NGA Pub. 102). Marcas de día: RIPA, Reglas 24 a 30. Inglés: frases normalizadas de la OMI (SMCP).
   Es seguridad: no cambiar un color, un lado ni un ritmo sin volver a la fuente. */
const SENALES = (() => {
  const N = '#1d1d1d', Y = '#ffc91f', R = '#e0322d', V = '#17914a', W = '#ffffff', AZ = '#1f6fd0';
  let nid = 0;

  /* ---------- dibujos ---------- */
  const cono = (y, c, abajo) => `<path d="${abajo ? `M29 ${y}h22L40 ${y + 14}z` : `M29 ${y + 14}h22L40 ${y}z`}" fill="${c}"/>`;
  const bola = (y, c) => `<circle cx="40" cy="${y}" r="7" fill="${c}"/>`;
  const TOPE = {
    lata: c => `<rect x="31" y="20" width="18" height="16" fill="${c}"/>`, cono: c => cono(21, c),
    n: () => cono(4, N) + cono(21, N), s: () => cono(4, N, 1) + cono(21, N, 1), e: () => cono(4, N) + cono(22, N, 1), o: () => cono(5, N, 1) + cono(21, N),
    dos: () => bola(12, N) + bola(28, N), bola: () => bola(27, R), equis: () => `<path d="M31 18l18 18M49 18L31 36" stroke="${Y}" stroke-width="6"/>`, cruz: () => `<path d="M40 16v22M29 27h22" stroke="${Y}" stroke-width="6"/>`
  };
  const CUERPO = { pilar: 'M34 46h12l5 48h13l4 22H12l4-22h13z', lata: 'M20 58h40v58H20z', cono: 'M40 44L64 116H16z' };
  /* franjas: [color, desde, hasta] de 0 a 1; verticales si vert */
  const boya = (forma, franjas, tope, vert) => {
    const id = 'sb' + (++nid), a = forma === 'lata' ? 58 : 44, h = 116 - a;
    return `<clipPath id="${id}"><path d="${CUERPO[forma]}"/></clipPath><path d="M40 ${a + 4}V16" stroke="#4a4a4a" stroke-width="3"/>${tope}<g clip-path="url(#${id})">${franjas.map(f => vert ? `<rect x="${12 + f[1] * 56}" y="${a}" width="${(f[2] - f[1]) * 56 + .3}" height="${h}" fill="${f[0]}"/>` : `<rect x="8" y="${a + f[1] * h}" width="64" height="${(f[2] - f[1]) * h + .3}" fill="${f[0]}"/>`).join('')}</g><path d="${CUERPO[forma]}" fill="none" stroke="#10303d" stroke-width="1.5"/>`;
  };
  const rayas = (n, a, b) => Array.from({ length: n }, (_, i) => [i % 2 ? b : a, i / n, (i + 1) / n]);
  const B = {
    verde: () => boya('lata', [[V, 0, 1]], TOPE.lata(V)), roja: () => boya('cono', [[R, 0, 1]], TOPE.cono(R)),
    n: () => boya('pilar', [[N, 0, .5], [Y, .5, 1]], TOPE.n()), s: () => boya('pilar', [[Y, 0, .5], [N, .5, 1]], TOPE.s()),
    e: () => boya('pilar', [[N, 0, .34], [Y, .34, .67], [N, .67, 1]], TOPE.e()), o: () => boya('pilar', [[Y, 0, .34], [N, .34, .67], [Y, .67, 1]], TOPE.o()),
    peligro: () => boya('pilar', [[N, 0, .34], [R, .34, .67], [N, .67, 1]], TOPE.dos()), segura: () => boya('pilar', rayas(5, R, W), TOPE.bola(), 1),
    especial: () => boya('pilar', [[Y, 0, 1]], TOPE.equis()), naufragio: () => boya('pilar', rayas(6, AZ, Y), TOPE.cruz(), 1),
    der: () => boya('lata', [[V, 0, .34], [R, .34, .67], [V, .67, 1]], TOPE.lata(V)), izq: () => boya('cono', [[R, 0, .4], [V, .4, .72], [R, .72, 1]], TOPE.cono(R))
  };
  const lam = (k, t) => `<svg viewBox="0 0 80 124" role="img" aria-label="${t}" style="width:78px;flex-shrink:0;background:#d5ecf4;border-radius:12px"><rect y="108" width="80" height="16" fill="#22b5e3"/>${B[k]()}<path d="M0 112q10-6 20 0t20 0 20 0 20 0v12H0z" fill="#22b5e3"/></svg>`;
  const mini = (k, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${w * 1.55}" viewBox="0 0 80 124">${B[k]()}</svg>`;

  /* lo que ve quien va al timón */
  const escena = entra => {
    const [iz, de] = entra ? ['verde', 'roja'] : ['roja', 'verde'];
    return `<svg viewBox="0 0 340 214" role="img" aria-label="${entra ? 'Entrando al puerto: boya verde a la izquierda y roja a la derecha' : 'Saliendo al mar: boya roja a la izquierda y verde a la derecha'}" style="display:block;width:100%;border-radius:16px;background:#d5ecf4">
${entra ? '<path d="M96 74h148v-14h-12V44h-20v10h-14V30h-22v24h-16V40h-22v20H96z" fill="#5d7f8d"/><path d="M112 74V38l30-8M112 38H98" stroke="#5d7f8d" stroke-width="4" fill="none"/>' : '<circle cx="170" cy="74" r="24" fill="#f5c451"/>'}
<path d="M0 74h340v140H0z" fill="#22b5e3"/><path d="M152 74h36l84 140H68z" fill="#fff" opacity=".2"/>
${mini(iz, 112, 46, 28)}${mini(de, 200, 46, 28)}${mini(iz, 30, 60, 66)}${mini(de, 244, 60, 66)}
<path d="M170 138c26 18 40 44 46 76h-92c6-32 20-58 46-76z" fill="#bde682" stroke="#10303d" stroke-width="2"/><path d="M170 150v52" stroke="#10303d" stroke-width="2" stroke-dasharray="4 5"/></svg>`;
  };
  const rosa = () => `<svg viewBox="0 0 340 330" role="img" aria-label="Las cuatro boyas alrededor del peligro: norte arriba, este a la derecha, sur abajo y oeste a la izquierda" style="display:block;width:100%;border-radius:16px;background:#8fd6ec">
<circle cx="170" cy="165" r="50" fill="#f5797c" opacity=".35"/><path d="M136 184l16-30 14 12 12-24 26 42z" fill="#4b4b4b"/>
${mini('n', 139, 8, 62)}${mini('s', 139, 224, 62)}${mini('o', 38, 117, 62)}${mini('e', 240, 117, 62)}
<g font-family="Barlow" font-weight="800" font-size="19" fill="#10303d" text-anchor="middle"><text x="224" y="62">Norte</text><text x="222" y="290">Sur</text><text x="69" y="236">Oeste</text><text x="271" y="236">Este</text></g></svg>`;

  /* ---------- luz de noche con su ritmo real: destellos [inicio, duración, color] en segundos ---------- */
  const seg = (n, t0 = 0) => Array.from({ length: n }, (_, i) => [t0 + i, .4]);
  const RIT = { fl3: [3, [[0, .6]]], q: [1, [[0, .4]]], q3: [10, seg(3)], q6: [15, [...seg(6), [6.4, 2.2]]], q9: [15, seg(9)], dos: [6, [[0, .6], [1.6, .6]]], larga: [10, [[0, 2.5]]], uno: [4, [[0, .7]]], alt: [3, [[0, 1, '#4d9bff'], [1.5, 1, '#ffd23d']]], mix: [9, [[0, .5], [1.2, .5], [4.4, .5]]] };
  const estilo = () => `<style>${Object.entries(RIT).map(([k, [T, ds]]) => { const p = s => +(s / T * 100).toFixed(2) + '%';
    return `@keyframes sr-${k}{0%{opacity:.08}${ds.map(([a, d, c]) => `${p(a)},${p(a + d - .01)}{opacity:1${c ? ';background:' + c : ''}}${p(a + d)}{opacity:.08${c ? ';background:' + c : ''}}`).join('')}100%{opacity:.08}}.sr-${k}{animation:sr-${k} ${T}s step-end infinite}`; }).join('')}
.slz{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:13px;line-height:1.35;color:var(--muted)}.slz b{width:26px;height:26px;border-radius:50%;background:#0d1c24;display:flex;align-items:center;justify-content:center;flex-shrink:0}.slz i{width:12px;height:12px;border-radius:50%}
@media (prefers-reduced-motion:reduce){.slz i{animation:none!important}}
.fr{background:#fff;color:#2e2e2e;border-radius:18px;padding:16px;font-size:19px;line-height:1.4;font-weight:600}.fr p{margin:0 0 9px}.fr p:last-child{margin:0}.fr mark{background:#d9f2ae;color:#24400c;border-radius:6px;padding:1px 6px}.fr .hr{display:block;font-size:13px;font-weight:500;color:#5b5b5b}
.btn[hidden]{display:none}.abc{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.abc div{background:var(--card);border-radius:14px;padding:10px 6px;text-align:center}.abc b{display:block;font-size:24px;line-height:1.1;color:var(--lime)}.abc span{font-size:15px;font-weight:600}</style>`;
  const luz = (r, c, t) => `<span class="slz"><b aria-hidden="true"><i class="sr-${r}" style="background:${c}"></i></b><span>${t}</span></span>`;
  const h2 = t => `<h2 style="font-size:20px;line-height:1.25;margin:26px 0 6px">${t}</h2>`;
  const p = t => `<p style="margin:0 0 12px;line-height:1.45">${t}</p>`;
  const fila = (k, t, d, l) => `<div class="cd" style="display:flex;padding:12px;gap:14px;align-items:center">${lam(k, t)}<span style="flex:1;font-size:15px;line-height:1.4"><strong style="display:block;font-size:17px">${t}</strong><span>${d}</span>${l}</span></div>`;
  const lista = x => `<div class="list" style="gap:8px">${x.join('')}</div>`;
  const pie = t => `<p class="mut" style="font-size:12px;line-height:1.45;margin:22px 0 0">${t}</p>`;

  /* ---------- boyas ---------- */
  let entra = true;
  const canal = () => `<div class="row" role="tablist" style="background:var(--card);border-radius:999px;padding:4px;gap:0;margin-bottom:10px">${[[1, 'Entrando al puerto'], [0, 'Saliendo al mar']].map(x => `<button role="tab" aria-selected="${!!x[0] === entra}" class="ch ${!!x[0] === entra ? 'on' : ''}" data-ent="${x[0]}" style="flex:1;justify-content:center;border:none">${x[1]}</button>`).join('')}</div>${escena(entra)}
<p style="margin:12px 0 0;font-size:18px;line-height:1.4;font-weight:700">${entra ? 'Roja a tu derecha, verde a tu izquierda.' : 'Roja a tu izquierda, verde a tu derecha.'}</p>`;
  const boyas = () => `<div id="canal">${canal()}</div>
<p class="mut" style="margin:6px 0 14px;font-size:14px;line-height:1.45">Así es en Colombia (Región B). En Europa y otras regiones los colores van al revés.</p>
${lista([
    fila('roja', 'Roja', 'Con forma o tope de cono. Entrando, déjala a tu derecha.', luz('fl3', '#ff4a3d', 'De noche: luz roja')),
    fila('verde', 'Verde', 'Con forma o tope de cilindro. Entrando, déjala a tu izquierda.', luz('fl3', '#3ddc6b', 'De noche: luz verde'))])}
<details class="det"><summary>Si el canal se divide en dos</summary>${lista([
    fila('der', 'Verde con franja roja', 'El canal principal sigue a la derecha. Entrando, trátala como verde.', luz('mix', '#3ddc6b', 'De noche: verde, 2 destellos y luego 1')),
    fila('izq', 'Roja con franja verde', 'El canal principal sigue a la izquierda. Entrando, trátala como roja.', luz('mix', '#ff4a3d', 'De noche: roja, 2 destellos y luego 1'))])}</details>
${h2('Negra y amarilla: hay un peligro cerca')}${p('Pasa por el lado que dice su nombre. Mira la brújula para saber cuál es.')}${rosa()}
<p class="mut" style="margin:10px 0 12px;font-size:14px;line-height:1.45">Truco: las puntas de los conos señalan dónde va lo negro.</p>
${lista([
    fila('n', 'Norte', 'Pasa al norte de la boya. Conos hacia arriba.', luz('q', '#fff', 'Blanca, destellos seguidos')),
    fila('e', 'Este', 'Pasa al este de la boya. Conos base con base.', luz('q3', '#fff', 'Blanca, 3 destellos')),
    fila('s', 'Sur', 'Pasa al sur de la boya. Conos hacia abajo.', luz('q6', '#fff', 'Blanca, 6 destellos y uno largo')),
    fila('o', 'Oeste', 'Pasa al oeste de la boya. Conos punta con punta.', luz('q9', '#fff', 'Blanca, 9 destellos'))])}
${h2('Las otras que puedes ver')}${lista([
    fila('peligro', 'Peligro aislado', 'El peligro está justo debajo. No te acerques: hay agua navegable alrededor.', luz('dos', '#fff', 'Blanca, de a 2 destellos')),
    fila('segura', 'Aguas seguras', 'Hay agua navegable a su alrededor. Suele marcar el centro o la entrada del canal.', luz('larga', '#fff', 'Blanca, por ejemplo 1 larga cada 10 segundos')),
    fila('especial', 'Zona especial', 'Marca algo especial: tuberías, cables, cultivos o zonas de recreo. Busca en la carta qué es.', luz('uno', '#ffd23d', 'De noche: luz amarilla')),
    fila('naufragio', 'Naufragio reciente', 'Hay un barco hundido hace poco. Aléjate.', luz('alt', '#4d9bff', 'Azul y amarilla, una y otra'))])}
<div class="alert" style="margin-top:16px"><span style="font-size:15px;line-height:1.45"><strong>No te fíes solo de la boya.</strong> Puede estar apagada, corrida o faltar. Confirma con la carta y la profundidad.</span></div>
${pie('Fuentes: Manual de Ayudas a la Navegación para Colombia, de la DIMAR, y sistema de boyas de la IALA. No reemplaza la carta náutica.')}`;

  /* ---------- radio ---------- */
  const TIPOS = [['mayday', 'Socorro'], ['pan', 'Urgencia'], ['sec', 'Aviso'], ['llamar', 'Llamar']];
  let tipo = 'mayday', enIngles = false;   // enIngles: el mensaje se lee en inglés aunque la app esté en español
  const falta = t => `<mark>${t}</mark>`;
  const bote = n => { const b = BOTES.elegido(), x = b && b.nombre ? `<span translate="no">${esc(b.nombre)}</span>` : falta('nombre del bote'); return Array(n).fill(x).join(', '); };
  const pos = () => S.pos && S.pos.lat != null && Date.now() - (S.posT || 0) < 600e3
    ? `<span translate="no">${coordTxt(S.pos).split(' · ').map(x => `<span style="white-space:nowrap">${x}</span>`).join(' · ')}</span><span class="hr"><span>Tomada a las</span> <span translate="no">${new Date(S.posT).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}</span></span>` : falta('lee tu GPS, o di qué tan lejos estás de un lugar conocido');
  const linea = (...x) => `<p>${x.join(' ')}</p>`, s = t => `<span>${t}</span>`, no = t => `<span translate="no">${t}</span>`;
  const mipos = () => linea(s('Mi posición es'), `<span data-pos>${pos()}</span>`);
  const FR = {
    mayday: { c: 'var(--red)', cuando: 'Peligro grave ya mismo: se hunde el bote, hay fuego o una vida corre peligro.', extra: 'Se pronuncia "medé". Si tu radio tiene botón rojo de socorro (DISTRESS), oprímelo primero.', f: () => linea(no('MAYDAY, MAYDAY, MAYDAY')) + linea(s('Aquí'), bote(3)) + mipos() + linea(s('Tenemos'), falta('qué pasa: entra agua, fuego, persona al agua')) + linea(s('Necesitamos ayuda inmediata')) + linea(s('Personas a bordo:'), falta('cuántas')) + linea(s('Cambio')) },
    pan: { c: 'var(--gold)', cuando: 'Es urgente, pero nadie corre peligro inmediato. Por ejemplo, se dañó el motor y no puedes navegar.', f: () => linea(no('PAN-PAN, PAN-PAN, PAN-PAN')) + linea(s('A todas las estaciones')) + linea(s('Aquí'), bote(3)) + mipos() + linea(s('Tenemos'), falta('qué pasa: motor dañado, sin combustible')) + linea(s('Necesitamos'), falta('qué ayuda: remolque, combustible')) + linea(s('Personas a bordo:'), falta('cuántas')) + linea(s('Cambio')) },
    sec: { c: 'var(--aqua)', cuando: 'Para avisar a los demás de algo que afecta la navegación: un tronco flotando, una boya apagada o mal tiempo.', f: () => linea(no('SECURITÉ, SECURITÉ, SECURITÉ')) + linea(s('A todas las estaciones')) + linea(s('Aquí'), bote(3)) + linea(s('Aviso:'), falta('qué viste')) + linea(s('Está en'), falta('dónde')) + linea(s('Terminado')) },
    llamar: { c: 'var(--lime)', cuando: 'Para hablar con otro bote, una marina o una estación de control.', extra: 'Cuando te contesten, acuerden otro canal y sigan hablando allá.', f: () => linea(falta('a quién llamas'), falta('repite el nombre')) + linea(s('Aquí'), bote(2)) + linea(s('¿Me recibe?')) + linea(s('Cambio')) }
  };
  const nx = t => `<p translate="no">${t}</p>`;
  const fix = t => `<mark>${t}</mark>`;
  const boteEn = () => { const b = BOTES.elegido(); return Array(3).fill(b && b.nombre ? esc(b.nombre) : fix('boat name')).join(', '); };
  const posEn = () => `<p translate="no">My position is <span data-pos>${pos()}</span></p>`;
  const FRE = {
    mayday: () => nx('MAYDAY, MAYDAY, MAYDAY') + nx('This is ' + boteEn()) + posEn() + nx(fix('We are sinking') + ' ' + fix('We are on fire') + ' ' + fix('Person overboard')) + nx('We require immediate assistance') + nx(fix('number') + ' persons on board') + nx('Over'),
    pan: () => nx('PAN-PAN, PAN-PAN, PAN-PAN') + nx('All stations, all stations, all stations') + nx('This is ' + boteEn()) + posEn() + nx(fix('We have problems with our engine') + ' ' + fix('We have no fuel')) + nx('We require ' + fix('a tow')) + nx(fix('number') + ' persons on board') + nx('Over')
  };
  const hayEn = () => window.WA_LANG !== 'en' && !!FRE[tipo];
  const frase = () => { const x = FR[tipo], en = hayEn() && enIngles;
    return `<p style="margin:0 0 12px;line-height:1.45;font-size:16px;border-left:5px solid ${x.c};padding-left:12px">${x.cuando}</p>${hayEn() ? `<div class="row" role="tablist" style="background:var(--card);border-radius:999px;padding:4px;gap:0;margin-bottom:10px">${[[0, 'Español'], [1, 'English']].map(y => `<button role="tab" translate="no" aria-selected="${!!y[0] === en}" class="ch ${!!y[0] === en ? 'on' : ''}" data-idi="${y[0]}" style="flex:1;justify-content:center;border:none">${y[1]}</button>`).join('')}</div>` : ''}<div class="fr">${en ? FRE[tipo]() : x.f()}</div>
${tipo === 'mayday' || tipo === 'pan' ? `<button class="btn sec" id="snPos" style="margin-top:10px;width:100%" ${S.pos && Date.now() - (S.posT || 0) < 600e3 ? 'hidden' : ''}>${ic('pin')}<span>Poner mi ubicación</span></button>` : ''}
${x.extra ? `<p style="margin:12px 0 0;line-height:1.45">${x.extra}</p>` : ''}
${tipo === 'mayday' ? `<a class="btn w" href="tel:146" style="margin-top:12px;background:var(--red);color:#fff;min-height:52px">${ic('phone', '#fff')}<span>Con señal, llama también al 146</span></a>` : ''}`; };
  const chips = () => TIPOS.map(x => `<button class="ch ${x[0] === tipo ? 'on' : ''}" role="tab" aria-selected="${x[0] === tipo}" data-tipo="${x[0]}" style="padding:0;justify-content:center">${x[1]}</button>`).join('');
  const radio = () => `<div id="snTipos" role="tablist" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:14px">${chips()}</div><div id="snFrase">${frase()}</div>
${h2('Cómo hablar')}<ol style="margin:0;padding-left:22px;line-height:1.7"><li>Pon el canal 16.</li><li>Mantén oprimido el botón y habla claro y despacio.</li><li>Suelta el botón para escuchar.</li><li>Di los números uno por uno: 150 es "uno, cinco, cero".</li></ol>
${h2('Palabras del radio')}<div class="cd" style="padding:6px 14px">${[['Cambio', 'Terminé de hablar, te escucho'], ['Recibido', 'Te oí y te entendí'], ['Repita', 'No te entendí, dilo otra vez'], ['Terminado', 'Fin de la conversación']].map(x => `<div class="row" style="padding:8px 0;gap:12px"><strong style="width:92px;flex-shrink:0">${x[0]}</strong><span class="mut">${x[1]}</span></div>`).join('')}</div>
<p style="margin:14px 0 0;line-height:1.45"><strong>¿Oyes un MAYDAY?</strong> <span>No hables encima: escucha y anota. Si nadie contesta, di «MAYDAY RELÉ» y repite el mensaje para que llegue la ayuda.</span></p>
<p style="margin:10px 0 0;line-height:1.45">El canal 16 es solo para emergencias y para hacer contacto: máximo un minuto. Las señales falsas están prohibidas.</p>
<a class="cd lnk" href="#/senales/ingles" style="margin-top:14px;align-items:center"><strong>Frases en inglés para barcos grandes</strong></a>
<a class="cd lnk" href="#/senales/alfabeto" style="margin-top:8px;align-items:center"><strong>Deletrea el nombre de tu bote</strong></a>
${pie('Fuentes: Resolución 434 de 2018 de la DIMAR y guía de radio para botes pequeños de la autoridad marítima del Reino Unido.')}`;

  /* ---------- alfabeto ---------- */
  const ABC = 'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
  const NUM = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
  const deletrea = t => { const x = t.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().trim();
    return x ? x.split(/\s+/).map(w => `<p>${[...w].map(l => /\d/.test(l) ? s(NUM[l]) : no(ABC[l.charCodeAt(0) - 65])).join(' · ')}</p>`).join('') : `<p class="hr" style="margin:0">Escribe un nombre y te decimos cómo deletrearlo.</p>`; };
  let escrito = null;   // lo que ya escribió no se pierde si la pantalla se repinta
  const alfabeto = () => { const b = BOTES.elegido(), n = escrito != null ? escrito : (b && b.nombre) || '';
    return `<label class="f">Nombre de tu bote<input class="in" id="snNom" maxlength="30" autocomplete="off" value="${esc(n)}" placeholder="Escribe el nombre"></label><div class="fr" id="snDel" style="margin-top:10px" aria-live="polite">${deletrea(n)}</div>
${h2('De la A a la Z')}<div class="abc">${ABC.map(w => `<div translate="no"><b>${w[0]}</b><span>${w}</span></div>`).join('')}</div>
<p class="mut" style="margin:12px 0 0;font-size:14px;line-height:1.45">La Ñ no está en el alfabeto internacional: usa la N.</p>`; };

  /* ---------- banderas ---------- */
  const FA = '#1f5fc0', FY = '#ffd21f', FR_ = '#e0322d', FN = '#1d1d1d';
  const q = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  /* cada bandera en un lienzo de 60 x 48, con el asta a la izquierda */
  const PANO = {
    A: q(0, 0, 30, 48, W) + `<path d="M30 0h30L46 24l14 24H30z" fill="${FA}"/>`, B: `<path d="M0 0h60L46 24l14 24H0z" fill="${FR_}"/>`,
    C: q(0, 0, 60, 48, FA) + q(0, 9.6, 60, 28.8, W) + q(0, 19.2, 60, 9.6, FR_), D: q(0, 0, 60, 48, FY) + q(0, 12, 60, 24, FA),
    E: q(0, 0, 60, 24, FA) + q(0, 24, 60, 24, FR_), F: q(0, 0, 60, 48, W) + `<path d="M30 0l30 24-30 24L0 24z" fill="${FR_}"/>`,
    G: [0, 1, 2, 3, 4, 5].map(i => q(i * 10, 0, 10, 48, i % 2 ? FA : FY)).join(''), H: q(0, 0, 30, 48, W) + q(30, 0, 30, 48, FR_),
    I: q(0, 0, 60, 48, FY) + `<circle cx="30" cy="24" r="11" fill="${FN}"/>`, J: q(0, 0, 60, 48, FA) + q(0, 16, 60, 16, W),
    K: q(0, 0, 30, 48, FY) + q(30, 0, 30, 48, FA), L: q(0, 0, 60, 48, FY) + q(30, 0, 30, 24, FN) + q(0, 24, 30, 24, FN),
    M: q(0, 0, 60, 48, FA) + `<path d="M0 0l60 48M60 0L0 48" stroke="#fff" stroke-width="10"/>`, N: q(0, 0, 60, 48, W) + Array.from({ length: 16 }, (_, i) => (i + (i >> 2)) % 2 ? '' : q(i % 4 * 15, (i >> 2) * 12, 15, 12, FA)).join(''),
    O: q(0, 0, 60, 48, FR_) + `<path d="M0 0l60 48H0z" fill="${FY}"/>`, P: q(0, 0, 60, 48, FA) + q(20, 16, 20, 16, W), Q: q(0, 0, 60, 48, FY), R: q(0, 0, 60, 48, FR_) + q(24, 0, 12, 48, FY) + q(0, 18, 60, 12, FY),
    S: q(0, 0, 60, 48, W) + q(20, 16, 20, 16, FA), T: q(0, 0, 20, 48, FR_) + q(20, 0, 20, 48, W) + q(40, 0, 20, 48, FA), U: q(0, 0, 60, 48, W) + q(0, 0, 30, 24, FR_) + q(30, 24, 30, 24, FR_),
    V: q(0, 0, 60, 48, W) + `<path d="M0 0l60 48M60 0L0 48" stroke="${FR_}" stroke-width="10"/>`, W: q(0, 0, 60, 48, FA) + q(12, 10, 36, 28, W) + q(22, 18, 16, 12, FR_), X: q(0, 0, 60, 48, W) + q(24, 0, 12, 48, FA) + q(0, 18, 60, 12, FA),
    Y: q(0, 0, 60, 48, FR_) + [0, 1, 2, 3, 4].map(i => `<path d="M${i * 24 - 12} 0h12L${i * 24 - 48} 48h-12z" fill="${FY}"/>`).join(''), Z: `<path d="M0 0h60L30 24z" fill="${FY}"/><path d="M60 0v48L30 24z" fill="${FA}"/><path d="M0 48h60L30 24z" fill="${FR_}"/><path d="M0 0v48l30-24z" fill="${FN}"/>`
  };
  const bandera = (l, w = 60) => `<svg viewBox="0 0 60 48" width="${w}" height="${w * .8}" role="img" aria-label="Bandera ${l}" style="flex-shrink:0;display:block;overflow:hidden;border-radius:3px">${PANO[l]}</svg>`;
  const BAND = { A: 'Tengo buzos abajo. Pasa lejos y despacio.', B: 'Llevo, cargo o descargo mercancía peligrosa.', C: 'Sí.', D: 'Mantente lejos: maniobro con dificultad.', E: 'Giro a mi derecha.', F: 'Estoy averiado. Comunícate conmigo.', G: 'Necesito un piloto. En pesca: recojo redes.', H: 'Llevo piloto a bordo.', I: 'Giro a mi izquierda.', J: 'Mantente lejos: tengo fuego o una fuga, con carga peligrosa.', K: 'Quiero comunicarme contigo.', L: 'Para tu barco ya.', M: 'Estoy detenido, sin avanzar.', N: 'No.', O: 'Persona al agua.', P: 'En puerto: todos a bordo, vamos a zarpar. En pesca: mis redes se engancharon.', Q: 'Sin enfermos a bordo. Pido permiso de entrada.', R: 'Sola no tiene significado.', S: 'Estoy dando atrás.', T: 'Mantente lejos: pesco en pareja con otro barco.', U: 'Vas hacia un peligro.', V: 'Necesito ayuda.', W: 'Necesito ayuda médica.', X: 'Detén lo que haces y espera mis señales.', Y: 'Mi ancla está garreando.', Z: 'Necesito un remolcador. En pesca: lanzo redes.' };
  const bFila = (ls, t, d) => `<div class="cd" style="display:flex;padding:12px;gap:14px;align-items:center"><span style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">${ls.map(l => bandera(l, 74)).join('')}</span><span style="flex:1;font-size:15px;line-height:1.4"><strong style="display:block;font-size:17px">${t}</strong><span>${d}</span></span></div>`;
  const banderas = () => `${p('Cada bandera es una letra, y sola ya dice algo.')}${lista([
    bFila(['A'], 'Buzos abajo', 'Pasa lejos y despacio. También puedes ver una roja con franja blanca diagonal: quiere decir lo mismo.'),
    bFila(['O'], 'Persona al agua', 'Baja la velocidad, mira bien el agua y ayuda si puedes.'),
    bFila(['V'], 'Necesita ayuda', 'Llámalo por el canal 16 y avisa al 146.'),
    bFila(['W'], 'Necesita ayuda médica', 'Llámalo por el canal 16 y avisa al 146.'),
    bFila(['N', 'C'], 'Socorro', 'La N encima de la C: está en peligro y necesita ayuda inmediata.'),
    bFila(['U'], 'Vas hacia un peligro', 'Frena y revisa tu rumbo y la carta.')])}
${h2('Todas, de la A a la Z')}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${ABC.map(w => `<div class="cd" style="padding:12px">${bandera(w[0], 64)}<strong translate="no" style="display:block;margin-top:8px;font-size:16px">${w[0]} · ${w}</strong><span style="display:block;font-size:14px;line-height:1.35">${BAND[w[0]]}</span></div>`).join('')}</div>
${pie('Fuente: Código Internacional de Señales. Los textos están resumidos en palabras sencillas.')}`;

  /* ---------- marcas de día: figuras negras en lo alto del barco (RIPA) ---------- */
  const FIG = { b: y => `<circle cx="40" cy="${y}" r="8.5" fill="${N}"/>`, r: y => `<path d="M40 ${y - 11}L49 ${y}L40 ${y + 11}L31 ${y}z" fill="${N}"/>`, c: y => `<path d="M31 ${y - 8}h18L40 ${y + 9}z" fill="${N}"/>`, x: y => `<path d="M31 ${y - 17}h18L40 ${y}l9 17H31l9-17z" fill="${N}"/>`, l: y => `<rect x="33" y="${y - 12}" width="14" height="24" fill="${N}"/>` };
  const marca = (f, t) => { const n = f.length, y0 = n === 1 ? 40 : n === 2 ? 28 : 17;
    return `<svg viewBox="0 0 80 124" role="img" aria-label="${t}" style="width:78px;flex-shrink:0;background:#d5ecf4;border-radius:12px"><path d="M40 6v84" stroke="#5d7f8d" stroke-width="2.5"/>${[...f].map((k, i) => FIG[k](y0 + i * 23)).join('')}<path d="M28 86h24v10H28z" fill="#fff" stroke="#10303d"/><path d="M8 96h64l-8 18H16z" fill="#f5797c" stroke="#10303d"/><path d="M0 110q10-6 20 0t20 0 20 0 20 0v14H0z" fill="#22b5e3"/></svg>`; };
  const mFila = (f, t, d, n) => `<div class="cd" style="display:flex;padding:12px;gap:14px;align-items:center">${marca(f, t)}<span style="flex:1;font-size:15px;line-height:1.4"><strong style="display:block;font-size:17px">${t}</strong><span>${d}</span><span class="mut" style="display:block;font-size:13px;margin-top:6px">${n}</span></span></div>`;
  const draga = () => `<svg viewBox="0 0 320 120" role="img" aria-label="Draga: dos bolas en el lado tapado y dos rombos en el lado libre" style="display:block;width:100%;background:#d5ecf4;border-radius:12px"><path d="M0 92h320v28H0z" fill="#22b5e3"/><path d="M78 74h164l-14 28H92z" fill="#f5797c" stroke="#10303d"/><path d="M140 48h40v26h-40z" fill="#fff" stroke="#10303d"/><path d="M104 74V10M216 74V10" stroke="#5d7f8d" stroke-width="3"/><g fill="${N}"><circle cx="104" cy="24" r="10"/><circle cx="104" cy="50" r="10"/><path d="M216 11l11 13-11 13-11-13zM216 38l11 13-11 13-11-13z"/></g><path d="M22 38l32 32M54 38L22 70" stroke="#e0322d" stroke-width="8" stroke-linecap="round"/><path d="M262 56l14 14 26-32" fill="none" stroke="#17914a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const marcas = () => `${p('De día, estas figuras negras colgadas en lo alto dicen qué está haciendo un barco.')}${lista([
    mFila('b', 'Fondeado', 'Está anclado. Pásale por un lado, lejos del cabo del ancla.', 'Una bola'),
    mFila('c', 'Vela con motor', 'Lleva velas, pero también va con motor: cuenta como barco de motor.', 'Un cono con la punta abajo'),
    mFila('x', 'Pescando', 'Tiene redes o líneas en el agua. Apártate de ellas.', 'Dos conos unidos por la punta'),
    mFila('r', 'Remolque largo', 'El remolque mide más de 200 metros. Nunca pases entre los dos.', 'Un rombo'),
    mFila('bb', 'Sin gobierno', 'No puede maniobrar. Apártate tú.', 'Dos bolas'),
    mFila('brb', 'Maniobra limitada', 'Está trabajando y no puede apartarse. Hazlo tú.', 'Bola, rombo y bola'),
    mFila('l', 'Limitado por su calado', 'Es un barco hondo que no puede salirse del canal. No le estorbes.', 'Un cilindro'),
    mFila('bbb', 'Varado', 'Tocó fondo. Cuidado: ahí hay poca agua.', 'Tres bolas')])}
${h2('Si ves una draga')}<div class="cd" style="padding:12px">${draga()}<p style="margin:12px 0 0;font-size:15px;line-height:1.45">Pasa por el lado de los <strong>dos rombos</strong>. En el lado de las <strong>dos bolas</strong> hay un obstáculo.</p></div>
${h2('Qué debes mostrar tú')}<div class="cd" style="padding:6px 14px">${[['Fondeado', 'Una bola adelante. Con menos de 7 metros solo es obligatoria en canales, fondeaderos o por donde pasan otros barcos.'], ['Vela y motor', 'El cono. Con menos de 12 metros no es obligatorio.'], ['Con buzos', 'La bandera A rígida, de 1 metro de alto por lo menos y visible por todos lados. También en botes pequeños.']].map(x => `<div style="padding:9px 0;font-size:15px;line-height:1.4"><strong style="display:block">${x[0]}</strong><span>${x[1]}</span></div>`).join('')}</div>
${pie('Fuente: RIPA (COLREG 1972), Reglas 24 a 28 y 30. No reemplaza el reglamento completo.')}`;

  /* ---------- inglés para hablar con barcos grandes ---------- */
  const ING = [
    ['Para llamar', [['Ship on my port side, this is small boat on channel one six. Over.', 'Barco a mi izquierda, aquí bote pequeño en el canal 16. Cambio. Si está a tu derecha, di "starboard" en vez de "port".', 'ship on mai port said, dis is smol bout on chánel uan six. óuver'], ['How do you read me?', '¿Cómo me recibe?', 'jau du yu rid mi']]],
    ['Para que te vean', [['I am on your starboard bow.', 'Estoy adelante, a su derecha.', 'ai am on yur stárbord bau'], ['I am on your port bow.', 'Estoy adelante, a su izquierda.', 'ai am on yur port bau'], ['Do you see me?', '¿Me ve?', 'du yu si mi']]],
    ['Para cruzarse', [['What are your intentions?', '¿Qué piensa hacer?', 'uát ar yur inténshons'], ['I will keep clear of you.', 'Yo me aparto de usted.', 'ai uil kip clir of yu'], ['I will pass astern of you.', 'Voy a pasar por detrás de usted.', 'ai uil pas astérn of yu'], ['Keep clear of me.', 'Manténgase lejos de mí.', 'kip clir of mi']]],
    ['Si tienes un problema', [['I have problems with my engine.', 'Tengo problemas con el motor.', 'ai jav próblems uid mai énllin'], ['I am not under command.', 'Estoy sin gobierno.', 'ai am not ónder comand'], ['I require assistance.', 'Necesito ayuda.', 'ai ricuáier asístans']]],
    ['Si no entiendes', [['Say again, please.', 'Repita, por favor.', 'sei aguén, plis'], ['Please speak slowly.', 'Hable despacio, por favor.', 'plis spik slóuli']]]
  ];
  const voz = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const dice = t => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = .8; const v = speechSynthesis.getVoices(); u.voice = v.find(x => /^en/i.test(x.lang) && x.localService) || v.find(x => /^en/i.test(x.lang)) || null; speechSynthesis.speak(u); } catch (e) {} };
  const ingles = () => `${window.WA_LANG === 'en' ? '<style>.solo-es{display:none!important}</style>' : ''}${p(voz() ? 'Toca una frase para oírla. Debajo está cómo suena.' : 'Debajo de cada frase está cómo suena.')}${ING.map(g => `${h2(g[0])}<div class="list" style="gap:8px">${g[1].map(f => `<button type="button" class="cd" data-voz="${esc(f[0])}" style="display:block;width:100%;text-align:left;border:none;color:inherit;font:inherit;padding:13px 14px;cursor:pointer"><strong translate="no" style="display:block;font-size:19px;line-height:1.3">${f[0]}</strong><span translate="no" class="solo-es" style="display:block;font-size:14px;color:var(--lime);margin-top:3px">${f[2]}</span><span translate="no" style="display:block;font-size:15px;margin-top:3px" class="mut">${f[1]}</span></button>`).join('')}</div>`).join('')}
<div class="alert" style="margin-top:16px"><span style="font-size:15px;line-height:1.45"><strong>Hablar no reemplaza maniobrar.</strong> <span>Un barco grande tarda mucho en parar o girar. Apártate con tiempo, aunque no te conteste.</span></span></div>
<a class="cd lnk" href="#/senales/radio" style="margin-top:14px;align-items:center"><strong>¿Es una emergencia? Ve al MAYDAY</strong></a>
${pie('Basado en las frases normalizadas de la OMI para comunicaciones marítimas (SMCP).')}`;

  /* ---------- entrada ---------- */
  const ART = {
    boyas: () => `<svg viewBox="0 0 160 84" aria-hidden="true">${mini('verde', 26, 2, 46)}${mini('roja', 88, 2, 46)}<path d="M0 70q13-8 26 0t26 0 26 0 26 0 26 0 30 0v14H0z" fill="#22b5e3"/></svg>`,
    radio: () => '<svg viewBox="0 0 160 84" aria-hidden="true"><path d="M66 22V2" stroke="#fff" stroke-width="6" stroke-linecap="round"/><rect x="58" y="18" width="44" height="64" rx="9" fill="#fff"/><rect x="65" y="26" width="30" height="20" rx="4" fill="#24404a"/><text x="80" y="42" font-family="Barlow" font-size="16" font-weight="800" fill="#bde682" text-anchor="middle">16</text><path d="M68 56h24M68 64h24M68 72h24" stroke="#24404a" stroke-width="3" stroke-linecap="round"/><path d="M116 28a20 20 0 0 1 0 28M128 18a34 34 0 0 1 0 48M44 28a20 20 0 0 0 0 28M32 18a34 34 0 0 0 0 48" fill="none" stroke="#f5c451" stroke-width="5" stroke-linecap="round"/></svg>',
    abc: () => '<svg viewBox="0 0 160 84" aria-hidden="true" font-family="Barlow" font-weight="800" font-size="34" text-anchor="middle"><rect x="8" y="20" width="44" height="48" rx="10" fill="#f5797c"/><rect x="58" y="12" width="44" height="48" rx="10" fill="#f5c451"/><rect x="108" y="20" width="44" height="48" rx="10" fill="#bde682"/><g fill="#2e2e2e"><text x="30" y="56">A</text><text x="80" y="48">B</text><text x="130" y="56">C</text></g></svg>',
    luces: () => '<svg viewBox="0 0 160 84" aria-hidden="true"><path d="M44 52h72l-12 22H56z" fill="#fff"/><path d="M80 52V22" stroke="#fff" stroke-width="5"/><circle cx="80" cy="16" r="16" fill="#fff" opacity=".25"/><circle cx="80" cy="16" r="7" fill="#fff"/><circle cx="42" cy="46" r="16" fill="#3ddc6b" opacity=".3"/><circle cx="42" cy="46" r="7" fill="#3ddc6b"/><circle cx="118" cy="46" r="16" fill="#ff4a3d" opacity=".3"/><circle cx="118" cy="46" r="7" fill="#ff4a3d"/><path d="M0 76q13-8 26 0t26 0 26 0 26 0 26 0 30 0v8H0z" fill="#22b5e3"/></svg>'
  };
  ART.band = () => `<svg viewBox="0 0 160 84" aria-hidden="true"><path d="M20 4v78" stroke="#fff" stroke-width="4" stroke-linecap="round"/><svg x="22" y="6" width="56" height="45" viewBox="0 0 60 48">${PANO.A}</svg><path d="M92 4v78" stroke="#fff" stroke-width="4" stroke-linecap="round"/><svg x="94" y="6" width="56" height="45" viewBox="0 0 60 48">${PANO.O}</svg></svg>`;
  ART.marcas = () => '<svg viewBox="0 0 160 84" aria-hidden="true"><path d="M80 2v52" stroke="#fff" stroke-width="3"/><g fill="#1d1d1d" stroke="#fff" stroke-width="2"><circle cx="80" cy="11" r="8"/><path d="M80 19l9 10-9 10-9-10z"/><circle cx="80" cy="47" r="8"/></g><path d="M40 58h80l-12 16H52z" fill="#fff"/><path d="M0 76q13-8 26 0t26 0 26 0 26 0 26 0 30 0v8H0z" fill="#22b5e3"/></svg>';
  const tile = (h, a, t, d, f) => `<a class="dt" href="#/${h}"><span class="art" style="background:${f};padding-bottom:12px">${ART[a]()}</span><strong>${t}</strong><span class="mut">${d}</span></a>`;
  const inicio = () => `<div class="dg">${tile('senales/boyas', 'boyas', 'Boyas', 'Por qué lado pasar', 'linear-gradient(160deg,#1d5f86,#123a52)')}${tile('senales/radio', 'radio', 'Radio VHF', 'Qué decir por el canal 16', 'linear-gradient(160deg,#35508f,#1c2b55)')}${tile('senales/alfabeto', 'abc', 'Alfabeto', 'Alfa, Bravo, Charlie', 'linear-gradient(160deg,#14606b,#0d3440)')}${tile('ripa/luces', 'luces', 'Luces y sonidos', 'Qué significan', 'linear-gradient(160deg,#5b4a86,#33284f)')}${tile('senales/banderas', 'band', 'Banderas', 'Qué dice cada una', 'linear-gradient(160deg,#35508f,#1c2b55)')}${tile('senales/marcas', 'marcas', 'Marcas de día', 'Qué hace cada barco', 'linear-gradient(160deg,#3f7f96,#1d4a5c)')}</div>
<p class="mut" style="text-align:center;font-size:14px;margin:16px 0 0">Funciona sin internet</p>`;

  const PAG = { boyas: ['Boyas', boyas], radio: ['Radio VHF', radio], alfabeto: ['Alfabeto', alfabeto], banderas: ['Banderas', banderas], marcas: ['Marcas de día', marcas], ingles: ['Radio en inglés', ingles] };
  const vista = a => { const x = PAG[a]; return `${cab(x ? x[0] : 'Señales', a === 'ingles' ? 'senales/radio' : x ? 'senales' : 'herramientas')}${estilo()}<div class="pad" id="senales">${x ? x[1]() : inicio()}</div>`; };

  const montar = a => {
    const caja = document.querySelector('#senales');
    if (a === 'boyas') caja.addEventListener('click', e => { const b = e.target.closest('[data-ent]'); if (!b) return; entra = b.dataset.ent === '1'; caja.querySelector('#canal').innerHTML = canal(); });
    if (a === 'alfabeto') caja.querySelector('#snNom').oninput = e => { escrito = e.target.value; caja.querySelector('#snDel').innerHTML = deletrea(e.target.value); };
    if (a === 'ingles' && voz()) { speechSynthesis.getVoices(); caja.addEventListener('click', e => { const b = e.target.closest('[data-voz]'); if (b) dice(b.dataset.voz); }); }
    if (a !== 'radio') return;
    const pinta = () => { const q = caja.querySelector('[data-pos]'); if (q) q.innerHTML = pos(); const b = caja.querySelector('#snPos'); if (b) b.hidden = !!(S.pos && Date.now() - (S.posT || 0) < 600e3); };
    const pide = avisa => navigator.geolocation && navigator.geolocation.getCurrentPosition(p => { S.pos = { lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5) }; S.posT = Date.now(); S.posNo = false; if (caja.isConnected) pinta(); }, () => { if (avisa) toast('No pudimos leer tu GPS. Revisa el permiso de ubicación.'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
    caja.addEventListener('click', e => { const t = e.target.closest('[data-tipo]'); const i = e.target.closest('[data-idi]'); if (i) { enIngles = i.dataset.idi === '1'; caja.querySelector('#snFrase').innerHTML = frase(); } else if (t) { tipo = t.dataset.tipo; caja.querySelector('#snTipos').innerHTML = chips(); caja.querySelector('#snFrase').innerHTML = frase(); } else if (e.target.closest('#snPos')) pide(true); });
    /* si ya dio permiso, la posición se mantiene al día mientras lee; si no, solo cuando toca el botón */
    if (navigator.permissions) navigator.permissions.query({ name: 'geolocation' }).then(q => { if (q.state !== 'granted') return; pide(); const r = setInterval(() => { if (!caja.isConnected) return clearInterval(r); if (!document.hidden) pide(); pinta(); }, 30000); }).catch(() => {});
  };
  return { vista, montar, deletrea, boyaSola: k => B[k](), dibujo: { boya: lam, bandera, marca } };   // dibujo: para usar las mismas imágenes en otras pantallas
})();
