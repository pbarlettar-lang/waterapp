/**
 * Water App – Videos cortos en Crew (hasta 30 segundos), guardados en Mux.
 *
 * Propiedades del script:
 *   MUX_TOKEN_ID y MUX_TOKEN_SECRET  la llave de Mux (permiso "Mux Video", leer y escribir).
 *   CREW_VIDEOS      "Admin" = solo los administradores los suben y los ven (prueba); "Sí" = todos; vacío = apagado.
 *   CREW_VIDEOS_MAX  cuántos videos puede haber guardados a la vez (10 si está vacío: es el tope del plan gratis).
 *
 * Camino de un video: el celular lo sube directo a Mux, queda "En revisión", la IA mira varias imágenes y lee lo que se dice, y
 * SIEMPRE lo aprueba un administrador. El código para verlo solo se entrega a su autor y a los administradores hasta que se publica.
 * Al borrarlo o quitarlo también se borra de Mux.
 *
 * API (lista "permitidas" de WhatsApp.gs): appCrewVideoSubir, appCrewVideoListo.
 */
const CREWVI_COLS = ['ID', 'Fecha', 'Código', 'Subida en Mux', 'Video en Mux', 'Original por borrar', 'Código para verlo', 'Empieza (segundos)', 'Dura (segundos)', 'Estado', 'Revisión automática', 'Milisegundos', 'Datos'];
const CREWVI_SEG = 30, CREWVI_DIA = 2, CREWVI_HORA = 36e5;
const crewViProp_ = k => String(PropertiesService.getScriptProperties().getProperty(k) || '').trim();
const crewViH_ = () => hoja_('Crew videos', CREWVI_COLS);
const crewViFila_ = (r, i) => ({ n: i + 2, id: String(r[0]), cod: String(r[2]), sub: String(r[3]), as: String(r[4]), orig: String(r[5]), ver: String(r[6]), ini: Number(r[7]) || 0, dur: Number(r[8]) || 0, est: String(r[9]), ia: String(r[10]), f: Number(r[11]), d: String(r[12]) });
const crewViTodos_ = () => crewF_(crewViH_()).map(crewViFila_);
const crewViDe_ = id => crewViTodos_().find(v => v.id === String(id));
const crewViPon_ = (v, k, x) => { const c = { as: 5, orig: 6, ver: 7, dur: 9, est: 10, ia: 11, d: 13 }[k]; v[k] = x; crewViH_().getRange(v.n, c).setValue(x); };

/** ¿Esta persona puede subir y ver videos? */
function crewVideoPara_(u) { const m = crewViProp_('CREW_VIDEOS'); return !!crewViProp_('MUX_TOKEN_ID') && (/^admin/i.test(m) ? esAdmin_(u) : si_(m)); }

function crewViMux_(metodo, ruta, cuerpo) {
  const o = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Basic ' + Utilities.base64Encode(crewViProp_('MUX_TOKEN_ID') + ':' + crewViProp_('MUX_TOKEN_SECRET')) } };
  if (cuerpo) { o.contentType = 'application/json'; o.payload = JSON.stringify(cuerpo); }
  const r = UrlFetchApp.fetch('https://api.mux.com/video/v1/' + ruta, o), c = r.getResponseCode();
  if (c === 404) return null;
  if (c >= 300) throw new Error('Mux ' + c + ': ' + r.getContentText().slice(0, 200));
  const t = r.getContentText(); return t ? JSON.parse(t).data : {};
}
const crewViPide_ = id => ({ cors_origin: 'https://www.waterpro.com.co', timeout: 3600, new_asset_settings: { playback_policies: ['public'], video_quality: 'basic', max_resolution_tier: '1080p', passthrough: id, inputs: [{ generated_subtitles: [{ language_code: 'es', name: 'Español' }] }] } });
const crewViBorraMux_ = as => { if (as) crewViMux_('delete', 'assets/' + encodeURIComponent(as)); };

/** Borra el video de Mux y deja la fila marcada. Si Mux falla, queda "Por borrar" y se reintenta en la próxima subida. */
function crewVideoBorrar_(id, estado) {
  const v = crewViDe_(id); if (!v || v.est === 'Borrado' || v.est === 'Falló') return;
  try {
    if (!v.as && v.sub) { const s = crewViMux_('get', 'uploads/' + encodeURIComponent(v.sub)); if (s && s.asset_id) v.as = s.asset_id; }
    crewViBorraMux_(v.as); crewViBorraMux_(v.orig);
    ['as', 'orig', 'ver', 'd'].forEach(k => crewViPon_(v, k, '')); crewViPon_(v, 'est', estado || 'Borrado');
  } catch (e) { console.error(e); crewViPon_(v, 'as', v.as || ''); crewViPon_(v, 'est', 'Por borrar'); }
}

/** Paso 1. d: { id, t, lu, p (alto/ancho), gente, ig, acepta, ini (segundo donde empieza) }. Devuelve la dirección para subir el archivo. */
function appCrewVideoSubir(token, d) {
  return conSesion_(token, u => {
    if (crewCerrada_()) return CREW_ERR.cer;
    if (!crewVideoPara_(u)) return { ok: false, error: 'Los videos todavía no están abiertos.' };
    d = d || {}; const id = String(d.id || ''), yo = String(u.codigo);
    if (!crewId_(id, 'CR')) return { ok: false, error: 'No pudimos publicar. Actualiza la app e intenta de nuevo.' };
    if (crewSuspendido_(yo)) return CREW_ERR.sus;
    if (!crewAceptar_(u, d.acepta)) return { ok: false, reglas: true, error: 'Acepta las reglas para publicar.' };
    if (crewF_(crewH_('p')).some(r => String(r[0]) === id)) return { ok: false, error: 'Ese video ya lo recibimos.' };
    // limpia lo que quedó a medias
    crewViTodos_().filter(v => v.est === 'Por borrar' || (v.est === 'Subiendo' && (v.id === id || Date.now() - v.f > CREWVI_HORA))).forEach(v => crewVideoBorrar_(v.id));
    const V = crewViTodos_(), vivos = V.filter(v => !/^(Borrado|Falló)$/.test(v.est));
    if (vivos.length >= (Number(crewViProp_('CREW_VIDEOS_MAX')) || 10)) return { ok: false, error: 'Por ahora no caben más videos. Puedes subir una foto.' };
    if (vivos.filter(v => v.cod === yo && Date.now() - v.f < 864e5).length >= CREWVI_DIA && !esAdmin_(u)) return { ok: false, error: 'Ya subiste ' + CREWVI_DIA + ' videos hoy. Sigue mañana.' };
    let s; try {
      s = crewViMux_('post', 'uploads', crewViPide_(id));
    } catch (e) { console.error(e); }
    if (!s || !s.url) return { ok: false, error: 'No pudimos preparar la subida. Intenta más tarde.' };
    const dat = { t: String(d.t || '').trim().slice(0, 300), lu: String(d.lu || '').slice(0, CREW_LUGARES), p: Math.round(Math.min(1.4, Math.max(0.5, Number(d.p) || 1)) * 100) / 100, gente: d.gente === true, ig: d.ig === true };
    crewLock_(() => {
      const sh = crewViH_(), i = crewViTodos_().findIndex(v => v.id === id), fila = [id, hoy_(), yo, s.id, '', '', '', Math.max(0, Number(d.ini) || 0), '', 'Subiendo', '', Date.now(), JSON.stringify(dat)];
      if (i >= 0) sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
    });
    return { ok: true, url: s.url };
  });
}

/** Paso 2. El celular terminó de subir: queda "En revisión" y se avisa a los administradores. */
function appCrewVideoListo(token, id) {
  return conSesion_(token, u => {
    const v = crewViDe_(id), yo = String(u.codigo); if (!v || v.cod !== yo) return CREW_ERR.ido;
    if (v.est === 'Preparando' || v.est === 'Listo') return { ok: true, estado: 'En revisión' };
    if (v.est !== 'Subiendo') return CREW_ERR.ido;
    const s = crewViMux_('get', 'uploads/' + encodeURIComponent(v.sub));
    if (!s || !s.asset_id) return { ok: false, espera: !!s && s.status === 'waiting', error: 'El video no terminó de subir. Intenta de nuevo.' };
    const d = JSON.parse(v.d || '{}'), nombre = crewNombre_(u);
    const nuevo = crewLock_(() => {
      const sh = crewH_('p'); if (crewF_(sh).some(r => String(r[0]) === v.id)) return false;
      sh.appendRow([v.id, hoy_(), yo, puntoTexto_(nombre, 60), 'video', puntoTexto_(d.t, 800), puntoTexto_(d.lu, CREW_LUGARES), '', d.p, d.gente ? 'No' : 'Sí', d.ig ? 'Sí' : 'No', 'En revisión', '', '', Date.now()]);
      crewViPon_(v, 'as', s.asset_id); crewViPon_(v, 'est', 'Preparando'); return true;
    });
    if (nuevo) pushAdmins_('Crew: un video espera', 'Míralo para que salga o quítalo.', '/app/#/crew/revisar');
    return { ok: true, estado: 'En revisión' };
  });
}

/** Falla sin arreglo: se borra y su autor ve por qué. */
function crewViFalla_(v, motivo) { crewVideoBorrar_(v.id, 'Falló'); v.est = 'Falló'; crewViPost_(v.id, 12, 'Quitado'); crewViPost_(v.id, 13, puntoTexto_(motivo, 120)); }
function crewViPost_(id, col, valor) { const sh = crewH_('p'), i = crewF_(sh).findIndex(r => String(r[0]) === id); if (i >= 0) sh.getRange(i + 2, col).setValue(valor); }

/** Adelanta un video que se está preparando: lo recorta si pasa de 30 segundos, y cuando está listo lo revisa la IA. */
function crewVideoAvanza_(v) {
  if (v.est !== 'Preparando') return v;
  const cache = CacheService.getScriptCache(), k = 'crewvid_' + v.id; if (cache.get(k)) return v; cache.put(k, '1', 60);
  try {
    const a = crewViMux_('get', 'assets/' + encodeURIComponent(v.as));
    if (!a || a.status === 'errored') { crewViFalla_(v, 'No pudimos leer el video. Prueba con otro.'); return v; }
    if (a.status !== 'ready') return v;
    const ver = ((a.playback_ids || []).find(p => p.policy === 'public') || {}).id, dur = Number(a.duration) || 0, viejo = Date.now() - v.f > 24e4;
    const tx = (a.tracks || []).find(t => t.type === 'text'); if (tx && tx.status === 'preparing' && !viejo) return v;
    if (dur > CREWVI_SEG + 1) {
      if (v.orig) { crewViFalla_(v, 'El video dura más de 30 segundos.'); return v; }
      const ini = Math.max(0, Math.min(v.ini, dur - CREWVI_SEG)); let c = null;
      try { c = crewViMux_('post', 'assets', { inputs: [{ url: 'mux://assets/' + v.as, start_time: ini, end_time: ini + CREWVI_SEG }], playback_policies: ['public'], video_quality: 'basic', passthrough: v.id }); } catch (e) { console.error(e); }
      if (!c || !c.id) { crewViFalla_(v, 'No pudimos recortar el video. Súbelo de 30 segundos o menos.'); return v; }
      const largo = v.as; crewViPon_(v, 'orig', largo); crewViPon_(v, 'as', c.id); return v;
    }
    let dice = null; if (tx && tx.status === 'ready') { const r = UrlFetchApp.fetch('https://stream.mux.com/' + ver + '/text/' + tx.id + '.txt', { muteHttpExceptions: true }); if (r.getResponseCode() === 200) dice = r.getContentText().trim().slice(0, 3000); }
    const n = Math.max(2, Math.min(6, Math.ceil(dur / 5))), fotos = [];
    for (let i = 0; i < n; i++) { const r = UrlFetchApp.fetch('https://image.mux.com/' + ver + '/thumbnail.jpg?width=512&time=' + (dur * (i + 0.5) / n).toFixed(1), { muteHttpExceptions: true }); if (r.getResponseCode() === 200) fotos.push({ tipo: 'image/jpeg', b64: Utilities.base64Encode(r.getContent()) }); }
    const ia = fotos.length === n ? crewRevisaIA_((JSON.parse(v.d || '{}').t || '') + '\n(Son imágenes de un mismo video.)' + (dice ? '\nLo que se dice en el video: ' + dice : ''), fotos) : null;
    if (v.orig) { crewViBorraMux_(v.orig); crewViPon_(v, 'orig', ''); }
    if (ia && ia.personas) crewViPost_(v.id, 10, 'No');
    if (ia && !ia.ok) crewViPost_(v.id, 13, puntoTexto_(ia.motivo || 'La revisión automática tiene dudas.', 120));
    crewViPon_(v, 'ia', JSON.stringify({ ok: ia ? ia.ok : null, oyo: dice !== null, mot: ia && !ia.ok ? ia.motivo : '' }));
    crewViPon_(v, 'dur', Math.round(dur)); crewViPon_(v, 'ver', ver); crewViPon_(v, 'est', 'Listo');
  } catch (e) { console.error(e); } finally { cache.remove(k); }
  return v;
}

/** Para el muro: lo que cada video necesita para verse. Solo lee la pestaña si hay videos. */
function crewVideoMapa_(posts) { const m = {}; if (posts.some(p => p.tipo === 'video')) crewViTodos_().forEach(v => { if (v.est === 'Listo') m[v.id] = { vid: v.ver, dur: v.dur }; }); return m; }
/** Para la pantalla de revisar: adelanta los pendientes y dice qué encontró la revisión automática. */
function crewVideoRevision_(p) {
  if (p.tipo !== 'video') return {}; let v = crewViDe_(p.id); if (!v) return { video: true };
  v = crewVideoAvanza_(v); const ia = v.ia ? JSON.parse(v.ia) : null; return { video: true, mot: (ia && ia.mot) || p.mot || '', prep: v.est === 'Preparando', fallo: v.est === 'Falló', vid: v.est === 'Listo' ? v.ver : '', dur: v.dur, ia: ia };
}

/** Se corre a mano desde el editor: comprueba la llave de Mux y que acepte la subida (la pide y la cancela). No guarda nada. */
function probarMuxCrew() {
  const n = (crewViMux_('get', 'assets?limit=100') || []).length, s = crewViMux_('post', 'uploads', crewViPide_('prueba'));
  const c = crewViMux_('put', 'uploads/' + s.id + '/cancel'); console.log('Mux conecta. Videos guardados: ' + n + '. Subida pedida: ' + !!s.url + '. Quedó: ' + (c && c.status));
}
