// A vitrine não se guarda no aparelho, mas a versão de teste guardava-se, para abrir sem rede. Quem a tem recebe este ficheiro,
// que apaga o que ela guardou, se retira e abre a vitrine. Tem de ficar aqui enquanto houver aparelhos com a versão de teste
self.addEventListener('install', (e) => e.waitUntil((async () => {
  await fetch(self.registration.scope, { cache: 'reload' }); // o navegador também pode ter a página antiga
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const nome of await caches.keys()) if (nome.startsWith('digi-')) await caches.delete(nome);
  await self.registration.unregister();
  for (const janela of await self.clients.matchAll({ type: 'window' })) janela.navigate(janela.url).catch(() => {});
})()));
