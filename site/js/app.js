// O aplicativo: que tela se vê, o que cada botão faz e como se passa de uma tela para outra.
import { h, render, Component } from '../vendor/preact.js';
import { escreve, le } from './aparelho.js';
import { Dados } from './dados.js';
import { copia } from './excel.js';
import { instala, pintaTopo } from './instala.js';
import { chaveMapa, deArquivo, paraBaixar } from './mapa.js';
import { entra } from './nuvem.js';
import { Barra, PorGuardar, Recado, TELAS, fecha, html, temAbas } from './telas.js';
import {
  bobineNova, chave, comCorte, comSigla, comTicket, depoisDeApagar, devolvida, emUsoDeNovo, finalizada, hoje, mesDe, n, naBobine, paraAbast, paraCorte, paraDia, pendentes, saldo, semCorte, semTicket, soNumeros, verAbast, verCorte, verDevolver, verKm, verNova,
  verVoltar,
} from './contas.js';

const FORMULARIOS = ['nova', 'corte', 'devolver', 'voltar', 'km', 'abast'];
const DA_BOBINE = ['bobine', 'corte', 'feito', 'devolver', 'voltar'];
const RASCUNHOS = 'digi.rascunhos';
const parado = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// O tema segue o do celular. A lua troca na hora e vale até o celular mudar de tema
const temaDoCelular = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro');
// O que se limpa ao mudar de tela
const LIMPA = { edit: null, acabou: '', tentou: false, mexeu: false, toast: null, tk: null, mudaTk: false, limpo: '', erroMapa: '', tracar: true, quieto: false };
const INICIO = { tela: 'inicio', pilha: [] };
const AC = { usuario: '', senha: '', ver: false, erro: '', espera: false };
const novoId = (data) => data + '-' + Date.now().toString(36);
const texto = (v) => (v ? String(v) : '');

class App extends Component {
  constructor() {
    super();
    this.refPalco = (el) => { this.palco = el; };
    this.refId = (el) => { this.elId = el; };
    this.dados = new Dados((e) => { if (this.aTrocar) this.porVer = true; else this.setState(e); }, (p) => this.chocou(p));
    // id é a bobine aberta e k o corte aberto; edit diz o que se está a corrigir e f guarda o que se escreve no formulário.
    // tk é o ticket que se está a escrever, ou null se ainda não mexeu; mudaTk diz que é para trocar o que já lá estava e limpo a produção que acabou de o receber
    // tracar: o cabo desenha-se à vista quando o mapa aparece. quieto: a tela já lá estava antes de abrir o mapa, e as animações não se repetem
    // ac é o que se escreve para entrar
    const s = { tela: 'inicio', pilha: [], id: null, k: null, ...LIMPA, f: {}, aba: 'u', busca: '', seg: 'prod', fo: 0, mes: null, recuo: 0, tema: temaDoCelular(), ac: AC };
    this.state = { ...s, ...this.porOndeComeca(), ...this.dados.estado() };
  }

  // Um formulário que ficou a meio volta como estava, durante 12 horas. A ligação pode dizer onde entrar (#km, #abastecimento…): é assim que o widget chega aqui
  porOndeComeca() {
    const meios = Object.values(le(RASCUNHOS) || {}).filter((r) => Date.now() - r.em < 432e5).sort((x, y) => y.em - x.em), pilha = [{ tela: 'inicio' }];
    const [meio, vazio] = {
      '#producao': ['corte', INICIO],
      '#km': ['km', { tela: 'km', pilha, f: this.kmVazio() }],
      '#abastecimento': ['abast', { tela: 'abast', pilha, f: this.abastVazio() }],
      '#cadastrar': ['nova', { tela: 'nova', pilha, f: this.novaVazia() }],
      '#devolver': ['devolver', { tela: 'qual', pilha }],
      '#bobines': ['', { tela: 'bobines', pilha: [] }],
      '#estatisticas': ['', { tela: 'stats', pilha: [] }],
    }[location.hash] || [];
    return (vazio ? meios.find((r) => r.tela === meio && !r.edit) || vazio : meios[0]) || INICIO;
  }
  // Ao sair da tela por onde se entrou, a ligação fica limpa: assim o mesmo atalho funciona outra vez, e recarregar não abre o formulário de novo
  limpaLigacao() { if (location.hash) location.replace(location.pathname + location.search + '#'); }
  instantaneo() { const { tela, pilha, id, k, edit, acabou, tentou, mexeu, tk, mudaTk, f, aba, busca, seg, fo, mes, recuo } = this.state; return { tela, pilha, id, k, edit, acabou, tentou, mexeu, tk, mudaTk, f, aba, busca, seg, fo, mes, recuo }; }

  componentDidMount() {
    const segue = () => this.setState({ tema: temaDoCelular() });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', segue);
    addEventListener('hashchange', () => { if (!location.hash) return; this.meio = ''; this.setState({ ...LIMPA, ...this.porOndeComeca() }); });
    // À meia-noite o dia muda, mesmo com o aplicativo aberto
    this.dia = hoje();
    const outroDia = () => { if (this.dia !== hoje()) { this.dia = hoje(); this.forceUpdate(); } };
    setInterval(outroDia, 60000);
    document.addEventListener('visibilitychange', outroDia);
    instala();
    pintaTopo(this.palco);
    this.dados.abre();
  }

  componentDidUpdate() {
    const { tema, tela, mexeu } = this.state;
    document.documentElement.dataset.tema = tema;
    if (!this.aTrocar) pintaTopo(this.palco);
    // Guarda o formulário que está a meio e esquece-o quando se sai dele
    const meio = mexeu && FORMULARIOS.includes(tela) ? tela : '';
    if (meio) escreve(RASCUNHOS, { ...le(RASCUNHOS), [meio]: { ...this.instantaneo(), em: Date.now() } });
    if (this.meio && this.meio !== meio) escreve(RASCUNHOS, { ...le(RASCUNHOS), [this.meio]: undefined });
    this.meio = meio;
    if (this.trocou) { const f = this.trocou; this.trocou = null; this.aTrocar = false; f(); }
    if (this.porVer && !this.aTrocar) { this.porVer = false; this.setState(this.dados.estado()); }
    // O mapa aberto foi retirado noutro aparelho: já é a produção que está à vista, e voltar tem de sair dela
    if (tela === 'mapa' && this.qualTela() === 'feito') { const pilha = [...this.state.pilha], { topo, lado, ...v } = pilha.pop() || INICIO; this.setState({ ...v, pilha }); }
  }

  bobine(id = this.state.id) { return this.state.bobines.find((b) => b.id === id); }
  mapa(b, c) { return this.state.mapas[chaveMapa(b.id, c.k)]; }

  // ---------- Navegação ----------
  // Toda a troca de tela passa por aqui. mov: 'entra' avança, 'sai' volta, 'dir' e 'esq' andam entre as abas, 'fica' muda dentro da tela, 'tema' espalha a cor.
  // A bobine que está nas duas telas viaja de uma para a outra, e o mapa também. depois() corre com a tela nova já montada
  passa(novo, mov, depois) {
    if (novo.tela || 'toast' in novo) this.trava();
    if (novo.tela) { this.limpaLigacao(); novo = { ...LIMPA, ...novo }; }
    this.aTrocar = true; // até a tela nova estar montada, o que chegar da base espera
    const troca = () => new Promise((ok) => {
      const antes = this.trocou;
      this.trocou = () => { if (antes) antes(); if (novo.tela) this.chega(); if (depois) depois(); ok(); };
      this.setState({ ...novo, ...this.dados.estado() });
    });
    const raiz = document.documentElement, palco = this.palco, de = this.state;
    if (parado()) return void troca();
    const mapa = de.tela === 'mapa' || novo.tela === 'mapa', id = mapa || (mov !== 'entra' && mov !== 'sai') ? '' : DA_BOBINE.includes(de.tela) ? de.id : DA_BOBINE.includes(novo.tela) ? novo.id : '';
    const limpa = () => palco.querySelectorAll('[data-bobine], [data-mapa]').forEach((x) => { x.style.viewTransitionName = ''; });
    const marca = () => {
      const p = palco.getBoundingClientRect(), nome = mapa ? 'mapa' : 'bobine';
      const d = (mapa || id) && [...palco.querySelectorAll(`[data-${nome}]`)].find((x) => { const q = x.getBoundingClientRect(); return (mapa || x.dataset.bobine === id) && q.right > p.left && q.left < p.right && q.bottom > p.top && q.top < p.bottom; });
      if (d) d.style.viewTransitionName = nome;
    };
    const vez = (this.vez = {}), acaba = () => { if (this.vez === vez) { delete raiz.dataset.mov; limpa(); pintaTopo(palco); } };
    raiz.dataset.mov = mov;
    raiz.style.setProperty('--larg', palco.clientWidth + 'px');
    if (!document.startViewTransition) { troca(); setTimeout(acaba, 400); return; }
    limpa();
    marca();
    const v = document.startViewTransition(() => troca().then(marca));
    v.ready.catch(() => {});
    v.finished.then(acaba, acaba);
  }
  // Um segundo toque seguido era para o botão que já saiu, não para o que apareceu no lugar dele
  trava() {
    const p = this.palco.style;
    p.pointerEvents = 'none';
    clearTimeout(this.destrava);
    this.destrava = setTimeout(() => { p.pointerEvents = ''; }, 350);
  }
  // Quem usa teclado ou leitor de tela começa no princípio da tela nova
  chega() { const m = this.palco.querySelector('main'); m.tabIndex = -1; m.focus({ preventScroll: true }); }

  // Onde a tela estava rolada, para a encontrar igual ao voltar
  onde() { const m = this.palco.querySelector('main'), l = this.palco.querySelector('.fila'); return { topo: m ? m.scrollTop : 0, lado: l ? l.scrollLeft : 0 }; }
  rola(topo, lado) { const m = this.palco.querySelector('main'), l = this.palco.querySelector('.fila'); if (m) m.scrollTop = topo; if (l) l.scrollLeft = lado; }

  ir(tela, mais, depois) { const { tela: de, id, k, acabou, tk, mudaTk, pilha } = this.state; this.passa({ pilha: [...pilha, { tela: de, id, k, acabou, tk, mudaTk, ...this.onde() }], tela, ...mais }, 'entra', depois); }
  aba(tela) {
    const ordem = { inicio: 0, qual: 0, semTicket: 0, bobines: 1, bobine: 1, carrinha: 2, stats: 3 }, de = ordem[this.state.tela], para = ordem[tela];
    this.passa({ pilha: [], tela, busca: '', mes: null, recuo: 0 }, this.state.tela === tela ? 'fica' : de == null || de === para ? 'sai' : para > de ? 'dir' : 'esq');
  }
  volta(mais) {
    const pilha = [...this.state.pilha], { topo = 0, lado = 0, ...v } = pilha.pop() || { tela: 'inicio' }, doMapa = this.state.tela === 'mapa';
    this.passa({ ...v, pilha, tracar: !doMapa, quieto: doMapa, ...mais }, 'sai', () => this.rola(topo, lado));
  }

  // Grava e mostra a faixa com Anular
  guarda(txt, mudancas, mais, mov = 'sai') {
    if (this.aTrocar) return; // segundo toque no mesmo botão
    const volta = this.dados.grava(mudancas);
    this.passa({ ...mais, toast: { txt, volta } }, mov);
  }
  anula() { if (this.aTrocar) return; this.dados.grava(this.state.toast.volta); this.passa({ toast: null, tracar: true }, 'fica'); }
  chocou(p) {
    const b = p.col === 'bobines' && (p.para || this.dados.ve(p.col, p.id));
    this.setState({ toast: { txt: p.col === 'mapas' ? 'O mapa mudou noutro aparelho' : (b ? b.lote + ' mudou' : 'Mudou') + ' noutro aparelho. Lance outra vez' } });
  }

  // ---------- Formulários ----------
  f(k, v) { this.setState((s) => ({ f: { ...s.f, [k]: v }, mexeu: true })); }
  campo(k, val = this.state.f[k] ?? '') { return { value: val, onInput: (e) => this.f(k, e.target.value), onKeyDown: fecha }; }
  usaSigla(p) { this.f('id', comSigla(p, this.state.f.id)); this.elId.focus(); }
  // Cada campo diz o que lhe falta, e a tela vai até ao primeiro se ele não estiver à vista
  falta() {
    this.setState({ tentou: true }, () => {
      const m = this.palco.querySelector('main'), x = m.querySelector('[role=alert]');
      if (!x) return;
      const alto = x.getBoundingClientRect().top - m.getBoundingClientRect().top;
      if (alto < 60 || alto > m.clientHeight - 40) m.scrollTo({ top: m.scrollTop + alto - m.clientHeight / 2, behavior: parado() ? 'auto' : 'smooth' });
    });
  }

  // ---------- Bobines ----------
  novaVazia() { return { fo: 0, adss: false, lote: '', tot: '' }; }
  novaBobine() { this.ir('nova', { f: this.novaVazia() }); }
  corrigirBobine(b) { this.ir('nova', { id: b.id, edit: b.id, f: { fo: b.fo, adss: b.adss, lote: b.lote, tot: String(b.tot) } }); }
  daBobine(b) { return { tela: 'bobine', id: b.id, aba: b.st, pilha: [{ tela: 'bobines' }] }; }
  mudaBobine(txt, b, mov) { this.guarda(txt, [{ col: 'bobines', id: b.id, doc: b }], this.daBobine(b), mov); }

  cadastrar(produz) {
    const { f, bobines } = this.state, v = verNova(bobines, f, null);
    if (v.ordem.length) return this.falta();
    if (this.aTrocar) return;
    const c = chave(v.lote), b = bobineNova(v, f, this.dados.ve('bobines', c) ? novoId(c) : c), mudancas = [{ col: 'bobines', id: b.id, doc: b }];
    if (!produz) return this.guarda('Bobine ' + v.lote + ' cadastrada', mudancas, { tela: 'bobines', aba: 'u', busca: '', pilha: [] });
    this.dados.grava(mudancas);
    this.passa({ tela: 'corte', id: b.id, pilha: [{ tela: 'inicio' }], f: this.corteVazio(b) }, 'entra');
  }
  guardarBobine() {
    const { f, edit, bobines } = this.state, v = verNova(bobines, f, edit);
    if (v.ordem.length) return this.falta();
    this.mudaBobine('Bobine corrigida', { ...this.bobine(edit), lote: v.lote, fo: f.fo, adss: !!f.adss, tot: v.tot });
  }
  apagarBobine(b) { this.guarda('Bobine apagada', [{ col: 'bobines', id: b.id, doc: null }], { tela: 'bobines', pilha: [] }); }
  finalizar(b) { this.mudaBobine('Bobine finalizada', finalizada(b), 'fica'); }

  abrirDevolver(id) { this.ir('devolver', { id, f: { data: '', m: String(saldo(this.bobine(id))) } }); }
  devolver() {
    const { f } = this.state, b = this.bobine(), v = verDevolver(b, f);
    if (v.ordem.length) return this.falta();
    this.mudaBobine('Bobine devolvida', devolvida(b, v, f));
  }
  // m são os metros já escritos ao cadastrar de novo uma bobine que tinha sido devolvida
  abrirVoltar(id, m, mais) { this.ir('voltar', { id, f: { data: '', m: String(m || naBobine(this.bobine(id))) }, ...mais }); }
  voltarAUsar() {
    const { f } = this.state, b = this.bobine(), v = verVoltar(b, f);
    if (v.ordem.length) return this.falta();
    this.mudaBobine('Bobine de volta', emUsoDeNovo(b, v, f));
  }

  // ---------- Produção ----------
  corteVazio(b) { return { id: '', ini: String(saldo(b)), fim: '', aereo: null, consolas: '', parafusos: '', etiquetas: '', acess: '', fitas: '', data: '' }; }
  produzir(id, mais) { this.ir('corte', { id, f: this.corteVazio(this.bobine(id)), ...mais }); }
  abrirCorte(id, k) { this.ir('feito', { id, k }, () => this.rola(0, 0)); }
  corrigirCorte(b, c) {
    this.ir('corte', { id: b.id, edit: c.k, f: { id: c.id, ini: String(c.ini), fim: String(c.fim), aereo: c.aereo, consolas: texto(c.consolas), parafusos: texto(c.parafusos), etiquetas: texto(c.etiquetas), acess: texto(c.acess), fitas: texto(c.fitas), data: c.data || '' } });
  }
  lancarCorte() {
    const { f, edit } = this.state, b = this.bobine(), pos = edit ? b.cortes.findIndex((c) => c.k === edit) : null, v = verCorte(b, f, pos);
    if (v.ordem.length) return this.falta();
    if (this.aTrocar) return;
    const corte = paraCorte(f, edit ? b.cortes[pos] : null);
    this.dados.grava([{ col: 'bobines', id: b.id, doc: comCorte(b, v.pos, corte) }]);
    this.passa({ tela: 'feito', id: b.id, k: corte.k, acabou: edit ? 'Correção guardada' : 'Produção lançada', pilha: [] }, 'entra');
  }
  // O mapa do corte apagado fica na base, sem se ver: assim o Anular traz os dois
  apagarCorte(b, c) { this.mudaBobine('Corte apagado', semCorte(b, b.cortes.indexOf(c))); }

  // ---------- Ticket ----------
  // A produção é lançada primeiro aqui e só depois no app da empresa, de onde vem o número do ticket. Por isso nasce sem ele, em laranja
  abrirPendentes() {
    const p = pendentes(this.state.bobines);
    if (p.length === 1) this.abrirCorte(p[0].b.id, p[0].c.k); else this.ir('semTicket');
  }
  // O que está no campo: o que ele escreveu ou, enquanto não mexe, o número que vem no nome do mapa
  ticketNoCampo(b, c) { const m = this.mapa(b, c); return this.state.tk ?? (!c.ticket && m ? m.ticket : ''); }
  // Só algarismos: o que se cola do app da empresa pode trazer espaços ou outros sinais
  escreveTicket(campo) { const tk = soNumeros(campo.value); if (campo.value !== tk) campo.value = tk; this.setState({ tk }); }
  guardarTicket() {
    const { k, mudaTk, bobines } = this.state, b = this.bobine(), c = b.cortes.find((x) => x.k === k), ticket = soNumeros(this.ticketNoCampo(b, c));
    if (!ticket && !mudaTk) return this.falta();
    if (ticket === c.ticket) return this.setState({ tk: null, mudaTk: false });
    if (this.aTrocar) return;
    const doc = comTicket(b, k, ticket), toast = { txt: ticket ? 'Ticket ' + ticket + ' guardado' : 'Ticket retirado', volta: this.dados.grava([{ col: 'bobines', id: b.id, doc }]) };
    // Ao mudar ou tirar o número, ou se não estava em laranja, fica na produção
    if (mudaTk || !semTicket(c)) { this.trava(); return this.setState({ tk: null, mudaTk: false, tentou: false, toast, ...this.dados.estado() }); }
    // Volta à lista de onde veio, e lá o laranja sai da linha. Se já não falta nenhuma, a lista ficava vazia: vai para o início
    const pilha = [...this.state.pilha], { topo = 0, lado = 0, ...v } = pilha.pop() || { tela: 'inicio' };
    const acabaram = v.tela === 'semTicket' && !pendentes(bobines.map((x) => (x === b ? doc : x))).length;
    this.passa({ ...(acabaram ? INICIO : { ...v, pilha }), toast, limpo: b.id + ' ' + k }, 'sai', () => this.rola(acabaram ? 0 : topo, lado));
  }

  // ---------- Mapa ----------
  async escolheMapa(campo) {
    const { id, k } = this.state, [arquivo] = campo.files;
    if (!arquivo) return;
    const { mapa, erro } = await deArquivo(arquivo);
    campo.value = ''; // para poder escolher o mesmo outra vez
    if (erro) return this.setState({ erroMapa: erro });
    const volta = this.dados.grava([{ col: 'mapas', id: chaveMapa(id, k), doc: mapa }]);
    this.setState({ erroMapa: '', tracar: true, toast: { txt: 'Mapa guardado', volta }, ...this.dados.estado() }, () => setTimeout(() => this.mostraMapa(), 360));
  }
  // Depois de o mapa se abrir na produção, a tela sobe até se verem também os metros
  mostraMapa() {
    const m = this.palco.querySelector('main'), d = m.querySelector('[data-mapa=junto]');
    if (!d) return;
    const janela = m.getBoundingClientRect(), q = d.closest('.dobra').getBoundingClientRect(), falta = Math.min(q.bottom - janela.bottom, q.top - janela.top);
    if (falta > 0) m.scrollTo({ top: m.scrollTop + falta, behavior: parado() ? 'auto' : 'smooth' });
  }
  retirarMapa(b, c) {
    if (this.aTrocar) return;
    this.volta({ toast: { txt: 'Mapa retirado', volta: this.dados.grava([{ col: 'mapas', id: chaveMapa(b.id, c.k), doc: null }]) } });
  }

  // ---------- Carrinha ----------
  kmVazio() { return { data: '', ini: null, fim: '', trajeto: '' }; }
  abastVazio() { return { data: '', tipo: 'g', km: '', litros: '', valor: '' }; }
  abrirKm(d) { this.ir('km', d ? { edit: d.id, f: { data: d.data, ini: d.fixo ? String(d.ini) : null, fim: String(d.fim), trajeto: d.trajeto } } : { f: this.kmVazio() }); }
  abrirAbast(x) {
    const v = (y) => String(y).replace('.', ',');
    this.ir('abast', x ? { edit: x.id, f: { data: x.data, tipo: x.tipo, km: String(x.km), litros: v(x.litros), valor: v(x.valor) } } : { f: this.abastVazio() });
  }
  daCarrinha(data) { return { tela: 'carrinha', mes: mesDe(data), pilha: [] }; }

  lancarKm() {
    const { f, edit, dias } = this.state, v = verKm(dias, f, edit), id = edit || novoId(v.data);
    if (v.ordem.length) return this.falta();
    this.guarda(edit ? 'Dia corrigido' : n(v.km) + ' km lançados', [{ col: 'dias', id, doc: paraDia(v, f, id) }], this.daCarrinha(v.data));
  }
  apagarDia() {
    const { edit, dias } = this.state, d = dias.find((x) => x.id === edit), prox = depoisDeApagar(dias, edit);
    this.guarda('Dia apagado', [{ col: 'dias', id: edit, doc: null }, ...(prox ? [{ col: 'dias', id: prox.id, doc: prox }] : [])], this.daCarrinha(d.data));
  }
  lancarAbast() {
    const { f, edit, dias, abast } = this.state, v = verAbast(dias, abast, f, edit), id = edit || novoId(v.data);
    if (v.ordem.length) return this.falta();
    this.guarda((f.tipo === 'g' ? 'Gasóleo' : 'AdBlue') + (edit ? ' corrigido' : ' lançado'), [{ col: 'abast', id, doc: paraAbast(v, f, id) }], this.daCarrinha(v.data));
  }
  apagarAbast() {
    const { edit, abast } = this.state, x = abast.find((y) => y.id === edit);
    this.guarda('Abastecimento apagado', [{ col: 'abast', id: edit, doc: null }], this.daCarrinha(x.data));
  }

  // ---------- Entrar e sair ----------
  ac(mais) { this.setState((s) => ({ ac: { ...s.ac, ...mais } })); }
  async entrar(ev) {
    ev.preventDefault();
    const { usuario, senha, espera } = this.state.ac, falta = !usuario.trim() ? 'Falta o usuário' : !senha ? 'Falta a senha' : '';
    if (espera) return;
    if (falta) return this.ac({ erro: falta });
    this.ac({ erro: '', espera: true });
    try {
      await entra(usuario, senha);
      this.setState({ ac: AC, ...this.porOndeComeca() });
      this.dados.abre();
    } catch (e) {
      this.ac({ espera: false, erro: { invalid_credentials: 'Usuário ou senha errados', over_request_rate_limit: 'Muitas tentativas. Espere um pouco' }[e.motivo] || (e.code === 'rede' ? 'Sem rede' : e.code === 'parada' ? 'A base adormeceu' : 'Não deu. Tente de novo') });
    }
  }
  sair() {
    if (this.dados.fila.length) return this.setState({ toast: { txt: 'Falta guardar ' + this.dados.fila.length + '. Veja a rede' } });
    escreve(RASCUNHOS, null);
    this.passa({ ...INICIO }, 'sai', () => this.dados.fecha());
  }

  // ---------- Outros ----------
  guardaCopia() { return this.entrega(new File([copia(this.state)], 'Controle DIGI ' + hoje() + '.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Cópia guardada'); }
  async baixarMapa(m) { const x = await paraBaixar(m); return this.entrega(x, x.name + ' baixado'); }
  // Entrega um arquivo. No iPhone abre a folha de partilha, de onde vai para os Arquivos ou direto para o Google Earth; nos outros, baixa-o
  async entrega(arquivo, txt) {
    if (navigator.canShare?.({ files: [arquivo] }) && matchMedia('(pointer: coarse)').matches) {
      try { return await navigator.share({ files: [arquivo] }); } catch (e) { if (e.name === 'AbortError') return; } // desistiu
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(arquivo);
    a.download = arquivo.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    this.setState({ toast: { txt } });
  }
  // A cor nova abre-se em círculo a partir da lua
  trocaTema(ev) {
    const q = ev.currentTarget.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, e = document.documentElement.style;
    e.setProperty('--x', x + 'px');
    e.setProperty('--y', y + 'px');
    e.setProperty('--raio', Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 'px');
    this.passa({ tema: this.state.tema === 'escuro' ? 'claro' : 'escuro' }, 'tema');
  }
  // Fila de bobines: no celular o deslizar é do navegador, com o mouse arrasta-se
  arrasta(e) {
    if (e.pointerType !== 'mouse' || e.button) return;
    const fila = e.currentTarget, x = e.clientX, de = fila.scrollLeft, on = () => fila.classList.contains('arrastando');
    const move = (m) => {
      if (!m.buttons) return larga(); // o botão foi solto fora da janela
      if (!on()) { if (Math.abs(m.clientX - x) < 6) return; fila.classList.add('arrastando'); fila.setPointerCapture(m.pointerId); }
      fila.scrollLeft = de + x - m.clientX;
    };
    const larga = () => {
      ['pointerup', 'pointercancel'].forEach((k) => removeEventListener(k, larga));
      removeEventListener('pointermove', move);
      if (!on()) return;
      const passo = fila.children[1].offsetLeft - fila.children[0].offsetLeft;
      fila.scrollTo({ left: Math.round(fila.scrollLeft / passo) * passo, behavior: parado() ? 'auto' : 'smooth' });
      setTimeout(() => fila.classList.remove('arrastando'), 350);
    };
    ['pointerup', 'pointercancel'].forEach((k) => addEventListener(k, larga));
    addEventListener('pointermove', move);
  }

  // A tela a mostrar. Se o que estava aberto já não existe, porque foi apagado noutro aparelho, mostra a lista de onde veio
  qualTela() {
    const { situacao, tela, k, edit, dias, abast } = this.state, b = this.bobine();
    if (situacao !== 'pronto') return situacao === 'entrar' ? 'entrada' : 'inicio';
    if ((DA_BOBINE.includes(tela) || tela === 'mapa') && !b) return 'bobines';
    const corte = tela === 'corte' ? edit : tela === 'feito' || tela === 'mapa' ? k : null, c = corte && b.cortes.find((x) => x.k === corte);
    if (corte && !c) return 'bobine';
    if (tela === 'mapa' && !this.mapa(b, c)) return 'feito';
    if (tela === 'nova' && edit && !this.bobine(edit)) return 'bobines';
    if ((tela === 'km' && edit && !dias.some((d) => d.id === edit)) || (tela === 'abast' && edit && !abast.some((x) => x.id === edit))) return 'carrinha';
    return tela;
  }
  render() {
    const tela = this.qualTela();
    return html`<div class="palco" ref=${this.refPalco}>
      <div class="tela" key=${tela}>${TELAS[tela](this)}</div>
      ${!FORMULARIOS.includes(tela) && html`<${PorGuardar} a=${this} />`}
      ${this.state.toast && html`<${Recado} a=${this} />`}
      ${temAbas(tela) && html`<${Barra} a=${this} tela=${tela} />`}
    </div>`;
  }
}

const raiz = document.getElementById('app');
raiz.textContent = '';
render(h(App), raiz);
