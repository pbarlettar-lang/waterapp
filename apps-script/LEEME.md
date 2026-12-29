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
- `Push.gs`: misma función, ordenada distinto en el editor.

## Revisión del 22 de diciembre de 2026, 11:26 p. m. (en vivo, versión 40)

Solo `Voz.gs` sigue distinto en el editor (más viejo). Cambios publicados:

- `Código.gs`: `ingresar` y `registrar` ya no devuelven celular ni correo (`publico_`); el último mensaje al Capitán
  admite 4000 caracteres (los datos de la ruta se cortaban en 1500); `max_tokens` 4000.
- `Push.gs`, `appPushUltimo(endpoint)`: cada celular recibe solo los avisos que son para él. Los de administradores
  y las pruebas ya no le salen a otra persona.
- `CorreoCertificados.gs`: archivo unido (tope de 60 al día + `List-Unsubscribe`).

## Revisión del 28 de diciembre de 2026, 6:16 p. m. (en vivo, versión 41)

- `WhatsApp.gs`: función pública `contarProveedores` (proveedores activos, sin capitanes) para el aviso de arriba de la página.
- Siguen distintos en el editor solo `Voz.gs` (más viejo) y `Push.gs` (misma función, en otro orden).

## Contactos de emergencia (28 de diciembre de 2026)

- Nuevo `ContactosSOS.gs`: `appGuardarContactos`, `appAvisarSOS`, `appProbarSOS`. Pestañas nuevas: "Contactos SOS" y "SOS – Avisos".
- `WhatsApp.gs`: esas tres funciones en `permitidas`, `contactosSOS` en `appDatos`, `appSOS` ya no escribe a Guardacostas
  y `enviarWA_` dice si salió. `Push.gs`: parámetro `urgente` en `enviarAviso_` y `enviarPush_`. `CapitanApp.gs`: el Capitán conoce la función.
- Orden: primero el Apps Script (compatible con la app actual) y después la página.
- Guardacostas no recibe nada automático hasta llenar `GC_CORREO` o `WA_GUARDACOSTAS` con un canal que la Armada haya autorizado.

## Referidos de capitanes (28 de diciembre de 2026)

`Referidos.gs` es un archivo nuevo. Para publicarlo: crear el archivo "Referidos" en el editor, y aplicar los cambios
pequeños de `WhatsApp.gs` (`permitidas` y `appPostulaciones`) y `Proveedores.gs` (`guardarExtrasPostulacion_`).
Guarda en Postulaciones las columnas P (código) y Q (nombre) de quien trajo al capitán.

## Compartir el trayecto en vivo (28 de diciembre de 2026)

`Viaje.gs` es un archivo nuevo. Para publicarlo: crear el archivo "Viaje" en el editor y agregar las cuatro funciones
`appViaje…` a `permitidas` en `WhatsApp.gs`. Primero el servidor y después la app. La pestaña "Viajes en vivo" se crea sola;
las posiciones se borran cuando la persona llega, deja de compartir o el enlace vence.

## RIPA y voz en el SOS (28 de diciembre de 2026)

1. `WhatsApp.gs`: `SENALES_RIPA` nuevo, `PROMPT_SOS` lo incluye, y `probarRespuestasSOS()` para probar en el editor sin registrar ni avisar a nadie.
2. `Voz.gs`: `SALUDO_SOS`, `activarSaludoSOS()` y `appLlamada(token, sos)`. En el editor `Voz.gs` es más viejo: cambiar solo esas partes.
3. Correr `activarSaludoSOS` una vez en el editor (deja que la app cambie el saludo de la llamada) y publicar versión nueva.

La app funciona también sin estos pasos: la llamada del SOS sale con el saludo normal y el modo emergencia va como contexto.

## Mi gente y a quién avisar al zarpar (28 de diciembre de 2026)

- Nuevo `Invitar.gs` (pestaña "Invitaciones"): enlaces personales de 7 días para "Mi gente" y contactos de emergencia. En `WhatsApp.gs` se agregan a `permitidas` `appInvitarEnlace`, `appInvitacion` y `appInvitacionAceptar`; en `CapitanApp.gs` cambia la línea de MI PERFIL. Primero Apps Script, después la página.
- Nuevo `Gente.gs` (pestaña "Mi gente"). Cambian `Viaje.gs` (`appViajeAvisar`, personas elegidas), `ContactosSOS.gs` (el SOS también avisa a las
  personas elegidas; la lista queda fija en "SOS – Avisos" con tipo `lista`), `WhatsApp.gs` (`permitidas` y `gente` en `appDatos`) y `CapitanApp.gs`.
- El correo "zarpó" sale por Resend con tope de 30 al día en total, para no gastar el cupo de los códigos de ingreso.
- Orden: primero el Apps Script (compatible con la app actual) y después la página.

## Riesgos y zonas prohibidas (28 de diciembre de 2026, en vivo desde la versión 51)

Los datos viven en un solo lugar: `app/riesgos.js`. De ahí salen los avisos de "Revisar mi ruta" y, con
`node apps-script/generar_zonas.js`, el archivo `ZonasCapitan.gs` (chat y voz). Nada entra sin fuente.

1. En el editor, crear el archivo **ZonasCapitan** y pegar `ZonasCapitan.gs`.
2. Correr `probarRiesgosCapitan` y leer las respuestas en el registro (no toca a los usuarios).
3. En `CapitanApp.gs`, `armarContextoCapitan_`: agregar `zonasCapitan_(hoy), '',` después de `REGLAS_APP_CAPITAN, '',`,
   y en `contextoCapitan_`, el respaldo queda `txt = GUIA_APP_CAPITAN + '\n\n' + zonasCapitan_('');`.
4. Implementar › Administrar implementaciones › lápiz › Nueva versión. La voz se pone al día sola en la próxima llamada.

## Cursos y estrellas (28 de diciembre de 2026, en vivo desde la versión 50)

`Cursos.gs` es un archivo nuevo. Para publicarlo: crear el archivo "Cursos" en el editor, sumar `appCursos`, `appExamen` y
`appCursosVisible` a `permitidas` en `WhatsApp.gs`, y publicar una versión nueva. Hacerlo antes de publicar la app: sin
esto las estrellas quedan solo en el celular y el top no carga. La pestaña "Cursos" se crea sola.

## Puntos en el mapa (28 de diciembre de 2026)

`Puntos.gs` es un archivo nuevo. Para publicarlo: crear el archivo "Puntos" en el editor, agregar las cinco funciones `appPunto…`
a `permitidas` en `WhatsApp.gs` y copiar la línea de HERRAMIENTAS de `CapitanApp.gs`. Primero el servidor y después la app.
La pestaña "Puntos" se crea sola. Los puntos salen sin aprobación previa; los administradores los quitan en la app (Mi perfil > Puntos del mapa).
Si alguien pide borrar su cuenta, borrar también sus filas de esta pestaña.

## Aviso si alguien no llega (Llegada.gs)

Orden para publicarlo: 1) pegar en el editor `Llegada.gs`, `Viaje.gs`, `ContactosSOS.gs`, `WhatsApp.gs` y la guía de `CapitanApp.gs`;
2) ejecutar una vez `crearRevisionLlegadas` (crea el activador de cada 5 minutos); 3) publicar una versión nueva de la aplicación web; 4) publicar la app.
Mientras el activador no corra, la app no muestra ni promete el aviso. Los tiempos se cambian en Propiedades del script:
`LLEGADA_RECUERDA_MIN` (30) y `LLEGADA_ALERTA_MIN` (60). Lo enviado queda en la pestaña "Llegadas – Avisos".
- Lista de afiliados (nadie aparece sin decir que sí): cambian `Gente.gs` (pestaña "Lista de afiliados", `appListaPermiso`, `appLista`), `ContactosSOS.gs` (columnas ID, Código del contacto y Estado; el contacto escogido de la lista cuenta desde que acepta), `Invitar.gs`, `Código.gs` e `Index.html` (casilla opcional al afiliarse) y `WhatsApp.gs` (`permitidas` y `appDatos`). Primero Apps Script, después la app.

## El mar de hoy (28 de diciembre de 2026)

`Mar.gs` es un archivo nuevo: cada mañana, cerca de las 6, manda una notificación con las olas y el viento de la zona de cada persona.

1. En el editor: crear "Mar", y pegar `Push.gs`, `CapitanApp.gs` (guía) y la línea `permitidas` de `WhatsApp.gs` (`appMar`).
2. Ejecutar `probarMar`: no envía nada y muestra el texto de cada zona. Open-Meteo limita por dirección y Google comparte las suyas:
   si sale "SIN PRONÓSTICO" o error 429, no instalar el aviso todavía.
3. Ejecutar `probarMarEnMiCelular`: solo le llega al administrador.
4. Publicar versión nueva, después la app, y al final `crearAvisoMar` una vez. Para parar: `quitarAvisoMar`.

`Push.gs`: el aviso del mar vence a las 4 horas, usa su propio espacio en la pantalla (`wa-mar`) y nunca va antes que un SOS sin entregar.
