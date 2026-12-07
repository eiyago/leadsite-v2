/* ponte com o TXT: o cliente passou o número no Instagram → o conector do TXT lê "txt" no lead, chama no WhatsApp e devolve o resultado aqui */
import { DB } from './db.js';
import { tabelaNova } from './funil.js';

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
  return { wa: num, nome: String(nome).slice(0, 80), onde: 'Instagram: ' + (String(onde).slice(0, 150) || 'passou o número no direct'), fase, valor, estado: 'pendente', em: new Date().toISOString() };
}

/* o conector devolve: chamada {estado, msg} e depois a situação da conversa {status, value, replied, step, needsYou, error} */
export function retornoTxt(l, r) {
  const t = { ...l.txt };
  if (['enviada', 'aguarda', 'falhou'].includes(r.estado)) { t.estado = r.estado === 'aguarda' ? 'pendente' : r.estado; t.msg = String(r.msg || '').slice(0, 200); if (r.estado === 'enviada') t.chamadoEm ||= new Date().toISOString(); }
  if (r.status) {
    Object.assign(t, { status: String(r.status), passo: String(r.step || ''), respondeu: !!r.replied, precisaDeVoce: !!r.needsYou });
    if (r.error) { t.estado = 'falhou'; t.msg = String(r.error).slice(0, 200); }
    if (Number(r.value)) t.valor = Number(r.value);
    if (FIM[r.status] && t.fim !== FIM[r.status]) { t.fim = FIM[r.status]; t.fimEm = new Date().toISOString(); }
  }
  return { id: l.id, txt: t, ...(r.optOut ? { etapa: 'optout' } : t.fim === 'perdido' && l.etapa === 'negociando' ? { etapa: 'perdido' } : {}) };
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
