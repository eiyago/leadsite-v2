/* LeadSite V2 — modelos PRO (padrão MotionSites): um visual de cinema por segmento, com o conteúdo REAL do lead.
   Chamado pelo LSite.page quando d.pro existe (Studio Premium → templates "Pro"). Usa os mesmos links de WhatsApp,
   telefone, Instagram e mapa do motor normal, então o rastreio (js/rastreio.js) e o painel do proprietário continuam iguais.
   Nada inventado: nota, avaliações, horários, endereço, serviços e fotos vêm do lead; o que faltar simplesmente não aparece. */
var LS_PRO = (function () {
  var U = function (id, w) { return 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=' + (w || 1800) + '&q=80'; };
  /* estilos: cor, fontes, tipo de abertura e fotos de banco (só entram quando o negócio não tem fotos próprias) */
  var TEMAS = {
    dental: { nome: 'Sorriso', bg: '#061719', bg2: '#0b2326', ink: '#eaf7f4', ac: '#7fe3d0', ac2: '#f5d88f', fd: 'Instrument Serif', fdw: '400', fb: 'Manrope', q: 'family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;700', hero: 'glass', img: ['1609840114035-3c981b782dfe', '1629909613654-28e377c37b09', '1606811971618-4486d14f3f99', '1588776814546-1ffcf47267a5'] },
    burger: { nome: 'Brasa', bg: '#120604', bg2: '#1f0c07', ink: '#fff2e2', ac: '#ff4d1f', ac2: '#ffc63a', fd: 'Anton', fdw: '400', fb: 'Inter Tight', q: 'family=Anton&family=Inter+Tight:wght@400;500;700', hero: 'stack', img: ['1586190848861-99aa4a171e90', '1571091718767-18b5b1457add', '1568901346375-23c9450c58cd', '1550547660-d9450f859349'] },
    auto: { nome: 'Motor', bg: '#060709', bg2: '#0e1014', ink: '#f1f2f4', ac: '#e8463a', ac2: '#c9ced6', fd: 'Unbounded', fdw: '800', fb: 'Inter Tight', q: 'family=Unbounded:wght@600;800&family=Inter+Tight:wght@400;500;700', hero: 'outline', img: ['1494976388531-d1058494cdd8', '1605559424843-9e4c228bf1c2', '1568605117036-5fe5e7bab0b7', '1601362840469-51e4d8d58785', '1580273916550-e323be2ae537'] },
    detail: { nome: 'Gloss', bg: '#03060a', bg2: '#0a1018', ink: '#eef6fb', ac: '#3fd4ff', ac2: '#a48bff', fd: 'Syne', fdw: '800', fb: 'Manrope', q: 'family=Syne:wght@700;800&family=Manrope:wght@400;500;700', hero: 'shine', img: ['1520340356584-f9917d1eea6f', '1492144534655-ae79c964c9d7', '1607860108855-64acf2078ed9', '1503376780353-7e6692767b70'] },
    barber: { nome: 'Navalha', bg: '#0c0906', bg2: '#17110b', ink: '#f6ecdd', ac: '#d6a656', ac2: '#8a5a2b', fd: 'Bodoni Moda', fdw: '700', fb: 'Manrope', q: 'family=Bodoni+Moda:ital,wght@0,600;0,700;1,500&family=Manrope:wght@400;500;700', hero: 'poster', img: ['1503951914875-452162b0f3f1', '1585747860715-2ba37e788b70', '1621605815971-fbc98d665033', '1599351431202-1e0f0137899a'] },
    /* biblioteca Premium 12/12 (inspirados nas referências enviadas, implementação própria): negócios de ticket alto */
    logis: { nome: 'Rota', bg: '#07090c', bg2: '#10141a', ink: '#f3f4f1', ac: '#ffc21a', ac2: '#9aa3ad', fd: 'Barlow Condensed', fdw: '800', fb: 'Inter Tight', q: 'family=Barlow+Condensed:wght@700;800&family=Inter+Tight:wght@400;500;700', hero: 'mega', img: ['1601584115197-04ecc0da31d7', '1586528116311-ad8dd3c8310d', '1494412574643-ff11b0a5c1c3', '1519003722824-194d4455a60c'] },
    agro: { nome: 'Campo', bg: '#0a1410', bg2: '#11201a', ink: '#eef3e8', ac: '#c6e86b', ac2: '#f2d38a', fd: 'Instrument Serif', fdw: '400', fb: 'Manrope', q: 'family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;700', hero: 'ceu', img: ['1500382017468-9049fed747ef', '1625246333195-78d9c38ad449', '1574943320219-553eb213f72d', '1592982537447-7440770cbfc9'] },
    solar: { nome: 'Sol', bg: '#06101f', bg2: '#0c1a30', ink: '#f2f6fc', ac: '#ffcf4a', ac2: '#7fb6ff', fd: 'Inter Tight', fdw: '700', fb: 'Inter Tight', q: 'family=Inter+Tight:wght@400;500;700', hero: 'ceu', img: ['1509391366360-2e959784a276', '1508514177221-188b1cf16e9d', '1497440001374-f26997328c1b', '1559302504-64aae6ca6b6d'] },
    mesa: { nome: 'Mesa', bg: '#1f0d07', bg2: '#2c140b', ink: '#f7ead8', ac: '#ff7a33', ac2: '#f3c98b', fd: 'Fraunces', fdw: '700', fb: 'Manrope', q: 'family=Fraunces:ital,wght@0,600;0,700;1,500&family=Manrope:wght@400;500;700', hero: 'stack', img: ['1414235077428-338989a2e8c0', '1517248135467-4c7edcad34c4', '1555396273-367ea4eb4db5', '1504674900247-0877df9cc836'] },
    casa: { nome: 'Habitat', bg: '#0e100d', bg2: '#171a15', ink: '#f1efe8', ac: '#d2bd92', ac2: '#8fa58a', fd: 'Instrument Serif', fdw: '400', fb: 'Manrope', q: 'family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;700', hero: 'glass', img: ['1600596542815-ffad4c1539a9', '1600585154340-be6161a56a0c', '1613490493576-7fde63acd811', '1600607687939-ce8a6c25118c'] },
    vita: { nome: 'Vita', bg: '#061219', bg2: '#0b1d27', ink: '#eaf4f8', ac: '#7cd3ff', ac2: '#c9f0e4', fd: 'Inter Tight', fdw: '700', fb: 'Inter Tight', q: 'family=Inter+Tight:wght@400;500;700', hero: 'outline', img: ['1576086213369-97a306d36557', '1579154204601-01588f351e67', '1532187863486-abf9dbad1b69', '1581093450021-4a7360e9a6b5'] },
    corp: { nome: 'Conta', bg: '#0b1020', bg2: '#121a30', ink: '#eef1f7', ac: '#c8a96a', ac2: '#8ea6d6', fd: 'Fraunces', fdw: '600', fb: 'Manrope', q: 'family=Fraunces:ital,wght@0,600;1,500&family=Manrope:wght@400;500;700', hero: 'poster', img: ['1497366216548-37526070297c', '1454165804606-c3d57bc86b40', '1521737604893-d14cc237f11d', '1554224155-6726b3ff858f'] },
    fitness: { nome: 'Pulse', bg: '#080808', bg2: '#121212', ink: '#f4f4f0', ac: '#d4ff3a', ac2: '#ff3d7f', fd: 'Anton', fdw: '400', fb: 'Inter Tight', q: 'family=Anton&family=Inter+Tight:wght@400;500;700', hero: 'mega', img: ['1534438327276-14e5300c3a48', '1517836357463-d25dfeac3438', '1571019613454-1cb2f99b2d8b', '1540497077202-7c8a3999166f'] },
  };
  var TX = {
    en: { 'Agendar pelo WhatsApp': 'Book on WhatsApp', 'Ver serviços': 'See services', 'avaliações no Google': 'Google reviews', 'Nota no Google': 'Google rating', 'Serviços': 'Services', 'Toque e a mensagem sai pronta': 'Tap and the message is ready', 'Como funciona': 'How it works', 'Chame no WhatsApp': 'Message us', 'Conte o que você precisa. A resposta é de gente, não de robô.': 'Tell us what you need. A real person answers.', 'Combine o horário': 'Pick a time', 'Sem fila e sem ligação: o horário fica marcado na conversa.': 'No lines, no calls: your time is set in the chat.', 'Venha até nós': 'Come by', 'Fotos': 'Photos', 'Nas palavras dos clientes': 'In our clients’ words', 'Avaliação no Google': 'Google review', 'Onde fica': 'Find us', 'Traçar rota': 'Get directions', 'Horários': 'Hours', 'Fechado': 'Closed', 'Vamos conversar?': 'Let’s talk?', 'Fale direto com a gente.': 'Talk to us directly.', 'Lista de exemplo do ramo. Os serviços e preços reais entram antes de publicar.': 'Sample list for this type of business. Real services and prices go in before launch.', 'Abrir o menu': 'Open menu', 'Avaliações': 'Reviews', 'Contato': 'Contact', 'Pedir pelo WhatsApp': 'Order on WhatsApp', 'Olá! Vim pelo site e quero saber sobre ': 'Hi! I found you on the website and want to know about ' },
    es: { 'Agendar pelo WhatsApp': 'Reservar por WhatsApp', 'Ver serviços': 'Ver servicios', 'avaliações no Google': 'reseñas en Google', 'Nota no Google': 'Nota en Google', 'Serviços': 'Servicios', 'Toque e a mensagem sai pronta': 'Toca y el mensaje sale listo', 'Como funciona': 'Cómo funciona', 'Chame no WhatsApp': 'Escríbenos', 'Conte o que você precisa. A resposta é de gente, não de robô.': 'Cuéntanos qué necesitas. Responde una persona, no un robot.', 'Combine o horário': 'Elige el horario', 'Sem fila e sem ligação: o horário fica marcado na conversa.': 'Sin filas ni llamadas: el horario queda en el chat.', 'Venha até nós': 'Ven a vernos', 'Fotos': 'Fotos', 'Nas palavras dos clientes': 'En palabras de los clientes', 'Avaliação no Google': 'Reseña en Google', 'Onde fica': 'Dónde estamos', 'Traçar rota': 'Cómo llegar', 'Horários': 'Horarios', 'Fechado': 'Cerrado', 'Vamos conversar?': '¿Hablamos?', 'Fale direto com a gente.': 'Habla directo con nosotros.', 'Lista de exemplo do ramo. Os serviços e preços reais entram antes de publicar.': 'Lista de ejemplo del sector. Los servicios y precios reales entran antes de publicar.', 'Abrir o menu': 'Abrir el menú', 'Avaliações': 'Reseñas', 'Contato': 'Contacto', 'Pedir pelo WhatsApp': 'Pedir por WhatsApp', 'Olá! Vim pelo site e quero saber sobre ': '¡Hola! Vi la web y quiero saber sobre ' },
  };
  var DIAS = { pt: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], es: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] };
  var temaDe = function (d, nk) { if (TEMAS[d.pro]) return d.pro; return { odonto: 'dental', clinica: 'dental', hamburgueria: 'burger', pizzaria: 'burger', restaurante: 'burger', oficina: 'auto', barbearia: 'barber', academia: 'fitness' }[nk] || 'auto'; };

  function render(c) {
    var d = c.d, P = c.P, N = c.N, LG = c.LG, esc = c.esc, opts = c.opts;
    var L = function (s) { return (LG !== 'pt' && TX[LG] && TX[LG][s]) || s; };
    var T = TEMAS[temaDe(d, P.nk)];
    var hex = function (x) { return /^#[0-9a-f]{6}$/i.test(x || '') ? x : ''; };
    var ac = hex(d.ac) || T.ac; /* cor da marca do cliente manda */
    var own = (d.ph || []).filter(Boolean);
    var fotos = own.length ? own.concat(T.img.map(function (i) { return U(i); })) : T.img.map(function (i) { return U(i); });
    var HP = d.hb || own[0] || U(T.img[0]);
    var ext = ' target="_blank" rel="noopener"', waExt = c.temWa && !c.SMS ? ext : '';
    var ICW = c.ICW;
    /* vitrine (página de modelos da Nexo): o botão chama a Nexo pedindo um site igual */
    var WA = d.vit && c.temWa ? c.waTxt((LG === 'en' ? 'Hi! I saw the ' + d.vit + ' template by Nexo Digital and I want a website like this.' : LG === 'es' ? '¡Hola! Vi el modelo ' + d.vit + ' de Nexo Digital y quiero una web así.' : 'Oi! Vi o modelo ' + d.vit + ' da Nexo Digital e quero um site assim para o meu negócio.')) : c.wa;
    var cta = function (label, cls) { return '<a class="pb pb-ac ' + (cls || '') + '" href="' + WA + '"' + waExt + ' data-mag>' + ICW + '<span>' + esc(label) + '</span></a>'; };
    var ctaLabel = d.vit ? (LG === 'en' ? 'I want this website' : LG === 'es' ? 'Quiero esta web' : 'Quero um site assim') : T === TEMAS.burger ? L('Pedir pelo WhatsApp') : c.SMS ? 'Text us' : L('Agendar pelo WhatsApp');
    var chars = function (s, base) { var i = base || 0; return String(s).split(/(\s+)/).map(function (w) { if (/^\s+$/.test(w)) return ' '; return '<span class="wd">' + w.split('').map(function (ch) { return '<span class="ch" style="--i:' + (i++) + '">' + esc(ch) + '</span>'; }).join('') + '</span>'; }).join(''); };
    var h1 = P.autor ? '“' + P.head + '”' : P.head;
    /* o último pedaço do título ganha a segunda voz (itálico / cor) */
    var hw = String(h1).split(/\s+/), corte = Math.max(1, hw.length - Math.min(2, Math.floor(hw.length / 2)));
    var hA = hw.slice(0, corte).join(' '), hB = hw.slice(corte).join(' ');
    var nota = d.r ? (LG === 'en' ? String(d.r) : String(d.r).replace('.', ',')) : '';
    var chips = [nota ? '<span class="chip">★ ' + esc(nota) + (d.u ? ' · ' + esc(d.u) + ' ' + L('avaliações no Google') : '') + '</span>' : '', P.kick ? '<span class="chip">' + esc(P.kick) + '</span>' : ''].join('');
    var vid = /^https:\/\/[^"'<>\s]+$/.test(d.hv || '') ? '<video src="' + esc(d.hv) + '" poster="' + esc(HP) + '" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>' : '';
    var midia = vid || '<img src="' + esc(HP) + '" alt="' + esc(d.n) + '" fetchpriority="high">';
    var ig = c.ig, svcs = P.svc.slice(0, 6);
    var big = esc(String(d.n).toUpperCase());

    /* ---------- abertura (6 composições) ---------- */
    var H = {
      glass: '<header class="hero h-glass"><div class="wrap hg"><div class="ht"><div class="chips" data-in>' + chips + '</div><h1 class="hd"><span class="a">' + chars(hA) + '</span> <em class="b">' + chars(hB, hA.length) + '</em></h1><p class="lead" data-in>' + esc(P.sub) + '</p><div class="ctas" data-in>' + cta(ctaLabel) + (svcs.length ? '<a class="pb pb-gh" href="#servicos">' + L('Ver serviços') + '</a>' : '') + '</div></div><figure class="hm" data-in><div class="hmi" data-py=".06">' + midia + '</div>' + (nota ? '<div class="glass g1"><b>' + esc(nota) + '</b><span>' + L('Nota no Google') + '</span></div>' : '') + (d.a ? '<div class="glass g2">' + c.ICON.pin + '<span>' + esc(String(d.a).split(',').slice(0, 2).join(',')) + '</span></div>' : '') + '</figure></div></header>',
      stack: '<header class="hero h-stack"><div class="hbg" data-py=".18" data-zoom>' + midia + '</div><div class="hsh"></div><div class="wrap"><div class="chips" data-in>' + chips + '</div><h1 class="hd">' + hw.map(function (w, i) { return '<span class="ln' + (i === hw.length - 1 ? ' b' : '') + '">' + chars(w, i * 8) + '</span>'; }).join(' ') + '</h1><div class="hbot"><p class="lead" data-in>' + esc(P.sub) + '</p><div class="ctas" data-in>' + cta(ctaLabel) + (svcs.length ? '<a class="pb pb-gh" href="#servicos">' + L('Ver serviços') + '</a>' : '') + '</div></div></div></header>',
      outline: '<header class="hero h-outline"><div class="hbg" data-py=".2" data-zoom>' + midia + '</div><div class="hsh"></div><div class="giant" aria-hidden="true" data-sx>' + big + '</div><div class="wrap"><div class="chips" data-in>' + chips + '</div><h1 class="hd"><span class="a">' + chars(hA) + '</span> <span class="b">' + chars(hB, hA.length) + '</span></h1><div class="hbot"><p class="lead" data-in>' + esc(P.sub) + '</p><div class="ctas" data-in>' + cta(ctaLabel) + (svcs.length ? '<a class="pb pb-gh" href="#servicos">' + L('Ver serviços') + '</a>' : '') + '</div></div></div><div class="speed" aria-hidden="true"><i></i><i></i><i></i></div></header>',
      shine: '<header class="hero h-shine"><div class="hbg" data-py=".14" data-zoom>' + midia + '</div><div class="hsh"></div><div class="wrap"><div class="chips" data-in>' + chips + '</div><h1 class="hd shine"><span class="a">' + chars(hA) + '</span> <span class="b">' + chars(hB, hA.length) + '</span></h1><p class="lead" data-in>' + esc(P.sub) + '</p><div class="ctas" data-in>' + cta(ctaLabel) + (svcs.length ? '<a class="pb pb-gh" href="#servicos">' + L('Ver serviços') + '</a>' : '') + '</div></div><div class="sweep" aria-hidden="true"></div></header>',
      poster: '<header class="hero h-poster"><div class="wrap pg"><div class="vname" aria-hidden="true">' + big + '</div><figure class="pf" data-in><div class="hmi" data-py=".08">' + midia + '</div><figcaption>' + esc(String(P.ci || d.c || '').toUpperCase()) + '</figcaption></figure><div class="ht"><div class="chips" data-in>' + chips + '</div><h1 class="hd"><span class="a">' + chars(hA) + '</span> <em class="b">' + chars(hB, hA.length) + '</em></h1><p class="lead" data-in>' + esc(P.sub) + '</p><div class="ctas" data-in>' + cta(ctaLabel) + '</div></div></div></header>',
      ceu: '<header class="hero h-ceu"><div class="hbg" data-py=".12" data-zoom>' + midia + '</div><div class="hsh"></div><div class="wrap"><div class="chips" data-in>' + chips + '</div><h1 class="hd"><span class="a">' + chars(hA) + '</span> <em class="b">' + chars(hB, hA.length) + '</em></h1><p class="lead" data-in>' + esc(P.sub) + '</p><div class="ctas" data-in>' + cta(ctaLabel) + (svcs.length ? '<a class="pb pb-gh" href="#servicos">' + L('Ver serviços') + '</a>' : '') + '</div></div></header>',
      mega: '<header class="hero h-mega"><div class="giant" aria-hidden="true" data-sx>' + big + '</div><div class="hbg" data-py=".1" data-zoom>' + midia + '</div><div class="hsh"></div><div class="wrap"><div class="chips" data-in>' + chips + '</div><h1 class="hd"><span class="a">' + chars(hA) + '</span> <span class="b">' + chars(hB, hA.length) + '</span></h1><div class="hbot"><p class="lead" data-in>' + esc(P.sub) + '</p><div class="ctas" data-in>' + cta(ctaLabel) + '</div></div></div></header>',
    };
    var hero = H[T.hero];

    /* faixa corrida com os serviços (ou o segmento) */
    var faixa = (svcs.length ? svcs.map(function (s) { return s[0]; }) : [d.c, P.ci].filter(Boolean));
    var marquee = faixa.length ? '<div class="mq" aria-hidden="true"><div class="mqt">' + [0, 1].map(function () { return faixa.concat(faixa).map(function (x) { return '<span>' + esc(x) + '</span><i>✦</i>'; }).join(''); }).join('') + '</div></div>' : '';

    /* números reais (nada inventado) */
    var nums = [d.r ? [nota, L('Nota no Google'), d.r] : null, d.u ? [String(d.u), L('avaliações no Google'), d.u] : null, P.ag ? [String(P.ag.filter(function (x) { return x && x.length; }).length), LG === 'en' ? 'days open a week' : LG === 'es' ? 'días abiertos por semana' : 'dias abertos na semana', 0] : null].filter(Boolean);
    var numeros = nums.length >= 2 ? '<section class="nums"><div class="wrap ng">' + nums.map(function (n, i) { return '<div class="nb" data-in style="--d:' + i * .08 + 's"><b data-count="' + esc(n[0]) + '">' + esc(n[0]) + '</b><span>' + esc(n[1]) + '</span></div>'; }).join('') + '</div></section>' : '';

    /* serviços em bento: cada card abre o WhatsApp já perguntando pelo serviço */
    var waSvc = function (s) { return d.vit ? WA : c.waTxt(L('Olá! Vim pelo site e quero saber sobre ') + s[0] + '.'); };
    var services = svcs.length ? '<section id="servicos" class="sec"><div class="wrap"><div class="sh" data-in><span class="eyb">' + L('Serviços') + '</span><h2 class="h2">' + esc(d.svT || (LG === 'pt' && N.svcT) || L('Serviços')) + '</h2><p>' + (c.temWa ? L('Toque e a mensagem sai pronta') : '') + '</p></div><div class="bento">' + svcs.map(function (s, i) {
      var f = s[3] || (i === 0 ? fotos[1 % fotos.length] : i === 3 ? fotos[2 % fotos.length] : '');
      return '<a class="bc' + (f ? ' ph' : '') + (i === 0 ? ' big' : '') + '" href="' + waSvc(s) + '"' + waExt + ' data-in style="--d:' + (i % 3) * .07 + 's" data-tilt>' + (f ? '<img src="' + esc(f) + '" alt="" loading="lazy">' : '') + '<div class="bct"><span class="n">0' + (i + 1) + '</span><h3>' + esc(s[0]) + '</h3>' + (s[1] && P.svcReal ? '<p>' + esc(s[1]) + '</p>' : '') + (s[2] ? '<em>' + esc(s[2]) + '</em>' : '') + '<span class="go">' + ICW + '</span></div></a>';
    }).join('') + '</div>' + (!P.svcReal && !opts.exported ? '<p class="obs">' + L('Lista de exemplo do ramo. Os serviços e preços reais entram antes de publicar.') + '</p>' : '') + '</div></section>' : '';

    /* sobre: texto real que acende palavra por palavra ao rolar; sem texto, o passo a passo do atendimento */
    var sobre = P.about.length ? '<section class="sec story" id="sobre"><div class="wrap"><p class="lit" data-lit>' + P.about.join(' ').split(/\s+/).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join(' ') + '</p></div></section>'
      : c.temWa ? '<section class="sec steps"><div class="wrap"><div class="sh" data-in><span class="eyb">' + L('Como funciona') + '</span></div><ol class="stp">' + [[L('Chame no WhatsApp'), L('Conte o que você precisa. A resposta é de gente, não de robô.')], [L('Combine o horário'), L('Sem fila e sem ligação: o horário fica marcado na conversa.')], [L('Venha até nós'), d.a ? String(d.a).split(',').slice(0, 2).join(',') + '.' : '']].map(function (x, i) { return '<li data-in style="--d:' + i * .1 + 's"><span>0' + (i + 1) + '</span><h3>' + esc(x[0]) + '</h3>' + (x[1] ? '<p>' + esc(x[1]) + '</p>' : '') + '</li>'; }).join('') + '</ol></div></section>' : '';

    /* galeria arrastável: só fotos do próprio negócio */
    var galeria = own.length >= 3 ? '<section class="sec" id="galeria"><div class="wrap"><div class="sh row" data-in><h2 class="h2">' + L('Fotos') + '</h2>' + (ig ? '<a class="pb pb-gh sm" href="https://instagram.com/' + esc(ig) + '"' + ext + '>' + c.ICON.ig + '@' + esc(ig) + '</a>' : '') + '</div></div><div class="rail" data-rail tabindex="0" aria-label="' + L('Fotos') + '">' + own.slice(0, 10).map(function (u, i) { return '<figure><img src="' + esc(u) + '" alt="' + esc(d.n) + ' ' + (i + 1) + '" loading="lazy" draggable="false"></figure>'; }).join('') + '</div></section>' : '';

    /* avaliações reais */
    var rv = (d.rv || []).filter(function (v) { return v && v.t; }).slice(0, 6);
    var reviews = rv.length ? '<section class="sec rvs" id="avaliacoes"><div class="wrap"><div class="sh" data-in><span class="eyb">' + L('Avaliações') + '</span><h2 class="h2">' + L('Nas palavras dos clientes') + '</h2></div><div class="rvw" data-rv>' + rv.map(function (v, i) { return '<figure class="rq' + (i ? '' : ' on') + '"><div class="st">' + '★★★★★'.slice(0, Math.round(v.r || 5)) + '</div><blockquote>' + esc(v.t) + '</blockquote><figcaption>' + esc(v.a || '') + ' · ' + L('Avaliação no Google') + '</figcaption></figure>'; }).join('') + '</div>' + (rv.length > 1 ? '<div class="rdots">' + rv.map(function (v, i) { return '<button type="button" aria-label="' + (i + 1) + '"' + (i ? '' : ' class="on"') + '></button>'; }).join('') + '</div>' : '') + '</div></section>' : '';

    /* chamada final gigante */
    var fim = '<section class="fimx"><div class="wrap"><h2 class="fx" data-in>' + esc(L('Vamos conversar?')) + '</h2><p data-in>' + esc(LG === 'pt' && N.ctaF ? N.ctaF : L('Fale direto com a gente.')) + '</p><div class="ctas" data-in>' + cta(ctaLabel, 'xl') + '</div></div></section>';

    /* horários + mapa */
    var hrs = P.ag ? '<ul class="hrs">' + [1, 2, 3, 4, 5, 6, 0].map(function (i) { var iv = P.ag[i]; if (!iv) return ''; return '<li data-d="' + i + '"><span>' + DIAS[LG][i] + '</span><span>' + (!iv.length ? L('Fechado') : iv.map(function (x) { var h = function (m) { m = m % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }; return h(x[0]) + '–' + h(x[1]); }).join(' · ')) + '</span></li>'; }).join('') + '</ul>' : '';
    var contato = '<section class="sec" id="contato"><div class="wrap cg"><div data-in><span class="eyb">' + L('Contato') + '</span><h2 class="h2">' + L('Onde fica') + '</h2>' + (d.a ? '<p class="addr">' + esc(d.a) + '</p><a class="pb pb-gh sm" href="' + esc(c.mapsUrl) + '"' + ext + '>' + c.ICON.pin + L('Traçar rota') + '</a>' : '') + (d.t ? '<p class="tl"><a href="' + c.telHref + '">' + c.ICON.phone + esc(d.t) + '</a></p>' : '') + (ig ? '<p class="tl"><a href="https://instagram.com/' + esc(ig) + '"' + ext + '>' + c.ICON.ig + '@' + esc(ig) + '</a></p>' : '') + (hrs ? '<h3 class="h3">' + L('Horários') + '</h3>' + hrs : '') + '</div><div class="map" data-in><iframe loading="lazy" title="Mapa" src="https://www.google.com/maps?q=' + c.mapsQ + '&output=embed"></iframe></div></div></section>';

    var logo = d.lg ? '<img src="' + esc(d.lg) + '" alt="">' : '<b>' + esc(c.iniciais) + '</b>';
    var links = [svcs.length && ['servicos', L('Serviços')], own.length >= 3 && ['galeria', L('Fotos')], rv.length && ['avaliacoes', L('Avaliações')], ['contato', L('Contato')]].filter(Boolean).map(function (x) { return '<a href="#' + x[0] + '">' + esc(x[1]) + '</a>'; }).join('');
    var nav = '<nav class="pnav" aria-label="Menu"><a class="plogo" href="#"><span class="pm">' + logo + '</span><span>' + esc(d.n) + '</span></a><div class="plinks">' + links + '</div>' + cta('WhatsApp', 'sm') + '<button class="pbur" type="button" aria-label="' + L('Abrir o menu') + '" aria-expanded="false"><i></i><i></i></button></nav><div class="pmenu">' + links + cta(ctaLabel) + '</div>';
    var footer = '<footer class="pft"><div class="wrap"><div class="fbig" aria-hidden="true">' + big + '</div><div class="frow"><span>' + esc(d.n) + (d.c ? ' · ' + esc(d.c) : '') + (P.ci ? ' · ' + esc(P.ci) : '') + ' · ' + new Date().getFullYear() + '</span>' + c.cr + '</div></div></footer>';
    var flut = '<a class="pfab" href="' + WA + '"' + waExt + ' aria-label="WhatsApp">' + ICW + '</a>';

    var css = CSS.replace(/__BG__/g, T.bg).replace(/__BG2__/g, T.bg2).replace(/__INK__/g, T.ink).replace(/__AC__/g, ac).replace(/__AC2__/g, T.ac2).replace(/__FD__/g, "'" + T.fd + "'").replace(/__FDW__/g, T.fdw).replace(/__FB__/g, "'" + T.fb + "'");
    return '<!doctype html><html lang="' + ({ pt: 'pt-BR', en: 'en', es: 'es' })[LG] + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>' + esc(c.title) + '</title><meta name="description" content="' + esc(c.desc) + '">' + (opts.exported ? '' : '<meta name="robots" content="noindex">') +
      '<meta property="og:title" content="' + esc(c.title) + '"><meta property="og:description" content="' + esc(c.desc) + '"><meta property="og:image" content="' + esc(HP) + '"><meta name="theme-color" content="' + T.bg + '">' + c.favicon +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?' + T.q + '&display=swap"><style>' + css + '</style>' +
      '<noscript><style>.pintro{display:none}[data-in],.ch{opacity:1!important;transform:none!important;filter:none!important}</style></noscript><script type="application/ld+json">' + c.ld + '</script></head><body class="pro t-' + temaDe(d, P.nk) + (c.pv ? ' tem-pv' : '') + '">' +
      c.pv + '<div class="pintro" aria-hidden="true"><div class="pil">' + logo + '</div><span>' + esc(d.n) + '</span></div><div class="pprog"></div><div class="glow" aria-hidden="true"></div>' + nav + '<main>' + hero + marquee + numeros + services + sobre + galeria + reviews + fim + contato + '</main>' + footer + flut + c.selo +
      '<script>(' + boot.toString() + ')()</script></body></html>';
  }

  var CSS = [
    ':root{--bg:__BG__;--bg2:__BG2__;--ink:__INK__;--ac:__AC__;--ac2:__AC2__;--fd:__FD__;--fb:__FB__;--mut:color-mix(in srgb,var(--ink) 62%,transparent);--line:color-mix(in srgb,var(--ink) 12%,transparent);--e:cubic-bezier(.2,.8,.2,1);--r:22px}',
    '*{box-sizing:border-box}html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.6 var(--fb),system-ui,sans-serif;overflow-x:hidden;-webkit-font-smoothing:antialiased}',
    'img,video{display:block;max-width:100%}a{color:inherit;text-decoration:none}h1,h2,h3{margin:0;text-wrap:balance}p{margin:0;text-wrap:pretty}',
    '.wrap{width:min(1240px,100% - 40px);margin:0 auto;position:relative}',
    '.eyb{display:inline-block;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--ac);font-weight:700;margin-bottom:14px}',
    '.h2{font:__FDW__ clamp(34px,5.4vw,72px)/1 var(--fd);letter-spacing:-.02em}.h3{font:700 14px/1 var(--fb);letter-spacing:.14em;text-transform:uppercase;margin:26px 0 10px;color:var(--mut)}',
    '.sec{padding:clamp(80px,12vw,150px) 0}.sh{max-width:760px;margin-bottom:clamp(36px,5vw,60px)}.sh p{color:var(--mut);margin-top:14px;font-size:17px}.sh.row{display:flex;justify-content:space-between;align-items:end;gap:16px;max-width:none;flex-wrap:wrap}',
    /* botões */
    '.pb{display:inline-flex;align-items:center;gap:10px;height:52px;padding:0 24px;border-radius:99px;font:700 15px/1 var(--fb);transition:transform .35s var(--e),background .3s,box-shadow .3s;will-change:transform}.pb svg{width:19px;height:19px;flex:none}',
    '.pb-ac{background:var(--ac);color:var(--bg);box-shadow:0 10px 40px -12px var(--ac)}.pb-ac:hover{box-shadow:0 14px 60px -10px var(--ac)}.pb-gh{border:1px solid var(--line);background:color-mix(in srgb,var(--ink) 6%,transparent);backdrop-filter:blur(12px)}.pb-gh:hover{background:color-mix(in srgb,var(--ink) 12%,transparent)}',
    '.pb.sm{height:42px;padding:0 18px;font-size:14px}.pb.xl{height:64px;padding:0 34px;font-size:17px}.pb:active{transform:scale(.97)}',
    '.ctas{display:flex;gap:12px;flex-wrap:wrap;margin-top:30px}',
    '.chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:22px}.chip{display:inline-flex;align-items:center;height:32px;padding:0 14px;border-radius:99px;font-size:13px;font-weight:600;border:1px solid var(--line);background:color-mix(in srgb,var(--bg) 55%,transparent);backdrop-filter:blur(14px)}',
    /* navegação em vidro */
    '.pnav{position:fixed;z-index:50;top:14px;left:50%;translate:-50% 0;width:min(1240px,100% - 24px);display:flex;align-items:center;gap:18px;padding:8px 8px 8px 14px;border-radius:99px;border:1px solid var(--line);background:color-mix(in srgb,var(--bg) 52%,transparent);backdrop-filter:blur(18px) saturate(1.4);transition:background .3s,translate .5s var(--e)}',
    '.tem-pv .pnav{top:56px}.pnav.hide{translate:-50% -140%}.plogo{display:flex;align-items:center;gap:10px;font-weight:700;margin-right:auto;min-width:0}.plogo>span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.pm{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--ac);color:var(--bg);overflow:hidden;flex:none;font-size:13px}.pm img{width:100%;height:100%;object-fit:contain;background:#fff}',
    '.plinks{display:flex;gap:4px}.plinks a{padding:9px 14px;border-radius:99px;font-size:14px;color:var(--mut);transition:color .2s,background .2s}.plinks a:hover{color:var(--ink);background:color-mix(in srgb,var(--ink) 8%,transparent)}',
    '.pbur{display:none;width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:none;cursor:pointer;position:relative}.pbur i{position:absolute;left:12px;right:12px;height:2px;background:var(--ink);transition:transform .3s}.pbur i:first-child{top:16px}.pbur i:last-child{top:24px}.pbur[aria-expanded=true] i:first-child{transform:translateY(4px) rotate(45deg)}.pbur[aria-expanded=true] i:last-child{transform:translateY(-4px) rotate(-45deg)}',
    '.pmenu{position:fixed;inset:0;z-index:40;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(20px);display:flex;flex-direction:column;justify-content:center;gap:10px;padding:0 28px;opacity:0;pointer-events:none;transition:opacity .35s}.pmenu.on{opacity:1;pointer-events:auto}.pmenu a:not(.pb){font:__FDW__ 40px/1.2 var(--fd)}.pmenu .pb{margin-top:20px;align-self:flex-start}',
    '@media(max-width:860px){.plinks,.pnav>.pb{display:none}.pbur{display:block}}',
    /* entradas */
    '[data-in]{opacity:0;transform:translateY(26px);transition:opacity 1s var(--e) var(--d,0s),transform 1s var(--e) var(--d,0s)}[data-in].in{opacity:1;transform:none}',
    '.hd .ch{display:inline-block;opacity:0;transform:translateY(.5em) rotate(4deg);filter:blur(8px);transition:opacity .8s var(--e),transform .9s var(--e),filter .8s var(--e);transition-delay:calc(.25s + var(--i) * 22ms)}.ready .hd .ch{opacity:1;transform:none;filter:none}.wd{display:inline-block;white-space:nowrap}',
    /* abertura: base */
    '.hero{position:relative;min-height:100svh;display:flex;align-items:flex-end;padding:140px 0 clamp(40px,7vh,80px);overflow:hidden;isolation:isolate}',
    '.hbg{position:absolute;inset:-6% 0 0;z-index:-2}.hbg img,.hbg video{width:100%;height:100%;object-fit:cover;animation:kz 18s ease-in-out infinite alternate}@keyframes kz{to{scale:1.08}}',
    '.hsh{position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 55%,transparent),transparent 30%,color-mix(in srgb,var(--bg) 70%,transparent) 62%,var(--bg))}',
    '.hd{font:__FDW__ clamp(48px,8.6vw,138px)/.92 var(--fd);letter-spacing:-.035em}.lead{max-width:540px;color:var(--mut);font-size:clamp(16px,1.4vw,19px);margin-top:22px}',
    '.hbot{display:flex;justify-content:space-between;align-items:flex-end;gap:30px;flex-wrap:wrap}.hbot .ctas{margin-top:22px}',
    /* glass (dentista) */
    '.h-glass{align-items:center;background:radial-gradient(60% 70% at 80% 30%,color-mix(in srgb,var(--ac) 22%,transparent),transparent),radial-gradient(50% 60% at 0% 100%,color-mix(in srgb,var(--ac2) 14%,transparent),transparent)}',
    '.hg{display:grid;grid-template-columns:1.05fr .95fr;gap:clamp(24px,4vw,60px);align-items:center}.h-glass .hd{font-size:clamp(46px,6.6vw,104px);letter-spacing:-.02em;line-height:.98}.h-glass .b,.h-poster .b{font-style:italic;color:var(--ac)}',
    '.hm{margin:0;position:relative;aspect-ratio:4/5;border-radius:calc(var(--r) * 2);overflow:visible}.hmi{position:absolute;inset:0;border-radius:inherit;overflow:hidden;box-shadow:0 40px 120px -40px var(--ac)}.hmi img,.hmi video{width:100%;height:118%;object-fit:cover}',
    '.glass{position:absolute;display:flex;align-items:center;gap:10px;padding:14px 18px;border-radius:18px;border:1px solid color-mix(in srgb,#fff 22%,transparent);background:color-mix(in srgb,var(--bg) 40%,transparent);backdrop-filter:blur(18px) saturate(1.5);box-shadow:0 20px 50px -20px #000;animation:fl 6s ease-in-out infinite}.glass b{font:__FDW__ 34px/1 var(--fd);color:var(--ac)}.glass span{font-size:13px;color:var(--mut);max-width:180px}.glass svg{width:18px;color:var(--ac);flex:none}',
    '.g1{left:-28px;top:14%}.g2{right:-18px;bottom:12%;animation-delay:-3s}@keyframes fl{50%{transform:translateY(-12px)}}',
    '@media(max-width:860px){.hg{grid-template-columns:1fr}.hm{aspect-ratio:4/3.4;order:-1}.g1{left:10px}.g2{right:10px}.h-glass{padding-top:110px}}',
    /* stack (hamburgueria) */
    '.h-stack .hd{display:flex;flex-direction:column;text-transform:uppercase;font-size:clamp(64px,13vw,220px);line-height:.84;letter-spacing:-.01em}.h-stack .ln.b{color:var(--ac);-webkit-text-stroke:0}.h-stack .ln:nth-child(2n){padding-left:clamp(20px,8vw,140px)}',
    '.h-stack .hsh{background:linear-gradient(100deg,var(--bg) 8%,color-mix(in srgb,var(--bg) 40%,transparent) 55%,transparent),linear-gradient(0deg,var(--bg),transparent 40%)}',
    /* outline (automotivo) */
    '.h-outline .giant,.h-mega .giant{position:absolute;left:0;right:0;top:50%;translate:0 -60%;z-index:-1;white-space:nowrap;font:__FDW__ clamp(110px,22vw,380px)/1 var(--fd);letter-spacing:-.04em;color:transparent;-webkit-text-stroke:1.5px color-mix(in srgb,var(--ink) 30%,transparent);will-change:transform}',
    '.h-outline .b{color:var(--ac)}.h-outline .hd{font-size:clamp(40px,6.8vw,112px);text-transform:uppercase}',
    '.speed{position:absolute;inset:auto 0 18% 0;height:120px;pointer-events:none;z-index:-1}.speed i{position:absolute;height:1px;left:-40%;width:40%;background:linear-gradient(90deg,transparent,var(--ac),transparent);animation:sp 3.2s linear infinite}.speed i:nth-child(1){top:20%}.speed i:nth-child(2){top:55%;animation-delay:-1.1s;animation-duration:2.6s}.speed i:nth-child(3){top:85%;animation-delay:-2s}@keyframes sp{to{left:110%}}',
    /* shine (estética automotiva) */
    '.h-shine{align-items:center;text-align:center}.h-shine .wrap{display:flex;flex-direction:column;align-items:center}.h-shine .chips,.h-shine .ctas{justify-content:center}.h-shine .lead{margin-inline:auto}.h-shine .hd{font-size:clamp(46px,8vw,128px);text-transform:uppercase}',
    '.shine .ch{background:linear-gradient(100deg,var(--ink) 35%,#fff 48%,var(--ac) 52%,var(--ink) 65%) 0 0/300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:sh 5s ease-in-out infinite}.shine .b .ch{background-image:linear-gradient(100deg,var(--ac) 35%,#fff 48%,var(--ac2) 52%,var(--ac) 65%)}@keyframes sh{0%,30%{background-position:100% 0}70%,100%{background-position:0 0}}',
    '.sweep{position:absolute;inset:0;z-index:-1;background:linear-gradient(115deg,transparent 40%,color-mix(in srgb,var(--ac) 16%,transparent) 50%,transparent 60%) 0 0/250% 100%;animation:sw 7s ease-in-out infinite;mix-blend-mode:screen}@keyframes sw{0%{background-position:120% 0}60%,100%{background-position:-120% 0}}',
    '.h-ceu{align-items:flex-start;text-align:center;padding-top:clamp(120px,17vh,190px)}.h-ceu .wrap{display:flex;flex-direction:column;align-items:center}.h-ceu .chips,.h-ceu .ctas{justify-content:center}.h-ceu .lead{margin-inline:auto;max-width:560px;color:var(--ink);text-shadow:0 1px 16px #000c,0 0 2px #0008}.h-ceu .hd{font-size:clamp(42px,6.6vw,108px);max-width:15ch;text-transform:uppercase;text-wrap:balance}.h-ceu .hd .b{font-style:italic;text-transform:none;color:var(--ac)}.h-ceu .hsh{background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 78%,transparent) 0%,color-mix(in srgb,var(--bg) 40%,transparent) 50%,transparent 66%,var(--bg) 100%)}',
    '.h-shine .hsh{background:radial-gradient(70% 60% at 50% 50%,color-mix(in srgb,var(--bg) 55%,transparent),var(--bg))}',
    /* poster (barbearia) */
    '.h-poster{align-items:center}.pg{display:grid;grid-template-columns:auto .9fr 1fr;gap:clamp(20px,3vw,46px);align-items:center}.vname{writing-mode:vertical-rl;rotate:180deg;font:__FDW__ clamp(40px,6vw,90px)/1 var(--fd);color:transparent;-webkit-text-stroke:1px var(--ac);letter-spacing:.06em;max-height:80svh;overflow:hidden}',
    '.pf{margin:0;position:relative;aspect-ratio:3/4;border-radius:200px 200px var(--r) var(--r);overflow:hidden;border:1px solid var(--line)}.pf .hmi{border-radius:0;box-shadow:none}.pf figcaption{position:absolute;left:0;right:0;bottom:14px;text-align:center;font-size:12px;letter-spacing:.3em;color:#fff;text-shadow:0 2px 10px #000}',
    '.h-poster .hd{font-size:clamp(44px,6vw,96px);line-height:.98}',
    '@media(max-width:860px){.pg{grid-template-columns:1fr}.vname{display:none}.pf{aspect-ratio:4/3.6;border-radius:160px 160px var(--r) var(--r)}.h-poster{padding-top:110px}}',
    /* mega (academia) */
    '.h-mega .giant{-webkit-text-stroke:0;color:var(--ac);opacity:.92;top:38%;mix-blend-mode:normal}.h-mega .hbg{z-index:-1;mask:linear-gradient(180deg,#000 55%,transparent);opacity:.88}.h-mega .hbg img{mix-blend-mode:luminosity}.h-mega .hd{text-transform:uppercase;font-size:clamp(48px,8vw,130px)}.h-mega .b{color:var(--ac)}',
    '.h-mega .hsh{background:linear-gradient(0deg,var(--bg) 6%,transparent 55%)}',
    /* faixa corrida */
    '.mq{overflow:hidden;border-block:1px solid var(--line);padding:22px 0;background:var(--bg2)}.mqt{display:flex;width:max-content;animation:mq 40s linear infinite}.mq span{font:__FDW__ clamp(26px,3.4vw,46px)/1 var(--fd);padding:0 26px;white-space:nowrap;text-transform:uppercase}.mq i{font-style:normal;color:var(--ac);align-self:center}@keyframes mq{to{translate:-50% 0}}',
    /* números */
    '.nums{padding:clamp(60px,9vw,110px) 0}.ng{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}.nb{background:var(--bg);padding:34px 30px}.nb b{display:block;font:__FDW__ clamp(52px,6vw,88px)/1 var(--fd);color:var(--ac);letter-spacing:-.03em}.nb span{color:var(--mut);font-size:15px}',
    /* bento */
    '.bento{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:minmax(220px,auto);gap:14px}.bc{position:relative;border-radius:var(--r);overflow:hidden;background:var(--bg2);border:1px solid var(--line);padding:26px;display:flex;flex-direction:column;justify-content:flex-end;min-height:220px;transition:transform .5s var(--e),border-color .3s;transform-style:preserve-3d}',
    '.bc.big{grid-column:span 2;grid-row:span 2}.bc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:scale 1s var(--e)}.bc.ph::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,var(--bg) 4%,color-mix(in srgb,var(--bg) 30%,transparent) 60%,transparent)}.bc:hover{border-color:var(--ac)}.bc:hover img{scale:1.06}',
    '.bct{position:relative;z-index:1}.bct .n{font-size:13px;color:var(--ac);font-weight:700;letter-spacing:.1em}.bct h3{font:__FDW__ clamp(24px,2.4vw,36px)/1.05 var(--fd);margin:8px 0 6px}.bc.big h3{font-size:clamp(32px,4vw,58px)}.bct p{color:var(--mut);font-size:15px;max-width:440px}.bct em{display:inline-block;margin-top:10px;font-style:normal;font-weight:700;color:var(--ac2)}',
    '.go{position:absolute;right:0;bottom:0;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--ac);color:var(--bg);transform:scale(.6);opacity:0;transition:transform .4s var(--e),opacity .4s var(--e)}.go svg{width:20px}.bc:hover .go,.bc:focus-visible .go{transform:none;opacity:1}',
    '@media(max-width:860px){.bento{grid-template-columns:1fr}.bc.big{grid-column:auto;grid-row:auto;min-height:320px}.go{opacity:1;transform:none}}',
    '.obs{margin-top:18px;color:var(--mut);font-size:13px;font-style:italic}',
    /* história e passos */
    '.lit{font:__FDW__ clamp(30px,4.4vw,64px)/1.15 var(--fd);letter-spacing:-.015em;max-width:1100px}.lit span{opacity:.16;transition:opacity .4s}.lit span.on{opacity:1}',
    '.stp{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.stp li{padding:30px;border-radius:var(--r);border:1px solid var(--line);background:var(--bg2)}.stp span{font:__FDW__ 54px/1 var(--fd);color:var(--ac)}.stp h3{font-size:22px;margin:18px 0 8px}.stp p{color:var(--mut)}@media(max-width:860px){.stp{grid-template-columns:1fr}}',
    /* galeria */
    '.rail{display:flex;gap:14px;overflow-x:auto;padding:0 max(20px,(100% - 1240px)/2) 10px;scroll-snap-type:x mandatory;scrollbar-width:none;cursor:grab}.rail::-webkit-scrollbar{display:none}.rail.drag{cursor:grabbing;scroll-snap-type:none}.rail figure{margin:0;flex:0 0 clamp(260px,32vw,440px);aspect-ratio:4/5;border-radius:var(--r);overflow:hidden;scroll-snap-align:start}.rail img{width:100%;height:100%;object-fit:cover;pointer-events:none}',
    /* avaliações */
    '.rvw{position:relative;min-height:240px}.rq{position:absolute;inset:0;margin:0;opacity:0;transform:translateY(20px);transition:opacity .7s var(--e),transform .7s var(--e);pointer-events:none}.rq.on{opacity:1;transform:none;pointer-events:auto;position:relative}',
    '.rq .st{color:var(--ac2);letter-spacing:.2em}.rq blockquote{margin:16px 0;font:__FDW__ clamp(24px,3.2vw,44px)/1.2 var(--fd);max-width:1000px}.rq figcaption{color:var(--mut)}.rdots{display:flex;gap:8px;margin-top:26px}.rdots button{width:28px;height:4px;border:0;border-radius:4px;background:var(--line);cursor:pointer;padding:0}.rdots button.on{background:var(--ac)}',
    /* chamada final */
    '.fimx{padding:clamp(100px,16vw,200px) 0;text-align:center;background:radial-gradient(60% 80% at 50% 100%,color-mix(in srgb,var(--ac) 26%,transparent),transparent)}.fx{font:__FDW__ clamp(56px,11vw,180px)/.9 var(--fd);letter-spacing:-.04em}.fimx p{color:var(--mut);margin-top:18px;font-size:18px}.fimx .ctas{justify-content:center}',
    /* contato */
    '.cg{display:grid;grid-template-columns:1fr 1.1fr;gap:40px}.addr{font-size:19px;margin:18px 0 16px;max-width:460px}.tl{margin-top:14px}.tl a{display:inline-flex;gap:10px;align-items:center;font-weight:600}.tl svg,.pb-gh svg{width:18px;color:var(--ac)}',
    '.hrs{list-style:none;margin:0;padding:0;max-width:420px}.hrs li{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line);color:var(--mut)}.hrs li.hoje{color:var(--ink);font-weight:700}',
    '.map{border-radius:var(--r);overflow:hidden;border:1px solid var(--line);min-height:380px}.map iframe{width:100%;height:100%;min-height:380px;border:0;filter:grayscale(.6) invert(.9) hue-rotate(180deg) contrast(.9)}@media(max-width:860px){.cg{grid-template-columns:1fr}}',
    /* rodapé */
    '.pft{padding:60px 0 110px;border-top:1px solid var(--line);overflow:hidden}.fbig{font:__FDW__ clamp(60px,15vw,260px)/.85 var(--fd);letter-spacing:-.04em;color:transparent;-webkit-text-stroke:1px var(--line);white-space:nowrap}.frow{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:24px;color:var(--mut);font-size:14px}',
    /* extras */
    '.pfab{position:fixed;right:18px;bottom:18px;z-index:45;width:60px;height:60px;border-radius:50%;display:grid;place-items:center;background:var(--ac);color:var(--bg);box-shadow:0 14px 40px -10px var(--ac);transform:scale(0);transition:transform .5s var(--e)}.pfab svg{width:28px}.pfab.on{transform:none}',
    '.pprog{position:fixed;top:0;left:0;height:3px;width:100%;z-index:60;background:var(--ac);transform-origin:0 50%;transform:scaleX(0)}',
    '.glow{position:fixed;width:520px;height:520px;border-radius:50%;pointer-events:none;z-index:0;background:radial-gradient(circle,color-mix(in srgb,var(--ac) 10%,transparent),transparent 70%);translate:-50% -50%;left:-600px;top:-600px;transition:opacity .4s}@media(hover:none){.glow{display:none}}',
    '.pv{position:fixed;top:0;left:0;right:0;z-index:70;display:flex;justify-content:center;align-items:center;gap:10px;height:42px;font-size:13px;background:#000;color:#fff}.pv img{height:20px;width:auto}.pv a{background:#fff;color:#000;border-radius:99px;padding:4px 12px;font-weight:700}.tem-pv .hero{padding-top:170px}',
    '.pv2{position:fixed;left:14px;bottom:14px;z-index:44;display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border-radius:99px;background:#000c;color:#fff;font-size:12px;backdrop-filter:blur(10px)}.pv2 img{border-radius:50%}.pv2 a{font-weight:700;text-decoration:underline}@media(max-width:600px){.pv2 span{display:none}}',
    ':focus-visible{outline:2px solid var(--ac);outline-offset:3px}',
    /* abertura: a logo do cliente entra, a cortina sobe e o título começa */
    '.pintro{position:fixed;inset:0;z-index:300;display:grid;place-content:center;justify-items:center;gap:14px;background:var(--bg);color:var(--fg);pointer-events:none;transition:transform 1s cubic-bezier(.76,0,.24,1) .75s}',
    '.pil{width:clamp(84px,16vw,132px);aspect-ratio:1;display:grid;place-items:center;border-radius:28%;overflow:hidden;opacity:0;transform:scale(.6);filter:blur(10px);transition:opacity .6s var(--e),transform .8s var(--e),filter .6s var(--e)}.pil img{width:100%;height:100%;object-fit:contain}.pil b{font-size:clamp(30px,6vw,48px);font-weight:800;letter-spacing:-.02em}',
    '.pintro span{font-size:12px;letter-spacing:.32em;text-transform:uppercase;opacity:0;transition:opacity .6s .2s}',
    'body.ready .pil{opacity:1;transform:none;filter:none}body.ready .pintro span{opacity:.7}body.ready .pintro{transform:translateY(-101%)}',
    'body:has(.pintro) .hd .ch{transition-delay:calc(1.15s + var(--i) * 22ms)}',
    '.hbg[data-zoom]{will-change:transform,clip-path}',
    '@media(prefers-reduced-motion:reduce){.pintro{display:none}*,*::before,*::after{animation:none!important;transition:none!important}[data-in],.hd .ch{opacity:1!important;transform:none!important;filter:none!important}.mqt{animation:none}}',
  ].join('');

  /* runtime: vai junto no site (autocontido) */
  function boot() {
    var q = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }, B = document.body;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var pronto = function () { B.classList.add('ready'); };
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(pronto); setTimeout(pronto, 1500); } else pronto();
    /* foto fora do ar some sem deixar buraco */
    q('img').forEach(function (im) { im.addEventListener('error', function () { var f = im.closest('.rail figure'); if (f) f.remove(); else if (im.closest('.bc')) { im.closest('.bc').classList.remove('ph'); im.remove(); } else if (im.closest('.pm')) im.remove(); else im.style.visibility = 'hidden'; }); });
    /* entradas */
    var alvo = q('[data-in]');
    if ('IntersectionObserver' in window && !reduce) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' }); alvo.forEach(function (x) { io.observe(x); }); } else alvo.forEach(function (x) { x.classList.add('in'); });
    /* menu */
    var bur = document.querySelector('.pbur'), menu = document.querySelector('.pmenu');
    if (bur) { bur.addEventListener('click', function () { var on = menu.classList.toggle('on'); bur.setAttribute('aria-expanded', on); }); menu.addEventListener('click', function (e) { if (e.target.closest('a')) { menu.classList.remove('on'); bur.setAttribute('aria-expanded', 'false'); } }); }
    /* rolagem: barra de progresso, menu que some ao descer, parallax, nome gigante deslizando, botão flutuante */
    var nav = document.querySelector('.pnav'), prog = document.querySelector('.pprog'), fab = document.querySelector('.pfab'), py = q('[data-py]'), sx = q('[data-sx]'), ly = 0, tk = 0;
    var lit = q('[data-lit] span'), zm = q('[data-zoom]');
    function rolar() {
      tk = 0; var y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
      if (prog) prog.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
      if (nav) nav.classList.toggle('hide', y > 300 && y > ly && !document.querySelector('.pmenu.on')); ly = y;
      if (fab) fab.classList.toggle('on', y > innerHeight * .7);
      if (!reduce) {
        py.forEach(function (el) { var k = parseFloat(el.getAttribute('data-py')) || .1; if (y < innerHeight * 1.2) el.style.transform = 'translate3d(0,' + (y * k).toFixed(1) + 'px,0)'; });
        zm.forEach(function (el) { var p = Math.min(1, y / (innerHeight * .9)), m = (p * 4).toFixed(2), rr = (p * 44).toFixed(1); el.style.clipPath = p > 0 ? 'inset(0 ' + m + '% 0 ' + m + '% round 0 0 ' + rr + 'px ' + rr + 'px)' : ''; });
        sx.forEach(function (el) { el.style.transform = 'translate3d(' + (-y * .35).toFixed(1) + 'px,0,0)'; });
      }
      if (lit.length) { var box = lit[0].parentNode.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .85 - box.top) / (box.height + innerHeight * .4))), n = Math.round(p * lit.length); lit.forEach(function (s, i) { s.classList.toggle('on', i < n || reduce); }); }
    }
    addEventListener('scroll', function () { if (!tk) tk = requestAnimationFrame(rolar); }, { passive: true }); rolar();
    /* vídeo do topo: pausa fora da tela e para quem prefere menos movimento */
    q('video').forEach(function (v) { if (reduce) { v.removeAttribute('autoplay'); v.pause(); return; } if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }).observe(v); });
    /* números contam até o valor real */
    if ('IntersectionObserver' in window) { var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io2.unobserve(e.target); var el = e.target, txt = el.getAttribute('data-count'), alvo = parseFloat(String(txt).replace(',', '.')); if (isNaN(alvo) || reduce) return; var dec = /[.,]/.test(txt) ? 1 : 0, t0 = performance.now(); (function f(t) { var p = Math.min(1, (t - t0) / 1400), v = alvo * (1 - Math.pow(1 - p, 3)); el.textContent = dec ? v.toFixed(1).replace('.', txt.indexOf(',') >= 0 ? ',' : '.') : Math.round(v); if (p < 1) requestAnimationFrame(f); })(t0); }); }, { threshold: .4 }); q('[data-count]').forEach(function (x) { io2.observe(x); }); }
    /* luz que segue o ponteiro + botões magnéticos + cards com inclinação (só mouse) */
    if (!reduce && matchMedia('(hover:hover) and (pointer:fine)').matches) {
      var gl = document.querySelector('.glow'); addEventListener('pointermove', function (e) { if (gl) { gl.style.left = e.clientX + 'px'; gl.style.top = e.clientY + 'px'; } }, { passive: true });
      q('[data-mag]').forEach(function (b) { b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * .25).toFixed(1) + 'px)'; }); b.addEventListener('pointerleave', function () { b.style.transform = ''; }); });
      q('[data-tilt]').forEach(function (c) { c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = 'perspective(900px) rotateY(' + (x * 6).toFixed(2) + 'deg) rotateX(' + (-y * 6).toFixed(2) + 'deg)'; }); c.addEventListener('pointerleave', function () { c.style.transform = ''; }); });
    }
    /* galeria arrastável */
    q('[data-rail]').forEach(function (r) { var down = false, x0 = 0, s0 = 0; r.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; x0 = e.clientX; s0 = r.scrollLeft; r.classList.add('drag'); }); addEventListener('pointerup', function () { down = false; r.classList.remove('drag'); }); r.addEventListener('pointermove', function (e) { if (down) r.scrollLeft = s0 - (e.clientX - x0); }); });
    /* avaliações trocam sozinhas */
    var rqs = q('.rq'), dots = q('.rdots button'), ri = 0, rt = 0;
    var mostra = function (i) { ri = (i + rqs.length) % rqs.length; rqs.forEach(function (x, k) { x.classList.toggle('on', k === ri); }); dots.forEach(function (x, k) { x.classList.toggle('on', k === ri); }); };
    dots.forEach(function (b, i) { b.addEventListener('click', function () { clearInterval(rt); mostra(i); }); });
    if (rqs.length > 1 && !reduce) rt = setInterval(function () { mostra(ri + 1); }, 6500);
    /* hoje em destaque nos horários */
    var hj = document.querySelector('.hrs li[data-d="' + new Date().getDay() + '"]'); if (hj) hj.classList.add('hoje');
  }

  return { render: render, TEMAS: TEMAS, temaDe: temaDe };
})();
if (typeof globalThis !== 'undefined') globalThis.LS_PRO = LS_PRO;
