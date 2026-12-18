/* Portfólio do site da Nexo Digital.
   Para acrescentar um projeto: copie um bloco, troque os textos e coloque as imagens em studio/assets/img/
   com os nomes <id>-d.webp (1280 px de largura), <id>-d-sm.webp (640 px) e <id>-m.webp (480 px, tela de celular).
   Telas traduzidas são opcionais: <id>-d.es.webp, <id>-d-sm.es.webp, <id>-m.es.webp (e .en).
   Depois rode:  node studio/_src/build.mjs

   kind: 'estudo'  = estudo de design / projeto conceitual (demonstração da Nexo, sem cliente)
         'cliente' = projeto real, SÓ com autorização escrita do cliente para aparecer aqui
   cat:  uma das chaves de CATS (os filtros da galeria)
   url:  endereço para "Visualizar o projeto". Em estudos, {demo:'chave'} abre a demonstração navegável. */

export const CATS = {
  servicos: { pt: 'Serviços profissionais', es: 'Servicios profesionales', en: 'Professional services' },
  saude: { pt: 'Saúde', es: 'Salud', en: 'Health' },
  imoveis: { pt: 'Imóveis e arquitetura', es: 'Inmuebles y arquitectura', en: 'Real estate & architecture' },
  gastronomia: { pt: 'Gastronomia', es: 'Gastronomía', en: 'Hospitality' },
  marcas: { pt: 'Marcas e lojas', es: 'Marcas y tiendas', en: 'Brands & retail' },
  empresas: { pt: 'Empresas e indústria', es: 'Empresas e industria', en: 'Corporate & industry' },
};

export const PROJECTS = [
  {
    id: 'zenith', kind: 'estudo', cat: 'imoveis', url: { demo: 'zenith' }, name: 'Zenith',
    segment: { pt: 'Imobiliária', es: 'Inmobiliaria', en: 'Real estate' },
    type: { pt: 'Website institucional com catálogo', es: 'Sitio institucional con catálogo', en: 'Corporate website with listings' },
    strategy: {
      pt: 'Tipografia ampla e fotografia em primeiro plano para vender o imóvel antes da visita. Navegação por tipo de imóvel e uma única chamada: agendar uma conversa.',
      es: 'Tipografía amplia y fotografía en primer plano para vender el inmueble antes de la visita. Navegación por tipo de propiedad y una sola llamada: agendar una conversación.',
      en: 'Generous type and photography up front, so the property sells before the visit. Browsing by property type and a single call to action: book a conversation.',
    },
  },
  {
    id: 'advocacia', kind: 'estudo', cat: 'servicos', url: { demo: 'advocacia' }, name: 'Vieira & Lacerda',
    segment: { pt: 'Advocacia', es: 'Abogacía', en: 'Law firm' },
    type: { pt: 'Website institucional', es: 'Sitio institucional', en: 'Corporate website' },
    strategy: {
      pt: 'Ambiente sóbrio e tipografia clássica para transmitir confiança logo na abertura. Áreas de atuação objetivas e agendamento de conversa em destaque.',
      es: 'Ambiente sobrio y tipografía clásica para transmitir confianza desde la apertura. Áreas de práctica claras y agenda de conversación en primer plano.',
      en: 'A sober setting and classical type that establish trust from the first screen. Clear practice areas, with booking a conversation kept in view.',
    },
  },
  {
    id: 'clinica', kind: 'estudo', cat: 'saude', url: { demo: 'clinica' }, name: { pt: 'Clínica Vitta', es: 'Clínica Vitta', en: 'Vitta Clinic' },
    segment: { pt: 'Clínica médica', es: 'Clínica médica', en: 'Medical practice' },
    type: { pt: 'Website institucional com agendamento', es: 'Sitio institucional con agenda', en: 'Corporate website with booking' },
    strategy: {
      pt: 'Tom humano e claro: rosto, promessa de atendimento e botão de agendar na primeira tela. Especialidades organizadas para uma decisão rápida.',
      es: 'Tono humano y claro: rostro, promesa de atención y botón de agenda en la primera pantalla. Especialidades organizadas para decidir rápido.',
      en: 'A human, plain-spoken tone: a face, a promise of care and a booking button on the first screen. Specialties arranged for a quick decision.',
    },
  },
  {
    id: 'aurevon', kind: 'estudo', cat: 'marcas', url: { demo: 'aurevon' }, name: 'Aurevon',
    segment: { pt: 'Joalheria', es: 'Joyería', en: 'Jewelry' },
    type: { pt: 'Vitrine de coleção com lista de espera', es: 'Vitrina de colección con lista de espera', en: 'Collection showcase with waitlist' },
    strategy: {
      pt: 'Abertura cinematográfica que constrói desejo antes de mostrar o produto. O acesso é por lista: a exclusividade vira argumento de venda.',
      es: 'Apertura cinematográfica que construye deseo antes de mostrar el producto. El acceso es por lista: la exclusividad se vuelve argumento de venta.',
      en: 'A cinematic opening that builds desire before any product appears. Access is by list, so exclusivity does the selling.',
    },
  },
  {
    id: 'restaurante', kind: 'estudo', cat: 'gastronomia', url: { demo: 'restaurante' }, name: { pt: 'Casa Alma', es: 'Casa Alma', en: 'Alma House' },
    segment: { pt: 'Restaurante', es: 'Restaurante', en: 'Restaurant' },
    type: { pt: 'Website com reservas', es: 'Sitio con reservas', en: 'Website with reservations' },
    strategy: {
      pt: 'A atmosfera do salão em tela cheia e a reserva pelo WhatsApp a um toque. Cardápio acessível sem sair da página.',
      es: 'La atmósfera del salón a pantalla completa y la reserva por WhatsApp a un toque. Carta accesible sin salir de la página.',
      en: 'The dining room fills the screen and a WhatsApp reservation is one tap away. The menu opens without leaving the page.',
    },
  },
  {
    id: 'bespoke', kind: 'estudo', cat: 'imoveis', url: { demo: 'bespoke' }, name: 'Bespoke Studio',
    segment: { pt: 'Arquitetura', es: 'Arquitectura', en: 'Architecture' },
    type: { pt: 'Website institucional de estúdio', es: 'Sitio institucional de estudio', en: 'Studio website' },
    strategy: {
      pt: 'A galeria de projetos em perspectiva abre a página: o portfólio é o argumento. Texto mínimo e convite direto para agendar uma reunião.',
      es: 'La galería de proyectos en perspectiva abre la página: el portafolio es el argumento. Texto mínimo e invitación directa a agendar una reunión.',
      en: 'A gallery of projects in perspective opens the page: the work is the argument. Minimal copy and a direct invitation to book a meeting.',
    },
  },
  {
    id: 'vitalis', kind: 'estudo', cat: 'saude', url: { demo: 'vitalis' }, name: 'Vitalis',
    segment: { pt: 'Laboratório e diagnóstico', es: 'Laboratorio y diagnóstico', en: 'Lab & diagnostics' },
    type: { pt: 'Website institucional', es: 'Sitio institucional', en: 'Corporate website' },
    strategy: {
      pt: 'Imagem de laboratório em tela cheia e linguagem científica acessível. O visitante é convidado a conhecer a estrutura por dentro antes do contato.',
      es: 'Imagen de laboratorio a pantalla completa y lenguaje científico accesible. Se invita al visitante a conocer la estructura por dentro antes del contacto.',
      en: 'Full-screen lab imagery and science in plain language. Visitors are invited to see the facility from the inside before getting in touch.',
    },
  },
  {
    id: 'cargo', kind: 'estudo', cat: 'empresas', url: { demo: 'cargo' }, name: 'Cargo',
    segment: { pt: 'Logística e transporte', es: 'Logística y transporte', en: 'Logistics & freight' },
    type: { pt: 'Website corporativo', es: 'Sitio corporativo', en: 'Corporate website' },
    strategy: {
      pt: 'Mensagem direta em tipografia forte e mapa de atuação para dar escala à promessa. A chamada leva à equipe comercial.',
      es: 'Mensaje directo en tipografía fuerte y mapa de operación para dar escala a la promesa. La llamada lleva al equipo comercial.',
      en: 'A blunt message in heavy type and a coverage map that gives the promise scale. The call to action goes straight to the sales team.',
    },
  },
  {
    id: 'lumen', kind: 'estudo', cat: 'empresas', url: { demo: 'lumen' }, name: { pt: 'Lumen Solar', es: 'Lumen Solar', en: 'LumenRoof' },
    segment: { pt: 'Energia solar', es: 'Energía solar', en: 'Solar energy' },
    type: { pt: 'Landing page de captação', es: 'Landing page de captación', en: 'Lead-generation landing page' },
    strategy: {
      pt: 'Um seletor de manhã e noite explica como o sistema funciona em segundos. O passo seguinte é um só: pedir o orçamento.',
      es: 'Un selector de mañana y noche explica cómo funciona el sistema en segundos. El paso siguiente es uno solo: pedir el presupuesto.',
      en: 'A day-and-night switch explains how the system works in seconds. The next step is a single one: request a quote.',
    },
  },
];
