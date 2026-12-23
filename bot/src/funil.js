/* Funil por etapas (roteiro de conversão do usuário, 07/12 à noite):
   1 gancho → 1b apresentação (áudio ou mensagem?) → 2 o problema + "posso te mostrar a prévia?" → 3 prévia + o que o site tem + portfólio → 4 preço e forma de pagamento → confirma → Pix
   Follow-up 1 (2 dias): quem ainda não ouviu o preço recebe o lembrete sem desconto; quem já ouviu, R$250 · Follow-up 2: mais 2 dias, "quanto caberia no seu bolso?".
   Regras dos textos: uma pergunta por mensagem, sem escassez inventada, sem afirmar perda de cliente nem prometer resultado. */
import { CFG } from './config.js';
import { planoDe, precoPlano, promoAtiva, PROMO, PRECO_PLANO, premium547 } from './plano.js';
/* link Stripe do plano (bot/.env): só quando o valor combinado é exatamente o que o link cobra (Standard R$ 500, Premium R$ 1.127) */
const linkCartao = (l, valor) => { const p = planoDe(l), link = process.env['LINK_PAGAMENTO_' + p.toUpperCase()]; return link && Number(valor || precoPlano(l)) === PRECO_PLANO[p] ? link : ''; };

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
export const da = (l) => (/^(restaurante|est[uú]dio|studio|espa[cç]o|sal[aã]o|rei|centro|pet|caf[eé]|bar|instituto|ateli[eê]|emp[oó]rio|recanto|dr|auto|mundo|amado)\b/i.test(l.nome) ? 'do' : 'da'); // site do Restaurante X, da Barbearia Y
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

/* 1 — abertura com contexto: quem somos, a reputação REAL e uma pergunta que o dono sabe responder */
const cidade = (l) => String(l.cidade || '').split(/,| - /)[0].trim();
const busca = (l) => `pesquisa por ${cat(l)}${cidade(l) ? ` em ${cidade(l)}` : ''}`;
const o = (l) => da(l).slice(1); // do → o, da → a
/* gancho (usuário, 08/12): curto, sem vender nada. "pode estar", nunca "está": não dá para afirmar que perderam clientes */
const G_OI = [() => 'Oi, tudo bem? Pode falar?', () => `${saud()}, tudo bem? Pode falar um minutinho?`, () => 'Oi! Tudo bem? Dá pra falar rapidinho?', () => `${saud()}! Pode falar agora?`];
const G_DETALHE = [
  (l) => `Estou entrando em contato porque percebi um detalhe ${n(l)} *${l.nome}* que pode estar fazendo vocês perderem clientes.`,
  (l) => `Percebi um detalhe ${n(l)} *${l.nome}* que pode estar tirando clientes de vocês e quis te avisar.`,
  (l) => `Conheci ${o(l)} *${l.nome}* hoje e reparei num detalhe que pode estar custando clientes pra vocês.`,
];
const n = (l) => 'n' + o(l); // no / na
const aberturaAntiga = (l) => `${pick(G_OI)()}

${pick(G_DETALHE)(l)}`;

/* ===== FUNIL 2 (usuário, 11/12): 6 mensagens, preço pelo plano do lead (Standard R$ 500 · Premium R$ 1.127) =====
   Desde 16/12 (usuário): a prévia vem ANTES do preço.
   1 contato → 2 problema + convite para a prévia → 3 aceitou: materiais → 4 prévia guiada, sem preço → 5 gostou: investimento → 6 aceitou: pagamento.
   Quem pergunta o preço antes recebe o valor na hora. Follow-up em 1, 3 e 7 dias, só para quem já respondeu.
   Sem números inventados: o "até 30% das oportunidades" do rascunho ficou de fora (não temos fonte para esse dado). */
export const precoTxt = (l) => money(precoPlano(l)) + (premium547(l) ? ` (modelo Premium, ${PROMO.nome}, até 31/12)` : planoDe(l) === 'standard' && promoAtiva() ? ` (${PROMO.nome}, até 31/12)` : '');
const M1_ELOGIO = [
  (l) => `Olá! Encontrei o perfil ${da(l)} *${l.nome}* e gostei muito do trabalho que vocês realizam.`,
  () => 'Olá! Encontrei o perfil de vocês e gostei muito do trabalho que realizam.',
  (l) => `${saud()}! Encontrei ${o(l)} *${l.nome}* e gostei muito do trabalho de vocês.`,
];
const M1_PERGUNTA = [
  () => 'Uma pergunta rápida: hoje, quando alguém pesquisa pelos serviços que vocês oferecem no Google e nas redes sociais, a empresa aparece entre os primeiros resultados ou ainda é difícil de encontrar?',
  (l) => `Uma pergunta rápida: quando alguém ${busca(l)} no Google ou nas redes sociais, vocês aparecem entre os primeiros resultados ou ainda é difícil de encontrar?`,
];
export const abertura = (l) => `${pick(M1_ELOGIO)(l)}

${pick(M1_PERGUNTA)(l)}`;

const M2 = [
  () => `É justamente aí que geralmente está o problema.

Hoje, a maioria das pessoas pesquisa no Google antes de tomar uma decisão. Empresas com informações claras, boas fotos e avaliações de clientes transmitem confiança logo de cara. Quando isso não acontece, muitos clientes acabam escolhendo a concorrência.

Um site próprio ajuda a transformar essas pesquisas em contatos pelo WhatsApp.

Posso montar uma prévia do site de vocês, com a marca e as fotos de vocês, pra verem como ficaria? É sem compromisso.`,
  () => `Pois é, é aí que muita empresa boa acaba perdendo espaço.

Antes de escolher, a maioria das pessoas pesquisa no Google. Quem mostra informações claras, boas fotos e avaliações de clientes passa confiança na hora. Sem isso, muita gente acaba indo para a concorrência.

Um site próprio ajuda a transformar essas pesquisas em contatos pelo WhatsApp.

Querem que eu monte uma prévia com a cara de vocês? Vocês veem antes de decidir qualquer coisa.`,
];
export const cta = () => pick(M2)();

/* o que cada plano inclui — só o que o gerador de sites faz de verdade */
const INCLUI = {
  standard: ['Serviços em destaque: o cliente toca no que quer e a mensagem já sai pronta no WhatsApp.', 'Galeria de fotos e avaliações de clientes.', 'Botão direto para o WhatsApp e para o Instagram.', 'Localização, horários e informações de contato.', 'Abertura animada e movimento em toda a página.', 'Otimização básica para o Google e adaptação para celulares.', 'Painel do dono com visitas e cliques no WhatsApp.', 'Site em português, espanhol e inglês, sem custo a mais.'],
  premium: ['Design feito sob medida, com vídeo na abertura e animações suaves.', 'Textos e seções próprios para a empresa, com mais ajustes até ficar do jeito de vocês.', 'Serviços interativos: o cliente toca no que quer e a mensagem já sai pronta no WhatsApp.', 'Galeria de fotos e avaliações reais do Google.', 'Localização, horários e informações de contato.', 'Otimização para o Google e experiência refinada no celular.', 'Painel do dono com visitas e cliques no WhatsApp.', 'Site em português, espanhol e inglês, sem custo a mais.'],
};
const lista = (l) => INCLUI[premium547(l) ? 'standard' : planoDe(l)].map((x) => '✅ ' + x).join('\n'); // R$ 547 = modelo Premium pronto: não promete vídeo nem sob medida
const M3 = [
  (l) => `Podemos criar um site profissional para ${o(l)} *${l.nome}*, feito para transmitir confiança e atrair novos clientes.

Inclui:
${lista(l)}

Em muitos segmentos, conquistar um ou dois novos clientes já pode ser suficiente para recuperar o investimento.

O investimento é de ${precoTxt(l)}, pagamento único, sem mensalidade.

Gostariam que eu passasse o que precisamos para preparar uma prévia personalizada do site?`,
  (l) => `Nós criamos o site ${da(l)} *${l.nome}* do zero, pensado para passar confiança e trazer clientes novos.

O que vem nele:
${lista(l)}

Em muitos ramos, um ou dois clientes novos já podem pagar o investimento.

O valor é ${precoTxt(l)}, uma vez só, sem mensalidade.

Posso te passar o que precisamos para montar uma prévia personalizada?`,
];
export const oferta = (l) => pick(M3)(l);

/* se a última mensagem nossa já pediu a logo e as fotos, não pergunta de novo */
const jaPediu = (l) => /logo|foto/i.test([...(l?.conversa || [])].reverse().find((m) => m.papel === 'eu')?.texto || '');
export const materiais = (l) => jaPediu(l) ? pick([
  'Combinado! Vou usar a logo e as fotos do Instagram de vocês. Se tiver um material melhor, é só mandar por aqui. Assim que a prévia ficar pronta, te envio o link.',
  'Perfeito! Começo com a logo e as fotos do Instagram de vocês. Se quiser destacar algum serviço, me fala por aqui. Te mando o link assim que terminar.',
]) : `${pick(['Perfeito! Vou montar a prévia de vocês.', 'Ótimo! Vou preparar a prévia.', 'Combinado! Já vou começar a prévia.'])}

Posso usar a logo e as fotos do Instagram de vocês? Se tiver um material melhor ou um serviço que queira destacar, é só me mandar por aqui.`;

/* pagamento: link do plano (LINK_PAGAMENTO_STANDARD / LINK_PAGAMENTO_PREMIUM no .env) ou o Pix exatamente como está no .env */
export function pagamento(l) {
  const link = linkCartao(l);
  if (link) return `Perfeito! Segue o link de pagamento seguro:\n\n🔗 ${link}`;
  if (process.env.PIX_CHAVE) return `Perfeito! O pagamento é por Pix:\nChave: ${process.env.PIX_CHAVE}\n${process.env.PIX_NOME || ''}${process.env.PIX_BANCO ? ' · ' + process.env.PIX_BANCO : ''}\nAntes de confirmar, confira se aparece esse nome no favorecido. Se preferir cartão, te mando um link.`;
  return 'Perfeito! Já te envio a forma de pagamento.';
}
/* 4 — prévia guiada (usuário, 16/12): nunca só o link; aponta o que olhar, só com o que existe no site, e não fala de preço */
const OLHAR = (l) => [
  'A primeira tela: é o que o cliente vê nos primeiros segundos, já com a marca de vocês.',
  l.avaliacoes?.length ? 'As avaliações reais do Google, que ajudam quem ainda não conhece vocês a confiar.' : l.sx?.sv?.length ? 'Os serviços, organizados pra pessoa entender tudo sem precisar perguntar.' : l.fotos?.length ? 'As fotos de vocês, com o destaque que merecem.' : '',
  'O botão do WhatsApp: toque nele e veja como o cliente chega até vocês.',
  'O botão de idioma: o site também abre em espanhol e inglês, de presente.',
].filter(Boolean);
export const previa = (l, k) => {
  const pontos = OLHAR(l);
  return `${pick([`A prévia do site ${da(l)} *${l.nome}* ficou pronta`, `Terminei a prévia do site ${da(l)} *${l.nome}*`])}${k ? `:\n${k}` : '.'}

Abre pelo celular e repara em ${['', 'uma coisa', 'duas coisas', 'três coisas', 'quatro coisas'][pontos.length] || 'alguns pontos'}:
${pontos.map((x, i) => `${i + 1}. ${x}`).join('\n')}

É uma prévia: cores, textos e fotos a gente ajusta com vocês.

${pick(['O que achou?', 'Ficou com a cara de vocês?', 'O que você mudaria nela?'])}`;
};
/* 5 — investimento: só depois que a pessoa aprova a prévia (ou pergunta o valor) */
const INVEST = [
  (l) => `Que bom! Pra deixar no ar, o investimento é de ${precoTxt(l)}, pagamento único, sem mensalidade.

Já inclui os ajustes que combinarmos e o painel do dono, pra você ver as visitas e os cliques no WhatsApp.

Posso te mandar a forma de pagamento?`,
  (l) => `Boa! O site completo fica em ${precoTxt(l)}, uma vez só, sem mensalidade.

Entram os ajustes que combinarmos e um painel onde você acompanha as visitas e quantas pessoas clicaram no WhatsApp.

Quer seguir? Te mando a forma de pagamento.`,
];
export const investimento = (l) => pick(INVEST)(l).replace(/^(Que bom!|Boa!) /, l.gostou === false ? '' : '$1 ').replace(/^[a-zà-ú]/, (c) => c.toUpperCase());
export const viuPrevia = (l) => !!(l.valorEm || l.previaEm || /^(valor|previa)$/.test(fase(l)));
export const querAjuste = (t) => /n[aã]o (gost|curti|ficou|achei)|\bmas\b|por[eé]m|\btro[cq]|\bmud(a|e|ar|aria)\b|ajust|\btir(a|e|ar|aria)\b|errad|falt(a|ou)|feio|ruim|\?/i.test(t);
/* aprovou a prévia de verdade? Crítica, pedido de ajuste ou dúvida não contam: aí a conversa é do usuário */
export const aprovou = (t) => /gost(ei|amos|ou)|\bador(ei|amos|o)|\bam(ei|amos)\b|\blind[oa]|\btop\b|\bshow\b|[oó]tim|perfeit|maravilh|\bmassa\b|legal|bacana|excelente|muito bom|ficou bo[mn]|bonit|parab[eé]ns|curti|👏|😍|❤|🔥|👍/i.test(t) && !querAjuste(t);

const M6 = [
  () => `Olá! Conseguiram dar uma olhada na prévia do site?

Gostaria de saber o que acharam ou se existe algo que gostariam de ajustar para ficar ainda mais alinhado com o que procuram.

Estou à disposição caso queiram conversar!`,
  (l) => `Oi, tudo bem? Conseguiram ver a prévia do site ${da(l)} *${l.nome}*?

Me contem o que acharam, ou se querem ajustar alguma coisa para ficar com a cara de vocês.

Fico à disposição!`,
];
export const acompanha = (l) => pick(M6)(l);
/* follow-up de quem já respondeu: 1, 3 e 7 dias, pelo ponto em que a conversa parou; sem desconto e sem urgência inventada */
const SEGUE = {
  antes: [(l) => `Oi! Ainda posso montar a prévia do site ${da(l)} *${l.nome}*, sem compromisso. Uso a logo e as fotos do Instagram de vocês. Posso começar?`,
    (l) => `Oi, tudo bem? Pra prévia ${da(l)} *${l.nome}* eu só preciso do seu ok: cuido do resto e te mando o link. Vamos?`],
  previa: [(l) => M6[1](l), () => 'Oi! Se alguma parte da prévia não ficou do jeito de vocês, me fala qual que eu ajusto. O que você mudaria?'],
  preco: [(l) => `Oi! Ficou alguma dúvida sobre o site ${da(l)} *${l.nome}* ou sobre o investimento?`, () => 'Oi, tudo bem? O que falta pra vocês decidirem sobre o site: o valor, algum ajuste ou falar com mais alguém?'],
  fim: [(l) => `Oi! Vou encerrar por aqui pra não incomodar. Se quiser retomar o site ${da(l)} *${l.nome}*, é só me chamar. Sucesso pra vocês!`],
};
const parou = (l) => (l.precoEm && viuPrevia(l) ? 'preco' : viuPrevia(l) ? 'previa' : 'antes');
export const seguir = (l, n) => (n >= 3 ? SEGUE.fim[0](l) : SEGUE[parou(l)][n - 1](l));
export const DIAS_FU = [1, 2, 4]; // dias de silêncio antes do 1º, 2º e 3º: dá 1, 3 e 7 dias no total
export const fu3 = (l) => seguir(l, 3);
/* quem entrou no funil 2: abordado a partir de 11/12 à noite (os anteriores seguem o roteiro antigo até o fim) */
const CORTE_FUNIL2 = '2026-12-12T00:00:00Z';
export const funil2 = (l) => { if (l.funil2) return true; const ini = l.igInicio || l.abordadoEm; return !ini || ini >= CORTE_FUNIL2; };
const PRECO_F2 = [
  (l) => `O investimento é de ${precoTxt(l)}, pagamento único, sem mensalidade. Você vê a prévia e aprova antes de ir pro ar.

Quer que eu prepare a prévia do site ${da(l)} *${l.nome}*?`,
  (l) => `Fica ${precoTxt(l)}, uma vez só, sem mensalidade. Antes de pagar você vê a prévia e pede os ajustes que quiser.

Posso montar a prévia pra vocês?`,
];
/* ===== fim do funil 2 ===== */
/* respondeu o gancho: quem somos + como prefere ouvir. Áudio só é oferecido onde dá para enviar (audio = há arquivo e é WhatsApp) */
const APRESENTA = [
  () => `Desculpa, nem me apresentei: sou o ${CFG.meuNome || 'Yago'}, da ${emp()}, empresa especializada em sites profissionais.`,
  () => `Nem me apresentei, desculpa! Sou o ${CFG.meuNome || 'Yago'}, da ${emp()}. Nosso trabalho é criar sites profissionais.`,
];
export const apresenta = (l, audio) => `${pick(APRESENTA)()}

${audio ? 'Antes de explicar, você prefere que eu te mande um áudio rápido de 1 minuto ou uma mensagem?' : 'Posso te explicar o detalhe numa mensagem rápida por aqui?'}`;

/* 2 — seguimento: respondeu que não tem site (resp) ou 24h sem resposta. Quem só recebeu "oi" ainda não sabe quem somos: recebe a abertura */
const CORTE_ROTEIRO = '2026-12-07T23:00:00Z';
const jaApresentou = (l) => !!l.igInicio && l.igInicio >= CORTE_ROTEIRO;
const PORQUE = [
  'antes de decidir, muita gente pesquisa no Google. Quem mostra boas informações, fotos e avaliações passa mais confiança e sai na frente.',
  'muita gente pesquisa no Google antes de escolher. Com tudo num lugar só, fotos, serviços e avaliações, fica mais fácil a pessoa escolher vocês.',
  'quem ainda não conhece vocês costuma pesquisar antes de chamar. Um site com fotos, serviços e avaliações já responde as primeiras dúvidas.',
  'no Instagram as informações ficam espalhadas. No site, a pessoa vê serviços, fotos, endereço e avaliações de uma vez só.',
];
const GANCHO = ['Pensando em vocês', 'Passando pra deixar uma ideia', 'Uma coisa que vale lembrar'];
const POSSOS = [
  (l) => `Já preparamos uma prévia do site ${da(l)} *${l.nome}*. Posso te mostrar?`,
  (l) => `Deixamos pronta uma prévia do site ${da(l)} *${l.nome}*. Quer ver?`,
  (l) => `Montamos uma prévia do site ${da(l)} *${l.nome}*, sem compromisso. Posso te enviar?`,
];
const POSSO = (l) => pick(POSSOS)(l);
/* só diz que a prévia está pronta quando ela existe; senão, oferece montar (usuário, 08/12: site só de quem responde) */
const prontaPrevia = (l) => !!(l.linkPrevia && l.fotos?.length && l.sx?.sv?.length);
const OFERECE = [(l) => `Posso montar uma prévia do site ${da(l)} *${l.nome}* pra você ver, sem compromisso?`, (l) => `Quer que eu monte uma prévia do site ${da(l)} *${l.nome}*? Você vê antes de decidir qualquer coisa.`];
const PROBLEMA = [
  (l) => `O detalhe é este: não encontrei um site de vocês. Quem ${busca(l)} no Google pode acabar escolhendo um concorrente que tem, sem vocês nem ficarem sabendo.`,
  (l) => `O detalhe é que vocês ainda não têm site. Quando alguém ${busca(l)} no Google, quem mostra fotos, serviços e avaliações num lugar só sai na frente.`,
];
export const dor = (l, modo) => (funil2(l) ? cta(l) : modo === 'resp' ? `${temElogio(l) ? `Encontrei ${o(l)} *${l.nome}* no Google: nota ${notaTxt(l)} com ${l.reviews} avaliações, uma reputação excelente.

` : ''}${pick(PROBLEMA)(l)}

${prontaPrevia(l) ? POSSO(l) : pick(OFERECE)(l)}` : modo === 'curta' || jaApresentou(l) ? `${saud()}! ${pick(GANCHO)}: ${pick(PORQUE)}

${prontaPrevia(l) ? POSSO(l) : pick(OFERECE)(l)}` : aberturaAntiga(l));
export const pitch = (l) => dor(l);

/* 3 — prévia + o que o site tem (só o que existe de verdade) + portfólio. O preço vem depois que ele reage */
const portfolio = (l) => (tabelaNova(l) && !l.fu ? new URL('nexo/portfolio-nexo-digital.pdf', CFG.demoBase).href : ''); // mostra R$500: não vai para quem já recebeu condição menor
const itens = (l) => ['Design exclusivo, com animações',
  l.sx?.sv?.length && (l.sx.sv.some((x) => x[2]) ? 'Seus serviços e preços' : 'Seus serviços'),
  l.fotos?.length && 'Galeria com fotos reais de vocês',
  l.avaliacoes?.length && 'Avaliações reais do Google',
  'Botão direto pro WhatsApp, localização' + (l.horarios?.length ? ' e horários' : ''),
  !painelAparte(l) && 'Painel do dono: você troca fotos, preços e horários e vê quantas pessoas visitaram e clicaram no WhatsApp'].filter(Boolean).map((x) => '– ' + x).join('\n');
const VALOR = ['O que achou?', 'Ficou com a cara de vocês?', 'O que você achou dele?'];
export const valor = (l, k) => funil2(l) ? previa(l, k) : `Aqui está${k ? `: ${k}` : ' a prévia'}

O site ${da(l)} *${l.nome}* tem:
${itens(l)}
${portfolio(l) ? `
Nosso portfólio, se quiser conhecer mais: ${portfolio(l)}
` : ''}
${pick(VALOR)}`;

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
export const agrega = (l) => pick(painelAparte(l) ? AGREGA.slice(0, 2) : AGREGA)(l);

/* Instagram: logo depois da apresentação, já mandando a prévia (sem asterisco, o Direct não formata) */
export const igPrevia = (l, k) => valor(l, k).replace(/\*/g, '');

/* Instagram por etapas, igual ao WhatsApp (uma etapa por vez, esperando a resposta). O Direct não formata *negrito*. */
export function igEtapa(nome, l, k, v) {
  const f = { cta, oferta, materiais, acompanha, previa: (x) => previa(x, k), oi, abertura, apresenta: (x) => apresenta(x, false), dor: (x) => dor(x, v), explica, ultima, adiar, proposta: (x) => proposta(x, v), confirma: (x) => confirma(x, v), pitch, agrega, valor: (x) => valor(x, k), preco, objecao: (x) => objecao(x, v), fu1: (x) => fu1(x, k), fu2, fu3 }[nome];
  return f ? f(l).replace(/\*/g, '') : '';
}


/* TABELA NOVA (usuário, 04/12): vale para leads abordados a partir de 04/12 à noite.
   Preço R$500 (site completo + painel do dono com números reais) · follow-up dia 2: R$250 · dia 4: pergunta sincera. */
const CORTE_NOVOS = '2026-12-04T23:00:00Z';
export const tabelaNova = (l) => { const ini = l.igInicio || l.abordadoEm; return !ini || ini >= CORTE_NOVOS; };
/* PAINEL DO DONO: incluso em todos os sites, sem exceção (usuário, 16/12). Antes custava R$ 249 à parte para quem não fechava no dia. */
export const painelAparte = () => false;
export const diaBR = (d) => new Date(new Date(d).getTime() - 3 * 36e5).toISOString().slice(0, 10);
const ofertaHoje = (l) => !l.precoEm || diaBR(l.precoEm) === diaBR(Date.now()); // ainda não ouviu o preço, ou ouviu hoje
/** o painel entra na venda fechada agora? */
export const temPainel = (l) => !painelAparte(l) || (!!l.precoEm && ofertaHoje(l));
const PAINEL_OFERTA = [
  `Fechando hoje, o painel do proprietário, que custa R$ 249, sai por R$ 0. Com ele você:
– vê quantas pessoas visitaram o site e quantas clicaram no WhatsApp
– troca fotos, preços e horários pelo celular, na hora
– não depende de ninguém pra atualizar o site`,
  `E se fechar hoje, você leva o painel do proprietário de R$ 249 por R$ 0. Pelo celular, você:
– acompanha as visitas e os cliques no WhatsApp
– muda fotos, serviços, preços e horários quando quiser
– atualiza o site sem precisar chamar ninguém`,
];
const PRECO_PAINEL = [
  (l) => `O investimento no site é R$ 500, pagamento único, sem mensalidade. Você aprova a versão final antes de ir pro ar.

${ofertaHoje(l) ? PAINEL_OFERTA[0] : 'O painel do proprietário é opcional: R$ 249, também uma vez só.'}

Pix ou cartão, como você prefere?`,
  (l) => `O site fica R$ 500, uma vez só, sem mensalidade. Se quiser mudar algo, ajustamos antes de colocar no ar.

${ofertaHoje(l) ? PAINEL_OFERTA[1] : 'O painel do proprietário é opcional: R$ 249, também uma vez só.'}

Prefere Pix ou cartão?`,
];
const PRECO_N = [
  () => `O investimento é R$ 500, pagamento único, sem mensalidade.

O site já está pronto: se quiser mudar alguma coisa, ajustamos e te mostramos a versão final. Aprovou, vai pro ar.

Pix ou cartão, como você prefere?`,
  () => `Fica R$ 500, uma vez só, sem mensalidade, e o site é de vocês.

Como ele já está pronto, é só me dizer se quer mudar algo. Você aprova a versão final e colocamos no ar.

Prefere Pix ou cartão?`,
];
/* objeção: primeiro entender o motivo. Desconto só nos follow-ups da tabela, nunca aqui */
const OBJECAO = {
  pensar: [() => 'Claro! Só pra eu te ajudar: o que pesa mais, o valor ou alguma dúvida sobre o site?', () => 'Faz sentido pensar com calma. O que mais pesa pra você, o valor ou alguma coisa no site?'],
  instagram: [() => 'O Instagram continua! O site organiza tudo num só lugar e ajuda também quem pesquisa no Google e ainda não segue vocês. Faz sentido pra você?'],
  caro: [() => 'Entendo. É pagamento único, sem mensalidade, e o site é de vocês. Se dividir no cartão, fica mais leve?'],
  confianca: [(l) => `Faz todo sentido perguntar. Você vê o site pronto, aprova cada detalhe e só então ele vai pro ar.${portfolio(l) ? ` Aqui estão outros projetos nossos: ${portfolio(l)}` : ''}

Quer que eu explique alguma parte?`],
  socio: [() => 'Claro, faz sentido decidirem juntos. Quer que eu escreva um resumo curto, com a prévia e o valor, pra você encaminhar?'],
  /* novas (usuário, 16/12): direto ao ponto, sem número nem promessa inventada */
  site: [(l) => `Ótimo, então você já sabe como ele faz diferença. Vamos comparar sem compromisso: eu monto uma prévia ${da(l)} *${l.nome}*, você abre as duas no celular, lado a lado, e fica com a que preferir mostrar pro cliente. Combinado?`],
  retorno: [() => 'Não vou te prometer número, porque ninguém sério consegue. O que eu te dou é como medir: o painel mostra as visitas e os cliques no WhatsApp, então você vê o que o site está fazendo.\n\nVer isso te ajudaria a decidir?'],
  tentei: [() => 'Chato isso, e faz sentido ter cuidado. Por isso aqui você vê o site primeiro e só paga se quiser colocar no ar.\n\nO que deu errado da outra vez, pra eu não repetir?'],
  tempo: [() => 'Justamente por isso quem faz o trabalho sou eu. Só preciso do seu ok pra usar as fotos do Instagram, e você vê o resultado no celular.\n\nPosso começar?'],
  material: [() => 'Não precisa mandar nada. Começo com as fotos públicas do Instagram e do Google, e depois você troca o que quiser.\n\nPosso seguir assim?'],
  morna: [(l) => `O que você mudaria pra ele ficar perfeito pra *${l.nome}*? Ajustamos tudo antes de publicar.`],
};
export const TIPOS_OBJECAO = Object.keys(OBJECAO);
/* "caro" ou só "não" depois de entender o motivo: ele escolhe, sem insistência */
const ADIAR = [
  () => 'Sem problema! Prefere que eu te chame daqui a alguns dias ou encerro o assunto por aqui?',
  () => 'Tudo bem, respeito sua decisão. Posso falar com você de novo em uns dias ou prefere que eu pare por aqui?',
];
export const adiar = (l) => pick(ADIAR)(l);
const FU1_PAINEL = [
  (l, k) => `Oi! Voltando no site ${da(l)} *${l.nome}*: consigo fazer por R$ 250 em vez de R$ 500, pagamento único e sem mensalidade. O painel do proprietário fica à parte, opcional, por R$ 249.${k ? `\n${k}` : ''}\n\nAssim fica melhor pra você?`,
  (l, k) => `Oi, tudo bem? Pra facilitar, posso fazer o site ${da(l)} *${l.nome}* por R$ 250 no lugar dos R$ 500, uma vez só. Só o painel do proprietário é à parte (R$ 249, se quiser).${k ? `\n${k}` : ''}\n\nFaz sentido pra vocês?`,
];
const FU1_N = [
  (l, k) => `Oi! Voltando no site ${da(l)} *${l.nome}*: consigo fazer por R$ 250 em vez de R$ 500, pagamento único e sem mensalidade.${k ? `\n${k}` : ''}\n\nAssim fica melhor pra você?`,
  (l, k) => `Oi, tudo bem? Pra facilitar, posso fazer o site ${da(l)} *${l.nome}* por R$ 250 no lugar dos R$ 500. Mesmo site, uma vez só.${k ? `\n${k}` : ''}\n\nFaz sentido pra vocês?`,
];
/* só a pergunta: o valor quem diz é o cliente. Depois segue a tabela (R$100 ou mais fecha · 50 a 100 propõe 100 · piso 50) */
const FU2_N = [
  (l) => `Vou ser bem sincero: quanto caberia no seu bolso hoje pra ter o site ${da(l)} *${l.nome}* pronto?`,
  (l) => `Oi! Uma pergunta direta, sem compromisso: que valor caberia no seu bolso hoje pra ter o site ${da(l)} *${l.nome}* pronto?`,
  (l) => `${saud()}! Queria chegar num valor bom pra você: quanto caberia hoje pelo site ${da(l)} *${l.nome}*?`,
  (l) => `Oi, tudo bem? O site ${da(l)} *${l.nome}* continua pronto aqui. Quanto ficaria confortável pra você investir nele?`,
];
/* proposta durante a negociação ("não sei, fala você" → 150 → 100; oferta de 50 a 100 → 100) */
const PROPOSTA = [
  (l, v) => `Consigo fazer o site ${da(l)} *${l.nome}* por R$ ${v}, pagamento único. Cabe pra você?`,
  (l, v) => `E se a gente fizer por R$ ${v}, uma vez só, sem mensalidade? Fica bom assim?`,
];
export const proposta = (l, v) => pick(PROPOSTA)(l, v);
const ULTIMA_N = [ /* 18/12 (V3.1, preço único): nunca mais R$ 50; quem acha caro recebe porta aberta, sem desconto */
  (l) => `Entendo. Esse é o valor do site ${da(l)} *${l.nome}* na promoção até 31/12. Se fizer sentido mais pra frente, é só me chamar aqui.`,
  () => 'Tranquilo, sem pressão. Se mudar de ideia até 31/12, o valor da promoção continua valendo pra você.',
];
export const ultima = (l) => pick(ULTIMA_N)(l);
/* antes do Pix: resume escopo e valor e espera o "sim" */
const CONFIRMA = [
  (l, v) => `Ótimo! Só pra alinhar: site ${da(l)} *${l.nome}* com sua identidade, fotos, serviços e WhatsApp, por R$ ${v}, pagamento único. Posso colocar no ar?`,
  (l, v) => `Combinado! Recapitulando: site ${da(l)} *${l.nome}* com logo, fotos, serviços e contatos, R$ ${v} uma vez só, sem mensalidade. Tudo certo pra eu ativar?`,
];
const CONFIRMA_PAINEL = [
  (l, v) => `Ótimo! Só pra alinhar: site ${da(l)} *${l.nome}* com sua identidade, fotos, serviços e WhatsApp, por R$ ${v}, pagamento único, e o painel do proprietário por R$ 0. Posso colocar no ar?`,
  (l, v) => `Combinado! Recapitulando: site ${da(l)} *${l.nome}* com logo, fotos, serviços e contatos, R$ ${v} uma vez só, mais o painel do proprietário de R$ 249 por R$ 0. Tudo certo pra eu ativar?`,
];
export const confirma = (l, v) => pick(painelAparte(l) && temPainel(l) ? CONFIRMA_PAINEL : CONFIRMA)(l, v);
/* fechamento: cliente aceitou → site efetivado + login do painel + pagamento (Pix do .env; cartão = link sob pedido) */
export function fechamento(l, a = {}, valor) {
  let pix = process.env.PIX_CHAVE ? `\n\nDepois de conferir e aprovar, o pagamento${valor ? ` de R$ ${valor}` : ''} é por Pix:\nChave: ${process.env.PIX_CHAVE}\n${process.env.PIX_NOME || ''}${process.env.PIX_BANCO ? ' · ' + process.env.PIX_BANCO : ''}\nAntes de confirmar, confira se aparece esse nome no favorecido, e me avise quando enviar.\nSe preferir cartão, te mando um link de pagamento.` : '';
  const painel = a.senha ? `\n\nSeu painel (visitas, cliques no WhatsApp e editar o site): toque no cadeado 🔒 no fim do site. Senha inicial: ${a.senha} (troque pela sua em "Senha")` : '';
  const lk = linkCartao(l, valor); if (lk) pix = pix.replace(/\n?Se preferir cartão, te mando um link de pagamento\.?/, '');
  const cartao = lk ? `\n\n${pix ? 'Prefere cartão? ' : ''}Pagamento seguro com cartão pelo link:\n🔗 ${lk}` : '';
  return `Pronto! O site ${da(l)} *${l.nome}* está no ar ✅\n${a.site || ''}${painel}${pix}${cartao}`;
}

/* 4 — preço (regra do usuário, 28/11 à noite): valor cheio R$250 primeiro; R$150 só no follow-up/objeção. Paga depois de aprovar. */
const PRECO = [
  (l) => `Fica R$ 250, uma vez só, sem mensalidade. E você só paga depois de aprovar 👍`,
  (l) => `R$ 250, pagamento único. Coloco no ar, você confere e só depois paga. Fechado?`,
  (l) => `É R$ 250, sem mensalidade nenhuma. Ativo hoje e você paga depois de ver. Bora?`,
  (l) => `Sai por R$ 250, uma vez só. Você vê no ar primeiro e depois paga. Combinado?`,
];
export const preco = (l) => funil2(l) ? (viuPrevia(l) ? investimento(l) : pick(PRECO_F2)(l)) : pick(painelAparte(l) ? PRECO_PAINEL : tabelaNova(l) ? PRECO_N : PRECO)(l);

export const tipoObjecao = (t) => (/j[aá] (tentei|paguei|contratei|fiz)|me enrol|n[aã]o deu certo/i.test(t) ? 'tentei' : /sem tempo|corrid|ocupad/i.test(t) ? 'tempo' : /n[aã]o tenho (foto|logo|material)/i.test(t) ? 'material' : /retorno|resultado|traz cliente|vale a pena|funciona mesmo/i.test(t) ? 'retorno' : /s[oó]ci[oa]|espos|marid|mulher|fam[ií]lia|ver com/i.test(t) ? 'socio' : /caro|barat|desconto|dinheiro|apertad|condi/i.test(t) ? 'caro' : 'pensar');
export const objecao = (l, tipo) => pick(OBJECAO[tipo] || OBJECAO.pensar)(l);

/* follow-up 1 — mesmo dia (ou manhã seguinte): a promoção de R$150 */
const FU1 = [
  (l, k) => `Oi! Consigo fazer o site ${da(l)} *${l.nome}* por R$ 150, pagamento único.${k ? `\n${k}` : ''}\n\nQuer que eu ative?`,
  (l, k) => `Passando rapidinho: liberei R$ 150 pro site ${da(l)} *${l.nome}*, sem mensalidade.${k ? `\n${k}` : ''}\n\nPosso colocar no ar?`,
];
/* sem desconto para quem ainda não ouviu o preço: primeiro ele precisa ver e reagir ao site */
const FU1_VIU = [
  (l, k) => `Olá! Conseguiu ver o site ${da(l)} *${l.nome}*? Ele já está pronto.${k ? `\n${k}` : ''}\n\nQuer mudar alguma coisa ou podemos colocar no ar?`,
  (l, k) => `Oi! O site ${da(l)} *${l.nome}* está pronto, só falta ir pro ar pra quem ${busca(l)} poder conhecer vocês por ele.${k ? `\n${k}` : ''}\n\nO que achou?`,
];
const FU1_NAO_VIU = [(l, k) => `Oi! Deixei pronta a prévia do site ${da(l)} *${l.nome}*, é só abrir:${k ? `\n${k}` : ''}\n\nFicou com a cara de vocês?`];
const fase = (l) => String(l.igFase || l.etapa || '').replace(/^ig_/, '');
/* usuário, 12/12: follow-up com o MESMO preço, sem desconto. Para voltar a oferecer R$ 250 / R$ 150 no follow-up, troque para true. */
const DESCONTO_FU = false;
const cheio = (l) => (tabelaNova(l) ? 500 : 250);
const FU1_MESMO = [
  (l, k) => `Oi! Voltando no site ${da(l)} *${l.nome}*: ele segue por R$ ${cheio(l)}, pagamento único e sem mensalidade.${k ? `\n${k}` : ''}\n\nQuer seguir com ele?`,
  (l, k) => `Oi, tudo bem? O site ${da(l)} *${l.nome}* continua pronto aqui, por R$ ${cheio(l)}, uma vez só.${k ? `\n${k}` : ''}\n\nFaz sentido pra vocês?`,
];
const FU2_MESMO = [
  (l) => `Último recado pra não incomodar 🙂 Se quiser colocar o site ${da(l)} *${l.nome}* no ar, é só responder "quero". Fica R$ ${cheio(l)}, pagamento único.`,
  (l) => `Vou parar por aqui 🙂 O site ${da(l)} *${l.nome}* continua pronto, por R$ ${cheio(l)}, uma vez só. É só me chamar se quiser.`,
];
export const fu1 = (l, k) => {
  if (funil2(l)) return seguir(l, 1);
  if (l.igInicio && /^(oi|abertura|pitch|dor)$/.test(fase(l))) return pick(FU1_NAO_VIU)(l, k);
  if (l.igInicio && /^(valor|explica)$/.test(fase(l))) return pick(FU1_VIU)(l, k);
  if (!DESCONTO_FU) return pick(FU1_MESMO)(l, k);
  return pick(painelAparte(l) ? FU1_PAINEL : tabelaNova(l) ? FU1_N : FU1)(l, k);
};

/* follow-up 2 — dia 2/3: último contato, promoção de pé, agradecimento */
const FU2 = [
  (l) => `Último recado pra não incomodar 🙂 Se quiser o site por R$ 150, é só responder "quero".`,
  (l) => `Vou parar por aqui 🙂 A condição de R$ 150 continua, é só me chamar se quiser.`,
];
export const fu2 = (l) => funil2(l) ? seguir(l, 2) : !DESCONTO_FU ? pick(FU2_MESMO)(l) : pick(tabelaNova(l) ? FU2_N : FU2)(l);

/* entende a resposta sem IA */
export const AUTO = /mensagem autom[aá]tica|resposta autom[aá]tica|grande demanda|hor[aá]rio de atendimento|fora do (nosso )?hor[aá]rio|no momento (n[aã]o|estamos)|em breve (retornaremos|responderemos|entraremos)|retornaremos (o mais|em breve|assim)|agradecemos (o|seu) contato|obrigad[oa] (por|pelo) (entrar em )?contato|seja bem.?vind[oa]|clique no link|fa[cç]a seu agendamento|agende (pelo|por|no) link|nosso card[aá]pio|digite (o n[uú]mero|uma op[cç][aã]o|1)|escolha uma op[cç][aã]o|aguarde (que|um momento|nosso)|agradece (o |a )?(seu |sua )?(contato|mensagem)|como (podemos|posso) (te )?ajudar|em breve iremos|estamos fechad[oa]s/i;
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
  const base = abertura(l).replace(/\*/g, '');
  return story ? `${pick(ELOGIO)} ${base}` : base;
}
