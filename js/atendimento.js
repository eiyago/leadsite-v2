'use strict';
/* LeadSite V2 — aba ATENDIMENTO (Sales Command Center): central de atendimento 1x1 em cima do CRM existente (lv2_crm).
   Não é um segundo CRM: os dados do atendimento ficam no próprio lead (campo "cc": etapa do funil de 16, roteiro, dossiê,
   histórico, follow-ups) e sincronizam junto com ele (js/sync.js, item crm:<id>).
   Chaves próprias: lv2_links (biblioteca de links de pagamento do dono) e lv2_cc (nome do operador, nomes das etapas).
   Robô: só leitura (GET /leads e /whatsapp); POST só /motor/tarefa (IA). Nada é enviado ao cliente daqui:
   o operador manda pelo WhatsApp dele e registra. Regras em js/atendimento-logica.js (tests/command-center.test.mjs).
   Usa do app.js: S, saveCRM, setStage, syncRobo, roboBase, toast, openDrawer. */
(function () {
  const A = window.AtLogica; if (!A) return;
  const K_LINKS = 'lv2_links', K_CFG = 'lv2_cc';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const aviso = (t) => (typeof toast === 'function' ? toast(t) : alert(t));
  const CRM = () => (typeof S !== 'undefined' && S.crm) || {};
  const dt = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
  const dia = (d) => (d ? new Date(String(d).length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR') : '—');
  const hojeISO = () => A.diaISO(new Date());
  const ROBO = (m = 'br') => (typeof roboBase === 'function' ? roboBase(m) : 'http://localhost:3210');
  /* robô do Brasil sempre; o do English/Español só no projeto dele (os leads deles já chegam ao CRM pelo "Sincronizar robô") */
  const MERCADOS = () => { const p = window.Projetos?.atual?.() || 'br'; return window.Cambio && p !== 'br' && Cambio.MERCADOS[p] ? ['br', p] : ['br']; };
  const precoExterior = () => (window.Cambio?.PRECO?.en ? { USD: Cambio.PRECO.en.USD, EUR: Cambio.PRECO.en.EUR } : undefined);
  const optsPreco = (l) => ({ moeda: l && l.mercado && l.mercado !== 'br' ? (window.Cambio ? Cambio.moedaDe(l) : 'USD') : 'BRL', precoExterior: precoExterior() });
  const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { aviso('Sem espaço no navegador para salvar'); return false; } };

  /* ---------- armazenamento ---------- */
  const linksST = () => { const v = ler(K_LINKS, null); return v && Array.isArray(v.links) ? v : { v: 1, links: [] }; };
  const salvarLinks = (st) => gravar(K_LINKS, st);
  const cfg = () => ({ ...A.configInicial(), ...ler(K_CFG, {}) });
  const salvarCfg = (c) => gravar(K_CFG, c);
  const nomeEt = (id) => A.nomeEtapa(id, cfg().etapas);
  function ccDe(l) { l.cc ||= {}; l.cc.hist ||= []; l.cc.dossie ||= {}; l.cc.followups ||= []; return l.cc; }
  function salvarLead() { if (typeof saveCRM === 'function') saveCRM(); else window.LV?.saveCRM(CRM()); }
  function hist(l, tipo, texto, extra) { A.addHist(ccDe(l), A.novoHist(tipo, texto, extra)); }

  /* ---------- robô (só leitura) ---------- */
  const R = { leads: null, wa: null, em: null, erro: null, carregando: false };
  async function get(url, ms = 8000) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), ms);
    try { const r = await fetch(url, { cache: 'no-store', signal: ac.signal }); if (!r.ok) throw new Error('erro ' + r.status); return await r.json(); } finally { clearTimeout(tm); }
  }
  async function carregar() {
    if (R.carregando) return; R.carregando = true; pintar();
    const lista = [], falhas = [];
    await Promise.all(MERCADOS().map(async (m) => { try { const ls = await get(ROBO(m) + '/leads'); for (const l of ls || []) if (l && l.id) lista.push({ ...l, mercado: l.mercado || m, linkRobo: l.linkPrevia || l.linkRobo }); } catch { falhas.push(m); } }));
    try { R.wa = await get(ROBO('br') + '/whatsapp'); } catch { R.wa = null; }
    R.leads = lista.length || falhas.length < MERCADOS().length ? lista : null;
    R.erro = R.leads ? (falhas.length ? `robô ${falhas.join(', ')} fora do ar` : null) : `Robô desligado (${ROBO('br')}). Mostrando só o CRM deste navegador.`;
    R.em = new Date().toISOString(); R.carregando = false; pintar();
  }
  async function motorTarefa(corpo) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 240000);
    let r; try { r = await fetch(ROBO('br') + '/motor/tarefa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: ac.signal }); }
    catch (e) { throw new Error(e.name === 'AbortError' ? 'a IA demorou mais de 4 minutos' : 'robô do PC desligado: sem IA agora'); }
    finally { clearTimeout(tm); }
    const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.erro || 'erro ' + r.status); return j;
  }
  /* robô + CRM: o CRM manda (é onde o atendimento fica salvo) */
  function todos() {
    const mapa = new Map();
    for (const r of R.leads || []) mapa.set(r.id, { ...r, _soRobo: true });
    for (const [id, c] of Object.entries(CRM())) if (c && c.nome) { const r = mapa.get(id); mapa.set(id, r ? { ...r, ...c, _soRobo: false } : { ...c, _soRobo: false }); }
    return [...mapa.values()];
  }
  const leadCRM = (id) => CRM()[id] || null;
  /* resultados da última busca (aba Buscar leads) que ainda não estão no CRM: fonte dos leads novos */
  const daBusca = () => { const crm = CRM(); const mk = window.Projetos?.atual?.() || 'br'; return ((typeof S !== 'undefined' && S.results) || []).filter((r) => r && r.id && !crm[r.id]).map((r) => ({ ...r, mercado: r.mercado || mk, _soRobo: true, _busca: true })); };
  const leadQualquer = (id) => leadCRM(id) || todos().find((l) => l.id === id) || daBusca().find((l) => l.id === id) || null;

  /* ---------- estado da tela ---------- */
  let aba = 'oport';
  const F = { pais: '', idioma: '', nicho: '', origem: '', etapa: '', dias: 0, busca: '' };
  const UI = { id: null, tom: 'profissional', editar: false, ia: {}, erroIA: {}, resposta: '', avisoResp: {}, novoLinkUrl: '', novoLinkPlat: 'infinitepay', temp: '', leitura: null };
  const ABAS = [['oport', 'Oportunidades'], ['painel', 'Painel'], ['atender', 'Atendimento'], ['links', 'Links de pagamento'], ['ajustes', 'Etapas e ajustes']];
  const ORIGENS = { robo: 'Robô', instagram: 'Instagram', organico: 'Orgânico', anuncio: 'Anúncio', indicacao: 'Indicação', manual: 'Manual' };
  const IDIOMAS = { pt: 'Português', en: 'Inglês', es: 'Espanhol' };
  const vazio = (t) => `<div class="ws-vazio">${t}</div>`;
  const tempTag = (n) => `<span class="sc-temp sc-${n.temperatura}" title="confiança ${esc(n.confianca)}">${n.nota.toLocaleString('pt-BR')}<small>/10</small></span>`;

  async function copiar(t, msg) {
    try { await navigator.clipboard.writeText(t); }
    catch { const x = document.createElement('textarea'); x.value = t; x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); } catch { /* sem cópia */ } x.remove(); }
    aviso(msg || 'Copiado');
  }

  function topo() {
    const el = $('#scStatus'); if (!el) return;
    const robo = R.carregando ? '<span class="cc-dot cc-dot-w"></span>Lendo o robô…' : R.erro ? `<span class="cc-dot cc-dot-off"></span>${esc(R.erro)}` : R.em ? `<span class="cc-dot cc-dot-ok"></span>Robô online · ${esc(dt(R.em))}` : 'Robô ainda não lido';
    const wa = R.wa ? ` · WhatsApp: ${R.wa.esperandoSite?.length || 0} esperando site, ${R.wa.soAutomatica?.length || 0} só resposta automática` : '';
    el.innerHTML = `${robo}<span class="muted">${esc(wa)}</span><button class="btn sm" data-sc="recarregar" ${R.carregando ? 'disabled' : ''}>Atualizar</button>`;
  }

  /* ---------- 0. Oportunidades: novos leads do filtro cirúrgico, em cards ---------- */
  const TEMP_NOME = { quente: 'Quente', morno: 'Morno', frio: 'Frio' };
  function renderOport(el) {
    const L0 = [...todos(), ...daBusca()], cards = A.oportunidadesNovas(L0, { temperatura: UI.temp, opts: optsPreco });
    const total = UI.temp ? A.oportunidadesNovas(L0, { opts: optsPreco }).length : cards.length;
    el.innerHTML = `<div class="sc-op-top"><div class="sc-tons" role="group" aria-label="Filtrar por temperatura">${[['', 'Todos'], ['quente', 'Quente'], ['morno', 'Morno'], ['frio', 'Frio']].map(([v, n]) => `<button class="ws-chip ${UI.temp === v ? 'on' : ''}" data-sctemp="${v}">${n}</button>`).join('')}</div>
      <b class="sc-cont">${cards.length} ${cards.length === 1 ? 'oportunidade' : 'oportunidades'}${UI.temp ? ` <span class="muted small">de ${total}</span>` : ''}</b></div>
      <p class="muted small">Só leads ainda não contatados, com WhatsApp válido e sem site próprio, que somam pelo menos mais um critério do filtro cirúrgico (marca cuidada, prova de caixa, ticket médio/alto, dono decide). Critério sem dado não pontua. Valor = pacote recomendado pela tabela real. Nada é enviado daqui.</p>
      ${cards.length ? `<div class="sc-cards">${cards.slice(0, 150).map((c) => `<article class="sc-card">
        <header><div><h4>${esc(c.nome)}</h4><p>${esc(c.nicho || '—')}</p></div><span class="sc-selo sc-${c.temperatura}">${TEMP_NOME[c.temperatura]}</span></header>
        <div class="sc-valor"><b>${esc(c.valorTxt)}</b><span>${esc(c.pacote)}</span></div>
        <p class="sc-motivo">${esc(c.motivo)}</p>
        <dl><dt>Cidade</dt><dd>${esc(c.cidade || '—')}</dd><dt>Telefone</dt><dd>${esc(c.telefone)}</dd></dl>
        <div class="sc-tags">${c.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        <button class="sc-abrir" data-sc="abrir-conversa" data-id="${esc(c.id)}">Abrir conversa</button></article>`).join('')}</div>${cards.length > 150 ? '<p class="muted small">Mostrando as 150 de maior nota.</p>' : ''}`
        : vazio(R.carregando ? 'Lendo os leads…' : 'Nenhuma oportunidade nova com esses critérios. Os leads do robô já foram todos abordados; faça uma busca em <a href="#/buscar">Buscar leads</a> ou mande leads novos para o CRM.')}`;
  }
  /* Abrir conversa: abre o wa.me (nova aba), copia o link e abre o roteiro grande para ler enquanto grava. Nada é enviado */
  function abrirConversa(id) {
    let l = leadQualquer(id); if (!l) return;
    const url = A.linkWa(l); if (!url) return aviso(A.numeroWa(l).motivo);
    /* copia antes de abrir a aba nova (depois dela a página perde o foco e o navegador recusa a cópia) */
    let ok = false; const x = document.createElement('textarea'); x.value = url; x.setAttribute('readonly', ''); x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select();
    try { ok = document.execCommand('copy'); } catch { /* segue */ } x.remove();
    if (!ok) navigator.clipboard?.writeText(url).catch(() => {});
    window.open(url, '_blank', 'noopener');
    aviso('Link copiado');
    if (!leadCRM(id) && typeof addToCRM === 'function') { const { _soRobo, ...rest } = l; addToCRM({ ...rest, robo: !!rest.etapaRobo || rest.robo }, 'base', true); }
    const lc = leadCRM(id);
    if (lc && !lc.cc?.roteiro?.texto) { const cc = ccDe(lc); cc.roteiro = { texto: A.roteiroModelo(lc, { tom: UI.tom, operador: cfg().operador }), tom: UI.tom, em: new Date().toISOString(), origem: 'modelo', versao: 1 }; hist(lc, 'roteiro', 'Roteiro v1 (modelo, aberto em Oportunidades)'); salvarLead(); }
    UI.leitura = id; atender(id);
  }
  function leituraHTML(l, crm) {
    const rot = l.cc?.roteiro?.texto || A.roteiroModelo(l, { tom: UI.tom, operador: cfg().operador });
    const iaR = UI.ia[l.id + ':roteiro'];
    return `<section class="sc-leitura" aria-label="Roteiro do áudio para ler">
      <div class="sc-leitura-top"><span>Roteiro do áudio · ${esc(l.nome)} · ~${A.estimarSegundos(rot)} s</span><button class="btn sm" data-sc="fechar-leitura">Fechar</button></div>
      <p class="sc-leitura-txt">${esc(rot)}</p>
      ${/\[[^\]]+\]/.test(rot) ? '<p class="sc-warn">Troque os campos [entre colchetes] no Script abaixo antes de gravar.</p>' : ''}
      <div class="sc-acts"><button class="btn primary sc-big" data-sc="audio-enviado" ${crm && A.podeContatar(l) ? '' : 'disabled'}>Áudio enviado</button><button class="btn" data-sc="gerar" ${!crm || iaR ? 'disabled' : ''}>${iaR ? 'Gerando com IA… (até 4 min)' : 'Gerar com IA'}</button><button class="btn" data-sc="copiar-wa-link">Copiar link do WhatsApp</button></div>
    </section>`;
  }

  /* ---------- 1. Painel ---------- */
  function renderPainel(el) {
    const L0 = todos(), L = A.filtrar(L0, F), k = A.kpis(L);
    const vendas = Object.entries(k.vendas).map(([m, v]) => A.fmtMoeda(v, m)).join(' + ') || A.fmtMoeda(0, 'BRL');
    const cats = {}; for (const l of L0) if (l.categoria) cats[l.categoria] = (cats[l.categoria] || 0) + 1;
    const nichos = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 50).map(([n]) => n);
    const paises = [...new Set(L0.map(A.paisDe))].sort();
    const sel = (f, rot, ops) => `<select data-scf="${f}" aria-label="${rot}"><option value="">${rot}</option>${ops.map(([v, n]) => `<option value="${esc(v)}" ${String(F[f]) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    const fu = A.followupsPendentes(L0).filter((x) => x.atrasado || x.hoje);
    const op = A.oportunidades(L0);
    const col = (t, arr, extra) => `<div class="sc-op"><h4>${t} <b>${arr.length}</b></h4>${arr.slice(0, 6).map((i) => `<button class="sc-op-i" data-sc="atender" data-id="${esc(i.id)}"><span>${esc(i.nome)}</span><em>${i.nota.toLocaleString('pt-BR')}${extra ? ' · ' + esc(extra(i)) : ''}</em></button>`).join('') || '<p class="muted small">nenhum</p>'}</div>`;
    const MAX = 120;
    const linhas = L.slice().sort((a, b) => A.nota(b).nota - A.nota(a).nota).slice(0, MAX);
    el.innerHTML = `
      <div class="cc-kpis sc-kpis">${[['Leads', k.leads], ['Não abordados', k.naoAbordados], ['Áudios pendentes', k.audiosPendentes], ['Conversas', k.conversas], ['Interessados', k.interessados], ['Propostas', k.propostas], ['Fechados', k.fechados], ['Vendas', vendas]].map(([n, v]) => `<div class="cc-k"><span class="cc-kl">${n}</span><b>${esc(v)}</b></div>`).join('')}</div>
      <div class="ws-bar sc-filtros">
        ${sel('pais', 'Todos os países', paises.map((p) => [p, p]))}
        ${sel('idioma', 'Todos os idiomas', Object.entries(IDIOMAS))}
        ${sel('nicho', 'Todos os nichos', nichos.map((n) => [n, n]))}
        ${sel('origem', 'Todas as origens', Object.entries(ORIGENS))}
        ${sel('etapa', 'Todas as etapas', A.IDS.map((id) => [id, nomeEt(id)]))}
        <select data-scf="dias" aria-label="Período"><option value="0">Todo o período</option>${[7, 30, 90].map((d) => `<option value="${d}" ${F.dias === d ? 'selected' : ''}>Últimos ${d} dias</option>`).join('')}</select>
        <input type="search" data-scbusca value="${esc(F.busca)}" placeholder="Buscar empresa, nicho ou cidade" aria-label="Buscar lead">
      </div>
      ${fu.length ? `<div class="ws-box sc-fu"><h3>Follow-ups de hoje e atrasados</h3><p class="muted small">Lembretes. Nada é enviado sozinho.</p><ul>${fu.map((x) => `<li class="${x.atrasado ? 'sc-atr' : ''}"><button class="sc-link" data-sc="atender" data-id="${esc(x.id)}">${esc(x.nome)}</button> · ${esc(dia(x.fu.data))}${x.atrasado ? ' (atrasado)' : ' (hoje)'} · ${esc(x.fu.nota || 'retomar conversa')}${x.bloqueado ? ' · <b>não contatar</b>' : ''}</li>`).join('')}</ul></div>` : ''}
      <div class="ws-box"><h3>Oportunidades</h3><p class="muted small">Nota 0–10 pelos 6 critérios do dossiê; o que não sabemos conta zero até ser descoberto.</p>
        <div class="sc-ops">${col('Quentes', op.quentes)}${col('Mornos', op.mornos)}${col('Frios', op.frios)}${col('Orçamento identificado', op.orcamento, (i) => i.orcamento)}${col('Prontos para proposta', op.prontos)}</div></div>
      ${L.length ? `<div class="mt-tab sc-tab"><table><thead><tr><th>Empresa</th><th>Etapa</th><th>Nota</th><th>Idioma</th><th>Origem</th><th>Próxima ação</th><th></th></tr></thead><tbody>${linhas.map((l) => { const n = A.nota(l); return `<tr><td><b>${esc(l.nome)}</b><div class="muted small">${esc([l.categoria, l.cidade].filter(Boolean).join(' · '))}${l._soRobo ? ' · só no robô' : ''}</div></td><td class="small">${esc(nomeEt(A.etapaDe(l)))}</td><td>${tempTag(n)}</td><td class="small">${esc(IDIOMAS[A.idiomaDe(l)])}</td><td class="small">${esc(ORIGENS[A.origemDe(l)] || A.origemDe(l))}</td><td class="small">${esc(l.cc?.ultimaRec?.proximaAcao || l.proximaAcao || '—')}</td><td><button class="btn sm primary" data-sc="atender" data-id="${esc(l.id)}">Atender</button></td></tr>`; }).join('')}</tbody></table></div>${L.length > MAX ? `<p class="muted small">Mostrando os ${MAX} de maior nota entre ${L.length}. Use os filtros ou a busca.</p>` : ''}`
        : vazio(L0.length ? 'Nenhum lead nesse filtro.' : 'Nenhum lead no CRM deste navegador e o robô não respondeu. Busque leads ou ligue o robô.')}`;
  }

  /* ---------- 2. Atendimento (3 colunas) ---------- */
  const PASSOS = {
    inicio: ['Confira os dados e escreva uma observação real sobre a empresa (EDITAR).', 'Gere ou ajuste o roteiro (15–35 s). Nada de preço no primeiro áudio.', 'Abra o WhatsApp e grave o áudio com calma, sem ler rápido.', 'Depois de enviar, clique em ÁUDIO ENVIADO.'],
    audio_enviado: ['Aguarde a resposta. Sem segunda mensagem para quem não respondeu.', 'Quando responder, cole o texto em "O que o cliente respondeu?".'],
    conversa: ['Cole cada resposta e siga UMA recomendação por vez.', 'Descubra necessidade, prazo e orçamento com uma pergunta por vez.'],
    interesse: ['Mande o exemplo ou a prévia.', 'Faça a pergunta de orçamento sugerida no dossiê.', 'Com necessidade e orçamento claros, monte a proposta no Fechamento.'],
    proposta: ['Confirme escopo, o que não está incluído, prazo, revisões e valor.', 'Responda objeções sem desconto automático.', 'Com o "sim" do cliente, mude para Aguardando pagamento.'],
    aguardando_pagamento: ['Mande a mensagem de fechamento (Pix ou link salvo).', 'Quando o pagamento cair, confirme na ficha (aba Venda).', 'Marque Cliente fechado só com o aceite ou pagamento confirmado.'],
    fechado: ['Onboarding: peça fotos, logo, serviços e contatos.', 'Entregue, confirme a satisfação e peça autorização para usar como portfólio.'],
    perdido: ['Registre o motivo da perda na aba Campanhas › Leads e funil.', 'Sem novos contatos, a não ser que o cliente volte a falar.'],
    followup_futuro: ['Crie um lembrete com a data combinada.', 'Na data, retome com contexto; uma tentativa só.'],
    nao_contatar: ['Cliente pediu para não ser contatado. Nenhuma ação comercial.'],
  };
  const passosDe = (et) => PASSOS[et] || (['novo', 'pesquisado', 'audio_pendente'].includes(et) ? PASSOS.inicio : ['respondeu', 'conversa'].includes(et) ? PASSOS.conversa : ['interessado', 'demonstracao', 'qualificado'].includes(et) ? PASSOS.interesse : ['proposta', 'negociacao'].includes(et) ? PASSOS.proposta : []);

  function renderAtender(el) {
    const L0 = todos();
    if (!UI.id || !leadQualquer(UI.id)) {
      el.innerHTML = `<div class="ws-bar"><input type="search" data-scbusca value="${esc(F.busca)}" placeholder="Buscar empresa para atender" aria-label="Buscar lead"></div>` +
        (L0.length ? `<div class="sc-escolher">${A.filtrar(L0, { busca: F.busca }).slice(0, 40).map((l) => `<button class="sc-op-i" data-sc="atender" data-id="${esc(l.id)}"><span>${esc(l.nome)}</span><em>${esc(nomeEt(A.etapaDe(l)))}</em></button>`).join('')}</div>` : vazio('Nenhum lead para atender ainda.'));
      return;
    }
    const l = leadQualquer(UI.id), crm = !!leadCRM(UI.id), cc = l.cc || {}, et = A.etapaDe(l), pode = A.podeContatar(l), lg = A.idiomaDe(l);
    const n = A.nota(l), wa = A.numeroWa(l), linkWa = A.linkWa(l);
    const rot = cc.roteiro?.texto || '';
    const chk = rot ? A.verificarTexto(rot, { audio: true, primeiroContato: A.ordem(et) <= A.ordem('audio_enviado'), siteAnalisado: !!cc.siteAnalisado }) : null;
    const iaR = UI.ia[l.id + ':roteiro'], iaA = UI.ia[l.id + ':resposta'];
    const instagram = l.instagram || (/instagram\.com/i.test(l.site || '') ? l.site : '');
    const dados = [['Empresa', l.nome], ['Contato', l.contato || 'não sabemos'], ['Telefone', l.telefone || (wa.num ? '+' + wa.num : '—')], ['País', A.paisDe(l)], ['Idioma', IDIOMAS[lg]], ['Cidade', l.cidade || '—'], ['Segmento', l.categoria || '—'], ['Site', l.siteTipo === 'tem' ? l.site : l.siteTipo === 'social' ? 'só rede social/link' : l.site || 'sem site próprio'], ['Instagram', instagram || '—'], ['Origem', ORIGENS[A.origemDe(l)] || A.origemDe(l)], ['Observação real', cc.observacao || 'falta: escreva um detalhe verdadeiro'], ['Observações', cc.notas || '—']];
    const ed = UI.editar && crm ? `<form class="cc-form sc-ed" id="scEdit">${[['contato', 'Contato (nome da pessoa)', l.contato], ['telefone', 'Telefone (com DDI fora do Brasil)', l.telefone], ['pais', 'País', l.pais], ['cidade', 'Cidade', l.cidade], ['categoria', 'Segmento', l.categoria], ['site', 'Site', l.site], ['instagram', 'Instagram', l.instagram]].map(([k, r, v]) => `<label class="f"><span>${r}</span><input name="${k}" value="${esc(v || '')}" maxlength="160"></label>`).join('')}
        <label class="f"><span>Idioma</span><select name="idioma"><option value="">automático (${esc(IDIOMAS[A.idiomaDe({ ...l, idioma: '' })])})</option>${Object.entries(IDIOMAS).map(([k, v]) => `<option value="${k}" ${l.idioma === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="f"><span>Origem</span><select name="origem"><option value="">automática</option>${Object.entries(ORIGENS).map(([k, v]) => `<option value="${k}" ${l.origem === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="f"><span>Observação real (vai no roteiro)</span><textarea name="observacao" rows="2" maxlength="200" placeholder="ex.: as fotos dos cortes no Instagram">${esc(cc.observacao || '')}</textarea></label>
        <label class="f"><span>Observações internas</span><textarea name="notas" rows="2" maxlength="600">${esc(cc.notas || '')}</textarea></label>
        <label class="chk"><input type="checkbox" name="siteAnalisado" ${cc.siteAnalisado ? 'checked' : ''}> Analisei o site de verdade (libera dizer isso)</label>
        <div class="row actions"><button class="btn primary" type="submit">Salvar dados</button><button class="btn" type="button" data-sc="editar">Cancelar</button></div></form>` : '';

    const rec = cc.ultimaRec;
    const pacote = A.recomendarPacote(l, new Date(), optsPreco(l));
    const perg = A.proximaPerguntaOrcamento(cc.dossie, lg);
    const resumo = A.resumoExecutivo(l, new Date(), optsPreco(l));
    const fus = (cc.followups || []).slice().sort((a, b) => String(a.data).localeCompare(String(b.data)));

    el.innerHTML = `
      <div class="sc-head">
        <div><button class="btn sm" data-sc="voltar">← Voltar</button>
          <h3>${esc(l.nome)}</h3><p class="muted small">${esc([l.categoria, l.cidade, A.paisDe(l)].filter(Boolean).join(' · '))}</p></div>
        <div class="sc-head-r">${tempTag(n)}
          <label class="f sc-etapa"><span>Etapa</span><select data-scetapa ${crm ? '' : 'disabled'}>${A.ETAPAS.map((e) => `<option value="${e.id}" ${e.id === et ? 'selected' : ''}>${esc(nomeEt(e.id))}</option>`).join('')}</select></label></div>
      </div>
      ${UI.leitura === l.id ? leituraHTML(l, crm) : ''}
      ${!crm ? `<div class="cc-trava">Este lead está só no robô. Para salvar roteiro, histórico e etapa, traga-o para o CRM. <button class="btn sm primary" data-sc="sincronizar">Sincronizar robô</button></div>` : ''}
      ${!pode ? `<div class="cc-kill">Não contatar: o cliente pediu para não receber mensagens. Nenhuma ação comercial.</div>` : ''}
      <div class="sc-cols">
        <section class="ws-box sc-col"><h4>Dados</h4>
          <dl class="cc-dl sc-dl">${dados.map(([k, v]) => `<dt>${k}</dt><dd>${/^https?:\/\//.test(String(v)) ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(String(v).replace(/^https?:\/\/(www\.)?/, '').slice(0, 40))}</a>` : esc(v)}</dd>`).join('')}</dl>
          ${wa.num ? '' : `<p class="sc-warn small">${esc(wa.motivo)}</p>`}
          <div class="sc-acts">
            ${linkWa && pode ? `<a class="btn primary sc-big" href="${esc(linkWa)}" target="_blank" rel="noopener">Abrir WhatsApp</a>` : `<button class="btn primary sc-big" disabled>Abrir WhatsApp</button>`}
            <button class="btn" data-sc="copiar-wa" ${wa.num ? '' : 'disabled'}>Copiar WhatsApp</button>
            <button class="btn" data-sc="copiar-dados">Copiar dados</button>
            <button class="btn" data-sc="editar" ${crm ? '' : 'disabled'}>${UI.editar ? 'Fechar edição' : 'Editar'}</button>
          </div>${ed}
        </section>
        <section class="ws-box sc-col"><h4>Script do áudio</h4>
          <div class="sc-tons" role="group" aria-label="Adaptar tom">${Object.keys(A.TONS).map((t) => `<button class="ws-chip ${UI.tom === t ? 'on' : ''}" data-sctom="${t}" ${!crm || iaR ? 'disabled' : ''}>${{ descontraido: 'Descontraído', profissional: 'Profissional', direto: 'Direto', consultivo: 'Consultivo' }[t]}</button>`).join('')}</div>
          <textarea id="scRoteiro" rows="8" ${crm ? '' : 'disabled'} placeholder="Clique em Gerar roteiro: a IA escreve com os dados reais do lead (até 4 min). Sem IA, aparece um modelo com campos [entre colchetes].">${esc(rot)}</textarea>
          <p class="small muted">${rot ? `~${chk.segundos} s falados · ${cc.roteiro.origem === 'ia' ? 'IA' + (cc.roteiro.prov ? ' (' + esc(cc.roteiro.prov) + ')' : '') : cc.roteiro.origem === 'modelo' ? 'modelo sem IA' : 'editado'} · versão ${cc.roteiro.versao || 1} · tom ${esc(cc.roteiro.tom || '')}` : ''}</p>
          ${chk && chk.avisos.length ? `<ul class="sc-avisos">${chk.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
          ${/\[[^\]]+\]/.test(rot) ? '<p class="sc-warn small">Troque os campos [entre colchetes] antes de gravar.</p>' : ''}
          ${UI.erroIA[l.id + ':roteiro'] ? `<p class="sc-warn small">${esc(UI.erroIA[l.id + ':roteiro'])}</p>` : ''}
          <div class="sc-acts">
            <button class="btn primary sc-big" data-sc="copiar-roteiro" ${rot ? '' : 'disabled'}>Copiar roteiro</button>
            <button class="btn" data-sc="gerar" ${!crm || iaR ? 'disabled' : ''}>${iaR ? 'Gerando… (até 4 min)' : rot ? 'Gerar nova versão' : 'Gerar roteiro'}</button>
            <button class="btn" data-sc="modelo" ${crm ? '' : 'disabled'}>Modelo sem IA</button>
          </div>
        </section>
        <section class="ws-box sc-col"><h4>Próxima ação</h4>
          ${rec?.proximaAcao ? `<p class="sc-prox">${esc(rec.proximaAcao)}</p>` : ''}
          <ol class="sc-passos">${passosDe(et).map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
          <button class="btn primary sc-big" data-sc="audio-enviado" ${crm && pode ? '' : 'disabled'}>Áudio enviado</button>
          <p class="small muted">Você envia pelo seu WhatsApp; este botão só registra a data e a hora${cc.audioEnviadoEm ? ` (último: ${esc(dt(cc.audioEnviadoEm))})` : ''}.</p>
          <h5>Follow-up</h5>
          <ul class="sc-fus">${fus.map((f) => `<li class="${f.feito ? 'feito' : f.data < hojeISO() ? 'sc-atr' : ''}"><span>${esc(dia(f.data))} · ${esc(f.nota || 'retomar')}</span>${f.feito ? '<em>feito</em>' : `<button class="btn sm" data-sc="fu-feito" data-fu="${esc(f.id)}">Feito</button>`}</li>`).join('') || '<li class="muted small">Nenhum lembrete.</li>'}</ul>
          <form class="sc-fuf" id="scFu"><input type="date" name="data" value="${esc(A.diaISO(Date.now() + (cfg().followupDias || 2) * 864e5))}" aria-label="Data do lembrete" ${crm && pode ? '' : 'disabled'}><input name="nota" maxlength="200" placeholder="o que combinar" aria-label="Nota do lembrete" ${crm && pode ? '' : 'disabled'}><button class="btn sm" type="submit" ${crm && pode ? '' : 'disabled'}>Lembrar</button></form>
          <p class="small muted">Só lembrete: nada é enviado sozinho.</p>
        </section>
      </div>

      <section class="ws-box sc-resp"><h4>O que o cliente respondeu?</h4>
        <textarea id="scResposta" rows="3" placeholder="Cole aqui a resposta do cliente" ${crm ? '' : 'disabled'}>${esc(UI.resposta)}</textarea>
        <div class="sc-acts"><button class="btn primary" data-sc="analisar" ${!crm || iaA ? 'disabled' : ''}>${iaA ? 'Analisando… (até 4 min)' : 'Analisar e recomendar'}</button><span class="small muted">A IA lê o histórico e devolve uma única próxima mensagem. Ela só recomenda.</span></div>
        ${UI.erroIA[l.id + ':resposta'] ? `<p class="sc-warn small">${esc(UI.erroIA[l.id + ':resposta'])}</p>` : ''}
        ${rec ? `<div class="sc-rec">
          <dl class="cc-dl"><dt>Análise interna</dt><dd>${esc(rec.analise || '—')}</dd><dt>Próxima ação</dt><dd>${esc(rec.proximaAcao || '—')}</dd><dt>Formato</dt><dd><b>${rec.formato === 'audio' ? 'Áudio' : 'Texto'}</b></dd><dt>Objetivo</dt><dd>${esc(rec.objetivo || '—')}</dd>${rec.etapaSugerida ? `<dt>Etapa sugerida</dt><dd>${esc(nomeEt(rec.etapaSugerida))}</dd>` : ''}</dl>
          <label class="f"><span>Mensagem recomendada</span><textarea id="scMsgRec" rows="4">${esc(rec.mensagem)}</textarea></label>
          ${(() => { const c = A.verificarTexto(rec.mensagem, { audio: rec.formato === 'audio', siteAnalisado: !!cc.siteAnalisado }); return c.avisos.length ? `<ul class="sc-avisos">${c.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''; })()}
          ${rec.aviso ? `<p class="sc-warn small">${esc(rec.aviso)}</p>` : ''}
          ${UI.avisoResp[l.id] ? `<p class="small muted">${esc(UI.avisoResp[l.id])}</p>` : ''}
          <div class="sc-acts"><button class="btn primary" data-sc="copiar-rec">Copiar mensagem</button><button class="btn" data-sc="enviei">Registrar que enviei</button>${rec.etapaSugerida && rec.etapaSugerida !== et ? `<button class="btn" data-sc="aplicar-etapa" data-et="${esc(rec.etapaSugerida)}">Mudar para ${esc(nomeEt(rec.etapaSugerida))}</button>` : ''}${A.classificarResposta(UI.resposta) === 'parar' && pode ? '<button class="btn" data-sc="nao-contatar">Marcar não contatar</button>' : ''}</div>
          <p class="small muted">Gerada em ${esc(dt(rec.em))}${rec.prov ? ' · ' + esc(rec.prov) : ''}</p></div>` : ''}
      </section>

      ${['proposta', 'negociacao', 'aguardando_pagamento', 'qualificado'].includes(et) && crm ? fechamentoHTML(l, et, pacote) : ''}

      <div class="sc-intel">
        <section class="ws-box"><h4>Dossiê</h4><p class="small muted">Só o que o cliente disse (com o trecho) ou o que você confirmou. O resto fica "não sabemos".</p>
          <form id="scDossie" class="sc-dos">${A.CAMPOS_DOSSIE.map((c) => { const it = cc.dossie?.[c.id]; return `<div class="sc-dos-i"><label class="f"><span>${c.nome}</span>${c.valores ? `<select name="${c.id}" ${crm ? '' : 'disabled'}><option value="">não sabemos</option>${c.valores.map((v) => `<option value="${v}" ${it?.valor === v ? 'selected' : ''}>${v === 'media' ? 'média' : v === 'medio' ? 'médio' : v === 'nao' ? 'não' : v}</option>`).join('')}</select>` : `<input name="${c.id}" value="${esc(it?.valor ?? '')}" placeholder="não sabemos" maxlength="200" ${crm ? '' : 'disabled'}>`}</label>${it?.evidencia ? `<small class="muted">“${esc(it.evidencia)}” · ${esc(it.fonte === 'ia' ? 'IA, com trecho do cliente' : 'operador')} · ${esc(dia(it.em))}</small>` : ''}</div>`; }).join('')}
            <div class="sc-dos-i"><span class="small muted">Objeções</span><div>${(cc.dossie?.objecoes || []).map((o) => `<span class="ws-chip">${esc(o.valor)}</span>`).join(' ') || '<span class="muted small">não sabemos</span>'}</div></div>
            <div class="row actions"><button class="btn" type="submit" ${crm ? '' : 'disabled'}>Salvar dossiê</button></div></form>
          ${perg ? `<div class="sc-perg"><b>Descoberta de orçamento</b> (uma pergunta por vez)<p>${esc(perg.texto)}</p><div class="sc-acts"><button class="btn sm" data-sc="copiar-perg">Copiar pergunta</button><button class="btn sm" data-sc="perg-feita" data-perg="${esc(perg.id)}" ${crm ? '' : 'disabled'}>Já perguntei</button></div></div>` : '<p class="small muted">Orçamento: as 4 perguntas já foram respondidas ou feitas.</p>'}
        </section>
        <section class="ws-box"><h4>Nota ${n.nota.toLocaleString('pt-BR')}/10 · ${esc(n.temperatura)} · confiança ${esc(n.confianca)}</h4><p class="small muted">${esc(n.justificativa)}</p>
          <table class="sc-notas"><tbody>${n.parciais.map((p) => `<tr><th>${esc(p.nome)}</th><td><b>${p.nota == null ? '—' : p.nota}</b></td><td class="small">${esc(p.justificativa)}${p.evidencia ? `<div class="muted">“${esc(p.evidencia)}”</div>` : ''}</td></tr>`).join('')}</tbody></table>
          <h5>Pacote recomendado</h5><p><b>${esc(pacote.nome)}</b> (${esc(pacote.base)}) · ${esc(pacote.preco != null ? A.fmtMoeda(pacote.preco, pacote.moeda) : 'a confirmar')}</p><p class="small muted">${esc(pacote.motivo)}</p>${pacote.avisos.length ? `<ul class="sc-avisos">${pacote.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
          <details><summary class="small">Tabela usada</summary><ul class="cc-ul">${pacote.tabela.map((p) => `<li>${esc(p.nome)} (${esc(p.base)}): ${esc(p.preco != null ? A.fmtMoeda(p.preco, p.moeda) : 'a confirmar')} · ${esc(p.nota)}${p.validado ? '' : ' · não validado'}</li>`).join('')}</ul></details>
        </section>
        <section class="ws-box"><h4>Resumo executivo</h4>
          <dl class="cc-dl"><dt>Quem é</dt><dd>${esc(resumo.quemE)}</dd><dt>O que precisa</dt><dd>${esc(resumo.precisa)}</dd><dt>O que sabemos</dt><dd>${esc(resumo.sabemos.join('; ') || 'nada ainda')}</dd><dt>Falta descobrir</dt><dd>${esc(resumo.falta.join(', ') || 'nada')}</dd><dt>Quanto pretende investir</dt><dd>${esc(resumo.investimento)}</dd><dt>Urgência</dt><dd>${esc(resumo.urgencia)}</dd><dt>Objeção</dt><dd>${esc(resumo.objecao)}</dd><dt>Estratégia</dt><dd>${esc(resumo.estrategia)}</dd><dt>Próxima mensagem</dt><dd>${esc(resumo.proximaMensagem)}</dd></dl>
        </section>
      </div>

      <section class="ws-box sc-hist"><h4>Histórico</h4>
        <ol>${(cc.hist || []).slice().reverse().slice(0, 80).map((h) => `<li><time>${esc(dt(h.em))}</time><b>${esc(A.TIPOS_HIST[h.tipo] || h.tipo)}</b><span>${esc(h.texto)}</span></li>`).join('') || '<li class="muted small">Nada registrado ainda.</li>'}</ol>
        <form class="sc-fuf" id="scNota"><input name="texto" maxlength="400" placeholder="Anotar algo no histórico" aria-label="Nota" ${crm ? '' : 'disabled'}><button class="btn sm" type="submit" ${crm ? '' : 'disabled'}>Anotar</button></form>
      </section>`;
  }

  function fechamentoHTML(l, et, pacote) {
    const cc = l.cc || {};
    const valor = l.propostaValor ?? pacote.preco ?? '', moeda = (l.propostaMoeda || pacote.moeda || 'BRL').toUpperCase(), nomePac = cc.pacote || pacote.nome;
    const sug = A.sugerirLink(linksST().links, valor, moeda);
    const link = cc.linkUsado && sug.todos.some((x) => x.url === cc.linkUsado) ? cc.linkUsado : sug.link?.url || '';
    const msg = A.mensagemFechamento(l, { pacote: nomePac, valor: valor === '' ? null : valor, moeda, link });
    const br = (l.mercado || 'br') === 'br';
    return `<section class="ws-box sc-fech ${et === 'aguardando_pagamento' ? 'on' : ''}"><h4>Fechamento${et === 'aguardando_pagamento' ? ' · aguardando pagamento' : ''}</h4>
      <form class="cc-form" id="scProp"><div class="row">
        <label class="f"><span>Pacote</span><select name="pacote">${pacote.tabela.map((p) => `<option ${p.nome === nomePac ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></label>
        <label class="f"><span>Valor</span><input type="number" min="0" step="0.01" name="valor" value="${esc(valor)}"></label>
        <label class="f"><span>Moeda</span><select name="moeda">${A.MOEDAS.map((m) => `<option ${m === moeda ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
        <div class="f"><span>&nbsp;</span><button class="btn" type="submit">Salvar proposta</button></div></div>
        <p class="small muted">Só a tabela real; sem desconto automático. ${valor !== '' && pacote.preco != null && Number(valor) < pacote.preco ? '<b class="sc-warn">Valor abaixo da tabela: confirme com o dono.</b>' : ''}</p></form>
      <div class="sc-pag">
        <div><h5>Link de pagamento</h5>
          ${sug.link ? `<p>Link salvo de <b>${esc(A.fmtMoeda(sug.link.valor, sug.link.moeda))}</b> · ${esc(A.PLATAFORMAS[sug.link.plataforma])}${sug.link.descricao ? ' · ' + esc(sug.link.descricao) : ''}</p><p class="small"><a href="${esc(sug.link.url)}" target="_blank" rel="noopener">${esc(sug.link.url)}</a> · usado ${sug.link.usos || 0}x</p>${sug.todos.length > 1 ? `<p class="small muted">${sug.todos.length} links com esse valor; usando o mais usado.</p>` : ''}`
            : `<p class="sc-warn">${esc(sug.msg)}</p>${valor !== '' ? `<form class="sc-fuf" id="scNovoLink"><select name="plataforma" aria-label="Plataforma">${Object.entries(A.PLATAFORMAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input name="url" placeholder="https://… (link que você criou)" aria-label="Link de pagamento"><button class="btn sm" type="submit">Salvar e usar</button></form><p class="small muted">Fica na biblioteca para os próximos clientes de ${esc(A.fmtMoeda(valor, moeda))}.</p>` : ''}`}
        </div>
        <div><h5>Pix</h5>${br ? `<p class="small">O robô não tem uma rota que só mande o Pix salvo: a rota de fechamento dele também efetiva o site e marca venda. Por isso aqui sai o texto pronto: troque <b>[chave Pix]</b> pela sua chave antes de mandar.</p>` : '<p class="small muted">Pix só para clientes no Brasil.</p>'}</div>
      </div>
      <label class="f"><span>Mensagem de fechamento</span><textarea id="scMsgFech" rows="6">${esc(msg)}</textarea></label>
      <div class="sc-acts"><button class="btn primary" data-sc="copiar-fech">Copiar mensagem</button>${sug.link ? '<button class="btn" data-sc="usar-link">Registrar envio do link</button>' : ''}<button class="btn" data-sc="venda">Venda confirmada (Cliente fechado)</button></div>
    </section>`;
  }

  /* ---------- 3. Links de pagamento ---------- */
  function renderLinks(el) {
    const st = linksST();
    el.innerHTML = `<div class="ws-box"><h3>Biblioteca de links de pagamento</h3><p class="muted small">Cadastre aqui os links que você criou na InfinitePay ou no Stripe. Eles não expiram e são reutilizados: dois clientes de US$ 250 usam o mesmo link. A central sugere o link cujo valor e moeda batem com a proposta. Nada é gerado aqui.</p>
      <form class="cc-form" id="scLinkForm"><div class="row">
        <label class="f"><span>Valor</span><input type="number" name="valor" min="0" step="0.01" required></label>
        <label class="f"><span>Moeda</span><select name="moeda">${A.MOEDAS.map((m) => `<option>${m}</option>`).join('')}</select></label>
        <label class="f"><span>Plataforma</span><select name="plataforma">${Object.entries(A.PLATAFORMAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></div>
        <div class="row"><label class="f"><span>Descrição</span><input name="descricao" maxlength="120" placeholder="ex.: Premium Brasil"></label>
        <label class="f sc-url"><span>Link (https://)</span><input name="url" required placeholder="https://"></label></div>
        <div class="row actions"><button class="btn primary" type="submit">Salvar link</button></div></form></div>
      ${st.links.length ? `<div class="mt-tab"><table><thead><tr><th>Valor</th><th>Plataforma</th><th>Descrição</th><th>Link</th><th>Usos</th><th></th></tr></thead><tbody>${st.links.slice().sort((a, b) => a.moeda.localeCompare(b.moeda) || a.valor - b.valor).map((k) => `<tr><td><b>${esc(A.fmtMoeda(k.valor, k.moeda))}</b></td><td>${esc(A.PLATAFORMAS[k.plataforma] || k.plataforma)}</td><td class="small">${esc(k.descricao || '—')}</td><td class="small sc-u"><a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.url)}</a></td><td>${k.usos || 0}</td><td><button class="btn sm" data-sc="copiar-link" data-link="${esc(k.id)}">Copiar</button> <button class="btn sm" data-sc="apagar-link" data-link="${esc(k.id)}">Apagar</button></td></tr>`).join('')}</tbody></table></div>` : vazio('Nenhum link salvo ainda.')}`;
  }

  /* ---------- 4. Etapas e ajustes ---------- */
  function renderAjustes(el) {
    const c = cfg();
    el.innerHTML = `<form class="ws-box cc-form" id="scCfg"><h3>Etapas e ajustes</h3>
      <label class="f"><span>Seu nome (entra no lugar de [seu nome] no roteiro; fica só neste aparelho e na sua nuvem)</span><input name="operador" value="${esc(c.operador)}" maxlength="40"></label>
      <label class="f"><span>Lembrete de follow-up sugerido (dias)</span><input type="number" min="1" max="30" name="followupDias" value="${esc(c.followupDias)}"></label>
      <h4>Nomes das 16 etapas</h4><p class="small muted">A ordem e o significado não mudam; só o nome que aparece. O Pipeline (6 colunas) continua igual.</p>
      <div class="sc-etn">${A.ETAPAS.map((e, i) => `<label class="f"><span>${i + 1}. padrão: ${esc(e.nome)}</span><input name="et_${e.id}" value="${esc(c.etapas[e.id] || '')}" placeholder="${esc(e.nome)}" maxlength="40"></label>`).join('')}</div>
      <div class="row actions"><button class="btn primary" type="submit">Salvar ajustes</button></div></form>`;
  }

  /* ---------- navegação ---------- */
  const PANES = { oport: renderOport, painel: renderPainel, atender: renderAtender, links: renderLinks, ajustes: renderAjustes };
  function montar() {
    const nav = $('#scNav'); if (!nav || nav.childElementCount) return;
    nav.innerHTML = ABAS.map(([id, n]) => `<button type="button" data-scaba="${id}">${esc(n)}</button>`).join('');
    $('#scPanes').innerHTML = ABAS.map(([id]) => `<div class="ws-pane" data-pane="${id}"></div>`).join('');
  }
  function pintar() {
    const v = $('#view-atendimento'); if (!v || v.hidden) return;
    montar(); topo();
    $$('#scNav button').forEach((b) => { b.classList.toggle('on', b.dataset.scaba === aba); b.setAttribute('aria-current', b.dataset.scaba === aba ? 'page' : 'false'); });
    $$('#scPanes .ws-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === aba));
    const el = $(`#scPanes .ws-pane[data-pane="${aba}"]`); if (el) PANES[aba](el);
  }
  function ir(a) { if (PANES[a]) { aba = a; pintar(); } }
  function render() { montar(); pintar(); if (!R.carregando && (!R.em || Date.now() - new Date(R.em) > 60e3)) carregar(); }
  function atender(id) { if (UI.id !== id) { UI.resposta = ''; UI.editar = false; if (UI.leitura !== id) UI.leitura = null; } if (aba !== 'atender') UI.veioDe = aba; UI.id = id; aba = 'atender'; pintar(); $('#view-atendimento')?.scrollIntoView({ block: 'start' }); }

  /* ---------- ações ---------- */
  function trocarEtapa(l, para, motivo) {
    const cc = ccDe(l), de = A.etapaDe(l);
    if (de === 'nao_contatar' && para !== 'nao_contatar') { if (!confirm('Este cliente pediu para não ser contatado. Só reabra se ele voltou a falar com você. Reabrir?')) return false; cc.naoContatar = false; }
    let r = A.mudarEtapa(l, para);
    if (r.precisaConfirmar) {
      const v = l.propostaValor != null ? A.fmtMoeda(l.propostaValor, l.propostaMoeda || 'BRL') : 'valor ainda não registrado';
      if (!confirm(`Confirmar a VENDA para ${l.nome} (${v})? Só confirme com o aceite ou o pagamento do cliente.`)) return false;
      r = A.mudarEtapa(l, para, { confirmado: true });
    }
    if (!r.ok) { aviso(r.motivo); return false; }
    cc.etapa = para; cc.etapaEm = new Date().toISOString();
    if (para === 'nao_contatar') { cc.naoContatar = true; for (const f of cc.followups) f.feito = true; }
    hist(l, 'etapa', `${nomeEt(de)} → ${nomeEt(para)}${motivo ? ' (' + motivo + ')' : ''}`);
    if (typeof setStage === 'function') {
      if (para === 'fechado') { if (l.propostaValor != null) l.valor = Number(l.propostaValor); setStage(l.id, 'convertido'); }
      else if (para === 'perdido' || para === 'nao_contatar') setStage(l.id, 'perdido');
      else if (l.stage === 'base' && A.ordem(para) >= A.ordem('audio_enviado')) setStage(l.id, 'abordado');
    }
    salvarLead(); return true;
  }

  async function gerarRoteiro(l, modo) {
    const cc = ccDe(l), chave = l.id + ':roteiro', c = cfg();
    const versao = (cc.roteiro?.versao || 0) + 1;
    const final = (t) => (c.operador ? t.replace(/\[seu nome\]/gi, c.operador) : t);
    const salvarRot = (texto, origem, extra = {}) => { cc.roteiro = { texto: final(texto), tom: UI.tom, em: new Date().toISOString(), origem, versao, ...extra }; hist(l, 'roteiro', `Roteiro v${versao} (${origem === 'ia' ? 'IA' : 'modelo'}, tom ${UI.tom})`); salvarLead(); };
    UI.erroIA[chave] = null;
    if (modo === 'modelo') { salvarRot(A.roteiroModelo(l, { tom: UI.tom, operador: c.operador }), 'modelo'); return pintar(); }
    const { sistema, prompt } = A.promptRoteiro(l, { tom: UI.tom, versao, anterior: cc.roteiro?.texto || '' });
    if (!A.promptSemDadoPessoal(sistema + prompt, l)) { UI.erroIA[chave] = 'O texto para a IA parece ter telefone, e-mail ou nome de pessoa. Revise a observação e tente de novo.'; return pintar(); }
    UI.ia[chave] = true; pintar();
    try {
      const r = await motorTarefa({ categoria: 'copy', json: true, sistema, prompt, projeto: 'atendimento:' + l.id });
      const x = A.lerRoteiroIA(r.dados); if (!x.ok) throw new Error(x.erro);
      salvarRot(x.roteiro, 'ia', { prov: r.prov, observacaoUsada: x.observacao });
    } catch (e) {
      UI.erroIA[chave] = `IA indisponível (${e.message}). Mostrando o modelo editável: troque os campos [entre colchetes].`;
      salvarRot(A.roteiroModelo(l, { tom: UI.tom, operador: c.operador }), 'modelo');
    }
    UI.ia[chave] = false; pintar();
  }

  async function analisarResposta(l) {
    const texto = String($('#scResposta')?.value || UI.resposta).trim(); UI.resposta = texto;
    const chave = l.id + ':resposta'; UI.erroIA[chave] = null;
    if (!texto) { aviso('Cole a resposta do cliente'); return; }
    const cc = ccDe(l), agora = new Date().toISOString();
    hist(l, 'resposta', texto);
    l.pessoaRespondeu = true; l.respondeuEm ||= agora; cc.ultimoContatoEm = agora;
    if (A.ordem(A.etapaDe(l)) < A.ordem('respondeu')) { cc.etapa = 'respondeu'; hist(l, 'etapa', 'cliente respondeu → ' + nomeEt('respondeu')); }
    salvarLead();
    const { sistema, prompt } = A.promptResposta(l, texto, { opts: optsPreco(l) });
    let rec, dossie = {}, prov = null;
    if (!A.promptSemDadoPessoal(sistema + prompt, l)) UI.erroIA[chave] = 'O texto ainda tinha dado pessoal depois da limpeza: usando a leitura por regras.';
    else {
      UI.ia[chave] = true; pintar();
      try { const r = await motorTarefa({ categoria: 'copy', json: true, sistema, prompt, projeto: 'atendimento:' + l.id }); const x = A.lerRecomendacaoIA(r.dados); if (!x.ok) throw new Error(x.erro); rec = x.rec; dossie = x.dossie; prov = r.prov; }
      catch (e) { UI.erroIA[chave] = `IA indisponível (${e.message}). Recomendação por regras, com campos para você completar.`; }
      UI.ia[chave] = false;
    }
    if (!rec) rec = A.recomendacaoModelo(l, texto).rec;
    const ap = A.aplicarDossie(cc.dossie, dossie, texto, { em: agora, fonte: 'ia', moeda: optsPreco(l).moeda });
    const objAntes = (cc.dossie.objecoes || []).length;
    cc.dossie = ap.dossie;
    if (ap.aceitos.includes('orcamento')) hist(l, 'orcamento', `Orçamento declarado: ${cc.dossie.orcamento.valor} (“${cc.dossie.orcamento.evidencia}”)`);
    for (const o of cc.dossie.objecoes.slice(objAntes)) hist(l, 'objecao', `${o.valor} (“${o.evidencia}”)`);
    UI.avisoResp[l.id] = (ap.aceitos.length ? `Dossiê atualizado: ${ap.aceitos.join(', ')}.` : '') + (ap.recusados.length ? ` Recusados (sem trecho do cliente): ${ap.recusados.map((x) => x.campo).join(', ')}.` : '');
    cc.ultimaRec = { ...rec, em: new Date().toISOString(), prov };
    hist(l, 'recomendacao', `${rec.formato === 'audio' ? 'Áudio' : 'Texto'}: ${rec.mensagem}`);
    if (rec.proximaAcao) hist(l, 'proxima', rec.proximaAcao);
    salvarLead(); UI.resposta = ''; pintar();
  }

  /* ---------- eventos ---------- */
  const raiz = () => $('#view-atendimento');
  document.addEventListener('click', async (e) => {
    const r = raiz(); if (!r || !r.contains(e.target)) return;
    const ab = e.target.closest('[data-scaba]'); if (ab) return ir(ab.dataset.scaba);
    const tom = e.target.closest('[data-sctom]');
    if (tom && !tom.disabled) { UI.tom = tom.dataset.sctom; const l = leadCRM(UI.id); if (l) return gerarRoteiro(l, 'ia'); return pintar(); }
    const tp = e.target.closest('[data-sctemp]'); if (tp) { UI.temp = tp.dataset.sctemp; return pintar(); }
    const b = e.target.closest('[data-sc]'); if (!b || b.disabled) return;
    if (b.dataset.sc === 'abrir-conversa') return abrirConversa(b.dataset.id);
    if (b.dataset.sc === 'fechar-leitura') { UI.leitura = null; return pintar(); }
    if (b.dataset.sc === 'copiar-wa-link') { const x = UI.id && A.linkWa(leadQualquer(UI.id)); if (x) copiar(x, 'Link copiado'); return; }
    const ac = b.dataset.sc, l = UI.id ? leadQualquer(UI.id) : null, lc = UI.id ? leadCRM(UI.id) : null;
    if (ac === 'recarregar') return carregar();
    if (ac === 'atender') return atender(b.dataset.id);
    if (ac === 'voltar') { UI.leitura = null; return ir(UI.veioDe || 'oport'); }
    if (ac === 'sincronizar') { if (typeof syncRobo === 'function') { b.disabled = true; b.textContent = 'Sincronizando…'; await syncRobo(); } return pintar(); }
    if (ac === 'editar') { UI.editar = !UI.editar; return pintar(); }
    if (ac === 'copiar-wa' && l) { const n = A.numeroWa(l); if (n.num) copiar('+' + n.num, 'Número copiado'); return; }
    if (ac === 'copiar-dados' && l) return copiar([`Empresa: ${l.nome}`, `Contato: ${l.contato || '—'}`, `Telefone: ${l.telefone || (A.numeroWa(l).num ? '+' + A.numeroWa(l).num : '—')}`, `País: ${A.paisDe(l)}`, `Cidade: ${l.cidade || '—'}`, `Segmento: ${l.categoria || '—'}`, `Site: ${l.site || '—'}`, `Instagram: ${l.instagram || '—'}`, `Origem: ${ORIGENS[A.origemDe(l)] || A.origemDe(l)}`, `Etapa: ${nomeEt(A.etapaDe(l))}`, `Observações: ${l.cc?.notas || '—'}`].join('\n'), 'Dados copiados');
    if (ac === 'copiar-roteiro') { const t = $('#scRoteiro')?.value || ''; if (t) copiar(t, 'Roteiro copiado'); return; }
    if (ac === 'gerar' && lc) return gerarRoteiro(lc, 'ia');
    if (ac === 'modelo' && lc) return gerarRoteiro(lc, 'modelo');
    if (ac === 'audio-enviado' && lc) {
      const cc = ccDe(lc), agora = new Date().toISOString(), antes = A.etapaDe(lc);
      if (A.ordem(antes) < A.ordem('audio_enviado')) trocarEtapa(lc, 'audio_enviado', 'áudio enviado');
      cc.audioEnviadoEm = agora; cc.ultimoContatoEm = agora; lc.abordadoEm ||= agora; lc.lastContact = agora;
      hist(lc, 'contato', 'Áudio enviado pelo operador (registro manual)');
      salvarLead();
      aviso('Registrado. O envio é sempre feito por você no WhatsApp.'); return pintar();
    }
    if (ac === 'fu-feito' && lc) { const f = ccDe(lc).followups.find((x) => x.id === b.dataset.fu); if (f) { f.feito = true; f.feitoEm = new Date().toISOString(); hist(lc, 'followup', `Lembrete de ${dia(f.data)} concluído`); salvarLead(); } return pintar(); }
    if (ac === 'analisar' && lc) return analisarResposta(lc);
    if (ac === 'copiar-rec') { const t = $('#scMsgRec')?.value || ''; if (t) copiar(t, 'Mensagem copiada'); return; }
    if (ac === 'enviei' && lc) { const cc = ccDe(lc); cc.ultimoContatoEm = new Date().toISOString(); hist(lc, 'contato', 'Mensagem enviada pelo operador: ' + ($('#scMsgRec')?.value || '').slice(0, 300)); salvarLead(); aviso('Envio registrado'); return pintar(); }
    if (ac === 'aplicar-etapa' && lc) { if (trocarEtapa(lc, b.dataset.et, 'sugestão aceita pelo operador')) aviso('Etapa: ' + nomeEt(b.dataset.et)); return pintar(); }
    if (ac === 'nao-contatar' && lc) { if (confirm(`Marcar ${lc.nome} como "não contatar"? Nenhuma mensagem comercial depois disso.`)) trocarEtapa(lc, 'nao_contatar', 'cliente pediu'); return pintar(); }
    if (ac === 'copiar-perg') { const p = A.proximaPerguntaOrcamento(l?.cc?.dossie, A.idiomaDe(l)); if (p) copiar(p.texto, 'Pergunta copiada'); return; }
    if (ac === 'perg-feita' && lc) { const cc = ccDe(lc); cc.dossie.perguntasOrcamento = [...new Set([...(cc.dossie.perguntasOrcamento || []), b.dataset.perg])]; hist(lc, 'orcamento', 'Pergunta de orçamento feita: ' + (A.PERGUNTAS_ORC[b.dataset.perg]?.pt || b.dataset.perg)); salvarLead(); return pintar(); }
    if (ac === 'copiar-fech') { const t = $('#scMsgFech')?.value || ''; if (/\[chave Pix\]/.test(t)) aviso('Lembre de trocar [chave Pix] pela sua chave'); return copiar(t, 'Mensagem de fechamento copiada'); }
    if (ac === 'usar-link' && lc) {
      const st = linksST(), sug = A.sugerirLink(st.links, lc.propostaValor, lc.propostaMoeda || 'BRL'); if (!sug.link) return;
      const k = st.links.find((x) => x.id === sug.link.id); k.usos = (k.usos || 0) + 1; k.usadoEm = new Date().toISOString(); salvarLinks(st);
      ccDe(lc).linkUsado = k.url; hist(lc, 'pagamento', `Link de ${A.fmtMoeda(k.valor, k.moeda)} (${A.PLATAFORMAS[k.plataforma]}) enviado pelo operador`); salvarLead(); aviso('Envio do link registrado'); return pintar();
    }
    if (ac === 'venda' && lc) { if (trocarEtapa(lc, 'fechado', 'venda confirmada pelo operador')) aviso('Cliente fechado. Confirme o pagamento na ficha (aba Venda).'); return pintar(); }
    if (ac === 'copiar-link') { const k = linksST().links.find((x) => x.id === b.dataset.link); if (k) copiar(k.url, 'Link copiado'); return; }
    if (ac === 'apagar-link') { const st = linksST(), k = st.links.find((x) => x.id === b.dataset.link); if (k && confirm(`Apagar o link de ${A.fmtMoeda(k.valor, k.moeda)} da biblioteca? (o link continua existindo na ${A.PLATAFORMAS[k.plataforma]})`)) { st.links = st.links.filter((x) => x.id !== k.id); salvarLinks(st); pintar(); } return; }
  });
  document.addEventListener('change', (e) => {
    const r = raiz(); if (!r || !r.contains(e.target)) return; const t = e.target;
    if (t.dataset.scf) { F[t.dataset.scf] = t.dataset.scf === 'dias' ? Number(t.value) : t.value; return pintar(); }
    if (t.matches('[data-scetapa]')) { const l = leadCRM(UI.id); if (l && !trocarEtapa(l, t.value, 'mudança manual')) t.value = A.etapaDe(l); return pintar(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target; if (!raiz()?.contains(t)) return;
    if (t.id === 'scResposta') UI.resposta = t.value;
    if (t.id === 'scRoteiro') { const l = leadCRM(UI.id); if (!l) return; const cc = ccDe(l); clearTimeout(UI._tr); UI._tr = setTimeout(() => { cc.roteiro = { ...(cc.roteiro || { versao: 1, tom: UI.tom, origem: 'editado' }), texto: t.value, em: new Date().toISOString(), editado: true }; salvarLead(); }, 600); }
    if (t.matches('[data-scbusca]')) { F.busca = t.value; clearTimeout(UI._tb); UI._tb = setTimeout(() => { pintar(); const i = $('#view-atendimento .ws-pane.on [data-scbusca]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target; if (!raiz()?.contains(f)) return; e.preventDefault();
    const fd = Object.fromEntries(new FormData(f)), l = UI.id ? leadCRM(UI.id) : null;
    if (f.id === 'scEdit' && l) {
      const cc = ccDe(l);
      for (const k of ['contato', 'telefone', 'pais', 'cidade', 'categoria', 'site', 'instagram', 'idioma', 'origem']) { const v = String(fd[k] || '').trim(); if (v) l[k] = v; else delete l[k]; }
      cc.observacao = String(fd.observacao || '').trim(); cc.notas = String(fd.notas || '').trim(); cc.siteAnalisado = fd.siteAnalisado === 'on';
      if (A.etapaDe(l) === 'novo' && cc.observacao) cc.etapa = 'pesquisado';
      hist(l, 'nota', 'Dados do lead editados'); salvarLead(); UI.editar = false; aviso('Dados salvos'); return pintar();
    }
    if (f.id === 'scFu' && l) { const r = A.novoFollowup(l, fd.data, fd.nota); if (!r.ok) return aviso(r.motivo); ccDe(l).followups.push(r.fu); hist(l, 'followup', `Lembrete para ${dia(r.fu.data)}: ${r.fu.nota || 'retomar'}`); l.proximaAcao = r.fu.nota || 'retomar conversa'; l.proximaAcaoEm = r.fu.data; salvarLead(); aviso('Lembrete criado (nada é enviado sozinho)'); return pintar(); }
    if (f.id === 'scNota' && l) { const t = String(fd.texto || '').trim(); if (!t) return; hist(l, 'nota', t); salvarLead(); return pintar(); }
    if (f.id === 'scDossie' && l) {
      const cc = ccDe(l), propostas = {}; let n = 0;
      for (const c of A.CAMPOS_DOSSIE) { const v = String(fd[c.id] ?? '').trim(), antes = cc.dossie[c.id]?.valor ?? ''; if (String(antes) === v) continue; if (!v) { delete cc.dossie[c.id]; n++; continue; } propostas[c.id] = { valor: v }; }
      const ap = A.aplicarDossie(cc.dossie, propostas, '', { fonte: 'manual', moeda: optsPreco(l).moeda }); cc.dossie = ap.dossie; n += ap.aceitos.length;
      if (ap.aceitos.includes('orcamento')) hist(l, 'orcamento', 'Orçamento informado pelo operador: ' + cc.dossie.orcamento.valor);
      if (n) hist(l, 'dossie', 'Dossiê editado: ' + [...ap.aceitos].join(', ')); salvarLead(); aviso(n ? 'Dossiê salvo' : 'Nada mudou'); return pintar();
    }
    if (f.id === 'scProp' && l) {
      const v = fd.valor === '' ? null : Number(fd.valor); const cc = ccDe(l);
      l.propostaValor = v; l.propostaMoeda = String(fd.moeda || 'BRL').toUpperCase(); if (v != null) l.propostaEm ||= hojeISO(); cc.pacote = fd.pacote;
      hist(l, 'orcamento', `Proposta: ${fd.pacote} · ${v != null ? A.fmtMoeda(v, l.propostaMoeda) : 'valor a confirmar'}`);
      if (v != null && A.ordem(A.etapaDe(l)) < A.ordem('proposta')) trocarEtapa(l, 'proposta', 'proposta registrada'); else salvarLead();
      aviso('Proposta salva'); return pintar();
    }
    if (f.id === 'scNovoLink' && l) {
      const r = A.normalizarLink({ valor: l.propostaValor ?? $('#scProp [name="valor"]')?.value, moeda: l.propostaMoeda || $('#scProp [name="moeda"]')?.value, plataforma: fd.plataforma, url: fd.url, descricao: `${l.cc?.pacote || ''}`.trim() });
      if (!r.ok) return aviso(r.erro);
      const st = linksST(); st.links.push(r.link); salvarLinks(st); ccDe(l).linkUsado = r.link.url; salvarLead(); aviso('Link salvo na biblioteca'); return pintar();
    }
    if (f.id === 'scLinkForm') { const r = A.normalizarLink(fd); if (!r.ok) return aviso(r.erro); const st = linksST(); st.links.push(r.link); salvarLinks(st); aviso('Link salvo'); return pintar(); }
    if (f.id === 'scCfg') {
      const c = cfg(); c.operador = String(fd.operador || '').trim(); c.followupDias = Math.min(30, Math.max(1, Number(fd.followupDias) || 2)); c.etapas = {};
      for (const e2 of A.ETAPAS) { const v = String(fd['et_' + e2.id] || '').trim(); if (v && v !== e2.nome) c.etapas[e2.id] = v; }
      salvarCfg(c); aviso('Ajustes salvos'); return pintar();
    }
  });

  window.addEventListener('lv:sync', () => pintar());
  window.Atendimento = { render, ir, atender, _logica: A };
})();
