/* Water App · Premio de la semana (pantallas #/premio y #/premio/revisar). Apagado: mientras el servidor no diga que hay un premio, aquí no sale nada.
   Las reglas y el puntaje los pone el servidor (apps-script/Premio.gs). Apple y Google exigen que las bases estén dentro de la app. */
const PREMIO = (() => {
  const css = document.createElement('style');
  css.textContent = `.pmC{display:block;margin:4px 18px 12px;padding:16px;border-radius:18px;background:linear-gradient(160deg,var(--sea),#1d5568);border:1.5px solid var(--gold);color:var(--sand);text-decoration:none}.pmC small{display:block;color:var(--gold);font-weight:700;font-size:14px}.pmC h2{margin:4px 0;font-size:22px;font-weight:400;line-height:1.15;overflow-wrap:anywhere}.pmC p{margin:0;font-size:15px;line-height:1.35}.pmC .pmV{display:inline-block;margin-top:10px;font-weight:800;color:var(--gold)}.pmH{margin:22px 0 6px;font-size:18px}.pmL{margin:0;padding-left:20px;line-height:1.45;font-size:15px}.pmL li{margin:7px 0}.pmK{font:400 24px 'Bowlby One',sans-serif;color:var(--lime);letter-spacing:.04em;margin:8px 0}`;
  document.head.appendChild(css);
  let D = null, t = 0, pide = null;
  const cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo;
  const mio = () => D && D.c === cod() ? D : null;
  function traer(fuerza) {
    const c = cod(); if (pide) return pide; if (!S.token || !c || (!fuerza && mio() && Date.now() - t < 6e5)) return Promise.resolve(mio());
    return pide = api('appPremio', S.token).then(r => { if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos cargar el premio.'); D = Object.assign({ c }, r); t = Date.now(); return D; }).finally(() => { pide = null; });
  }
  const en = () => window.WA_LANG === 'en', fecha = ms => new Date(ms).toLocaleDateString(en() ? 'en-US' : 'es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' });
  const pesos = n => '$' + Number(n).toLocaleString('es-CO');
  const tarjeta = () => {
    const d = mio(); if (!d) return ''; const p = d.premio, a = d.antes; let o = '';
    if (d.revisar) o += `<a class="pmC" href="#/premio/revisar"><small>Solo administradores</small><p>Falta confirmar quién ganó la semana pasada</p><span class="pmV">Revisar</span></a>`;
    if (a && a.mio) o += `<a class="pmC" href="#/premio"><small>¡Ganaste el premio de la semana!</small><h2 class="disp" translate="no">${esc(a.que)}</h2><span class="pmV">Ver cómo reclamarlo</span></a>`;
    if (p) o += `<a class="pmC" href="#/premio"><small>Premio de la semana</small><h2 class="disp" translate="no">${esc(p.que)}</h2><p><span>Lo pone</span> <b translate="no">${esc(p.prov)}</b></p><span class="pmV">${p.dentro ? 'Ver cómo vas' : 'Ver las bases'}</span></a>`;
    return o;
  };
  /* la llama la tabla de posiciones, solo si el servidor dijo que el premio está prendido */
  const montarTarjeta = E => { if (!E) return; const pon = () => { if (E.isConnected) E.innerHTML = tarjeta(); }; pon(); traer().then(pon).catch(() => {}); };
  const NO = { equipo: 'El equipo de Water App no participa.', nueva: 'Podrás participar cuando tu cuenta tenga más de una semana.', suspendida: 'Tu cuenta no puede participar.', gano: 'Ya ganaste hace poco. Podrás volver a participar pronto.', crew: 'Para participar, entra primero a Crew y acepta sus reglas.' };
  const puesto = (x, i) => `<a class="jgF${x.yo ? ' jgMio' : ''}" href="#/crew/${esc(x.u)}"><b class="${i < 3 ? 'jgTop' : ''}">${i + 1}</b>${CREW.cara(x.q, x.av)}<span><strong translate="no">${esc(x.q)}</strong></span><em>${x.n}</em></a>`;
  const bases = p => { const r = p.reglas; return `<h2 class="disp pmH">Bases</h2><ul class="pmL">
    <li><span>Organiza Water App (ILTS S.A.S., NIT 901.085.717-5, Barranquilla). El premio lo pone</span> <b translate="no">${esc(p.prov)}</b>.</li>
    <li>${`Va del ${fecha(p.sem)} al ${fecha(p.fin - 1)}, hora de Colombia.`}</li>
    <li>${`Hay un solo premio. Vale ${pesos(p.valor)} aproximadamente y no se cambia por dinero.`}</li>
    <li>Participar es gratis y voluntario. No hay que comprar nada.</li>
    <li>Es para mayores de 18 años que usan Crew. No participan el equipo de Water App, el proveedor ni sus familias.</li>
    <li>${`Tu cuenta debe tener mínimo ${r.cuenta} días al empezar la semana. Quien gana descansa ${r.descanso} semanas.`}</li>
    <li>${`Gana quien tenga más puntos del premio, con la aprobación de mínimo ${r.gente} personas distintas.`}</li>
    <li>No hay sorteo. Si hay empate, gana quien llegó primero a ese puntaje.</li>
    <li>El equipo revisa antes de confirmar. Quedan por fuera las cuentas falsas, los puntos inventados y los acuerdos para darse Cool.</li>
    <li>${`Quien gana tiene ${r.reclamo} días para reclamar. Si nadie cumple las bases, no hay premio esa semana.`}</li>
    <li>Mostramos en la app el nombre de Crew de quien gana. No le damos tus datos al proveedor: tú le escribes con tu clave.</li>
    <li>El SOS y navegar nunca dan puntos. No salgas con mal tiempo ni te acerques a un peligro por un punto.</li>
    <li>Google y Apple no patrocinan este premio ni tienen nada que ver con él.</li></ul>
    <h2 class="disp pmH">Condiciones del proveedor</h2><p translate="no" style="margin:0;line-height:1.45;overflow-wrap:anywhere">${esc(p.cond)}</p>`; };
  const cuenta = p => { const r = p.reglas; return `<h2 class="disp pmH">Qué cuenta</h2><p style="margin:0 0 6px;line-height:1.45">Solo cuenta lo que otra persona aprobó. Por eso no es igual a tu total de puntos.</p><ul class="pmL">
    <li>Tus puntos del mapa, rutas y publicaciones de esta semana, cuando alguien les da Cool, una nota de 8 a 10, o 4 o 5 anclas.</li>
    <li>${`Cada aprobación que recibes suma 1, máximo ${r.porPersona} de la misma persona.`}</li>
    <li>${`Máximo ${r.dia} puntos al día por lo que publicas.`}</li>
    <li>No cuentan comentar, calificar, invitar ni la Escuela.</li>
    <li>No cuenta la aprobación de cuentas nuevas, de quien te invitó o de quien invitaste.</li></ul>`; };
  const pinta = () => {
    const d = mio(); if (!d) return '<div class="empty">Cargando…</div>'; const p = d.premio, a = d.antes; let o = '';
    if (a && a.mio) o += `<div class="cd" style="text-align:center;border:1.5px solid var(--gold);margin-bottom:14px"><strong style="color:var(--gold)">¡Ganaste el premio de la semana!</strong><h2 class="disp" translate="no" style="margin:8px 0;font-size:24px">${esc(a.que)}</h2><p style="margin:0">Tu clave</p><p class="pmK" translate="no">${esc(a.mio.clave)}</p><p translate="no" style="margin:0 0 8px;line-height:1.45;overflow-wrap:anywhere">${esc(a.mio.como)}</p><p class="mut" translate="no" style="margin:0;font-size:14px;overflow-wrap:anywhere">${esc(a.mio.cond)}</p></div>`;
    else if (a) o += `<div class="cd" style="margin-bottom:14px"><p class="mut" style="margin:0 0 4px;font-size:14px">Semana pasada</p>${a.res === 'gano' && a.q ? `<b translate="no">${esc(a.q)}</b> <span>ganó</span> <b translate="no">${esc(a.que)}</b>` : `<span>${a.res === 'revision' ? 'Estamos revisando quién ganó.' : 'Nadie cumplió las bases.'}</span>`}</div>`;
    if (!p) return o || '<div class="empty">Esta semana no hay premio.</div>';
    o += `<div class="cd" style="text-align:center;padding:22px 16px"><p class="mut" style="margin:0">Premio de la semana</p><h2 class="disp" translate="no" style="margin:8px 0;font-size:26px;line-height:1.15;overflow-wrap:anywhere">${esc(p.que)}</h2><p style="margin:0"><span>Lo pone</span> <b translate="no">${esc(p.prov)}</b></p><p class="mut" style="margin:8px 0 0;font-size:15px">${`Termina el ${fecha(p.fin - 1)}`}</p></div>`;
    if (p.dentro) o += `<div class="cd" style="margin-top:12px"><strong>Ya estás participando</strong><p style="margin:6px 0 0">${p.yo ? `<span>${`Llevas ${p.yo.n} puntos del premio y vas de ${p.yo.p}.`}</span> <span>${p.yo.g >= p.reglas.gente ? 'Ya tienes las aprobaciones que hacen falta.' : `Te han aprobado ${p.yo.g} de ${p.reglas.gente} personas.`}</span>` : 'Todavía no tienes puntos del premio.'}</p></div>`;
    else if (p.no) o += `<div class="cd" style="margin-top:12px">${NO[p.no]}${p.no === 'crew' ? '<br><a class="btn aq" href="#/crew" style="margin-top:12px">Ir a Crew</a>' : ''}</div>`;
    else o += `<form id="pmF" class="cd" style="margin-top:12px"><label style="display:flex;gap:12px;align-items:flex-start;line-height:1.4;cursor:pointer"><input type="checkbox" name="ok" style="width:24px;height:24px;flex:none"><span>Tengo 18 años o más, leí las bases y las acepto.</span></label><button class="btn aq w" style="margin-top:14px">Participar</button></form>`;
    if (p.lista.length) o += `<h2 class="disp pmH">Cómo van</h2>${p.lista.map(puesto).join('')}`;
    return o + cuenta(p) + bases(p);
  };
  const pintaRev = r => {
    if (!r.sem) return '<div class="empty">No hay nada por revisar.</div>'; const hay = r.lista.some(x => x.vale), i0 = r.lista.findIndex(x => x.vale);
    return `<p style="margin:0 0 12px;line-height:1.45"><b translate="no">${esc(r.que)}</b> · <span translate="no">${esc(r.prov)}</span></p><p class="mut" style="margin:0 0 14px;font-size:14px;line-height:1.45">Abre cada perfil y mira que sus puntos y fotos sean reales. Desconfía si casi todas las aprobaciones son de ida y vuelta.</p>${r.lista.map((x, i) => `<div class="cd" style="margin-bottom:12px">${puesto(x, i)}<p style="margin:8px 0;font-size:15px;line-height:1.5"><span>${`Personas que aprobaron: ${x.g}`}</span><br><span>${`De ida y vuelta: ${x.r}`}</span><br><span>${`Aprobaciones que no contaron: ${x.x}`}</span></p>${x.vale ? '' : '<p class="mut" style="margin:0 0 8px;font-size:14px">No cumple: le faltan personas que lo aprueben.</p>'}<div style="display:flex;gap:10px;flex-wrap:wrap">${i === i0 ? `<button class="btn aq" data-ac="gana" data-u="${esc(x.u)}">Confirmar que ganó</button>` : ''}<button class="btn sec" data-ac="descartar" data-u="${esc(x.u)}">Descartar</button></div></div>`).join('')}${hay ? '' : '<button class="btn sec w" data-ac="desierto">Nadie cumplió: cerrar sin premio</button>'}`;
  };
  const vista = a => `${cab(a === 'revisar' ? 'Revisar el premio' : 'Premio de la semana', 'tabla')}<div class="pad" id="pmP" style="padding-bottom:40px">${a === 'revisar' ? '<div class="empty">Cargando…</div>' : pinta()}</div>`;
  vista.mount = () => {
    const C = $('#pmP'), falla = e => { if (C.isConnected && !C.querySelector('.cd')) C.innerHTML = `<div class="empty">${esc(e.message)}</div>`; };
    if (/\/revisar$/.test(location.hash)) {
      const carga = () => api('appPremioRevision', S.token).then(r => { if (!r.ok) throw new Error(r.error); if (!C.isConnected) return; C.innerHTML = pintaRev(r); CREW.fotos(C); C.querySelectorAll('[data-ac]').forEach(b => b.onclick = () => decidir(r.sem, b.dataset.u || '', b.dataset.ac, carga)); });
      return void carga().catch(falla);
    }
    const listo = () => { if (!C.isConnected) return; C.innerHTML = pinta(); CREW.fotos(C); const f = $('#pmF'); if (f) f.onsubmit = async e => {
      e.preventDefault(); if (!f.ok.checked) return toast('Marca la casilla para participar.'); const b = f.querySelector('button'); b.disabled = true;
      try { const r = await api('appPremioEntrar', S.token, mio().premio.sem, true); if (!r.ok) throw new Error(r.error); mio().premio.dentro = true; listo(); toast('Ya estás participando.'); traer(true).then(listo).catch(() => {}); } catch (x) { b.disabled = false; toast(x.message); }
    }; };
    if (mio()) listo(); traer(true).then(listo).catch(falla);
  };
  const decidir = (sem, u, ac, luego) => modal(`<h2 class="disp" style="margin:0 0 10px;font-size:22px">${ac === 'gana' ? '¿Confirmar que ganó?' : ac === 'descartar' ? '¿Descartar a esta persona?' : '¿Cerrar sin premio?'}</h2><p style="margin:0 0 12px;line-height:1.45">${ac === 'gana' ? 'Le llega un aviso con su clave. No se puede deshacer.' : ac === 'descartar' ? 'No gana esta semana. Conserva sus puntos y su cuenta.' : 'No se puede deshacer.'}</p><form>${ac === 'descartar' ? '<label class="k">Motivo<input name="m" maxlength="160" required></label>' : ''}<button class="btn aq w" style="margin-top:12px">Confirmar</button><button type="button" class="btn sec w" data-close style="margin-top:10px">Volver</button></form>`, m => {
    const f = m.querySelector('form'); f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('button'); b.disabled = true; try { const r = await api('appPremioResolver', S.token, sem, u, ac, f.m ? f.m.value : ''); if (!r.ok) throw new Error(r.error); m.remove(); t = 0; toast('Listo.'); luego().catch(() => {}); } catch (x) { b.disabled = false; toast(x.message); } };
  });
  return { vista, montarTarjeta };
})();
