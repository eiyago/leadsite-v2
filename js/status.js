'use strict';
/* LeadSite V2 — status simples do cliente (puro; testes em tests/status.test.mjs).
   DERIVADO do que já existe (stage do CRM, cc.etapa do Atendimento, etapaRobo do robô): nunca apaga nem reescreve esses campos.
   O status marcado à mão (l.status + l.statusHist) tem precedência. Ordem de força:
   nao_contatar > cliente > sem_interesse > proposta > previa > interessado > respondeu > contatado > novo */
(function (raiz) {
  const LISTA = [
    { id: 'novo', nome: 'Novo', dica: 'ainda não recebeu o 1º áudio' },
    { id: 'contatado', nome: 'Primeiro contato realizado', dica: '1º áudio enviado, aguardando resposta' },
    { id: 'respondeu', nome: 'Respondeu', dica: 'respondeu ao contato' },
    { id: 'interessado', nome: 'Interessado', dica: 'mostrou interesse ou pediu informações' },
    { id: 'previa', nome: 'Prévia', dica: 'pediu ou recebeu a prévia do site' },
    { id: 'proposta', nome: 'Proposta', dica: 'proposta, negociação ou aguardando pagamento' },
    { id: 'cliente', nome: 'Cliente', dica: 'venda confirmada' },
    { id: 'sem_interesse', nome: 'Sem interesse', dica: 'não quer agora' },
    { id: 'nao_contatar', nome: 'Não contatar', dica: 'pediu para não ser contatado' },
  ];
  const IDS = LISTA.map((s) => s.id);
  const nome = (id) => LISTA.find((s) => s.id === id)?.nome || id;
  const FORCA = ['novo', 'contatado', 'respondeu', 'interessado', 'previa', 'proposta', 'sem_interesse', 'cliente', 'nao_contatar'];
  const forca = (id) => FORCA.indexOf(id);
  const EXCLUIDOS = /geraal|grl\s*masso|\blucas\b|priscill?a|emp[oó]rio\s+com\s+arte/i;

  function derivado(l) {
    if (!l) return 'novo';
    const et = String(l.cc?.etapa || ''), rb = String(l.etapaRobo || '');
    if (l.cc?.naoContatar || l.naoContatar || rb === 'optout' || et === 'nao_contatar' || EXCLUIDOS.test(`${l.nome || ''} ${l.contato || ''}`)) return 'nao_contatar';
    if (l.stage === 'convertido' || rb === 'convertido' || et === 'fechado' || l.pagamento === 'confirmado') return 'cliente';
    if (l.stage === 'perdido' || rb === 'perdido' || et === 'perdido') return 'sem_interesse';
    if (['proposta', 'negociacao', 'aguardando_pagamento'].includes(et) || rb === 'negociando' || l.propostaValor != null || l.propostaEm) return 'proposta';
    if (et === 'demonstracao' || ['valor', 'oferta', 'materiais', 'preco'].includes(rb) || /^ig_(previa|valor|preco|oferta|materiais)$/.test(rb) || l.linkRobo || l.linkPrevia) return 'previa';
    if (['interessado', 'qualificado'].includes(et)) return 'interessado';
    if (['respondeu', 'conversa'].includes(et) || l.respondeuEm || l.pessoaRespondeu === true || l.respondeu === true) return 'respondeu';
    if (l.primeiroAudioEm || l.cc?.audioEnviadoEm || l.abordadoEm || ['abordado', 'followup', 'agendado'].includes(l.stage) || l.txt?.chamadoEm || l.igInicio || et === 'audio_enviado') return 'contatado';
    return 'novo';
  }
  /* manual vence o derivado, exceto quando o derivado é mais forte e mais novo (ex.: venda confirmada depois) */
  function statusDe(l) {
    const d = derivado(l), m = IDS.includes(l?.status) ? l.status : null;
    if (!m) return d;
    if (d === 'nao_contatar' || (d === 'cliente' && m !== 'nao_contatar')) return d;
    return m;
  }
  /* stage legado do Pipeline correspondente (para quem ainda usa o quadro) */
  const STAGE = { novo: 'base', contatado: 'abordado', respondeu: 'followup', interessado: 'followup', previa: 'followup', proposta: 'agendado', cliente: 'convertido', sem_interesse: 'perdido', nao_contatar: 'perdido' };
  /* grava o status manual: devolve o patch (o chamador aplica e salva). Venda nunca é marcada sem confirmação */
  function marcar(l, para, { em = new Date().toISOString(), motivo = '', confirmado = false } = {}) {
    if (!IDS.includes(para)) return { ok: false, motivo: 'status desconhecido' };
    if (para === 'cliente' && !confirmado) return { ok: false, precisaConfirmar: true, motivo: 'venda só com confirmação' };
    const de = statusDe(l);
    const hist = [...(Array.isArray(l?.statusHist) ? l.statusHist : []), { de, para, em, motivo: String(motivo || '').slice(0, 200) }].slice(-100);
    const patch = { status: para, statusEm: em, statusHist: hist };
    const st = STAGE[para];
    if (l && l.stage !== st && !(l.stage === 'convertido' && para !== 'cliente' && para !== 'nao_contatar')) patch.stage = st;
    return { ok: true, de, para, patch };
  }
  /* resultado da resposta ao 1º áudio (tela do lead) → status */
  const RESULTADOS = [
    { id: 'respondeu', nome: 'Respondeu', status: 'respondeu' },
    { id: 'nao_respondeu', nome: 'Não respondeu', status: null },
    { id: 'interessado', nome: 'Interessado', status: 'interessado' },
    { id: 'sem_interesse', nome: 'Sem interesse', status: 'sem_interesse' },
    { id: 'info', nome: 'Solicitou informações', status: 'interessado' },
    { id: 'previa', nome: 'Prévia solicitada', status: 'previa' },
  ];
  /* contagem por status (Início e Clientes) */
  function contar(leads) {
    const c = Object.fromEntries(IDS.map((i) => [i, 0]));
    for (const l of leads || []) if (l && l.id) c[statusDe(l)]++;
    return c;
  }
  raiz.Status = { LISTA, IDS, nome, forca, derivado, statusDe, marcar, STAGE, RESULTADOS, contar };
})(typeof window !== 'undefined' ? window : globalThis);
