/* o vendedor: minera, aborda aos poucos, faz follow-up, conversa e te chama na hora de fechar */
import { CFG, agoraBR } from './config.js';
import { DB } from './db.js';
import { buscar, enriquecer, buscarNegocio, telefoneInfo, pontuar } from './places.js';
import { linkPrevia, linkLongo } from './site-link.js';
import { modoSemIA } from './ai.js';
import * as F from './funil.js';
import * as AB from './ab.js';
import fs from 'node:fs';
import { conectado, enviar, enviarAudio, enviarVideo, jidDoNumero, onMensagem, onMinhaMensagem } from './wa.js';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { planoDe, precoPlano, nomePlano } from './plano.js';
import * as Script from './script.js';
import { ehPT, horaPT, abrirPT, PARAR } from './pt.js';
import { rodarRetornos } from './txt.js';

const DIA = 864e5;
const dias = (iso) => (iso ? (Date.now() - new Date(iso)) / DIA : 0);
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
let ownerJid = null;
let ocupado = false;

/* ---------- ritmo anti-ban ---------- */
export function cotaHoje() {
  // exceção de um dia só (ex.: "hoje pode passar do limite"); amanhã volta ao normal sozinho
  const ex = DB.meta.excecaoHoje;
  if (ex && ex.data === agoraBR().data && ex.cota) return ex.cota;
  const d = Math.floor(dias(DB.meta.inicio));
  return Math.min(CFG.maximoPorDia, CFG.inicioPorDia + CFG.aumentoPorDia * d);
}
const dentroDaJanela = (t) => CFG.diasAtivos.includes(t.dia) && (t.dia !== 0 || DB.meta.domingoLivre === t.data) && t.hora >= CFG.horaInicio && t.hora < Math.max(CFG.horaFim, Script.fimDoDia());
const podeResponder = (t) => t.hora >= CFG.respostaInicio && t.hora < CFG.respostaFim;

/* ritmo: 3 a 4 mensagens por hora (uma a cada ~15–20 min, com variação natural).
   O teto do dia (cotaHoje) continua valendo por cima disso. */
function proximoIntervalo() {
  const ex = DB.meta.excecaoHoje;
  const fixo = ex && ex.data === agoraBR().data && ex.porHora;
  const porHora = fixo || CFG.minPorHora + Math.random() * (CFG.maxPorHora - CFG.minPorHora);
  const base = 60 / porHora;
  return (base + (Math.random() * 3 - 1.5)) * 60e3;
}
/* depois de qualquer mensagem iniciada pelo robô, segura a próxima para não passar de 4/hora */
const segurarRitmo = () => DB.setMeta('proximoEnvio', Math.max(DB.meta.proximoEnvio || 0, Date.now() + proximoIntervalo()));

/* ---------- campanha por cidade ---------- */
export const cidadeAtual = () => DB.meta.cidade || CFG.cidade;

/* ---------- avisos para você ---------- */
async function avisar(texto) {
  try {
    if (!ownerJid) ownerJid = await jidDoNumero(CFG.meuWhats.startsWith('55') ? CFG.meuWhats : '55' + CFG.meuWhats);
    if (ownerJid) await enviar(ownerJid, texto);
  } catch (e) { log('[aviso] falhou:', e.message); }
}
const linkChat = (l) => `https://wa.me/${l.wa}`;

/* ---------- mineração ---------- */
/* quente OU morno, sem site. Celular → WhatsApp; sem celular mas com Instagram → fila do Instagram (nunca os dois) */
const temInsta = (l) => /instagram\.com\//i.test(l.site || '');
const encaixa = (l) => ['quente', 'morno'].includes(l.temp) && l.siteTipo !== 'tem' && (l.mobile || temInsta(l));
const canalDe = (l) => (l.mobile ? 'whatsapp' : 'instagram');

async function minerar(cidadeForcada, catForcada) {
  const cidade = cidadeForcada || cidadeAtual();
  const cat = catForcada || CFG.categorias[DB.meta.catIdx % CFG.categorias.length];
  if (!catForcada) DB.setMeta('catIdx', DB.meta.catIdx + 1);
  log(`⛏️  Minerando "${cat}" em ${cidade}…`);
  const achados = await buscar(cat, cidade, 60);
  let novos = 0;
  for (const l of achados) {
    if (DB.lead(l.id) || !encaixa(l)) continue;
    const canal = canalDe(l);
    DB.upsert({ ...l, canal, etapa: canal === 'instagram' ? 'ig_fila' : 'fila', mineradoEm: new Date().toISOString() });
    novos++;
  }
  // conta rodadas seguidas sem nada novo: quando passar por TODOS os nichos sem achar nada, a cidade esgotou
  DB.setMeta('rodadasSecas', novos ? 0 : (DB.meta.rodadasSecas || 0) + 1);
  log(`   +${novos} leads sem site (quentes/mornos) · Instagram na fila: ${DB.leads().filter((x) => x.etapa === 'ig_fila').length}`);
  return novos;
}

/* mede o potencial de uma cidade: leads quentes, sem site e com celular em vários nichos */
async function medirCidade(cidade) {
  const amostra = CFG.categorias.slice(0, 4);
  let total = 0; const porNicho = {};
  for (const cat of amostra) {
    try { const r = await buscar(cat, cidade, 20); const n = r.filter((l) => encaixa(l) && !DB.lead(l.id)).length; porNicho[cat] = n; total += n; }
    catch (e) { log(`   [medir ${cidade}] ${e.message}`); }
  }
  return { cidade, total, nichos: Object.values(porNicho).filter((n) => n > 0).length, porNicho };
}

/* cidade esgotou: testa as próximas da lista, escolhe a de maior potencial e troca a campanha */
export async function trocarCidade(forcada) {
  const usadas = new Set([...(DB.meta.cidadesUsadas || []), cidadeAtual()]);
  let escolha;
  if (forcada) escolha = { cidade: forcada, total: null };
  else {
    const candidatas = CFG.cidades.filter((c) => !usadas.has(c)).slice(0, 4);
    if (!candidatas.length) {
      await avisar(`🏁 *${cidadeAtual()}* esgotou e acabaram as cidades da lista.\nMande /cidade Nome, UF para escolher a próxima (ou adicione em CIDADES no .env).`);
      DB.setMeta('rodadasSecas', 0);
      return null;
    }
    log(`🗺️  ${cidadeAtual()} esgotou. Medindo potencial de: ${candidatas.join(' | ')}`);
    const medidas = [];
    for (const c of candidatas) medidas.push(await medirCidade(c));
    medidas.sort((a, b) => b.total - a.total || b.nichos - a.nichos);
    escolha = medidas[0];
    log(`   potencial: ${medidas.map((m) => `${m.cidade}=${m.total}`).join(', ')}`);
  }
  const anterior = cidadeAtual();
  DB.setMeta('cidadesUsadas', [...usadas]);
  DB.setMeta('cidade', escolha.cidade);
  DB.setMeta('catIdx', 0);
  DB.setMeta('rodadasSecas', 0);
  log(`🚚 Nova campanha: ${escolha.cidade}`);
  await avisar(`🚚 *Nova campanha: ${escolha.cidade}*\n${forcada ? 'Trocada por você.' : `${anterior} esgotou (todos os nichos sem leads novos quentes e sem site). Escolhi a cidade de maior potencial: ${escolha.total} leads prontos só na amostra.`}\nO ritmo e a cota continuam os mesmos.`);
  return escolha;
}

/* 18/12 (diagnóstico da equipe): link de app de agenda ou delivery = cai em robô; pula (manual passa) */
const APP_ROBO = /appbarber|minhaagenda|booksy|trinks|avec\.app|simplesagenda|salaovip|bestbarbers|cashbarber|ifood|anota\.?ai|goomer|menudino|aiqfome|deliverydireto|neemo|saipos/i;
/* dia estendido: a partir das 18h só quem abre à noite (l.noiteEm = data); antes disso, guarda a cota deles */
export function cabeNoTurno(l, t, leads = DB.leads(), usados = DB.enviadosHoje(t.data), cota = cotaHoje()) {
  const daNoite = (x) => x.noiteEm === t.data && x.etapa === 'fila' && !x.abordadoEm;
  if (t.dia === 0) return DB.meta.domingoLivre === t.data && l.abreEm === t.data && cota > usados; // domingo liberado: só quem abre hoje
  if (t.hora >= 18) return daNoite(l);
  const lib = DB.meta.liberarNoite === t.data; // o dono mandou seguir sem guardar a cota da noite (só naquele dia)
  return !daNoite(l) && cota - usados > (lib ? 0 : leads.filter(daNoite).length);
}
function proximoNovo() {
  const t = agoraBR(), todos = DB.leads();
  return todos.filter((l) => cabeNoTurno(l, t, todos) && (!Script.audioAuto() || (String(l.textoWpp || '').length >= 60 && !Script.bloqueado(l) && !l.txt && !l.respondeu && !l.naoContatar && l.semSiteOk && Script.cidadeAlvo(l) && !Script.temSiteAchado(l))) && l.etapa === 'fila' && (l.wppOk || l.manual) && !l.soDono && !l.abordadoEm && (l.manual || !APP_ROBO.test(l.site || '')) && (!ehPT(l) || horaPT(t)))
    .sort((a, b) => (b.manual ? 1 : 0) - (a.manual ? 1 : 0) || (Script.trilhaCnpj(b, false) ? 1 : 0) - (Script.trilhaCnpj(a, false) ? 1 : 0) || String(a.wppOk).localeCompare(String(b.wppOk)))[0]; // busca por CNPJ na frente (dono, 21/12)
}

/* ---------- texto livre do dono (23/12): o texto que o Yago escreveu sai igual, sem áudio nem roteiro ----------
   chip 1: sai agora por este robô; chip 2: vai para o conector do TXT como texto frio. A resposta vai para o Yago
   (etapa 'negociando' no chip 1; no chip 2 o TXT registra). Só número novo, dentro do horário, e conta na cota do dia. */
export async function textoLivre({ id, nome, wa, chip, texto, extra = {} }) {
  texto = String(texto || '').trim(); wa = String(wa || '').replace(/\D/g, ''); chip = Number(chip);
  if (!id || !nome) throw new Error('informe id e nome');
  if (![1, 2].includes(chip)) throw new Error('chip deve ser 1 ou 2');
  if (!/^55\d{10,11}$/.test(wa)) throw new Error('WhatsApp inválido');
  if (texto.length < 60) throw new Error('texto curto demais');
  const ex = DB.lead(id) || DB.leads().find((x) => x.wa === wa);
  if (ex && (ex.abordadoEm || ex.txt || ex.respondeu || ex.naoContatar || ex.soDono || ex.etapa === 'optout')) throw new Error('esse contato já foi chamado: ' + ex.nome);
  const t = agoraBR(); if (!dentroDaJanela(t)) throw new Error('fora do horário de envio');
  if (DB.enviadosHoje(t.data) >= cotaHoje()) throw new Error('a cota de hoje já acabou');
  const em = new Date().toISOString();
  const base = { ...extra, id, nome, wa, textoWpp: texto, textoLivre: true, semSiteOk: t.data, canal: 'whatsapp', manual: true, mineradoEm: ex?.mineradoEm || em };
  if (chip === 2) {
    DB.upsert({ ...base, etapa: 'txt_frio', txt: { wa, onde: 'número divulgado pela empresa [texto livre do dono]', fase: 'frio', audio: false, texto, estado: 'pendente', em, frio: true } });
    log(`✍️ Texto livre na fila do WhatsApp 2: ${nome}`);
    return { chip, fila: true };
  }
  if (!conectado()) throw new Error('WhatsApp 1 desconectado');
  const jid = await jidDoNumero(wa); if (!jid) throw new Error('esse número não tem WhatsApp');
  const jidReal = await enviar(jid, texto);
  DB.upsert({ ...base, jid: jidReal, jids: [...new Set([jid, jidReal])], etapa: 'negociando', fu: 0, abordadoEm: em });
  DB.log(id, 'eu', texto); DB.contarEnvio(t.data);
  log(`✍️ Texto livre enviado pelo WhatsApp 1: ${nome}`);
  return { chip, enviado: true };
}

/* ---------- ações ---------- */
async function abordar(l) {
  const jid = await jidDoNumero(l.wa);
  if (jid && ehPT(l)) return abrirPT(DB.lead(l.id), jid, { enviar, enviarAudio, audio: Script.AUDIO[1], log }); // Portugal: src/pt.js
  if (jid && Script.audioAuto()) { const r = await Script.abrirComAudio(DB.lead(l.id), jid); log(r === 'pergunta' ? `💬 Pergunta de abertura enviada: ${l.nome}` : r === 'direta' ? `💬 Abordagem direta enviada: ${l.nome}` : r === 'link' ? `🔗 Mensagem direta com a prévia enviada: ${l.nome}` : r === 'cnpj' ? `🎙️ Áudio do CNPJ enviado: ${l.nome}` : `🎙️ Áudio 1 enviado: ${l.nome}`); return true; }
  if (!jid) { DB.upsert({ id: l.id, ...(temInsta(l) ? { etapa: 'ig_fila', canal: 'instagram' } : { etapa: 'sem_whatsapp' }) }); log(`   ${l.nome}: sem WhatsApp, pulando`); return false; }
  const teste = l.textoWpp || l.ab ? {} : AB.sortear(l); // teste A/B: modelo sorteado, roteiro pelo ramo e plano
  const msg = l.textoWpp || (teste.ab ? AB.msg({ ...l, ...teste }, 1) : '') || F.abertura(l); // o site só é montado quando a pessoa responde
  const jidReal = await enviar(jid, msg);
  DB.upsert({ ...l, ...teste, jid: jidReal, jids: [...new Set([jid, jidReal])], canal: 'whatsapp', etapa: 'oi', fu: 0, abordadoEm: new Date().toISOString(), plano: planoDe(l), funil2: !l.textoWpp });
  DB.log(l.id, 'eu', msg);
  log(`👋 Oi enviado: ${l.nome} (${l.temp}, ${l.categoria})`);
  return true;
}

/* manda uma etapa do funil e registra */
async function etapa(id, nova, texto) {
  const l = DB.lead(id);
  await enviar(l.jid, texto);
  DB.upsert({ id, etapa: nova, [nova + 'Em']: new Date().toISOString() });
  DB.log(id, 'eu', texto);
  log(`➡️  ${l.nome}: etapa ${nova}`);
}
/* resposta escrita na rodada, só para quem já respondeu */
export async function dizer(id, texto) {
  const l = DB.lead(id);
  if (!l?.jid || !l.respondeu) throw new Error('só para quem já respondeu no WhatsApp');
  if (l.soDono || l.humano || l.txt || ['optout', 'convertido'].includes(l.etapa)) throw new Error('essa conversa não é do robô');
  if (!conectado() || !podeResponder(agoraBR())) throw new Error('WhatsApp desconectado ou fora do horário');
  await enviar(l.jid, texto); DB.log(id, 'eu', texto); log(`💬 ${l.nome}: resposta enviada`);
}
/* apresentação do script (08/12): o arquivo vem do usuário; sem arquivo, o áudio nem é oferecido */
export const temAudio = () => fs.existsSync(CFG.audioApresentacao);
/* a gravação diz que a prévia já está montada: quem chama confere o site antes, e o link sai em seguida */
export async function mandarAudio(id) {
  const l = DB.lead(id);
  if (!temAudio()) throw new Error('falta o arquivo ' + CFG.audioApresentacao);
  if (!l?.jid || !l.respondeu) throw new Error('só para quem já respondeu no WhatsApp');
  if (l.soDono || l.humano || l.txt || ['optout', 'convertido'].includes(l.etapa)) throw new Error('essa conversa não é do robô');
  if (!l.aguardaSite) throw new Error('a prévia já foi enviada para esse lead');
  if (!conectado() || !podeResponder(agoraBR())) throw new Error('WhatsApp desconectado ou fora do horário');
  await enviarAudio(l.jid, CFG.audioApresentacao); DB.log(id, 'eu', '[áudio de apresentação]'); log(`🎙️ ${l.nome}: áudio enviado`);
  try { await previaWhatsapp(id); } catch (e) { throw new Error('o áudio saiu, mas a prévia não: mande com /previa-whatsapp (' + e.message + ')'); }
}
export async function previaWhatsapp(id) {
  const l = DB.lead(id);
  if (!l?.aguardaSite || l.soDono || l.humano || l.txt) throw new Error('esse lead não está esperando a prévia');
  if (!conectado() || !podeResponder(agoraBR())) throw new Error('WhatsApp desconectado ou fora do horário');
  await mandarValor(id); DB.upsert({ id, aguardaSite: false });
}
async function mandarValor(id) {
  const l = DB.lead(id);
  try { await enriquecer(l); } catch { /* segue sem fotos extras */ }
  const link = await linkPrevia(l);
  DB.upsert({ ...l, linkPrevia: link });
  const atual = DB.lead(id);
  const video = await videoPrevia(atual); // gera antes, para o vídeo chegar logo depois do link
  await etapa(id, 'valor', F.valor(atual, link));
  if (video) {
    try { await new Promise((ok) => setTimeout(ok, 4000 + Math.random() * 4000)); await enviarVideo(atual.jid, video); DB.log(id, 'eu', '[vídeo da prévia]'); log(`🎞️  ${atual.nome}: vídeo da prévia enviado`); }
    catch (e) { log('[vídeo da prévia] não saiu:', e.message); }
  }
}
/* prévia em movimento (usuário, 17/12: testado no WhatsApp, "tocou certinho"): MP4 curto que toca em repetição.
   Falhou ou demorou mais de 2 min → segue só com o link, como antes */
function videoPrevia(l) {
  const dir = path.resolve('data', 'previas'); fs.mkdirSync(dir, { recursive: true });
  const base = path.join(dir, String(l.id).replace(/[^\w-]/g, '_'));
  try { fs.rmSync(base + '.mp4', { force: true }); } catch { /* ok */ }
  return new Promise((ok) => execFile(process.execPath, ['tools/gif-previa.mjs', linkLongo(l), base, '--mp4'], { timeout: 120e3 }, (e, out) => {
    if (!e && fs.existsSync(base + '.mp4') && fs.statSync(base + '.mp4').size > 20e3) return ok(base + '.mp4');
    log('[vídeo da prévia] não gerou:', (e?.message || String(out || '')).slice(0, 160)); ok(null);
  }));
}
async function passarParaDono(id, resumo) {
  const l = DB.lead(id);
  DB.upsert({ id, etapa: 'negociando', passadoEm: new Date().toISOString(), resumo });
  log(`💰 ${l.nome} → com você`);
  await avisar(`🔥 *${l.nome}* (${l.categoria})\n${resumo}${l.linkPrevia ? `\n\nPrévia: ${l.linkPrevia}` : ''}\nConversa: ${linkChat(l)}\n\nO robô parou com esse lead. Agora é com você: efetive o site no app e mande o Pix.`);
}

/* ---------- conversa ---------- */
const timers = new Map();
function agendarResposta(l) {
  clearTimeout(timers.get(l.id));
  // espera a pessoa terminar de escrever (várias mensagens seguidas) e responde como humano
  timers.set(l.id, setTimeout(() => processarResposta(l.id).catch((e) => log('[resposta] erro:', e.message)), 25e3 + Math.random() * 50e3));
}

async function processarResposta(id) {
  const l = DB.lead(id); if (!l || l.humano || ['negociando', 'optout', 'convertido'].includes(l.etapa)) return;
  if (!podeResponder(agoraBR())) { DB.upsert({ id, pendente: true }); return; }
  DB.upsert({ id, pendente: false });
  // tudo o que a pessoa escreveu desde a minha última mensagem
  const conv = l.conversa || []; let i = conv.length - 1; const dela = [];
  while (i >= 0 && conv[i].papel !== 'eu') { if (conv[i].papel === 'cliente') dela.unshift(conv[i].texto); i--; }
  const texto = dela.join(' \n ');
  const r = F.entender(texto);
  const curto = texto.slice(0, 200);
  const fechado = async () => { const m = 'Perfeito! Já vou deixar tudo pronto aqui pra ativar 🙌'; await enviar(l.jid, m); DB.log(id, 'eu', m); };
  if (r.tipo === 'optout') {
    const msg = F.despedida(l, r.temSite); await enviar(l.jid, msg); DB.log(id, 'eu', msg);
    DB.upsert({ id, etapa: 'optout', ...(r.temSite ? { siteTipo: 'tem' } : {}) });
    return log(`🚫 ${l.nome} sem interesse: nunca mais será abordado`);
  }
  // já recebeu a promoção (follow-up) ou é conversa antiga: quem responde vai direto pra você
  if ((l.fu || 0) >= 1 || ['abordado', 'followup1', 'followup2', 'followup3', 'conversando'].includes(l.etapa)) {
    if (r.tipo === 'fechar') await fechado();
    return passarParaDono(id, `Respondeu: "${curto}"`);
  }
  /* funil 2 (usuário, 16/12): contato → convite para a prévia → materiais → prévia sem preço → gostou: investimento → aceitou: pagamento */
  const comPreco = () => DB.upsert({ id, precoEm: l.precoEm || new Date().toISOString() });
  const pergunta = texto.includes('?');
  const aceitou = async () => {
    await etapa(id, 'materiais', F.materiais(l)); DB.upsert({ id, aguardaSite: true });
    return avisar(`📸 *${l.nome}* aceitou a prévia (${l.ab ? 'funil ' + l.ab + ', ' : ''}${nomePlano(l)} R$ ${precoPlano(l)}). Monte a prévia e envie pelo app. Conversa: ${linkChat(l)}`);
  };
  if (F.funil2(l) && ['valor', 'preco'].includes(l.etapa)) {
    const ouviu = l.etapa === 'preco';
    if (!ouviu && r.tipo !== 'objecao' && (r.tipo === 'preco' || (!pergunta && F.aprovou(texto)) || (r.tipo === 'fechar' && !pergunta && !F.querAjuste(texto)))) {
      await etapa(id, 'preco', F.investimento({ ...l, gostou: F.aprovou(texto) })); return comPreco();
    }
    if (ouviu && r.tipo === 'fechar' && !pergunta && !F.querAjuste(texto)) {
      const m = F.pagamento(l); await enviar(l.jid, m); DB.log(id, 'eu', m);
      return passarParaDono(id, `QUER FECHAR: "${curto}". Já mandei a forma de pagamento; confira se caiu.`);
    }
    if (ouviu && r.tipo === 'objecao' && !l.objecaoFeita) { const m = F.objecao(l, F.tipoObjecao(texto)); await enviar(l.jid, m); DB.log(id, 'eu', m); DB.upsert({ id, objecaoFeita: true }); return; }
    return passarParaDono(id, `${ouviu ? 'Respondeu ao preço' : 'Respondeu à prévia (ainda não ouviu o preço)'}: "${curto}"`);
  }
  /* teste A/B (13/12): A = dor → solução → como funciona; B = dor → solução já pedindo os materiais. Da prévia em diante os dois são iguais */
  if (l.ab && F.funil2(l)) {
    if (l.etapa === 'oi' || l.etapa === 'dor') {
      if (r.tipo === 'preco') { await etapa(id, 'oferta', F.oferta(l)); return comPreco(); }
      if (l.etapa === 'oi') return etapa(id, 'dor', AB.msg(l, 2));
      if (r.tipo === 'objecao') return passarParaDono(id, `Objeção (funil ${l.ab}): "${curto}"`);
      if (AB.modelo(l) !== 'B') return etapa(id, 'oferta', AB.msg(l, 3));
      if (r.tipo === 'outro' && pergunta) return passarParaDono(id, `Perguntou antes da prévia (funil ${l.ab}): "${curto}"`);
      return aceitou();
    }
  }
  if (F.funil2(l)) {
    if (l.etapa === 'oi' || l.etapa === 'dor') {
      if (r.tipo === 'preco') { await etapa(id, 'oferta', F.oferta(l)); return comPreco(); }
      if (l.etapa === 'oi') return etapa(id, 'dor', F.cta(l));
      if (r.tipo === 'objecao') return passarParaDono(id, `Objeção depois do convite: "${curto}"`);
      if (r.tipo === 'outro' && pergunta) return passarParaDono(id, `Perguntou antes da prévia: "${curto}"`);
      return aceitou();
    }
    if (l.etapa === 'oferta') {
      if (r.tipo === 'preco' && !l.precoEm) { await etapa(id, 'oferta', F.preco(l)); return comPreco(); }
      if (r.tipo === 'objecao' && !l.objecaoFeita) { const m = F.objecao(l, F.tipoObjecao(texto)); await enviar(l.jid, m); DB.log(id, 'eu', m); DB.upsert({ id, objecaoFeita: true }); return; }
      if (r.tipo === 'objecao' || (r.tipo === 'outro' && pergunta)) return passarParaDono(id, `Respondeu ao convite da prévia: "${curto}"`);
      return aceitou();
    }
    if (l.etapa === 'materiais') return avisar(`📎 *${l.nome}* escreveu: "${curto}"\nConversa: ${linkChat(l)}`);
  }
  if (l.etapa === 'oi') {
    DB.upsert({ id, aguardaSite: true });
    return avisar(`💬 *${l.nome}* respondeu no WhatsApp: "${curto}"\nVou montar o site e mandar a prévia. Conversa: ${linkChat(l)}`);
  }
  if (l.etapa === 'pitch') {
    await mandarValor(id);
    if (r.tipo === 'preco') { await new Promise((ok) => setTimeout(ok, 35e3)); await etapa(id, 'preco', F.preco(DB.lead(id))); DB.upsert({ id, precoEm: DB.lead(id).precoEm || new Date().toISOString() }); }
    return;
  }
  if (l.etapa === 'valor') {
    if (r.tipo === 'outro' && texto.includes('?')) return passarParaDono(id, `Fez uma pergunta: "${curto}"`);
    await etapa(id, 'preco', F.preco(DB.lead(id))); DB.upsert({ id, precoEm: DB.lead(id).precoEm || new Date().toISOString() });
    if (r.tipo === 'fechar') return passarParaDono(id, `Quer fechar: "${curto}"`);
    return;
  }
  if (l.etapa === 'preco') {
    if (r.tipo === 'objecao' && !l.objecaoFeita) {
      const m = F.objecao(l); await enviar(l.jid, m); DB.log(id, 'eu', m); DB.upsert({ id, objecaoFeita: true });
      return log(`🤝 ${l.nome}: objeção → perguntei o motivo`);
    }
    if (r.tipo === 'fechar') await fechado();
    return passarParaDono(id, `${r.tipo === 'fechar' ? 'QUER FECHAR' : 'Respondeu ao preço'}: "${curto}"`);
  }
  return passarParaDono(id, `Respondeu: "${curto}"`);
}

function respostaAutomatica(l, texto) {
  const ultimaMinha = [...(l.conversa || [])].reverse().find((m) => m.papel === 'eu');
  const segundos = ultimaMinha ? (Date.now() - new Date(ultimaMinha.em)) / 1000 : 9999;
  const repetida = l.autoResposta && texto.slice(0, 300) === l.autoResposta;
  return repetida || F.AUTO.test(texto) || (segundos < 20 && texto.length > 60);
}

async function aoReceber({ jid, alt, texto }) {
  const dig = (j) => String(j || '').split('@')[0].split(':')[0];
  // comandos seus, do seu WhatsApp pessoal
  if (CFG.meuWhats && [dig(jid), dig(alt)].some((d) => d && (d === CFG.meuWhats || d === '55' + CFG.meuWhats || '55' + d === CFG.meuWhats))) {
    return comando(texto.trim().toLowerCase(), texto.trim());
  }
  if (Script.recebeu({ jid, alt, texto })) return; // lead do script de vendas novo (/script/iniciar): fluxo próprio
  const l = DB.porJid(jid) || (alt && DB.porJid(alt));
  if (!l) return; // conversa que não é de lead do robô
  if (!(l.jids || []).includes(jid)) DB.upsert({ id: l.id, jids: [...(l.jids || []), jid] });
  // resposta automática do WhatsApp Business (saudação/ausência): registra, mas não conta como interesse
  /* depois que a pessoa respondeu, a MESMA mensagem automática repetida também é ignorada (12/12: "estamos fechados" da Otto's virou "sim") */
  const autoRepetida = l.autoResposta && texto.slice(0, 300) === l.autoResposta;
  if ((!l.respondeu || autoRepetida) && respostaAutomatica(l, texto)) {
    DB.log(l.id, 'auto', texto);
    if (!l.autoResposta) log(`🤖 ${l.nome}: resposta automática do WhatsApp Business`);
    DB.upsert({ id: l.id, autoResposta: texto.slice(0, 300) });
    return;
  }
  if (l.txt && l.txt.estado !== 'falhou') { DB.log(l.id, 'cliente', texto); return; } // quem responde é o TXT
  DB.log(l.id, 'cliente', texto);
  const primeira = !l.respondeu;
  DB.upsert({ id: l.id, respondeu: true, respondeuEm: l.respondeuEm || new Date().toISOString() });
  if (ehPT(l) && l.etapa !== 'optout' && PARAR.test(texto)) { DB.upsert({ id: l.id, etapa: 'optout', naoContatar: true }); return avisar(`🇵🇹 *${l.nome}* pediu para parar: saiu da lista e não recebe mais nada.`); }
  if (l.etapa === 'negociando') return avisar(`💬 *${l.nome}* mandou: "${texto.slice(0, 300)}"\n${linkChat(l)}`);
  if (l.humano || l.etapa === 'optout') return;
  if (l.etapa === 'audio_manual') return avisar(`💬 *${l.nome}* (fila do áudio) mandou: "${texto.slice(0, 300)}"\n${linkChat(l)}`); // 1º contato é o áudio do Yago: o funil antigo não responde (src/operador.js)
  if (primeira) log(`🔥 ${l.nome} respondeu!`);
  agendarResposta(DB.lead(l.id));
}

function aoMinhaMensagem({ jid, alt, texto, audio }) {
  if (Script.minha({ jid, alt, texto, audio })) return; // script: o áudio do Yago é o passo 1, não desliga o robô
  const l = DB.porJid(jid) || (alt && DB.porJid(alt));
  if (l && !l.humano) { DB.upsert({ id: l.id, humano: true }); log(`🙋 Você assumiu a conversa com ${l.nome}; o robô não responde mais esse lead.`); }
}

async function comando(c, original = c) {
  const t = agoraBR();
  if (c.startsWith('/pausar')) {
    // "/pausar 24" pausa por 24h e volta sozinho (reaquecendo); "/pausar" pausa até /retomar
    const h = Number((original.match(/\d+/) || [])[0]);
    DB.setMeta('pausado', true); DB.setMeta('retomarEm', h ? Date.now() + h * 3600e3 : null);
    return avisar(h ? `⏸️ Robô pausado por ${h}h. Volta sozinho com ritmo leve.` : '⏸️ Robô pausado. Mande /retomar para voltar.');
  }
  if (c.startsWith('/retomar')) { DB.setMeta('pausado', false); DB.setMeta('retomarEm', null); return avisar('▶️ Robô retomado.'); }
  if (c.startsWith('/status')) {
    const all = DB.leads(); const n = (e) => all.filter((l) => l.etapa === e).length;
    return avisar(`📊 *Robô LeadSite*\n📍 Campanha: ${cidadeAtual()}\nHoje: ${DB.enviadosHoje(t.data)}/${cotaHoje()} mensagens (1 a cada ~${Math.round(60 / CFG.maxPorHora)}–${Math.round(60 / CFG.minPorHora)} min)\nNa fila: ${n('fila')}\nAbordados: ${all.filter((l) => l.abordadoEm).length}\nResponderam: ${all.filter((l) => l.respondeu).length}\nConversando: ${n('conversando')}\nProntos p/ fechar: ${n('negociando')}\nSem interesse: ${n('optout')}\n${DB.meta.pausado ? '⏸️ PAUSADO' : '▶️ rodando'}`);
  }
  if (c.startsWith('/teste')) return teste();
  if (c.startsWith('/cidade')) {
    const nova = original.slice(7).trim();
    if (!nova) return avisar(`📍 Campanha atual: *${cidadeAtual()}*\nPróximas da lista: ${CFG.cidades.filter((x) => !(DB.meta.cidadesUsadas || []).includes(x)).slice(0, 5).join(', ')}\n\nPara trocar: /cidade Cascavel, PR\nPara eu medir e escolher a melhor: /cidade melhor`);
    if (/^melhor$/i.test(nova)) { const r = await trocarCidade(); return r ? null : avisar('Não encontrei cidade nova na lista.'); }
    return trocarCidade(/,\s*[A-Za-z]{2}$/.test(nova) ? nova : `${nova}, PR`);
  }
  if (c.startsWith('/lead')) {
    const [busca, telefone, instagram] = original.slice(5).split('|').map((s) => s.trim());
    try {
      const r = await leadManual({ busca, telefone, instagram });
      if (r.jaAbordado) return avisar(`ℹ️ *${r.lead}* já foi abordado antes.\nPrévia: ${r.link}`);
      if (r.amanha) return avisar(`➕ *${r.lead}* adicionado. A cota de hoje já bateu (anti-ban), então ele é o primeiro de amanhã.`);
      if (r.naFila) return avisar(`➕ *${r.lead}* adicionado. Sai em ~${r.emMin} min (respeitando o intervalo entre mensagens).`);
      return avisar(`✅ *${r.lead}* abordado agora!\nPrévia que ele recebeu: ${r.link}`);
    } catch (e) { return avisar(`⚠️ /lead: ${e.message}\nUso: /lead Nome do negócio | telefone (opcional) | @instagram (opcional)`); }
  }
  if (c.startsWith('/')) return avisar('Comandos: /status, /pausar, /retomar, /teste, /lead Nome | telefone | @insta, /cidade');
}

/* teste de ponta a ponta: lead real, prévia real, mensagem real — mas enviada para VOCÊ */
/* lead que VOCÊ trouxe de fora: busca no Google pelo nome, completa com o que você passar e aborda.
   Não passa pelo filtro de "quente/sem site" e não conta na cota automática. */
/* só cadastra na fila do Instagram: não envia nada (usuário, 16/12: leads Pro e Premium escolhidos à mão) */
async function leadInstagram({ busca, cidade, instagram, categoria, plano }) {
  const ig = String(instagram || '').replace(/^@|https?:\/\/(www\.)?instagram\.com\//g, '').replace(/[/?].*$/, '');
  if (!busca || !cidade || !ig) throw new Error('informe busca, cidade e instagram');
  const l = await buscarNegocio(busca, cidade);
  if (!l?.id) throw new Error('empresa não encontrada no Google');
  const ja = DB.lead(l.id); if (ja) return { id: l.id, lead: ja.nome, jaExiste: true, etapa: ja.etapa };
  Object.assign(l, { cidade, categoria: categoria || l.categoria || 'Negócio local', site: `https://instagram.com/${ig}`, siteTipo: 'social' });
  Object.assign(l, pontuar(l));
  DB.upsert({ ...l, ...(/^(standard|premium)$/.test(plano || '') ? { plano } : {}), canal: 'instagram', etapa: 'ig_fila', escolhidoAMao: true, mineradoEm: new Date().toISOString() });
  return { id: l.id, lead: l.nome, endereco: l.endereco, etapa: 'ig_fila' };
}
export async function leadManual(dados) {
  if (dados.fila === 'instagram') return leadInstagram(dados);
  const { busca, telefone, instagram, categoria } = dados;
  if (DB.meta.pausado) throw new Error('prospecção pausada: só falamos no WhatsApp com quem passou o número');
  if (!busca) throw new Error('informe o nome do negócio');
  let l = null;
  try { l = await buscarNegocio(busca, cidadeAtual()); } catch (e) { log('[manual] busca falhou:', e.message); }
  const ph = telefoneInfo(telefone || l?.telefone);
  if (!ph.wa) throw new Error('não achei telefone; mande junto: /lead Nome | (45) 99999-9999');
  if (!l) l = { id: 'manual_' + ph.digits, nome: busca, cidade: cidadeAtual(), endereco: '', rating: 0, reviews: 0, site: '', maps: '' };
  if (categoria) l.categoria = categoria;
  if (!l.categoria) l.categoria = 'Negócio local';
  Object.assign(l, { telefone: telefone || l.telefone, telDigits: ph.digits, wa: ph.wa, mobile: ph.mobile });
  if (instagram && (!l.site || l.siteTipo === 'sem')) { l.site = `https://instagram.com/${String(instagram).replace(/^@|https?:\/\/(www\.)?instagram\.com\//g, '').replace(/\/$/, '')}`; l.siteTipo = 'social'; }
  Object.assign(l, pontuar(l));
  const existente = DB.lead(l.id);
  if (existente?.abordadoEm) return { lead: existente.nome, jaAbordado: true, link: existente.linkPrevia };
  DB.upsert({ ...l, etapa: 'fila', manual: true, mineradoEm: new Date().toISOString() });
  log(`➕ Lead manual: ${l.nome} (${l.categoria}${l.rating ? `, ${l.rating}⭐` : ''})`);

  // a cota é o teto do dia para TUDO: se já bateu, o lead fica na fila (sai primeiro amanhã)
  const t = agoraBR();
  if (DB.enviadosHoje(t.data) >= cotaHoje()) return { lead: l.nome, amanha: true };
  const falta = 5 * 60e3 - (Date.now() - (DB.meta.ultimoEnvio || 0));
  if (falta > 0 || ocupado || !conectado() || !dentroDaJanela(t)) {
    DB.setMeta('proximoEnvio', Math.min(DB.meta.proximoEnvio || Infinity, Date.now() + Math.max(falta, 60e3)));
    return { lead: l.nome, naFila: true, emMin: Math.ceil(Math.max(falta, 60e3) / 60e3) };
  }
  ocupado = true;
  try {
    if (!(await abordar(DB.lead(l.id)))) throw new Error('esse número não tem WhatsApp');
    DB.contarEnvio(t.data);
    segurarRitmo();
    const s = DB.lead(l.id);
    return { lead: s.nome, categoria: s.categoria, nota: s.rating, link: s.linkPrevia, mensagem: s.conversa?.at(-1)?.texto };
  } finally { ocupado = false; }
}

/* aborda o próximo lead agora (respeitando a cota do dia) e reagenda o ritmo normal */
export async function abordarAgora() {
  if (DB.meta.textosFrios === false && !Script.audioAuto()) throw new Error('textos automáticos desligados: agora o primeiro contato é só por áudio');
  if (DB.meta.pausado) throw new Error('prospecção pausada: só falamos no WhatsApp com quem passou o número');
  const t = agoraBR();
  if (!conectado()) throw new Error('WhatsApp desconectado');
  if (DB.enviadosHoje(t.data) >= cotaHoje()) throw new Error('cota de hoje já atingida');
  while (ocupado) await new Promise((r) => setTimeout(r, 1000));
  // nunca duas abordagens coladas: mínimo de 5 min desde a última (do robô ou manual)
  const falta = 5 * 60e3 - (Date.now() - (DB.meta.ultimoEnvio || 0));
  if (falta > 0) throw new Error(`aguarde ${Math.ceil(falta / 60e3)} min: a última abordagem foi há pouco`);
  ocupado = true;
  try {
    for (let i = 0; i < 4; i++) {
      const l = proximoNovo(); if (!l) break;
      if (await abordar(l)) {
        DB.contarEnvio(t.data);
        DB.setMeta('proximoEnvio', Date.now() + proximoIntervalo(t));
        const salvo = DB.lead(l.id);
        return { lead: salvo.nome, categoria: salvo.categoria, nota: salvo.rating, link: salvo.linkPrevia, mensagem: salvo.conversa?.at(-1)?.texto, hoje: `${DB.enviadosHoje(t.data)}/${cotaHoje()}` };
      }
    }
    throw new Error('nenhum lead disponível com WhatsApp');
  } finally { ocupado = false; }
}

export async function teste() {
  let l = DB.leads().filter((x) => x.etapa === 'fila').sort((a, b) => b.score - a.score)[0];
  if (!l) { await minerar(); l = DB.leads().filter((x) => x.etapa === 'fila').sort((a, b) => b.score - a.score)[0]; }
  if (!l) return avisar('⚠️ Teste: não encontrei lead quente sem site agora.');
  try { await enriquecer(l); } catch { /* segue */ }
  const link = await linkPrevia(l);
  DB.upsert({ ...l });
  const msgs = [`1️⃣ ${F.oi(l)}`, `2️⃣ ${F.pitch(l)}`, `3️⃣ (depois que ele responde)\n${F.valor(l, link)}`, `4️⃣ ${F.preco(l)}`, `🔁 Follow-up 1\n${F.fu1(l, link)}`, `🔁 Follow-up 2\n${F.fu2(l)}`];
  await avisar(`🧪 *TESTE DO FUNIL*: é isto que *${l.nome}* (${l.categoria}, ${String(l.rating).replace('.', ',')}⭐) receberia, etapa por etapa:`);
  for (const m of msgs) await avisar(m);
  log(`🧪 Teste enviado para você com o lead ${l.nome}`);
  return { lead: l.nome, link, mensagens: msgs };
}

/* ---------- laço principal ---------- */
async function tick() {
  // fim da pausa programada (ex.: restrição de 24h do WhatsApp): volta devagar, reaquecendo o chip
  if (DB.meta.pausado && DB.meta.retomarEm && Date.now() >= DB.meta.retomarEm) {
    DB.setMeta('pausado', false); DB.setMeta('retomarEm', null); DB.setMeta('excecaoHoje', null);
    DB.setMeta('inicio', new Date().toISOString()); // recomeça a rampa de aquecimento
    log('▶️  Pausa programada terminou: retomando com aquecimento do chip');
    if (conectado()) avisar(`▶️ Voltei! Retomando com ritmo leve (1 a cada ~${Math.round(60 / CFG.maxPorHora)}–${Math.round(60 / CFG.minPorHora)} min, cota ${cotaHoje()} hoje) para reaquecer o chip.`);
  }
  // quem tem Instagram e não foi escolhido para o WhatsApp vai para o Instagram (nunca os dois)
  {
    const ig = DB.leads().filter((l) => l.etapa === 'ig_fila').length;
    DB.leads().filter((l) => l.etapa === 'fila' && !l.manual && !l.wppOk && temInsta(l)).sort((a, b) => b.score - a.score).slice(0, Math.max(0, 30 - ig))
      .forEach((l) => DB.upsert({ id: l.id, etapa: 'ig_fila', canal: 'instagram' }));
  }
  // fila do Instagram baixa: minera mais (funciona mesmo com o WhatsApp pausado ou desconectado)
  if (!ocupado && DB.leads().filter((l) => l.etapa === 'ig_fila').length < 10 && Date.now() - (DB.meta.igMinerado || 0) > 2 * 3600e3) {
    DB.setMeta('igMinerado', Date.now());
    ocupado = true;
    try { for (let i = 0; i < 3; i++) await minerar(); } catch (e) { log('[instagram] mineração:', e.message); } finally { ocupado = false; }
  }
  if (ocupado || !conectado() || DB.meta.pausado) return;
  ocupado = true;
  try {
    const t = agoraBR();
    // respostas que ficaram para a manhã
    if (podeResponder(t)) for (const l of DB.leads().filter((x) => x.pendente)) await processarResposta(l.id);
    if (DB.meta.textosFrios === false && !Script.audioAuto()) return; // só áudio: ninguém novo recebe texto; quem responde continua sendo atendido
    if (!dentroDaJanela(t)) return;
    if (Date.now() < (DB.meta.proximoEnvio || 0)) return;
    if (DB.enviadosHoje(t.data) >= cotaHoje()) return;
    let enviou = false;
    for (let i = 0; i < 4 && !enviou; i++) { const l = proximoNovo(); if (!l) break; enviou = await abordar(l); }
    if (enviou) {
      DB.contarEnvio(t.data);
      const ms = proximoIntervalo(t);
      DB.setMeta('proximoEnvio', Date.now() + ms);
      log(`   próximo envio em ~${Math.round(ms / 60e3)} min (${DB.enviadosHoje(t.data)}/${cotaHoje()} hoje)`);
    }
  } catch (e) {
    log('[robô] erro:', e.message);
    DB.setMeta('proximoEnvio', Date.now() + 10 * 60e3);
  } finally { ocupado = false; }
}

function migrar() {
  for (const l of DB.leads()) {
    if (l.fu !== undefined) continue;
    if (l.etapa === 'abordado' || l.etapa === 'followup1') DB.upsert({ id: l.id, fu: 0 });
    else if (l.etapa === 'followup2') DB.upsert({ id: l.id, fu: 1 });
    else if (l.etapa === 'followup3') DB.upsert({ id: l.id, fu: 2 });
    else if (l.etapa === 'fila' && !l.mobile) DB.upsert({ id: l.id, canal: 'instagram', etapa: temInsta(l) ? 'ig_fila' : 'sem_whatsapp' });
  }
}

export function ligar() {
  migrar();
  onMensagem(aoReceber);
  onMinhaMensagem(aoMinhaMensagem);
  Script.ligarScript();
  setInterval(tick, 30e3);
  /* trilha bem direta (dono, 21/12): quem está na fila com material e nota alta ganha o link da prévia antes do 1º contato (um por minuto) */
  let gerando = false;
  const linkDaFila = async () => {
    if (gerando) return; gerando = true;
    try {
      const l = DB.leads().find((x) => !x.linkPrevia && !x.abordadoEm && !x.script && x.semSiteOk && Script.notaBoa(x) && !Script.foraDoPadrao(x).length && (x.etapa === 'fila' || (x.txt?.fase === 'frio' && x.txt.estado === 'pendente')));
      if (l) { const link = await linkPrevia(l); if (link) { DB.upsert({ id: l.id, linkPrevia: link }); log(`🔗 Prévia pronta para a trilha direta: ${l.nome}`); } }
    } catch (e) { log('[link da fila] erro:', e.message); } finally { gerando = false; }
  };
  const teste5 = () => { linkDaFila().then(() => { try { Script.prepararAberturas(); } catch (e) { log('[abertura] erro:', e.message); } }); };
  teste5(); setInterval(teste5, 60e3); // vira o dia e alcança quem entrou na fila
  setInterval(() => { try { rodarRetornos(); } catch (e) { log('[retorno] erro:', e.message); } }, 60e3);
  setTimeout(tick, 8e3);
  if (modoSemIA()) log('ℹ️  MODO SEM IA: mensagens de modelo; quem responder vai direto para você.');
  log(`🤖 Robô ligado — ${cidadeAtual()} · cota de hoje: ${cotaHoje()} abordagens · janela ${CFG.horaInicio}h–${CFG.horaFim}h`);
}

/* mineração extra em várias cidades do Brasil (pedido do usuário: liberdade geográfica) */
/* categorias: ramos escolhidos na hora (ex.: os de Premium), no lugar do rodízio normal */
export async function minerarBrasil(cidades, rodadas = 1, categorias = []) {
  let n = 0;
  for (const c of cidades) for (let i = 0; i < (categorias.length || rodadas); i++) { try { n += (await minerar(c, categorias[i])) || 0; } catch (e) { log("[brasil] " + c + ": " + e.message); } }
  log("🇧🇷 Mineração Brasil concluída em " + cidades.length + " cidades");
  return n;
}
