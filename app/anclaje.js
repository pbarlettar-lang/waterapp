/* Water App · brújula para navegar y alarma de ancla.
   Todo pasa en el celular: no manda posiciones al servidor y funciona sin internet (va en la caché de la app).
   Límite de cualquier página web, también dentro de la versión de Google Play: el celular solo entrega la ubicación con la app
   a la vista. Con la pantalla bloqueada la alarma NO vigila, y la pantalla lo dice. No quitar ese aviso. */

/* ---------- brújula ----------
   Navegando manda el rumbo del GPS (hacia dónde va el bote, sin importar cómo esté puesto el celular ni los metales cerca).
   Quieto o muy despacio, la brújula del celular. Los dos se muestran contra el norte verdadero, igual que el mapa. */
const BRUJULA = (() => {
  let gps = null, sen = null, prende = false, porGps = false;
  const conPermiso = () => typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  /* Diferencia entre el norte magnético y el verdadero: ajuste del modelo WMM 2025 para el Caribe colombiano, San Andrés y Panamá
     a mitad de 2027 (error menor a 0,1°; cambia cerca de 0,1° por año). Fuera de esa zona no se corrige. */
  const declina = p => { if (!p || p.lat < 3 || p.lat > 16 || p.lon < -84 || p.lon > -70) return 0; const a = p.lat - 10, o = p.lon + 76; return -8.2229 - 0.1013 * a - 0.6208 * o + 0.0011 * a * a + 0.0023 * o * o + 0.0077 * a * o; };
  const norma = x => ((x % 360) + 360) % 360, gira = (de, a) => norma(a - de + 180) - 180;
  const oye = e => {
    let g = null, prec = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) { g = e.webkitCompassHeading; prec = e.webkitCompassAccuracy; }
    else if (e.absolute && e.alpha != null) g = 360 - e.alpha;
    if (g == null) return;
    g = norma(g + ((screen.orientation && screen.orientation.angle) || 0) + declina(gps || S.pos));
    sen = { g: sen && Date.now() - sen.t < 1000 ? norma(sen.g + gira(sen.g, g) * 0.25) : g, mala: prec != null && (prec < 0 || prec > 25), t: Date.now() };
  };
  const escucha = () => { if (prende) return; prende = true; addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', oye); };
  const calla = () => { if (!prende) return; prende = false; removeEventListener('deviceorientationabsolute', oye); removeEventListener('deviceorientation', oye); };
  /* en iPhone el permiso solo se puede pedir con un toque */
  async function activar() { if (conPermiso() && !sen) { try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return; } catch (e) { return; } } escucha(); }
  function lee() {
    const t = Date.now(), v = gps && t - gps.t < 15000 && gps.rumbo != null ? gps.nudos : 0; porGps = v >= (porGps ? 1.2 : 2);
    if (porGps) return { g: gps.rumbo, gps: true };
    return sen && t - sen.t < 3000 ? { g: sen.g, mala: sen.mala } : null;
  }
  /* rumbo hacia el siguiente tramo de la ruta, media milla adelante */
  function seguir(pts) {
    if (!pts || !pts.length || !gps || Date.now() - gps.t > 60000) return null;
    let falta = RUTAS.junto(gps, pts).en + 0.5, k = 1;
    for (; k < pts.length; k++) { const d = RUTAS.dist(pts[k - 1], pts[k]); if (falta <= d) { const f = d ? falta / d : 0, a = pts[k - 1], b = pts[k]; return RUTAS.rumboG(gps, { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f }); } falta -= d; }
    return RUTAS.rumboG(gps, pts[pts.length - 1]);
  }
  const rosa = () => {
    const L = window.WA_LANG === 'en' ? ['N', 'E', 'S', 'W'] : ['N', 'E', 'S', 'O']; let h = '';
    for (let i = 0; i < 36; i++) h += `<path d="M50 5v${i % 9 ? (i % 3 ? 3 : 5) : 0}" transform="rotate(${i * 10} 50 50)"/>`;
    return `<svg viewBox="0 0 100 100" translate="no" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#10303d" stroke="#fff" stroke-width="2.5"/><g class="gira"><g stroke="#c9c0b4" stroke-width="1.2">${h}</g>${L.map((c, i) => `<text x="50" y="18" text-anchor="middle" transform="rotate(${i * 90} 50 50)" fill="${i ? '#fff' : '#ff8a8d'}">${c}</text>`).join('')}<path class="meta" d="M50 0l4.5 8h-9z" fill="#bde682" hidden/></g><path d="M50 25l9 21-9-4-9 4z" fill="#22b5e3"/></svg>`;
  };
  const grados = g => String(Math.round(g) % 360).padStart(3, '0') + '°';
  function mueve(caja, pts) {
    const r = lee(), gr = caja.querySelector('.gira'), m = caja.querySelector('.meta'), s = seguir(pts);
    if (r) { caja._a = (caja._a || 0) + gira(norma(caja._a || 0), norma(-r.g)); gr.style.transform = `rotate(${caja._a}deg)`; }
    caja.classList.toggle('nada', !r); if (s == null) m.setAttribute('hidden', ''); else { m.removeAttribute('hidden'); m.setAttribute('transform', `rotate(${s} 50 50)`); }
    return { r, s };
  }
  const vistas = new Set(); let reloj = null;
  const late = () => { vistas.forEach(f => { if (!f.el.isConnected) vistas.delete(f); else f(); }); if (!vistas.size) { clearInterval(reloj); reloj = null; calla(); } };
  const anima = (el, f) => { f.el = el; vistas.add(f); if (!reloj) reloj = setInterval(late, 120); escucha(); f(); };
  function grande(pts) {
    activar(); track('brujula');
    modal(`<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px">Brújula</h2><button class="ib" data-close aria-label="Cerrar">✕</button></div>
    <div class="brjG">${rosa()}</div><p style="margin:12px 0 0;text-align:center"><strong class="disp" id="brG" style="font-weight:400;font-size:38px;line-height:1">--</strong> <strong id="brL" style="font-size:20px"></strong></p>
    <p id="brF" class="mut" style="margin:6px 0 0;text-align:center;font-size:15px;line-height:1.4" role="status"></p>
    <p id="brS" style="margin:10px 0 0;text-align:center;font-size:15px;font-weight:700" hidden><span style="color:var(--lime)" aria-hidden="true">▲</span> <span>Rumbo a seguir</span> <span id="brSg"></span></p>
    <p class="mut" style="margin:14px 0 0;font-size:13px;line-height:1.45">Navegando usamos el rumbo del GPS. Quieto usamos la brújula del celular, que se desvía cerca del motor, parlantes o metales: no reemplaza la del bote. Los grados son del norte verdadero, como en el mapa.</p>`, m => {
      const c = m.querySelector('.brjG'), q = s => m.querySelector(s), pon = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };
      anima(c, () => { const { r, s } = mueve(c, pts);
        pon(q('#brG'), r ? grados(r.g) : '--'); pon(q('#brL'), r ? rumbo(r.g) : '');
        pon(q('#brF'), !r ? 'Sin rumbo todavía. Empieza a navegar o activa la brújula del celular.' : r.gps ? 'Hacia dónde va el bote, según el GPS' : r.mala ? 'Brújula sin calibrar: mueve el celular haciendo un ocho.' : 'Hacia dónde apunta la parte de arriba del celular');
        q('#brS').hidden = s == null; if (s != null) pon(q('#brSg'), grados(s)); }); });
  }
  /* brújula pequeña dentro del mapa; al tocarla se abre en grande */
  function poner(caja, pts) {
    pts = Array.isArray(pts) ? pts : null; const b = document.createElement('button'); b.type = 'button'; b.className = 'brj'; b.setAttribute('aria-label', 'Brújula'); b.innerHTML = rosa() + '<span translate="no">--</span>';
    b.onclick = () => grande(pts); caja.append(b); const t = b.querySelector('span');
    anima(b, () => { const { r } = mueve(b, pts), x = r ? grados(r.g) : '--'; if (t.textContent !== x) t.textContent = x; });
  }
  return { gps: p => { gps = p; VELO.toma(p); }, poner: (caja, pts) => { poner(caja, pts); VELO.poner(caja); }, anima, declina };
})();

/* ---------- velocímetro ----------
   Velocidad sobre el fondo según el GPS, en nudos o km/h (se recuerda lo que escogió la persona). */
const VELO = (() => {
  let v = null, t = 0, max = 0, ant = null; const KM = 1.852, km = () => ls.get('wa_uvel', 'kn') === 'km';
  function toma(p) {
    if (p.t === t) return; let n = p.nudos;
    /* algunos celulares no dan la velocidad: se calcula con lo que avanzó, si avanzó más que el error del GPS */
    if (n == null && ant && p.t - ant.t < 30000) { const d = RUTAS.dist(ant, p); n = p.prec > 30 ? null : d * 1852 > Math.max(5, p.prec) && p.t > ant.t ? d / ((p.t - ant.t) / 36e5) : p.t - ant.t > 5000 ? 0 : v; }
    if (!ant || p.nudos != null || p.t - ant.t > 5000) ant = p;
    v = n == null ? null : n < 0.5 ? 0 : n; t = p.t; if (v != null && p.prec <= 30 && v < 120) max = Math.max(max, v);
  }
  const ahora = () => v == null || Date.now() - t > 12000 ? null : v, num = n => n == null ? '--' : una(km() ? n * KM : n).toFixed(1), uni = () => km() ? 'km/h' : 'nudos';
  const pon = (e, x) => { if (e._t !== x) { e._t = x; e.textContent = x; } };
  function poner(caja) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vel'; b.setAttribute('aria-label', 'Velocímetro'); b.innerHTML = '<strong translate="no">--</strong><span></span>'; b.onclick = grande; caja.append(b);
    BRUJULA.anima(b, () => { pon(b.firstChild, num(ahora())); pon(b.lastChild, uni()); });
  }
  /* arco de 240°; la escala crece sola según la máxima */
  const punto = (g, r) => { const a = (g - 210) * Math.PI / 180; return (100 + r * Math.cos(a)).toFixed(1) + ' ' + (100 + r * Math.sin(a)).toFixed(1); };
  const arco = g => `M${punto(0, 84)}A84 84 0 ${g > 180 ? 1 : 0} 1 ${punto(Math.max(g, 0.1), 84)}`;
  const tope = () => { const m = km() ? max * KM : max, e = km() ? [40, 80, 120, 160, 240] : [20, 40, 60, 80, 120]; return e.find(x => m <= x * 0.95) || e[4]; };
  const marcas = T => [0, 1, 2, 3, 4].map(i => { const [x, y] = punto(i * 60, 64).split(' '); return `<text x="${x}" y="${+y + 4}" text-anchor="middle">${T * i / 4}</text>`; }).join('');
  function grande() {
    track('velocimetro');
    modal(`<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:20px">Velocímetro</h2><button class="ib" data-close aria-label="Cerrar">✕</button></div>
    <div class="velG"><svg viewBox="0 0 200 158" aria-hidden="true" translate="no"><path d="${arco(240)}" stroke="#4a4a4a"/><path class="a" stroke="#22b5e3"/><g></g></svg><div><strong class="disp" id="veN" translate="no">--</strong><span id="veU"></span></div></div>
    <p style="margin:6px 0 0;text-align:center;font-size:16px"><span class="mut">Máxima</span> <strong id="veM" translate="no"></strong></p>
    <div class="row" style="justify-content:center;margin-top:14px" role="group" aria-label="Unidad"><button type="button" class="ch" data-u="kn">Nudos</button><button type="button" class="ch" data-u="km">km/h</button></div>
    <p class="mut" style="margin:14px 0 0;font-size:13px;line-height:1.45">Es la velocidad sobre el fondo, según el GPS. Con corriente puede ser distinta a la de la corredera del bote.</p>`, m => {
      const q = s => m.querySelector(s), G = q('.velG'); let T = 0;
      const pinta = () => { const n = ahora(), k = tope(); pon(q('#veN'), num(n)); pon(q('#veU'), uni()); pon(q('#veM'), max ? num(max) : '--'); if (k !== T) { T = k; G.querySelector('g').innerHTML = marcas(k); }
        const a = Math.min(1, (km() ? (n || 0) * KM : n || 0) / k) * 240, d = arco(a); if (G._d !== d) { G._d = d; G.querySelector('.a').setAttribute('d', d); G.querySelector('.a').style.opacity = a > 0.5 ? 1 : 0; } };
      const us = m.querySelectorAll('[data-u]'), marca = () => us.forEach(b => { const on = (b.dataset.u === 'km') === km(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      us.forEach(b => b.onclick = () => { ls.set('wa_uvel', b.dataset.u); marca(); pinta(); }); marca(); BRUJULA.anima(G, pinta); });
  }
  return { toma, poner, max: () => [max ? num(max) : '--', uni()] };
})();

/* ---------- alarma de ancla ---------- */
const ANCLAJE = (() => {
  const PREC_MAX = 50, SEGUIDAS = 3, SOSTENIDO = 8000, SIN_GPS = 90000, SILENCIO = 180000;
  let v = null, listo = false, id = null, luz = null, sinLuz = false, pidiendo = false, bueno = 0, ultimo = 0, prec = null, fuera = null, dentro = 0, bat = null, son = null, sonOk = false, prueba = 0, aviso = null, reloj = null, reinicio = 0, guardado = 0, rastro = [], oyente = null;
  const guarda = () => { guardado = Date.now(); ls.set('wa_ancla', v); };
  const metros = (a, b) => RUTAS.dist(a, b) * 1852, hora = t => new Date(t).toTimeString().slice(0, 5);

  /* sonido: sirena de dos tonos hecha aquí mismo. En iPhone, 'playback' hace que suene aunque esté en silencio. */
  function sirena() {
    const R = 22050, n = Math.round(R * 1.2), b = new DataView(new ArrayBuffer(44 + n * 2)), txt = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    txt(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); txt(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, R, true); b.setUint32(28, R * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); txt(36, 'data'); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const t = i / R, tr = t % 0.3, f = Math.floor(t / 0.3) % 2 ? 2100 : 1500, env = Math.min(1, tr / 0.01, (0.3 - tr) / 0.02); b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, 1.6 * Math.sin(2 * Math.PI * f * t))) * env * 32000, true); }
    const a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); a.loop = true; return a;
  }
  /* tiene que salir de un toque: así el celular deja que suene después solo, y la persona oye qué tan duro suena */
  async function probar(ms) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    son = son || sirena(); prueba = Date.now() + (ms || 1200);
    try { son.currentTime = 0; await son.play(); sonOk = true; } catch (e) { sonOk = false; }
    if (navigator.vibrate) navigator.vibrate(300);
    setTimeout(suena, (ms || 1200) + 20); pinta(); return sonOk;
  }
  const debe = () => !!v && !!v.alarma && !(v.callada > Date.now()) && !S.sos;
  function suena() {
    if (debe()) {
      son = son || sirena(); if (son.paused) son.play().then(() => { sonOk = true; if (!debe() && Date.now() > prueba) son.pause(); }).catch(() => { sonOk = false; });
      if (navigator.vibrate) navigator.vibrate([600, 200, 600]);
    } else if (son && !son.paused && Date.now() > prueba) { son.pause(); if (navigator.vibrate) navigator.vibrate(0); }
  }
  function alarma(tipo) {
    if (v.alarma === tipo || v.alarma === 'mueve') return;
    v.alarma = tipo; v.callada = 0; v.desde = Date.now(); guarda(); track('ancla-alarma', tipo);
  }
  const quita = () => { v.alarma = null; v.callada = 0; guarda(); };

  /* Una posición sola puede saltar: solo cuenta si varias seguidas, por unos segundos, están fuera del círculo. */
  function llega(g) {
    if (!v) return; const c = g.coords, t = Date.now(), p = { lat: c.latitude, lon: c.longitude }; ultimo = t; prec = c.accuracy; S.posNo = false;
    if (c.accuracy > PREC_MAX) return pinta();
    bueno = t; v.pos = [p.lat, p.lon, t]; v.dist = metros(v, p); v.max = Math.max(v.max || 0, v.dist); if (v.alarma === 'gps') quita();
    const u = rastro[rastro.length - 1]; if (!u || metros({ lat: u[0], lon: u[1] }, p) > 3) { rastro.push([p.lat, p.lon]); if (rastro.length > 400) rastro.shift(); }
    if (v.dist > v.radio) {
      dentro = 0; fuera = fuera || { t, n: 0 }; fuera.n++;
      if (fuera.n >= SEGUIDAS && t - fuera.t >= SOSTENIDO) { if (v.alarma !== 'mueve') alarma('mueve'); else if (v.callada > t && v.dist > v.calladaA + 10) { v.callada = 0; guarda(); } }
    } else { fuera = null; dentro = dentro || t; if (v.alarma === 'mueve' && v.callada && t - dentro > 20000) quita(); }
    pinta();
  }
  const falla = e => { if (e.code === 1) { S.posNo = true; if (v && Date.now() - bueno > 5000) alarma('gps'); } pinta(); };
  const OP = { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 };
  const pantalla = async () => {
    if (luz || document.hidden) return; if (!navigator.wakeLock) { sinLuz = true; return; }
    try { const l = await navigator.wakeLock.request('screen'); if (!v) return l.release(); if (luz) return l.release(); luz = l; sinLuz = false; l.addEventListener('release', () => { if (luz === l) luz = null; }); } catch (e) { sinLuz = true; }
  };
  const prende = () => { if (!v || document.hidden || !navigator.geolocation) return; if (id == null) id = navigator.geolocation.watchPosition(llega, falla, OP); pantalla(); };
  const apaga = () => { if (id != null) navigator.geolocation.clearWatch(id); id = null; if (luz) luz.release().catch(() => {}); luz = null; };
  function late() {
    if (!v || document.hidden) return; const t = Date.now();
    /* si el latido se cortó, nadie estuvo vigilando: se anota y se dice */
    if (v.latido && t - v.latido > 15000) { (v.huecos = v.huecos || []).push([v.latido, t]); v.huecos = v.huecos.slice(-20); bueno = t; fuera = null; v.latido = t; guarda(); }
    v.latido = t; prende();
    /* un celular quieto puede dejar de mandar posiciones: se le pide una y, si sigue callado, se reinicia el GPS */
    if (t - Math.max(ultimo, reinicio) > 15000 && id != null) { reinicio = t; navigator.geolocation.clearWatch(id); id = null; pidiendo = false; prende(); }
    if (t - ultimo > 4000 && !pidiendo && navigator.geolocation) { pidiendo = true; navigator.geolocation.getCurrentPosition(g => { pidiendo = false; llega(g); }, e => { pidiendo = false; falla(e); }, OP); }
    if (t - bueno > SIN_GPS) alarma('gps');
    if (bat) { if (bat.charging) { v.batVista = false; if (v.alarma === 'bateria') quita(); } else if (bat.level <= 0.15 && !v.batVista && !v.alarma) { v.batVista = true; alarma('bateria'); } }
    if (t - guardado > 5000) guarda();
    suena(); pinta();
  }
  function oculto() {
    if (!v) return; const reg = 'serviceWorker' in navigator && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker.ready;
    if (document.hidden) {
      v.latido = Date.now(); guarda(); apaga(); if (son && !son.paused) son.pause();
      if (reg) reg.then(r => document.hidden && r.showNotification(window.WA_T('La alarma del ancla está en pausa'), { body: window.WA_T('Con la pantalla apagada o en otra app no podemos vigilar tu ancla. Vuelve a abrir Water App.'), icon: '/icon-192.png', tag: 'wa-ancla', data: { url: '/app/#/ancla' } })).catch(() => {});
    } else { if (reg) reg.then(r => r.getNotifications({ tag: 'wa-ancla' })).then(l => l.forEach(n => n.close())).catch(() => {}); late(); }
  }
  document.addEventListener('visibilitychange', oculto);
  function vigila() {
    bueno = reinicio = Date.now(); ultimo = 0; fuera = null; dentro = 0; rastro = [];
    if (navigator.getBattery && !bat) navigator.getBattery().then(b => { bat = b; }).catch(() => {});
    clearInterval(reloj); reloj = setInterval(late, 1000); late();
  }
  function parar() { apaga(); clearInterval(reloj); v = null; ls.set('wa_ancla', null); prueba = 0; if (son) son.pause(); if (navigator.vibrate) navigator.vibrate(0); if (aviso) aviso.remove(); aviso = null; barra(); }
  /* apagar pide dos toques: medio dormido es fácil tocar sin querer */
  const dosToques = (b, hacer) => { const s = b.querySelector('span') || b, tx = s.textContent; let t = 0; b.onclick = () => { if (t) { clearTimeout(t); return hacer(); } s.textContent = 'Toca otra vez para apagarla'; t = setTimeout(() => { t = 0; s.textContent = tx; }, 4000); }; };
  const levantar = () => { track('ancla-levantar'); parar(); toast('Alarma apagada. ¡Buen viaje!'); if (/^#\/ancla/.test(location.hash)) render(); };

  const m0 = x => Math.round(x) + ' m';
  const TXT = {
    mueve: () => v.dist > v.radio ? ['¡Tu bote se está moviendo!', `Estás a ${m0(v.dist)} del ancla. Tu límite es ${m0(v.radio)}.`, 'Mira afuera y revisa si el ancla está garreando.'] : ['Tu bote se salió del límite', `Ya volvió: estás a ${m0(v.dist)} del ancla.`, 'Revisa que el ancla siga firme.'],
    gps: () => ['Nos quedamos sin GPS', 'No podemos vigilar tu ancla.', 'Pon el celular donde vea el cielo y revisa que la ubicación esté prendida.'],
    bateria: () => ['Queda poca batería', 'Si el celular se apaga, la alarma no suena.', 'Conéctalo al cargador.']
  };
  const pon = (e, t) => { if (e && e._t !== t) { e._t = t; e.textContent = t; } };
  function pintaAviso() {
    if (!debe()) { if (aviso) aviso.remove(); aviso = null; return; }
    if (!aviso) {
      aviso = document.createElement('div'); aviso.id = 'anAl'; aviso.setAttribute('role', 'alertdialog'); aviso.setAttribute('aria-modal', 'true'); aviso.setAttribute('aria-labelledby', 'anT');
      aviso.innerHTML = `${ic('anchor', '#fff', 64)}<h2 class="disp" id="anT"></h2><p id="anD" style="font-size:21px;font-weight:700"></p><p id="anQ" style="font-size:17px"></p>
      <button type="button" class="btn w" id="anSon" style="background:#f5c451" hidden>Activar el sonido</button><button type="button" class="btn w" id="anOk" style="background:#fff;color:#7a1216;min-height:64px;font-size:16px">Ya lo vi, silenciar</button><button type="button" class="btn w" id="anNo" style="background:transparent;border:2px solid #fff;color:#fff"><span>Apagar la alarma del ancla</span></button>`;
      document.body.append(aviso);
      aviso.querySelector('#anOk').onclick = () => { if (!v) return; if (v.alarma === 'bateria' || v.alarma === 'mueve' && v.dist <= v.radio) quita(); else { v.callada = Date.now() + SILENCIO; v.calladaA = v.dist || 0; guarda(); toast('Silenciada. Si sigue igual, vuelve a sonar en 3 minutos.'); } suena(); pinta(); };
      aviso.querySelector('#anSon').onclick = () => probar(); dosToques(aviso.querySelector('#anNo'), levantar); aviso.querySelector('#anOk').focus();
    }
    const x = TXT[v.alarma](); pon(aviso.querySelector('#anT'), x[0]); pon(aviso.querySelector('#anD'), x[1]); pon(aviso.querySelector('#anQ'), x[2]); aviso.querySelector('#anSon').hidden = sonOk;
  }
  const problema = () => !sonOk ? 'Ancla: falta activar el sonido' : v.alarma === 'mueve' ? 'Ancla: el bote salió del límite' : v.alarma === 'gps' || Date.now() - bueno > 30000 ? 'Ancla: sin GPS, no estamos vigilando' : '';
  function barra() {
    let b = $('#anBar'); if (!v || !S.token || /^#\/(ancla|sos|chat)\b/.test(location.hash)) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('a'); b.id = 'anBar'; b.href = '#/ancla'; b.innerHTML = `${ic('anchor', 'currentColor', 18)}<span></span><strong>Ver</strong>`; const o = $('#vjBar'); if (o) o.after(b); else $('#app').prepend(b); }
    const p = problema(); b.classList.toggle('mal', !!p); pon(b.querySelector('span'), p || (v.dist == null ? 'Vigilando tu ancla' : `Vigilando tu ancla · a ${m0(v.dist)}`));
  }
  function pinta() { if (v) pintaAviso(); barra(); if (oyente) oyente(); }

  /* ---------- pantalla ---------- */
  const eslora = () => { const s = String((S.datos && S.datos.bote && S.datos.bote.eslora) || '').replace(',', '.'), n = parseFloat(s); if (!(n > 0)) return 8; return Math.min(60, Math.max(3, /\bm|metro/i.test(s) ? n : n * 0.3048)); };
  const radioDe = cabo => Math.ceil(cabo + eslora() + 10);
  const cuenta = (i, t) => `<div class="cta2"><button type="button" class="ib" data-${i}="-5" aria-label="Menos">−</button><strong id="${i}">${t}</strong><button type="button" class="ib" data-${i}="5" aria-label="Más">+</button></div>`;
  const vista = () => {
    if (!v) { const cabo = ls.get('wa_cabo', 30);
      return `${cab('Alarma de ancla', 'herramientas')}<div class="pad"><p style="margin:0;font-size:16px;line-height:1.45">Toca “Anclé aquí” justo cuando el ancla llegue al fondo. Si el bote se aleja, suena una alarma.</p>
<div class="cd" style="margin-top:14px"><p style="margin:0;font-weight:700">Cabo o cadena que soltaste</p>${cuenta('anC', cabo + ' m')}<p id="anR" style="margin:10px 0 0;font-size:15px;text-align:center">Te avisamos si te alejas más de ${m0(radioDe(cabo))}</p><p class="mut" style="margin:4px 0 0;font-size:13px;text-align:center">Es tu cabo, más el largo del bote y 10 m por el error del GPS.</p></div>
<div class="row" style="margin-top:14px;gap:12px;align-items:flex-start;background:var(--ink2);border:1.5px solid var(--gold);border-radius:14px;padding:12px 14px">${ic('bell', 'var(--gold)')}<div style="flex:1;font-size:15px;line-height:1.4"><strong style="display:block">Solo suena con Water App abierta y la pantalla encendida</strong><span>Si bloqueas el celular, cambias de app o se acaba la batería, no vigila. Déjalo cargando y con el volumen alto.</span></div></div>
<p id="anP" class="mut" style="margin:14px 0 0;text-align:center;font-size:15px" role="status">Buscando tu ubicación…</p>
<button type="button" class="btn aq w" id="anYa" style="margin-top:10px;min-height:60px;font-size:16px" disabled>${ic('anchor', '#10303d', 22)}<span>Anclé aquí</span></button>
<p class="mut" style="font-size:13px;line-height:1.45;margin:12px 0 0">El GPS puede fallar varios metros. Es una ayuda y no reemplaza la guardia: si el sitio o el clima no dan confianza, deja a alguien despierto.</p></div>`; }
    return `${cab('Alarma de ancla', 'herramientas')}<div class="pad"><div id="anPro"></div><div class="cd" style="text-align:center"><span class="mut" style="font-size:14px">Distancia al ancla</span><strong class="disp" id="anDi" style="display:block;font-weight:400;font-size:44px;line-height:1.15">--</strong><div class="bar" style="margin-top:6px"><i id="anBa" style="width:0"></i></div><p id="anLi" style="margin:8px 0 0;font-size:15px"></p></div>
<div class="mapa full" style="height:min(34vh,320px);margin-top:12px"><div></div></div><p class="mut" style="font-size:13px;margin:8px 0 0;text-align:center">Si soltaste el ancla en otro punto, arrástrala en el mapa.</p>
<div id="anEst" class="anEst"></div>
<div class="cd" style="margin-top:12px;padding:12px 16px"><div class="row" style="justify-content:space-between"><span style="font-weight:700">Límite</span>${cuenta('anL', m0(v.radio))}</div></div>
<p style="margin:12px 0 0;font-size:14px;line-height:1.45"><strong>No bloquees el celular ni cambies de app:</strong> <span>dejaría de vigilar. Mantenlo cargando y con el volumen alto.</span></p>
<div class="row" style="margin-top:12px;gap:8px"><button type="button" class="btn sec" id="anPru" style="flex:1;padding:0 10px;font-size:12px">Probar sonido</button><button type="button" class="btn aq" id="anFin" style="flex:1;padding:0 10px;font-size:12px"><span>Levanté el ancla</span></button></div></div>`;
  };
  async function montar() {
    oyente = null; if (!v) return montarAntes();
    const q = $('#anDi'), vivo = () => q.isConnected && !!v; let mp = null, circ = null, anc = null, ras = null;
    const est = () => {
      if (!vivo()) { oyente = null; return; } const t = Date.now(), ciego = t - bueno > 30000 || v.dist == null, f = v.dist > v.radio;
      pon(q, ciego ? '--' : m0(v.dist)); const b = $('#anBa'); b.style.width = ciego ? 0 : Math.min(100, v.dist / v.radio * 100) + '%'; b.style.background = f ? 'var(--red)' : v.dist > v.radio * 0.8 ? 'var(--gold)' : 'var(--lime)';
      pon($('#anLi'), ciego ? 'Buscando tu ubicación…' : f ? 'Fuera del límite' : 'Dentro del límite'); pon($('#anL'), m0(v.radio));
      const filas = [[!ciego, ciego ? 'Sin GPS' : 'GPS ± ' + m0(prec)], [!!luz, luz ? 'Pantalla encendida' : sinLuz ? 'La pantalla se puede apagar' : 'Pantalla…'], [sonOk, sonOk ? 'Sonido listo' : 'Sin sonido']]; if (bat) filas.push([bat.charging || bat.level > 0.3, `Batería ${Math.round(bat.level * 100)}%`]);
      const h = filas.map(x => `<span class="${x[0] ? 'ok' : ''}"><i></i><span>${x[1]}</span></span>`).join(''), E = $('#anEst'); if (E._h !== h) { E._h = h; E.innerHTML = h; }
      const hu = (v.huecos || []).filter(x => !x[2]), u = hu[hu.length - 1], P = $('#anPro'), caj = (k, ti, d, bt) => `<div class="anPr"><strong>${ti}</strong><span>${d}</span><button type="button" class="btn" data-k="${k}">${bt}</button></div>`;
      const ph = (!sonOk ? caj('son', 'Falta activar el sonido', 'La app se volvió a abrir y el celular pide un toque para dejarla sonar.', 'Activar el sonido') : '') + (u ? caj('hue', 'La alarma estuvo en pausa', `Nadie vigiló entre las ${hora(u[0])} y las ${hora(u[1])}: la pantalla se apagó o saliste de la app.`, 'Entendido') : '') + (sinLuz && !v.luzVista ? caj('luz', 'La pantalla se puede apagar sola', 'Tu celular no nos dejó mantenerla encendida. Quita el ahorro de batería y pon el bloqueo automático en “Nunca”.', 'Entendido') : '');
      if (P._h !== ph) { P._h = ph; P.innerHTML = ph; P.querySelectorAll('button').forEach(z => z.onclick = () => { if (z.dataset.k === 'son') return probar(); if (z.dataset.k === 'hue') v.huecos.forEach(x => { x[2] = 1; }); else v.luzVista = true; guarda(); est(); }); }
      if (mp) { circ.setLatLng([v.lat, v.lon]).setRadius(v.radio).setStyle({ color: f ? '#e5484d' : '#22b5e3' }); if (ras._n !== rastro.length) { ras._n = rastro.length; ras.setLatLngs(rastro); } }
    };
    oyente = est; est();
    document.querySelectorAll('[data-anL]').forEach(b => b.onclick = () => { v.radio = Math.min(300, Math.max(15, v.radio + +b.dataset.anl)); fuera = null; guarda(); est(); });
    $('#anPru').onclick = async () => { if (!await probar(2400)) toast('Tu celular no dejó sonar la alarma.'); }; dosToques($('#anFin'), levantar);
    const caja = document.querySelector('#app .mapa'); try { await cargarMapa(); } catch (e) { caja.nextElementSibling.remove(); caja.remove(); return; } if (!vivo()) return;
    mp = crearMapa(caja.firstElementChild, true); mp.fitBounds(L.latLng(v.lat, v.lon).toBounds(v.radio * 2.3), { animate: false });
    circ = L.circle([v.lat, v.lon], { radius: v.radio, color: '#22b5e3', weight: 3, fillOpacity: .1, interactive: false }).addTo(mp); ras = L.polyline([], { color: '#10303d', weight: 2, opacity: .6, interactive: false }).addTo(mp);
    anc = L.marker([v.lat, v.lon], { icon: marca(ic('anchor', '#10303d', 20), '#f5c451', 40), draggable: true, title: 'Tu ancla', zIndexOffset: 1600 }).addTo(mp);
    anc.on('dragend', () => { if (!v) return; const x = anc.getLatLng(); v.lat = x.lat; v.lon = x.lng; fuera = null; if (v.pos) v.dist = metros(v, { lat: v.pos[0], lon: v.pos[1] }); guarda(); est(); });
    enVivo(mp, { boton: true }); est();
  }
  function montarAntes() {
    const b = $('#anYa'), P = $('#anP'); let cabo = ls.get('wa_cabo', 30), u = null, w = null;
    document.querySelectorAll('[data-anC]').forEach(x => x.onclick = () => { cabo = Math.min(200, Math.max(5, cabo + +x.dataset.anc)); ls.set('wa_cabo', cabo); $('#anC').textContent = cabo + ' m'; $('#anR').textContent = `Te avisamos si te alejas más de ${m0(radioDe(cabo))}`; });
    if (!navigator.geolocation) return pon(P, 'Este celular no nos da tu ubicación.');
    const revisa = () => { if (!b.isConnected) { clearInterval(r); if (w != null) navigator.geolocation.clearWatch(w); w = null; return; } const viva = u && Date.now() - u.t < 15000, bien = viva && u.prec <= 30; b.disabled = !bien; pon(P, bien ? `GPS listo, con error de ± ${m0(u.prec)}` : viva ? `GPS débil (± ${m0(u.prec)}). Pon el celular donde vea el cielo.` : S.posNo ? 'La ubicación está apagada.' : 'Buscando tu ubicación…'); };
    const toma = g => { u = { lat: g.coords.latitude, lon: g.coords.longitude, prec: g.coords.accuracy, t: Date.now() }; S.posNo = false; revisa(); }, no = e => { if (e.code === 1 && b.isConnected && !S.posNo) { S.posNo = true; sinPermiso(); } revisa(); };
    w = navigator.geolocation.watchPosition(toma, no, OP); let pide = false;
    const r = setInterval(() => { revisa(); if (w != null && !document.hidden && !S.posNo && !pide && (!u || Date.now() - u.t > 5000)) { pide = true; navigator.geolocation.getCurrentPosition(g => { pide = false; toma(g); }, e => { pide = false; no(e); }, OP); } }, 1000);
    b.onclick = async () => { if (!u) return; const p = u; v = { lat: p.lat, lon: p.lon, radio: radioDe(cabo), t: Date.now(), dist: 0, max: 0, latido: Date.now(), huecos: [] }; prec = p.prec; guarda(); vigila(); const ok = await probar(); track('ancla-anclar'); render(); if (ok) toast('Vigilando tu ancla. Así suena la alarma: ¿la oíste bien?'); };
  }
  /* si la app se cerró o se recargó con el ancla puesta, sigue vigilando (el sonido pide un toque) */
  function reanudar() { if (listo) return; listo = true; const g = ls.get('wa_ancla', null); if (g && g.lat != null && S.token) { v = g; vigila(); } }
  return { get v() { return v; }, vista, montar, barra: () => { reanudar(); barra(); }, soltar: () => { if (v) parar(); } };
})();
