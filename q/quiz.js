/* Nexo Digital: quiz de conversao. Sem framework, sem dependencia externa.
   Parte 1 (QuizCore): logica pura, testada em q/test.mjs.
   Parte 2: interface (so roda no navegador). */
(function (g) {
  'use strict';
  var I = g.NEXO_QUIZ_I18N;
  var EU = /^(es-ES|pt-PT|en-(IE|MT)|de|fr|it|nl|fi|el|sk|sl|et|lv|lt|hr|ga|mt)\b/i;

  function fill(s, map) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; });
  }

  function pickLang(param, navLangs) {
    if (param && I.LANGS.indexOf(param) > -1) return param;
    var list = navLangs || [];
    for (var i = 0; i < list.length; i++) {
      var p = String(list[i] || '').slice(0, 2).toLowerCase();
      if (I.LANGS.indexOf(p) > -1) return p;
    }
    return 'en';
  }

  function pickCurrency(lang, curParam, navLang) {
    if (curParam && I.BUDGETS[curParam]) return curParam;
    var nl = String(navLang || '');
    if (lang === 'pt' && !/^pt-PT/i.test(nl)) return 'BRL';
    if (EU.test(nl)) return 'EUR';
    return 'USD';
  }

  // Valor com simbolo e separador definidos em i18n.js (budget.money / budget.sep).
  function money(n, cur, lang) {
    var b = I.T[lang].budget;
    var num = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, b.sep);
    return fill(b.money[cur] || (cur + ' {n}'), { n: num });
  }

  // Faixas de investimento formatadas no idioma e na moeda.
  function budgetOptions(lang, cur) {
    var t = I.T[lang], b = I.BUDGETS[cur], L = lang;
    return [
      { id: 'b1', label: fill(t.budget.upTo, { a: money(b[0], cur, L) }) },
      { id: 'b2', label: fill(t.budget.between, { a: money(b[0], cur, L), b: money(b[1], cur, L) }) },
      { id: 'b3', label: fill(t.budget.between, { a: money(b[1], cur, L), b: money(b[2], cur, L) }) },
      { id: 'b4', label: fill(t.budget.over, { a: money(b[2], cur, L) }) },
      { id: 'talk', label: t.budget.talk }
    ];
  }

  // Recomendacao inicial: regra simples e explicavel.
  function recommend(a) {
    if (a.now === 'good_site') return 'optimize';
    var land = 0, site = 0;
    if (a.goal === 'leads') land += 2;
    if (a.drop === 'before_wa' || a.drop === 'price') land += 1;
    if (a.time === 'reach') land += 1;
    if (a.first === 'contact') land += 1;
    if (a.goal === 'present' || a.goal === 'trust') site += 2;
    if (a.goal === 'fewer_q' || a.goal === 'process') site += 1;
    if (a.first === 'what' || a.first === 'why' || a.first === 'services') site += 1;
    if (a.time === 'repeat' || a.time === 'questions' || a.time === 'photos') site += 1;
    if (a.drop === 'understand' || a.drop === 'compare') site += 1;
    if (a.now === 'old_site') site += 1;
    return land > site ? 'landing' : 'site';
  }

  function optShort(lang, q, id) {
    var o = id && I.T[lang].q[q].opts[id];
    return o ? o.short : '';
  }

  function budgetLabel(lang, cur, id) {
    if (!id || id === 'talk') return I.T[lang].wa.noBudget;
    var o = budgetOptions(lang, cur).filter(function (x) { return x.id === id; })[0];
    return o ? o.label : I.T[lang].wa.noBudget;
  }

  // Texto curto para o WhatsApp: so o resumo das respostas, nada pessoal.
  function buildMessage(lang, cur, a) {
    var w = I.T[lang].wa, rec = I.T[lang].rec[recommend(a)].name;
    var lines = [w.hello];
    var add = function (k, v) { if (v) lines.push(k + ': ' + v); };
    add(w.goal, optShort(lang, 'goal', a.goal));
    add(w.drop, optShort(lang, 'drop', a.drop));
    add(w.now, optShort(lang, 'now', a.now));
    add(w.when, optShort(lang, 'when', a.when));
    add(w.budget, budgetLabel(lang, cur, a.budget));
    add(w.rec, rec);
    lines.push(w.ask);
    return lines.join('\n');
  }

  function buildWaUrl(lang, cur, a) {
    return 'https://wa.me/' + I.WHATSAPP + '?text=' + encodeURIComponent(buildMessage(lang, cur, a));
  }

  g.QuizCore = {
    fill: fill, pickLang: pickLang, pickCurrency: pickCurrency, budgetOptions: budgetOptions,
    recommend: recommend, buildMessage: buildMessage, buildWaUrl: buildWaUrl
  };

  if (typeof document === 'undefined') return;

  /* ------------------------------------------------------------ interface */

  // Eventos: contagem anonima local + medir.js (GA4 so com aceite).
  function track(name, props) {
    try {
      var k = 'nexo_quiz_counts', c = JSON.parse(localStorage.getItem(k) || '{}');
      c[name] = (c[name] || 0) + 1;
      localStorage.setItem(k, JSON.stringify(c));
    } catch (e) { /* modo privado: ignora */ }
    if (g.NEXO_MEDIR) { try { g.NEXO_MEDIR(name, props); } catch (e) { /* medir nunca trava o quiz */ } return; }
    var dl = g.dataLayer;
    if (dl && typeof dl.push === 'function') {
      var ev = { event: name };
      for (var p in props) if (Object.prototype.hasOwnProperty.call(props, p)) ev[p] = props[p];
      dl.push(ev);
    }
  }
  g.track = track;

  // Ilustracoes em SVG (mockups simples, sem marca de terceiros).
  var S = {
    browser: '<rect x="4" y="6" width="56" height="40" rx="5" class="f"/><path d="M4 14h56" class="l"/><circle cx="9" cy="10" r="1.3" class="d"/><circle cx="13" cy="10" r="1.3" class="d"/>',
    phone: '<rect x="20" y="3" width="24" height="44" rx="5" class="f"/>',
    bubble: function (x, y, w) { return '<path d="M' + x + ' ' + y + 'h' + w + 'a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H' + (x + 8) + 'l-5 4v-4h-1a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z" class="f"/>'; }
  };
  var ART = {
    what: S.browser + '<rect x="10" y="20" width="30" height="5" rx="2" class="a"/><rect x="10" y="29" width="22" height="3" rx="1.5" class="m"/><rect x="10" y="36" width="14" height="5" rx="2.5" class="g"/>',
    why: S.browser + '<path d="M12 22l2 2 4-4M12 30l2 2 4-4M12 38l2 2 4-4" class="k"/><rect x="22" y="21" width="28" height="3" rx="1.5" class="m"/><rect x="22" y="29" width="24" height="3" rx="1.5" class="m"/><rect x="22" y="37" width="26" height="3" rx="1.5" class="m"/>',
    services: S.browser + '<rect x="9" y="19" width="14" height="22" rx="2" class="a"/><rect x="25" y="19" width="14" height="22" rx="2" class="m"/><rect x="41" y="19" width="14" height="22" rx="2" class="m"/>',
    contact: S.phone + '<rect x="24" y="10" width="16" height="3" rx="1.5" class="m"/><rect x="24" y="16" width="12" height="3" rx="1.5" class="m"/><rect x="24" y="35" width="16" height="6" rx="3" class="g"/>',
    understand: S.browser + '<path d="M28 24a4 4 0 1 1 5.5 3.7c-1 .5-1.5 1.2-1.5 2.3v1" class="k"/><circle cx="32" cy="36" r="1.4" class="d"/>',
    compare: '<rect x="6" y="8" width="24" height="36" rx="4" class="f"/><rect x="34" y="8" width="24" height="36" rx="4" class="f"/><rect x="10" y="14" width="16" height="10" rx="2" class="a"/><rect x="38" y="14" width="16" height="10" rx="2" class="m"/><rect x="10" y="29" width="14" height="3" rx="1.5" class="m"/><rect x="38" y="29" width="14" height="3" rx="1.5" class="m"/>',
    price: '<path d="M10 26l16-16h20v20L30 46z" class="f"/><circle cx="39" cy="17" r="3" class="a"/><rect x="20" y="27" width="14" height="3" rx="1.5" class="m" transform="rotate(-45 27 28)"/>',
    before_wa: S.phone + S.bubble(24, 12, 12) + '<rect x="24" y="35" width="16" height="6" rx="3" class="g"/>',
    unsure: '<circle cx="32" cy="25" r="17" class="f dash"/><path d="M27 21a5 5 0 1 1 7 4.6c-1.2.6-2 1.5-2 2.9v1" class="k"/><circle cx="32" cy="34" r="1.5" class="d"/>',
    repeat: S.bubble(8, 8, 26) + S.bubble(22, 26, 26),
    questions: S.bubble(12, 10, 36) + '<path d="M28 15a3.5 3.5 0 1 1 4.8 3.2c-.9.4-1.3 1-1.3 2v.6" class="k"/><circle cx="31.5" cy="25" r="1.2" class="d"/>',
    photos: '<rect x="14" y="8" width="34" height="26" rx="3" class="m"/><rect x="10" y="14" width="34" height="28" rx="3" class="f"/><path d="M14 38l9-10 7 7 5-4 6 7" class="k"/><circle cx="35" cy="21" r="2.5" class="a"/>',
    organize: '<rect x="10" y="8" width="44" height="36" rx="4" class="f"/><circle cx="17" cy="17" r="3" class="a"/><circle cx="17" cy="26" r="3" class="m"/><circle cx="17" cy="35" r="3" class="m"/><rect x="24" y="15.5" width="24" height="3" rx="1.5" class="m"/><rect x="24" y="24.5" width="20" height="3" rx="1.5" class="m"/><rect x="24" y="33.5" width="22" height="3" rx="1.5" class="m"/>',
    reach: S.phone + '<rect x="24" y="30" width="16" height="7" rx="3.5" class="g"/><path d="M38 44l-3-7 7 2-2.5 1.5L42 43z" class="hand"/>',
    social: '<rect x="12" y="6" width="40" height="40" rx="5" class="f"/><g class="m"><rect x="16" y="10" width="10" height="10" rx="1.5"/><rect x="27" y="10" width="10" height="10" rx="1.5"/><rect x="38" y="10" width="10" height="10" rx="1.5"/><rect x="16" y="21" width="10" height="10" rx="1.5"/><rect x="38" y="21" width="10" height="10" rx="1.5"/><rect x="16" y="32" width="10" height="10" rx="1.5"/><rect x="27" y="32" width="10" height="10" rx="1.5"/><rect x="38" y="32" width="10" height="10" rx="1.5"/></g><rect x="27" y="21" width="10" height="10" rx="1.5" class="a"/>',
    old_site: S.browser + '<rect x="10" y="19" width="20" height="3" rx="1.5" class="m"/><rect x="10" y="25" width="40" height="3" rx="1.5" class="m"/><rect x="10" y="31" width="34" height="3" rx="1.5" class="m"/><path d="M48 18l-4 8 4 4-3 8" class="k warn"/>',
    good_site: S.browser + '<rect x="10" y="20" width="24" height="5" rx="2" class="a"/><rect x="10" y="29" width="18" height="3" rx="1.5" class="m"/><circle cx="47" cy="31" r="7" class="g"/><path d="M44 31l2 2 4-4" class="kw"/>',
    referral: '<circle cx="18" cy="18" r="6" class="m"/><path d="M8 40c0-6 4.5-10 10-10s10 4 10 10" class="m"/>' + S.bubble(32, 10, 22) + '<rect x="36" y="15" width="14" height="3" rx="1.5" class="g"/>',
    mix: '<rect x="6" y="12" width="20" height="20" rx="4" class="m"/><rect x="22" y="18" width="20" height="20" rx="4" class="f"/><rect x="38" y="10" width="20" height="20" rx="4" class="a"/>',
    leads: '<rect x="10" y="22" width="44" height="22" rx="4" class="f"/><path d="M10 32h12l3 5h14l3-5h12" class="l"/><path d="M32 4v14M26 12l6 6 6-6" class="k"/>',
    present: S.browser + '<rect x="9" y="19" width="22" height="22" rx="2" class="a"/><rect x="35" y="20" width="18" height="3" rx="1.5" class="m"/><rect x="35" y="27" width="14" height="3" rx="1.5" class="m"/><rect x="35" y="35" width="12" height="5" rx="2.5" class="g"/>',
    trust: '<path d="M32 5l18 7v12c0 11-8 19-18 23-10-4-18-12-18-23V12z" class="f"/><path d="M24 26l6 6 11-12" class="k"/>',
    fewer_q: S.bubble(10, 8, 30) + S.bubble(10, 8, 30).replace('class="f"', 'class="f ghost" transform="translate(14 18)"') + '<path d="M24 14h16" class="k"/>',
    process: '<rect x="6" y="8" width="16" height="36" rx="3" class="f"/><rect x="24" y="8" width="16" height="36" rx="3" class="f"/><rect x="42" y="8" width="16" height="36" rx="3" class="f"/><rect x="9" y="12" width="10" height="6" rx="1.5" class="m"/><rect x="9" y="21" width="10" height="6" rx="1.5" class="m"/><rect x="27" y="12" width="10" height="6" rx="1.5" class="a"/><rect x="45" y="12" width="10" height="6" rx="1.5" class="g"/>',
    asap: '<path d="M34 4L16 28h13l-4 20 20-26H32z" class="a"/>',
    weeks: '<rect x="10" y="10" width="44" height="36" rx="4" class="f"/><path d="M10 19h44" class="l"/><path d="M20 6v8M44 6v8" class="k"/><g class="m"><rect x="15" y="24" width="7" height="6" rx="1"/><rect x="25" y="24" width="7" height="6" rx="1"/><rect x="15" y="34" width="7" height="6" rx="1"/><rect x="35" y="34" width="7" height="6" rx="1"/></g><rect x="35" y="24" width="7" height="6" rx="1" class="a"/>',
    research: '<circle cx="27" cy="22" r="13" class="f"/><path d="M37 32l12 12" class="k thick"/><rect x="20" y="20" width="14" height="3" rx="1.5" class="m"/>',
    undecided: '<circle cx="18" cy="26" r="4" class="m"/><circle cx="32" cy="26" r="4" class="m"/><circle cx="46" cy="26" r="4" class="a"/>'
  };
  function art(id) {
    return '<svg class="art" viewBox="0 0 64 50" aria-hidden="true" focusable="false">' + (ART[id] || '') + '</svg>';
  }

  var CHECK = '<svg class="chk" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>';

  var params = new URLSearchParams(location.search);
  var navLangs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
  var state = {
    lang: pickLang((params.get('lang') || '').toLowerCase(), navLangs),
    cur: null,
    step: -1, // -1 entrada, 0..5 perguntas, 6 faixa, 7 resultado
    answers: {},
    locked: false,
    started: false,
    completed: false
  };
  state.cur = pickCurrency(state.lang, (params.get('cur') || '').toUpperCase(), navLangs[0]);

  var TOTAL = I.QUESTIONS.length + 1; // + faixa opcional
  var reduce = g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)');
  function rm() { return !!(reduce && reduce.matches); }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $('#app'), bar = $('#bar'), barFill = $('#barFill'), live = $('#live'), langNav = $('#lang');

  function t() { return I.T[state.lang]; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function applyMeta() {
    var m = t().meta;
    document.documentElement.lang = m.htmlLang;
    document.title = m.title;
    var d = $('meta[name="description"]'); if (d) d.setAttribute('content', m.description);
    $('#brandTag').textContent = t().ui.brandTag;
    langNav.setAttribute('aria-label', t().ui.langLabel);
    bar.setAttribute('aria-label', t().ui.progress);
    var btns = langNav.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-lang') === state.lang ? 'true' : 'false');
  }

  function setProgress() {
    var n = state.step < 0 ? 0 : Math.min(state.step + 1, TOTAL);
    var done = state.step >= TOTAL;
    bar.hidden = state.step < 0;
    var pct = done ? 100 : Math.round(((n - 1) / TOTAL) * 100);
    barFill.style.transform = 'scaleX(' + pct / 100 + ')';
    bar.setAttribute('aria-valuenow', String(done ? TOTAL : n - 1));
    bar.setAttribute('aria-valuemax', String(TOTAL));
  }

  function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }

  function stepLabel() {
    var s = fill(t().ui.step, { n: state.step + 1, t: TOTAL });
    return state.step === TOTAL - 1 ? s + ' (' + t().ui.optional + ')' : s;
  }

  function render(focus) {
    applyMeta();
    setProgress();
    var html;
    if (state.step < 0) html = viewIntro();
    else if (state.step < I.QUESTIONS.length) html = viewQuestion(I.QUESTIONS[state.step]);
    else if (state.step === I.QUESTIONS.length) html = viewBudget();
    else html = viewResult();
    app.innerHTML = '<div class="screen' + (rm() ? '' : ' enter') + '">' + html + '</div>';
    if (state.step >= 0 && state.step < TOTAL) announce(stepLabel());
    if (focus) {
      var h = app.querySelector('[data-focus]');
      if (h) h.focus({ preventScroll: true });
      g.scrollTo(0, 0);
    }
  }

  function viewIntro() {
    var u = t().ui;
    return '<section class="intro" aria-labelledby="qt">' +
      '<div class="intro-copy">' +
      '<p class="eyb">' + esc(u.introEyebrow) + '</p>' +
      '<h1 id="qt" tabindex="-1" data-focus>' + esc(u.introTitle) + '</h1>' +
      '<p class="lead">' + esc(u.introText) + '</p>' +
      '<button type="button" class="btn btn-main" data-act="start">' + esc(u.start) + '<span aria-hidden="true">&rarr;</span></button>' +
      '<p class="note">' + esc(u.introTime) + '</p>' +
      '</div>' +
      '<figure class="phones">' +
      '<img src="img/demo-barbearia.webp" width="200" height="430" alt="" decoding="async" fetchpriority="high">' +
      '<img src="img/demo-salao.webp" width="200" height="428" alt="" decoding="async" loading="lazy">' +
      '<figcaption>' + esc(u.introDemo) + '</figcaption>' +
      '</figure>' +
      '</section>';
  }

  function backBtn() {
    return '<button type="button" class="btn-back" data-act="back"><span aria-hidden="true">&larr;</span> ' + esc(t().ui.back) + '</button>';
  }

  function viewQuestion(q) {
    var tq = t().q[q.id], sel = state.answers[q.id];
    var cards = q.opts.map(function (id, i) {
      var on = sel === id;
      return '<li><button type="button" class="card' + (on ? ' is-on' : '') + '" data-q="' + q.id + '" data-v="' + id + '" aria-pressed="' + on + '">' +
        '<span class="pic">' + art(id) + '</span>' +
        '<span class="lbl">' + esc(tq.opts[id].label) + '</span>' +
        '<span class="key" aria-hidden="true">' + (i + 1) + '</span>' + CHECK +
        '</button></li>';
    }).join('');
    return '<section class="q" aria-labelledby="qt">' +
      '<div class="q-top">' + backBtn() + '<span class="count">' + esc(stepLabel()) + '</span></div>' +
      '<h2 id="qt" tabindex="-1" data-focus>' + esc(tq.title) + '</h2>' +
      '<ul class="cards" role="list" aria-labelledby="qt">' + cards + '</ul>' +
      '</section>';
  }

  function viewBudget() {
    var b = t().budget, sel = state.answers.budget;
    var items = budgetOptions(state.lang, state.cur).map(function (o, i) {
      var on = sel === o.id;
      return '<li><button type="button" class="card card-row' + (o.id === 'talk' ? ' talk' : '') + (on ? ' is-on' : '') + '" data-q="budget" data-v="' + o.id + '" aria-pressed="' + on + '">' +
        '<span class="lbl">' + esc(o.label) + '</span><span class="key" aria-hidden="true">' + (i + 1) + '</span>' + CHECK + '</button></li>';
    }).join('');
    return '<section class="q" aria-labelledby="qt" aria-describedby="bh">' +
      '<div class="q-top">' + backBtn() + '<span class="count">' + esc(stepLabel()) + '</span></div>' +
      '<h2 id="qt" tabindex="-1" data-focus>' + esc(b.title) + '</h2>' +
      '<p class="hint" id="bh">' + esc(b.hint) + '</p>' +
      '<ul class="cards rows" role="list" aria-labelledby="qt">' + items + '</ul>' +
      '<button type="button" class="btn-skip" data-act="skip">' + esc(t().ui.skip) + '</button>' +
      '</section>';
  }

  function viewResult() {
    var u = t().ui, a = state.answers, recId = recommend(a), r = t().rec[recId];
    var lab = function (q) { return a[q] ? t().q[q].opts[a[q]].label : ''; };
    var rows = [[u.sumGoal, lab('goal')], [u.sumDrop, lab('drop')], [u.sumNow, lab('now')]]
      .filter(function (x) { return x[1]; })
      .map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('');
    var goalShort = a.goal ? t().q.goal.opts[a.goal].short : '';
    var url = buildWaUrl(state.lang, state.cur, a);
    return '<section class="result" aria-labelledby="qt">' +
      '<div class="q-top">' + backBtn() + '</div>' +
      '<p class="eyb">' + esc(u.resultEyebrow) + '</p>' +
      '<h2 id="qt" tabindex="-1" data-focus>' + esc(r.name) + '</h2>' +
      '<p class="rec-text">' + esc(r.text) + '</p>' +
      '<div class="sum"><p class="sum-lead">' + esc(u.resultLead) + '</p><dl>' + rows + '</dl></div>' +
      (goalShort ? '<p class="rec-sum">' + esc(fill(t().rec.summary, { goal: goalShort })) + '</p>' : '') +
      '<p class="disc">' + esc(u.disclaimer) + '</p>' +
      '<a class="btn btn-wa" id="wa" href="' + esc(url) + '" target="_blank" rel="noopener">' + WA_ICON + esc(u.waButton) + '</a>' +
      '<p class="wa-note">' + esc(u.waNote) + '</p>' +
      '<p class="wa-note small">' + esc(u.waPrivacy) + '</p>' +
      '<button type="button" class="btn-skip" data-act="restart">' + esc(u.restart) + '</button>' +
      '</section>';
  }

  function go(step) {
    state.step = step;
    if (step === TOTAL && !state.completed) {
      state.completed = true;
      track('quiz_complete', { lang: state.lang, rec: recommend(state.answers) });
    }
    render(true);
  }

  function choose(btn) {
    if (state.locked) return; // protege contra clique duplo
    state.locked = true;
    var q = btn.getAttribute('data-q'), v = btn.getAttribute('data-v');
    state.answers[q] = v;
    var all = app.querySelectorAll('.card');
    for (var i = 0; i < all.length; i++) {
      var on = all[i] === btn;
      all[i].classList.toggle('is-on', on);
      all[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (!rm()) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    announce(t().ui.selected);
    track('quiz_answer', { lang: state.lang, q: q, a: v, step: state.step + 1 });
    setTimeout(function () { state.locked = false; go(state.step + 1); }, rm() ? 60 : 260);
  }

  var lastWa = 0;
  app.addEventListener('click', function (e) {
    var el = e.target.closest('button, a');
    if (!el || !app.contains(el)) return;
    if (el.id === 'wa') {
      var now = Date.now();
      if (now - lastWa < 1500) { e.preventDefault(); return; }
      lastWa = now;
      track('whatsapp_click', { lang: state.lang, rec: recommend(state.answers), budget: state.answers.budget || 'none' });
      return;
    }
    if (el.classList.contains('card')) { choose(el); return; }
    var act = el.getAttribute('data-act');
    if (state.locked) return;
    if (act === 'start') {
      if (!state.started) { state.started = true; track('quiz_start', { lang: state.lang }); }
      go(0);
    } else if (act === 'back') {
      go(state.step - 1);
    } else if (act === 'skip') {
      delete state.answers.budget;
      go(state.step + 1);
    } else if (act === 'restart') {
      state.answers = {}; state.completed = false; go(-1);
    }
  });

  // Teclas 1-9 escolhem a opcao da tela atual.
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || !/^[1-9]$/.test(e.key)) return;
    if (state.step < 0 || state.step >= TOTAL) return;
    var cards = app.querySelectorAll('.card');
    var c = cards[Number(e.key) - 1];
    if (c) { e.preventDefault(); c.focus(); choose(c); }
  });

  langNav.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-lang]');
    if (!b || b.getAttribute('data-lang') === state.lang) return;
    state.lang = b.getAttribute('data-lang');
    state.cur = pickCurrency(state.lang, (params.get('cur') || '').toUpperCase(), navLangs[0]);
    params.set('lang', state.lang);
    try { history.replaceState(null, '', location.pathname + '?' + params.toString()); } catch (err) { /* file:// */ }
    render(false);
  });

  render(false);
  track('landing_view', { lang: state.lang });
})(typeof window !== 'undefined' ? window : globalThis);
