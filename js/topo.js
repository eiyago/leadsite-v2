'use strict';
/* LeadSite V2 — moldura do painel: busca geral, avisos, período, resumo do CRM e nomes do trilho.
   Só lê o que já existe (CRM do app e números dos robôs em window.VX). Usa do app.js: S, $, $$, esc, isDue; o lead abre na tela #/lead/<id>. */
(function () {
  const busca = $('#buscaGeral'), achados = $('#achados'), avisos = $('#avisos'), resumo = $('#resumo'), conta = $('#conta');
  const limpa = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const irPara = (h) => { location.hash = h; };
  const naVisao = (f) => { const ja = /#\/visao|^$|^#?\/?$/.test(location.hash); if (!ja) irPara('#/visao'); setTimeout(f, ja ? 0 : 350); };
  const leads = () => Object.values(S.crm || {}).filter((l) => l && l.nome);

  /* ---------------- busca: telas, regiões, cidades e empresas do CRM ---------------- */
  let acoes = [], foco = -1;
  const abrirLead = (l) => { S.leadDe = 'clientes'; irPara('#/lead/' + encodeURIComponent(l.id)); };
  function procurar() {
    const q = limpa(busca.value.trim()); acoes = []; foco = -1;
    if (!q) { achados.hidden = true; busca.setAttribute('aria-expanded', 'false'); return; }
    const grupos = []; const bate = (t) => limpa(t).includes(q);
    const por = (nome, itens) => { if (itens.length) grupos.push([nome, itens]); };
    const ls = leads().filter((l) => bate([l.nome, l.cidade, l.categoria, l.bairro].join(' '))); ls.sort((a, b) => limpa(b.nome).startsWith(q) - limpa(a.nome).startsWith(q));
    por(`Empresas no CRM${ls.length > 8 ? ` · 8 de ${ls.length}` : ''}`, ls.slice(0, 8).map((l) => ({ t: l.nome, s: [l.categoria, l.cidade].filter(Boolean).join(' · '), f: () => abrirLead(l) })));
    const VX = window.VX, d = VX?.dados;
    por('Regiões', (VX?.REGIOES || []).filter((r) => bate(r.nome)).map((r) => ({ t: r.nome, s: 'abrir no mapa', f: () => naVisao(() => VX.irRegiao(r.id)) })));
    por('Cidades', (d?.cidades || []).filter((c) => bate(c.cidade)).slice(0, 6).map((c) => ({ t: c.cidade, s: `${Number(c.encontradas).toLocaleString('pt-BR')} empresas encontradas`, f: () => naVisao(() => VX.irCidade(c.cidade)) })));
    por('Telas', $$('#nav a[data-view]').filter((a) => !a.hidden && bate(a.querySelector('.lbl').textContent)).map((a) => ({ t: a.querySelector('.lbl').textContent, s: 'abrir', f: () => irPara(a.getAttribute('href')) })));
    por('Novos leads', [{ t: `Procurar “${busca.value.trim()}” em Buscar leads`, s: 'preenche a busca', f: () => { irPara('#/buscar'); const c = document.querySelector('#view-buscar [name=categoria]'); if (c) { c.value = busca.dataset.q; setTimeout(() => c.focus(), 60); } } }]);
    busca.dataset.q = busca.value.trim();
    achados.innerHTML = grupos.map(([g, it]) => `<h4>${esc(g)}</h4>` + it.map((x) => { acoes.push(x.f); return `<button type="button" role="option" aria-selected="false" data-i="${acoes.length - 1}"><b>${esc(x.t)}</b><small>${esc(x.s || '')}</small></button>`; }).join('')).join('');
    achados.hidden = false; busca.setAttribute('aria-expanded', 'true');
  }
  const fechar = () => { achados.hidden = true; busca.setAttribute('aria-expanded', 'false'); };
  const usar = (i) => { const f = acoes[i]; if (!f) return; fechar(); busca.value = ''; busca.blur(); f(); };
  busca.addEventListener('input', procurar); busca.addEventListener('focus', procurar);
  busca.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { fechar(); busca.blur(); return; }
    if (e.key === 'Enter') { e.preventDefault(); usar(foco < 0 ? 0 : foco); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); if (!acoes.length) return;
    foco = (foco + (e.key === 'ArrowDown' ? 1 : -1) + acoes.length) % acoes.length;
    achados.querySelectorAll('button').forEach((b) => { const on = Number(b.dataset.i) === foco; b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest' }); });
  });
  achados.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) usar(Number(b.dataset.i)); });
  document.addEventListener('keydown', (e) => { if (e.key === 'k' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); busca.focus(); busca.select(); } });

  /* ---------------- avisos: quem respondeu, vendas e retornos vencidos ---------------- */
  const CH = 'lv2_avisos_visto'; const visto = () => { try { return localStorage.getItem(CH) || ''; } catch { return ''; } };
  function lista() {
    const d = window.VX?.dados; const v = [];
    for (const o of d?.oportunidades || []) v.push({ t: o.nome, s: 'respondeu', em: String(o.em || ''), tp: '' });
    for (const a of d?.atividade || []) if (a.tipo === 'venda') v.push({ t: a.nome, s: 'fechou', em: String(a.em || ''), tp: 'venda' });
    return v.sort((a, b) => b.em.localeCompare(a.em));
  }
  function pintarSino() { $('#sinoPt').hidden = !lista().some((a) => a.em > visto()); pintarConta(); }
  $('#sino').addEventListener('click', () => {
    const abre = avisos.hidden; resumo.hidden = true; avisos.hidden = !abre; $('#sino').setAttribute('aria-expanded', abre); if (!abre) return;
    const l = lista(), ate = visto(), due = leads().filter(isDue).length; const q = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
    avisos.innerHTML = (due ? `<h4>Retornos</h4><a href="#/pipeline"><i class="pt"></i><b>${due} ${due === 1 ? 'lead esperando retorno' : 'leads esperando retorno'}</b><small>abrir</small></a>` : '')
      + '<h4>Respostas e vendas</h4>' + (l.length ? l.map((a) => `<button type="button" data-nome="${esc(a.t)}"><i class="pt ${a.tp} ${a.em > ate ? '' : 'lido'}"></i><b>${esc(a.t)}</b><small>${a.s} · ${q(a.em)}</small></button>`).join('') : `<p>${window.VX?.dados ? 'Nenhuma resposta registrada ainda.' : 'Os avisos aparecem quando o robô está ligado neste computador.'}</p>`);
    if (l[0]) try { localStorage.setItem(CH, l[0].em); } catch { /* sem espaço */ }
    $('#sinoPt').hidden = true;
  });
  avisos.addEventListener('click', (e) => {
    const b = e.target.closest('[data-nome],a'); if (!b) return; avisos.hidden = true; $('#sino').setAttribute('aria-expanded', 'false'); if (!b.dataset.nome) return;
    const l = leads().find((x) => limpa(x.nome) === limpa(b.dataset.nome)); if (l) abrirLead(l); else irPara('#/pipeline');
  });

  /* ---------------- resumo do CRM e estado dos robôs ---------------- */
  function pintarConta() {
    const r = window.VX?.robos, n = Object.values(r || {}).filter(Boolean).length; conta.querySelector('i').classList.toggle('ok', n > 0);
    $('#resumoRobo').textContent = !r ? 'Procurando os robôs…' : n ? `${n} ${n === 1 ? 'robô ligado' : 'robôs ligados'} neste computador` : 'Nenhum robô ligado neste aparelho';
  }
  conta.addEventListener('click', () => { pintarConta(); avisos.hidden = true; resumo.hidden = !resumo.hidden; conta.setAttribute('aria-expanded', !resumo.hidden); });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.busca')) fechar();
    if (!e.target.closest('.sino')) { avisos.hidden = true; $('#sino').setAttribute('aria-expanded', 'false'); }
    if (!e.target.closest('#resumo,#conta')) { resumo.hidden = true; conta.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { avisos.hidden = resumo.hidden = true; } });

  /* ---------------- período: vale para os indicadores e o gráfico da Visão geral ---------------- */
  $('#periodo').addEventListener('change', (e) => window.VX?.definirPeriodo(Number(e.target.value)));
  const aba = (v) => { $('#periodoBox').hidden = v !== 'visao'; $('#nav a.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); $$('#nav a').forEach((a) => (a.classList.contains('on') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))); };
  document.addEventListener('lv:view', (e) => aba(e.detail)); document.addEventListener('lv:mapa', pintarSino);
  aba((location.hash.match(/#\/(\w+)/) || [])[1] || 'visao');

  /* ---------------- nome da tela ao passar o mouse ou focar no trilho ---------------- */
  const dica = document.createElement('div'); dica.className = 'rail-dica'; dica.setAttribute('aria-hidden', 'true'); document.body.append(dica);
  const mostra = (e) => { const a = e.target.closest?.('#nav a'); if (!a || a.querySelector('.lbl').offsetWidth > 1) return; /* nome já visível no trilho: a dica seria repetida */ const r = a.getBoundingClientRect(); dica.textContent = a.querySelector('.lbl').textContent; dica.style.left = r.right + 14 + 'px'; dica.style.top = r.top + r.height / 2 + 'px'; dica.classList.add('on'); };
  const some = () => dica.classList.remove('on');
  $('#nav').addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') mostra(e); }); $('#nav').addEventListener('pointerleave', some); $('#nav').addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) mostra(e); }); $('#nav').addEventListener('focusout', some); $('#nav').addEventListener('click', some);

  /* ---------------- máscara: vídeo só quando a pessoa aceita movimento e a aba está à vista ---------------- */
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tocar = () => document.querySelectorAll('video[data-mascara]').forEach((v) => { if (parado || document.hidden) v.pause(); else v.play().catch(() => {}); });
  document.addEventListener('visibilitychange', tocar); document.addEventListener('lv:view', () => setTimeout(tocar, 50)); tocar();

  /* os avisos e o estado dos robôs aparecem em qualquer tela, não só na Visão geral */
  const puxa = () => { if (window.VX && !VX.dados) VX.carregar().then(pintarSino, () => {}); else pintarSino(); };
  addEventListener('load', () => setTimeout(puxa, 400));
})();
