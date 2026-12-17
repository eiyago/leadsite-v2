/* gera o link da prévia premium (mesmo formato do app: ?s=z… compactado) e encurta no is.gd */
import zlib from 'node:zlib';
import { CFG } from './config.js';
import { phoneInfo } from './places.js';
import { planoDe } from './plano.js';
import { funil2 } from './funil.js';

const whatsBotao = () => CFG.whatsVendas || phoneInfo(CFG.meuWhats).wa;

const b64u = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/* usuário, 16/12: a prévia de R$ 500 também sai com o visual Premium/Pro; o Standard fica só para quem tem menos de 3 fotos, e só na América Latina.
   Foto ruim: gravar pl:'s' no kit (sx) do lead. Link já criado antes desta regra fica como o cliente viu. Mesma regra em js/cambio.js. */
export const POUCAS_FOTOS = 3;
function visualStandard(l, d) {
  if (l.linkPrevia && !l.visualNovo) return planoDe(l) === 'standard' && funil2(l);
  if (d.pro || (l.mercado && l.mercado !== 'br')) return false; // este robô só atende o Brasil
  return new Set([...(d.ph || []), ...(d.ft || [])]).size < POUCAS_FOTOS;
}

export function siteData(l, extra = {}) {
  const d = { n: l.nome, c: l.categoria, ci: l.cidade, t: l.telefone, a: (l.endereco || '').replace(/, Brasil$|, \d{5}-\d{3}/g, ''), r: l.rating, u: l.reviews };
  if (/cid=/.test(l.maps || '')) d.m = l.maps;
  const s = CFG.empresa || CFG.meuNome; if (s) d.s = s;
  const w = whatsBotao(); if (w) d.w = w;
  if (l.fotos?.length) d.ph = l.fotos;
  if (l.avaliacoes?.length) d.rv = l.avaliacoes;
  if (l.horarios?.length) d.h = l.horarios;
  if (l.resumo) d.es = l.resumo;
  // kit do banco de mídia: logo (lg), serviços com preço (sv), slogan real (hl), subtítulo (sub), Instagram (ig)
  if (l.sx) Object.entries(l.sx).forEach(([k, v]) => { if (v !== '' && v != null && !(Array.isArray(v) && !v.length)) d[k] = v; });
  // modelo Standard (site simples): só para quem entrou no funil novo; quem já ouviu "design com animações" continua no Premium
  if (!d.pl && visualStandard(l, d)) d.pl = 's';
  // usuário, 17/12: entregável é quase sempre Premium; links novos abrem no modelo Signature do nicho (demo.html escolhe pela categoria). Links antigos não mudam.
  if (!d.pro && (!l.linkPrevia || l.visualNovo)) d.sg = 1;
  return { ...d, ...extra };
}

export function linkLongo(l, extra) {
  const packed = zlib.deflateRawSync(Buffer.from(JSON.stringify(siteData(l, extra)), 'utf8'));
  return `${CFG.demoBase}demo.html?s=z${b64u(packed)}`;
}

export async function encurtar(url) {
  for (const host of ['https://is.gd', 'https://v.gd']) {
    try {
      const r = await fetch(`${host}/create.php?format=simple&url=${encodeURIComponent(url)}`);
      const t = (await r.text()).trim();
      if (r.ok && /^https?:\/\//.test(t)) return t;
    } catch { /* tenta o próximo */ }
  }
  return url;
}

/* link ainda não mostrado ao cliente é refeito quando o número do botão muda; o já enviado fica como está */
const naoViu = (l) => /^ig_(fila|oi|abertura|pitch|dor)$/.test(l.etapa || '');
export async function linkPrevia(l) {
  if (l.linkPrevia && (l.linkW === whatsBotao() || !naoViu(l))) return l.linkPrevia;
  if (!l.linkPrevia) l.visualNovo = true;
  l.linkPrevia = await encurtar(linkLongo(l)); l.linkW = whatsBotao();
  return l.linkPrevia;
}
