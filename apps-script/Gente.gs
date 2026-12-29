/**
 * Water App – Mi gente: personas con Water App a las que cada quien les avisa cuando zarpa.
 *
 * Se invita de dos formas y la otra persona siempre acepta en su app:
 *   - Escogiéndola en la lista, donde SOLO salen quienes dijeron que sí (hoja "Lista de afiliados"), con nombre, inicial del
 *     apellido y ciudad. Nunca sale el celular, el correo ni el código.
 *   - Escribiendo su celular, correo o código exacto. La respuesta es la misma si esa persona existe o no, para que nadie
 *     pueda averiguar quién está afiliado sin haber dado permiso.
 * Al aceptar, los dos quedan en la gente del otro y cualquiera puede quitar al otro cuando quiera.
 *
 * API (lista "permitidas" de WhatsApp.gs): appGente, appGenteInvitar, appGenteResponder, appGenteQuitar, appLista, appListaPermiso.
 */
const GENTE_COLS = ['ID', 'De', 'Para', 'Dato escrito', 'Estado', 'Fecha'];
const GENTE_MAX = 30;
const genteHoja_ = () => hoja_('Mi gente', GENTE_COLS);
const genteFilas_ = () => filasHoja_(genteHoja_(), GENTE_COLS.length);
const nombreFila_ = f => String((f[3] || '') + ' ' + (f[4] || '')).replace(/\s+/g, ' ').trim();

/* ---------- lista de afiliados que aceptaron aparecer ---------- */
const LISTA_COLS = ['Código', 'ID', 'Aparece', 'Fecha', 'Texto que aceptó'];
const LISTA_TEXTO = 'Otros afiliados pueden ver mi nombre, la inicial de mi apellido y mi ciudad, para agregarme como contacto de emergencia o a su gente. Nunca ven mi celular ni mi correo sin mi permiso.';
const listaHoja_ = () => hoja_('Lista de afiliados', LISTA_COLS);
const listaFilas_ = () => filasHoja_(listaHoja_(), LISTA_COLS.length);
/** true: aparece · false: dijo que no · null: todavía no se le ha preguntado. */
function listaPermiso_(codigo) { const r = listaFilas_().find(x => String(x[0]) === String(codigo)); return r ? r[2] === 'Sí' : null; }
/** Primer nombre e inicial del apellido: "Paulo C." */
const nombreCorto_ = f => { const p = String(f[3] || '').trim().split(/\s+/)[0] || '', a = String(f[4] || '').trim(); return (p + (a ? ' ' + a[0].toUpperCase() + '.' : '')).slice(0, 40); };
/** Código de quien está hoy en la lista, a partir del ID que ve la app. */
function listaCodigo_(id) { const r = listaFilas_().find(x => String(x[1]) === String(id) && x[2] === 'Sí'); return r ? String(r[0]) : ''; }

function listaPoner_(codigo, si, texto) {
  const sh = listaHoja_(), i = listaFilas_().findIndex(x => String(x[0]) === String(codigo)), v = [si ? 'Sí' : 'No', hoy_(), si ? texto || LISTA_TEXTO : ''];
  if (i >= 0) sh.getRange(i + 2, 3, 1, 3).setValues([v]); else sh.appendRow([codigo, 'L' + Utilities.getUuid().replace(/-/g, '').slice(0, 14)].concat(v));
}
function appListaPermiso(token, si) {
  return conSesion_(token, u => viajeConLock_(() => { listaPoner_(u.codigo, si === true); return { ok: true, lista: si === true }; }));
}

/** La lista completa de quienes aceptaron aparecer, sin la persona que la pide ni su gente. La app busca dentro de ella. */
function appLista(token) {
  return conSesion_(token, u => {
    const af = {}; filas_().forEach(f => { af[String(f[2])] = f; });
    const ya = genteCodigos_(u.codigo, genteFilas_().map(r => r[0]));
    const l = listaFilas_().filter(r => r[2] === 'Sí' && String(r[0]) !== String(u.codigo) && ya.indexOf(String(r[0])) < 0 && af[String(r[0])])
      .map(r => { const f = af[String(r[0])]; return { id: String(r[1]), nombre: nombreCorto_(f), ciudad: String(f[8] || '').trim().slice(0, 40) }; })
      .filter(x => x.nombre).sort((a, b) => a.nombre.localeCompare(b.nombre));
    return { ok: true, lista: l };
  });
}

/** Lo que ve una persona: su gente, a quién invitó, quién la invitó y los trayectos que le comparten ahora. */
function genteDe_(codigo, todos) {
  codigo = String(codigo); todos = todos || filas_();
  const nom = c => { const f = todos.find(r => String(r[2]) === String(c)); return f ? nombreFila_(f) : ''; };
  const g = genteFilas_().filter(r => String(r[1]) === codigo || String(r[2]) === codigo), otro = r => String(r[1]) === codigo ? r[2] : r[1];
  return {
    gente: g.filter(r => r[4] === 'aceptado').map(r => ({ id: String(r[0]), nombre: nom(otro(r)) })).filter(x => x.nombre),
    pedidas: g.filter(r => r[4] !== 'aceptado' && String(r[1]) === codigo).map(r => ({ id: String(r[0]), dato: String(r[3]).replace(/^'/, '') })),
    porAceptar: g.filter(r => r[4] === 'pendiente' && String(r[2]) === codigo).map(r => ({ id: String(r[0]), nombre: nom(r[1]) })).filter(x => x.nombre),
    viajes: viajesPara_(codigo)
  };
}
/** Códigos de afiliado de las relaciones que la persona eligió (solo las aceptadas y suyas). */
function genteCodigos_(codigo, ids) {
  ids = (Array.isArray(ids) ? ids : []).map(String); codigo = String(codigo);
  if (!ids.length) return [];
  return genteFilas_().filter(r => r[4] === 'aceptado' && ids.indexOf(String(r[0])) >= 0 && (String(r[1]) === codigo || String(r[2]) === codigo)).map(r => String(r[1]) === codigo ? String(r[2]) : String(r[1]));
}

function appGente(token) { return conSesion_(token, u => Object.assign({ ok: true }, genteDe_(u.codigo))); }

function appGenteInvitar(token, dato) {
  return conSesion_(token, u => {
    const deLista = dato && typeof dato === 'object' ? listaCodigo_(dato.lista) : '';
    if (dato && typeof dato === 'object' && !deLista) return { ok: false, error: 'Esa persona ya no está en la lista.' };
    dato = String(deLista || dato || '').trim().slice(0, 120);
    const correo = correoOk_(dato), codigo = /^WA-[A-Z0-9]{3,12}$/i.test(dato), cel = !correo && !codigo && dig_(dato).length === 10;
    if (!correo && !codigo && !cel) return { ok: false, error: 'Escribe el celular completo, el correo o el código de la persona.' };
    const cache = CacheService.getScriptCache(), k = 'gente_' + u.codigo, n = Number(cache.get(k) || 0);
    if (n >= 10) return { ok: false, error: 'Ya invitaste a muchas personas hoy. Intenta mañana.' };
    const todos = filas_(), f = todos.find(r => correo ? norm_(r[6]) === norm_(dato) : codigo ? norm_(r[2]) === norm_(dato) : dig_(r[5]) === dig_(dato)), para = f ? String(f[2]) : '';
    if (para === String(u.codigo)) return { ok: false, error: 'Ese eres tú. Escribe los datos de la otra persona.' };
    cache.put(k, String(n + 1), 21600);
    let avisar = false;
    const err = viajeConLock_(() => {
      const sh = genteHoja_(), filas = genteFilas_(), mias = filas.filter(r => String(r[1]) === String(u.codigo));
      if (mias.length >= GENTE_MAX) return 'Llegaste al máximo de personas. Quita a alguien primero.';
      const i = para ? filas.findIndex(r => (String(r[1]) === String(u.codigo) && String(r[2]) === para) || (String(r[2]) === String(u.codigo) && String(r[1]) === para)) : -1;
      if (i >= 0) {   // si la otra persona ya la había invitado, quedan conectadas; si no, no se repite el aviso
        if (String(filas[i][2]) === String(u.codigo) && filas[i][4] === 'pendiente') sh.getRange(i + 2, 5, 1, 2).setValues([['aceptado', hoy_()]]);
        return '';
      }
      if (!deLista && mias.some(r => norm_(String(r[3]).replace(/^'/, '')) === norm_(dato))) return '';
      sh.appendRow(['G' + Utilities.getUuid().replace(/-/g, '').slice(0, 14), u.codigo, para, "'" + (deLista ? nombreCorto_(f) : dato), 'pendiente', hoy_()]);
      avisar = !!para; return '';
    });
    if (err) return { ok: false, error: err };
    if (avisar) try { enviarAviso_({ codigo: para, nombre: 'Mi gente' }, nombreCompleto_(u) + ' te quiere agregar', 'Para avisarte cuando zarpe y que lo veas en vivo. Toca para aceptar.', '/app/#/gente', false, para); } catch (e) { console.error(e); }
    return Object.assign({ ok: true }, genteDe_(u.codigo, todos));
  });
}

function appGenteResponder(token, id, acepta) {
  return conSesion_(token, u => {
    viajeConLock_(() => {
      const i = genteFilas_().findIndex(r => String(r[0]) === String(id) && String(r[2]) === String(u.codigo) && r[4] === 'pendiente');
      if (i >= 0) genteHoja_().getRange(i + 2, 5, 1, 2).setValues([[acepta ? 'aceptado' : 'rechazado', hoy_()]]);   // a quien invitó le sigue saliendo "por aceptar"
    });
    return Object.assign({ ok: true }, genteDe_(u.codigo));
  });
}

/** Quita a alguien (o cancela una invitación). Lo puede hacer cualquiera de los dos. */
function appGenteQuitar(token, id) {
  return conSesion_(token, u => {
    viajeConLock_(() => {
      const f = genteFilas_(), i = f.findIndex(r => String(r[0]) === String(id) && (String(r[1]) === String(u.codigo) || (String(r[2]) === String(u.codigo) && r[4] === 'aceptado')));
      if (i < 0) return;
      const sh = genteHoja_(), otro = String(f[i][1]) === String(u.codigo) ? String(f[i][2]) : String(f[i][1]);
      sh.deleteRow(i + 2);
      viajeQuitarA_(String(u.codigo), otro); viajeQuitarA_(otro, String(u.codigo));   // deja de ver el trayecto que ya le compartían
    });
    return Object.assign({ ok: true }, genteDe_(u.codigo));
  });
}
