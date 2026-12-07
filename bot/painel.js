/* Painel do dono — utilitário.
   node painel.js config      → gera js/config-publica.js (URL + chave PUBLISHABLE do .env; nunca a secret)
   node painel.js <leadId>    → cadastra o site no Supabase (chave secret, só aqui no servidor), gera o token
                                e devolve: link oficial do site (com rastreio) + link do painel do dono */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { linkLongo, encurtar } from './src/site-link.js';
import { slugDe } from './src/midia.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const env = Object.fromEntries(readFileSync(join(AQUI, '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()]));
const URL_ = env.SUPABASE_URL, PUB = env.SUPABASE_PUBLISHABLE, SEC = env.SUPABASE_KEY;
const arg = process.argv[2];

if (arg === 'config') {
  if (!URL_ || !PUB) { console.log('Falta SUPABASE_URL ou SUPABASE_PUBLISHABLE no bot/.env'); process.exit(1); }
  if (/^sb_secret/.test(PUB)) { console.log('SUPABASE_PUBLISHABLE está com a chave SECRET — use a publishable (sb_publishable_...)'); process.exit(1); }
  writeFileSync(join(AQUI, '..', 'js', 'config-publica.js'), `/* gerado por bot/painel.js — chave PUBLISHABLE (pública por natureza; o banco só deixa gravar eventos) */\nwindow.NEXO_PUB = ${JSON.stringify({ url: URL_, key: PUB })};\n`);
  console.log('ok: js/config-publica.js gerado');
  if (!env.SENHA_PAINEL) { console.log('Falta SENHA_PAINEL no bot/.env'); process.exit(1); }
  const rc = await fetch(`${URL_}/rest/v1/nexo_config?on_conflict=chave`, { method: 'POST', headers: { apikey: SEC, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ chave: 'senha_inicial', valor: env.SENHA_PAINEL }) });
  console.log(rc.ok ? 'ok: senha inicial gravada no banco' : 'erro ao gravar a senha inicial: ' + rc.status);
  process.exit(0);
}

if (!arg) { console.log('uso: node painel.js config | node painel.js <leadId>'); process.exit(1); }
const db = JSON.parse(readFileSync(join(AQUI, 'data', 'robo.json'), 'utf8'));
const l = db.leads[arg];
if (!l) { console.log('lead não encontrado'); process.exit(1); }
const arqP = join(AQUI, 'data', 'paineis.json');
const paineis = existsSync(arqP) ? JSON.parse(readFileSync(arqP, 'utf8')) : {};
const sid = slugDe(l);
const token = paineis[arg]?.token || randomBytes(9).toString('base64url');
const res = await fetch(`${URL_}/rest/v1/sites?on_conflict=site`, {
  method: 'POST',
  headers: { apikey: SEC, Authorization: `Bearer ${SEC}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
  body: JSON.stringify({ site: sid, nome: l.nome, token }),
});
if (!res.ok) { console.log('Supabase recusou:', res.status, (await res.text()).slice(0, 200)); process.exit(1); }
const oficial = await encurtar(linkLongo(l, { x: 1, sid }));
const base = 'https://eiyago.github.io/leadsite-v2/';
const painel = await encurtar(`${base}painel.html?s=${encodeURIComponent(sid)}&t=${token}`);
paineis[arg] = { sid, token, oficial, painel, em: new Date().toISOString() };
writeFileSync(arqP, JSON.stringify(paineis, null, 2));
console.log(JSON.stringify({ nome: l.nome, site: oficial, painel }, null, 2));
