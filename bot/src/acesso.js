/* Acesso do dono: cadastra o site no Supabase (chave secret, só no servidor) e gera link oficial + senha.
   O dono entra pelo próprio site: <link do site> + #painel (ou 3 cliques no rodapé) e digita a senha. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { linkLongo, encurtar } from './site-link.js';
import { slugDe } from './midia.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ARQ = join(AQUI, '..', 'data', 'paineis.json');
const env = () => Object.fromEntries(readFileSync(join(AQUI, '..', '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()]));

/* senha fácil de ditar/digitar: sem letras ambíguas (0/O, 1/I/L) */
function senhaNova() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const p = () => Array.from({ length: 4 }, () => A[randomInt(A.length)]).join('');
  return `${p()}-${p()}`;
}

export async function criarAcesso(l) {
  const e = env();
  if (!e.SUPABASE_URL || !e.SUPABASE_KEY) throw new Error('Supabase não configurado no .env');
  const todos = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : {};
  const sid = slugDe(l);
  const senha = todos[l.id]?.token || senhaNova();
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
    mensagem: `Seu site está no ar ✅\n${site}\n\nPainel do dono (números e edição do site): abra o site e toque 3 vezes no rodapé, ou use este link:\n${info.acesso}\nSenha: ${senha}` };
}

export function acessoDe(id) {
  const todos = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : {};
  return todos[id] || null;
}
