'use strict';
/* LeadSite V2 — POLÍTICA DE PRECIFICAÇÃO PREMIUM (12/12).
   Os preços cadastrados (js/cambio.js e bot/src/plano.js) são o MÍNIMO e não mudam aqui.
   Esta tabela só RECOMENDA: preço recomendado e faixa premium por mercado e categoria, com justificativa e fontes.
   Fontes: pesquisa de 12/12/2026 em guias de preço publicados (a maioria por empresas que vendem sites: são estimativas).
   Mercado sem pesquisa fica marcado "pesquisar antes de vender": nada de média inventada.
   O dono pode ajustar recomendado e faixa no app (S.cfg.precos); os preços-base continuam os mesmos.
   Usa do app.js: S, $, esc, toast; do core: LV; js/cambio.js (Cambio). */
(function () {
  const CAT = {
    b2b: { nome: 'Alto valor / B2B', ex: 'logística, agro, indústria, contabilidade, engenharia, construtora', tpl: ['logis', 'agro', 'corp'] },
    servico: { nome: 'Serviço premium', ex: 'restaurante grande, clínica, laboratório, imobiliária, energia solar', tpl: ['mesa', 'vita', 'casa', 'solar', 'dental', 'auto', 'detail', 'barber', 'fitness', 'burger'] },
  };
  const F = {
    infinitepay: ['InfinitePay (mai/2026)', 'https://www.infinitepay.io/blog/quanto-custa-criar-um-site'],
    hostingerbr: ['Hostinger BR', 'https://www.hostinger.com/br/tutoriais/quanto-custa-fazer-um-site/'],
    wixbr: ['Wix Blog', 'https://pt.wix.com/blog/quanto-custa-um-site-profissional'],
    clutch: ['Clutch', 'https://clutch.co/web-designers/pricing'],
    webfx: ['WebFX', 'https://www.webfx.com/web-design/pricing/website-costs~/'],
    devto: ['DEV Community', 'https://dev.to/sleeksky/how-much-should-a-small-business-website-cost-in-2026-ofn'],
    appypie: ['Appy Pie (out/2026)', 'https://www.appypie.com/es/?p=2729867'],
    godaddymx: ['GoDaddy MX', 'https://www.godaddy.com/resources/latam/clientes/cuanto-cuesta-una-pagina-web-mexico'],
    cronomx: ['Cronoshare MX', 'https://www.cronoshare.com.mx/cuanto-cuesta/diseno-web-empresas'],
    trustlocal: ['Trustlocal ES', 'https://trustlocal.es/coste/diseno-web-coste/'],
    studiomeyer: ['StudioMeyer (Madrid)', 'https://studiomeyer.io/es/diseno-web/precios'],
  };
  /* mercado → { moeda, mercado observado, por categoria: [recomendado, teto da faixa premium] } */
  const M = {
    br: { nome: 'Brasil', moeda: 'BRL', obs: 'Agências: R$ 3.000–18.000 por site institucional (InfinitePay); outros guias vão de R$ 5.000 a R$ 25.000.', fontes: ['infinitepay', 'hostingerbr', 'wixbr'],
      cat: { b2b: [1797, 2497, 'Empresa com ticket e porte maiores; o site gera contratos B2B. Fica bem abaixo das agências, como pede a política para o Brasil.'],
        servico: [1497, 1997, 'Negócio premium com público local. Pouco acima do mínimo, ainda longe do preço de agência.'] } },
    us: { nome: 'Estados Unidos', moeda: 'USD', obs: 'Freelancers: US$ 1.500–7.000; agências pequenas: US$ 5.000–15.000 (Clutch: a maioria dos projetos fica abaixo de US$ 10.000).', fontes: ['clutch', 'webfx', 'devto'],
      cat: { b2b: [1990, 3490, 'B2B americano paga preço de agência; mesmo assim fica abaixo do piso das agências pequenas.'],
        servico: [1490, 2490, 'Faixa de freelancer profissional nos EUA, sem converter o preço brasileiro.'] } },
    mx: { nome: 'México', moeda: 'MXN', obs: 'Profissional: MXN 8.800–24.000; agência: MXN 15.900–49.900; PyME: MXN 10.000–30.000.', fontes: ['appypie', 'godaddymx', 'cronomx'],
      cat: { b2b: [19900, 29900, 'Dentro da faixa de agência mexicana para web corporativa.'],
        servico: [12900, 19900, 'Faixa de profissional/PyME no México.'] } },
    es: { nome: 'Espanha', moeda: 'EUR', obs: 'Web corporativa básica: € 800–2.500; completa: € 2.000–5.000; estúdio em Madrid: € 990–4.590.', fontes: ['trustlocal', 'studiomeyer', 'appypie'],
      cat: { b2b: [1990, 2990, 'Equivale à web corporativa completa na Espanha.'],
        servico: [1290, 1990, 'Equivale à web corporativa básica de agência na Espanha.'] } },
    latam: { nome: 'Chile, Argentina, Paraguai e outros', moeda: '—', obs: 'Não pesquisado ainda. Pesquisar o país antes de propor preço.', fontes: [], cat: null },
    eu: { nome: 'Outros países da Europa', moeda: '—', obs: 'Não pesquisado ainda. Cada país tem realidade própria: pesquisar antes de vender.', fontes: [], cat: null },
  };
  /* mínimo cadastrado (não muda aqui) */
  function minimo(mk) {
    const C = window.Cambio;
    if (mk === 'br') return { txt: 'R$ ' + (C?.PLANOS?.premium?.brl || 1127).toLocaleString('pt-BR'), n: C?.PLANOS?.premium?.brl || 1127 };
    const p = C?.PRECO?.en || {};
    if (mk === 'us') return { txt: 'US$ ' + (p.USD || 420), n: p.USD || 420 };
    if (mk === 'es') return { txt: '€ ' + (p.EUR || 360), n: p.EUR || 360 };
    if (mk === 'mx') return { txt: 'US$ ' + (p.USD || 420) + ' (cobrança em USD)', n: null };
    return { txt: 'US$ ' + (p.USD || 420) + ' / € ' + (p.EUR || 360), n: null };
  }
  const SIM = { BRL: 'R$ ', USD: 'US$ ', EUR: '€ ', MXN: 'MXN ' };
  const fmt = (v, moeda) => (v == null || v === '' ? '—' : (SIM[moeda] || '') + Number(v).toLocaleString('pt-BR'));
  const ajuste = (mk, c) => ((S.cfg.precos || {})[mk + '.' + c] || null);
  function valores(mk, c) {
    const m = M[mk]; if (!m || !m.cat) return null;
    const a = ajuste(mk, c), base = m.cat[c];
    return { rec: a?.rec ?? base[0], teto: a?.teto ?? base[1], porque: base[2], editado: !!a };
  }

  /* recomendação para um lead (usada na biblioteca): mercado do lead + categoria do modelo */
  function paraLead(l, tpl) {
    const mk0 = window.Cambio ? Cambio.mercadoDe(l) : 'br';
    const mk = mk0 === 'br' ? 'br' : mk0 === 'en' ? 'us' : 'es';
    const c = CAT.b2b.tpl.includes(tpl) ? 'b2b' : 'servico', v = valores(mk, c); if (!v) return null;
    return { mk, c, txt: `mínimo ${minimo(mk).txt} · recomendado ${fmt(v.rec, M[mk].moeda)} · faixa premium até ${fmt(v.teto, M[mk].moeda)} (${CAT[c].nome})`, nota: mk0 === 'es' ? 'Mercado hispânico: confira o país do lead (México e Espanha pesquisados; os outros, não).' : '' };
  }

  function render() {
    const box = $('#precoBox'); if (!box) return;
    const linhas = Object.keys(M).map((mk) => {
      const m = M[mk], min = minimo(mk);
      const fontes = m.fontes.map((f) => `<a href="${F[f][1]}" target="_blank" rel="noopener">${esc(F[f][0])}</a>`).join(', ');
      if (!m.cat) return `<tr><td><b>${esc(m.nome)}</b></td><td colspan="4" class="muted">${esc(m.obs)} Mínimo cadastrado: ${esc(min.txt)}.</td></tr>`;
      return Object.keys(CAT).map((c, i) => {
        const v = valores(mk, c);
        return `<tr>${i === 0 ? `<td rowspan="2"><b>${esc(m.nome)}</b><div class="muted small">${esc(m.moeda)}</div></td>` : ''}<td>${esc(CAT[c].nome)}<div class="muted small">${esc(CAT[c].ex)}</div></td>
          <td>${esc(min.txt)}</td>
          <td><label class="pc-l">Recomendado <input class="pc-in" type="number" min="0" step="10" data-pc="${mk}.${c}" data-f="rec" value="${v.rec}" aria-label="Recomendado"></label><label class="pc-l">Teto <input class="pc-in" type="number" min="0" step="10" data-pc="${mk}.${c}" data-f="teto" value="${v.teto}" aria-label="Teto da faixa premium"></label>${v.editado ? ' <button class="bib-cp" data-pc-volta="' + mk + '.' + c + '">voltar ao sugerido</button>' : ''}</td>
          <td class="small">${esc(v.porque)}${i === 1 ? `<div class="muted">Mercado: ${esc(m.obs)} Fontes: ${fontes}</div>` : ''}</td></tr>`;
      }).join('');
    }).join('');
    box.innerHTML = `<h3 style="margin:0 0 4px">Política de preços Premium</h3>
      <p class="muted small" style="margin:0 0 12px">O preço cadastrado é o mínimo e não muda aqui. A tabela recomenda quanto cobrar por mercado e categoria, com base em preços publicados de agências (pesquisa de 12/12/2026; a maioria das fontes vende sites, então são estimativas). Nunca venda abaixo do mínimo sem autorização.</p>
      <div class="lsp-tab-wrap"><table class="ws-tab"><thead><tr><th>Mercado</th><th>Categoria</th><th>Mínimo cadastrado</th><th>Recomendado e teto</th><th>Justificativa</th></tr></thead><tbody>${linhas}</tbody></table></div>`;
  }

  function bind() {
    const box = $('#precoBox'); if (!box || box.dataset.ok) return; box.dataset.ok = '1';
    box.addEventListener('change', (e) => {
      const k = e.target.dataset.pc; if (!k) return;
      const [mk, c] = k.split('.'), v = valores(mk, c), n = Number(e.target.value);
      const min = minimo(mk).n;
      if (!(n > 0)) { toast('Valor inválido'); return render(); }
      if (min && n < min) { toast('Abaixo do mínimo cadastrado: só com autorização'); return render(); }
      const novo = { rec: v.rec, teto: v.teto, [e.target.dataset.f]: n };
      if (novo.teto < novo.rec) { toast('O teto da faixa precisa ser maior que o recomendado'); return render(); }
      S.cfg.precos = { ...(S.cfg.precos || {}), [k]: novo }; LV.saveConfig(S.cfg); toast('Recomendação salva'); render();
    });
    box.addEventListener('click', (e) => {
      const k = e.target.dataset.pcVolta; if (!k) return;
      const p = { ...(S.cfg.precos || {}) }; delete p[k]; S.cfg.precos = p; LV.saveConfig(S.cfg); render();
    });
  }

  window.Precos = { render: () => { bind(); render(); }, paraLead, M, CAT };
})();
