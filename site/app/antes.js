// A versão de teste pedia entrada e guardava dados no aparelho. Quem a abriu fica sem eles ao abrir a vitrine; a parte que abria sem rede sai com sw.js.
export function esqueceTeste() {
  try {
    ['digi.sessao', 'digi.rascunhos'].forEach((k) => localStorage.removeItem(k));
    if (localStorage.getItem('digi.fila') === '[]') localStorage.removeItem('digi.fila'); // com lançamentos que não chegaram a sair do aparelho, não se mexe
  } catch { /* sem armazenamento, não há nada para limpar */ }
}
