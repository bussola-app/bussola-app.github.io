/* Bússola: service worker. Rede primeiro (sempre a versão mais nova quando há internet);
   sem internet, usa a última cópia guardada. Só cuida dos arquivos do próprio app:
   cotações, Supabase, fontes e a página /especialistas/ seguem direto para a rede. */
const VERSAO = "bussola-v8";
const BASE = ["./", "index.html", "app.css", "app.js", "relatorio.js", "balancete.js", "demonstracoes.js", "calculadoras.js", "escalas.js", "agenda.js", "manifest.webmanifest",
  "icones/icone-192.png", "icones/icone-512.png", "icones/apple-touch-icon.png", "icones/favicon-48.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/especialistas") || u.pathname.startsWith("/testes")) return;
  e.respondWith(fetch(r).then(resp => {
    if (resp.ok) { const cp = resp.clone(); caches.open(VERSAO).then(c => c.put(r, cp)); }
    return resp;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(c => c || (r.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
