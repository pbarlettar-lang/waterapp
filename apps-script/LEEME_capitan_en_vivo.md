# El Capitán conoce Water App en vivo

**EN VIVO desde el 19 dic 2026, 5:54 p. m. (Apps Script versión 34; guía de la app al día con el Inicio nuevo en la versión 38).** Archivo nuevo **CapitanApp.gs** + los cambios de abajo, ya aplicados.

## Cambios puntuales en archivos en vivo (no reemplazar archivos completos)

### Código.gs, función `chatCapitan`
1. `max_tokens: 500,` → `max_tokens: 2000, output_config: { effort: 'medium' },` (con 'low' a veces confundía servicios de un proveedor)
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
