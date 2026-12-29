/**
 * Riesgos, zonas prohibidas y normas que conoce el Capitán Monkey (chat y voz).
 * Archivo "ZonasCapitan" del proyecto de Apps Script de Water App.
 * NO EDITAR A MANO: sale de app/riesgos.js con "node apps-script/generar_zonas.js".
 */
const REGLAS_ZONAS_CAPITAN = "RIESGOS, ZONAS PROHIBIDAS Y NORMAS PARA NAVEGAR (lista de Water App, revisada el 2026-12-28)\nCÓMO LA USAS\n- Este es tu tema más importante. Si preguntan por una ruta, riesgos, zonas prohibidas, lugares para evitar o dónde fondear, responde CONCRETO y con nombre propio, usando esta lista. No contestes con generalidades ni mandes a la persona a averiguar lo que ya está aquí.\n- Para eso puedes pasarte de las 5 frases: máximo 8 líneas cortas que empiecen con guion. Orden: primero lo PROHIBIDO, luego los peligros en el orden del viaje y al final las normas. Di qué hacer en cada uno (por dónde pasar, a qué velocidad, a qué distancia). Escoge solo lo que toca a su ruta o destino; en una llamada de voz, di los dos o tres más importantes y ofrece seguir.\n- Si no dice la ruta pero ya la habló antes en la conversación, usa esa.\n- Lo que dice SIN CONFIRMAR, dilo así: \"los navegantes reportan, sin confirmar\". Si la fuente es vieja o de temporada, di SIEMPRE el año y pide confirmar; nunca la des como norma vigente si dice POR CONFIRMAR.\n- NUNCA inventes zonas, bajos, naufragios, coordenadas, rumbos ni profundidades que no estén aquí. Si preguntan por un lugar que no está en la lista, di que todavía no tienes ese dato verificado y que lo consulte en la carta náutica de DIMAR y con la Capitanía de ese puerto o un capitán de la zona.\n- Nunca digas que una ruta es segura o que no tiene peligros: esta lista no trae todos los bajos y no tienes profundidades. Cierra con UNA sola frase que recuerde la carta náutica y la Capitanía.\n- Cita la fuente en pocas palabras solo cuando ayude a creer el dato (\"lo prohíbe Parques Nacionales\").";

const ZONAS_CAPITAN = [
 {
  "z": "Cartagena",
  "items": [
   {
    "t": "- [PELIGRO, SIN CONFIRMAR] Paso de Bocagrande: Un muro sumergido (la Escollera, de tiempos de la Colonia) cierra la entrada por Bocagrande. El paso para botes es angosto, unos 70 m, y está entre la boya verde E1 y la roja E2, que DIMAR puso en 2026. Las guías no coinciden en el fondo (2,6 m una y 3,5 m otra) y dicen que no es entrada oficial. Quien no lo conozca, de noche o con mar, debe entrar por Bocachica. (Fuente: Noonsite, entrada a Cartagena; DIMAR, Avisos a los Navegantes 157, feb 2026)"
   },
   {
    "t": "- [PELIGRO] Bancos de Salmedina: Bajo mar afuera, unas 4 millas al oeste de Tierra Bomba. Tiene faro y boyas cardinales al norte, sur, este y oeste: se rodea por fuera, nunca se cruza entre ellas. Las boyas fallan o se sueltan (en julio de 2026 hubo un aviso de boya a la deriva ahí), así que no te fíes solo de verlas. (Fuente: DIMAR, Lista de Luces 2015; DIMAR, Avisos a los Navegantes 161, jun 2026)"
   },
   {
    "t": "- [PELIGRO] Bajo de la Virgen: Bajo en la entrada de la bahía interna, donde está la estatua de la Virgen, entre los dos canales. Se pasa siguiendo las boyas, no cortando camino hacia la estatua. (Fuente: DIMAR, Lista de Luces 2015; Noonsite, entrada a Cartagena)"
   },
   {
    "t": "- [PELIGRO] Bajos Santa Cruz y Brujas: Bajos dentro de la bahía de Cartagena, hacia el lado de Mamonal, marcados con boyas. En la misma bahía hay dos peligros aislados con boya propia: Polvorines y La Tata. (Fuente: DIMAR, Lista de Luces 2015)"
   },
   {
    "t": "- [PELIGRO, SIN CONFIRMAR] Canal de Bocachica: Es la entrada de los buques grandes y mide unos 200 m de ancho a la altura de los fuertes. Un buque no puede frenar ni salirse: mantente a un lado y no le cruces la proa. DIMAR pide reportar la salida a Control de Tráfico Marítimo por VHF canal 16. (Fuente: Noonsite, entrada a Cartagena; DIMAR Cartagena, 2 abr 2023)"
   },
   {
    "t": "- [PELIGRO] Naufragio frente a Barú: Naufragio del ex ARC Quindío, al norte de Playa Blanca. Tenía boya propia en la Lista de Luces de 2015: hay que verificar en la carta si sigue igual. (Fuente: DIMAR, Lista de Luces 2015)"
   },
   {
    "t": "- [NORMA] Botes de un solo motor: POR CONFIRMAR si sigue vigente (avisos de temporada de 2022 y 2023; pregunta a la Capitanía si aplica a tu bote): con un solo motor solo se podía navegar hasta Tierra Bomba y para las Islas del Rosario DIMAR pedía mínimo dos motores. Regreso a muelle: 4:00 p. m. (Fuente: DIMAR Cartagena, 2 abr 2023)"
   }
  ]
 },
 {
  "z": "Barú e Islas del Rosario",
  "items": [
   {
    "t": "- [PROHIBIDO] Isla Tesoro: Zona intangible: prohibido visitar, transitar, fondear o desembarcar. Cubre la isla y el mar a 1,5 km por el sur y el occidente; por el norte y el oriente llega hasta el límite del Parque. Se pasa lejos. (Fuente: Parques Nacionales, Resolución 0160 de 2020 (plan de manejo); Parques Nacionales, Resolución 0273 de 2007)"
   },
   {
    "t": "- [PROHIBIDO] Isla Rosario: Ojo con el nombre: es la isla llamada Rosario, la más occidental, no todo el archipiélago. Zona intangible: prohibido visitar, transitar, fondear o desembarcar, desde la isla hasta donde el fondo llega a 30 metros. En diciembre de 2025 Parques multó con 204 millones de pesos a la empresa dueña de una embarcación que entró a Punta Casimba para una fiesta en la playa. (Fuente: Parques Nacionales, Resolución 0160 de 2020 (plan de manejo); Parques Nacionales, Resolución 0273 de 2007; Parques Nacionales, sanción del 15 dic 2025)"
   },
   {
    "t": "- [PROHIBIDO] Ciénaga del Mohán: En Barú. Prohibido visitarla, transitarla o fondear. (Fuente: Parques Nacionales, Resolución 0273 de 2007)"
   },
   {
    "t": "- [PROHIBIDO] Lagunas al sur de Isla Grande: Prohibido entrar con motor a las lagunas costeras del sur de Isla Grande. (Fuente: Parques Nacionales, Resolución 0273 de 2007)"
   },
   {
    "t": "- [PROHIBIDO] Motos acuáticas, gusanos y donas: Prohibidos en las Islas del Rosario, Playa Blanca y Cholón. (Fuente: Parques Nacionales, Resolución 0587 de 2017; DIMAR Cartagena, 2 abr 2023)"
   },
   {
    "t": "- [PELIGRO, SIN CONFIRMAR] Arrecifes al norte de Isla Grande: Hay dos arrecifes paralelos a la costa y el paso entre ellos es angosto; lo marca un poste de concreto torcido, difícil de ver. Varias boyas que salen en las cartas no existían en 2017. Se entra despacio, con sol alto y alguien en la proa mirando el color del agua, nunca de noche. Al occidente del fondeadero se pone bajito rápido. (Fuente: Noonsite, Islas del Rosario, dic 2017; Bitácora del velero Pitufa, 2012; Guía de navegantes de 2011 (C. Elson))"
   },
   {
    "t": "- [PELIGRO] Naufragio M/N Morgan: Naufragio al sur de la isla de Barú, reportado en marzo de 2025 (aviso 048), en el camino hacia San Bernardo. Está en 10°01,3' N, 75°43,7' W. DIMAR pide extremar la seguridad cerca; el aviso no dice a qué profundidad está. (Fuente: DIMAR, Avisos a los Navegantes 2025)"
   },
   {
    "t": "- [NORMA] Dónde fondear en el Parque: Solo en los sitios señalados y siempre en arena: anclar sobre coral o pasto marino está prohibido, igual que navegar donde el casco pueda tocar el fondo. Los sitios para veleros son: norte de Isla Grande (frente a la sede del Parque, frente a La Cocotera, ensenadas de Media Naranja y Las Mantas), entre Isleta e Isla No te Vendo, sur de Isla Naval y caño de la Guasa, y en Cholón el interior de la ciénaga y frente a La Playita. En los canales se va despacio, sin levantar ola. (Fuente: Parques Nacionales, Resolución 0273 de 2007)"
   },
   {
    "t": "- [NORMA] Playa Blanca: Hasta 50 m de la playa es solo de bañistas, de 50 a 120 m deportes sin motor, de 170 a 250 m está la franja de amarre en boyas, y el tránsito de botes va a más de 250 m. Por mar se entra de 8:00 a. m. a 12:00 m. y la última salida es a las 3:00 p. m. El 12 de diciembre de 2026 una lancha golpeó ahí a un bañista de 20 años. (Fuente: Parques Nacionales, Resolución 0587 de 2017; DIMAR, 14 dic 2026)"
   },
   {
    "t": "- [NORMA] Ciénaga de Cholón: Máximo 5 nudos para entrar, sin levantar ola. Ya fondeado: motor apagado, sin atracar en la zona de fondeo ni pasar gente de un bote a otro, música por debajo de 50 decibeles y nadie nadando por donde pasan las lanchas. La resolución de 2020 también prohíbe tomar alcohol ahí. Una guía de 2011, sin confirmar, avisa que el canal es muy angosto con un banco de arena a estribor entrando, y que algunas cartas electrónicas muestran mal la entrada. (Fuente: Capitanía de Cartagena, Resolución 0303 de 2020; Parques Nacionales, Resolución 0273 de 2007; Guía de navegantes de 2011 (C. Elson))"
   }
  ]
 },
 {
  "z": "Islas de San Bernardo",
  "items": [
   {
    "t": "- [PROHIBIDO] Isla Mangle: Zona intangible: prohibido visitar, transitar o fondear a menos de 1.000 metros de la isla. Está entre Tintipán y la costa. (Fuente: Parques Nacionales, Resolución 0160 de 2020 (plan de manejo); Parques Nacionales, Resolución 0273 de 2007)"
   },
   {
    "t": "- [PELIGRO, SIN CONFIRMAR] Arrecifes de Tintipán: Los arrecifes salen lejos de la isla, sobre todo por el norte, y navegantes de velero reportan que varias cartas electrónicas no los muestran completos. No se entra de noche ni sin alguien que conozca. (Fuente: Bitácora del velero Pitufa, 2012)"
   },
   {
    "t": "- [PELIGRO, SIN CONFIRMAR] Bajo de Punta San Bernardo: Una guía de 2011 avisa de un banco largo bajo el agua que sale de la punta hacia el sur y el oriente, y de un canal poco profundo entre Boquerón y la costa por donde pasan lanchas que conocen. Dale espacio y mira la sonda. (Fuente: Guía de navegantes de 2011 (C. Elson))"
   },
   {
    "t": "- [NORMA] Velocidad en San Bernardo: La Capitanía de Coveñas fijó máximo 5 nudos en el archipiélago y prohibió jet ski, gusanos y donas (aviso de junio de 2022; confirma que siga igual). Los veleros fondean solo en los sitios señalados: en Múcura frente a La Playita, a la sede del Parque o a Chupundún; al norte y sur del Islote; y al noroeste y suroeste de Tintipán. Nunca sobre coral. (Fuente: Capitanía de Coveñas, 24 jun 2022; Parques Nacionales, Resolución 0273 de 2007)"
   }
  ]
 },
 {
  "z": "Barranquilla y Atlántico",
  "items": [
   {
    "t": "- [PELIGRO] Bocas de Ceniza: El río Magdalena choca con el mar entre dos tajamares de piedra: ola corta y parada, corriente fuerte y rocas a los lados. En octubre de 2023 rescataron a 7 personas en una lancha recreativa que se quedó sin motor cerca del tajamar oriental, con fuerte oleaje. Se cruza de día, con motor confiable, ancla lista y chalecos puestos, y no con brisa fuerte. Por ahí entran buques grandes: escucha el canal 16. (Fuente: DIMAR, rescate del 9 oct 2023; Bitácora del velero Pitufa, 2012)"
   },
   {
    "t": "- [PELIGRO, SIN CONFIRMAR] Troncos frente al Magdalena: El río saca troncos, taruya y animales muertos mar afuera. Los veleros que pasan de noche se abren 12 a 14 millas de la boca. De día, mira el cambio de color del agua y baja la velocidad. (Fuente: Bitácora del velero Pitufa, 2012; Guía de navegantes de 2011 (C. Elson))"
   },
   {
    "t": "- [PELIGRO] Río Magdalena en Barranquilla: Hay un bajo rocoso que tenía boya de peligro aislado frente a la ciudad, cerca del puente (Lista de Luces de 2015). El fondo cambia con la sedimentación y la taruya tapa o mueve boyas. Los primeros 27 km del río los controla la Capitanía de Barranquilla. (Fuente: DIMAR, Lista de Luces 2015; DIMAR, 30 may 2025)"
   },
   {
    "t": "- [PELIGRO, SIN CONFIRMAR] Punta Hermosa y Puerto Velero: La barra de arena de la punta se mueve y las cartas viejas no la muestran bien (guía de 2011). Se entra dándole buen espacio a la punta y mirando la sonda; llama antes a la marina de Puerto Velero. (Fuente: Guía de navegantes de 2011 (C. Elson))"
   }
  ]
 },
 {
  "z": "Santa Marta y Tayrona",
  "items": [
   {
    "t": "- [PROHIBIDO] Cierres del Tayrona: El Parque suele cerrar tres veces al año: 1 al 15 de febrero, 1 al 15 de junio y 19 de octubre al 2 de noviembre (fechas de la resolución de 2024). Confirma las de este año con Parques. (Fuente: Parques Nacionales, Resolución 005 de 2024)"
   },
   {
    "t": "- [PELIGRO] Obstrucción en Pozos Colorados: Obstrucción bajo el agua en 11°08,7' N, 74°14,9' W, con unos 3,7 m de agua encima (aviso 121 de 2025). Pasa por fuera si tu bote cala o si hay ola. (Fuente: DIMAR, Avisos a los Navegantes 2025)"
   },
   {
    "t": "- [NORMA] Parque Tayrona: Máximo 5 nudos dentro del Parque. En las zonas de recuperación natural (entre ellas el mar alrededor de Isla Aguja) las embarcaciones de pasajeros no pueden llevar gente. Prohibida la pesca con arpón. En las zonas de recreación se fondea solo en los lugares indicados y con motor apagado. El costado oriental de Bahía Concha y Chengue está cerrado al turismo desde 2018 por ser sitio sagrado. Antes de ir, confirma con Parques a cuál bahía se puede entrar por mar. (Fuente: Parques Nacionales, Resolución 0234 de 2004)"
   },
   {
    "hasta": "2027-01-15",
    "t": "- [NORMA] Motos acuáticas en Santa Marta: Del 15 de diciembre de 2026 al 15 de enero de 2027 las motos acuáticas solo operan hasta las 4:00 p. m. y se alquilan a mayores de 18 años. (Fuente: DIMAR, 17 dic 2026)"
   }
  ]
 },
 {
  "z": "Todo el Caribe colombiano",
  "items": [
   {
    "t": "- [PELIGRO] Brisa de diciembre a marzo: En esta época soplan fuerte los alisios del nordeste. Barranquilla y La Guajira se ponen peor que Cartagena: del 15 al 18 de diciembre de 2026 DIMAR pronosticó hasta 48 km/h y olas de 2,3 m en Barranquilla, y hasta 26 km/h y 2,2 m en Cartagena. Mira siempre el pronóstico del día. (Fuente: DIMAR y CIOH, 15 dic 2026)"
   }
  ]
 }
];

/** Texto para el prompt. hoy: 'AAAA-MM-DD' (lo que tiene fecha de vencimiento deja de salir solo). */
function zonasCapitan_(hoy) {
  return REGLAS_ZONAS_CAPITAN + ZONAS_CAPITAN.map(z => {
    const it = z.items.filter(x => !x.hasta || !hoy || x.hasta >= hoy);
    return it.length ? '\n\n' + z.z.toUpperCase() + '\n' + it.map(x => x.t).join('\n') : '';
  }).join('');
}

/** Prueba en el editor (no toca a los usuarios): preguntas de riesgos como las que hacen los afiliados. */
function probarRiesgosCapitan() {
  CacheService.getScriptCache().remove('cap_ctx');
  let ctx = contextoCapitan_();
  if (ctx.indexOf(REGLAS_ZONAS_CAPITAN) < 0) ctx += '\n\n' + zonasCapitan_('');   // si CapitanApp.gs todavía no las incluye
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  const system = PROMPT_CAPITAN.replace(REGLA_VIEJA_PROVEEDORES_, REGLA_NUEVA_PROVEEDORES_) + '\n\n' + ctx + '\n\nEl afiliado con quien hablas se llama Paolo.';
  const casos = [
    ['Voy de la Marina Todomar en Cartagena a Rosario del Mar, en las Islas del Rosario', '¡Buena mar! Sal temprano y revisa el pronóstico.', 'Sé más explícito: riesgos, zonas prohibidas, lugares para evitar'],
    ['¿Qué riesgos hay de Marina de Barú a Isla Múcura?'],
    ['¿Puedo bajarme en Isla Tesoro a tomar unas fotos?'],
    ['¿Qué debo evitar saliendo por Bocas de Ceniza?'],
    ['¿Qué bajos hay cerca de Capurganá?'],
    ['¿Qué profundidad hay en la entrada de Cholón?']
  ];
  const res = UrlFetchApp.fetchAll(casos.map(c => ({
    url: 'https://api.anthropic.com/v1/messages', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: MODELO, max_tokens: 4000, output_config: { effort: 'medium' }, system: system, messages: c.map((t, i) => ({ role: i % 2 ? 'assistant' : 'user', content: t })) })
  })));
  res.forEach((r, i) => {
    const d = JSON.parse(r.getContentText());
    console.log('>>> ' + casos[i][casos[i].length - 1] + '\n' + ((d.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n') || r.getContentText().slice(0, 300)) + '\n' + JSON.stringify(d.usage));
  });
}
