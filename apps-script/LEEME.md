# Backend de Water App (Google Apps Script)

Copia del proyecto en vivo **"Water App – Registro y Capitán Marea"** en Google Apps Script
(id `13NRM5QXh-y5fnFwx0LRYEETjR7hFVNfMIRszFDgbaXF6Ow_4DGbXAQfh`), tomada el 19 de diciembre de 2026.

Estos archivos **no se publican solos**: lo que corre de verdad es lo que está en el editor de Apps Script.
Esta carpeta es la copia de respaldo para poder volver atrás y ver qué cambió.

| Archivo | Qué hace |
|---|---|
| `Código.gs` | Página pública de registro, hoja de afiliados y chat del Capitán (máx. 30 mensajes por día por persona) |
| `Index.html` | La página de registro que muestra `doGet` |
| `WhatsApp.gs` | API de la app (`api_`, lista `permitidas`), código de ingreso, sesiones, reservas, pedidos, Capitán por WhatsApp |
| `Voz.gs` | Llamada de voz con el Capitán (ElevenLabs, máx. 5 llamadas por día por persona) |
| `Push.gs` | Notificaciones push |
| `CorreoCodigo.gs` | Correo con el código de ingreso (Resend) |
| `Proveedores.gs` | Postulaciones, aprobación y certificación de proveedores |
| `Sugerencias.gs` | Buzón de sugerencias |
| `appsscript.json` | Configuración del proyecto (zona horaria, acceso a la web app) |

Las claves (Anthropic, ElevenLabs, Resend, push) viven en *Propiedades del script*, nunca en el código.

## Diferencia conocida: `Voz.gs`

El `Voz.gs` de esta carpeta es **más nuevo** que el del editor. El del editor no tiene la herramienta
`consultar_mar` (clima y Douglas en vivo durante la llamada). El agente de ElevenLabs ya quedó configurado
con esa herramienta, así que la llamada funciona hoy. Pero si alguien vuelve a correr `crearAgenteCapitan()`
desde el editor tal como está, el Capitán de voz pierde los datos del mar. Antes de correrla, pega en el
editor el `Voz.gs` de esta carpeta.

## Cómo actualizar esta copia

Cada vez que se cambie algo en el editor de Apps Script, copiar aquí el archivo cambiado en el mismo cambio.
