# Controle, vitrine

Aplicativo de celular para dar produção de cabo de fibra e registar a carrinha: https://matheusmb41.github.io/Controle-DIGI/

**Todos os dados são inventados**: bobines, cabos, tickets, trajetos, matrícula, consumos e mapas. Os mapas ficam no meio do mar.

Pode mexer-se em tudo à vontade. Não há login nem base de dados, nada sai do aparelho, e ao recarregar a página volta tudo ao princípio.

## O que há aqui

O site está em `site/`, tal como vai para a internet, sem instalação nem compilação.

- `app/exemplo.js`: os dados inventados, com datas contadas para trás a partir de hoje.
- `app/dados.js`: guarda na memória da página o que se lança.
- `app/app.js`: que tela se vê e o que cada botão faz.
- `app/telas.js`: as telas.
- `app/contas.js`: todas as contas.
- `app/mapa.js` e `app/carta.js`: o mapa do cabo, a ler e a desenhar.
- `app/excel.js` e `app/arquivos.js`: a cópia em Excel e os arquivos que se baixam.
- `app/antes.js` e `sw.js`: limpam o que a versão de teste, que pedia login, deixou nos aparelhos que a abriram.

Cada mudança no ramo `main` é publicada em cerca de um minuto. Dados verdadeiros nunca entram aqui.

Para experimentar no computador: `python3 -m http.server -d site`.
