/* Nexo Digital: quiz de conversao. Todos os textos dos 3 idiomas.
   Regras: mesmas chaves nos 3 idiomas (q/test.mjs confere), sem numero de resultado,
   sem promessa, sem escassez. Faixas de investimento ficam em BUDGETS (por moeda). */
(function (g) {
  'use strict';

  // Numero oficial de vendas (WhatsApp 02).
  var WHATSAPP = '554588147585';

  // Limites das faixas por moeda: [a, b, c] => ate a / a-b / b-c / acima de c.
  var BUDGETS = {
    BRL: [500, 1000, 2500],
    USD: [250, 500, 1000],
    EUR: [250, 500, 1000]
  };

  var T = {
    pt: {
      meta: {
        locale: 'pt-BR',
        htmlLang: 'pt-BR',
        title: 'Nexo Digital: qual página faz sentido para sua empresa?',
        description: 'A Nexo Digital faz sites e landing pages para pequenas empresas. Responda 6 perguntas rápidas e receba uma recomendação inicial.'
      },
      ui: {
        langLabel: 'Idioma',
        progress: 'Progresso',
        brandTag: 'Sites e landing pages para pequenas empresas',
        introEyebrow: 'Nexo Digital',
        introTitle: 'Descubra qual página faz sentido para sua empresa',
        introText: 'A Nexo faz sites e landing pages para pequenas empresas. Responda 6 perguntas rápidas e veja uma recomendação inicial.',
        introTime: 'Leva cerca de 1 minuto. Sem cadastro.',
        introDemo: 'Exemplos demonstrativos, com negócios fictícios.',
        start: 'Começar',
        back: 'Voltar',
        step: 'Pergunta {n} de {t}',
        optional: 'opcional',
        selected: 'Resposta registrada',
        skip: 'Pular esta pergunta',
        resultEyebrow: 'Sua recomendação inicial',
        resultLead: 'Pelo que você respondeu:',
        sumGoal: 'Prioridade',
        sumDrop: 'Onde o interessado trava',
        sumNow: 'Como apresenta hoje',
        recLabel: 'Estrutura sugerida',
        disclaimer: 'Recomendação inicial baseada nas suas respostas, não é auditoria.',
        waButton: 'Falar no WhatsApp',
        waNote: 'Abre o WhatsApp com uma mensagem pronta. Você ainda precisa tocar em enviar.',
        waPrivacy: 'A mensagem leva só o resumo das suas respostas. Nada é enviado sem você.',
        restart: 'Refazer o quiz',
        noScript: 'Ative o JavaScript para responder o quiz ou fale direto no WhatsApp.'
      },
      rec: {
        landing: {
          name: 'Landing page',
          text: 'Uma página única, focada em levar o interessado direto para a conversa no WhatsApp.'
        },
        site: {
          name: 'Site profissional',
          text: 'Um site com seus serviços, fotos e contato organizados, para quem chega entender e confiar.'
        },
        optimize: {
          name: 'Otimização do que já existe',
          text: 'Você já tem uma base. Faz mais sentido ajustar o que existe do que começar do zero.'
        },
        summary: 'Sua prioridade parece ser {goal}. Vamos entender seu caso e ver qual estrutura faz sentido?'
      },
      wa: {
        hello: 'Olá, Nexo! Fiz o quiz.',
        goal: 'Prioridade',
        drop: 'Onde travam',
        now: 'Hoje',
        when: 'Momento',
        budget: 'Investimento',
        rec: 'Sugestão',
        ask: 'Podemos conversar?',
        noBudget: 'prefiro conversar'
      },
      budget: {
        title: 'Para indicar algo realista, qual faixa de investimento é confortável agora?',
        hint: 'Opcional. Serve só para a conversa começar no ponto certo.',
        upTo: 'Até {a}',
        between: '{a} a {b}',
        over: 'Acima de {a}',
        talk: 'Prefiro conversar',
        sep: '.',
        money: { BRL: 'R$ {n}', USD: 'US$ {n}', EUR: '€ {n}' }
      },
      q: {
        first: {
          title: 'Quando alguém encontra sua empresa, o que precisa entender logo de cara?',
          opts: {
            what: { label: 'O que a empresa faz', short: 'mostrar o que faz' },
            why: { label: 'Por que escolher vocês', short: 'mostrar por que escolher' },
            services: { label: 'Quais serviços ou produtos oferece', short: 'mostrar os serviços' },
            contact: { label: 'Como entrar em contato', short: 'facilitar o contato' }
          }
        },
        drop: {
          title: 'Em que parte os interessados mais desistem ou ficam com dúvida?',
          opts: {
            understand: { label: 'Antes de entender o serviço', short: 'antes de entender o serviço' },
            compare: { label: 'Na hora de comparar opções', short: 'ao comparar opções' },
            price: { label: 'Quando procuram preço ou detalhes', short: 'ao procurar preço e detalhes' },
            before_wa: { label: 'Antes de chamar no WhatsApp', short: 'antes de chamar no WhatsApp' },
            unsure: { label: 'Ainda não sei', short: 'ainda não sei' }
          }
        },
        time: {
          title: 'O que mais toma seu tempo ao atender novos interessados?',
          opts: {
            repeat: { label: 'Explicar sempre as mesmas coisas', short: 'repetir explicações' },
            questions: { label: 'Responder dúvidas sobre os serviços', short: 'responder dúvidas' },
            photos: { label: 'Mandar fotos, preços e detalhes', short: 'mandar fotos e preços' },
            organize: { label: 'Organizar os contatos', short: 'organizar contatos' },
            reach: { label: 'Fazer a pessoa realmente chamar', short: 'fazer a pessoa chamar' }
          }
        },
        now: {
          title: 'Como sua empresa apresenta os serviços hoje?',
          opts: {
            social: { label: 'Principalmente pelas redes sociais', short: 'redes sociais' },
            old_site: { label: 'Site simples ou desatualizado', short: 'site simples ou desatualizado' },
            good_site: { label: 'Página própria que já funciona bem', short: 'página própria que funciona' },
            referral: { label: 'Indicação e WhatsApp', short: 'indicação e WhatsApp' },
            mix: { label: 'Um pouco de cada canal', short: 'vários canais' }
          }
        },
        goal: {
          title: 'O que faria mais diferença para sua empresa agora?',
          opts: {
            leads: { label: 'Receber mais contatos qualificados', short: 'receber mais contatos qualificados' },
            present: { label: 'Apresentar melhor os serviços', short: 'apresentar melhor os serviços' },
            trust: { label: 'Passar mais confiança', short: 'passar mais confiança' },
            fewer_q: { label: 'Reduzir dúvidas repetidas', short: 'reduzir dúvidas repetidas' },
            process: { label: 'Organizar o atendimento', short: 'organizar o atendimento' }
          }
        },
        when: {
          title: 'Quando faria sentido colocar isso em prática?',
          opts: {
            asap: { label: 'O quanto antes', short: 'o quanto antes' },
            weeks: { label: 'Nas próximas semanas', short: 'próximas semanas' },
            research: { label: 'Estou pesquisando opções', short: 'pesquisando' },
            undecided: { label: 'Ainda não defini', short: 'não definido' }
          }
        }
      }
    },

    es: {
      meta: {
        locale: 'es-419',
        htmlLang: 'es',
        title: 'Nexo Digital: ¿qué página le conviene a tu negocio?',
        description: 'Nexo Digital hace sitios web y landing pages para pequeños negocios. Responde 6 preguntas rápidas y recibe una recomendación inicial.'
      },
      ui: {
        langLabel: 'Idioma',
        progress: 'Progreso',
        brandTag: 'Sitios web y landing pages para pequeños negocios',
        introEyebrow: 'Nexo Digital',
        introTitle: 'Descubre qué página le conviene a tu negocio',
        introText: 'Nexo hace sitios web y landing pages para pequeños negocios. Responde 6 preguntas rápidas y mira una recomendación inicial.',
        introTime: 'Toma cerca de 1 minuto. Sin registro.',
        introDemo: 'Ejemplos demostrativos, con negocios ficticios.',
        start: 'Empezar',
        back: 'Volver',
        step: 'Pregunta {n} de {t}',
        optional: 'opcional',
        selected: 'Respuesta registrada',
        skip: 'Saltar esta pregunta',
        resultEyebrow: 'Tu recomendación inicial',
        resultLead: 'Según lo que respondiste:',
        sumGoal: 'Prioridad',
        sumDrop: 'Dónde se frena el interesado',
        sumNow: 'Cómo te presentas hoy',
        recLabel: 'Estructura sugerida',
        disclaimer: 'Recomendación inicial basada en tus respuestas, no es una auditoría.',
        waButton: 'Hablar por WhatsApp',
        waNote: 'Abre WhatsApp con un mensaje listo. Todavía tienes que tocar enviar.',
        waPrivacy: 'El mensaje lleva solo el resumen de tus respuestas. Nada se envía sin ti.',
        restart: 'Hacer el quiz de nuevo',
        noScript: 'Activa JavaScript para responder el quiz o escríbenos directo por WhatsApp.'
      },
      rec: {
        landing: {
          name: 'Landing page',
          text: 'Una sola página, enfocada en llevar al interesado directo a la conversación por WhatsApp.'
        },
        site: {
          name: 'Sitio web profesional',
          text: 'Un sitio con tus servicios, fotos y contacto ordenados, para que quien llega entienda y confíe.'
        },
        optimize: {
          name: 'Mejorar lo que ya tienes',
          text: 'Ya tienes una base. Tiene más sentido ajustar lo que existe que empezar de cero.'
        },
        summary: 'Tu prioridad parece ser {goal}. ¿Vemos tu caso y qué estructura tiene sentido?'
      },
      wa: {
        hello: '¡Hola, Nexo! Hice el quiz.',
        goal: 'Prioridad',
        drop: 'Dónde se frenan',
        now: 'Hoy',
        when: 'Momento',
        budget: 'Inversión',
        rec: 'Sugerencia',
        ask: '¿Podemos conversar?',
        noBudget: 'prefiero conversar'
      },
      budget: {
        title: 'Para sugerir algo realista, ¿qué rango de inversión te resulta cómodo ahora?',
        hint: 'Opcional. Solo sirve para empezar la conversación en el punto correcto.',
        upTo: 'Hasta {a}',
        between: '{a} a {b}',
        over: 'Más de {a}',
        talk: 'Prefiero conversar',
        sep: '.',
        money: { BRL: 'R$ {n}', USD: 'US$ {n}', EUR: '{n} €' }
      },
      q: {
        first: {
          title: 'Cuando alguien encuentra tu negocio, ¿qué debe entender de inmediato?',
          opts: {
            what: { label: 'Qué hace el negocio', short: 'mostrar qué hace' },
            why: { label: 'Por qué elegirlos', short: 'mostrar por qué elegirlos' },
            services: { label: 'Qué servicios o productos ofrece', short: 'mostrar los servicios' },
            contact: { label: 'Cómo ponerse en contacto', short: 'facilitar el contacto' }
          }
        },
        drop: {
          title: '¿En qué momento los interesados más se rinden o se quedan con dudas?',
          opts: {
            understand: { label: 'Antes de entender el servicio', short: 'antes de entender el servicio' },
            compare: { label: 'Al comparar opciones', short: 'al comparar opciones' },
            price: { label: 'Cuando buscan precio o detalles', short: 'al buscar precio y detalles' },
            before_wa: { label: 'Antes de escribir por WhatsApp', short: 'antes de escribir por WhatsApp' },
            unsure: { label: 'Todavía no lo sé', short: 'todavía no lo sé' }
          }
        },
        time: {
          title: '¿Qué te quita más tiempo al atender a nuevos interesados?',
          opts: {
            repeat: { label: 'Explicar siempre lo mismo', short: 'repetir explicaciones' },
            questions: { label: 'Responder dudas sobre los servicios', short: 'responder dudas' },
            photos: { label: 'Enviar fotos, precios y detalles', short: 'enviar fotos y precios' },
            organize: { label: 'Ordenar los contactos', short: 'ordenar contactos' },
            reach: { label: 'Lograr que la persona escriba', short: 'lograr que escriban' }
          }
        },
        now: {
          title: '¿Cómo presenta tu negocio sus servicios hoy?',
          opts: {
            social: { label: 'Sobre todo en redes sociales', short: 'redes sociales' },
            old_site: { label: 'Sitio simple o desactualizado', short: 'sitio simple o desactualizado' },
            good_site: { label: 'Página propia que ya funciona bien', short: 'página propia que funciona' },
            referral: { label: 'Recomendaciones y WhatsApp', short: 'recomendaciones y WhatsApp' },
            mix: { label: 'Un poco de cada canal', short: 'varios canales' }
          }
        },
        goal: {
          title: '¿Qué haría más diferencia para tu negocio ahora?',
          opts: {
            leads: { label: 'Recibir más contactos calificados', short: 'recibir más contactos calificados' },
            present: { label: 'Presentar mejor los servicios', short: 'presentar mejor los servicios' },
            trust: { label: 'Transmitir más confianza', short: 'transmitir más confianza' },
            fewer_q: { label: 'Reducir dudas repetidas', short: 'reducir dudas repetidas' },
            process: { label: 'Ordenar la atención', short: 'ordenar la atención' }
          }
        },
        when: {
          title: '¿Cuándo tendría sentido ponerlo en práctica?',
          opts: {
            asap: { label: 'Lo antes posible', short: 'lo antes posible' },
            weeks: { label: 'En las próximas semanas', short: 'próximas semanas' },
            research: { label: 'Estoy comparando opciones', short: 'comparando opciones' },
            undecided: { label: 'Todavía no lo definí', short: 'sin definir' }
          }
        }
      }
    },

    en: {
      meta: {
        locale: 'en-US',
        htmlLang: 'en',
        title: 'Nexo Digital: which page fits your business?',
        description: 'Nexo Digital builds websites and landing pages for small businesses. Answer 6 quick questions and get an initial recommendation.'
      },
      ui: {
        langLabel: 'Language',
        progress: 'Progress',
        brandTag: 'Websites and landing pages for small businesses',
        introEyebrow: 'Nexo Digital',
        introTitle: 'Find out which page fits your business',
        introText: 'Nexo builds websites and landing pages for small businesses. Answer 6 quick questions and see an initial recommendation.',
        introTime: 'Takes about 1 minute. No sign-up.',
        introDemo: 'Demo examples with fictional businesses.',
        start: 'Start',
        back: 'Back',
        step: 'Question {n} of {t}',
        optional: 'optional',
        selected: 'Answer saved',
        skip: 'Skip this question',
        resultEyebrow: 'Your initial recommendation',
        resultLead: 'Based on your answers:',
        sumGoal: 'Priority',
        sumDrop: 'Where people get stuck',
        sumNow: 'How you show up today',
        recLabel: 'Suggested setup',
        disclaimer: 'Initial recommendation based on your answers, not an audit.',
        waButton: 'Chat on WhatsApp',
        waNote: 'Opens WhatsApp with a ready message. You still need to tap send.',
        waPrivacy: 'The message only carries a summary of your answers. Nothing is sent without you.',
        restart: 'Take the quiz again',
        noScript: 'Turn on JavaScript to take the quiz, or message us on WhatsApp.'
      },
      rec: {
        landing: {
          name: 'Landing page',
          text: 'A single page focused on taking visitors straight into a WhatsApp conversation.'
        },
        site: {
          name: 'Professional website',
          text: 'A site with your services, photos and contact laid out clearly, so visitors understand and trust you.'
        },
        optimize: {
          name: 'Improve what you already have',
          text: 'You already have a base. Tuning what exists makes more sense than starting over.'
        },
        summary: 'Your priority seems to be to {goal}. Shall we look at your case and see which setup makes sense?'
      },
      wa: {
        hello: 'Hi Nexo! I took the quiz.',
        goal: 'Priority',
        drop: 'Where people get stuck',
        now: 'Today',
        when: 'Timing',
        budget: 'Budget',
        rec: 'Suggestion',
        ask: 'Can we talk?',
        noBudget: 'rather discuss'
      },
      budget: {
        title: 'To suggest something realistic, which budget range feels comfortable right now?',
        hint: 'Optional. It just helps the conversation start in the right place.',
        upTo: 'Up to {a}',
        between: '{a} to {b}',
        over: 'Over {a}',
        talk: "I'd rather talk it through",
        sep: ',',
        money: { BRL: 'R$ {n}', USD: '${n}', EUR: '€{n}' }
      },
      q: {
        first: {
          title: 'When someone finds your business, what should they get right away?',
          opts: {
            what: { label: 'What the business does', short: 'show what you do' },
            why: { label: 'Why choose you', short: 'show why choose you' },
            services: { label: 'Which services or products you offer', short: 'show your services' },
            contact: { label: 'How to get in touch', short: 'make contact easy' }
          }
        },
        drop: {
          title: 'Where do interested people most often give up or get stuck?',
          opts: {
            understand: { label: 'Before they understand the service', short: 'before understanding the service' },
            compare: { label: 'When comparing options', short: 'when comparing options' },
            price: { label: 'When looking for prices or details', short: 'when looking for prices and details' },
            before_wa: { label: 'Right before messaging on WhatsApp', short: 'before messaging on WhatsApp' },
            unsure: { label: "I'm not sure yet", short: 'not sure yet' }
          }
        },
        time: {
          title: 'What takes most of your time when handling new inquiries?',
          opts: {
            repeat: { label: 'Explaining the same things again', short: 'repeating explanations' },
            questions: { label: 'Answering questions about services', short: 'answering questions' },
            photos: { label: 'Sending photos, prices and details', short: 'sending photos and prices' },
            organize: { label: 'Keeping contacts organized', short: 'organizing contacts' },
            reach: { label: 'Getting people to actually reach out', short: 'getting people to reach out' }
          }
        },
        now: {
          title: 'How does your business present its services today?',
          opts: {
            social: { label: 'Mostly on social media', short: 'social media' },
            old_site: { label: 'A simple or outdated website', short: 'simple or outdated website' },
            good_site: { label: 'Its own page that already works well', short: 'own page that works' },
            referral: { label: 'Referrals and WhatsApp', short: 'referrals and WhatsApp' },
            mix: { label: 'A bit of every channel', short: 'several channels' }
          }
        },
        goal: {
          title: 'What would make the biggest difference for your business now?',
          opts: {
            leads: { label: 'Getting more qualified inquiries', short: 'get more qualified inquiries' },
            present: { label: 'Presenting the services better', short: 'present your services better' },
            trust: { label: 'Building more trust', short: 'build more trust' },
            fewer_q: { label: 'Fewer repeated questions', short: 'cut repeated questions' },
            process: { label: 'Organizing how you handle inquiries', short: 'organize how you handle inquiries' }
          }
        },
        when: {
          title: 'When would it make sense to put this in place?',
          opts: {
            asap: { label: 'As soon as possible', short: 'as soon as possible' },
            weeks: { label: 'In the next few weeks', short: 'next few weeks' },
            research: { label: "I'm comparing options", short: 'comparing options' },
            undecided: { label: "I haven't decided yet", short: 'not decided' }
          }
        }
      }
    }
  };

  // Ordem das perguntas e ilustracao de cada opcao (ids em quiz.js).
  var QUESTIONS = [
    { id: 'first', opts: ['what', 'why', 'services', 'contact'] },
    { id: 'drop', opts: ['understand', 'compare', 'price', 'before_wa', 'unsure'] },
    { id: 'time', opts: ['repeat', 'questions', 'photos', 'organize', 'reach'] },
    { id: 'now', opts: ['social', 'old_site', 'good_site', 'referral', 'mix'] },
    { id: 'goal', opts: ['leads', 'present', 'trust', 'fewer_q', 'process'] },
    { id: 'when', opts: ['asap', 'weeks', 'research', 'undecided'] }
  ];

  g.NEXO_QUIZ_I18N = { T: T, BUDGETS: BUDGETS, QUESTIONS: QUESTIONS, WHATSAPP: WHATSAPP, LANGS: ['pt', 'es', 'en'] };
})(typeof window !== 'undefined' ? window : globalThis);
