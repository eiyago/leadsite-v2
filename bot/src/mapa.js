/* Visão geral do painel: números reais da operação, por cidade, por dia e por canal (só leitura) */
import { DB } from './db.js';
import { CFG, agoraBR } from './config.js';
import { conectado } from './wa.js';

const dia = (iso) => (iso ? new Date(iso).toLocaleDateString('sv-SE', { timeZone: CFG.fuso }) : '');
const contatoEm = (l) => l.abordadoEm || l.igInicio || l.txt?.chamadoEm || (l.etapa === 'ig_enviado' ? l.igEm : '') || '';
const venda = (l) => l.etapa === 'convertido' || l.txt?.fim === 'venda';
/* qualificada = passou na análise de marca: foi aprovada para contato ou já tem prévia montada (perfis pulados não contam) */
const qualificada = (l) => l.etapa !== 'ig_pulado' && !!(l.linkPrevia || l.igInicio || l.abordadoEm || l.wppOk || l.txt);
const canal = (l) => (l.txt ? 'whatsapp02' : l.igInicio || /^ig_/.test(l.etapa || '') && l.igEm ? 'instagram' : l.abordadoEm ? 'whatsapp01' : '');
const ETAPA = { dor: 'Problema', oferta: 'Ouviu o preço', materiais: 'Enviando materiais', oi: 'Primeiro contato', ig_abertura: 'Primeiro contato', ig_oi: 'Primeiro contato', ig_apresenta: 'Apresentação', ig_pitch: 'Apresentação', ig_dor: 'Problema e prévia', ig_valor: 'Viu a prévia',
  ig_explica: 'Tirando dúvidas', ig_preco: 'Recebeu o preço', ig_objecao: 'Objeção', ig_fu1: 'Follow-up 1', ig_fu2: 'Follow-up 2', ig_ultima: 'Última proposta', ig_confirma: 'Aceitou', negociando: 'Negociando',
  txt_frio: 'WhatsApp 02', convertido: 'Venda', perdido: 'Perdido', optout: 'Pediu para parar' };

export function painelMapa() {
  const L = DB.leads(); const t = agoraBR();
  const cidades = new Map(); const totais = { encontradas: 0, qualificadas: 0, mensagens: 0, respostas: 0, vendas: 0 };
  const serie = new Map(); const canais = { instagram: z(), whatsapp01: z(), whatsapp02: z() };
  const passo = (d, k) => { if (!d) return; const s = serie.get(d) || { encontradas: 0, mensagens: 0, respostas: 0, vendas: 0 }; s[k]++; serie.set(d, s); };
  const lotes = new Map(); const eventos = [];
  for (const l of L) {
    const [nome, uf = ''] = String(l.cidade || 'Sem cidade').split(',').map((x) => x.trim());
    const c = cidades.get(nome) || { cidade: nome, uf, pais: 'BR', encontradas: 0, qualificadas: 0, mensagens: 0, respostas: 0, vendas: 0, cat: {} };
    const ct = contatoEm(l), ok = venda(l), q = qualificada(l);
    c.encontradas++; totais.encontradas++; c.cat[l.categoria] = (c.cat[l.categoria] || 0) + 1;
    if (q) { c.qualificadas++; totais.qualificadas++; }
    if (ct) { c.mensagens++; totais.mensagens++; }
    if (l.respondeu) { c.respostas++; totais.respostas++; }
    if (ok) { c.vendas++; totais.vendas++; }
    cidades.set(nome, c);
    passo(dia(l.mineradoEm), 'encontradas'); passo(dia(ct), 'mensagens'); passo(dia(l.respondeuEm), 'respostas'); if (ok) passo(dia(l.txt?.fimEm || l.atualizado), 'vendas');
    const k = canal(l); if (k) { canais[k].mensagens++; if (l.respondeu) canais[k].respostas++; if (ok) canais[k].vendas++; }
    /* atividade: busca no Google agrupada por dia e cidade; contato, resposta e venda um a um */
    if (l.mineradoEm) { const key = dia(l.mineradoEm) + '|' + nome; const b = lotes.get(key) || { tipo: 'busca', em: l.mineradoEm, cidade: nome, n: 0 }; b.n++; if (l.mineradoEm > b.em) b.em = l.mineradoEm; lotes.set(key, b); }
    const base = { nome: l.nome, cidade: nome, categoria: l.categoria };
    if (ct) eventos.push({ tipo: 'contato', em: ct, canal: k, ...base });
    if (l.respondeuEm) eventos.push({ tipo: 'resposta', em: l.respondeuEm, canal: k, ...base });
    if (ok) eventos.push({ tipo: 'venda', em: l.txt?.fimEm || l.atualizado, canal: k, ...base });
  }
  const dias = [...serie.keys()].sort();
  const lista = [...cidades.values()].map(({ cat, ...c }) => ({ ...c, categorias: Object.entries(cat).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, v]) => ({ n, v })) }))
    .sort((a, b) => b.encontradas - a.encontradas);
  const oportunidades = L.filter((l) => l.respondeu && !['perdido', 'optout', 'convertido'].includes(l.etapa) && !l.soDono)
    .sort((a, b) => String(b.respondeuEm || b.atualizado).localeCompare(String(a.respondeuEm || a.atualizado))).slice(0, 8)
    .map((l) => ({ id: l.id, nome: l.nome, categoria: l.categoria, cidade: String(l.cidade || '').split(',')[0], etapa: ETAPA[l.etapa] || l.etapa, canal: canal(l), em: l.respondeuEm || l.atualizado, previa: !!l.linkPrevia, rating: l.rating, reviews: l.reviews }));
  const atividade = [...eventos, ...lotes.values()].filter((e) => e.em).sort((a, b) => String(b.em).localeCompare(String(a.em))).slice(0, 24);
  return {
    geradoEm: new Date().toISOString(), hoje: t.data, totais, cidades: lista, canais,
    serie: dias.map((d) => ({ dia: d, ...serie.get(d) })), atividade, oportunidades,
    sistema: { conectado: conectado(), pausado: !!DB.meta.pausado, enviadosHoje: DB.enviadosHoje(t.data), ultimoEnvio: DB.meta.ultimoEnvio || null },
  };
}
function z() { return { mensagens: 0, respostas: 0, vendas: 0 }; }
