'use strict';
/* LeadSite V2 — CAMPANHAS (Campaign Center): regras puras, sem DOM e sem rede.
   Usado pela aba (js/campanhas.js) e pelos testes (tests/campanhas.test.mjs, rodando com `node tests/campanhas.test.mjs`).
   Nada aqui inventa número: quando não há fonte, a função devolve null e o motivo. */
(function (raiz) {
  /* ---------- ofertas (preços autorizados pelo dono; docs/NEXO_V3_PRICING_AND_MARGIN.md:13-15) ---------- */
  const FIM_PROMO = '2026-12-31';
  const OFERTAS = [
    { id: 'premium', nome: 'Premium (modelo pronto)', promo: 547, desc: 'Site profissional de 1 página no visual Premium/Pro, com as fotos, os serviços e as cores do cliente, botão de WhatsApp e painel do dono.', icp: 'Negócio local com marca cuidada (logo, fotos boas, perfil ativo) e sem site.', problema: 'O cliente acha a empresa no Instagram ou no Google e não tem uma página que explique os serviços e leve ao WhatsApp.' },
    { id: 'standard', nome: 'Standard', promo: 499, desc: 'Site de 1 página em modelo pronto, com poucas fotos, serviços e contato pelo WhatsApp.', icp: 'Negócio pequeno com poucas fotos, que precisa de presença simples.', problema: 'Não ter onde mandar o cliente para ver serviços, endereço e contato.' },
    { id: 'sob-medida', nome: 'Sob medida', fixo: 1127, desc: 'Site feito sob medida: vídeo no topo, textos e seções próprios e mais ajustes.', icp: 'Empresa maior ou ramo de ticket alto (clínica, construtora, advocacia, indústria).', problema: 'Precisa de uma página que transmita o porte da empresa e explique serviços complexos.' },
  ];
  /* campos que o dono precisa validar antes de anunciar (briefing seções 4 e 13) */
  const CAMPOS_VALIDACAO = [
    { id: 'oferta', nome: 'Oferta e preço', trava: true },
    { id: 'destino', nome: 'Destino do clique (página ou WhatsApp)', trava: true },
    { id: 'atendimento', nome: 'Atendimento (quem responde e em quanto tempo)', trava: true },
    { id: 'escopo', nome: 'Escopo e entregáveis' },
    { id: 'prazo', nome: 'Prazo de entrega' },
    { id: 'custo', nome: 'Custo e margem' },
    { id: 'prova', nome: 'Prova ou portfólio autorizado' },
    { id: 'capacidade', nome: 'Capacidade por mês' },
  ];

  const diaISO = (d) => { const x = d instanceof Date ? d : new Date(d || Date.now()); return new Date(x.getTime() - 3 * 36e5).toISOString().slice(0, 10); }; // dia em Brasília
  /* preço vigente: promoção até 31/12/2026; depois disso Premium e Standard ficam "a confirmar" (null) */
  function precoOferta(id, quando) {
    const o = OFERTAS.find((x) => x.id === id); if (!o) return null;
    if (o.fixo) return o.fixo;
    return diaISO(quando) <= FIM_PROMO ? o.promo : null;
  }
  function ofertas(quando) {
    return OFERTAS.map((o) => ({ ...o, preco: precoOferta(o.id, quando), validade: o.fixo ? null : FIM_PROMO }));
  }
  /* validação: { oferta: true, destino: true, ... } marcada pelo dono. Trava a IA sem oferta, destino e atendimento; trava a aprovação sem todos */
  function validarOferta(val, oferta) {
    const v = val || {};
    const faltam = CAMPOS_VALIDACAO.filter((c) => !v[c.id]);
    const travas = faltam.filter((c) => c.trava);
    const semPreco = oferta && oferta.preco == null;
    return {
      podeCriarIA: !travas.length && !semPreco,
      podeAprovar: !faltam.length && !semPreco,
      faltam: faltam.map((c) => c.nome),
      travas: [...travas.map((c) => c.nome), ...(semPreco ? ['Preço a confirmar depois de 31/12/2026'] : [])],
    };
  }

  /* ---------- fases do briefing, derivadas sem mexer nas 6 etapas do app (LV.STAGES) ---------- */
  const FASES = ['NEW', 'CONTACTED', 'QUALIFIED', 'DIAGNOSTIC', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST', 'ONBOARDING', 'DELIVERY', 'CARE'];
  const FASE_NOME = { NEW: 'Novo', CONTACTED: 'Contatado', QUALIFIED: 'Respondeu', DIAGNOSTIC: 'Diagnóstico / prévia', PROPOSAL: 'Proposta', NEGOTIATION: 'Negociação', WON: 'Fechado', LOST: 'Perdido', ONBOARDING: 'Onboarding (pago)', DELIVERY: 'Entrega', CARE: 'Pós-venda' };
  const R_PERDIDO = /^(perdido|optout)$/;
  const R_NEGOC = /^(negociando|materiais|ig_materiais|ig_objecao|ig_ultima|ig_confirma)$/;
  const R_PROPOSTA = /^(preco|oferta|ig_preco|ig_oferta)$/;
  const R_DIAG = /^(dor|valor|ig_dor|ig_valor|ig_previa|ig_explica)$/;
  const R_QUALI = /^(conversando|pitch|ig_apresenta|ig_pitch)$/;
  const R_CONTATO = /^(oi|abordado|followup[123]|ig_enviado|ig_oi|ig_abertura|ig_fu[123]|txt_frio)$/;
  function derivarFase(l) {
    if (!l) return 'NEW';
    const e = String(l.etapaRobo || ''), st = l.stage;
    if (st === 'perdido' || R_PERDIDO.test(e)) return 'LOST';
    if (st === 'convertido' || e === 'convertido') {
      if (l.posVendaEm) return 'CARE';
      if (l.entregueEm) return 'DELIVERY';
      if (l.pagamento === 'confirmado' || l.kickoffEm) return 'ONBOARDING';
      return 'WON';
    }
    if (R_NEGOC.test(e) || st === 'agendado' && !l.agenda) return 'NEGOTIATION';
    if (l.propostaEm || l.propostaValor || R_PROPOSTA.test(e)) return 'PROPOSAL';
    if (R_DIAG.test(e) || st === 'agendado' || l.linkRobo || l.linkPrevia) return 'DIAGNOSTIC';
    if (l.pessoaRespondeu === true || l.respondeuEm || R_QUALI.test(e)) return 'QUALIFIED';
    if (l.abordadoEm || st === 'abordado' || st === 'followup' || R_CONTATO.test(e)) return 'CONTACTED';
    return 'NEW';
  }
  /* canal do lead: o que o dono marcou; senão o robô (etapa ig_* = Instagram, resto = WhatsApp); senão manual */
  function canalDoLead(l) {
    if (l?.canalOrigem) return l.canalOrigem;
    const e = String(l?.etapaRobo || '');
    if (/^ig_/.test(e)) return 'instagram';
    if (e === 'txt_frio') return 'whatsapp02';
    if (l?.robo || e) return 'whatsapp01';
    return 'manual';
  }
  const dataContato = (l) => l?.abordadoEm || l?.respondeuEm || l?.createdAt || null;

  /* taxa entre duas etapas: null quando não há base (nunca 0% inventado) */
  const taxa = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

  /* une a lista do robô (GET /leads) com o CRM do navegador: o CRM manda nos campos dele (dinheiro e campos novos) */
  function unirLeads(robo, crm) {
    const mapa = new Map();
    for (const r of robo || []) if (r && r.id) mapa.set(r.id, { ...r, linkRobo: r.linkPrevia || r.linkRobo, _fonte: 'robô' });
    for (const [id, c] of Object.entries(crm || {})) { const r = mapa.get(id); mapa.set(id, r ? { ...r, ...c, _fonte: 'robô + CRM' } : { ...c, _fonte: 'CRM' }); }
    return [...mapa.values()];
  }

  /* filtros: { dias (0 = tudo), canal, nicho, campanhaId }, agora em ms */
  function filtrar(leads, f = {}, agora = Date.now()) {
    const dias = Number(f.dias) || 0, desde = dias ? agora - dias * 864e5 : 0;
    let semData = 0;
    const out = (leads || []).filter((l) => {
      if (f.canal && canalDoLead(l) !== f.canal) return false;
      if (f.nicho && String(l.categoria || '').toLowerCase() !== String(f.nicho).toLowerCase()) return false;
      if (f.campanhaId && l.campanhaId !== f.campanhaId) return false;
      if (desde) { const d = dataContato(l); if (!d) { semData++; return false; } if (new Date(d).getTime() < desde) return false; }
      return true;
    });
    return { leads: out, semData };
  }

  /* números do funil. Só conta o que tem fonte; "recebido" vem do pagamento confirmado no CRM */
  function funil(leads) {
    const L = leads || [];
    const fase = L.map(derivarFase);
    const depois = (alvo) => fase.filter((x) => FASES.indexOf(x) >= FASES.indexOf(alvo) && x !== 'LOST').length;
    const abordados = L.filter((l, i) => fase[i] !== 'NEW').length;
    const respostasRobo = L.filter((l) => !!l.respondeuEm).length;
    const respostasPessoa = L.filter((l) => l.pessoaRespondeu === true).length;
    const marcadasPessoa = L.filter((l) => l.pessoaRespondeu === true || l.pessoaRespondeu === false).length;
    const previas = L.filter((l, i) => !!(l.linkRobo || l.linkPrevia) || FASES.indexOf(fase[i]) >= FASES.indexOf('DIAGNOSTIC') && fase[i] !== 'LOST').length;
    const propostas = L.filter((l, i) => FASES.indexOf(fase[i]) >= FASES.indexOf('PROPOSAL') && fase[i] !== 'LOST' || l.propostaEm || l.propostaValor).length;
    const contratos = depois('WON');
    const pagos = L.filter((l) => l.pagamento === 'confirmado');
    const recebido = pagos.reduce((a, l) => a + (Number(l.valorPago ?? l.valor) || 0), 0);
    const perdidos = fase.filter((x) => x === 'LOST').length;
    const motivos = {};
    for (const l of L) if (l.motivoPerda) motivos[l.motivoPerda] = (motivos[l.motivoPerda] || 0) + 1;
    const porFase = Object.fromEntries(FASES.map((k) => [k, fase.filter((x) => x === k).length]));
    return {
      total: L.length, abordados, respostasRobo, respostasPessoa, marcadasPessoa, previas, propostas, contratos, pagos: pagos.length, recebido, perdidos, motivos, porFase,
      taxas: { resposta: taxa(respostasRobo, abordados), previa: taxa(previas, respostasRobo), proposta: taxa(propostas, previas), fechamento: taxa(contratos, propostas), geral: taxa(contratos, abordados) },
    };
  }

  /* métricas de mídia e economia: sem gasto informado, nenhuma é calculada */
  function metricasPagas({ investimento, leads, qualificados, contratos, recebido, custoEntrega } = {}) {
    const inv = Number(investimento);
    const sem = (falta) => ({ valor: null, falta });
    if (!(inv > 0)) {
      const f = 'falta investimento: nenhuma conta de anúncios conectada e nenhum gasto informado';
      return { investimento: sem('sem conta de anúncios conectada (Meta Ads: não conectado)'), cpl: sem(f), cpql: sem(f), cac: sem(f), roas: sem(f), margem: custoEntrega > 0 ? { valor: null, falta: f } : sem('falta custo por projeto (custo e margem não validados)') };
    }
    const div = (a, b, falta) => (b > 0 ? { valor: Math.round((a / b) * 100) / 100, falta: null } : sem(falta));
    return {
      investimento: { valor: inv, falta: null },
      cpl: div(inv, leads, 'nenhum lead no período'),
      cpql: div(inv, qualificados, 'nenhum lead qualificado no período'),
      cac: div(inv, contratos, 'nenhum contrato no período'),
      roas: inv > 0 && recebido > 0 ? { valor: Math.round((recebido / inv) * 100) / 100, falta: null } : sem('nenhum valor recebido no período'),
      margem: custoEntrega > 0 && recebido > 0 ? { valor: Math.round((recebido - inv - custoEntrega * contratos) * 100) / 100, falta: null } : sem('falta custo por projeto (custo e margem não validados)'),
    };
  }

  /* ---------- UTM ---------- */
  const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const MEIO = { facebook: 'paid_social', instagram: 'paid_social', organico_facebook: 'social', organico_instagram: 'social', whatsapp: 'messaging', google: 'cpc', tiktok: 'paid_social' };
  function gerarUTM({ destino, canal = 'facebook', campanha, peca, nicho } = {}) {
    const p = { utm_source: slug(String(canal).replace(/^organico_/, '')) || 'facebook', utm_medium: MEIO[canal] || 'social', utm_campaign: slug(campanha) || 'sem-nome', utm_content: slug(peca) || undefined, utm_term: slug(nicho) || undefined };
    const q = Object.entries(p).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    let url = null;
    if (destino && /^https?:\/\//i.test(destino)) url = destino + (destino.includes('?') ? '&' : '?') + q;
    return { ...p, query: q, url };
  }

  /* ---------- estados da campanha: nada publica sozinho ---------- */
  const ESTADOS = ['RASCUNHO', 'EM_REVISAO', 'APROVADA', 'PUBLICADA', 'PAUSADA', 'ENCERRADA'];
  const ESTADO_NOME = { RASCUNHO: 'Rascunho', EM_REVISAO: 'Em revisão', APROVADA: 'Aprovada pelo dono', PUBLICADA: 'Publicada (manual)', PAUSADA: 'Pausada', ENCERRADA: 'Encerrada' };
  const TRANSICOES = { RASCUNHO: ['EM_REVISAO', 'ENCERRADA'], EM_REVISAO: ['APROVADA', 'RASCUNHO', 'ENCERRADA'], APROVADA: ['PUBLICADA', 'EM_REVISAO', 'ENCERRADA'], PUBLICADA: ['PAUSADA', 'ENCERRADA'], PAUSADA: ['PUBLICADA', 'ENCERRADA'], ENCERRADA: [] };
  /* ctx: { aprovavel, killSwitch, publicacao: { data, link } } */
  function transicao(de, para, ctx = {}) {
    if (!(TRANSICOES[de] || []).includes(para)) return { ok: false, motivo: `não dá para ir de ${ESTADO_NOME[de] || de} para ${ESTADO_NOME[para] || para}` };
    if (para === 'APROVADA' && !ctx.aprovavel) return { ok: false, motivo: 'a oferta ainda tem campos sem validação do dono (aba Serviços)' };
    if (para === 'PUBLICADA' && ctx.killSwitch) return { ok: false, motivo: 'parada geral ligada: desligue o kill switch em Autopilot e limites' };
    if (para === 'PUBLICADA' && (!ctx.publicacao?.data || !/^https?:\/\//i.test(ctx.publicacao?.link || ''))) return { ok: false, motivo: 'informe a data e o link de onde o dono publicou manualmente' };
    return { ok: true };
  }

  /* ---------- experimentos ---------- */
  const MINIMO_AMOSTRA = 30; // mesmo mínimo do placar A/B do robô (bot/src/ab.js:12)
  function avaliarExperimento(x, minimo = MINIMO_AMOSTRA) {
    const a = Number(x?.amostraA) || 0, b = Number(x?.amostraB) || 0;
    if (a < minimo || b < minimo) return { suficiente: false, aviso: `dados insuficientes: mínimo de ${minimo} por variação (A ${a}, B ${b})`, taxaA: taxa(Number(x?.resultadoA) || 0, a), taxaB: taxa(Number(x?.resultadoB) || 0, b) };
    const ta = taxa(Number(x.resultadoA) || 0, a), tb = taxa(Number(x.resultadoB) || 0, b);
    return { suficiente: true, aviso: null, taxaA: ta, taxaB: tb, lider: ta === tb ? 'empate' : ta > tb ? 'A' : 'B' };
  }

  /* ---------- autopilot ---------- */
  function autopilotPodeLigar(ap, contas) {
    const falta = [];
    if (!contas?.metaConectada) falta.push('conta de anúncios conectada (Meta Ads: não conectado)');
    if (ap?.killSwitch) falta.push('parada geral desligada');
    if (!/^act_\d+$/.test(String(ap?.conta || ''))) falta.push('conta no formato act_<número>');
    if (!ap?.servico) falta.push('serviço');
    if (!ap?.mercado) falta.push('mercado');
    if (!(Number(ap?.tetoDia) > 0)) falta.push('teto diário');
    if (!(Number(ap?.tetoMes) > 0)) falta.push('teto mensal');
    if (Number(ap?.tetoDia) > 0 && Number(ap?.tetoMes) > 0 && Number(ap.tetoDia) > Number(ap.tetoMes)) falta.push('teto diário menor que o mensal');
    if (!ap?.objetivo) falta.push('objetivo');
    if (!String(ap?.criteriosPausa || '').trim()) falta.push('critérios de pausa');
    return { ok: !falta.length, falta };
  }
  /* uma linha do histórico: só registra se o valor mudou */
  function mudanca({ area, campo, antes, depois, motivo, quem = 'dono', em = new Date().toISOString() }) {
    if (JSON.stringify(antes ?? null) === JSON.stringify(depois ?? null)) return null;
    return { em, quem, area, campo, antes: antes ?? null, depois: depois ?? null, motivo: String(motivo || '').trim() || 'sem motivo informado' };
  }

  /* ---------- IA: o prompt só leva oferta, nicho, país, canal e objetivo. Nunca dado de lead ---------- */
  const SISTEMA_IA = 'Você é estrategista de aquisição da Nexo Digital, que vende sites profissionais para negócios locais no Brasil. Regras: escreva em português do Brasil, claro e concreto; diga o que fazemos, para quem, o que o cliente recebe e o próximo passo. Nunca invente clientes, cases, depoimentos, números, prêmios ou garantias. Não prometa mais clientes, faturamento ou posição no Google. Use só o preço informado. Toda meta ou custo é estimativa e deve vir marcada assim. Responda só com JSON válido.';
  function montarPromptIA(form, oferta) {
    const f = form || {};
    const prompt = [
      'Monte o rascunho de UMA campanha de aquisição.',
      `Serviço: ${oferta?.nome || f.servico} — ${oferta?.desc || ''}`,
      `Preço: ${oferta?.preco != null ? 'R$ ' + oferta.preco + (oferta.validade ? ' (promoção até 31/12/2026)' : '') : 'a confirmar (não citar preço)'}`,
      `Para quem (ICP): ${oferta?.icp || ''}`,
      `Nicho: ${String(f.nicho || '').slice(0, 80)}`,
      `País: ${f.pais || 'Brasil'}. Canal: ${f.canal || 'facebook'}. Objetivo: ${String(f.objetivo || '').slice(0, 120)}.`,
      `Teto de orçamento informado pelo dono: R$ ${Number(f.teto) || 0} (não é gasto; é limite).`,
      'Devolva JSON com: {"nome": string, "estrategia": string (até 600 caracteres), "publico": string, "hipoteses": [{"metrica": "CPL"|"CPQL"|"custo por reunião"|"CAC"|"taxa de resposta", "valor": string, "base": string}], "criativos": [{"gancho": string, "mensagem": string, "formato": string, "prova": string, "cta": string}] (3 itens), "cta": string, "riscos": [string]}',
    ].join('\n');
    return { sistema: SISTEMA_IA, prompt };
  }
  /* resposta da IA → rascunho. Hipóteses sempre marcadas "estimativa" */
  function rascunhoDaIA(dados, form, oferta, agora = new Date().toISOString()) {
    const d = dados && typeof dados === 'object' ? dados : {};
    const txt = (v, n = 600) => String(v ?? '').slice(0, n);
    const camp = slug(d.nome || `${oferta?.id || form?.servico}-${form?.nicho || ''}`);
    return {
      nome: txt(d.nome || `${oferta?.nome || ''} · ${form?.nicho || ''}`, 120),
      estrategia: txt(d.estrategia), publico: txt(d.publico, 300), cta: txt(d.cta, 80),
      hipoteses: (Array.isArray(d.hipoteses) ? d.hipoteses : []).slice(0, 8).map((h) => ({ metrica: txt(h?.metrica, 40), valor: txt(h?.valor, 60), base: txt(h?.base, 200), tipo: 'estimativa' })),
      criativos: (Array.isArray(d.criativos) ? d.criativos : []).slice(0, 6).map((c, i) => ({ gancho: txt(c?.gancho, 200), mensagem: txt(c?.mensagem, 500), formato: txt(c?.formato, 60), prova: txt(c?.prova, 200), cta: txt(c?.cta, 80), utm: gerarUTM({ canal: form?.canal, campanha: camp, peca: 'peca-' + (i + 1), nicho: form?.nicho }) })),
      riscos: (Array.isArray(d.riscos) ? d.riscos : []).slice(0, 6).map((r) => txt(r, 200)),
      utm: gerarUTM({ canal: form?.canal, campanha: camp, nicho: form?.nicho }),
      estado: 'RASCUNHO', origem: 'ia', criadoEm: agora,
    };
  }
  /* a IA nunca recebe dado de lead: confere que o texto não carrega telefone nem nome do CRM */
  function promptSemDadoDeLead(texto, leads) {
    const t = String(texto || '');
    if (/\+?\d[\d\s().-]{8,}\d/.test(t.replace(/R\$ ?\d[\d.,]*/g, ''))) return false;
    for (const l of leads || []) { const n = String(l?.nome || '').trim(); if (n.length >= 5 && t.toLowerCase().includes(n.toLowerCase())) return false; }
    return true;
  }

  /* ---------- criativos (briefing seção 8) ---------- */
  const CAMPOS_PECA = ['icp', 'objetivo', 'gancho', 'mensagem', 'prova', 'oferta', 'cta', 'canal', 'hipotese', 'metrica', 'versao', 'data'];
  function normalizarPeca(p, agora = new Date().toISOString()) {
    const o = {}; for (const k of CAMPOS_PECA) o[k] = String(p?.[k] ?? '').slice(0, 1000);
    o.titulo = String(p?.titulo || p?.nome || p?.gancho || 'Peça sem título').slice(0, 140);
    o.formato = String(p?.formato || '').slice(0, 60);
    o.versao = o.versao || 'v1'; o.data = o.data || agora.slice(0, 10);
    o.estado = 'RASCUNHO'; o.origem = String(p?.origem || 'importada').slice(0, 200);
    return o;
  }
  function importarPecas(json) {
    let d = json; if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return { ok: false, erro: 'arquivo não é JSON válido', pecas: [] }; } }
    const lista = Array.isArray(d) ? d : Array.isArray(d?.pecas) ? d.pecas : Array.isArray(d?.criativos) ? d.criativos : null;
    if (!lista) return { ok: false, erro: 'esperado uma lista de peças (array, ou objeto com "pecas")', pecas: [] };
    return { ok: true, pecas: lista.filter((p) => p && typeof p === 'object').slice(0, 200).map((p) => normalizarPeca(p)) };
  }

  /* estado inicial do armazenamento (lv2_campanhas) */
  function estadoInicial() {
    return { v: 1, validacao: {}, campanhas: [], criativos: [], experimentos: [], calendario: [], autopilot: { ligado: false, killSwitch: false, conta: '', servico: '', mercado: 'BR', tetoDia: '', tetoMes: '', objetivo: '', criteriosPausa: '' }, contas: { metaConectada: false, metaConta: '', pixel: '' }, gastos: [], historico: [] };
  }

  const API = { FIM_PROMO, OFERTAS, CAMPOS_VALIDACAO, FASES, FASE_NOME, ESTADOS, ESTADO_NOME, MINIMO_AMOSTRA, CAMPOS_PECA, SISTEMA_IA,
    diaISO, precoOferta, ofertas, validarOferta, derivarFase, canalDoLead, taxa, unirLeads, filtrar, funil, metricasPagas, slug, gerarUTM, transicao,
    avaliarExperimento, autopilotPodeLigar, mudanca, montarPromptIA, rascunhoDaIA, promptSemDadoDeLead, normalizarPeca, importarPecas, estadoInicial };
  raiz.CampLogica = API;
})(typeof window !== 'undefined' ? window : globalThis);
