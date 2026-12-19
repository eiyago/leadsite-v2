'use strict';
/* LeadSite V2 — motor de sites premium.
   LSite.page(d, opts) devolve um documento HTML completo (usado na prévia e no "efetivar").
   Cada negócio recebe uma combinação própria (layout, paleta, fontes, textos) derivada do nome. */
var LSite = (function () {
  var U = function (id, w) { return 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=' + (w || 1600) + '&q=72'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var pick = function (r, a) { return a[Math.floor(r() * a.length)]; };
  function shuffle(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rgb(hex) { hex = hex.replace('#', ''); if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(hex, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(hex) { var c = rgb(hex).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  var rgba = function (hex, a) { var c = rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; };

  /* ramos em espanhol (16/12): só entra quando a lista em português não reconhece o ramo */
  var RX_ES = [['unhas', /uñas|manicura|pedicura/i], ['salao', /sal[oó]n|peluquer|estilista|belleza|cabello/i], ['oficina', /taller|mec[aá]nic|neum[aá]tic|llanta|gomer[ií]a|lavado|automotr|repuestos/i], ['academia', /gimnasio|entrena|nataci[oó]n|baile|danza/i], ['pet', /mascota|perr|canin/i], ['odonto', /sonrisa/i], ['restaurante', /cocina|asador|parrilla|marisc|taquer|arepa|empanada|comedor|cevich/i], ['cafe', /pasteler|panader|helad|postre|reposter|churr/i], ['imobiliaria', /inmobil|bienes ra[ií]ces|inmueble|constructora/i], ['escritorio', /abogad|jur[ií]dic|contador|contab|asesor|segur|agencia/i], ['obras', /carpinter|electricista|fontaner|plomer|pintor|reforma|construcci|jardiner|cerrajer|limpieza/i], ['tatuagem', /tatuaj/i], ['loja', /tienda|comercio|almac[eé]n|boutique|florister/i]];
  function nicheOf(cat) {
    var ORD = ENN('generico') && typeof LS_NICHE_ORDER_EN !== 'undefined' ? LS_NICHE_ORDER_EN : LS_NICHE_ORDER;
    for (var i = 0; i < ORD.length; i++) { var k = ORD[i]; if (k !== 'generico' && (ENN(k) || LS_NICHES[k]).re.test(cat || '')) return k; }
    for (var j = 0; j < RX_ES.length; j++) if (RX_ES[j][1].test(cat || '')) return RX_ES[j][0];
    return 'generico';
  }

  var ICON = {
    wa: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.2.6 4.4 1.7 6.3L3 29l7.3-1.9c1.8 1 3.8 1.5 5.8 1.5 7 0 12.7-5.6 12.7-12.6S23 3 16 3zm0 23.1c-1.9 0-3.7-.5-5.3-1.4l-.4-.2-4.3 1.1 1.2-4.2-.3-.4a10.4 10.4 0 0 1-1.6-5.5C5.3 9.8 10.1 5.1 16 5.1s10.7 4.7 10.7 10.5S21.9 26.1 16 26.1zm5.8-7.8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1c-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.6-1.8-1.7-2.1s0-.5.1-.6l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.1-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.6 5.8 5c.8.4 1.4.6 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5s.3-1.3.2-1.5-.3-.2-.6-.3z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M7 17 17 7M8 7h9v9"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 7v5l3 2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg>',
    sms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/><path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M8 11h.01M12 11h.01M16 11h.01"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>',
  };
  /* ícones de marca por nicho (traço, 24x24) */
  var MARK = {
    barbearia: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
    salao: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    estetica: '<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19 14 10"/>',
    hamburgueria: '<path d="M4 11c0-4 3.6-6 8-6s8 2 8 6z"/><path d="M3 14.5h18"/><path d="M4 17.5h16c0 1.7-1.3 2.5-3 2.5H7c-1.7 0-3-.8-3-2.5z"/>',
    pizzaria: '<path d="M12 21 3.5 6.5a15 15 0 0 1 17 0z"/><path d="M5.6 9.6a12 12 0 0 1 12.8 0"/><circle cx="11" cy="12.5" r="1"/><circle cx="13.6" cy="15.6" r="1"/>',
    cafe: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3v3M12 3v3"/>',
    restaurante: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
    academia: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    pet: '<circle cx="7" cy="9" r="1.8"/><circle cx="11" cy="5.5" r="1.8"/><circle cx="16" cy="6.5" r="1.8"/><circle cx="18.5" cy="11" r="1.8"/><path d="M12 11c-3 0-6 4.5-6 7a2.5 2.5 0 0 0 3.5 2.2c1.6-.6 3.4-.6 5 0A2.5 2.5 0 0 0 18 18c0-2.5-3-7-6-7z"/>',
    odonto: '<path d="M12 5.5C10 4 6.5 3.5 5 6c-1.5 2.6.2 6 1 8.5.7 2.3 1 6.5 2.5 6.5S10 16 12 16s2 5 3.5 5 1.8-4.2 2.5-6.5c.8-2.5 2.5-5.9 1-8.5-1.5-2.5-5-2-7-.5z"/>',
    clinica: '<path d="M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11 8.8 11s8.8-5.6 8.8-11z"/><path d="M3.5 12h4l2-3 3 6 2-3h6"/>',
    oficina: '<path d="M15 4a5 5 0 0 0-4.7 6.7L3.6 17.4a2 2 0 0 0 3 3l6.7-6.7A5 5 0 0 0 20 9l-3 1-2-2 1-3z"/>',
    escritorio: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
    imobiliaria: '<path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-6h4v6"/>',
    obras: '<path d="M13 7 3.5 16.5a2.1 2.1 0 0 0 3 3L16 10"/><path d="M12 6l3-3 6 6-3 3z"/>',
    generico: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  };
  var markSvg = function (nk, cls) { return '<svg class="' + (cls || 'mk') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (MARK[nk] || MARK.generico) + '</svg>'; };

  /* selo circular com o nome girando — logo gerado para quem não tem */
  var sealN = 0;
  function seal(P, d, cls) {
    var id = 'sp' + (++sealN), txt = (d.n + ' · ' + (P.ci || d.c || '') + ' · ').toUpperCase();
    var fs = Math.max(10, Math.min(17, 430 / (txt.length * .62)));
    var center = d.lg
      ? '<clipPath id="c' + id + '"><circle cx="100" cy="100" r="52"/></clipPath><circle cx="100" cy="100" r="54" fill="#fff"/><image href="' + esc(d.lg) + '" ' + (d.lgf === 'meet' ? 'x="62" y="62" width="76" height="76" preserveAspectRatio="xMidYMid meet"' : 'x="48" y="48" width="104" height="104" preserveAspectRatio="xMidYMid slice"') + ' clip-path="url(#c' + id + ')"/>'
      : '<circle cx="100" cy="100" r="54" fill="var(--ac)"/><g transform="translate(76 76) scale(2)" fill="none" stroke="var(--on)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + (MARK[P.nk] || MARK.generico) + '</g>';
    return '<svg class="seal ' + (cls || '') + '" viewBox="0 0 200 200" role="img" aria-label="' + esc(d.n) + '"><defs><path id="' + id + '" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs>' +
      '<g class="seal-rot"><text font-size="' + fs.toFixed(1) + '" fill="currentColor" style="font-family:var(--fb);font-weight:600;letter-spacing:.12em"><textPath href="#' + id + '" textLength="486" lengthAdjust="spacing">' + esc(txt) + '</textPath></text></g>' +
      '<circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" stroke-opacity=".25"/>' + center + '</svg>';
  }

  function favicon(P, d) {
    if (d.lg) return '<link rel="icon" href="' + esc(d.lg) + '"><link rel="apple-touch-icon" href="' + esc(d.lg) + '">';
    var on = lum(P.pal.ac) > .45 ? '#111111' : '#ffffff';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="' + P.pal.ac + '"/><g transform="translate(14 14) scale(1.5)" fill="none" stroke="' + on + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (MARK[P.nk] || MARK.generico) + '</g></svg>';
    return '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,' + encodeURIComponent(svg) + '">';
  }

  var stars = function (n) { var s = ''; for (var i = 0; i < 5; i++) s += '<i class="' + (i < Math.round(n || 5) ? 'on' : '') + '" style="--k:' + i + '">' + ICON.star + '</i>'; return '<span class="stars">' + s + '</span>'; };

  /* ---------- fatos reais: tudo que o site afirma sai daqui (Google, Instagram ou o próprio dono) ---------- */
  function cleanName(n) { /* tira as palavras-chave que o Google cola no nome; "Barbearia | R10 - ..." vira "R10", não "Barbearia" */
    var p = String(n || '').split(/\s+[|–—-]\s+|:\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
    return (p.length > 1 && /^(barbearia|sal[aã]o( de beleza)?|cl[ií]nica|restaurante|academia|pet ?shop|est[uú]dio|studio|loja|oficina)$/i.test(p[0]) ? p[1] : p[0]) || String(n || '');
  }
  var hex = function (c) { return '#' + c.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * t; })); };
  var contr = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  /* clareia a cor da marca só o necessário para ser lida sobre o fundo escuro */
  function legivel(ac, bg) { for (var i = 0; i < 12 && contr(ac, bg) < 4.6; i++) ac = mix(ac, '#ffffff', .1); return ac; }

  var virg = function (n) { return Number(n).toFixed(1).replace('.', ','); };
  function bairroDe(a) {
    var m = String(a || '').match(/ - ([^,]+), [^,]+ - [A-Z]{2}\b/); if (!m) return '';
    var b = m[1].split(' - ').pop().trim();
    b = b.replace(/ (D[aeo]s?|E) /g, function (x) { return x.toLowerCase(); });
    return b.length > 2 && b.length < 34 && !/^(sala|loja|lj|bloco|andar|casa|apto|box|piso|t[eé]rreo|\d)/i.test(b) ? b : '';
  }
  var noBairro = function (b) { return !b ? '' : /^centro$/i.test(b) ? 'no Centro' : 'no bairro ' + b; };
  var SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  /* idioma da prévia: d.li = 'es' | 'en' (robôs internacionais); sem li = português. Só os textos fixos mudam: os dados do cliente ficam como vêm do Google. */
  var LG = 'pt';
  /* textos de nicho em inglês (js/niches-en.js): só quando a prévia é en e o arquivo foi carregado */
  var ENN = function (k) { return LG === 'en' && typeof LS_NICHES_EN !== 'undefined' ? LS_NICHES_EN[k] || null : null; };
  var lgDe = function (d) { return d && (d.li === 'es' || d.li === 'en') ? d.li : 'pt'; };
  var DIAS_LG = { pt: SEMANA, es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
  var DIAS_RE = [/^domingo|^sunday/, /^segunda|^lunes|^monday/, /^ter[cç]a|^martes|^tuesday/, /^quarta|^mi[eé]rcoles|^wednesday/, /^quinta|^jueves|^thursday/, /^sexta|^viernes|^friday/, /^s[aá]bado|^saturday/];
  /* frases fixas da prévia: a chave é o texto em português */
  var TR = {
    es: {
      'Serviços': 'Servicios', 'Procedimentos': 'Procedimientos', 'Cardápio': 'Menú', 'Modalidades': 'Actividades', 'Tratamentos': 'Tratamientos', 'Especialidades': 'Especialidades', 'Áreas de atuação': 'Áreas de práctica', 'O que fazemos': 'Lo que hacemos', 'Nossos produtos': 'Nuestros productos', 'O que oferecemos': 'Lo que ofrecemos',
      'Agendar no WhatsApp': 'Reservar por WhatsApp', 'Pedir no WhatsApp': 'Pedir por WhatsApp', 'Conhecer a academia': 'Conocer el gimnasio', 'Agendar avaliação': 'Reservar una evaluación', 'Agendar consulta': 'Pedir cita', 'Pedir orçamento': 'Pedir presupuesto', 'Falar com um especialista': 'Hablar con un especialista', 'Falar com um corretor': 'Hablar con un agente', 'Pedir orçamento no WhatsApp': 'Pedir presupuesto por WhatsApp', 'Comprar no WhatsApp': 'Comprar por WhatsApp', 'Chamar no WhatsApp': 'Escribir por WhatsApp',
      'Ver': 'Ver', ', em avaliação no Google': ', en una reseña de Google', ' avaliações no Google': ' reseñas en Google', 'no Google': 'en Google', 'Monte o seu pedido': 'Arma tu pedido', 'Toque no que você quer': 'Toca lo que quieres', 'A mensagem já sai pronta no WhatsApp.': 'El mensaje sale listo en WhatsApp.', 'Toque no cardápio para anotar aqui.': 'Toca el menú para anotarlo aquí.',
      'O que os clientes citam': 'Lo que mencionan los clientes', 'O prato que os clientes citam': 'El plato que mencionan los clientes', ', no Google': ', en Google', 'Marcas que você encontra aqui': 'Marcas que encuentras aquí', 'Toque na marca e pergunte o que tem na loja.': 'Toca una marca y pregunta qué hay en la tienda.', 'Olá! Vim pelo site. O que vocês têm da marca ': '¡Hola! Vengo de la web. ¿Qué tienen de la marca ', 'Ver todas as {n} marcas': 'Ver las {n} marcas', 'Ver menos': 'Ver menos',
      'Mandar a minha foto': 'Enviar mi foto', 'Mandar mensagem': 'Enviar mensaje', 'Trabalhos': 'Trabajos', 'Por dentro': 'Por dentro', 'Na mesa': 'En la mesa', 'Onde você treina': 'Dónde entrenas', 'Nosso trabalho': 'Nuestro trabajo', 'No dia a dia': 'Día a día', ', foto ': ', foto ', ', em ': ', en ', ' em ': ' en ',
      'Quem atende': 'Nuestro equipo', 'Quem vai te atender': 'Quién te atiende', 'Nas palavras dos clientes': 'En palabras de los clientes', 'Avaliações de clientes': 'Reseñas de clientes', 'Avaliação no Google': 'Reseña en Google', 'Ler no Google': 'Leer en Google', 'Fale direto com a gente.': 'Habla directamente con nosotros.',
      'Fechado': 'Cerrado', '24 horas': '24 horas', ' às ': ' a ', 'Que horas você treina?': '¿A qué hora entrenas?', 'Quando e onde': 'Cuándo y dónde', 'Onde fica': 'Dónde estamos', 'Traçar rota': 'Cómo llegar', 'Mapa de ': 'Mapa de ', 'Site por ': 'Sitio por ',
      'Oi! Vi a prévia do site da {n} e quero colocar no ar.': '¡Hola! Vi la vista previa del sitio de {n} y quiero publicarlo.', 'Prévia por': 'Vista previa por', 'Quero no ar': 'Quiero publicarlo', 'Prévia por Nexo Digital': 'Vista previa por Nexo Digital', 'Ligar': 'Llamar',
      'O que servimos': 'Lo que servimos', 'Marcas': 'Marcas', 'Fotos': 'Fotos', 'Equipe': 'Equipo', 'Avaliações': 'Reseñas', 'Horários e local': 'Horario y ubicación', 'Pular para o conteúdo': 'Saltar al contenido', 'Principal': 'Principal', 'Abrir o menu': 'Abrir el menú', 'Fechar o menu': 'Cerrar el menú', 'Fechar foto': 'Cerrar foto',
      ' Nota {r} em {u} avaliações no Google.': ' Nota {r} en {u} reseñas de Google.', '{u} avaliações. Nota {r}.': '{u} reseñas. Nota {r}.', '{u} pessoas avaliaram. Deu {r}.': '{u} personas opinaron. Nota {r}.',
      'Aberto 24 horas, todos os dias.': 'Abierto 24 horas, todos los días.', 'Abre ': 'Abre ', 'todos os dias': 'todos los días', 'só {d}': 'solo el {d}', 'de {a} a {b}': 'de {a} a {b}', '{n} dias por semana': '{n} días por semana', ', até ': ', hasta las ',
      'Aberto 24 horas': 'Abierto 24 horas', 'Aberto agora, até ': 'Abierto ahora, hasta las ', 'hoje': 'hoy', 'amanhã': 'mañana', 'Enviar': 'Enviar', 'item': 'ítem', 'itens': 'ítems', 'msg': '¡Hola! Vengo de la web y me interesa: ',
    },
    en: {
      'Serviços': 'Services', 'Procedimentos': 'Treatments', 'Cardápio': 'Menu', 'Modalidades': 'Classes', 'Tratamentos': 'Treatments', 'Especialidades': 'Specialties', 'Áreas de atuação': 'Practice areas', 'O que fazemos': 'What we do', 'Nossos produtos': 'Our products', 'O que oferecemos': 'What we offer',
      'Agendar no WhatsApp': 'Book on WhatsApp', 'Pedir no WhatsApp': 'Order on WhatsApp', 'Conhecer a academia': 'Visit the gym', 'Agendar avaliação': 'Book an assessment', 'Agendar consulta': 'Book an appointment', 'Pedir orçamento': 'Get a quote', 'Falar com um especialista': 'Talk to a specialist', 'Falar com um corretor': 'Talk to an agent', 'Pedir orçamento no WhatsApp': 'Get a quote on WhatsApp', 'Comprar no WhatsApp': 'Buy on WhatsApp', 'Chamar no WhatsApp': 'Message on WhatsApp',
      'Ver': 'See', ', em avaliação no Google': ', in a Google review', ' avaliações no Google': ' Google reviews', 'no Google': 'on Google', 'Monte o seu pedido': 'Build your order', 'Toque no que você quer': 'Tap what you want', 'A mensagem já sai pronta no WhatsApp.': 'Your WhatsApp message is written for you.', 'Toque no cardápio para anotar aqui.': 'Tap the menu to add items here.',
      'O que os clientes citam': 'What customers mention', 'O prato que os clientes citam': 'The dish customers mention', ', no Google': ', on Google', 'Marcas que você encontra aqui': 'Brands you will find here', 'Toque na marca e pergunte o que tem na loja.': 'Tap a brand to ask what is in store.', 'Olá! Vim pelo site. O que vocês têm da marca ': 'Hi! I came from your website. What do you have from ', 'Ver todas as {n} marcas': 'See all {n} brands', 'Ver menos': 'See less',
      'Mandar a minha foto': 'Send my photo', 'Mandar mensagem': 'Send a message', 'Trabalhos': 'Our work', 'Por dentro': 'Inside', 'Na mesa': 'On the table', 'Onde você treina': 'Where you train', 'Nosso trabalho': 'Our work', 'No dia a dia': 'Day to day', ', foto ': ', photo ', ', em ': ', in ', ' em ': ' in ',
      'Quem atende': 'Our team', 'Quem vai te atender': 'Who will see you', 'Nas palavras dos clientes': 'In our customers’ words', 'Avaliações de clientes': 'Customer reviews', 'Avaliação no Google': 'Google review', 'Ler no Google': 'Read on Google', 'Fale direto com a gente.': 'Talk to us directly.',
      'Fechado': 'Closed', '24 horas': '24 hours', ' às ': ' – ', 'Que horas você treina?': 'When do you train?', 'Quando e onde': 'When and where', 'Onde fica': 'Where to find us', 'Traçar rota': 'Get directions', 'Mapa de ': 'Map of ', 'Site por ': 'Site by ',
      'Oi! Vi a prévia do site da {n} e quero colocar no ar.': 'Hi! I saw the website preview for {n} and want to put it live.', 'Prévia por': 'Preview by', 'Quero no ar': 'Make it live', 'Prévia por Nexo Digital': 'Preview by Nexo Digital', 'Ligar': 'Call',
      'O que servimos': 'What we serve', 'Marcas': 'Brands', 'Fotos': 'Photos', 'Equipe': 'Team', 'Avaliações': 'Reviews', 'Horários e local': 'Hours & location', 'Pular para o conteúdo': 'Skip to content', 'Principal': 'Main', 'Abrir o menu': 'Open menu', 'Fechar o menu': 'Close menu', 'Fechar foto': 'Close photo',
      ' Nota {r} em {u} avaliações no Google.': ' Rated {r} from {u} Google reviews.', '{u} avaliações. Nota {r}.': '{u} reviews. Rated {r}.', '{u} pessoas avaliaram. Deu {r}.': '{u} people reviewed us. Rated {r}.',
      'Aberto 24 horas, todos os dias.': 'Open 24 hours, every day.', 'Abre ': 'Open ', 'todos os dias': 'every day', 'só {d}': 'only on {d}', 'de {a} a {b}': '{a} to {b}', '{n} dias por semana': '{n} days a week', ', até ': ', until ',
      'Aberto 24 horas': 'Open 24 hours', 'Aberto agora, até ': 'Open now, until ', 'hoje': 'today', 'amanhã': 'tomorrow', 'Enviar': 'Send', 'item': 'item', 'itens': 'items', 'msg': 'Hi! I came from your website and I’m interested in: ',
    },
  };
  /* textos do script que roda dentro do site (vão no data-tx do body) */
  var TX_RUN = function () { return { lg: LG, ma: t('Abrir o menu'), mf: t('Fechar o menu'), menos: t('Ver menos'), env: t('Enviar'), it1: t('item'), itn: t('itens'), msg: t('msg'), vz: t('Toque no cardápio para anotar aqui.'), a24: t('Aberto 24 horas'), ag: t('Aberto agora, até '), ab: t('Abre '), hj: t('hoje'), am: t('amanhã'), as: ({ pt: ' às ', es: ' a las ', en: ' at ' })[LG], dias: DIAS_LG[LG] }; };
  var t = function (s, v) { var o = (LG !== 'pt' && TR[LG][s]) || (s === 'msg' ? '' : s); if (v) Object.keys(v).forEach(function (k) { o = o.split('{' + k + '}').join(v[k]); }); return o; };
  /* mensagem pronta do botão principal, por tipo de ação do nicho */
  var WA_LG = {
    es: { Agendar: '¡Hola! Vengo de la web y quiero reservar una cita.', Pedir: '¡Hola! Vengo de la web y quiero hacer un pedido.', 'Orçamento': '¡Hola! Vengo de la web y quiero pedir un presupuesto.', Comprar: '¡Hola! Vengo de la web y quiero saber de un producto.', Contato: '¡Hola! Vengo de la web y quería más información.' },
    en: { Agendar: 'Hi! I came from your website and would like to book an appointment.', Pedir: 'Hi! I came from your website and would like to place an order.', 'Orçamento': 'Hi! I came from your website and would like a quote.', Comprar: 'Hi! I came from your website and have a question about a product.', Contato: 'Hi! I came from your website and would like more information.' },
  };
  /* títulos de reserva (sem slogan do dono, frase de cliente ou nota): genéricos, sem prometer nada */
  var HEADS_LG = {
    es: { beleza: ['Tu estilo, en buenas manos', 'Cuidado y detalle en cada visita'], saude: ['Atención cercana y profesional', 'Tu salud, con cuidado'], comida: ['Hecho con ganas, servido con cariño', 'Un sabor que vale la visita'], fitness: ['Entrena con quien sabe', 'Tu mejor versión empieza aquí'], servico: ['Trabajo bien hecho, trato directo', 'Calidad en la que puedes confiar'] },
    en: { beleza: ['Your style, in good hands', 'Care and detail on every visit'], saude: ['Friendly, professional care', 'Your health, in careful hands'], comida: ['Made with care, served with heart', 'Flavor worth the trip'], fitness: ['Train with people who know', 'Your best shape starts here'], servico: ['Work done right, straight talk', 'Quality you can count on'] },
  };
  var CONV_LG = {
    es: ['Cuéntanos qué necesitas.', 'Un mensaje corto ya resuelve el primer paso.', '¡Hola! Vengo de la web y quería información.', 0],
    en: ['Tell us what you need.', 'A short message is all it takes to get started.', 'Hi! I came from your website and have a question.', 0],
  };
  /* horários do Google → [[abre, fecha], ...] em minutos para cada dia (0 = domingo). Aceita pt, es e en (9:00 AM – 5:00 PM). */
  function agendaDe(h) {
    var out = [null, null, null, null, null, null, null], n = 0;
    (h || []).forEach(function (l) {
      l = String(l).toLowerCase().trim(); var k = -1; DIAS_RE.forEach(function (re, i) { if (re.test(l)) k = i; }); if (k < 0) return; n++;
      var t = l.slice(l.indexOf(':') + 1).replace(/ | /g, ' ').replace(/([ap])\.\s?m\./g, '$1m'), iv = [], m;
      if (/24 horas|24 hours/.test(t)) iv.push([0, 1440]);
      var re = /(\d{1,2})(?::(\d{2}))?\s*([ap]m)?\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*([ap]m)?/g;
      while ((m = re.exec(t))) {
        if (!m[3] && !m[6] && (m[2] == null || m[5] == null)) continue; // sem minutos e sem am/pm: não é horário
        var ap2 = m[6], ap1 = m[3] || (ap2 === 'pm' && +m[1] <= +m[4] && +m[1] !== 12 ? 'pm' : ap2);
        var h24 = function (hh, ap) { hh = +hh; if (ap === 'pm' && hh < 12) hh += 12; if (ap === 'am' && hh === 12) hh = 0; return hh; };
        var a = h24(m[1], ap1) * 60 + +(m[2] || 0), b = h24(m[4], ap2) * 60 + +(m[5] || 0); if (b <= a) b += 1440; iv.push([a, b]);
      }
      out[k] = iv;
    });
    return n ? out : null;
  }
  var hora = function (m) {
    m = m % 1440; var h = Math.floor(m / 60), x = m % 60, mm = ('0' + x).slice(-2);
    if (LG === 'en') return (h % 12 || 12) + (x ? ':' + mm : '') + (h < 12 ? 'am' : 'pm');
    if (LG === 'es') return h + ':' + mm;
    return h + 'h' + (x ? mm : '');
  };
  function fraseHorario(ag) {
    if (!ag) return '';
    var S = DIAS_LG[LG], ord = [1, 2, 3, 4, 5, 6, 0], ab = ord.filter(function (i) { return ag[i] && ag[i].length; }); if (!ab.length) return '';
    var p = ab.map(function (i) { return ord.indexOf(i); }), seg = p[p.length - 1] - p[0] === p.length - 1;
    var fim = ab.map(function (i) { return ag[i][ag[i].length - 1][1]; }), igual = fim.every(function (f) { return f === fim[0]; });
    if (ab.length === 7 && ab.every(function (i) { return ag[i][0][1] - ag[i][0][0] >= 1440; })) return t('Aberto 24 horas, todos os dias.');
    return t('Abre ') + (ab.length === 7 ? t('todos os dias') : ab.length === 1 ? t('só {d}', { d: S[ab[0]] }) : seg ? t('de {a} a {b}', { a: S[ab[0]], b: S[ab[ab.length - 1]] }) : t('{n} dias por semana', { n: ab.length })) + (igual ? t(', até ') + hora(fim[0]) : '') + '.';
  }
  /* frases inteiras das avaliações, da mais específica para a mais genérica (texto do cliente, sem reescrever) */
  function falas(rv) {
    var out = [];
    (rv || []).forEach(function (v) {
      if (!v || !v.t || (v.r && v.r < 4)) return;
      var ps = String(v.t).replace(/\b(Sra?|Dra?|Prof)\. /g, '$1\u00a0').match(/[^.!?…\n]+[.!?…]*/g) || [];
      ps.forEach(function (s) {
        if (/…$/.test(s)) return; // cortada na coleta: não usa pela metade
        s = s.replace(/[\u2190-\u2BFF\uFE0F\u200D]|[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '');
        if (s.length < 18 || s.length > 110 || !/^[A-ZÀ-Ú]/.test(s)) return;
        var p = 0;
        if (/\b(pel[oa]s?|com [oa]s?|d[oa]|[oa] sr\.?|[oa])\s+[A-ZÀ-Ú][a-zà-ú]{2,}/.test(s)) p += 2;
        if (/cort|barb|cabel|unha|esmalt|pele|sobrancelh|c[ií]lio|tatu|hamb[uú]rg|pizza|caf[eé]|comida|lanche|prato|treino|aula|carro|motor|banho|tosa|dente/i.test(s)) p += 2;
        if (/\banos?\b|melhor|igual|feliz|em casa|fam[ií]lia|filh|impec[aá]vel|exatamente|autoestima|sempre/i.test(s)) p += 2;
        if (s.length >= 26 && s.length <= 64) p += 2;
        if (/recomendo|^muito (bom|top)|^excelente|^[óo]tim|^top\b|^super\b/i.test(s)) p -= 3;
        if (/\b(não|nao|mas|por[eé]m|infelizmente|demor\w*|caro|ruim|p[eé]ssim\w*|hoje)\b/i.test(s)) p -= 5;
        out.push({ t: s, a: v.a || 'Cliente', p: p });
      });
    });
    return out.sort(function (a, b) { return b.p - a.p; });
  }
  /* o que os clientes mais elogiam: conta em quantas avaliações cada assunto aparece */
  var TEMAS = [['atendimento', /atend|atencios|educad|acolh|simp[aá]tic/i], ['ambiente', /ambiente|aconcheg|lugar|espa[cç]o\b|local\b/i], ['profissionais', /profissiona/i], ['preço', /pre[cç]o|custo/i], ['crianças', /crian[cç]a|filh[oa]/i], ['resultado', /resultado|impec[aá]vel|perfeit/i], ['comida', /comida|sabor|delici|gostos/i]];
  function temasDe(rv) {
    var L = (rv || []).filter(function (v) { return v && v.t; });
    return TEMAS.map(function (t) { return { t: t[0], n: L.filter(function (v) { return t[1].test(v.t); }).length, re: t[1] }; }).filter(function (x) { return x.n > 1; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 3);
  }
  /* pratos citados pelos clientes (só para quem vende comida) */
  var PRATOS = [['Hambúrguer', /hamb[uú]rgu?er|burg[ue]/i], ['Batata', /batata/i], ['Pizza', /pizza/i], ['Costela', /costela/i], ['Picanha', /picanha/i], ['Feijoada', /feijoada/i], ['Parmegiana', /parmegiana/i], ['Churrasco', /churrasc/i], ['Peixe', /\bpeixe|til[aá]pia|salm[aã]o/i], ['Camarão', /camar[aã]o/i], ['Lasanha', /lasanha/i], ['Massas', /\bmassas?\b|macarr/i], ['Sushi', /sushi|temaki/i], ['Shawarma', /sha?war?ma/i], ['Esfiha', /esfi[hr]+a/i], ['Pastel', /past[eé](l|is)/i], ['Coxinha', /coxinha/i], ['Pão de queijo', /p[aã]o de queijo/i], ['Açaí', /a[cç]a[ií]/i], ['Café', /\bcaf[eé]s?\b|cappuc/i], ['Bolo', /\bbolos?\b/i], ['Sobremesa', /sobremesa|brownie|torta/i], ['Milkshake', /milk ?shake/i], ['Lanche', /\blanches?\b|sandu[ií]che/i], ['Chope', /\bchopp?e?\b/i]];
  function pratosDe(rv) {
    var out = [];
    PRATOS.forEach(function (p) {
      var ach = (rv || []).filter(function (v) { return v && (!v.r || v.r >= 4) && p[1].test(v.t || ''); }); if (!ach.length) return;
      var v = ach[0], s = (String(v.t).match(/[^.!?…\n]+[.!?…]*/g) || []).filter(function (x) { return p[1].test(x); })[0] || '';
      if (/\b(não|nao|mas|por[eé]m|fri[oa]|demor\w*|ruim|caro)\b/i.test(s)) return;
      out.push({ n: p[0], q: ach.length, t: s.trim(), a: v.a || 'Cliente' });
    });
    return out.sort(function (a, b) { return b.q - a.q; }).slice(0, 4);
  }

  /* direções visuais: cada uma é um conjunto coerente (tipografia, forma, acabamento) */
  var DIRS = {
    urbano: { label: 'Urbano bold', fonts: [0, 1, 7], rad: [0, 4], btn: 'sq' },
    editorial: { label: 'Editorial', fonts: [2, 6, 4], rad: [0, 2], btn: 'sq' },
    clean: { label: 'Clean moderno', fonts: [3, 5], rad: [14, 20], btn: 'pill' },
    acolhedor: { label: 'Acolhedor artesanal', fonts: [4, 2, 7], rad: [18, 26], btn: 'pill' },
    noturno: { label: 'Noturno neon', fonts: [13, 1, 7], rad: [6, 12], btn: 'sq', pal: function (p, r, N) { return { bg: pick(r, ['#06070b', '#0a0710', '#050a0c']), fg: '#eef0f7', ac: vivo(N) }; } },
    luxo: { label: 'Luxo', fonts: [9, 10, 6], rad: [0, 0], btn: 'sq', pal: function (p, r) { return { bg: '#0e0d0b', fg: '#f3ecdf', ac: pick(r, ['#c9a45a', '#d3a99a', '#b7c0c9', '#9dbb9f']) }; } },
    retro: { label: 'Retrô carimbado', fonts: [11, 4], rad: [12, 18], btn: 'pill', pal: function (p, r, N) { return { bg: pick(r, ['#1c120b', '#17110d', '#1a140c']), fg: '#f6ecdc', ac: vivo(N, true) }; } },
    brutal: { label: 'Brutalista', fonts: [8, 0], rad: [0, 0], btn: 'sq', pal: function (p, r, N) { return { bg: '#0b0b0b', fg: '#f1efe9', ac: vivo(N) }; } },
    suico: { label: 'Suíço minimalista', fonts: [12, 5], rad: [0, 2], btn: 'sq', pal: function (p, r, N) { return { bg: pick(r, ['#101010', '#0f1113', '#12110f']), fg: '#f4f4f1', ac: vivo(N, true) }; } },
    /* marca própria: preto, cinza e a cor da marca em blocos cheios, sem clarear (cliente com manual de marca) */
    marca: { label: 'Marca própria', fonts: [14], rad: [4], btn: 'sq', hero: 'base', pal: function () { return { bg: '#040404', fg: '#f4f4f3', ac: '#1226aa' }; } },
  };
  /* a cor mais viva da paleta do nicho (para direções que pedem destaque forte) */
  function vivo(N, escura) {
    var best = N.pal[0].ac, bs = -1;
    N.pal.forEach(function (p) { var c = rgb(p.ac), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), s = mx ? (mx - mn) / mx : 0; if (escura && lum(p.ac) > .5) s -= .5; if (s > bs) { bs = s; best = p.ac; } });
    return best;
  }
  var NICHE_DIRS = {
    barbearia: ['urbano', 'editorial', 'noturno', 'brutal', 'luxo', 'retro'], unhas: ['luxo', 'acolhedor', 'retro', 'clean', 'suico'], salao: ['editorial', 'acolhedor', 'luxo', 'suico', 'retro'],
    estetica: ['editorial', 'clean', 'acolhedor', 'luxo', 'suico'], hamburgueria: ['urbano', 'acolhedor', 'noturno', 'brutal', 'retro'],
    pizzaria: ['urbano', 'acolhedor', 'editorial', 'retro', 'noturno'], cafe: ['acolhedor', 'editorial', 'retro', 'suico'],
    restaurante: ['editorial', 'acolhedor', 'urbano', 'luxo', 'retro'], academia: ['urbano', 'clean', 'noturno', 'brutal'],
    pet: ['acolhedor', 'clean', 'retro'], odonto: ['clean', 'editorial', 'suico', 'luxo'], clinica: ['clean', 'acolhedor', 'suico', 'luxo'],
    oficina: ['urbano', 'clean', 'brutal', 'noturno'], escritorio: ['editorial', 'clean', 'suico', 'luxo'],
    imobiliaria: ['editorial', 'clean', 'luxo', 'suico'], obras: ['urbano', 'clean', 'brutal', 'suico'], generico: ['clean', 'editorial', 'acolhedor', 'suico', 'retro'], tatuagem: ['noturno', 'urbano', 'brutal', 'editorial'], loja: ['luxo', 'noturno', 'urbano'],
  };

  /* cada segmento tem a sua ordem; seção sem dado real simplesmente não existe */
  var SEG = { barbearia: 'beleza', salao: 'beleza', unhas: 'beleza', estetica: 'saude', clinica: 'saude', odonto: 'saude',
    restaurante: 'comida', pizzaria: 'comida', hamburgueria: 'comida', cafe: 'comida', imobiliaria: 'servico', academia: 'fitness',
    oficina: 'servico', obras: 'servico', escritorio: 'servico', pet: 'servico', generico: 'servico', tatuagem: 'beleza', loja: 'servico' };
  var ORDEM = {
    beleza: ['hero', 'services', 'marcas', 'gallery', 'conversa', 'reviews', 'team', 'about', 'perks', 'fim', 'contact'],
    saude: ['hero', 'team', 'services', 'marcas', 'conversa', 'about', 'reviews', 'gallery', 'perks', 'fim', 'contact'],
    comida: ['hero', 'pratos', 'services', 'marcas', 'gallery', 'reviews', 'about', 'team', 'perks', 'fim', 'contact'],
    fitness: ['hero', 'contact', 'services', 'marcas', 'gallery', 'conversa', 'team', 'reviews', 'about', 'perks', 'fim'],
    servico: ['hero', 'marcas', 'conversa', 'services', 'gallery', 'perks', 'team', 'reviews', 'about', 'fim', 'contact'],
  };
  var GAL_T = { beleza: 'Trabalhos', saude: 'Por dentro', comida: 'Na mesa', fitness: 'Onde você treina', servico: 'Nosso trabalho' };
  /* seção-assinatura "conversa": mostra o que o cliente pode mandar. Só a mensagem do visitante, nunca uma resposta inventada. */
  var CONV = {
    barbearia: ['Viu um corte que gostou? Mande a foto.', 'Uma foto explica melhor que qualquer nome de corte.', 'Quero um corte assim. Que horário tem?', 1],
    salao: ['Salvou um cabelo no Instagram? Mande pra gente.', 'Com a referência na mão fica mais fácil combinar o resultado.', 'Quero algo parecido com essa foto. Dá no meu cabelo?', 1],
    unhas: ['Salvou uma unha que amou? Mande a foto.', 'Cor, formato e desenho: a foto já diz tudo.', 'Quero fazer essa. Que dia tem horário?', 1],
    tatuagem: ['Tem uma ideia? Mande a referência.', 'Diga o tamanho e a parte do corpo para pedir o orçamento.', 'Quero algo nesse estilo, no antebraço. Quanto fica?', 1],
    estetica: ['Ficou com dúvida antes de marcar? Pergunte.', 'Conte o que te incomoda e tire as dúvidas pelo WhatsApp.', 'Oi! Queria entender qual procedimento é indicado pra mim.', 0],
    clinica: ['Convênio, preparo, horário: pergunte antes de vir.', 'Mande o nome do seu convênio e confirme o atendimento.', 'Oi! Vocês atendem pelo meu convênio?', 0],
    odonto: ['Convênio, preço, horário: pergunte antes de vir.', 'Mande o nome do seu convênio e confirme o atendimento.', 'Oi! Vocês atendem pelo meu convênio?', 0],
    oficina: ['Mande a foto do problema.', 'Foto ou vídeo do barulho, da luz no painel ou do amassado, com modelo e ano.', 'Apareceu isso no meu carro. Podem dar uma olhada?', 1],
    obras: ['Mande a foto do local.', 'Com a foto e as medidas fica mais fácil falar de orçamento.', 'Quero reformar esse espaço. Como funciona o orçamento?', 1],
    pet: ['Conte quem vem: nome, raça e porte.', 'Com a foto do seu pet o atendimento já começa na conversa.', 'Esse é o meu cachorro. Que horário tem pra banho?', 1],
    imobiliaria: ['Diga o bairro e quanto quer pagar.', 'Mande o que não pode faltar no imóvel.', 'Procuro 2 quartos com garagem. O que vocês têm?', 0],
    escritorio: ['Conte o seu caso em uma mensagem.', 'Explique em poucas linhas o que você precisa.', 'Oi! Preciso de ajuda com um documento.', 0],
    academia: ['Quer conhecer antes? Pergunte.', 'Planos, modalidades e horários de aula direto na conversa.', 'Oi! Quero conhecer a academia. Como faço?', 0],
    loja: ['Procurando algo? Mande a foto.', 'Pergunte se tem, quanto custa e se dá para buscar hoje.', 'Vocês têm esse? Quanto fica?', 1],
    generico: ['Conte o que você precisa.', 'Uma mensagem curta já resolve o primeiro passo.', 'Oi! Vim pelo site e queria uma informação.', 0],
  };
  var TIPO_LD = { barbearia: 'BarberShop', salao: 'HairSalon', unhas: 'NailSalon', estetica: 'BeautySalon', hamburgueria: 'Restaurant', pizzaria: 'Restaurant', restaurante: 'Restaurant', cafe: 'CafeOrCoffeeShop', academia: 'ExerciseGym', pet: 'PetStore', odonto: 'Dentist', clinica: 'MedicalBusiness', oficina: 'AutoRepair', escritorio: 'ProfessionalService', imobiliaria: 'RealEstateAgent', obras: 'HomeAndConstructionBusiness', tatuagem: 'TattooParlor', loja: 'Store' };

  function plan(d) {
    LG = lgDe(d);
    var nk = d.k || nicheOf(d.c); if (!LS_NICHES[nk]) nk = nicheOf(d.c) || 'generico'; if (!LS_NICHES[nk]) nk = 'generico'; var N = LS_NICHES[nk];
    var r = rng(hash(String(d.sn || d.n || '').split(/\s+[|–—-]\s+/)[0].trim() + '|' + (d.v || 0)));
    var ci = String(d.ci || '').split(',')[0].trim();
    var fill = function (s) { return String(s).replace(/\{n\}/g, d.n || '').replace(/\{ci\}/g, ci || 'sua cidade'); };
    var dk = DIRS[d.dir] ? d.dir : pick(r, NICHE_DIRS[nk] || ['clean']); var D = DIRS[dk];
    var pal = Object.assign({}, N.pal[(d.p != null ? d.p : Math.floor(r() * N.pal.length)) % N.pal.length]);
    if (D.pal && d.p == null) pal = D.pal(pal, r, N);
    /* regra do usuário (29/11): nada de site branco */
    if (lum(pal.bg) > .5) pal = { bg: pick(r, ['#0b0b0f', '#0d0f14', '#100e0c']), fg: '#f2f0ea', ac: pal.ac };
    if (/^#[0-9a-f]{6}$/i.test(d.ac || '')) pal.ac = d.ac;
    /* o fundo puxa para a cor da marca: cada negócio fica com o seu ambiente, não um preto igual para todos */
    pal.bg = mix(pal.bg, pal.ac, .07); pal.bg2 = mix(pal.bg, pal.ac, .09);
    pal.mk = pal.ac; pal.ac = legivel(pal.ac, pal.bg2);
    if (dk === 'marca') { pal.bg = '#040404'; pal.bg2 = '#0d0e13'; pal.ac = '#d9d8d6'; }
    var okFonts = D.fonts.filter(function (f) { return N.fonts.indexOf(f) >= 0; });
    var font = LS_FONTS[d.f != null ? d.f : pick(r, okFonts.length ? okFonts : D.fonts)] || LS_FONTS[0];
    var stock = shuffle(r, N.img).map(function (id) { return U(id); });
    var own = (d.ph || []).filter(Boolean);
    if (d.ft && d.ft.length === (d.ph || []).length) {
      var PESO = { ambiente: 5, trabalho: 4, fachada: 3, produto: 2, pessoa: 1, texto: -9 };
      var marc = (d.ph || []).map(function (u, i) { return { u: u, t: d.ft[i] || 'trabalho', i: i }; }).filter(function (x) { return x.u; });
      var capa = marc.slice().sort(function (a, b) { return (PESO[b.t] || 0) - (PESO[a.t] || 0) || a.i - b.i; })[0];
      own = [capa].concat(marc.filter(function (x) { return x !== capa && x.t !== 'texto'; }), marc.filter(function (x) { return x !== capa && x.t === 'texto'; })).map(function (x) { return x.u; });
    }
    var seg = SEG[nk] || 'servico', svcReal = !!(d.sv && d.sv.length);
    var bairro = LG === 'pt' ? bairroDe(d.a) : '', onde = noBairro(bairro), ag = agendaDe(d.h), fl = LG === 'pt' ? falas(d.rv) : [], nota = d.r ? (LG === 'en' ? String(d.r) : virg(d.r)) : '';

    /* título: o do dono; senão a melhor frase de um cliente; senão os números do Google; só então o do segmento */
    var head, autor = '', cit = fl.filter(function (x) { return x.p >= 4 && x.t.length <= 64; })[0];
    if (d.hl) head = fill(d.hl);
    else if (cit) { head = cit.t; autor = cit.a; }
    else if (d.r >= 4.3 && d.u >= 15) head = LG !== 'pt' ? pick(r, [t('{u} avaliações. Nota {r}.', { u: d.u, r: nota }), t('{u} pessoas avaliaram. Deu {r}.', { u: d.u, r: nota })]) : pick(r, [d.u + ' avaliações. Nota ' + nota + '.', d.u + ' pessoas avaliaram. Deu ' + nota + '.', (d.c || 'Negócio') + ' nota ' + nota + (onde ? ' ' + onde : ci ? ' em ' + ci : '')]);
    else head = LG !== 'pt' ? pick(r, HEADS_LG[LG][SEG[nk] || 'servico']) : fill(pick(r, N.heads));
    var rua = (String(d.a || '').match(LG === 'pt' ? /^[^,]{4,50}, ?\d+[A-Za-z]?(?=\s|,|$)/ : /^(\d+[A-Za-z]?\s[^,]{3,50}|[^,\d]{3,50}\s\d+[A-Za-z]?)(?=,|$)/) || [''])[0];
    var sub = d.sub ? fill(d.sub) : [(rua ? rua + (ci ? t(', em ') + ci : '') : (d.c || '') + (ci ? t(' em ') + ci : '')) + '.', fraseHorario(ag)].filter(function (x) { return x.length > 2; }).join(' ');

    /* fotos próprias: cada uma aparece uma vez. Capa, depois "sobre", depois galeria (a partir de 3). */
    var resto = d.hb ? own.slice() : own.slice(1);
    var aboutPh = resto.length === 3 || !resto.length ? '' : resto.shift();
    var galeria = resto.length >= 3 ? resto : [];
    return {
      nk: nk, N: N, r: r, ci: ci, fill: fill, pal: pal, font: font, photos: own.concat(stock), stock: stock, own: own.length,
      dir: dk, dirLabel: D.label, dark: true, rad: pick(r, D.rad), btn: D.btn, seg: seg,
      hero: /^ms-(poster|palavra|janela|arco|landing)$/.test(d.hl2 || '') ? d.hl2 : D.hero || { center: 'centro', editorial: 'nome', poster: 'nome', full: 'base' }[d.hl2] || pick(r, ['base', 'base', 'centro', 'nome']),
      heroPh: d.hb || own[0] || stock[0], aboutPh: aboutPh, galeria: galeria,
      head: head, autor: autor, sub: sub, kick: [d.c, bairro || ci].filter(Boolean).join(' · '),
      fala: fl.filter(function (x) { return x.t !== head && x.p >= 0; })[0] || null,
      svc: svcReal ? d.sv : LG !== 'pt' ? (ENN(nk) ? shuffle(r, ENN(nk).svc).slice(0, 6) : []) : shuffle(r, N.svc).slice(0, 6), svcReal: svcReal, // fora do Brasil só há lista de exemplo em inglês (niches-en.js); sem ela, a seção não aparece
      perks: (d.pk || []).slice(0, 4), about: [d.ab || d.es].filter(Boolean).map(fill),
      bairro: bairro, onde: onde, ag: ag, temas: LG === 'pt' ? temasDe(d.rv) : [], pratos: seg === 'comida' && LG === 'pt' ? pratosDe(d.rv) : [],
    };
  }

  /* logo própria (para quem não tem): monograma com as iniciais numa forma que muda conforme o estilo do site */
  var SHAPES = {
    urbano: '<rect x="8" y="8" width="84" height="84" rx="6"/>', brutal: '<rect x="8" y="8" width="84" height="84"/>',
    editorial: '<circle cx="50" cy="50" r="42"/>', luxo: '<path d="M50 6 94 50 50 94 6 50z"/>', clean: '<rect x="8" y="8" width="84" height="84" rx="26"/>',
    acolhedor: '<path d="M50 7c20 0 43 9 43 40 0 30-21 46-43 46S7 77 7 47C7 16 30 7 50 7z"/>', noturno: '<path d="M50 5 89 27.5v45L50 95 11 72.5v-45z"/>',
    retro: '<circle cx="50" cy="50" r="42"/>', suico: '<rect x="8" y="8" width="84" height="84" rx="2"/>'
  };
  function iniciais(d) {
    var n = String(d.n || '?').replace(/[&|·\-–—]/g, ' ');
    var ws = n.split(/\s+/).filter(function (w) { return w.length > 2 && !/^(dos?|das?|de|e|the|and|studio|st[uú]dio|espa[cç]o|sal[aã]o|beleza|barbearia|barber|shop|cl[ií]nica|centro|instituto|loja|restaurante|lanchonete|oficina|pet|auto|academia|est[eé]tica|odontologia|consult[oó]rio)$/i.test(w); });
    if (!ws.length) ws = n.split(/\s+/).filter(Boolean);
    return (ws.length > 1 ? ws[0].charAt(0) + ws[1].charAt(0) : ws[0].charAt(0)).toUpperCase();
  }
  function brandMark(P, d, cls) {
    var ini = iniciais(d), sh = SHAPES[P.dir] || SHAPES.clean;
    return '<svg class="bmk ' + (cls || '') + '" viewBox="0 0 100 100" aria-hidden="true"><g class="bmk-f" fill="var(--ac)">' + sh + '</g>' +
      '<g class="bmk-l" fill="none" stroke="var(--ac)" stroke-width="2" pathLength="1" transform="translate(50 50) scale(1.12) translate(-50 -50)">' + sh.replace('<path ', '<path pathLength="1" ').replace('<rect ', '<rect pathLength="1" ').replace('<circle ', '<circle pathLength="1" ') + '</g>' +
      '<text x="50" y="50" dy=".35em" text-anchor="middle" fill="var(--on)" style="font-family:var(--fd);font-weight:700;font-size:' + (ini.length > 1 ? 38 : 50) + 'px;letter-spacing:-.02em">' + esc(ini) + '</text></svg>';
  }

  /* ---------- CSS ---------- */
  function css(P) {
    var p = P.pal, f = P.font, on = contr('#111111', p.ac) >= contr('#ffffff', p.ac) ? '#111111' : '#ffffff';
    return ':root{--bg:' + p.bg + ';--bg2:' + p.bg2 + ';--bg3:' + (P.dir === 'marca' ? '#15171f' : mix(p.bg, p.ac, .2)) + ';--mk:' + p.mk + ';--onmk:' + (contr('#111111', p.mk) >= contr('#ffffff', p.mk) ? '#111111' : '#ffffff') + ';--fg:' + p.fg + ';--ac:' + p.ac + ';--on:' + on + ';--mut:' + rgba(p.fg, .74) + ';--line:' + rgba(p.fg, .14) + ';--acs:' + rgba(p.ac, .16) +
      ';--fd:"' + f.d + '",serif;--fb:"' + f.b + '",system-ui,sans-serif;--dw:' + f.w + ';--tt:' + (f.up ? 'uppercase' : 'none') + ';--dls:' + f.ls + ';--dlh:' + f.lh + ';--dsc:' + (f.sc || 1) +
      ';--r:' + P.rad + 'px;--rb:' + (P.btn === 'pill' ? '999px' : Math.min(P.rad, 10) + 'px') + ';--shade:' + rgba(p.bg, .86) + ';--bg0:' + rgba(p.bg, 0) + '}' + BASE_CSS + (DIR_CSS[P.dir] || '');
  }
  /* acabamento de cada direção: só o que dá personalidade */
  var DIR_CSS = {
    noturno: 'h1.disp,.giant{text-shadow:0 0 34px var(--acs)}.btn-ac{box-shadow:0 0 26px -6px var(--ac)}.rvs article,.pk{background:var(--bg)}',
    luxo: 'h2.disp,h1.disp{font-weight:400}.btn{letter-spacing:.06em;font-weight:500}.gal figure,.about figure{outline:1px solid var(--line);outline-offset:6px}',
    retro: '.btn,.pk,.rvs article{border:2px solid var(--fg)}.btn-ac{box-shadow:4px 4px 0 var(--fg)}.btn-ac:active{box-shadow:0 0 0 var(--fg);transform:translate(4px,4px)}.gal figure,.about figure{border:2px solid var(--fg)}',
    brutal: 'h2.disp{font-size:calc(clamp(38px,6vw,84px)*var(--dsc))}.btn,.pk,.rvs article,.gal figure,.about figure{border:3px solid var(--fg)}.eyb{background:var(--ac);color:var(--on);padding:4px 10px}',
    suico: 'h2.disp,h1.disp{font-weight:400}section{border-top:1px solid var(--line)}.fim{border:0}',
    marca: '.btn-ac,.prog,.mono{background:var(--mk);color:var(--onmk)}.hero .eyb,.perk{border-color:var(--mk)}.fim,.mcs{background:var(--mk);color:var(--onmk)}.fim .btn{background:var(--onmk);color:var(--mk);border-color:var(--onmk)}.pk:before{background:var(--mk);opacity:.55}[aria-pressed=true] .ck{background:var(--onmk);border-color:var(--onmk)}.ck svg{stroke:var(--mk)}.intro{background:var(--mk);color:var(--onmk)}.mnav{background:var(--mk)}.mnav .btn-ac{background:var(--onmk);color:var(--mk)}' +
      '.h-sh{background:linear-gradient(0deg,#040404 2%,rgba(4,4,4,.5) 34%,rgba(4,4,4,0) 70%),linear-gradient(90deg,rgba(4,4,4,.86),rgba(4,4,4,.1) 62%),linear-gradient(180deg,rgba(4,4,4,.8),rgba(4,4,4,0) 20%)}.hero h1{max-width:11ch;font-size:calc(clamp(54px,8.6vw,132px)*var(--hs,1))}' +
      '.pick{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.pk{flex-direction:column;align-items:stretch;gap:0;padding:0}.pk img{width:100%;height:auto;aspect-ratio:1;border-radius:0;margin:0}.pk .tx{padding:16px 18px 20px}.pk .ck{position:absolute;right:12px;top:12px;width:38px;height:38px;background:rgba(4,4,4,.6);border-color:#fff}.pk em{padding:0 18px 18px}' +
      '@media (max-width:900px){.h-bg{bottom:60%}.h-bg img{height:100%;object-position:var(--hx,68%) 50%}.h-sh{background:linear-gradient(0deg,#040404 60%,rgba(4,4,4,.3) 69%,rgba(4,4,4,0) 80%),linear-gradient(180deg,rgba(4,4,4,.8),rgba(4,4,4,0) 20%)}}@media (max-width:640px){.pick{grid-template-columns:1fr 1fr;gap:10px}.pk .tx{padding:12px 12px 16px}.pk b{font-size:16px}.pk small{font-size:14px}}',
  };
  var BASE_CSS = [
    '*{box-sizing:border-box;margin:0;padding:0}html{scroll-behavior:smooth;-webkit-text-size-adjust:100%;scroll-padding-top:76px}html,body{overflow-x:clip}',
    ':root{--ease:cubic-bezier(.23,1,.32,1);--io:cubic-bezier(.77,0,.175,1);--mola:cubic-bezier(.34,1.5,.64,1);--pv:0px}',
    'body{display:block;background:var(--bg);color:var(--fg);font:400 17px/1.6 var(--fb);-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}body.tem-pv{--pv:48px}',
    'h1,h2,h3{text-wrap:balance}p{text-wrap:pretty}img{display:block;max-width:100%}a{color:inherit;text-decoration:none}button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}svg{width:1em;height:1em;flex:none}',
    ':focus-visible{outline:2px solid var(--ac);outline-offset:3px}::selection{background:var(--ac);color:var(--on)}',
    '.skip{position:fixed;left:12px;top:-60px;z-index:100;background:var(--ac);color:var(--on);padding:10px 14px}.skip:focus{top:12px}',
    '.wrap{width:min(1180px,100% - 40px);margin:0 auto}section{padding:clamp(46px,5.2vw,76px) 0;position:relative}.alt{background:var(--bg2)}',
    '.disp{font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);letter-spacing:var(--dls);line-height:max(1.02,var(--dlh))}h2.disp{font-size:calc(clamp(32px,4.6vw,62px)*var(--dsc))}',
    '.eyb{display:inline-block;color:var(--ac);font-size:15px;font-weight:600;margin-bottom:12px}.sh{margin-bottom:clamp(24px,3.4vw,44px);max-width:760px}.sh p{color:var(--mut);margin-top:12px;max-width:560px}',
    /* navegação */
    '.prog{position:fixed;inset:0 0 auto;height:3px;background:var(--ac);transform-origin:0 50%;transform:scaleX(0);z-index:61}',
    '.pv{position:fixed;inset:0 0 auto;height:48px;z-index:60;display:flex;align-items:center;justify-content:center;gap:12px;background:#101014;color:#fff;font:500 14px/1 system-ui,sans-serif;padding:0 12px}.pv a{background:#25d366;color:#04120a;font-weight:700;padding:13px 16px;border-radius:99px;white-space:nowrap}.pv .nx{width:auto;height:28px}.pv2{position:fixed;z-index:39;left:22px;bottom:22px;display:flex;align-items:center;gap:12px;padding:6px 6px 6px 8px;border-radius:99px;background:#101014;color:#fff;font:500 14px/1 system-ui,sans-serif;box-shadow:0 10px 30px -12px rgba(0,0,0,.7);transition:transform .45s var(--ease)}.pv2 img{width:32px;height:32px;border-radius:50%}.pv2 a{display:flex;align-items:center;min-height:44px;background:#25d366;color:#04120a;font-weight:700;padding:0 18px;border-radius:99px;white-space:nowrap}.menu .pv2{visibility:hidden}.tem-pv .hero{padding-bottom:96px}',
    '.nav{position:fixed;inset:var(--pv) 0 auto;z-index:50;padding:16px 0;transition:background .3s,padding .3s}.nav.on{background:var(--shade);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);padding:8px 0}.menu .nav{background:none;backdrop-filter:none;-webkit-backdrop-filter:none}',
    '.nav .wrap{display:flex;align-items:center;gap:26px}.logo{display:inline-flex;align-items:center;gap:12px;font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);font-size:calc(18px*var(--dsc));line-height:1.1;max-width:48%}',
    '.mono{display:grid;place-items:center;width:44px;height:44px;border-radius:min(var(--r),12px);background:var(--ac);color:var(--on);overflow:hidden;position:relative;flex:none}.mono img{width:100%;height:100%;object-fit:contain;background:#fff;display:none}.mono.has-img img{display:block}.mono.has-img .ini{display:none}.ini{font-size:16px}',
    '.links{display:flex;gap:26px;margin-left:auto;font-size:15px;color:var(--mut)}.links a{padding:10px 0;background:linear-gradient(var(--ac),var(--ac)) 0 calc(100% - 6px)/0 2px no-repeat;transition:background-size .35s var(--ease),color .2s}',
    '.burger{display:none;margin-left:auto;background:none;border:0;width:48px;height:48px;position:relative}.burger i{position:absolute;left:12px;right:12px;height:2px;background:currentColor;transition:transform .35s var(--ease)}.burger i:first-child{top:19px}.burger i:last-child{top:27px}.menu .burger i:first-child{transform:translateY(4px) rotate(45deg)}.menu .burger i:last-child{transform:translateY(-4px) rotate(-45deg)}',
    '.mnav{position:fixed;inset:0;z-index:45;background:var(--bg3);display:flex;flex-direction:column;justify-content:center;gap:4px;padding:0 28px;clip-path:circle(0 at calc(100% - 44px) calc(40px + var(--pv)));visibility:hidden;transition:clip-path .55s var(--io),visibility 0s .55s}.menu .mnav{clip-path:circle(150% at calc(100% - 44px) calc(40px + var(--pv)));visibility:visible;transition:clip-path .55s var(--io)}',
    '.mnav>a{font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);font-size:calc(36px*var(--dsc));line-height:1.1;padding:8px 0}',
    /* botões */
    '.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:14px 26px;border-radius:var(--rb);font-weight:600;font-size:16px;line-height:1.2;border:1px solid transparent;transition:transform .2s var(--ease),background-color .2s,border-color .2s}.btn svg{width:20px;height:20px}.btn:active{transform:scale(.96)}.btn-ac{background:var(--ac);color:var(--on)}.btn-gh{border-color:var(--line);background:var(--acs)}.btn.sm{min-height:46px;padding:10px 18px;font-size:15px}.cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}',
    /* topo */
    '.hero{min-height:min(100svh,940px);display:flex;align-items:flex-end;position:relative;overflow:hidden;isolation:isolate;padding:calc(110px + var(--pv)) 0 clamp(34px,6vh,72px)}',
    '.h-bg{position:absolute;inset:0;z-index:-2;animation:abre 1.3s var(--io) both}.h-bg img{width:100%;height:112%;object-fit:cover;animation:kb 20s ease-in-out infinite alternate}.h-bg video{width:100%;height:100%;object-fit:cover;display:block}@keyframes kb{from{transform:scale(1.02)}to{transform:scale(1.14) translateY(-2%)}}@keyframes abre{from{clip-path:inset(18% 12% 22% 12% round 24px)}to{clip-path:inset(0)}}',
    '.h-sh{position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,var(--bg) 4%,var(--shade) 46%,var(--bg0) 92%),linear-gradient(180deg,var(--shade),var(--bg0) 22%)}',
    '.hero .eyb{color:var(--fg);border-left:4px solid var(--ac);padding-left:12px;line-height:1.25}.v-centro .eyb{border-left:0;border-bottom:3px solid var(--ac);padding:0 0 6px}.hero h1{font-size:calc(clamp(40px,7vw,104px)*var(--dsc)*var(--hs,1));max-width:15ch}.hero .lead{font-size:clamp(17px,1.5vw,20px);color:var(--fg);max-width:520px;margin-top:18px}.aut{display:block;margin-top:14px;color:var(--mut);font-size:16px}',
    '.wl{display:inline-block;overflow:hidden;vertical-align:top;padding:.14em .05em .1em;margin:-.14em -.05em -.1em}.w{display:inline-block;transform:translateY(112%);transition:transform .85s var(--ease) calc(.12s + var(--i)*.05s)}.ready .w{transform:none}',
    '.v-centro{text-align:center}.v-centro h1,.v-centro .lead{margin-inline:auto}.v-centro .cta,.v-centro .prova{justify-content:center}.v-centro h1{max-width:18ch}',
    '.giant{font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);letter-spacing:var(--dls);line-height:.95;font-size:min(calc(clamp(50px,9.5vw,140px)*var(--dsc)),calc((100vw - 44px)/(var(--gw,8)*var(--cw,.62))));margin-bottom:14px}.v-nome h1{font-size:calc(clamp(26px,3.2vw,46px)*var(--dsc));max-width:24ch}',
    '.prova{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin-top:24px;font-size:16px}.nota{display:inline-flex;align-items:center;gap:10px}.nota b{font-size:20px}',
    '.stars{display:inline-flex;gap:3px;color:var(--ac)}.stars i{display:inline-flex;opacity:.25}.stars i.on{opacity:1}.stars svg{width:18px;height:18px}.ready .prova .stars i,.in .stars i{animation:estr .5s var(--mola) both;animation-delay:calc(.5s + var(--k)*.09s)}@keyframes estr{from{transform:scale(0) rotate(-70deg)}}',
    '.open{display:inline-flex;align-items:center;gap:9px;font-weight:600}.open:empty{display:none}.open:before{content:"";width:10px;height:10px;border-radius:50%;background:#8a8f98}.is-on:before{background:#2ecc71;animation:pu 2s infinite}@keyframes pu{from{box-shadow:0 0 0 0 rgba(46,204,113,.6)}to{box-shadow:0 0 0 12px rgba(46,204,113,0)}}',
    '',
    /* montar o pedido: toca nos serviços e a mensagem já sai pronta */
    '.pick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.pk{display:flex;align-items:center;gap:16px;width:100%;min-height:76px;text-align:left;background:var(--bg2);border:1px solid var(--line);border-radius:max(var(--r),2px);padding:14px 18px;position:relative;overflow:hidden;isolation:isolate;transition:transform .2s var(--ease),border-color .2s}.alt .pk{background:var(--bg)}',
    '.pk:before{content:"";position:absolute;inset:0;z-index:-1;background:var(--ac);opacity:.2;transform:scaleX(0);transform-origin:0 50%;transition:transform .4s var(--ease)}.pk[aria-pressed=true]:before{transform:none}.pk[aria-pressed=true]{border-color:var(--ac)}.pk:active{transform:scale(.975)}',
    '.ck{width:30px;height:30px;border-radius:50%;border:2px solid var(--mut);display:grid;place-items:center;flex:none;transition:background .2s,border-color .2s}.ck svg{width:18px;height:18px;stroke:var(--on);stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .3s var(--ease)}[aria-pressed=true] .ck{background:var(--ac);border-color:var(--ac);animation:pop .35s var(--mola)}[aria-pressed=true] .ck svg{stroke-dashoffset:0}@keyframes pop{40%{transform:scale(1.25)}}',
    '.pk .tx{flex:1;min-width:0}.pk b{display:block;font-size:18px;line-height:1.25;font-weight:600}.pk small{display:block;color:var(--mut);font-size:15px;line-height:1.4;margin-top:2px}.pk em{font-style:normal;font-weight:600;white-space:nowrap;color:var(--ac)}.pk img{width:72px;height:72px;object-fit:cover;border-radius:calc(var(--r)*.6);margin:-4px 0 -4px -6px;flex:none}',
    '.ex .pk{min-height:64px}.topo2{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:clamp(22px,3vw,38px)}.topo2 .sh{margin:0}.mg{width:clamp(72px,13vw,150px);height:clamp(72px,13vw,150px);color:var(--ac);flex:none}.mg *{stroke-dasharray:1;stroke-dashoffset:1}.in .mg *{animation:risca 1.6s .15s var(--io) forwards}.in svg.mg{animation:bal2 5s 1.8s ease-in-out infinite}@keyframes bal2{0%,100%{transform:none}30%{transform:rotate(-7deg)}65%{transform:rotate(6deg) scale(1.04)}}.obs{color:var(--mut);font-size:14px;margin-top:16px}',
    /* barbearia: quadro com o poste girando */
    '.quadro{display:grid;grid-template-columns:54px minmax(0,1fr);gap:clamp(18px,3vw,40px);background:var(--bg2);border-radius:max(var(--r),4px);padding:clamp(16px,3vw,38px)}.quadro .pick{grid-template-columns:1fr;gap:0}.quadro .pk{background:none;border:0;border-bottom:1px dashed var(--line);border-radius:0;padding:14px 8px}.quadro .pk:last-child{border-bottom:0}.quadro .pk b{font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);font-size:calc(clamp(20px,2.2vw,28px)*var(--dsc))}.quadro .pk em{font-size:20px}',
    '.poste{border-radius:27px;overflow:hidden;border:4px solid var(--fg);position:relative;min-height:200px}.poste i{position:absolute;inset:-120px 0;background:repeating-linear-gradient(135deg,var(--ac) 0 21.2132px,var(--fg) 21.2132px 42.4264px,var(--bg3) 42.4264px 63.6396px,var(--fg) 63.6396px 84.8528px);animation:poste 5s linear infinite}@keyframes poste{to{transform:translateY(120px)}}',
    /* comida: a comanda vai sendo impressa */
    '.mesa{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(270px,.9fr);gap:clamp(20px,4vw,56px);align-items:start}.mesa .pick{grid-template-columns:1fr}.comanda{position:sticky;top:90px;background:#fbf7ec;color:#1d1a15;padding:26px 22px 34px;font:500 16px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),95% 100%,90% calc(100% - 10px),85% 100%,80% calc(100% - 10px),75% 100%,70% calc(100% - 10px),65% 100%,60% calc(100% - 10px),55% 100%,50% calc(100% - 10px),45% 100%,40% calc(100% - 10px),35% 100%,30% calc(100% - 10px),25% 100%,20% calc(100% - 10px),15% 100%,10% calc(100% - 10px),5% 100%,0 calc(100% - 10px))}.comanda h3{font:inherit;font-weight:700;text-align:center;border-bottom:2px dashed #1d1a15;padding-bottom:12px;margin-bottom:12px}.comanda li{list-style:none;display:flex;justify-content:space-between;gap:12px;animation:imp .35s var(--ease) both}@keyframes imp{from{opacity:0;transform:translateY(-14px)}}.comanda .vz{color:#655d50}.comanda .tt{display:flex;justify-content:space-between;font-weight:700;border-top:2px dashed #1d1a15;margin-top:12px;padding-top:12px}',
    '.pratos{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}.pratos article{background:var(--bg3);border-radius:max(var(--r),2px);padding:24px}.pratos h3{font-size:calc(clamp(30px,3.6vw,46px)*var(--dsc));color:var(--ac);margin-bottom:10px}.pratos small{display:block;color:var(--mut);font-size:15px;margin-top:10px}',
    /* conversa */
    '.conv{display:grid;grid-template-columns:1fr minmax(0,400px);gap:clamp(30px,6vw,90px);align-items:center}.cel{background:#0d1418;color:#e9edef;border-radius:30px;padding:16px 16px 18px;border:7px solid #20282d;min-height:380px;display:flex;flex-direction:column}.cel header{display:flex;align-items:center;gap:12px;font-weight:600;padding-bottom:14px;border-bottom:1px solid #26323a}.cel header .mono{width:40px;height:40px;border-radius:50%}.bal{display:flex;flex-direction:column;align-items:flex-end;justify-content:flex-end;gap:8px;flex:1;padding:18px 0}.bal>*{background:#005c4b;border-radius:16px 4px 16px 16px;padding:11px 14px;max-width:86%;opacity:0;transform:translateY(16px) scale(.9);transform-origin:100% 100%}.in .bal>*{animation:bal .45s var(--mola) forwards;animation-delay:var(--t)}@keyframes bal{to{opacity:1;transform:none}}',
    '.bal .ft{width:176px;height:150px;display:grid;place-items:center;color:#d4f5e9;background:#00725d}.bal .ft svg{width:70px;height:70px}.bal .ft img{width:166px;height:140px;object-fit:cover;border-radius:10px}.bal .ft:has(img){padding:5px}.ft svg *{stroke-dasharray:1;stroke-dashoffset:1}.in .ft svg *{animation:risca 1.2s .5s var(--io) forwards}@keyframes risca{to{stroke-dashoffset:0}}',
    '.env{display:flex;align-items:center;justify-content:space-between;background:#25d366;color:#04120a;font-weight:700;border-radius:99px;padding:13px 20px;min-height:50px;transition:transform .2s var(--ease)}.env:active{transform:scale(.96)}.env svg{width:22px;height:22px}',
    /* galeria: trilho de arrastar no celular, mosaico no computador */
    '.gal{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:clamp(150px,18vw,230px);grid-auto-flow:dense;gap:10px}.gal figure{overflow:hidden;border-radius:var(--r);cursor:zoom-in;background:var(--bg3)}.gal figure:first-child{grid-column:span 2;grid-row:span 2}.gal.g3 figure:nth-child(n+2){grid-column:span 2}.gal.g4 figure:nth-child(4){grid-column:span 2}.gal.g6 figure:nth-child(2),.gal.g6 figure:nth-child(n+5){grid-column:span 2}.gal.g7 figure:nth-child(n+6){grid-column:span 2}.gal.g8 figure:nth-child(8){grid-column:span 2}.gal.g8 figure:nth-child(7){grid-column:span 1}.gal.g8 figure:nth-child(6){grid-column:span 1}.gal img{width:100%;height:100%;object-fit:cover;transition:transform .9s var(--ease)}',
    '.gtop{display:flex;justify-content:space-between;align-items:end;gap:16px;flex-wrap:wrap;margin-bottom:clamp(20px,3vw,36px)}.lb{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.93);display:grid;place-items:center;padding:18px;opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s;border:0;width:100%}.lb.on{opacity:1;visibility:visible}.lb img{max-height:88svh;transform:scale(.9);transition:transform .4s var(--ease)}.lb.on img{transform:none}',
    /* avaliações */
    '.tms{display:flex;flex-wrap:wrap;gap:8px 22px;margin-top:14px;color:var(--mut)}.tms b{color:var(--ac)}.rvs{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:0 calc((100vw - min(1180px,100vw - 40px))/-2);padding:0 calc((100vw - min(1180px,100vw - 40px))/2);scroll-padding:0 calc((100vw - min(1180px,100vw - 40px))/2)}.rvs::-webkit-scrollbar{display:none}.rvs article{flex:0 0 min(384px,84vw);scroll-snap-align:start;background:var(--bg3);border-radius:max(var(--r),2px);padding:26px;display:flex;flex-direction:column;gap:14px}.rvs q{font-size:18px;line-height:1.55;quotes:none}.rvs mark{background:none;color:var(--ac);font-weight:600}.who{margin-top:auto;font-weight:600}.who small{display:block;color:var(--mut);font-size:14px;font-weight:400}',
    '.pts{display:flex;gap:8px;margin-top:20px}.pts i{width:8px;height:8px;border-radius:8px;background:var(--line);transition:width .3s var(--ease),background .3s}.pts i.on{width:28px;background:var(--ac)}',
    /* equipe, sobre, diferenciais reais */
    '.team{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,270px));gap:16px}.team figure{aspect-ratio:4/5;border-radius:var(--r);overflow:hidden;background:var(--bg3);display:grid;place-items:center;margin-bottom:12px}.team img{width:100%;height:100%;object-fit:cover}.t-ini{font-family:var(--fd);font-size:64px;color:var(--ac)}.team h3{font-size:20px;line-height:1.2}.team b{color:var(--ac);font-size:15px;font-weight:600}.team span,.team p{display:block;color:var(--mut);font-size:15px}',
    '.about{display:grid;grid-template-columns:1fr 1fr;gap:clamp(26px,5vw,72px);align-items:center}.about.so{grid-template-columns:minmax(0,820px)}.about figure{aspect-ratio:5/6;max-height:620px;width:100%;overflow:hidden;border-radius:var(--r)}.about figure img{width:100%;height:100%;object-fit:cover}.about p{margin-top:16px;font-size:clamp(18px,1.6vw,21px);line-height:1.6}',
    '.perks{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:22px 34px}.perk{border-top:3px solid var(--ac);padding-top:16px}.perk h3{font-size:21px;line-height:1.25}.perk p{color:var(--mut);margin-top:6px}',
    /* chamada final: o nome atravessa a tela conforme a rolagem */
    '.fim{background:var(--ac);color:var(--on);overflow:hidden;padding:clamp(44px,6vw,84px) 0}.fim .nm{font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);letter-spacing:var(--dls);font-size:calc(clamp(64px,15vw,220px)*var(--dsc));line-height:1.05;white-space:nowrap;will-change:transform;transform:translate3d(8vw,0,0);width:max-content}.fim .ln{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:20px;margin-top:22px}.fim .st{font-size:clamp(20px,2.4vw,30px);font-weight:600;line-height:1.25}.fim .btn{background:var(--on);color:var(--ac);box-shadow:none;border-color:var(--on)}',
    /* marcas com que a loja trabalha: as 4 primeiras em destaque, 8 à vista e o resto no 'ver todas' */
    '.mcs{background:var(--bg3);overflow:hidden;isolation:isolate}.mc{list-style:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.mc a{display:grid;place-items:center;text-align:center;min-height:84px;height:100%;padding:12px;border-radius:max(var(--r),2px);border:1px solid rgba(255,255,255,.28);font-family:var(--fd);font-weight:700;font-size:clamp(17px,1.7vw,22px);line-height:1.1;overflow-wrap:anywhere;transition:transform .2s var(--ease),background-color .2s,color .2s}.mc .dq a{min-height:clamp(112px,13vw,176px);font-weight:var(--dw);font-size:calc(clamp(24px,3vw,42px)*var(--dsc));letter-spacing:var(--dls);background:var(--fg);color:var(--bg);border-color:var(--fg)}.mc a.lg{background:#fff;border-color:#fff}.mc img{max-width:86%;max-height:64px;object-fit:contain}.mc .dq img{max-height:112px}.mc a:active{transform:scale(.97)}.mc li[hidden]{display:none}.mc li.novo{animation:mcin .45s var(--ease) both;animation-delay:calc(var(--k)*.03s)}@keyframes mcin{from{opacity:0;transform:translateY(16px)}}.mais{margin-top:16px;background:none;border-color:currentColor}.mcs .sh p{color:inherit}.mcs .sim{position:absolute;z-index:-1;right:-70px;top:-70px;width:clamp(260px,30vw,440px);opacity:.14}',
    /* assinatura da marca em imagem */
    '.wmk{display:block;height:22px;width:auto;max-width:none}.in2 .wmk{height:clamp(30px,4.4vw,52px)}.il .sim{border-radius:0;background:none;animation:spin 5s linear infinite}.fim .nm.im{display:flex;align-items:center;gap:clamp(24px,5vw,80px)}.fim .nm .wmk{height:clamp(58px,12vw,180px)}.fim .nm .sim{height:clamp(50px,10vw,150px);width:auto;max-width:none}.ft .sim{width:100%}.ft .big .wmk{height:26px;margin-bottom:8px}',
    /* contato + semana */
    '.contact{display:grid;grid-template-columns:1fr 1fr;gap:clamp(26px,4vw,60px)}.it{display:flex;gap:16px;padding:16px 0}.it>svg{width:24px;height:24px;color:var(--ac);margin-top:3px}.it p{font-size:18px;line-height:1.45}.it a:not(.btn){display:inline-block;padding:10px 0;margin:-8px 0}.map{border-radius:var(--r);overflow:hidden;min-height:400px;background:var(--bg3)}.map iframe{width:100%;height:100%;min-height:400px;border:0;display:block;filter:grayscale(.4) invert(.9) hue-rotate(180deg)}',
    '.sem{display:grid;gap:7px;margin:8px 0 18px}.dia{display:grid;grid-template-columns:72px 1fr 112px;gap:12px;align-items:center;font-size:15px;color:var(--mut)}.dia.hj{color:var(--fg);font-weight:600}.dia span:last-child{text-align:right;font-variant-numeric:tabular-nums;line-height:1.25}.trk{height:16px;border-radius:8px;background:var(--acs);position:relative;overflow:hidden}.trk i{position:absolute;top:0;bottom:0;border-radius:8px;background:var(--ac);opacity:.5;transform:scaleX(0);transform-origin:0 50%;transition:transform .8s var(--ease) calc(var(--k)*.07s)}.in .trk i{transform:none}.hj .trk i{opacity:1}.trk u{position:absolute;top:0;bottom:0;width:3px;background:var(--fg)}',
    'footer{padding:34px 0 calc(104px + env(safe-area-inset-bottom))}.ft{display:flex;gap:22px;flex-wrap:wrap;align-items:center}.ft .big{font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);font-size:calc(24px*var(--dsc));line-height:1.15}.ft small{color:var(--mut);font-size:14px}.ft small a{color:var(--fg);text-decoration:underline}.f-seal{width:84px;flex:none}.seal{width:100%;height:auto;overflow:visible}.seal-rot{transform-origin:100px 100px;animation:spin 26s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}',
    /* barra de ação: no polegar no celular, cartão no canto no computador */
    '.fwa{position:fixed;z-index:40;right:22px;bottom:22px;display:flex;gap:8px;transform:translateY(140%);transition:transform .45s var(--ease)}.fwa:not(.on){visibility:hidden;transition:transform .45s var(--ease),visibility 0s .45s}.fwa.on{transform:none}.menu .fwa{transform:translateY(140%)}.fwa a{display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;border-radius:99px;font-weight:700;font-size:16px;line-height:1.15;transition:transform .2s var(--ease)}.fwa a:active{transform:scale(.95)}.fwa svg{width:24px;height:24px}.fwa .z{background:#25d366;color:#04120a;padding:0 24px;box-shadow:0 10px 30px -12px rgba(0,0,0,.7)}.fwa .z.bate{animation:pop .4s var(--mola)}.fwa .q{display:none;width:56px;background:var(--bg3);color:var(--fg)}',
    /* abertura */
    '.intro{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:var(--bg3);animation:sai .6s 1s var(--io) forwards;pointer-events:none}.ib{display:grid;justify-items:center;gap:16px;padding:24px;text-align:center}.il{width:112px;height:112px;animation:ipop .6s var(--mola) both}.il img{width:100%;height:100%;object-fit:contain;border-radius:18px;background:#fff}.il .bmk{width:100%;height:100%}.in2{font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);font-size:clamp(24px,4vw,44px);line-height:1.1;animation:ipop .6s .15s var(--ease) both}@keyframes ipop{from{transform:scale(.6);opacity:0}}@keyframes sai{to{clip-path:inset(0 0 100% 0);visibility:hidden}}',
    /* entradas */
    '[data-r]{opacity:0;transform:translateY(26px);transition:opacity .6s var(--ease) var(--d,0s),transform .7s var(--ease) var(--d,0s)}[data-r=clip]{opacity:1;transform:none;clip-path:inset(0 0 100% 0);transition:clip-path .9s var(--io) var(--d,0s)}[data-r].in{opacity:1;transform:none;clip-path:inset(0)}',
    '@media (hover:hover) and (pointer:fine){.links a:hover{color:var(--fg);background-size:100% 2px}@media(hover:hover){.btn:hover{transform:translateY(-2px)}}.btn-gh:hover,.pk:hover{border-color:var(--ac)}@media(hover:hover){.mc a:hover{transform:translateY(-3px);background:var(--fg);color:var(--bg)}}.mc .dq a:hover{background:#fff}.mais:hover{background:rgba(255,255,255,.12)}.gal figure:hover img{transform:scale(1.06)}@media(hover:hover){.fwa a:hover{transform:translateY(-3px)}}}',
    '@media (max-width:900px){.links,.nav .btn{display:none}.burger{display:block}.logo{max-width:calc(100% - 74px)}.mesa,.conv,.about,.contact{grid-template-columns:minmax(0,1fr)}.comanda{position:static}.about figure{aspect-ratio:1}.cel{max-width:400px;width:100%;margin:0 auto}.map,.map iframe{min-height:300px}',
    '.gal{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:0 -20px;padding:0 20px;scroll-padding:0 20px}.gal::-webkit-scrollbar{display:none}.gal figure{flex:0 0 78%;max-width:420px;aspect-ratio:4/5;scroll-snap-align:center}',
    '.fwa{left:0;right:0;bottom:0;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:var(--shade);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}.fwa .z{flex:1;padding:0 12px;box-shadow:none}.fwa .q{display:flex}}',
    '@media (max-width:640px){.mc{grid-template-columns:1fr 1fr}.mais{width:100%}.pick{grid-template-columns:1fr;gap:10px}.ex .pick{grid-template-columns:1fr 1fr}.ex .quadro .pick,.ex .mesa .pick{grid-template-columns:1fr}.ex .pk{padding:12px;gap:10px}.ex .pk b{font-size:16px}.hero h1{max-width:none}.cta .btn{width:100%}.quadro{grid-template-columns:1fr;padding:14px 14px 6px}.poste{min-height:0;height:26px;border-width:3px}.poste i{inset:0 -120px;animation-name:posteh}.quadro .pk{padding:14px 2px;gap:12px}.dia{grid-template-columns:64px 1fr 104px;gap:10px}.team{grid-template-columns:1fr 1fr}.pv2{left:12px;bottom:calc(12px + env(safe-area-inset-bottom));gap:8px}.pv2 span{display:none}.fwa.on~.pv2{transform:translateY(-76px)}}@keyframes posteh{to{transform:translateX(120px)}}',
    '@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}.intro{display:none}[data-r]{opacity:1;transform:none;clip-path:none}.w,.trk i{transform:none}}',
  ].join('');

  /* ---------- HTML ---------- */
  /* STANDARD: limpo e direto, mas com vida (usuário, 16/12: "zero site estático"): mesmo movimento do Premium, sem a cortina e com serviços em lista */
  var CSS_STD = '.std .h-bg{overflow:hidden}' +
    '.slist{list-style:none;margin:28px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}.slist li{display:grid;gap:4px;padding:18px 20px;border:1px solid var(--line);border-radius:14px;background:var(--bg2);transition:transform .45s cubic-bezier(.16,1,.3,1),border-color .3s}@media(hover:hover){.slist li:hover{transform:translateY(-4px);border-color:var(--ac)}}.slist .tq{padding:0}.slist .tq a{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:60px;padding:16px 18px 16px 20px;color:inherit;text-decoration:none;border-radius:inherit}.slist .tq a>span{display:grid;gap:4px;min-width:0}.slist .tq i{flex:none;font-style:normal;font-weight:600;font-size:.9rem;color:var(--ac)}.slist .tq i:after{content:"";display:inline-block;width:.42em;height:.42em;margin-left:.5em;border:solid currentColor;border-width:2px 2px 0 0;transform:rotate(45deg);transition:transform .3s}.slist .tq a:active{transform:scale(.98)}.slist .tq a:focus-visible{outline:2px solid var(--ac);outline-offset:3px}@media(hover:hover){.slist .tq a:hover i:after{transform:translateX(3px) rotate(45deg)}}.slist b{font-size:1.05rem}.slist small{color:var(--mut);line-height:1.5}.slist em{font-style:normal;font-weight:700;color:var(--ac)}' +
    '#servicos .cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}#servicos .btn svg{width:20px;height:20px}';
  /* PREMIUM: abertura cinematográfica (zoom lento da foto + profundidade ao rolar), sobre o motor completo */
  var CSS_PREM = '@keyframes kbz{from{scale:1.14}to{scale:1}}.prem .h-bg img{animation:kbz 14s cubic-bezier(.2,.7,.2,1) both;will-change:scale,translate}.prem .h-bg{overflow:hidden}' +
    '@media (prefers-reduced-motion:reduce){.prem .h-bg img{animation:none;translate:none!important}}';
  var CSS_MS = [
    '.ms{display:block;min-height:auto;padding:calc(118px + var(--pv)) 0 clamp(40px,7vh,84px)}.ms img,.ms video{width:100%;height:100%;object-fit:cover;display:block}.ms [data-px]{height:100%;will-change:transform}.ms .h1x{display:none}',
    '.ms h1{letter-spacing:var(--dls);line-height:1.02}.ms-poster h1,.ms-arco h1{line-height:.95}.ms .lead{color:var(--mut)}',
    /* pôster editorial: título enorme à esquerda, foto em moldura alta à direita */
    '.ms-poster{background:radial-gradient(80% 70% at 85% 30%,var(--acs),transparent 70%),var(--bg);min-height:min(100svh,980px);display:flex;align-items:center}.ms-g{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:clamp(28px,5vw,80px);align-items:center;width:100%}.ms-poster h1{font-size:calc(clamp(46px,7.2vw,118px)*var(--dsc)*var(--hs,1));text-transform:uppercase;max-width:11ch}',
    '.ms-ph{position:relative;aspect-ratio:4/5;max-height:76svh;border-radius:calc(var(--r) + 6px);overflow:hidden;background:var(--bg3)}.ms-ph figcaption{position:absolute;left:18px;bottom:16px;font-size:12px;letter-spacing:.24em;color:#fff;mix-blend-mode:difference}',
    /* palavra gigante: o nome atravessa a tela, a foto flutua na frente */
    '.ms-palavra{background:var(--bg);overflow:hidden;text-align:center}.ms-word{font-family:var(--fd);font-weight:var(--dw);text-transform:uppercase;letter-spacing:-.02em;line-height:.82;white-space:nowrap;font-size:min(calc((100vw - 24px)/(var(--gw)*var(--cw))),34vw);color:var(--ac);opacity:.9;margin:0 -2vw;animation:msw 1.2s var(--io) both}@keyframes msw{from{opacity:0;letter-spacing:.08em}}',
    '.ms-card{position:relative;z-index:1;width:min(620px,84vw);aspect-ratio:16/11;margin:calc(-1*clamp(60px,9vw,150px)) auto 0;border-radius:calc(var(--r) + 10px);overflow:hidden;box-shadow:0 40px 80px -40px rgba(0,0,0,.8);animation:msf 7s ease-in-out 1.4s infinite alternate}@keyframes msf{to{transform:translateY(-12px)}}',
    '.ms-bot{display:grid;grid-template-columns:1fr 1fr;gap:clamp(20px,4vw,60px);align-items:end;text-align:left;margin-top:clamp(28px,5vw,56px)}.ms-palavra h1{font-size:calc(clamp(30px,3.6vw,54px)*var(--dsc)*var(--hs,1));max-width:16ch}',
    /* janela: foto inteira numa moldura arredondada, painel de vidro com o texto */
    '.ms-janela{min-height:min(100svh,1000px);display:flex;align-items:flex-end;padding-left:0;padding-right:0}.ms-frame{position:absolute;inset:calc(var(--pv) + 10px) 10px 10px;border-radius:28px;overflow:hidden;z-index:-1;animation:abre 1.4s var(--io) both}.ms-frame:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.62),rgba(0,0,0,0) 55%),linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,0) 22%)}',
    '.ms-janela .wrap{padding:0 clamp(18px,3.2vw,44px);display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;width:100%}.ms-glass{max-width:640px;padding:clamp(20px,3vw,34px);border-radius:24px;background:rgba(12,12,14,.42);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2);color:#fff}.ms-glass .lead{color:rgba(255,255,255,.82)}.ms-janela h1{font-size:calc(clamp(36px,5vw,76px)*var(--dsc)*var(--hs,1))}.ms-janela .prova{color:#fff;background:rgba(12,12,14,.42);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.14);border-radius:99px;padding:10px 18px;margin:0}',
    /* arco: título centralizado e espaçado, foto em arco embaixo */
    '.ms-arco{text-align:center;background:radial-gradient(60% 50% at 50% 78%,var(--acs),transparent 72%),var(--bg)}.ms-arco .eyb{border:0;padding:0;letter-spacing:.3em;text-transform:uppercase;font-size:13px}.ms-arco h1{font-size:calc(clamp(40px,6vw,96px)*var(--dsc)*var(--hs,1));letter-spacing:.06em;text-transform:uppercase;max-width:16ch;margin:14px auto 0}.ms-arco .lead{margin-inline:auto}.ms-arco .cta,.ms-arco .prova{justify-content:center}',
    '.ms-arch{width:min(460px,78vw);aspect-ratio:4/5;margin:clamp(30px,5vw,56px) auto 0;border-radius:999px 999px 18px 18px;overflow:hidden;border:1px solid var(--line)}',
    /* landing: título e texto lado a lado, foto larga com o selo do Google */
    '.ms-landing{background:var(--bg)}.ms-top{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:clamp(20px,4vw,64px);align-items:end}.ms-landing h1{font-size:calc(clamp(38px,5.2vw,82px)*var(--dsc)*var(--hs,1));max-width:14ch}.ms-landing .lead{margin-top:0}',
    '.ms-wide{position:relative;margin-top:clamp(26px,4vw,48px);height:min(62svh,640px);border-radius:calc(var(--r) + 12px);overflow:hidden}.ms-chip{position:absolute;left:16px;bottom:16px;margin:0;background:rgba(12,12,14,.55);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;border-radius:99px;padding:10px 18px}',
    '@media (max-width:900px){.ms-g,.ms-bot,.ms-top{grid-template-columns:minmax(0,1fr)}.ms-ph{aspect-ratio:4/3;order:-1}.ms-poster{align-items:flex-start}.ms-card{aspect-ratio:4/3}.ms-wide{height:46svh}.ms-janela h1{font-size:calc(clamp(32px,8vw,48px)*var(--dsc)*var(--hs,1))}}',
    '@media (prefers-reduced-motion:reduce){.ms-card,.ms-word,.ms-frame{animation:none}.ms [data-px]{transform:none!important}}',
  ].join('');
  /* seções no mesmo padrão das aberturas premium (MotionSites): índice numerado, títulos grandes, listas editoriais, painéis arredondados */
  var CSS_MSX = [
    '.msx{counter-reset:s}.msx section{padding:clamp(64px,8vw,128px) 0}.msx section.alt,.msx .fim,.msx .mcs{margin:0 10px;border-radius:28px}',
    '.msx section h2.disp{font-size:calc(clamp(36px,5.4vw,82px)*var(--dsc));line-height:.98}.msx section h2.disp:before{counter-increment:s;content:counter(s,decimal-leading-zero) "  —";display:block;font:500 12px/1 var(--fb);letter-spacing:.28em;text-transform:none;color:var(--ac);margin-bottom:20px}.msx .sh{max-width:880px}.msx .sh p{font-size:clamp(17px,1.4vw,19px)}',
    '.msx .pick,.msx .ex .pick{grid-template-columns:1fr;gap:0;border-top:1px solid var(--line)}.msx .pk,.msx .alt .pk{background:none;border:0;border-bottom:1px solid var(--line);border-radius:0;min-height:96px;padding:22px 6px;transition:padding .35s var(--ease)}.msx .pk b{font-family:var(--fd);font-weight:var(--dw);text-transform:var(--tt);letter-spacing:var(--dls);font-size:calc(clamp(22px,2.6vw,36px)*var(--dsc));line-height:1.1}.msx .pk small{max-width:60ch}.msx .pk em{font-size:clamp(17px,1.6vw,22px)}.msx .pk img{width:88px;height:88px;border-radius:14px}.msx .quadro{background:none;padding:0}',
    '.msx .gal{gap:14px}.msx .gal figure,.msx .team figure,.msx .about figure,.msx .map{border-radius:calc(var(--r) + 16px)}.msx .team figure img{filter:grayscale(.35);transition:filter .5s var(--ease),transform .8s var(--ease)}',
    '.msx .rvs article,.msx .alt .rvs article{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:24px;padding:clamp(24px,2.6vw,34px)}.msx .rvs q{font-family:var(--fb);font-weight:400;text-transform:none;letter-spacing:0;font-size:clamp(19px,1.7vw,24px);line-height:1.4}.msx .rvs q:before{content:"\\201C";display:block;font-size:72px;line-height:.6;color:var(--ac);margin-bottom:8px}',
    '.msx .about p{font-size:clamp(19px,1.9vw,26px);line-height:1.5}.msx .about figure{position:sticky;top:96px}',
    '.msx .perks{counter-reset:p}.msx .perk{border-top:1px solid var(--line);padding-top:22px;counter-increment:p}.msx .perk:before{content:counter(p,decimal-leading-zero);display:block;font-family:var(--fd);font-weight:var(--dw);font-size:calc(clamp(44px,5vw,72px)*var(--dsc));line-height:1;color:var(--ac);margin-bottom:16px}.msx .perk h3{font-size:clamp(20px,1.8vw,24px)}',
    '.msx .it{border-bottom:1px solid var(--line);padding:20px 0}.msx .cel{border-radius:34px}',
    '@media (hover:hover) and (pointer:fine){.msx .pk:hover{padding-left:20px}.msx .team article:hover img{filter:none;transform:scale(1.04)}}',
    '@media (max-width:640px){.msx section.alt,.msx .fim,.msx .mcs{margin:0 6px;border-radius:20px}.msx .pk{min-height:76px;padding:16px 4px}.msx .pk img{width:64px;height:64px}.msx .about figure{position:static}}',
  ].join('');
  function page(d, opts) {
    opts = Object.assign({}, opts || {});
    if (d.x) opts.exported = true; // site efetivado: sem faixa de prévia, liberado para o Google
    d = Object.assign({}, d, { sn: d.sn || d.n, n: d.dn || cleanName(d.n) }); /* sn: o visual sai do nome original, o nome curto não troca a fonte nem o estilo */
    var P = plan(d), N = P.N;
    if (LG !== 'pt') N = Object.assign({}, N, { svcT: t(N.svcT), cta: t(N.cta), ctaF: t(N.ctaF || 'Fale direto com a gente.'), wa: WA_LG[LG][N.short] || WA_LG[LG].Contato });
    /* d.ct = 'sms': contato por mensagem de texto e ligação (EUA/Canadá), sem WhatsApp */
    var SMSq = d.ct === 'sms', NE = ENN(P.nk);
    if (NE) N = Object.assign({}, N, { svcT: NE.svcT, cta: SMSq ? NE.cta : NE.ctaW, wa: NE.wa });
    else if (SMSq) N = Object.assign({}, N, { cta: 'Text us' });
    /* modelo do plano: d.pl = 's' → STANDARD (simples, sem animação, estrutura objetiva); sem pl → PREMIUM (o motor completo) */
    var STD = d.pl === 's';
    if (STD && (P.hero === 'nome' || /^ms-/.test(P.hero))) P.hero = 'base';
    var tel = String(d.t || '').replace(/\D/g, ''); if (tel.indexOf('55') === 0 && tel.length >= 12) tel = tel.slice(2);
    /* número internacional completo (com o código do país): d.tw. Fora do Brasil sem d.tw não dá para montar o link do WhatsApp com segurança. */
    var intl = String(d.tw || d.ti || '').replace(/\D/g, ''); if (!intl && LG === 'pt' && tel.length >= 10) intl = '55' + tel;
    var temWa = intl.length >= 10;
    var SMS = SMSq && temWa, ICW = SMS ? ICON.sms : ICON.wa;
    var waTxt = function (x) { return !temWa ? '#contato' : SMS ? 'sms:+' + intl + '?&body=' + encodeURIComponent(x) : 'https://wa.me/' + intl + '?text=' + encodeURIComponent(x); };
    var telHref = intl ? 'tel:+' + intl : 'tel:' + tel;
    var wa = waTxt(N.wa), mapsQ = encodeURIComponent((d.n || '') + ' ' + (d.a || '')), mapsUrl = d.m || 'https://www.google.com/maps/search/?api=1&query=' + mapsQ;
    var ext = ' target="_blank" rel="noopener"', rating = d.r ? (LG === 'en' ? String(d.r) : virg(d.r)) : '', ehReal = function (u) { return (d.ph || []).indexOf(u) >= 0 || /\/object\/public\/sites\//.test(u || ''); };
    var words = function (t) { return String(t).split(/\s+/).map(function (w, i) { return '<span class="wl"><span class="w" style="--i:' + i + '">' + esc(w) + '</span></span>'; }).join(' '); };
    var btnWA = function (label, cls) { return '<a class="btn btn-ac ' + (cls || '') + '" href="' + wa + '"' + (temWa && !SMS ? ext : '') + '>' + ICW + '<span>' + esc(label || N.cta) + '</span></a>'; };
    var sh = function (eyb, t, p) { return '<div class="sh" data-r>' + (eyb ? '<span class="eyb">' + esc(eyb) + '</span>' : '') + '<h2 class="disp">' + esc(t) + '</h2>' + (p ? '<p>' + esc(p) + '</p>' : '') + '</div>'; };
    var agAttr = P.ag ? ' data-ag="' + esc(JSON.stringify(P.ag)) + '"' : '';
    var mono = '<span class="mono' + (d.lg ? ' has-img' : '') + '" aria-hidden="true">' + (d.lg ? '<img src="' + esc(d.lg) + '" alt="">' : '') + '<b class="ini">' + esc(iniciais(d)) + '</b></span>';
    var ig = d.ig ? String(d.ig).replace(/^@|https?:\/\/(www\.)?instagram\.com\//g, '').replace(/[/?].*$/, '') : '';
    var dl = function (i) { return ' style="--d:' + (i * .07).toFixed(2) + 's"'; };

    /* topo: foto, título, prova e botão, sem rolar */
    var HP = P.heroPh, real = ehReal(HP), gw = Math.max.apply(null, String(d.n).split(/\s+/).map(function (w) { return w.length; }));
    var larg = function (w) { return String(HP).replace(/([?&]w=)\d+/, '$1' + w); };
    var srcset = /images\.unsplash\.com/.test(HP) ? ' srcset="' + [640, 1080, 1800].map(function (w) { return esc(larg(w)) + ' ' + w + 'w'; }).join(', ') + '" sizes="100vw"' : '';
    var h1 = P.autor ? '“' + P.head + '”' : P.head, hs = h1.length > 46 ? .66 : h1.length > 28 ? .8 : 1;
    var hVid = /^https:\/\/[^"'<>\s]+$/.test(d.hv || '') ? '<video class="hv" src="' + esc(d.hv) + '" poster="' + esc(HP) + '" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>' : '';
    var hero = '<header class="hero v-' + P.hero + '"><div class="h-bg">' + (hVid || '<img src="' + esc(HP) + '"' + srcset + ' alt="' + (real ? esc(d.n + (P.ci ? t(', em ') + P.ci : '')) : '') + '" fetchpriority="high">') + '</div><div class="h-sh"></div>' +
      '<div class="wrap"><span class="eyb" data-r>' + esc(P.kick) + '</span>' + (P.hero === 'nome' ? '<div class="giant" style="--gw:' + gw + ';--cw:' + (P.font.cw || .62) + '" aria-hidden="true">' + words(d.n) + '</div>' : '') +
      '<h1 class="disp" style="--hs:' + (P.hero === 'nome' ? 1 : hs) + '">' + words(h1) + '</h1>' + (P.autor ? '<span class="aut" data-r>' + esc(P.autor) + t(', em avaliação no Google') + '</span>' : '') +
      '<p class="lead" data-r>' + esc(P.sub) + '</p><div class="cta" data-r>' + btnWA() + (P.svc.length ? '<a class="btn btn-gh" href="#servicos">' + t('Ver') + ' ' + esc(N.svcT.toLowerCase().replace(/^nossos |^nuestros |^our /, '')) + '</a>' : '') + '</div>' +
      (d.r || P.ag ? '<div class="prova" data-r>' + (d.r ? '<span class="nota">' + stars(d.r) + '<b>' + rating + '</b>' + (d.u ? '<span>' + d.u + t(' avaliações no Google') + '</span>' : '<span>' + t('no Google') + '</span>') + '</span>' : '') + (P.ag ? '<span class="open"' + agAttr + '></span>' : '') + '</div>' : '') +
      '</div>' + '</header>';

    /* aberturas premium (modeladas no MotionSites): mesmo conteúdo real, composição diferente */
    if (/^ms-/.test(P.hero)) {
      var hImg = hVid || '<img src="' + esc(HP) + '"' + srcset + ' alt="' + (real ? esc(d.n + (P.ci ? t(', em ') + P.ci : '')) : '') + '" fetchpriority="high">';
      var hH1 = '<h1 class="disp" style="--hs:' + hs + '">' + words(h1) + '</h1>' + (P.autor ? '<span class="aut" data-r>' + esc(P.autor) + t(', em avaliação no Google') + '</span>' : '');
      var hLead = '<p class="lead" data-r>' + esc(P.sub) + '</p>';
      var hCta = '<div class="cta" data-r>' + btnWA() + (P.svc.length ? '<a class="btn btn-gh" href="#servicos">' + t('Ver') + ' ' + esc(N.svcT.toLowerCase().replace(/^nossos |^nuestros |^our /, '')) + '</a>' : '') + '</div>';
      var hProva = d.r || P.ag ? '<div class="prova" data-r>' + (d.r ? '<span class="nota">' + stars(d.r) + '<b>' + rating + '</b>' + (d.u ? '<span>' + d.u + t(' avaliações no Google') + '</span>' : '<span>' + t('no Google') + '</span>') + '</span>' : '') + (P.ag ? '<span class="open"' + agAttr + '></span>' : '') + '</div>' : '';
      var hEyb = '<span class="eyb" data-r>' + esc(P.kick) + '</span>';
      var gwN = Math.max(4, String(d.n).length);
      hero = {
        'ms-poster': '<header class="hero ms ms-poster"><div class="wrap ms-g"><div class="ms-tx">' + hEyb + hH1 + hLead + hCta + hProva + '</div><figure class="ms-ph" data-r="clip"><div data-px=".08">' + hImg + '</div><figcaption>' + esc(String(P.ci || d.c || '').toUpperCase()) + '</figcaption></figure></div></header>',
        'ms-palavra': '<header class="hero ms ms-palavra"><div class="ms-word" aria-hidden="true" style="--gw:' + gwN + ';--cw:' + (P.font.cw || .62) + '">' + esc(d.n) + '</div><figure class="ms-card" data-r="clip"><div data-px="-.06">' + hImg + '</div></figure><div class="wrap ms-bot"><div>' + hEyb + hH1 + '</div><div>' + hLead + hCta + hProva + '</div></div></header>',
        'ms-janela': '<header class="hero ms ms-janela"><div class="ms-frame"><div data-px=".18">' + hImg + '</div></div><div class="wrap"><div class="ms-glass">' + hEyb + hH1 + hLead + hCta + '</div>' + hProva + '</div></header>',
        'ms-arco': '<header class="hero ms ms-arco"><div class="wrap">' + hEyb + hH1 + hLead + hCta + '<figure class="ms-arch" data-r="clip"><div data-px=".1">' + hImg + '</div></figure>' + hProva + '</div></header>',
        'ms-landing': '<header class="hero ms ms-landing"><div class="wrap"><div class="ms-top"><div>' + hEyb + hH1 + '</div><div>' + hLead + hCta + '</div></div><figure class="ms-wide" data-r="clip"><div data-px=".12">' + hImg + '</div>' + hProva.replace('class="prova"', 'class="prova ms-chip"') + '</figure></div></header>',
      }[P.hero];
    }
    var risco = markSvg(P.nk).replace(/<(path|circle|rect) /g, '<$1 pathLength="1" ');
    /* serviços: toca, marca e a mensagem sai pronta. Barbearia vira quadro; comida vira comanda. */
    var check = '<span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>';
    var itens = '<div class="pick">' + P.svc.map(function (s, i) {
      return '<button type="button" class="pk" aria-pressed="false" data-n="' + esc(s[0]) + '" data-p="' + esc(s[2] || '') + '" data-r' + dl(i % 4) + '>' + (s[3] ? '<img src="' + esc(s[3]) + '" alt="" loading="lazy" width="72" height="72">' : '') + '<span class="tx"><b>' + esc(s[0]) + '</b>' + (s[1] && P.svcReal ? '<small>' + esc(s[1]) + '</small>' : '') + '</span>' + (s[2] ? '<em>' + esc(s[2]) + '</em>' : '') + check + '</button>';
    }).join('') + '</div>';
    if (P.nk === 'barbearia') itens = '<div class="quadro"><div class="poste" aria-hidden="true"><i></i></div>' + itens + '</div>';
    if (P.seg === 'comida') itens = '<div class="mesa">' + itens + '<div class="comanda" aria-live="polite"><h3>' + esc(d.n) + '</h3><ul><li class="vz">' + t('Toque no cardápio para anotar aqui.') + '</li></ul><div class="tt" hidden><span>Total</span><span></span></div></div></div>';
    var services = !P.svc.length ? '' : '<section id="servicos"' + (P.svcReal ? '' : ' class="ex"') + ' data-wa="' + (temWa ? intl : '') + '"' + (SMS ? ' data-sms="1"' : '') + ' data-v="' + esc({ Pedir: 'pedir', Comprar: 'comprar', 'Orçamento': 'um orçamento de' }[N.short] || (/Agendar/.test(N.short) ? 'agendar' : 'saber sobre')) + '" data-z="' + esc(N.cta) + '"><div class="wrap">' +
      '<div class="topo2" data-r>' + sh(N.svcT, t(P.seg === 'comida' ? 'Monte o seu pedido' : 'Toque no que você quer'), (SMS ? 'Your text message is written for you.' : t('A mensagem já sai pronta no WhatsApp.'))).replace(' data-r', '') + (d.bm && d.bm.s ? '<img class="mg sim" data-gira src="' + esc(d.bm.s) + '" alt="">' : risco.replace('class="mk"', 'class="mg"')) + '</div>' + itens +
      (!P.svcReal && !opts.exported ? '<p class="obs">' + (LG === 'en' ? 'Sample list for this type of business. Your real ' + (P.seg === 'comida' ? 'menu' : 'services') + ' and prices go in before launch.' : 'Lista de exemplo do ramo. Os seus ' + (P.seg === 'comida' ? 'pratos' : 'serviços') + ' e preços entram antes de publicar.') + '</p>' : '') + '</div></section>';

    var pratos = P.pratos.length ? '<section id="pratos" class="alt"><div class="wrap">' + sh('', P.pratos.length > 1 ? 'O que os clientes citam' : 'O prato que os clientes citam') + '<div class="pratos">' +
      P.pratos.map(function (p, i) { return '<article data-r' + dl(i) + '><h3 class="disp">' + esc(p.n) + '</h3><p>“' + esc(p.t) + '”</p><small>' + esc(p.a) + ', no Google</small></article>'; }).join('') + '</div></div></section>' : '';

    /* marcas revendidas: cada uma abre o WhatsApp já perguntando por ela */
    var mk = (d.mc || []).filter(function (m) { return m && m[0]; }), LIM = 8, bm = d.bm || {}, sim = function (g) { return bm.s ? '<img class="sim"' + (g ? ' data-gira' : '') + ' src="' + esc(bm.s) + '" alt="">' : ''; }, wmk = function (alt) { return bm.n ? '<img class="wmk" src="' + esc(bm.n) + '" alt="' + esc(alt || '') + '">' : ''; };
    var marcas = mk.length ? '<section id="marcas" class="mcs">' + sim(1) + '<div class="wrap">' + sh('', t('Marcas que você encontra aqui'), temWa ? t('Toque na marca e pergunte o que tem na loja.') : '') + '<ul class="mc" id="lista-marcas">' + mk.map(function (m, i) {
      return '<li' + (i < 4 && mk.length > 3 ? ' class="dq"' : '') + (i >= LIM ? ' hidden style="--k:' + (i - LIM) + '"' : '') + '><a' + (m[1] ? ' class="lg"' : '') + ' href="' + esc(waTxt(t('Olá! Vim pelo site. O que vocês têm da marca ') + m[0] + '?')) + '"' + (temWa && !SMS ? ext : '') + '>' + (m[1] ? '<img src="' + esc(m[1]) + '" alt="' + esc(m[0]) + '">' : esc(m[0])) + '</a></li>';
    }).join('') + '</ul>' + (mk.length > LIM ? '<button type="button" class="btn mais" aria-expanded="false" aria-controls="lista-marcas" data-t="' + t('Ver todas as {n} marcas', { n: mk.length }) + '">' + t('Ver todas as {n} marcas', { n: mk.length }) + '</button>' : '') + '</div></section>' : '';

    /* conversa animada: só a mensagem do visitante */
    var C = LG !== 'pt' ? CONV_LG[LG] : CONV[P.nk] || CONV.generico;
    var conversa = temWa && P.seg !== 'comida' ? '<section id="conversa" class="alt"><div class="wrap conv"><div>' + sh('', C[0], C[1]) + '</div><div class="cel" data-r><header>' + mono + '<span>' + esc(d.n) + '</span></header><div class="bal" aria-hidden="true">' +
      (C[3] ? '<div class="ft" style="--t:.35s">' + (bm.s && P.svcReal && P.svc[0][3] ? '<img src="' + esc(P.svc[0][3]) + '" alt="" loading="lazy">' : risco) + '</div>' : '') + '<div style="--t:' + (C[3] ? 1.3 : .5) + 's">' + esc(C[2]) + '</div></div><a class="env" href="' + waTxt(C[2]) + '"' + (SMS ? '' : ext) + '>' + t(C[3] ? 'Mandar a minha foto' : 'Mandar mensagem') + ICW + '</a></div></div></section>' : '';

    /* galeria: só fotos do próprio negócio */
    var gp = P.galeria.slice(0, 8);
    var gallery = gp.length ? '<section id="galeria"><div class="wrap"><div class="gtop"><h2 class="disp" data-r>' + esc(t(P.nk === 'loja' ? 'No dia a dia' : GAL_T[P.seg])) + '</h2>' + (ig ? '<a class="btn btn-gh sm" href="https://instagram.com/' + esc(ig) + '"' + ext + '>' + ICON.ig + '@' + esc(ig) + '</a>' : '') + '</div><div class="gal g' + gp.length + '">' +
      gp.map(function (u, i) { return '<figure data-r="clip"' + dl(i % 4) + '><img src="' + esc(u) + '" alt="' + esc(d.n + t(', foto ') + (i + 1)) + '" loading="lazy"></figure>'; }).join('') + '</div></div></section>' : '';

    /* equipe: só profissionais reais, com nome e registro quando houver */
    var eq = (d.eq || []).filter(function (x) { return x && x.n; });
    var team = eq.length ? '<section id="equipe" class="alt"><div class="wrap">' + sh('', t(eq.length > 1 ? 'Quem atende' : 'Quem vai te atender')) + '<div class="team">' + eq.map(function (x, i) {
      var ini = String(x.n).split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
      return '<article data-r' + dl(i % 4) + '><figure>' + (x.f ? '<img src="' + esc(x.f) + '" alt="' + esc(x.n) + '" loading="lazy">' : '<span class="t-ini">' + esc(ini) + '</span>') + '</figure><h3>' + esc(x.n) + '</h3>' + (x.c ? '<b>' + esc(x.c) + '</b>' : '') + (x.e ? '<span>' + esc(x.e) + '</span>' : '') + (x.b ? '<p>' + esc(x.b) + '</p>' : '') + '</article>';
    }).join('') + '</div></div></section>' : '';

    /* sobre e diferenciais: só com texto ou foto do negócio */
    var about = P.about.length ? '<section id="sobre"><div class="wrap about' + (P.aboutPh ? '' : ' so') + '">' + (P.aboutPh ? '<figure data-r="clip"><img src="' + esc(P.aboutPh) + '" alt="' + esc(d.n) + '" loading="lazy"></figure>' : '') +
      '<div data-r><h2 class="disp">' + esc(d.n) + '</h2>' + P.about.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div></div></section>' : '';
    var perks = P.perks.length ? '<section id="diferenciais" class="alt"><div class="wrap"><div class="perks">' + P.perks.map(function (p, i) { return '<div class="perk" data-r' + dl(i) + '><h3>' + esc(p[0]) + '</h3><p>' + esc(p[1]) + '</p></div>'; }).join('') + '</div></div></section>' : '';

    /* avaliações reais, com o assunto mais elogiado em destaque */
    var rv = (d.rv || []).filter(function (v) { return v && v.t; }).slice(0, 6);
    var marca = function (t) { var h = esc(t), T = P.temas[0]; if (!T) return h; return h.replace(/[^\s<>&;]+/g, function (w) { return T.re.test(w) ? '<mark>' + w + '</mark>' : w; }); };
    var reviews = rv.length ? '<section id="avaliacoes"><div class="wrap"><div class="sh" data-r><h2 class="disp">' + (P.temas[0] ? 'Elogiam ' + ({ atendimento: 'o atendimento', ambiente: 'o ambiente', profissionais: 'os profissionais', 'preço': 'o preço', 'crianças': 'o cuidado com as crianças', resultado: 'o resultado', comida: 'a comida' })[P.temas[0].t] : t('Nas palavras dos clientes')) + '</h2>' +
      (P.temas.length ? '<div class="tms">' + P.temas.map(function (t) { return '<span>' + t.t.charAt(0).toUpperCase() + t.t.slice(1) + ': <b>' + t.n + ' de ' + (d.rv || []).filter(function (v) { return v && v.t; }).length + '</b> comentários</span>'; }).join('') + '</div>' : '') + '</div><div class="rvs" tabindex="0" role="group" aria-label="' + t('Avaliações de clientes') + '">' +
      rv.map(function (v) { return '<article>' + stars(v.r) + '<q>' + marca(v.t) + '</q><div class="who">' + esc(v.a) + '<small>' + t('Avaliação no Google') + '</small></div></article>'; }).join('') + '</div><div class="pts" aria-hidden="true">' + (rv.length > 1 ? rv.map(function (v, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') : '') + '</div>' +
      '<div class="cta"><a class="btn btn-gh sm" href="' + esc(mapsUrl) + '"' + ext + '>' + t('Ler no Google') + ICON.arrow + '</a></div></div></section>' : '';

    var fim = '<section class="fim"><div class="nm' + (bm.n ? ' im' : '') + '" data-nm aria-hidden="true">' + (bm.n ? [1, 2, 3].map(function () { return wmk() + sim(1); }).join('') : esc(new Array(Math.max(1, Math.ceil(22 / (d.n.length + 3))) + 1).join(d.n + ' · ').slice(0, -3))) + '</div><div class="wrap ln"><p class="st"' + agAttr + '>' + esc(N.ctaF || 'Fale direto com a gente.') + '</p>' + btnWA() + '</div></section>';

    /* contato: a semana desenhada a partir dos horários do Google */
    var sem = '';
    if (P.ag) {
      var todos = [].concat.apply([], P.ag.filter(Boolean)), mi = Math.min.apply(null, todos.map(function (x) { return x[0]; })), ma = Math.max.apply(null, todos.map(function (x) { return x[1]; }));
      if (todos.length) sem = '<div class="sem" data-r data-mi="' + mi + '" data-ma="' + ma + '">' + [1, 2, 3, 4, 5, 6, 0].map(function (i, k) {
        var iv = P.ag[i]; return '<div class="dia" data-d="' + i + '" style="--k:' + k + '"><span>' + DIAS_LG[LG][i].charAt(0).toUpperCase() + DIAS_LG[LG][i].slice(1) + '</span><div class="trk" aria-hidden="true">' + (iv || []).map(function (x) { return '<i style="left:' + ((x[0] - mi) / (ma - mi) * 100).toFixed(1) + '%;width:' + ((x[1] - x[0]) / (ma - mi) * 100).toFixed(1) + '%"></i>'; }).join('') + '</div><span>' +
          (!iv ? '' : !iv.length ? t('Fechado') : iv.map(function (x) { return x[1] - x[0] >= 1440 ? t('24 horas') : hora(x[0]) + t(' às ') + hora(x[1]); }).join('<br>')) + '</span></div>';
      }).join('') + '</div>';
    }
    var contact = '<section id="contato"' + (P.seg === 'fitness' ? ' class="alt"' : '') + '><div class="wrap">' + sh('', t(P.seg === 'fitness' ? 'Que horas você treina?' : P.ag ? 'Quando e onde' : 'Onde fica')) + '<div class="contact"><div>' + sem + '<div data-r>' +
      (d.a ? '<div class="it">' + ICON.pin + '<div><p>' + esc(d.a) + '</p><a class="btn btn-gh sm" style="margin-top:10px" href="' + esc(mapsUrl) + '"' + ext + '>' + t('Traçar rota') + ICON.arrow + '</a></div></div>' : '') +
      (d.t ? '<div class="it">' + ICON.phone + '<p><a href="' + telHref + '">' + esc(d.t) + '</a></p></div>' : '') +
      (ig ? '<div class="it">' + ICON.ig + '<p><a href="https://instagram.com/' + esc(ig) + '"' + ext + '>@' + esc(ig) + '</a></p></div>' : '') + '</div></div>' +
      '<div class="map" data-r="clip"><iframe loading="lazy" title="' + t('Mapa de ') + esc(d.n) + '" src="https://www.google.com/maps?q=' + mapsQ + '&output=embed"></iframe></div></div></div></section>';

    /* assinatura em todo site (usuário, 13/12): "Developed by" + logo da Nexo no fim da página; d.cr = 0 desliga */
    var cr = d.cr !== 0 ? '<a class="nxby" href="https://instagram.com/nexo.digitallbr" target="_blank" rel="noopener" aria-label="Developed by Nexo Digital" style="display:inline-flex;align-items:center;gap:9px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:inherit;text-decoration:none;opacity:.85"><span>Developed by</span><img src="https://eiyago.github.io/leadsite-v2/nexo/nexo-by.webp" width="63" height="22" alt="Nexo Digital" loading="lazy" style="height:22px;width:auto;background:#3628f9;padding:5px 9px;border-radius:7px;box-sizing:content-box;display:block"></a>' : '';
    var footer = '<footer><div class="wrap ft"><div class="f-seal">' + (bm.s ? sim(1) : seal(P, d)) + '</div><div style="flex:1;min-width:150px"><div class="big">' + (wmk(d.n) || esc(d.n)) + '</div><small>' + esc(d.c || '') + (P.ci ? t(' em ') + esc(P.ci) : '') + ' · ' + new Date().getFullYear() + '</small></div>' + cr + '</div></footer>';
    var temPv = !opts.exported && (d.s || d.w || d.qi);
    var querUrl = d.qi ? 'https://ig.me/m/' + esc(String(d.qi).replace(/^@/, '')) : d.w ? 'https://wa.me/' + esc(d.w) + '?text=' + encodeURIComponent(t('Oi! Vi a prévia do site da {n} e quero colocar no ar.', { n: d.n })) : '';
    var nexoLg = '<img class="nx" src="nexo/nexo-previa.png" width="86" height="30" alt="Nexo Digital">';
    var pv = temPv ? '<div class="pv"><span>' + t('Prévia por') + '</span>' + nexoLg + (querUrl ? '<a href="' + querUrl + '"' + ext + '>' + t('Quero no ar') + '</a>' : '') + '</div>' : '';
    /* selo da Nexo no canto inferior esquerdo: só na prévia, some no site efetivado */
    var selo = temPv && querUrl ? '<div class="pv2"><img src="nexo/nexo-simbolo-p.png" width="32" height="32" alt=""><span>' + t('Prévia por Nexo Digital') + '</span><a href="' + querUrl + '"' + ext + '>' + t('Quero no ar') + '</a></div>' : '';
    var intro = '<div class="intro" aria-hidden="true"><div class="ib"><div class="il">' + (bm.s ? sim() : d.lg ? '<img src="' + esc(d.lg) + '" alt="">' : brandMark(P, d)) + '</div><div class="in2">' + (wmk() || esc(d.n)) + '</div></div></div>';
    var barra = '<div class="fwa"><a class="z" href="' + wa + '"' + (temWa && !SMS ? ext : '') + '>' + ICW + '<span aria-live="polite">' + esc(N.cta) + '</span></a>' + (tel ? '<a class="q" href="' + telHref + '" aria-label="' + t('Ligar') + '">' + ICON.phone + '</a>' : '') + (d.a ? '<a class="q" href="' + esc(mapsUrl) + '"' + ext + ' aria-label="' + t('Traçar rota') + '">' + ICON.pin + '</a>' : '') + '</div>';

    if (STD) services = P.svc.length ? '<section id="servicos"' + (P.svcReal ? '' : ' class="ex"') + '><div class="wrap">' + sh(N.svcT, t(P.seg === 'comida' ? 'O que servimos' : 'O que fazemos'), temWa && typeof NX_PED !== 'undefined' ? NX_PED.dica(LG, SMS) : '') + '<ul class="slist">' + P.svc.map(function (s) {
      var dentro = '<b>' + esc(s[0]) + '</b>' + (s[1] && P.svcReal ? '<small>' + esc(s[1]) + '</small>' : '') + (s[2] ? '<em>' + esc(s[2]) + '</em>' : '');
      if (!temWa || typeof NX_PED === 'undefined') return '<li>' + dentro + '</li>';
      var m = NX_PED.srv(s[0], { Pedir: 'pedir', Comprar: 'comprar', 'Orçamento': 'orcar' }[N.short] || (/Agendar|Book|Reserv/.test(N.short) ? 'agendar' : /Order/.test(N.short) ? 'pedir' : /Quote|Presupuesto/i.test(N.short) ? 'orcar' : 'saber'), LG);
      return '<li class="tq"><a href="' + esc(waTxt(m.msg)) + '"' + (SMS ? '' : ext) + '><span>' + dentro + '</span><i>' + esc(m.b) + '</i></a></li>';
    }).join('') + '</ul><div class="cta">' + btnWA() + (ig ? '<a class="btn btn-gh" href="https://instagram.com/' + esc(ig) + '"' + ext + '>' + ICON.ig + '<span>Instagram</span></a>' : '') + '</div></div></section>' : '';
    if (STD) intro = '';
    /* em todo site (usuário, 16/12): jornada animada do ramo, perguntas e pedido guiado */
    var escu = 1, nomes = P.svc.map(function (s) { return s[0]; }), hT = { pt: 'fechado', en: 'closed', es: 'cerrado' }[LG];
    var horT = P.ag ? [1, 2, 3, 4, 5, 6, 0].map(function (i) { var iv = P.ag[i]; return iv ? DIAS_LG[LG][i] + ' ' + (iv.length ? iv.map(function (x) { var f = function (m) { m = m % 1440; return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); }; return f(x[0]) + '–' + f(x[1]); }).join(', ') : hT) : ''; }).filter(Boolean).join(' · ') : '';
    var jornada = typeof NX_JOR !== 'undefined' ? NX_JOR.html({ lg: LG, nk: d.jk || P.nk, ac: P.pal.ac, escuro: escu, cls: 'disp', wa: temWa ? wa : '', ic: ICW }) : '';
    var perguntas = typeof NX_JOR !== 'undefined' ? NX_JOR.faq({ lg: LG, loc: d.a, hor: horT, cls: 'disp', ac: P.pal.ac, escuro: escu }) : '';
    var pedido = typeof NX_PED !== 'undefined' ? NX_PED.html({ lg: LG, escuro: escu, wa: temWa ? wa : '', svcs: nomes, ac: P.pal.ac, cls: 'disp', ic: ICW }) : '';
    var SECS = { jornada: jornada, perguntas: perguntas, pedido: pedido, hero: hero, services: services, marcas: marcas, pratos: pratos, conversa: conversa, team: team, gallery: gallery, about: about, reviews: reviews, perks: perks, fim: fim, contact: contact };
    var links = [['marcas', t('Marcas'), marcas], ['servicos', N.svcT, services], ['galeria', t('Fotos'), gallery], ['equipe', t('Equipe'), team], ['avaliacoes', t('Avaliações'), reviews], ['contato', t('Horários e local'), contact]].filter(function (x) { return x[2]; }).map(function (x) { return '<a href="#' + x[0] + '">' + esc(x[1]) + '</a>'; }).join('');
    var body = intro + '<a class="skip" href="#' + (services ? 'servicos' : 'contato') + '">' + t('Pular para o conteúdo') + '</a><div class="prog"></div>' + pv + '<nav class="nav" aria-label="' + t('Principal') + '"><div class="wrap"><a class="logo" href="#">' + (wmk(d.n) || mono + '<span>' + esc(d.n) + '</span>') + '</a><div class="links">' + links + '</div>' + btnWA(SMS ? 'Text us' : 'WhatsApp', 'sm') +
      '<button class="burger" aria-label="' + t('Abrir o menu') + '" aria-expanded="false"><i></i><i></i></button></div></nav><div class="mnav">' + links + '<div class="cta">' + btnWA() + '</div></div>' +
      '<main>' + ORDEM[P.seg].reduce(function (a, k) { if (k === 'fim') a.push('perguntas', 'pedido'); a.push(k); if (k === 'services') a.push('jornada'); return a; }, []).filter(function (k) { return !STD || ['hero', 'services', 'jornada', 'gallery', 'about', 'reviews', 'perguntas', 'pedido', 'fim', 'contact'].indexOf(k) >= 0; }).map(function (k) { return SECS[k] || ''; }).join('') + '</main>' + footer + barra + selo + '<button class="lb" aria-label="' + t('Fechar foto') + '"><img alt=""></button>';

    var title = d.n + (d.c ? ' | ' + d.c : '') + (P.ci ? t(' em ') + P.ci : ''), desc = P.sub + (rating && d.u ? t(' Nota {r} em {u} avaliações no Google.', { r: LG === 'en' ? String(d.r) : rating, u: d.u }) : '');
    var DIA = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], hm = function (m) { m = m >= 1440 ? (m === 1440 ? 1439 : m - 1440) : m; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
    var ld = { '@context': 'https://schema.org', '@type': TIPO_LD[P.nk] || 'LocalBusiness', name: d.n, telephone: intl ? '+' + intl : tel || undefined, address: d.a || undefined, image: real ? HP : undefined, logo: d.lg || undefined, url: opts.url || undefined, hasMap: d.m || undefined, sameAs: ig ? ['https://instagram.com/' + ig] : undefined };
    if (P.ag) ld.openingHoursSpecification = [].concat.apply([], P.ag.map(function (iv, i) { return (iv || []).map(function (x) { return { '@type': 'OpeningHoursSpecification', dayOfWeek: DIA[i], opens: hm(x[0]), closes: hm(x[1]) }; }); }));
    if (d.r && d.u) ld.aggregateRating = { '@type': 'AggregateRating', ratingValue: d.r, reviewCount: d.u };

    /* modelo Pro Motion (js/site-pro.js): mesmo conteúdo, mesmos links (rastreio e painel do proprietário iguais), outro layout */
    if (d.pro && typeof LS_PRO !== 'undefined') /* usuário, 13/12: o modelo Pro também vale no Standard */ return LS_PRO.render({ d: d, P: P, N: N, LG: LG, esc: esc, opts: opts, wa: wa, waTxt: waTxt, telHref: telHref, mapsUrl: mapsUrl, mapsQ: mapsQ, ig: ig, ICW: ICW, SMS: SMS, temWa: temWa, ICON: ICON, iniciais: iniciais(d), pv: pv, selo: selo, cr: cr, title: title, desc: desc, ld: JSON.stringify(ld).replace(/</g, '\\u003c'), favicon: favicon(P, d) });
    return '<!doctype html><html lang="' + ({ pt: 'pt-BR', es: 'es', en: 'en' })[LG] + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
      '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '">' + (opts.exported ? '' : '<meta name="robots" content="noindex">') +
      '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:image" content="' + esc(HP) + '"><meta name="theme-color" content="' + P.pal.bg + '">' + favicon(P, d) +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?' + P.font.q + '&display=swap"><style>' + css(P) + '</style>' +
      '<noscript><style>[data-r]{opacity:1!important;transform:none!important;clip-path:none!important}.w,.trk i{transform:none!important}.fwa{transform:none!important}</style></noscript>' +
      (STD ? '<style>' + CSS_STD + '</style>' : '<style>' + CSS_PREM + (/^ms-/.test(P.hero) ? CSS_MS + CSS_MSX : '') + '</style>') + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script></head><body class="' + (STD ? 'std' : 'prem' + (/^ms-/.test(P.hero) ? ' msx' : '')) + (temPv ? ' tem-pv' : '') + '"' + (LG !== 'pt' ? ' data-tx="' + esc(JSON.stringify(TX_RUN())) + '"' : '') + '>' + body +
      '<script>(' + boot.toString() + ')()</script></body></html>';
  }

  /* ---------- runtime (autocontido: vai junto no site exportado) ---------- */
  function boot() {
    var q = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }, $ = function (s) { return document.querySelector(s); };
    var X = { lg: 'pt', ma: 'Abrir o menu', mf: 'Fechar o menu', menos: 'Ver menos', env: 'Enviar', it1: 'item', itn: 'itens', msg: '', vz: 'Toque no cardápio para anotar aqui.', a24: 'Aberto 24 horas', ag: 'Aberto agora, até ', ab: 'Abre ', hj: 'hoje', am: 'amanhã', as: ' às ', dias: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] };
    try { var tx = JSON.parse(document.body.getAttribute('data-tx') || '{}'); for (var kx in tx) X[kx] = tx[kx]; } catch (e) { /* fica em português */ }
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, B = document.body;
    if (B.classList.contains('prem') && !reduce) { var tk = 0; addEventListener('scroll', function () { if (tk) return; tk = requestAnimationFrame(function () { tk = 0; var hb = document.querySelector('.h-bg img'); if (!hb) return; var y = Math.min(scrollY, innerHeight); hb.style.translate = '0 ' + (y * .22).toFixed(1) + 'px'; }); }, { passive: true }); }
    /* foto fora do ar: some, sem deixar buraco */
    q('img').forEach(function (im) { var f = function () { var x = im.closest('.gal figure,.about figure'); if (x) x.remove(); else if (im.closest('.pk')) im.remove(); else if (im.closest('.mc')) { x = im.parentNode; x.classList.remove('lg'); x.textContent = im.alt; } else if (im.closest('.mono')) im.closest('.mono').classList.remove('has-img'); else im.style.visibility = 'hidden'; }; if (im.complete && im.src && !im.naturalWidth && im.loading !== 'lazy') f(); else im.addEventListener('error', f); });
    /* abertura só na primeira visita */
    var intro = $('.intro');
    if (intro) { var visto = false; try { var ch = 'lsi' + location.pathname + location.search; visto = sessionStorage.getItem(ch); sessionStorage.setItem(ch, 1); } catch (e) { /* sem storage */ } if (reduce || visto) intro.remove(); else setTimeout(function () { intro.remove(); }, 1800); }
    /* o topo só aparece com a fonte carregada (no máximo 1,7s): evita o título trocar de altura na cara do visitante */
    var ht = $('.hero .wrap'), lk = $('link[href*="fonts.googleapis"]'), feito = false, t0 = Date.now(), minimo = intro && intro.isConnected ? 950 : 60;
    var mostra = function () { if (feito) return; feito = true; setTimeout(function () { if (ht) ht.style.visibility = ''; B.classList.add('ready'); }, Math.max(0, minimo - (Date.now() - t0))); };
    var fontes = function () { if (ht) void ht.offsetHeight; if (document.fonts && document.fonts.ready) document.fonts.ready.then(mostra); else mostra(); };
    if (ht) ht.style.visibility = 'hidden';
    if (!lk || lk.sheet) fontes(); else { lk.addEventListener('load', fontes); lk.addEventListener('error', mostra); }
    setTimeout(mostra, 1700);
    /* entradas ao rolar */
    var alvo = q('[data-r]');
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -7% 0px' }); alvo.forEach(function (x) { io.observe(x); }); } else alvo.forEach(function (x) { x.classList.add('in'); });
    /* rolagem: progresso, barra de ação, nome gigante */
    var nav = $('.nav'), bar = $('.prog'), fw = $('.fwa'), nm = $('[data-nm]'), hero = $('.hero'), hb = $('.h-bg'), gira = q('[data-gira]'), px = q('[data-px]'), tick = false, sel = [];
    function frame() {
      tick = false; var y = window.scrollY, H = innerHeight, h = document.documentElement.scrollHeight - H;
      if (nav) nav.classList.toggle('on', y > 40); if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
      if (fw) fw.classList.toggle('on', sel.length > 0 || y > (hero ? hero.offsetHeight * .6 : 300));
      if (reduce) return;
      if (hb && y < H) hb.style.transform = 'translate3d(0,' + (y * .22).toFixed(1) + 'px,0)';
      if (y < H) px.forEach(function (p) { p.style.transform = 'translate3d(0,' + (y * p.dataset.px).toFixed(1) + 'px,0) scale(1.08)'; });
      gira.forEach(function (g) { g.style.transform = 'rotate(' + (y * .12).toFixed(1) + 'deg)'; });
      if (nm) { var r = nm.getBoundingClientRect(); if (r.top < H && r.bottom > 0) { var p = 1 - r.top / H, sobra = Math.max(nm.offsetWidth - innerWidth * .84, innerWidth * .1); nm.style.transform = 'translate3d(' + (innerWidth * .08 - p * sobra).toFixed(1) + 'px,0,0)'; } }
    }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(frame); } }, { passive: true }); addEventListener('resize', frame); frame();
    /* menu */
    var b = $('.burger'), menu = function (on) { B.classList.toggle('menu', on); b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', on ? X.mf : X.ma); };
    if (b) { b.addEventListener('click', function () { menu(!B.classList.contains('menu')); }); q('.mnav a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); }); }
    /* marcas: abre e fecha a lista completa */
    var mais = $('.mais'); if (mais) mais.addEventListener('click', function () { var ab = mais.getAttribute('aria-expanded') !== 'true', ls = q('.mc li').slice(8); ls.forEach(function (l) { l.hidden = !ab; l.classList.toggle('novo', ab); }); mais.setAttribute('aria-expanded', ab); mais.textContent = ab ? X.menos : mais.dataset.t; if (!ab) $('#marcas').scrollIntoView({ block: 'start' }); frame(); });
    /* montar o pedido */
    var sv = $('#servicos'), z = $('.fwa .z'), com = $('.comanda'), base = z && z.getAttribute('href');
    var preco = function (t) { if (X.lg !== 'pt') return null; // fora do Brasil não soma preço (moeda varia)
       var m = String(t).replace(/\./g, '').match(/^\s*R?\$?\s*(\d+)(?:,(\d{2}))?\s*$/); return m ? +m[1] + (+(m[2] || 0)) / 100 : null; }, rs = function (v) { return 'R$ ' + v.toFixed(2).replace('.', ',').replace(',00', ''); };
    if (sv && z) q('.pk').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var on = bt.getAttribute('aria-pressed') !== 'true'; bt.setAttribute('aria-pressed', on);
        if (on) sel.push(bt); else sel.splice(sel.indexOf(bt), 1);
        if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) { /* sem vibração */ }
        var nomes = sel.map(function (x) { return x.dataset.n; }), ps = sel.map(function (x) { return preco(x.dataset.p); }), soma = ps.length && ps.every(function (v) { return v != null; }) ? ps.reduce(function (a, c) { return a + c; }, 0) : null;
        z.querySelector('span').textContent = sel.length ? X.env + ' ' + sel.length + ' ' + (sel.length > 1 ? X.itn : X.it1) + (soma != null ? ', ' + rs(soma) : '') : sv.dataset.z;
        if (sv.dataset.wa) z.href = sel.length ? (sv.dataset.sms ? 'sms:+' + sv.dataset.wa + '?&body=' : 'https://wa.me/' + sv.dataset.wa + '?text=') + encodeURIComponent((X.msg || 'Olá! Vim pelo site e quero ' + sv.dataset.v + ': ') + nomes.join(', ') + '.') : base;
        z.classList.remove('bate'); void z.offsetWidth; z.classList.add('bate');
        if (com) {
          var ul = com.querySelector('ul'), tt = com.querySelector('.tt'), li = function (x) { var l = document.createElement('li'), s1 = document.createElement('span'), s2 = document.createElement('span'); l._b = x; s1.textContent = x.dataset.n; s2.textContent = x.dataset.p; l.appendChild(s1); l.appendChild(s2); return l; };
          if (on) { if (sel.length === 1) ul.textContent = ''; ul.appendChild(li(bt)); } else Array.prototype.slice.call(ul.children).forEach(function (l) { if (l._b === bt) l.remove(); });
          if (!sel.length) { var v = document.createElement('li'); v.className = 'vz'; v.textContent = X.vz; ul.appendChild(v); }
          tt.hidden = soma == null; tt.style.display = soma == null ? 'none' : ''; if (soma != null) tt.lastChild.textContent = rs(soma);
        }
        frame();
      });
    });
    if (com) com.querySelector('.tt').style.display = 'none';
    /* avaliações: pontos acompanham o arrasto */
    var rvs = $('.rvs'), pts = q('.pts i');
    if (rvs && rvs.scrollWidth <= rvs.clientWidth + 4) $('.pts').remove();
    else if (rvs && pts.length) rvs.addEventListener('scroll', function () { var m = rvs.scrollWidth - rvs.clientWidth, k = m > 4 ? Math.round(rvs.scrollLeft / m * (pts.length - 1)) : 0; pts.forEach(function (p, i) { p.classList.toggle('on', i === k); }); }, { passive: true });
    /* foto ampliada */
    var lb = $('.lb'); q('.gal figure').forEach(function (f) { f.addEventListener('click', function () { lb.querySelector('img').src = f.querySelector('img').src; lb.classList.add('on'); }); });
    if (lb) { lb.addEventListener('click', function () { lb.classList.remove('on'); }); addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('on'); }); }
    /* aberto agora / quando abre, calculado dos horários reais */
    var hora = function (m) { m = m % 1440; var x = m % 60, h = Math.floor(m / 60), mm = ('0' + x).slice(-2); return X.lg === 'en' ? (h % 12 || 12) + (x ? ':' + mm : '') + (h < 12 ? 'am' : 'pm') : X.lg === 'es' ? h + ':' + mm : h + 'h' + (x ? mm : ''); }, NOME = X.dias;
    var now = new Date(), dia = now.getDay(), min = now.getHours() * 60 + now.getMinutes();
    q('[data-ag]').forEach(function (el) {
      var ag; try { ag = JSON.parse(el.dataset.ag); } catch (e) { return; }
      var t = '', on = false, i, iv;
      (ag[dia] || []).forEach(function (x) { if (min >= x[0] && min < x[1]) { on = true; t = x[1] - x[0] >= 1440 ? X.a24 : X.ag + hora(x[1]); } });
      (ag[(dia + 6) % 7] || []).forEach(function (x) { if (!on && min + 1440 < x[1]) { on = true; t = X.ag + hora(x[1]); } });
      for (i = 0; i < 8 && !t; i++) { iv = (ag[(dia + i) % 7] || []).filter(function (x) { return i || x[0] > min; })[0]; if (iv) t = X.ab + (i === 0 ? X.hj : i === 1 ? X.am : NOME[(dia + i) % 7]) + X.as + hora(iv[0]); }
      if (!t) return; el.textContent = t + (el.classList.contains('st') ? '.' : ''); el.classList.add(on ? 'is-on' : 'is-off');
    });
    q('.sem').forEach(function (s) { var l = s.querySelector('[data-d="' + dia + '"]'), a = +s.dataset.mi, z2 = +s.dataset.ma; if (!l) return; l.classList.add('hj'); if (min >= a && min <= z2) { var u = document.createElement('u'); u.style.left = ((min - a) / (z2 - a) * 100) + '%'; l.querySelector('.trk').appendChild(u); } });
  }

  /* imagens usadas (para embutir no site efetivado) */
  function images(d) { var P = plan(d); return P.photos.slice(0, 6); }


  /* ---------- validação antes de publicar: aponta o que falta e o que não é real ---------- */
  function validar(d) {
    var P = plan(d), out = [];
    var add = function (nivel, campo, msg) { out.push({ nivel: nivel, campo: campo, msg: msg }); };
    var tel = String(d.t || '').replace(/\D/g, '');
    if (tel.length < 10) add('bloqueia', 'telefone', 'WhatsApp/telefone inválido: o botão principal não funcionaria.');
    if (!d.lg) add('aviso', 'logo', 'Sem logo oficial: o site usa um monograma com as iniciais. Cole a logo real se existir.');
    var own = (d.ph || []).filter(Boolean);
    if (!own.length) add('aviso', 'fotos', 'Nenhuma foto real: a capa é ilustrativa e não há galeria.');
    else if (own.length < 4) add('aviso', 'fotos', 'Só ' + own.length + ' foto(s) real(is): a galeria só aparece a partir de 4.');
    var vistos = {}, dup = 0; own.forEach(function (u) { var k = String(u).split('?')[0]; if (vistos[k]) dup++; vistos[k] = 1; });
    if (dup) add('aviso', 'fotos', dup + ' foto(s) repetida(s) na lista.');
    if (!P.svcReal) add('bloqueia', 'servicos', 'Serviços são exemplos do segmento, não confirmados com o negócio. Edite a lista antes de efetivar.');
    if (!d.hl) add('aviso', 'textos', 'Título montado com a avaliação ou a nota do Google. Se a empresa tiver um slogan, use.');
    if (!d.ab && !d.es) add('aviso', 'textos', 'Sem texto "Sobre": a seção não aparece. Escreva a história real.');
    (d.eq || []).forEach(function (x, i) { if (x && !x.n) add('bloqueia', 'equipe', 'Profissional ' + (i + 1) + ' sem nome.'); if (x && x.n && !x.f) add('aviso', 'equipe', x.n + ' sem foto: aparece só com as iniciais.'); });
    if (!d.a) add('aviso', 'contato', 'Sem endereço: o mapa vai buscar só pelo nome.');
    var N0 = P.N || {}, norm = function (t) { return String(t || '').toLowerCase().replace(/\s+/g, ' ').trim(); };
    if (d.hl && (N0.heads || []).some(function (h) { return norm(h.replace(/\{\w+\}/g, '')) === norm(d.hl); })) add('aviso', 'textos', 'Título igual ao modelo do segmento: escreva um da empresa.');
    if (d.sub && (N0.subs || []).some(function (h) { return norm(h) === norm(d.sub); })) add('aviso', 'textos', 'Frase do topo igual ao modelo do segmento.');
    if (d.lg && own.some(function (u) { return String(u).split('?')[0] === String(d.lg).split('?')[0]; })) add('aviso', 'fotos', 'A logo está repetida na galeria de fotos.');
    if ((d.sv || []).some(function (x) { return x && /lorem|exemplo|xxx|teste/i.test(x.join(' ')); })) add('bloqueia', 'servicos', 'Serviço com texto de exemplo/teste.');
    if (/lorem|exemplo|xxx|\{\w+\}/i.test([d.hl, d.sub, d.ab].join(' '))) add('bloqueia', 'textos', 'Texto com marcador de exemplo ({...}, lorem, xxx).');
    if (d.r && !(d.rv && d.rv.length)) add('aviso', 'avaliacoes', 'Nota do Google sem avaliações escritas.');
    own.concat(d.lg ? [d.lg] : []).forEach(function (u) { if (!/^(https?:|data:|img\/)/.test(u)) add('bloqueia', 'fotos', 'Endereço de imagem inválido: ' + String(u).slice(0, 60)); });
    return out;
  }

  /* IDENTIDADE AUTOMÁTICA: lê a logo e devolve a cor mais marcante da marca (ignora branco, preto e cinza).
     Só funciona com imagem do mesmo domínio ou com CORS liberado (as logos do banco de mídia ficam em img/l/). */
  function corDaLogo(url) {
    return new Promise(function (ok) {
      if (!url) return ok(null);
      var im = new Image(); im.crossOrigin = 'anonymous';
      var fim = setTimeout(function () { ok(null); }, 2500);
      im.onerror = function () { clearTimeout(fim); ok(null); };
      im.onload = function () {
        clearTimeout(fim);
        try {
          var c = document.createElement('canvas'), W = 64, H = 64; c.width = W; c.height = H;
          var x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H);
          var px = x.getImageData(0, 0, W, H).data, baldes = {};
          for (var i = 0; i < px.length; i += 4) {
            if (px[i + 3] < 200) continue;
            var r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
            var sat = mx ? (mx - mn) / mx : 0;
            if (sat < 0.28 || mx < 50 || (mx > 245 && mn > 225)) continue; // pula branco, preto e cinza
            var k = (r >> 4) + '-' + (g >> 4) + '-' + (b >> 4);
            var e = baldes[k] || (baldes[k] = { n: 0, r: 0, g: 0, b: 0, s: 0 });
            e.n++; e.r += r; e.g += g; e.b += b; e.s += sat;
          }
          var melhor = null;
          Object.keys(baldes).forEach(function (k) { var e = baldes[k], p = e.n * (0.5 + e.s / e.n); if (!melhor || p > melhor.p) melhor = { p: p, e: e }; });
          if (!melhor || melhor.e.n < 12) return ok(null);
          var e2 = melhor.e, h = function (v) { return ('0' + Math.round(v / e2.n).toString(16)).slice(-2); };
          ok('#' + h(e2.r) + h(e2.g) + h(e2.b));
        } catch (err) { ok(null); } /* imagem de outro domínio sem CORS: mantém a paleta do segmento */
      };
      im.src = url;
    });
  }


  /* NEXO SIGNATURE MOTION (usuário, 13/12): assinatura de movimento de todo site da Nexo.
     Desde 16/12 vale completa para todos, inclusive o Standard. Base: cortina de abertura com o nome, títulos que sobem palavra por palavra, fotos que se revelam,
     números que contam até o valor REAL, botões com micro-resposta. Completa: + parallax nas
     fotos e fechamento de seção com profundidade. Não mexe no que já anima (cada modelo tem a sua entrada),
     só transform/opacity/clip-path, desligada em "reduzir movimento". */
  function nxMotion() {
    if (window.__nxm) return; window.__nxm = 1;
    var B = document.body, R = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var full = B.classList.contains('prem') || B.classList.contains('std') || B.dataset.nxm === 'completo' || !!document.querySelector('.nxf,.pft');
    B.classList.add('nxm', full ? 'nxm-c' : 'nxm-l');
    /* rolagem suave (skill scrolltide-ai-studio, padrão engine: Lenis lerp .09): só com mouse, nunca no celular nem com 'menos movimento'.
       Vem do próprio site da Nexo; se não carregar, a página rola normal. Um modelo pode recusar com data-nx-nolenis no body */
    try { if (!R && matchMedia('(pointer: fine)').matches && !window.Lenis && !B.hasAttribute('data-nx-nolenis')) { var ls = document.createElement('script'); ls.src = 'https://eiyago.github.io/leadsite-v2/js/vendor/lenis.min.js?v=1311'; ls.onload = function () { try { window.__nxLenis = new Lenis({ lerp: .09, smoothWheel: true, wheelMultiplier: .9, anchors: true, allowNestedScroll: true, autoRaf: true }); } catch (e) { } }; document.head.appendChild(ls); } } catch (e) { }
    if (R || !('IntersectionObserver' in window)) return;
    var quieto = function (el) { // já tem animação própria? então não mexe
      if (el.closest('.intro,.nxw,nav,.nav,.fwa,.pv,.pv2,.nxm-cv') || el.matches('[data-r],.rv,.rvl,.rvr,[data-a],[data-tilt],.reveal')) return false; // o bloco pode entrar pelo modelo; a palavra/foto ganha o detalhe Nexo
      var cs = getComputedStyle(el); return +cs.opacity === 1 && cs.transform === 'none' && cs.animationName === 'none' && !/clip|mask/.test(el.className || '');
    };
    var vis = function (el) { var r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; var t = e.target; io.unobserve(t); t.classList.add('nxm-in'); if (t._conta) t._conta(); }); }, { rootMargin: '0px 0px -8% 0px' });
    /* 1. cortina de abertura (só se o modelo não tem a sua, só na 1ª visita da sessão) */
    var ch = 'nxm' + location.pathname + location.search, ja = false; try { ja = sessionStorage.getItem(ch); sessionStorage.setItem(ch, 1); } catch (e) { /* sem storage */ }
    if (!ja && !document.querySelector('.intro,#intro,.loader,.preloader') && scrollY < 50) {
      var nome = ((document.querySelector('meta[property="og:site_name"]') || {}).content || document.title.split(/[—|·-]/)[0] || '').trim().slice(0, 40);
      var cv = document.createElement('div'); cv.className = 'nxm-cv'; cv.setAttribute('aria-hidden', 'true'); cv.innerHTML = '<span></span><i></i>'; cv.firstChild.textContent = nome; B.appendChild(cv);
      setTimeout(function () { cv.remove(); }, 1500);
    }
    /* 2. títulos: palavra por palavra (só texto simples; título com destaque interno sobe inteiro) */
    [].forEach.call(document.querySelectorAll('h2,h3.nxm-t,section h1'), function (h, n) {
      if (!quieto(h) || vis(h) && n === 0) return;
      var simples = [].every.call(h.childNodes, function (x) { return x.nodeType === 3 || x.nodeName === 'BR'; });
      if (simples && h.textContent.trim().split(/\s+/).length <= 14) {
        var i = 0; h.innerHTML = [].map.call(h.childNodes, function (x) { return x.nodeName === 'BR' ? '<br>' : x.textContent.split(/(\s+)/).map(function (w) { return /^\s+$/.test(w) || !w ? w : '<span class="nxm-w"><span style="transition-delay:' + (i++ * 55) + 'ms">' + w.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }) + '</span></span>'; }).join(''); }).join('');
        h.classList.add('nxm-h');
      } else h.classList.add('nxm-h1');
      io.observe(h);
    });
    /* 3. fotos: revelação de baixo para cima, com a foto assentando (escala) */
    [].forEach.call(document.querySelectorAll('main img,section img,figure img'), function (im) {
      var box = im.parentElement; if (!box || im.width < 120 || !quieto(im) || !quieto(box) || vis(im)) return;
      im.classList.add('nxm-img'); io.observe(im);
    });
    /* 4. grupos de cartões: entram em cascata */
    [].forEach.call(document.querySelectorAll('ul,ol,.grid,.cards,[class*="grid"]'), function (g) {
      var k = [].filter.call(g.children, function (c) { return /^(LI|ARTICLE|DIV|FIGURE|A)$/.test(c.nodeName) && c.offsetHeight > 60; });
      if (k.length < 3 || k.length > 12 || !quieto(g) || vis(g)) return;
      k.forEach(function (c, i) { if (!quieto(c)) return; c.classList.add('nxm-card'); c.style.transitionDelay = (i % 4) * 80 + 'ms'; io.observe(c); });
    });
    /* 5. números de destaque contam até o valor real (o texto final é exatamente o original) */
    [].forEach.call(document.querySelectorAll('b,strong,span,div,p,dt,dd,em'), function (el) {
      if (el.children.length) return; var t = el.textContent.trim(), m = t.match(/^(\D{0,3}?)(\d{1,3}(?:[.,]\d{3})*|\d+)([.,]\d{1,2})?(\D{0,6})$/);
      if (!m || parseFloat(getComputedStyle(el).fontSize) < 26 || vis(el)) return;
      var sep = m[3] ? m[3][0] : '', dec = m[3] ? m[3].length - 1 : 0, mil = /[.,]/.test(m[2]) ? m[2].replace(/\d/g, '')[0] : '', alvo = parseFloat(m[2].replace(/[.,]/g, '') + (m[3] ? '.' + m[3].slice(1) : ''));
      if (!(alvo > 0)) return;
      el.classList.add('nxm-num'); el.style.minWidth = el.getBoundingClientRect().width + 'px';
      el._conta = function () { var t0 = performance.now(), D = 1300; (function f(now) { var p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3), v = alvo * e, s = v.toFixed(dec).split('.'); var int = s[0]; if (mil) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, mil); el.textContent = p < 1 ? m[1] + int + (dec ? sep + s[1] : '') + m[4] : t; if (p < 1) requestAnimationFrame(f); })(t0); };
      io.observe(el);
    });
    /* 8. profundidade no topo: o fundo anda pouco, o texto (que está na frente) anda mais; com o mouse e com a rolagem.
       Usa as propriedades translate/scale, que somam com o transform do modelo em vez de brigar com ele. Modelos com cena própria ficam de fora. */
    var hr = [].filter.call(document.querySelectorAll('header,body > section,main > section'), function (s) { return s.offsetHeight > innerHeight * .6 && s.getBoundingClientRect().top + scrollY < innerHeight * .3; })[0];
    if (hr && !hr.matches('.hx') && !hr.querySelector('[data-par]')) {
      var bg = [].filter.call(hr.querySelectorAll('img,video'), function (m) { return getComputedStyle(m).position === 'absolute' && m.offsetWidth >= hr.offsetWidth * .95 && m.offsetHeight >= hr.offsetHeight * .9 && (getComputedStyle(hr).overflow !== 'visible' || getComputedStyle(m.parentElement).overflow !== 'visible'); })[0];
      var h1 = hr.querySelector('h1'), tx = h1 && h1.parentElement !== hr ? h1.parentElement : null, fino = matchMedia('(hover:hover) and (pointer:fine)').matches;
      if (bg) {
        bg.style.scale = '1.05'; var ax = 0, ay = 0, bx = 0, by = 0, sy = 0, lig = 0;
        var prof = function () { var H = innerHeight, al = Math.min(1, scrollY / H); bx += (ax - bx) * .08; by += (ay - by) * .08; sy += (al - sy) * .2; if (Math.abs(al - sy) < .001) sy = al;
          bg.style.translate = (-bx * 9).toFixed(2) + 'px ' + (-by * 7 + sy * H * .1).toFixed(2) + 'px'; if (tx) tx.style.translate = (bx * 6).toFixed(2) + 'px ' + (by * 4 - sy * H * .05).toFixed(2) + 'px';
          if (sy !== al || Math.abs(ax - bx) + Math.abs(ay - by) > .004) requestAnimationFrame(prof); else lig = 0; };
        var liga = function () { if (!lig && scrollY < innerHeight * 1.2) { lig = 1; requestAnimationFrame(prof); } };
        addEventListener('scroll', liga, { passive: true });
        if (fino) hr.addEventListener('pointermove', function (e) { ax = e.clientX / innerWidth * 2 - 1; ay = e.clientY / innerHeight * 2 - 1; liga(); });
      }
    }
    /* 9. o texto do "Sobre" acende palavra por palavra com a rolagem (legível desde o começo, nunca some) */
    var ab = [].filter.call(document.querySelectorAll('#sobre p'), function (p) { return !p.children.length && p.textContent.trim().length > 80 && p.textContent.length < 700; })[0];
    if (ab && !vis(ab)) {
      ab.innerHTML = ab.textContent.trim().split(/\s+/).map(function (w) { return '<span class="nxm-lz">' + w.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }) + '</span>'; }).join(' ');
      var lz = [].slice.call(ab.children), tl = 0, acende = function () { tl = 0; var r = ab.getBoundingClientRect(); if (r.top > innerHeight) return; var n = Math.round(Math.max(0, Math.min(1, (innerHeight * .88 - r.top) / (r.height + innerHeight * .28))) * lz.length); lz.forEach(function (w, i) { w.classList.toggle('on', i < n); }); };
      addEventListener('scroll', function () { if (!tl) tl = requestAnimationFrame(acende); }, { passive: true }); acende();
    }
    if (!full) return;
    /* 6. completa: parallax suave nas fotos grandes e seção que "fecha" com profundidade ao sair */
    var px = [].filter.call(document.querySelectorAll('section img,figure img'), function (im) { var b = im.parentElement; return im.offsetHeight > 220 && b && getComputedStyle(b).overflow === 'hidden' && quieto(im); });
    px.forEach(function (im) { im.classList.add('nxm-px'); });
    var secs = [].filter.call(document.querySelectorAll('body > section, main > section'), function (s) { return s.offsetHeight > innerHeight * .6 && !s.querySelector('.fwa,.nav,[style*="fixed"]') && quieto(s); }).slice(0, 12);
    /* 7. "Como funciona": uma linha que se desenha com a rolagem e um ponto que percorre os passos (padrão "drawn path", Scrolltide, MIT) */
    var rotas = [].filter.call(document.querySelectorAll('.sp ol:not(.svl),[data-nxm-path]'), function (ol) { return ol.children.length >= 2; }).map(function (ol) {
      var li = ol.children, cor = getComputedStyle(li[0], '::before').color || 'currentColor', vert = li[1].getBoundingClientRect().top > li[0].getBoundingClientRect().top + 10;
      if (getComputedStyle(ol).position === 'static') ol.style.position = 'relative';
      var w = document.createElement('div'); w.className = 'nxm-path' + (vert ? ' v' : ''); w.setAttribute('aria-hidden', 'true'); w.style.color = cor; w.innerHTML = '<i></i><b></b>'; ol.appendChild(w);
      return { ol: ol, w: w, v: vert, n: li.length - 1 };
    });
    var tk = 0; function fr() { tk = 0; var H = innerHeight;
      rotas.forEach(function (r) { var b = r.ol.getBoundingClientRect(); if (b.bottom < -50 || b.top > H + 50) return; var p = Math.max(0, Math.min(1, (H * .8 - b.top) / (b.height + H * .35))); r.w.style.setProperty('--p', p.toFixed(4)); [].forEach.call(r.ol.children, function (li, i) { if (li !== r.w) li.classList.toggle('nxm-on', p * r.n >= i - .02); }); });
      px.forEach(function (im) { var r = im.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) return; var p = (r.top + r.height / 2 - H / 2) / H; im.style.setProperty('--nxp', (p * -7).toFixed(2) + '%'); });
      secs.forEach(function (s) { var r = s.getBoundingClientRect(), p = r.bottom < H * .55 ? Math.min(1, (H * .55 - r.bottom) / (H * .55)) : 0; s.style.transform = p ? 'scale(' + (1 - p * .045).toFixed(4) + ')' : ''; s.style.opacity = p ? (1 - p * .35).toFixed(3) : ''; });
    }
    addEventListener('scroll', function () { if (!tk) tk = requestAnimationFrame(fr); }, { passive: true }); fr();
  }
  /* acabamento comum a todos os sites (auditoria unslop-anything, 17/12): foco visível no teclado, títulos e parágrafos sem palavra sozinha
     na última linha, seleção na cor da marca e toque sem o flash cinza do celular. :where() tem peso zero: o estilo de cada modelo continua mandando */
  var NXM_CSS = ':where(a,button,summary,input,select,textarea,[tabindex]):focus-visible{outline:2px solid var(--ac,currentColor);outline-offset:3px}' +
    ':where(h2,h3,h4,blockquote){text-wrap:balance}:where(p,li,dd,figcaption){text-wrap:pretty}' +
    '::selection{background:color-mix(in srgb,var(--ac,#3628f9) 32%,transparent)}:where(a,button,label,summary){-webkit-tap-highlight-color:transparent}' +
    'html.lenis,html.lenis body{height:auto}.lenis.lenis-smooth{scroll-behavior:auto!important}.lenis.lenis-smooth [data-lenis-prevent]{overscroll-behavior:contain}.lenis.lenis-stopped{overflow:hidden}' +
    ':where(body){font-kerning:normal;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}' +
    '.nxm-cv{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#0b0b0d;color:#f2f0ea;pointer-events:none;animation:nxmCv .75s .62s cubic-bezier(.76,0,.24,1) forwards}.nxm-cv span{font:500 clamp(22px,4vw,44px)/1 inherit;letter-spacing:-.02em;opacity:0;transform:translateY(14px);animation:nxmUp .5s .05s cubic-bezier(.16,1,.3,1) forwards}.nxm-cv i{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#3628f9;transform-origin:left;transform:scaleX(0);animation:nxmLn .6s cubic-bezier(.65,0,.35,1) forwards}' +
    '@keyframes nxmCv{to{transform:translateY(-100%)}}@keyframes nxmUp{to{opacity:1;transform:none}}@keyframes nxmLn{to{transform:scaleX(1)}}' +
    '.nxm-w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em;margin-bottom:-.08em}.nxm-w>span{display:inline-block;transform:translateY(105%);transition:transform .9s cubic-bezier(.16,1,.3,1)}.nxm-h.nxm-in .nxm-w>span{transform:none}' +
    '.nxm-h1{opacity:0;transform:translateY(22px);transition:opacity .8s,transform .9s cubic-bezier(.16,1,.3,1)}.nxm-h1.nxm-in{opacity:1;transform:none}' +
    '.nxm-img{clip-path:inset(14% 0 0 0);transform:scale(1.08);transition:clip-path 1.1s cubic-bezier(.65,0,.35,1),transform 1.4s cubic-bezier(.16,1,.3,1)}.nxm-img.nxm-in{clip-path:inset(0);transform:scale(1)}' +
    '.nxm-px.nxm-in,.nxm-px:not(.nxm-img){transform:translateY(var(--nxp,0)) scale(1.1);transition:clip-path 1.1s cubic-bezier(.65,0,.35,1)}' +
    '.nxm-card{opacity:0;transform:translateY(28px);transition:opacity .7s cubic-bezier(.16,1,.3,1),transform .8s cubic-bezier(.16,1,.3,1)}.nxm-card.nxm-in{opacity:1;transform:none}' +
    'html.nxm,.nxm{-webkit-tap-highlight-color:transparent}.nxm a[href*="instagram.com"],.nxm a[href^="mailto:"],.nxm a[href*="maps"],.nxm address,.nxf a,.nxf span{overflow-wrap:anywhere}.nxm a[href*="wa.me"],.nxm button,.nxm .btn{transition:transform 160ms cubic-bezier(.23,1,.32,1),box-shadow .25s;touch-action:manipulation}.nxm a[href*="wa.me"]:active,.nxm button:active,.nxm .btn:active{transform:scale(.97)}' +
    '.nxm-c section{transform-origin:50% 100%;will-change:auto}' +
    '.nxm-path{position:absolute;left:0;right:0;top:-1px;height:2px;pointer-events:none}.nxm-path i{position:absolute;inset:0;background:currentColor;transform-origin:left;transform:scaleX(var(--p,0))}.nxm-path b{position:absolute;top:50%;left:calc(var(--p,0) * 100%);width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:50%;background:currentColor;box-shadow:0 0 0 6px color-mix(in srgb,currentColor 22%,transparent)}' +
    '.nxm-path.v{right:auto;top:0;bottom:0;left:-1px;width:2px;height:auto}.nxm-path.v i{transform-origin:top;transform:scaleY(var(--p,0))}.nxm-path.v b{top:calc(var(--p,0) * 100%);left:50%}.nxm-c .sp li::after{display:none}.nxm-c .sp ol:not(.svl) li{transition:opacity .5s}.nxm-c .sp ol:not(.svl) li:not(.nxm-on){opacity:.45}' +
    '.nxm-lz{opacity:.45;transition:opacity .4s ease-out}.nxm-lz.on{opacity:1}:where(.nxm) :where(section,header,footer)[id]{scroll-margin-top:72px}:where(.nxm) :where(a,button):focus-visible{outline:2px solid currentColor;outline-offset:3px}:where(.nxm) :where(h2){letter-spacing:-.012em}' +
    ':where(.nxm) :where(h1,h2,h3,h4,blockquote,figcaption,.disp){text-wrap:balance}:where(.nxm) :where(p,li,dd,address){text-wrap:pretty}:where(.nxm){font-kerning:normal;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}' +
    '.nxm-num{font-variant-numeric:tabular-nums;display:inline-block}@media(max-width:640px){.nxm input,.nxm select,.nxm textarea{font-size:16px}}' +
    '.nxm .w{filter:blur(10px);opacity:0;transition:transform .9s cubic-bezier(.16,1,.3,1) calc(.12s + var(--i,0)*.06s),filter .9s cubic-bezier(.16,1,.3,1) calc(.12s + var(--i,0)*.06s),opacity .6s ease calc(.12s + var(--i,0)*.06s)}.nxm.ready .w{filter:none;opacity:1}' +
    '@media(prefers-reduced-motion:reduce){.nxm-cv{display:none}.nxm .w{filter:none!important;opacity:1!important}.nxm-lz{opacity:1!important}.nxm-w>span,.nxm-h1,.nxm-img,.nxm-card{transform:none!important;opacity:1!important;clip-path:none!important}}';
  function comMotion(h) { if (!h || h.indexOf('__nxm') >= 0) return h; var i = h.lastIndexOf('</body>'), b = '<style>' + NXM_CSS + '</style><script>(' + nxMotion.toString() + ')()</script>'; return i < 0 ? h + b : h.slice(0, i) + b + h.slice(i); }
  return { page: function (d, o) { return comMotion(page(d, o)); }, motion: nxMotion, comMotion: comMotion, boot: boot, plan: plan, validar: validar, corDaLogo: corDaLogo, DIRS: DIRS, NICHE_DIRS: NICHE_DIRS, nicheOf: nicheOf, images: images, NICHES: LS_NICHES };
})();