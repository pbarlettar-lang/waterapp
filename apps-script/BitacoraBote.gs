/**
 * Water App – Bitácora del bote compartida: el dueño, su capitán y su marina.
 *
 * La bitácora es del bote. Solo el dueño invita y quita; la otra persona siempre acepta. Lo que alguien anotó se queda en el bote aunque se vaya.
 *   Pestaña "Botes gente": quién lleva la bitácora de cada bote. Pestaña "Bitácora" (la de siempre): "Código" es el dueño y "Anotó", quien escribió.
 *
 * Quién ve qué (se decide AQUÍ, la app solo pinta lo que llega):
 *   dueño   – todo.
 *   capitán – todo, menos los costos y las facturas que no puso él.
 *             El inventario (pestaña "Inventario", un renglón por bote) lo ven y lo cambian el dueño y el capitán.
 *   marina  – desde que aceptó: salidas y regresos SIN destino, personas ni detalle; lavadas, arreglos, daños y pedidos. No ve tanqueadas, compras ni costos ajenos.
 * El capitán y la marina nunca reciben el código WA- de nadie: el bote les llega con el ID de su propia relación.
 *
 * Archivos: viven en Cloudflare R2 (servidor-archivos/worker.js). Aquí se firman los permisos con ARCH_SECRETO. Sin la propiedad ARCH_URL,
 *   todo funciona pero no se ofrece adjuntar.
 * API (lista "permitidas" de WhatsApp.gs): appBita, appBitaAnotar, appBitaMarcar, appBitaInvitar, appBitaResponder, appBitaQuitar, appBitaPase, appBitaInventario, appBitaUbicar, appBitaMotores, appBitaCotizar.
 */
const BITA_COLS = ['ID', 'Dueño', 'ID bote', 'Rol', 'Persona', 'Nombre', 'Estado', 'Fecha', 'Clave', 'Vence (ms)', 'Ubicación', 'Proveedor (ID)'];
const BITA_MAX = 8, BITA_VER = 80, BITA_DIAS = 7;
const BITA_TIPOS = ['Zarpe', 'Regreso', 'Combustible', 'Lavada', 'Arreglo', 'Daño', 'Compra', 'Pedido'];
const BITA_ROL = { capitan: 'Capitán', marina: 'Marina', dueno: 'Dueño' };
const BITA_IDO = { ok: false, ido: true, error: 'Ya no tienes acceso a la bitácora de ese bote.' };
const bitaHoja_ = () => hoja_('Botes gente', BITA_COLS);
const bitaRel_ = () => filasHoja_(bitaHoja_(), BITA_COLS.length).map((r, i) => ({ fila: i + 2, id: String(r[0]), dueno: String(r[1]), bote: String(r[2]), rol: String(r[3]), persona: String(r[4]), nombre: puntoLee_(r[5]), estado: String(r[6]), fecha: bitaDia_(r[7], 16), clave: String(r[8]), vence: Number(r[9]) || 0, ubi: String(r[10] || ''), prov: String(r[11] || '') }));
/** WhatsApp de una marina: el que tiene en el Directorio. Sirve aunque todavía no tenga cuenta. Se busca por la ficha con que la invitaron, por la cuenta dueña de la ficha o por el nombre exacto. */
function bitaWa_(x) {
  const c = CacheService.getScriptCache(); let L = null; try { L = JSON.parse(c.get('bita_wa') || 'null'); } catch (e) {}
  if (!L) {
    const sh = H('proveedores'), n = sh.getLastRow() - 1, EX = extrasProveedores_(); L = n < 1 ? [] : sh.getRange(2, 1, n, 6).getValues().map((r, i) => { const ex = EX[String(r[0])] || {}; return { id: String(r[0]), n: norm_(r[2]), w: ex.ocupado || licPausado_(ex.lic) ? '' : String(r[5]).replace(/\D/g, ''), c: (ex.dueno && ex.dueno.codigo) || '', i: i + 2 }; });
    const act = n < 1 ? [] : sh.getRange(2, 13, n, 1).getValues(); L = L.filter((p, i) => p.id && p.w && si_(act[i][0])); try { c.put('bita_wa', JSON.stringify(L), 600); } catch (e) {}
  }
  const p = x.prov ? L.find(y => y.id === x.prov) : (x.persona && L.find(y => y.c === x.persona)) || L.find(y => y.n && y.n === norm_(x.nombre)); return p ? p.w : '';
}
/** Fecha como texto aunque la hoja la haya convertido. */
const bitaDia_ = (v, n) => (v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd HH:mm') : puntoLee_(v)).slice(0, n || 10);
const bitaHora_ = v => (v instanceof Date ? Utilities.formatDate(v, ZONA, 'HH:mm') : puntoLee_(v)).slice(0, 5);
const bitaId_ = p => p + Utilities.getUuid().replace(/-/g, '').slice(0, 14);
const bitaCupo_ = (u, k, max) => { const c = CacheService.getScriptCache(), q = 'bita_' + k + '_' + u.codigo, n = Number(c.get(q) || 0); if (n >= max) return false; c.put(q, String(n + 1), 21600); return true; };

/** El bote ajeno con el que zarpa su capitán. Solo el nombre: los demás datos son del dueño. */
function boteCapitan_(u, ref) { const A = /^B\d*$/.test(String(ref || 'B')) ? null : bitaAcceso_(u, ref); return A && A.rol === 'capitan' ? { nombre: A.bote.nombre } : null; }
/** Qué puede hacer esta persona con ese bote: { rol, dueno, bote, desde } o null. ref: el ID del bote (si es suyo) o el de su relación. */
function bitaAcceso_(u, ref, rel) {
  ref = String(ref || ''); const yo = String(u.codigo), mio = botesDe_(yo).find(b => b.id === ref);
  if (mio) return { rol: 'dueno', dueno: yo, bote: mio, ref: ref };
  const r = (rel || bitaRel_()).find(x => x.id === ref && x.persona === yo && x.estado === 'aceptado'), b = r && botesDe_(r.dueno).find(y => y.id === r.bote);
  return b ? { rol: r.rol, dueno: r.dueno, bote: b, desde: r.fecha, ref: ref } : null;
}

/** Los registros de un bote, del más nuevo al más viejo. */
function bitaDe_(dueno, bote, filas, viejo) {
  return filas.filter(x => String(x.r[1]) === dueno && String(x.r[8] || viejo) === bote).map(x => {
    const r = x.r; let a = []; try { a = JSON.parse(puntoLee_(r[15]) || '[]'); } catch (e) {}
    return { fila: x.fila, id: String(r[9]), reg: bitaDia_(r[0], 16), fecha: bitaDia_(r[2]), hora: bitaHora_(r[10]), tipo: String(r[3]), detalle: puntoLee_(r[4]), horas: Number(r[5]) || 0, costo: Number(r[6]) || 0, taller: puntoLee_(r[7]), quien: String(r[11] || dueno), rol: String(r[12] || 'dueno'), destino: puntoLee_(r[13]), personas: Number(r[14]) || 0, arch: a, estado: String(r[16]), mot: invJson_(r[17], null), faltan: String(r[18] || ''), usa: invJson_(r[19], null) };
  }).sort((a, b) => (b.fecha + ' ' + b.hora).localeCompare(a.fecha + ' ' + a.hora) || b.fila - a.fila);
}
/** Dónde está el bote según lo último que se anotó. */
function bitaEstado_(l) {
  const x = l.find(r => !/^Anulado/.test(r.estado) && (r.tipo === 'Zarpe' || r.tipo === 'Regreso' || r.tipo === 'Arreglo')); if (!x) return null;
  if (x.tipo === 'Arreglo' && x.estado !== 'Taller') { const y = l.find(r => !/^Anulado/.test(r.estado) && (r.tipo === 'Zarpe' || r.tipo === 'Regreso')); return y && y.tipo === 'Zarpe' && y.fecha === x.fecha ? { e: 'fuera', f: y.fecha, h: y.hora } : { e: 'puerto', f: x.fecha, h: x.hora }; }
  return { e: x.tipo === 'Zarpe' ? 'fuera' : x.tipo === 'Regreso' ? 'puerto' : 'taller', f: x.fecha, h: x.hora };
}
/** Lo que esta persona puede ver de un registro, o null. */
function bitaVer_(r, A, yo, nom) {
  const suyo = r.quien === yo, todo = A.rol === 'dueno' || suyo, marina = A.rol === 'marina' && !suyo;
  if (marina && (r.tipo === 'Combustible' || r.tipo === 'Compra' || BITA_TIPOS.indexOf(r.tipo) < 0 && !/^Mantenimiento$/.test(r.tipo) || r.reg < A.desde && !(r.tipo === 'Daño' && !r.estado))) return null;   // lo que sigue malo lo ve aunque sea de antes
  const o = { id: r.id, fecha: r.fecha, hora: r.hora, tipo: r.tipo, detalle: r.detalle, horas: r.horas, mot: r.mot, taller: r.taller, por: suyo ? '' : nom(r), rol: r.rol, mio: suyo, estado: r.estado, tarde: r.id && r.reg.slice(0, 10) !== r.fecha ? r.reg.slice(0, 10) : '' };
  if (marina && r.tipo === 'Zarpe') o.detalle = ''; else if (r.tipo === 'Zarpe') { o.destino = r.destino; o.personas = r.personas; }
  if (todo) o.costo = r.costo; if (r.usa && !marina) o.usa = r.usa; if (r.faltan) o.faltan = r.faltan.split(',');
  o.arch = r.arch.filter(a => todo || !a.f).map(a => a.v ? { n: a.n, t: a.t, v: a.v, u: archVer_(a) } : { n: a.n, t: a.t, u: archVer_(a) }).filter(a => a.u);
  return o;
}

/** Todo lo de la pantalla en una sola respuesta: mis botes, los que llevo, las invitaciones y la bitácora del bote que está mirando. */
function bitaTodo_(u, ref, extra) {
  const yo = String(u.codigo), rel = bitaRel_(), B = filasDe_('botes').map((r, i) => ({ fila: i + 2, r: r })), F = filasDe_('bitacora').map((r, i) => ({ fila: i + 2, r: r })), gente = {}, bot = {};
  filas_().forEach(f => { gente[String(f[2])] = nombreCorto_(f); });
  const nomDe = c => gente[c] || 'Alguien', suyos = c => bot[c] = bot[c] || (() => { const l = B.filter(x => String(x.r[0]) === c); return { l: botesDe_(c, l), viejo: l.length ? boteId_(l[0].r) : '' }; })();
  const cots = cotDe_(), act = rel.filter(x => x.estado === 'aceptado'), regs = (d, b) => bitaDe_(d, b, F, suyos(d).viejo);
  const nomR = x => x.rol === 'marina' ? x.nombre || nomDe(x.persona) : nomDe(x.persona);
  const L = suyos(yo).l.map(b => ({ ref: b.id, rol: 'dueno', dueno: yo, b: b, desde: '' }))
    .concat(act.filter(x => x.persona === yo).map(x => ({ ref: x.id, rol: x.rol, dueno: x.dueno, b: suyos(x.dueno).l.find(b => b.id === x.bote), desde: x.fecha, como: x.rol === 'marina' ? x.nombre : '' })).filter(x => x.b));
  const nomReg = (d, b) => r => { const x = r.rol === 'marina' && rel.find(y => y.dueno === d && y.bote === b && y.persona === r.quien && y.rol === 'marina'); return x ? nomR(x) : nomDe(r.quien); };
  const ult = x => { for (let i = 0; i < x.l.length; i++) { const r = x.l[i]; if (r.tipo === 'Pedido' || /^Anulado/.test(r.estado)) continue; if (bitaVer_(Object.assign({}, r, { arch: [] }), x, yo, () => '')) return { tipo: r.tipo, fecha: r.fecha, hora: r.hora }; } return null; };
  const botes = L.map(x => {
    const l = x.l = regs(x.dueno, x.b.id), con = x.con = act.filter(y => y.dueno === x.dueno && y.bote === x.b.id);
    return { ref: x.ref, rol: x.rol, nombre: x.b.nombre, tipo: x.b.tipo, eslora: x.b.eslora, dueno: x.rol === 'dueno' ? '' : nomDe(x.dueno), como: x.como || '', donde: bitaEstado_(l), ult: ult(x), marina: con.some(y => y.rol === 'marina'), capitan: con.some(y => y.rol === 'capitan'),
      malo: l.filter(r => r.tipo === 'Daño' && !r.estado).length,
      pide: l.filter(r => r.tipo === 'Pedido' && !r.estado).slice(0, 5).map(r => ({ id: r.id, t: r.detalle, por: r.quien === yo ? '' : nomDe(r.quien) })).concat(x.rol === 'marina' ? [] : con.filter(y => y.rol === 'marina' && y.ubi === 'pide').map(y => ({ id: y.id, ubi: 1, t: '', por: nomR(y) })))
        .concat(cots.filter(q => q.dueno === x.dueno && q.bote === x.b.id && (x.rol === 'marina' ? q.marina === x.ref && (q.e === 'pedida' || q.e === 'aceptada') : x.rol === 'dueno' && q.e === 'enviada')).map(q => ({ id: q.id, cot: q.e, t: q.que, por: x.rol === 'marina' ? nomDe(x.dueno) : nomR(rel.find(y => y.id === q.marina) || { rol: 'marina', nombre: 'Marina' }) }))) };
  });
  const inv = x => ({ id: x.id, rol: x.rol, como: x.rol === 'marina' ? x.nombre : '', de: nomDe(x.dueno), bote: (suyos(x.dueno).l.find(b => b.id === x.bote) || {}).nombre || '', con: act.filter(y => y.dueno === x.dueno && y.bote === x.bote).map(nomR) });
  const out = { ok: true, botes: botes, invitaciones: rel.filter(x => x.persona === yo && x.estado === 'pendiente').map(inv).filter(x => x.bote), archivos: archListo_() };
  const s = L.find(x => x.ref === String(ref || '')) || (ref ? null : L.length === 1 ? L[0] : null);
  if (ref && !s) out.ido = true;
  if (s) {
    const A = { rol: s.rol, desde: s.desde }, nom = nomReg(s.dueno, s.b.id);
    const v = s.l.map(r => bitaVer_(r, A, yo, nom)).filter(Boolean), b = s.b;
    const Q = cots.filter(q => q.dueno === s.dueno && q.bote === b.id), malo = v.filter(r => r.tipo === 'Daño' && !r.estado);
    Q.forEach(q => { const r = q.e === 'hecha' && v.find(z => z.id === q.arreglo); if (r && r.costo && r.costo !== q.precio && (s.rol === 'dueno' || q.marina === s.ref)) r.cotizo = q.precio; });
    out.sel = { malo: malo.slice(0, 30), cots: Q.map(q => cotVer_(q, s, malo, nomR(rel.find(y => y.id === q.marina) || { rol: 'marina', nombre: 'Marina' }), q.pidio === yo ? '' : nomDe(q.pidio))).filter(Boolean).slice(0, 40), ref: s.ref, registros: v.filter((r, i) => i < BITA_VER || r.tipo === 'Compra').slice(0, 300), total: v.length, horas: b.horas, intervalo: b.intervalo, ultimoAceite: b.ultimoAceite, motOk: b.motOk, mot: s.rol === 'marina' ? b.mot.map(x => ({ h: x.h })) : b.mot, inv: s.rol === 'marina' ? null : invDe_(s.dueno, b.id, nomDe), ubi: ubiVer_(s, rel.find(x => x.id === s.ref), nomDe),
      gente: s.rol === 'dueno' ? rel.filter(x => x.dueno === yo && x.bote === b.id && (x.estado === 'aceptado' || x.estado === 'pendiente' || (x.estado === 'enlace' && x.vence > Date.now()))).map(x => ({ id: x.id, rol: x.rol, nombre: x.persona && x.rol === 'capitan' ? nomDe(x.persona) : x.nombre || nomDe(x.persona), quien: x.rol === 'marina' && x.estado === 'aceptado' ? nomDe(x.persona) : '', espera: x.estado !== 'aceptado', ubi: x.ubi, wa: x.rol === 'marina' ? bitaWa_(x) : '', clave: x.estado === 'enlace' ? x.clave : '' }))
        : [{ rol: 'dueno', nombre: nomDe(s.dueno) }].concat(s.con.filter(x => x.persona !== yo).map(x => s.rol === 'capitan' && x.rol === 'marina' ? { rol: x.rol, nombre: nomR(x), id: x.id, ubi: x.ubi, wa: bitaWa_(x) } : { rol: x.rol, nombre: nomR(x) })) };
  }
  return Object.assign(out, extra || {});
}

/** clave: la de un enlace de invitación, para mostrar quién invita antes de aceptar. */
function appBita(token, ref, clave) {
  return conSesion_(token, u => {
    if (!clave) return bitaTodo_(u, ref);
    const x = bitaClave_(clave); if (!x) return BITA_MAL;
    if (x.dueno === String(u.codigo)) return { ok: true, enlace: { mia: true } };
    const b = botesDe_(x.dueno).find(y => y.id === x.bote); if (!b) return BITA_MAL;
    const G = {}; filas_().forEach(f => { G[String(f[2])] = nombreCorto_(f); });
    return { ok: true, enlace: { id: x.clave, rol: x.rol, como: x.rol === 'marina' ? x.nombre : '', de: G[x.dueno] || '', bote: b.nombre, con: bitaRel_().filter(y => y.estado === 'aceptado' && y.dueno === x.dueno && y.bote === x.bote).map(y => y.rol === 'marina' ? y.nombre : G[y.persona] || '') } };
  });
}
const BITA_MAL = { ok: false, vencida: true, error: 'Esta invitación ya se usó o venció. Pide que te manden otra.' };
const bitaClave_ = c => /^b[0-9a-f]{32}$/.test(String(c)) ? bitaRel_().find(x => x.estado === 'enlace' && x.clave === String(c) && x.vence > Date.now()) || null : null;

/* ---------- invitar, aceptar, quitar ---------- */
/** d: { rol: 'capitan'|'marina', gente: ID de "Mi gente" | prov: ID del directorio (con enlace: true, si no tiene cuenta queda un enlace para mandárselo) | nombre: para mandar por enlace }. Solo el dueño. */
function appBitaInvitar(token, ref, d) {
  return conSesion_(token, u => {
    d = d || {}; const yo = String(u.codigo), rol = d.rol === 'marina' ? 'marina' : 'capitan', A = bitaAcceso_(u, ref); if (!A || A.rol !== 'dueno') return { ok: false, error: 'Solo el dueño del bote puede invitar.' };
    if (!bitaCupo_(u, 'inv', 20)) return { ok: false, error: 'Ya invitaste a muchas personas hoy. Intenta mañana.' };
    let para = '', prov = '', nombre = String(d.nombre || '').trim().slice(0, 60);
    if (d.gente) { para = genteCodigos_(yo, [d.gente])[0] || ''; if (!para) return { ok: false, error: 'Esa persona ya no está en tu gente.' }; }
    if (d.prov) {
      const p = filasDe_('proveedores').find(r => String(r[0]) === String(d.prov) && si_(r[12])), ex = p && (extrasProveedores_()[String(p[0])] || {}).dueno; if (!p) return { ok: false, error: 'Esa marina ya no está en el Directorio.' };
      nombre = String(p[2]).slice(0, 60); const f = ex && filas_().find(x => ex.codigo ? String(x[2]) === ex.codigo : ex.correo && norm_(x[6]) === norm_(ex.correo)); para = f ? String(f[2]) : '';
      prov = String(p[0]); if (!para && !d.enlace) return { ok: false, sinCuenta: true, nombre: nombre, error: 'Esa marina todavía no entra a la app. Mándale el enlace por WhatsApp.' };
      if (para === yo) return { ok: false, error: 'Esa marina la inscribiste tú: ya ves toda la bitácora.' };
    }
    if (!para && rol === 'marina' && !nombre) return { ok: false, error: 'Escribe el nombre de la marina.' };
    let clave = para ? '' : 'b' + Utilities.getUuid().replace(/-/g, ''); let nueva = false;
    const err = viajeConLock_(() => {
      const l = bitaRel_().filter(x => x.dueno === yo && x.bote === A.bote.id && (x.estado === 'aceptado' || x.estado === 'pendiente' || (x.estado === 'enlace' && x.vence > Date.now())));
      if (para && l.some(x => x.persona === para)) return '';
      const ya = !para && prov && l.find(x => x.estado === 'enlace' && x.prov === prov); if (ya) { clave = ya.clave; return ''; }   // ya hay un enlace para esa marina: el mismo
      if (l.length >= BITA_MAX) return 'Este bote ya tiene ' + BITA_MAX + ' personas. Quita a alguien primero.';
      bitaHoja_().appendRow([bitaId_('T'), yo, A.bote.id, rol, para, puntoTexto_(nombre, 60), para ? 'pendiente' : 'enlace', "'" + hoy_(), clave, para ? '' : Date.now() + BITA_DIAS * 864e5, '', prov]); nueva = true; return '';
    });
    if (err) return { ok: false, error: err };
    if (para && nueva) bitaAvisa_([para], nombreCompleto_(u) + ' te invita', 'A llevar la bitácora de ' + A.bote.nombre + '. Toca para aceptar.', '');
    return bitaTodo_(u, ref, { clave: clave });
  });
}

/** id: el de la invitación que le llegó, o la clave del enlace. */
function appBitaResponder(token, id, si) {
  return conSesion_(token, u => {
    const yo = String(u.codigo); let x = null, propia = false;
    viajeConLock_(() => {
      const c = bitaClave_(id), l = bitaRel_(); x = c || l.find(y => y.id === String(id) && y.persona === yo && y.estado === 'pendiente'); if (!x) return;
      if (x.dueno === yo) { propia = true; return; }
      const sh = bitaHoja_(); if (c && !si) return;   // decir "ahora no" a un enlace no lo gasta
      const ya = si && l.find(y => y.id !== x.id && y.dueno === x.dueno && y.bote === x.bote && y.persona === yo && (y.estado === 'aceptado' || y.estado === 'pendiente'));
      if (ya) sh.getRange(ya.fila, 7).setValue('quitado');
      sh.getRange(x.fila, 5).setValue(yo); sh.getRange(x.fila, 7, 1, 2).setValues([[si ? 'aceptado' : 'rechazado', "'" + hoy_()]]);
    });
    if (!x) return BITA_MAL; if (propia) return { ok: false, error: 'Este bote es tuyo: ya ves toda su bitácora.' };
    const b = botesDe_(x.dueno).find(y => y.id === x.bote);
    if (si && b) bitaAvisa_([x.dueno], (x.rol === 'marina' ? x.nombre : nombreCompleto_(u)) + ' aceptó', (x.rol === 'marina' ? nombreCompleto_(u) + ' ya' : 'Ya') + ' puede anotar en la bitácora de ' + b.nombre + '.', x.bote);
    return bitaTodo_(u, si ? x.id : '');
  });
}

/** El dueño quita a alguien (o cancela la invitación), o la persona deja de llevar el bote. Lo anotado se queda. */
function appBitaQuitar(token, id, ref) {
  return conSesion_(token, u => {
    viajeConLock_(() => { const x = bitaRel_().find(y => y.id === String(id) && (y.dueno === String(u.codigo) || y.persona === String(u.codigo))); if (x) { bitaHoja_().getRange(x.fila, 7).setValue('quitado'); ubiBorrar_(x.dueno, x.bote); if (x.rol === 'marina') cotCierra_(q => q.marina === x.id && COT_ABIERTA.test(q.e), 'cancelada'); } });
    return bitaTodo_(u, ref);
  });
}

/* ---------- anotar ---------- */
function appBitaAnotar(token, ref, d) {
  return conSesion_(token, u => {
    d = d || {}; const yo = String(u.codigo), rel = bitaRel_(), A = bitaAcceso_(u, ref, rel); if (!A) return BITA_IDO;
    const tipo = String(d.tipo), t = (k, m) => String(d[k] || '').trim().slice(0, m), n = (k, m) => { const x = Number(d[k]); return x > 0 && x <= m ? Math.round(x * 10) / 10 : ''; };
    if (BITA_TIPOS.indexOf(tipo) < 0) return { ok: false, error: 'Escoge qué pasó.' };
    if ((tipo === 'Daño' || tipo === 'Compra' || tipo === 'Pedido') && !t('detalle', 300)) return { ok: false, error: tipo === 'Pedido' ? 'Escribe qué necesitas.' : tipo === 'Compra' ? 'Escribe qué se compró.' : 'Cuenta qué pasó.' };
    const ya = hoy_(), otra = /^\d{4}-\d\d-\d\d$/.test(d.fecha) && /^\d\d:\d\d$/.test(d.hora), cuando = otra ? d.fecha + ' ' + d.hora : ya;
    if (otra && (cuando > ya || d.fecha < '2000-01-01')) return { ok: false, error: 'Esa fecha todavía no llega.' };
    const uid = /^[a-z0-9]{12,40}$/.test(String(d.uid || '')) ? 'R' + d.uid : bitaId_('R'); let repetido = false, toca = '';
    if (!bitaCupo_(u, 'nota', 200)) return { ok: false, error: 'Anotaste muchísimo hoy. Sigue mañana.' };
    const car = archCarpeta_(A.dueno, A.bote.id), arch = (Array.isArray(d.arch) ? d.arch : []).filter(a => a && archClaveOk_(a.k, car)).slice(0, ARCH_MAX + FOTO_VISTAS.length).map(a => Object.assign({ k: String(a.k), n: String(a.n || 'Archivo').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim().slice(0, 60) || 'Archivo', t: String(a.t || '').slice(0, 80), f: a.f ? 1 : 0 }, FOTO_VISTAS.indexOf(a.v) >= 0 && (tipo === 'Zarpe' || tipo === 'Regreso') ? { v: a.v, f: 0 } : {}));
    const faltan = (tipo === 'Zarpe' || tipo === 'Regreso') && !otra && Array.isArray(d.faltan) ? FOTO_VISTAS.filter(v => d.faltan.indexOf(v) >= 0 && !arch.some(a => a.v === v)).join(',') : '', roto = tipo === 'Regreso' && d.dano && t('detalle', 300);
    viajeConLock_(() => {
      const sh = hojaAlDia_('bitacora'); if (filasDe_('bitacora').some(r => String(r[9]) === uid && String(r[1]) === A.dueno)) { repetido = true; return; }   // la app reintentó sin señal
      const idas = filasDe_('bitacora').filter(r => String(r[1]) === A.dueno && String(r[8]) === A.bote.id && (r[3] === 'Zarpe' || r[3] === 'Regreso') && !/^Anulado/.test(r[16])), ida = idas.length && idas[idas.length - 1][3] === 'Zarpe' ? idas[idas.length - 1] : null;
      if (d.viaje && tipo === 'Zarpe' && ida && bitaDia_(ida[2]) === cuando.slice(0, 10)) { repetido = true; return; }   // ya había anotado que salía: el viaje de la app no la repite
      const viaje = tipo === 'Zarpe', con = tipo === 'Pedido' ? [] : (Array.isArray(d.motores) ? d.motores.slice(0, MOT_MAX) : [d.horas]).map(motNum_), horas = con.find(x => x) || '';
      /* horas de esta salida: contra las que anotó al salir o, si no las puso, contra las últimas que tenía el bote */
      let usa = ''; if (tipo === 'Regreso' && horas && ida) { const f = motFila_(A.dueno, A.bote.id), an = invJson_(ida[17], null) || (Number(ida[5]) ? [Number(ida[5])] : []), hoy = f ? boteMot_(f.r) : [], l = con.map((h, i) => { const a = Number(an[i]) || (hoy[i] || {}).h || 0; return h && a && h >= a ? Math.round((h - a) * 10) / 10 : null; }); if (l.some(x => x != null)) usa = "'" + JSON.stringify(l); }
      sh.appendRow(["'" + ya, A.dueno, "'" + cuando.slice(0, 10), tipo, viaje ? '' : puntoTexto_(t('detalle', 300), 300), horas, tipo === 'Pedido' || viaje ? '' : n('costo', 1e11), tipo === 'Arreglo' || tipo === 'Compra' ? puntoTexto_(t('taller', 80), 80) : '', A.bote.id,
        uid, "'" + cuando.slice(11, 16), yo, A.rol, viaje ? puntoTexto_(t('destino', 80), 80) : '', viaje ? n('personas', 500) : '', arch.length ? "'" + JSON.stringify(arch) : '', tipo === 'Arreglo' && d.sigue ? 'Taller' : '', con.filter(x => x).length > 1 || (con.length > 1 && horas) ? "'" + JSON.stringify(con) : '', faltan, usa]);
      if (roto) { const suyas = arch.filter(a => !a.v && !a.f); sh.appendRow(["'" + ya, A.dueno, "'" + cuando.slice(0, 10), 'Daño', puntoTexto_(roto, 300), '', '', '', A.bote.id, uid + 'd', "'" + cuando.slice(11, 16), yo, A.rol, '', '', suyas.length ? "'" + JSON.stringify(suyas) : '', '', '', '']); }   // llegó con un daño: queda pendiente
      const hecho = tipo !== 'Arreglo' ? [] : Array.isArray(d.mant) ? d.mant.map(Number) : d.aceite ? con.map((x, i) => i) : [];
      if (horas || hecho.length) { const x = motFila_(A.dueno, A.bote.id); if (x) {
        const cada = Number(x.r[6]) || 100, antes = boteMot_(x.r), m = antes.map(y => ({ h: y.h, p: y.p })); con.forEach((h, i) => { if (!h) return; if (!m[i]) { while (m.length < i) m.push({ h: 0, p: null }); m[i] = { h: h, p: null }; } else if (h > m[i].h || d.corrige && !otra && (viaje || tipo === 'Regreso')) m[i].h = h; });
        if (Array.isArray(d.motores)) while (m.length < con.length) m.push({ h: 0, p: null });   // dijo cuántos tiene aunque no sepa las horas de todos
        hecho.forEach(i => { const y = m[i], h = y && (con[i] || y.h); if (y && h) y.p = Math.round(Math.max(y.p || 0, h + cada) * 10) / 10; });
        boteMotGuarda_(x.fila, x.r, m); toca = motToca_(antes, m); } }
      if (tipo === 'Arreglo' && !d.sigue) {
        const q = d.cot && cotDe_().find(y => y.id === String(d.cot) && y.e === 'aceptada' && y.dueno === A.dueno && y.bote === A.bote.id && (A.rol !== 'marina' || y.marina === A.ref)), dn = (Array.isArray(d.danos) ? d.danos.map(String).slice(0, 30) : []).concat(q && q.dano ? [q.dano] : []);
        if (q) cotPon_(q.fila, { e: 'hecha', arreglo: uid });
        cotDe_().filter(y => y.dueno === A.dueno && y.bote === A.bote.id && dn.indexOf(y.dano) >= 0 && y.e === 'aceptada').forEach(y => cotPon_(y.fila, { e: 'hecha', arreglo: uid }));
        if (dn.length) { filasDe_('bitacora').forEach((r, i) => { if (dn.indexOf(String(r[9])) >= 0 && String(r[1]) === A.dueno && String(r[8]) === A.bote.id && r[3] === 'Daño' && !String(r[16])) sh.getRange(i + 2, 17).setValue('Arreglado ' + uid); }); cotCierra_(y => y.dueno === A.dueno && y.bote === A.bote.id && dn.indexOf(y.dano) >= 0 && COT_ABIERTA.test(y.e), 'cancelada'); }
      }
    });
    if (toca) motAvisa_(u, A, rel, toca);
    if (!repetido && (tipo === 'Zarpe' || tipo === 'Regreso')) ubiBorrar_(A.dueno, A.bote.id);
    if (!repetido) try { bitaAvisar_(u, A, roto ? 'Daño' : tipo, t('detalle', 120), cuando, rel, roto ? A.bote.nombre + ' arribó con un daño' : ''); } catch (e) { console.error(e); }
    return bitaTodo_(u, ref);
  });
}
/** que = 'anular': quien lo anotó o el dueño lo tacha; no se borra. que = 'listo': cualquiera de los otros responde un pedido. */
function appBitaMarcar(token, ref, id, que) {
  return conSesion_(token, u => {
    const yo = String(u.codigo), rel = bitaRel_(), A = bitaAcceso_(u, ref, rel); if (!A) return BITA_IDO; let r = null;
    viajeConLock_(() => {
      const F = filasDe_('bitacora'), i = F.findIndex(x => String(x[9]) === String(id) && id && String(x[1]) === A.dueno && String(x[8]) === A.bote.id); if (i < 0 || /^(Anulado|Listo|Arreglado)/.test(F[i][16])) return;
      const suyo = String(F[i][11]) === yo; if (que === 'listo' ? F[i][3] !== 'Pedido' : /^(Inventario|Motores)$/.test(F[i][3]) || !(suyo || A.rol === 'dueno')) return;
      H('bitacora').getRange(i + 2, 17).setValue((que === 'listo' ? 'Listo ' : 'Anulado ') + hoy_()); r = F[i];
      if (que !== 'listo' && r[3] === 'Daño') cotCierra_(q => q.dueno === A.dueno && q.dano === String(id) && COT_ABIERTA.test(q.e), 'cancelada');
      if (que !== 'listo' && r[3] === 'Arreglo') { F.forEach((x, j) => { if (String(x[16]) === 'Arreglado ' + id && String(x[1]) === A.dueno) H('bitacora').getRange(j + 2, 17).setValue(''); }); cotDe_().filter(q => q.arreglo === String(id) && q.dueno === A.dueno && q.e === 'hecha').forEach(q => cotPon_(q.fila, { e: 'aceptada', arreglo: '' })); }   // el daño vuelve a estar pendiente
    });
    if (r && que === 'listo' && String(r[11]) !== yo) { const q = String(r[11]), x = rel.find(y => y.persona === q && y.estado === 'aceptado' && y.dueno === A.dueno && y.bote === A.bote.id), destino = q === A.dueno ? A.bote.id : x && x.id; if (destino) bitaAvisa_([q], A.bote.nombre + ': listo', puntoLee_(r[4]), destino); }
    return bitaTodo_(u, ref);
  });
}

/* ---------- inventario ---------- */
const INV_COLS = ['Dueño', 'ID bote', 'Aguas (P, N, C, A)', 'Equipo (JSON)', 'Lo demás (JSON)', 'Revisado', 'Por'];
const invHoja_ = () => hoja_('Inventario', INV_COLS);
const invJson_ = (s, v) => { try { return JSON.parse(puntoLee_(s)) || v; } catch (e) { return v; } };
function invFila_(dueno, bote) { const F = filasHoja_(invHoja_(), INV_COLS.length), i = F.findIndex(r => String(r[0]) === dueno && String(r[1]) === bote); return i < 0 ? null : { fila: i + 2, zona: String(F[i][2]), items: invJson_(F[i][3], {}), extras: invJson_(F[i][4], []), act: bitaDia_(F[i][5], 16), por: String(F[i][6]) }; }
const invDe_ = (dueno, bote, nom) => { const v = invFila_(dueno, bote); return v ? { zona: v.zona, items: v.items, extras: v.extras, act: v.act, por: nom(v.por) } : null; };
/** d: { igual } = lo revisé y nada cambió; o solo lo que cambió: { zona, items: {clave: cantidad}, nombres: {clave: nombre}, extras: [{id, n, q} o {id, n, x: quitar}] }. Cada cambio queda en la bitácora. */
function appBitaInventario(token, ref, d) {
  return conSesion_(token, u => {
    d = d || {}; const rel = bitaRel_(), A = bitaAcceso_(u, ref, rel); if (!A) return BITA_IDO; if (A.rol === 'marina') return { ok: false, error: 'El inventario lo llevan el dueño y el capitán.' };
    if (!bitaCupo_(u, 'inv2', 100)) return { ok: false, error: 'Hiciste muchos cambios hoy. Sigue mañana.' };
    const yo = String(u.codigo), can = n => Math.max(0, Math.min(9999, Math.round(Number(n)) || 0)), txt = (s, m) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, m), cam = []; let menos = false;
    const err = viajeConLock_(() => {
      const v = invFila_(A.dueno, A.bote.id), I = v ? v.items : {}, nuevo = !v; let E = v ? v.extras : [], zona = v ? v.zona : '';
      if (!d.igual) {
        if (/^[PNCA]$/.test(d.zona || '')) zona = d.zona;
        const it = d.items || {}; Object.keys(it).slice(0, 80).forEach(k => { if (!/^[a-z]{2,12}$/.test(k)) return; const a = I[k] || 0, n = can(it[k]); if (a === n) return; if (n) I[k] = n; else delete I[k]; if (n < a) menos = true; cam.push(txt((d.nombres || {})[k] || k, 50) + ': ' + a + ' → ' + n); });
        (Array.isArray(d.extras) ? d.extras : []).slice(0, 200).forEach(x => { if (!x || !/^x[0-9a-f]{10}$/.test(x.id)) return; const y = E.find(e => e.id === x.id), n = can(x.q), nom = txt(y ? y.n : x.n, 50); if (x.x) { if (y) { E = E.filter(e => e !== y); if (y.q) menos = true; cam.push(nom + ': quitado'); } return; } if (!nom) return; if (!y) { E.push({ id: x.id, n: nom, q: n }); cam.push(nom + ': ' + n); } else if (y.q !== n) { if (n < y.q) menos = true; cam.push(nom + ': ' + y.q + ' → ' + n); y.q = n; } });
        if (E.length > 200) return 'El inventario puede tener hasta 200 cosas propias.';
      } else if (nuevo) return 'Este bote todavía no tiene inventario.';
      const fila = [A.dueno, A.bote.id, zona, "'" + JSON.stringify(I), "'" + JSON.stringify(E), "'" + hoy_(), yo], sh = invHoja_(); if (v) sh.getRange(v.fila, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
      if (cam.length) { const t = nuevo ? 'Primer inventario: ' + cam.length + (cam.length === 1 ? ' cosa' : ' cosas') : cam.join(' · '), h = hoy_(); hojaAlDia_('bitacora').appendRow(["'" + h, A.dueno, "'" + h.slice(0, 10), 'Inventario', puntoTexto_(t.length > 300 ? t.slice(0, 299) + '…' : t, 300), '', '', '', A.bote.id, bitaId_('R'), "'" + h.slice(11, 16), yo, A.rol, '', '', '', '']); }
      return '';
    });
    if (err) return { ok: false, error: err };
    if (menos && A.dueno !== yo) try { bitaAvisa_([A.dueno], 'Inventario de ' + A.bote.nombre, cam.join(' · ').slice(0, 150), A.bote.id); } catch (e) { console.error(e); }
    return bitaTodo_(u, ref);
  });
}

/* ---------- cotizaciones ----------
   pedida → enviada → aceptada → hecha (al anotar el arreglo). También: rechazada (el dueño), no (la marina no puede) y cancelada.
   El precio, el detalle y los archivos solo los ven el dueño y la marina que la mandó; otra marina ni sabe que existe. El capitán ve en qué va. Solo el dueño acepta. Aquí no se cobra nada. */
const COT_COLS = ['ID', 'Dueño', 'ID bote', 'Marina (ID)', 'Persona', 'Daño (ID)', 'Qué', 'Pidió', 'Estado', 'Precio (COP)', 'Qué incluye', 'Días', 'Archivos', 'Nota', 'Creada', 'Actualizada', 'Arreglo (ID)'];
const COT_ABIERTA = /^(pedida|enviada|aceptada)$/;
const cotHoja_ = () => hoja_('Cotizaciones', COT_COLS);
const cotDe_ = () => filasHoja_(cotHoja_(), COT_COLS.length).map((r, i) => ({ fila: i + 2, id: String(r[0]), dueno: String(r[1]), bote: String(r[2]), marina: String(r[3]), persona: String(r[4]), dano: String(r[5]), que: puntoLee_(r[6]), pidio: String(r[7]), e: String(r[8]), precio: Number(r[9]) || 0, incluye: puntoLee_(r[10]), dias: Number(r[11]) || 0, arch: invJson_(r[12], []), nota: puntoLee_(r[13]), creada: bitaDia_(r[14], 16), act: bitaDia_(r[15], 16), arreglo: String(r[16]) }));
/** Cambia solo lo que venga en o. Se llama con el lock tomado. */
function cotPon_(fila, o) {
  const sh = cotHoja_(), c = { e: 9, precio: 10, incluye: 11, dias: 12, arch: 13, nota: 14, arreglo: 17 }; Object.keys(o).forEach(k => sh.getRange(fila, c[k]).setValue(k === 'incluye' || k === 'nota' ? puntoTexto_(o[k], 500) : k === 'arch' ? "'" + JSON.stringify(o[k]) : o[k]));
  sh.getRange(fila, 16).setValue("'" + hoy_());
}
const cotCierra_ = (cual, e) => cotDe_().filter(cual).forEach(q => cotPon_(q.fila, { e: e }));
/** Lo que esta persona puede ver de una cotización, o null. */
function cotVer_(q, s, malo, marina, pidio) {
  if (q.e === 'hecha' || q.e === 'cancelada' || s.rol === 'marina' && q.marina !== s.ref) return null;
  if (q.dano && !malo.some(r => r.id === q.dano) && q.e !== 'aceptada') return null;
  if (!q.dano && !COT_ABIERTA.test(q.e) && q.act < Utilities.formatDate(new Date(Date.now() - 7 * 864e5), ZONA, 'yyyy-MM-dd HH:mm')) return null;
  const o = { id: q.id, dano: q.dano, que: q.que, e: q.e, marina: marina, mid: q.marina, por: pidio, f: q.act.slice(0, 10), h: q.act.slice(11, 16) };
  if (s.rol !== 'capitan') { o.precio = q.precio; o.incluye = q.incluye; o.dias = q.dias; o.nota = q.nota; o.arch = q.arch.map(a => ({ n: a.n, t: a.t, u: archVer_(a) })).filter(a => a.u); }
  return o;
}
/** d.que: 'pedir' {dano o detalle, marinas: [IDs]} (dueño o capitán) · 'mandar' {id o dano, precio, incluye, dias, arch} y 'no' {id, nota} (marina) · 'aceptar' {id, precio} y 'rechazar' {id, nota} (dueño) · 'cancelar' {id}. */
function appBitaCotizar(token, ref, d) {
  return conSesion_(token, u => {
    d = d || {}; const yo = String(u.codigo), rel = bitaRel_(), A = bitaAcceso_(u, ref, rel); if (!A) return BITA_IDO;
    const t = (k, m) => String(d[k] || '').trim().slice(0, m), M = rel.filter(x => x.estado === 'aceptado' && x.dueno === A.dueno && x.bote === A.bote.id && x.rol === 'marina'), b = A.bote.nombre, avisos = [], di = (cod, tit, txt, r) => { if (cod !== yo) avisos.push([cod, tit, txt, r]); };
    const corta = s => s.length > 90 ? s.slice(0, 89) + '…' : s, malo = id => filasDe_('bitacora').find(r => id && String(r[9]) === String(id) && String(r[1]) === A.dueno && String(r[8]) === A.bote.id && r[3] === 'Daño' && !String(r[16]));
    if (!bitaCupo_(u, 'cot', 80)) return { ok: false, error: 'Hiciste muchos cambios hoy. Sigue mañana.' };
    const nueva = (m, dano, que, e) => { const id = bitaId_('Q'); cotHoja_().appendRow([id, A.dueno, A.bote.id, m.id, m.persona, dano, puntoTexto_(que, 300), yo, e, '', '', '', '', '', "'" + hoy_(), "'" + hoy_(), '']); return cotDe_().find(q => q.id === id); };
    const err = viajeConLock_(() => {
      const L = cotDe_().filter(q => q.dueno === A.dueno && q.bote === A.bote.id), q = L.find(x => x.id === String(d.id || '')), ya = 'Esa cotización ya cambió. Mírala otra vez.';
      if (d.que === 'pedir') {
        if (A.rol === 'marina') return 'La cotización la piden el dueño o el capitán.'; const r = d.dano ? malo(d.dano) : null; if (d.dano && !r) return 'Eso ya se arregló.';
        const que = r ? puntoLee_(r[4]) : t('detalle', 300); if (!que) return 'Escribe qué quieres cotizar.';
        const a = M.filter(x => (Array.isArray(d.marinas) ? d.marinas : []).indexOf(x.id) >= 0); if (!a.length) return 'Escoge a qué marina.';
        a.forEach(m => { const v = r && L.find(x => x.dano === String(d.dano) && x.marina === m.id && x.e !== 'cancelada' && x.e !== 'hecha'); if (v && COT_ABIERTA.test(v.e)) return; if (!r && L.some(x => !x.dano && x.marina === m.id && x.que === que && x.e === 'pedida')) return; if (v) cotPon_(v.fila, { e: 'pedida', nota: '' }); else nueva(m, r ? String(d.dano) : '', que, 'pedida'); di(m.persona, 'Te piden una cotización', b + ': ' + corta(que), m.id); });
        return '';
      }
      if (d.que === 'mandar') {
        const m = A.rol === 'marina' && M.find(x => x.id === A.ref); if (!m) return 'La cotización la manda la marina.';
        const precio = Math.round(Number(d.precio)); if (!(precio > 0 && precio <= 1e11)) return 'Escribe el precio.'; if (!t('incluye', 500)) return 'Escribe qué incluye.';
        let x = q; if (x && x.marina !== m.id) return ya; if (!x) { const r = malo(d.dano), que = r ? puntoLee_(r[4]) : t('detalle', 300), ab = L.filter(y => !y.dano && y.marina === m.id && y.e === 'enviada'); if (d.dano && !r) return 'Eso ya se arregló.'; if (!que) return 'Escribe qué vas a cotizar.';
          x = r ? L.find(y => y.dano === String(d.dano) && y.marina === m.id && y.e !== 'cancelada' && y.e !== 'hecha') : ab.find(y => y.que === que); if (!x && !r && ab.length >= 10) return 'Ya tienes 10 cotizaciones esperando respuesta en este bote.'; if (!x) x = nueva(m, r ? String(d.dano) : '', que, 'pedida'); }
        if (!/^(pedida|enviada|rechazada|no)$/.test(x.e)) return ya;
        const car = archCarpeta_(A.dueno, A.bote.id), arch = (Array.isArray(d.arch) ? d.arch : []).filter(a => a && archClaveOk_(a.k, car)).slice(0, 3).map(a => ({ k: String(a.k), n: String(a.n || 'Archivo').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim().slice(0, 60) || 'Archivo', t: String(a.t || '').slice(0, 80) })), dias = Math.round(Number(d.dias));
        cotPon_(x.fila, { e: 'enviada', precio: precio, incluye: t('incluye', 500), dias: dias > 0 && dias < 1000 ? dias : '', arch: arch.length ? arch : d.conserva ? x.arch : [], nota: '' });
        di(A.dueno, m.nombre + ' te mandó una cotización', b + ': ' + corta(x.que) + '. Toca para verla.', A.bote.id); return '';
      }
      if (!q) return ya; const m = rel.find(x => x.id === q.marina) || {}, mia = A.rol === 'marina' && q.marina === A.ref;
      if (d.que === 'no') { if (!mia || q.e !== 'pedida') return ya; cotPon_(q.fila, { e: 'no', nota: t('nota', 200) }); [A.dueno].concat(q.pidio !== A.dueno && rel.some(x => x.persona === q.pidio && x.estado === 'aceptado' && x.dueno === A.dueno && x.bote === A.bote.id) ? [q.pidio] : []).forEach(c => di(c, m.nombre + ' no puede hacerlo', b + ': ' + corta(q.que), c === A.dueno ? A.bote.id : (rel.find(x => x.persona === c && x.estado === 'aceptado' && x.dueno === A.dueno && x.bote === A.bote.id) || {}).id)); return ''; }
      if (d.que === 'aceptar' || d.que === 'rechazar') {
        if (A.rol !== 'dueno') return 'Solo el dueño del bote decide.'; if (q.e !== 'enviada') return ya;
        if (d.que === 'rechazar') { cotPon_(q.fila, { e: 'rechazada', nota: t('nota', 200) }); di(q.persona, 'No aceptaron la cotización', b + ': ' + corta(q.que), q.marina); return ''; }
        if (Number(d.precio) !== q.precio) return 'La marina cambió el precio. Míralo otra vez antes de aceptar.';
        cotPon_(q.fila, { e: 'aceptada' }); di(q.persona, 'Aceptaron tu cotización', b + ': ' + corta(q.que), q.marina);
        rel.filter(x => x.rol === 'capitan' && x.estado === 'aceptado' && x.dueno === A.dueno && x.bote === A.bote.id).slice(0, 4).forEach(x => di(x.persona, m.nombre + ' va a arreglar ' + b, corta(q.que), x.id));
        if (q.dano) L.filter(x => x.dano === q.dano && x.id !== q.id && /^(pedida|enviada)$/.test(x.e)).forEach(x => { cotPon_(x.fila, { e: 'rechazada', nota: 'Escogieron otra cotización.' }); di(x.persona, 'Escogieron otra cotización', b + ': ' + corta(x.que), x.marina); });
        return '';
      }
      if (d.que === 'cancelar') {
        if (!COT_ABIERTA.test(q.e) || A.rol === 'capitan' && q.e !== 'pedida' || A.rol === 'marina' && !(mia && q.e === 'enviada')) return ya;
        cotPon_(q.fila, { e: 'cancelada' }); if (A.rol === 'marina') di(A.dueno, m.nombre + ' retiró su cotización', b + ': ' + corta(q.que), A.bote.id); else di(q.persona, 'Cancelaron la cotización', b + ': ' + corta(q.que), q.marina); return '';
      }
      return 'No entendimos.';
    });
    if (err) return Object.assign({ cambio: true }, bitaTodo_(u, ref), { ok: false, error: err });
    avisos.slice(0, 10).forEach(a => bitaAvisa_([a[0]], a[1], a[2], a[3]));
    return bitaTodo_(u, ref);
  });
}

/* ---------- horas de los motores y próximo mantenimiento ---------- */
const MOT_MAX = 4, MOT_CERCA = 15;   // se avisa cuando faltan 15 horas
const motNum_ = v => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return n > 0 && n <= 200000 ? Math.round(n * 10) / 10 : 0; };
const motNombre_ = (i, n) => n < 2 ? 'Motor' : (n === 2 ? ['Babor', 'Estribor'] : n === 3 ? ['Babor', 'Centro', 'Estribor'] : [1, 2, 3, 4].map(x => 'Motor ' + x))[i];
const motFila_ = (dueno, bote) => botesFilas_(dueno).find(y => !y.r[16] && boteId_(y.r) === bote);
/** El aviso, solo cuando un motor pasa a estar cerca o a cumplir las horas; no se repite cada vez que anotan. */
function motToca_(antes, m) {
  const nivel = x => !x || x.p == null ? 0 : x.p - x.h <= 0 ? 2 : x.p - x.h <= MOT_CERCA ? 1 : 0;
  return m.map((x, i) => nivel(x) > nivel(antes[i]) ? (m.length > 1 ? motNombre_(i, m.length) + ': ' : '') + (nivel(x) === 2 ? 'ya le toca el mantenimiento' : 'faltan ' + Math.round((x.p - x.h) * 10) / 10 + ' horas para el mantenimiento') : '').filter(Boolean).join(' · ');
}
function motAvisa_(u, A, rel, txt) {
  const yo = String(u.codigo), tit = 'Mantenimiento de ' + A.bote.nombre, t = txt.charAt(0).toUpperCase() + txt.slice(1) + '.'; if (A.dueno !== yo) bitaAvisa_([A.dueno], tit, t, A.bote.id);
  rel.filter(x => x.estado === 'aceptado' && x.dueno === A.dueno && x.bote === A.bote.id && x.rol === 'capitan' && x.persona !== yo).slice(0, 4).forEach(x => bitaAvisa_([x.persona], tit, t, x.id));
}
/** d: { m: [{ h: horas hoy, p: próximo mantenimiento a las }], cada: horas entre mantenimientos }. Dueño o capitán. Lo que cambia queda en la bitácora. */
function appBitaMotores(token, ref, d) {
  return conSesion_(token, u => {
    d = d || {}; const yo = String(u.codigo), rel = bitaRel_(), A = bitaAcceso_(u, ref, rel); if (!A) return BITA_IDO; if (A.rol === 'marina') return { ok: false, error: 'Esto lo llevan el dueño y el capitán.' };
    const m = (Array.isArray(d.m) ? d.m : []).slice(0, MOT_MAX).map(x => ({ h: motNum_((x || {}).h), p: motNum_((x || {}).p) || null })), n = m.length; if (!n || m.some(x => !x.h)) return { ok: false, error: 'Escribe las horas de cada motor.' };
    if (!bitaCupo_(u, 'mot', 60)) return { ok: false, error: 'Hiciste muchos cambios hoy. Sigue mañana.' };
    let toca = '';
    const err = viajeConLock_(() => {
      const x = motFila_(A.dueno, A.bote.id); if (!x) return 'Ese bote ya no está.'; const antes = boteMot_(x.r), cada = motNum_(d.cada) || Number(x.r[6]) || 100;
      const cam = m.map((y, i) => { const a = antes[i] || {}, c = []; if (a.h !== y.h) c.push((a.h ? a.h + ' → ' : '') + y.h + ' horas'); if ((a.p || null) !== y.p) c.push(y.p ? 'próximo mantenimiento a las ' + y.p : 'sin próximo mantenimiento'); return c.length ? (n > 1 ? motNombre_(i, n) + ': ' : '') + c.join(', ') : ''; }).filter(Boolean);
      if (antes.length > n) cam.push('Ahora ' + (n === 1 ? '1 motor' : n + ' motores'));
      boteMotGuarda_(x.fila, x.r, m, cada); toca = motToca_(antes, m); if (!cam.length) return '';
      const h = hoy_(); hojaAlDia_('bitacora').appendRow(["'" + h, A.dueno, "'" + h.slice(0, 10), 'Motores', puntoTexto_(cam.join(' · '), 300), '', '', '', A.bote.id, bitaId_('R'), "'" + h.slice(11, 16), yo, A.rol, '', '', '', '', '']); return '';
    });
    if (err) return { ok: false, error: err }; if (toca) motAvisa_(u, A, rel, toca);
    return bitaTodo_(u, ref);
  });
}

/* ---------- dónde está el bote ----------
   La marina no la ve hasta que el dueño o el capitán lo permitan (columna "Ubicación": 'si', 'pide' o vacía), y lo pueden quitar cuando quieran.
   La posición sale del celular del dueño o del capitán que dijo que va a bordo, con la app abierta. Solo se guarda la última, en la memoria temporal: nunca en la hoja.
   Se borra al anotar que volvió, al quitar el permiso, al dejar de compartir o a las 6 horas. */
const UBI_SEG = 21600;
const ubiK_ = (dueno, bote) => 'ubi_' + dueno + '_' + bote;
const ubiBorrar_ = (dueno, bote) => CacheService.getScriptCache().remove(ubiK_(dueno, bote));
function ubiVer_(s, rel, nomDe) {
  if (s.rol === 'marina' && !(rel && rel.ubi === 'si')) return { e: rel && rel.ubi === 'pide' ? 'pide' : '' };
  if (s.rol !== 'marina' && !s.con.some(x => x.rol === 'marina' && x.ubi === 'si')) return { e: '' };
  const o = { e: 'si' }, c = CacheService.getScriptCache().get(ubiK_(s.dueno, s.b.id)), p = c && JSON.parse(c), d = bitaEstado_(s.l);
  if (p && d && d.e === 'fuera' && Date.now() - p.t < UBI_SEG * 1000) o.p = { lat: p.lat, lon: p.lon, hace: Math.max(0, Math.round((Date.now() - p.t) / 1000)), por: nomDe(p.por) };
  return o;
}
/** d.que: 'si' o 'no' (d.id = la marina; dueño o capitán) · 'pedir' (la marina) · 'punto' {lat, lon, hace en segundos} y 'parar' (quien va a bordo). */
function appBitaUbicar(token, ref, d) {
  return conSesion_(token, u => {
    d = d || {}; const yo = String(u.codigo), rel = bitaRel_(), A = bitaAcceso_(u, ref, rel); if (!A) return BITA_IDO;
    const G = rel.filter(x => x.estado === 'aceptado' && x.dueno === A.dueno && x.bote === A.bote.id), M = G.filter(x => x.rol === 'marina'), b = A.bote.nombre, k = ubiK_(A.dueno, A.bote.id), cache = CacheService.getScriptCache();
    const pon = (x, v) => viajeConLock_(() => { const y = bitaRel_().find(z => z.id === x.id && z.estado === 'aceptado'); if (y) bitaHoja_().getRange(y.fila, 11).setValue(v); return !!y; });
    const jefes = (tit, txt) => { if (A.dueno !== yo) bitaAvisa_([A.dueno], tit, txt, A.bote.id); G.filter(x => x.rol === 'capitan' && x.persona !== yo).slice(0, 4).forEach(x => bitaAvisa_([x.persona], tit, txt, x.id)); };
    if (d.que === 'pedir') {
      const m = A.rol === 'marina' && G.find(x => x.id === A.ref); if (!m) return { ok: false, error: 'Solo la marina puede pedirla.' };
      if (!bitaCupo_(u, 'ubi_' + m.id, 3)) return { ok: false, error: 'Ya la pediste varias veces hoy. Llama al dueño o al capitán.' };
      if (m.ubi !== 'si') pon(m, 'pide');
      jefes(m.nombre + ' pregunta dónde está ' + b, m.ubi === 'si' ? 'Si vas a bordo, abre la app y toca Compartir mi ubicación.' : 'Toca para permitirlo o decir que no.');
      return bitaTodo_(u, ref);
    }
    if (A.rol === 'marina') return { ok: false, error: 'Esto lo deciden el dueño y el capitán.' };
    if (d.que === 'si' || d.que === 'no') {
      const m = M.find(x => x.id === String(d.id)); if (!m) return { ok: false, error: 'Esa marina ya no está en este bote.' };
      if (m.ubi !== (d.que === 'si' ? 'si' : '') && pon(m, d.que === 'si' ? 'si' : '')) {
        if (d.que === 'no' && !M.some(x => x !== m && x.ubi === 'si')) ubiBorrar_(A.dueno, A.bote.id);
        if (d.que === 'si' && bitaCupo_(u, 'ubisi', 10)) { bitaAvisa_([m.persona], 'Ya puedes ver dónde está ' + b, 'Mientras esté afuera y quien va a bordo comparta su ubicación.', m.id); jefes(m.nombre + ' puede ver dónde está ' + b, 'Lo permitió ' + nombreCompleto_(u) + '. Lo puedes quitar cuando quieras.'); }
      }
      return bitaTodo_(u, ref);
    }
    if (d.que === 'parar') { const c = cache.get(k); if (c && JSON.parse(c).por === yo) cache.remove(k); return bitaTodo_(u, ref); }
    if (d.que === 'punto') {
      const lat = viajeNum_(d.lat, 90), lon = viajeNum_(d.lon, 180), e = bitaEstado_(bitaDe_(A.dueno, A.bote.id, filasDe_('bitacora').map((r, i) => ({ fila: i + 2, r: r })), ''));
      if (lat == null || lon == null) return { ok: false, error: 'No pudimos leer tu ubicación.' };
      if (!e || e.e !== 'fuera' || !M.some(x => x.ubi === 'si')) return { ok: true, activo: false };
      const t = Date.now() - Math.min(viajeNum_(d.hace, 86400) || 0, 86400) * 1000, c = cache.get(k); if (!c || JSON.parse(c).t < t) cache.put(k, JSON.stringify({ lat: lat, lon: lon, t: t, por: yo }), UBI_SEG);
      return { ok: true, activo: true };
    }
    return { ok: false, error: 'No entendimos.' };
  });
}

/* ---------- avisos ---------- */
/* Van con el nombre "Bitácora": Push.gs nunca deja que tapen un SOS que el celular no ha recibido. */
const bitaAvisa_ = (codigos, titulo, texto, ref) => codigos.forEach(c => { try { enviarAviso_({ codigo: c, nombre: 'Bitácora' }, puntoTexto_(titulo, 60).slice(1), texto, '/app/#/bitacora' + (ref ? '/' + ref : ''), false, c); } catch (e) { console.error(e); } });
function bitaAvisar_(u, A, tipo, detalle, cuando, rel, titulo) {
  const quien = { Zarpe: ['dueno'], Regreso: ['dueno'], Compra: ['dueno'], Lavada: ['dueno', 'capitan'], Arreglo: ['dueno', 'capitan'], 'Daño': ['dueno', 'capitan', 'marina'], Pedido: ['marina', 'capitan'] }[tipo]; if (!quien) return;   // tanquear no avisa
  if (cuando.slice(0, 10) !== hoy_().slice(0, 10)) return;   // lo que se anota de otro día tampoco
  const b = A.bote.nombre, yo = String(u.codigo), G = rel.filter(x => x.estado === 'aceptado' && x.dueno === A.dueno && x.bote === A.bote.id), hayMarina = G.some(x => x.rol === 'marina'), mia = G.find(x => x.persona === yo), por = mia && mia.rol === 'marina' ? mia.nombre : nombreCompleto_(u);
  const tit = titulo || { Zarpe: b + ' zarpó', Regreso: b + ' arribó', Lavada: b + ' quedó lavado', Arreglo: 'Arreglo en ' + b, Compra: 'Compra para ' + b, 'Daño': 'Daño en ' + b, Pedido: por + ' pide' }[tipo], txt = tipo === 'Pedido' ? b + ': ' + detalle : (detalle ? detalle + ' · ' : '') + 'Anotó ' + por;
  if (quien.indexOf('dueno') >= 0 && A.dueno !== yo) bitaAvisa_([A.dueno], tit, txt, A.bote.id);
  G.filter(x => x.persona !== yo && quien.indexOf(x.rol) >= 0 && !(tipo === 'Pedido' && x.rol === 'capitan' && (hayMarina && A.rol !== 'marina'))).slice(0, 4).forEach(x => bitaAvisa_([x.persona], tit, txt, x.id));
}

/* ---------- archivos (Cloudflare R2) ---------- */
const ARCH_MAX = 6;   // por registro, aparte de las fotos del bote
const FOTO_VISTAS = ['fr', 'at', 'ba', 'es', 'ad', 'ct'];   // de frente, de atrás, babor, estribor, cubierta de adelante y cubierta de atrás (app/fotos.js)
const archP_ = k => String(PropertiesService.getScriptProperties().getProperty(k) || '').trim();
const archListo_ = () => !!(archP_('ARCH_URL') && archP_('ARCH_SECRETO'));
const archCarpeta_ = (dueno, bote) => crewPid_('bote|' + dueno + '|' + bote).slice(3);
const archClaveOk_ = (k, carpeta) => { const p = String(k || '').split('/'); return p.length === 2 && p[0] === carpeta && /^[0-9a-f]{32}$/.test(p[1]); };
const archFirma_ = (o, s) => { const c = Utilities.base64EncodeWebSafe(JSON.stringify(o), Utilities.Charset.UTF_8).replace(/=+$/, ''); return c + '.' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(c, s || archP_('ARCH_SECRETO'))).replace(/=+$/, ''); };
/** Enlace que abre un archivo durante 6 horas. Solo lo recibe quien puede verlo. */
const archVer_ = a => archListo_() ? archP_('ARCH_URL') + '/v?x=' + archFirma_({ k: 've', a: a.k, n: a.n, exp: Date.now() + 216e5 }) : '';
/** Permiso para subir hasta 6 archivos a ese bote en los próximos 30 minutos. */
function appBitaPase(token, ref) {
  return conSesion_(token, u => {
    const A = bitaAcceso_(u, ref); if (!A) return BITA_IDO; if (!archListo_()) return { ok: false, error: 'Por ahora no se pueden subir archivos.' };
    if (!bitaCupo_(u, 'arch', 150)) return { ok: false, error: 'Subiste muchos archivos hoy. Sigue mañana.' };
    const c = archCarpeta_(A.dueno, A.bote.id), l = []; for (let i = 0; i < ARCH_MAX; i++) l.push(c + '/' + Utilities.getUuid().replace(/-/g, ''));
    return { ok: true, url: archP_('ARCH_URL'), claves: l, pase: archFirma_({ k: 'sube', l: l, exp: Date.now() + 18e5 }) };
  });
}
/** Ejecutar UNA vez desde el editor, con ARCH_URL ya puesta: crea la clave y la registra en el Worker. */
function prepararArchivos() { soloEditor_();
  const p = PropertiesService.getScriptProperties(); if (!archP_('ARCH_URL')) throw new Error('Falta ARCH_URL.'); if (archP_('ARCH_SECRETO')) throw new Error('Ya está preparado.');
  const s = [1, 2, 3, 4].map(() => Utilities.getUuid().replace(/-/g, '')).join(''), r = JSON.parse(UrlFetchApp.fetch(archP_('ARCH_URL') + '/clave', { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: s }).getContentText());
  if (!r.ok) throw new Error(r.error); p.setProperty('ARCH_SECRETO', s); console.log('Listo: los dos servidores se reconocen.');
}

/* ---------- eliminar una cuenta ---------- */
/** Ejecutar ANTES de borrar sus filas de "Botes". Se van sus botes con su bitácora y sus archivos; en botes ajenos queda lo anotado, sin su nombre. */
function bitaBorrarCuenta_(codigo) {
  codigo = String(codigo); const mios = botesFilas_(codigo).map(x => boteId_(x.r));
  if (archListo_()) mios.forEach(b => { const r = UrlFetchApp.fetch(archP_('ARCH_URL') + '/borrar', { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: archFirma_({ k: 'borrar', c: archCarpeta_(codigo, b), exp: Date.now() + 120000 }) }); if (r.getResponseCode() !== 200) throw new Error('No se pudieron borrar los archivos. Intenta de nuevo.'); });
  viajeConLock_(() => {
    const sb = H('bitacora'), F = filasDe_('bitacora'); for (let i = F.length - 1; i >= 0; i--) { if (String(F[i][1]) === codigo) sb.deleteRow(i + 2); else if (String(F[i][11]) === codigo) sb.getRange(i + 2, 12).setValue('Cuenta eliminada'); }
    const FI = filasHoja_(invHoja_(), INV_COLS.length); for (let i = FI.length - 1; i >= 0; i--) { if (String(FI[i][0]) === codigo) invHoja_().deleteRow(i + 2); else if (String(FI[i][6]) === codigo) invHoja_().getRange(i + 2, 7).setValue('Cuenta eliminada'); }
    const QS = cotDe_(), sq = cotHoja_(); for (let i = QS.length - 1; i >= 0; i--) { if (QS[i].dueno === codigo) sq.deleteRow(QS[i].fila); else { if (QS[i].persona === codigo) sq.getRange(QS[i].fila, 5).setValue('Cuenta eliminada'); if (QS[i].pidio === codigo) sq.getRange(QS[i].fila, 8).setValue('Cuenta eliminada'); } }
    const R = bitaRel_(), sr = bitaHoja_(); for (let i = R.length - 1; i >= 0; i--) if (R[i].dueno === codigo || R[i].persona === codigo) sr.deleteRow(R[i].fila);
  });
}
/** Para hacerlo desde el editor: escribir el código en la propiedad BITA_BORRAR y ejecutar esta función. */
function borrarBitacoraDePropiedad() { soloEditor_(); const p = PropertiesService.getScriptProperties(), c = archP_('BITA_BORRAR'); if (!/^WA-/.test(c)) throw new Error('Escribe el código en la propiedad BITA_BORRAR.'); bitaBorrarCuenta_(c); p.deleteProperty('BITA_BORRAR'); }
