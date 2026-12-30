// Stip: de app start ook zonder verbinding; gegevens komen altijd live.
const V = 'mijn-v101', N = '?v=101';
// Alles wat het beginscherm nodig heeft, in één keer klaargezet: anders is de app na een nieuwe versie zonder verbinding leeg.
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', ...['app.css', 'config.js', 'app.js', 'stip/stip-app.js', 'stip/ics.js', 'stip/voorlezen.js', 'stip/stip3d.js', 'icons/stip.png'].map((x) => '/' + x + N), '/stip/three-0.170.min.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => /^mijn-/.test(k) && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Van het net, en alleen een goed antwoord bewaren (geen foutpagina)
const haal = async (e, sleutel) => {
  const r = await fetch(e.request, { cache: 'no-cache' });
  if (r.ok && r.status === 200) { const c = r.clone(); e.waitUntil(caches.open(V).then((ca) => ca.put(sleutel, c)).catch(() => {})); }
  return r;
};
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/lost-islands/')) return;   // het grote spel niet ook nog in deze opslag
  if (e.request.mode === 'navigate') {
    // Een pagina: van het net, maar bij slecht bereik na 3 seconden wat we al hebben
    const sleutel = u.pathname.replace(/index\.html$/, ''), net = haal(e, sleutel);
    e.respondWith(caches.match(sleutel).then((oud) => oud ? Promise.race([net.catch(() => oud), new Promise((k) => setTimeout(k, 3000, oud))]) : net));
    e.waitUntil(net.catch(() => {}));
  } else if (u.searchParams.has('v') || /\/three-[\d.]+min\.js$/.test(u.pathname)) {
    // Bestand met versienummer: meteen uit de opslag, op de achtergrond controleren
    e.respondWith(caches.match(e.request).then((oud) => { const net = haal(e, e.request); if (!oud) return net; e.waitUntil(net.catch(() => {})); return oud; }));
  } else e.respondWith(haal(e, e.request).catch(() => caches.match(e.request).then((m) => m || Response.error())));
});
