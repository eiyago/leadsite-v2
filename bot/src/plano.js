/* Linhas comerciais da Nexo Digital (usuário, 11/12):
   Brasil: STANDARD R$ 500 (site simples e elegante) · PREMIUM R$ 1.127 (design exclusivo, animações, interativo).
   Inglês e espanhol: só PREMIUM (US$ 420 · € 360 · outra moeda ≈ R$ 600) — tratado nos robôs bot-en/bot-es.
   O plano é escolhido sozinho pelo perfil do lead e pode ser trocado à mão (campo "plano" do lead).
   A mesma regra está em js/cambio.js (painel): mude as duas juntas. */
export const PRECO_PLANO = { standard: 500, premium: 1127 };

/* ramos em que a apresentação visual pesa na decisão do cliente e o ticket costuma ser maior */
const CAT_PREMIUM = /cl[ií]nica|est[eé]tica(?! automotiva)|odonto|dentist|harmoniza|dermato|cirurg|advoca|advogad|arquitet|interiores|imobili|construtora|incorporadora|hotel|pousada|resort|\bspa\b|joalheri|buffet|eventos|casamento|fot[oó]graf|concession[aá]ria|seminovos|m[oó]veis planejados|decora[cç]/i;

export function planoDe(l) {
  if (!l) return 'standard';
  if (l.plano === 'premium' || l.plano === 'standard') return l.plano; // escolhido à mão ou já fixado na abordagem
  if (l.mercado && l.mercado !== 'br') return 'premium';
  const nota = Number(l.rating) || 0, aval = Number(l.reviews) || 0;
  if (CAT_PREMIUM.test(l.categoria || '')) return 'premium';
  if (nota >= 4.7 && aval >= 250) return 'premium'; // marca grande e bem avaliada
  if ((l.sx?.lg || l.sx?.bm) && aval >= 80) return 'premium'; // identidade visual própria (logo / manual da marca)
  return 'standard';
}
export const precoPlano = (l) => PRECO_PLANO[planoDe(l)];
export const nomePlano = (l) => (planoDe(l) === 'premium' ? 'Premium' : 'Standard');
