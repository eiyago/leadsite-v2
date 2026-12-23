/* ponte com o TXT: o cliente passou o número no Instagram → o conector do TXT lê "txt" no lead, chama no WhatsApp e devolve o resultado aqui */
import { DB } from './db.js';
import { marcaAudio, horarioAberto, perguntaAtiva, aberturaChip2, textoAbertura } from './script.js';
import { tabelaNova, painelAparte, diaBR, AUTO, OPTOUT } from './funil.js';

/* texto frio do WhatsApp 2 fica segurado, a não ser que o Áudio 1 automático dele esteja ligado */
const segura = () => DB.meta.textosFrios === false && DB.meta.audioAuto2 !== true;
const FASES = ['inicio', 'previa', 'preco', 'condicao', 'fechar'];
const FIM = { 'Venda concluída': 'venda', Perdido: 'perdido' };

/* de onde a conversa parou no Instagram: o TXT continua do mesmo ponto, com o mesmo preço */
export function prepararTxt(l, { wa, nome = '', onde = '', fase = 'inicio', valor } = {}) {
  let num = String(wa || '').replace(/[^0-9]/g, '');
  if (num.length === 10 || num.length === 11) num = '55' + num;
  if (!/^55[0-9]{10,11}$/.test(num)) throw new Error('informe o número que o cliente passou (com DDD)');
  if (!FASES.includes(fase)) throw new Error('fase inválida: ' + FASES.join(', '));
  if (l.etapa === 'optout') throw new Error('esse cliente pediu para não receber mensagens');
  if (l.txt && l.txt.estado !== 'falhou') throw new Error('já foi passado ao TXT (' + l.txt.estado + ')');
  valor = Number(valor) || 0;
  if (fase === 'fechar') { if (valor < 50 || valor > 500) throw new Error('para fechar, informe o valor combinado (50 a 500)'); }
  else {
    if ((l.fu || 0) >= 2) throw new Error('já está negociando valor: combine o preço no Instagram e use fase=fechar com o valor');
    if (!tabelaNova(l) || l.fu) fase = 'condicao'; // já recebeu (ou é da tabela de) R$250: nunca volta para R$500
  }
  /* o TXT lê isto para não cobrar (nem oferecer de novo) um painel já combinado aqui */
  const painel = !painelAparte(l) ? ' [painel incluso]' : l.precoEm ? ` [painel R$ 0 em ${diaBR(l.precoEm)}]` : '';
  return { wa: num, nome: String(nome).slice(0, 80), onde: 'Instagram' + painel + ': ' + (String(onde).slice(0, 150) || 'passou o número no direct'), fase, valor, estado: 'pendente', em: new Date().toISOString() };
}

/* primeiro contato pelo WhatsApp 02 (usuário, 08/12): texto escrito na rodada; 'dizer' e 'mostrar' só depois que a pessoa respondeu */
export function frioTxt(l, fase, texto, wa) {
  texto = String(texto || '').trim();
  if (fase === 'frio') { // abertura com pergunta (dono, 21/12): já nasce com o texto certo, sem esperar a troca do minuto
    const k = perguntaAtiva() ? aberturaChip2(l) : null; // trilha da vez (audio, P, DIR ou CNPJ), já com o texto certo
    return { wa, onde: 'número divulgado pela empresa [painel incluso]', fase, audio: true, texto: k ? textoAbertura(l, k) : marcaAudio(1, l), ...(k ? { abertura: k } : {}), estado: segura() ? 'segurado' : 'pendente', em: new Date().toISOString(), frio: true };
  }
  if (l.txt?.audio) throw new Error('esta conversa é do script com áudio: use a aba Atendimento');
  if (!l.txt?.frio || !l.txt.respondeu) throw new Error('só para quem respondeu no WhatsApp 02');
  if (l.txt.estado === 'pendente') throw new Error('a mensagem anterior ainda não saiu');
  if (l.txt.fim || l.etapa === 'optout') throw new Error('essa conversa já terminou');
  if (l.txt.fase === 'mostrar') throw new Error('a prévia já foi: continue pelo Inbox do TXT');
  if (!texto) throw new Error('sem texto');
  return { ...l.txt, fase, texto, estado: 'pendente', msg: '', em: new Date().toISOString() };
}

/* retorno com data marcada (dono, 19/12): só para quem respondeu no WhatsApp 02 e combinou o dia. Uma vez só.
   Não sai se o cliente escrever antes, se a conversa terminou ou se pediu para parar. Vale mesmo com a prospecção pausada. */
const ultimaDele = (l) => (l.txt?.conversa || []).filter((m) => /^cliente:/.test(m)).at(-1) || '';
export function agendarRetorno(l, { texto, em }, agora = new Date()) {
  texto = String(texto || '').trim(); const q = new Date(em);
  if (!l?.txt?.frio || !l.txt.respondeu) throw new Error('só para quem respondeu no WhatsApp 02');
  if (l.txt.fim || l.etapa === 'optout') throw new Error('essa conversa já terminou');
  if (texto.length < 20 || texto.length > 600) throw new Error('escreva a mensagem (20 a 600 caracteres)');
  if (!(q > agora) || !horarioAberto(q)) throw new Error('data futura, de segunda a sábado, das 7h às 18h');
  return { id: l.id, retorno: { texto, em: q.toISOString(), estado: 'marcado', criadoEm: agora.toISOString(), visto: ultimaDele(l) } };
}
export function rodarRetornos(agora = new Date()) {
  if (!horarioAberto(agora)) return [];
  const feitos = [];
  for (const l of DB.leads().filter((x) => x.retorno?.estado === 'marcado' && Date.parse(x.retorno.em) <= agora.getTime())) {
    const r = l.retorno, fim = (estado, motivo = '') => { DB.upsert({ id: l.id, retorno: { ...r, estado, motivo, feitoEm: agora.toISOString() } }); feitos.push({ id: l.id, estado, motivo }); console.log('[retorno]', l.nome, estado, motivo); };
    if (l.txt?.fim || l.etapa === 'optout' || l.etapa === 'convertido') { fim('cancelado', 'a conversa já terminou'); continue; }
    if (ultimaDele(l) !== r.visto) { fim('cancelado', 'o cliente escreveu antes: responda você'); continue; }
    if (agora - Date.parse(r.em) > 3 * 864e5) { fim('cancelado', 'passou mais de 3 dias da data'); continue; }
    if (l.txt.estado === 'pendente') continue; // espera a anterior sair
    DB.upsert({ id: l.id, txt: { ...l.txt, fase: 'dizer', texto: r.texto, estado: 'pendente', msg: '', em: agora.toISOString() } });
    fim('entregue ao conector');
  }
  return feitos;
}

/* o conector devolve: chamada {estado, msg} e depois a situação da conversa {status, value, replied, step, needsYou, error} */
export function retornoTxt(l, r) {
  const t = { ...l.txt };
  if (['enviada', 'aguarda', 'falhou'].includes(r.estado)) { t.estado = r.estado === 'aguarda' ? (segura() && t.estado === 'segurado' ? 'segurado' : 'pendente') : r.estado; t.msg = String(r.msg || '').slice(0, 200); if (r.estado === 'enviada') t.chamadoEm ||= new Date().toISOString(); }
  if (r.estado === 'enviada' && t.fase === 'audio' && t.depois) Object.assign(t, { fase: 'mostrar', texto: t.depois, depois: '', estado: 'pendente', em: new Date().toISOString() }); // saiu o áudio: a prévia vai em seguida
  if (r.status) {
    Object.assign(t, { status: String(r.status), passo: String(r.step || ''), respondeu: !!r.replied, precisaDeVoce: !!r.needsYou });
    if (Array.isArray(r.talk)) t.conversa = r.talk.slice(-5).map((x) => String(x).slice(0, 320));
    if (r.error) { t.estado = 'falhou'; t.msg = String(r.error).slice(0, 200); }
    if (Number(r.value)) t.valor = Number(r.value);
    if (FIM[r.status] && t.fim !== FIM[r.status]) { t.fim = FIM[r.status]; t.fimEm = new Date().toISOString(); }
  }
  return { id: l.id, txt: t, ...(t.frio && !t.audio && t.respondeu && !l.respondeu ? { respondeu: true, respondeuEm: new Date().toISOString(), etapa: 'negociando' } : {}), ...(r.optOut ? { etapa: 'optout' } : t.fim === 'perdido' && l.etapa === 'negociando' ? { etapa: 'perdido' } : {}) };
}

/* resumo para melhorar o roteiro: números reais + o que tirou as conversas do roteiro */
export function aprendizado() {
  const todos = DB.leads().filter((l) => l.txt); const n = (f) => todos.filter(f).length;
  const porFase = Object.fromEntries(FASES.map((f) => [f, { passados: n((l) => l.txt.fase === f), responderam: n((l) => l.txt.fase === f && l.txt.respondeu), vendas: n((l) => l.txt.fase === f && l.txt.fim === 'venda') }]).filter(([, v]) => v.passados));
  return { passados: todos.length, chamados: n((l) => l.txt.chamadoEm), responderam: n((l) => l.txt.respondeu), vendas: n((l) => l.txt.fim === 'venda'), perdidos: n((l) => l.txt.fim === 'perdido'), porFase,
    pendencias: todos.filter((l) => !l.txt.fim && (l.txt.estado !== 'enviada' || l.txt.precisaDeVoce)).map((l) => ({ id: l.id, nome: l.nome, estado: l.txt.estado, msg: l.txt.msg || '', passo: l.txt.passo || '', precisaDeVoce: !!l.txt.precisaDeVoce })),
    entregar: todos.filter((l) => l.txt.fim === 'venda' && l.etapa !== 'convertido').map((l) => ({ id: l.id, nome: l.nome, valor: l.txt.valor })),
    foraDoRoteiro: DB.meta.licoesTxt || [] };
}

/* número que o cliente escreveu no direct: só com DDD e formato de telefone brasileiro (nunca adivinha o DDD) */
export function acharNumero(msgs) {
  const nums = new Set(); let semDDD = false;
  for (const m of msgs) {
    for (const [, d, n] of m.matchAll(/(?<![\d.,\/-])(?:\+?55[\s.-]*)?\(?0?([1-9][1-9])\)?[\s.-]*(9[\s.]?\d{4}[\s.-]?\d{4}|[2-5]\d{3}[\s.-]?\d{4})(?![\d\/]|[.,-]\d)/g)) nums.add('55' + d + n.replace(/\D/g, ''));
    if (/(?<![\d.,\/()-])9[\s.]?\d{4}[\s.-]?\d{4}(?!\d)/.test(m)) semDDD = true;
  }
  return { nums: [...nums], semDDD };
}
/* de onde a conversa parou: última etapa enviada no Instagram */
const FASE = { oi: 'inicio', abertura: 'inicio', apresenta: 'inicio', pitch: 'previa', dor: 'previa', valor: 'previa', explica: 'preco', preco: 'preco', objecao: 'preco', fu1: 'condicao', fu2: 'condicao', fu3: 'condicao', confirma: 'fechar' };
export const faseDe = (l) => FASE[l.igFase || (String(l.etapa).match(/^ig_(\w+)$/) || [])[1]] || (l.fu ? 'condicao' : '');
/* saudação automática de empresa costuma trazer o WhatsApp da loja: isso NÃO é o cliente passando o número */
const SAUDACAO = /muito bem.?vind|feliz(es)? com (o )?seu contato|respostas r[aá]pidas|como podemos (te )?ajudar|para agendamentos|agora estamos fechados|(agradece|obrigad[oa] pel)[ao]s? (o )?(seu |sua )?(contato|mensagem)|nexo.digitall(?:co|br)/i;
/* conversa lida do direct ({insta, nome, msgs do cliente}) → o que fazer com ela */
export function lerDirect(c, leads) {
  const h = (x) => (String(x || '').match(/instagram\.com\/([^/?#]+)/i) || [])[1]?.toLowerCase();
  const msgs = (Array.isArray(c.msgs) ? c.msgs : []).map(String).filter((m) => m && !AUTO.test(m) && !SAUDACAO.test(m)), insta = String(c.insta || '').toLowerCase();
  const l = insta && leads.find((x) => (h(x.site) || String(x.sx?.ig || '').toLowerCase()) === insta);
  const r = (acao, aviso = '') => ({ insta, nome: l?.nome || String(c.nome || ''), id: l?.id, acao, aviso });
  if (!l) return r('avisar', 'conversa sem lead cadastrado');
  if (l.soDono) return r('nada', 'o usuário responde');
  if (l.txt && l.txt.estado !== 'falhou') return r('nada', 'já está com o TXT');
  if (!msgs.length) return r('nada', 'só resposta automática');
  if (['perdido', 'optout'].includes(l.etapa) && msgs.some((m) => OPTOUT.test(m))) return r('nada', 'já encerrado: recusou');
  if (OPTOUT.test(msgs.at(-1))) return r('encerrar', 'pediu para parar ou recusou');
  if (msgs.some((m) => OPTOUT.test(m))) return r('avisar', 'recusou antes e voltou a escrever: leia a conversa, não ofereça de novo sem ele pedir');
  const { nums, semDDD } = acharNumero(msgs.filter((m) => m.length <= 200)); // texto longo com telefone é quase sempre automático: quem lê decide
  if (nums.length > 1) return r('avisar', 'passou mais de um número: confirme qual usar');
  if (!nums.length) return r('responder', semDDD ? 'passou o número sem DDD: pergunte o DDD' : '');
  const fase = faseDe(l);
  if (!fase) return r('avisar', 'passou o número, mas não sei em que fase a conversa parou: use /lead/<id>/txt com a fase');
  return { ...r('txt'), wa: nums[0], fase, valor: fase === 'fechar' ? l.valorCombinado : undefined };
}
