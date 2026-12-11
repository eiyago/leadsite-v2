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
  /* preços definidos pelo usuário em 11/12: English e Español US$ 420 / € 360 / outra moeda = o equivalente a R$ 600. Brasil R$ 500 (preço das Configurações) */
  const PRECO = { en: { USD: 420, EUR: 360, outraBRL: 600 }, es: { USD: 420, EUR: 360, outraBRL: 600 } };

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
    if (m === 'br') return Number(precoBR || 0);
    const p = PRECO[m]; if (p[code]) return p[code];
    const t = taxas()[code]; return t ? Math.round(p.outraBRL / t) : null;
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
  window.Cambio = { MERCADOS, PRECO, brl, fmt, atualizar, precoPadrao, mercadoDe, moedaDe, taxas, get em() { return cache.em || null; } };
  /* usado nas somas do app (KPIs, metas): valor do lead convertido para reais; sem cotação conta 0 até a cotação chegar */
  window.emBRL = (v, l) => { const x = brl(v, moedaDe(l)); return x == null ? 0 : x; };
  atualizar();
})();
