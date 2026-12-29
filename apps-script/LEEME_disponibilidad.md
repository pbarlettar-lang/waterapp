# Disponibilidad de capitanes: cambios en WhatsApp.gs (archivo en vivo, no está en el repo)

1. En `permitidas` (función api_), agregar: `appMiDisponibilidad: appMiDisponibilidad,`
2. En `appDatos`, dentro del `.map(r => { ... })` de proveedores:
   - antes del `return {`: `const ex = EXP[String(r[0])] || {}, ocup = !!ex.ocupado;`
   - `wa: ocup ? '' : String(r[5]).replace(/\D/g, '')`
   - `reservable: !ocup && si_(r[11])`
   - `web: ocup ? '' : ex.web || '', redes: ocup ? [] : ex.redes || [], correo: ocup ? '' : ex.correo || '', ocupado: ocup,`
