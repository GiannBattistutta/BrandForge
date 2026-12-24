// Abre sem internet: guarda telas visitadas, letras e desenhos. Nunca guarda /api (dados da conta) nem votação (/v), que pode ser apagada.
const V = "bf-3";
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(["/", "/criar", "/entrevista", "/propostas", "/editor", "/kit/icons.json?v=3"])).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || /^\/(api|v)\//.test(u.pathname)) return;
  const keep = (res) => { if (res.ok && !res.redirected) { const c = res.clone(); caches.open(V).then((x) => x.put(r.mode === "navigate" ? u.pathname : r, c)); } return res; };
  if (/^\/(fonts|kit|icons|_next\/static)\//.test(u.pathname)) e.respondWith(caches.match(r).then((h) => h || fetch(r).then(keep)));
  else if (r.mode === "navigate") e.respondWith(fetch(r).then(keep).catch(() => caches.match(u.pathname).then((h) => h || caches.match("/"))));
});
