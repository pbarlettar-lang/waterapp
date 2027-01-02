# Backend de Water App (Google Apps Script)

Copia del proyecto en vivo **"Water App – Registro y Capitán Marea"** en Google Apps Script
(id `13NRM5QXh-y5fnFwx0LRYEETjR7hFVNfMIRszFDgbaXF6Ow_4DGbXAQfh`).

Estos archivos **no se publican solos**: lo que corre de verdad es lo que está en el editor de Apps Script.
Esta carpeta es la copia de respaldo para poder volver atrás y ver qué cambió. Cada vez que se cambie algo
en el editor, copiar aquí el archivo cambiado en el mismo cambio.

Copia rápida de todo el proyecto: Google Drive exporta el proyecto con el tipo
`application/vnd.google-apps.script+json` (todos los archivos en un JSON).

Copia automática diaria: `respaldo/Respaldo.gs`, en un proyecto de Apps Script aparte (instrucciones en el archivo).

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

## Videos cortos en Crew (CrewVideo.gs)

`CrewVideo.gs` es un archivo nuevo; cambian también `Crew.gs` y `WhatsApp.gs`. Orden: 1) Propiedades del script `MUX_TOKEN_ID` y `MUX_TOKEN_SECRET`
(llave de Mux con permiso "Mux Video", leer y escribir) y `CREW_VIDEOS` = `Admin`; 2) pegar los tres archivos y publicar una versión nueva;
3) publicar la app. Sin esas propiedades los videos quedan apagados y Crew sigue igual.
- `CREW_VIDEOS`: `Admin` = solo administradores (prueba), `Sí` = todos, vacío = apagado. `CREW_VIDEOS_MAX`: tope de videos guardados (10 si está vacío).
- La pestaña "Crew videos" se crea sola. Quitar o borrar un video también lo borra de Mux.
- Nadie aprueba los videos: la IA mira un cuadro cada 2 segundos y lo que se dice. Limpio sale solo; con algo prohibido (`CREWVI_PIDE`) se bloquea, se borra y su autor ve el motivo.
  Si la IA no contesta, se reintenta por unas 4 horas y después queda en "Por revisar", sin aviso a los administradores. `crewVideoReloj` es un activador que se pone y se quita solo mientras hay videos por revisar.
- Freno del gasto: ejecutar una vez `prenderFrenoVideos`. Cada hora mide los minutos vistos en Mux (31 días) y guarda el resultado en `CREW_GASTO`. Con 50 % y 80 % de
  `CREWVI_TOPE` avisa a los administradores; desde 80 % no entran videos nuevos; con 100 % se quitan las direcciones públicas en Mux y vuelven solas al bajar de 70 %.
- `crewVideoPonerAlDia`: a mano, una vez, para los videos que quedaron esperando con las reglas de antes.
- Si alguien pide borrar su cuenta, borrar sus videos desde la app o con `crewVideoBorrar_('CR-…')`.

## Crew: avisos de publicaciones nuevas y etiquetas

1. Pegar `Crew.gs`, `Push.gs` y `WhatsApp.gs` (4 funciones nuevas en `permitidas` y `appCrewEtiquetar` en las bloqueadas al revisor). El `Push.gs`
   del editor puede tener el mismo código en otro orden: compararlo antes de reemplazarlo.
2. Versión nueva de la implementación activa y después unir el PR.

Los avisos de publicaciones nuevas quedan **apagados** hasta ejecutar una vez `prenderAvisosCrew` (Paolo quiere ver antes uno en su iPhone).
Tope: 3 avisos al día, mínimo 3 horas entre uno y otro, de 7 a. m. a 9 p. m. (`CREW_AV_DIA`, `CREW_AV_CADA`).

## Crew: muro y perfil de cada persona

Solo cambia `Crew.gs`: `appCrew(token, antes, 'CU-…')` devuelve el perfil de una persona (apodo, foto y publicaciones; nunca su código, celular, correo ni apellido).
Pegar `Crew.gs`, versión nueva de la implementación y después publicar la app.

## Crew: historias de 24 horas

Solo cambia `Crew.gs`: tipo `historia` en la pestaña "Crew" (no sale en el muro, los perfiles ni los avisos). Pegar `Crew.gs`, versión nueva y después publicar la app.
No necesita activador: al abrir Crew, y máximo cada 30 minutos, `crewHistLimpiar_` borra el texto y la foto de las que ya cumplieron 24 horas. Las reportadas o por revisar esperan al administrador, máximo 7 días.

## Puntos del mapa: quién lo puso, puntaje y calificación

Cambian `Puntos.gs` (función nueva `appPuntoCalificar`) y `WhatsApp.gs` (esa función en `permitidas` y en las bloqueadas al revisor).
Primero el servidor y después la app; la app anterior sigue funcionando. La pestaña "Puntos votos" se crea sola.
Si alguien pide borrar su cuenta, borrar también sus filas de "Puntos votos".

## El juego: un solo total de puntos, niveles y actividad

1. Archivo nuevo `Juego.gs`; cambian `Referidos.gs` (`capitanesReferidos_`), `Crew.gs` (`appCrewVotar` guarda "Con nombre"), `Puntos.gs` (`pj` es el total) y `WhatsApp.gs` (`appJuego` en `permitidas`).
2. En la pestaña "Crew votos", escribir `Con nombre (Sí/No)` en la celda E1. Los votos anteriores quedan sin esa marca y siguen anónimos.
3. Versión nueva de la implementación, publicar la app (subir la versión de `sw.js`) y al final ejecutar una vez `prenderAvisosJuego` (mediodía y 6 p. m.).

El total no se guarda: se calcula de las hojas, así que borrar algo le resta sus puntos. Para apagar los avisos, borrar la propiedad `JUEGO_AVISO`.

## El mar de hoy (28 de diciembre de 2026)

`Mar.gs` es un archivo nuevo: cada mañana, cerca de las 6, manda una notificación con las olas y el viento de la zona de cada persona.

1. En el editor: crear "Mar", y pegar `Push.gs`, `CapitanApp.gs` (guía) y la línea `permitidas` de `WhatsApp.gs` (`appMar`).
2. Ejecutar `probarMar`: no envía nada y muestra el texto de cada zona. Open-Meteo limita por dirección y Google comparte las suyas:
   si sale "SIN PRONÓSTICO" o error 429, no instalar el aviso todavía.
3. Ejecutar `probarMarEnMiCelular`: solo le llega al administrador.
4. Publicar versión nueva, después la app, y al final `crearAvisoMar` una vez. Para parar: `quitarAvisoMar`.

`Push.gs`: el aviso del mar vence a las 4 horas, no reemplaza a otro en espera y nunca va antes que un SOS sin entregar.

## Puntos del mapa: fotos

Cambian `Puntos.gs` (cinco funciones `appPuntoFoto…`), `WhatsApp.gs` (`permitidas` y bloqueadas al revisor) y `Crew.gs` (`crewRevisaIA_` acepta otras instrucciones). Primero el servidor y después la app.
La pestaña "Puntos fotos" se crea sola. Las imágenes van en los mismos archivos "Water App – Crew fotos N". Topes: 8 por punto, 3 por persona en cada punto y 20 al día.
Si alguien pide borrar su cuenta, borrar primero sus fotos con `crewFotoBorrar_` (o la fila de cada PF-… en esos archivos) y después sus filas de "Puntos fotos".

## Crew: buscar personas

`CrewBuscar.gs` es un archivo nuevo, y cambia la línea `permitidas` de `WhatsApp.gs` (`appCrewPersonas`). Primero el servidor (versión nueva) y después la app.
Salen todos los que aceptaron las reglas de Crew, aunque no hayan publicado; nunca los bloqueados, los suspendidos ni la cuenta del revisor.

## Crew: el reto de la semana

`CrewReto.gs` es un archivo nuevo; cambian también `Crew.gs` (tres puntos) y `WhatsApp.gs` (`appCrewRetoTema` en `permitidas`). Primero el servidor y después la app.
Las pestañas "Crew retos" y "Crew reto fotos" se crean solas. No necesita activador nuevo: `avisoCrewCadaHora` escoge la foto ganadora cada lunes después de las 7 a. m. y le avisa solo a quien ganó.
Al borrar la cuenta de alguien, borrar también sus renglones en "Crew reto fotos".

## Crew: nadie aprueba lo que sube la gente

Desde el 29 de diciembre de 2026 (pedido de Paolo) las fotos, historias y anécdotas ya no quedan "En revisión". La IA rechaza al momento lo grave y no se guarda; lo demás sale.
Con el primer reporte la IA mira otra vez y, si es grave, se esconde. Con tres reportes se esconde sola. "Por revisar" queda como opción, no como paso obligatorio.

## Crew: varias fotos en una publicación

Solo cambia `Crew.gs`: hasta 5 fotos. La primera se guarda con el ID de la publicación y las demás con `~2`, `~3`…; la columna 16 de "Crew" ("Más fotos") dice en qué archivo quedó cada una. Una nota para toda la publicación. Primero el servidor y después la app.

## Crew: responder comentarios y darles Cool

Cambian `Crew.gs` y `WhatsApp.gs` (`appCrewComCool` en `permitidas`). La columna 10 de "Crew comentarios" ("Responde a") guarda el ID del comentario; el Cool va en "Crew votos" con el ID del comentario y no suma puntos.

## Crew: corregir el texto

Cambian `Crew.gs` y `WhatsApp.gs` (`appCrewEditar` en `permitidas`).

## Crew: seguir gente y mensajes directos

Seguir (`CrewSeguir.gs`) vive en la hoja. Los mensajes (`CrewChat.gs`) viven en Cloudflare, en `servidor-chat/`: Worker `waterapp-chat` + base D1 `waterapp-chat`. Nada se prende solo: cada función tiene su propiedad.

1. Cloudflare: crear la base D1 y correr `esquema.sql`; crear el Worker con `worker.js`, unirle la base como `DB` y un Cron Trigger diario `17 8 * * *`.
2. Apps Script: archivos nuevos `CrewSeguir.gs` y `CrewChat.gs`; cambian `Crew.gs`, `Push.gs` y `WhatsApp.gs`. En la pestaña "Crew ajustes", escribir `Avisar mensajes` en F1. Versión nueva.
3. Propiedades: `CHAT_URL` (la del Worker), `CHAT_APP` (la `/exec?api=1` de la app). Ejecutar `prepararChat` UNA vez: crea la clave de los dos servidores sin que nadie la escriba. Luego `CREW_SEGUIR` = `Admin` y `CREW_MENSAJES` = `Admin`: así solo lo ven los administradores.
4. Publicar la app. Probar con dos administradores.
5. Con el visto bueno de Paolo: ejecutar `prenderSeguirCrew` UNA vez (guarda quiénes arrancan siguiéndose) y poner `CREW_MENSAJES` = `Sí`.

Para apagar: borrar `CREW_MENSAJES` o `CREW_SEGUIR`. Al eliminar una cuenta: `CREW_BORRAR` = código WA- y ejecutar `borrarSocialDePropiedad` ANTES de borrar la fila de "Afiliados".

## Base de datos, etapa 1: Crew y puntaje

La hoja sigue siendo la principal. `Base.gs` (nuevo) copia cada cambio a Cloudflare, en `servidor-datos/`: Worker `waterapp-datos` + base D1 `waterapp-datos`, aparte de `waterapp-chat`. La app lee de allá con `app/base.js`; si algo falla, vuelve sola a la hoja. No toca el ingreso ni el SOS.

**Antes de copiar datos reales hace falta el visto bueno de Paolo y el plan de US$5 al mes activado por Paolo.**

1. Cloudflare: crear la base D1 `waterapp-datos` y correr `esquema.sql`; crear el Worker con `worker.js` y unirle la base como `DB`. No conectar waterpro.com.co.
2. Publicar la política de privacidad nueva (va en esta misma versión de la app).
3. Apps Script: archivo nuevo `Base.gs`; cambian `Zarpes.gs` (`appZarpes`) y dos líneas de `WhatsApp.gs` (`appBasePase` y `appZarpes` en `permitidas` y la llamada a `baseDespues_`). Versión nueva.
4. Propiedad `BASE_URL` (la del Worker, sin / al final). Ejecutar `prepararBase` UNA vez: crea la clave, copia los datos, crea el activador `baseReloj` (cada 10 minutos) y deja `BASE_CREW` = `Admin`.
5. Probar con un administrador, comparar cuántas filas hay en cada lado y medir. Con el visto bueno de Paolo: `BASE_CREW` = `Sí`.

### Etapa 2: mapa, rutas, cursos y mar de hoy (apagada)

Va en los mismos archivos y no hace nada hasta prenderla: con `BASE_MAPA` vacía, ni las coordenadas ni las rutas ni los cursos salen de la hoja. Cambian también `Cursos.gs` (`cursosTop_`) y `Mar.gs` (`marZonas_`).
Requisitos: la etapa 1 andando al menos una semana sin fallas y el visto bueno de Paolo para copiar estos datos.

1. En `privacidad/index.html`, en la frase de Cloudflare, cambiar "de lo que haces en Crew y de tus puntos" por "de lo que haces en Crew, de tus puntos, de los puntos y las rutas que publicas en el mapa, de tus cursos y de la zona que elegiste para el mar de hoy". Publicarla antes de copiar.
2. Ejecutar `prepararMapa` UNA vez: copia todo y deja `BASE_MAPA` = `Admin`. Probar el mapa, una ruta, cursos y el mar con un administrador.
3. Con el visto bueno de Paolo: `BASE_MAPA` = `Sí`. `apagarMapa` la apaga y borra de la base lo que era de esta etapa; Crew y el puntaje siguen.

Lo que se queda en la hoja: el nombre completo y lo que escribió quien reporta (a los administradores les llega un momento después), las rutas de solo enlace, y el registro de avisos, porque por ahí pasan también los del SOS: va en la etapa 5.
Si se cambia `appPuntos`, `appRutas`, `appRuta`, `appCursos`, `appMar` o `appJuegoTabla`, cambiar también `servidor-datos/worker.js` y correr `prueba.mjs`.

Para apagarla: ejecutar `apagarBase`. Si se cierra Crew con `CREW_CERRADA`, ejecutar también `baseReloj` para no esperar los 10 minutos.
Los zarpes no van a la base: la app los pide aparte con `appZarpes` (`Zarpes.gs`), porque las copias de seguridad de 30 días guardarían cuándo alguien no está en su casa.
Si se cambia `appCrew`, `appCrewPersonas`, `appCrewSeguidores` o `appJuego`, hay que cambiar lo mismo en `worker.js`. Lo dice la prueba: `node --experimental-sqlite servidor-datos/prueba.mjs`.

## My boats: varios botes por persona

`Botes.gs` es un archivo nuevo (trae `appBote`, que salió de `WhatsApp.gs`). Cambian `WhatsApp.gs` (`appDatos`, `appBitacora` y `appBoteQuitar` en `permitidas`), `Viaje.gs`, `Llegada.gs`, `ContactosSOS.gs` y la guía de `CapitanApp.gs`. Primero el servidor (versión nueva) y después la app.
La pestaña "Botes" pasa a tener una fila por bote y "Bitácora" suma la columna "ID bote". Las columnas nuevas se agregan solas la primera vez que alguien guarda. La fila de antes no tiene ID y vale como `B0`. Al quitar un bote la fila queda con fecha en "Quitado".
Al eliminar una cuenta hay que borrar TODAS sus filas de "Botes", también las quitadas.

## Crew: próximo zarpe

`Zarpes.gs` es un archivo nuevo; cambian también `Crew.gs` (`appCrew` devuelve `zarpes`, `crewAutor_` entiende `zarpe`) y `WhatsApp.gs` (cinco funciones `appZarpe…` en `permitidas` y dos en las bloqueadas al revisor). Va después de seguir gente y mensajes (PR 118). Primero el servidor y después la app.
La pestaña "Zarpes" se crea sola y cada fila se borra al terminar el día. No necesita activador. No toca `Viaje.gs` ni `Llegada.gs`.
Si alguien pide borrar su cuenta, borrar sus filas de "Zarpes" y su código en las columnas "Buena mar" y "Reportes".

## Autorización única

`Autorizaciones.gs` es un archivo nuevo; cambian `Código.gs` (`registrar`), `Gente.gs` (`listaPoner_`), `Crew.gs` (`crewAceptar_`) y `WhatsApp.gs` (`appDatos` y tres funciones en `permitidas`). Primero el servidor y después la app.
La pestaña "Autorizaciones" se crea sola y es la prueba ante la SIC: no editar ni borrar renglones. El texto vive en `/autoriza.js` y en `Autorizaciones.gs`, palabra por palabra igual; si cambia, subir la versión en los dos y la app le pregunta otra vez a todos.
Al borrar una cuenta, conservar o borrar sus renglones según lo que diga el abogado.

## Crew: quién vio tu story y guardar

`CrewVistas.gs` y `CrewGuardar.gs` son archivos nuevos; cambian también `Crew.gs`, `CrewReto.gs` (textos), `CapitanApp.gs` (nombres del menú) y `WhatsApp.gs` (`appCrewVio`, `appCrewVistas` y `appCrewGuardar` en `permitidas`). Primero el servidor y después la app.

### Crew: Groups por deporte

Archivo nuevo `CrewGrupos.gs` (pestaña "Crew grupos", se crea sola); cambian `Crew.gs` (columna 17 "Grupo"), `CrewVideo.gs` y `WhatsApp.gs` (`appCrewGrupos` y `appCrewGrupo` en `permitidas`). En la app: `crew-grupos.js`. Primero el servidor y después la app.

## Listo para el lanzamiento (hilo "Dejar la app lista para el lanzamiento")
Pegar ANTES de unir el PR: `CorreoCodigo.gs` completo y, en `WhatsApp.gs`, solo la función `appPedirCodigo`. Guardar y nueva versión. Como toca el correo de los códigos, después se pide UN código real para comprobar.

## Rutas hechas a mano por la gente

1. Archivo nuevo `RutasGente.gs` (usa funciones de `Puntos.gs` y `Crew.gs`); cambian `WhatsApp.gs` (siete funciones `appRuta…` en `permitidas` y tres en las bloqueadas al revisor), `Juego.gs` (puntos por compartir rutas) y `CapitanApp.gs` (guía).
2. Versión nueva de la implementación y después publicar la app (subir la versión de `sw.js`). Las pestañas "Rutas" y "Rutas votos" se crean solas.

Topes: 100 puntos por ruta, 10 rutas al día. Con 3 reportes se esconde sola y ahí se avisa a los administradores, que la revisan desde la app (Rutas).
Si alguien pide borrar su cuenta, borrar también sus filas de "Rutas" y "Rutas votos".

## Sea live: cómo está el mar, contado por todos

Cambian `Pesca.gs` y la guía de `CapitanApp.gs`; `WhatsApp.gs` no cambia (usa `appPesca(token, 'mar')` y `appPescaReportar` con `l`). Primero el servidor (versión nueva) y después la app.
La pestaña "Pesca reportes" gana sola la columna L "Desde (p/m/a)": playa, muelle o en el agua; vacía = salió de Fishing. Sea live muestra todo reporte que diga cómo está el mar; Fishing, solo los suyos. El límite de 8 al día es uno solo para los dos.

## Fishing: reporte en vivo, Fish ID y vedas

`Pesca.gs` es un archivo nuevo; cambian también `WhatsApp.gs` (`permitidas` y bloqueadas al revisor) y la guía de `CapitanApp.gs`. Primero el servidor (versión nueva) y después la app.
Las pestañas "Pesca reportes" y "Pesca fish id" se crean solas. A las 24 horas se borran el texto y la foto de cada reporte.
- Fish ID está apagado hasta poner la propiedad del script `PEZ_IA` = `Admin` (prueba) o `Sí` (todos). `PEZ_MODELO` = modelo de IA (vacío: el del chat). `PEZ_MES` = máximo de fotos al mes entre todos (vacío: 500). `prenderFishID` (se corre una vez en el editor) pone las tres como las aprobó Paolo.
- Vedas y tallas: están en `app/pesca.js` (`VEDAS`, `ESP`), cada una con su norma. Nada entra sin fuente oficial. Al revisarlas, cambiar `REVISADO` y `CADUCA`: un año después de la última revisión la app deja de decir si hay veda y pide confirmar.
- Al borrar la cuenta de alguien, borrar también sus filas en las dos pestañas y sus fotos (RP-…).

## Licencias de capitanes e incentivo por referido (29 de diciembre de 2026)

1. Archivo nuevo `Licencias.gs`. Cambian `Referidos.gs` (pestaña `Promotores` y montos), `Proveedores.gs` (`guardarExtrasPostulacion_`, `correoLicenciaCapitan_`, `extrasProveedores_`), `CapitanApp.gs` (una línea) y `WhatsApp.gs` (`appPostular`, `appRevisarPostulacion`, `appPostulaciones`, `appDatos`, `REVISOR_BLOQUEADAS_` y `permitidas`).
2. Publicar el script y enseguida la app: con la app vieja no se puede aprobar a un capitán, porque falta la casilla de la licencia.
3. Avisos de vencimiento: apagados. `probarAvisoLicencia` le manda los dos correos solo a Paolo. Con su OK, ejecutar una vez `prenderAvisosLicencia`.
4. Con la licencia vencida nadie ve el contacto del capitán hasta aprobar la nueva (decisión de Paolo). Se apaga con la propiedad `LICENCIA_PAUSA` = `No`.

## Cada proveedor edita su perfil

`PerfilProveedor.gs` es un archivo nuevo; cambian `Proveedores.gs` (una línea en `extrasProveedores_`), `WhatsApp.gs` (`appDatos`, `appMisPostulaciones`, dos funciones en `permitidas` y una en las bloqueadas al revisor) y la guía de `CapitanApp.gs`. Primero el servidor (versión nueva) y después la app (`app/perfil-prov.js`).
La pestaña "Perfiles cambios" se crea sola: guarda cada dato antes y después. Para devolver un cambio, copiar el valor de "Antes" a la pestaña Proveedores.

## Crew: News y publicar como Water Pro

`CrewNoticias.gs` es un archivo nuevo; cambian también `Crew.gs` y `CrewGrupos.gs`. En la app: `crew-noticias.js`. No hay funciones nuevas en `permitidas`. La pestaña "Crew noticias" se crea sola.

1. Primero el servidor (versión nueva) y después la app. Publicar como Water Pro queda listo para los administradores; News queda apagada.
2. En el editor, ejecutar `probarNoticias`: no publica nada, muestra qué medios contestaron y qué noticias saldrían. Si un medio no contesta, quitarlo o cambiar su dirección en `NOTI_MEDIOS`.
3. Con el visto bueno de Paolo, ejecutar `prenderNoticias` UNA vez: abre la pestaña para todos, publica hasta tres y deja tres activadores de `buscarNoticias` (7 a. m., 12 m. y 5 p. m.; una noticia cada vez, máximo 3 al día). `apagarNoticias` la cierra y quita los activadores.

Para agregar un medio, sumarlo a `NOTI_MEDIOS` con su dominio: solo se aceptan enlaces de ese dominio. Lo que se quita con "Quitar de News" no vuelve a salir.
Lo de Water Pro va con el código `WATERPRO`; la columna "Revisado por" dice quién del equipo lo publicó, y la app no lo muestra.

## Daily challenge: pregunta del día y racha

`Reto.gs` es un archivo nuevo; cambian `Juego.gs` (una línea en `juegoTodos_` y otra en `appJuego`), `WhatsApp.gs` (`appReto` en `permitidas`) y la guía de `CapitanApp.gs`. En la app: `reto.js` y `reto-banco.js` (preguntas y dibujos). Primero el servidor (versión nueva) y después la app.
La pestaña "Reto diario" se crea sola, con un renglón por persona. No necesita activador ni manda avisos. Al borrar una cuenta, borrar también su renglón.
La pregunta sale del número de día: con 70 preguntas, se repiten cada 70 días. Para agregar, sumarlas a `P` en `reto-banco.js` y su inglés a `i18n-en.js`.

## Entrar sin código al inscribirse y correo para quien no ha entrado (30 de diciembre de 2026)

1. Archivos nuevos `Entrada.gs` y `CorreoEntrar.gs`. Cambian `Código.gs` (`registrar`), `WhatsApp.gs` (`permitidas`, `T.sesiones`, `appPedirCodigo`, `appVerificar`, `sesion_`, `esAdmin_`, `appMisPostulaciones`, `appDatos`, `appAdmin`), `CorreoCodigo.gs` (devuelve por dónde salió), `Licencias.gs`, `Proveedores.gs` y `PerfilProveedor.gs` (usan `correoDe_`). Las columnas de Sesiones pasan de tres a cuatro sin tocar lo que hay; la pestaña "Ingresos" se crea sola.
2. Primero el servidor (versión nueva) y después la app y la página. La página vieja sigue funcionando: sin `directo` se pide código.
3. Después de publicar, pedir UN código real y hacer UNA inscripción de prueba.
4. Apagar la entrada directa sin publicar: propiedad del script `ENTRADA_DIRECTA` = `No`.
5. Correo: `pruebaCorreoEntrar`, `verCorreoEntrar` y, con el OK de Paolo, `ENTRAR_OK = true` y `programarCorreoEntrar`. Necesita que el paso 2 esté publicado, porque el botón usa `appEntrarEnlace`.

Todo permiso nuevo que dependa del correo de la persona debe usar `correoDe_(u)`, nunca `u.correo`: quien entró al inscribirse todavía no ha demostrado que el correo es suyo.

## Bitácora del bote compartida, archivos e inventario

`BitacoraBote.gs` es un archivo nuevo; cambian `WhatsApp.gs` (`permitidas`, columnas de `T.bitacora`, `REVISOR_BLOQUEADAS_` y la bitácora de `appDatos`), `Push.gs` (un aviso de la bitácora nunca tapa un SOS) y la guía de `CapitanApp.gs`. En la app: `bitacora.js` e `inventario.js`. Las pestañas "Botes gente" e "Inventario" se crean solas, y las columnas nuevas de "Bitácora" se agregan al final.

1. Primero el servidor (versión nueva) y después la app. Sin el paso 2 todo funciona menos los archivos: la app no muestra esos botones.
2. Archivos (con el OK de Paolo, porque R2 cobra después de 10 GB): en Cloudflare, crear el bucket R2 privado `waterapp-archivos` y el Worker `waterapp-archivos` con `servidor-archivos/worker.js`, enlazando el bucket como `ARCHIVOS`. Poner la propiedad del script `ARCH_URL` con la dirección del Worker, sin barra al final, y enseguida ejecutar UNA vez `prepararArchivos`. No abrir el bucket al público.
3. Lista de equipo: está en `app/inventario.js` (`LISTA`), con su norma. Nada entra sin fuente oficial de la DIMAR. Si la norma cambia, no reutilizar una clave para otra cosa: los inventarios guardados usan esas claves.
4. Dónde está el bote (`app/ubicacion.js`, `appBitaUbicar`): el permiso es por marina, columna "Ubicación" de "Botes gente" (se escribe sola; si la pestaña ya existía, poner ese título en K1). La última posición vive solo en CacheService, máximo 6 horas; no pasarla a la hoja sin cambiar la política de privacidad.
5. Horas de los motores (`app/motores.js`, `appBitaMotores`): se guardan en la columna "Motores" de "Botes" (se crea sola). Las tres columnas viejas (horas, cada cuánto, último cambio) quedan con el motor al que le falta menos; cambiarlas a mano en la hoja ya no tiene efecto cuando esa columna está llena.
6. Daños pendientes, cotizaciones y fotos del bote (`app/cotiza.js`, `app/fotos.js`, `appBitaCotizar`): la pestaña "Cotizaciones" y la columna "Fotos que faltaron" de "Bitácora" se crean solas. Un daño sigue pendiente mientras su "Estado" esté vacío; el arreglo escribe ahí "Arreglado ID". Los precios nunca van en los avisos ni le llegan al capitán. Las seis vistas de `FOTO_VISTAS` son las mismas de `fotos.js`: no cambiar sus claves. Las fotos del bote se suben a 1280 px; si crecen mucho, revisar el espacio de R2.
7. WhatsApp de la marina: sale de su ficha en "Proveedores" (columna WhatsApp, activa), no hay otra lista. La ficha queda unida a la bitácora por la columna "Proveedor (ID)" de "Botes gente" (poner ese título en L1). Para que se pueda escoger al invitar, el Tipo de la ficha debe decir "Marina". Un cambio de número tarda hasta 10 minutos.
8. Al eliminar una cuenta, ANTES de borrar sus filas de "Botes": poner el código en la propiedad `BITA_BORRAR` y ejecutar `borrarBitacoraDePropiedad`.

## Seguridad del servidor (31 de diciembre de 2026, versión 109)
- El servidor **nunca devuelve páginas HTML** (`HtmlService`): una página de Apps Script deja que cualquiera ejecute todas las funciones cuyo nombre no termina en `_`. `doGet` solo responde texto. `Index.html` ya no se usa.
- Las funciones de mantenimiento (prender, apagar, probar, enviar) empiezan con `soloEditor_();`. **Para ejecutar cualquiera de las que nombra esta guía:** poner `MANTENIMIENTO` en `true` en `Código.gs`, guardar, ejecutarla, volver a `false` y guardar. Nunca publicar una versión con `true`. Las que llama un activador no llevan ese candado.
- Código de ingreso: máximo 15 intentos fallidos por cuenta cada hora (`OTP_HORA`), aunque el correo falle; al pasarse avisa a los administradores.
- Chat del Capitán: 30 mensajes al día por persona, sin importar cómo escriba su dato; el chat de la página web tiene además un tope de 300 al día entre todos (`CHAT_WEB_DIA`).

## Denuncias y buenas obras (2 de enero de 2027)
1. Archivo nuevo `Denuncias.gs`; cambia `WhatsApp.gs` (`permitidas`, `REVISOR_BLOQUEADAS_` y `denPatro` en `appDatos`). Primero el servidor y después la app. La pestaña "Denuncias" se crea sola.
2. La copia para la CRA nace apagada. Para prenderla, con el visto bueno de Paolo: ejecutar `pruebaDenunciaCRA` (le llega a él), poner en `DENUNCIAS_CORREO` el correo oficial de peticiones de la CRA y ejecutar una vez `programarDenuncias`.
3. Las anónimas no guardan el código de la persona. No agregarles estadísticas, puntos ni avisos con nombre.
4. En la columna "Seguimiento" se escribe qué contestó la autoridad, y sale en la lista.
5. Al eliminar una cuenta, borrar también sus filas con su código en "Denuncias".
6. Lo que el Capitán dice de la CRA está en `CRA_CAPITAN` (`CapitanApp.gs`), con datos de las noticias oficiales de la CRA. Sirve para el chat y la voz. Revisar los datos cada cierto tiempo.
