// L'app delle richieste si apre anche senza rete (per mandare una richiesta la rete serve).
const NOME = 'richieste-orario-24';
const GUSCIO = ['./', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'barlow-600.ttf'];

self.addEventListener('install', e => { e.waitUntil(caches.open(NOME).then(c => c.addAll(GUSCIO)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(nomi => Promise.all(nomi.filter(n => n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim()));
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
