/* Water App · Aprende: cursos cortos, examen y estrellas, y el top (#/aprende).
   Usa ic, esc, ls, api, cab, toast, track y S de index.html. Los textos en inglés van en /i18n-en.js.
   Para agregar un curso: súmalo a CURSOS aquí y su id a CURSOS_IDS en apps-script/Cursos.gs.
   En cada pregunta la primera respuesta es la correcta; en pantalla salen en desorden. */
const APRENDE = (() => {
  const NOMBRE = '<span style="font-size:22px">Escuela Water Pro</span>';
  const N_EXAMEN = 5;
  const estrellasPor = ok => Math.max(0, ok - 2);   // 3 de 5 = 1 estrella, 4 = 2, 5 = 3

  /* ---------- dibujos ---------- */
  const cielo = '#bfe6f2', mar = '#1f94bd', mar2 = '#14708f', arena = '#ecd9b0', tinta = '#10303d', coral = '#f5797c';
  const dib = (alt, k) => `<svg viewBox="0 0 320 180" role="img" aria-label="${alt}" style="display:block;width:100%;border-radius:18px;background:${cielo}">${k}</svg>`;
  const agua = (y, c) => `<path d="M0 ${y}q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V180H0z" fill="${c}"/>`;
  const gente = (x, y, c) => `<circle cx="${x}" cy="${y - 17}" r="7" fill="#8a5a3c"/><path d="M${x - 9} ${y + 6}v-9a9 9 0 0118 0v9z" fill="${c}"/>`;
  const lancha = (x, y, k) => `<g transform="translate(${x} ${y})">${k || ''}<path d="M-74 0H80C74 20 58 30 40 30H-58C-66 30-72 18-74 0z" fill="#fff"/><path d="M-72 8H77L73 16H-69z" fill="${coral}"/></g>`;
  const chalecos = [-44, -16, 12, 40].map(x => gente(x, -4, '#ff8a3c')).join('');
  const bandera = (x, c, signo) => `<path d="M${x} 40v108" stroke="${tinta}" stroke-width="5" stroke-linecap="round"/><path d="M${x + 2} 42q16-9 32 0t32 0v38q-16 9-32 0t-32 0z" fill="${c}"/>${signo}`;

  const D = {
    muelle: dib('Gente haciendo fila en un muelle junto a una lancha', `${agua(118, mar)}<path d="M0 98h138v10H0zM16 108h9v60h-9zM66 108h9v60h-9zM116 108h9v60h-9z" fill="#a9764a"/>${gente(30, 92, '#22b5e3')}${gente(64, 92, coral)}${gente(98, 92, '#7cab3f')}${lancha(232, 112)}<path d="M150 60h30M172 51l10 9-10 9" fill="none" stroke="${tinta}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${agua(144, mar2)}`),
    chaleco: dib('Chaleco salvavidas naranja abrochado', `${agua(140, mar)}<path d="M118 30c0 22 14 34 26 36v84h-40c-6 0-10-4-10-10V66c0-18 8-32 24-36zM202 30c0 22-14 34-26 36v84h40c6 0 10-4 10-10V66c0-18-8-32-24-36z" fill="#ff8a3c"/><path d="M144 66v84M176 66v84" stroke="#d9641c" stroke-width="3"/><path d="M94 92h132M94 122h132" stroke="${tinta}" stroke-width="8"/><rect x="146" y="84" width="28" height="16" rx="4" fill="#fff"/><rect x="146" y="114" width="28" height="16" rx="4" fill="#fff"/><path d="M104 58h22M194 58h22" stroke="#fff" stroke-width="6"/>`),
    bordo: dib('Todos con chaleco dentro de la lancha', `<circle cx="270" cy="40" r="18" fill="#ffd666"/>${agua(120, mar)}${lancha(156, 110, chalecos)}${agua(142, mar2)}`),
    banderas: dib('Banderas verde, amarilla y roja en la playa', `<path d="M0 104h320v76H0z" fill="${mar}"/><path d="M0 132q80-18 160 0t160 0v48H0z" fill="${arena}"/>${bandera(38, '#58b947', '')}${bandera(132, '#ffd02e', '')}${bandera(226, '#e5484d', '')}`),
    corriente: dib('Vista desde arriba: la corriente va mar adentro y la salida es nadar paralelo a la playa', `<path d="M0 0h320v142H0z" fill="${mar}"/><path d="M0 136q80-12 160 0t160 0v44H0z" fill="${arena}"/><path d="M136 138c4-40-6-74-18-138h84c-12 64-22 98-18 138z" fill="${mar2}"/><g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"><path d="M14 104q14-9 28 0t28 0 28 0M222 104q14-9 28 0t28 0 28 0M10 74q14-9 28 0t28 0 28 0M226 74q14-9 28 0t28 0 28 0"/></g><path d="M160 118V92M151 100l9-10 9 10M160 40V16M151 25l9-10 9 10" fill="none" stroke="${coral}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="160" cy="64" r="8" fill="#ffd9b8" stroke="${tinta}" stroke-width="2"/><path d="M174 64h62M226 54l12 10-12 10M252 80l-22 44M226 110l3 15 14-6" fill="none" stroke="#c9f58a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
    ayuda: dib('Radio en el canal 16 y teléfono marcando 146', `${agua(146, mar)}<path d="M98 26v26" stroke="${tinta}" stroke-width="7" stroke-linecap="round"/><rect x="62" y="48" width="72" height="104" rx="12" fill="${tinta}"/><rect x="72" y="60" width="52" height="34" rx="5" fill="#c9f58a"/><text x="98" y="86" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="800" font-size="26" fill="${tinta}">16</text><path d="M78 110h40M78 122h40M78 134h40" stroke="#5d7f8c" stroke-width="4" stroke-linecap="round"/><rect x="190" y="30" width="70" height="122" rx="13" fill="#fff" stroke="${tinta}" stroke-width="5"/><text x="225" y="86" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="800" font-size="30" fill="${tinta}">146</text><circle cx="225" cy="122" r="14" fill="#58b947"/>`)
  };

  /* "Quién da paso": lanchas vistas desde arriba, con la proa hacia "g" grados. La verde siempre es la persona. */
  const tu = '#bde682', otro = '#fff';
  const bote = (x, y, g, c) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M0-24C10-12 11 0 10 20H-10C-11 0-10-12 0-24z" fill="${c}" stroke="${tinta}" stroke-width="2.5"/><path d="M-5 2H5V12H-5z" fill="${tinta}" opacity=".35"/></g>`;
  const ruta = (d, punta, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/><path d="${punta}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const mapa = (alt, k) => dib(alt, `<path d="M0 0h320v180H0z" fill="${mar2}"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".18"><path d="M20 30q10-7 20 0t20 0M250 150q10-7 20 0t20 0M24 140q10-7 20 0t20 0M254 34q10-7 20 0t20 0"/></g>${k}`);
  const luz = (x, y, c, t) => `<circle cx="${x}" cy="${y}" r="${t + 8}" fill="${c}" opacity=".25"/><circle cx="${x}" cy="${y}" r="${t}" fill="${c}"/>`;
  Object.assign(D, {
    atento: dib('Persona al timón mirando al frente con binoculares', `<circle cx="262" cy="42" r="18" fill="#ffd666"/>${agua(122, mar)}<path d="M60 180v-46h200v46z" fill="#fff"/><path d="M60 142h200v10H60z" fill="${coral}"/><path d="M128 134V88a30 30 0 0160 0v46z" fill="#22b5e3"/><circle cx="158" cy="46" r="22" fill="#8a5a3c"/><path d="M134 40a24 24 0 0148 0z" fill="${tinta}"/><path d="M166 42h26v14h-26z" fill="${tinta}"/><path d="M192 38h10v22h-10z" fill="${tinta}"/><path d="M176 90l18-32" stroke="#22b5e3" stroke-width="13" stroke-linecap="round"/><path d="M212 48h44M212 36l38-14M212 60l38 14" stroke="${tinta}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 8"/>`),
    frente: mapa('Dos lanchas de frente: cada una gira a su derecha', `${bote(160, 146, 0, tu)}${bote(160, 34, 180, otro)}${ruta('M168 116C196 98 202 74 202 42', 'M192 52l10-12 10 12', tu)}${ruta('M152 64C124 82 118 106 118 138', 'M108 128l10 12 10-12', otro)}`),
    cruce: mapa('La lancha verde ve a otra por su derecha y pasa por detrás de ella', `${bote(120, 144, 0, tu)}${bote(236, 66, 270, otro)}${ruta('M204 66H60', 'M72 56l-12 10 12 10', otro)}${ruta('M128 118C150 92 210 112 284 98', 'M272 90l13 8-10 12', tu)}`),
    alcance: mapa('La lancha verde se abre para pasar a la que va adelante', `${bote(160, 146, 0, tu)}${bote(160, 72, 0, otro)}${ruta('M160 42V20', 'M150 28l10-12 10 12', otro)}${ruta('M172 120C208 96 208 60 204 24', 'M193 35l11-13 12 11', tu)}`),
    orden: dib('Un velero y una lancha de motor que se aparta', `${agua(124, mar)}<path d="M96 24v92" stroke="${tinta}" stroke-width="5" stroke-linecap="round"/><path d="M102 28c30 26 44 52 46 78h-46z" fill="#fff"/><path d="M90 42c-20 20-30 42-32 64h32z" fill="${coral}"/><path d="M44 116h110c-8 16-20 22-34 22H78c-16 0-28-8-34-22z" fill="${tinta}"/><g transform="translate(238 122) scale(.72)">${gente(-8, -4, '#ff8a3c')}<path d="M-74 0H80C74 20 58 30 40 30H-58C-66 30-72 18-74 0z" fill="${tu}" stroke="${tinta}" stroke-width="3"/></g><path d="M214 84c20-18 44-18 62-4M263 74l15 7-7 14" fill="none" stroke="${tinta}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${agua(148, mar2)}`),
    noche: dib('Lancha de noche vista de frente, con luz verde, roja y blanca', `<path d="M0 0h320v180H0z" fill="#0c2430"/><g fill="#fff" opacity=".6"><circle cx="40" cy="30" r="1.8"/><circle cx="92" cy="54" r="1.5"/><circle cx="248" cy="28" r="1.8"/><circle cx="286" cy="66" r="1.5"/><circle cx="216" cy="50" r="1.3"/></g><path d="M100 98h120c-6 34-28 52-60 56-32-4-54-22-60-56z" fill="#3e5a66"/><path d="M160 98v56" stroke="#0c2430" stroke-width="2"/><path d="M160 98V52" stroke="#3e5a66" stroke-width="5"/>${luz(160, 46, '#fff', 7)}${luz(116, 106, '#3ddc6b', 9)}${luz(204, 106, '#ff4a3d', 9)}<path d="M0 142q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V180H0z" fill="#14465a"/>`)
  });
  /* "Cuida el coral" */
  const ramas = (x, y, c, e) => `<g transform="translate(${x} ${y}) scale(${e || 1})" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0V-46M0-14L-22-34V-52M0-22L20-42V-58"/></g>`;
  const cerebro = (x, y, r, c, l) => `<path d="M${x - r} ${y}a${r} ${r * .85} 0 01${r * 2} 0z" fill="${c}"/><path d="M${x - r * .6} ${y - 6}q${r * .2}-${r * .4} ${r * .4} 0t${r * .4} 0 ${r * .4} 0M${x - r * .35} ${y - r * .45}q${r * .18}-${r * .3} ${r * .35} 0t${r * .35} 0" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`;
  const pez = (x, y, c, d) => `<g transform="translate(${x} ${y}) scale(${d || 1} 1)"><path d="M-14 0l-13-10v20z" fill="${c}"/><ellipse rx="18" ry="11" fill="${c}"/><circle cx="9" cy="-2" r="2.4" fill="${tinta}"/></g>`;
  const fondo = `<path d="M0 0h320v180H0z" fill="${mar}"/><path d="M0 152q80-14 160 0t160 0v28H0z" fill="${arena}"/>`;
  Object.assign(D, {
    arrecife: dib('Arrecife de coral con peces', `${fondo}${ramas(70, 156, coral)}${cerebro(140, 158, 34, '#f5c451', '#c78f1c')}${ramas(216, 158, '#b57be0', 1.15)}${cerebro(278, 160, 26, '#7cc96a', '#478f3a')}${pez(118, 62, '#ffd02e')}${pez(232, 48, '#ff8a3c', -1)}${pez(52, 66, '#fff')}`),
    aletas: dib('Persona flotando lejos del coral con careta y aletas', `${fondo}<path d="M0 0h320v26q-20 9-40 0t-40 0-40 0-40 0-40 0-40 0-40 0-40 0z" fill="${cielo}"/><path d="M116 52l-44-6-4 14 46 6z" fill="${tinta}"/><rect x="106" y="42" width="86" height="26" rx="13" fill="#22b5e3" stroke="${tinta}" stroke-width="2.5"/><path d="M178 60l26 18" stroke="#8a5a3c" stroke-width="10" stroke-linecap="round"/><circle cx="208" cy="50" r="16" fill="#8a5a3c"/><rect x="210" y="46" width="17" height="14" rx="4" fill="#c9f58a" stroke="${tinta}" stroke-width="3"/><path d="M204 34V12" stroke="${coral}" stroke-width="5" stroke-linecap="round"/><path d="M160 80v24M152 88l8-9 8 9M152 96l8 9 8-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${ramas(96, 160, coral, .8)}${cerebro(160, 160, 30, '#f5c451', '#c78f1c')}${ramas(228, 160, '#b57be0', .8)}`),
    boya: dib('Lancha amarrada a una boya sobre el arrecife, sin ancla', `<path d="M0 74h320v106H0z" fill="${mar}"/><path d="M0 158q80-12 160 0t160 0v22H0z" fill="${arena}"/><path d="M252 74v88" stroke="${tinta}" stroke-width="3" stroke-dasharray="5 5"/><rect x="238" y="158" width="28" height="14" rx="3" fill="#7d8b90"/>${lancha(126, 58)}<path d="M204 62q22 14 40 6" fill="none" stroke="${tinta}" stroke-width="3"/><circle cx="252" cy="70" r="14" fill="#ff8a3c"/><path d="M239 68h26" stroke="#fff" stroke-width="5"/>${ramas(64, 164, coral, .75)}${cerebro(120, 164, 26, '#f5c451', '#c78f1c')}${ramas(178, 164, '#b57be0', .75)}`),
    sol: dib('Camiseta de manga larga, gorra y sol', `<path d="M0 134q80-14 160 0t160 0v46H0z" fill="${arena}"/><circle cx="268" cy="44" r="22" fill="#ffd666"/><g stroke="#ffd666" stroke-width="5" stroke-linecap="round"><path d="M268 10v-4M268 78v6M234 44h-6M302 44h6M244 20l-4-4M292 68l4 4M292 20l4-4M244 68l-4 4"/></g><path d="M84 52l28-14q18 14 36 0l28 14 22 78-22 7-14-46v64H98V91l-14 46-22-7z" fill="#22b5e3" stroke="${tinta}" stroke-width="3" stroke-linejoin="round"/><path d="M98 104q8-7 16 0t16 0 16 0 16 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M212 136a28 28 0 0156 0z" fill="${coral}"/><path d="M262 130h30q6 0 6 7h-36z" fill="${tinta}"/>`),
    basura: dib('Bolsa con botellas y vasos recogidos en la playa', `${agua(92, mar)}<path d="M0 124q80-16 160 0t160 0v56H0z" fill="${arena}"/><path d="M118 66h84l12 94H106z" fill="#7cc96a" stroke="${tinta}" stroke-width="3" stroke-linejoin="round"/><path d="M136 66c0-34 48-34 48 0" fill="none" stroke="${tinta}" stroke-width="5"/><path d="M144 112a18 18 0 0131-9M176 116a18 18 0 01-31 9M176 92v12h-12M144 136v-12h12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(66 144) rotate(-72)"><rect x="-9" y="-18" width="18" height="38" rx="5" fill="#bfe6f2" stroke="${tinta}" stroke-width="2.5"/><path d="M-4-26h8v8h-8z" fill="${coral}"/></g><path d="M242 138h28l-5 28h-18z" fill="#fff" stroke="${tinta}" stroke-width="2.5"/><path d="M238 136h36" stroke="${tinta}" stroke-width="5" stroke-linecap="round"/>`),
    blanco: dib('Coral con color junto a coral blanqueado', `${fondo}${ramas(58, 158, coral)}${cerebro(116, 160, 28, '#f5c451', '#c78f1c')}${pez(88, 60, '#ffd02e')}<path d="M160 24v118" stroke="#fff" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>${ramas(212, 158, '#fff')}${cerebro(270, 160, 28, '#fff', '#c5cfd2')}`)
  });

  /* ---------- cursos ---------- */
  const CURSOS = [{
    id: 'seguro', titulo: 'Seguro en el agua', sub: '6 lecciones · 3 minutos', portada: 'bordo',
    lecciones: [
      ['muelle', 'Antes de subir', 'Sal solo desde un muelle autorizado. Si va más gente de la permitida, no te subas. Y cuéntale a alguien en tierra a qué hora vuelves.'],
      ['chaleco', 'Chaleco puesto', 'Abrochado durante todo el recorrido, desde que subes hasta que bajas. Tenerlo cerca no basta.'],
      ['bordo', 'Ya a bordo', 'Hazle caso a la tripulación y deja el alcohol para tierra. No te lances al agua cerca de otras lanchas, aunque estén quietas.'],
      ['banderas', 'Mira la bandera', 'Verde: mar en calma. Amarilla: entra con precaución. Roja: no entres al agua. Si hay rayos, sal del agua y de la playa.'],
      ['corriente', 'Si la corriente te lleva', 'No nades contra ella. Mantén la calma, nada paralelo a la playa y, cuando salgas, vuelve en diagonal. Si no puedes, flota y pide ayuda con los brazos.'],
      ['ayuda', 'Pide ayuda', 'Guardacostas contesta en el 146 y en el canal 16 del radio. Si alguien se ahoga, busca al salvavidas y lánzale algo que flote. No te metas sin flotador.']
    ],
    preguntas: [
      ['Llegas al muelle y la lancha va con más gente de la permitida. ¿Qué haces?', ['No me subo', 'Me subo si el viaje es corto', 'Me subo si tengo chaleco'], 'El sobrecupo pone en riesgo a todos, aunque el viaje sea corto.'],
      ['¿Cuándo te quitas el chaleco en la lancha?', ['Cuando ya me bajé', 'Cuando el mar está en calma', 'Cuando ya se ve la playa'], 'El chaleco va puesto durante todo el recorrido.'],
      ['¿Desde dónde debes salir en lancha?', ['Desde un muelle autorizado', 'Desde donde cobren menos', 'Desde cualquier playa'], 'La DIMAR pide salir solo desde los muelles habilitados.'],
      ['Hay una lancha fondeada, quieta. ¿Te lanzas al agua a su lado?', ['No, puede ser peligroso', 'Sí, porque está quieta', 'Sí, si sé nadar bien'], 'La DIMAR pide no lanzarse cerca de lanchas, en movimiento o fondeadas.'],
      ['La bandera de la playa está roja. ¿Qué haces?', ['No entro al agua', 'Entro solo hasta la cintura', 'Entro con un flotador'], 'Roja es restricción total: viento muy fuerte y olas grandes.'],
      ['¿Qué significa la bandera amarilla?', ['Hay que tener precaución', 'El mar está en calma', 'La playa está cerrada'], 'Amarilla: brisa y olas moderadas. Se entra con cuidado.'],
      ['Una corriente te lleva mar adentro. ¿Hacia dónde nadas?', ['Paralelo a la playa', 'Derecho hacia la playa', 'Mar adentro, con la corriente'], 'La corriente es angosta: de lado sales de ella sin agotarte.'],
      ['¿A qué número llamas si hay una emergencia en el mar?', ['146', '110', '119'], 'El 146 es la línea de Guardacostas de la Armada de Colombia.'],
      ['¿En qué canal del radio se pide auxilio?', ['Canal 16', 'Canal 6', 'Canal 60'], 'El canal 16 de VHF es el de llamada y emergencias.'],
      ['Alguien se está ahogando y no hay salvavidas. ¿Qué haces primero?', ['Le lanzo algo que flote y pido ayuda', 'Me lanzo a sacarlo', 'Espero a que salga solo'], 'Quien entra sin flotador puede terminar ahogándose también.']
    ],
    fuentes: 'DIMAR: recomendaciones de temporada 2026-2027 y Resolución 0094 de 2020 (banderas). NOAA: corrientes de resaca.'
  }, {
    id: 'paso', titulo: 'Quién da paso', sub: '6 lecciones · 4 minutos', portada: 'cruce',
    lecciones: [
      ['atento', 'Siempre atento', 'Alguien mira y escucha todo el tiempo. Ve a una velocidad que te deje parar a tiempo. Si dudas de que haya peligro de choque, actúa como si lo hubiera.'],
      ['frente', 'De frente', 'Tú eres la lancha verde. Si dos lanchas de motor vienen de frente, cada una gira a su derecha. Así se cruzan izquierda con izquierda.'],
      ['cruce', 'Se cruzan', 'Si ves a la otra lancha por tu derecha, cedes tú. Frena o pasa por detrás de ella, nunca por delante.'],
      ['alcance', 'Vas a pasar a otro', 'El que alcanza se aparta, sea de motor o de vela. Pásalo con espacio y sigue apartado hasta dejarlo bien atrás.'],
      ['orden', 'El que maniobra menos va primero', 'La lancha de motor se aparta del velero, del que pesca con redes y del que no puede maniobrar. En un canal, pégate a tu derecha.'],
      ['noche', 'De noche', 'Verde y roja a la vez: viene de frente. Solo roja: ves su lado izquierdo. Solo verde: ves su lado derecho. Solo blanca: lo ves por detrás o está fondeado.']
    ],
    preguntas: [
      ['Otra lancha de motor viene de frente. ¿Qué haces?', ['Giro a mi derecha', 'Giro a mi izquierda', 'Sigo derecho y pito'], 'Las dos giran a su derecha y se cruzan izquierda con izquierda.'],
      ['Ves una lancha que se cruza por tu derecha. ¿Quién cede?', ['Cedo yo', 'La otra lancha', 'La más pequeña'], 'Entre lanchas de motor, cede quien ve a la otra por su derecha.'],
      ['Te toca ceder el paso. ¿Por dónde pasas?', ['Por detrás de la otra', 'Por delante, rápido', 'Por donde quepa'], 'Por detrás no te metes en su camino.'],
      ['Vas a pasar a una lancha más lenta. ¿Quién se aparta?', ['Yo, que la alcanzo', 'Ella, que va lenta', 'La que esté a la izquierda'], 'El que alcanza siempre se aparta.'],
      ['Un velero que navega a vela alcanza a una lancha de motor. ¿Quién se aparta?', ['El velero', 'La lancha de motor', 'Ninguno'], 'El que alcanza se aparta, aunque sea de vela.'],
      ['Vas en lancha de motor y se cruza un velero navegando a vela. ¿Quién se aparta?', ['La lancha de motor', 'El velero', 'El que vaya más rápido'], 'La de motor maniobra más fácil, por eso se aparta.'],
      ['No sabes si vas a chocar con otra lancha. ¿Qué haces?', ['Actúo como si hubiera peligro', 'Espero a estar más cerca', 'Acelero para pasar primero'], 'Si hay duda, hay riesgo. Maniobra con tiempo y que se note.'],
      ['Navegas por un canal angosto. ¿Por dónde vas?', ['Pegado a mi derecha', 'Por el centro', 'Pegado a mi izquierda'], 'Cada uno va por su derecha, igual que en una carretera.'],
      ['De noche ves una luz verde y una roja a la vez. ¿Qué pasa?', ['Una lancha viene de frente', 'Una lancha se aleja', 'Una lancha está fondeada'], 'Si ves los dos colores, le estás viendo la proa.'],
      ['De noche ves solo una luz roja. ¿Qué lado de la lancha ves?', ['El izquierdo', 'El derecho', 'La parte de atrás'], 'La luz roja va a la izquierda y la verde a la derecha.']
    ],
    fuentes: 'RIPA (COLREG 1972), Reglas 5 a 9, 13 a 18, 21 y 23. Es un resumen y no reemplaza el reglamento completo.'
  }, {
    id: 'coral', titulo: 'Cuida el coral', sub: '6 lecciones · 3 minutos', portada: 'arrecife',
    lecciones: [
      ['arrecife', 'El coral está vivo', 'Lo forman animales muy pequeños que construyen el arrecife durante cientos o miles de años. Allí vive cerca de una cuarta parte de las especies del mar.'],
      ['aletas', 'Mira sin tocar', 'No lo toques, no lo pises y no te lleves pedazos. Cuidado con las aletas: la arena que levantan también lo ahoga.'],
      ['boya', 'Usa la boya', 'Amarra la lancha a una boya. Si no hay, ancla solo en arena, lejos del coral y de los pastos marinos.'],
      ['sol', 'Cúbrete del sol', 'Usa camiseta de manga larga y gorra: así necesitas menos bloqueador. Elige uno sin oxibenzona, con óxido de zinc o de titanio.'],
      ['basura', 'No botes nada', 'Todo lo que llevas vuelve contigo, también las colillas. Si ves basura en la playa, recógela.'],
      ['blanco', 'Si lo ves blanco', 'Cuando el mar se calienta mucho, el coral pierde su color y se debilita. Todavía puede recuperarse. No lo toques y avísale a la autoridad ambiental.']
    ],
    preguntas: [
      ['¿Qué es el coral?', ['Un ser vivo', 'Una roca de colores', 'Una planta seca'], 'Lo forman animales muy pequeños que construyen el arrecife.'],
      ['Estás haciendo snorkel y te cansas. ¿Te paras sobre el coral?', ['No, floto o vuelvo a la lancha', 'Sí, si tengo aletas', 'Sí, si es solo un momento'], 'Pisarlo lo daña, aunque sea un momento.'],
      ['¿Dónde es mejor dejar la lancha cerca de un arrecife?', ['Amarrada a una boya', 'Anclada sobre el coral', 'Anclada en los pastos marinos'], 'Con la boya, el ancla no toca el fondo ni rompe el coral.'],
      ['No hay boya y necesitas anclar. ¿Dónde?', ['En un fondo de arena', 'En el coral, que agarra mejor', 'En los pastos marinos'], 'En arena el ancla no rompe coral ni pastos marinos.'],
      ['Encuentras un pedazo de coral muy bonito. ¿Qué haces?', ['Lo dejo donde está', 'Me lo llevo de recuerdo', 'Lo regalo'], 'El coral es parte del arrecife. Su lugar es el mar.'],
      ['¿Qué ingrediente del bloqueador es mejor evitar?', ['Oxibenzona', 'Óxido de zinc', 'Óxido de titanio'], 'La oxibenzona le puede hacer daño al coral.'],
      ['¿Cómo usas menos bloqueador sin quemarte?', ['Con camiseta de manga larga', 'Mojándome seguido', 'Saliendo al mediodía'], 'La ropa te cubre y no suelta químicos en el agua.'],
      ['¿Por qué se pone blanco un coral?', ['Porque el agua está muy caliente', 'Porque está recién nacido', 'Porque le falta sal'], 'Con el calor expulsa las algas que le dan color y alimento.'],
      ['Ves un coral blanco. ¿Qué haces?', ['No lo toco y aviso', 'Lo limpio con la mano', 'Lo saco del agua'], 'Todavía puede recuperarse. Avísale a la autoridad ambiental.'],
      ['¿Cuántas especies del mar viven en los arrecifes?', ['Cerca de una de cada cuatro', 'Cerca de una de cada cien', 'Casi ninguna'], 'Son cerca de una cuarta parte, en menos del 1 % del océano.']
    ],
    fuentes: 'Ministerio de Ambiente de Colombia: arrecifes coralinos y recomendaciones de diciembre de 2026. NOAA y EPA: cómo proteger los arrecifes.'
  }];
  const curso = id => CURSOS.find(c => c.id === id);

  /* ---------- estrellas: se guardan en el celular y en la cuenta ---------- */
  const clave = () => 'wa_estrellas_' + (S.datos && S.datos.usuario.codigo || '');
  const mias = () => ls.get(clave(), {});            // { idCurso: aciertos }
  const de = id => estrellasPor(mias()[id] || 0);
  const total = () => CURSOS.reduce((n, c) => n + de(c.id), 0);
  let NUBE = null, nubeT = 0, tabTop = 'cap';
  async function sincronizar() {
    try {
      const r = await api('appCursos', S.token); if (!r || !r.ok) return;
      const m = mias(); let faltan = 0;
      for (const c of CURSOS) {
        const a = m[c.id] || 0, b = r.mios[c.id] || 0;
        if (a > b && estrellasPor(a)) { const g = await api('appExamen', S.token, c.id, a); if (g && g.ok) faltan++; }
        m[c.id] = Math.max(a, b);
      }
      ls.set(clave(), m);
      NUBE = faltan ? await api('appCursos', S.token) : r; nubeT = Date.now(); guardarTop();
    } catch (e) { /* sin señal: quedan en el celular y se envían después */ }
  }

  /* ---------- piezas ---------- */
  const estrella = (t, on, cls) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"${cls ? ` class="${cls}"` : ''}><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z" fill="${on ? '#f5c451' : '#555'}"/></svg>`;
  const fila = (n, t, cls) => `<span role="img" aria-label="${n} de 3 estrellas" style="display:inline-flex;gap:${t > 30 ? 10 : 3}px">${[0, 1, 2].map(i => estrella(t, i < n, cls && i < n ? cls : '')).join('')}</span>`;
  const css = document.createElement('style');
  css.textContent = `.apOp{display:block;width:100%;text-align:left;background:var(--card);border:2px solid transparent;border-radius:16px;padding:15px 16px;min-height:56px;font-size:17px;font-weight:600;line-height:1.3;color:var(--sand);cursor:pointer}
.apOp:disabled{cursor:default;opacity:.55}.apOp.si{border-color:var(--lime);opacity:1}.apOp.no{border-color:var(--red);opacity:1}
.apSeg{display:flex;gap:5px;flex:1}.apSeg i{flex:1;height:7px;border-radius:9px;background:#4a4a4a}.apSeg i.on{background:var(--aqua)}
.apPop{animation:apPop .5s cubic-bezier(.3,1.6,.5,1) both}.apPop:nth-child(2){animation-delay:.18s}.apPop:nth-child(3){animation-delay:.36s}
@keyframes apPop{from{transform:scale(0) rotate(-40deg)}to{transform:none}}@media (prefers-reduced-motion:reduce){.apPop{animation:none}}`;
  css.textContent += `.apPue{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;text-align:center}.apMed{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:19px}.apNom{font-size:14px;line-height:1.2;max-width:100%;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}`;
  document.head.appendChild(css);
  const barra = (i, n) => `<header class="top" style="gap:14px"><button class="ib back" id="apAtras" aria-label="Volver">${ic('back')}</button><span class="apSeg" role="img" aria-label="${i + 1} de ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span></header>`;
  const tabs = t => `<div role="tablist" class="row" style="background:var(--card);border-radius:999px;padding:4px;gap:0;margin-bottom:16px">${[['', 'Cursos'], ['top', 'Top']].map(x => `<a role="tab" aria-selected="${t === x[0]}" class="ch ${t === x[0] ? 'on' : ''}" href="#/aprende${x[0] ? '/' + x[0] : ''}" style="flex:1;justify-content:center;border:none">${x[1]}</a>`).join('')}</div>`;

  /* ---------- tarjeta de Inicio: los 3 primeros capitanes ---------- */
  /* Se guarda lo último visto para pintarla al instante; se vuelve a pedir pasados 10 minutos. */
  const guardarTop = () => { if (NUBE && NUBE.top) ls.set('wa_top3', NUBE.top.filter(x => x.cap).slice(0, 3).map(x => ({ nombre: x.nombre, estrellas: x.estrellas }))); };
  const MEDALLA = [['#f5c451', '#10303d'], ['#d5dde0', '#10303d'], ['#d9925a', '#10303d']];
  const top3 = () => {
    const l = ls.get('wa_top3', []);
    const puesto = i => { const x = l[i]; if (!x) return `<span class="apPue"><span class="disp apMed" style="border:2px dashed #7d8b90;color:#9fb0b6">${i + 1}</span><span class="apNom" style="color:#9fb0b6">¿Tú?</span></span>`;
      const pos = l.filter(y => y.estrellas > x.estrellas).length, m = MEDALLA[pos];
      return `<span class="apPue"><span class="disp apMed" style="background:${m[0]};color:${m[1]}">${pos + 1}</span><strong class="apNom" translate="no">${esc(x.nombre)}</strong><span class="row" style="gap:4px;font-weight:800;font-size:15px">${x.estrellas}${estrella(16, true)}</span></span>`; };
    return `<a href="#/aprende/top" style="display:block;margin-top:14px;padding:16px;border-radius:18px;background:#10303d;border:1.5px solid #e3b64a;color:var(--sand);text-decoration:none">
<span class="row" style="justify-content:space-between"><span><span style="display:block;font-size:13px;font-weight:700;color:#f5c451">Escuela Water Pro</span><span class="disp" style="font-size:19px;line-height:1.2">Top de capitanes</span></span>${estrella(34, true)}</span>
<span style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px">${[0, 1, 2].map(puesto).join('')}</span>
<span style="display:block;margin-top:14px;text-align:center;font-weight:700;font-size:15px;color:var(--aqua)">${l.length ? 'Haz un curso y gana estrellas' : 'Estrena el top: haz un curso'} →</span></a>`;
  };
  const montarTop3 = async () => {
    if (Date.now() - nubeT < 10 * 60e3) return;
    await sincronizar();
    const el = $('#top3'); if (el) el.innerHTML = top3();
  };

  /* ---------- pantallas ---------- */
  const lista = () => `${cab(NOMBRE, 'herramientas', `<span class="row" style="gap:6px;font-weight:800;font-size:18px">${estrella(24, true)}<span>${total()}</span></span>`)}<div class="pad">${tabs('')}<div class="list">
${CURSOS.map(c => `<a class="cd" href="#/aprende/${c.id}" style="display:block;padding:0;overflow:hidden;color:var(--sand);text-decoration:none">${D[c.portada].replace('border-radius:18px', 'border-radius:0;height:150px').replace('role=', 'preserveAspectRatio="xMidYMid slice" role=')}<span class="row" style="padding:14px 16px;justify-content:space-between"><span><strong style="display:block;font-size:19px">${c.titulo}</strong><span class="mut" style="font-size:14px">${c.sub}</span></span>${fila(de(c.id), 24)}</span></a>`).join('')}</div>
<p class="mut" style="font-size:13px;line-height:1.45;margin:16px 0 0">Son cursos para aprender. No reemplazan una licencia ni un certificado oficial.</p></div>`;

  const top = () => {
    const l = NUBE && NUBE.top ? NUBE.top.filter(x => tabTop === 'todos' || x.cap) : null;
    const filas = !l ? `<div class="empty" id="apVacio">Cargando el top…</div>` : !l.length ? `<div class="empty">Aún no hay nadie aquí.<br><span>Haz un curso y estrena el top.</span></div>`
      : `<div class="list" style="gap:8px">${l.slice(0, 20).map(x => { const pos = 1 + l.filter(y => y.estrellas > x.estrellas).length; return `<div class="cd row" style="padding:10px 14px;gap:12px;border:2px solid ${x.yo ? 'var(--aqua)' : 'transparent'}"><span class="disp" style="width:30px;text-align:center;font-size:${pos < 4 ? 24 : 17}px;color:${pos < 4 ? 'var(--gold)' : 'var(--muted)'}">${pos}</span><span style="flex:1;min-width:0"><strong translate="no" style="display:block;overflow-wrap:anywhere">${esc(x.nombre)}</strong>${tabTop === 'todos' && x.cap ? '<span class="mut" style="font-size:13px">Capitán</span>' : ''}</span><span class="row" style="gap:5px;font-weight:800;font-size:17px">${x.estrellas}${estrella(20, true)}</span></div>`; }).join('')}</div>`;
    const vis = !!(NUBE && NUBE.visible);
    return `${cab(NOMBRE, 'herramientas')}<div class="pad">${tabs('top')}
<div class="row" style="gap:8px;margin-bottom:14px">${[['cap', 'Capitanes'], ['todos', 'Todos']].map(x => `<button class="ch ${tabTop === x[0] ? 'on' : ''}" data-top="${x[0]}" aria-pressed="${tabTop === x[0]}">${x[1]}</button>`).join('')}</div>
${filas}
${NUBE ? `<button class="cd row" id="apVis" role="switch" aria-checked="${vis}" style="width:100%;margin-top:16px;border:none;color:inherit;text-align:left;cursor:pointer;gap:12px"><span style="flex:1"><strong style="display:block">Aparecer en el top</strong><span class="mut" style="font-size:14px">${vis ? 'Todos en la app ven tu nombre y tus estrellas.' : 'Ahora nadie ve tu nombre.'}</span></span><span aria-hidden="true" style="width:52px;height:30px;border-radius:99px;background:${vis ? 'var(--lime)' : '#666'};padding:3px;display:flex;justify-content:${vis ? 'flex-end' : 'flex-start'}"><i style="width:24px;height:24px;border-radius:50%;background:#fff"></i></span></button>` : ''}
<p class="mut" style="font-size:13px;line-height:1.45;margin:14px 0 0">Las estrellas muestran lo aprendido en los cursos, no la experiencia en el mar.</p></div>`;
  };

  let E = null;   // curso abierto: { id, paso, ex: { q, i, ok, elegida } }
  const mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nuevoExamen = c => ({ i: 0, ok: 0, elegida: null, q: mezclar(c.preguntas).slice(0, N_EXAMEN).map(p => ({ t: p[0], ops: mezclar(p[1]), ok: p[1][0], por: p[2] })) });

  const leccion = c => { const l = c.lecciones[E.paso], n = c.lecciones.length, fin = E.paso === n - 1; return `${barra(E.paso, n)}<div class="pad">${D[l[0]]}
<h1 class="t" style="margin:20px 0 10px">${l[1]}</h1><div style="font-size:18px;line-height:1.5">${l[2].split(/(?<=[.?]) /).map(f => `<p style="margin:0 0 8px">${f}</p>`).join('')}</div>
<button class="btn w" id="apSig" style="margin-top:14px;min-height:54px;font-size:15px">${fin ? 'Hacer el examen' : 'Siguiente'}</button>
${fin ? `<details class="det" style="margin-top:12px"><summary>Fuentes</summary><p class="mut" style="margin:0;font-size:14px;line-height:1.5">${c.fuentes}</p></details>` : ''}</div>`; };

  const pregunta = () => { const x = E.ex, q = x.q[x.i], r = x.elegida; return `${barra(x.i, N_EXAMEN)}<div class="pad">
<h1 style="margin:10px 0 18px;font-size:23px;line-height:1.3">${q.t}</h1><div class="list" style="gap:10px">${q.ops.map((o, k) => `<button class="apOp ${r == null ? '' : o === q.ok ? 'si' : k === r ? 'no' : ''}" data-op="${k}" ${r == null ? '' : 'disabled'}>${o}</button>`).join('')}</div>
<div aria-live="polite">${r == null ? '' : `<p style="margin:18px 0 0;font-size:17px;line-height:1.45"><strong style="display:block;color:${q.ops[r] === q.ok ? 'var(--lime)' : 'var(--coral)'}">${q.ops[r] === q.ok ? '¡Correcto!' : 'No era esa.'}</strong><span>${q.por}</span></p>`}</div>
${r == null ? '' : `<button class="btn w" id="apSig" style="margin-top:18px;min-height:54px;font-size:15px">${x.i === N_EXAMEN - 1 ? 'Ver mis estrellas' : 'Siguiente'}</button>`}</div>`; };

  const resultado = () => { const n = estrellasPor(E.ex.ok); return `<div class="pad" style="text-align:center;padding-top:calc(56px + env(safe-area-inset-top))"><div>${fila(n, 78, 'apPop')}</div>
<h1 class="t" style="margin:26px 0 8px;font-size:30px">${['¡Casi!', '¡Buen comienzo!', '¡Muy bien!', '¡Perfecto!'][n]}</h1><p style="margin:0;font-size:18px">${E.ex.ok} de ${N_EXAMEN} correctas</p>
<p class="mut" style="margin:10px 0 26px;font-size:16px;line-height:1.45">${n === 3 ? 'Ganaste todas las estrellas de este curso.' : n ? 'Repite el examen cuando quieras: cuenta tu mejor resultado.' : 'Con 3 correctas ganas tu primera estrella.'}</p>
<div class="list">${n < 3 ? `<button class="btn w" id="apOtra" style="min-height:54px;font-size:15px">Repetir el examen</button>` : ''}<a class="btn w ${n < 3 ? 'sec' : ''}" href="#/aprende/top" style="min-height:54px;font-size:15px">Ver el top</a><a href="#/aprende" style="padding:12px;color:var(--sand)">Volver a los cursos</a></div></div>`; };

  const abierto = arg => arg === 'top' || !!curso(arg);   // aquí se esconde la burbuja del Capitán: taparía los botones
  const vista = arg => {
    const c = curso(arg);
    if (!c) { E = null; return arg === 'top' ? top() : lista(); }
    if (!E || E.id !== arg) E = { id: arg, paso: 0, ex: null };
    return !E.ex ? leccion(c) : E.ex.i < N_EXAMEN ? pregunta() : resultado();
  };
  const montar = arg => {
    const c = curso(arg), pintar = subir => { $('#aprende').innerHTML = vista(arg); montar(arg); if (subir !== false) window.scrollTo(0, 0); };
    if (!c) {
      const aqui = () => location.hash.replace(/^#\/?/, '') === (arg ? 'aprende/' + arg : 'aprende');
      const eventos = () => {
        document.querySelectorAll('[data-top]').forEach(b => b.onclick = () => { tabTop = b.dataset.top; $('#aprende').innerHTML = vista(arg); eventos(); });
        const v = $('#apVis'); if (v) v.onclick = async () => { v.disabled = true;
          try { const r = await api('appCursosVisible', S.token, !NUBE.visible); if (!r.ok) throw new Error(r.error); NUBE = await api('appCursos', S.token); nubeT = Date.now(); guardarTop(); } catch (e) { toast(e.message); }
          if (aqui()) { $('#aprende').innerHTML = vista(arg); eventos(); } };
      };
      eventos();
      sincronizar().then(() => { if (!aqui()) return; if (NUBE || arg !== 'top') { $('#aprende').innerHTML = vista(arg); eventos(); } else { const v = $('#apVacio'); if (v) v.textContent = 'No pudimos cargar el top. Revisa tu señal.'; } });
      return;
    }
    const at = $('#apAtras'); if (at) at.onclick = () => { if (E.ex) { E.ex = null; pintar(); } else if (E.paso) { E.paso--; pintar(); } else location.hash = '#/aprende'; };
    document.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { const x = E.ex, q = x.q[x.i]; if (x.elegida != null) return; x.elegida = +b.dataset.op; if (q.ops[x.elegida] === q.ok) x.ok++; pintar(false); const s = $('#apSig'); s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    const s = $('#apSig'); if (s) s.onclick = () => {
      if (!E.ex) { if (E.paso < c.lecciones.length - 1) E.paso++; else E.ex = nuevoExamen(c); return pintar(); }
      E.ex.i++; E.ex.elegida = null;
      if (E.ex.i === N_EXAMEN) { const m = mias(); if (E.ex.ok > (m[c.id] || 0)) { m[c.id] = E.ex.ok; ls.set(clave(), m); } track('examen', c.id + ' ' + E.ex.ok + '/' + N_EXAMEN); sincronizar().then(() => JUEGO.gano('Gracias por aprender')); }
      pintar();
    };
    const o = $('#apOtra'); if (o) o.onclick = () => { E.ex = nuevoExamen(c); pintar(); };
  };
  return { top3, montarTop3, vista, montar, abierto, total, estrella, titulo: id => (CURSOS.find(c => c.id === id) || { titulo: '' }).titulo };
})();
