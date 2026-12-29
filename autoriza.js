/* Water App · autorización única. La usan el registro (/) y la app (/app/). El mismo texto está en apps-script/Autorizaciones.gs, que
   guarda la prueba: si cambia una palabra aquí, cambiarla allá y subir la versión en los dos (así se le pregunta otra vez a todos). */
const AUTORIZA = (() => {
  const V = '2026-12-29';
  const ITEMS = [
    { k: 'base', t: 'Mi cuenta y la app', d: 'ILTS S.A.S., que opera Water App, usa mis datos para crear mi cuenta, contactarme sobre ella, darme las herramientas de la app, guardar mis conversaciones con el Capitán Monkey y mejorar el servicio. Algunos de sus proveedores los guardan fuera de Colombia.' },
    { k: 'com', t: 'Crew y la comunidad', d: 'Tengo 18 años o más y acepto las reglas de Crew: publico solo lo mío o con permiso. Otros afiliados me encuentran por mi nombre, la inicial de mi apellido, mi apodo o mi ciudad, y pueden seguirme, escribirme y pedirme que sea su contacto.' },
    { k: 'nov', t: 'Novedades', d: 'Water Pro me envía eventos, noticias y descuentos, suyos y de sus aliados, por WhatsApp y correo. No les entrega mis datos a los aliados.' }
  ];
  const APARTE = 'Otros afiliados no ven tu celular ni tu correo sin tu permiso. Ubicación, contactos de emergencia y licencia se piden aparte. Cámbialo cuando quieras en Mi perfil.';
  const css = document.createElement('style');
  css.textContent = '.auI{display:flex;gap:12px;align-items:flex-start;margin:0 0 14px;font-weight:400;font-size:15px;line-height:1.45;text-align:left}.auI b{display:block;font-size:16px;line-height:1.3;margin-bottom:2px}.auI input{width:24px;height:24px;min-height:0;flex:none;margin:0;accent-color:#0098ce}label.auI{cursor:pointer}.auN{font-size:14px;line-height:1.45;margin:0 0 16px}.auP{flex:none;width:8px;height:8px;margin-top:7px;background:#00bae4}';
  document.head.appendChild(css);
  /* elegir = false: los tres puntos, para "Acepto todo". elegir = true: las tres casillas, siempre sin marcar. */
  const lista = elegir => ITEMS.map(x => elegir
    ? `<label class="auI"><input type="checkbox" name="au_${x.k}"><span><b>${x.t}</b><span>${x.d}</span>${x.k === 'base' ? ' <em>Necesario para usar Water App.</em>' : ''}</span></label>`
    : `<div class="auI"><span class="auP" aria-hidden="true"></span><span><b>${x.t}</b><span>${x.d}</span></span></div>`).join('')
    + `<p class="auN"><span>${APARTE}</span> <a href="/reglas/" target="_blank" rel="noopener">Reglas de Crew</a> · <a href="/privacidad/" target="_blank" rel="noopener">Política de privacidad</a></p>`;
  const dato = (de, base, com, nov) => ({ v: V, base: !!base, com: !!com, nov: !!nov, de, en: window.WA_LANG === 'en' });
  const todo = de => dato(de, true, true, true);
  const leer = (caja, de) => { const m = k => { const i = caja.querySelector(`[name=au_${k}]`); return !!(i && i.checked); }; return dato(de, m('base'), m('com'), m('nov')); };
  return { V, ITEMS, APARTE, lista, todo, leer };
})();
