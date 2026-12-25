// Dados do aplicativo. Cada bobine, dia, abastecimento e mapa é um documento na base.
// O que se lança entra primeiro numa fila neste aparelho e só sai dela depois de a base confirmar. Assim, se a rede falhar, nada se perde.
// Fica aqui também uma cópia do que a base tem: o aplicativo abre logo, mesmo sem rede.
import { escreve, escreveCopia, le, leCopia } from './aparelho.js';
import { porChegada } from './contas.js';
import { entrou, pede, sai } from './nuvem.js';

const COLECOES = ['bobines', 'dias', 'abast', 'mapas', 'ajustes'];
const GUARDADA = 'digi.fila';
const PAGINA = 1000; // a base não dá mais do que isto de cada vez

const semId = ({ id, ...resto }) => resto;
const vazia = () => Object.fromEntries(COLECOES.map((col) => [col, new Map()]));

export class Dados {
  // aoMudar(estado) corre sempre que a tela tem de mudar. aoChocar(pedido) corre quando a mesma coisa já tinha mudado noutro aparelho
  constructor(aoMudar, aoChocar) {
    this.aoMudar = aoMudar;
    this.aoChocar = aoChocar;
    this.base = vazia();
    this.ate = ''; // a hora da última mudança que já se recebeu, no relógio da base
    this.fila = le(GUARDADA) || []; // { k, col, id, de: versão que substitui, para: documento ou null, em }
    this.situacao = entrou() ? 'abrindo' : 'entrar'; // 'entrar' | 'abrindo' | 'pronto'
    this.demora = false;
    this.problema = ''; // '' | 'rede' | 'parada' | 'recusado'
    this.falhas = 0;
    this.gravadas = 0;
  }

  // Corre ao abrir o aplicativo e outra vez depois de entrar
  async abre() {
    if (!this.vigia) {
      this.vigia = setInterval(() => { if (!document.hidden) this.acerta(); }, 60000);
      ['online', 'focus'].forEach((k) => window.addEventListener(k, () => this.acerta()));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.acerta(); });
    }
    if (!entrou()) return;
    if (this.situacao === 'entrar') this.situacao = 'abrindo';
    this.relogio = setTimeout(() => { this.demora = true; this.avisa(); }, 10000);
    const copia = await leCopia();
    if (copia && this.situacao === 'abrindo') {
      this.ate = copia.ate;
      COLECOES.forEach((col) => { this.base[col] = new Map(copia.base[col]); });
      this.pronto();
    }
    this.avisa();
    return this.acerta();
  }
  pronto() { clearTimeout(this.relogio); this.demora = false; this.situacao = 'pronto'; }

  // Manda o que falta mandar e vai buscar o que mudou noutro aparelho
  async acerta() { await this.envia(); await this.traz(); }

  async traz() {
    if (this.aTrazer || !entrou()) return;
    this.aTrazer = true;
    try {
      let linhas, vez;
      // Se entretanto se gravou alguma coisa, o que veio já pode estar velho
      do { vez = this.gravadas; linhas = await this.novidades(); } while (vez !== this.gravadas);
      if (!entrou()) return; // saiu entretanto
      const outras = linhas.filter(({ col, id, doc }) => {
        const la = this.base[col], antes = la && la.get(id);
        if (!la || (doc ? antes && antes.v === doc.v && antes.em === doc.em : !antes)) return false;
        return doc ? la.set(id, doc) : la.delete(id);
      });
      if (linhas.length) this.ate = linhas[linhas.length - 1].mudou;
      if (outras.length) this.paraCopia();
      if (!this.fila.length) { this.falhas = 0; this.problema = ''; }
      this.pronto();
      this.avisa();
    } catch (e) { this.falhou(e); } finally { this.aTrazer = false; }
  }
  // Tudo ou, se já se recebeu alguma coisa, só o que mudou desde aí. Volta um minuto atrás, para nada escapar entre duas gravações ao mesmo tempo
  async novidades() {
    const desde = this.ate && '&mudou=gte.' + new Date(Date.parse(this.ate) - 60000).toISOString(), tudo = [];
    let pagina;
    do { pagina = await pede(`/rest/v1/registos?select=col,id,doc,mudou&order=mudou,col,id&limit=${PAGINA}&offset=${tudo.length}${desde}`); tudo.push(...pagina); } while (pagina.length === PAGINA);
    return tudo;
  }
  paraCopia() { return escreveCopia({ ate: this.ate, base: Object.fromEntries(COLECOES.map((col) => [col, [...this.base[col]]])) }); }

  // Um documento como a tela o vê: o da base, com o que ainda está na fila por cima
  ve(col, id) {
    const p = this.fila.filter((x) => x.col === col && x.id === id).pop();
    return p ? p.para : this.base[col].get(id) || null;
  }
  lista(col) {
    const tudo = new Map(this.base[col]);
    this.fila.forEach((p) => { if (p.col === col) p.para ? tudo.set(p.id, p.para) : tudo.delete(p.id); });
    return [...tudo].map(([id, doc]) => ({ ...doc, id }));
  }
  estado() {
    const velhos = this.fila.filter((p) => Date.now() - p.em > 2500).length;
    return {
      bobines: this.lista('bobines').sort(porChegada), dias: this.lista('dias'), abast: this.lista('abast'), mapas: Object.fromEntries(this.lista('mapas').map((m) => [m.id, m])), ajustes: this.ve('ajustes', 'geral') || {},
      situacao: this.situacao, demora: this.demora, porEnviar: this.problema || velhos || this.situacao === 'entrar' ? this.fila.length : 0, problema: this.problema,
    };
  }
  avisa() { this.aoMudar(this.estado()); }

  // mudancas: [{ col, id, doc }], com doc null para apagar. Devolve o que é preciso gravar para voltar atrás
  grava(mudancas) {
    const volta = mudancas.map(({ col, id }) => { const antes = this.ve(col, id); return { col, id, doc: antes ? { ...antes, id } : null }; });
    const novos = mudancas.map(({ col, id, doc }) => {
      const antes = this.ve(col, id), de = antes ? antes.v : 0;
      const p = { k: Math.random(), col, id, de, para: doc ? { ...semId(doc), v: de + 1, em: Date.now() } : null, em: Date.now() };
      this.fila.push(p);
      return p;
    });
    escreve(GUARDADA, [...(le(GUARDADA) || []), ...novos]);
    setTimeout(() => { if (this.fila.length) this.avisa(); }, 3000);
    this.envia();
    return volta.reverse();
  }

  async envia() {
    if (this.aEnviar || !this.fila.length || !entrou()) return;
    clearTimeout(this.outraVez);
    this.aEnviar = true;
    try {
      while (this.fila.length) {
        const p = this.fila[0], { feito, doc } = await pede('/rest/v1/rpc/grava', { p_col: p.col, p_id: p.id, p_de: p.de, p_doc: p.para }), fica = feito ? p.para : doc;
        this.gravadas++;
        if (fica) this.base[p.col].set(p.id, fica); else this.base[p.col].delete(p.id);
        // Se mudou noutro aparelho vale o que lá está, e quem lançou é avisado
        this.tira(feito ? (x) => x.k === p.k : (x) => x.col === p.col && x.id === p.id);
        if (!feito) this.aoChocar(p);
      }
      this.falhas = 0;
      this.problema = '';
      this.paraCopia();
      this.avisa();
    } catch (e) {
      this.falhou(e);
    } finally {
      this.aEnviar = false;
    }
  }
  // A fila guardada é de todas as janelas abertas neste aparelho: cada uma só tira o que já enviou
  tira(sai) {
    this.fila = this.fila.filter((x) => !sai(x));
    const resto = (le(GUARDADA) || []).filter((x) => !sai(x));
    escreve(GUARDADA, resto.length ? resto : null);
  }

  falhou(e) {
    if (!e.code) console.error(e);
    clearTimeout(this.outraVez);
    if (e.code === 'saiu') { clearTimeout(this.relogio); this.demora = false; this.problema = ''; this.situacao = 'entrar'; return this.avisa(); }
    this.problema = e.code || 'rede';
    const abrindo = this.situacao === 'abrindo';
    if (abrindo) this.demora = true;
    if (this.problema !== 'recusado' && (abrindo || this.fila.length)) this.outraVez = setTimeout(() => this.acerta(), Math.min(30000, 2000 * 2 ** this.falhas++));
    if (this.problema === 'rede' && !this.fila.length) this.problema = ''; // sem nada por mandar, não há de que avisar
    this.avisa();
  }

  // Sai deste aparelho e não deixa cá nada. Só com tudo mandado
  async fecha() {
    clearTimeout(this.outraVez);
    this.base = vazia();
    this.ate = '';
    this.situacao = 'entrar';
    this.problema = '';
    this.avisa();
    await Promise.all([sai(), escreveCopia(null)]);
  }
}
