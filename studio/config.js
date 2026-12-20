/* Configuração do site da Nexo Digital.
   Este arquivo é PÚBLICO: qualquer visitante consegue ler.
   Nunca coloque aqui senha, token de WhatsApp, chave secreta ou chave "service_role". */
window.NX_CONFIG = {
  /* Para onde vai o formulário de proposta.
     Vazio = não há servidor: o site abre o WhatsApp (e oferece e-mail) com o resumo pronto, e o visitante toca em enviar.
     Preenchido = envia um POST em JSON para este endereço (Formspree, n8n, Make ou servidor próprio).
     O serviço precisa aceitar envio vindo do navegador (CORS); faça um envio de teste antes de divulgar. */
  endpoint: '',

  whatsapp: '554588147585',
  email: 'nexodigitall.web@gmail.com',

  /* Medição. Só carrega com o código preenchido E depois que o visitante aceita.
     Use o GTM ou o GA4, não os dois (o GA4 pode ficar dentro do GTM). */
  gtm: '',        // GTM-XXXXXXX
  ga4: '',        // G-XXXXXXXXXX
  metaPixel: '1804924377252855',  // só números

  /* Faixas que contam como lead qualificado (evento qualified_lead). */
  qualifiedBudgets: ['1000-2500', '2500-5000', '5000-10000', '10000+'],

  /* Teste A/B: parte dos visitantes que vê a versão B (0 = desligado, 0.5 = metade).
     Os textos B ficam em _src/content.mjs (hero.h1b e hero.cta1b). */
  ab: { hero_headline: 0, cta_label: 0 },
};
