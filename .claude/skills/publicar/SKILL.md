---
name: publicar
description: Pasos y revisión automática para publicar un cambio de Water App (app, página o servidor). Úsala antes de unir un PR o de pegar código en Apps Script.
---

# Publicar Water App

1. **Al día.** `git fetch origin main` y une `origin/main` a tu rama. Mira los PR abiertos: si otro toca los mismos archivos o usa el mismo número de versión, ponte de acuerdo antes.
2. **Versión.** Si cambió la app, sube `C` en `app/sw.js` por encima de `main`. Un archivo nuevo que se carga al abrir va también en `SHELL`.
3. **Revisión.** `node .claude/skills/publicar/revisar.mjs`. Con una FALLA no se publica. Un AVISO se lee y se decide. Si tocaste `servidor-chat/` o `servidor-datos/`, corre su `prueba.mjs`. GitHub repite todo esto en cada PR.
4. **Visto bueno.** Paolo aprueba el cambio antes de publicarlo. Un "ok" a otra cosa no cuenta.
5. **Servidor primero** (solo si cambió `apps-script/`):
   - Exporta el proyecto en vivo desde Drive con el tipo `application/vnd.google-apps.script+json` (el id está en `apps-script/LEEME.md`), a un archivo fuera del repositorio.
   - `node .claude/skills/publicar/revisar.mjs --servidor archivo.json`. Solo deben salir distintos los archivos que tú cambiaste, más `Voz.gs`, que en vivo es más viejo. Si sale otro, **no lo pegues**: el de vivo puede ser más nuevo; tráelo primero al repositorio.
   - Recarga el editor, pega solo tus archivos y publica una versión nueva de la misma implementación. Un hilo a la vez en el editor.
   - Exporta y compara otra vez. Si tocaste el ingreso o el correo, pide un código real.
6. **Después la app.** Une el PR con la revisión en verde. Abre la página en vivo y comprueba que `app/sw.js` trae el número nuevo.
7. **Copia del servidor en `main` el mismo día.** Un arreglo que está en vivo y no en `main` se puede deshacer sin querer.
8. **Anota** el cambio en la bitácora y en la memoria del proyecto. Di qué no se probó en un celular real.

Para devolver un cambio de la app, revierte el PR y **sube** otra vez el número de `C`; nunca lo bajes.
