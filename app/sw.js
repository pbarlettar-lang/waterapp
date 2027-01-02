const C = 'waterapp-v158';
const API = 'https://script.google.com/macros/s/AKfycbx109XHvG-ZTrKEJ2F2EHL9vapCMFDE2tqBMFNsAO3-P7iVih6ggB9b8d-_tteyo_Osmw/exec?api=1';
const SHELL = ['/app/', '/i18n.js', '/autoriza.js', '/i18n-en.js', '/app/riesgos.js', '/app/rutas.js', '/app/mapas.js', '/app/ripa.js', '/app/senales.js', '/app/anclaje.js', '/app/cursos.js', '/app/puntos.js', '/app/botes.js', '/app/inventario.js', '/app/motores.js', '/app/testigo.js', '/app/ubicacion.js', '/app/fotos.js', '/app/cotiza.js', '/app/bitacora.js', '/app/buscar.js', '/app/perfil-prov.js', '/app/trazos.js', '/app/juego.js', '/app/reto.js', '/app/reto-banco.js', '/app/mar.js', '/app/cra.png', '/app/pesca.js', '/app/denuncias.js', '/app/base.js', '/app/crew.js', '/app/crew-chat.js', '/app/zarpes.js', '/app/crew-video.js', '/app/compartir.js', '/app/crew-grupos.js', '/app/crew-noticias.js', '/app/costa.bin', '/app/logo.svg', '/capitan.jpg', '/icon-192.png', '/app/admin.js', '/historia/historia.js', '/app/fuentes/barlow-400.woff2', '/app/fuentes/barlow-500.woff2', '/app/fuentes/barlow-600.woff2', '/app/fuentes/barlow-700.woff2', '/app/fuentes/barlow-800.woff2', '/app/fuentes/bowlby-one-400.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(x => new Request(x, { cache: 'no-cache' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== 'wa-crew-fotos' && x !== 'wa-ir' && x !== 'wa-recibir' && x !== FIJO).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
/* La app abre con lo que ya está guardado en el celular, sin esperar la red.
   IMPORTANTE: al publicar un cambio hay que subir el número de C (arriba). Así el celular baja la versión nueva completa y la app se recarga sola.
   Si a alguien se le olvida, repasar() trae los cambios por detrás y se ven en la siguiente apertura. */
const FIJO = 'wa-fijo', ruta = u => u.pathname === '/app/index.html' ? '/app/' : u.pathname;
let repaso = 0;
async function repasar() {
  if (Date.now() - repaso < 6e5) return; repaso = Date.now();
  await new Promise(r => setTimeout(r, 6000));   // primero lo que la persona está esperando
  try {
    const l = await Promise.all(SHELL.map(async x => { const r = await fetch(x, { cache: 'no-cache' }); if (!r.ok) throw 0; return [x, r]; }));   // todo o nada: nunca mezcla versiones
    if (!(await caches.has(C))) return;
    const c = await caches.open(C); await Promise.all(l.map(([x, r]) => c.put(x, r)));
  } catch (_) { repaso = 0; }
}
const deRed = async (e, cual, opt) => { const r = await fetch(e.request.mode === 'navigate' ? e.request.url : e.request, opt); if (r.ok && r.status === 200) { const cp = r.clone(); e.waitUntil(caches.open(cual).then(c => c.put(e.request, cp)).catch(() => {})); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = ruta(u), nav = e.request.mode === 'navigate';
  if (SHELL.includes(p)) {
    if (nav) e.waitUntil(repasar());
    e.respondWith(caches.open(C).then(c => c.match(p)).catch(() => null).then(r => r || deRed(e, C, { cache: 'no-cache' })));
    return;
  }
  /* Imágenes y librerías: se muestra la guardada y se revisa por detrás si cambió. */
  if (!nav && /\.(png|jpe?g|webp|svg|woff2|css|js)$/.test(p)) {
    e.respondWith(caches.open(FIJO).then(c => c.match(e.request)).catch(() => null).then(r => {
      const red = deRed(e, FIJO, r ? { cache: 'no-cache' } : undefined);
      if (!r) return red;
      e.waitUntil(red.catch(() => {})); return r;
    }));
    return;
  }
  e.respondWith(deRed(e, C, nav ? { cache: 'no-cache', credentials: 'same-origin' } : undefined).catch(() => caches.match(e.request).then(r => r || (nav ? caches.match('/app/') : Response.error()))));
});

/* Menú Compartir de Android: el celular manda aquí las fotos o el video. Se guardan un momento en el mismo celular y la app abre "Publicar en Crew" (compartir.js). */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'POST' || new URL(e.request.url).pathname !== '/app/recibir') return;
  e.respondWith((async () => {
    const d = { t: Date.now(), n: 0, a: [], texto: '' };
    try {
      await caches.delete('wa-recibir'); const c = await caches.open('wa-recibir');
      try {
        const f = await e.request.formData(); d.texto = ['texto', 'enlace'].map(k => f.get(k)).filter(x => typeof x === 'string' && x).join(' ').slice(0, 800);
        const l = f.getAll('archivos').filter(x => typeof x !== 'string' && x.size).slice(0, 5);
        for (const x of l) { await c.put('/recibir/' + d.n, new Response(x)); d.a.push({ nombre: x.name, tipo: x.type }); d.n++; }
      } catch (_) { d.error = 1; }
      await c.put('/recibir/datos', new Response(JSON.stringify(d)));
    } catch (_) {}
    return Response.redirect('/app/#/crew', 303);
  })());
});

/* Notificaciones push: el servidor manda un "toque" sin contenido y aquí se trae el aviso más reciente. */
const llamar = (fn, args) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }) });
/* Con su suscripción, el servidor le entrega a cada celular solo los avisos que son para él. */
const miEndpoint = async () => { try { const s = await self.registration.pushManager.getSubscription(); return s ? s.endpoint : ''; } catch (_) { return ''; } };
/* Anota en la hoja que este celular recibió o tocó el aviso (para el panel de Notificaciones). Si falla, no pasa nada. */
const anotar = async (id, tipo) => {
  try { if (!id) return; const s = await self.registration.pushManager.getSubscription(); if (s) await llamar('appPushVisto', [s.endpoint, id, tipo]); } catch (_) {}
};
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let a = null;
    try { if (e.data) a = e.data.json(); } catch (_) {}
    if (!a) {
      try { const j = await (await llamar('appPushUltimo', [await miEndpoint()])).json(); a = j && j.r && j.r.aviso; } catch (_) {}
    }
    a = a || { titulo: 'Water App', texto: 'Tienes una novedad en Water App. Toca para verla.' };
    /* Etiqueta distinta por aviso: con la misma, el iPhone cambia el aviso anterior por el nuevo sin sonar ni mostrarlo. */
    await self.registration.showNotification(a.titulo || 'Water App', {
      body: a.texto || '', icon: '/icon-192.png', tag: 'wa-' + (a.id || 'aviso'), renotify: true, data: { url: a.url || '/app/', id: a.id || '' }
    });
    try { (await clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(c => c.postMessage('aviso')); } catch (_) {}
    await anotar(a.id, 'recibido');
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = new URL('/app/', self.location.origin).href;
  try { const u = new URL((e.notification.data && e.notification.data.url) || '/app/', self.location.origin); if (u.protocol === 'https:') url = u.href; } catch (_) {}
  const id = e.notification.data && e.notification.data.id;
  /* El iPhone abre la app en Inicio aunque se le pida otra pantalla. Por eso el destino queda anotado y la app lo lee al abrir o al volver. */
  const ir = async () => {
    const u = new URL(url); if (u.origin !== self.location.origin || !u.pathname.startsWith('/app')) return clients.openWindow(url);
    try { await (await caches.open('wa-ir')).put('/wa-ir', new Response(JSON.stringify({ url, t: Date.now() }))); } catch (_) {}
    const w = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => c.url.startsWith(self.location.origin + '/app'));
    if (!w) return clients.openWindow(url);
    w.postMessage({ ir: 1 }); try { await w.focus(); } catch (_) { return clients.openWindow(url); }
    w.postMessage({ ir: 1 });
  };
  e.waitUntil(Promise.all([ir(), anotar(id, 'abierto')]));
});
