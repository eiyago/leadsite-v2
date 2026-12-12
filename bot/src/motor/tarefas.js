/* NEXO AI ENGINE — tarefas com etapas salvas em disco e agentes especializados.
   Um site Premium = uma tarefa (data/motor/jobs/<id>.json) com memória própria (fatos do lead + decisões de cada agente).
   Cada etapa grava o resultado antes da próxima: se um provedor cair, a tarefa retoma da etapa que parou, sem refazer as outras.
   Agentes com IA: pesquisador → diretor criativo → redator → controle de qualidade (com 1 rodada de correção, sem laço infinito).
   Design, desenvolvimento e animação ficam no motor de templates Pro (js/site-pro.js): é código testado, não código gerado na hora. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { executar, config } from './motor.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'motor', 'jobs');
fs.mkdirSync(DIR, { recursive: true });
const arq = (id) => path.join(DIR, id.replace(/[^\w-]/g, '') + '.json');
export const lerJob = (id) => { try { return JSON.parse(fs.readFileSync(arq(id), 'utf8')); } catch { return null; } };
const salvar = (j) => { j.atualizado = new Date().toISOString(); const t = arq(j.id) + '.tmp'; fs.writeFileSync(t, JSON.stringify(j, null, 1)); fs.renameSync(t, arq(j.id)); };
export function listarJobs(n = 30) {
  return fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => { try { const j = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); return { id: j.id, lead: j.fatos?.nome, estado: j.estado, etapa: j.etapa, criado: j.criado, atualizado: j.atualizado, custo: j.custo, fallbacks: j.fallbacks, erro: j.erro }; } catch { return null; } }).filter(Boolean).sort((a, b) => String(b.atualizado).localeCompare(String(a.atualizado))).slice(0, n);
}

/* temas Pro disponíveis (mesmas chaves de js/site-pro.js) */
const TEMAS = {
  dental: 'Sorriso: clínicas, dentistas, saúde e estética facial. Claro e confiável, serifa elegante, vidro.',
  burger: 'Brasa: hamburguerias, lanches, pizzarias, restaurantes de impacto. Título gigante em blocos, fogo.',
  auto: 'Motor: oficinas, mecânica, autopeças, revendas, lanternagem. Nome vazado gigante, linhas de velocidade.',
  detail: 'Gloss: estética automotiva, lava-jato premium, polimento, PPF, vitrificação. Brilho e reflexo.',
  barber: 'Navalha: barbearias, tatuagem, salões masculinos, marcas clássicas. Pôster em arco, dourado.',
  fitness: 'Pulse: academias, crossfit, pilates, lutas, esportes. Energia, nome gigante, cor neon.',
};
const IDIOMA = { pt: 'português do Brasil', en: 'inglês dos EUA', es: 'espanhol' };
const ETAPAS = ['pesquisa', 'direcao', 'redacao', 'qualidade', 'montagem'];

const REGRAS = `Regras obrigatórias:
- Use SOMENTE os fatos fornecidos. Nunca invente números, anos de experiência, prêmios, certificações, preços, depoimentos, nomes de pessoas, marcas atendidas ou promoções.
- Se um fato não foi fornecido, não afirme. Prefira frases verdadeiras e específicas a frases genéricas.
- Nada de exageros ("o melhor da cidade", "nº 1"). Tom de marca premium, direto e humano.
- Responda apenas com JSON válido, sem texto fora do JSON.`;

/* números presentes no texto gerado precisam existir nos fatos (barreira contra estatística inventada) */
const numerosInventados = (txt, fatosTxt) => (String(txt).match(/\d+(?:[.,]\d+)?/g) || []).filter((n) => !fatosTxt.includes(n) && !fatosTxt.includes(n.replace(',', '.')));

function fatosDoLead(l) {
  const rv = (l.avaliacoes || []).filter((v) => v && v.t).slice(0, 8).map((v) => ({ nota: v.r, texto: String(v.t).slice(0, 400) }));
  return {
    nome: l.nome, categoria: l.categoria || '', cidade: l.cidade || '', endereco: l.endereco || '', notaGoogle: l.rating || null, totalAvaliacoes: l.reviews || null,
    horarios: l.horarios || l.h || null, instagram: l.instagram || l.ig || '', bioInstagram: String(l.bio || '').slice(0, 600), servicosInformados: (l.servicos || []).slice(0, 12),
    avaliacoes: rv, corDaMarca: /^#[0-9a-f]{6}$/i.test(l.sx?.ac || '') ? l.sx.ac : '', observacoes: String(l.obs || l.notas || '').slice(0, 600),
  };
}

/* ---------- agentes ---------- */
const AGENTES = {
  async pesquisa(j) {
    const r = await executar({ categoria: 'bi', projeto: j.id, json: true, maxTokens: 1500,
      sistema: 'Você é o Pesquisador da Nexo Digital: analisa um negócio local a partir dos fatos dados e organiza o que é real e útil para um site. ' + REGRAS,
      prompt: `Fatos do negócio:\n${JSON.stringify(j.fatos)}\n\nDevolva JSON: {"segmento": "...", "publico": "quem compra, em 1 frase", "elogiosReais": ["temas que aparecem nas avaliações"], "diferenciaisReais": ["só o que os fatos mostram"], "servicosProvaveis": ["serviços citados nos fatos ou típicos da categoria"], "faltando": ["informações que o dono precisa confirmar"]}`,
      validar: (d) => (!d.segmento ? 'sem segmento' : null) });
    return r;
  },
  async direcao(j) {
    const r = await executar({ categoria: 'design', projeto: j.id, json: true, maxTokens: 800,
      sistema: 'Você é o Diretor Criativo da Nexo Digital. Escolhe o modelo Pro (estilo MotionSites) que combina com o negócio. ' + REGRAS,
      prompt: `Negócio: ${JSON.stringify({ nome: j.fatos.nome, categoria: j.fatos.categoria, corDaMarca: j.fatos.corDaMarca })}\nPesquisa: ${JSON.stringify(j.memoria.pesquisa)}\nModelos:\n${Object.entries(TEMAS).map(([k, v]) => `- ${k}: ${v}`).join('\n')}\n\nDevolva JSON: {"pro": "uma das chaves", "cor": "#rrggbb só se a marca não tiver cor (senão vazio)", "motivo": "1 frase"}`,
      validar: (d) => (!TEMAS[d.pro] ? 'modelo inexistente' : d.cor && !/^#[0-9a-f]{6}$/i.test(d.cor) ? 'cor inválida' : null) });
    return r;
  },
  async redacao(j) {
    const fatosTxt = JSON.stringify(j.fatos);
    const r = await executar({ categoria: 'copy', nivel: 'high', projeto: j.id, json: true, maxTokens: 2200,
      sistema: `Você é o Redator da Nexo Digital: escreve textos de site premium em ${IDIOMA[j.lg]}, com linguagem do mercado local. ` + REGRAS,
      prompt: `Fatos: ${fatosTxt}\nPesquisa: ${JSON.stringify(j.memoria.pesquisa)}\nDireção: ${JSON.stringify(j.memoria.direcao)}\n\nEscreva em ${IDIOMA[j.lg]}. Devolva JSON:
{"titulo": "título da abertura, 3 a 7 palavras, forte e específico do negócio", "subtitulo": "1 frase com o que fazem e onde", "sobre": "2 a 3 frases sobre o negócio, só com fatos", "servicos": [["nome curto", "1 frase de benefício"]], "diferenciais": [["título curto", "1 frase"]]}
Máximo 6 serviços e 4 diferenciais. Sem preços.`,
      validar: (d) => {
        if (!d.titulo || String(d.titulo).split(/\s+/).length > 9) return 'título ausente ou longo';
        if (!Array.isArray(d.servicos) || !d.servicos.length) return 'sem serviços';
        const inv = numerosInventados([d.titulo, d.subtitulo, d.sobre, JSON.stringify(d.servicos), JSON.stringify(d.diferenciais)].join(' '), fatosTxt);
        return inv.length ? 'números que não estão nos fatos (' + inv.join(', ') + '): tire todos os números que não aparecem nos fatos' : null;
      } });
    return r;
  },
  async qualidade(j) {
    const r = await executar({ categoria: 'qa', projeto: j.id, json: true, maxTokens: 1500,
      sistema: 'Você é o Controle de Qualidade da Nexo Digital. Confere se o texto do site respeita os fatos, o idioma e as regras, e corrige o que estiver errado. ' + REGRAS,
      prompt: `Fatos: ${JSON.stringify(j.fatos)}\nIdioma exigido: ${IDIOMA[j.lg]}\nTexto: ${JSON.stringify(j.memoria.redacao)}\n\nDevolva JSON: {"aprovado": true|false, "problemas": ["..."], "correcao": {SÓ os campos que precisam mudar, no mesmo formato do texto}}
Serviços típicos da categoria são aceitáveis (o dono confirma antes de publicar): não remova a lista inteira, só itens claramente impróprios.`,
      validar: (d) => (typeof d.aprovado !== 'boolean' ? 'sem veredito' : null) });
    /* 1 rodada de correção: aplica a correção só se ela também passar na barreira de números */
    const cor = r.dados.correcao || {};
    if (!r.dados.aprovado && Object.keys(cor).length && !numerosInventados(JSON.stringify(cor), JSON.stringify(j.fatos)).length) {
      if (Array.isArray(cor.servicos) && !cor.servicos.length) delete cor.servicos; // nunca deixa o site sem serviços
      if (cor.titulo && String(cor.titulo).split(/\s+/).length > 9) delete cor.titulo;
      j.memoria.redacao = { ...j.memoria.redacao, ...cor };
    }
    return r;
  },
  /* montagem: sem IA. Converte as decisões no formato que o Studio e o motor de templates usam */
  async montagem(j) {
    const t = j.memoria.redacao, d = j.memoria.direcao, lim = (s, n) => String(s || '').trim().slice(0, n);
    const sx = { pro: d.pro, hl: lim(t.titulo, 80), sub: lim(t.subtitulo, 180), ab: lim(t.sobre, 600),
      sv: (t.servicos || []).slice(0, 6).map((s) => [lim(s[0], 40), lim(s[1], 140)]).filter((s) => s[0]),
      pk: (t.diferenciais || []).slice(0, 4).map((s) => [lim(s[0], 40), lim(s[1], 160)]).filter((s) => s[0]) };
    if (!j.fatos.corDaMarca && /^#[0-9a-f]{6}$/i.test(d.cor || '')) sx.ac = d.cor;
    const confirmar = [...(j.memoria.pesquisa?.faltando || [])]; if (!j.fatos.servicosInformados.length) confirmar.unshift('Confirmar a lista de serviços (sugerida a partir da categoria e das avaliações)');
    return { dados: { sx, confirmar }, prov: 'local', modelo: 'templates Pro', custo: 0 };
  },
};

/* roda as etapas que faltam; guarda cada uma antes de seguir (checkpoint) */
const rodando = new Set();
export async function rodar(id) {
  if (rodando.has(id)) return lerJob(id);
  rodando.add(id);
  const j = lerJob(id);
  try {
    j.estado = 'rodando'; j.erro = ''; salvar(j);
    for (const et of ETAPAS) {
      if (j.feitas.includes(et)) continue;
      const lim = config().limitePorTarefa;
      if (lim > 0 && j.custo >= lim) throw new Error(`limite de custo por tarefa atingido (US$ ${lim})`);
      j.etapa = et; salvar(j);
      const r = await AGENTES[et](j);
      if (et !== 'qualidade') j.memoria[et] = r.dados; else j.memoria.qa = r.dados;
      j.custo = Math.round(((j.custo || 0) + (r.custo || 0)) * 1e6) / 1e6;
      if (r.tentativas?.length) j.fallbacks = (j.fallbacks || 0) + r.tentativas.length;
      j.log.push({ etapa: et, prov: r.prov, modelo: r.modelo, cache: !!r.cache, custo: r.custo || 0, em: new Date().toISOString(), falhas: r.tentativas || [] });
      j.feitas.push(et); salvar(j);
    }
    j.estado = 'pronto'; j.etapa = ''; j.resultado = j.memoria.montagem; salvar(j);
  } catch (e) {
    j.estado = /nenhum provedor/.test(e.message) ? 'aguardando credencial' : 'erro'; j.erro = String(e.message).slice(0, 500); salvar(j);
  } finally { rodando.delete(id); }
  return lerJob(id);
}

/* modo autônomo: cria a tarefa e roda tudo em segundo plano; o Studio acompanha por /motor/job/:id */
export function criarJob(lead, { lg = 'pt' } = {}) {
  if (!lead?.nome) throw new Error('lead sem nome');
  const fatos = fatosDoLead(lead);
  const id = 'j' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
  const j = { id, leadId: lead.id || '', lg: IDIOMA[lg] ? lg : 'pt', fatos, memoria: {}, feitas: [], estado: 'na fila', etapa: '', custo: 0, fallbacks: 0, log: [], criado: new Date().toISOString() };
  salvar(j); rodar(id); return j;
}
export function retomar(id) { const j = lerJob(id); if (!j) throw new Error('tarefa não encontrada'); if (j.estado === 'pronto') return j; rodar(id); return { ...j, estado: 'rodando' }; }
