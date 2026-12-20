/* Nexo Digital — comportamento do site: formulário, filtros, medição com consentimento e movimento. */
(() => {
  'use strict';
  const C = window.NX_CONFIG || {};
  const I = JSON.parse(document.getElementById('i18n').textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* o navegador pode bloquear o armazenamento (aba privada): o site segue funcionando sem ele */
  const store = (area) => ({
    get(k) { try { return JSON.parse(window[area].getItem(k)); } catch { return null; } },
    set(k, v) { try { window[area].setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } },
  });
  const local = store('localStorage'), session = store('sessionStorage');

  /* ── origem da visita ── */
  const origin = session.get('nx_origin') || (() => {
    const q = new URLSearchParams(location.search), o = {};
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid']) if (q.get(k)) o[k] = q.get(k).slice(0, 200);
    let ref = '';
    try { const u = new URL(document.referrer); if (u.host !== location.host) ref = u.origin + u.pathname; } catch { /* sem referência */ }
    if (ref) o.referrer = ref.slice(0, 200);
    o.landing = location.pathname;
    session.set('nx_origin', o);
    return o;
  })();

  /* ── teste A/B ── */
  const ab = session.get('nx_ab') || {};
  for (const [k, share] of Object.entries(C.ab || {})) {
    if (!(share > 0)) { delete ab[k]; continue; }
    if (!ab[k]) ab[k] = Math.random() < share ? 'B' : 'A';
    if (ab[k] === 'B') $$(`[data-ab="${k}"]`).forEach((el) => { el.textContent = el.dataset.b; });
  }
  session.set('nx_ab', ab);

  /* ── medição: nada é carregado sem código configurado e sem aceite ── */
  const tools = !!(C.gtm || C.ga4 || C.metaPixel);
  let consent = local.get('nx_consent'), loaded = false;
  const device = () => (innerWidth < 681 ? 'mobile' : innerWidth < 1021 ? 'tablet' : 'desktop');
  /* eventos padrão da Meta; Lead = diagnóstico concluído ou proposta enviada, uma vez por visita */
  const PIXEL = { whatsapp_click: 'Contact', form_submit: 'Lead', quiz_complete: 'Lead' };
  const waiting = []; // o que aconteceu antes da escolha de privacidade: só é enviado se a pessoa aceitar
  function pixel(event, data) {
    if (!window.fbq) return;
    const std = PIXEL[event];
    if (std === 'Lead') { if (session.get('nx_lead')) return; session.set('nx_lead', 1); }
    std ? window.fbq('track', std, data) : window.fbq('trackCustom', event, data);
  }
  function track(event, params = {}) {
    if (tools && consent !== 'yes') { if (consent !== 'no' && waiting.length < 60) waiting.push([event, params]); return; }
    const data = { ...params, site_lang: I.lang, device: device(), ...Object.fromEntries(Object.entries(ab).map(([k, v]) => ['ab_' + k, v])) };
    window.dataLayer = window.dataLayer || [];
    if (C.ga4 && !C.gtm && window.gtag) window.gtag('event', event, data);
    else window.dataLayer.push({ event, ...data });
    pixel(event, data);
  }
  const inject = (src) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };
  function loadTools() {
    if (loaded || !tools || consent !== 'yes') return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    if (C.gtm) {
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      inject('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(C.gtm));
    } else if (C.ga4) {
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', C.ga4);
      inject('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.ga4));
    }
    if (C.metaPixel) {
      const f = window.fbq = function () { f.callMethod ? f.callMethod(...arguments) : f.queue.push(arguments); };
      if (!window._fbq) window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      inject('https://connect.facebook.net/en_US/fbevents.js');
      f('init', C.metaPixel); f('track', 'PageView');
    }
  }
  const bar = $('#consent');
  if (bar) {
    const no = $('[data-consent=no]', bar), yes = $('[data-consent=yes]', bar);
    if (!tools) { $('.consent-p', bar).textContent = $('.consent-s', bar).textContent = I.consent.none; no.hidden = true; yes.textContent = I.close; }
    else if (!consent) {
      /* no celular a chegada fica livre: o aviso só entra quando a pessoa começa a rolar (o botão do quiz também rola a página) */
      if (innerWidth > 680 || scrollY > 60) bar.hidden = false;
      else addEventListener('scroll', function f() { if (scrollY > 60) { removeEventListener('scroll', f); if (!consent) bar.hidden = false; } }, { passive: true });
    }
    for (const b of [no, yes]) b.addEventListener('click', () => {
      bar.hidden = true;
      if (!tools) return;
      const was = consent;
      consent = b.dataset.consent; local.set('nx_consent', consent); if (consent === 'no') waiting.length = 0;
      if (consent === 'yes') { loadTools(); waiting.splice(0).forEach((x) => track(...x)); } else if (was === 'yes') location.reload(); // descarrega as ferramentas
    });
    $$('[data-prefs]').forEach((b) => b.addEventListener('click', () => { bar.hidden = false; (no.hidden ? yes : no).focus(); }));
  }
  loadTools();

  /* ── topo e menu ── */
  const nav = $('#nav'), menu = $('#menu'), tog = $('.nav-tog');
  const setMenu = (open) => { menu.hidden = !open; nav.classList.toggle('open', open); tog.setAttribute('aria-expanded', open); };
  if (tog) {
    tog.addEventListener('click', () => setMenu(menu.hidden));
    menu.addEventListener('click', (e) => { if (e.target.closest('a,button')) setMenu(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); tog.focus(); } });
    matchMedia('(min-width:1021px)').addEventListener('change', () => setMenu(false));
  }

  /* ── movimento ligado à rolagem ── */
  let tick = false;
  const onScroll = () => {
    tick = false;
    nav && nav.classList.toggle('scrolled', scrollY > 8);
  };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); onScroll();

  if ('IntersectionObserver' in window) {
    const once = (els, cb, opt) => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); cb(e.target); } }), opt); els.forEach((el) => io.observe(el)); };
    if (!calm) {
      const rv = $$('[data-rv]').filter((el) => el.getBoundingClientRect().top > innerHeight);
      rv.forEach((el) => el.classList.add('rv'));
      /* observa o pai: o elemento deslocado não deve decidir a própria entrada */
      const by = new Map(rv.map((el) => [el.parentElement, el]));
      once([...by.keys()], (p) => { const el = by.get(p); el.classList.add('rv-on'); setTimeout(() => el.classList.remove('rv', 'rv-on'), 1100); }, { rootMargin: '0px 0px -8% 0px' });
    }
    once($$('[data-sec]'), (el) => track(el.dataset.sec === 'portfolio' ? 'portfolio_view' : 'section_view', { section: el.dataset.sec }), { rootMargin: '0px 0px -40% 0px' });
  }

  const hero = $('.hero');
  /* ── abertura: os celulares giram e o site do centro rola de verdade ── */
  const show = $('.show');
  if (show && !root.classList.contains('solo')) {
    const ph = $$('.sp', show), N = ph.length, half = N >> 1;
    let cur = 0, timer = 0, seen = true;
    const film = (f) => {
      if (calm || !f.dataset.v || (navigator.connection && navigator.connection.saveData)) return null; // economia de dados: fica a foto
      let v = $('video', f);
      if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.tabIndex = -1; v.src = f.dataset.v; v.addEventListener('playing', () => v.classList.add('on')); $('.sp-in', f).append(v); }
      return v;
    };
    const go = (n) => {
      cur = (n + N) % N;
      ph.forEach((f, i) => { f.dataset.p = Math.max(-2, Math.min(2, ((i - cur + N + half) % N) - half)); });
      ph.forEach((f, i) => { const v = $('video', f); if (v && i !== cur) v.pause(); });
      const v = film(ph[cur]);
      if (v) { v.currentTime = 0; v.play().catch(() => {}); film(ph[(cur + 1) % N]); } // o próximo já vai carregando
      clearTimeout(timer); if (!calm) timer = setTimeout(next, 3200);
    };
    const next = () => { if (seen && !document.hidden) go(cur + 1); else timer = setTimeout(next, 800); };
    ph.forEach((f, i) => f.addEventListener('click', () => { if (i !== cur) go(i); }));
    let x0 = null;
    show.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    show.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (x0 !== null && Math.abs(d) > 36) go(cur + (d < 0 ? 1 : -1)); x0 = null; }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; hero.classList.toggle('away', !seen); }).observe(show);
    // começa quando as três telas visíveis chegam (ou em 2,5 s), sem esperar o resto da página
    const vis = [ph[0], ph[1], ph[N - 1]].map((f) => $('img', f)).map((im) => (im.complete ? 1 : new Promise((ok) => { im.onload = im.onerror = ok; })));
    Promise.race([Promise.all(vis), new Promise((ok) => setTimeout(ok, 2500))]).then(() => go(0));
    if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) hero.addEventListener('pointermove', (e) => { show.style.setProperty('--ry', ((e.clientX / innerWidth - 0.5) * 12).toFixed(1) + 'deg'); show.style.setProperty('--rx', ((0.5 - e.clientY / innerHeight) * 8).toFixed(1) + 'deg'); }, { passive: true });
  }

  /* ── comparador: arrastar, tocar nos botões ou usar as setas do teclado ── */
  const cm = $('.cm');
  if (cm) {
    const f = $('.cm-f', cm), inp = $('input', cm), bt = $$('.cm-t button', cm);
    let raf = 0, drag = false, seen = false, wait = 0;
    const set = (v) => { v = Math.max(4, Math.min(96, v)); cm.style.setProperty('--x', v.toFixed(2) + '%'); inp.value = Math.round(v); bt[0].setAttribute('aria-pressed', v >= 50); bt[1].setAttribute('aria-pressed', v < 50); };
    const to = (v, ms, then) => { cancelAnimationFrame(raf); if (calm) { set(v); return; } const a = parseFloat(cm.style.getPropertyValue('--x')), t0 = performance.now(); const st = (n) => { const k = Math.min(1, (n - t0) / ms); set(a + (v - a) * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)); if (k < 1) raf = requestAnimationFrame(st); else if (then) then(); }; raf = requestAnimationFrame(st); };
    const at = (e) => { const r = f.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    /* vai e volta sem parar enquanto está na tela; o toque passa o comando para a pessoa e, 4 s depois do último gesto, ele recomeça */
    const loop = () => { clearTimeout(wait); if (calm || !seen || drag) return; const go = parseFloat(cm.style.getPropertyValue('--x')) < 50; to(go ? 93 : 8, 2600, () => { wait = setTimeout(loop, go ? 1100 : 600); }); };
    const stop = () => { cancelAnimationFrame(raf); clearTimeout(wait); wait = setTimeout(loop, 4000); };
    const rest = innerWidth > 680 ? 60 : 84; // parado, o título do site continua inteiro
    set(rest);
    f.addEventListener('pointerdown', (e) => { if (e.button) return; stop(); drag = true; try { f.setPointerCapture(e.pointerId); } catch (_) {} if (e.pointerType === 'mouse') at(e); });
    f.addEventListener('pointermove', (e) => { if (drag) at(e); });
    for (const n of ['pointerup', 'pointercancel']) f.addEventListener(n, (e) => { if (!drag) return; if (n === 'pointerup') at(e); drag = false; stop(); });
    inp.addEventListener('input', () => { stop(); set(+inp.value); });
    bt.forEach((x) => x.addEventListener('click', () => { stop(); to(+x.dataset.x, 700); }));
    if (!calm && 'IntersectionObserver' in window) {
      set(8);
      new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; clearTimeout(wait); if (seen) wait = setTimeout(loop, 400); else cancelAnimationFrame(raf); }, { threshold: 0.25 }).observe(f);
    }
  }

  /* ── ímã: o botão principal se aproxima do cursor e volta ao lugar ── */
  if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const mags = $$('.btn-p,.btn-w').filter((b) => !b.closest('.rfp,.consent')).map((b) => ({ b, x: 0, y: 0 }));
    let px = -1e4, py = -1e4, live = false;
    const pull = () => {
      let moving = false;
      const boxes = mags.map((m) => m.b.getBoundingClientRect());
      mags.forEach((m, i) => {
        const r = boxes[i]; if (!r.width) return;
        const dx = px - (r.left + r.width / 2 - m.x), dy = py - (r.top + r.height / 2 - m.y), near = Math.abs(dx) < r.width / 2 + 70 && Math.abs(dy) < r.height / 2 + 54;
        const tx = near ? Math.max(-16, Math.min(16, dx * 0.2)) : 0, ty = near ? Math.max(-11, Math.min(11, dy * 0.3)) : 0;
        if (Math.abs(tx - m.x) + Math.abs(ty - m.y) < 0.1) return;
        m.x += (tx - m.x) * 0.17; m.y += (ty - m.y) * 0.17; moving = true;
        m.b.style.setProperty('--mx', m.x.toFixed(2) + 'px'); m.b.style.setProperty('--my', m.y.toFixed(2) + 'px');
      });
      live = moving; if (moving) requestAnimationFrame(pull);
    };
    const wake = () => { if (!live) { live = true; requestAnimationFrame(pull); } };
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; wake(); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { px = py = -1e4; wake(); });
  }

  /* ── faixa de projetos ── */
  const strip = $('.strip');
  $$('.arrows button').forEach((b) => b.addEventListener('click', () => strip.scrollBy({ left: b.dataset.dir * strip.clientWidth * 0.6, behavior: calm ? 'auto' : 'smooth' })));

  /* ── cliques medidos ── */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-rfp],[data-wa],[data-project],[data-ev],[data-lang]');
    if (!el) return;
    const d = el.dataset;
    if ('rfp' in d) { track('proposal_click', { cta: d.cta }); openForm(d.cta, d.ptype); }
    else if (d.wa) track('whatsapp_click', { cta: d.wa });
    else if (d.project) track('project_open', { project: d.project });
    else if (d.ev) track(d.ev);
    else if (d.lang) track('language_change', { to: d.lang });
  });

  /* ── diagnóstico rápido: cinco perguntas, recomendação por regras e estrutura montada na hora ── */
  const quiz = { a: {}, result: null }, KEYS = ['need', 'today', 'detail', 'material', 'when'];
  const question = (k, a = quiz.a) => (k === 'detail' ? I.quiz.qs.detail[a.need === 'naosei' ? 'autoridade' : a.need] : I.quiz.qs[k]);
  const answer = (k) => question(k)[1].find(([v]) => v === quiz.a[k])[1];
  const quizLines = () => [...KEYS.map((k) => `${question(k)[0]} ${answer(k)}`), `${I.quiz.msg.result}: ${quiz.result.type === 'indefinido' ? I.quiz.msg.talk : I.form.ptypes[quiz.result.type]}`];
  function recommend({ need, today, detail: d }) {
    const inst = ['abertura', 'servicos', 'sobre', 'provas', 'faq', 'contato'];
    const swap = (l, from, to) => l.map((x) => (x === from ? to : x));
    const add = (l, x, before) => l.flatMap((y) => (y === before ? [x, y] : [y]));
    if (need === 'vender') {
      if (d === 'um') return { type: 'landing', why: 'vender-um', map: ['abertura', 'oferta', 'provas', 'objecoes', 'compra', 'entrega'] };
      const shop = ['vitrine', 'catalogo', 'produto', 'compra', 'entrega', 'contato'];
      return { type: 'ecommerce', why: 'vender', map: d === 'muitos' ? add(shop, 'busca', 'produto') : shop };
    }
    if (need === 'contatos') {
      if (d === 'anuncio') return { type: 'landing', why: 'contatos-anuncio', map: ['abertura', 'oferta', 'provas', 'objecoes', 'contato'] };
      return { type: 'institucional', why: 'contatos-' + (d || 'naosei'), map: d === 'google' ? swap(inst, 'servicos', 'paginas') : d === 'indicacao' ? ['abertura', 'provas', 'servicos', 'sobre', 'faq', 'contato'] : inst };
    }
    if (need === 'integrar') {
      if (d === 'agenda') return { type: 'institucional', why: 'integrar-agenda', map: add(inst, 'agenda', 'contato') };
      return { type: 'custom', why: 'integrar', map: ['abertura', 'servicos', ...(d ? [{ crm: 'crm', area: 'area', varios: 'integra' }[d]] : []), 'provas', 'contato'] };
    }
    const map = d === 'varios' ? swap(inst, 'servicos', 'paginas') : d === 'trabalhos' ? add(inst, 'trabalhos', 'sobre') : inst;
    return need === 'naosei' && today === 'ok' ? { type: 'indefinido', why: 'talk', map } : { type: 'institucional', why: need, map };
  }
  /* cada resposta vira uma frase; a pergunta final muda com o momento e com a indicação */
  const quizMessage = () => {
    const S = I.quiz.say, a = quiz.a, r = quiz.result;
    return [S.hi, `${S.need[a.need]} ${S.detail[a.need === 'naosei' ? 'autoridade' : a.need][a.detail]}`, `${S.today[a.today]} ${S.material[a.material]}`, `${S.when[a.when]} ${r.type === 'indefinido' ? S.askTalk : S.ask[a.when].replace('{t}', I.quiz.types[r.type])}`];
  };
  const qz = $('.qz');
  if (qz) {
    const K = I.quiz, box = $('.qz-q', qz), res = $('.qz-r', qz), num = $('.qz-n', qz), qback = $('[data-qz-back]', qz), map = $('.qz-map', qz), cap = $('.qz-cap', qz), bg = $('.qz-bg', qz);
    /* um desenho por resposta, no mesmo traço dos ícones do site */
    const ICON = {
      redes: 'M7 3h10v18H7zM12 14.5l-2.3-2.2a1.5 1.5 0 0 1 2.3-1.9 1.5 1.5 0 0 1 2.3 1.9z', refazer: 'M20 11a8 8 0 0 0-14.3-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.3 4L20 15M20 20v-5h-5', ok: 'M3 5h18v14H3zM3 9h18M9 14l2 2 4-4', nada: 'M3 3l18 18M10.6 6.2A9 9 0 0 1 21 12a12 12 0 0 1-2.2 2.9M6.6 7.6A12 12 0 0 0 3 12a9.4 9.4 0 0 0 12.6 4.9',
      um: 'M12 4l2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8z', varios: 'M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5', trabalhos: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.5 9h.01', naosei: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.6 9.5a2.4 2.4 0 1 1 3.4 2.3c-.7.4-1 .9-1 1.7M12 16.5h.01',
      anuncio: 'M4 10v4h3l8 4V6l-8 4zM18.5 9.5a4 4 0 0 1 0 5M8 14l1 5h2', google: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5', indicacao: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.2M18 14.2a6.5 6.5 0 0 1 3.5 5.8', poucos: 'M5 8h14l1 13H4zM8.5 8a3.5 3.5 0 0 1 7 0', muitos: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
      agenda: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M9 16l2 2 4-4', crm: 'M3 5h18v14H3zM9 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5.8 16a3.3 3.3 0 0 1 6.4 0M15 10h3M15 14h3', area: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2', tudo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8 12.3l2.8 2.8L16 9.5', parte: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 3v18M12 8h5M12 12h6M12 16h5',
      agora: 'M13 3L5 14h6l-1 7 8-11h-6z', meses: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5', pesquisa: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5', go: 'M9 6l6 6-6 6', check: 'M5 12.5l4.5 4.5L19 7.5',
    };
    const icon = (d, cls) => { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic ' + cls); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[d] || ICON.um); s.append(p); return s; };
    const CARDS = ['servicos', 'paginas', 'trabalhos', 'catalogo', 'vitrine', 'provas', 'produto', 'integra'];
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
    const title = (h, txt) => { h.replaceChildren(...txt.split(' ').flatMap((w, i) => { const s = el('span', 'w', w); s.style.setProperty('--i', i); return i ? [' ', s] : [s]; })); return h; };
    const photo = () => K.thumbs[quiz.a.need] || K.thumbs.autoridade;
    let at = 0, begun = false, quit = false, lock = false;
    const save = () => session.set('nx_quiz', quiz.a);
    const ambient = () => {
      const src = quiz.a.need && photo(), last = bg.lastElementChild;
      if (last && last.getAttribute('src') === src && !last.classList.contains('out')) return;
      [...bg.children].forEach((x) => { x.classList.add('out'); setTimeout(() => x.remove(), 950); });
      if (src) { const im = el('img', 'out'); im.alt = ''; im.src = src; bg.append(im); im.decode().catch(() => {}).then(() => requestAnimationFrame(() => im.classList.remove('out'))); }
    };
    const drawPlan = () => {
      const r = quiz.a.need ? recommend(quiz.a) : null, had = new Set([...map.children].map((li) => li.dataset.b));
      cap.textContent = !r ? K.plan.empty : !quiz.result ? K.plan.live : r.type === 'indefinido' ? K.plan.review : K.plan.done;
      let i = 0;
      map.replaceChildren(...(r ? r.map : ['', '', '', '']).map((b, n) => {
        const li = el('li', b ? '' : 'ghost');
        if (!b) { li.setAttribute('aria-hidden', 'true'); return li; }
        const act = b === 'compra' || (b === 'contato' && !r.map.includes('compra'));
        li.append(el('span', '', K.blocks[b])); li.dataset.b = b; li.style.setProperty('--n', n);
        if (n) li.append(el('i', 'sk ' + (act ? 'b' : CARDS.includes(b) ? '' : 'l'))); else li.style.backgroundImage = `url("${photo()}")`;
        if (act) li.classList.add('act');
        if (!had.has(b)) { li.classList.add('new'); li.style.setProperty('--i', i++); }
        return li;
      }));
      ambient();
    };
    /* a foto escolhida voa do cartão até a abertura da página em miniatura */
    const fly = (from, src) => {
      const to = map.firstElementChild.getBoundingClientRect();
      if (calm || !to.width || !from) return;
      const im = el('img', 'qz-fly'); im.src = src; im.alt = ''; im.style.width = to.width + 'px'; im.style.height = to.height + 'px'; document.body.append(im);
      im.animate([{ transform: `translate(${from.left}px,${from.top}px) scale(${from.width / to.width},${from.height / to.height})` }, { transform: `translate(${to.left}px,${to.top}px)` }], { duration: 720, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.catch(() => {}).then(() => im.remove());
    };
    /* o foco acompanha a troca de pergunta; a página só rola se o início do quiz tiver saído da tela */
    const arrive = (h, move, force) => { if (!move) return; h.focus({ preventScroll: true }); const y = qz.getBoundingClientRect().top; if (force || y < 64 || y > innerHeight * 0.6) qz.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); };
    const bars = (n) => $('.qz-bar i', qz).style.setProperty('--p', n / KEYS.length);
    const show = $('.qz-show', qz), has = $('.qz-has', res);
    /* os três celulares se revezam no centro, só enquanto o resultado está à vista */
    let turn = 0;
    const spin = () => {
      clearInterval(turn); if (calm) return;
      turn = setInterval(() => {
        if (show.hidden) return clearInterval(turn);
        const b = show.getBoundingClientRect(); if (document.hidden || b.bottom < 0 || b.top > innerHeight) return;
        $$('.ph', show).forEach((f) => { f.dataset.s = { c: 'l', l: 'r', r: 'c' }[f.dataset.s]; });
      }, 2800);
    };
    function ask5(i, move = true) {
      at = i; lock = false; quiz.result = null;
      const k = KEYS[i], [txt, opts] = question(k), h = title(el('h3'), txt), list = el('div', 'qz-opts' + (k === 'need' ? ' pics' : ''));
      h.tabIndex = -1; h.id = 'qz-h'; list.setAttribute('role', 'group'); list.setAttribute('aria-labelledby', 'qz-h');
      opts.forEach(([v, label], n) => {
        const b = el('button', 'qz-o'), src = k === 'need' && K.thumbs[v];
        b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', quiz.a[k] === v); b.style.setProperty('--i', n);
        if (src) { const im = el('img'); im.src = src; im.alt = ''; im.width = im.height = 640; im.loading = 'lazy'; b.classList.add('pic'); b.append(im); }
        if (!src) b.append(icon(v, 'qz-i')); b.append(el('span', 'qz-l', label), icon(quiz.a[k] === v ? 'check' : 'go', 'qz-c')); list.append(b);
      });
      box.replaceChildren(h, list); box.classList.toggle('qz-in', move);
      box.hidden = false; res.hidden = true; show.hidden = true; qz.classList.remove('done', 'making'); qz.classList.toggle('first', i === 0);
      num.textContent = K.step.replace('{n}', i + 1).replace('{t}', KEYS.length); qback.hidden = i === 0;
      bars(i + 1); drawPlan(); arrive(h, move);
    }
    function showResult(move = true) {
      const r = quiz.result = recommend(quiz.a), talk = r.type === 'indefinido', h = $('.qz-t', res), go5 = $('[data-qz-wa]', res), msg = quizMessage();
      lock = false;
      const head = quiz.a.today === 'ok' ? K.titleOk : K.title;
      title(h, talk ? K.titleTalk : head.replace('{t}', quiz.a.today === 'ok' ? K.okT : K.types[r.type]));
      /* o formato indicado ganha o dourado do fim dos anúncios */
      if (!talk) { const from = head.split(' ').findIndex((w) => w.includes('{t}')); $$('.w', h).forEach((s, i) => s.classList.toggle('au', i >= from)); }
      has.hidden = talk; $('ul', has).replaceChildren(...r.map.map((b) => { const li = el('li'); li.append(icon('check', ''), el('span', '', K.blocks[b])); return li; }));
      const mid = K.mids[r.type] || 'restaurante', side = K.sides[quiz.a.need].filter((x) => x !== mid);
      $('.qz-ph', show).replaceChildren(...[side[0], mid, side[1]].map((id, n) => { const f = el('figure', 'ph'), im = el('img'); f.dataset.s = 'lcr'[n]; im.src = K.phones[id]; im.alt = ''; im.width = 480; im.height = 1039; f.append(im); return f; }));
      show.hidden = false; spin();
      $('.qz-why', res).textContent = talk ? K.why : K.today[quiz.a.today];
      
      $('span', go5).textContent = talk ? K.talkCta : K.cta;
      go5.href = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg.join('\n\n'))}`;
      box.hidden = true; res.hidden = false; qz.classList.remove('first', 'making'); qz.classList.add('done'); res.classList.toggle('qz-in', move);
      num.textContent = ''; qback.hidden = false; bars(KEYS.length); drawPlan(); arrive(h, move, true);
    }
    /* antes do resultado, a página sugerida é montada bloco a bloco */
    function finish() {
      const ms = 1950, S = K.say.steps, h = title(el('h3'), K.say.making), load = el('div', 'qz-load'), step = el('span', '', S[0]), pct = el('b', '', '0%'), row = el('p'), bar = el('i'), t0 = performance.now();
      const end = () => { qz.classList.remove('leaving'); showResult(); track('quiz_complete', { result: quiz.result.type }); };
      h.tabIndex = -1; row.append(step, pct); bar.append(el('i')); load.append(row, bar);
      load.setAttribute('role', 'progressbar'); load.setAttribute('aria-label', K.say.making); load.setAttribute('aria-valuemin', 0); load.setAttribute('aria-valuemax', 100);
      qz.classList.remove('first'); qz.classList.add('making'); drawPlan(); qback.hidden = true;
      box.replaceChildren(h, load); arrive(h, true);
      const draw = (p) => {
        const v = Math.round(p * 100), s = S[p >= 1 ? 3 : Math.min(2, Math.floor(p * 3))];
        load.style.setProperty('--p', p); pct.textContent = v + '%'; load.setAttribute('aria-valuenow', v);
        if (step.textContent !== s) step.textContent = s;
      };
      /* a barra anda com o relógio; quem decide o fim é o temporizador, que funciona mesmo com a aba em segundo plano */
      const tick = (t) => { const x = Math.min(1, Math.max(0, (t - t0) / ms)); if (!load.isConnected || x >= 1) return; draw(x < 0.5 ? 2 * x * x * 0.5 + x * 0.5 : 1 - (2 * (1 - x) * (1 - x) * 0.5 + (1 - x) * 0.5)); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      setTimeout(() => { draw(1); setTimeout(() => { qz.classList.add('leaving'); setTimeout(end, calm ? 0 : 240); }, 260); }, ms);
    }
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.qz-o'); if (!b || lock) return;
      lock = true; // evita que um toque duplo responda também a pergunta seguinte
      const k = KEYS[at];
      if (!begun) { begun = true; track('quiz_start'); }
      quit = false;
      if (k === 'need' && quiz.a.need !== b.dataset.v) delete quiz.a.detail; // a terceira pergunta depende da primeira
      quiz.a[k] = b.dataset.v; save();
      $$('.qz-o', box).forEach((o) => { o.setAttribute('aria-pressed', o === b); $('.qz-c path', o).setAttribute('d', ICON[o === b ? 'check' : 'go']); });
      track('quiz_answer', { question: k, answer: b.dataset.v });
      setTimeout(() => {
        if (at === KEYS.length - 1) return finish();
        const im = $('img', b), from = im && im.getBoundingClientRect();
        ask5(at + 1); fly(from, photo());
      }, calm ? 0 : 400);
    });
    /* com o foco no quiz, as teclas 1 a 5 respondem */
    box.addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const b = $$('.qz-o', box)[+e.key - 1]; if (b) b.click(); });
    qback.addEventListener('click', () => { if (!lock) ask5(quiz.result ? KEYS.length - 1 : at - 1); });
    $('[data-qz-redo]', res).addEventListener('click', () => { quiz.a = {}; begun = false; save(); ask5(0); });
    addEventListener('pagehide', () => { if (begun && !quiz.result && !quit) { quit = true; track('quiz_abandon', { question: KEYS[at] }); } });
    /* profundidade: cartões e miniatura acompanham o cursor */
    if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) {
      const mini = $('.qz-plan .fr', qz), tilt = (t, x, y, d) => { t.style.setProperty('--ry', (x * d).toFixed(1) + 'deg'); t.style.setProperty('--rx', (-y * d).toFixed(1) + 'deg'); };
      qz.addEventListener('pointermove', (e) => {
        const r = qz.getBoundingClientRect(), c = e.target.closest('.qz-o.pic');
        tilt(mini, (e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5, 8);
        $$('.qz-o.pic', box).forEach((o) => { if (o !== c) tilt(o, 0, 0, 0); });
        if (c) { const q = c.getBoundingClientRect(); tilt(c, (e.clientX - q.left) / q.width - 0.5, (e.clientY - q.top) / q.height - 0.5, 14); }
      }, { passive: true });
    }
    /* respostas da mesma visita (por exemplo, depois de trocar o idioma) */
    const old = session.get('nx_quiz') || {};
    for (const k of KEYS) { if (!question(k, quiz.a)?.[1].some(([v]) => v === old[k])) break; quiz.a[k] = old[k]; }
    const n = Object.keys(quiz.a).length;
    if (n === KEYS.length) showResult(false); else ask5(n, false);
  }

  /* ── formulário de proposta ── */
  const dlg = $('#rfp');
  if (!dlg) return;
  const F = $('form', dlg), okBox = $('.rfp-ok', dlg), err = $('.rfp-err', dlg);
  const steps = $$('.st', F), bars = $$('.rfp-bar i', F), next = $('[data-next]', F), back = $('[data-back]', F), send = $('[data-send]', F);
  const MIN_MS = 4000, DAY = 864e5;
  let step = 0, openedAt = 0, started = false, sent = false, cta = '', busy = false;

  /* países: código ISO + código telefônico; os nomes vêm do navegador, no idioma da página */
  const DIAL = 'BR55 PT351 ES34 US1 GB44 IE353 AR54 BO591 CL56 CO57 CR506 CU53 DO1 EC593 SV503 GT502 HN504 MX52 NI505 PA507 PY595 PE51 PR1 UY598 VE58 AD376 AE971 AL355 AM374 AO244 AT43 AU61 AZ994 BA387 BD880 BE32 BG359 BH973 BY375 BZ501 CA1 CH41 CI225 CM237 CN86 CV238 CY357 CZ420 DE49 DK45 DZ213 EE372 EG20 ET251 FI358 FR33 GE995 GH233 GI350 GQ240 GR30 GW245 GY592 HK852 HR385 HT509 HU36 ID62 IL972 IN91 IQ964 IS354 IT39 JM1 JO962 JP81 KE254 KH855 KR82 KW965 KZ7 LB961 LI423 LK94 LT370 LU352 LV371 LY218 MA212 MC377 MD373 ME382 MG261 MK389 MO853 MT356 MU230 MY60 MZ258 NA264 NG234 NL31 NO47 NP977 NZ64 OM968 PH63 PK92 PL48 QA974 RO40 RS381 RU7 RW250 SA966 SE46 SG65 SI386 SK421 SM378 SN221 SR597 ST239 TH66 TL670 TN216 TR90 TT1 TW886 TZ255 UA380 UG256 UZ998 VN84 XK383 ZA27 ZM260 ZW263'.split(' ').map((s) => [s.slice(0, 2), s.slice(2)]);
  const names = (() => { try { const n = new Intl.DisplayNames([I.code], { type: 'region' }); return (c) => n.of(c) || c; } catch { return (c) => c; } })();
  const country = F.elements.country, dial = F.elements.dial;
  const list = DIAL.map(([c, d]) => ({ c, d, n: names(c) })).sort((a, b) => a.n.localeCompare(b.n, I.code));
  for (const x of list) { const o = new Option(x.n, x.n); o.dataset.c = x.c; country.add(o); }
  country.add(new Option(I.form.other, I.form.other));
  for (const x of [...list].sort((a, b) => a.c.localeCompare(b.c))) { const o = new Option(`${x.c} +${x.d}`, `+${x.d}`); o.dataset.c = x.c; o.title = x.n; dial.add(o); }
  const pick = (sel, c) => { const o = [...sel.options].find((x) => x.dataset.c === c); if (o) sel.selectedIndex = o.index; return !!o; };
  /* palpite de país pelo fuso e pelo idioma do aparelho; o visitante pode trocar */
  const guess = (() => {
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* sem fuso */ }
    const T = { 'Europe/Lisbon': 'PT', 'Atlantic/Azores': 'PT', 'Atlantic/Madeira': 'PT', 'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES', 'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'America/Mexico_City': 'MX', 'America/Bogota': 'CO', 'America/Santiago': 'CL', 'America/Lima': 'PE', 'America/Montevideo': 'UY', 'America/Asuncion': 'PY', 'America/Caracas': 'VE', 'America/Guayaquil': 'EC', 'America/La_Paz': 'BO', 'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US', 'America/Sao_Paulo': 'BR', 'America/Bahia': 'BR', 'America/Fortaleza': 'BR', 'America/Recife': 'BR', 'America/Manaus': 'BR', 'America/Cuiaba': 'BR', 'America/Campo_Grande': 'BR', 'America/Belem': 'BR' };
    if (T[tz]) return T[tz];
    if (/Argentina|Buenos_Aires/.test(tz)) return 'AR';
    return ((navigator.language || '').split('-')[1] || '').toUpperCase() || { pt: 'BR', es: 'ES', en: 'US' }[I.lang];
  })();
  pick(country, guess);
  if (!pick(dial, guess)) pick(dial, 'BR');
  let dialTouched = false;
  dial.addEventListener('change', () => { dialTouched = true; });
  country.addEventListener('change', () => { const c = country.selectedOptions[0].dataset.c; if (c && !dialTouched) pick(dial, c); });

  const val = (n) => { const el = F.elements[n]; return el ? String(el.value || '').trim() : ''; };
  const E = I.form.err;
  const digits = () => val('phone').replace(/\D/g, '');
  const RULES = {
    name: () => (val('name').length > 1 ? '' : E.required),
    company: () => (val('company').length > 1 ? '' : E.required),
    email: () => (!val('email') ? E.required : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email')) ? '' : E.email),
    phone: () => (!val('phone') ? E.required : /[a-z]/i.test(val('phone')) || digits().length < 6 || digits().length > 14 ? E.phone : ''),
    country: () => (val('country') ? '' : E.choose),
    segment: () => (val('segment') ? '' : E.choose),
    ptype: () => (val('ptype') ? '' : E.choose),
    hasSite: () => (val('hasSite') ? '' : E.choose),
    goal: () => (val('goal') ? '' : E.choose),
    budget: () => (val('budget') ? '' : E.choose),
    consent: () => (F.elements.consent.checked ? '' : E.consent),
  };
  const STEP = [['name', 'company', 'email', 'phone', 'country'], ['segment', 'ptype', 'hasSite', 'goal'], ['budget', 'consent']];
  const holder = (n) => $(`[data-group="${n}"]`, F) || $('#f-' + n, F);
  function check(n) {
    const m = RULES[n](), box = $(`#f-${n}-e`, F), el = holder(n);
    box.textContent = m; box.hidden = !m;
    if (m) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', box.id); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
    return !m;
  }
  function checkStep(i) {
    const bad = STEP[i].filter((n) => !check(n));
    if (bad.length) { const h = holder(bad[0]); (h.matches('[data-group]') ? $('input', h) : h).focus(); track('form_error', { step: i + 1, fields: bad.join(',') }); }
    showErr(bad.length ? E.fix : '');
    return !bad.length;
  }
  function showErr(t, link) {
    err.textContent = t; err.hidden = !t;
    if (link) { const a = document.createElement('a'); a.href = link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = I.form.ok.wa; err.append(document.createElement('br'), a); }
    if (t) err.scrollIntoView({ block: 'nearest' });
  }
  function go(i, focus = true) {
    step = i;
    steps.forEach((s, k) => { s.hidden = k !== i; });
    bars.forEach((b, k) => b.classList.toggle('on', k <= i));
    back.hidden = i === 0; next.hidden = i === steps.length - 1; send.hidden = i !== steps.length - 1;
    $('.rfp-intro', F).hidden = i !== 0;
    $('.rfp-step', F).textContent = I.form.step.replace('{n}', i + 1).replace('{t}', steps.length) + ': ' + I.form.steps[i];
    showErr('');
    $('.rfp-body', F).scrollTop = 0;
    if (focus) { const f = $('input:not([type=radio]),select', steps[i]) || $('input', steps[i]); f && f.focus({ preventScroll: true }); }
  }
  function openForm(from, ptype) {
    if (dlg.open) return;
    cta = from || ''; openedAt = openedAt || Date.now();
    if (ptype) { const r = $(`input[name=ptype][value="${ptype}"]`, F); if (r) { r.checked = true; } }
    F.hidden = false; okBox.hidden = true;
    dlg.showModal(); root.classList.add('lock');
    go(sent ? 0 : step);
  }
  dlg.addEventListener('close', () => { root.classList.remove('lock'); abandon(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  let left = false;
  function abandon() { if (started && !sent && !left) { left = true; track('form_abandon', { step: step + 1 }); } }
  addEventListener('pagehide', abandon);
  F.addEventListener('input', (e) => {
    if (!started && e.target.name !== 'website') { started = true; track('form_start', { cta }); }
    left = false; sent = false;
    const n = e.target.name; if (RULES[n] && holder(n).hasAttribute('aria-invalid')) check(n);
  });
  next.addEventListener('click', () => { if (checkStep(step)) { track('form_step', { step: step + 1 }); go(step + 1); } });
  back.addEventListener('click', () => go(step - 1));

  function lead() {
    return {
      id: (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)),
      created_at: new Date().toISOString(), lang: I.lang,
      name: val('name'), company: val('company'), email: val('email').toLowerCase(), phone: dial.value + ' ' + digits(),
      country: val('country'), segment: val('segment'), project_type: val('ptype'), has_website: val('hasSite'), goal: val('goal'),
      budget: val('budget'), notes: val('notes'), qualified: (C.qualifiedBudgets || []).includes(val('budget')),
      ...(quiz.result ? { quiz: { ...quiz.a, result: quiz.result.type } } : {}),
      origin: { cta, page: location.pathname, device: device(), ...origin, ...(Object.keys(ab).length ? { ab } : {}) },
    };
  }
  function summary(d) {
    const L = I.form.labels, src = [d.origin.utm_source, d.origin.utm_campaign].filter(Boolean).join(' / ') || d.origin.referrer || d.origin.landing;
    return [I.form.msg.head, '',
      `${L.name}: ${d.name}`, `${L.company}: ${d.company}`, `${L.email}: ${d.email}`, `${L.phone}: ${d.phone}`, `${L.country}: ${d.country}`, '',
      `${L.segment}: ${d.segment}`, `${L.ptype}: ${I.form.ptypes[d.project_type]}`, `${I.form.msg.site}: ${I.form.hasSite[d.has_website]}`, `${L.goal} ${d.goal}`, `${L.budget}: ${I.form.budgets[d.budget]}`,
      ...(d.notes ? [`${L.notes}: ${d.notes.slice(0, 700)}`] : []), ...(quiz.result ? ['', `${I.quiz.msg.label}:`, ...quizLines()] : []), '', `${I.form.msg.origin}: ${src} (${cta || '-'})`].join('\n');
  }
  const waLink = (t) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(t)}`;
  function finish(title, text, { d, manual, dup } = {}) {
    const body = d ? summary(d) : '', O = I.form.ok;
    $('.ok-t', okBox).textContent = title; $('.ok-p', okBox).textContent = text;
    const w = $('[data-ok-wa]', okBox), m = $('[data-ok-mail]', okBox), c = $('[data-ok-copy]', okBox);
    w.hidden = !manual && !dup; m.hidden = c.hidden = !manual;
    if (manual) {
      w.href = waLink(body);
      m.href = `mailto:${C.email}?subject=${encodeURIComponent(I.form.msg.head + ' · ' + d.company)}&body=${encodeURIComponent(body)}`;
      c.textContent = O.copy;
      c.onclick = async () => { try { await navigator.clipboard.writeText(body); c.textContent = O.copied; } catch { /* sem permissão: os outros botões seguem valendo */ } };
    } else if (dup) w.href = `https://wa.me/${C.whatsapp}`;
    F.hidden = true; okBox.hidden = false; okBox.focus();
  }
  F.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (step < steps.length - 1) { next.click(); return; } // Enter no meio do formulário avança a etapa
    if (busy || !checkStep(step)) return;
    for (let i = 0; i < STEP.length; i++) if (STEP[i].some((n) => RULES[n]())) { go(i); checkStep(i); return; }
    if (Date.now() - openedAt < MIN_MS) { showErr(E.fast); return; }
    const d = lead(), O = I.form.ok, who = d.name.split(/\s+/)[0], key = d.email + '|' + d.phone;
    const last = local.get('nx_sent'), repeat = last && last.key === key && Date.now() - last.t < DAY;
    /* campo-isca preenchido: parece robô. Não grava sozinho, mas deixa a pessoa enviar à mão. */
    const robot = !!val('website'), auto = C.endpoint && !robot;
    const count = () => { if (repeat) return; track('form_submit', { cta, project_type: d.project_type, budget: d.budget, via: auto ? 'endpoint' : 'whatsapp' }); if (d.qualified && !robot) track('qualified_lead', { budget: d.budget, project_type: d.project_type }); };
    if (!auto) {
      window.open(waLink(summary(d)), '_blank', 'noopener');
      count(); sent = true; local.set('nx_sent', { key, t: Date.now(), via: 'whatsapp' });
      finish(O.tWa, O.pWa.replace('{name}', who), { d, manual: true });
      return;
    }
    if (repeat && last.via === 'endpoint') { sent = true; finish(O.dup, O.dupP, { dup: true }); return; }
    busy = true; send.disabled = true; const label = send.innerHTML; send.textContent = I.form.sending;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(C.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(d), signal: ctl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      count(); sent = true; local.set('nx_sent', { key, t: Date.now(), via: 'endpoint' });
      finish(O.t, O.p.replace('{name}', who));
      F.reset(); step = 0; started = false; openedAt = 0; pick(country, guess); pick(dial, guess);
    } catch {
      track('form_send_error'); showErr(E.send, waLink(summary(d)));
    } finally { clearTimeout(timer); busy = false; send.disabled = false; send.innerHTML = label; }
  });

  if (/^#(proposta|propuesta|proposal)$/.test(location.hash)) openForm('link');
})();
