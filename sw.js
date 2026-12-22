// Guarda os arquivos do site para o app abrir rápido. A internet tem prioridade, então atualizações aparecem na hora.
const CACHE = 'we-v17';
const ARQUIVOS = ['./', 'index.html', 'equipe.html', 'manifest.json', 'manifest-equipe.json', 'tutorial.js', 'intro.js', 'icones.js', 'styles.css', 'config.js', 'demo.js', 'app.js', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  url.search = ''; // não guarda o link pessoal no cache
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(url.href, copia)); }
    return r;
  }).catch(() => caches.match(url.href)));
});
