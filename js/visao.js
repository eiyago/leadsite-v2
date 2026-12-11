/* LeadSite V2 — Visão geral: mapa-múndi 3D da operação com os números reais do robô (GET /mapa).
   Nada aqui é inventado: sem robô ligado, o painel mostra que está sem dados. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Number(n || 0).toLocaleString('pt-BR');
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const sem = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MERC = window.Cambio?.MERCADOS || { br: { id: 'br', nome: 'Brasil', curto: 'BR', moeda: 'BRL', porta: 3210, cfg: 'roboUrl' } };
const roboBase = (m = 'br') => { const M = MERC[m]; try { return (window.LV?.loadConfig?.()[M.cfg] || 'http://localhost:' + M.porta).replace(/\/$/, ''); } catch { return 'http://localhost:' + M.porta; } };

/* posição das cidades (latitude, longitude). Cidade nova sem posição aparece só nas listas, nunca num ponto inventado */
const CIDADES = {
  'foz do iguacu': [-25.5163, -54.5854, 'BR'], recife: [-8.0476, -34.877, 'BR'], goiania: [-16.6869, -49.2648, 'BR'], aracaju: [-10.9472, -37.0731, 'BR'],
  'porto alegre': [-30.0346, -51.2177, 'BR'], curitiba: [-25.4284, -49.2733, 'BR'], maceio: [-9.6658, -35.735, 'BR'], brasilia: [-15.7939, -47.8828, 'BR'],
  manaus: [-3.119, -60.0217, 'BR'], salvador: [-12.9777, -38.5016, 'BR'], campinas: [-22.9099, -47.0626, 'BR'], fortaleza: [-3.7319, -38.5267, 'BR'],
  vitoria: [-20.3155, -40.3128, 'BR'], londrina: [-23.3045, -51.1696, 'BR'], joinville: [-26.3045, -48.8487, 'BR'], florianopolis: [-27.5954, -48.548, 'BR'],
  belem: [-1.4558, -48.4902, 'BR'], cuiaba: [-15.601, -56.0974, 'BR'], 'sao paulo': [-23.5505, -46.6333, 'BR'], 'rio de janeiro': [-22.9068, -43.1729, 'BR'],
  'sao luis': [-2.5307, -44.3068, 'BR'], teresina: [-5.0892, -42.8019, 'BR'], 'joao pessoa': [-7.1195, -34.845, 'BR'], 'belo horizonte': [-19.9167, -43.9345, 'BR'],
  'campo grande': [-20.4697, -54.6201, 'BR'], natal: [-5.7945, -35.211, 'BR'], 'ribeirao preto': [-21.1704, -47.8103, 'BR'], uberlandia: [-18.9186, -48.2772, 'BR'],
  cascavel: [-24.9555, -53.4552, 'BR'], maringa: [-23.4205, -51.9333, 'BR'], santos: [-23.9608, -46.3336, 'BR'], 'ciudad del este': [-25.5097, -54.611, 'PY'],
  asuncion: [-25.2637, -57.5759, 'PY'], encarnacion: [-27.3306, -55.8667, 'PY'], miami: [25.7617, -80.1918, 'US'], orlando: [28.5384, -81.3789, 'US'],
  'new york': [40.7128, -74.006, 'US'], 'los angeles': [34.0522, -118.2437, 'US'], houston: [29.7604, -95.3698, 'US'], dallas: [32.7767, -96.797, 'US'], austin: [30.2672, -97.7431, 'US'],
  chicago: [41.8781, -87.6298, 'US'], 'san diego': [32.7157, -117.1611, 'US'], phoenix: [33.4484, -112.074, 'US'], atlanta: [33.749, -84.388, 'US'], boston: [42.3601, -71.0589, 'US'],
  seattle: [47.6062, -122.3321, 'US'], 'las vegas': [36.1699, -115.1398, 'US'], 'san francisco': [37.7749, -122.4194, 'US'], denver: [39.7392, -104.9903, 'US'], tampa: [27.9506, -82.4572, 'US'],
  charlotte: [35.2271, -80.8431, 'US'], 'fort lauderdale': [26.1224, -80.1373, 'US'], newark: [40.7357, -74.1724, 'US'], london: [51.5072, -0.1276, 'EU'], manchester: [53.4808, -2.2426, 'EU'],
  dublin: [53.3498, -6.2603, 'EU'], paris: [48.8566, 2.3522, 'EU'], berlin: [52.52, 13.405, 'EU'], amsterdam: [52.3676, 4.9041, 'EU'], barcelona: [41.3874, 2.1686, 'EU'], valencia: [39.4699, -0.3763, 'EU'],
  sevilla: [37.3891, -5.9845, 'EU'], malaga: [36.7213, -4.4214, 'EU'], roma: [41.9028, 12.4964, 'EU'], 'ciudad de mexico': [19.4326, -99.1332, 'XX'], guadalajara: [20.6597, -103.3496, 'XX'],
  monterrey: [25.6866, -100.3161, 'XX'], bogota: [4.711, -74.0721, 'XX'], medellin: [6.2442, -75.5812, 'XX'], 'buenos aires': [-34.6037, -58.3816, 'XX'], cordoba: [-31.4201, -64.1888, 'XX'],
  santiago: [-33.4489, -70.6693, 'XX'], lima: [-12.0464, -77.0428, 'XX'], montevideo: [-34.9011, -56.1645, 'XX'], quito: [-0.1807, -78.4678, 'XX'], guayaquil: [-2.1709, -79.9224, 'XX'], lisboa: [38.7223, -9.1393, 'EU'], porto: [41.1579, -8.6291, 'EU'], madrid: [40.4168, -3.7038, 'EU'], londres: [51.5072, -0.1276, 'EU'],
};
const REGIOES = [
  { id: 'mundo', nome: 'Mundo', caixa: [-168, -56, 190, 76] },
  { id: 'BR', nome: 'Brasil', caixa: [-75, -34, -33, 6], flag: '🇧🇷' },
  { id: 'PY', nome: 'Paraguai', caixa: [-63, -28.5, -54, -19], flag: '🇵🇾' },
  { id: 'US', nome: 'EUA', caixa: [-126, 23, -66, 50], flag: '🇺🇸' },
  { id: 'EU', nome: 'Europa', caixa: [-12, 35, 36, 63], flag: '🇪🇺' },
  { id: 'XX', nome: 'Outros', caixa: [-168, -56, 190, 76] },
];
const CAMADAS = [
  { id: 'encontradas', nome: 'Empresas encontradas', cor: '#a9d4ff' },
  { id: 'mensagens', nome: 'Mensagens enviadas', cor: '#e4e9f0' },
  { id: 'vendas', nome: 'Vendas concluídas', cor: '#5fcf8f' },
];
const KPIS = [
  { id: 'encontradas', nome: 'Leads encontrados', serie: 'encontradas', icone: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>' },
  { id: 'qualificadas', nome: 'Empresas qualificadas', icone: '<path d="M12 3 4 6v6c0 4.4 3.4 8.3 8 9 4.6-.7 8-4.6 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>' },
  { id: 'mensagens', nome: 'Mensagens enviadas', serie: 'mensagens', icone: '<path d="M21 3 10 14"/><path d="m21 3-7 18-4-7-7-4z"/>' },
  { id: 'respostas', nome: 'Respostas recebidas', serie: 'respostas', icone: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>' },
  { id: 'vendas', nome: 'Conversões e vendas', serie: 'vendas', icone: '<path d="M4 17 9 12l4 4 7-8"/><path d="M15 8h5v5"/>', verde: true },
];
const CANAIS = { instagram: 'Instagram', whatsapp01: 'WhatsApp 01 (robô)', whatsapp02: 'WhatsApp 02 (TXT)' };
const nomeCanal = (k) => { const [m, c] = k.includes(':') ? k.split(':') : ['br', k]; return (m === 'br' ? '' : (MERC[m]?.curto || m.toUpperCase()) + ' · ') + (CANAIS[c] || c); };
const lonLat = (lng, lat) => new THREE.Vector3(lng * (100 / 180), lat * (100 / 180), 0);

const V = { dados: null, erro: '', regiao: 'mundo', camada: 'encontradas', metrica: 'encontradas', faixa: 30, sel: null, montado: false, visivel: false, timer: 0 };

/* ------------------------------------------------------------ estrutura da página */
function montar() {
  const el = $('#view-visao');
  el.innerHTML = `
  <div class="vx-grid">
    <header class="vx-head">
      <h1>Cobertura comercial<br>da operação.</h1>
      <p class="vx-lead" id="vxLead">Carregando os números do robô…</p>
    </header>
    <div class="vx-kpis" id="vxKpis"></div>
    <section class="vx-merc vx-glass" aria-label="Resultados por mercado"><header><h2>Resultados por mercado</h2><span class="vx-sub" id="vxCot"></span></header><div class="vx-mgrid" id="vxMerc"></div></section>
    <section class="vx-map vx-glass" aria-label="Mapa da operação">
      <div class="vx-map-top">
        <div class="vx-chips" id="vxRegioes" role="tablist" aria-label="Região"></div>
        <div class="vx-layers" id="vxCamadas" aria-label="O que o mapa mostra"></div>
      </div>
      <div class="vx-canvas" id="vxCanvas"><div class="vx-loading" id="vxMapMsg"><span class="vx-spin"></span>Desenhando o mapa…</div></div>
      <div class="vx-tip" id="vxTip" hidden></div>
      <aside class="vx-detail vx-glass" id="vxDetail" hidden></aside>
      <div class="vx-empty" id="vxRegEmpty" hidden></div>
      <p class="vx-map-hint">Arraste para girar · role para aproximar · clique numa cidade</p>
    </section>
    <section class="vx-dist vx-glass"><header><h2>Distribuição geográfica</h2><span class="vx-sub" id="vxDistSub"></span></header><div id="vxDist"></div></section>
    <section class="vx-growth vx-glass">
      <header><h2><svg viewBox="0 0 24 24"><path d="M3 17 9 11l4 4 8-8"/></svg>Crescimento de leads</h2>
        <div class="vx-seg" id="vxMetricas"></div><div class="vx-seg" id="vxFaixas"></div></header>
      <div class="vx-chart" id="vxChart"></div>
    </section>
    <section class="vx-sys vx-glass" id="vxSys"></section>
    <section class="vx-act vx-glass"><header><h2>Atividade comercial</h2><span class="vx-live"><i></i>ao vivo</span></header><ol class="vx-feed" id="vxFeed"></ol></section>
    <section class="vx-camp vx-glass"><header><h2>Campanhas e resultados</h2><span class="vx-sub">por canal</span></header><div id="vxCamp"></div></section>
    <section class="vx-opp vx-glass"><header><h2>Oportunidades recentes</h2><a class="vx-link" href="#/pipeline">Abrir pipeline →</a></header><ul class="vx-opps" id="vxOpps"></ul></section>
  </div>`;
  $('#vxRegioes').innerHTML = REGIOES.map((r) => `<button role="tab" data-r="${r.id}">${r.id === 'mundo' || r.id === 'XX' ? globo() : ''}${r.nome}</button>`).join('');
  $('#vxCamadas').innerHTML = CAMADAS.map((c) => `<button data-c="${c.id}" style="--c:${c.cor}"><i></i>${c.nome}</button>`).join('');
  $('#vxMetricas').innerHTML = [['encontradas', 'Encontrados'], ['mensagens', 'Mensagens'], ['respostas', 'Respostas'], ['vendas', 'Vendas']].map(([k, n]) => `<button data-m="${k}">${n}</button>`).join('');
  $('#vxFaixas').innerHTML = [7, 30, 90].map((d) => `<button data-f="${d}">${d}D</button>`).join('');
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.r) { V.regiao = b.dataset.r; V.sel = null; pintar(); Mapa.voar(V.regiao); }
    if (b.dataset.c) { V.camada = b.dataset.c; pintar(); Mapa.marcadores(); }
    if (b.dataset.m) { V.metrica = b.dataset.m; pintarGrafico(); marcar(); }
    if (b.dataset.f) { V.faixa = Number(b.dataset.f); pintarGrafico(); marcar(); }
    if (b.dataset.fechar) { V.sel = null; pintarDetalhe(); }
  });
  V.montado = true; marcar();
  Mapa.iniciar($('#vxCanvas')).catch((e) => { $('#vxMapMsg').innerHTML = 'Não deu para desenhar o mapa 3D neste navegador (' + esc(e.message) + '). Os números continuam abaixo.'; });
}
const globo = () => '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>';
function marcar() {
  document.querySelectorAll('#vxRegioes button').forEach((b) => b.setAttribute('aria-selected', b.dataset.r === V.regiao));
  document.querySelectorAll('#vxCamadas button').forEach((b) => b.classList.toggle('on', b.dataset.c === V.camada));
  document.querySelectorAll('#vxMetricas button').forEach((b) => b.classList.toggle('on', b.dataset.m === V.metrica));
  document.querySelectorAll('#vxFaixas button').forEach((b) => b.classList.toggle('on', Number(b.dataset.f) === V.faixa));
}

/* ------------------------------------------------------------ dados */
async function carregar() {
  const res = await Promise.all(Object.keys(MERC).map(async (m) => { try { const r = await fetch(roboBase(m) + '/mapa', { cache: 'no-store' }); if (!r.ok) throw 0; const j = await r.json(); try { localStorage.setItem('lv2_mapa_' + m, JSON.stringify(j)); } catch { /* sem espaço */ } return [m, j]; } catch { return [m, null]; } }));
  V.robos = Object.fromEntries(res.map(([m, d]) => [m, !!d]));
  /* robô fora do ar neste aparelho (ex.: celular): usa os últimos números que o computador do robô enviou pela nuvem */
  for (const par of res) if (!par[1]) { try { const c = JSON.parse(localStorage.getItem('lv2_mapa_' + par[0]) || 'null'); if (c?.totais) par[1] = c; } catch { /* cache inválido */ } }
  const ok = res.filter(([, d]) => d);
  if (!ok.length) { V.erro = 'Robô desligado ou fora do ar'; V.dados = null; pintar(); Mapa.marcadores(); return; }
  const base = ok.find(([m]) => m === 'br')?.[1] || ok[0][1];
  const d = { geradoEm: base.geradoEm, hoje: base.hoje, sistema: base.sistema, totais: { encontradas: 0, qualificadas: 0, mensagens: 0, respostas: 0, vendas: 0 }, cidades: [], canais: {}, serie: [], atividade: [], oportunidades: [], porMercado: {} };
  const serie = new Map();
  for (const [m, x] of ok) {
    d.porMercado[m] = x.totais;
    for (const k in d.totais) d.totais[k] += x.totais[k] || 0;
    for (const c of x.cidades) {
      const p = c.lat != null && c.lng != null ? [c.lat, c.lng, c.pais || (m === 'br' ? 'BR' : 'XX')] : CIDADES[sem(c.cidade)];
      d.cidades.push({ ...c, mercado: m, pos: p ? [p[0], p[1]] : null, pais: p ? p[2] : m === 'br' ? 'BR' : 'XX' });
    }
    for (const [k, v] of Object.entries(x.canais || {})) { const key = m === 'br' ? k : m + ':' + k; if (m !== 'br' && !v.mensagens) continue; d.canais[key] = v; }
    for (const p of x.serie) { const s0 = serie.get(p.dia) || { dia: p.dia, encontradas: 0, mensagens: 0, respostas: 0, vendas: 0 }; for (const k of ['encontradas', 'mensagens', 'respostas', 'vendas']) s0[k] += p[k] || 0; serie.set(p.dia, s0); }
    d.atividade.push(...x.atividade.map((e) => ({ ...e, mercado: m })));
    d.oportunidades.push(...x.oportunidades.map((o) => ({ ...o, mercado: m })));
  }
  d.cidades.sort((a, b) => b.encontradas - a.encontradas);
  d.serie = [...serie.values()].sort((a, b) => a.dia.localeCompare(b.dia));
  d.atividade.sort((a, b) => String(b.em).localeCompare(String(a.em)));
  d.oportunidades.sort((a, b) => String(b.em).localeCompare(String(a.em))); d.oportunidades = d.oportunidades.slice(0, 8);
  V.dados = d; V.erro = '';
  pintar(); Mapa.marcadores();
}
const naRegiao = (c) => V.regiao === 'mundo' || (V.regiao === 'XX' ? !['BR', 'PY', 'US', 'EU'].includes(c.pais) : c.pais === V.regiao);
function serieDias(n) {
  const d = V.dados; if (!d) return [];
  const mapa = new Map(d.serie.map((s) => [s.dia, s])); const fim = new Date(d.hoje + 'T12:00:00'); const out = [];
  for (let i = n - 1; i >= 0; i--) { const t = new Date(fim); t.setDate(t.getDate() - i); const k = t.toISOString().slice(0, 10); out.push({ dia: k, ...{ encontradas: 0, mensagens: 0, respostas: 0, vendas: 0 }, ...(mapa.get(k) || {}) }); }
  return out;
}

/* ------------------------------------------------------------ pintura das seções */
function pintar() {
  if (!V.montado) return; marcar();
  const d = V.dados;
  if (!d) {
    $('#vxLead').textContent = V.erro ? `${V.erro}. Ligue o robô neste computador para ver os números reais.` : 'Carregando os números do robô…';
    $('#vxKpis').innerHTML = KPIS.map((k) => `<article class="vx-kpi vx-glass is-off"><span class="vx-ic"><svg viewBox="0 0 24 24">${k.icone}</svg></span><div><p>${k.nome}</p><b>—</b></div></article>`).join('');
    pintarSistema(); return;
  }
  const t = d.totais; const ativas = d.cidades.filter((c) => c.encontradas).length;
  $('#vxLead').innerHTML = `${num(t.encontradas)} empresas analisadas em ${ativas} cidades. ${num(t.mensagens)} contatos feitos, ${num(t.respostas)} responderam e ${num(t.vendas)} ${t.vendas === 1 ? 'virou venda' : 'viraram venda'}.`;
  const s14 = serieDias(14), s7 = serieDias(7), s14a = s14.slice(0, 7);
  $('#vxKpis').innerHTML = KPIS.map((k) => {
    const v = t[k.id]; let delta = '', spark = '';
    if (k.serie) {
      const a = s7.reduce((x, y) => x + y[k.serie], 0), b = s14a.reduce((x, y) => x + y[k.serie], 0);
      delta = a || b ? `<em class="${a >= b ? 'up' : 'down'}" title="últimos 7 dias contra os 7 anteriores">${a >= b ? '↑' : '↓'} ${b ? Math.abs(Math.round(((a - b) / b) * 100)) + '%' : 'novo'}</em>` : '<em class="flat" title="sem registro nos últimos 14 dias">sem atividade em 14 dias</em>';
      spark = sparkline(s14.map((x) => x[k.serie]), k.verde);
    } else delta = `<em class="flat">${pct(v, t.encontradas)}% das encontradas</em>`;
    return `<article class="vx-kpi vx-glass${k.verde ? ' is-win' : ''}"><span class="vx-ic"><svg viewBox="0 0 24 24">${k.icone}</svg></span><div><p>${k.nome}</p><b>${num(v)}</b>${delta}</div>${spark}</article>`;
  }).join('');
  pintarMercados(); pintarDist(); pintarGrafico(); pintarFeed(); pintarCampanhas(); pintarOpps(); pintarSistema(); pintarDetalhe(); pintarVazio();
}
/* resultados por mercado: contatos e respostas vêm dos robôs; fechado e recebido vêm do CRM do app, na moeda de cada venda, com total em R$ */
function pintarMercados() {
  const crm = Object.values((window.LV?.loadCRM?.()) || {}); const C = window.Cambio; if (!C) return;
  const moedas = [...new Set(crm.map((l) => C.moedaDe(l)))]; if (moedas.some((m) => m !== 'BRL' && !C.taxas()[m])) C.atualizar(moedas).then(() => pintarMercados());
  let totF = 0, totR = 0, falta = new Set();
  const cards = Object.values(MERC).map((M) => {
    const ls = crm.filter((l) => C.mercadoDe(l) === M.id); const t = V.dados?.porMercado?.[M.id];
    const fech = {}, rec = {};
    for (const l of ls) {
      const c = C.moedaDe(l);
      if (l.stage === 'convertido') fech[c] = (fech[c] || 0) + Number(l.valor || 0);
      if (l.pagamento === 'confirmado') rec[c] = (rec[c] || 0) + Number(l.valorPago ?? l.valor ?? 0);
    }
    const soma = (o) => Object.entries(o).reduce((a, [c, v]) => { const x = C.brl(v, c); if (x == null) { falta.add(c); return a; } return a + x; }, 0);
    const f = soma(fech), r = soma(rec); totF += f; totR += r;
    const lista = (o) => Object.entries(o).filter(([, v]) => v).map(([c, v]) => C.fmt(v, c)).join(' + ') || C.fmt(0, M.moeda || 'BRL');
    const on = V.robos?.[M.id];
    return `<article class="vx-mc${on ? '' : ' off'}"><header><b>${esc(M.nome)}</b><span class="vx-dotst ${on ? 'ok' : 'off'}" title="robô ${on ? 'ligado' : 'desligado'}"></span></header>
      <dl><div><dt>Leads</dt><dd>${t ? num(t.encontradas) : '—'}</dd></div><div><dt>Contatos</dt><dd>${t ? num(t.mensagens) : '—'}</dd></div><div><dt>Respostas</dt><dd>${t ? num(t.respostas) : '—'}</dd></div><div><dt>Vendas</dt><dd>${num(t ? t.vendas : ls.filter((l) => l.stage === 'convertido').length)}</dd></div></dl>
      <p><span>Fechado</span><b>${esc(lista(fech))}</b></p><p><span>Recebido</span><b>${esc(lista(rec))}</b></p></article>`;
  });
  const tx = C.taxas(); const cot = ['USD', 'EUR'].filter((c) => tx[c]).map((c) => `${c} ${tx[c].toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`).join(' · ');
  $('#vxCot').textContent = cot ? `cotação ${cot}${C.em ? ' · ' + new Date(C.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}` : 'sem cotação ainda';
  $('#vxMerc').innerHTML = cards.join('') + `<article class="vx-mc total"><header><b>Total em reais</b></header><p class="big"><span>Fechado</span><b>${C.fmt(totF, 'BRL')}</b></p><p class="big"><span>Recebido</span><b>${C.fmt(totR, 'BRL')}</b></p>
    <small>${falta.size ? 'Sem cotação para ' + esc([...falta].join(', ')) + ': fora da soma até a cotação chegar.' : 'Convertido pela cotação do dia.'}</small></article>`;
}
function sparkline(vals, verde) {
  const max = Math.max(1, ...vals); const w = 96, h = 34; const st = w / (vals.length - 1 || 1);
  const pts = vals.map((v, i) => [i * st, h - 3 - (v / max) * (h - 8)]);
  const dPath = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return `<svg class="vx-spark${verde ? ' win' : ''}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${dPath} L${w} ${h} L0 ${h}Z" class="a"/><path d="${dPath}" class="l"/></svg>`;
}
function pintarDist() {
  const d = V.dados; const t = d.totais.encontradas || 1; const por = { BR: 0, PY: 0, US: 0, EU: 0, XX: 0 };
  for (const c of d.cidades) por[['BR', 'PY', 'US', 'EU'].includes(c.pais) ? c.pais : 'XX'] += c.encontradas;
  const linhas = REGIOES.filter((r) => r.id !== 'mundo').map((r) => {
    const v = por[r.id]; const p = pct(v, t);
    return `<li class="${v ? '' : 'zero'}"><span class="n">${r.nome}</span><span class="bar"><i style="width:${p}%"></i></span><b title="${v ? '' : 'nenhuma empresa prospectada nesta região'}">${v ? p.toLocaleString('pt-BR') + '%' : '0'}</b></li>`;
  }).join('');
  const cam = V.camada; const top = d.cidades.filter(naRegiao).filter((c) => c[cam]).sort((a, b) => b[cam] - a[cam]).slice(0, 6); const max = Math.max(1, ...top.map((c) => c[cam]));
  const nomeCam = CAMADAS.find((c) => c.id === cam).nome.toLowerCase();
  $('#vxDistSub').textContent = 'empresas encontradas por região';
  $('#vxDist').innerHTML = `<ul class="vx-bars">${linhas}</ul><h3>Cidades com mais ${esc(nomeCam)}</h3>` + (top.length ? `<ul class="vx-bars cities">${top.map((c) =>
    `<li><button class="n" data-cid="${esc(c.cidade)}">${esc(c.cidade)}${c.uf ? ` <small>${esc(c.uf)}</small>` : ''}</button><span class="bar ${cam === 'vendas' ? 'win' : ''}"><i style="width:${(c[cam] / max) * 100}%"></i></span><b>${num(c[cam])}</b></li>`).join('')}</ul>` : `<p class="vx-none">Nenhum registro de ${esc(nomeCam)} nesta região.</p>`);
  $('#vxDist').querySelectorAll('[data-cid]').forEach((b) => b.addEventListener('click', () => { V.sel = b.dataset.cid; pintarDetalhe(); Mapa.focarCidade(V.sel); }));
}
function pintarGrafico() {
  if (!V.dados) return;
  const k = V.metrica, s = serieDias(V.faixa); const el = $('#vxChart');
  const W = el.clientWidth || 800, H = Math.max(170, el.clientHeight || 190), pl = 36, pr = 14, pt = 18, pb = 26;
  const max = Math.max(4, ...s.map((x) => x[k])); const passo = Math.pow(10, Math.floor(Math.log10(max))); const topo = Math.ceil(max / passo) * passo;
  const X = (i) => pl + (i * (W - pl - pr)) / (s.length - 1 || 1), Y = (v) => pt + (1 - v / topo) * (H - pt - pb);
  const pts = s.map((x, i) => [X(i), Y(x[k])]);
  const curva = pts.map((p, i) => { if (!i) return `M${p[0]} ${p[1]}`; const a = pts[i - 1]; const cx = (a[0] + p[0]) / 2; return `C${cx} ${a[1]} ${cx} ${p[1]} ${p[0]} ${p[1]}`; }).join(' ');
  const grade = [0, 0.5, 1].map((f) => { const v = Math.round(topo * f); return `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${pl - 8}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text>`; }).join('');
  const cada = Math.ceil(s.length / 6); const datas = s.map((x, i) => (i % cada === 0 || i === s.length - 1 ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${x.dia.slice(8, 10)}/${x.dia.slice(5, 7)}</text>` : '')).join('');
  const total = s.reduce((a, x) => a + x[k], 0); const win = k === 'vendas';
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="vx-line${win ? ' win' : ''}" role="img" aria-label="${esc(k)} por dia nos últimos ${V.faixa} dias: ${total} no total">
    <defs><linearGradient id="vxArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    <g class="grid">${grade}</g><g class="ax">${datas}</g>
    <path class="area" d="${curva} L${X(s.length - 1)} ${Y(0)} L${X(0)} ${Y(0)}Z" fill="url(#vxArea)"/><path class="ln" d="${curva}"/>
    <line class="cross" y1="${pt}" y2="${H - pb}" x1="-9" x2="-9"/><circle class="dot" r="4.5" cx="-9" cy="-9"/></svg>
    <div class="vx-ctip" hidden></div><p class="vx-total">${num(total)} no período</p>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.vx-ctip');
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * W; const i = Math.max(0, Math.min(s.length - 1, Math.round(((x - pl) / (W - pl - pr)) * (s.length - 1))));
    const [px, py] = pts[i]; svg.querySelector('.cross').setAttribute('x1', px); svg.querySelector('.cross').setAttribute('x2', px);
    svg.querySelector('.dot').setAttribute('cx', px); svg.querySelector('.dot').setAttribute('cy', py);
    tip.hidden = false; tip.innerHTML = `<b>${num(s[i][k])}</b> ${esc($('#vxMetricas .on')?.textContent.toLowerCase() || '')}<small>${s[i].dia.slice(8, 10)}/${s[i].dia.slice(5, 7)}</small>`;
    tip.style.left = (px / W) * 100 + '%'; tip.style.top = (py / H) * 100 + '%';
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; svg.querySelector('.cross').setAttribute('x1', -9); svg.querySelector('.cross').setAttribute('x2', -9); svg.querySelector('.dot').setAttribute('cx', -9); });
}
const quando = (iso) => {
  const m = (Date.now() - new Date(iso)) / 6e4; if (m < 1) return 'agora'; if (m < 60) return `há ${Math.round(m)} min`; if (m < 1440) return `há ${Math.round(m / 60)} h`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};
function pintarFeed() {
  const ic = { busca: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', contato: '<path d="M21 3 10 14"/><path d="m21 3-7 18-4-7-7-4z"/>', resposta: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', venda: '<path d="m5 12 4.5 4.5L19 7"/>' };
  const txt = (e) => e.tipo === 'busca' ? `<b>${num(e.n)} empresas</b> encontradas no Google em ${esc(e.cidade)}`
    : e.tipo === 'contato' ? `Contato com <b>${esc(e.nome)}</b> pelo ${esc(e.canal ? nomeCanal((e.mercado && e.mercado !== 'br' ? e.mercado + ':' : '') + e.canal) : 'canal')}` : e.tipo === 'resposta' ? `<b>${esc(e.nome)}</b> respondeu` : `<b>${esc(e.nome)}</b> fechou`;
  const a = V.dados.atividade;
  $('#vxFeed').innerHTML = a.length ? a.slice(0, 9).map((e) => `<li class="t-${e.tipo}"><span class="vx-fi"><svg viewBox="0 0 24 24">${ic[e.tipo]}</svg></span><p>${txt(e)}<small>${e.tipo !== 'busca' ? esc(e.cidade) + ' · ' : ''}${quando(e.em)}</small></p></li>`).join('') : '<li class="vx-none">Nenhuma atividade registrada ainda.</li>';
}
function pintarCampanhas() {
  const c = V.dados.canais; const max = Math.max(1, ...Object.values(c).map((x) => x.mensagens || 0));
  $('#vxCamp').innerHTML = `<table class="vx-table"><thead><tr><th>Canal</th><th>Contatos</th><th>Respostas</th><th>Taxa</th><th>Vendas</th></tr></thead><tbody>${
    [...Object.keys(CANAIS), ...Object.keys(c).filter((k) => !CANAIS[k])].map((k) => { const n = nomeCanal(k); const x = c[k] || { mensagens: 0, respostas: 0, vendas: 0 }; return `<tr><td><span class="vx-ch">${esc(n)}</span><span class="bar"><i style="width:${(x.mensagens / max) * 100}%"></i></span></td><td>${num(x.mensagens)}</td><td>${num(x.respostas)}</td><td>${x.mensagens ? pct(x.respostas, x.mensagens).toLocaleString('pt-BR') + '%' : '—'}</td><td class="${x.vendas ? 'win' : ''}">${num(x.vendas)}</td></tr>`; }).join('')}</tbody></table>`;
}
function pintarOpps() {
  const o = V.dados.oportunidades;
  $('#vxOpps').innerHTML = o.length ? o.map((x) => `<li><div class="vx-av">${esc((x.nome || '?').trim()[0])}</div><div class="vx-on"><b title="${esc(x.nome)}">${esc(x.nome)}</b><small>${esc(x.categoria || '')} · ${esc(x.cidade)}</small></div>
    <div class="vx-om"><span class="vx-stage">${esc(x.etapa)}</span>${x.previa ? '<span class="vx-badge">prévia pronta</span>' : ''}<small>${esc(x.canal ? nomeCanal((x.mercado && x.mercado !== 'br' ? x.mercado + ':' : '') + x.canal) : (MERC[x.mercado]?.nome || ''))} · ${quando(x.em)}</small></div></li>`).join('') : '<li class="vx-none">Quando alguém responder, a conversa aparece aqui.</li>';
}
function pintarSistema() {
  const d = V.dados; const s = d?.sistema; const ok = !!d && !V.erro;
  const linhas = ok ? [['Robô Brasil', V.robos?.br ? 'ligado' : 'desligado', !!V.robos?.br], ['WhatsApp 01', s.conectado ? 'conectado' : 'desconectado', s.conectado], ['Envios hoje', num(s.enviadosHoje), true], ['Último envio', s.ultimoEnvio ? quando(s.ultimoEnvio) : '—', true]] : [['Robô', 'sem resposta', false]];
  const extra = Object.keys(MERC).filter((m) => m !== 'br').map((m) => [MERC[m].nome, V.robos?.[m] ? 'ligado' : 'desligado', !!V.robos?.[m]]);
  if (ok) linhas.push(...extra);
  $('#vxSys').innerHTML = `<div class="vx-radar" aria-hidden="true"><i></i><i></i><i></i><b></b></div><div class="vx-sys-b"><h2>${ok ? (s.conectado && !s.pausado ? 'Sistema ativo' : 'Sistema com pendência') : 'Sistema offline'}<span class="vx-dotst ${ok && s.conectado ? 'ok' : 'off'}"></span></h2>
    <dl>${linhas.map(([k, v, bom]) => `<div><dt>${k}</dt><dd class="${bom ? '' : 'bad'}">${esc(v)}</dd></div>`).join('')}</dl>
    <p class="vx-sub">${ok ? 'Atualizado ' + new Date(d.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · a cada 30 s' : 'Ligue o robô (bot/INICIAR.bat) para ver os dados reais.'}</p></div>`;
}
function pintarDetalhe() {
  const el = $('#vxDetail'); const c = V.sel && V.dados?.cidades.find((x) => x.cidade === V.sel);
  if (!c) { el.hidden = true; return; }
  const linha = (k, n, cls = '') => `<div class="${cls}"><dt>${n}</dt><dd>${num(c[k])}</dd></div>`;
  el.hidden = false;
  el.innerHTML = `<button class="vx-x" data-fechar="1" aria-label="Fechar">×</button><p class="vx-eyebrow"><i></i>${esc(c.uf || '')} · ${esc(REGIOES.find((r) => r.id === c.pais)?.nome || 'Outros')}</p><h3>${esc(c.cidade)}</h3>
    <dl class="vx-dl">${linha('encontradas', 'Encontradas')}${linha('qualificadas', 'Qualificadas')}${linha('mensagens', 'Contatadas')}${linha('respostas', 'Responderam')}${linha('vendas', 'Vendas', c.vendas ? 'win' : '')}</dl>
    <p class="vx-rate">Resposta <b>${c.mensagens ? pct(c.respostas, c.mensagens).toLocaleString('pt-BR') + '%' : '—'}</b> · Conversão <b>${c.mensagens ? pct(c.vendas, c.mensagens).toLocaleString('pt-BR') + '%' : '—'}</b></p>
    ${c.categorias.length ? `<h4>Ramos mais encontrados</h4><ul class="vx-cats">${c.categorias.map((x) => `<li>${esc(x.n)} <small>${num(x.v)}</small></li>`).join('')}</ul>` : ''}
    ${c.pos ? '' : '<p class="vx-sub">Sem posição no mapa para esta cidade.</p>'}`;
}
function pintarVazio() {
  const el = $('#vxRegEmpty'); const d = V.dados; if (!d || V.regiao === 'mundo') { el.hidden = true; return; }
  const tem = d.cidades.some((c) => naRegiao(c) && c.encontradas); const r = REGIOES.find((x) => x.id === V.regiao);
  el.hidden = tem; el.innerHTML = `<b>${esc(r.nome)}</b><span>Nenhuma empresa prospectada aqui ainda. Quando o robô buscar nesta região, ela acende no mapa.</span>`;
}

/* ------------------------------------------------------------ mapa 3D */
const Mapa = (() => {
  let ren, cena, cam, ctl, raiz, pontos, coresBase, regiaoPonto, marcas = [], alvos = [], aneis = [], satelite, voo = null, raio = new THREE.Raycaster(), mouse = new THREE.Vector2(-9, -9), hover = null, pronto = false, rodando = false, caixa;
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const disco = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); return new THREE.CanvasTexture(c); })();

  async function iniciar(el) {
    caixa = el;
    const [{ feature, mesh }, land, countries] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/topojson-client@3/+esm'),
      fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json').then((r) => r.json()),
      fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json').then((r) => r.json()),
    ]);
    ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.setClearColor(0x000000, 0); el.appendChild(ren.domElement);
    cena = new THREE.Scene(); cena.fog = new THREE.Fog(0x060708, 160, 420);
    cam = new THREE.PerspectiveCamera(34, 1, 0.5, 2000); cam.up.set(0, 0, 1);
    ctl = new OrbitControls(cam, ren.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, minDistance: 18, maxDistance: 330, minPolarAngle: 0.12, maxPolarAngle: 1.12, rotateSpeed: 0.55, zoomSpeed: 0.8, panSpeed: 0.7, screenSpacePanning: true });
    ctl.minAzimuthAngle = -0.7; ctl.maxAzimuthAngle = 0.7;
    raiz = new THREE.Group(); cena.add(raiz);

    /* terra em pontos: polígonos desenhados num canvas (equirretangular) e amostrados em grade */
    const W = 480, H = 240; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
    const desenha = (geo, cor) => { g.fillStyle = cor; g.beginPath(); const polys = geo.type === 'Polygon' ? [geo.coordinates] : geo.type === 'MultiPolygon' ? geo.coordinates : [];
      for (const poly of polys) for (const ring of poly) { let ant = null; ring.forEach(([x, y], i) => { const px = ((x + 180) / 360) * W, py = ((90 - y) / 180) * H; if (!i || (ant !== null && Math.abs(x - ant) > 180)) g.moveTo(px, py); else g.lineTo(px, py); ant = x; }); g.closePath(); }
      g.fill('evenodd'); };
    const terra = feature(land, land.objects.land); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (const f of terra.features || [terra]) desenha(f.geometry, '#ffffff');
    const terraPx = g.getImageData(0, 0, W, H).data;
    /* região de cada ponto: BR, PY, EUA e Europa (canal vermelho = código) */
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const paises = feature(countries, countries.objects.countries).features; const EU = new Set(['250', '276', '380', '724', '620', '826', '372', '056', '528', '442', '756', '040', '208', '578', '752', '246', '616', '203', '703', '348', '642', '100', '300', '191', '705', '070', '688', '499', '807', '008', '233', '428', '440', '112', '804', '498']);
    for (const f of paises) { const k = f.id === '076' ? 10 : f.id === '600' ? 20 : f.id === '840' ? 30 : EU.has(f.id) ? 40 : 0; if (k) desenha(f.geometry, `rgb(${k},0,0)`); }
    const regPx = g.getImageData(0, 0, W, H).data;
    const pos = [], cor = [], reg = [];
    for (let y = 2; y < H - 30; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (terraPx[i] < 128) continue; const off = y % 2 ? 0.5 : 0;
      const lng = ((x + off) / W) * 360 - 180, lat = 90 - (y / H) * 180; const v = lonLat(lng, lat); pos.push(v.x, v.y, 0);
      const r = regPx[i]; const cod = r > 35 ? 'EU' : r > 25 ? 'US' : r > 15 ? 'PY' : r > 5 ? 'BR' : 'XX'; reg.push(cod);
      const base = cod === 'BR' ? [0.42, 0.5, 0.6] : [0.2, 0.23, 0.28]; cor.push(...base);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    coresBase = Float32Array.from(cor); regiaoPonto = reg;
    pontos = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.42, map: disco, vertexColors: true, transparent: true, alphaTest: 0.4, depthWrite: false }));
    raiz.add(pontos);
    /* fronteiras */
    const linhas = (m, op, c) => { const pts = []; for (const ln of m.coordinates) for (let i = 1; i < ln.length; i++) { const a = ln[i - 1], b = ln[i]; if (Math.abs(a[0] - b[0]) > 180) continue; pts.push(lonLat(a[0], a[1]), lonLat(b[0], b[1])); }
      const gg = new THREE.BufferGeometry().setFromPoints(pts); return new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); };
    raiz.add(linhas(mesh(countries, countries.objects.countries, (a, b) => a !== b), 0.1, 0xb8c4d4));
    const br = { type: 'GeometryCollection', geometries: countries.objects.countries.geometries.filter((x) => x.id === '076') };
    raiz.add(linhas(mesh(countries, br), 0.42, 0xc9dcf2));
    /* anéis orbitais discretos (inspiração em Saturno, sem planeta) */
    const anel = (rx, ry, inc, op, rot) => { const cur = new THREE.EllipseCurve(0, 0, rx, ry, 0, Math.PI * 2); const gg = new THREE.BufferGeometry().setFromPoints(cur.getPoints(240).map((p) => new THREE.Vector3(p.x, p.y, 0)));
      const l = new THREE.LineLoop(gg, new THREE.LineBasicMaterial({ color: 0xc9d6e6, transparent: true, opacity: op, depthWrite: false })); const piv = new THREE.Group(); piv.rotation.x = inc; piv.add(l); piv.userData = { rot, cur }; cena.add(piv); aneis.push(piv); return piv; };
    anel(128, 58, 0.5, 0.13, 0.012); anel(146, 70, 0.62, 0.07, -0.008); const a3 = anel(112, 48, 0.42, 0.05, 0.02);
    satelite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xdcecff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); satelite.scale.set(3.2, 3.2, 1); a3.add(satelite);

    new ResizeObserver(tamanho).observe(el); tamanho();
    ren.domElement.addEventListener('pointermove', (e) => { const r = ren.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); });
    ren.domElement.addEventListener('pointerleave', () => { mouse.set(-9, -9); });
    let baixo = null; ren.domElement.addEventListener('pointerdown', (e) => { baixo = [e.clientX, e.clientY]; });
    ren.domElement.addEventListener('pointerup', (e) => { if (baixo && Math.hypot(e.clientX - baixo[0], e.clientY - baixo[1]) < 5 && hover) { V.sel = hover; pintarDetalhe(); focarCidade(hover); } baixo = null; });
    ctl.addEventListener('start', () => { voo = null; });
    $('#vxMapMsg').remove(); pronto = true; enquadrar(V.regiao, true); marcadores(); ligar();
  }
  function tamanho() { if (!ren) return; const w = caixa.clientWidth, h = caixa.clientHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  function enquadrar(id, ja) {
    const r = REGIOES.find((x) => x.id === id) || REGIOES[0]; const [a, b, c, d] = r.caixa; const centro = lonLat((a + c) / 2, (b + d) / 2);
    const lado = Math.max(lonLat(c - a, 0).x / cam.aspect, lonLat(0, d - b).y) * (id === 'mundo' || id === 'XX' ? 0.5 : 0.6) * (cam.aspect < 1 ? 1.45 : 1); const dist = Math.max(22, lado / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    const destino = new THREE.Vector3(centro.x, centro.y - dist * 0.42, dist * 0.9);
    if (ja || reduz) { ctl.target.copy(centro); cam.position.copy(destino); ctl.update(); return; }
    voo = { t: 0, de: cam.position.clone(), ate: destino, alvoDe: ctl.target.clone(), alvoAte: centro };
    /* pontos da região escolhida acendem */
    const c2 = pontos.geometry.attributes.color; for (let i = 0; i < regiaoPonto.length; i++) { const on = id !== 'mundo' && id !== 'XX' && regiaoPonto[i] === id; const k = on ? 1.6 : 1; c2.array[i * 3] = coresBase[i * 3] * k; c2.array[i * 3 + 1] = coresBase[i * 3 + 1] * k; c2.array[i * 3 + 2] = coresBase[i * 3 + 2] * (on ? 1.75 : 1); } c2.needsUpdate = true;
  }
  function voar(id) { if (pronto) enquadrar(id); pintarVazio(); pintarDist(); }
  function focarCidade(nome) {
    const c = V.dados?.cidades.find((x) => x.cidade === nome); if (!pronto || !c?.pos) return; const p = lonLat(c.pos[1], c.pos[0]);
    const dist = 38; voo = { t: 0, de: cam.position.clone(), ate: new THREE.Vector3(p.x, p.y - dist * 0.42, dist * 0.9), alvoDe: ctl.target.clone(), alvoAte: p };
  }
  function marcadores() {
    if (!pronto) return; for (const m of marcas) raiz.remove(m); marcas = []; alvos = [];
    const d = V.dados; if (!d) return; const cam_ = V.camada; const cor = new THREE.Color(CAMADAS.find((x) => x.id === cam_).cor); const max = Math.max(1, ...d.cidades.map((c) => c[cam_]));
    for (const c of d.cidades) {
      if (!c.pos) continue; const v = c[cam_]; const p = lonLat(c.pos[1], c.pos[0]); const gr = new THREE.Group(); gr.position.copy(p); gr.userData = { cidade: c.cidade };
      const f = v ? Math.sqrt(v / max) : 0; const h = v ? 0.8 + f * 9 : 0;
      if (v) {
        const pil = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, h)]), new THREE.LineBasicMaterial({ color: cor, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
        gr.add(pil);
        const topo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: cor, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); topo.position.z = h; topo.scale.setScalar(0.7 + f * 0.9); gr.add(topo);
      }
      const base = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: v ? cor : new THREE.Color(0x6b7584), transparent: true, opacity: v ? 0.5 : 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
      base.scale.setScalar(v ? 1 + f * 3 : 0.8); gr.add(base); gr.userData.base = base;
      if (c.vendas) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.02, 48), new THREE.MeshBasicMaterial({ color: 0x5fcf8f, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); r.userData.pulso = true; gr.add(r); }
      const alvo = new THREE.Mesh(new THREE.SphereGeometry(1.9, 8, 8), new THREE.MeshBasicMaterial({ visible: false })); alvo.position.z = Math.max(1, h / 2); alvo.userData.cidade = c.cidade; gr.add(alvo); alvos.push(alvo);
      raiz.add(gr); marcas.push(gr);
    }
  }
  function quadro(t) {
    if (!rodando) return; requestAnimationFrame(quadro);
    if (voo) { voo.t = Math.min(1, voo.t + 0.016 / 1.2); const e = 1 - Math.pow(1 - voo.t, 3); cam.position.lerpVectors(voo.de, voo.ate, e); ctl.target.lerpVectors(voo.alvoDe, voo.alvoAte, e); if (voo.t >= 1) voo = null; }
    ctl.update();
    if (!reduz) { for (const a of aneis) a.rotation.z += a.userData.rot * 0.1; if (satelite) { const p = aneis[2].userData.cur.getPoint((t / 40000) % 1); satelite.position.set(p.x, p.y, 0); } }
    for (const m of marcas) for (const o of m.children) if (o.userData.pulso) { const s = 1 + ((t / 1400) % 1) * 1.6; o.scale.setScalar(s); o.material.opacity = 0.9 * (1 - ((t / 1400) % 1)); }
    raio.setFromCamera(mouse, cam); const hit = raio.intersectObjects(alvos, false)[0]; const novo = hit?.object.userData.cidade || null;
    if (novo !== hover) { hover = novo; ren.domElement.style.cursor = hover ? 'pointer' : ''; for (const m of marcas) { const on = m.userData.cidade === hover; m.scale.setScalar(on ? 1.35 : 1); } }
    dica(hit);
    ren.render(cena, cam);
  }
  function dica(hit) {
    const tip = $('#vxTip'); if (!hit || !V.dados) { tip.hidden = true; return; }
    const c = V.dados.cidades.find((x) => x.cidade === hover); const p = hit.object.getWorldPosition(new THREE.Vector3()).project(cam);
    tip.hidden = false; tip.style.left = ((p.x + 1) / 2) * caixa.clientWidth + 'px'; tip.style.top = ((1 - p.y) / 2) * caixa.clientHeight + caixa.offsetTop + 'px';
    tip.innerHTML = `<b>${esc(c.cidade)}${c.uf ? ' · ' + esc(c.uf) : ''}</b><span><i style="--c:#a9d4ff"></i>${num(c.encontradas)} encontradas</span><span><i style="--c:#e4e9f0"></i>${num(c.mensagens)} contatadas · ${num(c.respostas)} responderam</span><span><i style="--c:#5fcf8f"></i>${num(c.vendas)} ${c.vendas === 1 ? 'venda' : 'vendas'}</span>`;
  }
  function ligar() { if (pronto && V.visivel && !document.hidden && !rodando) { rodando = true; requestAnimationFrame(quadro); } }
  function desligar() { rodando = false; }
  return { iniciar, voar, marcadores, focarCidade, ligar, desligar };
})();

/* ------------------------------------------------------------ ciclo de vida: só trabalha com a aba visível */
function mostrar(v) {
  V.visivel = v === 'visao';
  if (!V.visivel) { Mapa.desligar(); clearInterval(V.timer); return; }
  if (!V.montado) montar();
  carregar(); clearInterval(V.timer); V.timer = setInterval(() => { if (!document.hidden) carregar(); }, 30000); Mapa.ligar();
}
document.addEventListener('lv:view', (e) => mostrar(e.detail));
document.addEventListener('visibilitychange', () => (document.hidden ? Mapa.desligar() : Mapa.ligar()));
addEventListener('resize', () => { clearTimeout(V.rs); V.rs = setTimeout(pintarGrafico, 150); });
mostrar((location.hash.match(/#\/(\w+)/) || [])[1] || 'visao');
