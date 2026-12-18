/**
 * Voz del Capitán Monkey (ElevenLabs).
 * Pega este archivo en el proyecto de Apps Script de Water App (Archivo nuevo > Script > "Voz").
 *
 * Propiedades del script (Configuración del proyecto > Propiedades del script):
 *   ELEVENLABS_API_KEY   (obligatoria) tu clave de ElevenLabs. Nunca va en la app ni en GitHub.
 *   ELEVENLABS_VOICE_ID  (opcional) la voz que elijas en elevenlabs.io > Voices. Si no está, usa una voz por defecto.
 *   VOZ_LIMITE_DIA       (opcional) audios por afiliado por día. Por defecto 30.
 *
 * El contador diario vive en la caché (dura hasta 6 horas), así que el límite es aproximado.
 * Si no hay clave, la app esconde los botones de voz sola.
 */
const VOZ_MAX_CARACTERES = 700;     // corta respuestas muy largas para cuidar los créditos
const VOZ_POR_DEFECTO = 'JBFqnCBsd6RMkjVDRZzb'; // voz prediseñada; cámbiala con ELEVENLABS_VOICE_ID
const VOZ_MODELO = 'eleven_flash_v2_5';          // el más barato (0,5 créditos por carácter) y habla español

function appVoz(token, texto) {
  return conSesion_(token, u => {
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('ELEVENLABS_API_KEY');
    if (!key) return { ok: false, desactivada: true, error: 'La voz no está activada.' };

    const limpio = String(texto || '')
      .replace(/[*_#`>~]/g, '')
      .replace(/https?:\/\/\S+/g, 'el enlace')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      .replace(/\s+/g, ' ').trim().slice(0, VOZ_MAX_CARACTERES);
    if (!limpio) return { ok: false, error: 'No hay texto para leer.' };

    // límite diario por afiliado
    const limite = Number(props.getProperty('VOZ_LIMITE_DIA')) || 30;
    const cache = CacheService.getScriptCache();
    const llave = 'voz_' + u.codigo + '_' + Utilities.formatDate(new Date(), 'America/Bogota', 'yyyyMMdd');
    const usados = Number(cache.get(llave)) || 0;
    if (usados >= limite) return { ok: false, error: 'Llegaste al límite de audios de hoy. Mañana el Capitán vuelve a hablar.' };

    const voz = props.getProperty('ELEVENLABS_VOICE_ID') || VOZ_POR_DEFECTO;
    const res = UrlFetchApp.fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voz) + '?output_format=mp3_22050_32', {
      method: 'post',
      contentType: 'application/json',
      headers: { 'xi-api-key': key, accept: 'audio/mpeg' },
      payload: JSON.stringify({ text: limpio, model_id: VOZ_MODELO, language_code: 'es' }),
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    if (code !== 200) {
      console.error('ElevenLabs ' + code + ': ' + res.getContentText().slice(0, 300));
      return { ok: false, error: code === 401 || code === 402 || code === 429 ? 'La voz no está disponible por ahora.' : 'No se pudo generar la voz.' };
    }
    cache.put(llave, String(usados + 1), 21600);
    return { ok: true, audio: Utilities.base64Encode(res.getBlob().getBytes()) };
  });
}
