/* Hospedagem real para o Lead Site Premium, no próprio GitHub Pages do painel (repo eiyago/leadsite-v2).
   - Link curto fixo:  l/<nome>/index.html  → redireciona para o site do lead. Republicar troca só o destino: o link curto não muda.
   - Arquivos do cliente (logo, fotos, vídeos): m/<lead>/<arquivo>.
   Grava pela API do GitHub com o login do `gh` desta máquina (nada de token no painel). O Pages leva ~1 min para servir o arquivo novo. */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const REPO = 'eiyago/leadsite-v2';
export const BASE = 'https://eiyago.github.io/leadsite-v2/';
const MAX_MB = 45;

function gh(args, input) {
  return new Promise((res, rej) => {
    const p = execFile('gh', args, { maxBuffer: 64 * 1024 * 1024, windowsHide: true }, (e, out, err) => (e ? rej(new Error((err || e.message).trim().split('\n').pop())) : res(out)));
    if (input != null) { p.stdin.write(input); p.stdin.end(); }
  });
}
async function lerArquivo(caminho) {
  try { return JSON.parse(await gh(['api', `repos/${REPO}/contents/${caminho}`])); } catch (e) { if (/Not Found|404/.test(e.message)) return null; throw e; }
}
async function gravar(caminho, buf, msg) {
  const atual = await lerArquivo(caminho);
  const corpo = { message: msg, content: buf.toString('base64'), ...(atual?.sha ? { sha: atual.sha } : {}) };
  const tmp = path.join(os.tmpdir(), 'lsp-' + crypto.randomBytes(6).toString('hex') + '.json');
  fs.writeFileSync(tmp, JSON.stringify(corpo));
  try { await gh(['api', '-X', 'PUT', `repos/${REPO}/contents/${caminho}`, '--input', tmp]); } finally { fs.rmSync(tmp, { force: true }); }
  return BASE + caminho;
}

export const slugDe = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* link curto: o mesmo lead sempre recebe o mesmo nome; nome já usado por outro lead ganha -2, -3… */
export async function linkCurto({ lead, nome, slug, url }) {
  if (!lead || !/^https:\/\/eiyago\.github\.io\/leadsite-v2\//.test(url || '')) throw new Error('destino inválido');
  let base = slugDe(slug || nome); if (!base) throw new Error('nome do link vazio');
  for (let i = 1; i < 30; i++) {
    const s = i === 1 ? base : `${base}-${i}`;
    const atual = await lerArquivo(`l/${s}/index.html`);
    const dono = atual && Buffer.from(atual.content || '', 'base64').toString('utf8').match(/name="lead" content="([^"]+)"/)?.[1];
    if (atual && dono !== lead) continue;
    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="lead" content="${escH(lead)}"><meta name="robots" content="noindex"><title>${escH(nome || s)}</title>` +
      `<meta http-equiv="refresh" content="0;url=${escH(url)}"><script>location.replace(${JSON.stringify(url)}+location.hash)</script></head><body><a href="${escH(url)}">Abrir o site</a></body></html>`;
    await gravar(`l/${s}/index.html`, Buffer.from(html), `Link curto ${s} (${nome || lead})`);
    return { slug: s, curto: BASE + 'l/' + s, original: url };
  }
  throw new Error('não achei um nome livre para o link');
}

/* arquivo do cliente → m/<lead>/<nome>; devolve o endereço público */
export async function midia({ lead, nome, buf }) {
  if (!lead || !buf?.length) throw new Error('arquivo vazio');
  if (buf.length > MAX_MB * 1024 * 1024) throw new Error(`arquivo maior que ${MAX_MB} MB`);
  const ext = (String(nome).match(/\.([a-z0-9]{2,5})$/i)?.[1] || 'bin').toLowerCase();
  if (!/^(jpe?g|png|webp|gif|avif|svg|mp4|webm|mov)$/.test(ext)) throw new Error('formato não aceito: ' + ext);
  const pasta = slugDe(lead).slice(0, 32) || 'lead';
  const arq = `${Date.now().toString(36)}-${slugDe(String(nome).replace(/\.[^.]+$/, '')).slice(0, 30) || 'arquivo'}.${ext}`;
  return { url: await gravar(`m/${pasta}/${arq}`, buf, `Arquivo do cliente (${pasta})`) };
}
