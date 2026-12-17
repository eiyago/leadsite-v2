'use strict';
/* LeadSite V2 — mercados (Brasil, English, Español) e câmbio para somar tudo em R$.
   Cotação pública da AwesomeAPI (sem dados pessoais), guardada no navegador para quando a API estiver fora do ar.
   Moeda sem cotação conhecida NÃO entra no total: o painel avisa em vez de inventar um valor. */
(function () {
  const CHAVE = 'lv.cotacao';
  const MERCADOS = {
    br: { id: 'br', nome: 'Brasil', curto: 'BR', moeda: 'BRL', porta: 3210, cfg: 'roboUrl' },
    en: { id: 'en', nome: 'Nexo English', curto: 'EN', moeda: 'USD', porta: 3211, cfg: 'roboUrlEn' },
    es: { id: 'es', nome: 'Nexo Español', curto: 'ES', moeda: '', porta: 3212, cfg: 'roboUrlEs' }, // a moeda vem de cada lead (MXN, COP, ARS, EUR…)
  };
  /* preços definidos pelo usuário em 11/12: English US$ 420 / € 360 / outra moeda = R$ 600; Español: EUR € 360 e USD US$ 420 (Premium), moeda local = R$ 1.127, ou R$ 500 na América do Sul (Premium, 16/12). Brasil R$ 500 (preço das Configurações) */
  const PRECO = { en: { USD: 420, EUR: 360, outraBRL: 600 }, es: { USD: 420, EUR: 360, outraBRL: 1127, sulBRL: 500 } };
  /* usuário, 16/12: English e Español só vendem Premium; moeda local do México e da América Central = R$ 1.127 convertidos; América do Sul = R$ 500 convertidos (link próprio). Mesma regra de bot-es/src/cambio.js */
  const SUL = ['COP', 'ARS', 'CLP', 'PEN', 'UYU', 'PYG', 'BOB'], ehSul = (l) => SUL.includes(moedaDe(l)) || /^(ecuador|equador|venezuela)$/i.test(String(l?.pais || '').trim()) || /,\s*(EC|VE)\s*$/.test(String(l?.cidade || ''));
  /* produtos (usuário, 11/12): Brasil STANDARD R$ 500 ou PREMIUM R$ 1.127; English/Español só PREMIUM.
     Mesma regra de bot/src/plano.js: mude as duas juntas. "plano" no lead = escolha manual. */
  const PLANOS = {
    /* promoção de Natal e Ano Novo (usuário, 12/12): R$ 499 até 31/12/2026 */
    standard: { id: 'standard', nome: 'Standard', brl: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10) <= '2026-12-31' ? 499 : 500, desc: 'Visual Premium ou Pro pronto, com as fotos, os serviços e as cores do cliente.' },
    premium: { id: 'premium', nome: 'Premium', brl: 1127, desc: 'Feito sob medida: vídeo no topo, textos e seções próprios e mais ajustes.' },
  };
  /* usuário, 12/12: Premium só para empresas grandes e ramos de alto valor; negócio pequeno é Standard (igual bot/src/plano.js) */
  const CAT_PREMIUM = /log[ií]stic|transportador|transporte de cargas|frete|armaz[eé]m|distribuidor|atacad|ind[uú]stria|agro|agr[ií]col|agr[oô]nom|fazenda|cooperativa|m[aá]quinas agr|contabil|cont[aá]bil|contador|auditoria|advoca|advogad|construtora|incorporadora|imobili|arquitet|engenharia|hotel|resort|concession[aá]ria|joalheri|cl[ií]nica m[eé]dica|hospital|cirurg|odonto|dentist|dermato|harmoniza/i;
  const PEQUENO = /hamb[uú]rg|burger|pizz|barbear|lanch|a[cç]a[ií]|sorvet|padaria|confeit|doceri|pastel|salgad|cabeleir|sal[aã]o|manicure|unha|pet ?shop|cafeteria|\bbar\b|espetinho|marmit|food ?truck/i;
  /* usuário, 16/12: no Brasil a oferta do dia se divide em Standard e Premium. Eventos, energia solar, laboratório e clínica de estética forte (100+ avaliações) passam a Premium; quem já tinha sido abordado antes disso fica no plano que ouviu */
  const NOVO_PREMIUM = /casament|cerimonial|buffet|espa[cç]o (para|de) (evento|festa)|energia solar|laborat[oó]rio/i, ESTETICA = /cl[ií]nica de est[eé]tica/i, CORTE_DIVISAO = '2026-12-16T15:50:00Z';
  const RESTAURANTE = /restaurante|churrascaria|steak|bistr|gastronom|frutos do mar|cozinha|trattoria|ristorante/i;
  function planoDe(l) {
    if (!l) return 'standard';
    if (mercadoDe(l) === 'en') return 'premium'; // English: só Premium
    if (mercadoDe(l) === 'es') return 'premium'; // Español: só Premium (usuário, 16/12)
    const esc = l.produto || l.planoRobo; // escolha manual no painel, ou o plano que o robô fixou na abordagem
    if (esc === 'premium' || esc === 'standard') return esc;
    /* Premium Brasil fechado (Configurações › Disponibilidade): sugestão automática fica no Standard */
    if (window.Disp && !Disp.ativo('br', 'premium')) return 'standard';
    const cat = `${l.categoria || ''} ${l.tipoGoogle || ''}`, aval = Number(l.reviews) || 0;
    if (PEQUENO.test(cat)) return 'standard';
    if (CAT_PREMIUM.test(cat)) return 'premium';
    if (RESTAURANTE.test(cat) && aval >= 1000) return 'premium';
    const ini = l.igInicio || l.abordadoEm;
    if ((!ini || new Date(ini) >= new Date(CORTE_DIVISAO)) && (NOVO_PREMIUM.test(cat) || (ESTETICA.test(cat) && aval >= 100))) return 'premium';
    return 'standard';
  }
  const planosDoMercado = (m, l) => (m === 'br' ? ['standard', 'premium'] : ['premium']);
  /* modelo visual do site: quem foi abordado antes de 12/12 ouviu "design com animações" e continua no Premium */
  const CORTE_FUNIL2 = '2026-12-12T00:00:00Z';
  /* usuário, 16/12: visual Premium/Pro também no plano de R$ 500; Standard só com menos de 3 fotos e só na América Latina. Prévia criada antes fica como o cliente viu. Mesma regra em bot/src/site-link.js */
  const LATAM = [...SUL, 'MXN', 'GTQ', 'HNL', 'NIO', 'CRC', 'PAB', 'DOP'], ehLatam = (l) => { const m = mercadoDe(l); return m === 'br' || (m === 'es' && (LATAM.includes(moedaDe(l)) || ehSul(l))); };
  function modeloSite(l) {
    const sx = l.sx || {};
    if ((l.short || l.linkPrevia || l.stage === 'convertido') && !l.visualNovo) return modeloAntigo(l);
    return !sx.pro && ehLatam(l) && new Set([...(l.fotos || []), ...(sx.ph || []), ...(sx.ft || [])]).size < 3 ? 'standard' : 'premium';
  }
  function modeloAntigo(l) {
    if (planoDe(l) !== 'standard') return 'premium';
    const ini = l.igInicio || l.abordadoEm || l.lastContact;
    return l.produto === 'standard' || l.funil2 || !ini || ini >= CORTE_FUNIL2 ? 'standard' : 'premium';
  }

  let cache = {}; try { cache = JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch { cache = {}; }
  const taxas = () => cache.taxas || {};
  const mercadoDe = (l) => (l && MERCADOS[l.mercado] ? l.mercado : 'br');
  const moedaDe = (l) => String(l?.moeda || MERCADOS[mercadoDe(l)].moeda || 'BRL').toUpperCase();
  /* valor em reais; null quando falta a cotação daquela moeda */
  function brl(v, code) { const n = Number(v || 0); code = String(code || 'BRL').toUpperCase(); if (code === 'BRL' || !n) return n; const t = taxas()[code]; return t ? n * t : null; }
  function fmt(v, code) {
    code = String(code || 'BRL').toUpperCase();
    try { return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: code, maximumFractionDigits: code === 'BRL' ? 2 : 0 }); } catch { return `${code} ${Number(v || 0).toLocaleString('pt-BR')}`; }
  }
  /* preço padrão do lead na moeda dele (quando o robô ainda não mandou "valor") */
  function precoPadrao(l, precoBR) {
    const m = mercadoDe(l), code = moedaDe(l);
    if (m === 'br') { const ini = l.igInicio || l.abordadoEm; if (new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10) <= '2026-12-31' && (!ini || ini >= '2026-12-18T03:00:00Z')) return 547; /* usuário, 17/12: modelo Premium pronto por R$ 547 para quem for abordado a partir de 18/12 (bot/src/plano.js) */ return !l.produto && ini && ini < CORTE_FUNIL2 ? Number(precoBR || 500) : PLANOS[planoDe(l)].brl; } // abordado antes de 12/12: ouviu R$ 500
    const p = PRECO[m], sul = m === 'es' && ehSul(l); if (p[code] && !sul) return p[code];
    const alvo = sul ? p.sulBRL : p.outraBRL; // ES: América do Sul R$ 500, demais moedas locais R$ 1.127 (convertidos)
    const t = taxas()[code]; return t ? Math.round(alvo / t) : null;
  }
  async function atualizar(codes = []) {
    const want = [...new Set(['USD', 'EUR', ...codes.map((c) => String(c).toUpperCase())])].filter((c) => c && c !== 'BRL' && /^[A-Z]{3}$/.test(c));
    const velho = !cache.em || Date.now() - new Date(cache.em) > 3 * 36e5;
    if (!velho && want.every((c) => taxas()[c])) return cache;
    try {
      const r = await fetch('https://economia.awesomeapi.com.br/json/last/' + want.map((c) => c + '-BRL').join(','), { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(); const novas = { ...taxas() };
      for (const v of Object.values(j)) if (v && v.code && Number(v.bid)) novas[v.code] = Number(v.bid);
      cache = { taxas: novas, em: new Date().toISOString() }; localStorage.setItem(CHAVE, JSON.stringify(cache));
    } catch { /* fica a última cotação guardada */ }
    return cache;
  }
  window.Cambio = { MERCADOS, PRECO, PLANOS, planoDe, planosDoMercado, modeloSite, brl, fmt, atualizar, precoPadrao, mercadoDe, moedaDe, taxas, get em() { return cache.em || null; } };
  /* usado nas somas do app (KPIs, metas): valor do lead convertido para reais; sem cotação conta 0 até a cotação chegar */
  window.emBRL = (v, l) => { const x = brl(v, moedaDe(l)); return x == null ? 0 : x; };
  atualizar();
})();
