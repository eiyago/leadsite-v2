/* Gera o site da Nexo Digital (studio/) em português, espanhol e inglês.
   Uso:  node studio/_src/build.mjs
   Textos em content.mjs, projetos do portfólio em projects.mjs, visual em ../assets/studio.css,
   comportamento em ../assets/studio.js e chaves de integração em ../config.js. */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { T, SITE, LANGS } from './content.mjs';
import { PROJECTS, CATS } from './projects.mjs';
import { Q, SAY, EXAMPLE, SIDES } from './quiz.mjs';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(SRC, '..');
// quem chega pelo endereço antigo (GitHub) vai para o novo, sem perder o idioma nem a origem do anúncio
const MOVED = `<script>if(location.hostname==="eiyago.github.io")location.replace("${SITE.url}"+location.pathname.replace(/^\\/leadsite-v2\\/studio\\/?/,"")+location.search+location.hash)</script>`;
/* versão dos arquivos: sai do conteúdo deles, então muda sozinha a cada alteração e o navegador nunca usa cópia antiga */
const V = createHash('sha256').update(['assets/studio.js', 'assets/studio.css', 'config.js'].map((f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r/g, '')).join('')).digest('hex').slice(0, 10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const write = (rel, txt) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); return rel; };
const pad = (n) => String(n).padStart(2, '0');

/* ícones: traço único de 1.5, mesma grade de 24 px */
const ic = (d, c = '') => `<svg class="ic${c ? ' ' + c : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const I = {
  arrow: ic('<path d="M5 12h14M13 6l6 6-6 6"/>', 'ic-arrow'),
  out: ic('<path d="M7 17 17 7M8 7h9v9"/>', 'ic-out'),
  plus: ic('<path d="M12 5v14M5 12h14"/>', 'ic-plus'),
  close: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
  menu: ic('<path d="M4 8h16M4 16h16"/>'),
  back: ic('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
};
/* abertura: sites em movimento nos celulares. Em português, gravações dos modelos (assets/vid/<id>.mp4 + capa img/hero/m-<id>.webp);
   em espanhol e inglês, as telas já traduzidas do portfólio. */
const SHOW = {
  pt: ['salao', 'auto', 'estetica', 'burger', 'solar', 'restaurante', 'agro', 'fitness'],
  es: ['restaurante', 'lumen', 'zenith', 'clinica', 'aurevon'],
  en: ['restaurante', 'lumen', 'zenith', 'clinica', 'aurevon'],
};
const GOLD = { pt: 'à altura', es: 'a la altura', en: 'equal to' }; // daqui em diante o título fica dourado
const gilt = (s, from) => { const n = s.slice(0, s.indexOf(from)).split(' ').length - 1; return s.split(' ').map((w, i) => `<span class="w${i >= n ? ' au' : ''}" style="--i:${i}">${esc(w)}</span>`).join(' '); };
const words = (s) => s.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(' ');
const SEAL = `<svg class="seal" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="${[...Array(72).keys()].map((k) => { const a = k * Math.PI / 36, r = 10.5 + 1.1 * Math.cos(a * 10); return (k ? 'L' : 'M') + (12 + r * Math.sin(a)).toFixed(1) + ' ' + (12 - r * Math.cos(a)).toFixed(1); }).join('')}Z"/><path fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="m7.6 12.4 3 3 5.8-6.2"/></svg>`;
const ONE = {
  pt: { lead: 'Estudos de design navegáveis, com marcas fictícias. Abra e veja como o seu site pode ficar.', what: 'O que criamos', how: 'Como funciona', prev: 'Projetos anteriores', next: 'Próximos projetos' },
  es: { lead: 'Estudios de diseño navegables, con marcas ficticias. Ábrelos y mira cómo puede quedar tu sitio.', what: 'Qué creamos', how: 'Cómo funciona', prev: 'Proyectos anteriores', next: 'Próximos proyectos' },
  en: { lead: 'Live design studies for fictional brands. Open one and see how your website could look.', what: 'What we create', how: 'How it works', prev: 'Previous projects', next: 'Next projects' },
};
const MARK = `<svg class="mark" viewBox="0 0 1024 1024" aria-hidden="true" focusable="false"><rect width="1024" height="1024" rx="210" fill="#3628f9"/><path fill="#fff" d="M225 205h100l472 613H668L328 376v442H225z"/><path fill="#fff" d="M687 205h110L541 818H431z"/></svg>`;
const OUTLINE = `<svg class="final-mark" viewBox="0 0 1024 1024" aria-hidden="true" focusable="false"><path d="M225 205h100l472 613H668L328 376v442H225z"/><path d="M687 205h110L541 818H431z"/></svg>`;

/* telas traduzidas: <id>-d.<idioma>.webp; sem elas, usa a versão em português */
let LG = 'pt';
const shot = (id, kind) => { const f = `${id}-${kind}.${LG}.webp`; return LG !== 'pt' && fs.existsSync(path.join(OUT, 'assets/img', f)) ? f : `${id}-${kind}.webp`; };
const frame = (id, { eager = false, sizes = '(min-width: 900px) 46vw, 92vw', cls = '', attr = '' } = {}) =>
  `<figure class="fr${cls ? ' ' + cls : ''}"${attr}><div class="fr-bar" aria-hidden="true"><i></i><i></i><i></i></div><img src="{A}img/${shot(id, 'd-sm')}" srcset="{A}img/${shot(id, 'd-sm')} 640w, {A}img/${shot(id, 'd')} 1280w" sizes="${sizes}" width="1280" height="800" alt=""${eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"'}></figure>`;

function diagram(n, label) {
  const box = (x, y, t, main) => `<g><rect x="${x}" y="${y}" width="132" height="46" rx="5" class="${main ? 'dg-main' : 'dg-box'}"/><text x="${x + 66}" y="${y + 28}" text-anchor="middle" class="${main ? 'dg-tm' : 'dg-t'}">${esc(t)}</text></g>`;
  return `<svg class="dg" viewBox="0 0 560 348" role="img" aria-label="${esc(label)}">
<g class="dg-l"><path d="M214 151H86V70"/><path d="M346 151h128V70"/><path d="M214 197H86v81"/><path d="M346 197h128v81"/><path d="M280 197v81"/></g>
<g class="dg-d"><circle cx="86" cy="151" r="3"/><circle cx="474" cy="151" r="3"/><circle cx="86" cy="197" r="3"/><circle cx="474" cy="197" r="3"/><circle cx="280" cy="238" r="3"/></g>
${box(20, 24, n.crm)}${box(408, 24, n.wa)}${box(20, 278, n.pay)}${box(408, 278, n.an)}${box(214, 278, n.cal)}${box(214, 151, n.site, true)}
</svg>`;
}

function page(lang) {
  LG = lang;
  const t = T[lang], L = LANGS[lang], q = Q[lang];
  const up = lang === 'pt' ? '' : '../';        // volta para studio/
  const A = up + 'assets/';
  const url = SITE.url + L.dir;
  const demo = (p) => p.url.demo ? `${up}../modelos.html?m=${p.url.demo}${lang === 'pt' ? '' : '&amp;l=' + lang}` : esc(p.url);
  const wa = (msg) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}`;
  const ig = SITE.instagram[lang];
  const alt = Object.entries(LANGS).map(([k, v]) => `<link rel="alternate" hreflang="${v.code}" href="${SITE.url}${v.dir}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE.url}">`;
  const langLinks = (cls) => Object.entries(LANGS).map(([k, v]) => `<a class="${cls}" href="${up}${v.dir || './'}" hreflang="${v.code}" lang="${v.code}"${k === lang ? ' aria-current="true"' : ''} data-lang="${k}" title="${v.label}">${v.short}</a>`).join('');
  const faq = [0, 1, 5, 6, 7, 8].map((n) => t.faq.items[n]); // as outras três já estão respondidas na página

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': SITE.url + '#org', name: 'Nexo Digital', url, description: t.meta.desc, logo: SITE.url + 'assets/img/icon-512.png', image: SITE.url + 'assets/img/og.jpg', email: SITE.email, sameAs: Object.values(SITE.instagram).map((h) => 'https://www.instagram.com/' + h + '/'), knowsLanguage: ['pt', 'es', 'en'], knowsAbout: t.solutions.items.map((s) => s.t), contactPoint: { '@type': 'ContactPoint', contactType: 'sales', telephone: '+' + SITE.whatsapp, email: SITE.email, availableLanguage: ['Portuguese', 'Spanish', 'English'] } },
      { '@type': 'WebSite', '@id': url + '#site', url, name: 'Nexo Digital', inLanguage: L.code, publisher: { '@id': SITE.url + '#org' } },
      { '@type': 'FAQPage', '@id': url + '#faq', inLanguage: L.code, mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };

  const i18n = {
    lang, code: L.code, form: { err: t.form.err, ok: t.form.ok, step: t.form.step, steps: t.form.steps, send: t.form.send, sending: t.form.sending, msg: t.form.msg, other: t.form.other,
      labels: { name: t.form.name, company: t.form.company, email: t.form.email, phone: t.form.phone, country: t.form.country, segment: t.form.segment, ptype: t.form.ptype, hasSite: t.form.hasSite, goal: t.form.goal, budget: t.form.budget, notes: t.form.notes },
      ptypes: Object.fromEntries(t.form.ptypes), hasSite: Object.fromEntries(t.form.hasSiteOpts), budgets: Object.fromEntries(t.form.budgets) },
    consent: t.consent, close: t.nav.close,
    quiz: { ...q, say: SAY[lang], sides: SIDES, mids: EXAMPLE, phones: Object.fromEntries([...new Set([...Object.values(EXAMPLE), ...Object.values(SIDES).flat()])].map((id) => [id, '{A}img/' + shot(id, 'm')])), why: q.why.talk, material: undefined, notes: undefined, caveat: undefined, thumbs: Object.fromEntries(['autoridade', 'contatos', 'vender', 'integrar'].map((k) => [k, `{A}img/quiz/${k}.webp`])), examples: Object.fromEntries(Object.entries(EXAMPLE).map(([k, id]) => [k, demo(PROJECTS.find((p) => p.id === id)).replace('&amp;', '&')])) },
  };

  const sel = (name, label, opts, { req = true, ac = '' } = {}) => `<div class="fld"><label for="f-${name}">${esc(label)}</label><select class="in" id="f-${name}" name="${name}"${req ? ' required' : ''}${ac ? ` autocomplete="${ac}"` : ''}><option value="">${esc(t.form.choose)}</option>${opts.map((o) => `<option>${esc(o)}</option>`).join('')}</select><p class="msg" id="f-${name}-e" hidden></p></div>`;
  const inp = (name, label, { type = 'text', ac = '', max = 120, mode = '' } = {}) => `<div class="fld"><label for="f-${name}">${esc(label)}</label><input class="in" id="f-${name}" name="${name}" type="${type}"${ac ? ` autocomplete="${ac}"` : ''}${mode ? ` inputmode="${mode}"` : ''} maxlength="${max}" required><p class="msg" id="f-${name}-e" hidden></p></div>`;
  const radios = (name, label, opts, col = false) => `<div class="fld" role="radiogroup" aria-labelledby="l-${name}" data-group="${name}"><p class="lab" id="l-${name}">${esc(label)}</p><div class="opts${col ? ' opts-col' : ''}">${opts.map(([v, l]) => `<label class="opt"><input type="radio" name="${name}" value="${esc(v)}"><span>${esc(l)}</span></label>`).join('')}</div><p class="msg" id="f-${name}-e" hidden></p></div>`;

  const html = `<!doctype html>
<html lang="${L.code}">
<head>
<meta charset="utf-8">
${MOVED}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t.meta.title)}</title>
<meta name="description" content="${esc(t.meta.desc)}">
<link rel="canonical" href="${url}">
${SITE.googleVerification ? `<meta name="google-site-verification" content="${esc(SITE.googleVerification)}">\n` : ''}${alt}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Nexo Digital">
<meta property="og:locale" content="${L.og}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(t.meta.title)}">
<meta property="og:description" content="${esc(t.meta.desc)}">
<meta property="og:image" content="${SITE.url}assets/img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#08080b">
<link rel="icon" type="image/png" href="{A}img/icon-64.png">
<link rel="apple-touch-icon" href="{A}img/icon-512.png">
<link rel="preload" href="{A}fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{A}studio.css?v=${V}">
<script>document.documentElement.classList.add('js');(function(h,l){function c(){if(l.hash==='#quiz'||/[?&]quiz(&|=|$)/.test(l.search))h.replaceState(null,'',l.pathname+l.search.replace(/([?&])quiz(=[^&]*)?(&|$)/,'$1').replace(/[?&]$/,''))}h.scrollRestoration='manual';c();addEventListener('hashchange',c)})(history,location)</script>
<script defer src="${up}config.js?v=${V}"></script>
<script defer src="{A}studio.js?v=${V}"></script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<script type="application/json" id="i18n">${JSON.stringify(i18n).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">${esc(t.skip)}</a>

<header class="nav" id="nav">
  <div class="wrap nav-in">
    <a class="brand" href="#top" aria-label="Nexo Digital — ${esc(t.footer.home)}">${MARK}<span>Nexo Digital</span></a>
    <nav class="nav-links" aria-label="${esc(t.footer.nav)}">
      <a href="#quiz">Quiz</a><a href="#portfolio">${esc(t.nav.portfolio)}</a><a href="#faq">${esc(t.nav.faq)}</a>
    </nav>
    <div class="nav-end">
      <div class="lang" role="group" aria-label="${esc(t.nav.lang)}">${langLinks('lang-a')}</div>
      <a class="btn btn-p btn-s nav-cta beat" href="${wa(t.final.waMsg)}" target="_blank" rel="noopener" data-wa="nav"><span class="cta-l">${esc(t.nav.cta)}</span><span class="cta-s">${esc(SAY[lang].cta)}</span></a>
      <a class="lnk solo-x" href="./" data-ev="quiz_exit">${esc(SAY[lang].site)}</a>
      <button type="button" class="nav-tog" aria-expanded="false" aria-controls="menu" aria-label="${esc(t.nav.menu)}">${I.menu}</button>
    </div>
  </div>
  <div class="menu" id="menu" hidden>
    <nav class="wrap" aria-label="${esc(t.nav.menu)}">
      <a href="#quiz">Quiz</a><a href="#portfolio">${esc(t.nav.portfolio)}</a><a href="#faq">${esc(t.nav.faq)}</a>
      <div class="lang" role="group" aria-label="${esc(t.nav.lang)}">${langLinks('lang-a')}</div>
      <a class="btn btn-p" href="${wa(t.final.waMsg)}" target="_blank" rel="noopener" data-wa="menu">${esc(t.nav.cta)}${I.arrow}</a>
    </nav>
  </div>
</header>

<main id="main">
<section class="hero" id="top" data-sec="hero">
  <div class="wrap hero-grid">
    <h1 data-ab="hero_headline" data-b="${esc(t.hero.h1b)}">${gilt(t.hero.h1, GOLD[lang])}</h1>
    <div class="show" role="img" aria-label="${esc(t.hero.stage)}">
      <div class="show-3d">${SHOW[lang].map((id, k, all) => `<figure class="sp" data-p="${k < 3 ? k : Math.max(-2, k - all.length)}"${lang === 'pt' ? ` data-v="{A}vid/${id}.mp4?2"` : ''}><div class="sp-in"><img src="{A}img/${lang === 'pt' ? `hero/m-${id}.webp` : shot(id, 'm')}" width="480" height="1039" alt=""${k < 2 || k === all.length - 1 ? ' fetchpriority="high"' : ' decoding="async" fetchpriority="low"'}></div></figure>`).join('')}</div>
    </div>
    <div class="hero-do">
      <p class="lead">${esc(t.hero.sub)}</p>
      <a class="hq qz-hero" href="#quiz" data-ev="hero_quiz_click">
        <span class="hq-t">${esc(t.hero.quizP.slice(0, t.hero.quizP.indexOf('? ') + 1))}</span>
        <span class="hq-s">${esc(t.hero.quizP.slice(t.hero.quizP.indexOf('? ') + 2))}</span>
        <span class="btn btn-w btn-x hq-b">${esc(SAY[lang].start)}${I.arrow}</span>
      </a>
      <a class="lnk hero-wa" href="${wa(t.final.waMsg)}" target="_blank" rel="noopener" data-wa="hero"><span data-ab="cta_label" data-b="${esc(t.hero.cta1b)}">${esc(t.hero.cta1)}</span>${I.arrow}</a>
    </div>
  </div>
</section>

<section class="sec cmp" id="antes" data-sec="comparar">
  <div class="wrap cmw">
    <div class="head"><h2>${esc(t.cmp.h2)}</h2><p class="lead">${esc(t.cmp.lead)}</p></div>
    <div class="cm" style="--x:62%">
      <div class="cm-t"><button type="button" data-x="96">${esc(t.cmp.b)}</button><button type="button" data-x="4">${esc(t.cmp.a)}</button></div>
      <div class="cm-f">
        <picture><source media="(max-width:680px)" srcset="{A}img/cmp/m-${lang}.webp" width="780" height="1080"><img src="{A}img/cmp/d-${lang}.webp" width="1500" height="750" alt="${esc(t.cmp.alt)}" loading="lazy" draggable="false"></picture>
        <div class="cm-a" aria-hidden="true"><i>CA</i><b>${esc(t.cmp.name)}</b><small>${esc(t.cmp.bio)}</small>${t.cmp.links.map((l) => `<span>${esc(l)}</span>`).join('')}</div>
        <div class="cm-l" aria-hidden="true"><span><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></span></div>
        <input type="range" min="4" max="96" value="62" aria-label="${esc(t.cmp.range)}">
      </div>
      <p class="cm-c">${esc(t.cmp.cap)}</p>
    </div>
  </div>
</section>

<section class="sec bonus" id="bonus" data-sec="bonus">
  <div class="wrap head"><h2>${esc(t.bonus.h2)}</h2><p class="lead">${esc(t.bonus.lead)}</p></div>
  <div class="wrap">
    <div class="gl"><table role="table">
      <thead role="rowgroup"><tr role="row">${t.bonus.cols.map((c) => `<th scope="col" role="columnheader">${esc(c)}</th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${t.bonus.items.map(([h, p, b]) => `<tr role="row"${b ? ' class="bo"' : ''}><th scope="row" role="rowheader">${SEAL}${esc(h)}</th><td role="cell">${esc(p)}</td><td role="cell"><span>${esc(b ? t.bonus.tag : t.bonus.inc)}</span></td></tr>`).join('')}</tbody>
    </table></div>
    <div class="cta-row"><a class="btn btn-p btn-x" href="${wa(t.final.waMsg)}" target="_blank" rel="noopener" data-wa="bonus">${esc(t.nav.cta)}${I.arrow}</a></div>
  </div>
</section>

<section class="sec quiz" id="quiz" data-sec="quiz">
  <div class="wrap head"><h2>${esc(q.h2)}</h2><p class="lead">${esc(q.lead)}</p></div>
  <div class="wrap"><div class="qz first">
    <div class="qz-bg" aria-hidden="true"></div>
    <div class="qz-main">
      <div class="qz-top"><button type="button" class="lnk" data-qz-back hidden>${I.back}${esc(q.back)}</button><p class="qz-n"></p></div>
      <div class="qz-bar" aria-hidden="true"><i></i></div>
      <div class="qz-q"></div>
      <div class="qz-r" hidden>
        <h3 class="qz-t" tabindex="-1"></h3>
        <p class="qz-why"></p>
        <a class="btn btn-w btn-x qz-go" data-wa="quiz" data-qz-wa target="_blank" rel="noopener"><span></span>${I.arrow}</a>
        <p class="qz-cav">${esc(SAY[lang].edit)}</p>
        <div class="qz-has"><h4>${esc(SAY[lang].has)}</h4><ul></ul></div>
        <p class="qz-more"><button type="button" class="lnk" data-qz-redo>${esc(q.redo)}</button></p>
      </div>
    </div>
    <aside class="qz-plan" aria-label="${esc(q.plan.alt)}">
      <p class="qz-cap"></p>
      <div class="fr"><div class="fr-bar" aria-hidden="true"><i></i><i></i><i></i></div><ol class="qz-map"></ol></div>
      <div class="qz-show" hidden><div class="qz-ph"></div></div>
    </aside>
  </div><p class="solo-f"><a href="${L.privacy}">${esc(t.footer.privacy)}</a></p></div>
</section>

<section class="sec work" id="portfolio" data-sec="portfolio">
  <div class="wrap work-h"><div><h2>${esc(t.portfolio.h2)}</h2><p class="lead">${esc(ONE[lang].lead)}</p></div>
    <div class="arrows"><button type="button" data-dir="-1" aria-label="${esc(ONE[lang].prev)}">${I.arrow}</button><button type="button" data-dir="1" aria-label="${esc(ONE[lang].next)}">${I.arrow}</button></div></div>
  <ul class="strip" tabindex="0" aria-label="${esc(t.nav.portfolio)}">
${PROJECTS.map((p) => `    <li class="pf" data-id="${p.id}"><a href="${demo(p)}" target="_blank" rel="noopener" data-project="${p.id}"><img src="{A}img/${shot(p.id, 'd-sm')}" width="640" height="400" alt="" loading="lazy"><span><strong>${esc(p.name[lang] || p.name)}</strong> ${esc(p.segment[lang])}</span>${I.out}</a></li>`).join('\n')}
  </ul>
  <div class="wrap offer">
    <div id="solutions"><h3>${esc(ONE[lang].what)}</h3><ul class="kinds">${t.solutions.items.map((x) => `<li>${esc(x.t)}</li>`).join('')}</ul></div>
    <div id="process"><h3>${esc(ONE[lang].how)}</h3><ol class="flow">${t.process.steps.slice(0, 5).map(([h]) => `<li>${esc(h)}</li>`).join('')}</ol><p>${esc(t.process.lead)}</p></div>
  </div>
</section>
${t.proof.items.length || t.proof.cases.length ? `
<section class="sec proof" id="proof" data-sec="proof">
  <div class="wrap head"><h2>${esc(t.proof.h2)}</h2></div>
${t.proof.items.length ? `  <div class="wrap"><ul class="quotes">${t.proof.items.map((q) => `<li><figure><blockquote><p>${esc(q.quote)}</p></blockquote><figcaption><strong>${esc(q.name)}</strong>${q.role ? `, ${esc(q.role)}` : ''}${q.company ? ` · ${q.url ? `<a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.company)}</a>` : esc(q.company)}` : ''}</figcaption></figure></li>`).join('')}</ul></div>\n` : ''}${t.proof.cases.length ? `  <div class="wrap"><ul class="cases">${t.proof.cases.map((c) => `<li><h3>${esc(c.title)}</h3><p>${esc(c.summary)}</p>${c.url ? `<a class="lnk" href="${esc(c.url)}">${esc(t.portfolio.view)}${I.arrow}</a>` : ''}</li>`).join('')}</ul></div>\n` : ''}</section>
` : ''}
<section class="sec faq" id="faq" data-sec="faq">
  <div class="wrap split">
    <h2>${esc(t.faq.h2)}</h2>
    <div class="qa">${faq.map(([q, a]) => `<details><summary><span>${esc(q)}</span>${I.plus}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  </div>
</section>

<section class="final" id="start" data-sec="final">
  <div class="wrap">
    <h2>${esc(t.final.h2)}</h2>
    <p>${esc(t.final.p)}</p>
    <div class="cta-row"><a class="btn btn-w btn-x" href="${wa(t.final.waMsg)}" target="_blank" rel="noopener" data-wa="final">${esc(t.final.cta)}${I.arrow}</a></div>
  </div>
  ${OUTLINE}
</section>
</main>

<footer class="foot">
  <div class="wrap foot-grid">
    <div class="foot-brand"><a class="brand" href="#top" aria-label="Nexo Digital — ${esc(t.footer.top)}">${MARK}<span>Nexo Digital</span></a><p>${esc(t.footer.blurb)}</p><a class="btn btn-p btn-x beat" href="${wa(t.final.waMsg)}" target="_blank" rel="noopener" data-wa="footer">${esc(t.nav.cta)}</a></div>
    <nav aria-label="${esc(t.footer.services)}"><h2>${esc(t.footer.services)}</h2><ul>${t.solutions.items.map((s) => `<li><a href="#solutions">${esc(s.t)}</a></li>`).join('')}</ul></nav>
    <nav aria-label="${esc(t.footer.nav)}"><h2>${esc(t.footer.nav)}</h2><ul><li><a href="#portfolio">${esc(t.nav.portfolio)}</a></li><li><a href="#process">${esc(t.nav.process)}</a></li><li><a href="#faq">${esc(t.nav.faq)}</a></li></ul></nav>
    <div><h2>${esc(t.footer.contact)}</h2><ul><li><a href="${wa(t.final.waMsg)}" target="_blank" rel="noopener" data-wa="footer">WhatsApp</a></li><li><a href="https://www.instagram.com/${ig}/" target="_blank" rel="noopener" data-ev="instagram_click">Instagram</a></li><li><a href="mailto:${SITE.email}" data-ev="email_click">${SITE.email}</a></li></ul></div>
  </div>
  <div class="wrap foot-end">
    <p>© ${SITE.updated.slice(0, 4)} Nexo Digital. ${esc(t.footer.rights)}</p>
    <ul><li><a href="${L.privacy}">${esc(t.footer.privacy)}</a></li><li><a href="${L.terms}">${esc(t.footer.terms)}</a></li><li><button type="button" class="foot-btn" data-prefs>${esc(t.footer.prefs)}</button></li></ul>
    <div class="lang" role="group" aria-label="${esc(t.nav.lang)}">${Object.entries(LANGS).map(([k, v]) => `<a class="lang-a" href="${up}${v.dir || './'}" hreflang="${v.code}" lang="${v.code}"${k === lang ? ' aria-current="true"' : ''} data-lang="${k}">${v.label}</a>`).join('')}</div>
  </div>
</footer>

<dialog class="rfp" id="rfp" aria-labelledby="rfp-t">
  <form class="rfp-f" novalidate>
    <header class="rfp-h"><div><h2 id="rfp-t">${esc(t.form.title)}</h2><p class="rfp-step" aria-live="polite"></p></div><button type="button" class="x" data-close aria-label="${esc(t.form.close)}">${I.close}</button></header>
    <div class="rfp-bar" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="rfp-body">
      <p class="rfp-intro">${esc(t.form.intro)}</p>
      <fieldset class="st" data-step="1"><legend class="vh">${esc(t.form.steps[0])}</legend>
        ${inp('name', t.form.name, { ac: 'name', max: 80 })}
        ${inp('company', t.form.company, { ac: 'organization', max: 100 })}
        ${inp('email', t.form.email, { type: 'email', ac: 'email', max: 120, mode: 'email' })}
        <div class="fld"><label for="f-phone">${esc(t.form.phone)}</label><div class="phone"><select class="in" id="f-dial" name="dial" aria-label="${esc(t.form.dial)}" autocomplete="tel-country-code"></select><input class="in" id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" required></div><p class="msg" id="f-phone-e" hidden></p></div>
        <div class="fld"><label for="f-country">${esc(t.form.country)}</label><select class="in" id="f-country" name="country" autocomplete="country-name" required><option value="">${esc(t.form.choose)}</option></select><p class="msg" id="f-country-e" hidden></p></div>
      </fieldset>
      <fieldset class="st" data-step="2" hidden><legend class="vh">${esc(t.form.steps[1])}</legend>
        ${sel('segment', t.form.segment, t.form.segments)}
        ${radios('ptype', t.form.ptype, t.form.ptypes)}
        ${radios('hasSite', t.form.hasSite, t.form.hasSiteOpts)}
        ${sel('goal', t.form.goal, t.form.goals)}
      </fieldset>
      <fieldset class="st" data-step="3" hidden><legend class="vh">${esc(t.form.steps[2])}</legend>
        ${radios('budget', t.form.budget, t.form.budgets, true)}
        <p class="hint">${esc(t.form.budgetHint)}</p>
        <div class="fld"><label for="f-notes">${esc(t.form.notes)} <span class="opt-l">(${esc(t.form.optional)})</span></label><textarea class="in" id="f-notes" name="notes" rows="4" maxlength="1500" placeholder="${esc(t.form.notesPh)}"></textarea></div>
        <div class="fld chk"><label><input type="checkbox" name="consent" id="f-consent" required><span>${t.form.consent.replace('{privacy}', L.privacy)}</span></label><p class="msg" id="f-consent-e" hidden></p></div>
      </fieldset>
      <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
      <p class="rfp-err" role="alert" hidden></p>
    </div>
    <footer class="rfp-foot"><button type="button" class="btn btn-g" data-back hidden>${esc(t.form.back)}</button><button type="button" class="btn btn-p" data-next>${esc(t.form.next)}${I.arrow}</button><button type="submit" class="btn btn-p" data-send hidden>${esc(t.form.send)}${I.arrow}</button></footer>
  </form>
  <div class="rfp-ok" hidden tabindex="-1">
    <button type="button" class="x" data-close aria-label="${esc(t.form.close)}">${I.close}</button>
    <h2 class="ok-t"></h2>
    <p class="ok-p"></p>
    <div class="ok-act"><a class="btn btn-p" data-ok-wa target="_blank" rel="noopener" hidden>${esc(t.form.ok.wa)}${I.out}</a><a class="btn btn-g" data-ok-mail hidden>${esc(t.form.ok.mail)}</a><button type="button" class="btn btn-g" data-ok-copy hidden>${esc(t.form.ok.copy)}</button><button type="button" class="btn btn-g" data-close>${esc(t.form.ok.done)}</button></div>
  </div>
</dialog>

<div class="consent" id="consent" role="region" aria-label="${esc(t.consent.t)}" hidden>
  <p><strong>${esc(t.consent.t)}.</strong> <span class="consent-p">${esc(t.consent.p)}</span><span class="consent-s">${esc(t.consent.s)}</span></p>
  <div class="consent-b"><button type="button" class="btn btn-g btn-s" data-consent="no">${esc(t.consent.no)}</button><button type="button" class="btn btn-p btn-s" data-consent="yes">${esc(t.consent.yes)}</button></div>
</div>
<noscript><p class="nojs"><a href="${wa(t.final.waMsg)}">${esc(t.final.wa)}</a></p></noscript>
</body>
</html>
`;
  return html.replaceAll('{A}', A);
}

function legal(lang, kind) {
  const t = T[lang], L = LANGS[lang], doc = t.legal[kind];
  const up = lang === 'pt' ? '' : '../', A = up + 'assets/', file = L[kind], url = SITE.url + L.dir + file;
  const mail = `<a href="mailto:${SITE.email}">${SITE.email}</a>`;
  const date = new Date(SITE.updated + 'T12:00:00Z').toLocaleDateString(L.code, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `<!doctype html>
<html lang="${L.code}">
<head>
<meta charset="utf-8">
${MOVED}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(doc.title)} — Nexo Digital</title>
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#08080b">
<link rel="icon" type="image/png" href="${A}img/icon-64.png">
<link rel="preload" href="${A}fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${A}studio.css?v=${V}">
</head>
<body class="legal">
<header class="nav scrolled"><div class="wrap nav-in"><a class="brand" href="./" aria-label="Nexo Digital — ${esc(t.footer.home)}">${MARK}<span>Nexo Digital</span></a><a class="lnk" href="./">${esc(t.legal.back)}${I.arrow}</a></div></header>
<main class="wrap legal-in">
<h1>${esc(doc.title)}</h1>
<p class="legal-d">${esc(t.legal.updated)} ${date}</p>
${doc.sections.map(([h, ps]) => `<section><h2>${esc(h)}</h2>${ps.map((p) => `<p>${esc(p).replaceAll('{email}', mail)}</p>`).join('')}</section>`).join('\n')}
</main>
<footer class="foot"><div class="wrap foot-end"><p>© ${SITE.updated.slice(0, 4)} Nexo Digital. ${esc(t.footer.rights)}</p><ul><li><a href="${L.privacy}">${esc(t.footer.privacy)}</a></li><li><a href="${L.terms}">${esc(t.footer.terms)}</a></li></ul></div></footer>
</body>
</html>
`;
}

const done = [];
for (const lang of Object.keys(LANGS)) {
  const L = LANGS[lang];
  done.push(write(L.dir + 'index.html', page(lang)));
  done.push(write(L.dir + L.privacy, legal(lang, 'privacy')));
  done.push(write(L.dir + L.terms, legal(lang, 'terms')));
}
const alts = Object.values(LANGS).map((v) => `    <xhtml:link rel="alternate" hreflang="${v.code}" href="${SITE.url}${v.dir}"/>`).join('\n');
done.push(write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.values(LANGS).map((v) => `  <url>\n    <loc>${SITE.url}${v.dir}</loc>\n    <lastmod>${SITE.updated}</lastmod>\n${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE.url}"/>\n  </url>`).join('\n')}
</urlset>
`));
/* robots.txt só vale na raiz do domínio: este arquivo fica pronto para quando o site tiver domínio próprio */
done.push(write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE.url}sitemap.xml\n`));
console.log('gerado:', done.join(', '));
