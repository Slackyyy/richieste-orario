// L'app delle richieste si apre anche senza rete (per mandare una richiesta la rete serve).
const NOME = 'richieste-orario-50';
const GUSCIO = ['./', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'barlow-600.ttf'];

self.addEventListener('install', e => { e.waitUntil(caches.open(NOME).then(c => c.addAll(GUSCIO)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(nomi => Promise.all(nomi.filter(n => n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
// Le notifiche arrivano vuote (le manda lo script Google): il testo lo mette l'app.
self.addEventListener('push', e => {
  let t = {};
  try { t = e.data ? e.data.json() : {}; } catch (x) { /* vuota */ }
  e.waitUntil(self.registration.showNotification(t.titolo || 'InGrid Orario', { body: t.testo || 'C’è una novità: apri l’app.', icon: 'icon-192.png', badge: 'segno-96.png', tag: 'ingrid', renotify: true, vibrate: [200, 100, 200] }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(aperte => aperte.length ? aperte[0].focus() : self.clients.openWindow('./')));
});
// Prima la rete (così gli aggiornamenti arrivano subito), poi quello che c'è in memoria.
// L'indirizzo porta l'accesso personale (?a=…): in memoria la pagina è una sola, senza.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(NOME).then(c => c.put(u.origin + u.pathname, copia)); return r; }
    // Il sito risponde male (per esempio mentre si aggiorna): meglio la copia in memoria che una pagina a metà.
    return caches.match(e.request, { ignoreSearch: true }).then(c => c || r);
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
