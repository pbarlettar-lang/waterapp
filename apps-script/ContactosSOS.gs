/**
 * Water App – Contactos de emergencia y aviso automático del SOS.
 *
 * Cada persona registra hasta 5 contactos. Cuando activa el SOS (y no lo cancela en los primeros
 * segundos), la app llama a appAvisarSOS y a cada contacto le llega:
 *   - un correo con quién es, su celular, el bote, cuántos van a bordo, la hora y el mapa, y
 *   - una notificación en el celular, si ese contacto también tiene Water App con avisos activados.
 * Al tocar "Estoy a salvo", a quienes se les avisó les llega que ya pasó.
 *
 * Hay dos clases de contacto:
 *   - escrito a mano (Estado vacío): sirve apenas se guarda, porque la persona declara que tiene su permiso.
 *   - escogido de la lista de Water App o de "Mi gente": sirve SOLO cuando esa persona acepta en su app. Su celular y su
 *     correo no se copian: se leen de su afiliación, así siempre están al día.
 *
 * Guardacostas NO recibe nada automático hasta que la Armada confirme por escrito el canal.
 * Ese día se llena UNA de estas propiedades del script (no hay que tocar el código):
 *   GC_CORREO        – correo que Guardacostas autorizó para recibir alertas
 *   WA_GUARDACOSTAS  – WhatsApp que Guardacostas autorizó (además exige WA_TOKEN y WA_PHONE_ID)
 *
 * Las pruebas (appProbarSOS) solo le llegan a la misma persona que las pide.
 * API: appGuardarContactos, appContactoInvitar, appContactoResponder, appContactoQuitar, appContactosEstado, appAvisarSOS, appProbarSOS (lista "permitidas" de WhatsApp.gs).
 */
const CONTACTOS_COLS = ['Código', 'Nombre', 'Parentesco', 'Celular', 'Correo', 'Autorizado por el contacto', 'Actualizado', 'ID', 'Código del contacto', 'Estado'];
const SOSAVISOS_COLS = ['ID SOS', 'Fecha', 'Código', 'Tipo', 'Para', 'Canal', 'Resultado'];
const MAX_CONTACTOS = 5;
const contactosHoja_ = () => hoja_('Contactos SOS', CONTACTOS_COLS);
const sosAvisosHoja_ = () => hoja_('SOS – Avisos', SOSAVISOS_COLS);
const filasHoja_ = (sh, cols) => { const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, cols).getValues(); };
const correoOk_ = c => /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']{2,}$/.test(c);

/** Nombre y apellido: en una emergencia el nombre solo no alcanza. */
function nombreCompleto_(u) {
  const f = filas_().find(r => String(r[2]) === String(u.codigo));
  return (f ? f[3] + ' ' + f[4] : String(u.nombre)).replace(/\s+/g, ' ').trim();
}

const contactosFilas_ = () => filasHoja_(contactosHoja_(), CONTACTOS_COLS.length);
const celPais_ = c => { c = String(c || '').replace(/\D/g, ''); return /^3\d{9}$/.test(c) ? '57' + c : c; };

/** Contactos ACTIVOS de una persona: los escritos a mano y los de Water App que ya aceptaron (los usan appDatos, el SOS y los viajes). */
function contactosSOS_(codigo) {
  const mias = contactosFilas_().filter(r => String(r[0]) === String(codigo)), app = mias.filter(r => r[8] && r[9] === 'aceptado');
  const todos = app.length ? filas_() : [];
  const deApp = app.map(r => {
    const f = todos.find(x => String(x[2]) === String(r[8])); if (!f) return null;
    const correo = norm_(f[6]);
    return { nombre: nombreFila_(f), parentesco: String(r[2]), cel: celPais_(f[5]), correo: correoOk_(correo) ? correo : '', app: String(r[7]) };
  }).filter(Boolean);
  // si a esa persona también la habían escrito a mano, vale una sola vez
  const mano = mias.filter(r => !r[8]).map(r => ({ nombre: String(r[1]), parentesco: String(r[2]), cel: String(r[3]).replace(/^'/, ''), correo: String(r[4]) }))
    .filter(c => !deApp.some(a => (c.correo && a.correo === c.correo) || dig_(a.cel) === dig_(c.cel)));
  return mano.concat(deApp);
}

/** Lo que falta por responder: a quién invitó, quién la invitó y de quién es contacto. */
function contactosApp_(codigo) {
  codigo = String(codigo);
  const g = contactosFilas_().filter(r => r[8] && (String(r[0]) === codigo || String(r[8]) === codigo));
  if (!g.length) return { pedidas: [], porAceptar: [], soy: [] };
  const todos = filas_(), nom = c => { const f = todos.find(x => String(x[2]) === String(c)); return f ? nombreFila_(f) : ''; };
  const deOtro = e => g.filter(r => String(r[8]) === codigo && r[9] === e).map(r => ({ id: String(r[7]), nombre: nom(r[0]) })).filter(x => x.nombre);
  return {
    pedidas: g.filter(r => String(r[0]) === codigo && (r[9] !== 'aceptado' || !nom(r[8]))).map(r => ({ id: String(r[7]), nombre: String(r[1]), estado: r[9] === 'pendiente' ? 'pendiente' : 'no' })),
    porAceptar: deOtro('pendiente'), soy: deOtro('aceptado')
  };
}
const contactosTodo_ = codigo => ({ ok: true, contactos: contactosSOS_(codigo), app: contactosApp_(codigo) });
function appContactosEstado(token) { return conSesion_(token, u => contactosTodo_(u.codigo)); }

const avisoContacto_ = (cod, titulo, texto) => { try { enviarAviso_({ codigo: cod, nombre: 'Contactos SOS' }, titulo, texto, '/app/#/contactos', false, cod); } catch (e) { console.error(e); } };

/** Pide a alguien de la lista (ID "L…") o de Mi gente (ID "G…") que sea su contacto de emergencia. */
function appContactoInvitar(token, id, parentesco) {
  return conSesion_(token, u => {
    id = String(id || '');
    const cod = id[0] === 'G' ? genteCodigos_(u.codigo, [id])[0] : listaCodigo_(id), f = cod && filas_().find(x => String(x[2]) === cod);
    if (!f || cod === String(u.codigo)) return { ok: false, error: 'Esa persona ya no está en la lista.' };
    const cache = CacheService.getScriptCache(), k = 'ctsos_' + u.codigo, n = Number(cache.get(k) || 0);
    if (n >= 10) return { ok: false, error: 'Ya invitaste a muchas personas hoy. Intenta mañana.' };
    cache.put(k, String(n + 1), 21600);
    let avisar = false;
    const err = viajeConLock_(() => {
      const sh = contactosHoja_(), todas = contactosFilas_(), mias = todas.filter(r => String(r[0]) === String(u.codigo));
      const ya = todas.findIndex(r => String(r[0]) === String(u.codigo) && String(r[8]) === cod);
      if (ya >= 0 && todas[ya][9] !== 'pendiente' && todas[ya][9] !== 'aceptado') return 'Esa persona prefirió no ser tu contacto. Escoge a otra.';
      if (ya >= 0) return '';
      if (mias.length >= MAX_CONTACTOS) return 'Puedes registrar hasta ' + MAX_CONTACTOS + ' contactos.';
      if (sh.getRange(1, 8, 1, 1).getValues()[0][0] !== 'ID') sh.getRange(1, 8, 1, 3).setValues([CONTACTOS_COLS.slice(7)]);   // hoja creada antes de estas columnas
      sh.appendRow([u.codigo, limpio_(id[0] === 'G' ? nombreFila_(f) : nombreCorto_(f), 60), limpio_(parentesco, 30), '', '', 'Pendiente', hoy_(), 'C' + Utilities.getUuid().replace(/-/g, '').slice(0, 14), cod, 'pendiente']);
      SpreadsheetApp.flush(); avisar = true; return '';
    });
    if (err) return { ok: false, error: err };
    if (avisar) avisoContacto_(cod, nombreCompleto_(u) + ' te quiere de contacto', 'Para avisarte con su ubicación si activa el SOS. Toca para responder.');
    return contactosTodo_(u.codigo);
  });
}

function appContactoResponder(token, id, acepta) {
  return conSesion_(token, u => {
    let dueno = '';
    viajeConLock_(() => {
      const f = contactosFilas_(), i = f.findIndex(r => String(r[7]) === String(id) && String(r[8]) === String(u.codigo) && r[9] === 'pendiente');
      if (i < 0) return;
      const sh = contactosHoja_(); sh.getRange(i + 2, 6, 1, 2).setValues([[acepta === true ? 'Sí, en la app' : 'No', hoy_()]]); sh.getRange(i + 2, 10).setValue(acepta === true ? 'aceptado' : 'rechazado');
      SpreadsheetApp.flush(); dueno = String(f[i][0]);
    });
    if (dueno) avisoContacto_(dueno, acepta === true ? nombreCompleto_(u) + ' aceptó' : 'Un contacto no aceptó', acepta === true ? 'Ya es tu contacto de emergencia.' : 'Escoge a otra persona como contacto de emergencia.');
    return contactosTodo_(u.codigo);
  });
}

/** La quita quien la registró, o la misma persona deja de ser contacto (y a quien la tenía se le avisa, porque ya no cuenta con ella). */
function appContactoQuitar(token, id) {
  return conSesion_(token, u => {
    let dueno = '';
    viajeConLock_(() => {
      const f = contactosFilas_(), i = f.findIndex(r => r[8] && String(r[7]) === String(id) && (String(r[0]) === String(u.codigo) || (String(r[8]) === String(u.codigo) && r[9] === 'aceptado')));
      if (i < 0) return;
      const sh = contactosHoja_();
      if (String(f[i][0]) === String(u.codigo)) sh.deleteRow(i + 2);
      else { sh.getRange(i + 2, 6, 1, 2).setValues([['No', hoy_()]]); sh.getRange(i + 2, 10).setValue('retirado'); dueno = String(f[i][0]); }
      SpreadsheetApp.flush();
    });
    if (dueno) avisoContacto_(dueno, nombreCompleto_(u) + ' ya no es tu contacto', 'No le avisaremos si activas el SOS. Escoge a otra persona.');
    return contactosTodo_(u.codigo);
  });
}

/** Guarda los contactos escritos a mano (reemplaza los anteriores). Los de Water App no se tocan aquí. */
function appGuardarContactos(token, lista) {
  return conSesion_(token, u => {
    if (Array.isArray(lista)) lista = lista.filter(c => !(c && c.app));
    const deApp = contactosFilas_().filter(r => String(r[0]) === String(u.codigo) && r[8]).length;
    if (!Array.isArray(lista) || lista.length + (lista.length ? deApp : 0) > MAX_CONTACTOS) return { ok: false, error: 'Puedes registrar hasta ' + MAX_CONTACTOS + ' contactos.' };
    const filas = [];
    for (let i = 0; i < lista.length; i++) {
      const c = lista[i] || {}, nombre = limpio_(String(c.nombre || '').replace(/\s+/g, ' ').trim(), 60), correo = norm_(c.correo).slice(0, 120);
      let cel = String(c.cel || '').replace(/\D/g, '').slice(0, 15);
      if (!nombre) return { ok: false, error: 'Falta el nombre del contacto.' };
      if (cel.length < 10) return { ok: false, error: 'Revisa el celular de ' + nombre + '.' };
      if (/^3\d{9}$/.test(cel)) cel = '57' + cel;
      if (correo && !correoOk_(correo)) return { ok: false, error: 'Revisa el correo de ' + nombre + '.' };
      if (!c.autoriza) return { ok: false, error: 'Confirma que ' + nombre + ' está de acuerdo.' };
      filas.push([u.codigo, nombre, limpio_(c.parentesco, 30), "'" + cel, limpio_(correo, 120), 'Sí', hoy_(), '', '', '']);
    }
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sh = contactosHoja_(), act = contactosFilas_();
      // primero se agregan los nuevos y luego se borran los viejos: nunca queda sin contactos a mitad de camino
      if (filas.length) sh.getRange(sh.getLastRow() + 1, 1, filas.length, CONTACTOS_COLS.length).setValues(filas);
      for (let i = act.length - 1; i >= 0; i--) if (String(act[i][0]) === String(u.codigo) && !act[i][8]) sh.deleteRow(i + 2);
      SpreadsheetApp.flush();
    } finally { lock.releaseLock(); }
    return contactosTodo_(u.codigo);
  });
}

/**
 * Avisa a los contactos. tipo: 'alerta' | 'ubicacion' (se movió o apareció el GPS) | 'cierre' (está a salvo) | 'falsa' (se activó sin querer).
 * Se puede repetir sin peligro: a quien ya le salió la alerta de este SOS no se le manda otra vez.
 */
function appAvisarSOS(token, idSOS, tipo, d) {
  return conSesion_(token, u => {
    d = d || {}; idSOS = String(idSOS || ''); tipo = String(tipo || 'alerta');
    if (['alerta', 'ubicacion', 'cierre', 'falsa'].indexOf(tipo) < 0) return { ok: false, error: 'Tipo no válido.' };
    const fila = filasDe_('sos').find(r => String(r[0]) === idSOS && String(r[2]) === String(u.codigo));
    if (!fila) return { ok: false, error: 'No encontramos esa alerta.' };
    const num = v => v === '' || v == null || !isFinite(Number(v)) ? null : Number(v);
    const s = { id: idSOS, lat: num(d.lat), lon: num(d.lon), bote: String(fila[7] || ''), personas: String(fila[8] || ''), nombre: nombreCompleto_(u), cel: String(u.celular).replace(/\D/g, ''), correo: u.correo };
    if (s.lat == null || s.lon == null) { s.lat = num(fila[5]); s.lon = num(fila[6]); }

    if (tipo === 'falsa' || tipo === 'cierre') {
      H('soschat').appendRow([idSOS, hoy_(), u.codigo, 'Sistema', tipo === 'falsa' ? 'Se activó sin querer: la persona la canceló antes de avisar a sus contactos.' : 'Cerró la alerta: está a salvo.', '', '']);
      avisar_((tipo === 'falsa' ? 'Falsa alarma: SOS de ' : 'Está a salvo: SOS de ') + u.nombre, 'ID: ' + idSOS + '\nHora: ' + hoy_());
      if (tipo === 'falsa') return { ok: true, avisos: [] };
    }

    const log = sosAvisosHoja_();
    const previos = filasHoja_(log, SOSAVISOS_COLS.length).filter(r => String(r[2]) === String(u.codigo));
    const deEste = previos.filter(r => String(r[0]) === idSOS), ok = (r, t, canal) => r[3] === t && r[5] === canal && /^Enviado/.test(String(r[6]));
    if (tipo === 'ubicacion' && new Set(deEste.filter(r => r[3] === 'ubicacion').map(r => fmtF_(r[1]))).size >= 4) return { ok: true, limite: true, avisos: [] };
    if (tipo === 'alerta') {   // freno al abuso: máximo 6 emergencias distintas con aviso por día
      const hoy = hoy_().slice(0, 10), dia = new Set(previos.filter(r => r[3] === 'alerta' && fmtF_(r[1]).slice(0, 10) === hoy).map(r => String(r[0])));
      dia.delete(idSOS);
      if (dia.size >= 6) return { ok: false, limite: true, error: 'Límite de avisos del día.' };
    }

    // La alerta va a los contactos registrados; lo demás, solo a quienes sí se les avisó este SOS.
    const lista = contactosSOS_(u.codigo), seAviso = (dest, canal) => deEste.some(r => ok(r, 'alerta', canal) && String(r[4]) === dest);
    const correos = [], apps = [], porCorreo = {}, porApp = {};
    const todos = filas_();
    // Más las personas que eligió al zarpar. La lista queda fija en la primera alerta: si el trayecto se cierra en pleno SOS, no se pierde nadie.
    // Pase lo que pase aquí, los contactos de emergencia reciben su aviso.
    try {
      let cods = deEste.filter(r => r[3] === 'lista').map(r => String(r[4]));
      if (tipo === 'alerta' && !cods.length) { cods = viajeAcompanantes_(u.codigo); if (cods.length) log.getRange(log.getLastRow() + 1, 1, cods.length, SOSAVISOS_COLS.length).setValues(cods.map(c => [idSOS, hoy_(), u.codigo, 'lista', c, 'App', 'Elegido al zarpar'])); }
      cods.forEach(cod => {
        const f = todos.find(x => String(x[2]) === cod); if (!f || cod === String(u.codigo)) return;
        const correo = norm_(f[6]), cel = dig_(f[5]);
        if (!lista.some(c => (c.correo && c.correo === correo) || (c.cel && dig_(c.cel) === cel))) lista.push({ nombre: nombreFila_(f), cel: cel, correo: correoOk_(correo) ? correo : '', viaje: true });
      });
    } catch (e) { console.error('SOS acompañantes: ' + e); }
    lista.forEach(c => {
      if (c.correo) { const ya = seAviso(c.correo, 'Correo'); if (tipo === 'alerta' ? !ya : ya) correos.push(c.correo); else if (ya) porCorreo[c.correo] = true; }
      const af = todos.find(f => (c.correo && norm_(f[6]) === c.correo) || (c.cel && dig_(f[5]) === dig_(c.cel)));
      const cod = af ? String(af[2]) : '';
      if (cod && cod !== String(u.codigo)) { c.cod = cod; const ya = seAviso(cod, 'App'); if (tipo === 'alerta' ? !ya : ya) apps.push(cod); else if (ya) porApp[cod] = true; }
    });
    const reg = [], anotar = (para, canal, res) => reg.push([idSOS, hoy_(), u.codigo, tipo, limpio_(para, 120), canal, limpio_(res, 200)]);

    const m = mensajeSOS_(tipo, s, false), delViaje = lista.filter(c => c.viaje).map(c => c.correo), a1 = correos.filter(c => delViaje.indexOf(c) < 0), a2 = correos.filter(c => delViaje.indexOf(c) >= 0);
    correos.splice(0, correos.length, ...a1, ...a2);   // primero los contactos de emergencia
    const res = enviarCorreosSOS_(a1, m, u.correo).concat(a2.length ? enviarCorreosSOS_(a2, mensajeSOS_(tipo, s, false, false, true), u.correo) : []);
    correos.forEach((c, i) => { porCorreo[c] = res[i].ok; anotar(c, 'Correo', res[i].ok ? 'Enviado (' + res[i].via + ')' : 'Falló: ' + res[i].error); });
    if (reg.length) { log.getRange(log.getLastRow() + 1, 1, reg.length, SOSAVISOS_COLS.length).setValues(reg); reg.length = 0; }

    apps.forEach(cod => {
      let r; try { r = enviarAviso_({ codigo: cod, nombre: 'SOS' }, m.titulo, m.corto, m.mapa || '/app/', false, cod, true); } catch (e) { r = { ok: false, error: String(e) }; }
      porApp[cod] = !!(r.ok && r.enviados);
      anotar(cod, 'App', porApp[cod] ? 'Enviado' : 'No llegó: ' + (r.error || 'sin celulares activos'));
    });

    // Guardacostas: solo si ya hay un canal autorizado en las propiedades del script.
    const p = PropertiesService.getScriptProperties(), gcCorreo = p.getProperty('GC_CORREO'), gcWa = p.getProperty('WA_GUARDACOSTAS');
    let gc = deEste.some(r => ok(r, 'alerta', 'Guardacostas'));
    if (gcCorreo || gcWa) {
      if (tipo === 'alerta' ? !gc : gc) {
        const g = mensajeSOS_(tipo, s, false, true);
        let env = false, det = '';
        if (gcCorreo) { const x = enviarCorreosSOS_([gcCorreo], g, u.correo)[0]; env = x.ok; det = x.ok ? 'correo' : x.error; }
        if (gcWa) { try { if (enviarWA_(gcWa, g.texto) === true) { env = true; det += ' WhatsApp'; } } catch (e) { det += ' ' + e; } }
        anotar(gcCorreo || gcWa, 'Guardacostas', env ? 'Enviado ' + det : 'Falló: ' + det);
        if (tipo === 'alerta') gc = env;
      }
    }
    if (reg.length) log.getRange(log.getLastRow() + 1, 1, reg.length, SOSAVISOS_COLS.length).setValues(reg);
    // al final, para que nada demore los avisos: quien mira el trayecto ve que hay un SOS
    if (tipo === 'alerta' || tipo === 'cierre') try { viajeMarcarSOS_(u.codigo, tipo === 'alerta'); } catch (e) { console.error(e); }
    return { ok: true, gc: gc, conUbicacion: s.lat != null,
      avisos: lista.map(c => ({ nombre: c.nombre, correo: c.correo ? !!porCorreo[c.correo] : null, app: !!(c.cod && porApp[c.cod]) })) };
  });
}

/** Prueba: la persona recibe en SU correo (y en su celular) lo mismo que recibirían sus contactos, marcado como PRUEBA. */
function appProbarSOS(token, d) {
  return conSesion_(token, u => {
    d = d || {};
    const cache = CacheService.getScriptCache(), k = 'sosprueba_' + u.codigo, n = Number(cache.get(k) || 0);
    if (n >= 3) return { ok: false, error: 'Ya hiciste 3 pruebas. Intenta en una hora.' };
    cache.put(k, String(n + 1), 3600);
    const b = boteDe_(u.codigo, d.bote) || boteCapitan_(u, d.bote), num = v => v === '' || v == null || !isFinite(Number(v)) ? null : Number(v);
    const m = mensajeSOS_('alerta', { id: 'PRUEBA', lat: num(d.lat), lon: num(d.lon), bote: b ? b.nombre : '', personas: String(Number(d.personas) || ''), nombre: nombreCompleto_(u), cel: String(u.celular).replace(/\D/g, ''), correo: u.correo }, true);
    const r = enviarCorreosSOS_([u.correo], m, u.correo)[0];
    let app = false;
    try { const a = enviarAviso_({ codigo: u.codigo, nombre: 'SOS' }, m.titulo, m.corto, m.mapa || '/app/', false, u.codigo, true); app = !!(a.ok && a.enviados); } catch (e) { console.error(e); }
    if (!r.ok) return { ok: false, error: 'No pudimos enviar la prueba. Intenta de nuevo.' };
    const c = String(u.correo), at = c.indexOf('@');
    return { ok: true, correo: c.slice(0, 2) + '•••' + c.slice(at), app: app };
  });
}

/** Arma el mensaje de un aviso: { asunto, titulo, corto, texto, html, mapa }. */
function mensajeSOS_(tipo, s, prueba, paraGC, delViaje) {
  const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hay = s.lat != null && s.lon != null, coord = hay ? s.lat + ', ' + s.lon : '', mapa = hay ? 'https://maps.google.com/?q=' + s.lat + ',' + s.lon : '';
  const nombre = s.nombre.replace(/\s+/g, ' ').trim() || 'Un afiliado', primero = nombre.split(' ')[0];
  const hora = Utilities.formatDate(new Date(), ZONA, 'dd/MM/yyyy, h:mm a') + ' (hora de Colombia)';
  const tel = s.cel ? '+' + (s.cel.length === 10 ? '57' + s.cel : s.cel) : '';
  const pre = prueba ? 'PRUEBA · ' : '';
  const cierre = tipo === 'cierre';
  const T = {
    alerta: ['🚨 SOS: ' + nombre + ' pidió ayuda en el agua', nombre + ' activó el SOS de Water App' + (paraGC ? '.' : delViaje ? ' durante el viaje que te está compartiendo.' : ' y te tiene como contacto de emergencia.')],
    ubicacion: ['📍 SOS de ' + nombre + ': ubicación nueva', 'El SOS de ' + nombre + ' sigue activo. Esta es la ubicación más reciente que mandó su celular.'],
    cierre: ['✅ ' + nombre + ' dice que está a salvo', nombre + ' cerró el SOS de Water App e indicó que está a salvo.']
  }[tipo];
  const datos = [['Persona', nombre], ['Celular', tel || 'sin dato'], ['Bote', s.bote || 'sin dato'], ['Personas a bordo', s.personas || 'sin dato'],
    ['Ubicación', hay ? coord : 'Su celular todavía no la ha dado'], ['Hora del aviso', hora]];
  const pasos = paraGC ? [] : [
    'Llama a ' + primero + (tel ? ' al ' + tel : '') + '.',
    'Si no contesta o confirma la emergencia, llama al 146 (Guardacostas, 24 horas) y dales estos datos. Si estás fuera de Colombia, llama a la línea de emergencias de donde está ' + primero + '.',
    'Deja tu teléfono libre: te puede llegar otro correo con su ubicación nueva.'];
  const nota = paraGC ? 'Aviso automático de Water App by Water Pro (' + s.id + ').'
    : 'Este aviso es automático. No significa que Guardacostas ya lo haya recibido: por eso es importante llamar.';
  const banda = 'ESTO ES UNA PRUEBA. No hay ninguna emergencia. Así les llegaría el aviso a tus contactos.';
  const pie = prueba ? 'Pediste esta prueba desde Water App. A tus contactos no se les envió nada.'
    : paraGC ? 'www.waterpro.com.co'
    : delViaje ? 'Recibes este correo porque aceptaste estar en la gente de ' + nombre + ' en Water App y te eligió para este viaje. Puedes quitarte en la app, en Mi gente.'
    : 'Recibes este correo porque eres contacto de emergencia de ' + nombre + ' en Water App. Si no quieres serlo, quítate en la app (Contactos de emergencia), pídeselo o escribe a admin@waterpro.com.co.';

  const texto = (prueba ? banda + '\n\n' : '') + T[1] + '\n\n' +
    (cierre ? 'Hora: ' + hora + '\n\nSi tienes dudas, llámale' + (tel ? ' al ' + tel : '') + '.' :
      datos.map(x => x[0] + ': ' + x[1]).join('\n') + (hay ? '\nMapa: ' + mapa : '') +
      (pasos.length ? '\n\nQUÉ HACER AHORA\n' + pasos.map((x, i) => (i + 1) + '. ' + x).join('\n') : '') + '\n\n' + nota) + '\n\n' + pie;

  const color = cierre ? '#2f7d4f' : '#c8323a';
  const html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + esc(pre + T[0]) + '</title></head>' +
    '<body style="margin:0;padding:0;background:#eef3f5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f5"><tr><td align="center" style="padding:20px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#24404a">' +
    (prueba ? '<tr><td style="background:#666e7a;padding:14px 24px;font-size:15px;line-height:1.4;font-weight:bold;color:#ffffff">' + esc(banda) + '</td></tr>' : '') +
    '<tr><td style="background:' + color + ';padding:22px 24px;font-size:22px;line-height:1.3;font-weight:bold;color:#ffffff">' + esc(T[0]) + '</td></tr>' +
    '<tr><td style="padding:20px 24px 4px;font-size:16px;line-height:1.5">' + esc(T[1]) + '</td></tr>' +
    (cierre ? '<tr><td style="padding:8px 24px 22px;font-size:16px;line-height:1.5">Hora: ' + esc(hora) + '<br>Si tienes dudas, llámale' + (tel ? ' al <a href="tel:' + tel + '" style="color:#0b7fa5;font-weight:bold">' + tel + '</a>' : '') + '.</td></tr>' :
      '<tr><td style="padding:10px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
      datos.map(x => '<tr><td style="padding:7px 10px 7px 0;font-size:14px;color:#6b7f87;vertical-align:top;border-bottom:1px solid #e6edf0">' + esc(x[0]) + '</td><td style="padding:7px 0;font-size:16px;font-weight:bold;border-bottom:1px solid #e6edf0">' +
        (x[0] === 'Celular' && tel ? '<a href="tel:' + tel + '" style="color:#0b7fa5">' + tel + '</a>' : esc(x[1])) + '</td></tr>').join('') + '</table></td></tr>' +
      (hay ? '<tr><td align="center" style="padding:14px 24px"><a href="' + esc(mapa) + '" style="display:block;background:#0b7fa5;color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:15px 20px;border-radius:999px">Ver dónde está en el mapa</a></td></tr>' : '') +
      (pasos.length ? '<tr><td style="padding:8px 24px;font-size:16px;line-height:1.5"><b>Qué hacer ahora</b><ol style="margin:6px 0 0;padding-left:22px">' + pasos.map(x => '<li style="margin:6px 0">' + esc(x) + '</li>').join('') + '</ol></td></tr>' +
        '<tr><td align="center" style="padding:10px 24px"><a' + (prueba ? '' : ' href="tel:146"') + ' style="display:block;background:' + color + ';color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:15px 20px;border-radius:999px">' + (prueba ? 'Llamar al 146 (apagado en la prueba)' : 'Llamar al 146') + '</a></td></tr>' : '') +
      '<tr><td style="padding:10px 24px 20px;font-size:14px;line-height:1.5;color:#51666e">' + esc(nota) + '</td></tr>') +
    '<tr><td style="background:#f5f8f9;padding:14px 24px;font-size:12px;line-height:1.5;color:#6b7f87">' + esc(pie) + '<br>Water App by Water Pro</td></tr>' +
    '</table></td></tr></table></body></html>';
  return { asunto: pre + T[0], titulo: (pre + (tipo === 'alerta' ? '🚨 SOS de ' + primero : tipo === 'cierre' ? '✅ ' + primero + ' está a salvo' : '📍 SOS de ' + primero)).slice(0, 60),
    corto: (prueba ? 'No hay ninguna emergencia. Así les llega a tus contactos.' : cierre ? 'Cerró el SOS e indicó que está a salvo.' : (tel ? 'Llámale al ' + tel + '. ' : '') + 'Si no contesta, llama al 146.' + (hay ? ' Toca para ver el mapa.' : '')).slice(0, 200),
    texto: texto, html: html, mapa: mapa };
}

/** Un correo por persona (los contactos no se ven entre ellos). Sale por Resend y, si falla, por Gmail. */
function enviarCorreosSOS_(lista, m, responderA, remitente) {
  if (!lista.length) return [];
  const p = PropertiesService.getScriptProperties(), llave = p.getProperty('RESEND_API_KEY'), de = p.getProperty('CORREO_REMITENTE');
  const out = lista.map(() => ({ ok: false, error: '' }));
  if (llave && de) {
    lista.forEach((c, i) => {   // uno por uno: Resend limita los envíos por segundo
      try {
        const r = UrlFetchApp.fetch('https://api.resend.com/emails', {
          method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + llave },
          payload: JSON.stringify({ from: de, to: [c], reply_to: responderA, subject: m.asunto, html: m.html, text: m.texto, headers: { 'X-Priority': '1', Importance: 'high' } })
        });
        if (r.getResponseCode() < 300) out[i] = { ok: true, via: 'Resend' }; else out[i].error = 'Resend ' + r.getResponseCode();
      } catch (e) { out[i].error = String(e).slice(0, 120); }
    });
  }
  lista.forEach((c, i) => {
    if (out[i].ok) return;
    try { MailApp.sendEmail({ to: c, name: remitente || 'Water App · SOS', replyTo: responderA, subject: m.asunto, body: m.texto, htmlBody: m.html }); out[i] = { ok: true, via: 'Gmail' }; }
    catch (e) { out[i].error += ' Gmail: ' + String(e).slice(0, 120); console.error('SOS correo: ' + out[i].error); }
  });
  return out;
}
