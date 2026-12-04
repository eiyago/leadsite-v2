/* Ponte LeadSite V2 ⇄ Oliosta (agente que só PROSPECTA no WhatsApp; a venda do site é nossa).
   node oliosta.js encher [N]   → põe na fila do Supabase os N melhores leads com WhatsApp de celular, sem site
                                  e SEM Instagram (esses ficam com a prospecção do Instagram), com mensagem_1 e mensagem_2 prontas
   node oliosta.js status       → resumo da fila (quantos na fila / enviados / responderam / interessados)
   node oliosta.js quentes      → quem respondeu ou se interessou: é a nossa vez de vender (R$500 → R$250 → pergunta sincera) */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as F from './src/funil.js';
import { linkPrevia } from './src/site-link.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const env = Object.fromEntries(readFileSync(join(AQUI, '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()]));
const SB = env.SUPABASE_URL, KEY = env.SUPABASE_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const api = async (path, opt = {}) => {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...opt, headers: { ...H, ...(opt.headers || {}) } });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return r.status === 204 ? null : r.json().catch(() => null);
};
const limpa = (s) => String(s || '').replace(/\*/g, '');
const [cmd, nArg] = process.argv.slice(2);

if (cmd === 'encher') {
  const N = Math.min(+nArg || 20, 60);
  const db = JSON.parse(readFileSync(join(AQUI, 'data', 'robo.json'), 'utf8'));
  const ja = new Set(((await api('prospeccao?select=lead_id')) || []).map((x) => x.lead_id));
  const temInsta = (l) => !!(l.sx?.ig || l.insta || /instagram\.com/i.test(l.site || ''));
  const aptos = Object.values(db.leads)
    .filter((l) => l.mobile && l.telDigits && !l.siteProprio && !(l.site && !/instagram|facebook|linktr|wa\.me/i.test(l.site)))
    .filter((l) => (!l.etapa || /^(novo|fila|minerado)$/.test(l.etapa)) && !l.canal && !temInsta(l) && !ja.has(l.id))
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, N);
  const linhas = [];
  for (const l of aptos) {
    let link = '';
    try { link = await linkPrevia(l); } catch { /* sem prévia: vai só a mensagem 1 */ }
    linhas.push({
      lead_id: l.id, nome: l.nome, telefone: '55' + String(l.telDigits).replace(/^55/, ''),
      categoria: l.categoria || null, cidade: l.cidade || null, nota: l.rating || null, avaliacoes: l.reviews || null,
      mensagem_1: limpa(`${F.oi(l)} ${F.pitch(l)}`),
      mensagem_2: link ? limpa(F.valor(l, link)) : null,
      link_previa: link || null, status: 'fila',
    });
  }
  if (linhas.length) await api('prospeccao', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(linhas) });
  const reg = join(AQUI, 'data', 'oliosta.json');
  const r = existsSync(reg) ? JSON.parse(readFileSync(reg, 'utf8')) : {};
  for (const x of linhas) r[x.lead_id] = { nome: x.nome, em: new Date().toISOString() };
  writeFileSync(reg, JSON.stringify(r, null, 2));
  console.log(`fila +${linhas.length} (aptos sem Instagram, com celular e sem site)`);
} else if (cmd === 'status') {
  const rows = (await api('prospeccao?select=status')) || [];
  const c = rows.reduce((a, x) => ((a[x.status] = (a[x.status] || 0) + 1), a), {});
  console.log(JSON.stringify(c));
} else if (cmd === 'quentes') {
  const rows = (await api('prospeccao?select=lead_id,nome,telefone,cidade,status,resposta,link_previa,resposta_em&status=in.(respondeu,interessado)&order=resposta_em.desc')) || [];
  if (!rows.length) console.log('nenhum lead respondeu ainda');
  rows.forEach((x) => console.log(`${x.status === 'interessado' ? '🔥' : '💬'} ${x.nome} (${x.cidade || '-'}) · ${x.telefone} · "${String(x.resposta || '').slice(0, 80)}" · ${x.link_previa || ''}`));
} else {
  console.log('uso: node oliosta.js encher [N] | status | quentes');
}
