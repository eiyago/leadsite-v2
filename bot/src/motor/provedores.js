/* NEXO AI ENGINE — camada de provedores.
   Cada provedor é um adaptador com: nome da variável da chave (só no bot/.env), como listar modelos,
   como chamar e como reconhecer erro de crédito. Para incluir outro provedor compatível com a API da OpenAI,
   basta mais um item em PROV (nada mais muda).
   As chaves são lidas do bot/.env a cada uso: o usuário cola a chave e clica em "Testar", sem reiniciar o robô. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const ENV = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '.env');
export function chave(variavel) {
  try { const v = dotenv.parse(fs.readFileSync(ENV))[variavel]; if (v && v.trim()) return v.trim(); } catch { /* sem .env */ }
  return (process.env[variavel] || '').trim();
}

/* preferência de modelo por nível (o 1º que existir na lista do provedor vence; a lista real vem da API).
   Preço em US$ por milhão de tokens (entrada/saída): ESTIMATIVA para o controle de orçamento, ajustável no painel. */
export const PROV = {
  anthropic: {
    nome: 'Anthropic Claude', env: 'ANTHROPIC_API_KEY', tipo: 'anthropic', base: 'https://api.anthropic.com/v1', site: 'https://console.anthropic.com/settings/keys',
    pref: { low: [/haiku/], medium: [/sonnet/], high: [/opus/, /sonnet/] },
    preco: { low: [1, 5], medium: [3, 15], high: [5, 25] },
  },
  openai: {
    nome: 'OpenAI GPT', env: 'OPENAI_API_KEY', tipo: 'openai', base: 'https://api.openai.com/v1', site: 'https://platform.openai.com/api-keys',
    pref: { low: [/^gpt-[\d.]+-?mini$/, /mini/], medium: [/^gpt-[\d.]+$/, /^gpt-4\.1$/, /^gpt-4o$/], high: [/^gpt-[\d.]+$/, /^o\d$/] },
    preco: { low: [0.4, 1.6], medium: [2, 8], high: [2, 8] }, excluir: /audio|realtime|tts|transcribe|image|embedding|search|moderation|dall|whisper|codex|instruct|preview/,
  },
  gemini: {
    nome: 'Google Gemini', gratis: 'plano grátis do AI Studio (sem faturamento)', env: 'GEMINI_API_KEY', tipo: 'gemini', base: 'https://generativelanguage.googleapis.com/v1beta', site: 'https://aistudio.google.com/app/apikey',
    pref: { low: [/^gemini-flash-lite-latest$/, /^gemini-[\d.]+-flash-lite$/], medium: [/^gemini-flash-latest$/, /^gemini-[\d.]+-flash$/], high: [/^gemini-pro-latest$/, /^gemini-[\d.]+-pro$/, /^gemini-flash-latest$/] },
    preco: { low: [0.1, 0.4], medium: [0.3, 2.5], high: [1.25, 10] }, excluir: /nano|banana|omni|customtools|image|tts|audio|embedding|live|thinking-exp|vision|learnlm|gemma|aqa|veo|imagen|robotics|computer/,
  },
  openrouter: {
    nome: 'OpenRouter', gratis: 'só modelos :free', env: 'OPENROUTER_API_KEY', tipo: 'openai', base: 'https://openrouter.ai/api/v1', site: 'https://openrouter.ai/settings/keys',
    /* só modelos gratuitos por padrão: OpenRouter é o reserva sem custo */
    pref: { low: [/:free$/], medium: [/:free$/], high: [/:free$/] }, filtro: /:free$/,
    preco: { low: [0, 0], medium: [0, 0], high: [0, 0] },
  },
  groq: {
    nome: 'Groq', gratis: 'plano grátis com limite por minuto', env: 'GROQ_API_KEY', tipo: 'openai', base: 'https://api.groq.com/openai/v1', site: 'https://console.groq.com/keys',
    pref: { low: [/8b|instant/], medium: [/70b|versatile/], high: [/70b|versatile|120b/] },
    preco: { low: [0.05, 0.08], medium: [0.6, 0.8], high: [0.6, 0.8] }, excluir: /whisper|tts|guard|playai/,
  },
  deepseek: {
    nome: 'DeepSeek', env: 'DEEPSEEK_API_KEY', tipo: 'openai', base: 'https://api.deepseek.com/v1', site: 'https://platform.deepseek.com/api_keys',
    pref: { low: [/chat/], medium: [/chat/], high: [/reasoner/, /chat/] },
    preco: { low: [0.3, 1.1], medium: [0.3, 1.1], high: [0.6, 2.2] },
  },
  cerebras: {
    nome: 'Cerebras', gratis: 'plano grátis com limite diário', env: 'CEREBRAS_API_KEY', tipo: 'openai', base: 'https://api.cerebras.ai/v1', site: 'https://cloud.cerebras.ai/platform',
    pref: { low: [/llama3\.1-8b|8b/], medium: [/70b|qwen|gpt-oss/], high: [/gpt-oss-120b|235b|70b|qwen/] },
    preco: { low: [0, 0], medium: [0, 0], high: [0, 0] },
  },
  mistral: {
    nome: 'Mistral', gratis: 'plano Experiment (grátis)', env: 'MISTRAL_API_KEY', tipo: 'openai', base: 'https://api.mistral.ai/v1', site: 'https://console.mistral.ai/api-keys',
    pref: { low: [/small-latest/], medium: [/medium-latest/, /large-latest/], high: [/large-latest/, /medium-latest/] },
    preco: { low: [0.1, 0.3], medium: [0.4, 2], high: [2, 6] }, excluir: /embed|moderation|ocr|codestral-mamba/,
  },
};

export class ErroProvedor extends Error {
  constructor(msg, { status = 0, credito = false, transitorio = false } = {}) { super(msg); this.status = status; this.credito = credito; this.transitorio = transitorio; }
}
const CREDITO = /credit|billing|balance|quota|insufficient|payment|exceeded your current|RESOURCE_EXHAUSTED/i;

async function req(url, opts, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { ...opts, signal: ac.signal });
    const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* não é JSON */ }
    if (!r.ok) {
      const msg = String(j?.error?.message || j?.error || j?.message || txt || r.statusText).slice(0, 300);
      // limite por minuto não é falta de crédito: pausa curta, não 1 hora
      throw new ErroProvedor(`HTTP ${r.status}: ${msg}`, { status: r.status, credito: r.status === 402 || ((r.status === 400 || r.status === 403 || (r.status === 429 && !/per ?minute/i.test(txt))) && CREDITO.test(msg)), transitorio: r.status === 429 || r.status >= 500 });
    }
    return j;
  } catch (e) {
    if (e instanceof ErroProvedor) throw e;
    throw new ErroProvedor(e.name === 'AbortError' ? `tempo esgotado (${Math.round(ms / 1000)} s)` : e.message, { transitorio: true });
  } finally { clearTimeout(t); }
}

const cab = (id, k) => {
  const P = PROV[id];
  if (P.tipo === 'anthropic') return { 'x-api-key': k, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' };
  if (P.tipo === 'gemini') return { 'x-goog-api-key': k, 'content-type': 'application/json' };
  return { authorization: 'Bearer ' + k, 'content-type': 'application/json', ...(id === 'openrouter' ? { 'X-Title': 'Nexo AI Engine' } : {}) };
};

/* lista de modelos que a conta realmente tem */
export async function listarModelos(id) {
  const P = PROV[id], k = chave(P.env); if (!k) throw new ErroProvedor('sem chave (' + P.env + ' no bot/.env)', { status: 401 });
  if (P.tipo === 'gemini') {
    const j = await req(`${P.base}/models?pageSize=200`, { headers: cab(id, k) }, 20000);
    return (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace(/^models\//, '')).filter((m) => !P.excluir?.test(m));
  }
  const j = await req(`${P.base}/models${P.tipo === 'anthropic' ? '?limit=100' : ''}`, { headers: cab(id, k) }, 20000);
  return (j.data || []).map((m) => m.id).filter((m) => (!P.excluir || !P.excluir.test(m)) && (!P.filtro || P.filtro.test(m)));
}

/* escolhe o modelo do nível pela preferência, dentro do que a conta tem; o usuário pode fixar um no painel */
export function modeloPara(id, nivel, modelos, fixo) {
  if (fixo?.[nivel] && modelos.includes(fixo[nivel])) return fixo[nivel];
  for (const re of PROV[id].pref[nivel] || []) { const m = modelos.filter((x) => re.test(x)).sort().reverse()[0]; if (m) return m; }
  return modelos[0] || '';
}

/* chamada: devolve { texto, entrada, saida } (tokens informados pelo provedor) */
export async function chamar(id, modelo, { sistema, prompt, maxTokens = 2000, json = false, ms = 90000 }) {
  const P = PROV[id], k = chave(P.env); if (!k) throw new ErroProvedor('sem chave', { status: 401 });
  if (P.tipo === 'anthropic') {
    const j = await req(`${P.base}/messages`, { method: 'POST', headers: cab(id, k), body: JSON.stringify({ model: modelo, max_tokens: maxTokens, system: sistema, messages: [{ role: 'user', content: prompt }] }) }, ms);
    return { texto: (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(''), entrada: j.usage?.input_tokens || 0, saida: j.usage?.output_tokens || 0 };
  }
  if (P.tipo === 'gemini') {
    const corpo = { systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens, ...(json ? { responseMimeType: 'application/json' } : {}) } };
    const j = await req(`${P.base}/models/${encodeURIComponent(modelo)}:generateContent`, { method: 'POST', headers: cab(id, k), body: JSON.stringify(corpo) }, ms);
    return { texto: (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join(''), entrada: j.usageMetadata?.promptTokenCount || 0, saida: j.usageMetadata?.candidatesTokenCount || 0 };
  }
  const corpo = { model: modelo, max_tokens: maxTokens, messages: [{ role: 'system', content: sistema }, { role: 'user', content: prompt }], ...(json && id !== 'openrouter' ? { response_format: { type: 'json_object' } } : {}) };
  if (/^(o\d|gpt-5)/.test(modelo)) { delete corpo.max_tokens; corpo.max_completion_tokens = maxTokens; }
  const j = await req(`${P.base}/chat/completions`, { method: 'POST', headers: cab(id, k), body: JSON.stringify(corpo) }, ms);
  return { texto: j.choices?.[0]?.message?.content || '', entrada: j.usage?.prompt_tokens || 0, saida: j.usage?.completion_tokens || 0 };
}
