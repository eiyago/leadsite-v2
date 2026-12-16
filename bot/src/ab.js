/* Teste A/B de funis no WhatsApp do Brasil (usuário, 13/12/2026: "randomizados até ter dados suficientes para decidir
   qual converte mais em cada país, e ir sempre modelando").
   - O roteiro (01–10) segue o ramo e o plano do lead; o MODELO (A ou B) é sorteado.
   - Até cada modelo ter MIN abordagens no grupo, o sorteio é 50/50. Depois, amostragem de Thompson:
     o modelo que mais converte passa a sair mais vezes, sem nunca zerar o outro (continua aprendendo).
   - Conversão = aceitou montar a prévia (aguardaSite/materiais) ou virou cliente. Nada é inventado: tudo vem dos leads. */
import { DB } from './db.js';
import { planoDe } from './plano.js';
import { precoTxt, da } from './funil.js';
import { FUNIS_BR } from './ab-textos.js';

export const MIN = 30;
const ROTEIRO = {
  standard: [[/lanch|pizz|a[cç]a[ií]|hamb|burger|restaur|comida|aliment|padaria|confeit|doce|cafeter|food|marmit|sorvet/i, 2],
    [/barb|sal[aã]o|manicure|unha|nail|est[eé]tica|cabel|sobrancel|c[ií]lios|beleza|maqui/i, 3],
    [/lava|chaveir|assist[eê]ncia|consert|eletric|encanad|mec[aâ]nic|oficina|vidra|refrigera|desentup|dedetiz|servi[cç]o/i, 4]],
  premium: [[/cl[ií]nica|odonto|dentist|m[eé]dic|sa[uú]de|est[eé]tica|dermat/i, 6], [/advoc|jur[ií]d|contab|consult/i, 7],
    [/imobili|corretor|arquitet|engenh|reforma|constru/i, 8], [/academia|pilates|crossfit|veterin|studio|est[uú]dio/i, 9],
    [/oficina|automot|funilar|solar|energia|blindag/i, 10]],
};
export function roteiro(l) {
  const p = planoDe(l) === 'premium' ? 'premium' : 'standard', cat = `${l.categoria || ''} ${l.nome || ''}`;
  const hit = ROTEIRO[p].find(([re]) => re.test(cat));
  return hit ? hit[1] : p === 'premium' ? 5 : 1;
}
const grupo = (l) => 'BR:' + (planoDe(l) === 'premium' ? 'premium' : 'standard');
const converteu = (l) => !!(l.aguardaSite || l.materiaisEm || l.valorEm || l.etapa === 'convertido' || l.pagoEm);

/* números de cada modelo, por grupo (país + plano) */
export function placar() {
  const g = {};
  for (const l of DB.leads()) {
    if (!l.ab) continue;
    const k = l.abGrupo || 'BR:standard', m = l.ab[0];
    const s = ((g[k] ||= {})[m] ||= { modelo: m, abordados: 0, responderam: 0, aceitaramPrevia: 0, receberamPrevia: 0, clientes: 0, roteiros: {} });
    s.abordados++; s.roteiros[l.ab] = (s.roteiros[l.ab] || 0) + 1;
    if (l.respondeu) s.responderam++;
    if (converteu(l)) s.aceitaramPrevia++;
    if (l.valorEm) s.receberamPrevia++;
    if (l.etapa === 'convertido' || l.pagoEm) s.clientes++;
  }
  for (const k in g) for (const m in g[k]) { const s = g[k][m]; s.taxaResposta = s.abordados ? +(s.responderam / s.abordados * 100).toFixed(1) : 0; s.taxaConversao = s.abordados ? +(s.aceitaramPrevia / s.abordados * 100).toFixed(1) : 0; }
  return g;
}
/* Beta(a,b) por soma de gamas (Marsaglia-Tsang) */
function gama(k) { if (k < 1) return gama(k + 1) * Math.random() ** (1 / k); const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { const u1 = Math.random(), u2 = Math.random(); x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); v = 1 + c * x; } while (v <= 0); v **= 3; const u = Math.random(); if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
const beta = (a, b) => { const x = gama(a); return x / (x + gama(b)); };

export function sortear(l) {
  const k = grupo(l), p = placar()[k] || {}, A = p.A || { abordados: 0, aceitaramPrevia: 0 }, B = p.B || { abordados: 0, aceitaramPrevia: 0 };
  let m;
  if (A.abordados < MIN || B.abordados < MIN) m = A.abordados === B.abordados ? (Math.random() < 0.5 ? 'A' : 'B') : A.abordados < B.abordados ? 'A' : 'B';
  else m = beta(1 + A.aceitaramPrevia, 1 + A.abordados - A.aceitaramPrevia) >= beta(1 + B.aceitaramPrevia, 1 + B.abordados - B.aceitaramPrevia) ? 'A' : 'B';
  return { ab: m + String(roteiro(l)).padStart(2, '0'), abGrupo: k };
}

/* texto da mensagem n (1-based) do funil do lead, com nome, empresa e o preço atual do plano */
const PRECO = /R\$ ?(500|1\.127)( \(pagamento [^)]*\)|, pagamento único)?/;
/* usuário, 16/12: a prévia vem antes do preço. O modelo A não fala mais o valor na 3ª mensagem; a prévia e o preço dos dois modelos saem do funil.js */
const SEM_PRECO = /\s*(O investimento|O valor)[^.!?]*R\$ ?(500|1\.127)[^.!?]*\./;
export function msg(l, n, extra = {}) {
  const f = FUNIS_BR[l.ab]; if (!f) return '';
  let t = f.m[n - 1] || '';
  if (l.ab[0] === 'A' && n === 3) t = t.replace(SEM_PRECO, '');
  t = t.replace(/^(Olá|Oi), \[Nome\]!/, l.contato ? `$1, ${String(l.contato).split(' ')[0]}!` : '$1!')
    .replace(/\b(da|na|pela|a) (?=\[Nome (da Empresa|da Clínica|do Escritório)\])/g, (x, p) => (da(l) === 'do' ? { da: 'do', na: 'no', pela: 'pelo', a: 'o' }[p] : p) + ' ') // do Espaço X, da Barbearia Y
    .replace(/\[Nome (da Empresa|da Clínica|do Escritório)\]/g, `*${l.nome}*`)
    .replace(PRECO, () => { const [v, ...r] = precoTxt(l).split(' ('); return `${v}, pagamento único${r.length ? ' (' + r.join(' (') : ''}`; });
  return t.replace(/\[Link da Prévia\]/g, extra.link || '').trim();
}
export const modelo = (l) => (l.ab ? l.ab[0] : '');
