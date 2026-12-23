// Garde le jeu sur le téléphone : ouverture rapide et partie sans réseau. FICHIERS = { chemin: empreinte }, rempli par tools/build.mjs
const FICHIERS = /*FICHIERS*/{}, NOM = 'bois-labbe';
const cle = (p) => p + '?e=' + FICHIERS[p];
const prendre = async (p) => { const r = await fetch(p === '/index.html' ? '/' : p, { cache: 'no-cache' }); if (r.ok && !r.redirected) await (await caches.open(NOM)).put(cle(p), r.clone()); return r; };
self.addEventListener('install', (e) => e.waitUntil(Promise.all(['/index.html', '/game.js'].map(prendre))));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(NOM), bons = new Set(Object.keys(FICHIERS).map(cle));
  for (const r of await c.keys()) { const u = new URL(r.url); if (!bons.has(u.pathname + u.search)) await c.delete(r); }
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname); if (!FICHIERS[p]) return;
  e.respondWith((async () => (await (await caches.open(NOM)).match(cle(p))) || prendre(p))());
});
self.addEventListener('message', (e) => { if (e.data !== 'tout') return; const dire = (m) => e.source?.postMessage(m);
  e.waitUntil((async () => { const c = await caches.open(NOM), L = Object.keys(FICHIERS); let n = 0; for (const p of L) { try { if (!(await c.match(cle(p)))) await prendre(p); n++; } catch {} } dire({ gardes: n, sur: L.length }); })());
});
