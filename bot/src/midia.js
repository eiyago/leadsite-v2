/* Banco de mídia dos leads: logo, fotos reais (Instagram + Google Maps), avaliações escritas, serviços/preços e slogans.
   As imagens são baixadas e guardadas no próprio repositório (img/l/<slug>/), publicadas no GitHub Pages:
   ficam permanentes (as URLs do Instagram/Google expiram) e o site carrega rápido, do mesmo endereço. */
import { mkdirSync, writeFileSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { CFG } from './config.js';
import { DB } from './db.js';
import { siteData } from './site-link.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..'); // pasta do LeadSite (repositório do site)
const log = (...a) => console.log('[mídia]', ...a);

export const slugDe = (l) => String(l.nome || l.id).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + String(l.id).slice(-6).replace(/[^A-Za-z0-9]/g, '').toLowerCase();

const TIPOS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
/* largura x altura de um JPEG/PNG sem bibliotecas (para descartar panorâmicas 360°, que ficam distorcidas) */
function tamanho(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
async function baixar(url, destinoSemExt, minimo = 2500) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/avif,image/webp,image/*' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const tipo = (r.headers.get('content-type') || '').split(';')[0];
  const ext = TIPOS[tipo]; if (!ext) throw new Error('não é imagem: ' + tipo);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < minimo) throw new Error('imagem pequena demais');
  if (buf.length > 4.5e6) throw new Error('imagem grande demais');
  const t = tamanho(buf);
  if (t && t.w / t.h >= 1.9) throw new Error('panorâmica 360°, descartada');
  writeFileSync(`${destinoSemExt}.${ext}`, buf);
  return `${destinoSemExt}.${ext}`;
}

/* publica no GitHub em lote (um commit a cada poucos minutos, não um por lead) */
let pendente = false, timer = null;
const git = (args) => new Promise((res, rej) => execFile('git', args, { cwd: RAIZ }, (e, out, err) => (e ? rej(new Error(err || e.message)) : res(out))));
function agendarPublicacao() {
  pendente = true; clearTimeout(timer);
  timer = setTimeout(async () => {
    if (!pendente) return; pendente = false;
    try {
      await git(['add', 'img/l']);
      const st = await git(['status', '--porcelain', 'img/l']); if (!st.trim()) return;
      await git(['commit', '-m', 'Mídia real dos leads (logo, fotos)\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>']);
      await git(['push', '-q']);
      log('publicado no GitHub Pages');
    } catch (e) { log('falha ao publicar:', e.message); pendente = true; }
  }, 90e3);
}

/* mesmo código de site do js/dono.js (nome + telefone): é por ele que um link já enviado encontra o kit novo */
export function idPrevia(nome, tel) {
  const s = String(nome || '').toLowerCase() + '|' + String(tel || '').replace(/[^0-9]/g, ''); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 'p-' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, '0');
}
const NO_KIT = ['lg', 'ph', 'ft', 'rv', 'h', 'hl', 'sub', 'ab', 'sv', 'ig', 'pk', 'ac', 'dir', 'hb', 'eq', 'k', 'es', 'dn', 'c', 'r', 'u', 'mc', 'bm'];
export function publicarKit(l) {
  const d = siteData(l), kit = {}; NO_KIT.forEach((c) => { if (d[c] != null) kit[c] = d[c]; });
  const pasta = join(RAIZ, 'img', 'l', 'k'); mkdirSync(pasta, { recursive: true });
  const ids = [...new Set([...(l.kitIds || []), idPrevia(l.nome, l.telefone)])];
  ids.forEach((i) => writeFileSync(join(pasta, i + '.json'), JSON.stringify(kit)));
  agendarPublicacao();
  return ids;
}

/* recebe o que foi coletado no navegador e monta o "kit" do site do lead */
export const listaServicos = (s) => (typeof s === 'string' ? s.split(/[\n;,]+/) : [].concat(s)).map((x) => (Array.isArray(x) ? x : [String(x ?? '').trim()])).filter((x) => String(x[0] || '').trim());
export async function salvarMidia(id, k = {}) {
  const l = DB.lead(id); if (!l) throw new Error('lead não encontrado');
  /* serviço pode vir como texto solto ou [nome, descrição, preço]; sem isto o texto virava letras separadas no site */
  if (k.servicos) k = { ...k, servicos: listaServicos(k.servicos) };
  const slug = slugDe(l); const pasta = join(RAIZ, 'img', 'l', slug); mkdirSync(pasta, { recursive: true });
  const base = `${CFG.demoBase.replace(/\/?$/, '/')}img/l/${slug}/`;
  const urlDe = (arq) => base + arq.split(/[\\/]/).pop();

  let logo = l.sx?.lg || '';
  if (k.logo) { try { logo = urlDe(await baixar(k.logo, join(pasta, 'logo'), 1200)); } catch (e) { log(l.nome, 'logo:', e.message); } }
  const fotos = [], tags = [];
  for (const [i, u] of (k.fotos || []).slice(0, 12).entries()) {
    try { fotos.push(urlDe(await baixar(u, join(pasta, 'f' + String(i + 1).padStart(2, '0'))))); tags.push(String((k.fotoTags || [])[i] || '')); } catch (e) { log(l.nome, 'foto', i + 1, e.message); }
  }
  // só apaga as fotos antigas depois que as novas baixaram (se o download falhar, o site fica como estava)
  if (fotos.length) { const novas = fotos.map((u) => u.split('/').pop()); for (const f of readdirSync(pasta)) if (/^f\d+\./.test(f) && !novas.includes(f)) unlinkSync(join(pasta, f)); }
  const sx = { ...(l.sx || {}) };
  if (logo) sx.lg = logo;
  if (fotos.length) { if (tags.some(Boolean)) sx.ft = tags; else delete sx.ft; } // tipo de cada foto: ambiente, fachada, trabalho, pessoa, produto, texto
  if (k.servicos?.length) sx.sv = k.servicos.slice(0, 8).map((s) => [String(s[0]).slice(0, 60), String(s[1] || '').slice(0, 140), s[2] ? String(s[2]).slice(0, 20) : '']);
  if (k.slogan) sx.hl = String(k.slogan).slice(0, 80);
  /* idiomas do site (usuário, 16/12: bônus grátis). idiomas: ['es','en'] troca a lista; traducoes: { en: { hl, sub, ab, sv: [[nome, descrição, preço]] } } traduz os textos do cliente */
  const LG = ['pt', 'es', 'en'];
  if (Array.isArray(k.idiomas)) sx.ls = k.idiomas.filter((x) => LG.includes(x));
  if (k.traducoes && typeof k.traducoes === 'object') { sx.tr = { ...(sx.tr || {}) }; for (const g of LG) { const q = k.traducoes[g]; if (!q) continue; const o = {}; for (const [c, n] of [['hl', 80], ['sub', 160], ['ab', 600], ['c', 60]]) if (q[c]) o[c] = String(q[c]).slice(0, n); if (Array.isArray(q.sv) && q.sv.length) o.sv = q.sv.slice(0, 8).map((s) => [String(s[0] || '').slice(0, 60), String(s[1] || '').slice(0, 140), s[2] ? String(s[2]).slice(0, 20) : '']); sx.tr[g] = o; } }
  if (k.sub) sx.sub = String(k.sub).slice(0, 180);
  if (k.instagram) sx.ig = String(k.instagram).replace(/^@/, '');
  /* equipe real: [{nome, cargo, especialidade, bio, foto}] — foto baixada para o banco, nunca inventada */
  if (k.equipe?.length) {
    sx.eq = [];
    for (const [i, p] of k.equipe.slice(0, 8).entries()) {
      if (!p?.nome) continue;
      let f = '';
      if (p.foto) { try { f = urlDe(await baixar(p.foto, join(pasta, 'eq' + (i + 1)))); } catch (e) { log(l.nome, 'equipe foto', i + 1, e.message); } }
      sx.eq.push({ n: String(p.nome).slice(0, 60), c: p.cargo ? String(p.cargo).slice(0, 60) : '', e: p.especialidade ? String(p.especialidade).slice(0, 80) : '', b: p.bio ? String(p.bio).slice(0, 200) : '', f });
    }
  }
  if (k.diferenciais?.length) sx.pk = k.diferenciais.slice(0, 4).map((x) => [String(x[0]).slice(0, 50), String(x[1] || '').slice(0, 140)]);
  if (k.sobre) sx.ab = String(k.sobre).slice(0, 600);
  if (/^#[0-9a-f]{6}$/i.test(k.cor || '')) sx.ac = k.cor;
  if (k.servicos?.length && k.servicos.some((s) => s[3])) sx.sv = sx.sv.map((s, i) => [...s, k.servicos[i]?.[3] || '']); // foto por serviço (url real)
  if (k.marcas?.length) sx.mc = k.marcas.slice(0, 60).map((m) => (Array.isArray(m) ? m : [m])).map((m) => [String(m[0]).slice(0, 40), String(m[1] || '')]); // marcas que a loja revende
  if (k.assinatura) sx.bm = { n: String(k.assinatura.n || ''), s: String(k.assinatura.s || '') }; // nome e símbolo da marca em imagem transparente (do manual do cliente)
  if (k.estilo) sx.dir = String(k.estilo); // direção visual (luxo, noturno, urbano...)
  if (k.fundo) sx.hb = String(k.fundo); // foto do ramo no fundo da abertura
  if (/^[a-z0-9]{2,20}$/.test(k.modelo || '')) sx.pro = k.modelo; // modelo Signature escolhido à mão (usuário, 17/12: Rolo no Nosso Studio Beauty); a prévia abre nele
  if (k.nicho) sx.k = String(k.nicho); // corrige o tipo de negócio quando a categoria do Google engana (ex.: podologia cadastrada como manicure)
  const up = { id, sx, midiaEm: new Date().toISOString(), linkPrevia: null };
  if (fotos.length) up.fotos = fotos;
  if (k.avaliacoes?.length) up.avaliacoes = k.avaliacoes.slice(0, 6).map((v) => ({ a: String(v.a || 'Cliente').slice(0, 60), r: Number(v.r) || 5, t: String(v.t).length > 280 ? String(v.t).slice(0, 277).trim() + '…' : String(v.t) }));
  if (k.horarios?.length) { up.horarios = k.horarios; up.horarioDaEmpresa = true; } // o do Google não passa por cima
  if (k.nome) up.nome = String(k.nome).slice(0, 60); // nome limpo (o do Google às vezes vem com palavras-chave)
  if (k.categoria) up.categoria = String(k.categoria).slice(0, 60); // categoria certa quando a do Google engana (ex.: loja cadastrada como estética)
  if (k.endereco) up.endereco = String(k.endereco).slice(0, 160); // endereço informado pela própria empresa quando o do Google está errado
  if (k.telefone) up.telefone = String(k.telefone).slice(0, 30); // WhatsApp que a empresa divulga na bio, quando o do Google é fixo
  if (k.bio) up.resumo = String(k.bio).slice(0, 400);
  if (existsSync(pasta) && (logo || fotos.length)) agendarPublicacao();
  const antes = [...new Set([...(l.kitIds || []), idPrevia(l.nome, l.telefone)])]; // links já enviados usam o nome antigo
  if (k.dn) sx.dn = String(k.dn).slice(0, 60); // nome curto só para mostrar
  DB.upsert(up);
  DB.upsert({ id, kitIds: publicarKit({ ...DB.lead(id), kitIds: antes }) });
  log(`${l.nome}: logo ${logo ? 'sim' : 'não'}, ${fotos.length} fotos, ${up.avaliacoes?.length || 0} avaliações, ${sx.sv?.length || 0} serviços`);
  return { slug, logo, fotos, avaliacoes: up.avaliacoes?.length || 0, servicos: sx.sv?.length || 0, publicaEm: '~2 min' };
}
