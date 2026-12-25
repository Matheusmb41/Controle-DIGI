// Guarda o aplicativo inteiro no aparelho, para abrir logo e sem rede. As duas linhas seguintes são escritas por ferramentas/versao.mjs ao publicar.
const VERSAO = '';
const FICHEIROS = {};

const NOME = 'digi-site-' + VERSAO;

// Uma versão nova só entra inteira: se um ficheiro vier trocado ou faltar, fica a que estava e tenta-se noutra altura
self.addEventListener('install', (e) => e.waitUntil((async () => {
  if (!VERSAO) throw new Error('Falta correr ferramentas/versao.mjs');
  const guarda = await caches.open(NOME);
  try {
    await guarda.addAll(Object.entries(FICHEIROS).map(([f, integrity]) => new Request(f, { integrity, cache: 'reload' })));
  } catch (x) { await caches.delete(NOME); throw x; }
  await self.skipWaiting();
})()));

// Só apaga as versões antigas dele: a cópia dos dados mora noutro sítio e fica
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const nome of await caches.keys()) if (nome.startsWith('digi-site-') && nome !== NOME) await caches.delete(nome);
  await self.clients.claim();
})()));

// O que é do site vem do aparelho; a base responde sempre pela rede
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const guarda = await caches.open(NOME);
    return (await guarda.match(request.mode === 'navigate' ? 'index.html' : request, { ignoreSearch: true })) || fetch(request);
  })());
});
