// L'app delle richieste si apre anche senza rete (per mandare una richiesta la rete serve).
const NOME = 'richieste-orario-60';
const GUSCIO = ['./', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'barlow-600.ttf'];

self.addEventListener('install', e => { e.waitUntil(caches.open(NOME).then(c => c.addAll(GUSCIO)).then(() => self.skipWaiting())); });
// Qui l'app lascia il suo accesso: serve per chiedere allo script cosa scrivere nella notifica.
const STATO = 'ingrid-stato';
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(nomi => Promise.all(nomi.filter(n => n !== NOME && n !== STATO).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
function accessoTenuto() { return caches.open(STATO).then(c => c.match('accesso')).then(r => r ? r.json() : null).catch(() => null); }
function testoNotifica() {
  return accessoTenuto().then(s => {
    if (!s || !s.a || !s.s) return '';
    const stop = new AbortController();
    setTimeout(() => stop.abort(), 8000);
    return fetch(s.s, { method: 'POST', redirect: 'follow', signal: stop.signal, body: JSON.stringify({ azione: 'novita', p: s.a.split('.')[0], t: s.a.split('.')[1] }) })
      .then(r => r.json()).then(x => (x && x.testo) || '');
  }).catch(() => '');
}
// Le notifiche arrivano vuote (le manda lo script Google): il testo lo mette l'app.
self.addEventListener('push', e => {
  e.waitUntil(testoNotifica().then(testo => self.registration.showNotification('InGrid Orario', { body: testo || 'C’è una novità: apri l’app.', icon: 'icon-192.png', badge: 'segno-96.png', tag: 'ingrid', renotify: true, vibrate: [200, 100, 200] })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(aperte => aperte.length ? aperte[0].focus() : accessoTenuto().then(s => self.clients.openWindow(s && s.a ? './?a=' + s.a : './'))));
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
