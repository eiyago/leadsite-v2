'use strict';
/* LeadSite V2 — divide os leads entre WhatsApp 1 e WhatsApp 2 (puro; testes em tests/distribuicao.test.mjs).
   Regras: lead que já tem chip fica no mesmo; senão o chip com menor ocupação (n/limite); empate → menor n, depois o 1;
   chip cheio → o outro; os dois cheios → null (não distribui). Dia em America/Sao_Paulo. */
(function (raiz) {
  const PADRAO = { 1: { nome: 'WhatsApp 1', numero: '', limite: 20 }, 2: { nome: 'WhatsApp 2', numero: '554588147585', limite: 20 } };
  const diaSP = (d = new Date()) => new Date(d instanceof Date ? d : new Date(d)).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  function config(salvo) {
    const c = {};
    for (const k of [1, 2]) { const s = (salvo && salvo[k]) || {}; const lim = Number(s.limite); c[k] = { ...PADRAO[k], ...s, limite: Number.isFinite(lim) && lim >= 0 ? Math.min(200, Math.round(lim)) : PADRAO[k].limite }; }
    return c;
  }
  function escolherChip({ contagem = {}, limite = {}, jaTem = null } = {}) {
    if (jaTem === 1 || jaTem === 2) return jaTem;
    const n = (k) => Math.max(0, Number(contagem[k]) || 0), L = (k) => Math.max(0, Number(limite[k] ?? PADRAO[k].limite) || 0);
    const livres = [1, 2].filter((k) => n(k) < L(k));
    if (!livres.length) return null;
    if (livres.length === 1) return livres[0];
    const oc = (k) => n(k) / L(k);
    return livres.sort((a, b) => oc(a) - oc(b) || n(a) - n(b) || a - b)[0];
  }
  /* distribui uma lista inteira (contagem já do dia); devolve [{id, chip|null}] e a contagem final */
  function distribuir(ids, { contagem = {}, limite = {}, jaTem = {} } = {}) {
    const c = { 1: Number(contagem[1]) || 0, 2: Number(contagem[2]) || 0 }, out = [];
    for (const id of ids || []) {
      const tem = jaTem[id]; const chip = escolherChip({ contagem: c, limite, jaTem: tem });
      if (chip && !tem) c[chip]++;
      out.push({ id, chip });
    }
    return { itens: out, contagem: c };
  }
  raiz.Distribuicao = { PADRAO, diaSP, config, escolherChip, distribuir };
})(typeof window !== 'undefined' ? window : globalThis);
