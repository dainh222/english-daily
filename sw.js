// Đổi số phiên bản mỗi khi sửa file để iPhone tải bản mới
const CACHE = 'english-daily-v5';
const FILES = ['./', 'index.html', 'style.css', 'lessons.js', 'data.js', 'readings.js', 'phrases.js', 'extra.js', 'practice.js', 'app.js', 'manifest.json', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('english-daily-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
