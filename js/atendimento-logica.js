'use strict';
/* LeadSite V2 — SALES COMMAND CENTER (aba Atendimento): regras puras, sem DOM e sem rede.
   Usado por js/atendimento.js e pelos testes (node tests/command-center.test.mjs).
   Princípios (briefing V2, seções 3, 4, 5, 10–13, 18): uma mensagem por vez, nada inventado,
   o que não sabemos fica "não sabemos", a IA só recomenda e nunca marca venda. */
(function (raiz) {
  const NS = 'não sabemos';
  const FIM_PROMO = '2026-12-31';
  const diaISO = (d) => { const x = d instanceof Date ? d : new Date(d || Date.now()); return new Date(x.getTime() - 3 * 36e5).toISOString().slice(0, 10); }; // dia em Brasília
  const txt = (v, n = 600) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

  /* ---------- funil de 16 etapas (nomes editáveis pelo dono; os ids não mudam) ---------- */
  const ETAPAS = [
    { id: 'novo', nome: 'Novo lead' },
    { id: 'pesquisado', nome: 'Pesquisado' },
    { id: 'audio_pendente', nome: 'Áudio pendente' },
    { id: 'audio_enviado', nome: 'Primeiro contato enviado' },
    { id: 'respondeu', nome: 'Respondeu' },
    { id: 'conversa', nome: 'Em conversa' },
    { id: 'interessado', nome: 'Interessado' },
    { id: 'demonstracao', nome: 'Demonstração enviada' },
    { id: 'qualificado', nome: 'Qualificado' },
    { id: 'proposta', nome: 'Proposta enviada' },
    { id: 'negociacao', nome: 'Negociação' },
    { id: 'aguardando_pagamento', nome: 'Aguardando pagamento' },
    { id: 'fechado', nome: 'Cliente fechado' },
    { id: 'perdido', nome: 'Perdido' },
    { id: 'followup_futuro', nome: 'Follow-up futuro' },
    { id: 'nao_contatar', nome: 'Não contatar' },
  ];
  const IDS = ETAPAS.map((e) => e.id);
  const ordem = (id) => IDS.indexOf(id);
  const nomeEtapa = (id, custom) => (custom && custom[id]) || ETAPAS.find((e) => e.id === id)?.nome || id;

  function podeContatar(l) {
    if (!l) return false;
    return !(l.cc?.naoContatar || l.naoContatar || l.etapaRobo === 'optout' || l.cc?.etapa === 'nao_contatar');
  }
  /* etapa: a que o operador marcou; sem marcação, derivada do que o CRM e o robô já sabem */
  function etapaDe(l) {
    if (!l) return 'novo';
    if (!podeContatar(l)) return 'nao_contatar';
    if (l.cc?.etapa && IDS.includes(l.cc.etapa)) return l.cc.etapa;
    const e = String(l.etapaRobo || '');
    if (l.stage === 'convertido' || e === 'convertido') return 'fechado';
    if (l.stage === 'perdido' || e === 'perdido') return 'perdido';
    if (e === 'negociando') return 'negociacao';
    if (l.propostaValor || l.propostaEm) return 'proposta';
    if (l.linkRobo || l.linkPrevia) return 'demonstracao';
    if (l.pessoaRespondeu === true || l.respondeuEm) return 'respondeu';
    if (l.abordadoEm || ['abordado', 'followup', 'agendado'].includes(l.stage)) return 'audio_enviado';
    if (l.cc?.roteiro?.texto) return 'audio_pendente';
    return 'novo';
  }
  /* mudança manual: devolve o que precisa de confirmação. A IA nunca chama isto com "fechado" sem o operador */
  function mudarEtapa(l, para, { confirmado = false, em = new Date().toISOString() } = {}) {
    if (!IDS.includes(para)) return { ok: false, motivo: 'etapa desconhecida' };
    const de = etapaDe(l);
    if (de === para) return { ok: false, motivo: 'já está nessa etapa' };
    if (para === 'fechado' && !confirmado) return { ok: false, precisaConfirmar: true, motivo: 'venda só com confirmação do operador' };
    return { ok: true, de, para, em };
  }

  /* ---------- país, idioma, origem ---------- */
  const IDIOMA_MERCADO = { br: 'pt', en: 'en', es: 'es' };
  const NOME_IDIOMA = { pt: 'português do Brasil', en: 'inglês dos EUA', es: 'espanhol neutro' };
  const idiomaDe = (l) => (['pt', 'en', 'es'].includes(l?.idioma) ? l.idioma : IDIOMA_MERCADO[l?.mercado] || 'pt');
  const PAIS_MERCADO = { br: 'Brasil', en: 'Exterior (inglês)', es: 'Exterior (espanhol)' };
  const paisDe = (l) => txt(l?.pais, 60) || PAIS_MERCADO[l?.mercado] || 'Brasil';
  function origemDe(l) {
    if (l?.origem) return l.origem;
    const e = String(l?.etapaRobo || '');
    if (/^ig_/.test(e)) return 'instagram';
    if (l?.robo || e) return 'robo';
    return 'manual';
  }

  /* ---------- WhatsApp: número internacional limpo para wa.me ---------- */
  function numeroWa(l) {
    const tel = String(l?.telefone || '').trim();
    const mercado = l?.mercado || 'br';
    let d = '';
    if (/^(\+|00)/.test(tel)) d = tel.replace(/\D/g, '').replace(/^00/, '');
    else if (String(l?.wa || '').replace(/\D/g, '').length >= 11) d = String(l.wa).replace(/\D/g, '');
    else {
      d = String(l?.telDigits || tel).replace(/\D/g, '').replace(/^0+/, '');
      if (mercado === 'br') { if (d.length === 10 || d.length === 11) d = '55' + d; }
      else if (d) return { num: null, motivo: 'número sem código do país: confira o DDI antes de abrir' };
    }
    if (!d) return { num: null, motivo: 'lead sem telefone' };
    if (d.startsWith('55') && !(d.length === 12 || d.length === 13)) return { num: null, motivo: 'número brasileiro incompleto: confira DDD e número' };
    if (d.length < 10 || d.length > 15) return { num: null, motivo: 'número incompleto: confira o DDI' };
    return { num: d, motivo: null };
  }
  function linkWa(l, texto) {
    const n = numeroWa(l); if (!n.num) return null;
    return 'https://wa.me/' + n.num + (texto ? '?text=' + encodeURIComponent(texto) : '');
  }

  /* ---------- histórico cronológico por lead ---------- */
  const TIPOS_HIST = { contato: 'Contato', roteiro: 'Roteiro', resposta: 'Resposta do cliente', recomendacao: 'Recomendação', etapa: 'Etapa', orcamento: 'Orçamento', objecao: 'Objeção', proxima: 'Próxima ação', followup: 'Follow-up', pagamento: 'Pagamento', nota: 'Nota', dossie: 'Dossiê' };
  function novoHist(tipo, texto, extra = {}, em = new Date().toISOString()) {
    return { em, tipo: TIPOS_HIST[tipo] ? tipo : 'nota', texto: String(texto ?? '').slice(0, 2000), ...extra };
  }
  function addHist(cc, item, max = 300) {
    cc.hist = [...(cc.hist || []), item].sort((a, b) => String(a.em).localeCompare(String(b.em)));
    if (cc.hist.length > max) cc.hist = cc.hist.slice(-max);
    return cc;
  }
  /* o que a IA recebe: as últimas entradas úteis, curtas e sem dado pessoal */
  function historicoRelevante(hist, n = 6, nomes = []) {
    const uteis = (hist || []).filter((h) => ['resposta', 'recomendacao', 'objecao', 'orcamento', 'etapa', 'contato'].includes(h.tipo));
    return uteis.slice(-n).map((h) => `${String(h.em).slice(8, 10)}/${String(h.em).slice(5, 7)} ${TIPOS_HIST[h.tipo]}: ${sanitizarParaIA(h.texto, nomes).slice(0, 160)}`);
  }

  /* ---------- privacidade: a IA nunca recebe telefone, e-mail ou nome de pessoa ---------- */
  const R_EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
  const R_FONE = /(\+?\d[\d\s().-]{7,}\d)/g;
  function sanitizarParaIA(texto, nomes = []) {
    let t = String(texto || '').replace(R_EMAIL, '[e-mail]').replace(R_FONE, (m) => (/^\d{4}$/.test(m) ? m : m.replace(/\D/g, '').length >= 8 ? '[telefone]' : m));
    for (const n of nomes) { const s = String(n || '').trim(); if (s.length >= 3) t = t.replace(new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[nome]'); }
    return t;
  }
  function promptSemDadoPessoal(texto, l) {
    const t = String(texto || '');
    if (R_EMAIL.test(t)) { R_EMAIL.lastIndex = 0; return false; }
    R_EMAIL.lastIndex = 0;
    const semPreco = t.replace(/(R\$|US\$|€|\$)\s?\d[\d.,]*/g, '').replace(/\b\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?\b/g, '');
    if (/\+?\d[\d\s().-]{8,}\d/.test(semPreco)) return false;
    const contato = String(l?.contato || '').trim();
    if (contato.length >= 3 && t.toLowerCase().includes(contato.toLowerCase())) return false;
    return true;
  }
  /* dados públicos do negócio que podem ir para a IA (nome da EMPRESA sim; telefone, e-mail e pessoa não) */
  function dadosPublicos(l) {
    const dom = (u) => { try { return new URL(/^https?:/.test(u) ? u : 'https://' + u).hostname; } catch { return ''; } };
    const o = {
      empresa: txt(l?.nome, 80), segmento: txt(l?.categoria, 60), cidade: txt(l?.cidade, 60), pais: paisDe(l),
      site: l?.siteTipo === 'tem' ? dom(l.site) : l?.siteTipo === 'social' ? 'só rede social/link' : l?.siteTipo === 'sem' ? 'sem site próprio (Google)' : (l?.site ? dom(l.site) : 'não sabemos'),
      instagram: txt(String(l?.instagram || '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, ''), 60) || undefined,
      avaliacoes: l?.reviews ? `${l.rating || '–'} estrelas, ${l.reviews} avaliações no Google` : undefined,
      resumo: txt(sanitizarParaIA(l?.resumoGoogle || l?.resumo || '', [l?.contato]), 240) || undefined,
      observacao: txt(sanitizarParaIA(l?.cc?.observacao || '', [l?.contato]), 200) || undefined,
    };
    for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === '') delete o[k];
    return o;
  }

  /* ---------- regras do texto (briefing seções 4, 5, 12, 13) ---------- */
  const palavras = (t) => (String(t || '').replace(/\[[^\]]*\]/g, 'x').match(/[\p{L}\p{N}]+/gu) || []).length;
  const estimarSegundos = (t) => Math.round(palavras(t) / 2.6); // fala natural ≈ 155 palavras por minuto
  function verificarTexto(texto, ctx = {}) {
    const t = String(texto || ''), av = [];
    if (/\d+([.,]\d+)?\s?%/.test(t) && !/conforme a refer[eê]ncia utilizada/i.test(t)) av.push('percentual/estatística sem fonte: tire ou cite a fonte real');
    if (/(estudos|pesquisas|studies|research|estudios)\s+(mostram|comprovam|show|prove|muestran)|comprovad[oa]s?\b|garantid[oa]s?\b|garantimos|guaranteed|garantizad/i.test(t)) av.push('promessa ou "comprovado" sem dado: reescreva sem garantir resultado');
    if (!ctx.siteAnalisado && /analis(ei|amos)\s+(o\s+)?(seu|teu|o)\s+site|analy[sz]ed\s+your\s+(web)?site|analic[eé]\s+(tu|su)\s+(sitio|web|p[aá]gina)/i.test(t)) av.push('diz que analisou o site sem análise registrada');
    if (/s[oó]\s+hoje|somente\s+hoje|[uú]ltimas?\s+vagas?|[uú]ltimas\s+unidades|acaba\s+hoje|corr[ae]\s+que|\d+\s?%\s?off|today\s+only|last\s+(spot|chance)|solo\s+hoy|[uú]ltima\s+plaza/i.test(t)) av.push('urgência falsa ("só hoje", "última vaga", "% off")');
    if (ctx.primeiroContato && /(R\$|US\$|€)\s?\d|\$\s?\d|\bpre[cç]o\b|\bprice\b|\bprecio\b/i.test(t)) av.push('preço no primeiro contato sem contexto');
    if ((t.match(/\b(mensagem|op[cç][aã]o|vers[aã]o|message|option|mensaje|opci[oó]n)\s*[0-9]+/gi) || []).length >= 2 || /\n-{3,}\n/.test(t)) av.push('mais de uma mensagem: entregue uma só');
    if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(t) || /\+?\d[\d\s().-]{8,}\d/.test(t.replace(/(R\$|US\$|€|\$)\s?\d[\d.,]*/g, ''))) av.push('contém telefone ou e-mail');
    const seg = estimarSegundos(t), [mn, mx] = ctx.faixa || [15, 35];
    if (ctx.audio && seg < mn) av.push(`curto demais para áudio (~${seg} s; ideal ${mn}–${mx} s)`);
    if (ctx.audio && seg > mx) av.push(`longo demais para áudio (~${seg} s; ideal ${mn}–${mx} s)`);
    if (ctx.fluxo) for (const f of conferirScript(t, ctx.fluxo).falta) av.push('faltou do script: ' + f);
    return { ok: !av.length, avisos: av, segundos: seg };
  }

  /* ---------- dossiê: só o que o cliente disse, com evidência ---------- */
  const CAMPOS_DOSSIE = [
    { id: 'necessidade', nome: 'Necessidade' },
    { id: 'urgencia', nome: 'Urgência', valores: ['alta', 'media', 'baixa'] },
    { id: 'interesse', nome: 'Interesse', valores: ['alto', 'medio', 'baixo'] },
    { id: 'orcamento', nome: 'Orçamento declarado' },
    { id: 'sensibilidadePreco', nome: 'Sensibilidade a preço', valores: ['alta', 'media', 'baixa'] },
    { id: 'prazo', nome: 'Prazo' },
    { id: 'decisor', nome: 'Decide sozinho', valores: ['sim', 'nao'] },
  ];
  function lerValorMonetario(v) {
    if (typeof v === 'number') return v > 0 ? v : null;
    const s = String(v || '').toLowerCase();
    const mil = /(\d+(?:[.,]\d+)?)\s*(mil|k)\b/.exec(s); if (mil) return Math.round(parseFloat(mil[1].replace(',', '.')) * 1000);
    const m = /(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d{1,2}))?/.exec(s); if (!m) return null;
    const n = Number(m[1].replace(/[.\s]/g, '') + (m[2] ? '.' + m[2] : '')); return n > 0 ? n : null;
  }
  /* propostas: { campo: { valor, evidencia } }. fonte 'ia' exige evidência copiada do texto do cliente */
  function aplicarDossie(dossie, propostas, textoCliente, { em = new Date().toISOString(), fonte = 'ia', moeda } = {}) {
    const d = JSON.parse(JSON.stringify(dossie || {})); d.objecoes ||= [];
    const aceitos = [], recusados = [], alvo = norm(textoCliente);
    const temEvid = (ev) => { const e = norm(ev).replace(/^["'“”]+|["'“”.]+$/g, ''); return e.length >= 3 && alvo.includes(e); };
    for (const [k, p] of Object.entries(propostas || {})) {
      if (!p || typeof p !== 'object') continue;
      const campo = k === 'objecao' ? { id: 'objecao' } : CAMPOS_DOSSIE.find((c) => c.id === k);
      if (!campo) { recusados.push({ campo: k, motivo: 'campo desconhecido' }); continue; }
      let valor = typeof p.valor === 'number' ? p.valor : txt(p.valor, 200);
      if (valor === '' || valor == null || /^(n[aã]o sabemos|desconhecido|unknown|null|n\/a|—|-)$/i.test(String(valor))) continue;
      if (campo.valores) { valor = norm(valor).replace('média', 'media'); if (!campo.valores.includes(valor)) { recusados.push({ campo: k, motivo: 'valor fora da lista' }); continue; } }
      const evidencia = fonte === 'ia' ? txt(p.evidencia, 240) : txt(p.evidencia, 240) || 'informado pelo operador';
      if (fonte === 'ia' && !temEvid(evidencia)) { recusados.push({ campo: k, motivo: 'sem evidência no texto do cliente' }); continue; }
      const item = { valor, evidencia, em, fonte };
      if (k === 'orcamento') { item.numero = lerValorMonetario(valor); if (moeda) item.moeda = moeda; }
      if (k === 'objecao') { if (!d.objecoes.some((o) => norm(o.valor) === norm(valor))) d.objecoes.push(item); }
      else d[k] = item;
      aceitos.push(k);
    }
    return { dossie: d, aceitos, recusados };
  }
  const sabe = (d, k) => !!(d && d[k] && d[k].valor !== undefined && d[k].valor !== '');
  const valorDe = (d, k) => (sabe(d, k) ? d[k].valor : NS);

  /* ---------- tabela real de preços (nada além disto) ---------- */
  /* exterior: só o que está cadastrado (js/cambio.js PRECO, usado por js/precos.js como mínimo); marcado como não validado */
  function tabelaPrecos(mercado = 'br', quando = new Date(), { moeda, precoExterior = { USD: 420, EUR: 360 } } = {}) {
    const promo = diaISO(quando) <= FIM_PROMO;
    if (mercado === 'br') return [
      { id: 'essencial', nome: 'Essencial', base: 'Standard', preco: promo ? 499 : null, moeda: 'BRL', validado: true, nota: promo ? 'promoção até 31/12/2026' : 'a confirmar depois de 31/12/2026' },
      { id: 'profissional', nome: 'Profissional', base: 'Premium (modelo pronto)', preco: promo ? 547 : null, moeda: 'BRL', validado: true, nota: promo ? 'promoção até 31/12/2026' : 'a confirmar depois de 31/12/2026' },
      { id: 'premium', nome: 'Premium', base: 'Sob medida', preco: 1127, moeda: 'BRL', validado: true, nota: 'sob medida' },
      { id: 'personalizado', nome: 'Personalizado', base: 'Escopo fora da tabela', preco: null, moeda: 'BRL', validado: false, nota: 'a confirmar com o dono' },
    ];
    const m = String(moeda || (mercado === 'es' ? 'EUR' : 'USD')).toUpperCase();
    const p = precoExterior?.[m] ?? null;
    return [
      { id: 'essencial', nome: 'Essencial', base: 'Standard', preco: null, moeda: m, validado: false, nota: 'não vendido fora do Brasil (só Premium)' },
      { id: 'profissional', nome: 'Profissional', base: 'Premium (modelo pronto)', preco: p, moeda: m, validado: false, nota: p != null ? 'valor cadastrado em js/cambio.js; não validado como tabela oficial' : 'sem preço cadastrado para ' + m + ': a confirmar' },
      { id: 'premium', nome: 'Premium', base: 'Sob medida', preco: null, moeda: m, validado: false, nota: 'sem tabela oficial fora do Brasil: a confirmar' },
      { id: 'personalizado', nome: 'Personalizado', base: 'Escopo fora da tabela', preco: null, moeda: m, validado: false, nota: 'a confirmar com o dono' },
    ];
  }
  function recomendarPacote(l, quando = new Date(), opts = {}) {
    const d = l?.cc?.dossie || {}, mercado = l?.mercado || 'br';
    const tab = tabelaPrecos(mercado, quando, opts);
    const t = norm([valorDe(d, 'necessidade'), valorDe(d, 'prazo')].join(' '));
    let id = 'profissional', motivo = 'padrão: site profissional pronto, sem sinal de escopo maior ou menor';
    if (/aplicativo|\bapp\b|sistema|loja virtual|e-?commerce|area de membros|integracao|marketplace/.test(t)) { id = 'personalizado'; motivo = 'cliente citou escopo fora da tabela (sistema, loja, integração)'; }
    else if (/video|sob medida|varias paginas|mais secoes|completo|institucional grande|multilingue/.test(t)) { id = 'premium'; motivo = 'cliente citou escopo maior (vídeo, várias páginas, estrutura completa)'; }
    else if (mercado === 'br' && (/simples|basic|so uma pagina|1 pagina|poucas fotos|barato|direto/.test(t) || valorDe(d, 'sensibilidadePreco') === 'alta')) { id = 'essencial'; motivo = 'cliente pediu algo simples ou é sensível a preço'; }
    let rec = tab.find((p) => p.id === id);
    const orc = sabe(d, 'orcamento') ? (d.orcamento.numero ?? lerValorMonetario(d.orcamento.valor)) : null;
    const avisos = [];
    if (orc != null && rec.preco != null && orc < rec.preco) {
      const cabe = tab.filter((p) => p.preco != null && p.preco <= orc && p.moeda === rec.moeda).sort((a, b) => b.preco - a.preco)[0];
      if (cabe) { motivo += `; orçamento declarado (${orc}) cabe no ${cabe.nome}`; rec = cabe; }
      else avisos.push('orçamento declarado abaixo da tabela: não oferecer desconto automático; falar com o dono');
    }
    if (rec.preco == null) avisos.push('preço deste pacote: ' + rec.nota);
    else if (!rec.validado) avisos.push(rec.nota);
    return { ...rec, motivo, avisos, tabela: tab };
  }

  /* ---------- nota 0–10 com 6 notas parciais ---------- */
  const NIVEL = { alta: 9, alto: 9, media: 6, medio: 6, baixa: 3, baixo: 2 };
  function nota(l, quando = new Date()) {
    const d = l?.cc?.dossie || {}, et = etapaDe(l), parc = [];
    const P = (id, nome, n, just, evid, conf) => parc.push({ id, nome, nota: n, justificativa: just, evidencia: evid || '', confianca: n == null ? 'nenhuma' : conf });
    // 1. perfil (dados públicos)
    if (l?.siteTipo) {
      let n = l.siteTipo === 'tem' ? 4 : 8; const ev = [l.siteTipo === 'tem' ? 'já tem site' : l.siteTipo === 'social' ? 'só rede social/link, sem site próprio' : 'sem site próprio'];
      if (Number(l.reviews) >= 30 && Number(l.rating) >= 4.5) { n += 2; ev.push(`${l.rating}★ com ${l.reviews} avaliações`); }
      P('perfil', 'Perfil do negócio', Math.min(10, n), 'dados públicos do Google', ev.join('; '), 'media');
    } else P('perfil', 'Perfil do negócio', null, NS, '', '');
    // 2. necessidade
    if (sabe(d, 'necessidade')) P('necessidade', 'Necessidade', 8, 'o cliente disse o que precisa', d.necessidade.evidencia, d.necessidade.fonte === 'ia' ? 'alta' : 'media');
    else P('necessidade', 'Necessidade', null, NS, '', '');
    // 3. interesse
    if (sabe(d, 'interesse')) P('interesse', 'Interesse', NIVEL[d.interesse.valor] ?? null, 'declarado na conversa', d.interesse.evidencia, 'alta');
    else if (ordem(et) >= ordem('respondeu') && ordem(et) <= ordem('fechado')) P('interesse', 'Interesse', ordem(et) >= ordem('proposta') ? 8 : ordem(et) >= ordem('interessado') ? 7 : 5, 'pela etapa do funil', 'etapa: ' + nomeEtapa(et), 'baixa');
    else P('interesse', 'Interesse', null, NS, '', '');
    // 4. urgência
    if (sabe(d, 'urgencia')) P('urgencia', 'Urgência', NIVEL[d.urgencia.valor] ?? null, 'declarada', d.urgencia.evidencia, 'alta');
    else P('urgencia', 'Urgência', null, NS, '', '');
    // 5. orçamento
    if (sabe(d, 'orcamento')) {
      const orc = d.orcamento.numero ?? lerValorMonetario(d.orcamento.valor);
      const tab = tabelaPrecos(l?.mercado || 'br', quando);
      const menor = Math.min(...tab.filter((p) => p.preco != null).map((p) => p.preco));
      let n = orc == null ? 5 : orc >= 547 && (l?.mercado || 'br') === 'br' ? 9 : isFinite(menor) && orc >= menor ? 7 : 3;
      if (valorDe(d, 'sensibilidadePreco') === 'alta') n = Math.max(0, n - 2);
      P('orcamento', 'Orçamento', n, orc == null ? 'falou de orçamento sem valor' : 'orçamento declarado comparado à tabela real', d.orcamento.evidencia, 'alta');
    } else P('orcamento', 'Orçamento', null, NS, '', '');
    // 6. decisor
    if (sabe(d, 'decisor')) P('decisor', 'Quem decide', d.decisor.valor === 'sim' ? 9 : 3, d.decisor.valor === 'sim' ? 'decide sozinho' : 'precisa de outra pessoa', d.decisor.evidencia, 'alta');
    else P('decisor', 'Quem decide', null, NS, '', '');
    const conhecidas = parc.filter((p) => p.nota != null);
    const total = Math.round((conhecidas.reduce((a, p) => a + p.nota, 0) / parc.length) * 10) / 10; // desconhecida pesa 0: falta descobrir
    const confianca = conhecidas.length >= 5 ? 'alta' : conhecidas.length >= 3 ? 'media' : 'baixa';
    const temperatura = total >= 6 ? 'quente' : total >= 3.5 ? 'morno' : 'frio';
    return { nota: total, parciais: parc, conhecidas: conhecidas.length, confianca, temperatura, justificativa: `${conhecidas.length} de 6 critérios conhecidos; o que não sabemos conta zero até ser descoberto.` };
  }

  /* ---------- descoberta de orçamento progressiva (briefing 5, grupo 4): uma pergunta por vez ---------- */
  const PERGUNTAS_ORC = {
    momento: { campo: 'urgencia', pt: 'Você já tinha pensado em investir nisso agora ou está só avaliando por enquanto?', en: 'Were you already planning to invest in this now, or just looking around for the moment?', es: '¿Ya pensabas invertir en esto ahora o por el momento solo estás evaluando?' },
    faixa: { campo: 'orcamento', pt: 'Para eu te indicar algo coerente, você tem uma faixa de investimento em mente?', en: 'So I can suggest something that makes sense, do you have a budget range in mind?', es: 'Para recomendarte algo coherente, ¿tienes un rango de inversión en mente?' },
    escopo: { campo: 'necessidade', pt: 'Prefere começar com uma página mais direta ou precisa de uma estrutura com mais seções?', en: 'Would you rather start with a simple one-page site, or do you need something with more sections?', es: '¿Prefieres empezar con una página más directa o necesitas una estructura con más secciones?' },
    prioridade: { campo: 'sensibilidadePreco', pt: 'O mais importante agora é gastar menos para colocar no ar ou ter uma estrutura mais completa?', en: 'What matters most right now: keeping the cost down to get online, or having a more complete setup?', es: '¿Qué es más importante ahora: gastar menos para salir al aire o tener una estructura más completa?' },
  };
  function proximaPerguntaOrcamento(dossie, lg = 'pt') {
    const d = dossie || {}, feitas = d.perguntasOrcamento || [];
    for (const k of ['momento', 'faixa', 'escopo', 'prioridade']) {
      const q = PERGUNTAS_ORC[k];
      if (!sabe(d, q.campo) && !feitas.includes(k)) return { id: k, campo: q.campo, texto: q[lg] || q.pt };
    }
    return null;
  }

  /* ---------- painel de oportunidades ---------- */
  function prontoParaProposta(l) {
    const d = l?.cc?.dossie || {}, et = etapaDe(l);
    if (!podeContatar(l) || ordem(et) >= ordem('proposta')) return false;
    const interesse = valorDe(d, 'interesse');
    return sabe(d, 'necessidade') && (interesse === 'alto' || interesse === 'medio' || ['interessado', 'qualificado', 'demonstracao'].includes(et)) && (sabe(d, 'orcamento') || valorDe(d, 'decisor') === 'sim');
  }
  function oportunidades(leads, quando = new Date()) {
    const o = { quentes: [], mornos: [], frios: [], orcamento: [], prontos: [] };
    for (const l of leads || []) {
      const et = etapaDe(l); if (['fechado', 'perdido', 'nao_contatar'].includes(et)) continue;
      const n = nota(l, quando); const item = { id: l.id, nome: l.nome, nota: n.nota, temperatura: n.temperatura, etapa: et };
      o[n.temperatura === 'quente' ? 'quentes' : n.temperatura === 'morno' ? 'mornos' : 'frios'].push(item);
      if (sabe(l.cc?.dossie, 'orcamento')) o.orcamento.push({ ...item, orcamento: l.cc.dossie.orcamento.valor });
      if (prontoParaProposta(l)) o.prontos.push(item);
    }
    for (const k of Object.keys(o)) o[k].sort((a, b) => b.nota - a.nota);
    return o;
  }

  /* ---------- KPIs e filtros ---------- */
  const NAO_ABORDADO = ['novo', 'pesquisado', 'audio_pendente'];
  function kpis(leads) {
    const L = leads || [], et = L.map(etapaDe), c = (ids) => et.filter((e) => ids.includes(e)).length;
    const vendas = {};
    L.forEach((l, i) => { if (et[i] !== 'fechado') return; const v = Number(l.valorPago ?? l.valor ?? l.propostaValor) || 0; const m = String(l.propostaMoeda || l.moeda || (l.mercado && l.mercado !== 'br' ? 'USD' : 'BRL')).toUpperCase(); vendas[m] = (vendas[m] || 0) + v; });
    return { leads: L.length, naoAbordados: c(NAO_ABORDADO), audiosPendentes: c(['audio_pendente']), conversas: c(['respondeu', 'conversa']), interessados: c(['interessado', 'demonstracao', 'qualificado']), propostas: c(['proposta', 'negociacao', 'aguardando_pagamento']), fechados: c(['fechado']), vendas, porEtapa: Object.fromEntries(IDS.map((id) => [id, c([id])])) };
  }
  const dataDe = (l) => l?.cc?.ultimoContatoEm || l?.abordadoEm || l?.respondeuEm || l?.createdAt || null;
  function filtrar(leads, f = {}, agora = Date.now()) {
    const dias = Number(f.dias) || 0, desde = dias ? agora - dias * 864e5 : 0, q = norm(f.busca);
    return (leads || []).filter((l) => {
      if (f.pais && paisDe(l) !== f.pais) return false;
      if (f.idioma && idiomaDe(l) !== f.idioma) return false;
      if (f.nicho && norm(l.categoria) !== norm(f.nicho)) return false;
      if (f.origem && origemDe(l) !== f.origem) return false;
      if (f.etapa && etapaDe(l) !== f.etapa) return false;
      if (desde) { const d = dataDe(l); if (!d || new Date(d).getTime() < desde) return false; }
      if (q && !norm(`${l.nome} ${l.categoria} ${l.cidade}`).includes(q)) return false;
      return true;
    });
  }

  /* ---------- follow-up: lembrete, nunca envio ---------- */
  function followupsPendentes(leads, agora = Date.now()) {
    const hoje = diaISO(new Date(agora)), out = [];
    for (const l of leads || []) for (const f of l?.cc?.followups || []) {
      if (f.feito) continue;
      out.push({ id: l.id, nome: l.nome, fu: f, atrasado: f.data < hoje, hoje: f.data === hoje, bloqueado: !podeContatar(l) });
    }
    return out.sort((a, b) => String(a.fu.data).localeCompare(String(b.fu.data)));
  }
  function novoFollowup(l, data, nota) {
    if (!podeContatar(l)) return { ok: false, motivo: 'lead marcado como "não contatar": sem follow-up' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data || ''))) return { ok: false, motivo: 'escolha a data do lembrete' };
    const abertos = (l?.cc?.followups || []).filter((f) => !f.feito).length;
    if (abertos >= 2) return { ok: false, motivo: 'já há 2 lembretes abertos: conclua um antes (sem perseguir o cliente)' };
    return { ok: true, fu: { id: 'fu' + Date.now().toString(36), data, nota: txt(nota, 200), feito: false } };
  }

  /* ---------- biblioteca de links de pagamento (lv2_links) ---------- */
  const PLATAFORMAS = { infinitepay: 'InfinitePay', stripe: 'Stripe', outro: 'Outro' };
  const MOEDAS = ['BRL', 'USD', 'EUR', 'GBP', 'MXN', 'CAD', 'AUD'];
  function normalizarLink(f, agora = new Date().toISOString()) {
    const valor = Number(String(f?.valor ?? '').replace(',', '.'));
    const moeda = String(f?.moeda || '').toUpperCase(), url = String(f?.url || '').trim(), plataforma = String(f?.plataforma || '').toLowerCase();
    if (!(valor > 0)) return { ok: false, erro: 'informe o valor' };
    if (!MOEDAS.includes(moeda)) return { ok: false, erro: 'moeda inválida' };
    if (!PLATAFORMAS[plataforma]) return { ok: false, erro: 'escolha a plataforma' };
    if (!/^https:\/\/[^\s<>"']+\.[^\s<>"']+$/i.test(url)) return { ok: false, erro: 'cole o link completo, começando com https://' };
    return { ok: true, link: { id: 'lk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), valor: Math.round(valor * 100) / 100, moeda, plataforma, descricao: txt(f?.descricao, 120), url, criadoEm: agora, usos: 0 } };
  }
  function sugerirLink(links, valor, moeda) {
    const v = Number(valor), m = String(moeda || '').toUpperCase();
    if (!(v > 0) || !m) return { link: null, todos: [], msg: 'defina o valor e a moeda da proposta primeiro' };
    const todos = (links || []).filter((k) => Math.abs(Number(k.valor) - v) < 0.005 && String(k.moeda).toUpperCase() === m)
      .sort((a, b) => (b.usos || 0) - (a.usos || 0) || String(b.criadoEm).localeCompare(String(a.criadoEm)));
    return todos.length ? { link: todos[0], todos, msg: null } : { link: null, todos: [], msg: `crie um link de ${fmtMoeda(v, m)} na InfinitePay ou Stripe e cole aqui` };
  }
  const SIMB = { BRL: 'R$ ', USD: 'US$ ', EUR: '€ ', GBP: '£ ', MXN: 'MXN ', CAD: 'CA$ ', AUD: 'A$ ' };
  const fmtMoeda = (v, m) => (v == null || v === '' ? 'a confirmar' : (SIMB[String(m).toUpperCase()] || String(m) + ' ') + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 }));

  /* ---------- fechamento: Pix (sem chave no código) + link salvo ---------- */
  function mensagemFechamento(l, { pacote, valor, moeda, link, lg = idiomaDe(l) } = {}) {
    const v = fmtMoeda(valor, moeda), lk = link || '[cole aqui o link de pagamento]';
    const pix = (l?.mercado || 'br') === 'br' && String(moeda || 'BRL').toUpperCase() === 'BRL';
    if (lg === 'en') return `Perfect! Just confirming: ${pacote || '[package]'} for ${v}. You can pay here: ${lk}\nAs soon as it goes through, I'll send you the list of what I need to get started.`;
    if (lg === 'es') return `¡Perfecto! Confirmando: ${pacote || '[paquete]'} por ${v}. Puedes pagar aquí: ${lk}\nApenas se confirme, te envío la lista de lo que necesito para empezar.`;
    return `Perfeito! Confirmando: ${pacote || '[pacote]'} por ${v}.\nVocê pode pagar de duas formas:\n${pix ? '1) Pix: [chave Pix] (confira o nome do favorecido antes de confirmar)\n2) ' : ''}Cartão, pelo link: ${lk}\nAssim que confirmar, te mando a lista do que preciso para começar.`;
  }

  /* ---------- roteiro de áudio: modelo editável (sem IA) ---------- */
  const TONS = { descontraido: 'descontraído e leve, sem gíria forçada', profissional: 'profissional e cordial', direto: 'direto, frases curtas, sem rodeio', consultivo: 'consultivo: mostra que entendeu o negócio e faz uma pergunta' };
  function roteiroModelo(l, { tom = 'profissional', lg = idiomaDe(l), operador = '' } = {}) {
    const eu = operador || '[seu nome]', emp = l?.nome || '[empresa]';
    const semSite = l?.siteTipo === 'sem' || l?.siteTipo === 'social';
    const obs = l?.cc?.observacao || '[observação verdadeira sobre a empresa: fotos, avaliações, um serviço]';
    if (lg === 'en') {
      const oi = { descontraido: 'Hey, how’s it going?', profissional: 'Hi, how are you?', direto: 'Hi!', consultivo: 'Hi, hope your week’s going well.' }[tom] || 'Hi, how are you?';
      return `${oi} This is ${eu} from Nexo Digital. I came across ${emp} and noticed ${obs}. ${semSite ? 'I couldn’t find a website of your own on Google, ' : ''}we build simple pages that help businesses show what they do and make it easy for new customers to reach out. I had an idea for you. Can I send you a quick example?`;
    }
    if (lg === 'es') {
      const oi = { descontraido: '¡Hola! ¿Qué tal?', profissional: 'Hola, ¿cómo estás?', direto: '¡Hola!', consultivo: 'Hola, espero que vaya bien la semana.' }[tom] || 'Hola, ¿cómo estás?';
      return `${oi} Soy ${eu}, de Nexo Digital. Encontré ${emp} y vi ${obs}. ${semSite ? 'No encontré una web propia de ustedes en Google; ' : ''}hacemos páginas que ayudan a mostrar mejor lo que hacen y a que nuevos clientes los contacten fácil. Tuve una idea para ustedes. ¿Te puedo mandar un ejemplo rapidito?`;
    }
    /* português: script de vendas final (v2), Fluxo 1 ativo ou Fluxo 2 inbound */
    return roteiroScript(l, { operador });
  }

  /* ---------- prompts para a IA (curtos: cabem em ~2.500 tokens) ---------- */
  const SISTEMA = 'Você é o copiloto de vendas da Nexo Digital, que faz sites para negócios locais. Escreva como uma pessoa falando com outra, sem tom de locutor nem de telemarketing. Regras: entregue UMA única mensagem; nunca invente fatos, números, estatísticas, clientes, depoimentos ou resultados; não diga que analisou o site; sem urgência falsa ("só hoje", "última vaga", "% off"); não prometa mais clientes nem faturamento; não use nome de pessoa (se precisar, escreva [nome]); onde faltar um dado verdadeiro, escreva um campo entre colchetes para o operador preencher. Responda só com JSON válido.';
  function promptRoteiro(l, { tom = 'profissional', versao = 1, anterior = '' } = {}) {
    const lg = idiomaDe(l), nomes = [l?.contato];
    if (lg === 'pt') {
      const fluxo = fluxoDe(l), base = roteiroScript({ ...l, contato: '' }, { paraIA: true });
      const p = [
        `Tarefa: reescrever com palavras levemente diferentes o roteiro de ÁUDIO de WhatsApp abaixo (primeiro contato, ${fluxo === 'inbound' ? 'Fluxo 2: a pessoa chamou a gente' : 'Fluxo 1: nós achamos a empresa'}), em português do Brasil, 20 a 30 segundos falados.`,
        `Tom: ${TONS[tom] || TONS.profissional}.`,
        'Mantenha TODOS os blocos e a MESMA ORDEM: saudação com [nome]; "[seu nome], da Nexo Digital"; ' + (fluxo === 'inbound' ? 'que a pessoa chamou querendo saber de site; ' : 'a observação verdadeira sobre a empresa (só os fatos do roteiro); ') + 'o problema (cliente não acha serviços/diferenciais/onde pedir orçamento); a ressalva dos 30%; o que a gente faz; o retorno; a pergunta final.',
        `Copie LITERALMENTE estas ressalvas: ${RESSALVAS[fluxo].map(([n]) => n).join(', ')}. Não acrescente nenhum outro número, estatística, fato ou promessa. Sem preço.`,
        'Escreva exatamente "[nome]" e "[seu nome]" onde entram os nomes.',
        'Empresa (só dados públicos): ' + JSON.stringify(dadosPublicos(l)),
        `Roteiro base: """${base}"""`,
        ...(versao > 1 && anterior ? [`Versão ${versao}: não repita frases desta: "${sanitizarParaIA(anterior, nomes).slice(0, 300)}"`] : []),
        'Devolva JSON: {"roteiro": string, "observacao_usada": string, "segundos": number}',
      ].join('\n');
      return { sistema: SISTEMA, prompt: p };
    }
    const p = [
      `Tarefa: roteiro de ÁUDIO de WhatsApp para o PRIMEIRO contato, 15 a 35 segundos (45 a 85 palavras), em ${NOME_IDIOMA[lg]}.`,
      `Tom: ${TONS[tom] || TONS.profissional}.`,
      'Quem fala: [seu nome], da Nexo Digital (escreva exatamente "[seu nome]").',
      'Empresa (só dados públicos; use apenas isto como fato): ' + JSON.stringify(dadosPublicos(l)),
      ...(historicoRelevante(l?.cc?.hist, 4, nomes).length ? ['Histórico: ' + historicoRelevante(l?.cc?.hist, 4, nomes).join(' | ')] : []),
      'Estrutura: 1) saudação e identificação; 2) referência real à empresa; 3) uma oportunidade observável; 4) a possibilidade em linguagem simples; 5) pergunta fácil pedindo permissão para mandar um exemplo. Sem preço.',
      ...(versao > 1 ? [`Versão ${versao}: escreva diferente desta, sem repetir frases: "${sanitizarParaIA(anterior, nomes).slice(0, 300)}"`] : []),
      'Devolva JSON: {"roteiro": string, "observacao_usada": string (o dado real usado), "segundos": number}',
    ].join('\n');
    return { sistema: SISTEMA, prompt: p };
  }
  function promptResposta(l, textoCliente, { quando = new Date(), opts = {} } = {}) {
    const lg = idiomaDe(l), nomes = [l?.contato], d = l?.cc?.dossie || {};
    const tab = tabelaPrecos(l?.mercado || 'br', quando, opts).map((p) => `${p.nome}: ${p.preco != null ? fmtMoeda(p.preco, p.moeda) : 'a confirmar'}`).join('; ');
    const sabemos = CAMPOS_DOSSIE.filter((c) => sabe(d, c.id)).map((c) => `${c.nome}: ${d[c.id].valor}`).join('; ') || 'nada ainda';
    const p = [
      `Tarefa: o cliente respondeu. Devolva UMA recomendação. Mensagem ao cliente em ${NOME_IDIOMA[lg]}; análise em português.`,
      'Empresa: ' + JSON.stringify(dadosPublicos(l)),
      `Etapa atual: ${nomeEtapa(etapaDe(l))}. Pacotes reais (não cite outro valor, sem desconto): ${tab}.`,
      `Já sabemos: ${sabemos}.`,
      ...(historicoRelevante(l?.cc?.hist, 6, nomes).length ? ['Histórico: ' + historicoRelevante(l?.cc?.hist, 6, nomes).join(' | ')] : []),
      `Resposta do cliente: """${sanitizarParaIA(textoCliente, nomes).slice(0, 1200)}"""`,
      'Regras: se perguntou preço, não fuja: diga que depende do escopo e faça uma pergunta curta, ou use só a tabela; se já tem site ou agência, respeite e pergunte o que falta resolver; se pediu para parar, recomende encerrar com educação e etapa "nao_contatar"; se está pronto, confirme escopo, prazo, valor e pagamento; nunca marque venda.',
      'Dossiê: preencha um campo só se o cliente disse isso; "evidencia" = trecho COPIADO da resposta do cliente. Senão, omita o campo.',
      `Devolva JSON: {"analise": string (1-2 frases), "proxima_acao": string, "mensagem": string, "formato": "audio"|"texto", "objetivo": string, "etapa_sugerida": um de [${IDS.filter((i) => i !== 'fechado').join(',')}], "dossie": {"necessidade"|"urgencia"(alta|media|baixa)|"interesse"(alto|medio|baixo)|"orcamento"|"sensibilidadePreco"(alta|media|baixa)|"prazo"|"decisor"(sim|nao)|"objecao": {"valor": string, "evidencia": string}}}`,
    ].join('\n');
    return { sistema: SISTEMA, prompt: p };
  }
  function lerRoteiroIA(dados) {
    const d = dados && typeof dados === 'object' ? dados : { roteiro: String(dados || '') };
    const roteiro = String(d.roteiro || d.texto || '').trim().slice(0, 900);
    return roteiro ? { ok: true, roteiro, observacao: txt(d.observacao_usada, 200) } : { ok: false, erro: 'a IA não devolveu roteiro' };
  }
  function lerRecomendacaoIA(dados) {
    const d = dados && typeof dados === 'object' ? dados : {};
    const mensagem = String(d.mensagem || '').trim().slice(0, 1200);
    if (!mensagem) return { ok: false, erro: 'a IA não devolveu mensagem' };
    let etapa = IDS.includes(d.etapa_sugerida) ? d.etapa_sugerida : null, aviso = null;
    if (etapa === 'fechado') { etapa = 'aguardando_pagamento'; aviso = 'a IA sugeriu "fechado": venda só com sua confirmação'; }
    return { ok: true, rec: { analise: txt(d.analise, 400), proximaAcao: txt(d.proxima_acao, 240), mensagem, formato: d.formato === 'audio' ? 'audio' : 'texto', objetivo: txt(d.objetivo, 200), etapaSugerida: etapa, aviso }, dossie: d.dossie && typeof d.dossie === 'object' ? d.dossie : {} };
  }

  /* ---------- sem IA: leitura por regras + modelo editável ---------- */
  function classificarResposta(texto) {
    const t = norm(texto);
    if (/\b(pare|para de|nao (me )?(mande|envie|chame)|nao quero (mais )?(receber|mensagem)|me (tira|remove)|stop|unsubscribe|do not (contact|message)|no me (escribas|contactes)|basta)\b/.test(t)) return 'parar';
    if (/\b(nao (tenho|temos) interesse|sem interesse|not interested|no (me |nos )?interesa|nao precis)/.test(t)) return 'sem_interesse';
    if (/\b(quanto (custa|fica|e)|qual (o )?(valor|preco)|valores|precos?|orcamento|how much|price|cuanto (cuesta|sale)|precio)\b/.test(t)) return 'preco';
    if (/\b(ja tenho|ja temos|tenho (um )?site|temos (um )?site|already have|ya tengo|ya tenemos)\b/.test(t)) return 'ja_tem';
    if (/\b(caro|expensive|muy caro)\b/.test(t)) return 'caro';
    if (/\b(vou pensar|depois (eu )?vejo|mais tarde|let me think|later|lo pienso|despues)\b/.test(t)) return 'pensar';
    if (/\b(quero|pode (mandar|enviar)|manda|envia|sim|claro|bora|vamos|yes|sure|send|si|dale|me interesa|interessad)\b/.test(t)) return 'positivo';
    return 'outro';
  }
  const MODELOS_RESP = {
    parar: { etapa: 'nao_contatar', formato: 'texto', objetivo: 'encerrar com respeito', acao: 'Marcar "não contatar" e não mandar mais nada comercial.', pt: 'Entendido, obrigado por avisar. Não vou mais te mandar mensagens. Tudo de bom!', en: 'Understood, thanks for letting me know. I won’t message you again. All the best!', es: 'Entendido, gracias por avisar. No te escribiré más. ¡Éxitos!' },
    sem_interesse: { etapa: 'perdido', formato: 'texto', objetivo: 'encerrar sem insistir', acao: 'Agradecer e encerrar; registrar o motivo da perda.', pt: 'Tranquilo, obrigado pela resposta! Se um dia precisar, é só chamar.', en: 'No problem, thanks for replying! If you ever need it, just reach out.', es: '¡Tranquilo, gracias por responder! Si algún día lo necesitas, me escribes.' },
    preco: { etapa: 'conversa', formato: 'texto', objetivo: 'dimensionar o escopo antes do valor', acao: 'Responder sem fugir do preço e fazer uma pergunta de escopo.', pt: 'Depende do que você precisa: temos opção a partir de [valor da tabela]. Pra te passar certinho: você quer uma página mais direta ou algo com mais seções?', en: 'It depends on what you need: options start at [price from the table]. To give you the exact number: do you want a simple one-page site or something with more sections?', es: 'Depende de lo que necesites: hay opciones desde [valor de la tabla]. Para darte el valor exacto: ¿quieres una página más directa o algo con más secciones?' },
    ja_tem: { etapa: 'conversa', formato: 'texto', objetivo: 'achar uma melhoria específica sem desqualificar', acao: 'Respeitar o site atual e perguntar o que ainda não resolve.', pt: 'Legal, então vocês já têm uma base! Tem alguma coisa nele que hoje não te ajuda como você gostaria, tipo [ponto específico]?', en: 'Nice, so you already have a base! Is there anything about it that isn’t helping the way you’d like, like [specific point]?', es: '¡Bien, ya tienen una base! ¿Hay algo en él que hoy no te ayude como te gustaría, como [punto específico]?' },
    caro: { etapa: 'negociacao', formato: 'audio', objetivo: 'entender a objeção sem dar desconto', acao: 'Validar a preocupação, explicar o que está incluído e oferecer um passo menor (sem desconto automático).', pt: 'Entendo, faz sentido olhar com cuidado. Nesse valor já entra [o que está incluído]. Se fizer mais sentido, dá pra começar pela opção mais direta. O que pesa mais pra você hoje?', en: 'I get it, it makes sense to look carefully. That price already includes [what is included]. If it fits better, we can start with the simpler option. What matters most to you right now?', es: 'Te entiendo, tiene sentido mirarlo con calma. Ese valor ya incluye [lo que está incluido]. Si te sirve más, podemos empezar por la opción más directa. ¿Qué te pesa más hoy?' },
    pensar: { etapa: 'followup_futuro', formato: 'texto', objetivo: 'combinar uma retomada sem pressão', acao: 'Concordar e combinar quando retomar; criar um lembrete.', pt: 'Claro, sem pressa! Quer que eu te chame [dia combinado] pra gente ver juntos?', en: 'Sure, no rush! Would it be okay if I check back with you [agreed day]?', es: '¡Claro, sin prisa! ¿Te parece si te escribo [día acordado] para verlo juntos?' },
    positivo: { etapa: 'interessado', formato: 'texto', objetivo: 'mostrar o exemplo e entender a necessidade', acao: 'Mandar o exemplo/prévia e uma pergunta sobre o objetivo.', pt: 'Ótimo! Te mando aqui: [link do exemplo]. Hoje o que mais te ajudaria: receber mais contatos ou explicar melhor os serviços?', en: 'Great! Here it is: [example link]. What would help you most right now: getting more inquiries or explaining your services better?', es: '¡Genial! Te lo mando: [link del ejemplo]. ¿Qué te ayudaría más hoy: recibir más contactos o explicar mejor tus servicios?' },
    outro: { etapa: 'conversa', formato: 'texto', objetivo: 'entender o que a pessoa quis dizer', acao: 'Responder em palavras simples e fazer uma pergunta só.', pt: '[resposta curta ao que a pessoa disse] Posso te perguntar uma coisa rápida: [uma pergunta]?', en: '[short reply to what they said] Can I ask you one quick thing: [one question]?', es: '[respuesta corta a lo que dijo] ¿Te puedo preguntar algo rápido: [una pregunta]?' },
  };
  function recomendacaoModelo(l, textoCliente) {
    const tipo = classificarResposta(textoCliente), m = MODELOS_RESP[tipo], lg = idiomaDe(l);
    return { tipo, rec: { analise: `Leitura por regras (sem IA): resposta do tipo "${tipo.replace('_', ' ')}". Confira antes de mandar.`, proximaAcao: m.acao, mensagem: m[lg] || m.pt, formato: m.formato, objetivo: m.objetivo, etapaSugerida: m.etapa, aviso: 'modelo editável: troque os campos entre colchetes' } };
  }

  /* ---------- resumo executivo ---------- */
  function resumoExecutivo(l, quando = new Date(), opts = {}) {
    const d = l?.cc?.dossie || {}, n = nota(l, quando), rec = recomendarPacote(l, quando, opts), et = etapaDe(l);
    const sabemos = CAMPOS_DOSSIE.filter((c) => sabe(d, c.id)).map((c) => `${c.nome}: ${d[c.id].valor}`);
    const falta = CAMPOS_DOSSIE.filter((c) => !sabe(d, c.id)).map((c) => c.nome);
    const perg = proximaPerguntaOrcamento(d, idiomaDe(l));
    let estrategia;
    if (!podeContatar(l)) estrategia = 'Não contatar: nenhuma ação comercial.';
    else if (et === 'aguardando_pagamento') estrategia = 'Fechamento: confirmar escopo, valor e forma de pagamento; mandar Pix ou link salvo.';
    else if (prontoParaProposta(l)) estrategia = `Apresentar o pacote ${rec.nome} (${rec.preco != null ? fmtMoeda(rec.preco, rec.moeda) : 'valor a confirmar'}) com escopo, prazo e pagamento.`;
    else if (ordem(et) <= ordem('audio_pendente')) estrategia = 'Primeiro contato: gravar o áudio curto com um detalhe real da empresa.';
    else if (perg) estrategia = `Descobrir ${falta.slice(0, 2).join(' e ').toLowerCase() || 'o que falta'} com uma pergunta por vez: "${perg.texto}"`;
    else estrategia = 'Seguir a conversa com uma mensagem por vez e levar para a proposta.';
    return {
      quemE: [l?.nome, l?.categoria, l?.cidade].filter(Boolean).join(' · ') + (l?.siteTipo === 'tem' ? ' · tem site' : l?.siteTipo ? ' · sem site próprio' : ''),
      precisa: valorDe(d, 'necessidade'), sabemos, falta,
      investimento: valorDe(d, 'orcamento'), urgencia: valorDe(d, 'urgencia'),
      objecao: (d.objecoes || []).map((o) => o.valor).join('; ') || NS,
      estrategia, proximaMensagem: l?.cc?.ultimaRec?.mensagem || (ordem(et) <= ordem('audio_pendente') ? l?.cc?.roteiro?.texto : '') || '—',
      nota: n.nota, temperatura: n.temperatura, pacote: rec,
    };
  }

  /* ---------- OPORTUNIDADES (novos leads, filtro cirúrgico da Nexo) ----------
     Só quem ainda não foi contatado, com WhatsApp/telefone válido e gargalo visível (sem site próprio).
     Os outros critérios só pontuam se o dado existir no lead; nada é suposto. */
  const EXCLUIDOS = /geraal|grl\s*masso|\blucas\b|priscill?a|emp[oó]rio\s+com\s+arte/i;
  const TICKET = /cl[ií]nica|odonto|dent|est[eé]tica|harmoniza|advoga|advocacia|jur[ií]dic|imobili|constru|arquitet|engenh|contab|energia solar|solar|ar[- ]condicionado|climatiza|piscina|veterin|fisioter|psic[oó]log|nutri|dermat|oftalm|ortoped|m[eé]dic|laborat|buffet|eventos|marcenaria|planejad|vidra[cç]aria|serralheria|automotiv|funilaria|estofa|reforma|pilates|studio|spa\b|cerimonial|fot[oó]graf/i;
  function naoContatado(l) {
    if (!l || l.abordadoEm || l.respondeuEm || l.pessoaRespondeu === true || l.cc?.audioEnviadoEm || l.cc?.ultimoContatoEm) return false;
    if ((l.conversa || []).some((m) => m && m.papel === 'eu')) return false;
    if (l.stage && l.stage !== 'base') return false;
    return NAO_ABORDADO.includes(etapaDe(l));
  }
  function filtroCirurgico(l) {
    const c = [];
    const fotos = Array.isArray(l?.fotos) ? l.fotos.length : 0, rev = Number(l?.reviews) || 0, nota = Number(l?.rating) || 0;
    if (l?.marcaCuidada === true || fotos >= 3) c.push({ id: 'marca', nome: 'Marca cuidada', ev: l?.marcaCuidada === true ? 'marcado pelo operador' : `${fotos} fotos no perfil` });
    if (rev >= 30 && nota >= 4.3) c.push({ id: 'caixa', nome: 'Prova de caixa', ev: `${String(nota).replace('.', ',')}★ com ${rev} avaliações` });
    if (l?.siteTipo === 'sem' || l?.siteTipo === 'social') c.push({ id: 'gargalo', nome: 'Gargalo visível', ev: l.siteTipo === 'social' ? 'só Instagram/link, sem site próprio' : 'sem site próprio no Google' });
    if (TICKET.test(`${l?.categoria || ''} ${l?.tipoGoogle || ''}`)) c.push({ id: 'ticket', nome: 'Ticket médio/alto', ev: l.categoria || l.tipoGoogle });
    if (l?.donoDecide === true || l?.cc?.dossie?.decisor?.valor === 'sim') c.push({ id: 'dono', nome: 'Dono decide', ev: 'confirmado' });
    const gargalo = c.some((x) => x.id === 'gargalo'), outros = c.filter((x) => x.id !== 'gargalo').length;
    const t = temperaturaLead(l);
    return { criterios: c, pontos: c.length, passa: gargalo && outros >= 1, temperatura: t.temperatura, motivo: t.motivo };
  }
  /* temperatura com sinais reais e verificáveis (dono, 18/12): QUENTE = sem site próprio + WhatsApp celular + (nota ≥ 4,5 com ≥ 100 avaliações,
     ou ticket alto com ≥ 40 avaliações); MORNO = sem site + WhatsApp celular + nota ≥ 4,3 (volume menor) ou só Instagram/link; FRIO = o resto.
     Lead da fila do minerador (bot/data/fila-audio.json) já traz temperatura e motivo: valem os dele. */
  const curto = (m, n = 110) => { const p = String(m || '').split(/\s*;\s*/).filter(Boolean); let t = p[0] || ''; if (p[1] && (t + ' · ' + p[1]).length <= n) t += ' · ' + p[1]; return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  /* selo "Ticket alto" (só informa): o campo `ticket` do arquivo da fila do áudio manda; sem ele, o mesmo TICKET da temperatura; sem dado, sem selo */
  const ticketAlto = (l) => (l?.ticket ? l.ticket === 'alto' : TICKET.test(`${l?.categoria || ''} ${l?.tipoGoogle || ''}`));
  function temperaturaLead(l) {
    if (['quente', 'morno', 'frio'].includes(l?.temperatura)) return { temperatura: l.temperatura, motivo: curto(l.motivo), fonte: 'arquivo' };
    const sem = l?.siteTipo === 'sem', social = l?.siteTipo === 'social', num = numeroWa(l).num || '';
    const cel = l?.mobile === true || /^55\d{2}9\d{8}$/.test(num);
    const nota = Number(l?.rating) || 0, rev = Number(l?.reviews) || 0, ticket = TICKET.test(`${l?.categoria || ''} ${l?.tipoGoogle || ''}`);
    const m = [social ? 'só Instagram/link, sem site' : sem ? 'sem site próprio' : 'tem site', rev ? `${String(nota).replace('.', ',')}★ (${rev})` : 'sem avaliações', ticket ? 'ticket alto' : '', cel ? 'WhatsApp celular' : 'sem celular'].filter(Boolean).join(' · ');
    if (!(sem || social) || !cel) return { temperatura: 'frio', motivo: m };
    if ((nota >= 4.5 && rev >= 100) || (ticket && rev >= 40)) return { temperatura: 'quente', motivo: m };
    if (nota >= 4.3 || social) return { temperatura: 'morno', motivo: m };
    return { temperatura: 'frio', motivo: m };
  }
  function cardOportunidade(l, quando = new Date(), opts = {}) {
    const fc = filtroCirurgico(l), rec = recomendarPacote(l, quando, opts);
    const desempate = Math.min(0.9, (Number(l?.reviews) || 0) / 1000);
    return {
      id: l.id, nome: l.nome, nicho: l.categoria || '', cidade: l.cidade || '', telefone: l.telefone || ('+' + numeroWa(l).num),
      temperatura: fc.temperatura, nota: Math.round((fc.pontos * 2 + desempate) * 10) / 10,
      valor: rec.preco, moeda: rec.moeda, pacote: rec.nome, valorTxt: rec.preco != null ? fmtMoeda(rec.preco, rec.moeda) : 'a confirmar',
      motivoCurto: fc.motivo, motivo: l.temperatura && l.motivo ? curto(l.motivo) : fc.criterios.find((x) => x.id === 'gargalo')?.ev + (fc.criterios.find((x) => x.id === 'caixa') ? ' · ' + fc.criterios.find((x) => x.id === 'caixa').ev : ''),
      tags: fc.criterios.map((x) => x.nome), link: linkWa(l),
    };
  }
  function oportunidadesNovas(leads, { temperatura = '', quando = new Date(), opts } = {}) {
    const vistos = new Set(), out = [];
    for (const l of leads || []) {
      if (!l || !l.id || vistos.has(l.id)) continue; vistos.add(l.id);
      if (EXCLUIDOS.test(`${l.nome || ''} ${l.contato || ''}`)) continue;
      if (!podeContatar(l) || !naoContatado(l) || !numeroWa(l).num) continue;
      if (!filtroCirurgico(l).passa) continue;
      const c = cardOportunidade(l, quando, typeof opts === 'function' ? opts(l) : opts || {});
      if (temperatura && c.temperatura !== temperatura) continue;
      out.push(c);
    }
    return out.sort((a, b) => b.nota - a.nota || a.nome.localeCompare(b.nome));
  }

  /* ---------- SCRIPT DE VENDAS FINAL (docs/script-vendas-final-2026-12-18.md) ----------
     2 fluxos × 5 etapas: 1 Áudio → 2 Necessidade → 3 Investimento → 4 Prévia + CTA → 5 Fechamento. Por enquanto só Brasil (pt).
     As palavras variam um pouco por lead (determinístico pelo id, contra ban); o contexto e a ordem dos blocos nunca mudam. */
  const SCRIPT_VERSAO = 2;
  const ORIGEM_INBOUND = /^(quiz|site|anuncio|indicacao|inbound)$/;
  function fluxoDe(l) {
    const f = l?.cc?.fluxo || l?.fluxo;
    if (f === 'inbound' || f === 'ativo') return f;
    return ORIGEM_INBOUND.test(norm(l?.origem)) ? 'inbound' : 'ativo';
  }
  /* só Brasil por enquanto: mercado br e telefone +55 */
  const ehBrasil = (l) => (l?.mercado || 'br') === 'br' && /^55\d{10,11}$/.test(numeroWa(l).num || '');
  function hashId(s) { let h = 2166136261; for (const c of String(s || '')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const escolher = (id, bloco, ops) => ops[hashId(id + ':' + bloco) % ops.length];
  /* [observação verdadeira]: só com dado real do lead (observação do operador, nota/avaliações, sem site/só Instagram, nicho) */
  function observacaoVerdadeira(l) {
    const op = txt(l?.cc?.observacao, 160).replace(/[.!]+$/, '');
    if (op) return /^que\b/i.test(op) ? op : 'que ' + op.charAt(0).toLowerCase() + op.slice(1);
    const rev = Number(l?.reviews) || 0, nota = Number(l?.rating) || 0;
    const boa = rev >= 10 && nota >= 4 ? `${String(nota).replace('.', ',')} estrelas no Google` : '';
    const gargalo = l?.siteTipo === 'social' ? 'só o Instagram, sem site próprio' : l?.siteTipo === 'sem' ? 'nenhum site próprio' : '';
    if (boa && gargalo) return `que vocês têm ${boa}, mas ${gargalo}`;
    if (boa) return `que vocês têm ${boa}`;
    if (gargalo) return l.siteTipo === 'social' ? 'que vocês aparecem só pelo Instagram, sem site próprio' : 'que não aparece um site próprio de vocês no Google';
    const nicho = txt(l?.categoria, 50).toLowerCase();
    return nicho ? `que vocês trabalham com ${nicho}${l?.cidade ? ' em ' + txt(l.cidade, 40) : ''}` : '';
  }
  /* [nome]: nome do contato se existir; senão some ", [nome]" sem deixar vírgula sobrando */
  function aplicarNome(t, contato) {
    const n = txt(contato, 40);
    return n ? String(t).replace(/\[nome\]/gi, n) : String(t).replace(/,?\s*\[nome\]\s*,?/gi, ',').replace(/(Oi|Olá),(\s*tudo)/g, '$1,$2').replace(/,\s*,/g, ',').replace(/(Oi|Olá),\s*(?=[A-Z])/g, '$1! ').replace(/\s+,/g, ',');
  }
  const AUDIO = {
    ativo: [
      ['saudacao', ['Oi, [nome], tudo bem?', 'Oi, [nome], tudo certo?', 'Olá, [nome], tudo bem?']],
      ['quem', ['Aqui é [seu nome], da Nexo Digital.', 'Quem fala é [seu nome], da Nexo Digital.']],
      ['observacao', ['Vi a [empresa] e percebi [observação verdadeira].', 'Dei uma olhada na [empresa] e reparei [observação verdadeira].']],
      ['problema', ['Quando alguém procura uma empresa como a de vocês e não acha rápido os serviços e onde pedir orçamento, pode acabar indo para outra opção.',
        'Se alguém procura uma empresa como a de vocês e não encontra rápido os serviços e onde pedir orçamento, pode acabar indo para outra opção.']],
      ['ressalva', ['Em alguns cenários, estudos apontam perdas de até 30%, conforme a referência utilizada.', 'Em alguns cenários, estudos apontam até 30% de oportunidades perdidas, conforme a referência utilizada.']],
      ['solucao', ['A gente cria páginas que apresentam melhor a empresa e transformam o interesse em contato.', 'A gente cria páginas pra isso: apresentar melhor a empresa e transformar o interesse em contato.']],
      ['retorno', ['E, dependendo do valor de cada novo cliente, um ou dois clientes podem pagar o investimento.', 'E, dependendo do valor de cada novo cliente, um ou dois clientes já podem pagar o investimento.']],
      ['cta', ['Posso te fazer duas perguntas rápidas e te mostrar uma ideia?', 'Posso te fazer duas perguntinhas rápidas e te mostrar uma ideia?', 'Posso te fazer duas perguntas rápidas e depois te mostrar uma ideia?']],
    ],
    inbound: [
      ['saudacao', ['Oi, [nome], tudo bem?', 'Oi, [nome], tudo certo?', 'Olá, [nome], tudo bem?']],
      ['quem', ['Aqui é [seu nome], da Nexo Digital.', 'Quem fala é [seu nome], da Nexo Digital.']],
      ['contexto', ['Vi que você chamou a gente querendo saber sobre um site.', 'Vi que você chamou a gente pra saber sobre um site.']],
      ['problema', ['Sem uma presença digital bem estruturada, a empresa pode perder oportunidades, porque o cliente não encontra os serviços ou não sabe onde pedir orçamento.',
        'Uma empresa sem presença digital bem estruturada pode perder oportunidades: o cliente não acha os serviços ou não sabe onde pedir orçamento.']],
      ['ressalva', ['Em determinados contextos, esse impacto pode chegar a até 30%, conforme a referência utilizada.', 'Em alguns contextos, esse impacto pode chegar a até 30%, conforme a referência utilizada.']],
      ['solucao', ['Nosso trabalho é organizar isso numa página que apresente bem sua empresa e facilite o contato.', 'A gente organiza isso numa página que apresenta bem sua empresa e facilita o contato.']],
      ['retorno', ['E, dependendo do ticket do negócio, um ou dois novos clientes podem pagar o investimento.', 'E, dependendo do ticket do negócio, um ou dois novos clientes já podem pagar o investimento.']],
      ['cta', ['Quero entender seu caso: você está começando do zero ou já tem um site?', 'Pra eu entender seu caso: você está começando do zero ou já tem um site?']],
    ],
  };
  /* trechos que não podem sumir de jeito nenhum (ressalvas do script) */
  const RESSALVAS = {
    ativo: [['"em alguns cenários"', /em alguns cen[aá]rios/i], ['"conforme a referência utilizada"', /conforme a refer[eê]ncia utilizada/i], ['"dependendo do valor de cada novo cliente"', /dependendo do valor de cada novo cliente/i]],
    inbound: [['"conforme a referência utilizada"', /conforme a refer[eê]ncia utilizada/i], ['"dependendo do ticket do negócio"', /dependendo do ticket do neg[oó]cio/i]],
  };
  function roteiroScript(l, { operador = '', fluxo = fluxoDe(l), paraIA = false } = {}) {
    const id = l?.id || l?.nome || '', obs = observacaoVerdadeira(l);
    const partes = AUDIO[fluxo === 'inbound' ? 'inbound' : 'ativo'].map(([bloco, ops]) => {
      if (bloco === 'observacao' && !obs) return escolher(id, bloco, ['Vi a [empresa] aqui.', 'Dei uma olhada na [empresa].']);
      return escolher(id, bloco, ops);
    });
    let t = partes.join(' ').replace(/\[empresa\]/g, txt(l?.nome, 80) || 'empresa de vocês').replace(/\[observação verdadeira\]/g, obs);
    if (operador) t = t.replace(/\[seu nome\]/g, operador);
    return paraIA ? t : aplicarNome(t, l?.contato);
  }
  function conferirScript(texto, fluxo = 'ativo') {
    const t = String(texto || ''), falta = [];
    for (const [nome, re] of RESSALVAS[fluxo === 'inbound' ? 'inbound' : 'ativo']) if (!re.test(t)) falta.push('ressalva ' + nome);
    if (!/Nexo Digital/i.test(t)) falta.push('identificação (Nexo Digital)');
    if (!/\?\s*$/.test(t.trim())) falta.push('pergunta final (CTA)');
    return { ok: !falta.length, falta };
  }
  /* biblioteca das etapas 2–5 e objeções (texto do script, copiar com um clique) */
  const BIBLIOTECA = {
    ativo: [
      { etapa: 2, nome: 'Necessidade', itens: [
        ['Pergunta', 'Hoje vocês recebem mais clientes pelo Instagram, indicação ou já têm um site trazendo contatos?'],
        ['Se já tem site', 'Boa. Então talvez seja uma melhoria, não começar do zero. O que você mais gostaria que funcionasse melhor nele?'],
        ['Se não tem site', 'Entendi. E hoje vocês sentem falta de um lugar onde a pessoa consiga conhecer os serviços e pedir orçamento com facilidade?']] },
      { etapa: 3, nome: 'Investimento', itens: [
        ['Pergunta', 'Perfeito. Pra eu pensar numa estrutura que faça sentido e já adaptar a prévia ao que vocês precisam, quanto você imaginaria investir em algo assim? Pode ser uma faixa aproximada mesmo.'],
        ['Se não sabe', 'Tranquilo. Você imaginava algo mais enxuto, só com o essencial, ou uma estrutura mais completa? Assim consigo te mostrar algo dentro da realidade de vocês.']] },
      { etapa: 4, nome: 'Prévia + CTA', itens: [
        ['Prévia', 'Preparei uma ideia pensando na [empresa], olha só: [LINK DA PRÉVIA]. A proposta é deixar os serviços mais claros, destacar os diferenciais e facilitar o pedido de orçamento. O que achou? Você se vê usando uma estrutura assim na empresa?']] },
      { etapa: 5, nome: 'Fechamento', itens: [
        ['Proposta', 'Que bom que gostou! Pelo que conversamos, eu seguiria com [escopo recomendado], por [valor], incluindo [entregáveis principais], com prazo estimado de [prazo]. Considerando o valor de um novo cliente para vocês, um ou dois novos clientes podem cobrir esse investimento, desde que a conta faça sentido com o ticket e a margem do negócio. Faz sentido começarmos? Se estiver tudo certo, te envio o resumo e o link de pagamento.'],
        ['Se achar caro', 'Entendo. Posso ajustar o escopo e priorizar o que mais importa agora, sem comprometer o essencial. Você prefere uma versão inicial mais enxuta?']] },
    ],
    inbound: [
      { etapa: 2, nome: 'Necessidade', itens: [
        ['Pergunta', 'Legal! E qual é o principal objetivo desse site: apresentar a empresa, divulgar os serviços, receber pedidos de orçamento ou gerar agendamentos?'],
        ['Se já tem site', 'Legal! Me passa o endereço do site de vocês? E o que você gostaria de melhorar nele?']] },
      { etapa: 3, nome: 'Investimento', itens: [
        ['Pergunta', 'Perfeito. Pra eu adaptar a estrutura e a prévia ao que você está buscando, quanto você imaginava investir nesse projeto? Pode me falar uma média ou faixa, sem compromisso.'],
        ['Se não sabe', 'Sem problema. Você está pensando em algo mais básico e direto ou numa estrutura mais completa, com várias seções e recursos?']] },
      { etapa: 4, nome: 'Prévia + CTA', itens: [
        ['Prévia', 'Montei uma referência pra você visualizar como seu site poderia ficar: [LINK DA PRÉVIA]. Pensei numa estrutura focada em [objetivo que o cliente mencionou], com os serviços bem apresentados e o contato fácil de encontrar. Gostou dessa direção? Quer que eu adapte essa ideia para a sua empresa?']] },
      { etapa: 5, nome: 'Fechamento', itens: [
        ['Proposta', 'Perfeito! Então minha recomendação é seguir com [escopo], por [valor], incluindo [entregáveis], com prazo estimado de [prazo]. A ideia é que o site ajude a empresa a apresentar melhor o que oferece e facilite a chegada de novos contatos. Se um ou dois novos clientes cobrirem o investimento, como pode acontecer dependendo do ticket e da margem, o projeto já pode se pagar. Vamos colocar isso em prática? Posso te enviar o resumo e o link de pagamento.'],
        ['Se ainda está avaliando', 'Claro. O que falta pra você se sentir seguro pra avançar: ajustar o escopo, entender melhor o que está incluído ou avaliar o investimento?']] },
    ],
    objecoes: [
      ['Está caro', 'Entendo. Podemos ajustar a estrutura ao investimento que você tinha em mente. O que é indispensável ter nessa primeira versão?'],
      ['Já tenho Instagram', 'Ótimo, não é pra substituir o Instagram. É pra ter um espaço próprio que organize os serviços, passe confiança e facilite o orçamento.'],
      ['Já tenho site', 'Perfeito. Me manda o link e eu vejo se faz sentido melhorar algo ou se você já está bem atendido.'],
      ['Vou pensar', 'Claro. Só pra eu não ficar supondo: sua dúvida é mais sobre o investimento ou sobre o que a gente entregaria?'],
      ['Não sei se funciona', 'Justo. O site não garante vendas sozinho. Ele melhora a apresentação e o caminho até o contato; oferta, divulgação e atendimento também contam.'],
      ['Não sei quanto investir', 'Sem problema. Posso te mostrar uma opção essencial e outra mais completa, e você avalia qual faz sentido.'],
      ['Um ou dois clientes pagam mesmo?', 'Depende do ticket e da margem. Se você me disser quanto costuma sobrar por cliente novo, fazemos essa conta juntos, sem prometer resultado.'],
    ],
  };
  function bibliotecaDe(l) {
    const fluxo = fluxoDe(l), emp = txt(l?.nome, 80);
    const tr = (t) => (emp ? t.replace(/\[empresa\]/g, emp) : t);
    return { fluxo, etapas: BIBLIOTECA[fluxo].map((e) => ({ ...e, itens: e.itens.map(([rotulo, texto]) => ({ rotulo, texto: tr(texto) })) })), objecoes: BIBLIOTECA.objecoes.map(([rotulo, texto]) => ({ rotulo, texto })) };
  }
  /* fechamento do robô (etapa 5) com os valores reais preenchidos: mostrado ao operador antes de confirmar */
  function mensagemFechamentoScript(fluxo, { escopo, valor, moeda = 'BRL', prazo, entregaveis, link } = {}) {
    const v = Number(valor) > 0 ? fmtMoeda(Number(valor), moeda) : '[valor]';
    const e = txt(escopo, 120) || '[escopo]', p = txt(prazo, 60) || '[prazo]', inc = txt(entregaveis, 200);
    const base = fluxo === 'inbound'
      ? `Perfeito! Então minha recomendação é seguir com ${e}, por ${v}${inc ? ', incluindo ' + inc : ''}, com prazo estimado de ${p}. A ideia é que o site ajude a empresa a apresentar melhor o que oferece e facilite a chegada de novos contatos. Se um ou dois novos clientes cobrirem o investimento, como pode acontecer dependendo do ticket e da margem, o projeto já pode se pagar. Vamos colocar isso em prática?`
      : `Que bom que gostou! Pelo que conversamos, eu seguiria com ${e}, por ${v}${inc ? ', incluindo ' + inc : ''}, com prazo estimado de ${p}. Considerando o valor de um novo cliente para vocês, um ou dois novos clientes podem cobrir esse investimento, desde que a conta faça sentido com o ticket e a margem do negócio. Faz sentido começarmos?`;
    return base + (link ? `\nSe estiver tudo certo, o link de pagamento é este: ${link}` : '\nSe estiver tudo certo, te envio o resumo e o link de pagamento.');
  }

  /* ---------- RODADAS (quem gravar e quando) ----------
     Padrão: 5 rodadas × 4 leads = 20/dia. Nada antes das 7h nem a partir das 18h; domingo não tem rodada. Horário de Brasília. */
  const RODADAS_PADRAO = ['08:00', '09:30', '11:00', '13:30', '15:30'], POR_RODADA_PADRAO = 4;
  function validarHorarios(lista) {
    const ok = [], invalidos = [];
    for (const h0 of Array.isArray(lista) ? lista : String(lista || '').split(/[\s,;]+/)) {
      const h = String(h0 || '').trim(); if (!h) continue;
      const m = /^(\d{1,2})(?::|h)?(\d{2})?$/.exec(h); const hh = m ? Number(m[1]) : -1, mm = m ? Number(m[2] || 0) : -1;
      if (!m || mm > 59 || hh < 7 || hh >= 18) { invalidos.push(h); continue; }
      ok.push(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
    }
    return { ok: [...new Set(ok)].sort(), invalidos };
  }
  const diaSemana = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay();
  const somaDias = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  /* próximo dia com rodada depois de hoje (domingo pula para segunda) */
  function proximoDiaUtil(agora = new Date()) { let d = somaDias(diaISO(agora), 1); if (diaSemana(d) === 0) d = somaDias(d, 1); return d; }
  /* itens já ordenados (pendentes primeiro); um lead só aparece uma vez */
  function montarRodadas(pendentes, cards, { horarios = RODADAS_PADRAO, porRodada = POR_RODADA_PADRAO, dia } = {}) {
    const hs = validarHorarios(horarios).ok, n = Math.max(1, Math.min(20, Number(porRodada) || POR_RODADA_PADRAO));
    if (dia && diaSemana(dia) === 0) return { dia, rodadas: [], total: 0, aviso: 'domingo não tem rodada' };
    const vistos = new Set(), fila = [];
    for (const [origem, arr] of [['pendente', pendentes], ['card', cards]]) for (const x of arr || []) {
      if (!x || !x.id || vistos.has(x.id)) continue; vistos.add(x.id); fila.push({ id: x.id, nome: x.nome || x.id, origem });
    }
    const rodadas = hs.map((hora, i) => ({ hora, itens: fila.slice(i * n, i * n + n) })).filter((r) => r.itens.length);
    return { dia, rodadas, total: rodadas.reduce((s, r) => s + r.itens.length, 0) };
  }

  /* ---------- robô local: POST /script/iniciar e fila quando ele estiver desligado ----------
     Para o robô local pode ir telefone (é ele quem manda as etapas 2–5); para a IA, nunca. */
  function payloadIniciar(l, { roteiro, audioEnviadoEm = new Date().toISOString(), fluxo = fluxoDe(l) } = {}) {
    const n = numeroWa(l).num || '';
    return { id: l.id, nome: l.nome || '', wa: l.wa || (n ? n + '@c.us' : ''), telefone: l.telefone || (n ? '+' + n : ''), categoria: l.categoria || '', cidade: l.cidade || '',
      siteTipo: l.siteTipo || '', site: l.site || '', rating: l.rating ?? null, reviews: l.reviews ?? null, endereco: l.endereco || '', maps: l.maps || '', contato: l.contato || '',
      fluxo, audioEnviadoEm, roteiro: String(roteiro ?? l?.cc?.roteiro?.texto ?? '') };
  }
  /* fila local: um item por lead (o mais novo substitui) */
  function enfileirar(fila, p) { const f = (Array.isArray(fila) ? fila : []).filter((x) => x && x.id !== p.id); f.push({ ...p, enfileiradoEm: new Date().toISOString() }); return f; }

  /* estado inicial da configuração (lv2_cc) */
  const configInicial = () => ({ v: 1, operador: '', etapas: {}, followupDias: 2, rodadas: RODADAS_PADRAO.slice(), porRodada: POR_RODADA_PADRAO });

  const API = { NS, FIM_PROMO, ETAPAS, IDS, TIPOS_HIST, CAMPOS_DOSSIE, PERGUNTAS_ORC, TONS, PLATAFORMAS, MOEDAS, NOME_IDIOMA, SISTEMA, NAO_ABORDADO,
    diaISO, nomeEtapa, ordem, podeContatar, etapaDe, mudarEtapa, idiomaDe, paisDe, origemDe, numeroWa, linkWa,
    novoHist, addHist, historicoRelevante, sanitizarParaIA, promptSemDadoPessoal, dadosPublicos,
    estimarSegundos, verificarTexto, lerValorMonetario, aplicarDossie, sabe, valorDe,
    tabelaPrecos, recomendarPacote, nota, proximaPerguntaOrcamento, prontoParaProposta, oportunidades, kpis, filtrar,
    followupsPendentes, novoFollowup, normalizarLink, sugerirLink, fmtMoeda, mensagemFechamento,
    roteiroModelo, promptRoteiro, promptResposta, lerRoteiroIA, lerRecomendacaoIA, classificarResposta, recomendacaoModelo, resumoExecutivo, configInicial,
    EXCLUIDOS, naoContatado, filtroCirurgico, temperaturaLead, ticketAlto, cardOportunidade, oportunidadesNovas,
    SCRIPT_VERSAO, fluxoDe, ehBrasil, observacaoVerdadeira, aplicarNome, roteiroScript, conferirScript, bibliotecaDe, mensagemFechamentoScript,
    RODADAS_PADRAO, POR_RODADA_PADRAO, validarHorarios, proximoDiaUtil, montarRodadas, payloadIniciar, enfileirar };
  raiz.AtLogica = API;
})(typeof window !== 'undefined' ? window : globalThis);
