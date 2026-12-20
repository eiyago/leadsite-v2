/* Diagnóstico rápido (quiz) em português, espanhol e inglês.
   As chaves (need, today, detail, material, when e os valores) são as mesmas nos três idiomas:
   a lógica que transforma respostas em recomendação fica em ../assets/studio.js.
   O resultado é uma indicação a partir das respostas: nunca prometer auditoria, prazo ou resultado. */

/* tela de exemplo em cada resposta da primeira pergunta e em cada recomendação */
export const THUMB = { autoridade: 'advocacia', contatos: 'lumen', vender: 'aurevon', integrar: 'cargo' };
export const EXAMPLE = { institucional: 'advocacia', landing: 'lumen', ecommerce: 'aurevon', custom: 'cargo' };

/* celulares do resultado: o do meio é sempre o projeto que o link de exemplo abre; estes completam as laterais */
export const SIDES = { autoridade: ['clinica', 'vitalis', 'zenith'], contatos: ['zenith', 'restaurante', 'clinica'], vender: ['restaurante', 'lumen', 'bespoke'], integrar: ['clinica', 'zenith', 'lumen'], naosei: ['restaurante', 'clinica', 'lumen'] };

export const Q = {
  pt: {
    link: 'Descobrir a estrutura ideal',
    h2: 'Um site serve para o seu negócio? Descubra agora.',
    lead: 'Cinco perguntas rápidas. No fim, você vê se faz sentido, qual formato combina e o que a página precisa ter, sem informar nenhum contato.',
    step: 'Pergunta {n} de {t}', back: 'Voltar', redo: 'Refazer o diagnóstico',
    qs: {
      need: ['O que você quer resolver primeiro?', [['autoridade', 'Transmitir mais confiança'], ['contatos', 'Receber mais pedidos de orçamento'], ['vender', 'Vender produtos online'], ['integrar', 'Organizar atendimento e processos'], ['naosei', 'Ainda não sei']]],
      today: ['Como sua empresa se apresenta hoje na internet?', [['redes', 'Só pelas redes sociais'], ['refazer', 'Tenho um site que precisa ser refeito'], ['ok', 'Tenho um site que funciona bem'], ['nada', 'Ainda não me apresento na internet']]],
      detail: {
        autoridade: ['O que o visitante precisa encontrar?', [['um', 'Um serviço principal, bem explicado'], ['varios', 'Vários serviços ou áreas de atuação'], ['trabalhos', 'Trabalhos e projetos já realizados'], ['naosei', 'Ainda não sei']]],
        contatos: ['De onde deve vir a maior parte das visitas?', [['anuncio', 'De anúncios'], ['google', 'De buscas no Google'], ['indicacao', 'De indicações e redes sociais'], ['naosei', 'Ainda não sei']]],
        vender: ['O que você quer vender?', [['um', 'Um produto ou uma oferta'], ['poucos', 'Um catálogo pequeno'], ['muitos', 'Um catálogo grande ou em crescimento'], ['naosei', 'Ainda não sei']]],
        integrar: ['O que o site precisa conectar?', [['agenda', 'Agendamento de horários'], ['crm', 'Contatos com o CRM da equipe'], ['area', 'Uma área reservada para clientes'], ['varios', 'Mais de uma dessas coisas']]],
      },
      material: ['O que você já tem pronto?', [['tudo', 'Logo, textos e fotos'], ['parte', 'Uma parte disso'], ['nada', 'Quase nada ainda']]],
      when: ['Quando pretende colocar o projeto em prática?', [['agora', 'O quanto antes'], ['meses', 'Nos próximos meses'], ['pesquisa', 'Estou só pesquisando']]],
    },
    plan: { alt: 'Estrutura sugerida para a página', empty: 'A estrutura da sua página aparece aqui conforme você responde.', live: 'Estrutura sugerida até aqui', done: 'Estrutura sugerida para a página', review: 'Confira se o seu site atual já tem estas partes' },
    blocks: {
      abertura: 'Abertura com a promessa principal', vitrine: 'Vitrine com os destaques', servicos: 'Serviços', paginas: 'Uma página para cada serviço', trabalhos: 'Trabalhos realizados', sobre: 'Sobre a empresa', provas: 'Provas reais', faq: 'Dúvidas frequentes', contato: 'Contato e WhatsApp',
      oferta: 'A oferta e o que está incluído', objecoes: 'Objeções respondidas', catalogo: 'Catálogo', busca: 'Busca e filtros', produto: 'Página de produto', compra: 'Compra e pagamento', entrega: 'Entrega e trocas', agenda: 'Agendamento online', crm: 'Contatos enviados ao CRM', area: 'Área do cliente', integra: 'Integrações entre ferramentas',
    },
    title: 'Seu negócio pede {t}.',
    types: { institucional: 'um site completo', landing: 'uma página de vendas', ecommerce: 'uma loja virtual', custom: 'um projeto sob medida' }, titleOk: 'Seu site atual pode {t}.', okT: 'render mais',
    titleTalk: 'Comece por uma conversa, não por um projeto novo.',
    why: {
      'autoridade': 'Pelo que você respondeu, a prioridade é fazer o visitante entender quem é a sua empresa e por que confiar nela.',
      'naosei': 'Você ainda está definindo a prioridade. Um website institucional costuma ser a base: apresenta a empresa e permite acrescentar o resto depois.',
      'contatos-anuncio': 'Pelo que você respondeu, as visitas virão de anúncios. Uma página com uma só oferta e uma só ação evita que a pessoa se disperse depois do clique.',
      'contatos-google': 'Pelo que você respondeu, as visitas virão do Google. Uma página para cada serviço ajuda o buscador e o visitante a encontrarem o assunto certo.',
      'contatos-indicacao': 'Pelo que você respondeu, quem chega já ouviu falar de você. O site precisa confirmar essa confiança logo no início e facilitar o contato.',
      'contatos-naosei': 'Pelo que você respondeu, a prioridade é gerar contatos, e a origem das visitas ainda está em aberto. Uma base institucional atende às duas situações.',
      'vender-um': 'Pelo que você respondeu, há uma oferta principal. Uma página dedicada a ela, com a compra no mesmo lugar, é mais direta do que uma loja completa.',
      'vender': 'Pelo que você respondeu, o visitante precisa comparar produtos e comprar sem ajuda. Isso pede catálogo, página de produto e pagamento integrados.',
      'integrar-agenda': 'Pelo que você respondeu, o principal é marcar horários. Um website institucional com agendamento integrado resolve isso sem um sistema maior.',
      'integrar': 'Pelo que você respondeu, o site precisa trabalhar junto com a rotina da equipe. Isso pede um desenho próprio, feito por etapas.',
      'talk': 'Você já tem um site que funciona e ainda não definiu o que quer resolver. Antes de investir em algo novo, vale conferir se basta melhorar o que existe.',
    },
    today: {
      redes: 'Faz sentido. Hoje tudo depende das redes sociais, e o site passa a ser o endereço central para onde elas levam.',
      refazer: 'Faz sentido refazer. O conteúdo atual pode ser aproveitado no que ainda servir.',
      ok: 'Talvez não um site novo. Como o atual funciona, pode bastar melhorá-lo ou acrescentar uma página. Dá para avaliar antes da proposta.',
      nada: 'Faz sentido. Hoje falta um lugar seu na internet, e começar do zero permite definir primeiro o conteúdo.',
    },
    material: {
      tudo: 'Com logo, textos e fotos prontos, a definição do conteúdo fica mais simples.',
      parte: 'O que faltar de textos e fotos é combinado na proposta.',
      nada: 'Textos e fotos precisam entrar no escopo. Na proposta fica claro o que é produzido e o que você envia.',
    },
    notes: ['Um site serve para você agora?', 'Seus materiais'],
    caveat: 'É uma indicação a partir das suas respostas, não uma auditoria do seu negócio.',
    cta: 'Pedir minha prévia gratuita', talkCta: 'Continuar no WhatsApp',
    msg: { result: 'Indicação', talk: 'Conversar antes de definir o projeto', label: 'Diagnóstico' },
  },

  es: {
    link: 'Descubrir la estructura ideal',
    h2: '¿Un sitio web le sirve a tu negocio? Descúbrelo ahora.',
    lead: 'Cinco preguntas rápidas. Al final ves si tiene sentido, qué formato encaja y qué necesita la página, sin dar ningún dato de contacto.',
    step: 'Pregunta {n} de {t}', back: 'Volver', redo: 'Rehacer el diagnóstico',
    qs: {
      need: ['¿Qué quieres resolver primero?', [['autoridade', 'Transmitir más confianza'], ['contatos', 'Recibir más pedidos de presupuesto'], ['vender', 'Vender productos en línea'], ['integrar', 'Organizar la atención y los procesos'], ['naosei', 'Todavía no lo sé']]],
      today: ['¿Cómo se presenta hoy tu empresa en internet?', [['redes', 'Solo en redes sociales'], ['refazer', 'Tengo un sitio que hay que rehacer'], ['ok', 'Tengo un sitio que funciona bien'], ['nada', 'Todavía no me presento en internet']]],
      detail: {
        autoridade: ['¿Qué necesita encontrar el visitante?', [['um', 'Un servicio principal, bien explicado'], ['varios', 'Varios servicios o áreas'], ['trabalhos', 'Trabajos y proyectos ya realizados'], ['naosei', 'Todavía no lo sé']]],
        contatos: ['¿De dónde debería venir la mayoría de las visitas?', [['anuncio', 'De anuncios'], ['google', 'De búsquedas en Google'], ['indicacao', 'De recomendaciones y redes sociales'], ['naosei', 'Todavía no lo sé']]],
        vender: ['¿Qué quieres vender?', [['um', 'Un producto o una oferta'], ['poucos', 'Un catálogo pequeño'], ['muitos', 'Un catálogo grande o en crecimiento'], ['naosei', 'Todavía no lo sé']]],
        integrar: ['¿Qué necesita conectar el sitio?', [['agenda', 'Reserva de citas'], ['crm', 'Contactos con el CRM del equipo'], ['area', 'Un área reservada para clientes'], ['varios', 'Más de una de estas cosas']]],
      },
      material: ['¿Qué tienes ya preparado?', [['tudo', 'Logo, textos y fotos'], ['parte', 'Una parte de eso'], ['nada', 'Casi nada todavía']]],
      when: ['¿Cuándo piensas poner en marcha el proyecto?', [['agora', 'Lo antes posible'], ['meses', 'En los próximos meses'], ['pesquisa', 'Solo estoy investigando']]],
    },
    plan: { alt: 'Estructura sugerida para la página', empty: 'La estructura de tu página aparece aquí a medida que respondes.', live: 'Estructura sugerida hasta aquí', done: 'Estructura sugerida para la página', review: 'Revisa si tu sitio actual ya tiene estas partes' },
    blocks: {
      abertura: 'Apertura con la promesa principal', vitrine: 'Vitrina con los destacados', servicos: 'Servicios', paginas: 'Una página para cada servicio', trabalhos: 'Trabajos realizados', sobre: 'Sobre la empresa', provas: 'Pruebas reales', faq: 'Preguntas frecuentes', contato: 'Contacto y WhatsApp',
      oferta: 'La oferta y lo que incluye', objecoes: 'Objeciones respondidas', catalogo: 'Catálogo', busca: 'Búsqueda y filtros', produto: 'Página de producto', compra: 'Compra y pago', entrega: 'Envíos y cambios', agenda: 'Reserva de citas en línea', crm: 'Contactos enviados al CRM', area: 'Área de clientes', integra: 'Integraciones entre herramientas',
    },
    title: 'Tu negocio pide {t}.',
    types: { institucional: 'un sitio institucional', landing: 'una landing page', ecommerce: 'un e-commerce', custom: 'un proyecto a medida' }, titleOk: 'Tu sitio actual puede {t}.', okT: 'rendir más',
    titleTalk: 'Empieza por una conversación, no por un proyecto nuevo.',
    why: {
      'autoridade': 'Por lo que respondiste, la prioridad es que el visitante entienda quién es tu empresa y por qué confiar en ella.',
      'naosei': 'Todavía estás definiendo la prioridad. Un sitio institucional suele ser la base: presenta la empresa y permite sumar el resto después.',
      'contatos-anuncio': 'Por lo que respondiste, las visitas vendrán de anuncios. Una página con una sola oferta y una sola acción evita que la persona se disperse después del clic.',
      'contatos-google': 'Por lo que respondiste, las visitas vendrán de Google. Una página para cada servicio ayuda al buscador y al visitante a encontrar el tema correcto.',
      'contatos-indicacao': 'Por lo que respondiste, quien llega ya oyó hablar de ti. El sitio debe confirmar esa confianza desde el inicio y facilitar el contacto.',
      'contatos-naosei': 'Por lo que respondiste, la prioridad es generar contactos, y el origen de las visitas sigue abierto. Una base institucional sirve en ambos casos.',
      'vender-um': 'Por lo que respondiste, hay una oferta principal. Una página dedicada a ella, con la compra en el mismo lugar, es más directa que una tienda completa.',
      'vender': 'Por lo que respondiste, el visitante necesita comparar productos y comprar sin ayuda. Eso pide catálogo, página de producto y pago integrados.',
      'integrar-agenda': 'Por lo que respondiste, lo principal es reservar citas. Un sitio institucional con reservas integradas lo resuelve sin un sistema mayor.',
      'integrar': 'Por lo que respondiste, el sitio debe trabajar junto con la rutina del equipo. Eso pide un diseño propio, hecho por etapas.',
      'talk': 'Ya tienes un sitio que funciona y todavía no definiste qué quieres resolver. Antes de invertir en algo nuevo, conviene ver si basta con mejorar lo que existe.',
    },
    today: {
      redes: 'Tiene sentido. Hoy todo depende de las redes sociales, y el sitio pasa a ser la dirección central a la que llevan.',
      refazer: 'Tiene sentido rehacerlo. El contenido actual se puede aprovechar en lo que todavía sirva.',
      ok: 'Quizá no un sitio nuevo. Como el actual funciona, puede bastar con mejorarlo o sumar una página. Se puede evaluar antes de la propuesta.',
      nada: 'Tiene sentido. Hoy te falta un lugar propio en internet, y empezar de cero permite definir primero el contenido.',
    },
    material: {
      tudo: 'Con logo, textos y fotos listos, definir el contenido es más sencillo.',
      parte: 'Los textos y fotos que falten se acuerdan en la propuesta.',
      nada: 'Los textos y las fotos deben entrar en el alcance. En la propuesta queda claro qué se produce y qué envías tú.',
    },
    notes: ['¿Un sitio web te sirve ahora?', 'Tus materiales'],
    caveat: 'Es una indicación a partir de tus respuestas, no una auditoría de tu negocio.',
    cta: 'Pedir mi vista previa gratis', talkCta: 'Continuar por WhatsApp',
    msg: { result: 'Indicación', talk: 'Conversar antes de definir el proyecto', label: 'Diagnóstico' },
  },

  en: {
    link: 'Find the right structure',
    h2: 'Does your business need a website? Find out now.',
    lead: 'Five quick questions. At the end you see whether it makes sense, which format fits and what the page needs, with no contact details required.',
    step: 'Question {n} of {t}', back: 'Back', redo: 'Start over',
    qs: {
      need: ['What do you want to solve first?', [['autoridade', 'Earn more trust'], ['contatos', 'Get more quote requests'], ['vender', 'Sell products online'], ['integrar', 'Organize service and processes'], ['naosei', 'I’m not sure yet']]],
      today: ['How does your company show up online today?', [['redes', 'Only on social media'], ['refazer', 'I have a website that needs a rebuild'], ['ok', 'I have a website that works well'], ['nada', 'We’re not online yet']]],
      detail: {
        autoridade: ['What does a visitor need to find?', [['um', 'One main service, clearly explained'], ['varios', 'Several services or practice areas'], ['trabalhos', 'Work and projects already delivered'], ['naosei', 'I’m not sure yet']]],
        contatos: ['Where should most visits come from?', [['anuncio', 'Ads'], ['google', 'Google searches'], ['indicacao', 'Referrals and social media'], ['naosei', 'I’m not sure yet']]],
        vender: ['What do you want to sell?', [['um', 'One product or one offer'], ['poucos', 'A small catalog'], ['muitos', 'A large or growing catalog'], ['naosei', 'I’m not sure yet']]],
        integrar: ['What does the website need to connect to?', [['agenda', 'Appointment booking'], ['crm', 'Your team’s CRM'], ['area', 'A private client area'], ['varios', 'More than one of these']]],
      },
      material: ['What do you already have ready?', [['tudo', 'Logo, copy and photos'], ['parte', 'Some of it'], ['nada', 'Almost nothing yet']]],
      when: ['When do you plan to start?', [['agora', 'As soon as possible'], ['meses', 'In the next few months'], ['pesquisa', 'I’m just researching']]],
    },
    plan: { alt: 'Suggested page structure', empty: 'Your page structure appears here as you answer.', live: 'Suggested structure so far', done: 'Suggested page structure', review: 'Check whether your current website already has these parts' },
    blocks: {
      abertura: 'Opening with the main promise', vitrine: 'Storefront with highlights', servicos: 'Services', paginas: 'One page for each service', trabalhos: 'Completed work', sobre: 'About the company', provas: 'Real proof', faq: 'Frequently asked questions', contato: 'Contact and WhatsApp',
      oferta: 'The offer and what it includes', objecoes: 'Objections answered', catalogo: 'Catalog', busca: 'Search and filters', produto: 'Product page', compra: 'Checkout and payment', entrega: 'Shipping and returns', agenda: 'Online booking', crm: 'Contacts sent to the CRM', area: 'Client area', integra: 'Integrations between tools',
    },
    title: 'Your business calls for {t}.',
    types: { institucional: 'a corporate website', landing: 'a landing page', ecommerce: 'an online store', custom: 'a custom project' }, titleOk: 'Your current website could {t}.', okT: 'do more',
    titleTalk: 'Start with a conversation, not a new project.',
    why: {
      'autoridade': 'Based on your answers, the priority is helping visitors understand who you are and why they can trust you.',
      'naosei': 'You’re still settling on a priority. A corporate website is usually the foundation: it presents the company and lets you add the rest later.',
      'contatos-anuncio': 'Based on your answers, visits will come from ads. A page with one offer and one action keeps people focused after the click.',
      'contatos-google': 'Based on your answers, visits will come from Google. One page per service helps both the search engine and the visitor find the right topic.',
      'contatos-indicacao': 'Based on your answers, people arrive having already heard of you. The website should confirm that trust right away and make contact easy.',
      'contatos-naosei': 'Based on your answers, the priority is getting inquiries, and the traffic source is still open. A corporate website works either way.',
      'vender-um': 'Based on your answers, there is one main offer. A page dedicated to it, with checkout in the same place, is more direct than a full store.',
      'vender': 'Based on your answers, visitors need to compare products and buy without help. That calls for a catalog, product pages and built-in payment.',
      'integrar-agenda': 'Based on your answers, booking appointments matters most. A corporate website with built-in booking covers that without a larger system.',
      'integrar': 'Based on your answers, the website has to work alongside your team’s routine. That calls for a custom design, built in stages.',
      'talk': 'You already have a website that works and haven’t settled on what to solve. Before investing in something new, check whether improving it is enough.',
    },
    today: {
      redes: 'It makes sense. Today everything depends on social media, and a website becomes the central address it points to.',
      refazer: 'A rebuild makes sense. Your current content can be reused wherever it still works.',
      ok: 'Maybe not a new one. Since yours works, improving it or adding a page may be enough. We can look at that before any proposal.',
      nada: 'It makes sense. You don’t have a place of your own online yet, and starting from scratch lets you settle the content first.',
    },
    material: {
      tudo: 'With your logo, copy and photos ready, settling the content is simpler.',
      parte: 'Any missing copy and photos are agreed in the proposal.',
      nada: 'Copy and photos need to be part of the scope. The proposal makes clear what gets produced and what you send.',
    },
    notes: ['Do you need a website now?', 'Your materials'],
    caveat: 'This is a suggestion based on your answers, not an audit of your business.',
    cta: 'Get my free preview', talkCta: 'Continue on WhatsApp',
    msg: { result: 'Suggestion', talk: 'Talk before defining the project', label: 'Quiz' },
  },
};

/* Mensagem do WhatsApp: cada resposta vira uma frase, e o conjunto precisa soar como alguém escrevendo. */
export const SAY = {
  pt: {
    making: 'Montando a sua página', steps: ['Lendo as suas respostas', 'Organizando as seções', 'Preparando o resultado', 'Pronto'], has: 'O que a sua página teria', demo: 'Demonstração', cta: 'Prévia gratuita', start: 'Fazer o quiz agora', site: 'Ver o site da Nexo', edit: 'Suas respostas já vão escritas na mensagem.',
    hi: 'Olá, Nexo! Fiz o quiz no site de vocês.',
    need: { autoridade: 'Quero que minha empresa transmita mais confiança.', contatos: 'Quero receber mais pedidos de orçamento.', vender: 'Quero vender online.', integrar: 'Quero organizar meu atendimento e meus processos.', naosei: 'Ainda não sei bem por onde começar.' },
    detail: {
      autoridade: { um: 'Tenho um serviço principal que precisa ser bem explicado.', varios: 'Trabalho com vários serviços e preciso apresentar cada um.', trabalhos: 'Quero mostrar trabalhos que já fiz.', naosei: 'Preciso de ajuda para decidir o que mostrar no site.' },
      contatos: { anuncio: 'As visitas devem vir de anúncios.', google: 'Quero ser encontrado nas buscas do Google.', indicacao: 'A maioria chega por indicação e pelas redes sociais.', naosei: 'Ainda não sei de onde virão as visitas.' },
      vender: { um: 'Tenho um produto principal para oferecer.', poucos: 'Meu catálogo é pequeno.', muitos: 'Meu catálogo é grande ou está crescendo.', naosei: 'Ainda estou definindo o que vou vender.' },
      integrar: { agenda: 'Preciso de agendamento de horários no site.', crm: 'Preciso que os contatos cheguem ao CRM da equipe.', area: 'Preciso de uma área reservada para clientes.', varios: 'Preciso conectar mais de uma ferramenta.' },
    },
    today: { redes: 'Hoje apareço só nas redes sociais.', refazer: 'Já tenho um site, mas ele precisa ser refeito.', ok: 'Já tenho um site que funciona bem.', nada: 'Ainda não tenho presença na internet.' },
    material: { tudo: 'Logo, textos e fotos já estão prontos.', parte: 'Tenho uma parte do material pronta.', nada: 'Ainda não tenho quase nada do material pronto.' },
    when: { agora: 'Quero começar o quanto antes.', meses: 'Penso em começar nos próximos meses.', pesquisa: 'Por enquanto estou pesquisando.' },
    ask: { agora: 'O quiz indicou {t}. Podem preparar uma prévia gratuita para eu ver?', meses: 'O quiz indicou {t}. Podem me mostrar uma prévia gratuita?', pesquisa: 'O quiz indicou {t}. Podem me mostrar uma prévia gratuita e explicar como funciona?' },
    askTalk: 'O quiz sugeriu conversar antes de definir o projeto. Podem me dizer o que vale a pena melhorar?',
  },
  es: {
    making: 'Armando tu página', steps: ['Leyendo tus respuestas', 'Organizando las secciones', 'Preparando el resultado', 'Listo'], has: 'Lo que tendría tu página', demo: 'Demostración', cta: 'Vista previa gratis', start: 'Hacer el quiz ahora', site: 'Ver el sitio de Nexo', edit: 'Tus respuestas ya van escritas en el mensaje.',
    hi: '¡Hola, Nexo! Hice el quiz en su sitio.',
    need: { autoridade: 'Quiero que mi empresa transmita más confianza.', contatos: 'Quiero recibir más pedidos de presupuesto.', vender: 'Quiero vender en línea.', integrar: 'Quiero organizar mi atención y mis procesos.', naosei: 'Todavía no sé bien por dónde empezar.' },
    detail: {
      autoridade: { um: 'Tengo un servicio principal que hay que explicar bien.', varios: 'Trabajo con varios servicios y necesito presentar cada uno.', trabalhos: 'Quiero mostrar trabajos que ya hice.', naosei: 'Necesito ayuda para decidir qué mostrar en el sitio.' },
      contatos: { anuncio: 'Las visitas deberían venir de anuncios.', google: 'Quiero que me encuentren en las búsquedas de Google.', indicacao: 'La mayoría llega por recomendación y por las redes sociales.', naosei: 'Todavía no sé de dónde vendrán las visitas.' },
      vender: { um: 'Tengo un producto principal para ofrecer.', poucos: 'Mi catálogo es pequeño.', muitos: 'Mi catálogo es grande o está creciendo.', naosei: 'Todavía estoy definiendo qué voy a vender.' },
      integrar: { agenda: 'Necesito reserva de turnos en el sitio.', crm: 'Necesito que los contactos lleguen al CRM del equipo.', area: 'Necesito un área reservada para clientes.', varios: 'Necesito conectar más de una herramienta.' },
    },
    today: { redes: 'Hoy aparezco solo en redes sociales.', refazer: 'Ya tengo un sitio, pero hay que rehacerlo.', ok: 'Ya tengo un sitio que funciona bien.', nada: 'Todavía no tengo presencia en internet.' },
    material: { tudo: 'El logo, los textos y las fotos ya están listos.', parte: 'Tengo una parte del material lista.', nada: 'Todavía no tengo casi nada del material listo.' },
    when: { agora: 'Quiero empezar lo antes posible.', meses: 'Pienso empezar en los próximos meses.', pesquisa: 'Por ahora estoy investigando.' },
    ask: { agora: 'El quiz me indicó {t}. ¿Pueden preparar una vista previa gratis para que la vea?', meses: 'El quiz me indicó {t}. ¿Me pueden mostrar una vista previa gratis?', pesquisa: 'El quiz me indicó {t}. ¿Me pueden mostrar una vista previa gratis y explicar cómo funciona?' },
    askTalk: 'El quiz sugirió conversar antes de definir el proyecto. ¿Me pueden decir qué conviene mejorar?',
  },
  en: {
    making: 'Putting your page together', steps: ['Reading your answers', 'Arranging the sections', 'Preparing your result', 'Ready'], has: 'What your page would have', demo: 'Demo', cta: 'Free preview', start: 'Take the quiz now', site: 'See the Nexo website', edit: 'Your answers are already written in the message.',
    hi: 'Hi, Nexo! I took the quiz on your website.',
    need: { autoridade: 'I want my business to look more trustworthy.', contatos: 'I want to get more quote requests.', vender: 'I want to sell online.', integrar: 'I want to organize my customer service and processes.', naosei: 'I’m not sure where to start yet.' },
    detail: {
      autoridade: { um: 'I have one main service that needs a clear explanation.', varios: 'I offer several services and need to present each one.', trabalhos: 'I want to show work I’ve already done.', naosei: 'I need help deciding what to show on the website.' },
      contatos: { anuncio: 'Visits should come from ads.', google: 'I want people to find me on Google.', indicacao: 'Most people come from referrals and social media.', naosei: 'I’m not sure yet where visits will come from.' },
      vender: { um: 'I have one main product to offer.', poucos: 'My catalog is small.', muitos: 'My catalog is large or growing.', naosei: 'I’m still deciding what to sell.' },
      integrar: { agenda: 'I need appointment booking on the website.', crm: 'I need contacts to reach our team’s CRM.', area: 'I need a private client area.', varios: 'I need to connect more than one tool.' },
    },
    today: { redes: 'Right now I’m only on social media.', refazer: 'I already have a website, but it needs a rebuild.', ok: 'I already have a website that works well.', nada: 'I’m not online yet.' },
    material: { tudo: 'My logo, text and photos are ready.', parte: 'Some of my content is ready.', nada: 'I have almost no content ready yet.' },
    when: { agora: 'I’d like to start as soon as possible.', meses: 'I’m planning to start in the next few months.', pesquisa: 'I’m just researching for now.' },
    ask: { agora: 'The quiz suggested {t}. Could you put together a free preview for me?', meses: 'The quiz suggested {t}. Could you show me a free preview?', pesquisa: 'The quiz suggested {t}. Could you show me a free preview and explain how it works?' },
    askTalk: 'The quiz suggested talking before defining the project. Could you tell me what’s worth improving?',
  },
};
