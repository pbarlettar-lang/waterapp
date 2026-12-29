/**
 * Cada proveedor edita su propio perfil del Directorio (y los administradores, el de cualquiera).
 *
 * De quién es un perfil: de quien envió la solicitud aprobada (código WA- o correo de la pestaña Postulaciones).
 * No se puede cambiar desde aquí: el nombre (sale en el certificado; solo administradores), el sello, si está activo,
 * ni los datos de la licencia de un capitán, que ya fueron revisados.
 * El cambio se publica de una vez. Lo anterior queda en la pestaña "Perfiles cambios" para poder devolverlo,
 * y le llega un correo al administrador.
 */
const PERFIL_CAMBIOS_COLS = ['Fecha', 'Código', 'Correo', 'ID proveedor', 'Perfil', 'Campo', 'Antes', 'Después'];
const PERFIL_CAP_ = 'Disponible en|Base|Zona|Experiencia|Licencia|N° licencia|Embarcaciones|Eslora máx\\.|Idiomas|Certificaciones|Tarifa|Disponibilidad';
const perfilEsCap_ = desc => /^(Licencia|Disponible en):/m.test(String(desc || ''));   // igual que esCapitan en la app

/** extrasProveedores_: a quién pertenece cada perfil, { 'PV-…': { codigo, correo } }. */
function perfilDuenos_() {
  const o = {};
  filasPost_().map(postObj_).forEach(p => { if (p.idProv && /aprob/i.test(p.estado)) o[String(p.idProv)] = { codigo: String(p.codigo || ''), correo: norm_(p.correo) }; });
  return o;
}
const perfilEsDe_ = (d, u) => !!(d && u && ((d.codigo && d.codigo === u.codigo) || (d.correo && d.correo === norm_(u.correo))));

/** Fila, valores y permiso; o { error }. */
function perfilAbrir_(u, id) {
  const adm = esAdmin_(u);
  if (!adm && !perfilEsDe_(perfilDuenos_()[String(id)], u)) return { error: 'Solo quien inscribió este perfil puede editarlo.' };
  const p = filaProveedor_(id);
  if (!p || !si_(p.r[12])) return { error: 'No encontramos ese perfil publicado.' };
  const sh = H('proveedores'), cols = T.proveedores.length, x = sh.getRange(p.fila, cols + 1, 1, 3).getValues()[0], cap = perfilEsCap_(p.r[3]);
  const v = { nombre: String(p.r[2]), desc: String(p.r[3] || ''), ciudad: String(p.r[4] || '').trim(), celular: String(p.r[5] || ''), servicios: String(p.r[8] || ''),
    logo: String(p.r[9] || ''), web: String(x[0] || ''), redes: String(x[1] || ''), correo: String(x[2] || '') };
  return { adm: adm, fila: p.fila, sh: sh, cap: cap, tipo: String(p.r[1] || ''), v: v };
}

/** Datos para llenar el formulario (también lo que el Directorio esconde cuando un capitán está ocupado). */
function appPerfilProv(token, id) {
  return conSesion_(token, u => {
    const a = perfilAbrir_(u, id);
    return a.error ? { ok: false, error: a.error } : { ok: true, capitan: a.cap, admin: a.adm, perfil: a.v };
  });
}

/** Descripción del capitán: conserva los datos revisados y cambia solo zona, tarifa y su historia. */
function perfilDescCap_(antes, d) {
  const es = new RegExp('^(' + PERFIL_CAP_ + '):'), L = String(antes).split('\n'), una = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  let fijas = L.filter(l => es.test(l));
  const poner = (k, valor) => {
    const i = fijas.findIndex(l => l.indexOf(k + ':') === 0), linea = valor ? k + ': ' + valor : '';
    if (i >= 0) { if (linea) fijas[i] = linea; else fijas.splice(i, 1); } else if (linea) fijas.push(linea);
  };
  if (d.zona != null) poner('Zona', una(d.zona, 120));
  if (d.tarifa != null) poner('Tarifa', una(d.tarifa, 60));
  const bio = d.desc != null ? String(d.desc).replace(/[\r\u2028\u2029]/g, '\n').replace(new RegExp('^\\s*(' + PERFIL_CAP_ + ')\\s*:', 'gim'), '$1').trim().slice(0, 400) : L.filter(l => !es.test(l)).join('\n').trim();
  return fijas.concat(bio || []).join('\n');
}

/** Guarda solo lo que cambió. d: { nombre (admin), desc, zona, tarifa, ciudad, celular, correo, web, redes, servicios: [], logo }. */
function appPerfilProvGuardar(token, id, d) {
  return conSesion_(token, u => {
    d = d || {};
    const no = error => ({ ok: false, error: error });
    const lock = LockService.getScriptLock(); lock.waitLock(15000);
    try {
      const a = perfilAbrir_(u, id);
      if (a.error) return no(a.error);
      const cache = CacheService.getScriptCache(), k = 'perfprov_' + u.codigo, usados = +(cache.get(k) || 0);
      if (!a.adm && usados >= 20) return no('Ya hiciste varios cambios hoy. Intenta más tarde.');
      const txt = (s, n) => limpio_(String(s).replace(/\s+/g, ' ').trim(), n), n = {};
      if (d.nombre != null && a.adm) { n.nombre = txt(d.nombre, 80); if (!n.nombre) return no('Escribe el nombre.'); }
      if (a.cap) { if (d.desc != null || d.zona != null || d.tarifa != null) n.desc = perfilDescCap_(a.v.desc, d); }
      else if (d.desc != null) n.desc = limpio_(String(d.desc).replace(/[\r\u2028\u2029]/g, '\n').replace(/^\s*(Licencia|Disponible en)\s*:/gim, '$1').trim(), 800);   // esas líneas son solo de capitanes verificados
      if (d.ciudad != null) { n.ciudad = txt(d.ciudad, 60); if (!n.ciudad) return no('Escribe la ciudad.'); }
      if (d.celular != null) { const c = String(d.celular).trim(), num = c.replace(/\D/g, ''); if (num.length < 7 || num.length > 15) return no('Revisa el número de WhatsApp.'); n.celular = (c[0] === '+' ? '+' : '') + num; }
      if (d.correo != null) { n.correo = String(d.correo).trim().slice(0, 120); if (!/^[^\s@<>"=+\-][^\s@<>"]*@[^\s@<>"]+\.[^\s@<>"]+$/.test(n.correo)) return no('Revisa el correo.'); }
      if (d.web != null) { n.web = urlOk_(d.web); if (String(d.web).trim() && !n.web) return no('Revisa la página web.'); }
      if (d.redes != null) { n.redes = String(d.redes).replace(/\s+/g, ' ').trim().slice(0, 200); if (!redesUrls_(n.redes).length) return no('Escribe tu Instagram u otra red social.'); }
      if (d.servicios != null) {
        const l = [].concat(d.servicios).map(s => String(s).replace(/\s+/g, ' ').trim().slice(0, 120)).filter(String);
        if (a.cap && !l.some(s => /capit/i.test(s))) l.unshift('Capitán o patrón');
        if (!l.length) return no('Marca al menos un servicio.');
        n.servicios = l.filter((s, i) => l.indexOf(s) === i).join(', ').slice(0, 900);
        n.tipo = !a.cap && n.servicios.indexOf(a.tipo) < 0 ? l[0] : a.tipo;
      }
      if (d.logo) { if (!LOGO_OK_(d.logo)) return no('No pudimos leer esa imagen. Prueba con otra.'); n.logo = d.logo; }

      const cols = T.proveedores.length, COL = { tipo: 2, nombre: 3, desc: 4, ciudad: 5, celular: 6, servicios: 9, logo: 10, web: cols + 1, redes: cols + 2, correo: cols + 3 };
      const antes = Object.assign({ tipo: a.tipo }, a.v), sin = s => String(s).replace(/^'/, '');
      const igual = c => c === 'celular' ? antes[c].replace(/[^\d+]/g, '') === n[c] : sin(n[c]) === String(antes[c]);
      const cambios = Object.keys(n).filter(c => !igual(c));
      if (!cambios.length) return { ok: true, cambios: 0 };
      const hist = hoja_('Perfiles cambios', PERFIL_CAMBIOS_COLS), t = s => "'" + sin(s);   // siempre como texto: nunca una fórmula
      hist.getRange(hist.getLastRow() + 1, 1, cambios.length, PERFIL_CAMBIOS_COLS.length)
        .setValues(cambios.map(c => [hoy_(), u.codigo, u.correo, String(id), t(antes.nombre), c, t(antes[c]), t(n[c])]));
      cambios.forEach(c => a.sh.getRange(a.fila, COL[c]).setValue(n[c] === '' ? '' : t(n[c])));
      cache.put(k, String(usados + 1), 21600);
      cache.remove('prov_extras');
      if (!a.adm) avisar_('Perfil editado: ' + antes.nombre, u.nombre + ' (' + u.correo + ') cambió su perfil en el Directorio. Ya está publicado.\n\n' +
        cambios.filter(c => c !== 'tipo').map(c => c === 'logo' ? 'Foto o logo: nuevo' : c + '\n  Antes: ' + (antes[c] || '-') + '\n  Ahora: ' + (sin(n[c]) || '-')).join('\n\n') +
        '\n\nVerlo: https://www.waterpro.com.co/app/#/p/' + id + '\nLo anterior queda en la pestaña "Perfiles cambios".');
      return { ok: true, cambios: cambios.length };
    } finally { lock.releaseLock(); }
  });
}
