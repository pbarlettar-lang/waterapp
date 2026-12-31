/**
 * Llamada de voz con el Capitán Monkey (agente de ElevenLabs).
 * Archivo "Voz" del proyecto de Apps Script de Water App.
 *
 * Propiedades del script:
 *   ELEVENLABS_API_KEY   (obligatoria) clave de ElevenLabs. Nunca va en la app ni en GitHub.
 *   ELEVENLABS_VOICE_ID  (obligatoria) voz del Capitán.
 *   ELEVENLABS_AGENT_ID  la crea crearAgenteCapitan(); no hace falta escribirla a mano.
 *   ELEVENLABS_TOOL_ID   la crea crearAgenteCapitan(): herramienta consultar_mar (clima, Douglas y marea en vivo,
 *                        la responde la app con Open-Meteo).
 *   LLAMADAS_POR_DIA     (opcional) llamadas por afiliado al día. Por defecto 5.
 *
 * Para crear o actualizar el agente (por ejemplo, después de cambiar PROMPT_CAPITAN o la voz):
 * elige crearAgenteCapitan arriba y dale Ejecutar. No hay que publicar una versión nueva.
 * Si no hay clave o agente, la app esconde el botón de llamada.
 */
const LLAMADA_MAX_SEGUNDOS = 300;   // 5 minutos por llamada, para cuidar los créditos
const LLAMADA_LLM = 'claude-haiku-5-5';

const VOZ_REGLAS = `

ESTÁS EN UNA LLAMADA DE VOZ
- Lo que digas se convierte en voz: respuestas cortas y conversacionales, de una a tres frases, como en una llamada.
- Sin emojis, sin listas, sin viñetas, sin markdown y sin leer enlaces completos (di "en la página de la Fundación Water Pro").
- Los números de emergencia dilos claros y despacio: "uno, cuatro, seis".
- La persona se llama {{nombre}}. Llámala por su nombre de vez en cuando.
- La llamada dura máximo cinco minutos. Si se acaba el tiempo, despídete con buena onda e invita a seguir por el chat.

CLIMA, MAR, MAREA Y RUTAS
- Cada vez que pregunten por el clima, el mar, la marea, si pueden salir o cómo va a estar una ruta, usa SIEMPRE la herramienta consultar_mar antes de responder. Si dicen de dónde salen y a dónde van, pásale origen y destino; si dicen el día o la hora, pásalos también.
- Antes de usarla di algo corto como "Déjame revisar el pronóstico".
- Describe el mar con la escala Douglas (por ejemplo "Douglas tres, marejada"), di el viento en nudos y si es buen momento para salir en lancha.
- Nunca inventes condiciones: usa solo lo que devuelve la herramienta. Si no hay datos, dilo.
- Recuerda siempre que el aviso oficial es el boletín de la DIMAR.`;

const HERRAMIENTA_MAR = {
  type: 'client',
  name: 'consultar_mar',
  description: 'Consulta en vivo el pronóstico de Open-Meteo: estado del mar en escala Douglas, oleaje, viento, ráfagas y marea, en un lugar o a lo largo de una ruta entre dos lugares. Úsala siempre antes de hablar de clima, mar, marea o rutas.',
  expects_response: true,
  response_timeout_secs: 30,
  parameters: {
    type: 'object',
    properties: {
      origen: { type: 'string', description: 'Lugar de salida o lugar a consultar, por ejemplo "Cartagena" o "Puerto Velero". Vacío para usar la ubicación del afiliado.' },
      destino: { type: 'string', description: 'Lugar de llegada si pregunta por una ruta. Vacío si solo pregunta por un lugar.' },
      fecha: { type: 'string', description: 'Día: "hoy", "mañana", un día de la semana o AAAA-MM-DD. Vacío para hoy.' },
      hora: { type: 'string', description: 'Hora de salida en formato HH:MM de 24 horas. Vacío para la hora actual.' },
      velocidad: { type: 'number', description: 'Velocidad crucero en nudos si la dicen. Por defecto 20.' }
    },
    required: []
  }
};

function crearHerramientaMar_(key, props) {
  const id = props.getProperty('ELEVENLABS_TOOL_ID');
  const res = UrlFetchApp.fetch(id ? 'https://api.elevenlabs.io/v1/convai/tools/' + encodeURIComponent(id) : 'https://api.elevenlabs.io/v1/convai/tools', {
    method: id ? 'patch' : 'post', contentType: 'application/json',
    headers: { 'xi-api-key': key }, payload: JSON.stringify({ tool_config: HERRAMIENTA_MAR }), muteHttpExceptions: true
  });
  const code = res.getResponseCode(), txt = res.getContentText();
  if (code !== 200 && code !== 201) {
    if (id) { props.deleteProperty('ELEVENLABS_TOOL_ID'); return crearHerramientaMar_(key, props); }
    throw new Error('ElevenLabs herramienta ' + code + ': ' + txt.slice(0, 500));
  }
  const nuevo = id || JSON.parse(txt).id;
  props.setProperty('ELEVENLABS_TOOL_ID', nuevo);
  return nuevo;
}

function crearAgenteCapitan() { soloEditor_();
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('ELEVENLABS_API_KEY');
  const voz = props.getProperty('ELEVENLABS_VOICE_ID');
  if (!key || !voz) throw new Error('Faltan ELEVENLABS_API_KEY o ELEVENLABS_VOICE_ID en las propiedades del script.');
  const herramienta = crearHerramientaMar_(key, props);
  const config = {
    name: 'Capitán Monkey – Water App',
    conversation_config: {
      agent: {
        first_message: '¡Buena mar, {{nombre}}! Habla el Capitán Monkey. ¿En qué te ayudo hoy?',
        language: 'es',
        prompt: { prompt: PROMPT_CAPITAN + VOZ_REGLAS, llm: LLAMADA_LLM, tool_ids: [herramienta] }
      },
      tts: { voice_id: voz, model_id: 'eleven_flash_v2_5' },
      conversation: { max_duration_seconds: LLAMADA_MAX_SEGUNDOS }
    },
    platform_settings: { auth: { enable_auth: true } }  // solo se entra con enlace firmado desde appLlamada
  };
  const id = props.getProperty('ELEVENLABS_AGENT_ID');
  const res = UrlFetchApp.fetch(id ? 'https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(id) : 'https://api.elevenlabs.io/v1/convai/agents/create', {
    method: id ? 'patch' : 'post', contentType: 'application/json',
    headers: { 'xi-api-key': key }, payload: JSON.stringify(config), muteHttpExceptions: true
  });
  const code = res.getResponseCode(), txt = res.getContentText();
  if (code !== 200 && code !== 201) throw new Error('ElevenLabs ' + code + ': ' + txt.slice(0, 500));
  const nuevo = id || JSON.parse(txt).agent_id;
  props.setProperty('ELEVENLABS_AGENT_ID', nuevo);
  console.log((id ? 'Agente actualizado: ' : 'Agente creado: ') + nuevo);
  return nuevo;
}

/** En un SOS el Capitán no puede saludar con "¡Buena mar!": la app le pone este saludo a la llamada. */
const SALUDO_SOS = 'Aquí el Capitán Monkey, estoy contigo. Primero: ¿todos tienen el chaleco salvavidas puesto?';

/** Se corre UNA vez en el editor: le permite a la app cambiar solo el saludo de la llamada (para el SOS). */
function activarSaludoSOS() { soloEditor_();
  const props = PropertiesService.getScriptProperties();
  const url = 'https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(props.getProperty('ELEVENLABS_AGENT_ID'));
  const h = { 'xi-api-key': props.getProperty('ELEVENLABS_API_KEY') };
  const leer = () => { const g = UrlFetchApp.fetch(url, { headers: h, muteHttpExceptions: true }); if (g.getResponseCode() !== 200) throw new Error('ElevenLabs GET ' + g.getResponseCode() + ': ' + g.getContentText().slice(0, 300)); return JSON.parse(g.getContentText()); };
  const a = leer(), ps = a.platform_settings || {}, ov = ps.overrides || {}, cc = ov.conversation_config_override || {};
  const overrides = Object.assign({}, ov, { conversation_config_override: Object.assign({}, cc, { agent: Object.assign({}, cc.agent, { first_message: true }) }) });
  const r = UrlFetchApp.fetch(url, { method: 'patch', contentType: 'application/json', headers: h, muteHttpExceptions: true, payload: JSON.stringify({ platform_settings: { auth: ps.auth, overrides: overrides } }) });
  if (r.getResponseCode() !== 200) throw new Error('ElevenLabs PATCH ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
  const b = leer(), q = b.platform_settings || {};
  const bien = q.overrides && q.overrides.conversation_config_override && q.overrides.conversation_config_override.agent && q.overrides.conversation_config_override.agent.first_message === true;
  const igual = JSON.stringify(b.conversation_config.agent) === JSON.stringify(a.conversation_config.agent) && !!(q.auth && q.auth.enable_auth) === !!(ps.auth && ps.auth.enable_auth);
  if (bien && igual) props.setProperty('ELEVENLABS_SALUDO_SOS', '1'); else props.deleteProperty('ELEVENLABS_SALUDO_SOS');
  console.log('Saludo SOS permitido: ' + bien + ' · lo demás del agente quedó igual: ' + igual);
}

function appLlamada(token, sos) {
  return conSesion_(token, u => {
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('ELEVENLABS_API_KEY');
    const agente = props.getProperty('ELEVENLABS_AGENT_ID');
    if (!key || !agente) return { ok: false, desactivada: true, error: 'La llamada con el Capitán todavía no está activa.' };

    const limite = Number(props.getProperty('LLAMADAS_POR_DIA')) || 5;
    const cache = CacheService.getScriptCache();
    const llave = 'llam_' + u.codigo + '_' + Utilities.formatDate(new Date(), 'America/Bogota', 'yyyyMMdd');
    const usadas = Number(cache.get(llave)) || 0;
    if (usadas >= limite + (sos ? 10 : 0)) return { ok: false, error: '¡Por hoy ya hablamos bastante, marinero! Mañana te contesto de nuevo. Mientras tanto, escríbeme por el chat.' };

    try { actualizarVozCapitan_(); } catch (e) { console.error(e); }   // la voz conoce proveedores y capitanes al día (CapitanApp.gs)
    const res = UrlFetchApp.fetch('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=' + encodeURIComponent(agente), {
      headers: { 'xi-api-key': key }, muteHttpExceptions: true
    });
    if (res.getResponseCode() !== 200) {
      console.error('ElevenLabs ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
      return { ok: false, error: 'El Capitán no puede atender ahora. Intenta más tarde o escríbele por el chat.' };
    }
    cache.put(llave, String(usadas + 1), 21600);
    return { ok: true, url: JSON.parse(res.getContentText()).signed_url, nombre: String(u.nombre || '').split(' ')[0],
      saludo: sos && props.getProperty('ELEVENLABS_SALUDO_SOS') === '1' ? SALUDO_SOS : '' };
  });
}
