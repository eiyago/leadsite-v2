/* Funil por etapas (prospecção fria, do jeito do Yago):
   1 oi → 2 apresentação + dor → 3 valor + prévia (após resposta) → 4 preço → passa pra você
   Follow-up 1: mesmo dia (ou manhã seguinte) com a condição de R$150 · Follow-up 2: 2–3 dias depois, último contato.
   Cada etapa tem várias versões e pequenas variações: nenhuma mensagem sai igual à outra. */
import { CFG } from './config.js';

/* sorteio sem repetir: evita as variações usadas por último em cada lista (mensagens sempre diferentes) */
const usados = new WeakMap();
const pick = (a) => {
  const rec = usados.get(a) || []; const livres = a.map((_, i) => i).filter((i) => !rec.includes(i));
  const i = (livres.length ? livres : a.map((_, k) => k))[Math.floor(Math.random() * (livres.length || a.length))];
  rec.push(i); while (rec.length > Math.max(1, Math.floor(a.length / 2))) rec.shift(); usados.set(a, rec);
  return a[i];
};
const money = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 });
const nome1 = () => String(CFG.meuNome || 'Yago').split(' ')[0];
const emp = () => CFG.empresa || 'Nexo Digital';
const cat = (l) => String(l.categoria || 'negócio local').toLowerCase();
const cid = (l) => String(l.cidade || '').split(',')[0] || 'aqui na cidade';
const saud = () => { const h = Number(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hour12: false }).format(new Date())); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
const social = (l) => l.siteTipo === 'social';
const semSite = (l) => (social(l) ? pick(['ainda não tem um site próprio, só o Instagram', 'aparece no Google sem site, só com o Instagram', 'não tem site, só rede social']) : pick(['ainda não tem site', 'não tem site', 'aparece no Google sem site']));
const nota = (l) => (l.rating >= 4.5 && l.reviews >= 10 ? pick([` (${String(l.rating).replace('.', ',')}⭐ no Google, parabéns!)`, `, mesmo com ${l.reviews} avaliações ótimas no Google`, '']) : '');

/* 1 — abertura curta (aumenta resposta e reduz denúncia de spam) */
const OI = [
  () => 'Oi, tudo bem?', () => 'Oi! Tudo bem?', () => 'Olá, tudo bem?', () => 'Oi, tudo certo?',
  () => `${saud()}! Tudo bem?`, () => `${saud()}, tudo bem?`, (l) => `Oi, tudo bem? Falo com a ${l.nome}?`,
  () => 'Opa, tudo bem?', () => `Oi, ${saud().toLowerCase()}! Tudo certo por aí?`,
  () => 'Tudo certo por aí?', () => `${saud()}, como vai?`, () => 'Oi, como vai?', () => `Oi, ${saud().toLowerCase()}! Como vai?`, () => 'Olá! Tudo certo?',
];
export const oi = (l) => pick(OI)(l);

/* 2 — quem sou + a dor (concorrência) */

/* elogio com as avaliações REAIS do Google (nunca inventa: sem nota boa, a frase fica neutra) */
const temElogio = (l) => Number(l.rating) >= 4.3 && Number(l.reviews) >= 10;
const notaTxt = (l) => String(l.rating).replace('.', ',');
const elogio = (l) => pick([
  `${l.reviews} avaliações e nota ${notaTxt(l)}⭐`,
  `nota ${notaTxt(l)}⭐ com ${l.reviews} avaliações`,
  `${l.reviews} avaliações no Google, nota ${notaTxt(l)}⭐`,
]);

const PITCH = [
  (l) => temElogio(l) ? `Vi a *${l.nome}* aqui, ${elogio(l)}, parabéns! 👏 Mas tá sem site, né? Quem pesquisa no Google acaba indo no concorrente.` : `Vi a *${l.nome}* aqui e reparei que tá sem site, né? Quem pesquisa no Google acaba indo no concorrente.`,
  (l) => temElogio(l) ? `Que reputação a *${l.nome}* tem: ${elogio(l)} 👏 Só que sem site, quem procura no Google fecha com outro.` : `A *${l.nome}* tá sem site, né? Quem procura no Google acaba fechando com outro.`,
  (l) => temElogio(l) ? `Olhei a *${l.nome}* no Google: ${elogio(l)}, muito bom! Mas cadê o site? 😅 Tem cliente indo pro concorrente por isso.` : `Olhei a *${l.nome}* no Google e não achei site 😅 Tem cliente indo pro concorrente por isso.`,
  (l) => temElogio(l) ? `Parabéns pela *${l.nome}*, ${elogio(l)} é coisa séria! Só faltou o site: quem pesquisa e não acha vai em outro.` : `Notei que a *${l.nome}* não tem site. Quem pesquisa e não acha acaba indo em outro.`,
  (l) => temElogio(l) ? `Sou o ${nome1()}, da ${emp()}. Vi que a *${l.nome}* tem ${elogio(l)}, mas tá sem site, né? Aí o Google manda o cliente pro concorrente.` : `Sou o ${nome1()}, da ${emp()}. A *${l.nome}* tá sem site, né? Aí o Google manda o cliente pro concorrente.`,
  (l) => temElogio(l) ? `Que bacana a *${l.nome}*, ${elogio(l)}! Pena que sem site muita gente nem chega até vocês no Google 😕` : `Pena que a *${l.nome}* tá sem site, muita gente nem chega até vocês pelo Google 😕`,
];
export const pitch = (l) => pick(PITCH)(l);

/* 3 — resolve a dor + quebra objeção + prévia pronta + chamada forte (curta) */
const VALOR = [
  (l, k) => `Fiz o site de vocês, olha 👇\n${k}\n\nSó paga se gostar. Coloco no ar hoje?`,
  (l, k) => `Montei uma prévia pra *${l.nome}* 👇\n${k}\n\nCurtiu? Se aprovar, ativo hoje mesmo.`,
  (l, k) => `Olha como ficou 👇\n${k}\n\nSem mensalidade, e você só paga depois de ver. Bora?`,
  (l, k) => `Já deixei o site da *${l.nome}* pronto 👇\n${k}\n\nSe gostar, coloco no ar ainda hoje. Pode ser?`,
  (l, k) => `Dá uma olhada no que preparei pra vocês 👇\n${k}\n\nVocê só paga se aprovar. Ativo hoje?`,
];
export const valor = (l, k) => pick(tabelaNova(l) ? VALOR_N : VALOR)(l, k);

/* 3b — mais tarde, se não respondeu: agrega valor (curta, sem pressão) */
const AGREGA = [
  (l) => `Detalhe: o site trabalha 24h no Google, até enquanto você tá atendendo 😉`,
  (l) => `Cliente novo confia mais em quem tem site. É a primeira impressão no Google.`,
  (l) => `E ajusto fotos e textos do jeito que você quiser, sem custo nenhum.`,
  (l) => `Com o site, suas avaliações aparecem bonitas pra quem ainda não te conhece 👀`,
  (l) => `O botão de WhatsApp fica em todo o site: o cliente chama com um toque.`,
];
export const agrega = (l) => pick(AGREGA)(l);

/* Instagram: logo depois da apresentação, já mandando a prévia (sem asterisco, o Direct não formata) */
const IG_PREVIA = [
  (l, k) => `Inclusive já montei uma prévia de como ficaria o site da ${l.nome} 👇\n${k}\n\nDá uma olhada com calma e me diz o que achou?`,
  (l, k) => `Pra você visualizar, preparei o site de vocês com serviços, localização e WhatsApp num clique 👇\n${k}\n\nO que achou?`,
  (l, k) => `Fiz uma prévia do site da ${l.nome} pra você ver como ficaria 👇\n${k}\n\nSe curtir, deixo no ar em poucos minutos. Me conta o que achou!`,
  (l, k) => `Olha como ficaria a ${l.nome} com site próprio 👇\n${k}\n\nQuem pesquisa ${cat(l)} em ${cid(l)} já encontra vocês e chama direto no WhatsApp. Curtiu?`,
];
export const igPrevia = (l, k) => pick(IG_PREVIA)(l, k);

/* Instagram por etapas, igual ao WhatsApp (uma etapa por vez, esperando a resposta). O Direct não formata *negrito*. */
export function igEtapa(nome, l, k) {
  const f = { oi, abertura, dor, ultima, pitch, agrega, valor: (x) => valor(x, k), preco, objecao, fu1: (x) => fu1(x, k), fu2 }[nome];
  return f ? f(l).replace(/\*/g, '') : '';
}


/* TABELA NOVA (usuário, 04/12): vale para leads abordados a partir de 04/12 à noite.
   Preço R$500 (site completo + painel do dono com números reais) · follow-up dia 2: R$250 · dia 4: pergunta sincera. */
const CORTE_NOVOS = '2026-12-04T23:00:00Z';
export const tabelaNova = (l) => { const ini = l.igInicio || l.abordadoEm; return !ini || ini >= CORTE_NOVOS; };
const PRECO_N = [
  (l) => `Fica R$ 500, uma vez só, sem mensalidade: site completo + um painel só seu pra ver as visitas e os cliques no WhatsApp. E você só paga depois de aprovar 👍`,
  (l) => `R$ 500, pagamento único. Site completo e painel com seus números reais. Coloco no ar, você confere e só depois paga. Fechado?`,
  (l) => `É R$ 500, sem mensalidade nenhuma, já com o painel pra você acompanhar quem visita e quem chama. Você paga depois de ver. Bora?`,
];
const OBJECAO_N = [
  (l) => `Entendo! Consigo fazer por R$ 250 pra você, e só paga depois de ver no ar. Pode ser?`,
  (l) => `Tranquilo! Deixo por R$ 250, com o painel incluso, e você só paga se aprovar. Fechamos?`,
];
const FU1_N = [
  (l, k) => `Oi! Liberei uma condição pro site da *${l.nome}*: de R$ 500 por R$ 250, sem mensalidade 🔥${k ? `\n${k}` : ''}\n\nQuer que eu coloque no ar?`,
  (l, k) => `Passando rapidinho: consigo o site da *${l.nome}* por R$ 250 (era R$ 500), pagando só depois de aprovar.${k ? `\n${k}` : ''}\n\nPosso ativar?`,
];
const FU2_N = [
  (l) => `Vou ser bem sincero: quanto você estaria disposto a investir pra não perder nenhuma venda pro concorrente no Google? Me fala um valor que eu vejo se consigo 🙂`,
  (l) => `Sem rodeio: quanto valeria pra você não perder mais nenhum cliente que te procura no Google? Me diz um número e eu tento fechar com você.`,
];

/* ROTEIRO NOVO (usuário, 05/12) — leads da tabela nova */
const plural1 = (w) => /s$/.test(w) ? w : w.replace(/(ão)$/, 'ões').replace(/([aeiou])$/, '$1s').replace(/([rzl])$/, '$1es');
const plural = (l) => { const [p, ...r] = cat(l).split(' '); return [plural1(p), ...r].join(' '); }; // salão de beleza → salões de beleza
const ABERTURA_N = [
  (l) => `Oi, tudo bem? Me chamo ${nome1()}, da ${emp()}. Analiso empresas de ${cat(l)} e vi que a *${l.nome}* ainda não tem site.\n\nE empresa que não consegue mostrar o serviço pro público acaba deixando cliente pra concorrência, entendeu?`,
  (l) => `Olá, tudo certo? Aqui é o ${nome1()}, da ${emp()}. Eu analiso ${plural(l)} e reparei que a *${l.nome}* não tem um site próprio.\n\nQuem pesquisa no Google e não encontra vocês acaba fechando com o concorrente, sabe?`,
  (l) => `Oi! Tudo bem? Sou o ${nome1()}, da ${emp()}. Faço análise de empresas de ${cat(l)} e notei que a *${l.nome}* ainda está sem site.\n\nSem mostrar o serviço de forma profissional, muito cliente vai direto pra concorrência, né?`,
  (l) => `Bom dia! Tudo certo? Me chamo ${nome1()}, da ${emp()}. Analiso ${plural(l)} e vi que a *${l.nome}* não aparece com site no Google.\n\nE hoje quem não mostra o serviço acaba perdendo cliente pra quem mostra, entendeu?`,
];
/* roteiro (usuário, 05/12 tarde): 1ª msg só "oi, tudo bem?" variado (evita ban) · 2ª (após resposta, ou 24h sem resposta) dor + objeções · 3ª vende (prévia + preço) */
export const abertura = (l) => oi(l);
const DOR_N = [
  (l) => `Me chamo ${nome1()}, da ${emp()}. Analiso empresas de ${cat(l)} e vi que a *${l.nome}* ainda não tem site.\n\nHoje quem pesquisa no Google e não encontra vocês acaba fechando com o concorrente. E não precisa de mensalidade nem dar trabalho pra você. Faz sentido pra vocês?`,
  (l) => `Aqui é o ${nome1()}, da ${emp()}. Eu analiso ${plural(l)} e reparei que a *${l.nome}* não tem um site próprio.\n\nO Instagram é ótimo pra quem já te segue, mas quem pesquisa no Google não te acha e vai no concorrente. Parece que isso já acontece com vocês, né?`,
  (l) => `Sou o ${nome1()}, da ${emp()}. Faço análise de ${plural(l)} e notei que a *${l.nome}* ainda está sem site.\n\nSem mostrar o serviço de forma profissional, muito cliente vai direto pra concorrência. E muita gente acha que site é caro e dá trabalho, mas hoje não é assim. Você é contra eu te mostrar como ficaria?`,
  (l) => `Me chamo ${nome1()}, da ${emp()}. Analiso ${plural(l)} e vi que a *${l.nome}* não aparece com site no Google.\n\nQuem não mostra o serviço acaba perdendo cliente pra quem mostra, mesmo sendo melhor. Seria loucura eu te mandar uma prévia de como ficaria o de vocês?`,
];
export const dor = (l) => pick(DOR_N)(l);
const VALOR_N = [
  (l, k) => `Por isso eu já deixei pronto o site da *${l.nome}*, com seus serviços, fotos, avaliações do Google e o botão direto pro seu WhatsApp 👇${k ? `\n${k}` : ''}\n\nQuem te procura no Google passa a te encontrar e chama na hora. Você não precisa fazer nada e só paga se aprovar. Posso colocar no ar?`,
  (l, k) => `Montei uma prévia do site da *${l.nome}* pra você ver como fica 👇${k ? `\n${k}` : ''}\n\nEle não substitui o Instagram, soma: o cliente que pesquisa no Google vê seu trabalho, confia mais e fala direto com você. E sem risco: você só paga depois de aprovar. Bora colocar no ar?`,
];
const PRECO_N2 = [
  (l) => `O investimento é R$ 500, pagamento único, sem mensalidade nenhuma. Já inclui um painel só seu pra ver quantas pessoas visitaram e quantas chamaram no WhatsApp, e pra editar o site quando quiser. Consigo te mandar o site ativo em poucos minutos pra você parar de perder cliente pra concorrência. Fechamos?`,
  (l) => `Fica R$ 500, uma vez só, sem mensalidade. Site completo + painel com seus números reais e edição pelo celular. Em poucos minutos ele está no ar e você já começa a receber quem te procura no Google. Posso ativar?`,
];
const FU1_N2 = [
  (l, k) => `Passando aqui porque consegui uma condição especial hoje: o site da *${l.nome}* de R$ 500 por R$ 250, sem mensalidade 🔥${k ? `\n${k}` : ''}\n\nE você só paga depois de ver no ar. Quer que eu ative?`,
  (l, k) => `Oi! Liberei uma promoção pro site da *${l.nome}* pra fechar hoje: R$ 250 (de R$ 500), pagamento único.${k ? `\n${k}` : ''}\n\nPosso deixar no ar ainda hoje?`,
];
const FU2_N2 = [
  (l) => `Vou ser bem sincero: quanto você estaria disposto a investir pra não perder mais nenhum cliente pro concorrente no Google? Se o momento tá apertado, consigo até uma condição que nunca fiz, R$ 100 pra efetivar o site da *${l.nome}*. O que acha?`,
  (l) => `Sem rodeio: o que caberia no seu bolso hoje pra ter o site da *${l.nome}* no ar? Parece que o interesse existe, só o valor que pesa, né? Me fala um número, consigo chegar até R$ 100.`,
  (l) => `Vou ser bem sincero: parece que você tem interesse, mas talvez agora não dê pra fazer o investimento completo, né? Então vou fazer algo que nunca fiz: uma condição especial de R$ 100 pra efetivar o site da *${l.nome}*. Seria loucura deixar ele no ar hoje?`,
  (l) => `Sem rodeio: imagino que o momento esteja apertado. Pra você não perder mais cliente pro concorrente, consigo efetivar o seu site por R$ 100, condição que eu nunca fiz. Você é contra eu colocar no ar agora?`,
];
/* piso (usuário, 05/12): se recusar os R$100, R$50 é o mínimo; abaixo disso não dá pra efetivar */
const ULTIMA_N = [
  (l) => `Entendo. Última condição, e é o mínimo que consigo: R$ 50 e o site da *${l.nome}* fica no ar hoje, sem mensalidade. Abaixo disso não tenho como efetivar. Fechamos?`,
  (l) => `Tranquilo. Pra não te deixar sem site: R$ 50 é o menor valor possível, pagamento único. Se fizer sentido, ativo agora. Bora?`,
];
export const ultima = (l) => pick(ULTIMA_N)(l);
/* fechamento: cliente aceitou → site efetivado + login do painel + pagamento (Pix do .env; cartão = link sob pedido) */
export function fechamento(l, a = {}, valor) {
  const pix = process.env.PIX_CHAVE ? `\n\nDepois de conferir e aprovar, o pagamento${valor ? ` de R$ ${valor}` : ''} é por Pix:\nChave: ${process.env.PIX_CHAVE}\n${process.env.PIX_NOME || ''}${process.env.PIX_BANCO ? ' · ' + process.env.PIX_BANCO : ''}\nSe preferir cartão, te mando um link de pagamento.` : '';
  const painel = a.senha ? `\n\nSeu painel (visitas, cliques no WhatsApp e editar o site): toque no cadeado 🔒 no fim do site. Senha inicial: ${a.senha} (troque pela sua em "Senha")` : '';
  return `Pronto! O site da *${l.nome}* está no ar ✅\n${a.site || ''}${painel}${pix}`;
}

/* 4 — preço (regra do usuário, 28/11 à noite): valor cheio R$250 primeiro; R$150 só no follow-up/objeção. Paga depois de aprovar. */
const PRECO = [
  (l) => `Fica R$ 250, uma vez só, sem mensalidade. E você só paga depois de aprovar 👍`,
  (l) => `R$ 250, pagamento único. Coloco no ar, você confere e só depois paga. Fechado?`,
  (l) => `É R$ 250, sem mensalidade nenhuma. Ativo hoje e você paga depois de ver. Bora?`,
  (l) => `Sai por R$ 250, uma vez só. Você vê no ar primeiro e depois paga. Combinado?`,
];
export const preco = (l) => pick(tabelaNova(l) ? PRECO_N2 : PRECO)(l);

/* objeção ("caro", "vou pensar") depois do preço: tira o risco — paga só depois de aprovar */
const OBJECAO = [
  (l) => `Entendo! Faço por R$ 150 pra você, e só paga depois de ver no ar. Pode ser?`,
  (l) => `Consigo por R$ 150 hoje 🤝 Coloco no ar, você aprova e paga. Bora?`,
  (l) => `Tranquilo! Deixo por R$ 150, e você só paga se aprovar. Fechamos?`,
];
export const objecao = (l) => pick(tabelaNova(l) ? OBJECAO_N : OBJECAO)(l);

/* follow-up 1 — mesmo dia (ou manhã seguinte): a promoção de R$150 */
const FU1 = [
  (l, k) => `Oi! Consigo fazer o site da *${l.nome}* por R$ 150 hoje 🔥${k ? `\n${k}` : ''}\n\nQuer que eu ative?`,
  (l, k) => `Passando rapidinho: liberei R$ 150 pro site da *${l.nome}*, sem mensalidade.${k ? `\n${k}` : ''}\n\nPosso colocar no ar?`,
];
export const fu1 = (l, k) => pick(tabelaNova(l) ? FU1_N2 : FU1)(l, k);

/* follow-up 2 — dia 2/3: último contato, promoção de pé, agradecimento */
const FU2 = [
  (l) => `Último recado pra não incomodar 🙂 Se quiser o site por R$ 150, é só responder "quero".`,
  (l) => `Vou parar por aqui 🙂 A condição de R$ 150 continua, é só me chamar se quiser.`,
];
export const fu2 = (l) => pick(tabelaNova(l) ? FU2_N2 : FU2)(l);

/* entende a resposta sem IA */
const OPTOUT = /n[aã]o (tenho|temos|tem) interesse|sem interesse|n[aã]o (quero|queremos|preciso|precisamos)|n[aã]o precisa|para(r)? de (mandar|enviar)|n[aã]o (me )?(mande|mandem|envie)|remov|descadastr|engano|n[uú]mero errado|n[aã]o (é|e) (aqui|daqui)|bloque|denunci|spam|j[aá] (tenho|temos|possuo|possu[ií]mos) (um )?site|j[aá] (estamos|estou) fazendo|n[aã]o obrigad/i;
const FECHAR = /\b(quero|queremos|fechado|fechou|bora|vamos sim|pode (fazer|ativar|mandar|seguir|ser)|manda o pix|me passa o pix|qual (o|a) (pix|chave)|como (eu )?(pago|fa[cç]o (o|pra) pag)|aceito|topo|fecho|vou querer|pode ativar|ativa)\b|pix|cart[aã]o/i;
const PRECOQ = /quanto|valor|pre[cç]o|custa|investimento|cobra|or[cç]amento/i;
const OBJ = /caro|pensar|ver (aqui|com)|depois|sem dinheiro|apertad|n[aã]o tenho (como|condi)|mais barato|desconto|agora n[aã]o|outro momento|m[eê]s que vem/i;

export function entender(texto) {
  const t = String(texto || '');
  if (OPTOUT.test(t)) return { tipo: 'optout', temSite: /j[aá] (tenho|temos|possuo|possu[ií]mos) (um )?site/i.test(t) };
  if (FECHAR.test(t)) return { tipo: 'fechar' };
  if (PRECOQ.test(t)) return { tipo: 'preco' };
  if (OBJ.test(t)) return { tipo: 'objecao' };
  return { tipo: 'outro' };
}

export const despedida = (l, temSite) => (temSite
  ? pick([`Ah, que ótimo! Então tá tudo certo 🙂 Obrigado e sucesso pra *${l.nome}*!`, 'Perfeito, então vocês já estão bem servidos! Obrigado pela atenção 🙏'])
  : pick(['Tranquilo, obrigado pela atenção! Sucesso 🙏', 'Sem problemas! Não vou mais te incomodar. Sucesso pra vocês 🙂', 'Entendido, obrigado pelo retorno! Abraço 🙏']));

/* Instagram: 1 mensagem só (sem link na 1ª: Instagram filtra link de quem não segue).
   Story: elogio curto + apresentação. Direct: oi + apresentação. */
const ELOGIO = ['Que trabalho top! 👏', 'Muito bom esse conteúdo 👏', 'Ficou show isso aqui! 🔥', 'Mandaram muito bem 👏', 'Que capricho! 👏'];
export function insta(l, story) {
  const base = pick(PITCH)(l).replace(/\*/g, '');
  return story ? `${pick(ELOGIO)} ${base}` : `${pick(OI)(l)} ${base}`;
}
