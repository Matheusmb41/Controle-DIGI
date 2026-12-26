// O mapa na tela: o desenho, que se ajusta ao espaço que tem, e os dedos que o arrastam e aproximam. As contas vêm de mapa.js.
import { h, Component } from '../vendor/preact.js';
import htm from '../vendor/htm.js';
import { desenhaMapa, quadricula } from './mapa.js';

const html = htm.bind(h);

// Um poste é um círculo e uma CVP um quadrado; com folga levam o cabo enrolado à volta. As juntas são cheias
const SINAIS = {
  poste: html`<circle class="poste" r="6.5" />`,
  'poste folga': html`<circle class="volta" r="12" /><circle class="volta" r="7" /><circle class="cheio" r="2.5" />`,
  cvp: html`<rect class="poste" x="-6" y="-6" width="12" height="12" rx="2" />`,
  'cvp folga': html`<circle class="volta" r="12.5" /><rect class="poste" x="-6" y="-6" width="12" height="12" rx="2" />`,
  junta: html`<rect class="cheio" x="-7" y="-7" width="14" height="14" rx="3" />`,
  alheio: html`<circle class="alheio" r="4" />`,
};
SINAIS['junta anel'] = html`<circle class="volta" r="14.5" />${SINAIS.junta}`;

// c é o corte e m o mapa dele. anda: o cabo desenha-se à vista, e os pontos aparecem quando ele lá passa
export class Carta extends Component {
  constructor(props) { super(props); this.anda = props.anda; this.state = { larg: 0, alt: 0 }; } // depois de estar à vista já não se desenha outra vez
  componentDidMount() { this.vigia = new ResizeObserver(() => this.mede()); this.vigia.observe(this.base); this.mede(); }
  componentWillUnmount() { this.vigia.disconnect(); }
  mede() { const { clientWidth: larg, clientHeight: alt } = this.base, s = this.state; if (larg !== s.larg || alt !== s.alt) this.setState({ larg, alt }); }

  desenho({ z, x, y } = { z: 1, x: 0, y: 0 }, aberto = false) {
    const { c, m } = this.props, { larg, alt } = this.state, de = [m.linhas, c.id, larg, alt, z];
    if (!larg || !alt) return null;
    // As contas só se fazem outra vez quando muda uma destas coisas. Ao arrastar, o desenho anda todo junto
    if (!this.de || de.some((v, i) => v !== this.de[i])) { this.de = de; this.d = desenhaMapa(c, m, larg, alt, z, aberto); }
    const d = this.d, cx = +(larg / 2 - d.desvio + x).toFixed(1), cy = +(alt / 2 + y).toFixed(1), q = quadricula(d.k, cx, cy, larg, alt);
    return html`<svg role="img" aria-label=${d.txt} viewBox=${`0 0 ${larg} ${alt}`}>
      <path class="grade" d=${q.grade} />
      <g class=${this.anda ? 'anda' : ''} style=${`--l:${d.comp}`} transform=${`translate(${cx} ${cy})`}>
        <path class="outras" d=${d.outras} /><path class="traco" d=${d.traco} style=${`stroke-width:${5 * d.e}`} />
        ${d.pontos.map((p) => html`<g transform=${`translate(${p.x} ${p.y}) scale(${d.e})`}><g class="ponto" style=${`--i:${p.i}`}>${SINAIS[p.tipo]}</g></g>`)}
        ${d.nomes.map((t) => html`<text x=${t.x} y=${t.y} style=${`font-size:${t.tam}px;font-weight:${t.peso}`}>${t.txt}</text>`)}
      </g>
      ${aberto && html`<rect class="placa" x="8" y=${alt - 32} width=${q.casa + 16} height="24" rx="6" /><path class="regua" d=${`M16 ${alt - 20}v6h${q.casa}v-6`} /><text class="escala" x=${16 + q.casa / 2} y=${alt - 21}>${q.escala}</text>`}
    </svg>`;
  }
  render() { return html`<span class="carta">${this.desenho()}</span>`; }
}

// O mapa aberto: um dedo arrasta, dois aproximam, e dois toques seguidos também
export class CartaViva extends Carta {
  constructor(props) { super(props); this.vista = this.state.vista = { z: 1, x: 0, y: 0 }; this.dedos = new Map(); }
  componentDidMount() {
    super.componentDidMount();
    this.base.addEventListener('wheel', (e) => { e.preventDefault(); this.vez = null; this.olha({ fator: Math.exp(-e.deltaY / 400), ...this.onde(e) }); }, { passive: false });
  }
  componentDidUpdate(_, antes) { if (antes.larg !== this.state.larg || antes.alt !== this.state.alt) this.olha({}); }

  // Aproxima à volta de (fx, fy), a contar do centro da janela, e arrasta (dx, dy). O traçado nunca foge da vista
  olha({ fator = 1, fx = 0, fy = 0, dx = 0, dy = 0 }) {
    const v = this.vista, d = this.d, { larg, alt } = this.state;
    if (!d) return;
    fx += d.desvio;
    const z = Math.max(1, Math.min(12, v.z * fator)), f = z / v.z, lim = (x, tam, janela) => { const m = Math.max(0, (tam * z - janela) / 2) + 60; return Math.max(-m, Math.min(m, x)); };
    this.vista = { z, x: lim(fx - (fx - v.x) * f + dx, d.w, larg), y: lim(fy - (fy - v.y) * f + dy, d.h, alt) };
    this.setState({ vista: this.vista });
  }
  aproxima(fator, { fx, fy } = {}) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return this.olha({ fator, fx, fy });
    const de = this.vista.z, ate = Math.max(1, Math.min(12, de * fator)), t0 = performance.now(), vez = (this.vez = {});
    const passo = (t) => {
      if (this.vez !== vez) return;
      const p = Math.max(0, Math.min(1, (t - t0) / 240));
      this.olha({ fator: (de * (ate / de) ** (1 - (1 - p) ** 3)) / this.vista.z, fx, fy });
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  onde(e) { const q = this.base.getBoundingClientRect(); return { fx: e.clientX - q.left - q.width / 2, fy: e.clientY - q.top - q.height / 2 }; }
  meio() { const [a, b = a] = [...this.dedos.values()]; return { x: (a.fx + b.fx) / 2, y: (a.fy + b.fy) / 2, l: Math.hypot(a.fx - b.fx, a.fy - b.fy) }; }
  poe(e) {
    if (e.target.closest('button')) return;
    this.vez = null;
    this.dedos.set(e.pointerId, this.onde(e));
    this.toque = this.dedos.size === 1 ? { ...this.onde(e), em: e.timeStamp } : null; // com dois dedos já não é um toque
    this.base.setPointerCapture(e.pointerId);
  }
  move(e) {
    if (!this.dedos.has(e.pointerId)) return;
    const antes = this.meio();
    this.dedos.set(e.pointerId, this.onde(e));
    const agora = this.meio();
    this.olha({ fator: antes.l && agora.l ? agora.l / antes.l : 1, fx: antes.x, fy: antes.y, dx: agora.x - antes.x, dy: agora.y - antes.y });
  }
  larga(e) {
    if (!this.dedos.delete(e.pointerId) || !this.toque || e.type !== 'pointerup') return;
    const t = this.toque, q = this.onde(e), perto = (a) => Math.hypot(a.fx - q.fx, a.fy - q.fy) < 24;
    if (!perto(t) || e.timeStamp - t.em > 300) { this.antes = null; return; }
    if (this.antes && perto(this.antes) && t.em - this.antes.em < 350) { this.antes = null; this.aproxima(2, q); } else this.antes = t;
  }

  render(_, { vista }) {
    const larga = (e) => this.larga(e);
    return html`<div class="mapa vivo" data-mapa="aberto" onPointerDown=${(e) => this.poe(e)} onPointerMove=${(e) => this.move(e)} onPointerUp=${larga} onPointerCancel=${larga}>
      <span class="carta">${this.desenho(vista, true)}</span>
      <div class="lupa"><button type="button" aria-label="Aproximar" onClick=${() => this.aproxima(1.8)}><${Sinal} d="M5 12h14M12 5v14" /></button><button type="button" aria-label="Afastar" onClick=${() => this.aproxima(1 / 1.8)}><${Sinal} d="M5 12h14" /></button></div>
    </div>`;
  }
}
const Sinal = ({ d }) => html`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d=${d} /></svg>`;
