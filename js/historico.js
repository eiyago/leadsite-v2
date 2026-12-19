'use strict';
/* LeadSite V2 — histórico global contra repetição (puro: sem DOM e sem rede; testes em tests/historico.test.mjs).
   Junta o CRM deste aparelho e o GET /historico do robô. Um lead já tocado em qualquer canal (áudio, WhatsApp 01/02,
   TXT frio, Instagram) nunca volta a aparecer como novo. Chaves: pid:<id>, tel:<DDD+8 últimos>, dom:<domínio>, ig:<perfil>. */
(function (raiz) {
  const EXCLUIDOS = /geraal|grl\s*masso|\blucas\b|priscill?a|emp[oó]rio\s+com\s+arte/i; // nunca contato (pedido do dono)
  const VELHO_MS = 6 * 36e5; // leitura do robô com mais de 6 h não confirma nada
  const dig = (s) => String(s || '').replace(/\D/g, '');
  function telChave(t) {
    let d = dig(t); if (d.startsWith('55') && (d.length === 12 || d.length === 13)) d = d.slice(2);
    return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : '';
  }
  function dominio(u) {
    const m = /^(?:https?:\/\/)?(?:www\.)?([^/?#\s]+)/i.exec(String(u || '').trim()); const h = (m?.[1] || '').toLowerCase();
    return !h || !h.includes('.') || /instagram|facebook|linktr|wa\.me|whatsapp|google|bio\.link|beacons|ifood|goo\.gl/.test(h) ? '' : h;
  }
  function insta(l) {
    const m = /instagram\.com\/([A-Za-z0-9_.]+)/i.exec(`${l?.instagram || ''} ${l?.site || ''}`) || /^@?([A-Za-z0-9_.]{2,30})$/.exec(String(l?.instagram || '').trim());
    return m ? m[1].toLowerCase() : '';
  }
  function chaves(l) {
    if (!l) return [];
    const t = telChave(l.wa || l.telDigits || l.telefone), d = dominio(l.site), g = insta(l);
    return [l.id && 'pid:' + l.id, t && 'tel:' + t, d && 'dom:' + d, g && 'ig:' + g].filter(Boolean);
  }
  /* o que o CRM deste aparelho sabe (nunca muda o lead) */
  function contatoCRM(l) {
    if (!l) return false;
    if (l.primeiroAudioEm || l.abordadoEm || l.respondeuEm || l.pessoaRespondeu === true || l.txt?.chamadoEm || l.igInicio) return true;
    if (l.cc?.audioEnviadoEm || l.cc?.ultimoContatoEm || l.cc?.etapa === 'audio_enviado') return true;
    if (['abordado', 'followup', 'agendado', 'convertido', 'perdido'].includes(l.stage)) return true;
    if (['contatado', 'respondeu', 'interessado', 'previa', 'proposta', 'sem_interesse'].includes(l.status)) return true; // status do app (js/status.js); outros valores (ex.: 'pendente' da fila do minerador) não contam
    return (l.conversa || []).some((m) => m && m.papel === 'eu');
  }
  const naoContatarCRM = (l) => !!(l && (l.cc?.naoContatar || l.naoContatar || l.etapaRobo === 'optout' || l.cc?.etapa === 'nao_contatar' || l.status === 'nao_contatar'));
  const clienteCRM = (l) => !!(l && (l.stage === 'convertido' || l.status === 'cliente' || l.cc?.etapa === 'fechado' || l.pagamento === 'confirmado'));
  const PESO = { nao_contatar: 4, cliente: 3, ja_abordado: 2, reservado: 1 };
  /* já respondeu (só o que o app registrou: status, respondeuEm ou mensagem do lead na conversa) */
  const respondeuCRM = (l) => !!(l && (l.respondeuEm || ['respondeu', 'interessado', 'previa', 'proposta', 'sem_interesse'].includes(l.status) || (l.conversa || []).some((m) => m && (m.papel === 'lead' || m.papel === 'cliente'))));

  /* índice: chave → { tipo, fonte, nome, em } (o tipo mais forte vence) */
  function indexar({ crm = {}, robo = null } = {}) {
    const idx = new Map();
    const por = (k, tipo, fonte, nome, em, resp) => { const a = idx.get(k); if (!a || PESO[tipo] > PESO[a.tipo]) idx.set(k, { tipo, fonte, nome, em: em || null, resp: !!(resp || a?.resp) }); else if (resp) a.resp = true; };
    for (const l of Object.values(crm || {})) {
      if (!l || !l.id) continue;
      const tipo = naoContatarCRM(l) ? 'nao_contatar' : clienteCRM(l) ? 'cliente' : contatoCRM(l) ? 'ja_abordado' : null;
      if (tipo) for (const k of chaves(l)) por(k, tipo, 'crm', l.nome, l.primeiroAudioEm || l.cc?.audioEnviadoEm || l.abordadoEm || null, respondeuCRM(l));
    }
    for (const h of (robo && robo.itens) || []) {
      const tipo = h.x ? 'nao_contatar' : h.v ? 'cliente' : h.c ? 'ja_abordado' : h.r ? 'reservado' : null; if (!tipo) continue;
      for (const k of [h.i && 'pid:' + h.i, h.t && 'tel:' + h.t, h.d && 'dom:' + h.d, h.g && 'ig:' + h.g].filter(Boolean)) por(k, tipo, 'robo', h.n, h.em);
    }
    return idx;
  }
  /* situação de um lead da busca/fila: novo | ja_abordado | cliente | nao_contatar | reservado | nao_confirmado */
  function situacao(l, idx, { roboLidoEm = null, agora = Date.now() } = {}) {
    if (!l) return { tipo: 'nao_contatar', motivo: 'lead vazio' };
    if (EXCLUIDOS.test(`${l.nome || ''} ${l.contato || ''}`)) return { tipo: 'nao_contatar', motivo: 'contato reservado do dono' };
    if (naoContatarCRM(l)) return { tipo: 'nao_contatar', motivo: 'pediu para não ser contatado' };
    if (clienteCRM(l)) return { tipo: 'cliente', motivo: 'já é cliente' };
    if (contatoCRM(l)) return { tipo: 'ja_abordado', motivo: 'já recebeu contato', resp: respondeuCRM(l) };
    let achado = null;
    for (const k of chaves(l)) { const a = idx && idx.get(k); if (a && (!achado || PESO[a.tipo] > PESO[achado.tipo])) achado = { ...a, chave: k }; }
    if (achado) return { tipo: achado.tipo, motivo: { nao_contatar: 'não contatar', cliente: 'já é cliente', ja_abordado: 'já recebeu contato', reservado: 'reservado na fila do robô' }[achado.tipo] + (achado.fonte === 'robo' ? ' (robô)' : ''), em: achado.em, chave: achado.chave, resp: !!achado.resp };
    const lido = roboLidoEm ? Date.parse(roboLidoEm) : NaN;
    if (!(lido > 0) || agora - lido > VELHO_MS) return { tipo: 'nao_confirmado', motivo: 'histórico do robô não confirmado' };
    return { tipo: 'novo', motivo: '' };
  }
  const NOMES = { novo: 'Novo', ja_abordado: 'Já abordado', cliente: 'Cliente', nao_contatar: 'Não contatar', reservado: 'Reservado', nao_confirmado: 'Não confirmado' };
  /* tocado = nunca pode aparecer como novo (não confirmado ainda pode, se não houver histórico nenhum) */
  const tocado = (l, idx, o) => ['ja_abordado', 'cliente', 'nao_contatar', 'reservado'].includes(situacao(l, idx, o).tipo);

  /* rótulo do 1º contato na busca: Nova / Abordada / Respondeu / Cliente / Não contatar (e Na fila do robô, que também bloqueia) */
  const ROTULOS = { nova: 'Nova', abordada: 'Abordada', respondeu: 'Respondeu', cliente: 'Cliente', nao_contatar: 'Não contatar', reservada: 'Na fila do robô', nao_confirmada: 'Não confirmada' };
  const rotulo = (sit) => (!sit ? 'nao_confirmada' : sit.tipo === 'cliente' ? 'cliente' : sit.tipo === 'nao_contatar' ? 'nao_contatar' : sit.tipo === 'ja_abordado' ? (sit.resp ? 'respondeu' : 'abordada') : sit.tipo === 'reservado' ? 'reservada' : sit.tipo === 'nao_confirmado' ? 'nao_confirmada' : 'nova');
  raiz.Historico = { EXCLUIDOS, VELHO_MS, telChave, dominio, insta, chaves, contatoCRM, respondeuCRM, indexar, situacao, tocado, NOMES, ROTULOS, rotulo };
})(typeof window !== 'undefined' ? window : globalThis);
