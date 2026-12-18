/**
 * Llamada de voz con el Capitán Monkey (agente de ElevenLabs).
 * Archivo "Voz" del proyecto de Apps Script de Water App.
 *
 * Propiedades del script:
 *   ELEVENLABS_API_KEY   (obligatoria) clave de ElevenLabs. Nunca va en la app ni en GitHub.
 *   ELEVENLABS_VOICE_ID  (obligatoria) voz del Capitán.
 *   ELEVENLABS_AGENT_ID  la crea crearAgenteCapitan(); no hace falta escribirla a mano.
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
- La llamada dura máximo cinco minutos. Si se acaba el tiempo, despídete con buena onda e invita a seguir por el chat.`;

function crearAgenteCapitan() {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('ELEVENLABS_API_KEY');
  const voz = props.getProperty('ELEVENLABS_VOICE_ID');
  if (!key || !voz) throw new Error('Faltan ELEVENLABS_API_KEY o ELEVENLABS_VOICE_ID en las propiedades del script.');
  const config = {
    name: 'Capitán Monkey – Water App',
    conversation_config: {
      agent: {
        first_message: '¡Buena mar, {{nombre}}! Habla el Capitán Monkey. ¿En qué te ayudo hoy?',
        language: 'es',
        prompt: { prompt: PROMPT_CAPITAN + VOZ_REGLAS, llm: LLAMADA_LLM }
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

function appLlamada(token) {
  return conSesion_(token, u => {
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('ELEVENLABS_API_KEY');
    const agente = props.getProperty('ELEVENLABS_AGENT_ID');
    if (!key || !agente) return { ok: false, desactivada: true, error: 'La llamada con el Capitán todavía no está activa.' };

    const limite = Number(props.getProperty('LLAMADAS_POR_DIA')) || 5;
    const cache = CacheService.getScriptCache();
    const llave = 'llam_' + u.codigo + '_' + Utilities.formatDate(new Date(), 'America/Bogota', 'yyyyMMdd');
    const usadas = Number(cache.get(llave)) || 0;
    if (usadas >= limite) return { ok: false, error: '¡Por hoy ya hablamos bastante, marinero! Mañana te contesto de nuevo. Mientras tanto, escríbeme por el chat.' };

    const res = UrlFetchApp.fetch('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=' + encodeURIComponent(agente), {
      headers: { 'xi-api-key': key }, muteHttpExceptions: true
    });
    if (res.getResponseCode() !== 200) {
      console.error('ElevenLabs ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
      return { ok: false, error: 'El Capitán no puede atender ahora. Intenta más tarde o escríbele por el chat.' };
    }
    cache.put(llave, String(usadas + 1), 21600);
    return { ok: true, url: JSON.parse(res.getContentText()).signed_url, nombre: String(u.nombre || '').split(' ')[0] };
  });
}
