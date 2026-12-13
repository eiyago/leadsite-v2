/* Acesso do dono: cadastra o site no Supabase (chave secret, só no servidor) e gera link oficial + senha.
   O dono entra pelo próprio site: cadeado no rodapé (ou #painel no fim do link) e digita a senha. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomInt } from 'node:crypto';
import { linkLongo, encurtar } from './site-link.js';
import { slugDe } from './midia.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ARQ = join(AQUI, '..', 'data', 'paineis.json');
const env = () => Object.fromEntries(readFileSync(join(AQUI, '..', '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()]));

/* senha inicial ÚNICA por site (usuário, 13/12): sorteada com crypto, fácil de digitar no celular (sem 0/O, 1/l/I).
   Antes era uma senha igual para todos (SENHA_PAINEL), e o endereço do painel sai do nome da empresa: um dono
   podia abrir o painel de outro que ainda não tinha trocado a senha. O dono continua podendo trocar no painel. */
const LETRAS = 'abcdefghjkmnpqrstuvwxyz', NUM = '23456789';
export function senhaUnica() {
  const p = (a, n) => Array.from({ length: n }, () => a[randomInt(a.length)]).join('');
  return p(LETRAS, 4) + '-' + p(NUM, 4) + '-' + p(LETRAS, 4); // ~56 bits
}
/* o endereço do painel sai do nome; dois negócios com o mesmo nome não podem dividir painel */
function sidLivre(base, id, todos) {
  const usado = new Set(Object.entries(todos).filter(([k]) => k !== id).map(([, v]) => v.sid));
  let sid = base, n = 2; while (usado.has(sid)) sid = base + '-' + n++;
  return sid;
}

export async function criarAcesso(l, comPainel = true) {
  if (!comPainel) { const site = await encurtar(linkLongo(l, { x: 1 })); return { nome: l.nome, site, senha: '', acesso: '', semPainel: true, mensagem: `Seu site está no ar ✅\n${site}` }; }
  const e = env();
  if (!e.SUPABASE_URL || !e.SUPABASE_KEY) throw new Error('Supabase não configurado no .env');
  const todos = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : {};
  const antes = todos[l.id]; // mesmo cliente pedindo de novo: mantém o painel e a senha já enviados
  const sid = antes?.sid || sidLivre(slugDe(l), l.id, todos);
  const senha = antes?.token || senhaUnica();
  const r = await fetch(`${e.SUPABASE_URL}/rest/v1/sites?on_conflict=site`, {
    method: 'POST',
    headers: { apikey: e.SUPABASE_KEY, Authorization: `Bearer ${e.SUPABASE_KEY}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ site: sid, nome: l.nome, token: senha }),
  });
  const semPainel = !r.ok; // tabela ainda não criada: entrega o site oficial sem painel
  if (semPainel) { const site = await encurtar(linkLongo(l, { x: 1 })); return { nome: l.nome, site, senha: '', acesso: '', semPainel: true, mensagem: `Seu site está no ar ✅\n${site}` }; }
  const site = await encurtar(linkLongo(l, { x: 1, sid }));
  const longo = linkLongo(l, { x: 1, sid });
  const info = { sid, token: senha, site, acesso: `${longo}#painel`, em: new Date().toISOString() };
  todos[l.id] = info;
  writeFileSync(ARQ, JSON.stringify(todos, null, 2));
  return { nome: l.nome, site, senha, acesso: info.acesso,
    mensagem: `Seu site está no ar ✅\n${site}\n\nPainel do dono (números e edição do site): toque no cadeado 🔒 no fim do site.\nSenha inicial: ${senha}\nNo primeiro acesso, crie a sua em "Senha".` };
}

export function acessoDe(id) {
  const todos = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : {};
  return todos[id] || null;
}
