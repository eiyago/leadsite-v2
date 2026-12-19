/* Testes das regras puras da busca (js/busca.js) e do rótulo do 1º contato (js/historico.js). Rodar: node tests/busca.test.mjs
   Dados 100% sintéticos. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ctx = { URL, encodeURIComponent, Date, Intl }; vm.createContext(ctx);
for (const f of ['historico.js', 'busca.js']) { const arq = fileURLToPath(new URL('../js/' + f, import.meta.url)); vm.runInContext(readFileSync(arq, 'utf8'), ctx, { filename: arq }); }
const { Historico: H, Busca: B } = ctx;
const J = (x) => JSON.stringify(x);

let ok = 0, falhou = 0;
function t(nome, fn) { try { fn(); ok++; console.log('  ok  ' + nome); } catch (e) { falhou++; console.log('  FALHOU  ' + nome + '\n        ' + e.message); } }
const AGORA = Date.parse('2026-12-19T10:00:00Z'), lido = new Date(AGORA - 60e3).toISOString();

console.log('cidade e consulta');
t('cidade/UF sai do endereço do Google, não do texto digitado', () => {
  assert.equal(J(B.cidadeUF('R. Vinícius de Moraes, 1126 - Brasília, Cascavel - PR, 85815-110, Brasil')), J({ cidade: 'Cascavel', uf: 'PR' }));
  assert.equal(J(B.cidadeUF('Av. Brasil, 100 - Centro, Foz do Iguaçu - PR')), J({ cidade: 'Foz do Iguaçu', uf: 'PR' }));
  assert.equal(J(B.cidadeUF('endereço sem cidade')), J({ cidade: '', uf: '' }));
});
t('fora da cidade: outra cidade ou outro estado; sem acento e maiúscula não contam', () => {
  assert.equal(B.foraDaCidade('Cascavel, PR', { cidade: 'Toledo', uf: 'PR' }), true);
  assert.equal(B.foraDaCidade('cascavel pr', { cidade: 'Cascavel', uf: 'PR' }), false);
  assert.equal(B.foraDaCidade('Foz do Iguacu', { cidade: 'Foz do Iguaçu', uf: 'PR' }), false);
  assert.equal(B.foraDaCidade('Cascavel, CE', { cidade: 'Cascavel', uf: 'PR' }), true);
  assert.equal(B.foraDaCidade('Cascavel', { cidade: '', uf: '' }), false);
});
t('alcance: cidade, estado (sigla ou nome) e Brasil', () => {
  assert.equal(B.alcance('PR').uf, 'PR'); assert.equal(B.alcance('paraná').tipo, 'estado'); assert.equal(B.alcance('Estado de São Paulo').uf, 'SP');
  assert.equal(B.alcance('Brasil inteiro').tipo, 'brasil'); assert.equal(B.alcance('').tipo, 'vazio');
  assert.equal(B.alcance('Cascavel, PR').tipo, 'cidade'); assert.equal(B.alcance('São Paulo').tipo, 'cidade'); assert.equal(B.alcance('Rio de Janeiro').tipo, 'cidade');
});
t('estado e Brasil viram uma fila de cidades, sem repetir; Brasil alterna os estados', () => {
  const d = JSON.parse(readFileSync(fileURLToPath(new URL('../js/dados/cidades-br.json', import.meta.url)), 'utf8'));
  assert.equal(Object.keys(d).sort().join(), [...B.UFS].sort().join());
  const pr = B.cidadesDe({ tipo: 'estado', uf: 'PR' }, d), br = B.cidadesDe({ tipo: 'brasil' }, d);
  assert.equal(pr[0], 'Curitiba, PR'); assert.ok(pr.every((c) => c.endsWith(', PR')));
  assert.equal(new Set(br).size, br.length); assert.equal(new Set(br.slice(0, 27).map((c) => c.slice(-2))).size, 27);
});

console.log('duplicados');
t('mesmo id ou mesmo telefone (com ou sem 55) aparece uma vez só', () => {
  const ls = [{ id: 'a', telefone: '(45) 99911-0001' }, { id: 'a', telefone: '' }, { id: 'b', telDigits: '5545999110001' }, { id: 'c', telefone: '(45) 3222-1111' }, { id: 'd' }, { id: 'e' }];
  assert.equal(J(B.semDuplicados(ls).map((l) => l.id)), J(['a', 'c', 'd', 'e']));
});

console.log('rótulo do 1º contato');
const idx0 = (crm, robo) => H.indexar({ crm, robo });
const rot = (l, crm = {}, robo = { itens: [] }) => H.rotulo(H.situacao(l, idx0(crm, robo), { roboLidoEm: lido, agora: AGORA }));
t('Nova, Abordada, Respondeu, Cliente, Não contatar e Na fila do robô', () => {
  const n = { id: 'n1', nome: 'Barbearia Nova', telefone: '(45) 99911-0002' };
  assert.equal(rot(n), 'nova');
  assert.equal(rot(n, { x: { id: 'x', nome: 'outro registro', telefone: '45999110002', status: 'contatado', primeiroAudioEm: lido } }), 'abordada');
  assert.equal(rot(n, { x: { id: 'x', nome: 'outro', telefone: '45999110002', status: 'interessado', primeiroAudioEm: lido } }), 'respondeu');
  assert.equal(rot({ ...n, status: 'respondeu', primeiroAudioEm: lido }), 'respondeu');
  assert.equal(rot(n, { x: { id: 'x', nome: 'outro', telefone: '45999110002', stage: 'convertido' } }), 'cliente');
  assert.equal(rot({ ...n, cc: { naoContatar: true } }), 'nao_contatar');
  assert.equal(rot({ ...n, nome: 'Geraal Arquitetura' }), 'nao_contatar');
  assert.equal(rot(n, {}, { itens: [{ i: 'n1', n: 'Barbearia Nova', c: 1 }] }), 'abordada');
  assert.equal(rot(n, {}, { itens: [{ i: 'n1', n: 'Barbearia Nova', r: 1 }] }), 'reservada');
  assert.equal(H.rotulo(H.situacao(n, idx0({}, null), { roboLidoEm: null, agora: AGORA })), 'nao_confirmada'); // histórico não lido: nunca aparece como nova
  assert.equal(H.rotulo(H.situacao(n, idx0({}, null), { roboLidoEm: new Date(AGORA - 7 * 36e5).toISOString(), agora: AGORA })), 'nao_confirmada');
  assert.equal(H.ROTULOS.nova, 'Nova'); assert.equal(H.ROTULOS.nao_contatar, 'Não contatar');
});

console.log('revisão antes de adicionar às Oportunidades');
t('conta selecionados, já abordados, clientes e novos disponíveis; demo e sem WhatsApp ficam fora', () => {
  const ls = [{ id: 'a', wa: '1', k: 'nova' }, { id: 'b', wa: '1', k: 'abordada' }, { id: 'c', wa: '1', k: 'respondeu' }, { id: 'd', wa: '1', k: 'cliente' }, { id: 'e', wa: '1', k: 'nao_contatar' },
    { id: 'f', wa: '', mobile: false, k: 'nova' }, { id: 'demo_1', wa: '1', k: 'nova' }, { id: 'g', mobile: true, k: 'nova' }, { id: 'h', wa: '1', k: 'reservada' }, { id: 'i', wa: '1', k: 'nao_confirmada' }, { id: 'j', wa: '1', k: 'oportunidade' }];
  const r = B.revisao(ls, (l) => l.k);
  assert.equal(r.selecionados, 11); assert.equal(r.naoConfirmados, 1); assert.equal(r.jaEscolhidos, 1); assert.equal(r.abordados, 2); assert.equal(r.clientes, 1); assert.equal(r.naoContatar, 1); assert.equal(r.naFila, 1); assert.equal(r.semWhats, 2);
  assert.equal(J(r.novos.map((l) => l.id)), J(['a', 'g']));
});

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
