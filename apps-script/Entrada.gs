/**
 * Water App – Entrar sin tropiezos (30 dic 2026).
 *
 * Por qué: el 29 de diciembre se inscribieron 14 personas y 10 se quedaron en la casilla del código, con el correo ya entregado.
 *
 * 1. Quien crea una cuenta NUEVA queda adentro de una vez (sesionRegistro_). El código queda para entrar desde otro celular.
 *    - Nunca entra directo a una cuenta que ya existe: con un correo o celular ya registrado se pide código, como siempre.
 *    - Tampoco si ese correo o celular es de un administrador, un proveedor, un capitán o el contacto de emergencia de alguien.
 *    - Esa sesión queda "sin confirmar" (Sesiones, columna D = registro): no abre nada que dependa del correo (administración, perfil de proveedor, licencias).
 *    - Cuando alguien confirma ese correo con un código o con el enlace, las sesiones sin confirmar de esa cuenta se cierran.
 *      Así, si otra persona se inscribió con un correo ajeno, el dueño del correo la saca al entrar.
 * 2. Enlace personal del correo de bienvenida (appEntrarEnlace): entra sin código. Vence a los 7 días y sirve una sola vez:
 *    deja de servir apenas la cuenta tiene una sesión confirmada.
 * 3. Pestaña "Ingresos": cuándo se pidió un código, si salió y si falló. Nunca guarda el código.
 *
 * Apagar la entrada directa sin publicar nada: propiedad del script ENTRADA_DIRECTA = No.
 */
const INGRESOS_COLS = ['Fecha', 'Código', 'Qué pasó', 'Detalle'];
const ENLACE_DIAS = 7;
const DIRECTAS_HORA = 120;   // tope de entradas directas por hora, por si alguien crea cuentas en masa; al pasarlo se pide código

/** Nunca daña el ingreso: si no se puede anotar, sigue. */
function ingresoNota_(codigo, que, detalle) {
  try { hoja_('Ingresos', INGRESOS_COLS).appendRow([hoy_(), String(codigo), que, limpio_(detalle, 120)]); } catch (e) { console.error('ingresoNota_: ' + e); }
}

/** Correo de la persona solo si ya lo confirmó. Todo permiso que se dé por el correo debe usar esto y no u.correo. */
const correoDe_ = u => u && !u.sinConfirmar ? norm_(u.correo) : '';

const nuevoToken_ = () => Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);

/* ---------- 1. entrar al inscribirse ---------- */
/** Solo la llama registrar() con una cuenta recién creada. Devuelve el token, o '' si debe entrar con código. */
function sesionRegistro_(codigo, correo, celular) {
  try {
    if (/^no$/i.test(String(PropertiesService.getScriptProperties().getProperty('ENTRADA_DIRECTA') || ''))) return '';
    if (correoReservado_(correo, celular)) return '';
    const cache = CacheService.getScriptCache(), k = 'directas_' + Utilities.formatDate(new Date(), ZONA, 'yyyyMMddHH'), n = Number(cache.get(k) || 0);
    if (n >= DIRECTAS_HORA) return '';
    cache.put(k, String(n + 1), 3700);
    const token = nuevoToken_();
    H('sesiones').appendRow([token, codigo, hoy_(), 'registro']);
    return token;
  } catch (e) { console.error('sesionRegistro_: ' + e); return ''; }
}
/** ¿Ese correo o celular ya significa algo en Water App? Entonces hay que demostrar que es suyo. */
function correoReservado_(correo, celular) {
  const c = norm_(correo), d = dig_(celular), p = PropertiesService.getScriptProperties();
  if (!c || c === norm_(ADMIN_CORREO) || c === norm_(p.getProperty('REVISOR_CORREO'))) return true;
  const ss = SpreadsheetApp.openById(HOJA_ID);
  return [['Administradores', 0], ['Postulaciones', 1], ['Proveedores', 1], ['Contactos SOS', 1]].some(x => {
    const sh = ss.getSheetByName(x[0]); if (!sh || sh.getLastRow() < 2) return false;
    return !!sh.createTextFinder(c).matchCase(false).findNext() || (!!x[1] && d.length >= 7 && !!sh.createTextFinder(d).findNext());
  });
}
/** Al confirmar el correo se cierran las sesiones que entraron sin confirmarlo, y sus notificaciones. */
function cerrarSinConfirmar_(codigo) {
  const sh = H('sesiones'), n = sh.getLastRow(); if (n < 2) return;
  const cache = CacheService.getScriptCache(); let hubo = false;
  sh.getRange(2, 1, n - 1, 4).getValues().forEach((r, i) => {
    if (String(r[1]) !== String(codigo) || r[3] !== 'registro' || String(r[0]).length < 30) return;
    cache.remove('ses_' + r[0]); sh.getRange(i + 2, 1).setValue('cerrada'); hubo = true;
  });
  if (!hubo) return;
  const p = pushHoja_();   // el celular de quien acaba de confirmar se vuelve a anotar solo al entrar
  pushFilas_().forEach((r, i) => { if (String(r[1]) === String(codigo) && si_(r[7])) p.getRange(i + 2, 8).setValue('No'); });
}

/* ---------- 2. enlace personal ---------- */
function enlaceFirma_(codigo, vence, correo) {
  const p = PropertiesService.getScriptProperties(); let k = p.getProperty('ENLACE_CLAVE');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('ENLACE_CLAVE', k); }
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature([codigo, vence, norm_(correo)].join('|'), k)).replace(/=+$/, '');
}
function enlaceEntrar_(codigo, correo) {
  const vence = Math.floor(Date.now() / 1000) + ENLACE_DIAS * 86400;
  return 'https://www.waterpro.com.co/app/?e=' + [codigo, vence, enlaceFirma_(codigo, vence, correo)].join('.') + '#/hoy';
}
/** API. Si el enlace ya no sirve, devuelve pedir:true y la app manda un código al correo de esa cuenta. */
function appEntrarEnlace(e) {
  const x = String(e || '').split('.'), u = x.length === 3 && /^WA-/.test(x[0]) ? buscar_(x[0]) : null, no = { ok: false, pedir: true };
  if (!u) return { ok: false };
  if (!(Number(x[1]) > Date.now() / 1000) || x[2] !== enlaceFirma_(u.codigo, x[1], u.correo)) return no;
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    if (confirmadas_()[u.codigo]) return no;   // ya entró alguna vez: el enlace se gastó
    cerrarSinConfirmar_(u.codigo);
    const token = nuevoToken_();
    H('sesiones').appendRow([token, u.codigo, hoy_(), 'enlace']); SpreadsheetApp.flush();
    return { ok: true, token: token };
  } finally { lock.releaseLock(); }
}
const sesionesF_ = () => { const sh = H('sesiones'), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, 4).getValues(); };
/** Cuentas que ya entraron alguna vez con código o con el enlace. */
function confirmadas_() { const o = {}; sesionesF_().forEach(r => { if (r[1] && r[3] !== 'registro') o[String(r[1])] = true; }); return o; }

/* ---------- 3. quiénes se inscribieron y no han entrado ---------- */
function sinEntrar_() {
  const conf = confirmadas_(), directa = {}, uso = {}, ing = {};
  sesionesF_().forEach(r => { if (r[3] === 'registro') directa[String(r[1])] = true; });
  const se = hojaEventos_(), n = se.getLastRow(); if (n > 1) se.getRange(2, 2, n - 1, 1).getValues().forEach(r => { uso[String(r[0])] = true; });
  filasHoja_(hoja_('Ingresos', INGRESOS_COLS), INGRESOS_COLS.length).forEach(r => { const o = ing[String(r[1])] = ing[String(r[1])] || {}; o[r[2]] = fmtF_(r[0]); });
  const rev = norm_(PropertiesService.getScriptProperties().getProperty('REVISOR_CORREO'));
  return filas_().filter(f => { const c = String(f[2]), m = norm_(f[6]); return c && !conf[c] && !(directa[c] && uso[c]) && m !== rev && !/@example\.|@ejemplo\./.test(m); }).map(f => {
    const c = String(f[2]), i = ing[c] || {};
    return { c: c, n: (f[3] + ' ' + f[4]).trim(), nombre: String(f[3]).trim(), f: fmtF_(f[0]), correo: String(f[6]).trim(), cel: String(f[5]).replace(/^'/, ''), estado: i['Código no salió'] ? 'El código no salió' : i['Código incorrecto'] ? 'Escribió mal el código' : i['Pidió código'] ? 'Pidió código y no entró' : '', aviso: i['Bienvenida enviada'] || '' };
  });
}
