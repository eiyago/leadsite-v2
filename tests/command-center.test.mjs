/* Testes do SALES COMMAND CENTER (js/atendimento-logica.js). Rodar: node tests/command-center.test.mjs
   Sem framework: carrega o arquivo do navegador num contexto isolado (vm) e usa node:assert. Dados 100% sintéticos. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const arq = fileURLToPath(new URL('../js/atendimento-logica.js', import.meta.url));
const ctx = { URL, encodeURIComponent }; vm.createContext(ctx); vm.runInContext(readFileSync(arq, 'utf8'), ctx, { filename: arq });
const A = ctx.AtLogica;
assert.ok(A, 'AtLogica não carregou');

let ok = 0, falhou = 0;
function t(nome, fn) { try { fn(); ok++; console.log('  ok  ' + nome); } catch (e) { falhou++; console.log('  FALHOU  ' + nome + '\n        ' + e.message); } }
const J = (x) => JSON.parse(JSON.stringify(x));
const HOJE = '2026-12-18T15:00:00Z';
const lead = (o = {}) => ({ id: 'x1', nome: 'Barbearia Teste', categoria: 'Barbearia', cidade: 'Cascavel', mercado: 'br', siteTipo: 'sem', rating: 4.8, reviews: 120, ...o });

console.log('funil de 16 etapas');
t('16 etapas, ids únicos, começa em Novo lead e tem as 3 saídas', () => { assert.equal(A.ETAPAS.length, 16); assert.equal(new Set(A.IDS).size, 16); assert.equal(A.ETAPAS[0].nome, 'Novo lead'); for (const id of ['fechado', 'perdido', 'followup_futuro']) assert.ok(A.IDS.includes(id)); });
t('etapa derivada do CRM e do robô quando o operador não marcou', () => {
  assert.equal(A.etapaDe(lead()), 'novo');
  assert.equal(A.etapaDe(lead({ abordadoEm: HOJE })), 'audio_enviado');
  assert.equal(A.etapaDe(lead({ respondeuEm: HOJE })), 'respondeu');
  assert.equal(A.etapaDe(lead({ stage: 'convertido' })), 'fechado');
  assert.equal(A.etapaDe(lead({ etapaRobo: 'optout' })), 'nao_contatar');
  assert.equal(A.etapaDe(lead({ cc: { roteiro: { texto: 'oi' } } })), 'audio_pendente');
});
t('etapa marcada pelo operador vence, mas "não contatar" sempre vence', () => { assert.equal(A.etapaDe(lead({ cc: { etapa: 'proposta' } })), 'proposta'); assert.equal(A.etapaDe(lead({ cc: { etapa: 'proposta', naoContatar: true } })), 'nao_contatar'); });
t('fechar venda exige confirmação do operador', () => { const r = A.mudarEtapa(lead(), 'fechado'); assert.equal(r.ok, false); assert.equal(r.precisaConfirmar, true); assert.equal(A.mudarEtapa(lead(), 'fechado', { confirmado: true }).ok, true); });
t('etapa desconhecida e etapa igual são recusadas', () => { assert.equal(A.mudarEtapa(lead(), 'xyz').ok, false); assert.equal(A.mudarEtapa(lead(), 'novo').ok, false); });
t('nomes das etapas configuráveis sem mudar o id', () => { assert.equal(A.nomeEtapa('novo', { novo: 'Entrou agora' }), 'Entrou agora'); assert.equal(A.nomeEtapa('novo'), 'Novo lead'); });

console.log('KPIs e filtros');
const base = [lead({ id: 'a' }), lead({ id: 'b', cc: { roteiro: { texto: 'x' } } }), lead({ id: 'c', respondeuEm: HOJE }), lead({ id: 'd', cc: { etapa: 'interessado' } }), lead({ id: 'e', cc: { etapa: 'proposta' } }), lead({ id: 'f', stage: 'convertido', valor: 547 }), lead({ id: 'g', mercado: 'en', categoria: 'Dentist', stage: 'convertido', valor: 420, moeda: 'USD' })];
t('KPIs contam cada etapa e somam vendas por moeda', () => {
  const k = A.kpis(base);
  assert.equal(k.leads, 7); assert.equal(k.naoAbordados, 2); assert.equal(k.audiosPendentes, 1); assert.equal(k.conversas, 1); assert.equal(k.interessados, 1); assert.equal(k.propostas, 1); assert.equal(k.fechados, 2);
  assert.deepEqual(J(k.vendas), { BRL: 547, USD: 420 });
});
t('filtros por idioma, nicho, etapa e busca', () => {
  assert.equal(A.filtrar(base, { idioma: 'en' }).length, 1);
  assert.equal(A.filtrar(base, { nicho: 'barbearia' }).length, 6);
  assert.equal(A.filtrar(base, { etapa: 'proposta' }).length, 1);
  assert.equal(A.filtrar(base, { busca: 'dentist' }).length, 1);
});
t('filtro de data descarta lead sem data', () => { const agora = Date.parse(HOJE); assert.equal(A.filtrar([lead({ abordadoEm: HOJE }), lead({ id: 'z' })], { dias: 7 }, agora).length, 1); });

console.log('número para wa.me');
t('BR sem DDI ganha 55', () => { assert.equal(A.numeroWa({ telefone: '(45) 99999-8888', mercado: 'br' }).num, '5545999998888'); });
t('campo wa do robô (internacional) é usado como está', () => { assert.equal(A.numeroWa({ wa: '5545999998888', telefone: '(45) 99999-8888' }).num, '5545999998888'); });
t('+1 e 00 viram número internacional limpo', () => { assert.equal(A.numeroWa({ telefone: '+1 (305) 555-0100', mercado: 'en' }).num, '13055550100'); assert.equal(A.numeroWa({ telefone: '0034 612 345 678', mercado: 'es' }).num, '34612345678'); });
t('exterior sem DDI não abre (não chuta o país)', () => { const r = A.numeroWa({ telefone: '612 345 678', mercado: 'es' }); assert.equal(r.num, null); assert.match(r.motivo, /código do país/); });
t('sem telefone e número curto dão motivo', () => { assert.equal(A.numeroWa({}).num, null); assert.equal(A.numeroWa({ telefone: '9999-888', mercado: 'br' }).num, null); });
t('link wa.me com texto codificado', () => { assert.equal(A.linkWa({ telefone: '(45) 99999-8888' }, 'Oi tudo?'), 'https://wa.me/5545999998888?text=Oi%20tudo%3F'); });

console.log('regras do texto');
t('texto limpo passa', () => { const r = A.verificarTexto('Oi, tudo bem? Aqui é [seu nome], da Nexo Digital. Encontrei a Barbearia Teste e vi as fotos dos cortes no perfil. A gente faz páginas para empresas mostrarem melhor o que fazem. Tive uma ideia para vocês. Posso te mandar um exemplo rapidinho?', { audio: true, primeiroContato: true }); assert.deepEqual(J(r.avisos), []); assert.ok(r.segundos >= 15 && r.segundos <= 35, 'segundos ' + r.segundos); });
t('pega estatística inventada', () => assert.match(A.verificarTexto('Empresas perdem 30% dos clientes').avisos.join(), /percentual/));
t('pega "analisei seu site" sem análise, libera com análise', () => { assert.match(A.verificarTexto('Analisei seu site e vi problemas').avisos.join(), /analisou/); assert.equal(A.verificarTexto('Analisei seu site', { siteAnalisado: true }).avisos.length, 0); });
t('pega urgência falsa em pt, en e es', () => { for (const s of ['Só hoje!', 'Últimas vagas', '50% OFF', 'today only', 'solo hoy']) assert.match(A.verificarTexto(s).avisos.join(), /urgência/, s); });
t('pega preço no primeiro contato', () => assert.match(A.verificarTexto('Faço por R$ 547', { primeiroContato: true }).avisos.join(), /preço/));
t('pega mais de uma mensagem', () => assert.match(A.verificarTexto('Mensagem 1: oi\nMensagem 2: tchau').avisos.join(), /mais de uma/));
t('pega telefone e e-mail no texto', () => { assert.match(A.verificarTexto('me liga 45 99999-8888').avisos.join(), /telefone/); assert.match(A.verificarTexto('mande para a@b.com').avisos.join(), /e-mail/); });
t('áudio curto demais e longo demais', () => { assert.match(A.verificarTexto('Oi, tudo bem?', { audio: true }).avisos.join(), /curto/); assert.match(A.verificarTexto('palavra '.repeat(120), { audio: true }).avisos.join(), /longo/); });

console.log('privacidade para a IA');
t('tira telefone, e-mail e nome da pessoa', () => { const s = A.sanitizarParaIA('Sou o Carlos, meu zap 45 99999-8888, email c@x.com', ['Carlos']); assert.ok(!/Carlos|9999|c@x/.test(s), s); assert.match(s, /\[nome\].*\[telefone\].*\[e-mail\]/); });
t('dados públicos levam a empresa e nunca telefone, e-mail ou contato', () => { const d = A.dadosPublicos(lead({ telefone: '(45) 99999-8888', email: 'a@b.com', contato: 'Carlos Souza', resumoGoogle: 'Atendimento com Carlos Souza' })); const s = JSON.stringify(d); assert.match(s, /Barbearia Teste/); assert.ok(!/9999|a@b|Carlos/.test(s), s); });
t('prompts do roteiro e da resposta não carregam dado pessoal e cabem no limite', () => {
  const l = lead({ telefone: '(45) 99999-8888', contato: 'Carlos Souza', cc: { hist: Array.from({ length: 40 }, (_, i) => A.novoHist('resposta', 'Carlos Souza disse algo longo '.repeat(20), {}, `2026-12-${String(1 + (i % 17)).padStart(2, '0')}T10:00:00Z`)) } });
  for (const p of [A.promptRoteiro(l, { versao: 3, anterior: 'texto anterior do Carlos Souza' }), A.promptResposta(l, 'Oi, sou o Carlos Souza, meu número é 45 99999-8888. Quanto custa? '.repeat(30))]) {
    const tudo = p.sistema + p.prompt; assert.ok(A.promptSemDadoPessoal(tudo, l), 'dado pessoal no prompt'); assert.ok(tudo.length < 7000, 'prompt grande: ' + tudo.length);
  }
});
t('idioma do prompt segue o lead', () => { assert.match(A.promptRoteiro(lead({ mercado: 'en' })).prompt, /inglês dos EUA/); assert.match(A.promptRoteiro(lead({ mercado: 'es' })).prompt, /espanhol/); });

console.log('dossiê (só com evidência)');
const fala = 'Preciso de um site para mostrar os cortes, quero ainda este mês. Tenho uns 600 reais. Achei caro o outro orçamento.';
t('aceita campos com trecho copiado e recusa invenção', () => {
  const r = A.aplicarDossie({}, { necessidade: { valor: 'site para mostrar os cortes', evidencia: 'site para mostrar os cortes' }, urgencia: { valor: 'alta', evidencia: 'quero ainda este mês' }, orcamento: { valor: 'R$ 600', evidencia: 'uns 600 reais' }, decisor: { valor: 'sim', evidencia: 'sou o dono' }, interesse: { valor: 'altíssimo', evidencia: 'Preciso de um site' } }, fala, { em: HOJE });
  assert.deepEqual(J(r.aceitos).sort(), ['necessidade', 'orcamento', 'urgencia']);
  assert.equal(r.dossie.orcamento.numero, 600); assert.equal(r.dossie.decisor, undefined);
  assert.equal(r.recusados.length, 2);
});
t('"não sabemos" e vazio não viram dado', () => { const r = A.aplicarDossie({}, { prazo: { valor: 'não sabemos', evidencia: 'x' }, necessidade: { valor: '', evidencia: '' } }, fala); assert.equal(r.aceitos.length, 0); });
t('objeção entra uma vez', () => { let d = A.aplicarDossie({}, { objecao: { valor: 'preço', evidencia: 'Achei caro' } }, fala).dossie; d = A.aplicarDossie(d, { objecao: { valor: 'Preço', evidencia: 'Achei caro' } }, fala).dossie; assert.equal(d.objecoes.length, 1); });
t('edição manual não exige evidência', () => { const r = A.aplicarDossie({}, { prazo: { valor: 'janeiro' } }, '', { fonte: 'manual' }); assert.equal(r.dossie.prazo.evidencia, 'informado pelo operador'); });
t('lê valores em reais', () => { assert.equal(A.lerValorMonetario('R$ 1.127,00'), 1127); assert.equal(A.lerValorMonetario('uns 2 mil'), 2000); assert.equal(A.lerValorMonetario('sem ideia'), null); });

console.log('nota 0–10');
t('lead sem conversa: nota baixa, confiança baixa, desconhecidos "não sabemos"', () => { const n = A.nota(lead(), HOJE); assert.equal(n.parciais.length, 6); assert.equal(n.confianca, 'baixa'); assert.equal(n.parciais.filter((p) => p.nota == null).length, 5); assert.ok(n.nota < 3.5); assert.equal(n.temperatura, 'frio'); assert.equal(n.parciais.find((p) => p.id === 'urgencia').justificativa, 'não sabemos'); });
t('lead com dossiê completo fica quente e com evidência', () => {
  const d = A.aplicarDossie({}, { necessidade: { valor: 'site', evidencia: 'Preciso de um site' }, urgencia: { valor: 'alta', evidencia: 'ainda este mês' }, interesse: { valor: 'alto', evidencia: 'quero ainda' }, orcamento: { valor: '600', evidencia: '600 reais' } }, fala).dossie;
  d.decisor = { valor: 'sim', evidencia: 'informado pelo operador', fonte: 'manual' };
  const n = A.nota(lead({ cc: { dossie: d, etapa: 'qualificado' } }), HOJE);
  assert.equal(n.confianca, 'alta'); assert.equal(n.temperatura, 'quente'); assert.ok(n.nota >= 7, 'nota ' + n.nota); assert.ok(n.parciais.every((p) => p.nota == null || p.evidencia));
});
t('nota fica entre 0 e 10', () => { for (const l of base) { const n = A.nota(l, HOJE).nota; assert.ok(n >= 0 && n <= 10); } });

console.log('orçamento progressivo e pacote');
t('uma pergunta por vez, na ordem, sem repetir a já feita', () => { assert.equal(A.proximaPerguntaOrcamento({}).id, 'momento'); assert.equal(A.proximaPerguntaOrcamento({ perguntasOrcamento: ['momento'] }).id, 'faixa'); assert.equal(A.proximaPerguntaOrcamento({ urgencia: { valor: 'alta' }, orcamento: { valor: '600' }, necessidade: { valor: 'x' }, sensibilidadePreco: { valor: 'baixa' } }), null); assert.match(A.proximaPerguntaOrcamento({}, 'en').texto, /invest/); });
t('tabela real BR até 31/12 e "a confirmar" depois', () => { const a = A.tabelaPrecos('br', HOJE); assert.deepEqual(J(a.map((p) => p.preco)), [499, 547, 1127, null]); const b = A.tabelaPrecos('br', '2027-01-02T12:00:00Z'); assert.deepEqual(J(b.map((p) => p.preco)), [null, null, 1127, null]); });
t('exterior usa só o cadastrado e marca não validado', () => { const e = A.tabelaPrecos('en', HOJE, { moeda: 'USD' }); assert.equal(e.find((p) => p.id === 'profissional').preco, 420); assert.ok(e.every((p) => p.validado === false)); assert.equal(e.find((p) => p.id === 'premium').preco, null); });
t('recomenda Profissional por padrão, Essencial para simples e cabe no orçamento sem desconto', () => {
  assert.equal(A.recomendarPacote(lead(), HOJE).id, 'profissional');
  assert.equal(A.recomendarPacote(lead({ cc: { dossie: { necessidade: { valor: 'algo simples, só uma página' } } } }), HOJE).id, 'essencial');
  assert.equal(A.recomendarPacote(lead({ cc: { dossie: { necessidade: { valor: 'site com vídeo e várias páginas' } } } }), HOJE).id, 'premium');
  const r = A.recomendarPacote(lead({ cc: { dossie: { orcamento: { valor: '520', numero: 520 } } } }), HOJE); assert.equal(r.id, 'essencial'); assert.equal(r.preco, 499);
  const baixo = A.recomendarPacote(lead({ cc: { dossie: { orcamento: { valor: '200', numero: 200 } } } }), HOJE); assert.equal(baixo.preco, 547); assert.match(baixo.avisos.join(), /desconto/);
});

console.log('oportunidades e follow-up');
t('painel separa quentes, mornos, frios, com orçamento e prontos', () => {
  const d = { necessidade: { valor: 'site', evidencia: 'e' }, interesse: { valor: 'alto', evidencia: 'e' }, orcamento: { valor: '600', numero: 600, evidencia: 'e' }, urgencia: { valor: 'alta', evidencia: 'e' }, decisor: { valor: 'sim', evidencia: 'e' } };
  const o = A.oportunidades([lead({ id: 'q', cc: { dossie: d, etapa: 'interessado' } }), lead({ id: 'f' }), lead({ id: 'x', stage: 'convertido' })], HOJE);
  assert.equal(o.quentes[0].id, 'q'); assert.equal(o.frios[0].id, 'f'); assert.equal(o.orcamento.length, 1); assert.equal(o.prontos[0].id, 'q'); assert.ok(![...o.quentes, ...o.mornos, ...o.frios].some((i) => i.id === 'x'));
});
t('follow-up: bloqueado para "não contatar", data obrigatória e no máximo 2 abertos', () => {
  assert.equal(A.novoFollowup(lead({ cc: { naoContatar: true } }), '2026-12-20').ok, false);
  assert.equal(A.novoFollowup(lead(), '').ok, false);
  assert.equal(A.novoFollowup(lead({ cc: { followups: [{ data: '2026-12-19' }, { data: '2026-12-20' }] } }), '2026-12-21').ok, false);
  assert.equal(A.novoFollowup(lead(), '2026-12-20').ok, true);
});
t('pendentes: atrasado, hoje e bloqueado', () => { const p = A.followupsPendentes([lead({ id: 'a', cc: { followups: [{ data: '2026-12-17' }, { data: '2026-12-18' }, { data: '2026-12-19', feito: true }] } }), lead({ id: 'b', cc: { naoContatar: true, followups: [{ data: '2026-12-25' }] } })], Date.parse(HOJE)); assert.equal(p.length, 3); assert.equal(p[0].atrasado, true); assert.equal(p[1].hoje, true); assert.equal(p[2].bloqueado, true); });

console.log('links de pagamento');
const L1 = A.normalizarLink({ valor: '547', moeda: 'brl', plataforma: 'infinitepay', descricao: 'Premium', url: 'https://example.com/teste' }, HOJE).link;
const L2 = A.normalizarLink({ valor: 250, moeda: 'USD', plataforma: 'stripe', url: 'https://example.com/usd250' }, HOJE).link;
t('cadastro valida valor, moeda, plataforma e https', () => {
  assert.equal(L1.valor, 547); assert.equal(L1.moeda, 'BRL');
  assert.equal(A.normalizarLink({ valor: 0, moeda: 'BRL', plataforma: 'stripe', url: 'https://a.com' }).ok, false);
  assert.equal(A.normalizarLink({ valor: 10, moeda: 'XYZ', plataforma: 'stripe', url: 'https://a.com' }).ok, false);
  assert.equal(A.normalizarLink({ valor: 10, moeda: 'BRL', plataforma: 'paypal', url: 'https://a.com' }).ok, false);
  assert.equal(A.normalizarLink({ valor: 10, moeda: 'BRL', plataforma: 'stripe', url: 'http://a.com' }).ok, false);
  assert.equal(A.normalizarLink({ valor: 10, moeda: 'BRL', plataforma: 'stripe', url: 'javascript:alert(1)' }).ok, false);
});
t('sugere o link salvo com mesmo valor e moeda (reutilizado)', () => { assert.equal(A.sugerirLink([L1, L2], 547, 'BRL').link.url, 'https://example.com/teste'); assert.equal(A.sugerirLink([L1, L2], 250, 'usd').link.id, L2.id); });
t('valor igual em outra moeda não serve; sem link manda criar (nunca inventa)', () => { const r = A.sugerirLink([L1, L2], 547, 'USD'); assert.equal(r.link, null); assert.match(r.msg, /crie um link de US\$ 547 na InfinitePay ou Stripe/); });
t('mensagem de fechamento: Pix sem chave no Brasil, só link no exterior', () => {
  const br = A.mensagemFechamento(lead(), { pacote: 'Profissional', valor: 547, moeda: 'BRL', link: L1.url }); assert.match(br, /Pix: \[chave Pix\]/); assert.match(br, /example\.com\/teste/); assert.match(br, /R\$ 547/);
  const en = A.mensagemFechamento(lead({ mercado: 'en' }), { pacote: 'Pro', valor: 250, moeda: 'USD' }); assert.ok(!/Pix/.test(en)); assert.match(en, /\[cole aqui o link de pagamento\]/);
});

console.log('IA: leitura e modelo sem IA');
t('IA não marca venda: "fechado" vira aguardando pagamento com aviso', () => { const r = A.lerRecomendacaoIA({ mensagem: 'ok', etapa_sugerida: 'fechado', formato: 'audio' }); assert.equal(r.rec.etapaSugerida, 'aguardando_pagamento'); assert.match(r.rec.aviso, /confirmação/); assert.equal(r.rec.formato, 'audio'); });
t('resposta sem mensagem é recusada; formato inválido vira texto', () => { assert.equal(A.lerRecomendacaoIA({}).ok, false); assert.equal(A.lerRecomendacaoIA({ mensagem: 'x', formato: 'video' }).rec.formato, 'texto'); });
t('roteiro da IA lido de JSON ou texto', () => { assert.equal(A.lerRoteiroIA({ roteiro: 'Oi' }).roteiro, 'Oi'); assert.equal(A.lerRoteiroIA('Oi').roteiro, 'Oi'); assert.equal(A.lerRoteiroIA({}).ok, false); });
t('classifica pedido para parar → não contatar', () => { for (const s of ['Para de me mandar mensagem', 'não quero receber', 'stop', 'no me escribas más']) assert.equal(A.classificarResposta(s), 'parar', s); assert.equal(A.recomendacaoModelo(lead(), 'pare por favor').rec.etapaSugerida, 'nao_contatar'); });
t('classifica preço, já tem site e positivo', () => { assert.equal(A.classificarResposta('Quanto custa?'), 'preco'); assert.equal(A.classificarResposta('Já tenho site'), 'ja_tem'); assert.equal(A.classificarResposta('Pode mandar sim'), 'positivo'); });
t('modelo sem IA no idioma do lead e com campos marcados', () => { const m = A.roteiroModelo(lead({ mercado: 'es' }), { tom: 'direto' }); assert.match(m, /Nexo Digital/); assert.match(m, /\[seu nome\]/); assert.match(m, /\[observación|\[observação/); assert.equal(A.verificarTexto(m, { primeiroContato: true }).avisos.filter((a) => !/áudio/.test(a)).length, 0); });
t('modelo pt agora é o script final (v2) e segue as regras do texto', () => { const m = A.roteiroModelo(lead(), { operador: 'Yago Oliveira' }); assert.match(m, /Aqui é Yago Oliveira|Quem fala é Yago Oliveira/); assert.equal(A.verificarTexto(m, { primeiroContato: true, fluxo: 'ativo' }).avisos.length, 0); });

console.log('resumo executivo');
t('resumo diz o que não sabemos e não inventa investimento', () => { const r = A.resumoExecutivo(lead(), HOJE); assert.equal(r.investimento, 'não sabemos'); assert.equal(r.precisa, 'não sabemos'); assert.equal(r.falta.length, 7); assert.match(r.estrategia, /Primeiro contato/); });
t('resumo de "não contatar" não sugere ação', () => assert.match(A.resumoExecutivo(lead({ cc: { naoContatar: true } }), HOJE).estrategia, /Não contatar/));

console.log('oportunidades (novos leads, filtro cirúrgico)');
const novo = (o = {}) => lead({ id: 'n' + Math.random().toString(36).slice(2, 7), telefone: '(45) 99999-8888', categoria: 'Clínica de estética', fotos: [1, 2, 3, 4], ...o });
t('passa só com gargalo visível + algum outro critério; quente com 3 outros', () => {
  const f = A.filtroCirurgico(novo()); assert.equal(f.passa, true); assert.equal(f.temperatura, 'quente');
  assert.equal(A.filtroCirurgico(novo({ siteTipo: 'tem' })).passa, false);
  const so = A.filtroCirurgico(novo({ categoria: 'Barbearia', fotos: [], reviews: 0 })); assert.equal(so.passa, false);
  assert.equal(A.filtroCirurgico(novo({ categoria: 'Barbearia', fotos: [], reviews: 50, rating: 4.6 })).temperatura, 'morno');
  assert.equal(A.filtroCirurgico(novo({ categoria: 'Barbearia', fotos: [], reviews: 50, rating: 4.1 })).temperatura, 'frio');
});
t('ticket alto: campo do arquivo manda; sem ele, a regra por categoria; sem dado, sem selo', () => {
  assert.equal(A.ticketAlto({ ticket: 'alto', categoria: 'Barbearia' }), true);
  assert.equal(A.ticketAlto({ ticket: 'medio', categoria: 'Clínica odontológica' }), false, 'o arquivo vale mais que a categoria');
  assert.equal(A.ticketAlto({ categoria: 'Clínica odontológica' }), true);
  assert.equal(A.ticketAlto({ categoria: 'Barbearia' }), false);
  assert.equal(A.ticketAlto({}), false); assert.equal(A.ticketAlto(null), false);
  const l = novo({ categoria: 'Barbearia', rating: 4.5, reviews: 100 });
  assert.deepEqual(A.temperaturaLead({ ...l, ticket: 'alto' }), A.temperaturaLead(l), 'o selo não muda a temperatura');
});
t('temperatura recalibrada (18/12): quente, morno e frio com sinais reais', () => {
  const T = (o) => A.temperaturaLead(novo(o)).temperatura;
  assert.equal(T({ categoria: 'Barbearia', rating: 4.5, reviews: 100 }), 'quente');
  assert.equal(T({ categoria: 'Clínica odontológica', rating: 4.0, reviews: 40 }), 'quente', 'ticket alto com 40 avaliações');
  assert.equal(T({ categoria: 'Barbearia', rating: 4.9, reviews: 99 }), 'morno');
  assert.equal(T({ categoria: 'Barbearia', rating: 3.9, reviews: 10, siteTipo: 'social' }), 'morno', 'só Instagram');
  assert.equal(T({ categoria: 'Barbearia', rating: 4.0, reviews: 20 }), 'frio');
  assert.equal(T({ rating: 4.9, reviews: 500, telefone: '(45) 3222-1111', wa: '', mobile: false }), 'frio', 'sem celular');
  assert.equal(T({ rating: 4.9, reviews: 500, siteTipo: 'tem' }), 'frio');
  const f = A.temperaturaLead(novo({ temperatura: 'quente', motivo: '4,8★ com 441 avaliações; sem site; ticket alto; detalhe longo' }));
  assert.equal(f.temperatura, 'quente'); assert.equal(f.motivo, '4,8★ com 441 avaliações · sem site');
  assert.match(A.temperaturaLead(novo({ rating: 4.8, reviews: 120 })).motivo, /sem site próprio · 4,8★ \(120\) · ticket alto · WhatsApp celular/);
});
t('campo que não existe não pontua (sem fotos, sem avaliações, sem dono)', () => { const f = A.filtroCirurgico({ siteTipo: 'sem', categoria: 'Barbearia' }); assert.equal(f.pontos, 1); assert.ok(!f.criterios.some((c) => ['marca', 'caixa', 'dono'].includes(c.id))); });
t('só não contatados, com telefone válido e fora de "não contatar"', () => {
  const ls = [novo({ id: 'ok' }), novo({ id: 'ab', abordadoEm: HOJE }), novo({ id: 'resp', respondeuEm: HOJE }), novo({ id: 'conv', conversa: [{ papel: 'eu', texto: 'oi' }] }), novo({ id: 'st', stage: 'abordado' }), novo({ id: 'sem', telefone: '', wa: '', telDigits: '' }), novo({ id: 'nc', cc: { naoContatar: true } }), novo({ id: 'opt', etapaRobo: 'optout' }), novo({ id: 'aud', cc: { audioEnviadoEm: HOJE } })];
  assert.deepEqual(J(A.oportunidadesNovas(ls, { quando: HOJE }).map((c) => c.id)), ['ok']);
});
t('nunca mostra Geraal, Lucas (GRL Masso), Priscilla nem Empório com Arte', () => {
  const ls = ['Geraal Arquitetura', 'GRL Masso Estética', 'Studio Lucas', 'Clínica Priscilla', 'Empório com Arte', 'Emporio com Arte Buffet'].map((nome) => novo({ nome }));
  assert.equal(A.oportunidadesNovas(ls, { quando: HOJE }).length, 0);
  assert.equal(A.oportunidadesNovas([novo({ nome: 'Clínica X', contato: 'Priscilla' })], { quando: HOJE }).length, 0);
});
t('card: valor só da tabela real, motivo, tags e link wa.me sem texto', () => {
  const c = A.oportunidadesNovas([novo({ reviews: 120, rating: 4.8 })], { quando: HOJE })[0];
  assert.equal(c.valorTxt, 'R$ 547'); assert.equal(c.pacote, 'Profissional'); assert.match(c.motivo, /sem site próprio.*4,8★ com 120 avaliações/);
  assert.equal(c.link, 'https://wa.me/5545999998888'); assert.ok(c.tags.includes('Gargalo visível'));
  assert.ok(!/mensal|recorr|\/m[eê]s/i.test(JSON.stringify(c)));
  assert.equal(A.oportunidadesNovas([novo()], { quando: '2027-01-05T12:00:00Z' })[0].valorTxt, 'a confirmar');
});
t('sem avaliações no dado, o motivo não cita avaliações', () => { const c = A.cardOportunidade(novo({ reviews: 0, rating: 0 }), HOJE); assert.ok(!/avalia/.test(c.motivo)); });
t('filtro por temperatura e ordem por nota', () => {
  const ls = [novo({ id: 'f', categoria: 'Barbearia', fotos: [], reviews: 50, rating: 4.6 }), novo({ id: 'q', reviews: 200, rating: 4.9 }), novo({ id: 'm', categoria: 'Barbearia', reviews: 40, rating: 4.5 })];
  assert.deepEqual(J(A.oportunidadesNovas(ls, { quando: HOJE }).map((c) => c.id)), ['q', 'm', 'f']);
  assert.deepEqual(J(A.oportunidadesNovas(ls, { quando: HOJE, temperatura: 'morno' }).map((c) => c.id)), ['m', 'f']);
});

console.log('script de vendas final (v2)');
const TEL = { telefone: '+55 45 99999-1234' };
t('fluxo: ativo por padrão; inbound pela origem ou marcado à mão', () => {
  assert.equal(A.fluxoDe(lead()), 'ativo'); assert.equal(A.fluxoDe(lead({ origem: 'robo' })), 'ativo');
  for (const o of ['quiz', 'site', 'anuncio', 'anúncio', 'indicacao', 'Indicação', 'inbound']) assert.equal(A.fluxoDe(lead({ origem: o })), 'inbound', o);
  assert.equal(A.fluxoDe(lead({ cc: { fluxo: 'inbound' } })), 'inbound'); assert.equal(A.fluxoDe(lead({ origem: 'quiz', cc: { fluxo: 'ativo' } })), 'ativo');
});
t('os dois fluxos mantêm todos os blocos, na ordem, com as ressalvas', () => {
  const at = A.roteiroScript(lead({ id: 'a1' }), { operador: 'Yago Oliveira' });
  const ordem = [/tudo (bem|certo)\?/, /Yago Oliveira, da Nexo Digital/, /Barbearia Teste/, /pedir orçamento/, /em alguns cenários, estudos apontam/i, /conforme a referência utilizada/, /páginas/, /dependendo do valor de cada novo cliente/, /duas pergunt/];
  let pos = -1; for (const re of ordem) { const i = at.search(re); assert.ok(i > pos, 'fora de ordem: ' + re); pos = i; }
  assert.ok(A.conferirScript(at, 'ativo').ok); assert.match(at, /\?$/);
  const ib = A.roteiroScript(lead({ id: 'b1', origem: 'quiz' }), { operador: 'Yago Oliveira' });
  pos = -1; for (const re of [/Nexo Digital/, /chamou a gente/, /pedir orçamento/, /conforme a referência utilizada/, /página/, /dependendo do ticket do negócio/, /começando do zero ou já tem um site\?$/]) { const i = ib.search(re); assert.ok(i > pos, 'inbound fora de ordem: ' + re); pos = i; }
  assert.ok(A.conferirScript(ib, 'inbound').ok);
});
t('variação determinística pelo id (mesmo id = mesmo texto; ids diferentes variam)', () => {
  const l = lead({ id: 'fixo' }); assert.equal(A.roteiroScript(l), A.roteiroScript(l));
  const textos = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => A.roteiroScript(lead({ id })))); assert.ok(textos.size >= 3, 'pouca variação: ' + textos.size);
});
t('[observação verdadeira] só com dado real; nada inventado quando falta dado', () => {
  assert.match(A.observacaoVerdadeira(lead()), /4,8 estrelas no Google, mas nenhum site próprio/);
  assert.match(A.observacaoVerdadeira(lead({ siteTipo: 'social', reviews: 3 })), /Instagram/);
  assert.match(A.observacaoVerdadeira(lead({ cc: { observacao: 'As fotos dos cortes no Instagram.' } })), /^que as fotos dos cortes no Instagram$/);
  const vazio = { id: 'v', nome: 'Loja X' }; assert.equal(A.observacaoVerdadeira(vazio), '');
  const r = A.roteiroScript(vazio); assert.doesNotMatch(r, /percebi|reparei|\[observa/); assert.doesNotMatch(r, /estrelas|avaliaç/);
});
t('[nome]: usa o contato; sem contato some sem deixar vírgula', () => {
  assert.match(A.roteiroScript(lead({ id: 'n1', contato: 'Ana' })), /^(Oi|Olá), Ana, tudo (bem|certo)\?/);
  const sem = A.roteiroScript(lead({ id: 'n1' })); assert.match(sem, /^(Oi|Olá), tudo (bem|certo)\?/); assert.doesNotMatch(sem, /\[nome\]|,,|, ,/);
  assert.match(A.roteiroScript(lead()), /\[seu nome\]/, 'sem operador fica [seu nome] para Etapas e ajustes');
});
t('verificarTexto aceita os 30% com a ressalva e acusa quando a ressalva some', () => {
  const at = A.roteiroScript(lead(), { operador: 'Yago' });
  assert.equal(A.verificarTexto(at, { primeiroContato: true }).avisos.filter((a) => /percentual/.test(a)).length, 0);
  const cortado = at.replace(/, conforme a referência utilizada/, '');
  assert.match(A.verificarTexto(cortado, { fluxo: 'ativo' }).avisos.join(), /percentual/); assert.match(A.verificarTexto(cortado, { fluxo: 'ativo' }).avisos.join(), /faltou do script/);
});
t('tempo do áudio: script completo cabe na faixa de 20–45 s estimados (~30 s falados)', () => {
  for (const id of ['a', 'b', 'c', 'd']) for (const o of [{}, { origem: 'quiz' }, { siteTipo: 'social' }]) { const sg = A.estimarSegundos(A.roteiroScript(lead({ id, contato: 'Ana', ...o }), { operador: 'Yago Oliveira' })); assert.ok(sg >= 20 && sg <= 45, id + ' ' + sg); }
});
t('inglês e espanhol continuam no modelo antigo (script novo só no Brasil)', () => { assert.doesNotMatch(A.roteiroModelo(lead({ mercado: 'en' })), /30%/); assert.doesNotMatch(A.roteiroModelo(lead({ mercado: 'es' })), /30%/); });
t('prompt da IA (pt): segue o script, sem telefone nem nome do contato', () => {
  const l = lead({ contato: 'Mariana Souza', ...TEL }); const { sistema, prompt } = A.promptRoteiro(l);
  assert.match(prompt, /20 a 30 segundos/); assert.match(prompt, /conforme a referência utilizada/); assert.match(prompt, /MESMA ORDEM/);
  assert.doesNotMatch(prompt, /Mariana|99999/); assert.ok(A.promptSemDadoPessoal(sistema + prompt, l));
});
t('biblioteca: etapas 2–5 do fluxo certo + 7 objeções, com a empresa preenchida', () => {
  const b = A.bibliotecaDe(lead()); assert.equal(b.fluxo, 'ativo'); assert.deepEqual(J(b.etapas.map((e) => e.etapa)), [2, 3, 4, 5]); assert.equal(b.objecoes.length, 7);
  assert.match(b.etapas[2].itens[0].texto, /pensando na Barbearia Teste/); assert.match(b.etapas[0].itens[0].texto, /Instagram, indicação/);
  const bi = A.bibliotecaDe(lead({ origem: 'quiz' })); assert.equal(bi.fluxo, 'inbound'); assert.match(bi.etapas[0].itens[0].texto, /principal objetivo/);
});
t('fechamento do robô: valores reais preenchidos e link no fim', () => {
  const m = A.mensagemFechamentoScript('ativo', { escopo: 'site Premium', valor: 547, prazo: '7 dias úteis', link: 'https://exemplo.test/pg' });
  assert.match(m, /site Premium, por R\$\s?547\b/); assert.match(m, /7 dias úteis/); assert.match(m, /https:\/\/exemplo\.test\/pg$/);
  assert.match(A.mensagemFechamentoScript('inbound', {}), /\[escopo\].*\[valor\]/);
});

console.log('rodadas');
t('horários: padrão 5 rodadas × 4; só 07:00–17:59', () => {
  assert.deepEqual(J(A.RODADAS_PADRAO), ['08:00', '09:30', '11:00', '13:30', '15:30']); assert.equal(A.POR_RODADA_PADRAO, 4);
  const v = A.validarHorarios('6:30, 7:00, 9h30, 17:59, 18:00, 25:00, abc, 08:00, 8:00'); assert.deepEqual(J(v.ok), ['07:00', '08:00', '09:30', '17:59']); assert.deepEqual(J(v.invalidos), ['6:30', '18:00', '25:00', 'abc']);
});
t('amanhã de sexta 18/12 é sábado 19/12; de sábado pula o domingo', () => {
  assert.equal(A.proximoDiaUtil(new Date('2026-12-18T22:00:00Z')), '2026-12-19');
  assert.equal(A.proximoDiaUtil(new Date('2026-12-19T15:00:00Z')), '2026-12-21');
  assert.equal(A.proximoDiaUtil(new Date('2026-12-19T02:30:00Z')), '2026-12-19', '23h30 de sexta em Brasília');
});
t('montarRodadas: pendentes primeiro, sem repetir, 20 por dia; domingo vazio', () => {
  const pend = [{ id: 'p1', nome: 'P1' }, { id: 'p2', nome: 'P2' }], cards = Array.from({ length: 30 }, (_, i) => ({ id: i === 0 ? 'p1' : 'c' + i, nome: 'C' + i }));
  const r = A.montarRodadas(pend, cards, { dia: '2026-12-19' });
  assert.equal(r.rodadas.length, 5); assert.equal(r.total, 20); assert.deepEqual(J(r.rodadas[0].itens.map((i) => i.id)), ['p1', 'p2', 'c1', 'c2']); assert.equal(r.rodadas[0].itens[0].origem, 'pendente');
  assert.equal(A.montarRodadas(pend, cards, { dia: '2026-12-20' }).total, 0);
  const r2 = A.montarRodadas(pend, cards, { horarios: ['07:00', '19:00'], porRodada: 3 }); assert.equal(r2.rodadas.length, 1); assert.equal(r2.total, 3);
});
t('só Brasil: mercado br com telefone +55', () => {
  assert.ok(A.ehBrasil(lead(TEL))); assert.ok(!A.ehBrasil(lead({ mercado: 'en', telefone: '+1 305 555 0101' }))); assert.ok(!A.ehBrasil(lead({ telefone: '+351 912 345 678' })));
});

console.log('robô local: /script/iniciar e fila');
t('payload com os campos pedidos (telefone vai só para o robô local)', () => {
  const p = A.payloadIniciar(lead({ ...TEL, contato: 'Ana', site: '', maps: 'https://maps.test/x', endereco: 'Rua A' }), { roteiro: 'texto', audioEnviadoEm: HOJE });
  assert.deepEqual(Object.keys(p).sort(), ['audioEnviadoEm', 'categoria', 'cidade', 'contato', 'endereco', 'fluxo', 'id', 'maps', 'nome', 'rating', 'reviews', 'roteiro', 'site', 'siteTipo', 'telefone', 'wa'].sort());
  assert.equal(p.fluxo, 'ativo'); assert.equal(p.wa, '5545999991234@c.us'); assert.equal(p.roteiro, 'texto'); assert.equal(p.audioEnviadoEm, HOJE);
  assert.equal(A.payloadIniciar(lead({ ...TEL, origem: 'quiz' })).fluxo, 'inbound');
});
t('fila: um item por lead, o mais novo substitui', () => {
  let f = A.enfileirar([], { id: 'a', roteiro: '1' }); f = A.enfileirar(f, { id: 'b' }); f = A.enfileirar(f, { id: 'a', roteiro: '2' });
  assert.equal(f.length, 2); assert.equal(f.find((x) => x.id === 'a').roteiro, '2'); assert.ok(f[1].enfileiradoEm);
});

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
