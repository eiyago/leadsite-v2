/* Funil por etapas (manual de vendas, 07/12): entender antes de vender.
   1 oi → 2 quem sou + UMA pergunta sobre o dia a dia do ramo → 3 prévia → explica (dor do ramo → como o site ajuda) → 4 preço → confirma escopo e valor → Pix
   Follow-up 1: 2 dias de silêncio, R$250 · Follow-up 2: mais 2 dias, "quanto caberia no seu bolso?".
   Regras dos textos: curtos, uma pergunta por mensagem, sem escassez inventada, sem prometer resultado. */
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
const da = (l) => (/^(restaurante|est[uú]dio|studio|espa[cç]o|sal[aã]o|rei|centro|pet|caf[eé]|bar|instituto|ateli[eê]|emp[oó]rio|recanto|dr|auto|mundo|amado)\b/i.test(l.nome) ? 'do' : 'da'); // site do Restaurante X, da Barbearia Y
const saud = () => { const h = Number(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hour12: false }).format(new Date())); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };

/* 1 — abertura curta (aumenta resposta e reduz denúncia de spam) */
const OI = [
  () => 'Oi, tudo bem?', () => 'Oi! Tudo bem?', () => 'Olá, tudo bem?', () => 'Oi, tudo certo?',
  () => `${saud()}! Tudo bem?`, () => `${saud()}, tudo bem?`, (l) => `Oi, tudo bem? Falo com a ${l.nome}?`,
  () => 'Opa, tudo bem?', () => `Oi, ${saud().toLowerCase()}! Tudo certo por aí?`,
  () => 'Tudo certo por aí?', () => `${saud()}, como vai?`, () => 'Oi, como vai?', () => `Oi, ${saud().toLowerCase()}! Como vai?`, () => 'Olá! Tudo certo?',
];
export const oi = (l) => pick(OI)(l);

/* elogio com as avaliações REAIS do Google (nunca inventa: sem nota boa, a frase fica neutra) */
const temElogio = (l) => Number(l.rating) >= 4.3 && Number(l.reviews) >= 10;
const notaTxt = (l) => String(l.rating).replace('.', ',');
const elogio = (l) => pick([
  `${l.reviews} avaliações e nota ${notaTxt(l)}⭐`,
  `nota ${notaTxt(l)}⭐ com ${l.reviews} avaliações`,
  `${l.reviews} avaliações no Google, nota ${notaTxt(l)}⭐`,
]);

/* 2 — quem sou + pergunta de problema do ramo (SPIN): o cliente conta a dificuldade, a gente não afirma por ele */
const PERGUNTAS = [
  [/pizz|hamb|lanch|restaur|a[cç]a[ií]|confeit|padaria|doceria|cafeteria|bar\b/i, [
    'Quando alguém quer ver o cardápio de vocês, acha tudo num lugar só ou precisa chamar e perguntar?',
    'O pessoal costuma chamar só pra pedir cardápio, preço e horário?']],
  [/sal[aã]o|barb|sobrancelh|est[eé]tica(?! auto)|manicure|unha|c[ií]lios|tatua/i, [
    'Quem ainda não conhece vocês consegue ver os trabalhos e os serviços num lugar só, ou precisa chamar e perguntar?',
    'Antes de marcar, o pessoal costuma perguntar muito sobre serviços e como fica o resultado?']],
  [/oficina|automotiv|mec[aâ]nic|auto/i, [
    'Quem procura um serviço desses consegue ver o que vocês fazem antes de chamar, ou tudo é explicado na conversa?',
    'Os clientes novos chegam mais por indicação ou também por quem pesquisa na internet?']],
  [/pet|veterin/i, [
    'Quem procura banho, tosa ou consulta acha os serviços de vocês num lugar só, ou precisa chamar e perguntar?',
    'O pessoal costuma chamar só pra saber serviços e horários?']],
  [/academia|pilates|fisio|cl[ií]nica|dent|[oó]tica|psic|nutri/i, [
    'Quem ainda não conhece vocês consegue ver os serviços e a estrutura antes de chamar, ou precisa perguntar tudo?',
    'Os clientes novos chegam mais por indicação ou também por quem pesquisa na internet?']],
  [/loja|boutique|moda|roupa/i, [
    'Quem não segue vocês no Instagram consegue ver o que a loja tem, ou precisa chamar e perguntar?',
    'Os clientes novos chegam mais pelo Instagram, por indicação ou por quem passa na frente?']],
];
const GERAIS = [
  'Quem ainda não conhece vocês consegue ver tudo o que fazem num lugar só, ou precisa chamar e perguntar?',
  'Os clientes novos chegam mais por indicação ou também por quem pesquisa na internet?'];
const pergunta = (l) => pick((PERGUNTAS.find(([r]) => r.test(cat(l))) || [0, GERAIS])[1]);
const vi = (l) => (temElogio(l) ? `Vi vocês no Google, nota ${notaTxt(l)}⭐, parabéns! Só não achei um site.` : `Vi vocês no Google e não achei um site.`);
const DOR = [
  (l) => `Sou o ${nome1()}, da ${emp()}, crio sites pra empresas. ${vi(l)}

${pergunta(l)}`,
  (l) => `Aqui é o ${nome1()}, da ${emp()}, trabalho com sites. ${vi(l)}

Me tira uma dúvida? ${pergunta(l)}`,
];
export const dor = (l, curta) => (curta ? `${saud()}! Uma dúvida rápida: ${pergunta(l).replace(/^./, (c) => c.toLowerCase())}` : pick(DOR)(l));
export const pitch = (l) => dor(l);

/* 3 — prévia pronta + pergunta aberta (o preço só vem depois que ele reage) */
const VALOR = [
  (l, k) => `Montei uma prévia do site ${da(l)} *${l.nome}* pra você ver 👇${k ? `
${k}` : ''}

O que achou?`,
  (l, k) => `Olha como ficaria o site de vocês 👇${k ? `
${k}` : ''}

Veja com calma. Ficou com a cara ${da(l)} *${l.nome}*?`,
  (l, k) => `Preparei uma prévia do site ${da(l)} *${l.nome}* 👇${k ? `
${k}` : ''}

Mudaria alguma coisa?`,
];
export const valor = (l, k) => pick(VALOR)(l, k);

/* explica: uma dificuldade do ramo → como o site ajuda, em linguagem simples e sem prometer resultado */
const VANTAGEM = [
  [/pizz|hamb|lanch|restaur|a[cç]a[ií]|confeit|padaria|doceria|cafeteria|bar\b/i, 'a pessoa abre o link, vê as opções, o endereço e o horário, e já chama sabendo o que quer'],
  [/sal[aã]o|barb|sobrancelh|est[eé]tica(?! auto)|manicure|unha|c[ií]lios|tatua/i, 'a pessoa vê seus trabalhos, os serviços e as avaliações, e já chama pra marcar'],
  [/oficina|automotiv|mec[aâ]nic|auto/i, 'a pessoa vê os serviços, as avaliações e onde vocês ficam, e já chama explicando o que precisa'],
  [/pet|veterin/i, 'o tutor vê os serviços, o horário e as avaliações, e já chama pra marcar'],
  [/academia|pilates|fisio|cl[ií]nica|dent|[oó]tica|psic|nutri/i, 'a pessoa conhece o espaço, os serviços e as avaliações, e chama com mais segurança'],
  [/loja|boutique|moda|roupa/i, 'quem ainda não segue vocês vê as fotos, o endereço e o horário, e chama direto no WhatsApp'],
];
const vantagem = (l) => (VANTAGEM.find(([r]) => r.test(cat(l))) || [0, 'a pessoa vê o que vocês fazem, as avaliações e o endereço, e chama direto no WhatsApp'])[1];
const EXPLICA = [
  (l) => `Na prática é simples: ${vantagem(l)}.

Isso ajudaria no dia a dia de vocês?`,
  (l) => `Funciona assim: ${vantagem(l)}.

Faz sentido pra vocês?`,
];
export const explica = (l) => pick(EXPLICA)(l);

/* 3b — mais tarde, se não respondeu: agrega valor (curta, sem pressão) */
const AGREGA = [
  () => 'Detalhe: ajusto fotos e textos do jeito que você quiser antes de ir pro ar.',
  () => 'O botão de WhatsApp fica em todo o site: o cliente chama com um toque.',
  () => 'E o site vem com um painel só seu, pra ver as visitas e mudar textos pelo celular.',
];
export const agrega = (l) => pick(AGREGA)(l);

/* Instagram: logo depois da apresentação, já mandando a prévia (sem asterisco, o Direct não formata) */
export const igPrevia = (l, k) => valor(l, k).replace(/\*/g, '');

/* Instagram por etapas, igual ao WhatsApp (uma etapa por vez, esperando a resposta). O Direct não formata *negrito*. */
export function igEtapa(nome, l, k, v) {
  const f = { oi, abertura, dor: (x) => dor(x, v === 'curta'), explica, ultima, adiar, proposta: (x) => proposta(x, v), confirma: (x) => confirma(x, v), pitch, agrega, valor: (x) => valor(x, k), preco, objecao, fu1: (x) => fu1(x, k), fu2 }[nome];
  return f ? f(l).replace(/\*/g, '') : '';
}


/* TABELA NOVA (usuário, 04/12): vale para leads abordados a partir de 04/12 à noite.
   Preço R$500 (site completo + painel do dono com números reais) · follow-up dia 2: R$250 · dia 4: pergunta sincera. */
const CORTE_NOVOS = '2026-12-04T23:00:00Z';
export const tabelaNova = (l) => { const ini = l.igInicio || l.abordadoEm; return !ini || ini >= CORTE_NOVOS; };
export const abertura = (l) => oi(l); // 1ª mensagem é só o "oi" (evita ban)
const PRECO_N = [
  (l) => `São R$ 500, uma vez só, sem mensalidade. Já vai com logo, fotos, serviços e WhatsApp.

Ficou alguma dúvida?`,
  (l) => `O site completo fica R$ 500, pagamento único. Você aprova antes de pagar.

Quer que eu explique alguma parte?`,
];
/* objeção: primeiro entender o motivo. Desconto só nos follow-ups da tabela, nunca aqui */
const OBJECAO = [
  () => 'Entendo. É mais pelo valor ou ficou alguma dúvida sobre o site?',
  () => 'Faz sentido querer pensar bem. O que mais pesa pra você nessa decisão?',
  () => 'Tranquilo, obrigado pela sinceridade. É o investimento, o momento ou alguma coisa no site que não agradou?',
];
/* "caro" ou só "não" depois de entender o motivo: ele escolhe, sem insistência */
const ADIAR = [
  () => 'Sem problema! Prefere que eu te chame daqui a alguns dias ou encerro o assunto por aqui?',
  () => 'Tudo bem, respeito sua decisão. Posso falar com você de novo em uns dias ou prefere que eu pare por aqui?',
];
export const adiar = (l) => pick(ADIAR)(l);
const FU1_N = [
  (l, k) => `Oi! Voltando no site ${da(l)} *${l.nome}*: consigo fazer por R$ 250 em vez de R$ 500, pagamento único e sem mensalidade.${k ? `\n${k}` : ''}\n\nAssim fica melhor pra você?`,
  (l, k) => `Oi, tudo bem? Pra facilitar, posso fazer o site ${da(l)} *${l.nome}* por R$ 250 no lugar dos R$ 500. Mesmo site, uma vez só.${k ? `\n${k}` : ''}\n\nFaz sentido pra vocês?`,
];
/* só a pergunta: o valor quem diz é o cliente. Depois segue a tabela (R$100 ou mais fecha · 50 a 100 propõe 100 · piso 50) */
const FU2_N = [
  (l) => `Vou ser bem sincero: quanto caberia no seu bolso hoje pra ter o site ${da(l)} *${l.nome}* pronto?`,
  (l) => `Oi! Uma pergunta direta, sem compromisso: que valor caberia no seu bolso hoje pra ter o site ${da(l)} *${l.nome}* pronto?`,
];
/* proposta durante a negociação ("não sei, fala você" → 150 → 100; oferta de 50 a 100 → 100) */
const PROPOSTA = [
  (l, v) => `Consigo fazer o site ${da(l)} *${l.nome}* por R$ ${v}, pagamento único. Cabe pra você?`,
  (l, v) => `E se a gente fizer por R$ ${v}, uma vez só, sem mensalidade? Fica bom assim?`,
];
export const proposta = (l, v) => pick(PROPOSTA)(l, v);
const ULTIMA_N = [
  (l) => `Entendo. O mínimo que consigo é R$ 50, pagamento único, pelo site ${da(l)} *${l.nome}*. Quer seguir assim?`,
  () => 'Tranquilo. O menor valor que consigo é R$ 50, uma vez só, sem mensalidade. Fica bom pra você?',
];
export const ultima = (l) => pick(ULTIMA_N)(l);
/* antes do Pix: resume escopo e valor e espera o "sim" */
const CONFIRMA = [
  (l, v) => `Ótimo! Só pra alinhar: site ${da(l)} *${l.nome}* com sua identidade, fotos, serviços e WhatsApp, por R$ ${v}, pagamento único. Posso colocar no ar?`,
  (l, v) => `Combinado! Recapitulando: site ${da(l)} *${l.nome}* com logo, fotos, serviços e contatos, R$ ${v} uma vez só, sem mensalidade. Tudo certo pra eu ativar?`,
];
export const confirma = (l, v) => pick(CONFIRMA)(l, v);
/* fechamento: cliente aceitou → site efetivado + login do painel + pagamento (Pix do .env; cartão = link sob pedido) */
export function fechamento(l, a = {}, valor) {
  const pix = process.env.PIX_CHAVE ? `\n\nDepois de conferir e aprovar, o pagamento${valor ? ` de R$ ${valor}` : ''} é por Pix:\nChave: ${process.env.PIX_CHAVE}\n${process.env.PIX_NOME || ''}${process.env.PIX_BANCO ? ' · ' + process.env.PIX_BANCO : ''}\nAntes de confirmar, confira se aparece esse nome no favorecido, e me avise quando enviar.\nSe preferir cartão, te mando um link de pagamento.` : '';
  const painel = a.senha ? `\n\nSeu painel (visitas, cliques no WhatsApp e editar o site): toque no cadeado 🔒 no fim do site. Senha inicial: ${a.senha} (troque pela sua em "Senha")` : '';
  return `Pronto! O site ${da(l)} *${l.nome}* está no ar ✅\n${a.site || ''}${painel}${pix}`;
}

/* 4 — preço (regra do usuário, 28/11 à noite): valor cheio R$250 primeiro; R$150 só no follow-up/objeção. Paga depois de aprovar. */
const PRECO = [
  (l) => `Fica R$ 250, uma vez só, sem mensalidade. E você só paga depois de aprovar 👍`,
  (l) => `R$ 250, pagamento único. Coloco no ar, você confere e só depois paga. Fechado?`,
  (l) => `É R$ 250, sem mensalidade nenhuma. Ativo hoje e você paga depois de ver. Bora?`,
  (l) => `Sai por R$ 250, uma vez só. Você vê no ar primeiro e depois paga. Combinado?`,
];
export const preco = (l) => pick(tabelaNova(l) ? PRECO_N : PRECO)(l);

export const objecao = (l) => pick(OBJECAO)(l);

/* follow-up 1 — mesmo dia (ou manhã seguinte): a promoção de R$150 */
const FU1 = [
  (l, k) => `Oi! Consigo fazer o site ${da(l)} *${l.nome}* por R$ 150, pagamento único.${k ? `\n${k}` : ''}\n\nQuer que eu ative?`,
  (l, k) => `Passando rapidinho: liberei R$ 150 pro site ${da(l)} *${l.nome}*, sem mensalidade.${k ? `\n${k}` : ''}\n\nPosso colocar no ar?`,
];
export const fu1 = (l, k) => pick(tabelaNova(l) ? FU1_N : FU1)(l, k);

/* follow-up 2 — dia 2/3: último contato, promoção de pé, agradecimento */
const FU2 = [
  (l) => `Último recado pra não incomodar 🙂 Se quiser o site por R$ 150, é só responder "quero".`,
  (l) => `Vou parar por aqui 🙂 A condição de R$ 150 continua, é só me chamar se quiser.`,
];
export const fu2 = (l) => pick(tabelaNova(l) ? FU2_N : FU2)(l);

/* entende a resposta sem IA */
export const AUTO = /mensagem autom[aá]tica|resposta autom[aá]tica|grande demanda|hor[aá]rio de atendimento|fora do (nosso )?hor[aá]rio|no momento (n[aã]o|estamos)|em breve (retornaremos|responderemos|entraremos)|retornaremos (o mais|em breve|assim)|agradecemos (o|seu) contato|obrigad[oa] (por|pelo) (entrar em )?contato|seja bem.?vind[oa]|clique no link|fa[cç]a seu agendamento|agende (pelo|por|no) link|nosso card[aá]pio|digite (o n[uú]mero|uma op[cç][aã]o|1)|escolha uma op[cç][aã]o|aguarde (que|um momento|nosso)/i;
export const OPTOUT = /\bn([aã]o)? (tenho|temos|tem) interesse|sem interesse|\bn([aã]o)? (quero|queremos|preciso|precisamos)\b|n[aã]o precisa|para(r)? de (mandar|enviar)|n[aã]o (me )?(mande|mandem|envie)|remov|descadastr|engano|n[uú]mero errado|n[aã]o (é|e) (aqui|daqui)|bloque|denunci|spam|j[aá] (tenho|temos|possuo|possu[ií]mos) (um )?site|j[aá] (estamos|estou) fazendo|n[aã]o obrigad/i;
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
  const base = dor(l).replace(/\*/g, '');
  return story ? `${pick(ELOGIO)} ${base}` : `${pick(OI)(l)} ${base}`;
}
