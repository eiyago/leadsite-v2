'use strict';
/* LeadSite V2 — o painel dividido em projetos, como no TXT: Nexo Brasil, Nexo English e Nexo Español.
   Cada projeto mostra só as abas dele; o Website Studio e as Configurações valem para os três (o Studio abre no mercado do projeto).
   Nada de dado muda: é só organização da navegação. Usa do app.js: S, $, $$, esc. */
(function () {
  const PROJ = {
    br: { nome: 'Nexo Brasil', curto: 'Brasil', home: 'visao', desc: 'Sites em português · Standard R$ 500 ou Premium R$ 1.127', abas: ['visao', 'metas', 'buscar', 'pipeline', 'campanhas', 'atendimento', 'gerar', 'premium', 'motor', 'insta', 'config'] },
    en: { nome: 'Nexo English', curto: 'English', home: 'en', desc: 'Sites em inglês americano · só Premium', abas: ['visao', 'metas', 'buscar', 'en', 'atendimento', 'gerar', 'premium', 'motor', 'config'] },
    es: { nome: 'Nexo Español', curto: 'Español', home: 'es', desc: 'Sites em espanhol · só Premium', abas: ['visao', 'metas', 'buscar', 'es', 'atendimento', 'gerar', 'premium', 'motor', 'config'] },
  };
  /* abas que pertencem a um só projeto; Visão geral, Vendas & Meta e Buscar leads existem nos três */
  const DONO = { pipeline: 'br', insta: 'br', campanhas: 'br', anuncios: 'br', en: 'en', es: 'es' };
  let atual = localStorage.getItem('lv2_proj'); if (!PROJ[atual]) atual = 'br';
  const flag = (m) => window.Studio?.FL?.[m] || '';

  function definir(m) {
    if (!PROJ[m]) return; atual = m; localStorage.setItem('lv2_proj', m);
    window.Studio?.mercado?.(m); // o Studio abre no mercado do projeto
    pintar();
  }
  /* menu: só as abas do projeto; no English/Español o pipeline do robô vira "Pipeline" */
  function pintar() {
    const P = PROJ[atual];
    $$('#nav a[data-view]').forEach((a) => { a.hidden = !a.hasAttribute('data-fixo') && !P.abas.includes(a.dataset.view) && a.dataset.view !== 'projetos'; }); // as 4 áreas + Configurações ficam sempre
    ['en', 'es'].forEach((m) => { const lb = $(`#nav a[data-view="${m}"] .lbl`); if (lb) lb.textContent = atual === m ? 'Pipeline' : PROJ[m].nome; });
    $$('#projSel button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.proj === atual));
    const nm = $('#projNome'); if (nm) nm.textContent = P.nome;
  }
  /* chamado pelo route(): a aba aberta decide o projeto (link antigo para #/en abre o projeto English) */
  function aoRotear(v) {
    /* só Brasil: as 4 áreas e a busca sempre voltam para o projeto br (English/Español ficam em Mais ferramentas) */
    const alvo = DONO[v] || (['inicio', 'buscar', 'oportunidades', 'lead', 'clientes', 'atendimento'].includes(v) ? 'br' : null);
    if (alvo && alvo !== atual) definir(alvo); else pintar();
    if (v === 'projetos') renderProjetos();
  }
  function renderProjetos() {
    const box = $('#view-projetos'); if (!box) return;
    const leads = Object.values(S.crm || {}).filter((l) => l && l.nome);
    const cards = Object.entries(PROJ).map(([m, P], i) => {
      const ls = leads.filter((l) => Cambio.mercadoDe(l) === m);
      const conv = ls.filter((l) => l.stage === 'convertido').length;
      const sites = ls.filter((l) => l.studio?.versoes?.length).length, pubs = ls.filter((l) => l.studio?.estado === 'publicado').length;
      const negoc = ls.filter((l) => ['abordado', 'followup', 'agendado'].includes(l.stage)).length;
      const st = conv ? ['Com vendas', 'publicado'] : ls.length ? ['Em operação', 'dev'] : ['Sem leads ainda', 'nao'];
      return `<a class="ws-proj ${m === atual ? 'on' : ''}" href="#/${P.home}" data-proj-ir="${m}" style="--i:${i}"><span class="ws-proj-top"><span class="ws-proj-fl">${flag(m)}</span><span class="ws-st ${st[1]}">${st[0]}</span></span>
        <b>${esc(P.nome)}</b><small>${esc(P.desc)}</small>
        <dl><div><dt>Leads</dt><dd>${ls.length}</dd></div><div><dt>Em conversa</dt><dd>${negoc}</dd></div><div><dt>Vendas</dt><dd>${conv}</dd></div></dl>
        <span class="ws-proj-ft"><span>${sites} ${sites === 1 ? 'site' : 'sites'} no Studio · ${pubs} ${pubs === 1 ? 'publicado' : 'publicados'}</span><span>Acessar →</span></span></a>`;
    }).join('');
    box.innerHTML = `<header class="proj-head"><div class="mascara-viva"><video data-mascara src="img/mascara-g.mp4" poster="img/mascara.webp" muted loop playsinline preload="metadata" aria-hidden="true"></video></div><div><div class="ws-eyb">Meus projetos</div><h2 class="ws-h2">3 projetos · ${leads.length} leads no CRM</h2></div></header><div class="ws-projs">${cards}</div>
      <p class="muted small" style="margin-top:16px">Os leads do English e do Español chegam pelos robôs de cada mercado e aparecem aqui depois da sincronização (aba Pipeline do projeto).</p>`;
  }
  function bind() {
    const sel = $('#projSel'); if (!sel || sel.dataset.ok) return; sel.dataset.ok = 1;
    $$('#projSel button').forEach((b) => { const s = b.querySelector('.pf'); if (s) s.innerHTML = flag(b.dataset.proj); });
    sel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-proj]'); if (!b) return;
      definir(b.dataset.proj);
      const v = (location.hash.match(/#\/(\w+)/) || [])[1] || 'visao';
      /* clicou na bandeira: abre o projeto na hora (no Website Studio fica no Studio, já no mercado novo) */
      if (v === 'gerar') window.Studio?.render(); else location.hash = '#/' + PROJ[b.dataset.proj].home;
    });
    document.addEventListener('click', (e) => { const a = e.target.closest('[data-proj-ir]'); if (a) definir(a.dataset.projIr); });
    pintar();
  }
  window.Projetos = { bind, aoRotear, definir, atual: () => atual, PROJ };
})();
