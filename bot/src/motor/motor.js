/* NEXO AI ENGINE — núcleo: roteamento por tarefa, escolha do modelo, fallback, disjuntor, orçamento, cache e consumo.
   Toda chamada de IA do Lead Site passa por aqui: motor.executar({ categoria, nivel, sistema, prompt, json }).
   Nada fica preso a um provedor: a ordem é recalculada a cada chamada (prioridade, falhas recentes, latência e custo). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PROV, chave, listarModelos, modeloPara, chamar, ErroProvedor } from './provedores.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'motor');
fs.mkdirSync(DIR, { recursive: true });
const arq = (n) => path.join(DIR, n);
const ler = (n, d) => { try { return JSON.parse(fs.readFileSync(arq(n), 'utf8')); } catch { return d; } };
const gravar = (n, v) => { const t = arq(n) + '.tmp'; fs.writeFileSync(t, JSON.stringify(v, null, 1)); fs.renameSync(t, arq(n)); };

/* categorias de tarefa (o roteador usa o nível padrão de cada uma) */
export const CATEGORIAS = {
  bi: { nome: 'Business intelligence', nivel: 'medium' },
  copy: { nome: 'Copywriting', nivel: 'medium' },
  design: { nome: 'Design intelligence', nivel: 'medium' },
  dev: { nome: 'Development', nivel: 'high' },
  qa: { nome: 'Quality control', nivel: 'low' },
  util: { nome: 'Classificação e formatação', nivel: 'low' },
};

/* configuração (painel): provedor ligado, prioridade, modelo fixo por nível, orçamento mensal em US$ */
/* somenteGratis (padrão, pedido do usuário em 12/12): só provedores com plano gratuito; os pagos nunca são chamados */
const CFG_PADRAO = { somenteGratis: true, orcamentoMes: 0, limitePorTarefa: 0.5, provedores: Object.fromEntries(Object.keys(PROV).map((id, i) => [id, { ligado: !!PROV[id].gratis, prioridade: i + 1, fixo: {}, gratis: !!PROV[id].gratis }])) };
export function config() { const c = ler('config.json', {}); const r = { ...CFG_PADRAO, ...c, provedores: { ...CFG_PADRAO.provedores } }; for (const id of Object.keys(PROV)) r.provedores[id] = { ...CFG_PADRAO.provedores[id], ...(c.provedores?.[id] || {}) }; return r; }
export function salvarConfig(novo) {
  const c = config();
  if (novo.somenteGratis != null) c.somenteGratis = !!novo.somenteGratis;
  if (novo.orcamentoMes != null) c.orcamentoMes = Math.max(0, Number(novo.orcamentoMes) || 0);
  if (novo.limitePorTarefa != null) c.limitePorTarefa = Math.max(0, Number(novo.limitePorTarefa) || 0);
  for (const [id, p] of Object.entries(novo.provedores || {})) {
    if (!PROV[id]) continue; const a = c.provedores[id];
    if (p.ligado != null) a.ligado = !!p.ligado;
    if (p.prioridade != null) a.prioridade = Math.max(1, Math.min(99, Number(p.prioridade) || 1));
    if (p.gratis != null) a.gratis = !!p.gratis;
    if (p.fixo) a.fixo = Object.fromEntries(Object.entries(p.fixo).filter(([n, m]) => ['low', 'medium', 'high'].includes(n) && typeof m === 'string').map(([n, m]) => [n, m.slice(0, 120)]));
  }
  gravar('config.json', c); return c;
}

/* estado vivo de cada provedor: modelos da conta, disjuntor, último erro, latência média */
const EST = ler('estado.json', {});
const est = (id) => (EST[id] ||= { modelos: [], modelosEm: 0, semCota: {}, falhasSeguidas: 0, abertoAte: 0, ultimoErro: '', ultimoErroEm: 0, latencia: 0, ok: 0, erros: 0 });
const salvarEst = () => gravar('estado.json', EST);

async function modelos(id) {
  const e = est(id);
  if (e.modelos.length && Date.now() - e.modelosEm < 12 * 3600e3) return e.modelos;
  e.modelos = await listarModelos(id); e.modelosEm = Date.now(); salvarEst(); return e.modelos;
}

/* consumo: uma linha por chamada (data/motor/uso.jsonl) */
const USO = arq('uso.jsonl');
function registrar(x) { fs.appendFileSync(USO, JSON.stringify({ em: new Date().toISOString(), ...x }) + '\n'); }
export function uso({ dias = 30 } = {}) {
  let linhas = []; try { linhas = fs.readFileSync(USO, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { /* vazio */ }
  const desde = Date.now() - dias * 864e5; linhas = linhas.filter((l) => Date.parse(l.em) >= desde);
  const mes = new Date().toISOString().slice(0, 7);
  const soma = (arr) => arr.reduce((a, l) => ({ req: a.req + 1, ent: a.ent + (l.entrada || 0), sai: a.sai + (l.saida || 0), custo: a.custo + (l.custo || 0), erros: a.erros + (l.ok ? 0 : 1) }), { req: 0, ent: 0, sai: 0, custo: 0, erros: 0 });
  const por = (k) => Object.fromEntries([...new Set(linhas.map((l) => l[k] || '—'))].map((v) => [v, soma(linhas.filter((l) => (l[k] || '—') === v))]));
  return { total: soma(linhas), mes: soma(linhas.filter((l) => String(l.em).startsWith(mes))), porProvedor: por('prov'), porProjeto: por('projeto'), porCategoria: por('categoria'), fallbacks: linhas.filter((l) => l.fallback).length, recentes: linhas.slice(-40).reverse() };
}
const gastoMes = () => uso({ dias: 31 }).mes.custo;
const custoDe = (id, nivel, ent, sai) => { const cf = config(); if (cf.somenteGratis || cf.provedores[id]?.gratis) return 0; const [pe, ps] = PROV[id].preco[nivel] || [0, 0]; return (ent * pe + sai * ps) / 1e6; };

/* cache de resultados (mesma tarefa, mesmo texto → não paga de novo) e trava de requisição duplicada */
const CACHE = ler('cache.json', {}); const EM_ANDAMENTO = new Map();
const hashDe = (o) => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 32);

/* ordem dos candidatos: ligado + com chave + disjuntor fechado; depois prioridade, saúde, latência e custo */
export function candidatos(nivel, { excluir = [] } = {}) {
  const c = config(), agora = Date.now();
  return Object.keys(PROV).filter((id) => c.provedores[id].ligado && chave(PROV[id].env) && !excluir.includes(id) && (!c.somenteGratis || PROV[id].gratis)).map((id) => {
    const e = est(id), P = c.provedores[id], [pe, ps] = PROV[id].preco[nivel] || [0, 0];
    const pago = !P.gratis && pe + ps > 0, saude = e.ok + e.erros ? e.erros / (e.ok + e.erros) : 0;
    return { id, aberto: e.abertoAte > agora, pago, nota: P.prioridade * 10 + saude * 20 + Math.min(e.latencia / 1000, 30) * 0.3 + (pe + ps) * (nivel === 'low' ? 2 : 0.3) };
  }).filter((x) => !x.aberto).sort((a, b) => a.nota - b.nota);
}

/* extrai JSON da resposta (alguns modelos cercam com ```json) */
export function extrairJSON(t) {
  const s = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(s); } catch { /* tenta o maior bloco */ }
  const i = s.indexOf('{'), j = s.lastIndexOf('}'); if (i >= 0 && j > i) return JSON.parse(s.slice(i, j + 1));
  throw new Error('resposta sem JSON válido');
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/* executa uma tarefa: tenta os candidatos em ordem; erro de crédito/chave abre o disjuntor por 1 h, 3 falhas seguidas por 5 min.
   Com json:true, resposta sem JSON válido (ou reprovada por validar) conta como falha e passa para o próximo provedor. */
export async function executar({ categoria = 'util', nivel, sistema, prompt, json = false, maxTokens = 2500, projeto = '', validar, cache = true, excluir = [] }) {
  nivel ||= CATEGORIAS[categoria]?.nivel || 'medium';
  const h = hashDe({ nivel, sistema, prompt, json });
  if (cache && CACHE[h] && Date.now() - CACHE[h].em < 7 * 864e5) { registrar({ categoria, nivel, projeto, prov: CACHE[h].prov, modelo: CACHE[h].modelo, ok: true, cache: true, custo: 0 }); return { ...CACHE[h].r, cache: true }; }
  if (EM_ANDAMENTO.has(h)) return EM_ANDAMENTO.get(h);
  const p = (async () => {
    const c = config(), tentativas = [];
    const lista = candidatos(nivel, { excluir });
    if (!lista.length) {
      const comChave = Object.keys(PROV).filter((id) => c.provedores[id].ligado && chave(PROV[id].env));
      if (!comChave.length) throw new ErroProvedor('nenhum provedor de IA disponível: coloque uma chave no bot/.env (ex.: GEMINI_API_KEY) e teste no painel do motor', { status: 503 });
      throw new ErroProvedor('provedores pausados por falhas recentes (' + comChave.map((id) => id + ': ' + est(id).ultimoErro.slice(0, 80)).join(' | ') + '); retome em alguns minutos', { status: 503 });
    }
    for (const [n, cand] of lista.entries()) {
      const id = cand.id, e = est(id);
      if (cand.pago && c.orcamentoMes > 0 && gastoMes() >= c.orcamentoMes) { tentativas.push(`${id}: orçamento do mês atingido`); continue; }
      if (cand.pago && !c.orcamentoMes && !c.provedores[id].gratis) { tentativas.push(`${id}: provedor pago sem orçamento definido`); continue; }
      let lista2 = [];
      try { const ms = await modelos(id); e.semCota ||= {}; lista2 = [...new Set([nivel, ...{ high: ['medium', 'low'], medium: ['low'], low: [] }[nivel]].map((nv) => modeloPara(id, nv, ms, c.provedores[id].fixo)))].filter((m) => m && !(e.semCota[m] > Date.now())); } catch (er) { falhou(id, er); tentativas.push(`${id}: ${er.message}`); continue; }
      if (!lista2.length) { tentativas.push(`${id}: sem modelo com cota para o nível ${nivel}`); continue; }
      let trocarProvedor = false;
      for (const modelo of lista2) {
      if (trocarProvedor) break;
      let pr = prompt;
      for (let rep = 0; rep < 2; rep++) {
        const t0 = Date.now();
        try {
          const r = await chamar(id, modelo, { sistema, prompt: pr, json, maxTokens });
          let dados = r.texto;
          if (json) dados = extrairJSON(r.texto);
          if (validar) { const prob = validar(dados); if (prob) { const x = new ErroProvedor('resultado reprovado: ' + prob); x.reprovado = true; throw x; } }
          const ms = Date.now() - t0, custo = custoDe(id, nivel, r.entrada, r.saida);
          e.latencia = e.latencia ? Math.round(e.latencia * 0.7 + ms * 0.3) : ms; e.ok++; e.falhasSeguidas = 0; salvarEst();
          registrar({ categoria, nivel, projeto, prov: id, modelo, ok: true, ms, entrada: r.entrada, saida: r.saida, custo, fallback: tentativas.length > 0 });
          const res = { dados, prov: id, modelo, ms, custo, tentativas };
          if (cache) { CACHE[h] = { em: Date.now(), prov: id, modelo, r: res }; gravar('cache.json', CACHE); }
          return res;
        } catch (er) {
          registrar({ categoria, nivel, projeto, prov: id, modelo, ok: false, erro: String(er.message).slice(0, 200), ms: Date.now() - t0 });
          tentativas.push(`${id}/${modelo}: ${String(er.message).slice(0, 160)}`);
          /* resultado reprovado na validação: devolve o problema ao mesmo modelo 1 vez; depois tenta o próximo modelo */
          if (er.reprovado || /JSON/.test(er.message)) { if (rep === 0) { pr = prompt + '\n\nSua resposta anterior foi recusada: ' + er.message + '. Corrija e devolva o JSON completo.'; continue; } break; }
          /* sem cota/crédito NESTE modelo: bloqueia só o modelo por 1 h e tenta o próximo modelo do mesmo provedor */
          if (er.credito || /quota|RESOURCE_EXHAUSTED/i.test(er.message)) { e.semCota[modelo] = Date.now() + 3600e3; salvarEst(); break; }
          const transit = er instanceof ErroProvedor ? er.transitorio : false;
          if (transit && rep === 0) { await espera(1500 + Math.random() * 1500); continue; } // 1 nova tentativa com espera (backoff)
          if (transit) { e.semCota[modelo] = Date.now() + 2 * 60e3; e.erros++; e.ultimoErro = String(er.message).slice(0, 300); e.ultimoErroEm = Date.now(); salvarEst(); break; } // sobrecarga: pausa só este modelo 2 min e tenta o próximo
          falhou(id, er); trocarProvedor = true; break; // erro de chave/pedido: próximo provedor
        }
      }
      }
    }
    throw new ErroProvedor('todos os provedores falharam: ' + tentativas.join(' | '), { status: 502 });
  })();
  EM_ANDAMENTO.set(h, p);
  try { return await p; } finally { EM_ANDAMENTO.delete(h); }
}
function falhou(id, er) {
  const e = est(id); e.erros++; e.falhasSeguidas++; e.ultimoErro = String(er.message).slice(0, 300); e.ultimoErroEm = Date.now();
  if (er.credito || er.status === 401 || er.status === 403) e.abertoAte = Date.now() + 3600e3;
  else if (e.falhasSeguidas >= 3) e.abertoAte = Date.now() + 5 * 60e3;
  salvarEst();
}

/* painel: situação de cada provedor (nunca devolve a chave) */
export function status() {
  const c = config(), agora = Date.now();
  return {
    somenteGratis: c.somenteGratis, orcamentoMes: c.orcamentoMes, limitePorTarefa: c.limitePorTarefa, gastoMes: gastoMes(), categorias: CATEGORIAS,
    provedores: Object.entries(PROV).map(([id, P]) => {
      const e = est(id), cf = c.provedores[id], temChave = !!chave(P.env);
      return { id, nome: P.nome, planoGratis: P.gratis || '', variavel: P.env, site: P.site, temChave, ligado: cf.ligado, prioridade: cf.prioridade, gratis: cf.gratis, fixo: cf.fixo, modelos: e.modelos.length, modeloAtivo: e.modelos.length ? { low: modeloPara(id, 'low', e.modelos, cf.fixo), medium: modeloPara(id, 'medium', e.modelos, cf.fixo), high: modeloPara(id, 'high', e.modelos, cf.fixo) } : null,
        situacao: c.somenteGratis && !P.gratis ? 'pago: bloqueado' : !temChave ? 'sem chave' : !cf.ligado ? 'desligado' : e.abertoAte > agora ? 'pausado até ' + new Date(e.abertoAte).toLocaleTimeString('pt-BR') : e.ok || e.modelos.length ? 'ok' : 'não testado',
        ultimoErro: e.ultimoErro, ultimoErroEm: e.ultimoErroEm ? new Date(e.ultimoErroEm).toISOString() : '', latencia: e.latencia, ok: e.ok, erros: e.erros };
    }),
  };
}
/* testar conexão: lista os modelos da conta e faz uma chamada mínima */
export async function testar(id) {
  if (!PROV[id]) throw new Error('provedor desconhecido');
  const e = est(id); e.modelosEm = 0; e.abertoAte = 0; e.falhasSeguidas = 0;
  try {
    const m = await modelos(id), modelo = modeloPara(id, 'low', m, config().provedores[id].fixo), t0 = Date.now();
    const r = await chamar(id, modelo, { sistema: 'Responda apenas com a palavra OK.', prompt: 'Teste de conexão.', maxTokens: 20, ms: 30000 });
    e.latencia = Date.now() - t0; e.ok++; e.ultimoErro = ''; salvarEst();
    registrar({ categoria: 'util', nivel: 'low', projeto: 'teste', prov: id, modelo, ok: true, ms: e.latencia, entrada: r.entrada, saida: r.saida, custo: custoDe(id, 'low', r.entrada, r.saida) });
    return { ok: true, modelos: m.length, modelo, resposta: r.texto.slice(0, 40), ms: e.latencia };
  } catch (er) { falhou(id, er); return { ok: false, erro: er.message }; }
}
