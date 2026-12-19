# El Capitán conoce Water App en vivo

Archivo nuevo **CapitanApp.gs** (ya está en el proyecto de Apps Script, guardado pero sin publicar: no lo usa nadie hasta los cambios de abajo).

## Cambios puntuales en archivos en vivo (no reemplazar archivos completos)

### Código.gs, función `chatCapitan`
1. `max_tokens: 500,` → `max_tokens: 2000, output_config: { effort: 'low' },`
   (claude-haiku-5-5 piensa antes de responder y ese pensamiento gastaba los 500 tokens: respuestas cortadas o vacías.)
2. `system: PROMPT_CAPITAN + '\n\nEl afiliado con quien hablas se llama ' + u.nombre + '.',`
   → `system: PROMPT_CAPITAN.replace(REGLA_VIEJA_PROVEEDORES_, REGLA_NUEVA_PROVEEDORES_) + '\n\n' + contextoCapitan_() + '\n\nEl afiliado con quien hablas se llama ' + u.nombre + '.',`

### WhatsApp.gs, chat SOS (`PROMPT_SOS`)
- `max_tokens: 300,` → `max_tokens: 1500, output_config: { effort: 'low' },` (mismo problema de respuestas cortadas, en emergencias).

### Voz.gs, función `appLlamada`
- Antes de `const res = UrlFetchApp.fetch('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url...`:
  `try { actualizarVozCapitan_(); } catch (e) { console.error(e); }`
  Pone al día el prompt del agente de voz con proveedores y capitanes cuando cambian (conserva herramientas y voz).

Después: Implementar › Administrar implementaciones › lápiz › Nueva versión.

## Probar sin publicar
En el editor, ejecutar `probarCapitanEnVivo` (respuestas a 8 preguntas en el registro) o `verContextoCapitan` (lo que recibe el Capitán).
