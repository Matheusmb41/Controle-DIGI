// Os dados que a tela mostra. Vivem só na memória desta página: ao recarregar volta tudo ao exemplo, e nada sai do aparelho.
import { porChegada } from './contas.js';
import { exemplo } from './exemplo.js';

const semId = ({ id, ...resto }) => resto;

export class Dados {
  constructor() { this.base = exemplo(); } // { bobines, dias, abast, mapas: Map de id para documento; matricula, trajetos }

  ve(col, id) { return this.base[col].get(id) || null; }
  lista(col) { return [...this.base[col]].map(([id, doc]) => ({ ...doc, id })); }
  estado() {
    const { matricula, trajetos, mapas } = this.base;
    return { bobines: this.lista('bobines').sort(porChegada), dias: this.lista('dias'), abast: this.lista('abast'), mapas: Object.fromEntries(mapas), matricula, trajetos };
  }

  // mudancas: [{ col, id, doc }], com doc null para apagar. Devolve o que é preciso gravar para voltar atrás
  grava(mudancas) {
    return mudancas.map(({ col, id, doc }) => {
      const antes = this.ve(col, id);
      if (doc) this.base[col].set(id, { ...semId(doc), em: performance.now() }); else this.base[col].delete(id);
      return { col, id, doc: antes };
    }).reverse();
  }
}
