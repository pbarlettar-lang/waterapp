# Water App: reglas del proyecto

App web de náutica (Colombia). La usan personas en el mar: el ingreso y el SOS no pueden fallar.
Este repositorio es público: nunca escribas aquí claves, teléfonos, correos ni datos de personas. Las claves viven en *Propiedades del script*.

## Dónde está cada cosa
- `app/`: la app (HTML y JavaScript sin compilar ni instalar nada). `index.html` en la raíz: la página de inscripción.
- `apps-script/`: **copia** del servidor. Lo que corre de verdad está en el editor de Apps Script. Lee de `LEEME.md` solo la sección de lo que vas a tocar.
- `servidor-chat/`, `servidor-datos/`, `servidor-archivos/`: servidores en Cloudflare. Los dos primeros tienen `prueba.mjs`.
- `tiendas/`: paquetes para Google Play y App Store.
- Unir a `main` **publica** la página y la app de una vez (GitHub Pages).

## Antes de publicar
Sigue la receta `.claude/skills/publicar/SKILL.md`. Nada se publica sin el visto bueno de Paolo.

## Lo que no se toca
- El servidor nunca devuelve `HtmlService`, y `MANTENIMIENTO` se publica siempre en `false`.
- Toda función nueva de mantenimiento empieza con `soloEditor_();`, menos las que llama un activador. Lo interno termina en `_`.
- Un permiso que dependa del correo de la persona usa `correoDe_(u)`, nunca `u.correo`.
- Nada de correos, avisos ni mensajes a usuarios o proveedores sin mandarle antes una prueba real a Paolo y tener su visto bueno.
- Tras cualquier cambio al ingreso, al correo o al dominio, pide un código real y comprueba que llegó.
- Vedas, tallas, equipo obligatorio y señales: solo con fuente oficial. Si no la hay, no se agrega.
- Antes de contratar o prender algo que cueste, explícaselo a Paolo.

## Pantallas y textos
- Limpias y fáciles: muchos usuarios son personas mayores. Letra grande, buen contraste, botones cómodos, sin aspecto infantil.
- Colores y letras: usa las variables y clases que ya están en los estilos de `app/index.html`; no inventes otras. Manda el manual de marca de Water Pro.
- Spanglish: palabras cortas y conocidas en inglés para botones y secciones, explicaciones en español. SOS, seguridad y permisos, en español sencillo.
- Cada texto nuevo lleva su inglés en `i18n-en.js`.
- Una función nueva va en Tools, dentro de su grupo, y se agrega a `SEC` en `app/buscar.js` con palabras de todos los días. En la pantalla principal cada cosa sale una sola vez.
- Las imágenes se guardan en la app; nunca se enlazan desde otros sitios.
- Para saber si es Android usa `ES_ANDROID`: algunas tabletas se identifican como computador.

## Consumo
Trabajo corto: lee solo lo necesario y repite solo la prueba que falló.
