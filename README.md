# Controle

Aplicativo pessoal para dar produção de cabo e registar a carrinha. Abre em https://matheusmb41.github.io/Controle-DIGI/ e só funciona com o acesso do dono.

Aqui está só o código. Os lançamentos, os mapas e o acesso ficam na base, e nada disso pode entrar neste repositório.

## O que há em cada pasta

- `site/`: o aplicativo, tal como vai para a internet. Sem instalação nem compilação.
  - `js/app.js`: que tela se vê e o que cada botão faz.
  - `js/telas.js`: as telas.
  - `js/contas.js`: todas as contas.
  - `js/mapa.js` e `js/carta.js`: o mapa do cabo, a ler e a desenhar.
  - `js/dados.js`: gravar, a fila de quando não há rede e a cópia no aparelho.
  - `js/nuvem.js` e `js/config.js`: a ligação à base.
  - `js/instala.js` e `sw.js`: abrir sem rede e atualizar sozinho.
- `base/`: o que se corre no Supabase para montar a base.
- `ferramentas/versao.mjs`: dá um número a cada versão. Corre sozinho ao publicar.

## Mudar o aplicativo

Cada mudança no ramo `main` é publicada em cerca de um minuto. O celular recebe a versão nova da vez seguinte em que o aplicativo se abrir com rede.

## Montar tudo de novo

1. Criar um projeto no Supabase e correr `base/esquema.sql`.
2. Criar o acesso com `base/acesso.sql`. Só pode haver um: depois dele, a base recusa contas novas.
3. Pôr o endereço e a chave pública em `site/js/config.js`, e o endereço também em `site/index.html`.
4. No GitHub, em Settings, Pages, escolher GitHub Actions.
