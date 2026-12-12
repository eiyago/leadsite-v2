'use strict';
/* LeadSite V2 — LEAD SITE PREMIUM
   Aba que reúne os sites premium de todos os leads (BR, EN, ES) + o botão "Site Premium" de cada lead + a seção
   Brand assets & media do Studio (upload, análise das imagens, aplicação no site) + link curto fixo + teste antes da entrega.
   Não mexe no painel do proprietário nem no rastreio: os sites continuam abrindo pelo demo.html, que carrega o js/rastreio.js.
   Hospedagem real: o robô do PC (localhost:3210) grava link curto e arquivos no GitHub Pages do painel (bot/src/publicar.js).
   Usa do app.js: S, $, $$, esc, toast, copy, saveCRM, addToCRM, getLead, openDrawer, prepareLead; do core: LV; do studio: Studio. */
(function () {
  const ROBO = 'http://localhost:3210';
  const BASE = 'https://eiyago.github.io/leadsite-v2/';
  const MK = {
    br: { fl: 'br', pais: 'Brasil', idioma: 'Português (Brasil)', lang: 'pt-BR', moeda: 'BRL' },
    en: { fl: 'en', pais: 'United States', idioma: 'English (US)', lang: 'en', moeda: 'USD' },
    es: { fl: 'es', pais: 'España / LatAm', idioma: 'Español', lang: 'es', moeda: 'EUR' },
  };
  const ESTADO = { nao: 'Não iniciado', dev: 'Em desenvolvimento', aprovacao: 'Aguardando aprovação', publicado: 'Publicado' };
  const TIPOS = { logo: 'Logotipo', empresa: 'Empresa', produto: 'Produtos', servico: 'Serviços', equipe: 'Equipe', local: 'Estabelecimento', banner: 'Banner', video: 'Vídeo', ref: 'Referência' };
  const MSG = {
    /* texto padrão definido pelo dono (12/12); editável antes de enviar */
    br: 'Olá! Preparei uma demonstração de como poderia ficar a presença digital da sua empresa.\n\nDesenvolvi uma apresentação inicial pensando no segmento e na identidade do negócio.\n\nVocê pode visualizar aqui:\n{link}\n\nCaso goste da proposta, podemos personalizar o projeto com o logotipo, fotos, produtos e materiais reais da empresa.',
    en: "Hi! I put together a preview of what {nome}'s online presence could look like. It's a custom experience built around your brand and your services.\n\nTake a look: {link}\n\nI'd love to hear what you think!",
    es: '¡Hola! Preparé una presentación de cómo podría verse la presencia digital de {nome}. Es una experiencia personalizada, pensada en la identidad y los servicios de ustedes.\n\nEchen un vistazo: {link}\n\n¡Me encantaría saber qué les parece!',
  };
  const mercadoDe = (l) => Cambio.mercadoDe(l);
  const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
  const slugDe = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  const P = { mk: '', q: '' };

  /* ---------- robô (hospedagem) ---------- */
  async function robo(caminho, opts = {}) {
    let r;
    try { r = await fetch(ROBO + caminho, { method: 'POST', ...opts }); } catch { throw new Error('robô do PC desligado (localhost:3210). Ligue o robô para hospedar link e arquivos.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.erro || 'falha no robô');
    return j;
  }
  /* link curto fixo: mesmo lead → mesmo nome; republicar só troca o destino */
  async function fixarLink(l, original, slug) {
    const r = await robo('/curto', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead: l.id, nome: l.nome, slug: slug || l.studio?.publicado?.slug || l.nome, url: original }) });
    return r; // {slug, curto, original}
  }

  /* ---------- botão "Site Premium" em cada lead ---------- */
  function criar(id) {
    const l0 = S.crm[id] || getLead(id); if (!l0) return toast('Lead não encontrado');
    if (!S.crm[id]) addToCRM(l0, 'base', true);
    if (location.hash !== '#/gerar') location.hash = '#/gerar';
    setTimeout(() => window.Studio?.abrir(id, 'studio', { premium: true }), 0);
  }

  /* ---------- análise das imagens (no aparelho, antes do envio) ---------- */
  function carregar(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('imagem não abriu')); i.src = src; }); }
  async function analisar(file, tipo) {
    const kb = Math.round(file.size / 1024);
    if (/^video\//.test(file.type)) {
      const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = URL.createObjectURL(file);
      const m = await new Promise((res) => { v.onloadedmetadata = () => res({ w: v.videoWidth, h: v.videoHeight, s: v.duration }); v.onerror = () => res({ w: 0, h: 0, s: 0 }); setTimeout(() => res({ w: 0, h: 0, s: 0 }), 6000); });
      URL.revokeObjectURL(v.src);
      const av = [];
      if (m.w && m.w < 720) av.push('resolução baixa para a abertura');
      if (m.s > 40) av.push('vídeo longo: a abertura usa só um loop curto, ideal até 20 s');
      if (kb > 15000) av.push('arquivo pesado: o site demora a carregar no celular');
      return { tipo: 'video', w: m.w, h: m.h, kb, seg: Math.round(m.s || 0), papel: m.w >= 720 && kb <= 25000 ? 'hero' : 'evitar', nota: m.w >= 1280 ? 3 : m.w >= 720 ? 2 : 0, avisos: av };
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await carregar(url);
      const w = img.naturalWidth, h = img.naturalHeight, ar = w / h;
      /* lê uma miniatura: transparência, nº de cores, nitidez (variação do laplaciano) e brilho */
      const k = Math.min(1, 256 / Math.max(w, h)), cw = Math.max(8, Math.round(w * k)), ch = Math.max(8, Math.round(h * k));
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, cw, ch);
      const px = g.getImageData(0, 0, cw, ch).data;
      let alfa = 0, opacos = 0, cores = new Set(), soma = 0; const cinza = new Float32Array(cw * ch);
      for (let i = 0, p = 0; i < px.length; i += 4, p++) {
        cinza[p] = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        if (px[i + 3] < 245) { alfa++; continue; } // transparente não conta para cor nem brilho
        cores.add(((px[i] >> 5) << 6) | ((px[i + 1] >> 5) << 3) | (px[i + 2] >> 5)); soma += cinza[p]; opacos++;
      }
      let m = 0, m2 = 0, n = 0;
      for (let y = 1; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) { const p = y * cw + x; const lap = 4 * cinza[p] - cinza[p - 1] - cinza[p + 1] - cinza[p - cw] - cinza[p + cw]; m += lap; m2 += lap * lap; n++; }
      const nitidez = n ? m2 / n - (m / n) ** 2 : 0, brilho = opacos ? soma / opacos : 128, transp = alfa / (cw * ch) > 0.02, ncores = cores.size;
      const ehLogo = tipo === 'logo' || /logo/i.test(file.name) || file.type === 'image/svg+xml' || (transp && ncores < 140);
      const av = [];
      const menor = Math.min(w, h);
      if (menor < 500 && !ehLogo) av.push(`baixa resolução (${w}×${h})`);
      if (nitidez < 60 && !ehLogo) av.push('foto pouco nítida');
      if (brilho < 45 && !ehLogo) av.push('foto muito escura');
      if (brilho > 225 && !ehLogo) av.push('foto estourada (clara demais)');
      let papel;
      if (ehLogo) papel = 'logo';
      else if (av.length >= 2 || menor < 400) papel = 'evitar';
      else if (w >= 1400 && ar >= 1.25 && nitidez >= 90) papel = 'hero';
      else if (ar >= 0.75 && ar <= 1.34 && menor >= 600) papel = 'card';
      else papel = 'galeria';
      if (papel === 'galeria' && ar < 0.75) av.push('vertical: para a abertura precisa de recorte no centro');
      if (papel === 'hero' && ar > 2.4) av.push('panorâmica: o recorte corta as laterais no celular');
      const nota = ehLogo ? 3 : Math.max(0, Math.min(3, (menor >= 1080 ? 1 : 0) + (nitidez >= 150 ? 1 : nitidez >= 90 ? 0.5 : 0) + (brilho > 60 && brilho < 210 ? 1 : 0)));
      return { tipo: ehLogo ? 'logo' : tipo, w, h, kb, transp, ncores, nitidez: Math.round(nitidez), brilho: Math.round(brilho), papel, nota, avisos: av, ar: +ar.toFixed(2) };
    } finally { URL.revokeObjectURL(url); }
  }
  const PAPEL = { logo: 'Logotipo', hero: 'Boa para a abertura', card: 'Boa para cards', galeria: 'Galeria', evitar: 'Evitar (qualidade)' };
  function tipoPorNome(f) { const n = f.name.toLowerCase(); if (/^video\//.test(f.type)) return 'video'; if (/logo|marca/.test(n)) return 'logo'; if (/equipe|team/.test(n)) return 'equipe'; if (/banner/.test(n)) return 'banner'; return 'empresa'; }

  /* ---------- Brand assets & media (dentro do Studio) ---------- */
  function assetsHTML(l) {
    const ms = l.midia || [];
    return `<details class="ws-sec lsp-assets" open><summary>Brand assets &amp; media (${ms.length})</summary>
      <p class="muted small" style="margin:0">Logo, fotos da empresa, produtos, serviços, equipe, local, banners, vídeos e referências. Opcional: sem arquivos, o site usa o que já temos do Google e do Instagram.</p>
      <label class="lsp-drop" tabindex="0"><input type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime" hidden data-lsp="file"><b>Arraste os arquivos aqui</b><span>ou clique para escolher (vários de uma vez, até 45 MB cada)</span></label>
      ${ms.length ? `<ol class="lsp-grid">${ms.map((m, i) => `<li class="${m.papel === 'evitar' ? 'ruim' : ''}" data-i="${i}">
        <div class="lsp-th">${m.tipo === 'video' ? `<video src="${esc(m.u)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(m.u)}" alt="" loading="lazy">`}${m.u ? '' : '<span class="lsp-up">enviando…</span>'}</div>
        <select data-lsp="tipo" aria-label="Tipo do arquivo">${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}" ${m.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <span class="lsp-pp ${m.papel}">${esc(PAPEL[m.papel] || '')}${m.w ? ` · ${m.w}×${m.h}` : ''}</span>
        ${m.avisos?.length ? `<small>${esc(m.avisos.join(' · '))}</small>` : ''}
        <div class="lsp-ac"><button type="button" data-lsp="esq" aria-label="Mover para a esquerda" ${i ? '' : 'disabled'}>←</button><button type="button" data-lsp="dir" aria-label="Mover para a direita" ${i < ms.length - 1 ? '' : 'disabled'}>→</button><button type="button" data-lsp="troca">Trocar</button><button type="button" data-lsp="del">Excluir</button></div></li>`).join('')}</ol>
      <div class="ws-acts"><button type="button" class="btn primary" data-lsp="aplicar">Analisar e aplicar no site</button><span class="muted small" id="lspRes"></span></div>` : ''}
      <div class="ws-acts"><button type="button" class="btn" data-lsp="buscar">Buscar fotos públicas (Google)</button>${l.sx?.ig ? `<a class="btn" href="https://www.instagram.com/${esc(l.sx.ig)}/" target="_blank" rel="noopener">Abrir Instagram @${esc(l.sx.ig)}</a>` : ''}</div>
      <input type="file" hidden data-lsp="troca-file" accept="image/*,video/mp4,video/webm,video/quicktime"></details>`;
  }
  let trocaIdx = -1;
  async function enviar(l, files, substituir) {
    l.midia = l.midia || [];
    for (const f of files) {
      if (f.size > 45 * 1024 * 1024) { toast(`${f.name}: maior que 45 MB`); continue; }
      let a; try { a = await analisar(f, tipoPorNome(f)); } catch (e) { toast(`${f.name}: ${e.message}`); continue; }
      const item = { ...a, nome: f.name, u: '', em: new Date().toISOString() };
      const idx = substituir != null ? substituir : l.midia.length;
      if (substituir != null) l.midia[idx] = item; else l.midia.push(item);
      redesenhar(l);
      try {
        const r = await robo(`/midia?lead=${encodeURIComponent(l.id)}&nome=${encodeURIComponent(f.name)}`, { headers: { 'Content-Type': 'application/octet-stream' }, body: f });
        item.u = r.url; saveCRM(); toast(`${f.name} enviado`);
      } catch (e) { l.midia = l.midia.filter((x) => x !== item); toast(`${f.name}: ${e.message}`); }
      redesenhar(l);
      substituir = null;
    }
  }
  function redesenhar(l) {
    const box = document.querySelector('.lsp-assets'); if (!box) return;
    const tmp = document.createElement('div'); tmp.innerHTML = assetsHTML(l); box.replaceWith(tmp.firstElementChild); montar(l);
  }
  /* aplica a análise: logo certo, melhor foto/vídeo na abertura, boas fotos na galeria, ruins de fora */
  function aplicar(l) {
    const ms = (l.midia || []).filter((m) => m.u); if (!ms.length) return toast('Nenhum arquivo enviado ainda');
    const sx = (l.sx = l.sx || {});
    const logo = ms.find((m) => m.tipo === 'logo');
    const fotos = ms.filter((m) => m.tipo !== 'logo' && m.tipo !== 'video' && m.tipo !== 'ref' && m.papel !== 'evitar');
    const hero = [...fotos].filter((m) => m.papel === 'hero' || m.tipo === 'banner').sort((a, b) => b.nota - a.nota)[0] || [...fotos].sort((a, b) => (b.w * (b.ar >= 1 ? 1 : .5)) - (a.w * (a.ar >= 1 ? 1 : .5)))[0];
    const vid = ms.filter((m) => m.tipo === 'video' && m.papel === 'hero').sort((a, b) => b.nota - a.nota)[0];
    const feito = [];
    if (logo) { sx.lg = logo.u; const ar = logo.w && logo.h ? logo.w / logo.h : 1; if (logo.transp || ar < 0.85 || ar > 1.18) sx.lgf = 'meet'; else delete sx.lgf; feito.push('logo aplicado sem distorcer'); }
    if (fotos.length) {
      const novas = fotos.map((m) => m.u);
      const ruins = new Set(ms.filter((m) => m.papel === 'evitar').map((m) => m.u));
      l.fotos = [...new Set([...novas, ...(l.fotos || []).filter((u) => !ruins.has(u))])];
      sx.ph = l.fotos.filter((u) => !ruins.has(u));
      feito.push(`${novas.length} foto(s) na galeria`);
    }
    if (hero) { sx.hb = hero.u; if (!sx.ph?.includes(hero.u)) sx.ph = [hero.u, ...(sx.ph || [])]; feito.push('foto de abertura escolhida'); }
    if (vid) { sx.hv = vid.u; feito.push('vídeo na abertura'); } else delete sx.hv;
    const fora = ms.filter((m) => m.papel === 'evitar').length; if (fora) feito.push(`${fora} arquivo(s) deixado(s) de fora por qualidade`);
    saveCRM();
    window.Studio?.abrir(l.id, 'studio'); // recarrega o rascunho com os dados novos
    toast('Aplicado: ' + feito.join(' · '));
  }
  function montar(l) {
    const box = document.querySelector('.lsp-assets'); if (!box || box._ok) return; box._ok = true;
    const drop = box.querySelector('.lsp-drop'), inp = box.querySelector('[data-lsp="file"]'), trocaInp = box.querySelector('[data-lsp="troca-file"]');
    const pare = (e) => e.stopPropagation(); // o Studio escuta #ws: estes controles são só daqui
    ['input', 'change'].forEach((ev) => box.addEventListener(ev, pare));
    drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('on'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('on')));
    drop.addEventListener('drop', (e) => { e.preventDefault(); enviar(l, [...e.dataTransfer.files]); });
    inp.addEventListener('change', () => { enviar(l, [...inp.files]); inp.value = ''; });
    trocaInp.addEventListener('change', () => { if (trocaInp.files[0] && trocaIdx >= 0) enviar(l, [trocaInp.files[0]], trocaIdx); trocaInp.value = ''; });
    box.addEventListener('change', (e) => { const s = e.target.closest('[data-lsp="tipo"]'); if (!s) return; const i = +s.closest('li').dataset.i; l.midia[i].tipo = s.value; if (s.value === 'logo') l.midia[i].papel = 'logo'; else if (l.midia[i].papel === 'logo') l.midia[i].papel = 'galeria'; saveCRM(); redesenhar(l); });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-lsp]'); if (!b) return; e.stopPropagation();
      const a = b.dataset.lsp, i = +(b.closest('li')?.dataset.i ?? -1), ms = l.midia || [];
      if (a === 'esq' && i > 0) [ms[i - 1], ms[i]] = [ms[i], ms[i - 1]];
      else if (a === 'dir' && i < ms.length - 1) [ms[i + 1], ms[i]] = [ms[i], ms[i + 1]];
      else if (a === 'del') { if (!confirm('Tirar este arquivo do projeto? (o site só muda quando você aplicar de novo)')) return; ms.splice(i, 1); }
      else if (a === 'troca') { trocaIdx = i; return trocaInp.click(); }
      else if (a === 'aplicar') return aplicar(l);
      else if (a === 'buscar') { b.disabled = true; b.textContent = 'Buscando…'; l.enriched = null; return LV.enrich(S.cfg, l).then((ok) => { saveCRM(); toast(ok ? `${(l.fotos || []).length} foto(s) do Google Business` : 'Sem chave do Google nas Configurações'); window.Studio?.abrir(l.id, 'studio'); }).catch((er) => { toast(er.message); b.disabled = false; b.textContent = 'Buscar fotos públicas (Google)'; }); }
      saveCRM(); redesenhar(l);
    });
  }

  /* ---------- teste antes da entrega ---------- */
  async function testar(l) {
    const pub = l.studio?.publicado; if (!pub) return toast('Publique o site antes de testar');
    const mk = mercadoDe(l), R = [];
    const ok = (nome, passou, obs = '') => R.push({ nome, passou: !!passou, obs });
    const original = pub.original || '';
    const d = LV.siteData(S.cfg, l);
    let html = '';
    try { html = LSite.page(d, { exported: true }); ok('Site abre (gera a página)', html.length > 2000); } catch (e) { ok('Site abre (gera a página)', false, e.message); }
    try { const r = await fetch(original.split('?')[0], { cache: 'no-store' }); ok('Página do site responde', r.ok, original ? '' : 'sem link original'); } catch { ok('Página do site responde', false); }
    if (pub.curto) {
      try { const t = await (await fetch(pub.curto + '/', { cache: 'no-store' })).text(); ok('Link curto funciona', t.includes(original.slice(0, 80)) || t.includes(esc(original).slice(0, 80)), 'o GitHub leva ~1 min para publicar um link novo'); } catch { ok('Link curto funciona', false, 'o GitHub leva ~1 min para publicar um link novo'); }
    } else ok('Link curto funciona', false, 'sem link curto fixo: use "Link curto"');
    ok('Copiar funciona', !!navigator.clipboard || document.queryCommandSupported?.('copy'));
    const tel = String(mk === 'br' ? l.wa || l.telefone || '' : l.sx?.tw || l.wa || '').replace(/\D/g, '');
    ok('WhatsApp abre com número', tel.length >= 10, tel ? '' : 'lead sem telefone: o envio abre sem destinatário');
    const imgs = [...new Set([d.lg, d.hb, ...(d.ph || l.fotos || []).slice(0, 8)].filter(Boolean))];
    const falhas = (await Promise.all(imgs.map((u) => carregar(u).then(() => null).catch(() => u)))).filter(Boolean);
    ok('Imagens carregam', !falhas.length, falhas.length ? `${falhas.length} de ${imgs.length} não abriram` : `${imgs.length} testadas`);
    ok('Logotipo', !!d.lg, d.lg ? (d.lgf === 'meet' ? 'inteiro, sem cortar' : 'no selo redondo') : 'sem logo: o site usa o selo com o nome');
    const lang = (html.match(/<html[^>]*lang="([^"]+)"/) || [])[1] || '';
    ok('Idioma', lang.toLowerCase().startsWith(MK[mk].lang.slice(0, 2)), lang || '?');
    const moedaOk = mk === 'br' ? !/US\$|€/.test(html) : mk === 'en' ? !/R\$/.test(html) : !/R\$/.test(html);
    ok('Moeda', moedaOk, MK[mk].moeda);
    const mob = await new Promise((res) => {
      const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:-9999px;top:0;width:375px;height:740px;border:0'; f.srcdoc = html;
      f.onload = () => setTimeout(() => { try { const doc = f.contentDocument; const sw = doc.documentElement.scrollWidth; f.contentWindow.scrollTo(9999, 0); const rola = f.contentWindow.scrollX > 0; /* conta só rolagem lateral de verdade (faixas animadas cortadas não contam) */ const links = [...doc.querySelectorAll('a[href]')].filter((a) => !a.getAttribute('href') || (a.getAttribute('href') === '#' && !a.classList.contains('logo') && !a.classList.contains('plogo'))).length; /* o logo leva ao topo */ res({ ok: sw <= 380 || !rola, sw, links }); } catch { res({ ok: false, sw: 0, links: 0 }); } f.remove(); }, 900);
      document.body.appendChild(f);
    });
    ok('Layout no celular (375 px)', mob.ok, mob.ok ? 'sem rolagem lateral' : `largura ${mob.sw}px`);
    ok('Botões e links', mob.links === 0, mob.links ? `${mob.links} link(s) vazio(s)` : 'todos com destino');
    try { const r = await fetch(new URL('painel.html', location.href).href, { cache: 'no-store' }); ok('Painel do proprietário acessível', r.ok); } catch { ok('Painel do proprietário acessível', false); }
    try { const t = await (await fetch(new URL('demo.html', location.href).href, { cache: 'no-store' })).text(); ok('Rastreio de acessos e cliques', /rastreio\.js/.test(t), 'demo.html carrega o rastreio'); } catch { ok('Rastreio de acessos e cliques', false); }
    const passou = R.every((x) => x.passou);
    pub.teste = { em: new Date().toISOString(), passou, itens: R }; saveCRM();
    return pub.teste;
  }

  /* ---------- aba ---------- */
  const comSite = () => Object.values(S.crm).filter((l) => l && l.nome && (l.studio?.versoes?.length || l.studio?.publicado));
  function render() {
    const box = $('#lspBox'); if (!box) return;
    const todos = comSite();
    const proj = window.Projetos?.atual?.() || '';
    if (P.mk === '' && proj && proj !== 'br') P.mk = proj;
    const lista = todos.filter((l) => (!P.mk || mercadoDe(l) === P.mk) && (!P.q || `${l.nome} ${l.categoria} ${l.cidade}`.toLowerCase().includes(P.q)))
      .sort((a, b) => (b.studio.publicado?.em || b.studio.versoes?.[0]?.em || '').localeCompare(a.studio.publicado?.em || a.studio.versoes?.[0]?.em || ''));
    const n = (f) => todos.filter(f).length;
    const FL = window.Studio?.FL || {};
    box.innerHTML = `<div class="ws-kpis"><div class="ws-kpi"><b>${todos.length}</b><span>Sites premium</span></div><div class="ws-kpi"><b>${n((l) => l.studio.publicado)}</b><span>Publicados</span></div><div class="ws-kpi"><b>${n((l) => l.studio.publicado?.teste?.passou)}</b><span>Validados no teste</span></div><div class="ws-kpi"><b>${n((l) => l.studio.publicado?.curto)}</b><span>Com link curto fixo</span></div></div>
      <div class="ws-bar lsp-bar"><button class="ws-chip ${P.mk ? '' : 'on'}" data-pmk="">Todos</button>${Object.keys(MK).map((m) => `<button class="ws-chip ${P.mk === m ? 'on' : ''}" data-pmk="${m}">${FL[m] || ''} ${MK[m].pais}</button>`).join('')}<input type="search" id="lspQ" placeholder="Buscar empresa" value="${esc(P.q)}" aria-label="Buscar empresa"></div>
      ${lista.length ? `<div class="lsp-tab-wrap"><table class="ws-tab lsp-tab"><thead><tr><th>Empresa</th><th>Segmento</th><th>País</th><th>Idioma</th><th>Status</th><th>Criado em</th><th>Link original</th><th>Link curto</th><th>Ações</th></tr></thead><tbody>${lista.map((l) => {
        const mk = mercadoDe(l), st = l.studio, pub = st.publicado, criado = st.versoes?.[st.versoes.length - 1]?.em || pub?.em, t = pub?.teste;
        const est = st.estado || 'dev';
        const selo = pub ? (t ? (t.passou ? '<span class="lsp-ok">validado</span>' : '<span class="lsp-no">teste com falhas</span>') : '<span class="lsp-pend">não testado</span>') : '';
        return `<tr data-id="${esc(l.id)}"><td><b>${esc(l.nome)}</b><div class="muted small">${esc(String(l.cidade || '').split(',')[0])}</div></td><td>${esc(l.categoria || '—')}</td><td>${FL[mk] || ''} ${esc(l.pais || MK[mk].pais)}</td><td>${MK[mk].idioma}</td>
          <td><span class="ws-st ${est}">${ESTADO[est]}</span> ${selo}</td><td>${quando(criado)}</td>
          <td class="lsp-url">${pub?.original ? `<a href="${esc(pub.original)}" target="_blank" rel="noopener" title="${esc(pub.original)}">${esc(pub.original.slice(0, 38))}…</a>` : pub?.link ? `<a href="${esc(pub.link)}" target="_blank" rel="noopener">${esc(pub.link)}</a>` : '—'}</td>
          <td class="lsp-url">${pub?.curto ? `<a href="${esc(pub.curto)}" target="_blank" rel="noopener">${esc(pub.curto.replace(/^https:\/\//, ''))}</a>` : pub ? '<span class="muted small">sem link fixo</span>' : '—'}</td>
          <td><div class="lsp-acts">${pub ? `<button class="btn" data-pa="copiar">Copiar link</button><button class="btn wa" data-pa="wa">Enviar WhatsApp</button><a class="btn" href="${esc(pub.curto || pub.link)}" target="_blank" rel="noopener">Visualizar</a>` : ''}<button class="btn" data-pa="editar">Editar site</button><button class="btn" data-pa="regenerar" title="Gera uma versão nova com a IA, mantendo dados e materiais">Regenerar</button><button class="btn" data-pa="personalizar" title="Logo, fotos, vídeos e materiais do cliente">Personalizar</button>${pub ? `<button class="btn" data-pa="orig">Copiar link original</button><button class="btn" data-pa="curto">${pub.curto ? 'Mudar link curto' : 'Criar link curto'}</button><button class="btn" data-pa="testar">Testar</button>` : ''}</div>
          ${t && !t.passou ? `<details class="lsp-falhas"><summary>Ver falhas do teste</summary><ul>${t.itens.filter((x) => !x.passou).map((x) => `<li>${esc(x.nome)}${x.obs ? ' · ' + esc(x.obs) : ''}</li>`).join('')}</ul></details>` : ''}</td></tr>`;
      }).join('')}</tbody></table></div>` : `<div class="ws-vazio">Nenhum site premium ${P.mk ? 'neste país ' : ''}ainda. Use o botão <b>Site Premium</b> em qualquer lead (Buscar leads, Pipeline ou ficha) para criar.</div>`}`;
  }
  function modalWA(l) {
    const pub = l.studio.publicado, mk = mercadoDe(l), link = pub.curto || pub.link;
    const tel = String(mk === 'br' ? l.wa || '' : l.sx?.tw || l.wa || '').replace(/\D/g, '');
    const m = $('#lspModal');
    $('#lspMTit').textContent = `Enviar para ${l.nome}`;
    $('#lspTel').value = tel;
    $('#lspMsg').value = MSG[mk].replace('{nome}', l.nome).replace('{link}', link);
    m.showModal();
    $('#lspAbrir').onclick = () => {
      const t = $('#lspTel').value.replace(/\D/g, ''), txt = $('#lspMsg').value;
      window.open(`https://wa.me/${t}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
      m.close();
    };
  }
  async function trocarLink(l, btn) {
    const pub = l.studio.publicado;
    const atual = pub.slug || slugDe(l.nome);
    const novo = prompt(`Nome do link curto (só letras, números e hífen):\n${BASE}l/…`, atual); if (novo == null) return;
    const s = slugDe(novo); if (!s) return toast('Nome inválido');
    if (!pub.original) { toast('Publique de novo no Studio para gerar o link original'); return; }
    btn.disabled = true; btn.textContent = 'Gravando…';
    try {
      const r = await fixarLink(l, pub.original, s);
      Object.assign(pub, { curto: r.curto, slug: r.slug, link: r.curto }); delete pub.teste; saveCRM();
      toast(r.slug === s ? 'Link curto pronto (o GitHub leva ~1 min para ativar)' : `Nome já usado por outro lead: ficou ${r.slug}`);
    } catch (e) { toast(e.message); }
    render();
  }
  function bind() {
    const v = $('#view-premium'); if (!v || v._ok) return; v._ok = true;
    v.addEventListener('click', async (e) => {
      const chip = e.target.closest('[data-pmk]'); if (chip) { P.mk = chip.dataset.pmk; return render(); }
      const b = e.target.closest('[data-pa]'); if (!b) return;
      const l = S.crm[b.closest('tr').dataset.id]; if (!l) return;
      const pub = l.studio.publicado, a = b.dataset.pa;
      if (a === 'copiar') return copy(pub.curto || pub.link);
      if (a === 'orig') return copy(pub.original || pub.link);
      if (a === 'wa') return modalWA(l);
      if (a === 'editar') { location.hash = '#/gerar'; return setTimeout(() => window.Studio?.abrir(l.id, 'studio'), 0); }
      /* regenerar: abre o Studio e pede uma nova rodada aos agentes; o resultado entra só no rascunho (dados, fotos e materiais ficam) */
      if (a === 'regenerar' || a === 'personalizar') {
        if (window.BibPainel && !BibPainel.podePersonalizar(l)) return toast('Personalização libera depois do pagamento confirmado (Biblioteca › Projetos Premium)');
        location.hash = '#/gerar';
        return setTimeout(() => {
          window.Studio?.abrir(l.id, 'studio', { premium: true });
          setTimeout(() => {
            const alvo = document.querySelector(a === 'regenerar' ? '[data-motor-gerar]' : '.lsp-assets');
            if (!alvo) return toast(a === 'regenerar' ? 'Motor de IA indisponível aqui: gere a versão nova pelo Studio' : 'Abra o Premium deste cliente para enviar materiais');
            alvo.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (a === 'regenerar') alvo.click(); else alvo.open = true;
          }, 400);
        }, 0);
      }
      if (a === 'curto') return trocarLink(l, b);
      if (a === 'testar') { b.disabled = true; b.textContent = 'Testando…'; const t = await testar(l); toast(t.passou ? 'Tudo certo: site validado' : `Falhou: ${t.itens.filter((x) => !x.passou).map((x) => x.nome).join(', ')}`); return render(); }
    });
    v.addEventListener('input', (e) => { if (e.target.id === 'lspQ') { P.q = e.target.value.trim().toLowerCase(); clearTimeout(bind.t); bind.t = setTimeout(() => { render(); const q = $('#lspQ'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 250); } });
    $('#lspFechar').onclick = () => $('#lspModal').close();
  }
  function aoEntrar() { bind(); render(); }

  window.Premium = { render: aoEntrar, criar, assetsHTML, montar, fixarLink, testar, slugDe };
})();
