// Erranti senza rete. Pagina e dati: prima la rete, poi la copia salvata. Mappe: prima la copia salvata.
// Cambia il numero di MAPPE quando rigeneri le mappe. Le memorie di altre app sullo stesso dominio non vengono toccate.
const BASE = 'erranti-base-1', MAPPE = 'erranti-mappe-1';
const FILE = ['./', 'index.html', 'stile.css', 'dati.js', 'app.js', 'esopianeti.csv', 'manifest.webmanifest', 'icone/192.png', 'font/schibsted-grotesk-latin.woff2', 'font/schibsted-grotesk-latin-ext.woff2'];
const MONDI = 'terra luna marte venere mercurio giove saturno urano nettuno plutone caronte cerere fobos deimos io europa ganimede callisto mimas encelado teti dione rea titano giapeto miranda ariel umbriel titania oberon tritone'.split(' ');

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(BASE)).addAll(FILE.map(f => new Request(f, { cache: 'reload' })));
  const m = await caches.open(MAPPE); await Promise.allSettled([...MONDI.map(n => n + '-p'), 'saturno-a'].map(async n => { const u = `mappe/${n}.jpg`; if (!await m.match(u)) await m.add(u); })); // un'anteprima persa non blocca il resto
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('erranti-') && k !== BASE && k !== MAPPE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(u.pathname.includes('/mappe/') ? mappa(e.request) : fresca(e));
});
async function mappa(r) {
  const m = await caches.open(MAPPE), c = await m.match(r, { ignoreSearch: true }); if (c) return c;
  const n = await fetch(r); if (n.ok) m.put(r, n.clone()).catch(() => {}); return n;
}
async function fresca(e) {
  const b = await caches.open(BASE), chiave = e.request.mode === 'navigate' ? './' : e.request;
  const rete = fetch(e.request, e.request.mode === 'navigate' ? {} : { cache: 'no-cache' }).then(async n => { if (n.ok) await b.put(chiave, n.clone()).catch(() => {}); return n; });
  e.waitUntil(rete.catch(() => {}));
  const copia = await b.match(chiave, { ignoreSearch: true }); if (!copia) return rete;
  return Promise.race([rete.then(n => n.ok ? n : copia).catch(() => copia), new Promise(f => setTimeout(f, 4000, copia))]); // rete lenta: dopo 4 secondi basta la copia
}
