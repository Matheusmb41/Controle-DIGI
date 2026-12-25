// O tema segue o do celular. Decide-se aqui, antes de tudo, para a tela já aparecer na cor certa
document.documentElement.dataset.tema = matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
