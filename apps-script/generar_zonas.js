/* Arma ZonasCapitan.gs a partir de app/riesgos.js (única fuente de los datos). Uso: node apps-script/generar_zonas.js */
const fs = require('fs'), path = require('path'), R = require('../app/riesgos.js');
const zonas = [...new Set(R.publicados.map(x => x.z))].map(z => ({
  z, items: R.publicados.filter(x => x.z === z).sort((a, b) => R.ORDEN[a.tipo] - R.ORDEN[b.tipo]).map(x => ({
    ...(x.hasta ? { hasta: x.hasta } : {}),
    t: `- [${R.ROTULO[x.tipo]}${x.nivel === 'guia' ? ', SIN CONFIRMAR' : ''}] ${x.n}: ${x.mas || x.d} (Fuente: ${x.fuentes.map(f => f.n).join('; ')})`
  }))
}));
const reglas = `RIESGOS, ZONAS PROHIBIDAS Y NORMAS PARA NAVEGAR (lista de Water App, revisada el ${R.revisado})
CÓMO LA USAS
- Este es tu tema más importante. Si preguntan por una ruta, riesgos, zonas prohibidas, lugares para evitar o dónde fondear, responde CONCRETO y con nombre propio, usando esta lista. No contestes con generalidades ni mandes a la persona a averiguar lo que ya está aquí.
- Para eso puedes pasarte de las 5 frases: máximo 8 líneas cortas que empiecen con guion. Orden: primero lo PROHIBIDO, luego los peligros en el orden del viaje y al final las normas. Di qué hacer en cada uno (por dónde pasar, a qué velocidad, a qué distancia). Escoge solo lo que toca a su ruta o destino; en una llamada de voz, di los dos o tres más importantes y ofrece seguir.
- Si no dice la ruta pero ya la habló antes en la conversación, usa esa.
- Lo que dice SIN CONFIRMAR, dilo así: "los navegantes reportan, sin confirmar". Si la fuente es vieja o de temporada, di SIEMPRE el año y pide confirmar; nunca la des como norma vigente si dice POR CONFIRMAR.
- NUNCA inventes zonas, bajos, naufragios, coordenadas, rumbos ni profundidades que no estén aquí. Si preguntan por un lugar que no está en la lista, di que todavía no tienes ese dato verificado y que lo consulte en la carta náutica de DIMAR y con la Capitanía de ese puerto o un capitán de la zona.
- Nunca digas que una ruta es segura o que no tiene peligros: esta lista no trae todos los bajos y no tienes profundidades. Cierra con UNA sola frase que recuerde la carta náutica y la Capitanía.
- Cita la fuente en pocas palabras solo cuando ayude a creer el dato ("lo prohíbe Parques Nacionales").`;
const out = `/**
 * Riesgos, zonas prohibidas y normas que conoce el Capitán Monkey (chat y voz).
 * Archivo "ZonasCapitan" del proyecto de Apps Script de Water App.
 * NO EDITAR A MANO: sale de app/riesgos.js con "node apps-script/generar_zonas.js".
 */
const REGLAS_ZONAS_CAPITAN = ${JSON.stringify(reglas)};

const ZONAS_CAPITAN = ${JSON.stringify(zonas, null, 1)};

/** Texto para el prompt. hoy: 'AAAA-MM-DD' (lo que tiene fecha de vencimiento deja de salir solo). */
function zonasCapitan_(hoy) {
  return REGLAS_ZONAS_CAPITAN + ZONAS_CAPITAN.map(z => {
    const it = z.items.filter(x => !x.hasta || !hoy || x.hasta >= hoy);
    return it.length ? '\\n\\n' + z.z.toUpperCase() + '\\n' + it.map(x => x.t).join('\\n') : '';
  }).join('');
}

/** Prueba en el editor (no toca a los usuarios): preguntas de riesgos como las que hacen los afiliados. */
function probarRiesgosCapitan() {
  CacheService.getScriptCache().remove('cap_ctx');
  let ctx = contextoCapitan_();
  if (ctx.indexOf(REGLAS_ZONAS_CAPITAN) < 0) ctx += '\\n\\n' + zonasCapitan_('');   // si CapitanApp.gs todavía no las incluye
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  const system = PROMPT_CAPITAN.replace(REGLA_VIEJA_PROVEEDORES_, REGLA_NUEVA_PROVEEDORES_) + '\\n\\n' + ctx + '\\n\\nEl afiliado con quien hablas se llama Paolo.';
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
    console.log('>>> ' + casos[i][casos[i].length - 1] + '\\n' + ((d.content || []).filter(b => b.type === 'text').map(b => b.text).join('\\n') || r.getContentText().slice(0, 300)) + '\\n' + JSON.stringify(d.usage));
  });
}
`;
fs.writeFileSync(path.join(__dirname, 'ZonasCapitan.gs'), out);
console.log('ZonasCapitan.gs:', R.publicados.length, 'zonas,', out.length, 'caracteres');
