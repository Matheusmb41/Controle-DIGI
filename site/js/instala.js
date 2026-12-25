// O que faz do site um aplicativo: guarda-se no aparelho para abrir logo e sem rede, atualiza-se sozinho e pinta a barra do relógio.

// Quando sai uma versão nova, sw.js guarda-a inteira e só depois a põe a uso. Se ele ainda não tocou em nada recarrega-se logo;
// se está a meio de alguma coisa, espera-se que saia do aplicativo
export function instala() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  const havia = sw.controller;
  let mexeu = false;
  ['pointerdown', 'keydown'].forEach((k) => addEventListener(k, () => { mexeu = true; }, { once: true, capture: true }));
  sw.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {}); // sem ele o aplicativo funciona na mesma, só não abre sem rede
  if (havia) sw.addEventListener('controllerchange', () => {
    if (!mexeu || document.hidden) return location.reload();
    document.addEventListener('visibilitychange', () => location.reload(), { once: true });
  }, { once: true });
}

// A barra do relógio toma a cor do topo da tela. O theme-color serve ao Android e aos iPhones mais antigos;
// desde o iOS 26, o aplicativo na tela de início tira a cor de uma faixa fixa que apareça no topo
let cor = '';
export function pintaTopo(palco) {
  const fundo = (el) => getComputedStyle(el).backgroundColor, main = palco.querySelector('main');
  const nova = main && [main.firstElementChild, main, palco].map(fundo).find((x) => x !== 'rgba(0, 0, 0, 0)');
  if (!nova || nova === cor) return;
  cor = nova;
  document.querySelector('meta[name=theme-color]').content = cor;
  if (!navigator.standalone) return;
  const faixa = document.createElement('div');
  faixa.style.cssText = `position:fixed;inset:0 0 auto;height:8px;background:${cor}`;
  document.body.append(faixa);
  requestAnimationFrame(() => requestAnimationFrame(() => faixa.remove()));
}
