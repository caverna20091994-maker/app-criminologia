// Service worker: guarda o app no celular para funcionar sem internet.
// Ao mudar qualquer arquivo, aumente a versão abaixo para os alunos receberem a atualização.
const VERSAO = 'crim-v3';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Rede primeiro (pega a versão nova); sem internet, usa a cópia guardada.
self.addEventListener('fetch', e => {
  // Só guarda os arquivos do próprio app; login e questões do Supabase vão sempre pela rede.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
