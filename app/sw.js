const C = 'waterapp-v95';
const API = 'https://script.google.com/macros/s/AKfycbx109XHvG-ZTrKEJ2F2EHL9vapCMFDE2tqBMFNsAO3-P7iVih6ggB9b8d-_tteyo_Osmw/exec?api=1';
const SHELL = ['/app/', '/i18n.js', '/i18n-en.js', '/app/riesgos.js', '/app/rutas.js', '/app/mapas.js', '/app/ripa.js', '/app/anclaje.js', '/app/cursos.js', '/app/puntos.js', '/app/juego.js', '/app/mar.js', '/app/crew.js', '/app/crew-chat.js', '/app/crew-grupos.js', '/app/crew-video.js', '/app/costa.bin', '/app/logo.svg', '/capitan.jpg', '/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(x => new Request(x, { cache: 'no-cache' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== 'wa-crew-fotos' && x !== 'wa-ir').map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  /* La página siempre se pide fresca al servidor (sin caché del navegador) para que los cambios lleguen al instante. */
  const red = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : /\.js$/.test(u.pathname) ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request);
  e.respondWith(red.then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('/app/'))));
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
