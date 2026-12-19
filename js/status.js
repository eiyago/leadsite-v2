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
    { id: 'previa', nome: 'Prévia enviada', dica: 'recebeu a prévia do site' },
    { id: 'proposta', nome: 'Proposta enviada', dica: 'proposta, negociação ou aguardando pagamento' },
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
    { id: 'previa', nome: 'Prévia solicitada', status: 'interessado' },
  ];
  const RES = Object.fromEntries(RESULTADOS.map((x) => [x.id, x.nome]));
  /* respostas da empresa, da mais nova para a mais antiga: o que foi marcado na tela e o que o robô leu na conversa */
  function respostas(l) {
    const a = (l?.eventos || []).filter((x) => x.tipo === 'resposta').map((x) => ({ em: x.em, texto: RES[x.resultado] || 'Resposta', de: 'marcado por você' }));
    const b = (l?.conversa || []).filter((m) => m.papel !== 'eu' && m.texto).map((m) => ({ em: m.em, texto: String(m.texto), de: m.papel === 'auto' ? 'resposta automática' : 'conversa do robô' }));
    return [...a, ...b].sort((x, y) => String(y.em || '').localeCompare(String(x.em || '')));
  }
  /* uma próxima ação por lead: a anotada na ficha vale primeiro; senão sai da situação */
  function proximaAcao(l) {
    const s = statusDe(l), anot = s !== 'nao_contatar' && (l?.cc?.proximaAcao || l?.proximaAcao);
    if (anot) return { texto: String(anot), em: l.cc?.proximaAcao ? l.cc.proximaAcaoEm || null : l.proximaAcaoEm || null };
    const ult = [...(l?.eventos || [])].reverse().find((x) => x.tipo === 'resposta')?.resultado;
    const T = { novo: 'Enviar o 1º áudio', contatado: 'Aguardar a resposta, sem segunda mensagem', respondeu: 'Continuar a conversa',
      interessado: ult === 'info' ? 'Enviar as informações pedidas' : ult === 'previa' ? 'Preparar e enviar a prévia' : 'Preparar a prévia do site', previa: 'Perguntar o que mudaria na prévia',
      proposta: 'Acompanhar a decisão sobre a proposta', cliente: 'Cuidar da entrega do site', sem_interesse: 'Nada a fazer', nao_contatar: 'Não enviar mensagens' };
    return { texto: T[s], em: null };
  }
  /* histórico único do lead (só o que está registrado), do mais novo para o mais antigo */
  const EV = { oportunidade: 'Adicionado às Oportunidades', audio_enviado: '1º áudio enviado', enviado_operador: 'Roteiro enviado para o seu WhatsApp', wa_aberto: 'WhatsApp aberto (não conta como contato)' };
  function linhaDoTempo(l) {
    const out = [], por = (em, texto, det = '') => { if (em && texto) out.push({ em, texto, det }); };
    por(l?.createdAt, 'Entrou no CRM');
    for (const x of l?.eventos || []) if (EV[x.tipo]) por(x.em, EV[x.tipo], x.tipo === 'oportunidade' ? x.origem || '' : '');
    if (!(l?.eventos || []).some((x) => x.tipo === 'audio_enviado')) por(l?.primeiroAudioEm || l?.cc?.audioEnviadoEm, EV.audio_enviado);
    if (!l?.primeiroAudioEm && !l?.cc?.audioEnviadoEm) por(l?.abordadoEm, 'Primeiro contato registrado');
    for (const x of respostas(l)) por(x.em, x.de === 'marcado por você' ? 'Resposta: ' + x.texto : x.de === 'resposta automática' ? 'Resposta automática' : 'Respondeu', x.de === 'marcado por você' ? '' : x.texto);
    for (const x of l?.statusHist || []) if (x.de !== x.para) por(x.em, 'Situação: ' + nome(x.para));
    return out.sort((a, b) => String(b.em).localeCompare(String(a.em)));
  }
  /* contagem por status (Início e Clientes) */
  function contar(leads) {
    const c = Object.fromEntries(IDS.map((i) => [i, 0]));
    for (const l of leads || []) if (l && l.id) c[statusDe(l)]++;
    return c;
  }
  raiz.Status = { LISTA, IDS, nome, forca, derivado, statusDe, marcar, STAGE, RESULTADOS, contar, respostas, proximaAcao, linhaDoTempo };
})(typeof window !== 'undefined' ? window : globalThis);
