// Telas do aplicativo. Cada uma recebe o aplicativo (a): lê de a.state e chama os métodos dele. As contas vêm todas de contas.js.
import { h } from '../vendor/preact.js';
import htm from '../vendor/htm.js';
import { Carta, CartaViva } from './carta.js';
import {
  TIPOS, acessorio, cabos, comConsumo, comIniciais, cortesComData, curta, desenho, estado, hoje, int, inteira, maiuscula, material, mesDe, metros, metrosPorTipo, n, naBobine, nomeMes, pendentes, periodo, porExtenso, resumoFrota, saldo,
  seisMeses, semTicket, semana, siglas, tipo, trajetos, usado, verAbast, verCorte, verDevolver, verKm, verNova, verVoltar,
} from './contas.js';
import { noEarth, verMapa } from './mapa.js';
import { painel } from './nuvem.js';

export const html = htm.bind(h);

// ---------- Peças ----------
const Risco = ({ tam = 26, grosso = 2, children }) => html`<svg aria-hidden="true" width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${grosso} stroke-linecap="round" stroke-linejoin="round">${children}</svg>`;
const ICONES = {
  inicio: html`<path d="M4 11l8-7 8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z" />`,
  bobines: html`<circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5.5" /><circle cx="12" cy="12" r="1.5" />`,
  carrinha: html`<path d="M2.5 17V7.5A1 1 0 0 1 3.5 6.5H14v10.5M14 10h4l3.5 3.5V17h-1.8M9 17h6M2.5 17h1.8" /><circle cx="6.6" cy="17.5" r="2" /><circle cx="17.4" cy="17.5" r="2" />`,
  stats: html`<path d="M4 20h16M6.5 16.5v-5M12 16.5V5M17.5 16.5V9" />`,
  lua: html`<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />`,
  sol: html`<circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5" />`,
  antes: html`<path d="M15 5l-7 7 7 7" />`,
  depois: html`<path d="M9 5l7 7-7 7" />`,
  mapa: html`<path d="M8.6 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.4" /><circle cx="6" cy="19" r="2.6" /><circle cx="18" cy="5" r="2.6" />`,
  mais: html`<path d="M5 12h14M12 5v14" />`,
  abre: html`<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />`,
  baixa: html`<path d="M12 4v11M7 10l5 5 5-5M5 20h14" />`,
  olho: html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" />`,
  tapado: html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM4 20L20 4" />`,
};

// A bobine desenhada, com o cabo que ainda tem. solta: o cabo desenrola a partir de onde estava
const Bobine = ({ b, d, tam, solta }) => {
  const cabo = (k) => ({ class: 'cabo' + (solta ? ' solta' : ''), style: solta ? `--de:${d['d' + k]}px` : null, cx: 100, cy: 100, r: d[k] });
  return html`<svg class="bobine" aria-hidden="true" data-bobine=${b.id} viewBox="0 0 200 200" width=${tam} height=${tam}>
    <circle cx="100" cy="100" r="97" fill="var(--aro)" /><circle cx="100" cy="100" r="92" fill="var(--aba)" />
    <path d="M54 21V179M85 10V190M116 10V190M147 21V179" stroke="var(--ripa)" stroke-width="3" fill="none" />
    ${d.antes > 0 && html`<circle cx="100" cy="100" r=${d.antes} fill="none" stroke="var(--cabo)" stroke-width="2.5" stroke-dasharray="7 6" />`}
    <circle ...${cabo('r')} fill="var(--cabo)" />
    ${['a', 'b', 'c'].map((k) => html`<circle ...${cabo(k)} fill="none" stroke="var(--volta)" stroke-width="2" />`)}
    <circle cx="100" cy="100" r="31" fill="var(--aro)" /><circle cx="100" cy="100" r="27" fill="var(--aba)" /><circle cx="100" cy="100" r="11" fill="var(--cabo)" />
  </svg>`;
};

const Matricula = ({ a }) => a.state.ajustes.matricula && html`<span class="matricula"><span>P</span><span>${a.state.ajustes.matricula}</span></span>`;
const Voltar = ({ a }) => html`<button type="button" class="voltar" aria-label="Voltar" onClick=${() => a.volta()}><${Risco} grosso="2.4">${ICONES.antes}</${Risco}></button>`;
const Topo = ({ a, titulo, cor = 'azul', classe = '', children }) => html`<header class=${`${cor} cab ${children ? classe : 'so'}`}><div class="linha"><${Voltar} a=${a} /><h1>${titulo}</h1></div>${children}</header>`;
const Opcao = ({ on, ver, classe = '', children }) => html`<button type="button" class=${'opcao ' + classe} aria-pressed=${on} onClick=${ver}>${children}</button>`;
const Erro = ({ t }) => (t ? html`<span role="alert" class="erro">${t}</span>` : null);
const Aviso = ({ t }) => (t ? html`<p role="status" class="aviso">${t}</p>` : null);
const Rodape = ({ children }) => html`<footer class="rodape">${children}</footer>`;
const Total = ({ v, nome }) => html`<span class="total"><strong>${v}</strong><span>${nome}</span></span>`;

// Campo com o nome por cima. k é o nome dele em a.state.f
const Campo = ({ a, k, nome, erro, dica, val, liga, ...mais }) => html`<label class="campo">${nome}<input ref=${liga} type="text" autocomplete="off" enterkeyhint="done" ...${a.campo(k, val)} ...${mais} /><${Erro} t=${erro} />${dica && html`<span class="dica">${dica}</span>`}</label>`;
const Numero = (p) => html`<${Campo} inputmode="numeric" ...${p} />`;
const Lote = (p) => html`<${Campo} class="maiuscula" autocapitalize="characters" autocorrect="off" spellcheck=${false} ...${p} />`;
const Data = ({ a, vazia, ...p }) => html`<${Campo} a=${a} k="data" type="date" max=${hoje()} val=${a.state.f.data || (vazia ? '' : hoje())} ...${p} />`;

// Bobines em uso numa fila que desliza para o lado. Até três cabem inteiras; com mais, a quarta espreita na borda
const Fila = ({ a, emUso, verbo, fazer }) => html`<div class="fila" style=${`--folga:${emUso.length > 3 ? 48 : 36}px`} onPointerDown=${(e) => a.arrasta(e)}>
  ${emUso.map((b) => html`<button type="button" class="cartao" key=${b.id} aria-label=${`${verbo} a bobine ${b.lote}, ${tipo(b)}, sobram ${saldo(b)} metros`} onClick=${() => fazer(b.id)}>
    <${Bobine} b=${b} d=${desenho(saldo(b), b.tot)} tam="96" /><strong>${n(saldo(b))} m</strong><span>${tipo(b)}</span><span class="lote">${b.lote}</span>
  </button>`)}
  <span class="ponta" aria-hidden="true"></span>
</div>`;

// Laranja: pinta a produção que ainda não tem ticket, e limpa é a que acabou de o receber, onde a cor se desfaz
const pinta = (a, b, c) => (semTicket(c) ? ' pinta' : a.state.limpo === b.id + ' ' + c.k ? ' limpa' : '');

// Um sinal pequeno ao lado do ID de quem tem mapa
const ComMapa = () => html`<svg role="img" aria-label="Com mapa" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONES.mapa}</svg>`;

// Cabeçalho das telas que tratam de uma bobine só
const DaBobine = ({ a, titulo, b, d, frase }) => html`<${Topo} a=${a} titulo=${titulo} classe="perto"><div class="linha larga"><${Bobine} b=${b} d=${d} tam="92" /><div class="nome"><strong>${b.lote}</strong><span>${frase}</span></div></div></${Topo}>`;

// O anel atrás do bloco grande
const Anel = () => html`<svg class="anel" aria-hidden="true" viewBox="0 0 390 480" preserveAspectRatio="xMaxYMax slice"><circle cx="500" cy="560" r="392" fill="none" stroke="var(--anel)" stroke-width="188" /></svg>`;

// ---------- Entrar ----------
// Qualquer pessoa pode abrir esta tela, por isso não leva o nome da empresa
function Entrada(a) {
  const { ver, erro, espera } = a.state.ac, texto = (k) => ({ autocorrect: 'off', autocapitalize: 'none', spellcheck: false, value: a.state.ac[k], onInput: (e) => a.ac({ [k]: e.target.value }) });
  return html`<main><div class="azul capa entrada">
    <${Anel} />
    <form novalidate onSubmit=${(e) => a.entrar(e)}>
      <${Bobine} b=${{ id: 'entrada' }} d=${desenho(1, 1, 0)} tam="148" solta />
      <h1>Controle</h1>
      <label class="campo">Usuário<input type="text" name="usuario" autocomplete="username" enterkeyhint="next" ...${texto('usuario')} /></label>
      <label class="campo">Senha<span class="segredo"><input type=${ver ? 'text' : 'password'} name="senha" autocomplete="current-password" enterkeyhint="go" ...${texto('senha')} /><button type="button" aria-label="Ver a senha" aria-pressed=${ver} onClick=${() => a.ac({ ver: !ver })}><${Risco} tam="24">${ver ? ICONES.tapado : ICONES.olho}</${Risco}></button></span></label>
      ${erro && html`<p role="alert" class="mal">${erro}</p>`}
      <button type="submit" class="btn" disabled=${espera}>${espera ? 'A entrar…' : 'Entrar'}</button>
    </form>
  </div></main>`;
}

// ---------- Início ----------
function Inicio(a) {
  const s = a.state, pronto = s.situacao === 'pronto', emUso = s.bobines.filter((b) => b.st === 'u'), dias = comIniciais(s.dias), abast = comConsumo(s.abast), fim = dias[dias.length - 1], dia = hoje(), escuro = s.tema === 'escuro';
  const feitos = [
    ...s.bobines.flatMap((b) => b.cortes.filter((c) => c.data === dia).map((c) => ({ k: b.id + c.k, icone: 'bobines', nome: c.id, mapa: a.mapa(b, c), sub: b.lote + (semTicket(c) ? ', sem ticket' : ''), v: n(c.ini - c.fim) + ' m', cor: pinta(a, b, c), abrir: () => a.abrirCorte(b.id, c.k) }))),
    ...dias.filter((d) => d.data === dia).map((d) => ({ k: d.id, icone: 'carrinha', nome: 'Km do dia', sub: d.trajeto, v: n(d.km) + ' km', abrir: () => a.abrirKm(d) })),
    ...abast.filter((x) => x.data === dia).map((x) => ({ k: x.id, icone: 'carrinha', nome: x.tipo === 'g' ? 'Gasóleo' : 'AdBlue', sub: n(x.litros, 2) + ' L', v: n(x.valor, 2) + ' €', abrir: () => a.abrirAbast(x) })),
  ];
  const frase = !pronto ? (s.demora ? 'Está a demorar. Veja a rede' : 'A abrir…') : emUso.length ? '' : 'Nenhuma bobine em uso', faltam = pronto ? pendentes(s.bobines).length : 0;
  return html`<main>
    <div class="azul capa">
      <${Anel} />
      <header><h1 class="g">DIGI</h1><span>${porExtenso(dia)}</span><button type="button" class="lua" aria-label="Tema escuro" aria-pressed=${escuro} onClick=${(e) => a.trocaTema(e)}><${Risco} tam="24">${escuro ? ICONES.sol : ICONES.lua}</${Risco}></button></header>
      <section>
        <div><h2 class="g">Dar produção</h2>${frase && html`<p role="status">${frase}</p>`}</div>
        ${!pronto && html`<div class="fila espera" aria-hidden="true" style="--folga:36px">${[1, 2, 3].map(() => html`<span class="cartao"></span>`)}</div>`}
        ${pronto && emUso.length > 0 && html`<${Fila} a=${a} emUso=${emUso} verbo="Dar produção com" fazer=${(id) => a.produzir(id)} />`}
        ${pronto && html`<div class="par"><button type="button" class="btn2" onClick=${() => a.novaBobine()}>Cadastrar bobine</button>
          ${emUso.length > 0 && html`<button type="button" class="btn2" onClick=${() => (emUso.length === 1 ? a.abrirDevolver(emUso[0].id) : a.ir('qual'))}>Devolver bobine</button>`}</div>`}
      </section>
    </div>
    ${faltam > 0 && html`<button type="button" class="banda" onClick=${() => a.abrirPendentes()}><strong class="quantos">${faltam}</strong><strong>${cabos(faltam)} sem ticket</strong><${Risco} tam="24" grosso="2.4">${ICONES.depois}</${Risco}></button>`}
    <section class="marinho bloco">
      <div class="lados"><h2 class="g">Carrinha</h2><${Matricula} a=${a} /></div>
      ${pronto && html`<p>${fim ? html`<strong class="medio">${n(fim.fim)} km</strong> em ${curta(fim.data)}` : 'Nenhum km lançado'}</p>`}
      <${DaCarrinha} a=${a} pronto=${pronto} />
    </section>
    ${pronto && html`<section class="secao hoje"><h2>Hoje</h2>
      ${!feitos.length && html`<p class="suave">Nada lançado</p>`}
      ${feitos.map((x) => html`<button type="button" class=${'item' + (x.cor || '')} key=${x.k} onClick=${x.abrir}><span class="icone"><${Risco}>${ICONES[x.icone]}</${Risco}></span><span class="texto"><strong class="lado-a-lado">${x.nome}${x.mapa && html`<${ComMapa} />`}</strong><span>${x.sub}</span></span><strong class="valor">${x.v}</strong></button>`)}
    </section>`}
  </main>`;
}
const DaCarrinha = ({ a, pronto = true }) => html`<div class="par"><button type="button" class="btn" disabled=${!pronto} onClick=${() => a.abrirKm()}>Km do dia</button><button type="button" class="btn" disabled=${!pronto} onClick=${() => a.abrirAbast()}>Abastecimento</button></div>`;

// ---------- Bobines ----------
function Bobines(a) {
  const { bobines, aba, busca } = a.state, q = busca.trim().toUpperCase(), acha = (c) => c.id.toUpperCase().includes(q);
  const lista = bobines.filter((b) => (q ? b.lote.toUpperCase().includes(q) || b.cortes.some(acha) : b.st === aba));
  const detalhe = (b) => {
    const cortes = q ? b.cortes.filter(acha) : [];
    if (cortes.length) return cortes.slice(0, 2).map((c) => c.id + ', ' + n(c.ini - c.fim) + ' m').join('; ') + (cortes.length > 2 ? ' e mais ' + (cortes.length - 2) : '');
    return tipo(b) + (b.dev ? ', devolvida em ' + curta(b.dev.data) : q && b.st !== 'u' ? (b.st === 'd' ? ', devolvida' : ', finalizada') : ''); // sem procurar, o separador já diz o estado
  };
  const etiqueta = (b) => { const q = b.cortes.filter(semTicket).length; return q > 0 && html`<span class="etiqueta">${q} ${cabos(q)} sem ticket</span>`; };
  return html`<main>
    <header class="azul cab alta"><div class="lados"><h1 class="g">Bobines</h1><button type="button" class="btn curto" onClick=${() => a.novaBobine()}>Cadastrar</button></div>
      <input type="search" class="busca" aria-label="Procurar lote ou ID do cabo" placeholder="Procurar lote ou ID" autocapitalize="characters" autocorrect="off" spellcheck=${false} enterkeyhint="search" value=${busca} onInput=${(e) => a.setState({ busca: e.target.value })} onKeyDown=${fecha} /></header>
    <div class="abas">${[['u', 'Em uso'], ['d', 'Devolvidas'], ['f', 'Finalizadas']].map(([k, nome]) => html`<${Opcao} on=${!q && aba === k} ver=${() => a.passa({ aba: k, busca: '' }, 'fica')}>${nome} ${bobines.filter((b) => b.st === k).length}</${Opcao}>`)}</div>
    <div class="lista">
      ${!lista.length && html`<p class="suave">Nenhuma bobine</p>`}
      ${lista.map((b) => html`<button type="button" class="item alto" key=${b.id} onClick=${() => a.ir('bobine', { id: b.id })}><${Bobine} b=${b} d=${desenho(naBobine(b), b.tot)} tam="52" /><span class="texto"><strong>${b.lote}</strong><span>${detalhe(b)}</span>${etiqueta(b)}</span><strong class="valor">${n(naBobine(b))} m</strong></button>`)}
    </div>
  </main>`;
}
export const fecha = (e) => { if (e.key === 'Enter') e.target.blur(); }; // a tecla de concluir fecha o teclado

function UmaBobine(a) {
  const b = a.bobine(), resta = naBobine(b), acabou = b.hist.filter((x) => x.k === 'fim').pop();
  const notas = (i) => b.hist.filter((x) => x.n === i).map((x) => html`<tr><td colspan="4" class="nota">${{ dev: 'Devolvida', volta: 'Voltou', fim: 'Finalizada' }[x.k]}${x.data ? ' em ' + curta(x.data) : ''} com ${n(x.m)} m</td></tr>`);
  const corte = (c) => c && html`<tr class=${'toca' + pinta(a, b, c)} key=${c.k} onClick=${() => a.abrirCorte(b.id, c.k)}><th scope="row"><button type="button"><span class="lado-a-lado"><span class="id">${c.id}</span>${a.mapa(b, c) && html`<${ComMapa} />`}</span>${(semTicket(c) || c.ticket) && html`<span class="numero">${c.ticket ? 'Ticket ' + c.ticket : 'Sem ticket'}</span>`}</button></th><td>${c.ini}</td><td>${c.fim}</td><td>${n(c.ini - c.fim)}</td></tr>`;
  const linhas = Array.from({ length: b.cortes.length + 1 }, (_, i) => [...notas(i), corte(b.cortes[i])]).flat().filter(Boolean).reverse();
  return html`<main>
    <${Topo} a=${a} titulo=${b.lote}>
      <div class="lados"><div class="grande"><strong>${n(resta)} m</strong><span>de ${n(b.tot)} m</span><span class="tipo">${tipo(b)}</span></div><${Bobine} b=${b} d=${desenho(resta, b.tot)} tam="132" /></div>
      ${b.st === 'u' && html`<div class="par larga"><button type="button" class="btn" onClick=${() => a.produzir(b.id)}>Dar produção</button><button type="button" class="btn2" onClick=${() => a.abrirDevolver(b.id)}>Devolver</button></div>`}
      ${b.st === 'd' && html`<p>Devolvida${b.dev ? ' em ' + curta(b.dev.data) : ''}</p>`}
      ${b.st === 'f' && html`<p>Finalizada${resta && acabou && acabou.data ? ' em ' + curta(acabou.data) : ''}</p>`}
      ${(b.st === 'd' || (b.st === 'f' && resta > 0)) && html`<button type="button" class="btn" onClick=${() => a.abrirVoltar(b.id)}>Voltar a usar</button>`}
    </${Topo}>
    <section class="secao">
      <div class="lados base"><h2>Cortes</h2><span class="dica">${n(usado(b))} m usados</span></div>
      ${!linhas.length ? html`<p class="suave">Nenhum corte</p>` : html`<table><thead><tr><th scope="col">ID do cabo</th><th scope="col">Início</th><th scope="col">Corte</th><th scope="col">Metros</th></tr></thead>
        <tbody>${linhas}</tbody></table>`}
      <div class="ligacoes"><button type="button" class="ligacao" onClick=${() => a.corrigirBobine(b)}>Corrigir bobine</button>
        ${b.st === 'u' && resta > 0 && html`<button type="button" class="ligacao" onClick=${() => a.finalizar(b)}>Finalizar bobine</button>`}</div>
    </section>
  </main>`;
}

function Nova(a) {
  const { f, edit, tentou, bobines } = a.state, v = verNova(bobines, f, edit), igual = v.igual, eu = edit && a.bobine(edit), falta = tentou && !igual ? v.e : {};
  return html`<main>
    <${Topo} a=${a} titulo=${edit ? 'Corrigir bobine' : 'Cadastrar bobine'} />
    <div class="corpo">
      <fieldset><legend>Tipo de cabo</legend><div class="tipos">${TIPOS.map((x) => html`<${Opcao} on=${f.fo === x} ver=${() => a.f('fo', x)}><strong>${x}</strong><span>FO</span></${Opcao}>`)}</div><${Erro} t=${falta.fo} /></fieldset>
      <button type="button" role="switch" class="chave" aria-checked=${!!f.adss} onClick=${() => a.f('adss', !f.adss)}>ADSS<span aria-hidden="true"><span></span></span></button>
      <${Lote} a=${a} k="lote" nome="Lote" erro=${igual || tentou ? v.e.lote : ''} dica=${igual && igual.lote + ', ' + tipo(igual) + ', ' + estado(igual)} />
      <${Numero} a=${a} k="tot" nome="Metragem" erro=${falta.tot} />
      ${eu && !eu.cortes.length && html`<button type="button" class="ligacao apaga" onClick=${() => a.apagarBobine(eu)}>Apagar</button>`}
    </div>
  </main>
  <${Rodape}>
    ${edit ? html`<button type="button" class="btn" onClick=${() => a.guardarBobine()}>Guardar</button>`
      : !igual ? html`<button type="button" class="btn" onClick=${() => a.cadastrar(true)}>Cadastrar e dar produção</button><button type="button" class="btn2" onClick=${() => a.cadastrar(false)}>Só cadastrar</button>`
      : html`${igual.st === 'u' && html`<button type="button" class="btn" onClick=${() => a.produzir(igual.id, { pilha: [{ tela: 'inicio' }] })}>Dar produção</button>`}
        ${igual.st === 'd' && html`<button type="button" class="btn" onClick=${() => a.abrirVoltar(igual.id, v.tot, { pilha: [{ tela: 'inicio' }] })}>Voltar a usar</button>`}
        <button type="button" class="btn2" onClick=${() => a.ir('bobine', { id: igual.id, pilha: [{ tela: 'bobines' }] })}>Ver bobine</button>`}
  </${Rodape}>`;
}

function Qual(a) {
  const emUso = a.state.bobines.filter((b) => b.st === 'u');
  return html`<main><${Topo} a=${a} titulo="Devolver bobine">${emUso.length ? html`<${Fila} a=${a} emUso=${emUso} verbo="Devolver" fazer=${(id) => a.abrirDevolver(id)} />` : html`<p>Nenhuma bobine em uso</p>`}</${Topo}></main>`;
}

const diferenca = (dif, resto) => (dif ? n(Math.abs(dif)) + (dif > 0 ? ' m a mais' : ' m a menos') + resto : '');
function Devolver(a) {
  const { f, tentou } = a.state, b = a.bobine(), v = verDevolver(b, f);
  return html`<main>
    <${DaBobine} a=${a} titulo="Devolver bobine" b=${b} d=${desenho(saldo(b), b.tot)} frase=${tipo(b) + ', sobram ' + n(saldo(b)) + ' m'} />
    <div class="corpo">
      <${Numero} a=${a} k="m" nome="Metros" erro=${tentou || v.m != null ? v.e.m : ''} />
      <${Aviso} t=${diferenca(v.dif, ' que o saldo')} />
      <${Data} a=${a} nome="Data" erro=${v.e.data} />
    </div>
  </main>
  <${Rodape}><button type="button" class="btn" onClick=${() => a.devolver()}>Devolver</button></${Rodape}>`;
}

function VoltarAUsar(a) {
  const { f, tentou } = a.state, b = a.bobine(), v = verVoltar(b, f), fora = b.st === 'f' ? 'finalizada' : 'devolvida';
  return html`<main>
    <${DaBobine} a=${a} titulo="Voltar a usar" b=${b} d=${desenho(v.saiu, b.tot)} frase=${tipo(b) + ', ' + fora + ' com ' + n(v.saiu) + ' m'} />
    <div class="corpo">
      <${Numero} a=${a} k="m" nome="Metros" erro=${tentou || v.m > b.tot ? v.e.m : ''} />
      <${Aviso} t=${diferenca(v.dif, b.st === 'f' ? ' que ao finalizar' : ' que na devolução')} />
      <${Data} a=${a} nome="Data" erro=${v.e.data} />
    </div>
  </main>
  <${Rodape}><button type="button" class="btn" onClick=${() => a.voltarAUsar()}>Voltar a usar</button></${Rodape}>`;
}

// ---------- Produção ----------
const Material = ({ a, k, nome }) => {
  const v = a.state.f[k], poe = (x) => a.f(k, x > 0 ? String(x) : '');
  return html`<div class="material"><span>${nome}</span>
    <button type="button" class="passo" aria-label=${'Menos ' + nome} onClick=${() => poe((int(a.state.f[k]) || 0) - 1)}><${Risco} tam="24" grosso="3"><path d="M5 12h14" /></${Risco}></button>
    <input type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label=${nome} placeholder="0" value=${v ?? ''} onInput=${(e) => a.f(k, e.target.value)} onKeyDown=${fecha} />
    <button type="button" class="passo mais" aria-label=${'Mais ' + nome} onClick=${() => poe((int(a.state.f[k]) || 0) + 1)}><${Risco} tam="24" grosso="3"><path d="M5 12h14M12 5v14" /></${Risco}></button></div>`;
};
function Corte(a) {
  const { f, edit, tentou, bobines } = a.state, b = a.bobine(), pos = edit ? b.cortes.findIndex((c) => c.k === edit) : null, v = verCorte(b, f, pos);
  const semData = edit && !b.cortes[pos].data, resta = !v.ultimo ? saldo(b) : v.certo ? v.fim : v.base, erroM = v.vivo.ini || v.vivo.fim || (tentou ? v.e.ini || v.e.fim : '');
  return html`<main>
    <${DaBobine} a=${a} titulo=${edit ? 'Corrigir corte' : 'Dar produção'} b=${b} d=${desenho(resta, b.tot, v.ultimo ? v.base : null)} frase=${tipo(b)} />
    <div class="corpo junto">
      <${Lote} a=${a} k="id" nome="ID do cabo" liga=${a.refId} />
      <div role="group" aria-label="Siglas mais usadas" class="chips">${siglas(bobines).map((p) => html`<button type="button" class="chip" onClick=${() => a.usaSigla(p)}>${p.replace(/-$/, '')}</button>`)}</div>
      <${Erro} t=${tentou && v.e.id} />
    </div>
    <section class="marinho bloco" aria-label="Metragem">
      <div class="dois"><${Numero} a=${a} k="ini" nome="Metragem inicial" /><${Numero} a=${a} k="fim" nome="Metragem final" /></div>
      ${erroM && html`<p role="alert" class="mal">${erroM}</p>`}
      ${v.falta > 0 && !erroM && html`<p role="status" class="falta">${v.falta} m sem lançamento</p>`}
      <div class="dois" role="status"><${Total} v=${(v.certo ? n(v.ini - v.fim) : 0) + ' m'} nome="usados" /><${Total} v=${n(resta) + ' m'} nome="sobram" /></div>
      ${v.certo && v.ultimo && v.fim === 0 && html`<p role="status" class="forte">Finaliza a bobine</p>`}
    </section>
    <div class="corpo junto">
      <div role="group" aria-label="Cabo aéreo?" class="aereo"><span>Cabo aéreo?</span><${Opcao} on=${f.aereo === true} ver=${() => a.f('aereo', true)}>Sim</${Opcao}><${Opcao} on=${f.aereo === false} ver=${() => a.f('aereo', false)}>Não</${Opcao}></div>
      <${Erro} t=${tentou && v.e.aereo} />
    </div>
    <div class="materiais">
      <div class=${'dobra' + (f.aereo ? ' aberta' : '')}><div>${[['consolas', 'Consolas'], ['parafusos', 'Parafusos'], ['etiquetas', 'Etiquetas DIGI'], ['acess', acessorio(b.fo)]].map(([k, nome]) => html`<${Material} a=${a} k=${k} nome=${nome} />`)}</div></div>
      <${Material} a=${a} k="fitas" nome="Fitas isolantes" />
      <${Data} a=${a} nome="Data" vazia=${semData} erro=${v.e.data} />
    </div>
  </main>
  <${Rodape}><button type="button" class="btn" onClick=${() => a.lancarCorte()}>${edit ? 'Guardar' : 'Lançar'}</button></${Rodape}>`;
}

// A produção já lançada. acabou diz que se lançou agora mesmo: nessa altura o ticket ainda não existe e só se lembra que falta. Aberta de uma lista, tem o campo
function Feito(a) {
  const { k, acabou, tk, mudaTk, tentou, erroMapa, tracar, quieto } = a.state, b = a.bobine(), c = b.cortes.find((x) => x.k === k), m = a.mapa(b, c), falta = semTicket(c), doMapa = !c.ticket && !!m && !!m.ticket, numero = a.ticketNoCampo(b, c), campo = mudaTk || (!acabou && (falta || doMapa)), ultimo = b.cortes[b.cortes.length - 1] === c, linhas = [
    ['Metragem', c.ini + ' a ' + c.fim], ...(c.data ? [['Data', inteira(c.data)]] : []),
    ...(c.aereo == null ? [] : [['Cabo aéreo', c.aereo ? 'Sim' : 'Não']]),
    ...(c.aereo ? [['Consolas', c.consolas], ['Parafusos', c.parafusos], ['Etiquetas DIGI', c.etiquetas], [acessorio(b.fo), c.acess]] : []),
    ...(c.aereo == null && !c.fitas ? [] : [['Fitas isolantes', c.fitas]]),
  ];
  const frase = b.st === 'u' ? 'Sobram ' + n(saldo(b)) + ' m' : acabou && b.st === 'f' ? 'Bobine finalizada' : maiuscula(estado(b)), d = desenho(acabou || ultimo ? naBobine(b) : c.fim, b.tot, c.ini);
  return html`<main class=${quieto ? 'quieto' : ''}>
    ${acabou ? html`<header class="azul cab solto"><div class="linha certo"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32"><circle class="salta" cx="16" cy="16" r="16" fill="#FFFFFF" /><path class="risca" d="M9 16.5l5 5 9-10" fill="none" stroke="var(--bloco)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg><h1>${acabou}</h1></div><${Cortado} b=${b} c=${c} d=${d} frase=${frase} solta /></header>`
      : html`<${Topo} a=${a} titulo="Produção"><${Cortado} b=${b} c=${c} d=${d} frase=${frase} /></${Topo}>`}
    ${falta && acabou && html`<button type="button" class="banda baixa" onClick=${() => a.abrirCorte(b.id, k)}><strong>Sem ticket</strong><${Risco} tam="24" grosso="2.4">${ICONES.depois}</${Risco}></button>`}
    <div class=${'dobra cheia' + (campo ? ' aberta' : '')}><div><div class=${'ticket' + (falta ? ' pinta' : '')}>
      <div class="lado"><label class="campo">Número do ticket<input type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" class=${tk == null && doMapa ? 'acende' : ''} value=${numero} onInput=${(e) => a.escreveTicket(e.target)} onKeyDown=${(e) => { if (e.key === 'Enter') a.guardarTicket(); }} /></label><button type="button" class="btn" onClick=${() => a.guardarTicket()}>Guardar</button></div>
      ${tentou && !mudaTk && !numero && html`<p role="alert" class="forte">Falta o número</p>`}
    </div></div></div>
    <div class=${'dobra cheia' + (m ? '' : ' aberta')}><div><label class="banda baixa juntar"><${Risco} tam="24" grosso="2.2">${ICONES.mapa}</${Risco}><span class="texto"><strong>Juntar mapa</strong><${Erro} t=${!m && erroMapa} /></span><${Risco} tam="24" grosso="2.4">${ICONES.mais}</${Risco}><${Arquivo} a=${a} nome="Juntar mapa" /></label></div></div>
    <div class=${'dobra cheia' + (m ? ' aberta' : '')}><div>${m && html`<button type="button" class="mapa junto" data-mapa="junto" aria-label="Abrir o mapa" onClick=${() => a.ir('mapa')}><${Carta} key=${m.em} c=${c} m=${m} anda=${tracar} /><span class="abre"><${Risco} tam="24" grosso="2.4">${ICONES.abre}</${Risco}></span></button><${Medidas} c=${c} m=${m} />`}</div></div>
    <dl>${c.ticket && !mudaTk && html`<div><dt>Ticket</dt><dd class="numero"><span>${c.ticket}</span><button type="button" class="ligacao" aria-label="Mudar o ticket" onClick=${() => a.setState({ mudaTk: true, tk: c.ticket, toast: null })}>Mudar</button></dd></div>`}${linhas.map(([nome, v]) => html`<div><dt>${nome}</dt><dd>${v}</dd></div>`)}</dl>
    <div class="ligacoes"><button type="button" class="ligacao" onClick=${() => a.corrigirCorte(b, c)}>Corrigir</button><button type="button" class="ligacao apaga" onClick=${() => a.apagarCorte(b, c)}>Apagar</button></div>
  </main>
  ${acabou && html`<${Rodape}>${b.st === 'u' && html`<button type="button" class="btn" onClick=${() => a.produzir(b.id, { pilha: [{ tela: 'feito', id: b.id, k, acabou }] })}>Outro corte</button>`}<button type="button" class="btn2" onClick=${() => a.aba('inicio')}>Início</button></${Rodape}>`}`;
}
const Cortado = ({ b, c, d, frase, solta }) => html`<div class="lados"><div class="grande"><strong>${n(c.ini - c.fim)} m</strong><span class="id">${c.id}</span><span class="tipo leve">${b.lote}, ${tipo(b)}</span><span>${frase}</span></div><${Bobine} b=${b} d=${d} tam="128" solta=${solta} /></div>`;

// O arquivo escolhe-se na lista do celular. Sem accept, porque há celulares que com ele deixam os KML por escolher
const Arquivo = ({ a, nome }) => html`<input type="file" aria-label=${nome} onChange=${(e) => a.escolheMapa(e.target)} />`;
// Debaixo do mapa: o que não bate certo e as contas dos metros
const Medidas = ({ c, m }) => {
  const { avisos, contas } = verMapa(c, m);
  return html`${avisos.map((t) => html`<p role="status" class="aviso faixa-toda">${t}</p>`)}${contas.length > 0 && html`<div class="marinho medidas">${contas.map(([v, nome]) => html`<${Total} v=${n(v) + ' m'} nome=${nome} />`)}</div>`}`;
};
function Mapa(a) {
  const { k, erroMapa } = a.state, b = a.bobine(), c = b.cortes.find((x) => x.k === k), m = a.mapa(b, c);
  return html`<main>
    <header class="azul cab so"><div class="linha"><${Voltar} a=${a} /><div class="nome"><h1>${c.id}</h1><span>${m.arquivo}</span></div><button type="button" class="lua baixar" aria-label="Baixar o arquivo" onClick=${() => a.baixarMapa(m)}><${Risco} tam="24" grosso="2.4">${ICONES.baixa}</${Risco}></button></div></header>
    <${CartaViva} key=${m.em} c=${c} m=${m} />
    ${erroMapa && html`<p role="alert" class="erro faixa-toda">${erroMapa}</p>`}
    <${Medidas} c=${c} m=${m} />
  </main>
  <${Rodape}><div class="acoes"><a class="btn2" href=${noEarth(c, m)} target="_blank" rel="noopener">Google Earth</a><label class="ligacao muda">Mudar<${Arquivo} a=${a} nome="Mudar o mapa" /></label><button type="button" class="ligacao apaga" onClick=${() => a.retirarMapa(b, c)}>Retirar</button></div></${Rodape}>`;
}

// Todas as produções sem ticket, da mais antiga para a mais recente
function SemTicket(a) {
  const lista = pendentes(a.state.bobines);
  return html`<main><${Topo} a=${a} titulo="Sem ticket" cor="laranja" />
    <div class="lista">
      ${!lista.length && html`<p class="suave">Nenhum cabo</p>`}
      ${lista.map(({ b, c }) => html`<button type="button" class="item alto" key=${b.id + c.k} onClick=${() => a.abrirCorte(b.id, c.k)}><${Bobine} b=${b} d=${desenho(naBobine(b), b.tot)} tam="52" /><span class="texto"><strong>${c.id}</strong><span>${b.lote}${c.data ? ', ' + curta(c.data) : ''}</span></span><strong class="valor">${n(c.ini - c.fim)} m</strong></button>`)}
    </div>
  </main>`;
}

// ---------- Carrinha ----------
// Setas para andar no tempo. Só aparecem se houver o que ver para esse lado
const Setas = ({ children, antes, depois, oQue }) => html`<div class="setas">${children}
  <button type="button" aria-label=${oQue + ' anteriores'} disabled=${!antes} onClick=${antes}><${Risco} grosso="2.4">${ICONES.antes}</${Risco}></button>
  <button type="button" aria-label=${oQue + ' seguintes'} disabled=${!depois} onClick=${depois}><${Risco} grosso="2.4">${ICONES.depois}</${Risco}></button></div>`;

function Carrinha(a) {
  const s = a.state, dias = comIniciais(s.dias), abast = comConsumo(s.abast), fim = dias[dias.length - 1], meses = [...new Set([...dias, ...abast].map((x) => mesDe(x.data)))].sort();
  const mes = meses.includes(s.mes) ? s.mes : meses[meses.length - 1], i = meses.indexOf(mes), doMes = (x) => mesDe(x.data) === mes, vai = (m) => m && (() => a.passa({ mes: m }, 'fica'));
  const r = resumoFrota(dias.filter(doMes), abast.filter(doMes));
  const linhas = [
    ...dias.filter(doMes).map((d) => ({ k: d.id, data: d.data, o: 1, nome: d.trajeto, sub: n(d.ini) + ' a ' + n(d.fim), falta: d.falta, v: n(d.km) + ' km', abrir: () => a.abrirKm(d) })),
    ...abast.filter(doMes).map((x) => ({ k: x.id, data: x.data, o: 0, nome: x.tipo === 'g' ? 'Gasóleo' : 'AdBlue', sub: n(x.litros, 2) + ' L' + (x.consumo ? ', ' + n(x.consumo, 1) + ' km/L' : ''), v: n(x.valor, 2) + ' €', abrir: () => a.abrirAbast(x) })),
  ].sort((x, y) => (x.data !== y.data ? (x.data < y.data ? 1 : -1) : y.o - x.o));
  return html`<main>
    <header class="marinho cab alta"><div class="lados"><h1 class="g">Carrinha</h1><${Matricula} a=${a} /></div>
      ${fim ? html`<div class="grande"><strong>${n(fim.fim)} km</strong><span>em ${curta(fim.data)}</span></div>` : html`<p class="sub">Nenhum km lançado</p>`}
      <${DaCarrinha} a=${a} /></header>
    ${mes && html`<section class="secao">
      ${meses.length > 1 ? html`<${Setas} oQue="Meses" antes=${vai(meses[i - 1])} depois=${vai(meses[i + 1])}><h2>${maiuscula(nomeMes(mes))}</h2></${Setas}>` : html`<h2>${maiuscula(nomeMes(mes))}</h2>`}
      <div class="resumo"><${Total} v=${n(r.km)} nome="km" /><${Total} v=${n(r.gasto, 2) + ' €'} nome="gastos" />${r.consumo > 0 && html`<${Total} v=${n(r.consumo, 1)} nome="km/L" />`}</div>
      <div class="diario">${linhas.map((l, j) => { const mesmo = j > 0 && linhas[j - 1].data === l.data; return html`<button type="button" class=${'item' + (mesmo ? ' mesmo' : '')} key=${l.k} onClick=${l.abrir}><span class="dia">${!mesmo && html`<strong>${l.data.slice(8)}</strong><span>${semana(l.data)}</span>`}</span><span class="texto"><strong>${l.nome}</strong><span>${l.sub}</span>${l.falta > 0 && html`<span>Antes, ${n(l.falta)} km sem lançamento</span>`}</span><strong class="valor">${l.v}</strong></button>`; })}</div>
    </section>`}
  </main>`;
}

function Km(a) {
  const { f, edit, dias, tentou } = a.state, v = verKm(dias, f, edit), erro = (k) => v.vivo[k] || (tentou ? v.e[k] : '');
  return html`<main>
    <${Topo} a=${a} titulo=${edit ? 'Corrigir dia' : 'Km do dia'} cor="marinho" />
    <div class="corpo">
      <${Data} a=${a} nome="Data" erro=${v.e.data} />
      <div class="km"><div class="dois"><${Numero} a=${a} k="ini" nome="Km iniciais" val=${f.ini ?? (v.ini == null ? '' : String(v.ini))} /><${Numero} a=${a} k="fim" nome="Km finais" /></div>
        <${Erro} t=${erro('ini') || erro('fim')} /></div>
      <div role="status" class="marinho conta"><span>Km do dia</span><strong>${n(v.km || 0)} km</strong></div>
      <${Aviso} t=${v.falta ? n(v.falta) + ' km sem lançamento' : v.parada ? 'Último dia lançado: ' + curta(v.ant.data) : ''} />
      <${Aviso} t=${v.aviso} />
      <div class="junto"><${Campo} a=${a} k="trajeto" nome="Trajeto" erro=${erro('trajeto')} />
        <div role="group" aria-label="Trajetos mais usados" class="chips">${trajetos(dias, a.state.ajustes.trajetos).map((p) => html`<button type="button" class="chip" onClick=${() => a.f('trajeto', p)}>${p}</button>`)}</div></div>
      ${edit && html`<button type="button" class="ligacao apaga" onClick=${() => a.apagarDia()}>Apagar</button>`}
    </div>
  </main>
  <${Rodape}><button type="button" class="btn" onClick=${() => a.lancarKm()}>${edit ? 'Guardar' : 'Lançar'}</button></${Rodape}>`;
}

function Abastecimento(a) {
  const { f, edit, dias, abast, tentou } = a.state, v = verAbast(dias, abast, f, edit), erro = (k) => v.vivo[k] || (tentou ? v.e[k] : '');
  return html`<main>
    <${Topo} a=${a} titulo=${edit ? 'Corrigir abastecimento' : 'Abastecimento'} cor="marinho" />
    <div class="corpo">
      <div role="group" aria-label="Tipo" class="par"><${Opcao} on=${f.tipo === 'g'} ver=${() => a.f('tipo', 'g')}>Gasóleo</${Opcao}><${Opcao} on=${f.tipo === 'a'} ver=${() => a.f('tipo', 'a')}>AdBlue</${Opcao}></div>
      <${Data} a=${a} nome="Data" erro=${v.e.data} />
      <${Numero} a=${a} k="km" nome="Km" erro=${erro('km')} />
      <div class="dois"><${Campo} a=${a} k="litros" nome="Litros" inputmode="decimal" erro=${erro('litros')} /><${Campo} a=${a} k="valor" nome="Valor (€)" inputmode="decimal" erro=${erro('valor')} /></div>
      <div role="status" class="marinho conta"><${Total} v=${n(v.preco || 0, v.preco ? 2 : 0) + ' €'} nome="por litro" />
        ${f.tipo === 'g' && !v.primeiro && !v.saltou && html`<${Total} v=${n(v.desde || 0) + ' km'} nome="desde o último" /><${Total} v=${n(v.consumo || 0, v.consumo ? 1 : 0) + ' km/L'} nome="consumo" />`}</div>
      <${Aviso} t=${v.saltou ? 'Mais de 1200 km desde o último' : v.aviso} />
      ${edit && html`<button type="button" class="ligacao apaga" onClick=${() => a.apagarAbast()}>Apagar</button>`}
    </div>
  </main>
  <${Rodape}><button type="button" class="btn" onClick=${() => a.lancarAbast()}>${edit ? 'Guardar' : 'Lançar'}</button></${Rodape}>`;
}

// ---------- Estatísticas ----------
// Uma coluna por mês. Com ver, tocar numa coluna escolhe esse mês. null quer dizer sem dados e fica em branco, porque 0 seria outra coisa
const Colunas = ({ meses, valores, casas = 0, atual, ver, cor }) => {
  const max = Math.max(...valores.map((v) => v || 0)) || 1;
  return html`<div class="colunas">${meses.map((x, i) => {
    const v = valores[i], dentro = html`<span>${v == null ? '' : n(v, casas)}</span><span class="coluna" aria-hidden="true" style=${`--i:${i};height:${Math.max(v ? 2 : 0, Math.round((v / max) * 120))}px;background:var(--${cor})`}></span><span class="mes">${x.nome}</span>`;
    return ver ? html`<button type="button" key=${x.m} disabled=${v == null} aria-pressed=${x.m === atual} aria-label=${`${nomeMes(x.m)}: ${v == null ? 'sem dados' : n(v, casas)}`} onClick=${() => ver(x.m)}>${dentro}</button>` : html`<div key=${x.m} class=${x.m === atual ? 'atual' : ''}>${dentro}</div>`;
  })}</div>`;
};
// Escolha dos seis meses à vista, só quando há dados mais antigos
const SeisMeses = ({ a, meses, primeiro }) => {
  const { recuo } = a.state, mais = primeiro && primeiro < meses[0].m, vai = (r) => () => a.passa({ recuo: r, mes: null }, 'fica');
  return recuo || mais ? html`<${Setas} oQue="Meses" antes=${mais && vai(recuo + 1)} depois=${recuo > 0 && vai(recuo - 1)}><span>${maiuscula(periodo(meses))}</span></${Setas}>` : null;
};
const minimo = (lista) => lista.map((x) => mesDe(x.data)).sort()[0];

function Producao(a) {
  const s = a.state, uso = s.bobines.filter((b) => b.st === 'u'), tipos = metrosPorTipo(s.bobines), maior = Math.max(...tipos.map((x) => x.m)) || 1, cortes = cortesComData(s.bobines), semData = s.bobines.some((b) => b.cortes.some((c) => !c.data));
  const meses = seisMeses(s.recuo), mes = meses.some((x) => x.m === s.mes) ? s.mes : meses[5].m, doTipo = s.fo ? cortes.filter((c) => c.fo === s.fo) : cortes, doMes = cortes.filter((c) => mesDe(c.data) === mes);
  return html`<section class="azul faixa grande"><strong>${n(tipos.reduce((t, x) => t + x.m, 0))} m</strong><span>usados em ${s.bobines.length} ${s.bobines.length === 1 ? 'bobine' : 'bobines'}</span>${uso.length > 0 && html`<span>sobram ${n(uso.reduce((t, b) => t + saldo(b), 0))} m em ${uso.length}</span>`}</section>
  <section class="secao"><h2>Metros por tipo</h2>${tipos.map((x, i) => html`<div class="barra"><span>${x.fo} FO</span><span><span class="tira" aria-hidden="true" style=${`--i:${i};width:${Math.max(0.5, (x.m / maior) * 100)}%`}></span><span>${n(x.m)} m</span></span></div>`)}</section>
  <section class="secao meses"><h2>Metros por mês</h2>
    ${cortes.length > 0 && html`<${SeisMeses} a=${a} meses=${meses} primeiro=${minimo(cortes)} />
      <div role="group" aria-label="Filtrar por tipo de cabo" class="chips">${[0, ...TIPOS].map((x) => html`<${Opcao} classe="redonda" on=${s.fo === x} ver=${() => a.setState({ fo: x })}>${x ? x + ' FO' : 'Todos'}</${Opcao}>`)}</div>
      <${Colunas} meses=${meses} valores=${meses.map((x) => (x.m < minimo(cortes) ? null : metros(doTipo.filter((c) => mesDe(c.data) === x.m))))} atual=${mes} cor="barra" ver=${(m) => a.setState({ mes: m })} />`}
    ${!cortes.length ? html`<p class="suave">Nada lançado</p>` : semData && html`<p class="dica">Sem os cortes da planilha</p>`}
  </section>
  ${cortes.length > 0 && html`<section class="secao"><h2>Material em ${nomeMes(mes)}</h2><dl class="mats">${material(doMes).map(([nome, v]) => html`<div><dt>${nome}</dt><dd>${n(v)}</dd></div>`)}</dl></section>`}`;
}

function DaFrota(a) {
  const s = a.state, dias = comIniciais(s.dias), abast = comConsumo(s.abast), meses = seisMeses(s.recuo), ano = meses[5].m.slice(0, 4), doAno = (x) => x.data.slice(0, 4) === ano, total = resumoFrota(dias.filter(doAno), abast.filter(doAno));
  const primeiro = minimo([...dias, ...abast]), porMes = meses.map((x) => (x.m < primeiro ? {} : resumoFrota(dias.filter((d) => mesDe(d.data) === x.m), abast.filter((y) => mesDe(y.data) === x.m)))), atual = meses[5].m, faltas = dias.filter((d) => d.falta > 0 && meses.some((x) => x.m === mesDe(d.data)));
  if (!dias.length && !abast.length) return html`<section class="marinho faixa grande"><strong>0 km</strong><span>Nada lançado</span></section>`;
  return html`<section class="marinho faixa grande"><strong>${n(total.km)} km</strong><span>em ${ano}</span><span>${n(total.gasto, 2)} € gastos</span></section>
  <section class="secao meses"><${SeisMeses} a=${a} meses=${meses} primeiro=${primeiro} /><h2>Km por mês</h2><${Colunas} meses=${meses} valores=${porMes.map((x) => x.km)} atual=${atual} cor="barra2" />
    ${faltas.map((d) => html`<${Aviso} t=${`${n(d.falta)} km sem lançamento, de ${curta(d.desde)} a ${curta(d.data)}`} />`)}</section>
  <section class="secao meses"><h2>Gasto por mês (€)</h2><${Colunas} meses=${meses} valores=${porMes.map((x) => x.gasto)} atual=${atual} cor="barra2" /></section>
  ${porMes.some((x) => x.consumo) && html`<section class="secao meses"><h2>Consumo (km/L)</h2><${Colunas} meses=${meses} valores=${porMes.map((x) => x.consumo || null)} casas="1" atual=${atual} cor="barra2" /></section>`}`;
}

function Estatisticas(a) {
  const { seg } = a.state, ver = (x) => () => a.passa({ seg: x, recuo: 0, mes: null }, 'fica');
  return html`<main>
    <header class="cab alta"><h1 class="g">Estatísticas</h1><div role="group" aria-label="Ver estatísticas de" class="par"><${Opcao} on=${seg === 'prod'} ver=${ver('prod')}>Produção</${Opcao}><${Opcao} on=${seg === 'frota'} ver=${ver('frota')}>Carrinha</${Opcao}></div></header>
    ${seg === 'prod' ? Producao(a) : DaFrota(a)}
    <section class="secao copia"><button type="button" class="btn2" onClick=${() => a.guardaCopia()}>Guardar em Excel</button><button type="button" class="ligacao sair" onClick=${() => a.sair()}>Sair</button></section>
  </main>`;
}

export const TELAS = { entrada: Entrada, inicio: Inicio, bobines: Bobines, bobine: UmaBobine, nova: Nova, qual: Qual, devolver: Devolver, voltar: VoltarAUsar, corte: Corte, feito: Feito, mapa: Mapa, semTicket: SemTicket, carrinha: Carrinha, km: Km, abast: Abastecimento, stats: Estatisticas };

// ---------- Em baixo ----------
const ABAS = [['inicio', 'Início', ['inicio', 'qual', 'semTicket']], ['bobines', 'Bobines', ['bobines', 'bobine']], ['carrinha', 'Carrinha', ['carrinha']], ['stats', 'Estatísticas', ['stats']]];
export const temAbas = (tela) => ABAS.some((x) => x[2].includes(tela));
export const Barra = ({ a, tela }) => html`<nav aria-label="Principal"><span class="marca" aria-hidden="true" style=${`transform:translateX(${ABAS.findIndex((x) => x[2].includes(tela)) * 100}%)`}><span></span></span>
  ${ABAS.map(([k, nome, dela]) => html`<button type="button" key=${k} aria-current=${dela.includes(tela) ? 'page' : null} onClick=${() => a.aba(k)}><${Risco}>${ICONES[k]}</${Risco}>${nome}</button>`)}</nav>`;

export const Recado = ({ a }) => html`<div role="status" class="recado"><span>${a.state.toast.txt}</span>${a.state.toast.volta && html`<button type="button" onClick=${() => a.anula()}>Anular</button>`}</div>`;

// Aviso de que há lançamentos que ainda só estão neste aparelho
export const PorGuardar = ({ a }) => {
  const { porEnviar, problema, situacao } = a.state;
  if (problema === 'parada') return html`<div role="alert" class="pendente"><span>A base adormeceu</span><a href=${painel()} target="_blank" rel="noopener">Acordar</a></div>`;
  if (!porEnviar) return null;
  if (situacao === 'entrar') return html`<div role="status" class="pendente"><span>${porEnviar} por guardar. Entre outra vez</span></div>`;
  if (problema === 'recusado') return html`<div role="alert" class="pendente"><span>${porEnviar} por guardar</span><button type="button" onClick=${() => a.dados.envia()}>Tentar de novo</button></div>`;
  return html`<div role="status" class="pendente"><span>${problema === 'rede' || !navigator.onLine ? 'Sem rede, ' + porEnviar + ' por guardar' : 'A guardar…'}</span></div>`;
};
