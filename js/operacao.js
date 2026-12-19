'use strict';
/* LeadSite V2 — as 4 áreas: Início, Oportunidades (1º áudio), Tela do lead e Clientes (+ painel discreto em Configurações).
   Caminho do dono: BUSCAR EMPRESAS → ESCOLHER LEADS → CRIAR CAMPANHA → ENVIAR ÁUDIO (manual, do celular) → ACOMPANHAR CLIENTES.
   Regras: abrir/copiar/enviar para o próprio WhatsApp NÃO é contato; só "SIM, ENVIEI" registra (mesma função do Atendimento,
   que entrega o lead ao robô do script). Nada é apagado: status é derivado (js/status.js), histórico global em js/historico.js.
   Usa do app.js (carregado depois, lido só em tempo de execução): S, $, $$, toast, saveCRM, addToCRM, roboBase. */
(function () {
  const H = window.Historico, St = window.Status, D = window.Distribuicao;
  const A = () => window.AtLogica, AT = () => window.Atendimento;
  const q = (s, r = document) => r.querySelector(s), qq = (s, r = document) => [...r.querySelectorAll(s)];
  const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const aviso = (t) => (typeof toast === 'function' ? toast(t) : alert(t));
  const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const crm = () => (typeof S !== 'undefined' && S.crm) || {};
  const salvar = () => { if (typeof saveCRM === 'function') saveCRM(); else window.LV?.saveCRM(crm()); sujo++; };
  const agoraISO = () => new Date().toISOString();
  const hoje = () => D.diaSP();
  const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');
  const quando = (iso) => { if (!iso) return ''; const d = D.diaSP(new Date(iso)); return d === hoje() ? 'hoje ' + hora(iso) : new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + hora(iso); };
  const K_CAMP = 'lv2_campanhas_v2', K_WA = 'lv2_wa', K_HIST = 'lv2_hist_robo', K_FILA = 'lv2_audio_fila';
  const ROBO = () => (typeof roboBase === 'function' ? roboBase('br') : 'http://localhost:3210');

  /* ---------- dados do robô (histórico global, fila do 1º áudio, contagem por chip) ---------- */
  const OP = { hist: ler(K_HIST, null), fila: ler(K_FILA, null), cont: null, lendo: false, erro: null, lidoEm: 0 };
  async function get(url, ms = 9000) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), ms);
    try { const r = await fetch(url, { cache: 'no-store', signal: ac.signal }); if (!r.ok) throw new Error('erro ' + r.status); return await r.json(); } finally { clearTimeout(tm); }
  }
  const LEVE = ['avaliacoes', 'conversa', 'fotos', 'horarios', 'sx', 'resumo', 'kitIds'];
  const leve = (l) => { const c = { ...l }; for (const k of LEVE) delete c[k]; if (c.status != null) { c.statusFila = c.status; delete c.status; } return c; }; // 'status' da fila do minerador não é o status do app
  async function lerRobo(forcar) {
    if (OP.lendo || (!forcar && Date.now() - OP.lidoEm < 60e3)) return;
    OP.lendo = true; pintar(true);
    const base = ROBO();
    const [h, f, c] = await Promise.allSettled([get(base + '/historico'), get(base + '/audio/fila'), get(base + '/operador/contagem?dia=' + hoje())]);
    if (h.status === 'fulfilled' && Array.isArray(h.value?.itens)) { OP.hist = h.value; gravar(K_HIST, OP.hist); }
    if (f.status === 'fulfilled' && Array.isArray(f.value?.leads)) { OP.fila = { em: agoraISO(), existe: f.value.existe, total: f.value.total, removidos: f.value.removidos, leads: f.value.leads.map(leve) }; gravar(K_FILA, OP.fila); }
    if (c.status === 'fulfilled' && c.value?.dia) OP.cont = c.value;
    OP.erro = h.status === 'rejected' ? `Robô desligado ou fora do ar (${base}). O histórico mostrado é o da última leitura.` : null;
    OP.lendo = false; OP.lidoEm = Date.now(); sujo++;
    if (!OP.erro) AT()?.drenarFila?.(); // leads que ficaram aguardando o robô
    /* lista de hoje montada antes de a fila do áudio chegar: monta de novo com ela (quem já recebeu áudio não volta) */
    const p = campST().plano; if (p && p.dia === hoje() && !p.filaEm && OP.fila?.leads?.length) planoNovo();
    pintar(true); window.dispatchEvent(new Event('lv:historico'));
  }
  /* índice do histórico (recalcula quando o CRM ou a leitura do robô mudam) */
  let sujo = 0, cache = { k: '', idx: null };
  function idx() {
    const k = `${sujo}|${Object.keys(crm()).length}|${OP.hist?.em || ''}`;
    if (cache.k !== k || !cache.idx) cache = { k, idx: H.indexar({ crm: crm(), robo: OP.hist }) };
    return cache.idx;
  }
  const opH = () => ({ roboLidoEm: OP.hist?.em || null });
  const situacao = (l) => H.situacao(l, idx(), opH());
  const tocado = (l) => { try { return H.tocado(l, idx(), opH()); } catch { return false; } };
  const histFresco = () => OP.hist?.em && Date.now() - Date.parse(OP.hist.em) < H.VELHO_MS;

  /* ---------- WhatsApp 1 e 2 ---------- */
  const waCfg = () => D.config(ler(K_WA, null));
  const nomeChip = (k) => waCfg()[k]?.nome || 'WhatsApp ' + k;

  /* ---------- lead: textos e números ---------- */
  function cidadeUF(l) {
    const m = /,\s*([^,]+?)\s*-\s*([A-Z]{2})(?:,|$)/.exec(String(l?.endereco || ''));
    if (m) return `${m[1]} - ${m[2]}`;
    return [l?.cidade, l?.uf].filter(Boolean).join(' - ') || '—';
  }
  function fmtTel(l) {
    const n = A().numeroWa(l).num; if (!n) return l?.telefone || '—';
    const d = n.slice(2); return n.startsWith('55') && d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : '+' + n;
  }
  const operador = () => String(AT()?.cfg?.().operador || '').trim();
  function roteiro(l) {
    const r = l?.cc?.roteiro;
    const t = r && r.script === A().SCRIPT_VERSAO && r.texto ? r.texto : A().roteiroScript(l, { operador: operador() });
    return operador() ? t.replace(/\[seu nome\]/gi, operador()) : t;
  }
  /* temperatura e motivo curto: os da fila do minerador quando existem; senão sinais reais (AtLogica.temperaturaLead) */
  const temp = (l) => (l ? A().temperaturaLead(l).temperatura : '');
  const motivoCurto = (l) => (l ? A().temperaturaLead(l).motivo : '');
  /* ticket alto: o campo do arquivo vale mesmo para quem entrou no CRM sem ele */
  const alto = (l) => !!l && A().ticketAlto(l.ticket ? l : { ...l, ticket: (OP.fila?.leads || []).find((x) => x.id === l.id)?.ticket });
  const TEMP = { quente: 'Quente', morno: 'Morno', frio: 'Frio' };
  const enviado = (l) => l?.primeiroAudioEm || l?.cc?.audioEnviadoEm || null;
  function textoOperador(l, chip) {
    return ['NOVO LEAD — NEXO DIGITAL', `Empresa: ${l.nome || '—'}`, `Cidade: ${cidadeUF(l)}`, `Telefone: ${fmtTel(l)}`, `Canal: ${nomeChip(chip)}`,
      `LINK PARA ABORDAGEM: ${A().linkWa(l) || '—'}`, '', 'ROTEIRO DO ÁUDIO:', roteiro(l)].join('\n');
  }
  function evento(l, tipo, extra = {}) { l.eventos = [...(Array.isArray(l.eventos) ? l.eventos : []), { tipo, em: agoraISO(), ...extra }].slice(-200); }
  function copiarTexto(t) {
    let ok = false; const x = document.createElement('textarea'); x.value = t; x.setAttribute('readonly', ''); x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select();
    try { ok = document.execCommand('copy'); } catch { /* segue */ } x.remove();
    if (!ok) navigator.clipboard?.writeText(t).catch(() => {});
  }

  /* ---------- campanha do dia (rodadas) ---------- */
  const campST = () => { const v = ler(K_CAMP, null); return v && typeof v === 'object' ? { v: 1, campanhas: [], ...v } : { v: 1, campanhas: [], plano: null }; };
  const ORD_T = { quente: 0, morno: 1, frio: 2 };
  function candidatos() {
    const C = crm(), livre = (l) => !['ja_abordado', 'cliente', 'nao_contatar', 'reservado'].includes(situacao(l).tipo);
    const okBR = (l) => l && l.id && A().ehBrasil(l) && A().podeContatar(l) && !enviado(l) && St.statusDe(l) === 'novo' && livre(l);
    const pend = Object.values(C).filter((l) => okBR(l) && l.cc?.roteiro?.texto).sort((a, b) => A().nota(b).nota - A().nota(a).nota);
    const fila = (OP.fila?.leads || []).map((f) => C[f.id] || f).filter(okBR)
      .sort((a, b) => (ORD_T[temp(a)] ?? 3) - (ORD_T[temp(b)] ?? 3) || (Number(b.reviews) || 0) - (Number(a.reviews) || 0));
    const escolhidos = Object.values(C).filter((l) => l.oportunidadeEm && okBR(l)).sort((a, b) => String(a.oportunidadeEm).localeCompare(String(b.oportunidadeEm))); // "Adicionar às Oportunidades"
    const busca = ((typeof S !== 'undefined' && S.results) || []).filter((r) => r && r.id && !C[r.id] && !String(r.id).startsWith('demo_')).map((r) => ({ ...r, mercado: r.mercado || 'br' }));
    const pool = [...Object.values(C), ...busca].filter(okBR), porId = new Map(pool.map((l) => [l.id, l]));
    const cards = A().oportunidadesNovas(pool).map((c) => porId.get(c.id)).filter(Boolean);
    return { pend, escolhidos, fila, cards };
  }
  function trazer(l, fonte) {
    if (crm()[l.id]) return crm()[l.id];
    const { origem, status, noRobo, _soRobo, _busca, ...rest } = l;
    if (typeof addToCRM !== 'function') return null;
    const n = addToCRM({ ...rest, mercado: 'br', fonte: fonte || rest.fonte }, 'base', true);
    return n;
  }
  /* WhatsApp 1/2: quem já tem chip fica nele; o resto pela menor ocupação, até o limite do dia */
  function darChips(ids) {
    const cfgW = waCfg(), jaTem = {}; for (const id of ids) { const ch = crm()[id]?.canal; if (ch && ch.dia === hoje()) jaTem[id] = ch.chip; }
    const dist = D.distribuir(ids, { contagem: OP.cont && OP.cont.dia === hoje() ? OP.cont : {}, limite: { 1: cfgW[1].limite, 2: cfgW[2].limite }, jaTem });
    for (const { id, chip } of dist.itens) { const l = crm()[id]; if (!l || !chip || jaTem[id]) continue; l.canal = { chip, dia: hoje(), atribuidoEm: agoraISO() }; atribuirRobo(id, chip); }
  }
  function planoNovo() {
    const c = { ...(A().configInicial()), ...(AT()?.cfg?.() || {}) }, { pend, escolhidos, fila, cards } = candidatos();
    const origem = new Map([...cards.map((l) => [l.id, 'oportunidade']), ...fila.map((l) => [l.id, 'fila']), ...escolhidos.map((l) => [l.id, 'escolhido']), ...pend.map((l) => [l.id, 'roteiro'])]);
    const p = A().montarRodadas(pend, [...escolhidos, ...fila, ...cards], { horarios: c.rodadas, porRodada: c.porRodada, dia: hoje() });
    const todos = [...pend, ...escolhidos, ...fila, ...cards], porId = new Map(todos.map((l) => [l.id, l]));
    const dentro = new Set(p.rodadas.flatMap((r) => r.itens.map((i) => i.id)));
    const ids = [...dentro];
    for (const id of ids) trazer(porId.get(id), origem.get(id) === 'fila' ? 'fila_audio' : '');
    darChips(ids);
    salvar();
    const plano = { id: 'c' + hoje().replace(/-/g, ''), dia: hoje(), criadoEm: agoraISO(), filaEm: OP.fila?.leads?.length ? OP.fila.em : null, rodadas: p.rodadas.map((r) => ({ hora: r.hora, itens: r.itens.map((i) => ({ id: i.id, nome: i.nome, origem: origem.get(i.id) || i.origem })) })),
      proximos: todos.filter((l) => !dentro.has(l.id)).slice(0, 60).map((l) => ({ id: l.id, nome: l.nome, origem: origem.get(l.id) })) };
    const st = campST(); st.plano = plano; gravar(K_CAMP, st); return plano;
  }
  async function atribuirRobo(id, chip) {
    try { await fetch(ROBO() + '/operador/atribuir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, chip, dia: hoje() }) }); } catch { /* robô fora: a contagem local segue no lead */ }
  }
  function planoDeHoje() {
    let p = campST().plano;
    if (!p || p.dia !== hoje() || !p.rodadas?.length) p = planoNovo();
    return p;
  }
  /* item do plano → lead (CRM; se não estiver, a fila do robô) */
  const leadDe = (id) => crm()[id] || (OP.fila?.leads || []).find((l) => l.id === id) || null;
  function pendentesDoPlano(p = planoDeHoje()) { return p.rodadas.flatMap((r) => r.itens).map((i) => leadDe(i.id)).filter((l) => l && !enviado(l) && St.statusDe(l) === 'novo'); }

  /* escolhidos em Buscar leads: entram na lista de hoje mesmo fora das rodadas já montadas */
  function escolhidosFora(p) {
    const dentro = new Set(p.rodadas.flatMap((r) => r.itens.map((i) => i.id)));
    return Object.values(crm()).filter((l) => l.oportunidadeEm && !dentro.has(l.id) && !enviado(l) && St.statusDe(l) === 'novo' && A().podeContatar(l) && !tocado(l)).sort((a, b) => String(a.oportunidadeEm).localeCompare(String(b.oportunidadeEm)));
  }
  const naLista = (id) => { const p = campST().plano; return !!(crm()[id]?.oportunidadeEm || (p?.dia === hoje() && p.rodadas.some((r) => r.itens.some((i) => i.id === id)))); };
  /* situação do 1º contato para a busca (o mesmo bloqueio global das Oportunidades) */
  function rotulo(l) {
    const c = crm()[l.id] || l, r = H.rotulo(situacao(c));
    return ['nova', 'nao_confirmada'].includes(r) && St.statusDe(c) === 'novo' && naLista(l.id) ? 'oportunidade' : r;
  }
  /* só entra quem está como "nova" agora; quem mudou de situação nesse meio-tempo fica fora */
  function adicionar(ls, origem) {
    const ok = [];
    for (const l of ls) {
      if (String(l.id).startsWith('demo_') || rotulo(l) !== 'nova') continue;
      const n = trazer(l, ''); if (!n) continue;
      n.oportunidadeEm = agoraISO(); if (origem) n.campanhaOrigem ||= origem; evento(n, 'oportunidade', { origem: origem || '' }); ok.push(n.id);
    }
    if (ok.length) { darChips(ok); salvar(); }
    return ok.length;
  }

  /* ---------- telas ---------- */
  /* acabamento = o do Início: superfícies .vx-glass, título em degradê, botões .btn/.btn.primary, avatar .vx-av (css/operacao.css só posiciona) */
  const vazio = (t) => `<div class="op-vazio">${t}</div>`;
  const carregando = (t) => `<div class="op-vazio op-carrega" role="status"><i class="vx-spin" aria-hidden="true"></i><span>${t}</span></div>`;
  const cabeca = (titulo, texto) => `<header class="op-head"><h1>${titulo}</h1>${texto ? `<p>${texto}</p>` : ''}</header>`;
  const inicial = (n) => e((String(n || '').match(/[\p{L}\p{N}]/u) || ['•'])[0].toUpperCase());
  const etqTemp = (t) => (t ? `<span class="op-t op-t-${t}">${TEMP[t]}</span>` : '');
  const seloTicket = (l) => (alto(l) ? '<span class="op-tk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l3.5 5.5L12 20.5 2.5 9.5zM2.5 9.5h19"/></svg>Ticket alto</span>' : '');
  const seta = '<svg class="op-ir" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
  /* linha de lista (Oportunidades e Clientes): quem é · onde · motivo · situação */
  const linha = (l, { de = 'oportunidades', l2 = '', motivo = '', fim = '' } = {}) => `<a class="op-linha" href="#/lead/${encodeURIComponent(l.id)}" data-de="${de}"><span class="vx-av" aria-hidden="true">${inicial(l.nome)}</span>
      <span class="op-l1"><b>${e(l.nome)}</b><span class="op-l2">${l2}</span></span>${motivo ? `<span class="op-l3">${e(motivo)}</span>` : ''}<span class="op-lf">${fim}${seta}</span></a>`;
  const chipStatus = (l) => { const s = St.statusDe(l); return `<span class="op-st op-st-${s}">${e(St.nome(s))}</span>`; };
  function faixaRobo() {
    const h = OP.hist?.em ? `Histórico conferido ${e(quando(OP.hist.em))}` : 'Histórico do robô ainda não lido';
    const alerta = OP.erro ? `<span class="op-alerta">${e(OP.erro)}</span>` : !histFresco() && !OP.lendo ? '<span class="op-alerta">Histórico do robô não confirmado nas últimas 6 h: confira antes de enviar.</span>' : '';
    return `<div class="op-faixa" role="status"><span class="op-dot ${OP.erro ? 'off' : histFresco() ? 'ok' : 'w'}"></span><span>${OP.lendo ? 'Lendo o robô…' : h}</span>${alerta}<button class="vx-link" data-op="ler" ${OP.lendo ? 'disabled' : ''}>Verificar agora</button></div>`;
  }

  const selos = (l) => `<span class="op-selos">${etqTemp(temp(l))}${seloTicket(l)}</span>`;
  const linhaLead = (l) => linha(l, { l2: `${e(cidadeUF(l))}${l.categoria ? ' · ' + e(l.categoria) : ''}${l.canal?.chip ? ' · ' + e(nomeChip(l.canal.chip)) : ''}`, motivo: motivoCurto(l), fim: selos(l) });
  function renderCampanhas(el) {
    const p = planoDeHoje(), ls = Object.values(crm());
    const itens = p.rodadas.flatMap((r) => r.itens), total = itens.length;
    const feitosHoje = ls.filter((l) => enviado(l) && D.diaSP(new Date(enviado(l))) === hoje());
    const extras = escolhidosFora(p), pends = [...pendentesDoPlano(p), ...extras], falta = pends.length;
    const pct = total ? Math.round((feitosHoje.length / Math.max(total, feitosHoje.length)) * 100) : 0;
    const rod = p.rodadas.map((r) => {
      const linhas = r.itens.map((i) => { const l = leadDe(i.id); if (!l) return ''; const em = enviado(l);
        if (em || St.statusDe(l) !== 'novo') return `<li class="feito">${linha(l, { l2: em ? 'Áudio enviado ' + e(quando(em)) : e(cidadeUF(l)), fim: `<span class="op-selos">${chipStatus(l)}${seloTicket(l)}</span>` })}</li>`;
        return `<li>${linhaLead(l)}</li>`; }).join('');
      if (!linhas) return '';
      const pend = r.itens.filter((i) => { const l = leadDe(i.id); return l && !enviado(l) && St.statusDe(l) === 'novo'; }).length;
      return `<section class="op-rod"><h3><span>${e(r.hora)}</span><small>${pend ? `${pend} para enviar` : 'rodada concluída'}</small></h3><ol class="op-lista">${linhas}</ol></section>`;
    }).join('');
    const prox = (p.proximos || []).map((i) => leadDe(i.id) || null).filter((l) => l && !enviado(l) && !tocado(l) && !l.oportunidadeEm);
    const ja = ls.filter((l) => enviado(l)).sort((a, b) => String(enviado(b)).localeCompare(String(enviado(a))));
    const primeiraLeitura = OP.lendo && !OP.hist && !total;
    el.innerHTML = `<div class="op">${cabeca('Oportunidades', 'Um lead por vez: abra, grave o áudio no celular, envie e toque em <b>SIM, ENVIEI</b>.')}
      ${faixaRobo()}
      <section class="vx-glass op-hoje"><div class="op-hoje-n"><h2>Falta enviar o 1º áudio</h2><b>${falta}</b><p><em>${feitosHoje.length} enviados</em> hoje</p><span class="bar win" role="progressbar" aria-label="Enviados hoje" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></span></div>
        ${falta ? `<a class="btn primary op-cta" href="#/lead/${encodeURIComponent(pends[0].id)}" data-de="oportunidades"><span><b>Começar pelo próximo</b><small>${e(pends[0].nome)}</small></span>${seta}</a>` : ''}</section>
      <div class="op-cols"><section class="vx-glass op-bloco"><header><h2>Rodadas de hoje</h2><button class="vx-link" data-op="refazer">Atualizar a lista de hoje</button></header>
        ${primeiraLeitura ? carregando('Lendo a fila do áudio…') : total || extras.length ? rod : vazio('Nenhum lead novo para hoje. Toque em <b>Verificar agora</b> ou faça uma busca em <a href="#/buscar">Buscar leads</a>.')}
        ${extras.length ? `<section class="op-rod"><h3><span>Escolhidos por você</span><small>${extras.length} para enviar, vindos de Buscar leads</small></h3><ol class="op-lista">${extras.map((l) => `<li>${linhaLead(l)}</li>`).join('')}</ol></section>` : ''}
        ${prox.length ? `<details class="op-mais" data-aberto="prox" ${ABERTO.prox ? 'open' : ''}><summary>Próximos, fora das rodadas de hoje (${prox.length})</summary><ol class="op-lista">${prox.map((l) => `<li>${linhaLead(l)}</li>`).join('')}</ol></details>` : ''}
        <p class="op-mut op-nota">Rodadas e horários: Configurações. ${OP.fila?.leads ? `${OP.fila.leads.length} na fila do áudio do robô.` : ''}</p>
      </section>
      <section class="vx-glass op-bloco op-ja"><header><h2>Já receberam o 1º áudio</h2><span class="op-qt">${ja.length}</span></header>
        ${ja.length ? `<ol class="op-lista">${ja.slice(0, 80).map((l) => `<li>${linha(l, { l2: `${e(cidadeUF(l))} · áudio ${e(quando(enviado(l)))}`, fim: `<span class="op-selos">${chipStatus(l)}${seloTicket(l)}</span>` })}</li>`).join('')}</ol>` : vazio('Ainda ninguém. Depois do SIM, ENVIEI o lead aparece aqui.')}
      </section></div>
      <p class="op-mut op-rodape">Ferramentas completas: <a href="#/atendimento">Atendimento completo e conversas do robô</a></p></div>`;
  }

  /* ficha de acompanhamento: origem, 1º áudio, respostas, próxima ação, situação e histórico */
  function origemDe(l) {
    const nm = l.campanhaId && campST().campanhas.find((c) => c.id === l.campanhaId)?.nome; if (l.campanhaOrigem || nm) return l.campanhaOrigem || nm;
    const ev = (l.eventos || []).find((x) => x.tipo === 'audio_enviado' && /^c\d{8}$/.test(x.campanhaId || ''));
    return ev ? `Rodadas de ${ev.campanhaId.slice(7)}/${ev.campanhaId.slice(5, 7)}` : l.fonte === 'fila_audio' ? 'Fila do áudio do robô' : 'não registrada';
  }
  function fichaAcomp(l) {
    const st = St.statusDe(l), rs = St.respostas(l), pa = St.proximaAcao(l), tl = St.linhaDoTempo(l), em = enviado(l);
    const op = St.LISTA.filter((s) => s.id === st || !['novo', 'cliente'].includes(s.id));
    return `<section class="vx-glass op-bloco op-ficha"><header><h2>Acompanhamento</h2></header>
      <dl class="op-fd"><div class="op-fp"><dt>Próxima ação</dt><dd>${e(pa.texto)}${pa.em ? ` · ${e(String(pa.em).slice(0, 10).split('-').reverse().slice(0, 2).join('/'))}` : ''}</dd></div>
        <div><dt>1º áudio</dt><dd>${em ? e(quando(em)) : st === 'novo' ? 'ainda não enviado' : l.abordadoEm ? `sem áudio · 1º contato ${e(quando(l.abordadoEm))}` : 'sem registro'}</dd></div><div><dt>Campanha de origem</dt><dd>${e(origemDe(l))}</dd></div>
        <div><dt>Respostas</dt><dd>${rs.length ? `${rs.length} · última ${e(quando(rs[0].em))}` : 'nenhuma'}</dd></div></dl>
      ${st === 'novo' ? '' : `<label class="op-sit">Situação<select data-op-sit aria-label="Mudar situação">${op.map((s) => `<option value="${s.id}" ${s.id === st ? 'selected' : ''}>${e(s.nome)}</option>`).join('')}</select><small>Venda: registre na Ficha completa, com o valor.</small></label>`}
      ${rs.length ? `<h3>Respostas</h3><ul class="op-resps">${rs.slice(0, 5).map((x) => `<li><p>${e(x.texto)}</p><small>${e(quando(x.em))} · ${e(x.de)}</small></li>`).join('')}</ul>` : ''}
      <details class="op-mais" data-aberto="hist" ${ABERTO.hist ? 'open' : ''}><summary>Histórico (${tl.length})</summary>${tl.length ? `<ol class="op-tl">${tl.slice(0, 60).map((x) => `<li><time>${e(quando(x.em))}</time><span>${e(x.texto)}${x.det ? `<small>${e(x.det.slice(0, 160))}</small>` : ''}</span></li>`).join('')}</ol>` : vazio('Nada registrado ainda.')}</details></section>`;
  }

  const ABERTO = {}; // <details> que a pessoa abriu continuam abertos quando a tela redesenha
  let UIL = { id: null, resp: false };
  function renderLead(el, id) {
    let l = crm()[id];
    if (!l) { const f = leadDe(id); if (f) l = trazer(f, 'fila_audio'); }
    if (!l) { el.innerHTML = `<div class="op">${vazio('Lead não encontrado. <a href="#/oportunidades">Voltar para Oportunidades</a>')}</div>`; return; }
    if (UIL.id !== id) UIL = { id, resp: false };
    AT()?.garantirV2?.(l);
    const sit = situacao(l), em = enviado(l), st = St.statusDe(l), link = A().linkWa(l), rot = roteiro(l);
    const chip = l.canal?.chip || D.escolherChip({ contagem: OP.cont && OP.cont.dia === hoje() ? OP.cont : {}, limite: { 1: waCfg()[1].limite, 2: waCfg()[2].limite } }) || 1;
    const de = S.leadDe === 'clientes' ? ['#/clientes', 'Clientes'] : ['#/oportunidades', 'Oportunidades'];
    const bloqueio = !em && ['ja_abordado', 'cliente', 'nao_contatar', 'reservado'].includes(sit.tipo) && st === 'novo' ? `<p class="op-alerta">Atenção: ${e(sit.motivo)}. Não envie de novo.</p>` : '';
    const ult = [...(l.eventos || [])].reverse().find((x) => x.tipo === 'resposta');
    const pl = planoDeHoje(), prox = [...pendentesDoPlano(pl), ...escolhidosFora(pl)].filter((x) => x.id !== id)[0];
    const resultados = `<div class="op-res">${St.RESULTADOS.map((r) => `<button class="btn op-btn ${ult?.resultado === r.id ? 'on' : ''}" data-op="res" data-r="${r.id}" aria-pressed="${ult?.resultado === r.id}">${e(r.nome)}</button>`).join('')}</div>`;
    el.innerHTML = `<div class="op op-lead"><a class="op-voltar" href="${de[0]}">← ${de[1]}</a>
      <header class="op-lh"><div>${cabeca(e(l.nome), `${e(cidadeUF(l))}${l.categoria ? ' · ' + e(l.categoria) : ''}`)}</div>${chipStatus(l)}</header>
      <dl class="vx-glass op-dados"><div><dt>Contato</dt><dd>${e(l.contato || 'não sabemos')}</dd></div><div><dt>WhatsApp</dt><dd>${e(fmtTel(l))}</dd></div><div><dt>Cidade/UF</dt><dd>${e(cidadeUF(l))}</dd></div>${temp(l) ? `<div><dt>Temperatura</dt><dd>${selos(l)}</dd></div>` : ''}<div class="op-w"><dt>Por que este lead</dt><dd>${e(l.motivo || motivoCurto(l) || '—')}</dd></div></dl>
      ${bloqueio}
      <div class="op-lcols"><section class="vx-glass op-rot"><header><h2>Roteiro do áudio</h2><span class="vx-sub">~${A().estimarSegundos(rot)} s</span></header>
        <p class="op-rot-t">${e(rot)}</p>
        ${/\[seu nome\]/i.test(rot) ? `<form class="op-nome" data-op-form="nome"><label>Seu nome no roteiro <input name="nome" maxlength="40" placeholder="Ex.: Yago" autocomplete="given-name"></label><button class="btn op-btn">Usar</button></form>` : ''}
      </section>
      <div class="op-acoes"><section class="vx-glass op-envio"><div class="op-botoes">
        <button class="btn op-btn" data-op="copiar-rot">Copiar roteiro</button>
        <button class="btn op-btn" data-op="copiar-link" ${link ? '' : 'disabled'}>Copiar link do WhatsApp</button>
        <button class="btn op-btn" data-op="abrir-wa" ${link ? '' : 'disabled'}>Abrir WhatsApp</button>
      </div>
      ${link ? '' : `<p class="op-alerta">${e(A().numeroWa(l).motivo || 'sem telefone')}</p>`}
      <div class="op-meu"><div class="vx-seg op-seg" role="group" aria-label="Enviar pelo">${[1, 2].map((k) => `<button class="${chip === k ? 'on' : ''}" data-op="chip" data-chip="${k}" aria-pressed="${chip === k}">${e(nomeChip(k))}</button>`).join('')}</div>
        <button class="btn op-btn op-forte" data-op="meu-wa" data-chip="${chip}">ENVIAR PARA MEU WHATSAPP</button>
        <p class="op-mut">Manda empresa, link e roteiro para o seu próprio número. Não conta como contato.</p></div></section>
      <section class="vx-glass op-perg">${em ? `<h2>1º áudio enviado ${e(quando(em))}</h2><p class="op-mut">E a resposta?</p>${resultados}`
        : st !== 'novo' ? `<h2>${e(St.nome(st))}</h2>${resultados}`
        : `<h2>Você enviou o primeiro áudio?</h2><div class="op-sn"><button class="btn op-btn op-sim" data-op="enviei" ${A().podeContatar(l) ? '' : 'disabled'}>SIM, ENVIEI</button><button class="btn op-btn" data-op="ainda-nao">AINDA NÃO</button></div>`}
      </section></div></div>
      ${fichaAcomp(l)}
      <div class="op-acts">${prox ? `<a class="btn op-btn ${em ? 'primary' : ''}" href="#/lead/${encodeURIComponent(prox.id)}" data-de="oportunidades"><span class="op-corta">Próximo: ${e(prox.nome)}</span>${seta}</a>` : ''}<button class="vx-link" data-op="ficha">Ficha completa (Atendimento)</button></div></div>`;
  }

  const FILTROS = [['ativos', 'Em andamento'], ['todos', 'Todos'], ...St.LISTA.map((s) => [s.id, s.nome])];
  let UIC = { f: 'ativos', busca: '' };
  function renderClientes(el, filtro) {
    if (filtro && FILTROS.some(([k]) => k === filtro)) UIC.f = filtro;
    const ls = Object.values(crm()).filter((l) => l && l.id && l.nome), c = St.contar(ls);
    const n = (k) => (k === 'todos' ? ls.length : k === 'ativos' ? ls.length - c.novo - c.nao_contatar - c.sem_interesse : c[k] || 0);
    const qb = UIC.busca.toLowerCase();
    const lista = ls.filter((l) => { const s = St.statusDe(l); return UIC.f === 'todos' || (UIC.f === 'ativos' ? !['novo', 'nao_contatar', 'sem_interesse'].includes(s) : s === UIC.f); })
      .filter((l) => !qb || `${l.nome} ${l.cidade} ${l.telefone}`.toLowerCase().includes(qb))
      .sort((a, b) => St.forca(St.statusDe(b)) - St.forca(St.statusDe(a)) || String(enviado(b) || b.createdAt || '').localeCompare(String(enviado(a) || a.createdAt || '')));
    el.innerHTML = `<div class="op">${cabeca('Clientes', 'Todo lead que já recebeu contato, por situação. Toque para abrir.')}
      <div class="vx-seg op-filtros" role="group" aria-label="Filtrar por situação">${FILTROS.map(([k, nm]) => `<button class="${UIC.f === k ? 'on' : ''}" data-op="filtro" data-f="${k}" aria-pressed="${UIC.f === k}">${e(nm)} <b>${n(k)}</b></button>`).join('')}</div>
      <input class="op-busca" type="search" placeholder="Procurar por nome, cidade ou telefone" value="${e(UIC.busca)}" data-op-in="busca" aria-label="Procurar cliente">
      ${lista.length ? `<section class="vx-glass op-bloco"><ol class="op-lista">${lista.slice(0, 300).map((l) => `<li>${linha(l, { de: 'clientes', l2: e(cidadeUF(l)) + (enviado(l) ? ' · 1º áudio ' + e(quando(enviado(l))) : ''), motivo: St.proximaAcao(l).texto, fim: `<span class="op-selos">${chipStatus(l)}${seloTicket(l)}</span>` })}</li>`).join('')}</ol></section>${lista.length > 300 ? '<p class="op-mut">Mostrando 300.</p>' : ''}` : vazio('Nenhum lead nesta situação.')}
      <p class="op-mut op-rodape">Quadro antigo: <a href="#/pipeline">Pipeline</a></p></div>`;
  }

  const FERRAMENTAS = [['#/visao', 'Visão geral (mapa)'], ['#/atendimento', 'Atendimento completo e conversas do robô'], ['#/pipeline', 'Pipeline (quadro)'], ['#/metas', 'Vendas & Meta'], ['#/projetos', 'Projetos'],
    ['#/anuncios', 'Anúncios (Campaign Center)'], ['#/gerar', 'Website Studio'], ['#/premium', 'Lead Site Premium'], ['#/motor', 'Motor de IA'], ['#/insta', 'Instagram'], ['#/en', 'Nexo English'], ['#/es', 'Nexo Español']];
  function renderConfig() {
    const v = q('#view-config'); if (!v) return;
    let box = q('#opCfg'); if (!box) { box = document.createElement('section'); box.id = 'opCfg'; box.className = 'op op-cfg'; v.prepend(box); }
    const w = waCfg(), c = AT()?.cfg?.() || {};
    box.innerHTML = `${cabeca('Configurações')}
      <form class="vx-glass op-bloco op-form" data-op-form="cfg"><h2>Envio</h2>
        <label>Seu nome (aparece no roteiro)<input name="operador" maxlength="40" value="${e(c.operador || '')}"></label>
        ${[1, 2].map((k) => `<fieldset><legend>${e(w[k].nome)}</legend><label>Nome<input name="n${k}" maxlength="30" value="${e(w[k].nome)}"></label><label>Número (com 55)<input name="t${k}" inputmode="numeric" maxlength="15" value="${e(w[k].numero)}"></label><label>Limite por dia<input name="l${k}" type="number" min="0" max="200" value="${w[k].limite}"></label></fieldset>`).join('')}
        <p class="op-mut">Rodadas de hoje: ${e((c.rodadas || []).join(', '))} · ${e(c.porRodada)} por rodada (mude em Atendimento › Etapas e ajustes).</p>
        <button class="btn primary op-btn">Salvar</button></form>
      <details class="vx-glass op-bloco op-mais" data-aberto="ferr" ${ABERTO.ferr ? 'open' : ''}><summary>Mais ferramentas</summary><nav class="op-ferr">${FERRAMENTAS.map(([h, n]) => `<a href="${h}">${e(n)}</a>`).join('')}</nav></details>`;
  }

  /* ---------- ações ---------- */
  async function meuWhats(l, chip) {
    const texto = textoOperador(l, chip);
    if (chip === 2) {
      const num = String(waCfg()[2].numero || '').replace(/\D/g, '');
      if (!num) return aviso('Cadastre o número do WhatsApp 2 em Configurações');
      window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
      evento(l, 'enviado_operador', { chip }); salvar(); return aviso('Abrindo o WhatsApp 2: confira e envie para você mesmo');
    }
    let r = null;
    try { const x = await fetch(ROBO() + '/operador/enviar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: l.id, chip: 1, texto }) }); r = await x.json().catch(() => null); } catch { r = null; }
    if (r?.ok) { evento(l, 'enviado_operador', { chip }); salvar(); return aviso('Enviado para o seu WhatsApp 1'); }
    const num = String(waCfg()[1].numero || '').replace(/\D/g, '');
    if (num) { window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(texto), '_blank', 'noopener'); evento(l, 'enviado_operador', { chip, via: 'wame' }); salvar(); return aviso('Robô indisponível: abrindo o WhatsApp para você enviar a si mesmo'); }
    copiarTexto(texto); aviso((r?.erro || 'Robô desligado') + '. Texto copiado: cole no seu WhatsApp.');
  }
  function enviei(l) {
    if (enviado(l)) return aviso('Já estava registrado');
    if (!A().podeContatar(l)) return aviso('Não contatar: nada registrado');
    const lc = AT()?.registrar ? AT().registrar(l.id) : null; // mesmo registro do Atendimento: etapa, histórico e POST /script/iniciar (ou fila local)
    const x = lc || crm()[l.id]; if (!x) return;
    const em = x.cc?.audioEnviadoEm || agoraISO();
    x.primeiroAudioEm ||= em; x.tipoAudio = 'manual'; x.canalEnvio = x.canal?.chip ? 'wa' + x.canal.chip : x.canalEnvio || '';
    if (!x.abordadoEm) x.abordadoEm = em;
    if (x.stage === 'base' && typeof setStage === 'function') setStage(x.id, 'abordado');
    evento(x, 'audio_enviado', { chip: x.canal?.chip || null, campanhaId: campST().plano?.id || null });
    salvar(); aviso('Primeiro contato registrado');
  }
  const ETAPA_CC = { respondeu: 'respondeu', interessado: 'interessado', info: 'interessado', previa: 'interessado', sem_interesse: 'perdido' };
  function resultado(l, rid) {
    const r = St.RESULTADOS.find((x) => x.id === rid); if (!r) return;
    evento(l, 'resposta', { resultado: rid });
    if (r.status) { const m = St.marcar(l, r.status, { motivo: r.nome }); if (m.ok) Object.assign(l, m.patch); }
    const alvo = ETAPA_CC[rid]; const at = AT(), A0 = A();
    if (alvo && at?.trocarEtapa && (alvo === 'perdido' || A0.ordem(alvo) > A0.ordem(A0.etapaDe(l)))) at.trocarEtapa(l, alvo, r.nome);
    if (rid === 'respondeu' || rid === 'interessado' || rid === 'info' || rid === 'previa') { l.respondeuEm ||= agoraISO(); }
    salvar(); aviso('Registrado: ' + r.nome);
  }

  function onClick(ev) {
    const a = ev.target.closest('.op a[data-de]'); if (a && typeof S !== 'undefined') S.leadDe = a.dataset.de;
    const b = ev.target.closest('[data-op]'); if (!b || !b.closest('.op')) return;
    const acao = b.dataset.op, l = UIL.id ? crm()[UIL.id] : null;
    if (acao === 'ler') return lerRobo(true);
    if (acao === 'refazer') { lerRobo(true).then(() => { planoNovo(); pintar(); aviso('Lista de hoje atualizada'); }); return; }
    if (acao === 'filtro') { UIC.f = b.dataset.f; return pintar(); }
    if (!l) return;
    if (acao === 'copiar-rot') { copiarTexto(roteiro(l)); evento(l, 'roteiro_copiado'); salvar(); return aviso('Roteiro copiado'); }
    if (acao === 'copiar-link') { copiarTexto(A().linkWa(l)); evento(l, 'link_copiado'); salvar(); return aviso('Link copiado'); }
    if (acao === 'abrir-wa') { const u = A().linkWa(l); copiarTexto(u); window.open(u, '_blank', 'noopener'); evento(l, 'wa_aberto'); salvar(); return aviso('WhatsApp aberto. Depois de enviar o áudio, toque em SIM, ENVIEI'); }
    if (acao === 'chip') { const k = Number(b.dataset.chip); l.canal = { chip: k, dia: hoje(), atribuidoEm: agoraISO() }; atribuirRobo(l.id, k); salvar(); return pintar(); }
    if (acao === 'meu-wa') return meuWhats(l, Number(b.dataset.chip) || 1);
    if (acao === 'enviei') { enviei(l); return pintar(); }
    if (acao === 'ainda-nao') { location.hash = '#/oportunidades'; return; }
    if (acao === 'res') { resultado(l, b.dataset.r); return pintar(); }
    if (acao === 'ficha') { location.hash = '#/atendimento'; setTimeout(() => AT()?.atender?.(l.id), 50); }
  }
  function onSubmit(ev) {
    const f = ev.target.closest('[data-op-form]'); if (!f) return; ev.preventDefault();
    const at = AT();
    if (f.dataset.opForm === 'nome' || f.dataset.opForm === 'cfg') {
      const nome = String((f.elements.nome || f.elements.operador).value || '').trim();
      if (at?.cfg && at?.salvarCfg) { const c = at.cfg(); c.operador = nome; at.salvarCfg(c); }
    }
    if (f.dataset.opForm === 'cfg') {
      const w = {}; for (const k of [1, 2]) w[k] = { nome: f.elements['n' + k].value.trim() || 'WhatsApp ' + k, numero: f.elements['t' + k].value.replace(/\D/g, ''), limite: Number(f.elements['l' + k].value) };
      gravar(K_WA, D.config(w)); aviso('Configurações salvas');
    }
    pintar();
  }
  function onInput(ev) { const i = ev.target.closest('[data-op-in="busca"]'); if (!i) return; UIC.busca = i.value; const pos = i.selectionStart; pintar(); const n = q('[data-op-in="busca"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* ok */ } } }

  /* ---------- roteamento (chamado pelo route() do app.js) ---------- */
  let atual = { v: '', p: '' };
  const VIEW = { oportunidades: 'view-audio', lead: 'view-lead', clientes: 'view-clientes' };
  /* auto = redesenho de fundo (robô, nuvem): não mexe na tela enquanto a pessoa digita nela */
  function pintar(auto) {
    const { v, p } = atual;
    if (auto === true && document.activeElement?.matches?.('.op input, .op select, #opCfg input')) return;
    try {
      if (v === 'config') return renderConfig();
      const el = document.getElementById(VIEW[v]); if (!el || el.hidden) return;
      if (v === 'oportunidades') renderCampanhas(el); else if (v === 'lead') renderLead(el, p); else if (v === 'clientes') renderClientes(el, p);
    } catch (err) { console.error(err); const el = document.getElementById(VIEW[v]); if (el) el.innerHTML = `<div class="op">${vazio('Algo deu errado ao montar esta tela: ' + e(err.message) + '. Recarregue a página.')}</div>`; }
  }
  function render(v, p) {
    if (atual.v !== v || atual.p !== p) window.scrollTo?.(0, 0);
    if (v === 'clientes' && p) UIC.f = p;
    atual = { v, p }; pintar(); lerRobo(false);
  }
  function onChange(ev) {
    const x = ev.target.closest('[data-op-sit]'), l = x && UIL.id ? crm()[UIL.id] : null; if (!l) return;
    const m = St.marcar(l, x.value, { motivo: 'Mudado na tela do lead' });
    if (!m.ok) { aviso(m.motivo); return pintar(); }
    Object.assign(l, m.patch); if (['respondeu', 'interessado', 'previa', 'proposta'].includes(x.value)) l.respondeuEm ||= agoraISO();
    salvar(); aviso('Situação: ' + St.nome(x.value)); pintar();
  }
  let ligado = false;
  function ligar() {
    if (ligado) return; ligado = true;
    document.addEventListener('click', onClick); document.addEventListener('submit', onSubmit); document.addEventListener('input', onInput); document.addEventListener('change', onChange);
    document.addEventListener('toggle', (ev) => { const k = ev.target.dataset?.aberto; if (k) ABERTO[k] = ev.target.open; }, true);
    window.addEventListener('lv:sync', () => { sujo++; if (atual.v && atual.v !== 'config') pintar(true); });
    setInterval(() => { if (!document.hidden && ['inicio', 'oportunidades', 'lead', 'clientes'].includes(atual.v)) lerRobo(false); }, 120e3);
  }
  ligar();
  window.Operacao = { render, tocado, situacao, rotulo, adicionar, seloTicket, get lendo() { return OP.lendo; }, get erro() { return OP.erro; }, lerRobo, _op: OP, planoNovo, textoOperador: (l, c) => textoOperador(l, c || 1), cidadeUF };
})();
