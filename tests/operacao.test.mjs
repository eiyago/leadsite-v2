/* Testes das regras puras das 4 áreas: js/historico.js, js/status.js, js/distribuicao.js. Rodar: node tests/operacao.test.mjs
   Dados 100% sintéticos. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ctx = { URL, encodeURIComponent, Date, Intl }; vm.createContext(ctx);
for (const f of ['historico.js', 'status.js', 'distribuicao.js']) { const arq = fileURLToPath(new URL('../js/' + f, import.meta.url)); vm.runInContext(readFileSync(arq, 'utf8'), ctx, { filename: arq }); }
const { Historico: H, Status: St, Distribuicao: D } = ctx;
assert.ok(H && St && D, 'módulos não carregaram');

let ok = 0, falhou = 0;
function t(nome, fn) { try { fn(); ok++; console.log('  ok  ' + nome); } catch (e) { falhou++; console.log('  FALHOU  ' + nome + '\n        ' + e.message); } }
const AGORA = Date.parse('2026-12-19T10:00:00Z');
const lido = new Date(AGORA - 60e3).toISOString();
const lead = (o = {}) => ({ id: 'p1', nome: 'Clínica Teste', telefone: '(45) 99911-0001', mercado: 'br', ...o });

console.log('histórico global');
t('chave de telefone igual com ou sem 55 e 9º dígito', () => {
  assert.equal(H.telChave('+55 45 99911-0001'), H.telChave('4599110001'));
  assert.equal(H.telChave('5545999110001'), '4599110001');
  assert.equal(H.telChave('123'), '');
});
t('domínio ignora Instagram/links; perfil do Instagram vira chave', () => {
  assert.equal(H.dominio('https://www.clinica.com.br/contato'), 'clinica.com.br');
  assert.equal(H.dominio('https://instagram.com/clinica'), '');
  assert.equal(H.insta({ site: 'https://www.instagram.com/Clinica.Top/' }), 'clinica.top');
});
t('sem leitura do robô (ou leitura com mais de 6 h): não confirmado', () => {
  const idx = H.indexar({ crm: {} });
  assert.equal(H.situacao(lead(), idx, { agora: AGORA }).tipo, 'nao_confirmado');
  assert.equal(H.situacao(lead(), idx, { agora: AGORA, roboLidoEm: new Date(AGORA - 7 * 36e5).toISOString() }).tipo, 'nao_confirmado');
  assert.equal(H.situacao(lead(), idx, { agora: AGORA, roboLidoEm: lido }).tipo, 'novo');
});
t('robô: txt_frio e Instagram contam como já abordado (pelo telefone, mesmo com outro id)', () => {
  const idx = H.indexar({ robo: { itens: [{ i: 'outro', t: '4599110001', c: true, e: 'txt_frio', n: 'X' }, { i: 'ig1', g: 'clinica.top', c: true, e: 'ig_abertura' }] } });
  assert.equal(H.situacao(lead({ id: 'novoid' }), idx, { agora: AGORA, roboLidoEm: lido }).tipo, 'ja_abordado');
  assert.equal(H.situacao(lead({ id: 'z', telefone: '', instagram: '@clinica.top' }), idx, { agora: AGORA, roboLidoEm: lido }).tipo, 'ja_abordado');
  assert.ok(H.tocado(lead({ id: 'novoid' }), idx, { agora: AGORA, roboLidoEm: lido }));
});
t('robô: reservado (fila com wppOk) não é novo; optout = não contatar; convertido = cliente', () => {
  const idx = H.indexar({ robo: { itens: [{ i: 'a', t: '4599110001', r: true }, { i: 'b', t: '4599110002', x: true }, { i: 'c', t: '4599110003', v: true, c: true }] } });
  const s = (tel) => H.situacao(lead({ id: 'q', telefone: tel }), idx, { agora: AGORA, roboLidoEm: lido }).tipo;
  assert.equal(s('45999110001'), 'reservado'); assert.equal(s('45999110002'), 'nao_contatar'); assert.equal(s('45999110003'), 'cliente');
});
t('CRM: lead com áudio enviado em outro registro (mesmo telefone) bloqueia', () => {
  const idx = H.indexar({ crm: { a: lead({ id: 'a', cc: { audioEnviadoEm: '2026-12-18T12:00:00Z' } }) } });
  assert.equal(H.situacao(lead({ id: 'b' }), idx, { agora: AGORA, roboLidoEm: lido }).tipo, 'ja_abordado');
});
t('status desconhecido (ex.: pendente da fila do minerador) não conta como contato', () => { assert.equal(H.contatoCRM(lead({ status: 'pendente' })), false); });
t('CRM: só abrir o WhatsApp (evento wa_aberto, stage base) não conta como contato', () => {
  const l = lead({ stage: 'base', eventos: [{ tipo: 'wa_aberto', em: '2026-12-18T12:00:00Z' }] });
  assert.equal(H.contatoCRM(l), false);
  assert.equal(H.situacao(l, H.indexar({ crm: { p1: l } }), { agora: AGORA, roboLidoEm: lido }).tipo, 'novo');
});
t('contatos reservados do dono nunca aparecem (Geraal, Lucas, Priscilla, Empório com Arte)', () => {
  for (const n of ['Geraal Estética', 'GRL Masso', 'Dr. Lucas Ortodontia', 'Studio Priscila', 'Empório com Arte']) assert.equal(H.situacao(lead({ nome: n }), new Map(), { agora: AGORA, roboLidoEm: lido }).tipo, 'nao_contatar', n);
});

console.log('status simples');
t('9 status, começa em Novo', () => { assert.equal(St.LISTA.length, 9); assert.equal(St.IDS[0], 'novo'); });
t('derivado: abrir WhatsApp não muda; áudio enviado = contatado; robô negociando = proposta', () => {
  assert.equal(St.statusDe(lead({ stage: 'base', eventos: [{ tipo: 'wa_aberto' }] })), 'novo');
  assert.equal(St.statusDe(lead({ primeiroAudioEm: '2026-12-19T10:00:00Z' })), 'contatado');
  assert.equal(St.statusDe(lead({ cc: { audioEnviadoEm: 'x' } })), 'contatado');
  assert.equal(St.statusDe(lead({ etapaRobo: 'negociando' })), 'proposta');
  assert.equal(St.statusDe(lead({ etapaRobo: 'txt_frio', txt: { chamadoEm: 'x' } })), 'contatado');
  assert.equal(St.statusDe(lead({ stage: 'convertido' })), 'cliente');
  assert.equal(St.statusDe(lead({ cc: { naoContatar: true } })), 'nao_contatar');
});
t('manual vence o derivado, mas venda confirmada e não contatar vencem o manual', () => {
  assert.equal(St.statusDe(lead({ status: 'interessado', primeiroAudioEm: 'x' })), 'interessado');
  assert.equal(St.statusDe(lead({ status: 'interessado', stage: 'convertido' })), 'cliente');
  assert.equal(St.statusDe(lead({ status: 'interessado', etapaRobo: 'optout' })), 'nao_contatar');
});
t('marcar: guarda histórico, atualiza o stage legado e nunca apaga cc.etapa/etapaRobo', () => {
  const l = lead({ stage: 'abordado', cc: { etapa: 'audio_enviado' }, etapaRobo: 'script' });
  const r = St.marcar(l, 'respondeu', { em: 'E1' });
  assert.equal(r.ok, true); assert.equal(r.patch.status, 'respondeu'); assert.equal(r.patch.stage, 'followup'); assert.equal(r.patch.statusHist.at(-1).de, 'contatado');
  assert.equal(r.patch.cc, undefined); assert.equal(r.patch.etapaRobo, undefined);
  Object.assign(l, r.patch); assert.equal(St.statusDe(l), 'respondeu');
});
t('marcar cliente exige confirmação', () => {
  assert.equal(St.marcar(lead(), 'cliente').precisaConfirmar, true);
  assert.equal(St.marcar(lead(), 'cliente', { confirmado: true }).patch.stage, 'convertido');
});
t('resultados da resposta mapeiam para status (Não respondeu não muda)', () => {
  const m = Object.fromEntries(St.RESULTADOS.map((r) => [r.id, r.status]));
  assert.equal(m.nao_respondeu, null); assert.equal(m.info, 'interessado'); assert.equal(m.previa, 'interessado', 'pediu a prévia: ainda não foi enviada'); assert.equal(m.sem_interesse, 'sem_interesse');
});
t('os 9 status, com os nomes combinados', () => assert.equal(St.LISTA.map((s) => s.nome).join(), 'Novo,Primeiro contato realizado,Respondeu,Interessado,Prévia enviada,Proposta enviada,Cliente,Sem interesse,Não contatar'));
t('ficha: próxima ação, respostas e histórico só com o que está registrado', () => {
  assert.equal(St.proximaAcao(lead()).texto, 'Enviar o 1º áudio');
  const l = lead({ primeiroAudioEm: '2026-12-18T12:00:00Z', status: 'interessado', statusHist: [{ de: 'contatado', para: 'interessado', em: '2026-12-18T13:00:01Z' }], eventos: [{ tipo: 'roteiro_copiado', em: '2026-12-18T11:00:00Z' }, { tipo: 'resposta', resultado: 'previa', em: '2026-12-18T13:00:00Z' }], conversa: [{ papel: 'eu', texto: 'oi', em: '2026-12-18T12:01:00Z' }, { papel: 'cliente', texto: 'quero ver', em: '2026-12-18T12:30:00Z' }] });
  assert.equal(St.proximaAcao(l).texto, 'Preparar e enviar a prévia');
  assert.equal(St.proximaAcao({ ...l, cc: { proximaAcao: 'Ligar', proximaAcaoEm: '2026-12-20' } }).texto, 'Ligar');
  assert.equal(St.proximaAcao({ ...l, naoContatar: true, proximaAcao: 'Ligar' }).texto, 'Não enviar mensagens');
  assert.equal(St.respostas(l).map((x) => x.texto).join(), 'Prévia solicitada,quero ver');
  const h = St.linhaDoTempo(l).map((x) => x.texto);
  assert.equal(h[0], 'Situação: Interessado'); assert.ok(h.includes('1º áudio enviado')); assert.ok(!h.some((x) => /copiado/.test(x)));
  assert.equal(St.linhaDoTempo({}).length, 0); assert.equal(St.respostas(null).length, 0);
});
t('contar por status', () => { const c = St.contar([lead(), lead({ id: 'b', primeiroAudioEm: 'x' }), lead({ id: 'c', stage: 'convertido' })]); assert.equal(c.novo, 1); assert.equal(c.contatado, 1); assert.equal(c.cliente, 1); });

console.log('distribuição WA1/WA2');
t('já tem chip: devolve o mesmo', () => { assert.equal(D.escolherChip({ contagem: { 1: 0, 2: 20 }, jaTem: 2 }), 2); });
t('menor ocupação; empate vai para o 1', () => {
  assert.equal(D.escolherChip({ contagem: { 1: 0, 2: 0 } }), 1);
  assert.equal(D.escolherChip({ contagem: { 1: 3, 2: 2 } }), 2);
  assert.equal(D.escolherChip({ contagem: { 1: 5, 2: 5 }, limite: { 1: 20, 2: 10 } }), 1);
});
t('chip cheio → o outro; os dois cheios → null', () => {
  assert.equal(D.escolherChip({ contagem: { 1: 20, 2: 3 } }), 2);
  assert.equal(D.escolherChip({ contagem: { 1: 20, 2: 20 } }), null);
  assert.equal(D.escolherChip({ contagem: { 1: 0, 2: 0 }, limite: { 1: 0, 2: 0 } }), null);
});
t('distribuir alterna e respeita o limite', () => {
  const r = D.distribuir(['a', 'b', 'c', 'd', 'e'], { limite: { 1: 2, 2: 2 } });
  assert.equal(JSON.stringify(r.itens.map((x) => x.chip)), '[1,2,1,2,null]'); assert.equal(r.contagem[1], 2);
});
t('config: limite padrão 20 e número do WhatsApp 2', () => { const c = D.config({ 1: { limite: '15' } }); assert.equal(c[1].limite, 15); assert.equal(c[2].limite, 20); assert.equal(c[2].numero, '554588147585'); });
t('dia em São Paulo', () => { assert.equal(D.diaSP(new Date('2026-12-19T02:30:00Z')), '2026-12-18'); });

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
