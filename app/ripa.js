/* Water App · guía corta del RIPA (Reglamento Internacional para Prevenir los Abordajes, COLREG 1972, OMI).
   Resumen para embarcaciones pequeñas hecho sobre el texto oficial en español (Reglas 5 a 9, 12 a 18, 20 a 25, 30, 32 a 37 y Anexo IV).
   Funciona sin internet: va en la caché de la app. Si cambia algo aquí, cambia también SENALES_RIPA en apps-script/WhatsApp.gs. */
const RIPA = (() => {
  const TABS = [['ayuda', 'Pedir ayuda'], ['paso', 'Quién da paso'], ['luces', 'Luces'], ['sonidos', 'Sonidos']];

  /* Anexo IV: primero lo que suele haber en una lancha */
  const AYUDA = [
    ['Di "MAYDAY" por el radio', 'Canal 16 de VHF. Repítelo tres veces y da tu posición, cuántos van y qué pasa.', '<rect x="6" y="8" width="12" height="13" rx="2"/><path d="M9 8V2M10 12h4M12 17h.01"/>'],
    ['Botón rojo del radio', 'Si tu radio tiene llamada digital (DSC), envía la alerta de socorro por el canal 70.', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="#e5484d" stroke="#e5484d"/>'],
    ['Sube y baja los brazos', 'Extendidos a los lados, despacio y varias veces.', '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v7M12 15l-3 6M12 15l3 6M12 10L4 7M12 10l8-3M3 12c0 1 .4 2 1 2.6M21 12c0 1-.4 2-1 2.6"/>'],
    ['Bengala roja', 'De mano o con paracaídas. Guárdala para cuando alguien pueda verla.', '<path d="M10 21l2-10 2 10zM12 8V5M8 8L6 6M16 8l2-2M7 12H4M17 12h3" stroke="#ff8a4c"/>'],
    ['Humo naranja', 'De día se ve desde lejos.', '<path d="M8 21h8M9 18h6v3H9zM12 18c-4-2 2-4-1-6s3-4 0-7M15 15c-2-2 2-3 0-6" stroke="#ff9f40"/>'],
    ['SOS con luz o sonido', 'Tres cortas, tres largas, tres cortas. Sirve la linterna.', '<path d="M4 6h.01M12 6h.01M20 6h.01M3 12h4M10 12h4M17 12h4M4 18h.01M12 18h.01M20 18h.01" stroke-width="2.6"/>'],
    ['Pito o bocina sin parar', 'Un sonido continuo también es señal de peligro.', '<path d="M4 10v4h4l6 5V5L8 10zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>'],
    ['Bandera cuadrada y una bola', 'Una bandera cuadrada con una bola, o algo parecido, encima o debajo.', '<path d="M5 22V2M5 3h11v9H5z"/><circle cx="10.5" cy="17" r="2.6" fill="currentColor"/>'],
    ['Radiobaliza (EPIRB)', 'Si llevas una, actívala.', '<path d="M9 21h6l-1-11h-4zM12 10V4M7 6a6 6 0 0 0 0 5M17 6a6 6 0 0 1 0 5"/>']
  ];
  const AYUDA_MAS = ['Cohetes de estrellas rojas, uno a uno y seguidos', 'Un disparo u otra detonación cada minuto, más o menos', 'Banderas N y C del Código Internacional de Señales', 'Llamas a bordo, por ejemplo algo ardiendo en un recipiente', 'Alerta por satélite o respondedor de radar', 'Tela naranja con un cuadrado negro y un círculo, o tinte en el agua, para que te vean desde el aire'];

  /* barco visto desde arriba, con la proa hacia "g" grados */
  const bote = (x, y, g, c) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M0-17C7-9 8 0 7 14H-7C-8 0-7-9 0-17z" fill="${c}" stroke="#10303d" stroke-width="1.5"/></g>`;
  const flecha = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7" marker-end="url(#rp${c === '#bde682' ? 'l' : 'b'})"/>`;
  const dibujo = (t, k) => `<svg viewBox="0 0 150 130" role="img" aria-label="${t}" style="width:118px;flex-shrink:0;background:var(--sea);border-radius:8px"><defs><marker id="rpl" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#bde682"/></marker><marker id="rpb" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>${k}</svg>`;
  const L = '#bde682', B = '#ffffff';
  const PASO = [
    ['De frente', 'Los dos giran a su derecha (estribor) y se cruzan izquierda con izquierda.', 'Regla 14', dibujo('Dos lanchas de frente giran a su derecha', bote(75, 108, 0, L) + bote(75, 22, 180, B) + flecha('M80 86C104 74 106 54 104 36', L) + flecha('M70 44C46 56 44 76 46 94', B))],
    ['Se cruzan', 'Si ves al otro por tu derecha, cedes tú: frena o pasa por detrás, no por delante.', 'Regla 15', dibujo('La lancha verde cede al bote que ve por su derecha', bote(52, 106, 0, L) + bote(122, 42, 270, B) + flecha('M100 42H16', B) + flecha('M56 86C66 72 104 74 134 66', L))],
    ['Vas a pasar a otro', 'El que alcanza se aparta, sea de motor o de vela.', 'Regla 13', dibujo('La lancha verde que alcanza se aparta de la otra', bote(75, 110, 0, L) + bote(75, 58, 0, B) + flecha('M75 36V14', B) + flecha('M84 92C108 78 108 48 106 18', L))]
  ];
  const ORDEN = ['Sin gobierno (no puede maniobrar)', 'Con maniobra limitada (dragas, buceo, remolques)', 'Pescando con redes u otras artes que lo frenan', 'De vela', 'De motor'];
  const REGLAS = [['Siempre atento', 'Alguien mira y escucha todo el tiempo.', 'Regla 5'], ['Velocidad segura', 'La que te deja parar a tiempo.', 'Regla 6'], ['Si dudas, hay riesgo', 'Maniobra con tiempo y que se note.', 'Reglas 7 y 8'], ['En un canal', 'Pégate a tu derecha y no estorbes a los barcos grandes.', 'Regla 9'], ['Si el otro no cede', 'Mantén rumbo y velocidad, pero actúa si no se aparta.', 'Regla 17']];

  const luz = c => `<span aria-hidden="true" style="width:16px;height:16px;border-radius:50%;background:${c};border:1px solid #8a979d;box-shadow:0 0 10px ${c};flex-shrink:0"></span>`;
  const R = '#ff4a3d', V = '#3ddc6b', W = '#ffffff';
  const VES = [[[V, R], 'Verde y roja a la vez', 'Viene de frente. Gira a tu derecha.'], [[R], 'Roja', 'Ves su lado izquierdo. Si está a tu derecha, cedes tú.'], [[V], 'Verde', 'Ves su lado derecho. Si está a tu izquierda, cede el otro. Sigue atento.'], [[W], 'Solo blanca', 'Lo ves por detrás, está fondeado o es un bote pequeño. Apártate.']];
  const LLEVAS = [['Motor, menos de 12 m', 'Una blanca que se vea en todo el horizonte, más roja a la izquierda y verde a la derecha.'], ['Motor, menos de 7 m y hasta 7 nudos', 'Al menos la blanca. Roja y verde si es posible.'], ['Vela', 'Roja, verde y una blanca atrás.'], ['Remo', 'Al menos una linterna blanca lista para mostrarla a tiempo.'], ['Fondeado, menos de 50 m', 'De noche, una blanca que se vea en todo el horizonte. De día, una bola negra.']];

  const pit = p => `<span aria-hidden="true" style="display:flex;gap:4px;align-items:center;width:84px;flex-shrink:0">${[...p].map(x => `<i style="height:10px;border-radius:6px;background:var(--aquaF);width:${x === '-' ? 26 : 10}px"></i>`).join('')}</span>`;
  const SON = [['.', '1 corta', 'Giro a mi derecha'], ['..', '2 cortas', 'Giro a mi izquierda'], ['...', '3 cortas', 'Estoy dando atrás'], ['.....', '5 cortas o más', 'No entiendo qué haces, ¡cuidado!'], ['-', '1 larga', 'Voy a pasar una curva o un punto ciego del canal']];
  const NIEBLA = [['-', '1 larga', 'Motor, avanzando'], ['--', '2 largas', 'Motor, detenido en el agua'], ['-..', '1 larga y 2 cortas', 'Vela, pesca, remolque o sin gobierno']];

  const h2 = t => `<h2 class="k mut" style="margin:22px 0 10px;">${t}</h2>`;
  const nota = r => `<span class="mut" style="display:block;font-size:14px;margin-top:4px">${r}</span>`;
  const fila = (iz, t, d, r) => `<div class="cd row" style="padding:12px 14px;gap:14px;align-items:center">${iz}<span style="flex:1;font-size:16px;line-height:1.4"><strong style="display:block">${t}</strong><span>${d}</span>${r ? nota(r) : ''}</span></div>`;
  const lista = x => `<div class="list" style="gap:8px">${x.join('')}</div>`;

  const cuerpo = {
    ayuda: () => `<div class="grid2" style="gap:8px;margin-bottom:12px"><a class="btn" href="tel:146" style="background:#fff;color:#10303d">${ic('phone', 'var(--ink)', 18)}Llamar al 146</a><a class="btn" href="#/sos" style="background:var(--red);color:#fff">Ir al SOS</a></div>
<p style="margin:0 0 12px;line-height:1.45">Cualquiera de estas señales dice "estoy en peligro y necesito ayuda". Usa las que tengas.</p>
${lista(AYUDA.map(a => fila(`<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="var(--aqua)" color="var(--aqua)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">${a[2]}</svg>`, a[0], a[1])))}
<details class="det"><summary>Otras señales</summary><ul style="margin:0;padding-left:20px;line-height:1.6">${AYUDA_MAS.map(x => `<li>${x}</li>`).join('')}</ul></details>
<p class="mut" style="font-size:16px;line-height:1.45">Úsalas solo en peligro real: está prohibido para cualquier otra cosa.</p>${nota('RIPA, Regla 37 y Anexo IV')}`,
    paso: () => `<p style="margin:0 0 12px;line-height:1.45">Tú eres la lancha <strong style="color:var(--lime)">verde</strong>.</p>
${lista(PASO.map(p => fila(p[3], p[0], p[1], p[2])))}
${h2('Quién tiene prioridad')}<div class="cd" style="padding:14px"><ol style="margin:0;padding-left:22px;line-height:1.8">${ORDEN.map(o => `<li>${o}</li>`).join('')}</ol><p style="margin:8px 0 0;font-size:16px;line-height:1.45">El de más abajo se aparta de los de arriba. El que alcanza a otro siempre se aparta.</p>${nota('Reglas 13 y 18')}</div>
${h2('Lo básico, siempre')}${lista(REGLAS.map(r => fila('', r[0], r[1], r[2])))}`,
    luces: () => `<p style="margin:0 0 12px;line-height:1.45">Se prenden desde que se oculta el sol hasta que sale, y también con poca visibilidad.</p>
${h2('Qué significa lo que ves')}${lista(VES.map(v => fila(`<span style="display:flex;gap:8px;width:42px;justify-content:center">${v[0].map(luz).join('')}</span>`, v[1], v[2])))}
${h2('Qué debes llevar tú')}${lista(LLEVAS.map(l => fila('', l[0], l[1])))}${nota('RIPA, Reglas 20 a 25 y 30')}`,
    sonidos: () => `<p style="margin:0 0 12px;line-height:1.45">Corta: 1 segundo. Larga: de 4 a 6 segundos.</p>
${h2('Cuando se ven')}${lista(SON.map(s => fila(pit(s[0]), s[1], s[2])))}
${h2('Con niebla o lluvia fuerte')}<p style="margin:0 0 10px;font-size:16px;line-height:1.45">Repite cada 2 minutos o menos. Si tu bote mide menos de 12 m, basta con otro sonido fuerte cada 2 minutos.</p>${lista(NIEBLA.map(s => fila(pit(s[0]), s[1], s[2])))}${nota('RIPA, Reglas 32 a 35')}`
  };

  const html = tab => {
    const t = cuerpo[tab] ? tab : 'ayuda';
    return `<div class="chips" role="tablist" style="padding-bottom:14px">${TABS.map(x => `<button class="ch" role="tab" aria-selected="${x[0] === t}" data-ripa="${x[0]}"${x[0] === t ? ' style="background:var(--aquaF);border-color:var(--aqua);color:#10303d"' : ''}>${x[1]}</button>`).join('')}</div>
<div class="pad">${cuerpo[t]()}<p class="mut" style="font-size:14px;line-height:1.45;margin:22px 0 0">Resumen del RIPA (COLREG 1972) para embarcaciones pequeñas. No reemplaza el reglamento completo.</p></div>`;
  };
  const montar = () => { document.querySelectorAll('[data-ripa]').forEach(b => b.onclick = () => { document.querySelector('#ripa').innerHTML = html(b.dataset.ripa); window.scrollTo(0, 0); montar(); }); };

  /* Lo que se le cuenta al Capitán cuando lo llaman por voz desde un SOS activo */
  const contextoVoz = (s, en) => `EMERGENCIA REAL EN CURSO. La persona llama desde la pantalla de SOS de Water App. Desde ya cambia el tono: sereno, firme y muy breve, sin chistes ni frases de marinero, máximo dos frases por turno y una sola pregunta a la vez.
Datos: personas a bordo ${s.personas || 'sin dato'}; bote ${s.bote || 'sin nombre'}; posición ${s.lat ? s.lat + ', ' + s.lon : 'sin GPS'}.
Orden: 1) chaleco puesto en todos; 2) llamar al 146 de Guardacostas o decir MAYDAY tres veces por el canal 16 con la posición; si no ha llamado, dile que cuelgue esta llamada y llame ya; 3) preguntar si hay heridos, agua entrando, fuego o alguien en el agua; 4) guiarlo según la respuesta: quedarse con el bote, no perder de vista a quien cayó y lanzarle algo que flote, achicar y tapar la entrada de agua, o apagar el motor y cortar el combustible. Si ya dijo cuál es el peligro, empieza por qué hacer con ese peligro y después el chaleco y el 146.
Para que lo vean usa las señales de peligro del RIPA, Anexo IV, según lo que tenga a bordo: MAYDAY por canal 16, alerta digital por canal 70, subir y bajar los brazos despacio, bengala roja o humo naranja cuando alguien pueda verlos, SOS con linterna, pito o bocina continuos.
No digas que la ayuda ya viene ni des tiempos de llegada. No consultes el clima salvo que lo pida.${s.chat && s.chat.length ? '\nLo hablado por chat: ' + s.chat.slice(-6).map(m => (m.role === 'user' ? 'Persona: ' : 'Capitán: ') + String(m.content).slice(0, 200)).join(' | ') : ''}${en ? '\nHabla en inglés: la persona usa la app en inglés.' : ''}`;
  return { html, montar, contextoVoz };
})();
