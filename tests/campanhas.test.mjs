/* Testes das regras da aba CAMPANHAS (js/campanhas-logica.js). Rodar: node tests/campanhas.test.mjs
   Sem framework: carrega o arquivo do navegador num contexto isolado (vm) e usa node:assert. Dados 100% sintéticos. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const arq = fileURLToPath(new URL('../js/campanhas-logica.js', import.meta.url));
const ctx = {}; vm.createContext(ctx); vm.runInContext(readFileSync(arq, 'utf8'), ctx, { filename: arq });
const C = ctx.CampLogica;
assert.ok(C, 'CampLogica não carregou');

let ok = 0, falhou = 0;
function t(nome, fn) { try { fn(); ok++; console.log('  ok  ' + nome); } catch (e) { falhou++; console.log('  FALHOU  ' + nome + '\n        ' + e.message); } }
const eq = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);

console.log('ofertas e preços');
t('Premium 547 e Standard 499 até 31/12/2026', () => { assert.equal(C.precoOferta('premium', '2026-12-18T12:00:00Z'), 547); assert.equal(C.precoOferta('standard', '2026-12-31T20:00:00Z'), 499); });
t('sob medida 1.127 sempre', () => { assert.equal(C.precoOferta('sob-medida', '2027-03-01T12:00:00Z'), 1127); });
t('depois de 31/12 Premium e Standard ficam a confirmar (null)', () => { assert.equal(C.precoOferta('premium', '2027-01-01T12:00:00Z'), null); assert.equal(C.precoOferta('standard', '2027-01-01T12:00:00Z'), null); });
t('virada usa o fuso de Brasília (31/12 23:30 BRT ainda é promoção)', () => { assert.equal(C.precoOferta('premium', '2027-01-01T02:30:00Z'), 547); assert.equal(C.precoOferta('premium', '2027-01-01T03:30:00Z'), null); });
t('oferta desconhecida = null', () => assert.equal(C.precoOferta('xyz'), null));

console.log('validação da oferta');
t('sem nada validado: IA travada, lista as 3 travas', () => { const v = C.validarOferta({}, { preco: 547 }); assert.equal(v.podeCriarIA, false); assert.equal(v.podeAprovar, false); assert.equal(v.travas.length, 3); assert.equal(v.faltam.length, 8); });
t('oferta+destino+atendimento: IA liberada, aprovação ainda travada', () => { const v = C.validarOferta({ oferta: true, destino: true, atendimento: true }, { preco: 547 }); assert.equal(v.podeCriarIA, true); assert.equal(v.podeAprovar, false); assert.equal(v.faltam.length, 5); });
t('tudo validado: aprova', () => { const all = Object.fromEntries(C.CAMPOS_VALIDACAO.map((c) => [c.id, true])); assert.equal(C.validarOferta(all, { preco: 499 }).podeAprovar, true); });
t('preço a confirmar trava IA mesmo com tudo validado', () => { const all = Object.fromEntries(C.CAMPOS_VALIDACAO.map((c) => [c.id, true])); const v = C.validarOferta(all, { preco: null }); assert.equal(v.podeCriarIA, false); assert.match(v.travas.join(), /a confirmar/); });

console.log('fase do briefing (sem mexer em LV.STAGES)');
const F = (l) => C.derivarFase(l);
t('lead sem nada = NEW', () => assert.equal(F({ stage: 'base' }), 'NEW'));
t('abordado = CONTACTED', () => { assert.equal(F({ stage: 'abordado' }), 'CONTACTED'); assert.equal(F({ etapaRobo: 'ig_abertura' }), 'CONTACTED'); });
t('respondeu = QUALIFIED', () => { assert.equal(F({ stage: 'abordado', respondeuEm: '2026-12-10' }), 'QUALIFIED'); assert.equal(F({ stage: 'abordado', pessoaRespondeu: true }), 'QUALIFIED'); });
t('prévia / dor = DIAGNOSTIC', () => { assert.equal(F({ etapaRobo: 'ig_valor' }), 'DIAGNOSTIC'); assert.equal(F({ stage: 'abordado', linkRobo: 'https://x' }), 'DIAGNOSTIC'); });
t('preço = PROPOSAL; valor proposto também', () => { assert.equal(F({ etapaRobo: 'ig_preco' }), 'PROPOSAL'); assert.equal(F({ stage: 'followup', propostaValor: 547 }), 'PROPOSAL'); });
t('negociando = NEGOTIATION', () => { assert.equal(F({ etapaRobo: 'negociando', stage: 'agendado' }), 'NEGOTIATION'); assert.equal(F({ etapaRobo: 'ig_objecao' }), 'NEGOTIATION'); });
t('convertido sem pagamento = WON; pago = ONBOARDING; entregue = DELIVERY; pós-venda = CARE', () => {
  assert.equal(F({ stage: 'convertido' }), 'WON');
  assert.equal(F({ stage: 'convertido', pagamento: 'confirmado' }), 'ONBOARDING');
  assert.equal(F({ stage: 'convertido', pagamento: 'confirmado', entregueEm: '2026-12-20' }), 'DELIVERY');
  assert.equal(F({ stage: 'convertido', posVendaEm: '2027-01-10' }), 'CARE');
});
t('perdido e optout = LOST, mesmo com proposta', () => { assert.equal(F({ stage: 'perdido', propostaValor: 547 }), 'LOST'); assert.equal(F({ etapaRobo: 'optout' }), 'LOST'); });
t('todas as fases existem no nome', () => C.FASES.forEach((f) => assert.ok(C.FASE_NOME[f])));

console.log('funil e taxas');
t('taxa sem base é null, não 0', () => { assert.equal(C.taxa(0, 0), null); assert.equal(C.taxa(1, 4), 25); });
t('funil de leads sintéticos', () => {
  const L = [
    { id: 'a', stage: 'abordado', abordadoEm: '2026-12-10' },
    { id: 'b', stage: 'abordado', abordadoEm: '2026-12-10', respondeuEm: '2026-12-11', pessoaRespondeu: true },
    { id: 'c', etapaRobo: 'ig_preco', respondeuEm: '2026-12-11', linkRobo: 'https://p' },
    { id: 'd', stage: 'convertido', respondeuEm: '2026-12-12', pagamento: 'confirmado', valorPago: 547, linkRobo: 'https://p' },
    { id: 'e', stage: 'perdido', motivoPerda: 'preço' },
    { id: 'f', stage: 'base' },
  ];
  const r = C.funil(L);
  assert.equal(r.total, 6); assert.equal(r.abordados, 5); assert.equal(r.respostasRobo, 3); assert.equal(r.respostasPessoa, 1);
  assert.equal(r.previas, 2); assert.equal(r.propostas, 2); assert.equal(r.contratos, 1); assert.equal(r.recebido, 547); assert.equal(r.perdidos, 1);
  eq(r.motivos, { 'preço': 1 }); assert.equal(r.taxas.resposta, 60); assert.equal(r.taxas.fechamento, 50);
});
t('funil vazio não inventa taxa', () => { const r = C.funil([]); assert.equal(r.taxas.resposta, null); assert.equal(r.recebido, 0); });
t('unirLeads: CRM manda nos campos dele', () => {
  const u = C.unirLeads([{ id: 'x', stage: 'abordado', linkPrevia: 'https://p' }], { x: { id: 'x', stage: 'convertido', pagamento: 'confirmado' }, y: { id: 'y', stage: 'base' } });
  assert.equal(u.length, 2); const x = u.find((l) => l.id === 'x'); assert.equal(x.stage, 'convertido'); assert.equal(x.linkRobo, 'https://p'); assert.equal(x._fonte, 'robô + CRM');
});
t('filtro por período, canal, nicho e campanha', () => {
  const agora = Date.parse('2026-12-18T12:00:00Z');
  const L = [{ id: 1, abordadoEm: '2026-12-15', etapaRobo: 'ig_oi', categoria: 'Toldos', campanhaId: 'c1' }, { id: 2, abordadoEm: '2026-10-01', etapaRobo: 'oi', categoria: 'Toldos' }, { id: 3, categoria: 'Toldos', stage: 'base' }];
  const r7 = C.filtrar(L, { dias: 7 }, agora); assert.equal(r7.leads.length, 1); assert.equal(r7.semData, 1);
  assert.equal(C.filtrar(L, { canal: 'instagram' }, agora).leads.length, 1);
  assert.equal(C.filtrar(L, { canal: 'whatsapp01' }, agora).leads.length, 1);
  assert.equal(C.filtrar(L, { nicho: 'toldos' }, agora).leads.length, 3);
  assert.equal(C.filtrar(L, { campanhaId: 'c1' }, agora).leads.length, 1);
});

console.log('métricas pagas');
t('sem investimento: tudo null com o motivo', () => { const m = C.metricasPagas({ leads: 10 }); for (const k of ['investimento', 'cpl', 'cpql', 'cac', 'roas', 'margem']) { assert.equal(m[k].valor, null); assert.ok(m[k].falta); } });
t('com investimento informado calcula CPL e CAC', () => { const m = C.metricasPagas({ investimento: 300, leads: 10, qualificados: 3, contratos: 1, recebido: 547 }); assert.equal(m.cpl.valor, 30); assert.equal(m.cpql.valor, 100); assert.equal(m.cac.valor, 300); assert.equal(m.roas.valor, 1.82); assert.equal(m.margem.valor, null); });

console.log('UTM');
t('UTM com slug e destino', () => {
  const u = C.gerarUTM({ destino: 'https://eiyago.github.io/leadsite-v2/nexo/', canal: 'facebook', campanha: 'Toldos Curitiba — Dezembro', peca: 'Peça 1', nicho: 'Toldos e coberturas' });
  assert.equal(u.utm_source, 'facebook'); assert.equal(u.utm_medium, 'paid_social'); assert.equal(u.utm_campaign, 'toldos-curitiba-dezembro'); assert.equal(u.utm_content, 'peca-1'); assert.equal(u.utm_term, 'toldos-e-coberturas');
  assert.equal(u.url, 'https://eiyago.github.io/leadsite-v2/nexo/?utm_source=facebook&utm_medium=paid_social&utm_campaign=toldos-curitiba-dezembro&utm_content=peca-1&utm_term=toldos-e-coberturas');
});
t('UTM sem destino http não monta URL; destino com ? usa &', () => { assert.equal(C.gerarUTM({ destino: 'wa.me/55', campanha: 'x' }).url, null); assert.match(C.gerarUTM({ destino: 'https://a.b/?x=1', campanha: 'y' }).url, /\?x=1&utm_source/); });
t('orgânico vira social', () => { const u = C.gerarUTM({ canal: 'organico_facebook', campanha: 'z' }); assert.equal(u.utm_source, 'facebook'); assert.equal(u.utm_medium, 'social'); });

console.log('estados da campanha');
t('rascunho → em revisão ok; rascunho → publicada não', () => { assert.equal(C.transicao('RASCUNHO', 'EM_REVISAO').ok, true); assert.equal(C.transicao('RASCUNHO', 'PUBLICADA').ok, false); });
t('aprovar exige oferta validada', () => { assert.equal(C.transicao('EM_REVISAO', 'APROVADA', { aprovavel: false }).ok, false); assert.equal(C.transicao('EM_REVISAO', 'APROVADA', { aprovavel: true }).ok, true); });
t('publicar exige data e link do dono e kill switch desligado', () => {
  assert.equal(C.transicao('APROVADA', 'PUBLICADA', {}).ok, false);
  assert.equal(C.transicao('APROVADA', 'PUBLICADA', { publicacao: { data: '2026-12-19', link: 'https://facebook.com/x' }, killSwitch: true }).ok, false);
  assert.equal(C.transicao('APROVADA', 'PUBLICADA', { publicacao: { data: '2026-12-19', link: 'https://facebook.com/x' } }).ok, true);
});
t('publicada ↔ pausada', () => { assert.equal(C.transicao('PUBLICADA', 'PAUSADA').ok, true); assert.equal(C.transicao('PAUSADA', 'PUBLICADA', { publicacao: { data: '2026-12-20', link: 'https://f.com' } }).ok, true); });

console.log('experimentos');
t('abaixo do mínimo: dados insuficientes, sem líder', () => { const r = C.avaliarExperimento({ amostraA: 12, resultadoA: 3, amostraB: 40, resultadoB: 4 }); assert.equal(r.suficiente, false); assert.match(r.aviso, /insuficientes/); assert.equal(r.lider, undefined); });
t('com amostra: aponta líder', () => { const r = C.avaliarExperimento({ amostraA: 30, resultadoA: 6, amostraB: 30, resultadoB: 3 }); assert.equal(r.suficiente, true); assert.equal(r.lider, 'A'); assert.equal(r.taxaA, 20); });

console.log('autopilot e histórico');
t('autopilot não liga sem conta de anúncios conectada', () => { const r = C.autopilotPodeLigar({ conta: 'act_123', servico: 'premium', mercado: 'BR', tetoDia: 20, tetoMes: 300, objetivo: 'mensagens', criteriosPausa: 'CPL > 50' }, { metaConectada: false }); assert.equal(r.ok, false); assert.match(r.falta[0], /não conectado/); });
t('autopilot recusa conta fora do formato e teto incoerente', () => { const r = C.autopilotPodeLigar({ conta: '123', tetoDia: 500, tetoMes: 100 }, { metaConectada: true }); assert.ok(r.falta.some((x) => /act_/.test(x))); assert.ok(r.falta.some((x) => /menor que o mensal/.test(x))); });
t('autopilot com tudo e conta conectada pode ligar', () => { assert.equal(C.autopilotPodeLigar({ conta: 'act_123', servico: 'premium', mercado: 'BR', tetoDia: 20, tetoMes: 300, objetivo: 'mensagens', criteriosPausa: 'CPL > 50' }, { metaConectada: true }).ok, true); });
t('mudança só registra se mudou; guarda antes/depois/motivo', () => { assert.equal(C.mudanca({ campo: 'x', antes: 1, depois: 1 }), null); const m = C.mudanca({ area: 'autopilot', campo: 'tetoDia', antes: 10, depois: 20, motivo: 'teste', em: '2026-12-18T00:00:00Z' }); eq(m, { em: '2026-12-18T00:00:00Z', quem: 'dono', area: 'autopilot', campo: 'tetoDia', antes: 10, depois: 20, motivo: 'teste' }); });
t('estado inicial: autopilot desligado e Meta não conectada', () => { const s = C.estadoInicial(); assert.equal(s.autopilot.ligado, false); assert.equal(s.contas.metaConectada, false); });

console.log('IA sem dado de lead');
t('prompt leva oferta, nicho e canal, e não leva lead', () => {
  const of = C.ofertas('2026-12-18T12:00:00Z').find((o) => o.id === 'premium');
  const { prompt, sistema } = C.montarPromptIA({ servico: 'premium', nicho: 'Toldos', canal: 'facebook', objetivo: 'conversas no WhatsApp', teto: 300 }, of);
  assert.match(prompt, /R\$ 547/); assert.match(prompt, /Toldos/); assert.match(sistema, /Nunca invente/);
  assert.equal(C.promptSemDadoDeLead(prompt, [{ nome: 'Toldos Exemplo Sintético Ltda' }]), true);
});
t('detector pega telefone e nome de lead', () => { assert.equal(C.promptSemDadoDeLead('ligar 45 99999-1234', []), false); assert.equal(C.promptSemDadoDeLead('fale com Padaria Fictícia', [{ nome: 'Padaria Fictícia' }]), false); });
t('rascunho da IA: estado RASCUNHO, hipóteses estimativa, UTMs', () => {
  const r = C.rascunhoDaIA({ nome: 'Toldos BR', hipoteses: [{ metrica: 'CPL', valor: 'R$ 20–40', base: 'referência de mercado' }], criativos: [{ gancho: 'g', mensagem: 'm', cta: 'Solicitar orçamento' }] }, { canal: 'facebook', nicho: 'Toldos' }, { id: 'premium' });
  assert.equal(r.estado, 'RASCUNHO'); assert.equal(r.hipoteses[0].tipo, 'estimativa'); assert.equal(r.criativos[0].utm.utm_content, 'peca-1'); assert.equal(r.utm.utm_campaign, 'toldos-br');
});
t('rascunho com resposta inválida não quebra', () => { const r = C.rascunhoDaIA(null, {}, null); assert.equal(r.estado, 'RASCUNHO'); eq(r.criativos, []); });

console.log('criativos');
t('importar lista e objeto {pecas}', () => { assert.equal(C.importarPecas('[{"gancho":"a"}]').pecas.length, 1); const r = C.importarPecas({ pecas: [{ titulo: 't', canal: 'facebook' }] }); assert.equal(r.pecas[0].estado, 'RASCUNHO'); assert.equal(r.pecas[0].versao, 'v1'); });
t('importar JSON inválido devolve erro', () => { assert.equal(C.importarPecas('{x').ok, false); assert.equal(C.importarPecas({ a: 1 }).ok, false); });
t('peça tem todos os campos do briefing', () => { const p = C.normalizarPeca({}); for (const k of C.CAMPOS_PECA) assert.ok(k in p, k); });

console.log(`\n${ok} passaram, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
