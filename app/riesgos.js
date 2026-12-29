/* Water App · riesgos y zonas para navegar. ÚNICA fuente de estos datos:
   - la usa "Revisar mi ruta" (avisos cerca de la ruta y rodeo de las zonas prohibidas),
   - y de aquí sale apps-script/ZonasCapitan.gs, lo que saben el chat y la voz del Capitán
     (después de cambiar algo: node apps-script/generar_zonas.js).

   REGLA: nada entra sin fuente que se pueda citar. nivel:
     'oficial' = DIMAR, CIOH o Parques Nacionales · 'guia' = guía de navegantes o prensa, sin confirmar.
   tipo: 'prohibido' | 'peligro' | 'regla'.
   p + r: punto y radio de aviso en millas. evita: la ruta la rodea (radio en millas, o caja [latMin, latMax, lonMin, lonMax]).
   d: texto corto de la pantalla. mas: lo que sabe el Capitán (si falta, usa d). hasta: último día en que vale. */
const RIESGOS = (() => {
  const g = (gr, min) => +(gr + min / 60).toFixed(5), P = (a, b, c, d) => ({ lat: g(a, b), lon: -g(c, d) });
  const F = {
    plan: ['Parques Nacionales, Resolución 0160 de 2020 (plan de manejo)', 'https://www.parquesnacionales.gov.co/wp-content/uploads/2023/06/PLAN-DE-MANEJO-PNNCRYSB.pdf'],
    r273: ['Parques Nacionales, Resolución 0273 de 2007', 'https://www.parquesnacionales.gov.co/wp-content/uploads/2023/06/0273.pdf'],
    r587: ['Parques Nacionales, Resolución 0587 de 2017', 'https://parquesnacionales.gov.co/wp-content/uploads/2023/06/res_0587_playablanca.pdf'],
    multa: ['Parques Nacionales, sanción del 15 dic 2025', 'https://www.parquesnacionales.gov.co/wp-content/uploads/2025/12/RESOLUCION-NO.-20256530000865-DE-15-12-2025-SANCION-SOCIEDAD-VALMOL-EXP-013-DE-2023-PNN-CRSB.pdf'],
    cholon: ['Capitanía de Cartagena, Resolución 0303 de 2020', 'https://www.dimar.mil.co/dimar-expide-medidas-de-seguridad-para-el-transito-de-embarcaciones-y-banistas-en-la-cienaga-de'],
    dimar23: ['DIMAR Cartagena, 2 abr 2023', 'https://www.dimar.mil.co/print/pdf/node/5106'],
    luces: ['DIMAR, Lista de Luces 2015', 'https://www.ibiblio.org/lighthouse/resources/Lista_de_Luces2015.pdf'],
    av157: ['DIMAR, Avisos a los Navegantes 157, feb 2026', 'https://cioh.dimar.mil.co/cartas_nauticas/getcartas/images/Notice/157_2026.pdf'],
    av161: ['DIMAR, Avisos a los Navegantes 161, jun 2026', 'https://cioh.dimar.mil.co/cartas_nauticas/getcartas/Notice/161_2026.pdf'],
    av25: ['DIMAR, Avisos a los Navegantes 2025', 'https://cioh.dimar.mil.co/cartas_nauticas/getcartas/images/Notice/Notice_to_Mariners_Anual_2025.pdf'],
    covenas: ['Capitanía de Coveñas, 24 jun 2022', 'https://www.dimar.mil.co/node/4739/printable/print'],
    ceniza: ['DIMAR, rescate del 9 oct 2023', 'https://www.dimar.mil.co/node/5363/printable/print'],
    boyasBaq: ['DIMAR, 30 may 2025', 'https://www.dimar.mil.co/print/pdf/node/6734'],
    playab: ['DIMAR, 14 dic 2026', 'https://www.dimar.mil.co/node/7547/printable/print'],
    finAno: ['DIMAR, 17 dic 2026', 'https://www.dimar.mil.co/print/pdf/node/7550'],
    viento: ['DIMAR y CIOH, 15 dic 2026', 'https://www.dimar.mil.co/comunicado-de-prensa-419'],
    tay: ['Parques Nacionales, Resolución 0234 de 2004', 'https://old.parquesnacionales.gov.co/portal/wp-content/uploads/2013/12/234.pdf'],
    tayC: ['Parques Nacionales, Resolución 005 de 2024', 'https://www.parquesnacionales.gov.co/wp-content/uploads/2024/01/Resolucion-No.-005-de-04-de-enero-de-2024-cierres-temporales-y-se-prohibe-el-ingreso-de-visitantes-PNN-Tayrona.pdf'],
    noonC: ['Noonsite, entrada a Cartagena', 'https://www.noonsite.com/report/approaches-to-cartagena/'],
    noonR: ['Noonsite, Islas del Rosario, dic 2017', 'https://noonsite.com/place/colombia/off-lying-islands-caribbean/islas-del-rossario/view/docking'],
    elson: ['Guía de navegantes de 2011 (C. Elson)', 'https://www.noonsite.com/wp-content/uploads/2018/10/Caribbean-Coast-of-Colombia-Guide_2011_CElson.pdf'],
    pitufa: ['Bitácora del velero Pitufa, 2012', 'https://pitufa.at/caribbean-coast-of-colombia']
  };
  const L = [
    // ---------- Cartagena ----------
    { z: 'Cartagena', n: 'Paso de Bocagrande', tipo: 'peligro', nivel: 'guia', enPantalla: true, f: ['noonC', 'av157'], p: { lat: 10.3895, lon: -75.5714 }, r: 0.4,
      d: 'Hay un muro sumergido. El paso es angosto (unos 70 m) y no es entrada oficial. Si no lo conoces, entra por Bocachica.',
      mas: 'Un muro sumergido (la Escollera, de tiempos de la Colonia) cierra la entrada por Bocagrande. El paso para botes es angosto, unos 70 m, y está entre la boya verde E1 y la roja E2, que DIMAR puso en 2026. Las guías no coinciden en el fondo (2,6 m una y 3,5 m otra) y dicen que no es entrada oficial. Quien no lo conozca, de noche o con mar, debe entrar por Bocachica.' },
    { z: 'Cartagena', n: 'Bancos de Salmedina', tipo: 'peligro', nivel: 'oficial', f: ['luces', 'av161'], p: P(10, 22.7, 75, 39.4), r: 2.6, evita: [g(10, 21.9), g(10, 23.1), -g(75, 41.35), -g(75, 38.2)],
      d: 'Bajo mar afuera, al oeste de Tierra Bomba. No cruces entre sus boyas cardinales: rodéalas.',
      mas: 'Bajo mar afuera, unas 4 millas al oeste de Tierra Bomba. Tiene faro y boyas cardinales al norte, sur, este y oeste: se rodea por fuera, nunca se cruza entre ellas. Las boyas fallan o se sueltan (en julio de 2026 hubo un aviso de boya a la deriva ahí), así que no te fíes solo de verlas.' },
    { z: 'Cartagena', n: 'Bajo de la Virgen', tipo: 'peligro', nivel: 'oficial', f: ['luces'], p: P(10, 23.8, 75, 32.52), r: 0.35,
      d: 'Bajo junto a la estatua de la Virgen, entre los dos canales de la bahía interna. Sigue las boyas.',
      mas: 'Bajo en la entrada de la bahía interna, donde está la estatua de la Virgen, entre los dos canales. Se pasa siguiendo las boyas, no cortando camino hacia la estatua.' },
    { z: 'Cartagena', n: 'Bajos Santa Cruz y Brujas', tipo: 'peligro', nivel: 'oficial', f: ['luces'], p: P(10, 20.0, 75, 31.3), r: 0.8,
      d: 'Bajos dentro de la bahía externa, marcados con boyas. No cortes camino por ahí.',
      mas: 'Bajos dentro de la bahía de Cartagena, hacia el lado de Mamonal, marcados con boyas. En la misma bahía hay dos peligros aislados con boya propia: Polvorines y La Tata.' },
    { z: 'Cartagena', n: 'Canal de Bocachica', tipo: 'peligro', nivel: 'guia', f: ['noonC', 'dimar23'], p: { lat: 10.3185, lon: -75.5830 }, r: 0.6,
      d: 'Entrada de los buques grandes, de unos 200 m de ancho. No te atravieses y escucha el canal 16.',
      mas: 'Es la entrada de los buques grandes y mide unos 200 m de ancho a la altura de los fuertes. Un buque no puede frenar ni salirse: mantente a un lado y no le cruces la proa. DIMAR pide reportar la salida a Control de Tráfico Marítimo por VHF canal 16.' },
    { z: 'Cartagena', n: 'Naufragio frente a Barú', tipo: 'peligro', nivel: 'oficial', f: ['luces'], p: P(10, 15.78, 75, 35.91), r: 0.5,
      d: 'Naufragio del ex ARC Quindío, marcado con boya en la lista de 2015. Verifica en la carta si sigue igual.',
      mas: 'Naufragio del ex ARC Quindío, al norte de Playa Blanca. Tenía boya propia en la Lista de Luces de 2015: hay que verificar en la carta si sigue igual.' },
    { z: 'Cartagena', n: 'Botes de un solo motor', tipo: 'regla', nivel: 'oficial', f: ['dimar23'],
      d: '', mas: 'POR CONFIRMAR si sigue vigente (avisos de temporada de 2022 y 2023; pregunta a la Capitanía si aplica a tu bote): con un solo motor solo se podía navegar hasta Tierra Bomba y para las Islas del Rosario DIMAR pedía mínimo dos motores. Regreso a muelle: 4:00 p. m.' },
    // ---------- Barú e Islas del Rosario ----------
    { z: 'Barú e Islas del Rosario', n: 'Isla Tesoro', tipo: 'prohibido', nivel: 'oficial', f: ['plan', 'r273'], p: { lat: 10.2350, lon: -75.7391 }, r: 1.3, evita: 1.0,
      d: 'Zona intangible del Parque: no se puede entrar, pasear ni fondear. Llega a 1,5 km de la isla por el sur y el oeste, y más por el norte y el este.',
      mas: 'Zona intangible: prohibido visitar, transitar, fondear o desembarcar. Cubre la isla y el mar a 1,5 km por el sur y el occidente; por el norte y el oriente llega hasta el límite del Parque. Se pasa lejos.' },
    { z: 'Barú e Islas del Rosario', n: 'Isla Rosario', tipo: 'prohibido', nivel: 'oficial', f: ['plan', 'r273', 'multa'], p: { lat: 10.1675, lon: -75.7985 }, r: 1.0, evita: 0.7,
      d: 'Zona intangible del Parque: no se puede entrar ni fondear. Es la isla llamada Rosario, no todo el archipiélago. En 2025 multaron a un bote con 204 millones.',
      mas: 'Ojo con el nombre: es la isla llamada Rosario, la más occidental, no todo el archipiélago. Zona intangible: prohibido visitar, transitar, fondear o desembarcar, desde la isla hasta donde el fondo llega a 30 metros. En diciembre de 2025 Parques multó con 204 millones de pesos a la empresa dueña de una embarcación que entró a Punta Casimba para una fiesta en la playa.' },
    { z: 'Barú e Islas del Rosario', n: 'Ciénaga del Mohán', tipo: 'prohibido', nivel: 'oficial', f: ['r273'],
      d: '', mas: 'En Barú. Prohibido visitarla, transitarla o fondear.' },
    { z: 'Barú e Islas del Rosario', n: 'Lagunas al sur de Isla Grande', tipo: 'prohibido', nivel: 'oficial', f: ['r273'], p: { lat: 10.1745, lon: -75.7370 }, r: 0.4,
      d: 'A las lagunas costeras del sur de Isla Grande no se entra con motor.',
      mas: 'Prohibido entrar con motor a las lagunas costeras del sur de Isla Grande.' },
    { z: 'Barú e Islas del Rosario', n: 'Motos acuáticas, gusanos y donas', tipo: 'prohibido', nivel: 'oficial', f: ['r587', 'dimar23'],
      d: '', mas: 'Prohibidos en las Islas del Rosario, Playa Blanca y Cholón.' },
    { z: 'Barú e Islas del Rosario', n: 'Dónde fondear en el Parque', tipo: 'regla', nivel: 'oficial', f: ['r273'], p: { lat: 10.1800, lon: -75.7400 }, r: 1.6,
      d: 'Solo en los sitios señalados y sobre arena. Prohibido anclar en coral o pasto marino.',
      mas: 'Solo en los sitios señalados y siempre en arena: anclar sobre coral o pasto marino está prohibido, igual que navegar donde el casco pueda tocar el fondo. Los sitios para veleros son: norte de Isla Grande (frente a la sede del Parque, frente a La Cocotera, ensenadas de Media Naranja y Las Mantas), entre Isleta e Isla No te Vendo, sur de Isla Naval y caño de la Guasa, y en Cholón el interior de la ciénaga y frente a La Playita. En los canales se va despacio, sin levantar ola.' },
    { z: 'Barú e Islas del Rosario', n: 'Arrecifes al norte de Isla Grande', tipo: 'peligro', nivel: 'guia', f: ['noonR', 'pitufa', 'elson'], p: { lat: 10.1845, lon: -75.7415 }, r: 0.8,
      d: 'Dos arrecifes paralelos a la costa con un paso angosto. Entra despacio, con sol alto y alguien mirando el fondo en la proa.',
      mas: 'Hay dos arrecifes paralelos a la costa y el paso entre ellos es angosto; lo marca un poste de concreto torcido, difícil de ver. Varias boyas que salen en las cartas no existían en 2017. Se entra despacio, con sol alto y alguien en la proa mirando el color del agua, nunca de noche. Al occidente del fondeadero se pone bajito rápido.' },
    { z: 'Barú e Islas del Rosario', n: 'Playa Blanca', tipo: 'regla', nivel: 'oficial', f: ['r587', 'playab'], p: { lat: 10.2243, lon: -75.6130 }, r: 0.7,
      d: 'Los bañistas mandan: los botes van a más de 250 m de la playa y se amarran en sus boyas. Por mar se entra de 8 a. m. a 12 m. y se sale a más tardar a las 3 p. m.',
      mas: 'Hasta 50 m de la playa es solo de bañistas, de 50 a 120 m deportes sin motor, de 170 a 250 m está la franja de amarre en boyas, y el tránsito de botes va a más de 250 m. Por mar se entra de 8:00 a. m. a 12:00 m. y la última salida es a las 3:00 p. m. El 12 de diciembre de 2026 una lancha golpeó ahí a un bañista de 20 años.' },
    { z: 'Barú e Islas del Rosario', n: 'Ciénaga de Cholón', tipo: 'regla', nivel: 'oficial', f: ['cholon', 'r273'], p: { lat: 10.1632, lon: -75.6647 }, r: 0.9,
      d: 'Máximo 5 nudos para entrar y sin levantar ola. Motor apagado mientras estés fondeado.',
      mas: 'Máximo 5 nudos para entrar, sin levantar ola. Ya fondeado: motor apagado, sin atracar en la zona de fondeo ni pasar gente de un bote a otro, música por debajo de 50 decibeles y nadie nadando por donde pasan las lanchas. La resolución de 2020 también prohíbe tomar alcohol ahí.',
      porRevisar: 'Una guía de 2011, sin confirmar, avisa que el canal es muy angosto con un banco de arena a estribor entrando, y que algunas cartas electrónicas muestran mal la entrada. (Fuente: Guía de navegantes de 2011, C. Elson)' },
    { z: 'Barú e Islas del Rosario', n: 'Naufragio M/N Morgan', tipo: 'peligro', nivel: 'oficial', f: ['av25'], p: P(10, 1.3, 75, 43.6834), r: 1.5,
      d: 'Naufragio al sur de Barú (aviso 048 de 2025). Pasa lejos y con cuidado.',
      mas: 'Naufragio al sur de la isla de Barú, reportado en marzo de 2025 (aviso 048), en el camino hacia San Bernardo. Está en 10°01,3\' N, 75°43,7\' W. DIMAR pide extremar la seguridad cerca; el aviso no dice a qué profundidad está.' },
    // ---------- San Bernardo ----------
    { z: 'Islas de San Bernardo', n: 'Isla Mangle', tipo: 'prohibido', nivel: 'oficial', f: ['plan', 'r273'], p: { lat: 9.7638, lon: -75.7882 }, r: 0.9, evita: 0.7,
      d: 'Zona intangible del Parque: no se puede entrar ni fondear a menos de 1.000 m de la isla.',
      mas: 'Zona intangible: prohibido visitar, transitar o fondear a menos de 1.000 metros de la isla. Está entre Tintipán y la costa.' },
    { z: 'Islas de San Bernardo', n: 'Velocidad en San Bernardo', tipo: 'regla', nivel: 'oficial', f: ['covenas', 'r273'], p: { lat: 9.7850, lon: -75.8580 }, r: 2.5,
      d: 'Máximo 5 nudos en el archipiélago. Prohibidos jet ski, gusanos y donas.',
      mas: 'La Capitanía de Coveñas fijó máximo 5 nudos en el archipiélago y prohibió jet ski, gusanos y donas (aviso de junio de 2022; confirma que siga igual). Los veleros fondean solo en los sitios señalados: en Múcura frente a La Playita, a la sede del Parque o a Chupundún; al norte y sur del Islote; y al noroeste y suroeste de Tintipán. Nunca sobre coral.' },
    { z: 'Islas de San Bernardo', n: 'Arrecifes de Tintipán', tipo: 'peligro', nivel: 'guia', f: ['pitufa'], p: { lat: 9.8050, lon: -75.8450 }, r: 1.6,
      d: 'Los arrecifes salen lejos de la isla, sobre todo por el norte. No te acerques sin alguien que conozca.',
      mas: 'Los arrecifes salen lejos de la isla, sobre todo por el norte, y navegantes de velero reportan que varias cartas electrónicas no los muestran completos. No se entra de noche ni sin alguien que conozca.' },
    { z: 'Islas de San Bernardo', n: 'Bajo de Punta San Bernardo', tipo: 'peligro', nivel: 'guia', f: ['elson'], p: { lat: 9.6900, lon: -75.6900 }, r: 2,
      d: 'Una guía de 2011 avisa de un banco largo que sale de la punta hacia el sur. Dale espacio y mira la sonda.',
      mas: 'Una guía de 2011 avisa de un banco largo bajo el agua que sale de la punta hacia el sur y el oriente, y de un canal poco profundo entre Boquerón y la costa por donde pasan lanchas que conocen. Dale espacio y mira la sonda.' },
    // ---------- Barranquilla ----------
    { z: 'Barranquilla y Atlántico', n: 'Bocas de Ceniza', tipo: 'peligro', nivel: 'oficial', f: ['ceniza'], p: { lat: 11.107, lon: -74.853 }, r: 1.2,
      d: 'El río choca con el mar: ola corta, corriente fuerte, rocas de los tajamares y troncos. Crúzala de día y con la proa a la ola.',
      mas: 'El río Magdalena choca con el mar entre dos tajamares de piedra: ola corta y parada, corriente fuerte y rocas a los lados. En octubre de 2023 rescataron a 7 personas en una lancha recreativa que se quedó sin motor cerca del tajamar oriental, con fuerte oleaje. Se cruza de día, con motor confiable, ancla lista y chalecos puestos, y no con brisa fuerte. Por ahí entran buques grandes: escucha el canal 16.' },
    { z: 'Barranquilla y Atlántico', n: 'Troncos frente al Magdalena', tipo: 'peligro', nivel: 'guia', f: ['pitufa', 'elson'], p: { lat: 11.17, lon: -74.87 }, r: 6,
      d: 'El río saca troncos y taruya mar afuera. No pases de noche cerca de la boca.',
      mas: 'El río saca troncos, taruya y animales muertos mar afuera. Los veleros que pasan de noche se abren 12 a 14 millas de la boca. De día, mira el cambio de color del agua y baja la velocidad.' },
    { z: 'Barranquilla y Atlántico', n: 'Río Magdalena en Barranquilla', tipo: 'peligro', nivel: 'oficial', f: ['luces', 'boyasBaq'], p: P(10, 57.27, 74, 45.44), r: 0.6,
      d: 'Bajo rocoso marcado con boya en la lista de 2015. La taruya tapa boyas: ve despacio y mira la carta.',
      mas: 'Hay un bajo rocoso que tenía boya de peligro aislado frente a la ciudad, cerca del puente (Lista de Luces de 2015). El fondo cambia con la sedimentación y la taruya tapa o mueve boyas. Los primeros 27 km del río los controla la Capitanía de Barranquilla.' },
    { z: 'Barranquilla y Atlántico', n: 'Punta Hermosa y Puerto Velero', tipo: 'peligro', nivel: 'guia', f: ['elson'], p: P(10, 56.6, 75, 2.9), r: 1.5,
      d: 'La barra de arena se mueve y las cartas viejas no la muestran bien. Entra por fuera y mirando la sonda.',
      mas: 'La barra de arena de la punta se mueve y las cartas viejas no la muestran bien (guía de 2011). Se entra dándole buen espacio a la punta y mirando la sonda; llama antes a la marina de Puerto Velero.' },
    // ---------- Santa Marta ----------
    { z: 'Santa Marta y Tayrona', n: 'Parque Tayrona', tipo: 'regla', nivel: 'oficial', f: ['tay'], p: { lat: 11.3300, lon: -74.1200 }, r: 5,
      d: 'Máximo 5 nudos. Hay zonas donde no pueden entrar botes con pasajeros. Confirma con Parques a qué bahía puedes ir.',
      mas: 'Máximo 5 nudos dentro del Parque. En las zonas de recuperación natural (entre ellas el mar alrededor de Isla Aguja) las embarcaciones de pasajeros no pueden llevar gente. Prohibida la pesca con arpón. En las zonas de recreación se fondea solo en los lugares indicados y con motor apagado. El costado oriental de Bahía Concha y Chengue está cerrado al turismo desde 2018 por ser sitio sagrado. Antes de ir, confirma con Parques a cuál bahía se puede entrar por mar.' },
    { z: 'Santa Marta y Tayrona', n: 'Cierres del Tayrona', tipo: 'prohibido', nivel: 'oficial', f: ['tayC'],
      d: '', mas: 'El Parque suele cerrar tres veces al año: 1 al 15 de febrero, 1 al 15 de junio y 19 de octubre al 2 de noviembre (fechas de la resolución de 2024). Confirma las de este año con Parques.' },
    { z: 'Santa Marta y Tayrona', n: 'Obstrucción en Pozos Colorados', tipo: 'peligro', nivel: 'oficial', f: ['av25'], p: P(11, 8.655, 74, 14.87), r: 0.8,
      d: 'Obstrucción bajo el agua con unos 3,7 m encima (aviso 121 de 2025). También es zona de buques fondeados.',
      mas: 'Obstrucción bajo el agua en 11°08,7\' N, 74°14,9\' W, con unos 3,7 m de agua encima (aviso 121 de 2025). Pasa por fuera si tu bote cala o si hay ola.' },
    { z: 'Santa Marta y Tayrona', n: 'Motos acuáticas en Santa Marta', tipo: 'regla', nivel: 'oficial', f: ['finAno'], hasta: '2027-01-15',
      d: '', mas: 'Del 15 de diciembre de 2026 al 15 de enero de 2027 las motos acuáticas solo operan hasta las 4:00 p. m. y se alquilan a mayores de 18 años.' },
    // ---------- Todo el Caribe ----------
    { z: 'Todo el Caribe colombiano', n: 'Brisa de diciembre a marzo', tipo: 'peligro', nivel: 'oficial', f: ['viento'],
      d: '', mas: 'En esta época soplan fuerte los alisios del nordeste. Barranquilla y La Guajira se ponen peor que Cartagena: del 15 al 18 de diciembre de 2026 DIMAR pronosticó hasta 48 km/h y olas de 2,3 m en Barranquilla, y hasta 26 km/h y 2,2 m en Cartagena. Mira siempre el pronóstico del día.' }
  ];
  L.forEach(x => { x.fuentes = x.f.map(k => ({ n: F[k][0], u: F[k][1] })); });
  const ORDEN = { prohibido: 0, peligro: 1, regla: 2 }, ROTULO = { prohibido: 'PROHIBIDO', peligro: 'PELIGRO', regla: 'NORMA' };
  /* Paolo, 28 dic 2026: se publica solo lo oficial. Lo de nivel 'guia' (y porRevisar) espera a que lo revise un capitán:
     cuando lo apruebe, poner su fuente y nivel, o quitarlo. enPantalla: aviso que ya estaba publicado en Revisar mi ruta. */
  const publicados = L.filter(x => x.nivel === 'oficial');
  const vigentes = hoy => L.filter(x => (x.nivel === 'oficial' || x.enPantalla) && (!x.hasta || x.hasta >= hoy));
  return { LISTA: L, publicados, ORDEN, ROTULO, vigentes, revisado: '2026-12-28' };
})();
if (typeof module !== 'undefined') module.exports = RIESGOS;
