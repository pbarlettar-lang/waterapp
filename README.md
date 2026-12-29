# Water App by Water Pro

Página de afiliación y chat con el Capitán Monkey. Publicada en https://www.waterpro.com.co (GitHub Pages).

## Al publicar un cambio en la app (`/app/`)

La app abre con lo guardado en el celular. Para que un cambio llegue de una vez:

1. Sube el número de `C` en `app/sw.js` (por ejemplo, `waterapp-v88` a `waterapp-v89`).
2. Si agregas un archivo que la app carga al abrir, ponlo en la lista `SHELL` de `app/sw.js`.
