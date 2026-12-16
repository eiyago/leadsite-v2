/* LeadSite V2 — pedido guiado: o visitante toca no que precisa e para quando, e a mensagem do WhatsApp sai pronta.
   Qualifica o contato sem formulário: nada é guardado nem enviado a servidor. Sem JavaScript, o botão continua sendo o link normal. */
var NX_PED = (function () {
  var X = {
    pt: { t: 'Diga o que você precisa', p: 'Escolha abaixo e a mensagem sai pronta no WhatsApp. Você confere antes de enviar.', q1: 'O que você procura?', ou: 'Outro assunto', q2: 'Para quando?', qd: ['Hoje', 'Esta semana', 'Sem pressa'], q3: 'Algum detalhe? (opcional)', ph: 'Escreva aqui', mv: 'Sua mensagem', b: 'Enviar pelo WhatsApp', s: 'Enviar por mensagem', m0: 'Olá! Vim pelo site.', m1: 'Procuro: ', m2: 'Para quando: ', m3: 'Detalhe: ' },
    en: { t: 'Tell us what you need', p: 'Pick below and your message is ready to go. You can check it before sending.', q1: 'What are you looking for?', ou: 'Something else', q2: 'When?', qd: ['Today', 'This week', 'No rush'], q3: 'Any details? (optional)', ph: 'Write here', mv: 'Your message', b: 'Send on WhatsApp', s: 'Send as a text', m0: 'Hi! I found you on the website.', m1: 'Looking for: ', m2: 'When: ', m3: 'Details: ' },
    es: { t: 'Cuéntanos qué necesitas', p: 'Elige abajo y el mensaje sale listo en WhatsApp. Puedes revisarlo antes de enviarlo.', q1: '¿Qué buscas?', ou: 'Otro tema', q2: '¿Para cuándo?', qd: ['Hoy', 'Esta semana', 'Sin prisa'], q3: '¿Algún detalle? (opcional)', ph: 'Escribe aquí', mv: 'Tu mensaje', b: 'Enviar por WhatsApp', s: 'Enviar por mensaje', m0: '¡Hola! Vengo de la web.', m1: 'Busco: ', m2: 'Para cuándo: ', m3: 'Detalle: ' }
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* texto do botão: escuro em cor clara, branco em cor escura */
  var lum = function (h) { var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h || ''); if (!m) return -1; var x = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1], l = [0, 2, 4].map(function (i) { var v = parseInt(x.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
  var CSS = '.pdg{max-width:1240px;margin:0 auto;padding:clamp(80px,10vw,140px) clamp(18px,4vw,40px) 0;display:grid;grid-template-columns:1fr 1.15fr;gap:clamp(28px,5vw,80px);align-items:start;text-align:left}.pdg h2{margin:0 0 16px;text-wrap:balance}.pdg .pdp{margin:0;max-width:40ch;opacity:.75}.pdg form{display:grid;gap:26px;margin:0}.pdg fieldset{border:0;margin:0;padding:0;min-width:0}.pdg legend,.pdg .pdl{display:block;padding:0;margin:0 0 12px;font-size:15px;font-weight:600}.pdo{display:flex;flex-wrap:wrap;gap:8px}.pdo label{position:relative;cursor:pointer;max-width:100%}.pdo input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.pdo span{display:flex;align-items:center;min-height:44px;padding:8px 18px;border-radius:22px;border:1px solid color-mix(in srgb,currentColor 24%,transparent);font-size:15px;line-height:1.25;overflow-wrap:anywhere;transition:background .2s,color .2s,border-color .2s,transform .2s cubic-bezier(.16,1,.3,1)}@media(hover:hover){.pdo label:hover span{border-color:currentColor}}.pdo label:active span{transform:scale(.97)}.pdo input:checked+span{background:var(--pa);color:var(--pt);border-color:var(--pa)}.pdo input:focus-visible+span,.pdg textarea:focus-visible,.pdb:focus-visible{outline:2px solid var(--pa);outline-offset:3px}.pdg textarea{display:block;width:100%;box-sizing:border-box;min-height:52px;resize:vertical;padding:14px 18px;border-radius:16px;border:1px solid color-mix(in srgb,currentColor 24%,transparent);background:color-mix(in srgb,currentColor 4%,transparent);color:inherit;font:inherit;font-size:16px}.pdg textarea::placeholder{color:inherit;opacity:.55}.pdm{border-radius:18px;padding:18px 20px;background:color-mix(in srgb,currentColor 7%,transparent)}.pdm b{display:block;font-size:13px;font-weight:600;opacity:.7;margin-bottom:6px}.pdm p{margin:0;white-space:pre-line;overflow-wrap:anywhere;line-height:1.5}.pdb{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:56px;padding:0 30px;border-radius:99px;background:var(--pa);color:var(--pt);font-weight:700;font-size:16px;text-decoration:none;justify-self:start;transition:transform .2s cubic-bezier(.16,1,.3,1)}.pdg a.pdb{color:var(--pt)}.pdb:active{transform:scale(.97)}.pdb svg{width:20px;height:20px;flex:none}@media(max-width:860px){.pdg{grid-template-columns:minmax(0,1fr)}.pdb{justify-self:stretch}}@media(prefers-reduced-motion:reduce){.pdo span,.pdb{transition:none}}';
  function boot() {
    document.querySelectorAll('.pdg form').forEach(function (f) {
      var a = f.querySelector('.pdb'), m = f.querySelector('.pdm p'), X = JSON.parse(f.getAttribute('data-x')), base = a.getAttribute('href');
      f.querySelectorAll('[hidden]').forEach(function (x) { x.hidden = false; });
      function monta() {
        var v = function (n) { var i = f.querySelector('[name=' + n + ']:checked'); return i ? i.value : ''; }, t = f.querySelector('textarea').value.trim(), s = v('pds'), q = v('pdq');
        var msg = [X.m0, s && X.m1 + s, q && X.m2 + q, t && X.m3 + t].filter(Boolean).join('\n');
        m.textContent = msg; a.setAttribute('href', base.replace(/([?&](?:text|body)=)[^&]*/, function (_, k) { return k + encodeURIComponent(msg); }));
      }
      f.addEventListener('input', monta); f.addEventListener('submit', function (e) { e.preventDefault(); a.click(); }); monta();
    });
  }
  /* o: { lg, wa (link do WhatsApp ou SMS já com texto), svcs: ['…'], ac, h2 (style do título), t, p } */
  function html(o) {
    if (!/^(https:\/\/wa\.me|sms:)/.test(o.wa || '') && !o.demo) return '';
    var x = X[o.lg] || X.pt, lm = lum(o.ac), tx = lm < 0 || (o.escuro && lm < .06) ? '' : lm > .19 ? '#101010' : '#fff'; /* fundo escuro com cor da marca escura: a opção marcada sumiria */
    var ac = tx ? o.ac : '#fff', sv = (o.svcs || []).filter(Boolean).slice(0, 6), sms = /^sms:/.test(o.wa);
    var op = function (n, l) { return '<div class="pdo">' + l.map(function (s) { return '<label><input type="radio" name="' + n + '" value="' + esc(s) + '"><span>' + esc(s) + '</span></label>'; }).join('') + '</div>'; };
    return '<style>' + CSS + '</style><section class="pdg" id="pedido" style="--pa:' + ac + ';--pt:' + (tx || '#101010') + '"><div><h2' + (o.h2 ? ' style="' + o.h2 + '"' : '') + (o.cls ? ' class="' + o.cls + '"' : '') + '>' + esc(o.t || x.t) + '</h2><p class="pdp">' + esc(o.p || (sms ? x.p.replace(/ (no|en) WhatsApp/, '') : x.p)) + '</p></div><form data-x="' + esc(JSON.stringify({ m0: o.m0 || x.m0, m1: x.m1, m2: x.m2, m3: x.m3 })) + '">' +
      (sv.length > 1 ? '<fieldset hidden><legend>' + esc(x.q1) + '</legend>' + op('pds', sv.concat(x.ou)) + '</fieldset>' : '') +
      '<fieldset hidden><legend>' + esc(x.q2) + '</legend>' + op('pdq', x.qd) + '</fieldset><label hidden><span class="pdl">' + esc(x.q3) + '</span><textarea rows="1" maxlength="300" placeholder="' + esc(x.ph) + '"></textarea></label>' +
      '<div class="pdm" hidden aria-live="polite"><b>' + esc(x.mv) + '</b><p></p></div><a class="pdb" href="' + (o.wa || '#') + '"' + (sms || /^#/.test(o.wa || '#') ? '' : ' target="_blank" rel="noopener"') + '>' + (o.ic || '') + '<span>' + esc(sms ? x.s : x.b) + '</span></a></form></section><script data-nx>(' + boot.toString() + ')()<\/script>';
  }
  /* toque no serviço: a mensagem do WhatsApp já sai adaptada a ele (usuário, 16/12). k: agendar | pedir | comprar | orcar | saber */
  var SV = {
    pt: { o: 'Olá! Vim pelo site e ', agendar: ['quero agendar: ', '. Quais horários vocês têm?', 'Agendar'], pedir: ['quero pedir: ', '.', 'Pedir'], comprar: ['quero comprar: ', '. Tem disponível?', 'Comprar'], orcar: ['quero um orçamento de: ', '.', 'Pedir orçamento'], saber: ['quero saber mais sobre: ', '. Pode me explicar?', 'Perguntar'], dica: 'Toque no que você quer. A mensagem já sai pronta no WhatsApp.', sms: 'Toque no que você quer. A mensagem já sai pronta.' },
    en: { o: 'Hi! I found you on the website and ', agendar: ['I would like to book: ', '. What times do you have?', 'Book'], pedir: ['I would like to order: ', '.', 'Order'], comprar: ['I would like to buy: ', '. Is it available?', 'Buy'], orcar: ['I would like a quote for: ', '.', 'Get a quote'], saber: ['I would like to know more about: ', '. Can you tell me more?', 'Ask about it'], dica: 'Tap what you need. Your WhatsApp message is written for you.', sms: 'Tap what you need. Your text message is written for you.' },
    es: { o: '¡Hola! Vengo de la web y ', agendar: ['quiero reservar: ', '. ¿Qué horarios tienen?', 'Reservar'], pedir: ['quiero pedir: ', '.', 'Pedir'], comprar: ['quiero comprar: ', '. ¿Está disponible?', 'Comprar'], orcar: ['quiero un presupuesto de: ', '.', 'Pedir presupuesto'], saber: ['quiero saber más sobre: ', '. ¿Me pueden explicar?', 'Preguntar'], dica: 'Toca lo que necesitas. El mensaje ya sale listo en WhatsApp.', sms: 'Toca lo que necesitas. El mensaje ya sale listo.' }
  };
  function srv(nome, k, lg) {
    var x = SV[lg] || SV.pt; nome = String(nome || '').trim();
    if (k === 'agendar' && /\b(curso|mentoria|workshop|course|class|training|formaci[oó]n|taller)/i.test(nome)) k = 'saber'; // curso não se agenda como horário
    var v = x[k] && x[k].length === 3 ? x[k] : x.saber;
    return { msg: x.o + v[0] + nome + v[1], b: v[2] };
  }
  return { html: html, srv: srv, dica: function (lg, sms) { return (SV[lg] || SV.pt)[sms ? 'sms' : 'dica']; } };
})();
if (typeof globalThis !== 'undefined') globalThis.NX_PED = NX_PED;
