// A base, no Supabase: quem entrou neste aparelho e os pedidos feitos em nome dele.
import { escreve, le } from './aparelho.js';
import { BASE, CHAVE } from './config.js';

const SESSAO = 'digi.sessao';
let sessao = le(SESSAO); // { ficha: abre a base durante uma hora, troca: serve para pedir outra, ate: quando a ficha acaba }

export const entrou = () => !!sessao;
export const painel = () => 'https://supabase.com/dashboard/project/' + new URL(BASE).hostname.split('.')[0];

// Quando um pedido corre mal lança { code, motivo }: 'rede' tenta-se outra vez daí a pouco, 'parada' a base adormeceu por falta de uso,
// 'saiu' é preciso entrar outra vez, 'recusado' não adianta repetir
async function fala(caminho, corpo, ficha) {
  let r, j = null;
  try {
    r = await fetch(BASE + caminho, {
      method: corpo ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(20000), body: corpo && JSON.stringify(corpo),
      headers: { apikey: CHAVE, ...(corpo && { 'Content-Type': 'application/json' }), ...(ficha && { Authorization: 'Bearer ' + ficha }) },
    });
    const t = await r.text();
    try { j = JSON.parse(t); } catch { if (r.ok && t) throw 0; } // uma página de outro no meio do caminho, como a de um Wi-Fi por entrar
  } catch { throw { code: 'rede' }; }
  if (r.ok) return j;
  const s = r.status;
  throw { code: s === 540 ? 'parada' : s === 401 ? 'saiu' : s === 408 || s === 429 || s >= 500 ? 'rede' : 'recusado', motivo: (j && (j.error_code || j.code)) || '' };
}

const guarda = (j) => { if (!j || !j.access_token) throw { code: 'recusado', motivo: 'sem_ficha' }; sessao = { ficha: j.access_token, troca: j.refresh_token, ate: Date.now() + j.expires_in * 1000 }; escreve(SESSAO, sessao); };
const esquece = () => { sessao = null; escreve(SESSAO, null); };

// A base só conhece emails: o usuário é a primeira parte de um que não existe
export const entra = async (usuario, password) => guarda(await fala('/auth/v1/token?grant_type=password', { email: usuario.trim().toLowerCase() + '@controle.invalid', password }));
export async function sai() { if (!sessao) return; const { ficha } = sessao; esquece(); try { await fala('/auth/v1/logout?scope=local', {}, ficha); } catch { /* sem rede, a ficha acaba sozinha */ } }

// Cada troca só serve uma vez. Com duas janelas abertas troca uma de cada vez, e a segunda usa a ficha nova
async function troca(velha) {
  const faz = async () => {
    sessao = le(SESSAO) || sessao;
    if (!sessao) throw { code: 'saiu' };
    if (sessao.ficha !== velha) return;
    try { guarda(await fala('/auth/v1/token?grant_type=refresh_token', { refresh_token: sessao.troca })); } catch (e) {
      if (e.code === 'recusado') e.code = 'saiu';
      throw e;
    }
  };
  return navigator.locks ? navigator.locks.request(SESSAO, faz) : faz();
}

// Um pedido em nome de quem entrou
export async function pede(caminho, corpo) {
  try {
    if (!sessao) throw { code: 'saiu' };
    if (Date.now() > sessao.ate - 60000) await troca(sessao.ficha);
    const { ficha } = sessao;
    try { return await fala(caminho, corpo, ficha); } catch (e) {
      if (e.code !== 'saiu') throw e;
      await troca(ficha);
      return await fala(caminho, corpo, sessao.ficha);
    }
  } catch (e) {
    if (e.code === 'saiu') esquece();
    throw e;
  }
}
