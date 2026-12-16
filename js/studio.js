'use strict';
/* LeadSite V2 — Website Studio (aba "Gerar site").
   Fluxo: mercado → cliente → template → personalização → GERAR SITE (versão) → aprovar → publicar (link no CRM).
   Nada é gerado sozinho: abrir ou importar um cliente só monta um rascunho na memória; versões e links saem só nos botões.
   Tudo do site fica no próprio lead (l.studio) e vai junto na sincronização entre aparelhos.
   O motor de páginas é o mesmo da prévia (LSite.page): o template escolhe direção visual, abertura, fonte e cor; o conteúdo é sempre o real do cliente.
   Usa do app.js: S, LV, $, $$, esc, toast, copy, saveCRM, addToCRM, prepareLead, efetivar, openDrawer, leadDoForm. */
(function () {
  /* bandeiras desenhadas (o Windows não mostra emoji de bandeira) */
  const FL = {
    br: '<svg class="flg" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#1f9a4a"/><path d="M15 2.5 27 10 15 17.5 3 10z" fill="#f5c400"/><circle cx="15" cy="10" r="4.2" fill="#24398f"/></svg>',
    en: '<svg class="flg" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><path d="M0 0h30v1.54H0zm0 3.08h30v1.54H0zm0 3.08h30v1.54H0zm0 3.08h30v1.54H0zm0 3.08h30v1.54H0zm0 3.08h30v1.54H0zm0 3.08h30V20H0z" fill="#c02434"/><rect width="13" height="10.8" fill="#2a3a7a"/></svg>',
    es: '<svg class="flg" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#c60b1e"/><rect y="5" width="30" height="10" fill="#ffc400"/></svg>',
  };
  const MK = {
    br: { id: 'br', fl: FL.br, nome: 'Brasil', idioma: 'Português (Brasil)', lang: 'pt-BR', moeda: 'BRL', tel: '(45) 99999-9999', estilo: 'Próximo e direto, com WhatsApp no centro' },
    en: { id: 'en', fl: FL.en, nome: 'United States', idioma: 'English (US)', lang: 'en', moeda: 'USD', tel: '+1 (512) 555-0123', estilo: 'Clear and confident, call/text first' },
    es: { id: 'es', fl: FL.es, nome: 'Español', idioma: 'Español', lang: 'es', moeda: 'EUR', tel: '+34 912 34 56 78', estilo: 'Profesional y cercano' },
  };
  /* direções artísticas → motor de páginas (direção visual + tipo de abertura) */
  const DIR = {
    luxury: { nome: 'Luxury Minimal', dir: 'luxo', hl2: 'editorial', desc: 'Sofisticado, editorial e minimalista' },
    corporate: { nome: 'Modern Corporate', dir: 'clean', hl2: 'full', desc: 'Corporativo e profissional' },
    cinematic: { nome: 'Cinematic', dir: 'urbano', hl2: 'full', desc: 'Foto grande, movimento e impacto' },
    swiss: { nome: 'Swiss Editorial', dir: 'suico', hl2: 'editorial', desc: 'Tipografia forte e composição arquitetônica' },
    contemporary: { nome: 'Contemporary', dir: 'editorial', hl2: 'center', desc: 'Moderno, limpo e comercial' },
    dark: { nome: 'Premium Dark', dir: 'noturno', hl2: 'full', desc: 'Fundo escuro, contraste e brilho contido' },
    organic: { nome: 'Organic Modern', dir: 'acolhedor', hl2: 'center', desc: 'Natural, acolhedor e elegante' },
  };
  const CATS = {
    motion: '★ Pro Motion',
    beauty: 'Barbershop & Beauty', health: 'Healthcare & Dentistry', food: 'Restaurants & Gastronomy', auto: 'Automotive & Detailing', realestate: 'Real Estate', arch: 'Architecture & Interiors',
    pro: 'Professional Services', fitness: 'Fitness & Wellness', hotel: 'Hotels & Travel', fashion: 'Fashion & Luxury', tech: 'Technology & SaaS', home: 'Home Services',
  };
  /* templates: ponto de partida (direção + fonte + cor + nicho de exemplo). Fonte = índice de LS_FONTS. */
  const TPL = [
    /* Pro Motion (padrão MotionSites): layout próprio de cinema por segmento (js/site-pro.js); o conteúdo continua sendo o do cliente */
    ['pro-sorriso', 'Sorriso Pro', 'motion', 'luxury', 0, '#7fe3d0', 'odonto', 'Clínica odontológica', 'pro', 'dental'],
    ['pro-brasa', 'Brasa Pro', 'motion', 'dark', 0, '#ff4d1f', 'hamburgueria', 'Hamburgueria', 'pro', 'burger'],
    ['pro-motor', 'Motor Pro', 'motion', 'cinematic', 0, '#e8463a', 'oficina', 'Oficina mecânica', 'pro', 'auto'],
    ['pro-gloss', 'Gloss Pro', 'motion', 'dark', 0, '#3fd4ff', 'oficina', 'Estética automotiva', 'pro', 'detail'],
    ['pro-navalha', 'Navalha Pro', 'motion', 'cinematic', 0, '#d6a656', 'barbearia', 'Barbearia', 'pro', 'barber'],
    ['pro-pulse', 'Pulse Pro', 'motion', 'dark', 0, '#d4ff3a', 'academia', 'Academia', 'pro', 'fitness'],
    ['noir-barber', 'Noir Barber', 'beauty', 'cinematic', 1, '#c9a44c', 'barbearia', 'Barbearia', 'ms-janela'],
    ['maison-belle', 'Maison Belle', 'beauty', 'luxury', 10, '#d3a99a', 'salao', 'Salão de beleza', 'ms-arco'],
    ['soft-studio', 'Soft Studio', 'beauty', 'organic', 4, '#c0587a', 'unhas', 'Studio de unhas', 'ms-palavra'],
    ['clinic-pure', 'Clinic Pure', 'health', 'corporate', 3, '#4f9ec9', 'odonto', 'Clínica odontológica', 'ms-landing'],
    ['derma-atelier', 'Derma Atelier', 'health', 'luxury', 9, '#b7c0c9', 'estetica', 'Clínica de estética', 'ms-poster'],
    ['vital-care', 'Vital Care', 'health', 'contemporary', 2, '#6fae9a', 'clinica', 'Clínica médica', 'ms-landing'],
    ['brasa', 'Brasa', 'food', 'dark', 13, '#e0703a', 'hamburgueria', 'Hamburgueria', 'ms-poster'],
    ['trattoria', 'Trattoria', 'food', 'organic', 4, '#b5532e', 'restaurante', 'Restaurante', 'ms-arco'],
    ['bistro', 'Bistrô', 'food', 'contemporary', 6, '#c9a45a', 'restaurante', 'Bistrô', 'ms-palavra'],
    ['torque', 'Torque', 'auto', 'cinematic', 0, '#e23b2e', 'oficina', 'Oficina mecânica', 'ms-janela'],
    ['detail-lab', 'Detail Lab', 'auto', 'dark', 13, '#38b6ff', 'oficina', 'Estética automotiva', 'ms-palavra'],
    ['skyline', 'Skyline', 'realestate', 'corporate', 5, '#c9a45a', 'imobiliaria', 'Imobiliária', 'ms-landing'],
    ['residence', 'Residence', 'realestate', 'luxury', 9, '#bfa27a', 'imobiliaria', 'Imóveis de alto padrão', 'ms-janela'],
    ['grid', 'Grid', 'arch', 'swiss', 12, '#c8b89a', 'obras', 'Arquitetura', 'ms-poster'],
    ['materia', 'Matéria', 'arch', 'organic', 4, '#9c7a54', 'obras', 'Interiores', 'ms-arco'],
    ['counsel', 'Counsel', 'pro', 'swiss', 12, '#a9b8d0', 'escritorio', 'Advocacia', 'ms-poster'],
    ['ledger', 'Ledger', 'pro', 'corporate', 3, '#5b8def', 'escritorio', 'Contabilidade', 'ms-landing'],
    ['pulse', 'Pulse', 'fitness', 'dark', 13, '#c6ff3d', 'academia', 'Academia', 'ms-palavra'],
    ['flow', 'Flow', 'fitness', 'organic', 4, '#8fbf9f', 'academia', 'Studio de pilates', 'ms-arco'],
    ['coastline', 'Coastline', 'hotel', 'cinematic', 9, '#d9b48f', 'generico', 'Pousada', 'ms-janela'],
    ['retreat', 'Retreat', 'hotel', 'organic', 6, '#a3b18a', 'generico', 'Hotel boutique', 'ms-arco'],
    ['vitrine', 'Vitrine', 'fashion', 'luxury', 10, '#d6c2a1', 'loja', 'Boutique', 'ms-arco'],
    ['runway', 'Runway', 'fashion', 'swiss', 8, '#e8e2d6', 'loja', 'Loja de moda', 'ms-palavra'],
    ['launch', 'Launch', 'tech', 'contemporary', 7, '#7c8cff', 'generico', 'Empresa de tecnologia', 'ms-landing'],
    ['signal', 'Signal', 'tech', 'dark', 5, '#5ef0c8', 'generico', 'Software', 'ms-poster'],
    ['solid', 'Solid', 'home', 'corporate', 0, '#f2a03d', 'obras', 'Reformas', 'ms-landing'],
    ['atelier-noir', 'Atelier Noir', 'beauty', 'dark', 9, '#d8b98a', 'estetica', 'Estúdio de beleza', 'ms-poster'],
    ['cabin', 'Cabin', 'realestate', 'cinematic', 5, '#c9a45a', 'imobiliaria', 'Casas de campo', 'ms-janela'],
    ['aero', 'Aero', 'fashion', 'contemporary', 0, '#ff6a3d', 'loja', 'Loja de tênis', 'ms-palavra'],
    ['casa-viva', 'Casa Viva', 'home', 'organic', 4, '#7fa35b', 'obras', 'Serviços para casa', 'ms-janela'],
  ].map(([id, nome, cat, d, f, ac, k, ex, h, p]) => ({ id, nome, cat, d, f, ac, k, ex, h, p }));
  /* aberturas premium (modeladas no MotionSites); as clássicas continuam valendo */
  const ABERTURA = { pro: 'Pro Motion: abertura animada, parallax, faixa corrida, cards 3D', 'ms-poster': 'Pôster editorial', 'ms-palavra': 'Palavra gigante', 'ms-janela': 'Moldura com vidro', 'ms-arco': 'Arco central', 'ms-landing': 'Landing limpa', full: 'Foto inteira (clássica)', center: 'Centralizada (clássica)', editorial: 'Nome em destaque (clássica)' };
  /* segmento do negócio de exemplo no idioma do mercado */
  const EX_LG = {
    en: { 'Barbearia': 'Barbershop', 'Salão de beleza': 'Hair salon', 'Studio de unhas': 'Nail studio', 'Clínica odontológica': 'Dental clinic', 'Clínica de estética': 'Aesthetic clinic', 'Clínica médica': 'Medical clinic', 'Hamburgueria': 'Burger bar', 'Restaurante': 'Restaurant', 'Bistrô': 'Bistro', 'Oficina mecânica': 'Auto repair', 'Estética automotiva': 'Auto detailing', 'Imobiliária': 'Real estate agency', 'Imóveis de alto padrão': 'Luxury real estate', 'Arquitetura': 'Architecture studio', 'Interiores': 'Interior design', 'Advocacia': 'Law firm', 'Contabilidade': 'Accounting firm', 'Academia': 'Gym', 'Studio de pilates': 'Pilates studio', 'Pousada': 'Inn', 'Hotel boutique': 'Boutique hotel', 'Boutique': 'Boutique', 'Loja de moda': 'Fashion store', 'Empresa de tecnologia': 'Tech company', 'Software': 'Software', 'Reformas': 'Remodeling', 'Serviços para casa': 'Home services' },
    es: { 'Barbearia': 'Barbería', 'Salão de beleza': 'Peluquería', 'Studio de unhas': 'Estudio de uñas', 'Clínica odontológica': 'Clínica dental', 'Clínica de estética': 'Clínica estética', 'Clínica médica': 'Clínica médica', 'Hamburgueria': 'Hamburguesería', 'Restaurante': 'Restaurante', 'Bistrô': 'Bistró', 'Oficina mecânica': 'Taller mecánico', 'Estética automotiva': 'Detallado de autos', 'Imobiliária': 'Inmobiliaria', 'Imóveis de alto padrão': 'Inmuebles de lujo', 'Arquitetura': 'Estudio de arquitectura', 'Interiores': 'Interiorismo', 'Advocacia': 'Despacho de abogados', 'Contabilidade': 'Asesoría contable', 'Academia': 'Gimnasio', 'Studio de pilates': 'Estudio de pilates', 'Pousada': 'Posada', 'Hotel boutique': 'Hotel boutique', 'Boutique': 'Boutique', 'Loja de moda': 'Tienda de moda', 'Empresa de tecnologia': 'Empresa de tecnología', 'Software': 'Software', 'Reformas': 'Reformas', 'Serviços para casa': 'Servicios para el hogar' },
  };
  const tplDe = (id) => TPL.find((t) => t.id === id);
  const ESTADO = { nao: 'Não iniciado', dev: 'Em desenvolvimento', aprovacao: 'Aguardando aprovação', publicado: 'Publicado' };

  const WS = { mk: localStorage.getItem('lv2_ws_mk') || 'br', aba: 'overview', cat: '', w: { br: null, en: null, es: null }, dev: 'd', pendTpl: null, bound: false, verVer: null };
  if (!MK[WS.mk]) WS.mk = 'br';
  const W = () => WS.w[WS.mk];
  const clone = (x) => JSON.parse(JSON.stringify(x ?? null));
  const agora = () => new Date().toISOString();
  const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
  const mercadoDe = (l) => Cambio.mercadoDe(l);
  const estadoDe = (l) => l.studio?.estado || 'nao';
  const leads = () => Object.values(S.crm).filter((l) => l && l.nome);
  const nichoDe = (l) => { const c = l.categoria || ''; for (const [k, N] of Object.entries(LS_NICHES)) if (k !== 'generico' && N.re.test(c)) return k; return 'generico'; };
  const NICHO_NOME = { barbearia: 'Barbearia', unhas: 'Unhas', salao: 'Salão', estetica: 'Estética', hamburgueria: 'Hamburgueria', pizzaria: 'Pizzaria', cafe: 'Café e doces', restaurante: 'Restaurante', academia: 'Academia', pet: 'Pet', odonto: 'Odontologia', clinica: 'Clínica', oficina: 'Automotivo', escritorio: 'Serviços profissionais', imobiliaria: 'Imobiliária', obras: 'Obras e casa', tatuagem: 'Tatuagem', loja: 'Loja', generico: 'Outros' };

  /* telefone no formato do mercado; para o site fora do Brasil vale o número completo com o código do país */
  function telFmt(l, mk) {
    const dg = String(mk === 'br' ? l.telefone || '' : l.wa || l.telefone || '').replace(/\D/g, '');
    if (!dg) return '';
    if (mk === 'br') { const x = dg.replace(/^55(?=\d{10,11}$)/, ''); return x.length === 11 ? `(${x.slice(0, 2)}) ${x.slice(2, 7)}-${x.slice(7)}` : x.length === 10 ? `(${x.slice(0, 2)}) ${x.slice(2, 6)}-${x.slice(6)}` : l.telefone; }
    if (mk === 'en' && dg.length === 11 && dg[0] === '1') return `+1 (${dg.slice(1, 4)}) ${dg.slice(4, 7)}-${dg.slice(7)}`;
    return l.wa ? '+' + dg.replace(/(\d{2,3})(?=(\d{3})+$)/g, '$1 ') : l.telefone;
  }
  function precoTxt(l, w) {
    const mk = mercadoDe(l);
    if (mk === 'br') { const p = Cambio.PLANOS[w?.produto || Cambio.planoDe(l)]; return Cambio.fmt(p.brl, 'BRL') + ' · ' + p.nome; }
    if (mk === 'es' && (w?.regiao || l.studio?.regiao || 'es') === 'es') return Cambio.fmt(Cambio.PRECO.es.EUR, 'EUR') + ' · Premium';
    const v = Cambio.precoPadrao(l), code = Cambio.moedaDe(l);
    return v == null ? 'Premium (aguardando cotação de ' + code + ')' : Cambio.fmt(v, code) + ' · Premium';
  }

  /* ---------- rascunho (memória) ---------- */
  function abrir(id, irPara = 'studio', opt = {}) {
    const l = S.crm[id]; if (!l) return toast('Cliente não está no CRM');
    const mk = mercadoDe(l);
    if (mk !== WS.mk) { WS.mk = mk; localStorage.setItem('lv2_ws_mk', mk); window.Projetos?.definir(mk); }
    const st = l.studio || {}, r = st.rascunho;
    const sx = clone(r?.sx || l.sx || {});
    if (mk !== 'br') { sx.li = mk; if (!sx.tw && l.wa) sx.tw = String(l.wa).replace(/\D/g, ''); } else { delete sx.li; }
    WS.w[mk] = {
      id, sx, tpl: r?.tpl || st.tpl || null, regiao: r?.regiao || st.regiao || (mk === 'es' && Cambio.moedaDe(l) !== 'EUR' ? 'latam' : 'es'),
      produto: r?.produto || l.produto || (mk === 'en' ? 'premium' : Cambio.planoDe(l)),
      campos: clone(r?.campos || { telefone: l.telefone || '', endereco: l.endereco || '', cidade: l.cidade || '' }), sujo: false,
    };
    if (opt.premium && WS.w[mk].produto === 'standard') { if (podeMod(l, 'premium')) WS.w[mk].produto = 'premium'; else toast(Disp.pode(l, 'premium').msg); } // botão "Site Premium" do lead
    if (mk === 'br' && WS.w[mk].produto === 'premium' && !podeMod(l, 'premium')) WS.w[mk].produto = 'standard'; // Premium Brasil fechado: projeto novo vai no Standard
    if (WS.pendTpl) { aplicarTpl(WS.pendTpl, true); WS.pendTpl = null; }
    WS.verVer = null;
    ir(irPara);
  }
  /* aplica o template no rascunho: direção, abertura, fonte e cor (a cor da marca do cliente tem prioridade) */
  function aplicarTpl(id, silencioso) {
    const w = W(), T = tplDe(id); if (!w || !T) return;
    const l = S.crm[w.id], D = DIR[T.d];
    if (w.produto === 'standard') { w.produto = 'premium'; toast('Template é do Premium: o rascunho passou para Premium'); }
    w.tpl = id; w.sx.dir = D.dir; w.sx.hl2 = T.h || D.hl2; w.sx.f = T.f;
    w.sx.ac = l.sx?.ac || T.ac; delete w.sx.p; w.sujo = true;
    if (T.p) w.sx.pro = T.p; else delete w.sx.pro;
    if (!silencioso) toast(`Template ${T.nome} aplicado em ${l.nome} (ainda é só rascunho)`);
  }
  /* lead temporário com o rascunho, para desenhar a prévia sem tocar no CRM */
  function leadRascunho(w) {
    const l = S.crm[w.id]; const t = { ...l, ...w.campos, sx: w.sx };
    if (mercadoDe(l) === 'br') t.produto = w.produto;
    return t;
  }
  const dadosRascunho = (w) => LV.siteData(S.cfg, leadRascunho(w));
  const dadosVersao = (l, v) => LV.siteData(S.cfg, { ...l, ...(v.campos || {}), sx: v.sx, produto: v.produto || l.produto });

  function registrar(l, txt) { l.studio.log = [{ em: agora(), t: txt }, ...(l.studio.log || [])].slice(0, 30); }
  function salvarRascunho(msg = true) {
    const w = W(); if (!w) return; const l = S.crm[w.id];
    l.studio = l.studio || {};
    l.studio.rascunho = { sx: clone(w.sx), tpl: w.tpl, regiao: w.regiao, produto: w.produto, campos: clone(w.campos), em: agora() };
    l.studio.tpl = w.tpl; l.studio.regiao = w.regiao;
    if (!l.studio.estado || l.studio.estado === 'nao') l.studio.estado = 'dev';
    registrar(l, 'Rascunho salvo'); w.sujo = false; saveCRM();
    if (msg) toast('Rascunho salvo. Nada foi publicado.');
  }
  /* disponibilidade (js/disponibilidade.js): modalidade ativa no mercado, ou projeto que já existia nela */
  const podeMod = (l, mod) => (mod !== 'premium' || !window.BibPainel || BibPainel.podePersonalizar(l)) && (!window.Disp || Disp.ativo(mercadoDe(l), mod) || Disp.jaTem(l, mod));
  function gerar() {
    const w = W(); if (!w) return;
    if (!podeMod(S.crm[w.id], w.produto)) return toast(Disp.pode(S.crm[w.id], w.produto).msg);
    if (!w.tpl && w.produto !== 'standard') { toast('Escolha um template antes de gerar'); return ir('templates'); }
    const l = S.crm[w.id];
    salvarRascunho(false);
    const v = { v: (l.studio.versoes?.[0]?.v || 0) + 1, em: agora(), tpl: w.tpl, sx: clone(w.sx), campos: clone(w.campos), produto: w.produto, regiao: w.regiao };
    l.studio.versoes = [v, ...(l.studio.versoes || [])].slice(0, 15);
    l.studio.estado = 'aprovacao';
    registrar(l, `Versão ${v.v} gerada (${w.produto === 'standard' ? 'Standard' : tplDe(w.tpl)?.nome || 'Premium'})`); saveCRM();
    WS.verVer = v.v; toast(`Versão ${v.v} gerada. Revise e aprove para publicar.`);
    renderStudio();
  }
  async function publicar(num) {
    const w = W(); const l = S.crm[w?.id]; if (!l) return;
    const v = (l.studio?.versoes || []).find((x) => x.v === num); if (!v) return;
    if (!podeMod(l, v.produto || w.produto)) return toast(Disp.pode(l, v.produto || w.produto).msg);
    const bloq = LSite.validar(dadosVersao(l, v)).filter((x) => x.nivel === 'bloqueia');
    if (bloq.length) return toast('Antes de publicar: ' + bloq[0].msg);
    const pub = l.studio.publicado;
    if (pub && !confirm(`${l.nome} já tem um site publicado (versão ${pub.v}, ${quando(pub.em)}).\n\nSubstituir pela versão ${v.v}? O link do cliente passa a mostrar a versão nova.`)) return;
    if (!pub && !confirm(`Aprovar e publicar a versão ${v.v} de ${l.nome}?\n\nO link da prévia fica salvo no CRM, vinculado a este cliente.`)) return;
    const b = $('#wsPub'); if (b) { b.disabled = true; b.textContent = 'Publicando…'; }
    const antes = { sx: l.sx, produto: l.produto };
    try {
      Object.assign(l, v.campos || {}); l.sx = clone(v.sx);
      if (mercadoDe(l) === 'br' && v.produto) { l.produto = v.produto; if (l.stage !== 'convertido') l.valor = Cambio.PLANOS[v.produto].brl; }
      delete l.short; delete l.shortKey; // link novo para o conteúdo novo
      let link = await prepareLead(l);
      /* Lead Site Premium: link original (completo) + link curto fixo com o nome da empresa, hospedado pelo robô do PC */
      const original = await LV.packedLink(S.cfg, l), antigo = l.studio.publicado || {};
      const novo = { v: v.v, link, original, em: agora(), slug: antigo.slug, curto: antigo.curto };
      if (window.Premium) {
        try { const r = await Premium.fixarLink(l, original, antigo.slug); Object.assign(novo, { slug: r.slug, curto: r.curto, link: r.curto }); link = r.curto; }
        catch (e) { toast('Publicado com link do is.gd. Link curto fixo: ' + e.message); }
      }
      v.aprovada = agora();
      l.studio.publicado = novo; l.studio.estado = 'publicado';
      registrar(l, `Versão ${v.v} aprovada e publicada`); saveCRM();
      toast('Publicado e vinculado ao cliente no CRM');
    } catch (e) {
      l.sx = antes.sx; l.produto = antes.produto; saveCRM();
      toast('Não publiquei: ' + e.message);
    }
    renderStudio();
  }

  /* ---------- navegação ---------- */
  function ir(aba) {
    WS.aba = aba;
    $$('#wsNav button').forEach((b) => b.classList.toggle('on', b.dataset.ws === aba));
    $$('#ws .ws-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === aba));
    render();
  }
  function render() {
    if (!$('#ws')) return;
    $$('#wsMk button').forEach((b) => { b.setAttribute('aria-selected', b.dataset.mk === WS.mk); const fl = b.querySelector('.fl'); if (fl && !fl.querySelector('svg')) fl.innerHTML = FL[b.dataset.mk]; });
    renderCtx();
    ({ overview: renderOverview, mercados: renderMercados, clientes: renderClientes, templates: renderTemplates, studio: renderStudio, sites: renderSites })[WS.aba]?.();
  }
  function renderCtx() {
    const M = MK[WS.mk], w = W(), l = w && S.crm[w.id], T = w?.tpl && tplDe(w.tpl);
    $('#wsCtx').innerHTML = `<span>Mercado <b>${M.fl} ${esc(M.nome)}</b></span><span>Idioma do site <b>${esc(M.idioma)}</b></span><span>Moeda <b>${WS.mk === 'es' && w?.regiao === 'latam' && l ? esc(Cambio.moedaDe(l)) : M.moeda}</b></span>` +
      (l ? `<span>Cliente <b>${esc(l.nome)}</b></span><span>Template <b>${T ? esc(T.nome) : '—'}</b></span><span class="ws-st ${estadoDe(l)}">${ESTADO[estadoDe(l)]}</span>${w.sujo ? '<span style="color:var(--warm)">alterações não salvas</span>' : ''}` : '<span>Nenhum cliente aberto</span>');
  }

  /* ---------- overview ---------- */
  function renderOverview() {
    const todos = leads(), com = todos.filter((l) => l.studio?.versoes?.length || l.studio?.estado);
    const c = (e) => todos.filter((l) => estadoDe(l) === e).length;
    const criados = todos.filter((l) => l.studio?.versoes?.length).length;
    const porMk = Object.keys(MK).map((m) => [MK[m].nome, com.filter((l) => mercadoDe(l) === m).length]);
    const seg = {}; com.forEach((l) => { const k = NICHO_NOME[nichoDe(l)]; seg[k] = (seg[k] || 0) + 1; });
    const segs = Object.entries(seg).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const bars = (arr) => { const mx = Math.max(1, ...arr.map((x) => x[1])); return arr.length ? `<div class="ws-bars">${arr.map(([k, n]) => `<div><span>${esc(k)}</span><i><u style="width:${(n / mx) * 100}%"></u></i><em>${n}</em></div>`).join('')}</div>` : '<p class="muted">Nenhum site ainda.</p>'; };
    const log = com.flatMap((l) => (l.studio.log || []).map((x) => ({ ...x, n: l.nome }))).sort((a, b) => (b.em > a.em ? 1 : -1)).slice(0, 10);
    const PROJ = { br: ['Nexo Brasil', 'Sites em português · Standard R$ 500 ou Premium R$ 1.127'], en: ['Nexo English', 'Sites em inglês americano · só Premium'], es: ['Nexo Español', 'Sites em espanhol · só Premium'] };
    const projetos = Object.values(MK).map((M, i) => {
      const ls = todos.filter((l) => mercadoDe(l) === M.id), sites = ls.filter((l) => l.studio?.versoes?.length).length, pubs = ls.filter((l) => estadoDe(l) === 'publicado').length, apr = ls.filter((l) => estadoDe(l) === 'aprovacao').length;
      const st = pubs ? ['Com sites no ar', 'ok'] : sites ? ['Em produção', 'dev'] : ['Sem sites ainda', 'nao'];
      return `<button type="button" class="ws-proj ${M.id === WS.mk ? 'on' : ''}" data-mkgo="${M.id}" style="--i:${i}"><span class="ws-proj-top"><span class="ws-proj-fl">${M.fl}</span><span class="ws-st ${st[1] === 'ok' ? 'publicado' : st[1]}">${st[0]}</span></span>
        <b>${PROJ[M.id][0]}</b><small>${PROJ[M.id][1]}</small>
        <dl><div><dt>Clientes</dt><dd>${ls.length}</dd></div><div><dt>Sites</dt><dd>${sites}</dd></div><div><dt>Publicados</dt><dd>${pubs}</dd></div></dl>
        <span class="ws-proj-ft"><span>${apr ? apr + ' aguardando aprovação' : M.id === WS.mk ? 'Projeto aberto' : '&nbsp;'}</span><span>Acessar →</span></span></button>`;
    }).join('');
    $('#wsOverview').innerHTML = `<div class="ws-eyb">Meus projetos</div><h2 class="ws-h2">3 projetos, ${criados} ${criados === 1 ? 'site criado' : 'sites criados'}</h2><div class="ws-projs">${projetos}</div><div class="ws-eyb" style="margin-top:28px">Todos os projetos</div><div class="ws-kpis">${[['Sites criados', criados], ['Em desenvolvimento', c('dev')], ['Aguardando aprovação', c('aprovacao')], ['Publicados', c('publicado')]].map(([k, v]) => `<div class="ws-kpi"><b>${v}</b><span>${k}</span></div>`).join('')}</div>
      <div class="ws-cols"><div class="ws-box"><h3>Sites por mercado</h3>${bars(porMk)}</div><div class="ws-box"><h3>Sites por segmento</h3>${bars(segs)}</div>
      <div class="ws-box"><h3>Atividade recente</h3>${log.length ? `<ul class="ws-log">${log.map((x) => `<li><span><b>${esc(x.n)}</b> · ${esc(x.t)}</span><time>${quando(x.em)}</time></li>`).join('')}</ul>` : '<p class="muted">Sem atividade. Comece em Clientes.</p>'}</div></div>
      <div class="ws-acts" style="margin-top:14px"><button class="btn primary" data-go="clientes">Escolher cliente</button><button class="btn" data-go="templates">Ver templates</button><button class="btn" data-go="sites">Meus sites</button></div>`;
  }
  /* ---------- mercados ---------- */
  function renderMercados() {
    $('#wsMercados').innerHTML = `<div class="ws-mks">${Object.values(MK).map((M) => {
      const ls = leads().filter((l) => mercadoDe(l) === M.id), sites = ls.filter((l) => l.studio?.versoes?.length).length;
      return `<div class="ws-mkc ${M.id === WS.mk ? 'on' : ''}"><h3><span aria-hidden="true">${M.fl}</span>${esc(M.nome)}</h3><dl><dt>Idioma do site</dt><dd>${esc(M.idioma)}</dd><dt>Moeda</dt><dd>${M.id === 'es' ? 'EUR (Espanha) ou moeda local (América Latina)' : M.moeda}</dd><dt>Telefone</dt><dd>${esc(M.tel)}</dd><dt>Produto</dt><dd>${M.id === 'br' ? 'Standard R$ 500 · Premium R$ 1.127' : 'Premium (US$ 420 · € 360)'}</dd><dt>Comunicação</dt><dd>${esc(M.estilo)}</dd><dt>Clientes</dt><dd>${ls.length} no CRM · ${sites} com site</dd></dl>
        <button class="btn ${M.id === WS.mk ? '' : 'primary'}" data-mkgo="${M.id}">${M.id === WS.mk ? 'Mercado atual' : 'Trabalhar neste mercado'}</button></div>`;
    }).join('')}</div>`;
  }
  /* ---------- clientes ---------- */
  function renderClientes() {
    const doMk = leads().filter((l) => mercadoDe(l) === WS.mk);
    const nichos = [...new Set(doMk.map(nichoDe))].sort();
    const paises = [...new Set(doMk.map((l) => l.pais || (WS.mk === 'br' ? 'Brasil' : '')).filter(Boolean))].sort();
    const sN = $('#wsNicho'), sP = $('#wsPais'), vN = sN.value, vP = sP.value;
    sN.innerHTML = '<option value="">Todos os nichos</option>' + nichos.map((k) => `<option value="${k}">${esc(NICHO_NOME[k])}</option>`).join(''); sN.value = nichos.includes(vN) ? vN : '';
    sP.innerHTML = '<option value="">Todos os países</option>' + paises.map((p) => `<option>${esc(p)}</option>`).join(''); sP.value = paises.includes(vP) ? vP : '';
    const q = $('#wsBusca').value.trim().toLowerCase(), est = $('#wsEstado').value;
    const lista = doMk.filter((l) => (!q || l.nome.toLowerCase().includes(q)) && (!sN.value || nichoDe(l) === sN.value) && (!sP.value || (l.pais || 'Brasil') === sP.value) && (!est || estadoDe(l) === est))
      .sort((a, b) => (b.studio?.rascunho?.em || '').localeCompare(a.studio?.rascunho?.em || '') || a.nome.localeCompare(b.nome)).slice(0, 120);
    const w = W();
    $('#wsClientes').innerHTML = lista.length ? lista.map((l) => {
      const x = l.sx || {}, e = estadoDe(l);
      const tags = [l.fotos?.length && `${l.fotos.length} fotos`, x.lg && 'logo', l.rating && `★ ${String(l.rating).replace('.', WS.mk === 'en' ? '.' : ',')} (${l.reviews || 0})`, (x.ig || /instagram/.test(l.site || '')) && 'Instagram', x.sv?.length && `${x.sv.length} serviços`, x.eq?.length && 'equipe', l.resumo && 'descrição'].filter(Boolean);
      return `<article class="ws-cli ${w?.id === l.id ? 'sel' : ''}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><h4>${esc(l.nome)}</h4><div class="m">${esc(l.categoria || '')} · ${esc(String(l.cidade || '').split(',')[0])}${l.pais ? ' · ' + esc(l.pais) : ''}</div></div><span class="ws-st ${e}">${ESTADO[e]}</span></div>
        <div class="ws-tags">${tags.map((t) => `<span>${esc(t)}</span>`).join('') || '<span>poucos dados: complete no Studio</span>'}</div>
        <div class="m">${esc(telFmt(l, WS.mk) || 'sem telefone')}</div>
        <div class="ws-acts"><button class="btn primary" data-abrir="${esc(l.id)}">Abrir no Studio</button><button class="btn" data-ficha="${esc(l.id)}">Ficha no CRM</button></div></article>`;
    }).join('') : `<div class="ws-vazio">Nenhum cliente de ${esc(MK[WS.mk].nome)} com esses filtros.${WS.mk === 'br' ? ' Use “Cadastrar cliente novo” ou traga leads pelo Buscar leads.' : ' Os leads deste mercado chegam pelo robô (aba ' + (WS.mk === 'en' ? 'Nexo English' : 'Nexo Español') + ').'}</div>`;
  }
  /* ---------- templates ---------- */
  function dadosTpl(T) {
    const w = W();
    if (w) { const d = dadosRascunho({ ...w, sx: { ...w.sx, dir: DIR[T.d].dir, hl2: T.h || DIR[T.d].hl2, f: T.f, ac: S.crm[w.id].sx?.ac || T.ac, pro: T.p || '' } }); delete d.p; if (!T.p) delete d.pro; return d; }
    const d = { n: /studio|lab|atelier/i.test(T.nome) ? T.nome : T.nome + (WS.mk === 'br' ? ' Studio' : ' Studio'), c: WS.mk === 'br' ? T.ex : EX_LG[WS.mk][T.ex] || T.ex, ci: WS.mk === 'en' ? 'Austin, TX' : WS.mk === 'es' ? 'Madrid' : 'São Paulo, SP', k: T.k, dir: DIR[T.d].dir, hl2: T.h || DIR[T.d].hl2, f: T.f, ac: T.ac };
    if (WS.mk !== 'br') d.li = WS.mk;
    if (T.p) d.pro = T.p;
    return d;
  }
  let thumbIO = null;
  function renderTemplates() {
    $('#wsCats').innerHTML = `<button class="ws-chip ${WS.cat ? '' : 'on'}" data-cat="">Todos</button>` + Object.entries(CATS).map(([k, v]) => `<button class="ws-chip ${WS.cat === k ? 'on' : ''}" data-cat="${k}">${esc(v)}</button>`).join('');
    const w = W(), lista = TPL.filter((T) => !WS.cat || T.cat === WS.cat);
    $('#wsTpls').innerHTML = (w ? `<div class="ws-aviso" style="grid-column:1/-1">As miniaturas usam os dados reais de <b>${esc(S.crm[w.id].nome)}</b>. Selecionar aplica o estilo só no rascunho.</div>` : `<div class="ws-aviso" style="grid-column:1/-1">Sem cliente aberto: as miniaturas usam um negócio de exemplo com fotos de banco. Abra um cliente para ver o template com os dados dele.</div>`) +
      lista.map((T) => `<article class="ws-tpl ${w?.tpl === T.id ? 'sel' : ''}"><div class="ws-thumb" data-th="${T.id}"></div><div class="b"><span class="m">${esc(CATS[T.cat])} · ${esc(DIR[T.d].nome)}</span><h4>${esc(T.nome)}</h4><p>${T.p ? `Layout próprio de cinema para ${esc(T.ex.toLowerCase())}: abertura animada, parallax, faixa corrida, cards 3D e chamada final grande. Usa a marca, fotos e serviços do cliente.` : `${esc(ABERTURA[T.h] || '')} · ${esc(DIR[T.d].desc)}. Fonte ${esc(LS_FONTS[T.f].d)}, cor de destaque própria; serve de base para ${esc(T.ex.toLowerCase())}.`}</p>
        <div class="row"><button class="btn" data-ver="${T.id}">Visualizar</button><button class="btn primary" data-sel="${T.id}">${w?.tpl === T.id ? 'Selecionado' : 'Selecionar'}</button></div></div></article>`).join('');
    thumbIO?.disconnect();
    thumbIO = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; thumbIO.unobserve(e.target);
      const box = e.target, T = tplDe(box.dataset.th), f = document.createElement('iframe');
      f.setAttribute('loading', 'lazy'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.title = 'Miniatura ' + T.nome;
      box.style.setProperty('--k', box.clientWidth / 1280);
      f.srcdoc = LSite.page(dadosTpl(T), { exported: true }); box.appendChild(f);
    }), { rootMargin: '200px' });
    $$('#wsTpls [data-th]').forEach((b) => thumbIO.observe(b));
  }
  function verTpl(id) {
    const T = tplDe(id), m = $('#wsModal'); WS.modalTpl = id;
    $('#wsMTit').textContent = `${T.nome} · ${DIR[T.d].nome}${W() ? ' · com os dados de ' + S.crm[W().id].nome : ' · exemplo'}`;
    $('#wsMFrame').srcdoc = LSite.page(dadosTpl(T), { exported: true });
    m.showModal();
  }

  /* ---------- studio (editor) ---------- */
  const linhas = (t) => String(t || '').split('\n').map((x) => x.split('|').map((y) => y.trim())).filter((x) => x[0]);
  function renderStudio() {
    const box = $('#wsStudio'), w = W();
    if (!w || !S.crm[w.id]) { box.innerHTML = `<div class="ws-vazio">Nenhum cliente de ${esc(MK[WS.mk].nome)} aberto no Studio.<div class="ws-acts" style="justify-content:center;margin-top:12px"><button class="btn primary" data-go="clientes">Escolher cliente</button></div></div>`; return; }
    const l = S.crm[w.id], x = w.sx, mk = mercadoDe(l), st = l.studio || {}, T = w.tpl && tplDe(w.tpl);
    const fotos = (l.fotos || []).filter(Boolean), usadas = x.ph || fotos, capa = x.hb || usadas[0];
    const rvs = (l.avaliacoes || []).filter((v) => v && v.t), rvSel = x.rv || rvs;
    const cores = [...new Set([l.sx?.ac, T?.ac, ...(LS_NICHES[nichoDe(l)]?.pal || []).map((p) => p.ac), '#d9d8d6', '#c9a45a', '#4f9ec9'].filter(Boolean))].slice(0, 9);
    const vers = st.versoes || [], pub = st.publicado;
    box.innerHTML = `<div class="ws-studio"><form class="ws-ed" id="wsEd" autocomplete="off">
      <div class="ws-sec"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><b style="font-size:17px">${esc(l.nome)}</b><div class="muted small">${esc(l.categoria || '')} · ${MK[mk].fl} ${esc(MK[mk].nome)} · ${esc(precoTxt(l, w))}</div></div><span class="ws-st ${estadoDe(l)}">${ESTADO[estadoDe(l)]}</span></div>
        <div class="ws-acts" style="margin-top:12px">${w.produto === 'standard' ? '' : `<button type="button" class="btn" data-go="templates">${T ? 'Template: ' + esc(T.nome) + ' · trocar' : 'Escolher template'}</button>`}<button type="button" class="btn" data-ficha="${esc(l.id)}">Ficha no CRM</button></div>
        ${mk === 'br' ? `<div class="ws-prod" role="radiogroup" aria-label="Produto">${[['standard', 'Standard', 'Visual Premium ou Pro pronto, com as fotos, os serviços e as cores do cliente'], ['premium', 'Premium', 'Estúdio completo: templates exclusivos, aberturas MotionSites e personalização']].map(([p, n, dsc]) => { const ok = podeMod(l, p); return `<button type="button" role="radio" aria-checked="${w.produto === p}" data-prod="${p}" ${ok ? '' : 'disabled title="' + esc(Disp.pode(l, p).msg) + '"'}><b>${n} <em>${ok ? Cambio.fmt(Cambio.PLANOS[p].brl, 'BRL') : esc(Disp.STATUS[Disp.status(mk, p)])}</em></b><span>${dsc}</span></button>`; }).join('')}</div>` : `<div class="ws-aviso" style="margin-top:12px">${esc(MK[mk].nome)}: só Premium, site inteiro em ${mk === 'en' ? 'inglês americano' : 'espanhol'}.</div>`}
        ${window.Disp && !podeMod(l, w.produto) ? `<div class="ws-aviso" style="margin-top:12px"><b>${esc(Disp.pode(l, w.produto).msg)}</b> Dá para revisar o rascunho, mas não gerar nem publicar.</div>` : ''}
        ${mk === 'es' ? `<label style="margin-top:12px">Mercado em espanhol<select name="regiao"><option value="es" ${w.regiao === 'es' ? 'selected' : ''}>Espanha · €</option><option value="latam" ${w.regiao === 'latam' ? 'selected' : ''}>América Latina · moeda local (${esc(Cambio.moedaDe(l))})</option></select></label>` : ''}</div>
      <details class="ws-sec ${w.produto === 'standard' ? 'ws-std' : ''}" open><summary>Identidade visual</summary>
        <label>Direção artística<select name="dirArt">${x.dir ? '' : '<option value="" selected>Automática (do segmento)</option>'}${Object.entries(DIR).map(([k, D]) => `<option value="${k}" ${x.dir === D.dir ? 'selected' : ''}>${esc(D.nome)} — ${esc(D.desc)}</option>`).join('')}</select></label>
        <div class="ws-grid2"><label>Abertura<select name="hl2">${Object.entries(ABERTURA).map(([v, t]) => `<option value="${v}" ${x.hl2 === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Tipografia<select name="f">${LS_FONTS.map((F, i) => `<option value="${i}" ${Number(x.f) === i ? 'selected' : ''}>${esc(F.d)} + ${esc(F.b)}</option>`).join('')}</select></label></div>
        <label>Cor de destaque</label><div class="ws-sw">${cores.map((c) => `<button type="button" data-cor="${c}" class="${String(x.ac).toLowerCase() === c.toLowerCase() ? 'on' : ''}" style="background:${c}" aria-label="Cor ${c}${c === l.sx?.ac ? ' (da marca)' : ''}"></button>`).join('')}<input type="color" name="ac" value="${/^#[0-9a-f]{6}$/i.test(x.ac || '') ? x.ac : '#c9a45a'}" aria-label="Outra cor" style="width:44px;padding:2px"></div>
        <label>Logo (endereço da imagem)<input name="lg" value="${esc(x.lg || '')}" placeholder="https://…"></label></details>
      ${w.produto === 'standard' || !window.Premium ? '' : Premium.assetsHTML(l)}
      ${w.produto === 'standard' || !window.Motor ? '' : Motor.studioHTML(l)}
      <details class="ws-sec" open><summary>Conteúdo principal</summary>
        <label>Nome exibido<input name="dn" value="${esc(x.dn || '')}" placeholder="${esc(l.nome)}"></label>
        <label>Título principal (frase real da empresa)<input name="hl" maxlength="80" value="${esc(x.hl || '')}" placeholder="Vazio = frase de cliente, nota do Google ou título do segmento"></label>
        <label>Subtítulo<input name="sub" maxlength="180" value="${esc(x.sub || '')}" placeholder="Vazio = endereço e horário reais"></label>
        <label>Sobre o negócio<textarea name="ab" rows="3" placeholder="Texto real do negócio">${esc(x.ab || l.resumo || '')}</textarea></label></details>
      <details class="ws-sec"><summary>Serviços, equipe e diferenciais</summary>
        <label>Serviços reais — Nome | descrição | preço | foto<textarea name="sv" rows="5">${esc((x.sv || []).map((s) => s.filter((y, i) => i < 3 || y).join(' | ')).join('\n'))}</textarea></label>
        <label>Equipe — Nome | cargo | especialidade | foto<textarea name="eq" rows="3">${esc((x.eq || []).map((e) => [e.n, e.c, e.e, e.f].join(' | ').replace(/( \| )+$/, '')).join('\n'))}</textarea></label>
        <label>Diferenciais reais — Título | texto<textarea name="pk" rows="3">${esc((x.pk || []).map((d) => d.join(' | ')).join('\n'))}</textarea></label>
        <p class="muted small" style="margin:0">Só o que o negócio confirmou. O que ficar vazio não aparece no site.</p></details>
      <details class="ws-sec"><summary>Imagens (${fotos.length})</summary>
        ${fotos.length ? `<p class="muted small" style="margin:0">Toque para tirar/colocar a foto no site. Duplo toque define a capa.</p><div class="ws-fotos">${fotos.map((u) => `<button type="button" data-foto="${esc(u)}" class="${usadas.includes(u) ? 'on' : ''} ${capa === u ? 'capa' : ''}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>` : '<p class="ws-aviso" style="margin:0">Sem fotos reais deste cliente: o site usa fotos de banco do segmento. Peça fotos ao cliente antes de publicar.</p>'}
        <label>Adicionar fotos reais (uma por linha)<textarea name="novasFotos" rows="2" placeholder="https://…jpg"></textarea></label></details>
      <details class="ws-sec"><summary>Depoimentos reais (${rvs.length})</summary>
        ${rvs.length ? `<div class="ws-rv">${rvs.map((v, i) => `<label><input type="checkbox" data-rv="${i}" ${rvSel.some((r) => r.t === v.t) ? 'checked' : ''}><span><b>${esc(v.a || 'Cliente')}</b> ${'★'.repeat(Math.round(v.r || 5))}<br>${esc(String(v.t).slice(0, 160))}</span></label>`).join('')}</div>` : '<p class="muted small" style="margin:0">Sem avaliações coletadas do Google. Não criamos depoimentos.</p>'}</details>
      <details class="ws-sec"><summary>Contato e rodapé</summary>
        <div class="ws-grid2"><label>Telefone${mk === 'br' ? ' / WhatsApp' : ''}<input name="telefone" value="${esc(w.campos.telefone || '')}"></label>
        ${mk !== 'br' ? `<label>WhatsApp com código do país<input name="tw" value="${esc(x.tw || '')}" placeholder="${mk === 'en' ? '15125550123' : '34612345678'}"></label>` : `<label>Instagram<input name="ig" value="${esc(x.ig ? '@' + x.ig : '')}" placeholder="@perfil"></label>`}</div>
        ${mk !== 'br' ? `<label>Instagram<input name="ig" value="${esc(x.ig ? '@' + x.ig : '')}" placeholder="@profile"></label>` : ''}
        <div class="ws-grid2"><label>Cidade<input name="cidade" value="${esc(w.campos.cidade || '')}"></label><label>Endereço<input name="endereco" value="${esc(w.campos.endereco || '')}"></label></div>
        <p class="muted small" style="margin:0">Rodapé: nome, segmento, cidade e ano. ${mk !== 'br' && !x.tw ? '<span style="color:var(--warm)">Sem o número com código do país o botão de WhatsApp não aparece.</span>' : ''}</p></details>
      <div class="ws-sec" id="wsCheck"></div>
      <div class="ws-acts"><button type="button" class="btn primary ws-go" id="wsGerar">${w.produto === 'standard' ? 'GERAR SITE STANDARD' : 'GERAR SITE PREMIUM'}</button><button type="button" class="btn" id="wsSalvar">Salvar rascunho</button><button type="button" class="btn" id="wsDesc">Descartar alterações</button></div>
      <div class="ws-sec"><b>Versões</b>${vers.length ? `<ul class="ws-vers" style="margin-top:10px">${vers.map((v) => `<li><span>v${v.v} · ${esc(v.produto === 'standard' ? 'Standard' : tplDe(v.tpl)?.nome || '')} · ${quando(v.em)}${pub?.v === v.v ? ' · <b style="color:var(--wa)">publicada</b>' : v.aprovada ? ' · aprovada' : ''}</span><span><button type="button" class="btn" data-vver="${v.v}">Ver</button> <button type="button" class="btn" data-vrest="${v.v}">Editar a partir dela</button></span></li>`).join('')}</ul>` : '<p class="muted small" style="margin:8px 0 0">Nenhuma versão ainda. Elas só existem depois de GERAR SITE.</p>'}
        ${pub ? `<div class="ws-ok" style="margin-top:12px"><b>Publicado: versão ${pub.v} (${quando(pub.em)})</b><input readonly value="${esc(pub.link)}" onclick="this.select()"><div class="ws-acts"><button type="button" class="btn" data-copia="${esc(pub.link)}">Copiar link</button><a class="btn" href="${esc(pub.link)}" target="_blank" rel="noopener">Abrir</a>${l.oficial ? `<a class="btn" href="${esc(l.oficial)}" target="_blank" rel="noopener">Site oficial</a>` : `<button type="button" class="btn ok" id="wsEfetivar" title="Cliente pagou: site oficial, sem a faixa de prévia">Efetivar (cliente pagou)</button>`}</div></div>` : ''}</div>
    </form>
    <div class="ws-prev"><div class="ws-ph"><span id="wsPLab"></span><div class="ws-dev"><button type="button" data-dev="d" class="${WS.dev === 'd' ? 'on' : ''}">Desktop</button><button type="button" data-dev="t" class="${WS.dev === 't' ? 'on' : ''}">Tablet</button><button type="button" data-dev="m" class="${WS.dev === 'm' ? 'on' : ''}">Celular</button></div></div>
      <div class="ws-stage ${WS.dev === 'd' ? '' : WS.dev}" id="wsStage"><iframe id="wsFrame" title="Pré-visualização do site"></iframe></div>
      <div class="ws-ph" id="wsVerBar" hidden></div></div></div>`;
    window.Premium?.montar(l);
    desenhar();
  }
  /* lê o formulário para o rascunho (sem salvar) */
  function lerForm() {
    const w = W(), f = $('#wsEd'); if (!w || !f) return;
    const v = (n) => f.elements[n]?.value ?? '', x = w.sx, l = S.crm[w.id];
    const setOu = (k, val) => { if (val && (!Array.isArray(val) || val.length)) x[k] = val; else delete x[k]; };
    if (f.elements.produto) w.produto = v('produto');
    if (f.elements.regiao) w.regiao = v('regiao');
    x.hl2 = v('hl2'); x.f = Number(v('f'));
    setOu('lg', v('lg').trim()); setOu('dn', v('dn').trim()); setOu('hl', v('hl').trim()); setOu('sub', v('sub').trim());
    const ab = v('ab').trim(); setOu('ab', ab && ab !== (l.resumo || '') ? ab : '');
    setOu('sv', linhas(v('sv')).slice(0, 10).map((a) => [a[0], a[1] || '', a[2] || '', /^https?:\/\//.test(a[3] || '') ? a[3] : '']));
    setOu('eq', linhas(v('eq')).slice(0, 8).map((a) => ({ n: a[0], c: a[1] || '', e: a[2] || '', f: /^https?:\/\/|^img\//.test(a[3] || '') ? a[3] : '' })));
    setOu('pk', linhas(v('pk')).slice(0, 4).map((a) => [a[0], a[1] || '']));
    const ig = v('ig').trim().replace(/^@|^https?:\/\/(www\.)?instagram\.com\//g, '').replace(/[/?#].*$/, ''); setOu('ig', ig);
    if (f.elements.tw) setOu('tw', v('tw').replace(/\D/g, ''));
    w.campos = { telefone: v('telefone').trim(), endereco: v('endereco').trim(), cidade: v('cidade').trim() };
    const novas = v('novasFotos').split(/\s+/).filter((u) => /^https?:\/\//.test(u));
    if (novas.length) { l.fotos = [...new Set([...(l.fotos || []), ...novas])]; if (x.ph) x.ph = [...x.ph, ...novas]; saveCRM(); f.elements.novasFotos.value = ''; renderStudio(); return; }
    w.sujo = true;
  }
  let prevT = null, stageRO = null;
  function desenhar() {
    const w = W(), fr = $('#wsFrame'), stg = $('#wsStage'); if (!w || !fr) return;
    const l = S.crm[w.id];
    let d, lab;
    const ver = WS.verVer && (l.studio?.versoes || []).find((v) => v.v === WS.verVer);
    if (ver) { d = dadosVersao(l, ver); lab = `Versão ${ver.v} gerada em ${quando(ver.em)}`; } else { d = dadosRascunho(w); lab = 'Rascunho — nada é criado até você clicar em GERAR SITE'; }
    $('#wsPLab').textContent = lab;
    const bar = $('#wsVerBar');
    if (ver) {
      const pub = l.studio.publicado;
      bar.hidden = false;
      bar.innerHTML = `<span>${pub?.v === ver.v ? 'Esta versão está publicada.' : 'Revise no desktop e no celular.'}</span><span class="ws-acts"><button type="button" class="btn" id="wsVoltar">Editar</button><button type="button" class="btn" id="wsRegen">Regenerar</button>${pub?.v === ver.v ? '' : `<button type="button" class="btn ok" id="wsPub" data-v="${ver.v}">Aprovar e publicar</button>`}</span>`;
    } else bar.hidden = true;
    fr.srcdoc = LSite.page(d, { exported: false });
    const fit = () => { if (WS.dev !== 'd') { fr.style.transform = ''; fr.style.width = ''; fr.style.height = ''; return; } const k = stg.clientWidth / 1280; fr.style.width = '1280px'; fr.style.height = stg.clientHeight / k + 'px'; fr.style.transform = `scale(${k})`; };
    fit(); stageRO?.disconnect(); if (window.ResizeObserver) { stageRO = new ResizeObserver(fit); stageRO.observe(stg); }
    const r = LSite.validar(d);
    $('#wsCheck').innerHTML = '<b>Checagem</b>' + (r.length ? r : [{ nivel: 'ok', msg: 'Tudo certo para publicar.' }]).map((c) => `<div class="gc ${c.nivel === 'bloqueia' ? 'b' : c.nivel === 'ok' ? 'ok' : 'a'}" style="margin-top:6px">${c.nivel === 'bloqueia' ? '×' : c.nivel === 'ok' ? '✓' : '!'} ${esc(c.msg)}</div>`).join('');
    renderCtx();
  }
  const desenharLogo = () => { clearTimeout(prevT); prevT = setTimeout(() => { WS.verVer = null; desenhar(); }, 350); };

  /* ---------- meus sites ---------- */
  function renderSites() {
    const ls = leads().filter((l) => l.studio && (l.studio.estado || l.studio.versoes?.length)).sort((a, b) => ((b.studio.log?.[0]?.em || '') > (a.studio.log?.[0]?.em || '') ? 1 : -1));
    const fil = WS.sitesMk ?? WS.mk;
    const lista = ls.filter((l) => !fil || mercadoDe(l) === fil);
    $('#wsSites').innerHTML = `<div class="ws-bar"><button class="ws-chip ${fil === '' ? 'on' : ''}" data-smk="">Todos os mercados</button>${Object.values(MK).map((M) => `<button class="ws-chip ${fil === M.id ? 'on' : ''}" data-smk="${M.id}">${M.fl} ${esc(M.nome)}</button>`).join('')}</div>` +
      (lista.length ? `<table class="ws-tab"><thead><tr><th>Cliente</th><th>Mercado</th><th>Produto</th><th>Situação</th><th>Versões</th><th>Link</th><th></th></tr></thead><tbody>${lista.map((l) => {
        const st = l.studio, pub = st.publicado;
        return `<tr><td><b>${esc(l.nome)}</b><div class="muted small">${esc(l.categoria || '')}</div></td><td>${MK[mercadoDe(l)].fl} ${esc(MK[mercadoDe(l)].nome)}</td><td>${mercadoDe(l) === 'br' && (st.rascunho?.produto || l.produto) === 'standard' ? 'Standard' : 'Premium · ' + esc(tplDe(st.tpl)?.nome || '—')}</td><td><span class="ws-st ${estadoDe(l)}">${ESTADO[estadoDe(l)]}</span></td><td>${st.versoes?.length || 0}</td>
          <td>${pub ? `<a href="${esc(pub.link)}" target="_blank" rel="noopener">abrir</a> · <a href="#" data-copia="${esc(pub.link)}">copiar</a>` : '—'}</td><td><button class="btn" data-abrir="${esc(l.id)}">Abrir no Studio</button></td></tr>`;
      }).join('')}</tbody></table>` : '<div class="ws-vazio">Nenhum site neste filtro. Rascunhos, versões e publicações aparecem aqui.</div>');
  }

  /* ---------- eventos ---------- */
  function bind() {
    if (WS.bound || !$('#ws')) return; WS.bound = true;
    $('#wsMk').addEventListener('click', (e) => { const b = e.target.closest('[data-mk]'); if (!b) return; WS.mk = b.dataset.mk; localStorage.setItem('lv2_ws_mk', WS.mk); WS.sitesMk = undefined; window.Projetos?.definir(WS.mk); render(); });
    $('#wsNav').addEventListener('click', (e) => { const b = e.target.closest('[data-ws]'); if (b) ir(b.dataset.ws); });
    ['#wsBusca', '#wsNicho', '#wsPais', '#wsEstado'].forEach((s) => $(s).addEventListener('input', renderClientes));
    $('#wsNovo').onclick = () => { const b = $('#wsNovoBox'); b.hidden = !b.hidden; if (!b.hidden) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    /* cadastro novo → CRM (sem gerar nada) → Studio */
    $('#gerarStudio').onclick = () => {
      const f = $('#gerarForm'); if (!f.reportValidity()) return;
      const l0 = leadDoForm();
      if (WS.mk !== 'br') { l0.mercado = WS.mk; l0.moeda = WS.mk === 'en' ? 'USD' : 'EUR'; }
      const lead = S.crm[l0.id] ? Object.assign(S.crm[l0.id], l0) : addToCRM(l0, 'base', true);
      saveCRM(); $('#wsNovoBox').hidden = true; toast(`${lead.nome} salvo no CRM. Nada foi gerado.`);
      abrir(lead.id);
    };
    $('#ws').addEventListener('click', (e) => {
      const t = e.target.closest('button,a'); if (!t) return;
      const ds = t.dataset;
      if (ds.go) return ir(ds.go);
      if (ds.mkgo) { WS.mk = ds.mkgo; localStorage.setItem('lv2_ws_mk', WS.mk); window.Projetos?.definir(WS.mk); return ir('clientes'); }
      if (ds.abrir) return abrir(ds.abrir);
      if (ds.ficha) { S.drawer.tab = 'site'; return openDrawer(ds.ficha); }
      if (ds.cat !== undefined && t.classList.contains('ws-chip') && t.closest('#wsCats')) { WS.cat = ds.cat; return renderTemplates(); }
      if (ds.smk !== undefined) { WS.sitesMk = ds.smk; return renderSites(); }
      if (ds.ver) return verTpl(ds.ver);
      if (ds.sel) { if (!W()) { WS.pendTpl = ds.sel; toast('Template guardado. Agora escolha o cliente.'); return ir('clientes'); } aplicarTpl(ds.sel); return ir('studio'); }
      if (ds.copia) { e.preventDefault(); return copy(ds.copia); }
      if (ds.cor) { const w = W(); w.sx.ac = ds.cor; w.sujo = true; $$('#wsEd [data-cor]').forEach((b) => b.classList.toggle('on', b === t)); return desenharLogo(); }
      if (ds.foto) {
        const w = W(), l = S.crm[w.id], todas = (l.fotos || []).filter(Boolean); let us = w.sx.ph ? [...w.sx.ph] : [...todas];
        if (e.detail === 2) { w.sx.hb = ds.foto; if (!us.includes(ds.foto)) us.unshift(ds.foto); } else us = us.includes(ds.foto) ? us.filter((u) => u !== ds.foto) : todas.filter((u) => us.includes(u) || u === ds.foto);
        if (w.sx.hb && !us.includes(w.sx.hb)) delete w.sx.hb;
        if (us.length === todas.length && us.every((u, i) => u === todas[i])) delete w.sx.ph; else w.sx.ph = us;
        w.sujo = true; const cp = w.sx.hb || (w.sx.ph || todas)[0];
        $$('#wsEd [data-foto]').forEach((b) => { b.classList.toggle('on', (w.sx.ph || todas).includes(b.dataset.foto)); b.classList.toggle('capa', b.dataset.foto === cp); });
        return desenharLogo();
      }
      if (ds.prod) { lerForm(); W().produto = ds.prod; W().sujo = true; WS.verVer = null; return renderStudio(); }
      if (ds.dev) { WS.dev = ds.dev; $$('#wsStudio [data-dev]').forEach((b) => b.classList.toggle('on', b.dataset.dev === WS.dev)); const sg = $('#wsStage'); if (sg) { sg.classList.toggle('m', WS.dev === 'm'); sg.classList.toggle('t', WS.dev === 't'); } return desenhar(); }
      if (ds.vver) { WS.verVer = Number(ds.vver); return desenhar(); }
      if (ds.vrest) { const w = W(), v = S.crm[w.id].studio.versoes.find((x) => x.v === Number(ds.vrest)); Object.assign(w, { sx: clone(v.sx), tpl: v.tpl, campos: clone(v.campos), produto: v.produto || w.produto, regiao: v.regiao || w.regiao, sujo: true }); WS.verVer = null; toast(`Editando a partir da versão ${v.v}`); return renderStudio(); }
      if (t.id === 'wsGerar') { lerForm(); return gerar(); }
      if (t.id === 'wsSalvar') { lerForm(); salvarRascunho(); return renderStudio(); }
      if (t.id === 'wsDesc') { if (W()?.sujo && !confirm('Descartar as alterações que não foram salvas?')) return; return abrir(W().id); }
      if (t.id === 'wsVoltar') { WS.verVer = null; return desenhar(); }
      if (t.id === 'wsRegen') { lerForm(); return gerar(); }
      if (t.id === 'wsPub') return publicar(Number(ds.v));
      if (t.id === 'wsEfetivar') { const l = S.crm[W().id]; if (!confirm(`Efetivar o site de ${l.nome}? Use quando o cliente pagar: o link sai sem a faixa de prévia.`)) return; return efetivar(l).then(() => renderStudio()); }
    });
    $('#ws').addEventListener('input', (e) => {
      if (!e.target.closest('#wsEd')) return;
      const w = W(); if (!w) return;
      if (e.target.name === 'dirArt') { const D = DIR[e.target.value]; if (!D) return; w.sx.dir = D.dir; if (!/^ms-/.test(w.sx.hl2 || '')) { w.sx.hl2 = D.hl2; $('#wsEd').elements.hl2.value = D.hl2; } w.sujo = true; return desenharLogo(); }
      if (e.target.name === 'ac') { w.sx.ac = e.target.value; w.sujo = true; return desenharLogo(); }
      if (e.target.dataset.rv !== undefined) { const l = S.crm[w.id], rvs = (l.avaliacoes || []).filter((v) => v && v.t); const sel = $$('#wsEd [data-rv]').filter((c) => c.checked).map((c) => rvs[+c.dataset.rv]); if (sel.length === rvs.length) delete w.sx.rv; else w.sx.rv = sel; w.sujo = true; return desenharLogo(); }
      if (e.target.name === 'novasFotos') return;
      lerForm(); desenharLogo();
    });
    $('#ws').addEventListener('change', (e) => { if (e.target.name === 'novasFotos') { lerForm(); } });
    $('#wsMFechar').onclick = () => $('#wsModal').close();
    $('#wsModal').addEventListener('click', (e) => {
      const b = e.target.closest('[data-dev]'); if (b) { $$('#wsModal [data-dev]').forEach((x) => x.classList.toggle('on', x === b)); const mf = $('#wsModal .ws-mframe'); mf.classList.toggle('m', b.dataset.dev === 'm'); mf.classList.toggle('t', b.dataset.dev === 't'); }
      if (e.target === $('#wsModal')) $('#wsModal').close();
    });
    $('#wsMSel').onclick = () => { $('#wsModal').close(); const id = WS.modalTpl; if (!W()) { WS.pendTpl = id; toast('Template guardado. Agora escolha o cliente.'); return ir('clientes'); } aplicarTpl(id); ir('studio'); };
    window.addEventListener('beforeunload', (e) => { if (Object.values(WS.w).some((w) => w?.sujo)) { e.preventDefault(); e.returnValue = ''; } });
    ir(WS.aba);
  }
  /* chamado pelo route() ao entrar na aba e quando a nuvem traz dados novos: não refaz o editor aberto (não perde o que está sendo digitado) */
  function aoEntrar() { bind(); if (WS.aba === 'studio' && $('#wsEd')) { renderCtx(); return; } render(); }
  /* o projeto do painel (js/projetos.js) escolhe o mercado do Studio */
  function mercado(m) { if (!MK[m] || m === WS.mk) return; WS.mk = m; localStorage.setItem('lv2_ws_mk', m); WS.sitesMk = undefined; if ($('#ws') && WS.bound) render(); }
  /* Nexo AI Engine: aplica no rascunho o que os agentes produziram (modelo Pro, textos, serviços, diferenciais). Só rascunho: o usuário revisa e gera. */
  function aplicarIA(id, sx) {
    const w = W(); if (!w || w.id !== id) return toast('Abra este cliente no Studio para aplicar');
    lerForm();
    const T = TPL.find((t) => t.p === sx.pro); if (T) aplicarTpl(T.id, true);
    for (const k of ['hl', 'sub', 'ab']) if (sx[k]) w.sx[k] = sx[k];
    if (sx.sv?.length) w.sx.sv = sx.sv; if (sx.pk?.length) w.sx.pk = sx.pk;
    if (sx.ac && !S.crm[id].sx?.ac) w.sx.ac = sx.ac;
    w.sujo = true; renderStudio(); toast('Textos e modelo da IA aplicados no rascunho: revise e gere a versão');
  }
  window.Studio = { bind, render: aoEntrar, abrir, mercado, FL, TPL, DIR, aplicarIA };
})();
