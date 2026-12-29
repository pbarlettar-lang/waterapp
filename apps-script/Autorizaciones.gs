/**
 * Water App – Autorización única: qué aceptó cada persona, cuándo y con qué texto (Ley 1581 de 2012, arts. 9 y 17b; Decreto 1377 de 2013, arts. 5 y 8).
 *
 * Pestaña "Autorizaciones": un renglón por cada decisión. Nunca se corrige ni se borra un renglón viejo: es la prueba.
 * El texto es el mismo de /autoriza.js. Si cambia, subir AUTORIZA_V en los dos: la app le pregunta otra vez a todos, una sola vez.
 *
 * Aceptar "Crew y la comunidad" equivale a aceptar las reglas de Crew y a aparecer en la lista de afiliados: nadie acepta dos veces.
 * No marcar algo nunca quita lo que la persona ya había aceptado en Crew o en la lista; eso se retira en Mi perfil → Mis autorizaciones.
 * API (lista "permitidas" de WhatsApp.gs): appAutorizar, appAutorizaciones, appAutorizaRetirar.
 */
const AUTORIZA_V = '2026-12-29';
const AUTORIZA_TXT = {
  base: 'ILTS S.A.S., que opera Water App, usa mis datos para crear mi cuenta, contactarme sobre ella, darme las herramientas de la app, guardar mis conversaciones con el Capitán Monkey y mejorar el servicio. Algunos de sus proveedores los guardan fuera de Colombia.',
  com: 'Tengo 18 años o más y acepto las reglas de Crew: publico solo lo mío o con permiso. Otros afiliados me encuentran por mi nombre, la inicial de mi apellido, mi apodo o mi ciudad, y pueden seguirme, escribirme y pedirme que sea su contacto.',
  nov: 'Water Pro me envía eventos, noticias y descuentos, suyos y de sus aliados, por WhatsApp y correo. No les entrega mis datos a los aliados.'
};
const AUTORIZA_COLS = ['Fecha', 'Código', 'Versión', 'Mi cuenta y la app', 'Crew y la comunidad', 'Novedades', 'Dónde', 'Idioma', 'Texto que vio'];
const autorizaHoja_ = () => hoja_('Autorizaciones', AUTORIZA_COLS);

/** Versión que ya respondió ('' si ninguna). Guardada 6 horas para no demorar la entrada a la app. */
function autorizaVersion_(codigo) {
  const c = CacheService.getScriptCache(), k = 'aut_' + codigo, g = c.get(k);
  if (g !== null) return g === '-' ? '' : g;
  let v = ''; filasHoja_(autorizaHoja_(), AUTORIZA_COLS.length).forEach(r => { if (String(r[1]) === String(codigo) && r[3] === 'Sí') v = String(r[2]).replace(/^'/, ''); });
  c.put(k, v || '-', 21600); return v;
}
const autorizaNov_ = (codigo, si) => { const i = filas_().findIndex(r => String(r[2]) === String(codigo)); if (i >= 0) afiliados_().getRange(i + 2, 16).setValue(si ? 'Sí' : 'No'); };

/** d: { v, base, com, nov, de: 'registro'|'app'|'perfil', en }. Devuelve '' o el error. */
function autorizaGuardar_(u, d) {
  if (!d || d.base !== true) return 'Para usar Water App necesitamos tu permiso para “Mi cuenta y la app”.';
  if (d.v !== AUTORIZA_V) return 'Hay una versión nueva. Cierra la app, ábrela otra vez e intenta de nuevo.';   // nunca se anota un texto que la persona no vio
  const com = d.com === true, nov = d.nov === true, codigo = String(u.codigo), si = x => x ? 'Sí' : 'No';
  // primero la prueba; después lo que esa decisión prende
  viajeConLock_(() => {
    autorizaHoja_().appendRow([hoy_(), codigo, "'" + AUTORIZA_V, 'Sí', si(com), si(nov), ['registro', 'app', 'perfil'].indexOf(d.de) >= 0 ? d.de : '', d.en === true ? 'Inglés' : 'Español', ['base', 'com', 'nov'].map(k => AUTORIZA_TXT[k]).join('\n')]);
    autorizaNov_(codigo, nov);
    if (codigo !== crewRevisor_()) { if (com) listaPoner_(codigo, true, AUTORIZA_TXT.com); else if (listaPermiso_(codigo) === null) listaPoner_(codigo, false); }
  });
  if (com) crewAceptar_(u, true, AUTORIZA_TXT.com);
  CacheService.getScriptCache().put('aut_' + codigo, AUTORIZA_V, 21600);
  return '';
}

function appAutorizar(token, d) {
  return conSesion_(token, u => { const e = autorizaGuardar_(u, d); return e ? { ok: false, error: e } : Object.assign({ ok: true }, autorizaEstado_(u.codigo)); });
}
function autorizaEstado_(codigo) {
  const f = filas_().find(r => String(r[2]) === String(codigo));
  return { v: autorizaVersion_(codigo), com: crewAceptadas_(codigo), lista: listaPermiso_(codigo) === true, nov: !!f && f[15] === 'Sí' };
}
function appAutorizaciones(token) { return conSesion_(token, u => Object.assign({ ok: true }, autorizaEstado_(u.codigo))); }

/** Retirar es tan fácil como aceptar. que: 'com' (Crew y la lista) o 'nov'. Lo publicado sigue hasta que la persona lo borre. */
function appAutorizaRetirar(token, que) {
  return conSesion_(token, u => {
    if (que !== 'com' && que !== 'nov') return { ok: false, error: 'Datos incompletos' };
    const codigo = String(u.codigo);
    viajeConLock_(() => {
      autorizaHoja_().appendRow([hoy_(), codigo, "'" + AUTORIZA_V, '', que === 'com' ? 'Retirada' : '', que === 'nov' ? 'Retirada' : '', 'perfil', '', '']);
      if (que === 'nov') return autorizaNov_(codigo, false);
      listaPoner_(codigo, false);
      const sh = crewH_('a'), F = crewF_(sh); for (let i = F.length - 1; i >= 0; i--) if (String(F[i][0]) === codigo) sh.deleteRow(i + 2);
    });
    return Object.assign({ ok: true }, autorizaEstado_(codigo));
  });
}
