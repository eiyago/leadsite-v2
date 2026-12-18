'use strict';
/* LeadSite V2 — aba CAMPANHAS (Campaign Center). Modo PREPARAÇÃO: nada é publicado nem gasto daqui.
   Dados: robô local (GET /leads, /status, /ab, /motor/status; POST só /motor/tarefa), CRM do navegador (lv2_crm)
   e uma chave própria (lv2_campanhas) com campanhas, criativos, calendário, experimentos, limites, gastos informados e histórico.
   Regras de cálculo em js/campanhas-logica.js (testadas em tests/campanhas.test.mjs). Usa do app.js: S, roboBase, toast, openDrawer, saveCRM. */
(function () {
  const C = window.CampLogica; if (!C) return;
  const K = 'lv2_campanhas';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const num = (n) => (Number(n) || 0).toLocaleString('pt-BR');
  const pct = (v) => (v == null ? '—' : v.toLocaleString('pt-BR') + '%');
  const dt = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
  const dia = (iso) => (iso ? new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('pt-BR') : '—');
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const aviso = (t) => (typeof toast === 'function' ? toast(t) : alert(t));
  const CRM = () => (typeof S !== 'undefined' && S.crm) || {};
  const ROBO = () => (typeof roboBase === 'function' ? roboBase('br') : 'http://localhost:3210');
  const CANAIS = { instagram: 'Instagram (robô)', whatsapp01: 'WhatsApp 01 (robô)', whatsapp02: 'WhatsApp 02 (robô)', manual: 'Manual / outro', facebook: 'Facebook Ads', organico_facebook: 'Facebook orgânico', organico_instagram: 'Instagram orgânico', indicacao: 'Indicação' };
  const CANAL_CAMP = [['facebook', 'Facebook Ads (primeiro canal)'], ['organico_facebook', 'Facebook orgânico'], ['instagram', 'Instagram Ads'], ['organico_instagram', 'Instagram orgânico']];
  const OBJETIVOS = ['Conversas no WhatsApp', 'Pedidos de orçamento', 'Visitas ao portfólio'];
  const MOTIVOS = ['Preço', 'Sem interesse agora', 'Já tem site / fornecedor', 'Não respondeu mais', 'Sem verba', 'Fora do perfil', 'Outro'];
  const ABAS = [['painel', 'Painel'], ['servicos', 'Serviços'], ['criar', 'Criar com IA'], ['campanhas', 'Campanhas'], ['criativos', 'Criativos'], ['calendario', 'Calendário'], ['leads', 'Leads e funil'], ['experimentos', 'Experimentos'], ['metricas', 'Métricas'], ['autopilot', 'Autopilot e limites'], ['contas', 'Contas'], ['historico', 'Histórico']];

  /* ---------- armazenamento ---------- */
  function carregarST() { try { const v = JSON.parse(localStorage.getItem(K)); if (v && v.v === 1) return { ...C.estadoInicial(), ...v, autopilot: { ...C.estadoInicial().autopilot, ...(v.autopilot || {}) }, contas: { ...C.estadoInicial().contas, ...(v.contas || {}) } }; } catch { /* inválido */ } return C.estadoInicial(); }
  let ST = carregarST();
  const salvar = () => { try { localStorage.setItem(K, JSON.stringify(ST)); } catch { aviso('Sem espaço no navegador para salvar as campanhas'); } };
  function hist(area, campo, antes, depois, motivo, quem) { const m = C.mudanca({ area, campo, antes, depois, motivo, quem }); if (m) { ST.historico.push(m); if (ST.historico.length > 800) ST.historico = ST.historico.slice(-800); } return m; }

  /* ---------- robô (só leitura; POST apenas /motor/tarefa) ---------- */
  const R = { leads: null, status: null, ab: null, motor: null, em: null, erro: null, carregando: false };
  async function get(caminho, ms = 8000) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), ms);
    try { const r = await fetch(ROBO() + caminho, { cache: 'no-store', signal: ac.signal }); if (!r.ok) throw new Error('erro ' + r.status); return await r.json(); } finally { clearTimeout(tm); }
  }
  async function carregar() {
    if (R.carregando) return; R.carregando = true; pintar();
    try {
      const [leads, status] = await Promise.all([get('/leads'), get('/status')]);
      R.leads = Array.isArray(leads) ? leads : []; R.status = status; R.erro = null; R.em = new Date().toISOString();
      const [ab, motor] = await Promise.all([get('/ab').catch(() => null), get('/motor/status').catch(() => null)]); R.ab = ab; R.motor = motor;
    } catch { R.erro = `Robô desligado ou fora do ar (${ROBO()}). Mostrando só o CRM deste navegador.`; R.leads = null; R.status = null; R.ab = null; R.motor = null; }
    R.carregando = false; pintar();
  }
  async function motorTarefa(corpo) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 240000); // o motor espera até 90 s por modelo e pode trocar de modelo
    let r; try { r = await fetch(ROBO() + '/motor/tarefa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: ac.signal }); }
    catch (e) { throw new Error(e.name === 'AbortError' ? 'a IA demorou mais de 4 minutos; tente de novo (o motor guarda a resposta quando ela chega) ou preencha à mão' : `robô do PC desligado (${ROBO()}): ligue o robô para usar a IA, ou preencha à mão`); }
    finally { clearTimeout(tm); }
    const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.erro || 'erro ' + r.status); return j;
  }

  /* ---------- estado da tela ---------- */
  let aba = 'painel';
  const F = { dias: 30, canal: '', nicho: '', campanhaId: '' };
  const UI = { campAberta: null, pecaAberta: null, leadAberto: null, faseFiltro: '', buscaLead: '', criar: { servico: 'premium' }, gerando: false, erroIA: null, histArea: '', pecaCamp: '' };
  const todosLeads = () => C.unirLeads(R.leads || [], CRM());
  const ofertasHoje = () => C.ofertas(new Date());
  const ofertaDe = (id) => ofertasHoje().find((o) => o.id === id);
  const valDe = (id) => (ST.validacao[id] ||= { notas: {} });
  const campDe = (id) => ST.campanhas.find((c) => c.id === id);
  const estadoTag = (e) => `<span class="cc-st cc-st-${esc(String(e).toLowerCase())}">${esc(C.ESTADO_NOME[e] || e)}</span>`;
  const semDados = (falta) => `<span class="cc-sem">sem dados</span><small class="cc-falta">${esc(falta)}</small>`;
  const vazio = (t) => `<div class="ws-vazio">${t}</div>`;

  function topo() {
    const sync = window.Sync?.status?.();
    const robo = R.carregando ? '<span class="cc-dot cc-dot-w"></span>Lendo o robô…' : R.erro ? `<span class="cc-dot cc-dot-off"></span>${esc(R.erro)}` : R.em ? `<span class="cc-dot cc-dot-ok"></span>Robô online · última leitura ${esc(dt(R.em))}` : 'Robô ainda não lido';
    const nuvem = sync?.ligado ? ` · nuvem: ${sync.erro ? esc(sync.erro) : 'última sincronização ' + esc(dt(sync.ultimo))}` : ' · nuvem: sincronização desligada (Configurações)';
    $('#ccStatus').innerHTML = `${robo}<span class="muted">${nuvem}</span> <button class="btn sm" data-cc-acao="recarregar" ${R.carregando ? 'disabled' : ''}>Atualizar</button>`;
    $('#ccKill').hidden = !ST.autopilot.killSwitch;
  }

  /* ---------- 1. Painel ---------- */
  function paneFiltros() {
    const L = todosLeads(); const cats = {}; for (const l of L) if (l.categoria) cats[l.categoria] = (cats[l.categoria] || 0) + 1;
    const nichos = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([n]) => n);
    return `<div class="ws-bar cc-filtros">
      <select data-f="dias" aria-label="Período"><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="0">Todo o período</option></select>
      <select data-f="canal" aria-label="Canal"><option value="">Todos os canais</option>${['instagram', 'whatsapp01', 'whatsapp02', 'manual', 'facebook', 'organico_facebook', 'organico_instagram', 'indicacao'].map((c) => `<option value="${c}">${esc(CANAIS[c])}</option>`).join('')}</select>
      <select data-f="nicho" aria-label="Nicho"><option value="">Todos os nichos</option>${nichos.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select>
      <select data-f="campanhaId" aria-label="Campanha"><option value="">Todas as campanhas</option>${ST.campanhas.map((c) => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')}</select>
    </div>`;
  }
  function gastoNoPeriodo(campanhaId) {
    const desde = F.dias ? Date.now() - F.dias * 864e5 : 0;
    return ST.gastos.filter((g) => (!campanhaId || g.campanhaId === campanhaId) && (!desde || new Date(g.data + 'T12:00:00').getTime() >= desde)).reduce((a, g) => a + (Number(g.valor) || 0), 0);
  }
  function renderPainel(el) {
    if (R.carregando && !R.em && !R.erro) { el.innerHTML = '<p class="muted">Carregando os números do robô e do CRM…</p>'; return; }
    const { leads, semData } = C.filtrar(todosLeads(), F);
    const fn = C.funil(leads);
    const atribuidos = leads.filter((l) => l.campanhaId);
    const fa = C.funil(atribuidos);
    const inv = gastoNoPeriodo(F.campanhaId);
    const mp = C.metricasPagas({ investimento: inv, leads: atribuidos.length, qualificados: fa.respostasPessoa, contratos: fa.contratos, recebido: fa.recebido, custoEntrega: 0 });
    const k = (rot, val, fonte, sub = '') => `<div class="cc-k"><span class="cc-kl">${rot}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}<em class="cc-src">${fonte}</em></div>`;
    const fonteFun = R.leads ? 'robô (/leads) + CRM' : 'só CRM (robô fora)';
    const nada = !leads.length;
    const semFonte = nada && !!R.erro && !Object.keys(CRM()).length; // robô fora e CRM vazio: não há número, não é zero
    const n = (x) => (semFonte ? '—' : num(x));
    el.innerHTML = paneFiltros() + `
      ${semData && F.dias ? `<p class="muted small">${num(semData)} lead(s) sem data de contato ficaram fora do filtro de período.</p>` : ''}
      ${nada ? vazio(R.erro && !Object.keys(CRM()).length ? 'Sem dados: o robô está desligado e o CRM deste navegador está vazio.' : 'Nenhum lead com esses filtros.') : ''}
      <h3 class="mt-h">Funil real</h3>
      <div class="cc-kpis">
        ${k('Abordados', n(fn.abordados), fonteFun)}
        ${k('Respostas', n(fn.respostasRobo), 'robô: respondeuEm', `de pessoa confirmadas: ${num(fn.respostasPessoa)} de ${num(fn.marcadasPessoa)} marcadas`)}
        ${k('Prévias', n(fn.previas), 'link de prévia ou etapa de prévia')}
        ${k('Propostas', n(fn.propostas), 'etapa de preço no robô ou valor proposto no CRM')}
        ${k('Contratos', n(fn.contratos), 'convertido (fechado)', fn.pagos ? `${num(fn.pagos)} com pagamento confirmado` : 'nenhum pagamento confirmado')}
        ${k('Recebido', semFonte ? '—' : brl(fn.recebido), 'CRM: pagamento confirmado')}
      </div>
      <div class="cc-taxas"><span>Resposta <b>${pct(fn.taxas.resposta)}</b></span><span>Resposta → prévia <b>${pct(fn.taxas.previa)}</b></span><span>Prévia → proposta <b>${pct(fn.taxas.proposta)}</b></span><span>Proposta → contrato <b>${pct(fn.taxas.fechamento)}</b></span><span>Abordado → contrato <b>${pct(fn.taxas.geral)}</b></span></div>
      <p class="muted small">"—" = sem base para calcular. "Respostas" do robô incluem respostas automáticas; marque "resposta de pessoa" em Leads e funil.</p>
      <h3 class="mt-h">Mídia e economia</h3>
      <div class="cc-kpis">
        ${k('Investimento', mp.investimento.valor != null ? brl(mp.investimento.valor) : semDados(mp.investimento.falta), mp.investimento.valor != null ? 'informado à mão (Métricas)' : 'sem fonte')}
        ${['cpl', 'cpql', 'cac'].map((m) => k(m.toUpperCase(), mp[m].valor != null ? brl(mp[m].valor) : semDados(mp[m].falta), mp[m].valor != null ? 'gasto à mão ÷ leads atribuídos' : 'sem fonte')).join('')}
        ${k('ROAS', mp.roas.valor != null ? mp.roas.valor.toLocaleString('pt-BR') + 'x' : semDados(mp.roas.falta), 'recebido ÷ investimento')}
        ${k('Margem', semDados(mp.margem.falta), 'sem fonte')}
      </div>
      <div class="ws-cols">
        <div class="ws-box"><h3>Leads por fase (fase derivada)</h3><div class="ws-bars">${C.FASES.map((f) => { const n = fn.porFase[f]; const mx = Math.max(1, ...Object.values(fn.porFase)); return `<div><span>${esc(C.FASE_NOME[f])}</span><i><u style="width:${(n / mx) * 100}%"></u></i><em>${num(n)}</em></div>`; }).join('')}</div></div>
        <div class="ws-box"><h3>Motivos de perda</h3>${Object.keys(fn.motivos).length ? `<ul class="ws-log">${Object.entries(fn.motivos).sort((a, b) => b[1] - a[1]).map(([m, n]) => `<li><span>${esc(m)}</span><b>${num(n)}</b></li>`).join('')}</ul>` : `<p class="muted">${fn.perdidos ? `${num(fn.perdidos)} perdido(s) sem motivo registrado. Registre em Leads e funil.` : 'Nenhum lead perdido com esses filtros.'}</p>`}
          <p class="muted small" style="margin-top:12px">Contatos e respostas por canal (Instagram, WhatsApp 01 e 02) ficam na <a href="#/visao">Visão geral → Campanhas e resultados</a>.</p></div>
      </div>`;
    for (const [kf, v] of Object.entries(F)) { const s = el.querySelector(`[data-f="${kf}"]`); if (s) s.value = String(v); }
  }

  /* ---------- 2. Serviços ---------- */
  function renderServicos(el) {
    el.innerHTML = `<p class="muted">Preços autorizados pelo dono. Promoção até 31/12/2026; depois dessa data Premium e Standard ficam "a confirmar". Só Brasil (português): English e Español estão pausados.</p>
      <div class="banner cc-ban">A landing <code>nexo/index.html</code> anuncia R$ 499, e a oferta ativa do robô é Premium R$ 547. Confirme o destino de cada campanha antes de marcar "Destino" como validado.</div>
      <div class="cc-ofertas">${ofertasHoje().map((o) => {
        const v = valDe(o.id), st = C.validarOferta(v, o);
        return `<article class="ws-box cc-oferta" data-oferta="${o.id}">
          <header><h3>${esc(o.nome)}</h3><b class="cc-preco">${o.preco != null ? brl(o.preco) : 'a confirmar'}</b></header>
          ${o.validade ? `<small class="muted">promoção até ${dia(o.validade)}</small>` : '<small class="muted">preço fixo</small>'}
          <p>${esc(o.desc)}</p>
          <dl class="cc-dl"><dt>Para quem</dt><dd>${esc(o.icp)}</dd><dt>Problema resolvido</dt><dd>${esc(o.problema)}</dd><dt>Mercado</dt><dd>Brasil · português</dd></dl>
          <h4>Validação do dono</h4>
          <div class="cc-val">${C.CAMPOS_VALIDACAO.map((c) => `<div class="cc-vrow"><label class="chk"><input type="checkbox" data-val="${c.id}" ${v[c.id] ? 'checked' : ''}> ${esc(c.nome)}${c.trava ? ' <span class="tag">trava a IA</span>' : ''}</label>
            <input type="text" data-nota="${c.id}" value="${esc(v.notas?.[c.id] || '')}" placeholder="${c.id === 'destino' ? 'https://… ou wa.me/…' : 'detalhe (A DEFINIR)'}" aria-label="Detalhe: ${esc(c.nome)}"></div>`).join('')}</div>
          <div class="cc-trava ${st.podeCriarIA ? 'ok' : ''}">${st.podeCriarIA ? 'Criar campanha com IA: liberado.' : 'Criar campanha com IA bloqueado. Falta: ' + esc(st.travas.join(', ')) + '.'}${st.podeCriarIA && !st.podeAprovar ? ` Aprovação ainda bloqueada: falta ${esc(st.faltam.join(', '))}.` : ''}</div>
          <div class="row actions"><button class="btn" data-cc-acao="salvar-val">Salvar detalhes</button><button class="btn primary" data-cc-acao="ir-criar" ${st.podeCriarIA ? '' : 'disabled'}>Criar campanha com IA</button></div>
          ${v.validadoEm ? `<small class="muted">última mudança ${esc(dt(v.validadoEm))}</small>` : ''}
        </article>`;
      }).join('')}</div>`;
  }

  /* ---------- 3. Criar com IA ---------- */
  function renderCriar(el) {
    const f = UI.criar, o = ofertaDe(f.servico) || ofertasHoje()[0], st = C.validarOferta(valDe(o.id), o);
    const destino = valDe(o.id).notas?.destino || '';
    el.innerHTML = `<form class="ws-box cc-form" id="ccCriarForm">
      <div class="row">
        <label class="f"><span>Serviço</span><select name="servico">${ofertasHoje().map((x) => `<option value="${x.id}" ${x.id === o.id ? 'selected' : ''}>${esc(x.nome)} · ${x.preco != null ? brl(x.preco) : 'a confirmar'}</option>`).join('')}</select></label>
        <label class="f"><span>Nicho *</span><input name="nicho" required maxlength="80" value="${esc(f.nicho || '')}" placeholder="Ex.: toldos e coberturas"></label>
      </div>
      <div class="row">
        <label class="f"><span>País</span><select name="pais" disabled><option>Brasil</option></select></label>
        <label class="f"><span>Canal</span><select name="canal">${CANAL_CAMP.map(([v, n]) => `<option value="${v}" ${f.canal === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="f"><span>Objetivo</span><select name="objetivo">${OBJETIVOS.map((x) => `<option ${f.objetivo === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        <label class="f"><span>Teto de orçamento (R$, limite)</span><input name="teto" type="number" min="0" step="1" value="${esc(f.teto || '')}" placeholder="0 = orgânico"></label>
      </div>
      <label class="f"><span>Destino do clique (validado em Serviços)</span><input name="destino" value="${esc(f.destino ?? destino)}" placeholder="https://…"></label>
      ${st.podeCriarIA ? '' : `<div class="ws-aviso">Bloqueado: falta validar ${esc(st.travas.join(', '))}. <a href="#/campanhas" data-cc-ir="servicos">Abrir Serviços</a></div>`}
      ${UI.erroIA ? `<div class="ws-aviso">${esc(UI.erroIA)}</div>` : ''}
      <p class="muted small">A IA recebe só serviço, preço, nicho, país, canal, objetivo e teto. Nunca nome, telefone ou conversa de lead. Resposta máxima de 2.500 tokens, pode levar alguns minutos com as IAs gratuitas; tudo volta como RASCUNHO, com metas marcadas "estimativa".</p>
      <div class="row actions"><button class="btn primary" type="submit" data-modo="ia" ${st.podeCriarIA && !UI.gerando ? '' : 'disabled'}>${UI.gerando ? 'Gerando com IA…' : 'Gerar rascunho com IA'}</button><button class="btn" type="submit" data-modo="manual" ${st.podeCriarIA && !UI.gerando ? '' : 'disabled'}>Preencher à mão</button></div>
    </form>`;
  }
  async function criarCampanha(modo, fd) {
    const form = { servico: fd.servico, nicho: String(fd.nicho || '').trim(), pais: 'Brasil', canal: fd.canal, objetivo: fd.objetivo, teto: Number(fd.teto) || 0, destino: String(fd.destino || '').trim() };
    UI.criar = { ...form }; UI.erroIA = null;
    const o = ofertaDe(form.servico), st = C.validarOferta(valDe(o.id), o);
    if (!st.podeCriarIA) { UI.erroIA = 'Bloqueado: ' + st.travas.join(', '); return pintar(); }
    if (!form.nicho) { UI.erroIA = 'Informe o nicho.'; return pintar(); }
    const id = uid('cp_');
    let rasc;
    if (modo === 'ia') {
      const { sistema, prompt } = C.montarPromptIA(form, o);
      if (!C.promptSemDadoDeLead(prompt + ' ' + sistema, todosLeads())) { UI.erroIA = 'O texto para a IA parece conter nome ou telefone de lead. Tire do campo nicho e tente de novo.'; return pintar(); }
      UI.gerando = true; pintar();
      try {
        const r = await motorTarefa({ categoria: 'copy', json: true, sistema, prompt, projeto: 'campanha:' + id });
        rasc = C.rascunhoDaIA(r.dados, form, o); rasc.ia = { prov: r.prov, modelo: r.modelo, cache: !!r.cache, custo: r.custo || 0 };
      } catch (e) { UI.gerando = false; UI.erroIA = 'IA indisponível: ' + e.message; return pintar(); }
      UI.gerando = false;
    } else rasc = { ...C.rascunhoDaIA({}, form, o), origem: 'manual' };
    const camp = { id, ...rasc, servico: o.id, oferta: { nome: o.nome, preco: o.preco, validade: o.validade }, form, utm: C.gerarUTM({ destino: form.destino, canal: form.canal, campanha: rasc.utm.utm_campaign, nicho: form.nicho }) };
    camp.criativos = undefined;
    for (const [i, cr] of (rasc.criativos || []).entries()) ST.criativos.push({ id: uid('pc_'), ...C.normalizarPeca({ titulo: cr.gancho, gancho: cr.gancho, mensagem: cr.mensagem, prova: cr.prova, cta: cr.cta, formato: cr.formato, canal: form.canal, icp: o.icp, objetivo: form.objetivo, oferta: o.nome + (o.preco != null ? ' ' + brl(o.preco) : ''), hipotese: '', metrica: 'conversas iniciadas', origem: 'IA (campanha ' + rasc.nome + ')' }), campanhaId: id, utm: C.gerarUTM({ destino: form.destino, canal: form.canal, campanha: rasc.utm.utm_campaign, peca: 'peca-' + (i + 1), nicho: form.nicho }).url || cr.utm?.query || '' });
    ST.campanhas.push(camp);
    hist('campanha', 'criada', null, 'RASCUNHO', modo === 'ia' ? `rascunho gerado por IA (${rasc.ia?.prov || '?'})` : 'rascunho manual', modo === 'ia' ? 'IA' : 'dono');
    salvar(); UI.campAberta = id; aviso(modo === 'ia' ? 'Rascunho criado com IA' : 'Rascunho criado'); ir('campanhas');
  }

  /* ---------- 4. Campanhas ---------- */
  function renderCampanhas(el) {
    const L = ST.campanhas;
    el.innerHTML = `<div class="ws-bar"><button class="btn" data-cc-ir="criar">+ Nova campanha</button></div>` +
      (L.length ? `<div class="mt-tab"><table><thead><tr><th>Campanha</th><th>Serviço</th><th>Canal</th><th>Estado</th><th>Teto</th><th>Criada</th><th></th></tr></thead><tbody>${L.map((c) => `<tr><td><b>${esc(c.nome)}</b><div class="muted small">${esc(c.form?.nicho || '')} · ${c.origem === 'ia' ? 'IA' : 'manual'}</div></td><td>${esc(c.oferta?.nome || c.servico)}</td><td>${esc(CANAIS[c.form?.canal] || c.form?.canal || '')}</td><td>${estadoTag(c.estado)}</td><td>${c.form?.teto ? brl(c.form.teto) : '—'}</td><td class="small">${esc(dia(c.criadoEm))}</td><td><button class="btn sm" data-cc-acao="abrir-camp" data-id="${esc(c.id)}">${UI.campAberta === c.id ? 'Fechar' : 'Abrir'}</button></td></tr>`).join('')}</tbody></table></div>` : vazio('Nenhuma campanha ainda. Valide a oferta em Serviços e use "Criar com IA".')) +
      (UI.campAberta && campDe(UI.campAberta) ? editorCampanha(campDe(UI.campAberta)) : '');
  }
  function editorCampanha(c) {
    const o = ofertaDe(c.servico), aprovavel = C.validarOferta(valDe(c.servico), o).podeAprovar;
    const prox = { RASCUNHO: ['EM_REVISAO', 'ENCERRADA'], EM_REVISAO: ['APROVADA', 'RASCUNHO', 'ENCERRADA'], APROVADA: ['PUBLICADA', 'EM_REVISAO', 'ENCERRADA'], PUBLICADA: ['PAUSADA', 'ENCERRADA'], PAUSADA: ['PUBLICADA', 'ENCERRADA'], ENCERRADA: [] }[c.estado] || [];
    const rot = { EM_REVISAO: 'Enviar para revisão', RASCUNHO: 'Voltar a rascunho', APROVADA: 'Aprovar (dono)', PUBLICADA: c.estado === 'PAUSADA' ? 'Registrar que voltou ao ar' : 'Registrar publicação manual', PAUSADA: 'Registrar pausa', ENCERRADA: 'Encerrar' };
    const pecas = ST.criativos.filter((p) => p.campanhaId === c.id);
    return `<form class="ws-box cc-form cc-editor" id="ccCampForm" data-id="${esc(c.id)}">
      <header class="cc-eh"><h3>${esc(c.nome)}</h3>${estadoTag(c.estado)}</header>
      <p class="muted small">Oferta: ${esc(c.oferta?.nome || '')} · ${c.oferta?.preco != null ? brl(c.oferta.preco) : 'preço a confirmar'}${c.oferta?.validade ? ' (até ' + dia(c.oferta.validade) + ')' : ''} · ${c.ia ? `gerado por ${esc(c.ia.prov)} / ${esc(c.ia.modelo)}${c.ia.cache ? ' (cache)' : ''}` : 'preenchido à mão'}</p>
      <label class="f"><span>Nome</span><input name="nome" value="${esc(c.nome)}" maxlength="120"></label>
      <label class="f"><span>Estratégia</span><textarea name="estrategia" rows="4">${esc(c.estrategia)}</textarea></label>
      <div class="row"><label class="f"><span>Público</span><input name="publico" value="${esc(c.publico)}"></label><label class="f"><span>CTA</span><input name="cta" value="${esc(c.cta)}" placeholder="Solicitar orçamento"></label></div>
      <h4>Hipóteses <span class="tag">estimativa</span></h4>
      ${c.hipoteses?.length ? `<div class="mt-tab"><table><thead><tr><th>Métrica</th><th>Valor estimado</th><th>Base</th></tr></thead><tbody>${c.hipoteses.map((h) => `<tr><td>${esc(h.metrica)}</td><td>${esc(h.valor)} <span class="tag">estimativa</span></td><td class="small">${esc(h.base)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">Nenhuma hipótese. Metas só com dados reais.</p>'}
      ${c.riscos?.length ? `<h4>Riscos apontados</h4><ul class="cc-ul">${c.riscos.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      <h4>UTM</h4><p class="cc-utm"><code>${esc(c.utm?.url || c.utm?.query || '')}</code></p>${c.utm?.url ? '' : '<p class="muted small">Sem destino https: a UTM vale só como parâmetro. Defina o destino em Serviços.</p>'}
      <h4>Peças ligadas (${pecas.length})</h4>${pecas.length ? `<ul class="cc-ul">${pecas.map((p) => `<li><b>${esc(p.titulo)}</b> — ${esc(p.cta)} ${estadoTag(p.estado)}</li>`).join('')}</ul>` : '<p class="muted small">Nenhuma. Crie em Criativos.</p>'}
      ${c.publicacao ? `<p class="small">Publicada pelo dono em ${esc(dia(c.publicacao.data))}: <a href="${esc(c.publicacao.link)}" target="_blank" rel="noopener noreferrer">${esc(c.publicacao.link)}</a></p>` : ''}
      <div class="row"><label class="f"><span>Motivo da mudança (vai para o histórico)</span><input name="motivo" maxlength="200"></label></div>
      ${prox.includes('PUBLICADA') ? `<div class="row"><label class="f"><span>Data em que o dono publicou</span><input type="date" name="pubData"></label><label class="f"><span>Link do anúncio ou post</span><input name="pubLink" placeholder="https://…"></label></div><p class="muted small">Não há integração de anúncios: publicar aqui só registra o que o dono fez no Gerenciador de Anúncios ou na rede.</p>` : ''}
      ${!aprovavel && prox.includes('APROVADA') ? `<div class="ws-aviso">Aprovação bloqueada: a oferta ainda tem campos sem validação em Serviços.</div>` : ''}
      <div class="row actions"><button class="btn primary" type="submit">Salvar textos</button>${prox.map((p) => `<button type="button" class="btn ${p === 'ENCERRADA' ? 'danger' : ''}" data-cc-acao="estado" data-para="${p}" ${p === 'APROVADA' && !aprovavel ? 'disabled' : ''}>${esc(rot[p])}</button>`).join('')}${['RASCUNHO', 'ENCERRADA'].includes(c.estado) ? '<button type="button" class="btn danger" data-cc-acao="apagar-camp">Apagar</button>' : ''}</div>
    </form>`;
  }

  /* ---------- 5. Criativos ---------- */
  function renderCriativos(el) {
    const L = ST.criativos.filter((p) => !UI.pecaCamp || p.campanhaId === UI.pecaCamp);
    el.innerHTML = `<div class="ws-bar"><select data-cc-pecacamp aria-label="Filtrar por campanha"><option value="">Todas as peças</option>${ST.campanhas.map((c) => `<option value="${esc(c.id)}" ${UI.pecaCamp === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select><button class="btn" data-cc-acao="nova-peca">+ Nova peça</button><label class="btn" for="ccImport">Importar JSON</label><input type="file" id="ccImport" accept=".json,application/json" hidden></div>
      <p class="muted small">Cada peça registra ICP, objetivo, gancho, mensagem, prova, oferta, CTA, canal, hipótese, métrica, versão e data. Importação aceita uma lista de peças ou {"pecas": [...]}; tudo entra como RASCUNHO.</p>` +
      (L.length ? `<div class="mt-tab"><table><thead><tr><th>Peça</th><th>Canal</th><th>CTA</th><th>Versão</th><th>Estado</th><th></th></tr></thead><tbody>${L.map((p) => `<tr><td><b>${esc(p.titulo)}</b><div class="muted small">${esc(p.origem || '')}${p.campanhaId && campDe(p.campanhaId) ? ' · ' + esc(campDe(p.campanhaId).nome) : ''}</div></td><td>${esc(CANAIS[p.canal] || p.canal)}</td><td>${esc(p.cta)}</td><td>${esc(p.versao)} · ${esc(dia(p.data))}</td><td>${estadoTag(p.estado)}</td><td><button class="btn sm" data-cc-acao="abrir-peca" data-id="${esc(p.id)}">${UI.pecaAberta === p.id ? 'Fechar' : 'Editar'}</button></td></tr>`).join('')}</tbody></table></div>` : vazio('Nenhuma peça ainda. Crie uma, gere com IA numa campanha ou importe um JSON.')) +
      (UI.pecaAberta && ST.criativos.find((p) => p.id === UI.pecaAberta) ? editorPeca(ST.criativos.find((p) => p.id === UI.pecaAberta)) : '');
  }
  function editorPeca(p) {
    const campo = (k, n, area) => `<label class="f"><span>${n}</span>${area ? `<textarea name="${k}" rows="3">${esc(p[k])}</textarea>` : `<input name="${k}" value="${esc(p[k])}">`}</label>`;
    return `<form class="ws-box cc-form" id="ccPecaForm" data-id="${esc(p.id)}"><h3>Peça</h3>
      ${campo('titulo', 'Título')}<div class="row">${campo('icp', 'ICP')}${campo('objetivo', 'Objetivo')}</div>
      ${campo('gancho', 'Gancho (primeiros 3 segundos)', true)}${campo('mensagem', 'Mensagem', true)}
      <div class="row">${campo('prova', 'Prova visual (só material próprio ou autorizado)')}${campo('oferta', 'Oferta')}${campo('cta', 'CTA')}</div>
      <div class="row"><label class="f"><span>Canal</span><select name="canal">${Object.entries(CANAIS).map(([v, n]) => `<option value="${v}" ${p.canal === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>${campo('formato', 'Formato')}<label class="f"><span>Campanha</span><select name="campanhaId"><option value="">—</option>${ST.campanhas.map((c) => `<option value="${esc(c.id)}" ${p.campanhaId === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label></div>
      <div class="row">${campo('hipotese', 'Hipótese')}${campo('metrica', 'Métrica de sucesso')}${campo('versao', 'Versão')}<label class="f"><span>Data</span><input type="date" name="data" value="${esc(p.data)}"></label></div>
      <div class="row"><label class="f"><span>Estado</span><select name="estado">${['RASCUNHO', 'EM_REVISAO', 'APROVADA', 'PUBLICADA', 'ENCERRADA'].map((e) => `<option value="${e}" ${p.estado === e ? 'selected' : ''}>${esc(C.ESTADO_NOME[e])}</option>`).join('')}</select></label></div>
      <div class="row actions"><button class="btn primary" type="submit">Salvar peça</button><button type="button" class="btn danger" data-cc-acao="apagar-peca">Apagar</button></div></form>`;
  }

  /* ---------- Calendário orgânico ---------- */
  function renderCalendario(el) {
    const hoje = new Date().toISOString().slice(0, 10);
    const L = [...ST.calendario].sort((a, b) => String(a.data).localeCompare(String(b.data)));
    el.innerHTML = `<form class="ws-box cc-form" id="ccCalForm"><h3>Planejar publicação</h3><div class="row">
      <label class="f"><span>Data</span><input type="date" name="data" required value="${hoje}"></label>
      <label class="f"><span>Canal</span><select name="canal"><option value="organico_facebook">Facebook orgânico</option><option value="organico_instagram">Instagram orgânico</option><option value="tiktok">TikTok</option><option value="youtube">YouTube Shorts</option></select></label>
      <label class="f"><span>Peça</span><select name="pecaId"><option value="">— sem peça —</option>${ST.criativos.map((p) => `<option value="${esc(p.id)}">${esc(p.titulo)}</option>`).join('')}</select></label>
      <label class="f"><span>Tema</span><input name="tema" required maxlength="140" placeholder="Ex.: auditoria de site público"></label></div>
      <div class="row actions"><button class="btn primary" type="submit">Adicionar</button></div></form>` +
      (L.length ? `<div class="mt-tab" style="margin-top:12px"><table><thead><tr><th>Data</th><th>Canal</th><th>Tema / peça</th><th>Situação</th><th>Link</th><th></th></tr></thead><tbody>${L.map((x) => { const atras = x.status === 'planejado' && x.data < hoje; const p = ST.criativos.find((q) => q.id === x.pecaId); return `<tr data-cal="${esc(x.id)}"><td>${esc(dia(x.data))}${atras ? ' <span class="tag">atrasado</span>' : ''}</td><td>${esc(CANAIS[x.canal] || x.canal)}</td><td>${esc(x.tema)}${p ? `<div class="muted small">${esc(p.titulo)}</div>` : ''}</td><td><select data-cal-st aria-label="Situação">${['planejado', 'publicado', 'cancelado'].map((s) => `<option ${x.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td><td><input data-cal-link value="${esc(x.link || '')}" placeholder="https://…" aria-label="Link publicado"></td><td><button class="btn sm danger" data-cc-acao="apagar-cal">Apagar</button></td></tr>`; }).join('')}</tbody></table></div>` : `<div style="margin-top:12px">${vazio('Calendário vazio. Facebook primeiro: planeje demonstrações, auditorias respeitosas e FAQ (prazo, domínio, pagamento).')}</div>`);
  }

  /* ---------- 6. Leads e funil ---------- */
  function renderLeads(el) {
    const L0 = todosLeads(), fases = {}; for (const l of L0) { const f = C.derivarFase(l); fases[f] = (fases[f] || 0) + 1; }
    const q = UI.buscaLead.toLowerCase();
    const L = L0.filter((l) => (!UI.faseFiltro || C.derivarFase(l) === UI.faseFiltro) && (!q || String(l.nome || '').toLowerCase().includes(q) || String(l.categoria || '').toLowerCase().includes(q)));
    const MAX = 150;
    el.innerHTML = `<div class="cc-fases">${C.FASES.map((f) => `<button class="ws-chip ${UI.faseFiltro === f ? 'on' : ''}" data-cc-fase="${f}">${esc(C.FASE_NOME[f])} <b>${num(fases[f] || 0)}</b></button>`).join('')}</div>
      <div class="ws-bar"><input type="search" data-cc-busca value="${esc(UI.buscaLead)}" placeholder="Buscar por nome ou nicho" aria-label="Buscar lead"></div>
      <p class="muted small">Fase derivada da etapa do app, da etapa do robô e das datas (as 6 etapas do Pipeline não mudam). Fonte: ${R.leads ? 'robô + CRM' : 'só CRM (robô fora)'}.</p>` +
      (L.length ? `<div class="mt-tab"><table><thead><tr><th>Lead</th><th>Canal</th><th>Fase</th><th>Etapa app / robô</th><th>Próxima ação</th><th></th></tr></thead><tbody>${L.slice(0, MAX).map((l) => `<tr><td><b>${esc(l.nome || l.id)}</b><div class="muted small">${esc(l.categoria || '')} · ${esc(l.cidade || '')}</div></td><td class="small">${esc(CANAIS[C.canalDoLead(l)] || '')}</td><td>${esc(C.FASE_NOME[C.derivarFase(l)])}</td><td class="small">${esc(l.stage || '—')} / ${esc(l.etapaRobo || '—')}</td><td class="small">${esc(l.proximaAcao || '—')}${l.proximaAcaoEm ? ' · ' + esc(dia(l.proximaAcaoEm)) : ''}</td><td><button class="btn sm" data-cc-acao="abrir-lead" data-id="${esc(l.id)}">${UI.leadAberto === l.id ? 'Fechar' : 'Editar'}</button></td></tr>${UI.leadAberto === l.id ? `<tr><td colspan="6">${editorLead(l)}</td></tr>` : ''}`).join('')}</tbody></table></div>${L.length > MAX ? `<p class="muted small">Mostrando ${MAX} de ${num(L.length)}. Use a busca ou o filtro de fase.</p>` : ''}` : vazio(L0.length ? 'Nenhum lead nesse filtro.' : 'Nenhum lead no CRM deste navegador e o robô não respondeu.'));
  }
  function editorLead(l) {
    const c = CRM()[l.id];
    if (!c) return `<p class="muted">Este lead está só no robô. Abra o <a href="#/pipeline">Pipeline</a> e clique em "Sincronizar robô" para trazê-lo ao CRM; depois origem, campanha, proposta e motivo de perda ficam editáveis aqui.</p>`;
    const sel = (n, op, v) => `<select name="${n}">${op.map(([a, b]) => `<option value="${esc(a)}" ${String(v ?? '') === a ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    return `<form class="cc-form cc-leadf" id="ccLeadForm" data-id="${esc(l.id)}"><div class="row">
      <label class="f"><span>Origem</span>${sel('origem', [['', '—'], ['robo', 'Robô'], ['organico', 'Orgânico'], ['anuncio', 'Anúncio'], ['indicacao', 'Indicação'], ['manual', 'Prospecção manual']], c.origem)}</label>
      <label class="f"><span>Canal</span>${sel('canalOrigem', [['', 'automático (' + (CANAIS[C.canalDoLead({ ...c, canalOrigem: '' })] || '') + ')'], ...Object.entries(CANAIS)], c.canalOrigem)}</label>
      <label class="f"><span>Campanha</span>${sel('campanhaId', [['', '—'], ...ST.campanhas.map((x) => [x.id, x.nome])], c.campanhaId)}</label>
      <label class="f"><span>Peça</span>${sel('pecaId', [['', '—'], ...ST.criativos.map((x) => [x.id, x.titulo])], c.pecaId)}</label></div>
      <div class="row"><label class="f"><span>Resposta de pessoa</span>${sel('pessoaRespondeu', [['', 'não marcado'], ['sim', 'sim'], ['nao', 'não (automática ou nada)']], c.pessoaRespondeu === true ? 'sim' : c.pessoaRespondeu === false ? 'nao' : '')}</label>
      <label class="f"><span>Próxima ação</span><input name="proximaAcao" value="${esc(c.proximaAcao || '')}" maxlength="140"></label>
      <label class="f"><span>Data da próxima ação</span><input type="date" name="proximaAcaoEm" value="${esc(c.proximaAcaoEm || '')}"></label></div>
      <div class="row"><label class="f"><span>Valor proposto (R$)</span><input type="number" min="0" step="1" name="propostaValor" value="${esc(c.propostaValor ?? '')}"></label>
      <label class="f"><span>Data da proposta</span><input type="date" name="propostaEm" value="${esc(c.propostaEm || '')}"></label>
      <label class="f"><span>Motivo de perda</span>${sel('motivoPerda', [['', '—'], ...MOTIVOS.map((m) => [m, m])], c.motivoPerda)}</label></div>
      <div class="row"><label class="f"><span>Kickoff</span><input type="date" name="kickoffEm" value="${esc(c.kickoffEm || '')}"></label><label class="f"><span>Entregue em</span><input type="date" name="entregueEm" value="${esc(c.entregueEm || '')}"></label><label class="f"><span>Pós-venda em</span><input type="date" name="posVendaEm" value="${esc(c.posVendaEm || '')}"></label>
      <div class="f"><span>Recebido</span><b>${c.pagamento === 'confirmado' ? brl(c.valorPago ?? c.valor) : 'nada confirmado'}</b><small class="muted">edite na ficha (aba Venda)</small></div></div>
      <div class="row actions"><button class="btn primary" type="submit">Salvar no CRM</button>${typeof openDrawer === 'function' ? `<button type="button" class="btn" data-cc-acao="ficha" data-id="${esc(l.id)}">Abrir ficha</button>` : ''}</div></form>`;
  }

  /* ---------- 7. Experimentos ---------- */
  function renderExperimentos(el) {
    const grupos = R.ab?.grupos ? Object.entries(R.ab.grupos) : [];
    el.innerHTML = `<div class="ws-box"><h3>Placar A/B do robô</h3>${!R.ab ? `<p class="muted">${R.erro ? 'Robô fora do ar: placar indisponível.' : 'Lendo…'}</p>` : grupos.length ? `<div class="mt-tab"><table><thead><tr><th>Grupo</th><th>Modelo</th><th>Abordados</th><th>Responderam</th><th>Clientes</th></tr></thead><tbody>${grupos.flatMap(([g, mods]) => Object.entries(mods || {}).map(([m, x]) => `<tr><td>${esc(g)}</td><td>${esc(m)}</td><td>${num(x.abordados)}</td><td>${num(x.responderam)}</td><td>${num(x.clientes)}</td></tr>`)).join('')}</tbody></table></div><p class="muted small">Mínimo de ${num(R.ab.minimoPorModelo || 30)} por modelo antes de declarar vencedor.</p>` : '<p class="muted">Placar vazio: nenhum lead do robô tem modelo A/B ainda.</p>'}</div>
      <form class="ws-box cc-form" id="ccExpForm" style="margin-top:12px"><h3>Novo experimento</h3>
      <div class="row"><label class="f"><span>Nome</span><input name="nome" required maxlength="100"></label><label class="f"><span>Variável testada (só uma)</span><input name="variavel" required maxlength="100" placeholder="Ex.: gancho do vídeo"></label><label class="f"><span>Métrica</span><input name="metrica" maxlength="60" placeholder="Ex.: conversas iniciadas"></label></div>
      <label class="f"><span>Hipótese</span><input name="hipotese" required maxlength="300"></label>
      <div class="row"><label class="f"><span>Início</span><input type="date" name="inicio"></label><label class="f"><span>Fim</span><input type="date" name="fim"></label></div>
      <div class="row actions"><button class="btn primary" type="submit">Registrar</button></div></form>` +
      (ST.experimentos.length ? `<div class="mt-tab" style="margin-top:12px"><table><thead><tr><th>Experimento</th><th>Amostra A / B</th><th>Resultado A / B</th><th>Leitura</th><th>Decisão</th><th></th></tr></thead><tbody>${ST.experimentos.map((x) => { const av = C.avaliarExperimento(x); return `<tr data-exp="${esc(x.id)}"><td><b>${esc(x.nome)}</b><div class="muted small">${esc(x.variavel)} · ${esc(x.hipotese)}</div><div class="muted small">${esc(dia(x.inicio))} a ${esc(dia(x.fim))}</div></td>
        <td><input type="number" min="0" data-exp-k="amostraA" value="${esc(x.amostraA ?? '')}" aria-label="Amostra A" class="cc-n"> <input type="number" min="0" data-exp-k="amostraB" value="${esc(x.amostraB ?? '')}" aria-label="Amostra B" class="cc-n"></td>
        <td><input type="number" min="0" data-exp-k="resultadoA" value="${esc(x.resultadoA ?? '')}" aria-label="Resultado A" class="cc-n"> <input type="number" min="0" data-exp-k="resultadoB" value="${esc(x.resultadoB ?? '')}" aria-label="Resultado B" class="cc-n"></td>
        <td class="small">${av.suficiente ? `A ${pct(av.taxaA)} · B ${pct(av.taxaB)} · líder: ${esc(av.lider)}` : `<span class="cc-sem">${esc(av.aviso)}</span>`}</td>
        <td><select data-exp-k="decisao" aria-label="Decisão">${['sem decisão', 'repetir', 'corrigir', 'escalar', 'parar'].map((d) => `<option ${x.decisao === d ? 'selected' : ''} ${d === 'escalar' && !av.suficiente ? 'disabled' : ''}>${d}</option>`).join('')}</select></td><td><button class="btn sm danger" data-cc-acao="apagar-exp">Apagar</button></td></tr>`; }).join('')}</tbody></table></div>` : `<div style="margin-top:12px">${vazio('Nenhum experimento registrado.')}</div>`);
  }

  /* ---------- Métricas ---------- */
  function renderMetricas(el) {
    const linhas = ST.campanhas.map((c) => {
      const L = todosLeads().filter((l) => l.campanhaId === c.id); const fn = C.funil(L);
      const inv = ST.gastos.filter((g) => g.campanhaId === c.id).reduce((a, g) => a + (Number(g.valor) || 0), 0);
      const m = C.metricasPagas({ investimento: inv, leads: L.length, qualificados: fn.respostasPessoa, contratos: fn.contratos, recebido: fn.recebido });
      const cel = (x, f = brl) => (x.valor != null ? f(x.valor) : `<span class="cc-sem" title="${esc(x.falta)}">sem dados</span>`);
      return `<tr><td>${esc(c.nome)}</td><td>${inv ? brl(inv) : '<span class="cc-sem">sem gasto</span>'}</td><td>${num(L.length)}</td><td>${cel(m.cpl)}</td><td>${cel(m.cpql)}</td><td>${cel(m.cac)}</td><td>${cel(m.roas, (v) => v.toLocaleString('pt-BR') + 'x')}</td></tr>`;
    });
    el.innerHTML = `<div class="ws-box"><h3>Métricas de mídia</h3><p class="muted">CPM, CTR, CPC, alcance e custo por visita: <span class="cc-sem">sem fonte</span> — Meta Ads não conectado e a landing não tem pixel nem UTM.</p></div>
      <form class="ws-box cc-form" id="ccGastoForm" style="margin-top:12px"><h3>Gasto informado à mão</h3><p class="muted small">Só o que o dono pagou de fato, com a data. Fica neste navegador (e na nuvem, se a sincronização estiver ligada), nunca no repositório.</p>
      <div class="row"><label class="f"><span>Data</span><input type="date" name="data" required></label><label class="f"><span>Campanha</span><select name="campanhaId" required>${ST.campanhas.map((c) => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')}</select></label><label class="f"><span>Valor (R$)</span><input type="number" min="0.01" step="0.01" name="valor" required></label><label class="f"><span>Nota</span><input name="nota" maxlength="120"></label></div>
      <div class="row actions"><button class="btn primary" type="submit" ${ST.campanhas.length ? '' : 'disabled'}>Registrar gasto</button>${ST.campanhas.length ? '' : '<span class="muted small">Crie uma campanha primeiro.</span>'}</div></form>
      ${ST.gastos.length ? `<div class="mt-tab" style="margin-top:12px"><table><thead><tr><th>Data</th><th>Campanha</th><th>Valor</th><th>Nota</th><th></th></tr></thead><tbody>${ST.gastos.map((g) => `<tr data-gasto="${esc(g.id)}"><td>${esc(dia(g.data))}</td><td>${esc(campDe(g.campanhaId)?.nome || '(apagada)')}</td><td>${brl(g.valor)}</td><td>${esc(g.nota || '')}</td><td><button class="btn sm danger" data-cc-acao="apagar-gasto">Apagar</button></td></tr>`).join('')}</tbody></table></div>` : ''}
      <h3 class="mt-h">Por campanha (leads com a campanha marcada em Leads e funil)</h3>
      ${linhas.length ? `<div class="mt-tab"><table><thead><tr><th>Campanha</th><th>Investimento</th><th>Leads</th><th>CPL</th><th>CPQL</th><th>CAC</th><th>ROAS</th></tr></thead><tbody>${linhas.join('')}</tbody></table></div>` : vazio('Nenhuma campanha.')}`;
  }

  /* ---------- 8. Autopilot e limites ---------- */
  function renderAutopilot(el) {
    const ap = ST.autopilot, pode = C.autopilotPodeLigar(ap, ST.contas);
    el.innerHTML = `<div class="ws-box cc-ap"><header class="cc-eh"><h3>Autopilot</h3><span class="cc-st cc-st-off">${ap.ligado ? 'LIGADO' : 'DESLIGADO'}</span></header>
      <p class="muted">Não pode ligar sem conta de anúncios conectada. Mesmo ligado, aumento de orçamento, conta nova, país novo, preço, escopo ou gasto fora do teto pedem aprovação do dono.</p>
      <div class="ws-aviso">Para ligar falta: ${esc(pode.falta.join(', '))}.</div>
      <button class="btn" disabled title="${esc(pode.falta.join(', '))}">Ligar autopilot</button></div>
      <form class="ws-box cc-form" id="ccApForm" style="margin-top:12px"><h3>Limites autorizados</h3><div class="row">
      <label class="f"><span>Conta de anúncios</span><input name="conta" value="${esc(ap.conta)}" placeholder="act_123456789"></label>
      <label class="f"><span>Serviço</span><select name="servico"><option value="">—</option>${ofertasHoje().map((o) => `<option value="${o.id}" ${ap.servico === o.id ? 'selected' : ''}>${esc(o.nome)}</option>`).join('')}</select></label>
      <label class="f"><span>Mercado</span><select name="mercado"><option value="BR">Brasil</option></select></label>
      <label class="f"><span>Objetivo</span><select name="objetivo"><option value="">—</option>${OBJETIVOS.map((x) => `<option ${ap.objetivo === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>
      <div class="row"><label class="f"><span>Teto diário (R$)</span><input type="number" min="0" step="1" name="tetoDia" value="${esc(ap.tetoDia)}"></label><label class="f"><span>Teto mensal (R$)</span><input type="number" min="0" step="1" name="tetoMes" value="${esc(ap.tetoMes)}"></label></div>
      <label class="f"><span>Critérios de pausa</span><textarea name="criteriosPausa" rows="2" placeholder="Ex.: pausar se CPL passar de R$ X em 3 dias, se o pixel parar ou se o atendimento não responder em 1 h">${esc(ap.criteriosPausa)}</textarea></label>
      <label class="f"><span>Motivo da mudança *</span><input name="motivo" required maxlength="200"></label>
      <div class="row actions"><button class="btn primary" type="submit">Salvar limites</button></div></form>
      <div class="ws-box" style="margin-top:12px"><h3>Parada geral (kill switch)</h3>
      <p class="muted">${ap.killSwitch ? 'LIGADA: nenhuma campanha pode ser registrada como publicada.' : 'Desligada.'} Ao ligar, toda campanha publicada passa a pausada aqui. Pause também no Gerenciador de Anúncios: não há integração. Não mexe no robô do WhatsApp.</p>
      <div class="row"><label class="f"><span>Motivo *</span><input id="ccKillMotivo" maxlength="200"></label></div>
      <div class="row actions"><button class="btn ${ap.killSwitch ? '' : 'danger'}" data-cc-acao="kill">${ap.killSwitch ? 'Desligar parada geral' : 'Ligar parada geral'}</button></div></div>
      <h3 class="mt-h">Mudanças nos limites</h3>${tabelaHist(ST.historico.filter((h) => h.area === 'autopilot'))}`;
  }

  /* ---------- Contas e integrações ---------- */
  function renderContas(el) {
    const sync = window.Sync?.status?.();
    const comChave = R.motor?.provedores ? R.motor.provedores.filter((p) => p.temChave && p.ligado).length : null;
    const linha = (n, st, cls, det) => `<tr><td><b>${n}</b></td><td><span class="mt-st ${cls}">${st}</span></td><td class="small">${det}</td></tr>`;
    el.innerHTML = `<div class="mt-tab"><table><thead><tr><th>Integração</th><th>Situação</th><th>Detalhe</th></tr></thead><tbody>
      ${linha('Meta Ads (Facebook e Instagram)', 'NÃO CONECTADO', 'off', 'Falta: ID da conta de anúncios (act_…); token de usuário de sistema do Business com <code>ads_read</code> (ler) e <code>ads_management</code> (criar/pausar), guardado só no <code>bot/.env</code> como <code>META_ADS_ACCESS_TOKEN</code>, nunca aqui; Pixel ou conjunto de dados; Página ligada; forma de pagamento. Não há código de integração ainda.')}
      ${linha('Google Ads', 'NÃO PLANEJADO AINDA', 'off', 'Avaliar depois do Meta.')}
      ${linha('TikTok Ads', 'NÃO PLANEJADO AINDA', 'off', 'Avaliar depois do Meta.')}
      ${linha('Pixel, UTM e formulário na landing', 'AUSENTE', 'off', 'A landing <code>nexo/index.html</code> não tem pixel, leitura de UTM, formulário nem banner de consentimento. As UTMs geradas aqui servem para os links que o dono colar.')}
      ${linha('Robô local (leitura)', R.leads ? 'CONECTADO' : 'FORA DO AR', R.leads ? 'ok' : 'off', esc(ROBO()) + (R.status ? ` · WhatsApp ${R.status.conectado ? 'conectado' : 'desconectado'}${R.status.pausado ? ' · pausado' : ''}` : ''))}
      ${linha('Motor de IA', comChave == null ? 'DESCONHECIDO' : comChave ? 'CONECTADO' : 'SEM CHAVE', comChave ? 'ok' : 'off', comChave == null ? 'Robô fora do ar.' : `${comChave} provedor(es) com chave · <a href="#/motor">Motor de IA</a>`)}
      ${linha('Nuvem (Supabase)', sync?.ligado ? (sync.erro ? 'ERRO' : 'CONECTADO') : 'DESLIGADO', sync?.ligado && !sync.erro ? 'ok' : 'off', sync?.ligado ? (sync.erro ? esc(sync.erro) : 'última sincronização ' + esc(dt(sync.ultimo))) : 'Ligue em Configurações para ver as campanhas no celular.')}
      </tbody></table></div>
      <form class="ws-box cc-form" id="ccContaForm" style="margin-top:12px"><h3>Anotar IDs públicos (não conecta nada)</h3><p class="muted small">Só identificadores, nunca token ou senha. A situação continua NÃO CONECTADO até existir a integração no robô.</p>
      <div class="row"><label class="f"><span>ID da conta de anúncios</span><input name="metaConta" value="${esc(ST.contas.metaConta)}" placeholder="act_123456789" pattern="act_\\d+"></label><label class="f"><span>ID do Pixel</span><input name="pixel" value="${esc(ST.contas.pixel)}" inputmode="numeric" pattern="\\d*"></label></div>
      <div class="row actions"><button class="btn primary" type="submit">Salvar IDs</button></div></form>`;
  }

  /* ---------- Histórico ---------- */
  function tabelaHist(L) {
    const v = (x) => (x == null ? '—' : typeof x === 'object' ? JSON.stringify(x) : String(x));
    return L.length ? `<div class="mt-tab"><table><thead><tr><th>Quando</th><th>Quem</th><th>Área</th><th>Campo</th><th>Antes</th><th>Depois</th><th>Motivo</th></tr></thead><tbody>${[...L].reverse().slice(0, 300).map((h) => `<tr><td class="small">${esc(dt(h.em))}</td><td>${esc(h.quem)}</td><td>${esc(h.area)}</td><td>${esc(h.campo)}</td><td class="small">${esc(v(h.antes).slice(0, 120))}</td><td class="small">${esc(v(h.depois).slice(0, 120))}</td><td class="small">${esc(h.motivo)}</td></tr>`).join('')}</tbody></table></div>` : vazio('Nenhuma mudança registrada.');
  }
  function renderHistorico(el) {
    const areas = [...new Set(ST.historico.map((h) => h.area))];
    el.innerHTML = `<div class="ws-bar"><select data-cc-harea aria-label="Área"><option value="">Todas as áreas</option>${areas.map((a) => `<option ${UI.histArea === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select><button class="btn" data-cc-acao="exportar" ${ST.historico.length ? '' : 'disabled'}>Baixar JSON das campanhas</button></div>` + tabelaHist(ST.historico.filter((h) => !UI.histArea || h.area === UI.histArea));
  }

  /* ---------- navegação ---------- */
  const PANES = { painel: renderPainel, servicos: renderServicos, criar: renderCriar, campanhas: renderCampanhas, criativos: renderCriativos, calendario: renderCalendario, leads: renderLeads, experimentos: renderExperimentos, metricas: renderMetricas, autopilot: renderAutopilot, contas: renderContas, historico: renderHistorico };
  function montar() {
    const nav = $('#ccNav'); if (!nav || nav.childElementCount) return;
    nav.innerHTML = ABAS.map(([id, n]) => `<button type="button" data-cc="${id}">${esc(n)}</button>`).join('');
    $('#ccPanes').innerHTML = ABAS.map(([id]) => `<div class="ws-pane" data-pane="${id}"></div>`).join('');
  }
  function pintar() {
    if (!$('#view-campanhas') || $('#view-campanhas').hidden) return;
    montar(); topo();
    $$('#ccNav button').forEach((b) => { b.classList.toggle('on', b.dataset.cc === aba); b.setAttribute('aria-current', b.dataset.cc === aba ? 'page' : 'false'); });
    $$('#ccPanes .ws-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === aba));
    const el = $(`#ccPanes .ws-pane[data-pane="${aba}"]`); if (el) PANES[aba](el);
  }
  function ir(a) { if (PANES[a]) { aba = a; pintar(); } }
  function render() { ST = carregarST(); montar(); pintar(); if (!R.carregando && (!R.em || Date.now() - new Date(R.em) > 60e3)) carregar(); }

  /* ---------- eventos ---------- */
  const raiz = () => $('#view-campanhas');
  document.addEventListener('click', async (e) => {
    const r = raiz(); if (!r || !r.contains(e.target)) return;
    const nav = e.target.closest('[data-cc]'); if (nav) return ir(nav.dataset.cc);
    const irA = e.target.closest('[data-cc-ir]'); if (irA) { e.preventDefault(); return ir(irA.dataset.ccIr); }
    const fase = e.target.closest('[data-cc-fase]'); if (fase) { UI.faseFiltro = UI.faseFiltro === fase.dataset.ccFase ? '' : fase.dataset.ccFase; return pintar(); }
    const b = e.target.closest('[data-cc-acao]'); if (!b || b.disabled) return;
    const ac = b.dataset.ccAcao;
    if (ac === 'recarregar') return carregar();
    if (ac === 'salvar-val') { salvarValidacao(b.closest('[data-oferta]')); return; }
    if (ac === 'ir-criar') { UI.criar = { ...UI.criar, servico: b.closest('[data-oferta]').dataset.oferta, destino: undefined }; return ir('criar'); }
    if (ac === 'abrir-camp') { UI.campAberta = UI.campAberta === b.dataset.id ? null : b.dataset.id; return pintar(); }
    if (ac === 'estado') return mudarEstado(b.dataset.para);
    if (ac === 'apagar-camp') { const c = campDe(UI.campAberta); if (c && confirm(`Apagar a campanha "${c.nome}" e as peças ligadas a ela? Isso não tem volta.`)) { ST.campanhas = ST.campanhas.filter((x) => x.id !== c.id); ST.criativos = ST.criativos.filter((p) => p.campanhaId !== c.id); hist('campanha', 'apagada', c.nome, null, 'apagada pelo dono'); salvar(); UI.campAberta = null; pintar(); } return; }
    if (ac === 'nova-peca') { const p = { id: uid('pc_'), ...C.normalizarPeca({ titulo: 'Peça nova', origem: 'manual', canal: 'organico_facebook' }), campanhaId: UI.pecaCamp || '' }; ST.criativos.push(p); hist('criativo', 'criada', null, p.titulo, 'manual'); salvar(); UI.pecaAberta = p.id; return pintar(); }
    if (ac === 'abrir-peca') { UI.pecaAberta = UI.pecaAberta === b.dataset.id ? null : b.dataset.id; return pintar(); }
    if (ac === 'apagar-peca') { const p = ST.criativos.find((x) => x.id === UI.pecaAberta); if (p && confirm(`Apagar a peça "${p.titulo}"?`)) { ST.criativos = ST.criativos.filter((x) => x.id !== p.id); hist('criativo', 'apagada', p.titulo, null, 'apagada pelo dono'); salvar(); UI.pecaAberta = null; pintar(); } return; }
    if (ac === 'apagar-cal') { const id = b.closest('[data-cal]').dataset.cal; ST.calendario = ST.calendario.filter((x) => x.id !== id); salvar(); return pintar(); }
    if (ac === 'abrir-lead') { UI.leadAberto = UI.leadAberto === b.dataset.id ? null : b.dataset.id; return pintar(); }
    if (ac === 'ficha') return openDrawer(b.dataset.id);
    if (ac === 'apagar-exp') { const id = b.closest('[data-exp]').dataset.exp; ST.experimentos = ST.experimentos.filter((x) => x.id !== id); salvar(); return pintar(); }
    if (ac === 'apagar-gasto') { const id = b.closest('[data-gasto]').dataset.gasto, g = ST.gastos.find((x) => x.id === id); ST.gastos = ST.gastos.filter((x) => x.id !== id); hist('gasto', campDe(g?.campanhaId)?.nome || 'gasto', g?.valor, null, 'gasto apagado'); salvar(); return pintar(); }
    if (ac === 'kill') {
      const motivo = $('#ccKillMotivo').value.trim(); if (!motivo) { aviso('Escreva o motivo'); $('#ccKillMotivo').focus(); return; }
      const novo = !ST.autopilot.killSwitch; hist('autopilot', 'parada geral', ST.autopilot.killSwitch, novo, motivo); ST.autopilot.killSwitch = novo;
      if (novo) { ST.autopilot.ligado = false; for (const c of ST.campanhas) if (c.estado === 'PUBLICADA') { hist('campanha', c.nome, 'PUBLICADA', 'PAUSADA', 'parada geral: ' + motivo); c.estado = 'PAUSADA'; } }
      salvar(); aviso(novo ? 'Parada geral ligada' : 'Parada geral desligada'); return pintar();
    }
    if (ac === 'exportar') { const blob = new Blob([JSON.stringify(ST, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'campanhas-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  });
  document.addEventListener('change', async (e) => {
    const r = raiz(); if (!r || !r.contains(e.target)) return; const t = e.target;
    if (t.dataset.f) { F[t.dataset.f] = t.dataset.f === 'dias' ? Number(t.value) : t.value; return pintar(); }
    if (t.matches('#ccCriarForm [name="servico"]')) { UI.criar = { ...UI.criar, servico: t.value, destino: undefined }; return pintar(); }
    if (t.dataset.val) { const card = t.closest('[data-oferta]'); salvarValidacao(card, t.dataset.val); return; }
    if (t.matches('[data-cc-pecacamp]')) { UI.pecaCamp = t.value; return pintar(); }
    if (t.matches('[data-cc-harea]')) { UI.histArea = t.value; return pintar(); }
    if (t.matches('[data-cal-st],[data-cal-link]')) { const x = ST.calendario.find((y) => y.id === t.closest('[data-cal]').dataset.cal); if (!x) return; if (t.matches('[data-cal-st]')) x.status = t.value; else x.link = t.value.trim(); salvar(); return pintar(); }
    if (t.dataset.expK) { const x = ST.experimentos.find((y) => y.id === t.closest('[data-exp]').dataset.exp); if (!x) return; const k = t.dataset.expK; const antes = x[k]; x[k] = k === 'decisao' ? t.value : t.value === '' ? '' : Number(t.value); if (k === 'decisao') hist('experimento', x.nome, antes, x[k], 'decisão do dono'); salvar(); return pintar(); }
    if (t.id === 'ccImport' && t.files?.[0]) { const txt = await t.files[0].text(); const res = C.importarPecas(txt); if (!res.ok) { aviso('Importação: ' + res.erro); return; } for (const p of res.pecas) ST.criativos.push({ id: uid('pc_'), ...p, campanhaId: UI.pecaCamp || '' }); hist('criativo', 'importação', null, res.pecas.length + ' peças', 'importadas de ' + t.files[0].name); salvar(); aviso(res.pecas.length + ' peças importadas como rascunho'); t.value = ''; return pintar(); }
  });
  document.addEventListener('input', (e) => { if (e.target.matches?.('#view-campanhas [data-cc-busca]')) { UI.buscaLead = e.target.value; clearTimeout(UI._tb); UI._tb = setTimeout(() => { pintar(); const i = $('#view-campanhas [data-cc-busca]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); } });
  document.addEventListener('submit', (e) => {
    const f = e.target; if (!raiz()?.contains(f)) return; e.preventDefault();
    const fd = Object.fromEntries(new FormData(f));
    if (f.id === 'ccCriarForm') return criarCampanha(e.submitter?.dataset.modo === 'manual' ? 'manual' : 'ia', fd);
    if (f.id === 'ccCampForm') { const c = campDe(f.dataset.id); if (!c) return; for (const k of ['nome', 'estrategia', 'publico', 'cta']) { const v = String(fd[k] || '').trim(); if (v !== (c[k] || '')) { hist('campanha', c.nome + ' · ' + k, String(c[k] || '').slice(0, 80), v.slice(0, 80), fd.motivo || 'edição'); c[k] = v; } } salvar(); aviso('Campanha salva'); return pintar(); }
    if (f.id === 'ccPecaForm') { const p = ST.criativos.find((x) => x.id === f.dataset.id); if (!p) return; const antes = p.estado; for (const k of [...C.CAMPOS_PECA, 'titulo', 'formato', 'estado', 'campanhaId']) if (k in fd) p[k] = String(fd[k]).slice(0, 1000); hist('criativo', p.titulo, antes, p.estado, antes === p.estado ? 'edição' : 'mudança de estado'); salvar(); aviso('Peça salva'); return pintar(); }
    if (f.id === 'ccCalForm') { ST.calendario.push({ id: uid('cl_'), data: fd.data, canal: fd.canal, pecaId: fd.pecaId, tema: String(fd.tema).trim(), status: 'planejado', link: '' }); salvar(); return pintar(); }
    if (f.id === 'ccLeadForm') return salvarLead(f.dataset.id, fd);
    if (f.id === 'ccExpForm') { ST.experimentos.push({ id: uid('ex_'), nome: fd.nome.trim(), variavel: fd.variavel.trim(), metrica: fd.metrica.trim(), hipotese: fd.hipotese.trim(), inicio: fd.inicio, fim: fd.fim, amostraA: '', amostraB: '', resultadoA: '', resultadoB: '', decisao: 'sem decisão' }); hist('experimento', fd.nome, null, 'criado', fd.hipotese); salvar(); return pintar(); }
    if (f.id === 'ccGastoForm') { const g = { id: uid('gs_'), data: fd.data, campanhaId: fd.campanhaId, valor: Number(fd.valor), nota: String(fd.nota || '').trim() }; ST.gastos.push(g); hist('gasto', campDe(g.campanhaId)?.nome || 'gasto', null, g.valor, 'gasto informado à mão' + (g.nota ? ': ' + g.nota : '')); salvar(); aviso('Gasto registrado'); return pintar(); }
    if (f.id === 'ccApForm') { const ap = ST.autopilot, motivo = String(fd.motivo || '').trim(); let n = 0; for (const k of ['conta', 'servico', 'mercado', 'objetivo', 'tetoDia', 'tetoMes', 'criteriosPausa']) { const v = ['tetoDia', 'tetoMes'].includes(k) ? (fd[k] === '' ? '' : Number(fd[k])) : String(fd[k] ?? '').trim(); if (hist('autopilot', k, ap[k], v, motivo)) { ap[k] = v; n++; } } salvar(); aviso(n ? `${n} limite(s) salvo(s)` : 'Nada mudou'); return pintar(); }
    if (f.id === 'ccContaForm') { for (const k of ['metaConta', 'pixel']) { const v = String(fd[k] || '').trim(); if (hist('contas', k, ST.contas[k], v, 'ID anotado pelo dono')) ST.contas[k] = v; } salvar(); aviso('IDs salvos (continua não conectado)'); return pintar(); }
  });

  function salvarValidacao(card, mudou) {
    if (!card) return; const id = card.dataset.oferta, v = valDe(id); v.notas ||= {};
    for (const cb of $$('[data-val]', card)) { const k = cb.dataset.val; if (hist('oferta', `${id} · ${k} validado`, !!v[k], cb.checked, 'marcado pelo dono')) v[k] = cb.checked; }
    for (const i of $$('[data-nota]', card)) { const k = i.dataset.nota, val = i.value.trim(); if (hist('oferta', `${id} · ${k}`, v.notas[k] || '', val, 'detalhe da oferta')) v.notas[k] = val; }
    v.validadoEm = new Date().toISOString(); salvar(); if (!mudou) aviso('Validação salva'); pintar();
  }
  function mudarEstado(para) {
    const c = campDe(UI.campAberta); if (!c) return; const f = $('#ccCampForm');
    const motivo = f?.motivo?.value.trim() || '';
    const publicacao = para === 'PUBLICADA' ? { data: f?.pubData?.value, link: (f?.pubLink?.value || '').trim() } : null;
    const o = ofertaDe(c.servico);
    const r = C.transicao(c.estado, para, { aprovavel: C.validarOferta(valDe(c.servico), o).podeAprovar, killSwitch: ST.autopilot.killSwitch, publicacao });
    if (!r.ok) { aviso(r.motivo); return; }
    hist('campanha', c.nome, c.estado, para, motivo || (para === 'APROVADA' ? 'aprovada pelo dono' : para === 'PUBLICADA' ? 'publicação manual registrada' : 'mudança de estado'));
    c.estado = para; if (publicacao) c.publicacao = publicacao; if (para === 'APROVADA') c.aprovadaEm = new Date().toISOString();
    salvar(); aviso('Estado: ' + C.ESTADO_NOME[para]); pintar();
  }
  function salvarLead(id, fd) {
    const l = CRM()[id]; if (!l) return;
    const novo = { origem: fd.origem || '', canalOrigem: fd.canalOrigem || '', campanhaId: fd.campanhaId || '', pecaId: fd.pecaId || '', pessoaRespondeu: fd.pessoaRespondeu === 'sim' ? true : fd.pessoaRespondeu === 'nao' ? false : null, proximaAcao: String(fd.proximaAcao || '').trim(), proximaAcaoEm: fd.proximaAcaoEm || '', propostaValor: fd.propostaValor === '' ? null : Number(fd.propostaValor), propostaEm: fd.propostaEm || '', motivoPerda: fd.motivoPerda || '', kickoffEm: fd.kickoffEm || '', entregueEm: fd.entregueEm || '', posVendaEm: fd.posVendaEm || '' };
    let n = 0;
    for (const [k, v] of Object.entries(novo)) {
      const antes = l[k] ?? (typeof v === 'string' ? '' : null);
      if (JSON.stringify(antes) === JSON.stringify(v)) continue;
      hist('lead', `${id} · ${k}`, ['proximaAcao'].includes(k) ? '(texto)' : antes, ['proximaAcao'].includes(k) ? '(texto)' : v, 'edição em Leads e funil'); // histórico guarda o id, não o nome do lead
      if (v === '' || v == null) delete l[k]; else l[k] = v; n++;
    }
    if (typeof saveCRM === 'function') saveCRM(); else window.LV?.saveCRM(CRM());
    salvar(); aviso(n ? 'Lead salvo no CRM' : 'Nada mudou'); pintar();
  }

  window.addEventListener('lv:sync', () => { ST = carregarST(); pintar(); });
  window.Campanhas = { render, ir, _logica: C };
})();
