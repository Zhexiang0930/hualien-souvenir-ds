/* Service Worker：讓第二次開啟更快，也能離線使用
 * - vendor/pyodide/（約 10 MB 的 Python 執行環境）：第一次下載後存進快取，之後直接用快取
 * - 其他檔案（畫面、Python 程式、翻譯）：先上網拿最新版，沒網路時才用快取 → 更新網站後馬上生效 */
const VENDOR = 'pyodide-314.0.8', APP = 'souvenir-app-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VENDOR && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.includes('/vendor/pyodide/')) {
    e.respondWith(caches.open(VENDOR).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(APP).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(hit => hit || Response.error())));
});
