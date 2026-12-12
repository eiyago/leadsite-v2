'use strict';
/* LeadSite V2 — PREMIUM PREVIEW LIBRARY no app (aba Premium), 12/12.
   1) Biblioteca: cada modelo com prévia genérica em pt, en e es (link próprio) e status de aprovação.
   2) Prévia para um lead: escolhe o modelo pelo segmento e o idioma pelo mercado; o link é o genérico (nada é gerado por lead).
   3) Projetos Premium: estados do projeto com histórico. A personalização só libera com o pagamento confirmado pelo dono
      no banco/provedor (comprovante enviado pelo cliente não conta).
   Não mexe no Standard, nos funis, no robô nem no painel do proprietário. Dados: S.cfg.bib (status) e S.crm[id].premium.
   Usa do app.js: S, $, esc, toast, copy, saveCRM; do core: LV; js/biblioteca.js (NX_BIB), js/disponibilidade.js (Disp). */
(function () {
  const ESTADOS = [
    ['disponivel', 'Preview disponível'], ['enviado', 'Preview enviado'], ['aguardando', 'Aguardando pagamento'],
    ['pago', 'Pagamento confirmado'], ['materiais', 'Aguardando materiais'], ['personalizando', 'Personalização em andamento'],
    ['revisao', 'Em revisão'], ['concluido', 'Website concluído'], ['publicado', 'Publicado'],
  ];
  const IDX = Object.fromEntries(ESTADOS.map((e, i) => [e[0], i]));
  const NOME = Object.fromEntries(ESTADOS);
  const PAGO = IDX.pago;
  const LG = { br: 'pt', en: 'en', es: 'es' };
  const LGN = { pt: 'PT', en: 'EN', es: 'ES' };
  const MSG = {
    pt: 'Olá! Preparei uma demonstração de como pode ficar o site da {nome}: {link}\n\nÉ um modelo de exemplo do segmento, com o mesmo visual e as animações do site final. Depois da contratação, montamos com a marca, as fotos e os serviços de vocês.',
    en: "Hi! Here's a preview of what {nome}'s website could look like: {link}\n\nIt's a sample template for your industry, with the same design and motion as the final site. Once you sign up, we build it with your brand, photos and services.",
    es: '¡Hola! Preparé una demostración de cómo podría verse la web de {nome}: {link}\n\nEs un modelo de ejemplo del sector, con el mismo diseño y animaciones del sitio final. Tras la contratación, lo armamos con su marca, fotos y servicios.',
  };
  const B = () => window.NX_BIB;
  const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
  const mkDe = (l) => (window.Cambio ? Cambio.mercadoDe(l) : 'br');
  const st = (k) => ((S.cfg.bib || {}).status || {})[k] || 'rascunho';
  const V = { lead: '', tpl: '' };

  function salvarCfg() { LV.saveConfig(S.cfg); }
  function setStatus(k, v) { S.cfg.bib = S.cfg.bib || {}; S.cfg.bib.status = { ...(S.cfg.bib.status || {}), [k]: v }; salvarCfg(); }

  /* ---------- estados ---------- */
  const pago = (l) => !!(l && l.premium && IDX[l.premium.estado] >= PAGO);
  function mudar(l, estado, obs) {
    const p = l.premium || { hist: [] };
    p.estado = estado; p.hist = [...(p.hist || []), { e: estado, em: new Date().toISOString(), obs: obs || '' }];
    l.premium = p; saveCRM();
  }

  /* trava usada pelo Studio e pela aba Premium: projeto da biblioteca só personaliza depois do pagamento.
     Leads sem projeto da biblioteca (sites feitos antes desta regra) continuam como estavam. */
  function podePersonalizar(l) { return !(l && l.premium) || pago(l); }

  /* ---------- tela ---------- */
  function linhaModelo(k) {
    const m = B().B[k], s = st(k);
    const links = B().LGS.map((g) => `<span class="bib-lk"><a href="${esc(B().link(k, g))}" target="_blank" rel="noopener">${LGN[g]}</a><button class="bib-cp" data-bib="copiar" data-k="${k}" data-g="${g}" title="Copiar link ${LGN[g]}">copiar</button></span>`).join('');
    return `<tr class="${m.sig ? 'bib-gold' : ''}"><td class="muted">${m.id}</td><td><b>${m.sig ? '<span class="bib-sig">★</span> ' : ''}${esc(m.vit)}</b><div class="muted small">${esc(m.seg)}${m.sig ? ' · Signature (réplica fiel)' : ''}</div></td><td>${links}</td>
      <td><button class="bib-st ${s === 'aprovado' ? 'ok' : ''}" data-bib="status" data-k="${k}">${s === 'aprovado' ? 'Aprovado' : 'Para aprovar'}</button></td></tr>`;
  }

  function blocoLead() {
    const leads = Object.values(S.crm || {}).filter((l) => l && l.nome);
    const l = V.lead && S.crm[V.lead];
    let corpo = '<p class="muted small" style="margin:8px 0 0">Escolha um lead para ver o modelo sugerido e o link no idioma dele.</p>';
    if (l) {
      const mk = mkDe(l), g = LG[mk] || 'pt', k = V.tpl || B().sugerir(l) || '';
      const ativo = !window.Disp || Disp.ativo(mk, 'premium');
      const opts = Object.keys(B().B).map((x) => `<option value="${x}" ${x === k ? 'selected' : ''}>${esc(B().B[x].vit)} · ${esc(B().B[x].seg)}</option>`).join('');
      const link = k ? B().link(k, g) : '';
      const aviso = !ativo ? `<p class="bib-av">Premium ${mk.toUpperCase()} está "${esc(Disp.STATUS[Disp.status(mk, 'premium')] || 'desligado')}". Ative em Configurações › Disponibilidade para enviar.</p>`
        : k && st(k) !== 'aprovado' ? '<p class="bib-av">Este modelo ainda não foi aprovado. Abra a prévia e aprove na lista acima antes de enviar.</p>' : '';
      corpo = `<div class="bib-sel"><label>Modelo <select id="bibTpl"><option value="">— escolha —</option>${opts}</select></label><span class="muted small">Idioma: <b>${LGN[g]}</b> (mercado ${mk.toUpperCase()})${k && !V.tpl ? ' · sugerido pelo segmento' : ''}</span></div>
        ${link ? `<div class="bib-link"><a href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a></div>` : ''}${k && window.Precos ? ((p) => (p ? `<p class="muted small" style="margin:8px 0 0">Preço: ${esc(p.txt)}${p.nota ? ' · ' + esc(p.nota) : ''}</p>` : ''))(Precos.paraLead(l, k)) : ''}${aviso}
        <div class="bib-acts"><button class="btn" data-bib="msg" ${link ? '' : 'disabled'}>Copiar mensagem</button><button class="btn" data-bib="enviada" ${link && ativo && st(k) === 'aprovado' ? '' : 'disabled'}>Marcar prévia enviada</button></div>`;
    }
    return `<div class="bib-novo"><label>Lead <input id="bibLead" list="bibLeads" placeholder="Nome do lead" value="${esc(l ? l.nome : '')}"></label><datalist id="bibLeads">${leads.slice(0, 2000).map((x) => `<option value="${esc(x.nome)}">${esc(x.categoria || '')} · ${esc(x.cidade || '')}</option>`).join('')}</datalist></div>${corpo}`;
  }

  function linhaProjeto(l) {
    const p = l.premium, i = IDX[p.estado] ?? 0, ult = p.hist?.[p.hist.length - 1];
    const sel = ESTADOS.map(([v, n], j) => `<option value="${v}" ${v === p.estado ? 'selected' : ''}>${j + 1}. ${n}</option>`).join('');
    return `<tr data-id="${esc(l.id)}"><td><b>${esc(l.nome)}</b><div class="muted small">${esc(l.categoria || '')}</div></td><td>${esc(B().B[p.tpl]?.vit || '—')} · ${LGN[p.lg] || ''}</td>
      <td><select class="bib-est" data-bib="estado">${sel}</select><div class="muted small">${esc(quando(ult?.em))}${ult?.obs ? ' · ' + esc(ult.obs) : ''}</div></td>
      <td>${i >= PAGO ? '<button class="btn" data-bib="personalizar">Personalizar</button>' : '<span class="muted small">Personalização libera com o pagamento confirmado</span>'}</td></tr>`;
  }

  function render() {
    const box = $('#bibBox'); if (!box || !B()) return;
    const proj = Object.values(S.crm || {}).filter((l) => l && l.premium).sort((a, b) => (b.premium.hist?.slice(-1)[0]?.em || '').localeCompare(a.premium.hist?.slice(-1)[0]?.em || ''));
    const ks = Object.keys(B().B), ap = ks.filter((k) => st(k) === 'aprovado').length;
    box.innerHTML = `<section class="panel bib">
      <div class="bib-hd"><div><h3>Biblioteca de prévias Premium</h3><p class="muted small">Prévias genéricas, feitas uma vez por modelo e idioma. O cliente vê a demonstração; o site com a marca dele só é feito depois do pagamento.</p></div><a class="btn" href="modelos.html" target="_blank" rel="noopener">Abrir vitrine</a></div>
      <div class="ws-kpis"><div class="ws-kpi"><b>${ks.length}</b><span>Modelos</span></div><div class="ws-kpi"><b>${ks.length * 3}</b><span>Prévias (PT, EN, ES)</span></div><div class="ws-kpi"><b>${ap}</b><span>Aprovados</span></div><div class="ws-kpi"><b>${proj.length}</b><span>Projetos Premium</span></div></div>
      <div class="lsp-tab-wrap"><table class="ws-tab bib-tab"><thead><tr><th>#</th><th>Modelo</th><th>Prévias</th><th>Aprovação</th></tr></thead><tbody>${ks.map(linhaModelo).join('')}</tbody></table></div>
      <h4>Enviar prévia para um lead</h4>${blocoLead()}
      <h4>Projetos Premium</h4>${proj.length ? `<div class="lsp-tab-wrap"><table class="ws-tab bib-tab"><thead><tr><th>Empresa</th><th>Prévia</th><th>Estado</th><th>Personalização</th></tr></thead><tbody>${proj.map(linhaProjeto).join('')}</tbody></table></div>` : '<p class="muted small">Nenhum ainda. Um projeto começa quando você marca uma prévia como enviada.</p>'}
    </section>`;
  }

  function leadPorNome(nome) {
    const n = String(nome || '').trim().toLowerCase(); if (!n) return null;
    return Object.values(S.crm || {}).find((l) => l && String(l.nome || '').toLowerCase() === n) || null;
  }

  function bind() {
    const box = $('#bibBox'); if (!box || box.dataset.ok) return; box.dataset.ok = '1';
    box.addEventListener('change', (e) => {
      if (e.target.id === 'bibLead') { const l = leadPorNome(e.target.value); V.lead = l ? l.id : ''; V.tpl = ''; if (!l && e.target.value) toast('Lead não encontrado'); return render(); }
      if (e.target.id === 'bibTpl') { V.tpl = e.target.value; return render(); }
      if (e.target.dataset.bib === 'estado') {
        const l = S.crm[e.target.closest('tr').dataset.id], novo = e.target.value, atual = l.premium.estado;
        if (IDX[novo] >= PAGO && IDX[atual] < PAGO) {
          const ok = confirm('Confirmar o pagamento de ' + l.nome + '?\n\nSó confirme depois de ver o valor no banco ou no provedor de pagamento. Comprovante enviado pelo cliente não conta.');
          if (!ok) return render();
          mudar(l, novo, 'pagamento conferido pelo dono'); toast('Pagamento confirmado: personalização liberada'); return render();
        }
        mudar(l, novo); return render();
      }
    });
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-bib]'); if (!b || b.tagName === 'SELECT') return;
      const a = b.dataset.bib;
      if (a === 'copiar') { copy(B().link(b.dataset.k, b.dataset.g)); return toast('Link copiado'); }
      if (a === 'status') { setStatus(b.dataset.k, st(b.dataset.k) === 'aprovado' ? 'rascunho' : 'aprovado'); return render(); }
      const l = V.lead && S.crm[V.lead];
      if (a === 'msg' || a === 'enviada') {
        if (!l) return;
        const g = LG[mkDe(l)] || 'pt', k = V.tpl || B().sugerir(l); if (!k) return toast('Escolha um modelo');
        if (a === 'msg') { copy(MSG[g].replace('{nome}', l.nome).replace('{link}', B().link(k, g))); return toast('Mensagem copiada'); }
        l.premium = { ...(l.premium || {}), tpl: k, lg: g, link: B().link(k, g) };
        mudar(l, l.premium.estado && IDX[l.premium.estado] > IDX.enviado ? l.premium.estado : 'enviado', 'prévia ' + B().B[k].vit + ' ' + LGN[g]);
        toast('Projeto Premium registrado: prévia enviada'); return render();
      }
      if (a === 'personalizar') {
        const p = S.crm[b.closest('tr').dataset.id];
        if (!pago(p)) return toast('Confirme o pagamento antes de personalizar');
        if (IDX[p.premium.estado] < IDX.materiais) mudar(p, 'materiais', 'personalização liberada');
        location.hash = '#/gerar'; setTimeout(() => window.Studio?.abrir?.(p.id, 'studio', { premium: true }), 0);
      }
    });
  }

  function aoEntrar() { bind(); render(); }
  window.BibPainel = { render: aoEntrar, podePersonalizar, pago, ESTADOS };
})();
