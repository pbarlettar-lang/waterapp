/**
 * Water App – El mar de hoy: una notificación cada mañana con las olas y el viento de la zona de cada persona.
 *
 * Cómo funciona:
 *   - Cada mañana (cerca de las 6:00) enviarMarDeHoy pide el pronóstico de las zonas que tienen a alguien suscrito
 *     y manda un toque a cada celular. El celular pide el texto de su zona con appPushUltimo (Push.gs).
 *   - Les llega a quienes ya activaron las notificaciones y tienen zona. La zona es la que eligieron en la app o,
 *     si no han elegido, la de la ciudad de su registro cuando tiene mar. Sin zona no se manda nada: no se adivina.
 *   - Se apaga en la app (#/hoy). La pestaña "El mar de hoy" guarda solo a quien cambió algo: Código, Zona, Activo.
 *   - Si el pronóstico no responde, no sale nada y se intenta otra vez a las 6:45 y a las 7:30. Nunca sale dos veces el mismo día.
 *
 * El texto describe condiciones; nunca dice que es seguro salir. Fuente: Open-Meteo. El aviso oficial es el de la DIMAR.
 *
 * INSTALAR: ejecutar una vez crearAvisoMar. Para parar: quitarAvisoMar.
 * PROBAR sin molestar a nadie: probarMar (solo escribe en el registro) y probarMarEnMiCelular (solo a los celulares del administrador).
 *
 * API (lista "permitidas" de WhatsApp.gs): appMar.
 */
const MAR_COLS = ['Código', 'Zona', 'Activo (Sí/No)', 'Actualizado'];
const marHoja_ = () => hoja_('El mar de hoy', MAR_COLS);
const MAR_URL = '/app/#/hoy';

/* clave: [nombre corto, latitud, longitud, ciudades del registro que caen en esta zona] */
const MAR_ZONAS = {
  barranquilla: ['Bocas de Ceniza', 11.10, -74.85, /b(arr|a)?anq|bquilla|soledad|malambo/],
  velero: ['Puerto Velero', 10.94, -75.03, /puerto colombia|tubara|juan de acosta/],
  cartagena: ['Cartagena', 10.40, -75.56, /cartagena|turbaco/],
  rosario: ['Islas del Rosario', 10.17, -75.75, null],
  baru: ['Barú', 10.23, -75.61, /\bbaru\b/],
  santamarta: ['Santa Marta', 11.24, -74.22, /santa ?marta|rodadero/],
  taganga: ['Taganga', 11.27, -74.19, /taganga/],
  tayrona: ['Tayrona', 11.33, -74.03, null],
  riohacha: ['Riohacha', 11.55, -72.91, /riohacha/],
  covenas: ['Coveñas', 9.41, -75.69, /covenas|\btolu\b/],
  bernardo: ['San Bernardo', 9.78, -75.85, null],
  fuerte: ['Isla Fuerte', 9.39, -76.18, null],
  capurgana: ['Capurganá', 8.63, -77.35, /capurgana|acandi/],
  sanandres: ['San Andrés', 12.58, -81.70, /san andres( isla|$)/],
  providencia: ['Providencia', 13.35, -81.37, /^providencia/]
};

/* ---------- Zona de cada persona ---------- */
function marZonaDeCiudad_(pais, ciudad) {
  if (pais && !/colombia/i.test(String(pais))) return '';
  const c = norm_(ciudad).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let z = '', donde = 1e9;   // "Barranquilla y Cartagena": la primera que escribió
  Object.keys(MAR_ZONAS).forEach(k => { const re = MAR_ZONAS[k][3], i = re ? c.search(re) : -1; if (i >= 0 && i < donde) { z = k; donde = i; } });
  return z;
}
/** { zona, on } de cada código. Sin fila propia: la zona de su ciudad, encendido. */
function marEstados_() {
  const out = {}, sh = marHoja_(), n = sh.getLastRow();
  filas_().forEach(f => { const z = marZonaDeCiudad_(f[7], f[8]); out[String(f[2])] = { zona: z, on: !!z }; });
  if (n > 1) sh.getRange(2, 1, n - 1, 3).getValues().forEach(r => { if (out[String(r[0])]) out[String(r[0])] = { zona: MAR_ZONAS[r[1]] ? String(r[1]) : '', on: si_(r[2]) && !!MAR_ZONAS[r[1]] }; });
  return out;
}

const marZonas_ = () => Object.keys(MAR_ZONAS).map(k => ({ k: k, n: MAR_ZONAS[k][0], lat: MAR_ZONAS[k][1], lon: MAR_ZONAS[k][2] }));   // también la usa Base.gs
/** Con d = { zona, on } guarda; sin d solo lee. Devuelve la zona, si está encendido y el pronóstico de esa zona. */
function appMar(token, d) {
  return conSesion_(token, u => {
    let e = marEstados_()[u.codigo] || { zona: '', on: false };
    if (d) {
      const zona = d.zona == null ? e.zona : String(d.zona);
      if (!Object.prototype.hasOwnProperty.call(MAR_ZONAS, zona)) return { ok: false, error: 'Elige tu zona.' };
      e = { zona: zona, on: d.on == null ? e.on : !!d.on };
      const lock = LockService.getScriptLock(); lock.waitLock(20000);
      try {
        const sh = marHoja_(), n = sh.getLastRow(), i = n < 2 ? -1 : sh.getRange(2, 1, n - 1, 1).getValues().findIndex(r => String(r[0]) === u.codigo);
        const fila = [u.codigo, e.zona, e.on ? 'Sí' : 'No', hoy_()];
        if (i >= 0) sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
      } finally { lock.releaseLock(); }
    }
    let mar = null;
    if (e.zona) try { mar = marPronostico_([e.zona])[e.zona] || null; } catch (err) { console.error('mar: ' + err); }
    return { ok: true, zona: e.zona, on: e.on, zonas: marZonas_(), mar: mar };
  });
}

/* ---------- Pronóstico ---------- */
/** { zona: resumen } de las zonas pedidas. Guarda cada zona 6 horas, para no pasar el límite de Open-Meteo. Las que no respondan no salen en el resultado. */
function marPronostico_(zonas) {
  const cache = CacheService.getScriptCache(), hora = Number(Utilities.formatDate(new Date(), ZONA, 'H'));
  const dia = Utilities.formatDate(new Date(Date.now() + (hora >= 17 ? 864e5 : 0)), ZONA, 'yyyy-MM-dd');   // desde las 5 p. m. se muestra mañana
  const out = {}, faltan = [];
  zonas.forEach(z => { const g = cache.get('mar_' + z + dia); if (g) out[z] = JSON.parse(g); else faltan.push(z); });
  if (!faltan.length) return out;
  // si el punto cae en tierra, se busca el mar un poco más afuera (igual que en la app)
  const OFF = [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]], cand = [];
  faltan.forEach(z => OFF.forEach(o => cand.push([(MAR_ZONAS[z][1] + o[0]).toFixed(3), (MAR_ZONAS[z][2] + o[1]).toFixed(3)])));
  const lista = (ps, i) => ps.map(p => p[i]).join(','), zc = faltan.map(z => [MAR_ZONAS[z][1], MAR_ZONAS[z][2]]);
  const comun = '&timezone=' + encodeURIComponent(ZONA) + '&start_date=' + dia + '&end_date=' + dia;
  const r = UrlFetchApp.fetchAll([
    { url: 'https://api.open-meteo.com/v1/forecast?latitude=' + lista(zc, 0) + '&longitude=' + lista(zc, 1) + '&wind_speed_unit=kn&hourly=wind_speed_10m,wind_gusts_10m,weather_code' + comun, muteHttpExceptions: true },
    { url: 'https://marine-api.open-meteo.com/v1/marine?latitude=' + lista(cand, 0) + '&longitude=' + lista(cand, 1) + '&cell_selection=sea&hourly=wave_height' + comun, muteHttpExceptions: true }
  ]).map(x => { if (x.getResponseCode() !== 200) { console.warn('open-meteo ' + x.getResponseCode() + ' ' + x.getContentText().slice(0, 150)); return []; } return [].concat(JSON.parse(x.getContentText())); });
  faltan.forEach((z, i) => {
    const v = r[0][i], m = r[1].slice(i * OFF.length, (i + 1) * OFF.length).find(x => x && x.hourly && x.hourly.wave_height.some(h => h != null));
    if (!v || !v.hourly || !m) return;   // sin viento o sin olas no se dice nada
    const s = marResumen_(z, dia, v.hourly, m.hourly.wave_height);
    if (s) { out[z] = s; cache.put('mar_' + z + dia, JSON.stringify(s), 21600); }
  });
  return out;
}

/* Los mismos cortes de la escala Douglas de la app */
const marDouglas_ = h => h <= 0.02 ? 0 : h <= 0.1 ? 1 : h <= 0.5 ? 2 : h <= 1.25 ? 3 : h <= 2.5 ? 4 : h <= 4 ? 5 : h <= 6 ? 6 : h <= 9 ? 7 : h <= 14 ? 8 : 9;
/** Resumen de 6 a. m. a 6 p. m.: en palabras sencillas y con los números. */
function marResumen_(zona, dia, v, olas) {
  const tramo = (a, b) => {
    const x = { ola: 0, viento: 0, raf: 0, rayos: false }; let n = 0;
    for (let h = a; h < b; h++) {
      if (olas[h] == null || v.wind_speed_10m[h] == null) continue;
      n++; x.ola = Math.max(x.ola, olas[h]); x.viento = Math.max(x.viento, v.wind_speed_10m[h]); x.raf = Math.max(x.raf, v.wind_gusts_10m[h] || 0);
      if (v.weather_code[h] >= 95) x.rayos = true;
    }
    if (n < (b - a) / 2) return null;
    x.ola = Math.round(x.ola * 10) / 10; x.viento = Math.round(x.viento); x.raf = Math.round(x.raf); x.dg = marDouglas_(x.ola); return x;
  };
  const am = tramo(6, 12), pm = tramo(12, 18), t = tramo(6, 18); if (!am || !pm || !t) return null;
  const ola = t.dg <= 1 ? 'casi sin olas' : t.dg === 2 ? 'olas pequeñas' : t.dg === 3 ? 'olas medianas' : t.dg === 4 ? 'olas grandes' : 'olas muy altas';
  const viento = t.viento >= 28 || t.raf >= 34 ? 'viento muy fuerte' : t.viento >= 17 || t.raf >= 25 ? 'viento fuerte' : t.viento >= 11 || t.raf >= 20 ? 'viento moderado' : 'poco viento';
  const fuerte = t.dg >= 4 || /fuerte/.test(viento) || t.rayos, num = x => String(x).replace('.', ',');
  const cambio = pm.viento - am.viento >= 4 ? 'Más viento en la tarde.' : am.viento - pm.viento >= 4 ? 'Más viento en la mañana.' : pm.ola - am.ola >= 0.4 ? 'Olas más altas en la tarde.' : am.ola - pm.ola >= 0.4 ? 'Olas más altas en la mañana.' : '';
  const nota = [cambio, t.rayos ? 'Posibles tormentas eléctricas.' : ''].filter(String).join(' ');
  return {
    zona: zona, dia: dia, dg: t.dg, fuerte: fuerte, estado: ola + ' y ' + viento, nota: nota, am: am, pm: pm,
    titulo: MAR_ZONAS[zona][0] + ' hoy: ' + ola + ' y ' + viento,
    texto: 'Olas hasta ' + num(t.ola) + ' m en mar abierto. Viento hasta ' + t.viento + ' nudos, ráfagas de ' + t.raf + '. ' + (nota ? nota + ' ' : '') +
      (fuerte ? 'Condiciones fuertes: mira la DIMAR antes de salir.' : 'Es pronóstico: confirma con la DIMAR.')
  };
}

/* ---------- Envío de cada mañana ---------- */
function enviarMarDeHoy() {
  const props = PropertiesService.getScriptProperties(), dia = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
  if (Number(Utilities.formatDate(new Date(), ZONA, 'H')) >= 10) return 0;   // ya no es "la mañana"
  const est = marEstados_();
  const subs = pushFilas_().map((r, i) => ({ fila: i + 2, codigo: String(r[1]), ep: String(r[3]), activo: si_(r[7]) })).filter(s => s.activo && est[s.codigo] && est[s.codigo].on);
  const zonas = subs.map(s => est[s.codigo].zona).filter((z, i, a) => a.indexOf(z) === i);
  if (!zonas.length || props.getProperty('MAR_DIA') === dia) return 0;
  let p = {};
  for (let i = 0; i < 3; i++) { try { p = marPronostico_(zonas); } catch (e) { console.error('mar: ' + e); } if (zonas.every(z => p[z])) break; if (i < 2) Utilities.sleep(15000); }
  const para = subs.filter(s => p[est[s.codigo].zona]); if (!para.length) { console.warn('El mar de hoy: sin pronóstico, no se envió.'); return 0; }

  const lock = LockService.getScriptLock(); lock.waitLock(30000); let fila, sh;
  try {
    if (props.getProperty('MAR_DIA') === dia) return 0;   // otra ejecución ya lo mandó
    const id = 'AV-' + Utilities.formatDate(new Date(), ZONA, 'yyyyMMddHHmmss'), textos = {};
    Object.keys(p).forEach(z => { textos[z] = [p[z].titulo, p[z].texto]; });
    sh = avisosHoja_();
    sh.appendRow([hoy_(), id, 'El mar de hoy', 'A cada persona le llega el de su zona: ' + Object.keys(p).map(z => MAR_ZONAS[z][0]).join(', ') + '.', MAR_URL, 'Mar', '', '', 'Water App']);
    fila = sh.getLastRow();
    props.setProperties({ MAR_HOY: JSON.stringify({ id: id, z: textos }), MAR_DIA: dia });
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  const res = enviarPush_(para.map(s => s.ep), false, 'mar'), ph = pushHoja_();
  res.forEach((r, i) => { if (!r.ok) ph.getRange(para[i].fila, r.code === 404 || r.code === 410 ? 8 : 9, 1, r.code === 404 || r.code === 410 ? 2 : 1).setValues([r.code === 404 || r.code === 410 ? ['No', 'Vencida ' + hoy_()] : [r.code + ' ' + hoy_()]]); });
  const ok = res.filter(r => r.ok).length; sh.getRange(fila, 7, 1, 2).setValues([[ok, res.length - ok]]);
  return ok;
}

/** El aviso de hoy para una persona (lo pide appPushUltimo). null si lo tiene apagado, no tiene zona o es de otro día. */
function marAviso_(id, codigo) {
  let h; try { h = JSON.parse(PropertiesService.getScriptProperties().getProperty('MAR_HOY') || 'null'); } catch (e) { return null; }
  if (!h || h.id !== id) return null;
  const e = marEstados_()[String(codigo)], t = e && e.on && h.z[e.zona];
  return t ? { id: id, titulo: t[0], texto: t[1], url: MAR_URL } : null;
}

/* ---------- Instalar, parar y probar (desde el editor) ---------- */
function quitarAvisoMar() { soloEditor_(); ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'enviarMarDeHoy').forEach(t => ScriptApp.deleteTrigger(t)); }
function crearAvisoMar() { soloEditor_();
  quitarAvisoMar();
  [[6, 0], [6, 45], [7, 30]].forEach(h => ScriptApp.newTrigger('enviarMarDeHoy').timeBased().atHour(h[0]).nearMinute(h[1]).everyDays(1).inTimezone(ZONA).create());
}
/** No envía nada: muestra los textos de todas las zonas y cuántas personas recibirían cada una. */
function probarMar() { soloEditor_();
  const est = marEstados_(), n = {}, p = marPronostico_(Object.keys(MAR_ZONAS)), vistos = {};
  let sin = 0;
  pushFilas_().filter(r => si_(r[7])).forEach(r => { const c = String(r[1]), e = est[c]; if (vistos[c]) return; vistos[c] = 1; if (e && e.on) n[e.zona] = (n[e.zona] || 0) + 1; else sin++; });
  Object.keys(MAR_ZONAS).forEach(z => console.log((n[z] || 0) + ' personas · ' + (p[z] ? p[z].titulo + ' | ' + p[z].texto : MAR_ZONAS[z][0] + ': SIN PRONÓSTICO')));
  console.log('Con notificaciones pero sin zona o apagado: ' + sin);
}
/** Manda el aviso de su zona solo a los celulares del administrador. */
function probarMarEnMiCelular() { soloEditor_();
  const u = buscar_(ADMIN_CORREO), z = (marEstados_()[u.codigo] || {}).zona || 'barranquilla', p = marPronostico_([z])[z];
  if (!p) throw new Error('Sin pronóstico.');
  console.log(enviarAviso_(u, p.titulo, p.texto, MAR_URL, true));
}
