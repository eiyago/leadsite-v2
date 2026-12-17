/* Linhas comerciais da Nexo Digital (usuário, 11/12):
   Brasil: STANDARD R$ 500 (site simples e elegante) · PREMIUM R$ 1.127 (design exclusivo, animações, interativo).
   Inglês e espanhol: só PREMIUM (US$ 420 · € 360 · outra moeda ≈ R$ 600) — tratado nos robôs bot-en/bot-es.
   O plano é escolhido sozinho pelo perfil do lead e pode ser trocado à mão (campo "plano" do lead).
   A mesma regra está em js/cambio.js (painel): mude as duas juntas. */
export const PRECO_PLANO = { standard: 500, premium: 1127 };

/* ramos em que a apresentação visual pesa na decisão do cliente e o ticket costuma ser maior */
/* usuário, 12/12: R$ 1.127 é ticket alto no Brasil — só empresas grandes e ramos de alto valor
   (logística, agro, contabilidade, indústria, construção, alto padrão) e restaurantes grandes.
   Negócio pequeno (hamburgueria, pizzaria, barbearia, lanchonete…) é sempre Standard. */
const CAT_PREMIUM = /log[ií]stic|transportador|transporte de cargas|frete|armaz[eé]m|distribuidor|atacad|ind[uú]stria|agro|agr[ií]col|agr[oô]nom|fazenda|cooperativa|m[aá]quinas agr|contabil|cont[aá]bil|contador|auditoria|advoca|advogad|construtora|incorporadora|imobili|arquitet|engenharia|hotel|resort|concession[aá]ria|joalheri|cl[ií]nica m[eé]dica|hospital|cirurg|odonto|dentist|dermato|harmoniza/i;
/* usuário, 16/12: no Brasil a oferta do dia se divide em Standard e Premium. Eventos, energia solar, laboratório e clínica de estética forte (100+ avaliações) passam a Premium; quem já tinha sido abordado antes disso fica no plano que ouviu */
const NOVO_PREMIUM = /casament|cerimonial|buffet|espa[cç]o (para|de) (evento|festa)|energia solar|laborat[oó]rio/i, ESTETICA = /cl[ií]nica de est[eé]tica/i, CORTE_DIVISAO = '2026-12-16T15:50:00Z';
const PEQUENO = /hamb[uú]rg|burger|pizz|barbear|lanch|a[cç]a[ií]|sorvet|padaria|confeit|doceri|pastel|salgad|cabeleir|sal[aã]o|manicure|unha|pet ?shop|cafeteria|\bbar\b|espetinho|marmit|food ?truck/i;
const RESTAURANTE = /restaurante|churrascaria|steak|bistr|gastronom|frutos do mar|cozinha|trattoria|ristorante/i;
/* promoção do Standard pedida pelo usuário (12/12): Natal e Ano Novo, R$ 499 até 31/12/2026 */
export const PROMO = { standard: 499, ate: '2026-12-31', nome: 'promoção de Natal e Ano Novo' };
export const promoAtiva = (d = new Date()) => new Date(d.getTime() - 3 * 36e5).toISOString().slice(0, 10) <= PROMO.ate;

export function planoDe(l) {
  if (!l) return 'standard';
  if (l.plano === 'premium' || l.plano === 'standard') return l.plano; // escolhido à mão ou já fixado na abordagem
  if (l.mercado && l.mercado !== 'br') return 'premium';
  const cat = `${l.categoria || ''} ${l.tipoGoogle || ''}`, aval = Number(l.reviews) || 0;
  if (PEQUENO.test(cat)) return 'standard';
  if (CAT_PREMIUM.test(cat)) return 'premium';
  if (RESTAURANTE.test(cat) && aval >= 1000) return 'premium'; // restaurante grande
  const ini = l.igInicio || l.abordadoEm;
  if ((!ini || new Date(ini) >= new Date(CORTE_DIVISAO)) && (NOVO_PREMIUM.test(cat) || (ESTETICA.test(cat) && aval >= 100))) return 'premium';
  return 'standard';
}
/* usuário, 17/12 (Instagram bloqueado, foco na 1ª venda): no Brasil, quem for abordado a partir de 18/12 recebe o modelo Premium pronto
   por R$ 547 na promoção de Natal e Ano Novo, até 31/12. Quem já ouviu outro preço continua com o mesmo. Mesma regra em js/cambio.js. */
export const PREMIUM_547 = { preco: 547, desde: '2026-12-18T03:00:00Z' };
export const premium547 = (l) => !!l && (!l.mercado || l.mercado === 'br') && promoAtiva() && (() => { const ini = l.igInicio || l.abordadoEm; return !ini || new Date(ini) >= new Date(PREMIUM_547.desde); })();
export const precoPlano = (l) => (premium547(l) ? PREMIUM_547.preco : planoDe(l) === 'standard' && promoAtiva() ? PROMO.standard : PRECO_PLANO[planoDe(l)]);
export const nomePlano = (l) => (premium547(l) || planoDe(l) === 'premium' ? 'Premium' : 'Standard');
