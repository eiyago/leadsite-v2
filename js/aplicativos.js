'use strict';
/* LeadSite V2 — APLICATIVOS (#/aplicativos): os produtos da Nexo que não são site (Nexo Plataforma).
   Só mostra e leva para a plataforma. O login e os números ficam lá (Supabase com RLS); nenhuma chave aqui. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const URL_PLAT = 'https://nexo-plataforma-eight.vercel.app/';
  /* mesmos produtos da tabela "produtos" da plataforma (sql/001_base.sql); todos com status "pronto" desde 28/12 */
  const PRODUTOS = [
    ['agenda', 'Nexo Agenda', 'Agendamento de serviços', 'Página pública para o cliente marcar horário, equipe e serviços.', 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'],
    ['menu', 'Nexo Menu', 'Cardápio, preços e pedidos', 'Cardápio online com categorias, preços e pedido pelo WhatsApp.', 'M5 4h14M5 9h14M5 14h9M5 19h6'],
    ['reservas', 'Nexo Reservas', 'Reservas e capacidade', 'Reservas de mesa ou espaço com controle de lotação.', 'M4 20V10l8-6 8 6v10M9 20v-6h6v6'],
    ['crm', 'Nexo CRM Pro', 'Vendas e acompanhamento', 'Funil de vendas, contatos e próximos passos de cada cliente.', 'M4 5h16l-6 7v6l-4 2v-8z'],
    ['fidelidade', 'Nexo Fidelidade', 'Clientes que voltam', 'Pontos e recompensas para o cliente voltar mais vezes.', 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
    ['reputacao', 'Nexo Reputação', 'Avaliações e reputação', 'Pesquisa de satisfação e pedido de avaliação no Google.', 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'],
    ['estoque', 'Nexo Estoque', 'Controle de estoque', 'Produtos, entradas, saídas e aviso de estoque baixo.', 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10'],
    ['financeiro', 'Nexo Financeiro', 'Entradas, saídas e saldo', 'Lançamentos por categoria e saldo do mês.', 'M4 19h16M7 16V9M12 16V5M17 16v-4'],
    ['atendimento', 'Nexo Atendimento', 'Organização do atendimento', 'Fila de atendimentos, notas e respostas prontas.', 'M4 5h16v11H9l-5 4z'],
  ];
  const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  function render() {
    const r = $('#view-aplicativos'); if (!r) return;
    if (r.dataset.ok) return; r.dataset.ok = 1;
    r.innerHTML = `<div class="op ax apps">
      <header class="ax-topo"><div class="op-head"><h1>Aplicativos</h1><p>Os produtos da Nexo além do site. Entre com a sua conta para ver clientes, contratos e desempenho.</p></div></header>
      <section class="vx-glass apps-hero">
        <div>
          <h2>Nexo Plataforma</h2>
          <p class="op-mut">9 aplicativos prontos, cada empresa com os dados separados. Login com e-mail e senha.</p>
        </div>
        <div class="apps-acoes">
          <a class="btn primary" href="${URL_PLAT}" target="_blank" rel="noopener">Entrar na plataforma</a>
          <a class="btn" href="${URL_PLAT}#/inteligencia" target="_blank" rel="noopener">Ver desempenho</a>
          <a class="btn" href="${URL_PLAT}#/nexo" target="_blank" rel="noopener">Command Center</a>
        </div>
      </section>
      <ul class="apps-grade" role="list">
        ${PRODUTOS.map(([id, nome, dor, txt, d]) => `<li class="vx-glass apps-card">
          <div class="apps-ic">${ic(d)}</div>
          <div class="apps-txt"><h3>${esc(nome)}</h3><p class="apps-dor">${esc(dor)}</p><p class="op-mut">${esc(txt)}</p></div>
          <div class="apps-pe"><span class="apps-ok">Pronto</span><a href="${URL_PLAT}#/${id}" target="_blank" rel="noopener" aria-label="Abrir ${esc(nome)}">Abrir</a></div>
        </li>`).join('')}
      </ul>
      <p class="op-mut apps-nota">O desempenho (empresas ativas, uso de cada aplicativo e receita anual) aparece dentro da plataforma depois do login. Preço não é fixo: é combinado por porte e demanda.</p>
    </div>`;
  }
  window.Aplicativos = { render };
})();
