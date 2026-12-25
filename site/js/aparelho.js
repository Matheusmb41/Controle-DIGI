// O que fica guardado neste aparelho: coisas pequenas no localStorage e uma cópia dos dados no Cache, para abrir logo e sem rede.
export const le = (nome) => { try { return JSON.parse(localStorage.getItem(nome)); } catch { return null; } };
export const escreve = (nome, v) => { try { v == null ? localStorage.removeItem(nome) : localStorage.setItem(nome, JSON.stringify(v)); } catch { /* sem armazenamento, vive só na memória */ } };

const COPIA = 'copia.json', caixa = () => caches.open('digi-dados');
export async function leCopia() { try { const r = await (await caixa()).match(COPIA); return r ? await r.json() : null; } catch { return null; } }
export async function escreveCopia(v) { try { const c = await caixa(); await (v ? c.put(COPIA, new Response(JSON.stringify(v))) : c.delete(COPIA)); } catch { /* sem cópia, só abre com rede */ } }
