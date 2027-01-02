/**
 * El Capitán Monkey conoce Water App en vivo.
 * Archivo "CapitanApp" del proyecto de Apps Script de Water App.
 *
 * contextoCapitan_() arma, con la hoja en vivo, lo que el Capitán debe saber en cada mensaje:
 *   - cómo funciona la app (pantallas, botones y dónde está cada cosa),
 *   - los proveedores activos (certificados o en proceso) con categoría, ciudad, servicios y contacto,
 *   - los capitanes (los "Ocupado" salen sin contacto: no se roban capitanes),
 *   - los productos de la Tienda si ya hay.
 *   - los riesgos, zonas prohibidas y normas para navegar, con su fuente (ZonasCapitan.gs).
 * Lo usan chatCapitan (Código.gs) en cada mensaje y appLlamada (Voz.gs), que pone al día el prompt
 * del agente de voz de ElevenLabs cuando cambian los datos.
 * Se guarda 5 minutos en caché; un proveedor nuevo aparece en el Capitán en máximo 5 minutos.
 */

const CAP_APP_INICIO = '=== WATER APP EN VIVO ===';
const CAP_APP_FIN = '=== FIN WATER APP EN VIVO ===';

const GUIA_APP_CAPITAN = `CÓMO FUNCIONA WATER APP (lo que existe HOY; no inventes otras funciones)
- Se abre en waterpro.com.co/app (se instala como app en el celular). Abajo están las pestañas Home, Directorio, Crew (el botón dorado del centro, la red social), Tools y Map (la pestaña Tienda aparece cuando haya productos). Usa esos nombres al guiar a la persona: lo que en este texto se llama Inicio es Home, Herramientas es Tools y Reservas es Bookings (se abre desde Directorio). Arriba a la derecha están el botón rojo SOS, la campana de avisos y el ícono de Mi perfil. Tú, el Capitán, estás en el chat (burbuja flotante con tu foto abajo a la derecha) y también se puede hablar contigo por llamada de voz (botón de teléfono arriba en el chat).
- Daily challenge: en Home hay una pregunta al día (luces, pitos, boyas, banderas, nudos, peces, quién da paso y radio). Acertar da 2 puntos y responder 1; cada 7 días seguidos, 5 más. La racha se cuenta por responder, no por acertar. Después de responder se puede practicar sin límite y sin puntos.
- INICIO: arriba el botón "Map" (una sola pantalla con el mapa en vivo, brújula, velocidad, "Anclé" y SOS; se usa sin zarpar, y si hay un viaje activo suma cuánto falta, la hora de llegada y "Ya llegué"); debajo dos botones grandes, "Proveedores certificados" (abre el Directorio) y "Necesito un capitán" (abre Capitanes); luego el clima del día con la escala Douglas, una fila con Revisar ruta, Checklist, Bitácora y Seguridad, y la tarjeta de socio fundador para invitar a la tripulación y compartir en historias. Arriba hay una línea "Prelanzamiento: ¿qué te hace falta?" que abre el buzón de sugerencias.
- DIRECTORIO: arriba dos cajas, Proveedores y Capitanes. Tiene un buscador ("Busca proveedor, servicio o ciudad") y filtros por categoría. Los Water Pro Certified salen primero. Al tocar un proveedor se abre su perfil con botones de WhatsApp, Llamar, Correo, Web e Instagram, y se puede calificar con anclas (de 1 a 5). Abajo está "Inscribir mi empresa" para quien tenga un negocio náutico (puede inscribir varias).
- CAPITANES (botón "Necesito un capitán" en Inicio, o Directorio > Capitanes): se elige la ciudad y se ve cada capitán con foto, experiencia, zona y botón "Contratar por WhatsApp". Un capitán "Ocupado" aparece pero sin contacto. Si la persona es capitán, se inscribe en waterpro.com.co/capitan.
- RUTAS DE LA GENTE (Map → Rutas, o Herramientas → Rutas de la gente): cualquiera traza su ruta tocando el mapa, le pone nombre y la comparte con todos o solo con un enlace; las de los demás se pueden navegar, compartir por WhatsApp y calificar. Las hacen los usuarios y nadie las ha verificado: no las recomiendes como seguras.
- HERRAMIENTAS: Reporte del tiempo (viento, oleaje y pronóstico por horas), Revisar mi ruta (no hace falta tener un bote ni saber sus datos: basta elegir salida y destino para ver la ruta y el mar. Quien tiene botes guardados en "My boats" escoge en cuál va; quien no, puede decir ahí mismo en qué va, sin guardarlo. La velocidad y el gasto son opcionales: si no los sabe, la app calcula con una velocidad aproximada. La velocidad de crucero va en nudos y el combustible en galones de EE. UU. (gasto en galones por hora, tanque en galones): habla en esas unidades. Se elige salida y destino escribiendo el club, marina, playa o isla, o marcando el punto en el mapa; muestra el mapa con la ruta sugerida por el agua, distancia, rumbo, tiempo, mejor hora para salir, el mar por tramos con la escala Douglas, dónde tanquear y cuánto combustible llevar; también se puede avisar el plan por WhatsApp o llevar la ruta al GPS; y con "Voy a zarpar" se elige a quién avisar, entre los contactos de emergencia y "Mi gente" (personas con Water App que aceptaron la invitación), y ellos ven en vivo hacia dónde va y por dónde va hasta que toque "Ya llegué"; también se puede mandar el enlace por WhatsApp, y si activa el SOS durante el viaje les avisa a los elegidos y a los contactos de emergencia; a la hora prevista la app pregunta "¿Ya llegaste?" y se responde "Ya llegué" o "Me demoro más"; si una hora después no ha respondido, les llega un aviso a sus contactos de emergencia y a los elegidos con la última posición, y desde ese aviso un contacto de emergencia puede pedir ayuda a todos los usuarios si la persona lo aceptó al zarpar; a Guardacostas no le llega nada: hay que llamar al 146; la posición solo se actualiza con la app abierta y la pantalla encendida), Map (también está en Inicio; el mapa con tu ubicación en vivo, brújula, velocidad, rumbo y coordenadas; con "Marcar punto" cualquiera marca un peligro, fondeadero, muelle, sitio de pesca u otro y lo ven todos; esos puntos los ponen los afiliados y nadie los ha verificado, y tú no los puedes ver; al tocar un punto, una marina o cualquier parte del mapa sale "Ir hacia allá", que abre la ruta con ese destino ya puesto y saliendo de donde está la persona), Alarma de ancla (en Map se toca "Anclé" y luego "Anclé aquí" cuando el ancla llega al fondo, se pone cuántos metros de cabo o cadena se soltaron y suena una alarma si el bote se sale del límite; SOLO vigila con la app abierta y la pantalla encendida, el GPS puede fallar varios metros y no reemplaza la guardia: dilo siempre que la recomiendes), Checklist antes de zarpar, Bitácora del bote (Tools > Bitácora: con un toque se anota Zarpó (salió), Arribó (volvió), Tanqueó, Lavada, Arreglo, Daño, Testigo prendido o Compra, con fotos y facturas. En Testigo prendido se escoge qué luz del tablero prendió, en qué motor y el código de error que muestra; queda en "Qué está malo" y también se puede marcar al arribar. El dueño invita a su capitán y a su marina en "Quién lleva la bitácora", y los tres anotan en el mismo bote; el dueño ve todo. Al anotar que zarpó o arribó se toman 6 fotos del bote, guiadas (de frente, de atrás, cada lado y las dos cubiertas), que se pueden comparar con las anteriores; no son obligatorias. Al volver pregunta si hay alguna novedad. Un daño queda en "Qué está malo", a la vista de los tres, hasta que se anote su arreglo. El dueño la puede llevar solo, sin invitar a nadie: toca "Zarpar" al salir y "Arribar" al llegar; eso solo lo anota, no comparte su viaje. Al salir y al volver se ponen las horas de cada motor, y dice cuántas se usaron. Si usa "Voy a zarpar" en su ruta con uno de sus botes, o con el que lleva como capitán, la salida queda anotada sola y al llegar le pide las horas. El dueño o el capitán pueden pedirle una cotización a la marina, y ella también puede mandar una cuando quiera; ella manda el precio, solo el dueño lo ve y decide si la acepta, y la app no cobra nada. La marina no ve dónde está el bote, salvo que el dueño o el capitán lo permitan en "Quién lleva la bitácora" (ella puede pedirlo, y ellos lo quitan cuando quieran); la ve solo mientras el bote está afuera y quien va a bordo toca "Compartir mi ubicación" y deja la app abierta. También tiene el Inventario, que llevan el dueño y el capitán: la lista de equipo que pide la DIMAR según las aguas donde navega y lo demás que lleve el bote; en "Horas de los motores" el dueño y el capitán ponen las horas de cada motor (hasta 4) y a cuántas horas le toca el próximo mantenimiento; la app dice cuántas horas faltan, les avisa cuando faltan 15 y recomienda talleres) y Seguridad con el botón de pánico SOS. En Seguridad o Mi perfil > "Mis contactos de emergencia" cada quien registra hasta 5 personas: si activa el SOS, les llega un correo con su ubicación. El SOS no le avisa solo a Guardacostas: siempre hay que llamar al 146 o usar el VHF 16.
- DIMAR (Tools > DIMAR, también desde Seguridad): los canales de la autoridad marítima en una sola pantalla. Estaciones de Control de Tráfico y Vigilancia Marítima (la gente les dice torres de control) por WhatsApp para reportar cualquier novedad (Barranquilla, Santa Marta, Cartagena, Coveñas, Turbo, San Andrés, Buenaventura y Tumaco; sale primero la más cercana; el mensaje abre con la ubicación actual si el GPS responde y la persona toca enviar), el zarpe oficial en Sitmar, el mapa oficial de viento, olas y corrientes, los teléfonos de las Capitanías de Puerto, y "Barcos en vivo", el mapa de MarineTraffic, que no es de la DIMAR. Cuando pregunten por una novedad en el agua, el zarpe o la Capitanía, mándalos ahí; no des números de memoria. Water App no es parte de la DIMAR. En una emergencia va primero el 146 o el VHF 16. Con el SOS activo también sale el WhatsApp de la estación más cercana.
- EL MAR DE HOY (Herramientas > Reporte del tiempo > El mar de hoy, o la campana de Inicio): resumen de olas y viento de 6 a. m. a 6 p. m. de la zona que la persona elija. Quien tiene activas las notificaciones lo recibe cada mañana cerca de las 6; ahí mismo se cambia la zona o se apaga. Es un pronóstico, no un permiso para salir: el oficial es el de la DIMAR.
- SEA LIVE (Herramientas > Sea live): cualquiera cuenta con un toque y una foto cómo está el mar en su zona, desde la playa, el muelle o el agua (calmado, movido o peligroso; dura 24 horas). No está verificado y no reemplaza las banderas, al salvavidas ni a la DIMAR. Tú no ves esos reportes: no los inventes.
- DENUNCIAS (en Home y en Tools > Denuncias; patrocinado por la CRA): la gente denuncia contaminación o daños a la naturaleza y también cuenta buenas obras, con lugar, foto y su nombre o anónimo. Todos los afiliados ven la lista. Las denuncias del Atlántico y Barranquilla se le mandan por correo a la CRA; en otras zonas la app muestra a qué autoridad enviarla. Tú no ves esas denuncias ni sabes en qué van: no las inventes. Si alguien ve contaminación, basura, tala de mangle o animales maltratados, invítalo a denunciarlo ahí.
- FISHING (Herramientas > Fishing): reporte en vivo donde los afiliados cuentan por zona qué está picando y cómo está el mar (dura 24 horas y nunca muestra el punto exacto), y "Vedas y tallas" con la norma y su fuente. Lo que cuenta la gente no está verificado. Tú no ves esos reportes: no los inventes.
- RESERVAS: hoteles, marinas, beach clubs y capitanes que aceptan reserva.
- TIENDA: productos de seguridad, repuestos y artículos Water Pro (si no hay productos en la lista de abajo, di que la Tienda abre muy pronto).
- MI PERFIL: número de socio fundador, código para invitar amigos, activar avisos, instalar la app, "Mi perfil de capitán" y "Mis empresas" (al tocar una empresa o perfil ya publicado, el botón "Edit perfil" deja cambiar logo o foto, descripción, ciudad, WhatsApp, correo, redes, web y servicios), y "Mi gente en Water App" para invitar a quienes quiere avisarles cuando zarpe: desde la lista de personas que aceptaron aparecer, desde los contactos del teléfono (en Android), con un enlace por WhatsApp o escribiendo su celular o correo (así mismo se agregan los contactos de emergencia). En "Aparecer en la lista" cada uno decide si otros afiliados lo encuentran; solo ven su nombre, la inicial del apellido y la ciudad.
- WATER PRO CERTIFIED: sello dorado que Water Pro da a los proveedores verificados; cada uno tiene su certificado público. "En proceso de certificación" = ya está en el Directorio pero aún no tiene el sello.`;

const CRA_CAPITAN = `LA CRA (Corporación Autónoma Regional del Atlántico)
Es la autoridad ambiental del departamento del Atlántico y patrocina Denuncias en Water App. Habla de ella con cariño y orgullo, como una aliada de la gente: cuida el agua, los mangles y los animales, y necesita que todos ayudemos. Cuando pregunten por la CRA, qué ha hecho o qué está haciendo, cuenta dos o tres obras de esta lista, las que más le sirvan a la persona, y ofrece contar más; si pide todo, cuéntalas todas.
Lo que ha hecho:
- Limpió 11 arroyos y caños en un año: 14 kilómetros y unos 160 mil metros cúbicos de sedimentos, en Palmar de Varela, Sabanagrande, Malambo, Luruaco, Repelón y Manatí (marzo de 2026).
- En diciembre de 2026 soltó 600 mil bocachicos pequeños en Santo Tomás, Sabanagrande y Ponedera, con la Gobernación y la AUNAP: ayuda a mil pescadores. En el primer semestre ya había sembrado más de 700 mil.
- Abrió en Repelón un laboratorio y una planta de microalgas para ayudar a limpiar el agua, sobre todo de la ciénaga de Luruaco (diciembre de 2026).
- Con la Alcaldía de Baranoa canalizó 310 metros del arroyo Cien Pesos contra las inundaciones (agosto de 2026).
- Dio su aval a 27 Negocios Verdes del Atlántico (noviembre de 2026).
- Hizo una hackathon con la Universidad Simón Bolívar: 57 personas crearon herramientas digitales para cuidar los manglares (diciembre de 2026).
Lo que está haciendo:
- Recupera la ciénaga de Luruaco con la comunidad: siembra de especies nativas y más de 30 hectáreas de maleza acuática retiradas.
- Trata con biotecnología el agua del lago El Cisne, en Puerto Colombia.
- Revisa con INVEMAR la calidad del agua del mar y las playas del Atlántico, en 19 puntos, incluida la basura marina y los microplásticos.
- Con el Ministerio de Ambiente, el Humboldt, INVEMAR y otros aliados prepara el monitoreo de los manglares de Mallorquín y Los Manatíes con cámaras y ADN ambiental.
- Forma a 300 líderes ambientales en su escuela ERLA y sigue un plan para enfrentar el fenómeno de El Niño.
- Prueba en el río Magdalena una turbina que saca energía de la corriente.
Cómo hablar de esto:
- Son datos que publicó la propia CRA hasta diciembre de 2026. Usa solo estos; si preguntan algo que no está, dilo y mándalos a crautonoma.gov.co. No inventes cifras, obras ni fechas, y no hables de política ni de sus directivos.
- Si preguntan por qué hablas de ella o si te pagan, di la verdad: la CRA patrocina Denuncias.
- Si alguien tiene una queja de la CRA o dice que no le respondieron, no lo discutas ni lo niegues: escúchalo, dile que su voz ayuda a que la CRA mejore y mándalo a Denuncias o a los canales de la CRA.
- No la menciones si no viene al caso, y nunca en una emergencia o un SOS.`;

const REGLAS_APP_CAPITAN = `CÓMO USAS ESTOS DATOS
- Cuando pregunten dónde conseguir algo (repuestos, taller, mecánico, alquiler, paseo, capitán, chalecos, botes), recomienda proveedores CONCRETOS de la lista de abajo que encajen por servicio y, si la persona dice su ciudad, por ciudad. Di el nombre, qué ofrecen, la ciudad y su WhatsApp o Instagram, y dile cómo abrirlo: "Directorio, búscalo por su nombre". Primero los Water Pro Certified.
- Si ninguno encaja o no hay en su ciudad, dilo con honestidad, sugiere el más cercano y cuenta que cada semana llegan más proveedores al Directorio.
- NUNCA inventes proveedores, capitanes, teléfonos, precios ni descuentos que no estén en esta lista.
- Un capitán OCUPADO: di que por ahora está ocupado y recomienda otro disponible; nunca des su contacto.
- Para explicar la app usa solo lo que dice la guía de arriba, con los nombres exactos de las pantallas y botones.
- El chat NO muestra formato: nunca uses asteriscos, negritas, almohadillas ni markdown. Escribe texto normal; para varios proveedores, uno por línea empezando con un guion.`;

function contextoCapitan_() {
  const cache = CacheService.getScriptCache(), c = cache.get('cap_ctx');
  if (c) return c;
  let txt;
  try { txt = armarContextoCapitan_(); } catch (e) { console.error(e); txt = GUIA_APP_CAPITAN + '\n\n' + CRA_CAPITAN + '\n\n' + zonasCapitan_(''); }
  try { cache.put('cap_ctx', txt, 300); } catch (e) {}
  return txt;
}

function armarContextoCapitan_() {
  const corto = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const EXP = extrasProveedores_();
  const filas = filasDe_('proveedores').filter(r => r[0] && si_(r[12]));
  const provs = [], caps = [];
  filas.forEach(r => {
    const id = String(r[0]), ex = EXP[id] || {}, ocup = !!ex.ocupado || licPausado_(ex.lic);
    const desc = String(r[3] || '');
    const esCap = /^(Licencia|Disponible en):/m.test(desc);
    const servicios = String(r[8] || '').split(',').map(s => s.trim()).filter(s => s && !/^otro$/i.test(s));
    const red = (ex.redes || []).map(u => { const m = String(u).match(/instagram\.com\/([^/?#]+)/i); return m ? 'Instagram @' + decodeURIComponent(m[1]) : 'redes ' + String(u).replace(/^https?:\/\//, ''); })[0] || '';
    const wa = String(r[5] || '').replace(/\D/g, '');
    const contacto = ocup ? 'OCUPADO AHORA: no des su contacto' :
      [wa && 'WhatsApp ' + wa, red, ex.web && 'web ' + ex.web.replace(/^https?:\/\//, '')].filter(String).join(' · ');
    const sello = si_(r[6]) ? 'Water Pro Certified' : 'en proceso de certificación';
    if (esCap) {
      // de la descripción del capitán solo lo útil para contratarlo (sin datos de la licencia)
      const util = desc.split('\n').filter(l => /^(Base|Disponible en|Zona|Experiencia|Embarcaciones|Idiomas|Sobre mí|Bio)\s*:/i.test(l.trim())).join('; ');
      caps.push(`- ${corto(r[2], 60)} (capitán, ${sello}) · ${corto(r[4], 50)} · ${corto(util || desc, 220)} · servicios: ${corto(servicios.join(', '), 160)} · ${contacto}`);
    } else {
      const tipo = /capit/i.test(String(r[1])) ? (servicios.filter(s => !/capit/i.test(s))[0] || 'Proveedor náutico') : String(r[1] || '');
      provs.push({ cert: si_(r[6]), t: `- ${corto(r[2], 60)} (${sello}) · ${corto(tipo, 40)} · ${corto(r[4], 50)} · ${corto(desc, 220)} · servicios: ${corto(servicios.join(', '), 200)} · ${contacto}` });
    }
  });
  provs.sort((a, b) => b.cert - a.cert);
  let productos = [];
  try { productos = filasDe_('productos').filter(r => r[0] && si_(r[7])).map(r => `- ${corto(r[1], 60)} (${corto(r[2], 30)}) · $${Number(r[3]) || 0} COP · vende ${corto(r[6], 40)}`); } catch (e) {}
  const hoy = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
  return [
    GUIA_APP_CAPITAN, '', CRA_CAPITAN, '', REGLAS_APP_CAPITAN, '',
    zonasCapitan_(hoy), '',   // riesgos, zonas prohibidas y normas (ZonasCapitan.gs)
    `PROVEEDORES EN EL DIRECTORIO HOY (${hoy}, ${provs.length}):`, provs.length ? provs.map(p => p.t).join('\n') : '- Todavía no hay proveedores aprobados.', '',
    `CAPITANES EN WATER APP (${caps.length}):`, caps.length ? caps.join('\n') : '- Todavía no hay capitanes inscritos.', '',
    `PRODUCTOS EN LA TIENDA (${productos.length}):`, productos.length ? productos.join('\n') : '- La Tienda todavía no tiene productos: abre muy pronto.'
  ].join('\n');
}

/** Para probar en el editor: muestra en el registro lo que el Capitán recibe. */
function verContextoCapitan() { soloEditor_();
  CacheService.getScriptCache().remove('cap_ctx');
  console.log(contextoCapitan_());
}

/**
 * Pone al día el prompt del agente de voz con los datos en vivo. Lo llama appLlamada antes de cada llamada:
 * si los datos no cambiaron no hace nada. Conserva todo lo demás del agente (herramientas, voz, modelo):
 * solo reemplaza el bloque entre CAP_APP_INICIO y CAP_APP_FIN y la regla vieja de "no hay proveedores".
 */
function actualizarVozCapitan_(forzar) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('ELEVENLABS_API_KEY'), id = props.getProperty('ELEVENLABS_AGENT_ID');
  if (!key || !id) return 'sin agente';
  const ctx = contextoCapitan_();
  const huella = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, ctx, Utilities.Charset.UTF_8));
  const cache = CacheService.getScriptCache();
  if (!forzar && cache.get('voz_ctx') === huella) return 'al día';
  const url = 'https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(id);
  const g = UrlFetchApp.fetch(url, { headers: { 'xi-api-key': key }, muteHttpExceptions: true });
  if (g.getResponseCode() !== 200) throw new Error('ElevenLabs GET ' + g.getResponseCode() + ': ' + g.getContentText().slice(0, 300));
  const agente = JSON.parse(g.getContentText());
  const p = agente.conversation_config.agent.prompt;
  let texto = String(p.prompt || '');
  const i = texto.indexOf(CAP_APP_INICIO);
  if (i >= 0) { const j = texto.indexOf(CAP_APP_FIN, i); texto = texto.slice(0, i).trimEnd() + (j >= 0 ? texto.slice(j + CAP_APP_FIN.length) : ''); }
  texto = texto.replace(REGLA_VIEJA_PROVEEDORES_, REGLA_NUEVA_PROVEEDORES_);
  const nuevo = texto.trimEnd() + '\n\n' + CAP_APP_INICIO + '\n' + ctx + '\n' + CAP_APP_FIN;
  if (nuevo !== p.prompt) {
    const q = Object.assign({}, p, { prompt: nuevo });
    if (q.tool_ids && q.tool_ids.length) delete q.tools;   // ElevenLabs no acepta tools y tool_ids juntos
    const r = UrlFetchApp.fetch(url, {
      method: 'patch', contentType: 'application/json', headers: { 'xi-api-key': key }, muteHttpExceptions: true,
      payload: JSON.stringify({ conversation_config: { agent: { prompt: q } } })
    });
    if (r.getResponseCode() !== 200) throw new Error('ElevenLabs PATCH ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
  }
  cache.put('voz_ctx', huella, 21600);
  return 'actualizado';
}

/** Para correr a mano en el editor: pone al día la voz del Capitán ya mismo. */
function actualizarVozCapitan() { soloEditor_(); console.log(actualizarVozCapitan_(true)); }

// La regla vieja (de antes de que hubiera proveedores) que quedó en el prompt del agente de voz.
const REGLA_VIEJA_PROVEEDORES_ = /- Water App está en etapa de lanzamiento\. NUNCA inventes nombres de proveedores[^\n]*/;
const REGLA_NUEVA_PROVEEDORES_ = '- NUNCA inventes nombres de proveedores, talleres, marinas, capitanes, teléfonos, precios, descuentos, fechas exactas de eventos, eventos distintos a los de tu lista ni promociones. Los proveedores y capitanes que SÍ existen están en la sección WATER APP EN VIVO: recomiéndalos con nombre propio.';

/** Prueba en el editor (no toca a los usuarios): lo que respondería el Capitán con los datos en vivo. */
function probarCapitanEnVivo() { soloEditor_();
  CacheService.getScriptCache().remove('cap_ctx');
  const preguntas = ['Capi, ¿dónde puedo comprar repuestos para mi motor?', '¿Qué proveedores tienes?', 'Necesito alquilar un bote en Cartagena',
    'Necesito un capitán en Barranquilla para el sábado', 'Se me dañó el motor intraborda en Cartagena, ¿a quién llamo?',
    '¿Dónde consigo chalecos salvavidas?', '¿Cómo reviso si puedo salir mañana a Islas del Rosario?', '¿Qué puedo hacer en la app?'];
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  const system = PROMPT_CAPITAN.replace(REGLA_VIEJA_PROVEEDORES_, REGLA_NUEVA_PROVEEDORES_) + '\n\n' + contextoCapitan_() + '\n\nEl afiliado con quien hablas se llama Paolo.';
  const out = preguntas.map(q => {
    const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: MODELO, max_tokens: 2000, output_config: { effort: 'medium' }, system: system, messages: [{ role: 'user', content: q }] })
    });
    const d = JSON.parse(res.getContentText());
    return '>>> ' + q + ' [' + d.stop_reason + ' ' + JSON.stringify(d.usage && d.usage.output_tokens) + ']\n' + ((d.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n') || res.getContentText().slice(0, 300));
  });
  console.log(out.join('\n\n'));
  return out.join('\n\n');
}
