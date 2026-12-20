# Backend de Water App (Google Apps Script)

Copia del proyecto en vivo **"Water App – Registro y Capitán Marea"** en Google Apps Script
(id `13NRM5QXh-y5fnFwx0LRYEETjR7hFVNfMIRszFDgbaXF6Ow_4DGbXAQfh`).

Estos archivos **no se publican solos**: lo que corre de verdad es lo que está en el editor de Apps Script.
Esta carpeta es la copia de respaldo para poder volver atrás y ver qué cambió. Cada vez que se cambie algo
en el editor, copiar aquí el archivo cambiado en el mismo cambio.

Copia rápida de todo el proyecto: Google Drive exporta el proyecto con el tipo
`application/vnd.google-apps.script+json` (todos los archivos en un JSON).

Las claves (Anthropic, ElevenLabs, Resend, push) viven en *Propiedades del script*, nunca en el código.

## Revisión del 19 de diciembre de 2026, 9:45 p. m.

`Código.gs` (registro y chat del Capitán), `Index.html` (página de registro) y `appsscript.json` se agregaron
copiados del editor. Los demás archivos ya estaban aquí. Comparados con el editor:

- Iguales: `AvisosLecturas.gs`, `CapitanApp.gs`, `CorreoCodigo.gs`, `Proveedores.gs`, `Sugerencias.gs`, `WhatsApp.gs`.
- `Voz.gs`: el del editor es **más viejo** (no tiene la herramienta `consultar_mar`). La llamada funciona porque el
  agente de ElevenLabs ya quedó configurado, pero no corran `crearAgenteCapitan()` desde el editor sin pegar antes
  el `Voz.gs` de esta carpeta.
- `CorreoCertificados.gs`: el de esta carpeta tiene el tope de 60 correos al día (`CORREO_NOV_MAX_DIA`) y el del
  editor no; el del editor tiene la línea `List-Unsubscribe` y el de aquí no.
- `Push.gs`: misma función, ordenada distinto en el editor.
