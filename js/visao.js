/* LeadSite V2 — Visão geral: mapa-múndi 3D da operação com os números reais dos robôs (GET /mapa).
   Nada aqui é inventado: sem robô ligado, o painel mostra que está sem dados.
   Desenho do mapa: js/dados/mundo.json (Natural Earth, domínio público). A luz azul só acende onde há dado da operação. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Number(n || 0).toLocaleString('pt-BR');
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const sem = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MERC = window.Cambio?.MERCADOS || { br: { id: 'br', nome: 'Brasil', curto: 'BR', moeda: 'BRL', porta: 3210, cfg: 'roboUrl' } };
const roboBase = (m = 'br') => { const M = MERC[m]; try { return (LV?.loadConfig?.()[M.cfg] || 'http://localhost:' + M.porta).replace(/\/$/, ''); } catch { return 'http://localhost:' + M.porta; } };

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
const globo = () => '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>';
const bandeira = (id) => {
  const s = (c) => `<svg class="vx-flag" viewBox="0 0 24 16" aria-hidden="true">${c}</svg>`;
  if (id === 'BR') return s('<rect width="24" height="16" fill="#1f9a4b"/><path d="M12 2 21.5 8 12 14 2.5 8z" fill="#f7d038"/><circle cx="12" cy="8" r="3.1" fill="#26408f"/>');
  if (id === 'PY') return s('<rect width="24" height="5.4" fill="#d0342f"/><rect y="5.3" width="24" height="5.4" fill="#f4f5f7"/><rect y="10.6" width="24" height="5.4" fill="#2a4aa0"/><circle cx="12" cy="8" r="1.7" fill="none" stroke="#5c8a4a" stroke-width=".8"/>');
  if (id === 'US') return s('<rect width="24" height="16" fill="#f4f5f7"/>' + [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect y="${(i * 2.46).toFixed(2)}" width="24" height="1.23" fill="#c23a42"/>`).join('') + '<rect width="10.5" height="8.6" fill="#2b4586"/>' + [1.8, 4.3, 6.8].flatMap((y) => [2, 5.2, 8.4].map((x) => `<circle cx="${x}" cy="${y}" r=".6" fill="#fff"/>`)).join(''));
  if (id === 'EU') return s('<rect width="24" height="16" fill="#2347a5"/>' + Array.from({ length: 12 }, (_, i) => `<circle cx="${(12 + 4.6 * Math.sin(i * Math.PI / 6)).toFixed(2)}" cy="${(8 - 4.6 * Math.cos(i * Math.PI / 6)).toFixed(2)}" r=".75" fill="#f7d038"/>`).join(''));
  return `<span class="vx-flag redonda" aria-hidden="true">${globo()}</span>`;
};
const REGIOES = [
  { id: 'mundo', nome: 'Mundo', caixa: [-164, -55, 178, 77] },
  { id: 'BR', nome: 'Brasil', caixa: [-74, -34, -34, 5.5] },
  { id: 'PY', nome: 'Paraguai', caixa: [-66, -30, -50, -17] },
  { id: 'US', nome: 'EUA', caixa: [-125, 24, -66, 50] },
  { id: 'EU', nome: 'Europa', caixa: [-11, 35, 32, 60] },
  { id: 'XX', nome: 'Outros', caixa: [-118, -55, -34, 33] },
];
const CAMADAS = [
  { id: 'encontradas', nome: 'Empresas encontradas', cor: '#a8c7ff' },
  { id: 'mensagens', nome: 'Mensagens enviadas', cor: '#eef2f8' },
  { id: 'vendas', nome: 'Vendas concluídas', cor: '#5fcf8f' },
];
const IC = {
  sobe: '<path d="M3.5 16.5 9 11l3.5 3.5L20.5 7"/><path d="M15 7h5.5v5.5"/>',
  aviao: '<path d="M20.5 3.5 10 14"/><path d="m20.5 3.5-6.6 17-3.9-6.5L3.5 10z"/>',
  selo: '<path d="M12 3 4.5 6v5.6c0 4.3 3.1 8 7.5 9.4 4.4-1.4 7.5-5.1 7.5-9.4V6z"/><path d="m8.8 11.8 2.3 2.3 4.2-4.6"/>',
  fala: '<path d="M20.5 11.8a8 8 0 0 1-11.7 7.1L4 20l1.2-4.5a8 8 0 1 1 15.3-3.7z"/>',
};
const CANAIS = { instagram: 'Instagram', whatsapp01: 'WhatsApp 01 (robô)', whatsapp02: 'WhatsApp 02 (TXT)' };
const nomeCanal = (k) => { const [m, c] = k.includes(':') ? k.split(':') : ['br', k]; return (m === 'br' ? '' : (MERC[m]?.curto || m.toUpperCase()) + ' · ') + (CANAIS[c] || c); };
/* projeção de Miller: a mesma proporção dos mapas de parede, sem achatar a Europa */
const K = 100 / 180;
const my = (lat) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * (lat * Math.PI / 180))) * 180) / Math.PI;
const lonLat = (lng, lat) => new THREE.Vector3(lng * K, my(lat) * K, 0);
const PERIODOS = [[7, 'Últimos 7 dias'], [30, 'Últimos 30 dias'], [90, 'Últimos 90 dias'], [0, 'Todo o período']];

const VENDIDO = [[7, '7D', 'Últimos 7 dias'], [30, '30D', 'Últimos 30 dias'], [90, '90D', 'Últimos 90 dias'], [0, 'Total', 'Desde o começo']];
const V = { vendido: (() => { const n = Number(localStorage.getItem('lv2_vendido_periodo') || 0); return VENDIDO.some(([d]) => d === n) ? n : 0; })(), dados: null, erro: '', regiao: 'mundo', camada: 'encontradas', metrica: 'encontradas', faixa: 30, periodo: 30, sel: null, lista: 'regioes', montado: false, visivel: false, timer: 0 };
window.VX = V;

/* ------------------------------------------------------------ estrutura da página */
function montar() {
  const el = $('#view-visao');
  el.innerHTML = `
  <div class="vx-fold" id="vxFold">
    <div class="vx-canvas" id="vxCanvas" aria-label="Mapa da operação"><div class="vx-loading" id="vxMapMsg"><span class="vx-spin"></span>Desenhando o mapa…</div></div>
    <div class="vx-tip" id="vxTip" hidden></div>
    <button class="vx-balao" id="vxBalao" hidden></button>
    <header class="vx-head"><p class="vx-marca"><i></i>Nexo Digital</p>
      <h1>Novas oportunidades <br>em todo o mundo.</h1>
      <p class="vx-lead" id="vxLead">Encontre, conecte e converta <br>seus próximos clientes.</p>
      <section class="vx-vend" aria-label="Dinheiro vendido"><div class="vx-vtop"><h2>Total vendido</h2><div class="vx-seg" id="vxVendSeg" role="group" aria-label="Período das vendas">${VENDIDO.map(([d, n, t]) => `<button data-v="${d}" title="${t}">${n}</button>`).join('')}</div></div>
        <b id="vxVend" aria-live="polite">—</b><p id="vxVendSub"></p></section></header>
    <div class="vx-chips vx-glass" id="vxRegioes" role="tablist" aria-label="Região do mapa"></div>
    <div class="vx-kpis" id="vxKpis"></div>
    <div class="vx-livre" id="vxLivre"><div class="vx-empty" id="vxRegEmpty" hidden></div>
      <div class="vx-layers" id="vxCamadas" role="group" aria-label="O que o mapa mostra"></div></div>
    <div class="vx-lado">
      <div class="vx-zoom" role="group" aria-label="Aproximação do mapa"><button data-z="1" aria-label="Aproximar">+</button><button data-z="-1" aria-label="Afastar">−</button></div>
      <section class="vx-dist vx-glass"><header><h2 id="vxDistTit">Distribuição por País</h2><button class="vx-link" id="vxVerMais" aria-expanded="false">Ver mais <span aria-hidden="true">→</span></button></header><div id="vxDist"></div></section>
      <aside class="vx-detail vx-glass" id="vxDetail" hidden></aside>
    </div>
    <section class="vx-growth vx-glass">
      <header><h2><svg viewBox="0 0 24 24" aria-hidden="true">${IC.sobe}</svg><span id="vxGTit">Crescimento de Leads</span></h2>
        <div class="vx-seg txt" id="vxMetricas" role="group" aria-label="O que o gráfico mostra"></div><div class="vx-seg" id="vxFaixas" role="group" aria-label="Período do gráfico"></div></header>
      <div class="vx-chart" id="vxChart"></div>
    </section>
    <section class="vx-sys vx-glass" id="vxSys"></section>
  </div>
  <div class="vx-grid">
    <div class="vx-duo" id="vxDuo"></div>
    <section class="vx-merc vx-glass" aria-label="Resultados por mercado"><header><h2>Resultados por mercado</h2><span class="vx-sub" id="vxCot"></span></header><div class="vx-mgrid" id="vxMerc"></div></section>
    <section class="vx-act vx-glass"><header><h2>Atividade comercial</h2><span class="vx-live"><i></i>ao vivo</span></header><ol class="vx-feed" id="vxFeed"></ol></section>
    <section class="vx-opp vx-glass"><header><h2>Oportunidades recentes</h2><a class="vx-link" href="#/pipeline">Abrir pipeline <span aria-hidden="true">→</span></a></header><ul class="vx-opps" id="vxOpps"></ul></section>
    <section class="vx-camp vx-glass"><header><h2>Campanhas e resultados</h2><span class="vx-sub">por canal</span></header><div id="vxCamp"></div></section>
  </div>
  <dialog class="vx-dlg vx-glass" id="vxDlg" aria-labelledby="vxDlgT"></dialog>`;
  $('#vxRegioes').innerHTML = REGIOES.map((r) => `<button role="tab" data-r="${r.id}">${bandeira(r.id)}${r.nome}</button>`).join('');
  $('#vxCamadas').innerHTML = CAMADAS.map((c) => `<button data-c="${c.id}" style="--c:${c.cor}"><i></i>${c.nome}</button>`).join('');
  $('#vxMetricas').innerHTML = [['encontradas', 'Leads'], ['mensagens', 'Mensagens'], ['respostas', 'Respostas'], ['vendas', 'Vendas']].map(([k, n]) => `<button data-m="${k}">${n}</button>`).join('');
  $('#vxFaixas').innerHTML = [[7, '7D'], [30, '30D'], [90, '90D'], [365, '1A']].map(([d, n]) => `<button data-f="${d}">${n}</button>`).join('');
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.r) irRegiao(b.dataset.r);
    if (b.dataset.c) { V.camada = b.dataset.c; pintarDist(); marcar(); Mapa.marcadores(); }
    if (b.dataset.m) { V.metrica = b.dataset.m; pintarGrafico(); marcar(); }
    if (b.dataset.f) { V.faixa = Number(b.dataset.f); pintarGrafico(); marcar(); }
    if (b.dataset.v) { V.vendido = Number(b.dataset.v); try { localStorage.setItem('lv2_vendido_periodo', V.vendido); } catch { /* sem espaço */ } pintarVendido(); }
    if (b.dataset.z) Mapa.zoom(Number(b.dataset.z));
    if (b.dataset.cid) irCidade(b.dataset.cid);
    if (b.dataset.fechar) { V.sel = null; pintarDetalhe(); }
    if (b.dataset.detalhes) abrirSistema();
    if (b.dataset.fim) $('#vxDlg').close();
    if (b.id === 'vxVerMais') { V.lista = V.lista === 'regioes' ? 'cidades' : 'regioes'; pintarDist(); }
    if (b.id === 'vxBalao' && b.dataset.reg) irRegiao(b.dataset.reg);
  });
  $('#vxDlg').addEventListener('click', (e) => { if (e.target.id === 'vxDlg') e.target.close(); });
  V.montado = true; marcar();
  Mapa.iniciar($('#vxCanvas')).catch((e) => { const m = $('#vxMapMsg'); if (m) m.innerHTML = 'Não deu para desenhar o mapa 3D neste navegador (' + esc(e.message) + '). Os números continuam na tela.'; });
}
function irRegiao(id) { V.regiao = id; V.sel = null; pintarDist(); pintarDetalhe(); pintarVazio(); marcar(); Mapa.voar(id); }
function irCidade(nome) { V.sel = nome; pintarDetalhe(); Mapa.focarCidade(nome); }
Object.assign(V, { irCidade, irRegiao, REGIOES, PERIODOS });
V.definirPeriodo = (n) => { V.periodo = n; V.faixa = n || 365; if (V.montado) { pintarKpis(); pintarGrafico(); marcar(); } };
function marcar() {
  const m = (sel, f, at) => document.querySelectorAll(sel).forEach((b) => { if (at) b.setAttribute(at, f(b)); else { b.classList.toggle('on', f(b)); b.setAttribute('aria-pressed', f(b)); } });
  m('#vxRegioes button', (b) => b.dataset.r === V.regiao, 'aria-selected'); m('#vxCamadas button', (b) => b.dataset.c === V.camada);
  m('#vxMetricas button', (b) => b.dataset.m === V.metrica); m('#vxFaixas button', (b) => Number(b.dataset.f) === V.faixa);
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
  const d = { geradoEm: base.geradoEm, hoje: base.hoje, sistema: base.sistema, totais: { encontradas: 0, qualificadas: 0, mensagens: 0, respostas: 0, vendas: 0 }, cidades: [], canais: {}, serie: [], atividade: [], oportunidades: [], porMercado: {}, seriePor: {} };
  const serie = new Map();
  for (const [m, x] of ok) {
    d.porMercado[m] = x.totais; d.seriePor[m] = x.serie;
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
  if (!V.montado) return; marcar(); pintarVendido();
  const d = V.dados;
  if (!d) {
    $('#vxLead').innerHTML = V.erro ? `${esc(V.erro)}. Ligue o robô neste computador para ver os números reais.` : 'Carregando os números <br>dos robôs…';
    pintarKpis(); pintarSistema(); Mapa.balao();
    const aviso = V.erro ? 'Sem dados agora. Confira se o robô está ligado e, se o navegador perguntar, permita o acesso à rede local.' : 'Carregando…';
    for (const s of ['#vxDist', '#vxChart', '#vxFeed', '#vxOpps', '#vxCamp']) { const el = $(s); if (el) el.innerHTML = `<p class="vx-none">${aviso}</p>`; } return;
  }
  $('#vxLead').innerHTML = 'Encontre, conecte e converta <br>seus próximos clientes.';
  pintarKpis(); pintarMercados(); pintarDist(); pintarGrafico(); pintarFeed(); pintarCampanhas(); pintarOpps(); pintarSistema(); pintarDetalhe(); pintarVazio(); Mapa.balao();
  document.dispatchEvent(new CustomEvent('lv:mapa'));
}
/* dinheiro vendido: vendas marcadas como Convertido no CRM, pela data em que foram marcadas, em reais pela cotação do dia. Nunca estima valor que falta. */
function pintarVendido() {
  const C = window.Cambio, el = $('#vxVend'); if (!C || !el) return;
  const n = V.vendido, ini = new Date(); ini.setHours(0, 0, 0, 0); ini.setDate(ini.getDate() - (n - 1));
  const dentro = (iso) => !n || (iso && new Date(iso) >= ini);
  const crm = Object.values(LV?.loadCRM?.() || {}), ganhos = crm.filter((l) => l.stage === 'convertido');
  const dataDe = (l) => (l.hist || []).filter((h) => h.stage === 'convertido').at(-1)?.at || l.pagoEm;
  const faltam = [...new Set(crm.filter((l) => l.stage === 'convertido' || l.pagamento === 'confirmado').map((l) => C.moedaDe(l)))].filter((m) => m !== 'BRL' && !C.taxas()[m]);
  if (faltam.length && !V.cotVend) { V.cotVend = 1; Promise.resolve(C.atualizar(faltam)).then(pintarVendido, () => {}); }
  let vendido = 0, recebido = 0, semValor = 0, semCot = 0;
  const noPeriodo = ganhos.filter((l) => dentro(dataDe(l)));
  for (const l of noPeriodo) { const v = Number(l.valor ?? l.valorPago ?? 0); if (!v) { semValor++; continue; } const x = C.brl(v, C.moedaDe(l)); if (x == null) semCot++; else vendido += x; }
  for (const l of crm) if (l.pagamento === 'confirmado' && dentro(l.pagoEm)) recebido += C.brl(Number(l.valorPago ?? l.valor ?? 0), C.moedaDe(l)) || 0;
  const semData = n ? ganhos.filter((l) => !dataDe(l)).length : 0, robo = n ? 0 : Math.max(0, (V.dados?.totais.vendas || 0) - ganhos.length);
  el.textContent = C.fmt(vendido, 'BRL');
  const vendas = (q) => q + (q === 1 ? ' venda' : ' vendas'), notas = [];
  if (semValor) notas.push(vendas(semValor) + ' sem valor no CRM'); if (semCot) notas.push(vendas(semCot) + ' aguardando cotação');
  if (semData) notas.push(vendas(semData) + ' sem data, só no Total'); if (robo) notas.push(vendas(robo) + ' no robô sem valor neste aparelho');
  $('#vxVendSub').innerHTML = `<em>${vendas(noPeriodo.length)}</em> · recebido ${C.fmt(recebido, 'BRL')}${notas.length ? `<small>${esc(notas.join(' · '))}</small>` : ''}`;
  for (const b of $('#vxVendSeg').children) { const on = Number(b.dataset.v) === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
}
window.addEventListener('lv:sync', () => { if (V.montado) pintarVendido(); });
/* soma do período escolhido no topo; variação contra o período anterior do mesmo tamanho (sem histórico anterior, mostra o ganho dos últimos 7 dias) */
function doPeriodo(k) {
  const d = V.dados, n = V.periodo, soma = (a) => a.reduce((x, y) => x + (y[k] || 0), 0), s7 = soma(serieDias(7));
  if (!n) return { v: d.totais[k], em7: s7 };
  const dois = serieDias(n * 2), v = soma(dois.slice(n)), antes = soma(dois.slice(0, n));
  return { v, em7: s7, var: antes ? Math.round(((v - antes) / antes) * 100) : null };
}
function pintarKpis() {
  const d = V.dados, faixa = PERIODOS.find(([n]) => n === V.periodo)?.[1].toLowerCase();
  const card = (o) => `<article class="vx-kpi vx-glass${d ? '' : ' is-off'}"><span class="vx-ic${o.mascara ? ' mascara' : ''}">${o.mascara ? '<img src="img/mascara.webp" alt="" width="46" height="46">' : `<svg viewBox="0 0 24 24" aria-hidden="true">${o.ic}</svg>`}</span><div><p>${o.nome}</p><b>${o.v}</b>${o.d || ''}</div>${o.s || ''}</article>`;
  const N = [['encontradas', 'Leads Encontrados', IC.sobe], ['mensagens', 'Mensagens Enviadas', IC.aviao]];
  if (!d) { $('#vxKpis').innerHTML = N.map(([, nome, ic]) => card({ nome, ic, v: '—' })).join('') + card({ nome: 'Conversões', mascara: 1, v: '—' }); $('#vxDuo').innerHTML = card({ nome: 'Empresas Qualificadas', ic: IC.selo, v: '—' }) + card({ nome: 'Respostas Recebidas', ic: IC.fala, v: '—' }); return; }
  const delta = (p) => p.var != null ? `<em class="${p.var >= 0 ? 'up' : 'down'}" title="contra o período anterior do mesmo tamanho">${p.var >= 0 ? '↑ +' : '↓ '}${num(p.var)}%</em>` : p.em7 ? `<em class="up" title="entraram nos últimos 7 dias">↑ +${num(p.em7)} <small>· 7 dias</small></em>` : '<em title="sem registro nos últimos 7 dias">0 em 7 dias</em>';
  const linha = (k) => sparkline(acumula(serieDias(Math.min(V.periodo || 90, 90)), k));
  const um = ([k, nome, ic]) => { const p = doPeriodo(k); return card({ nome, ic, v: num(p.v), d: delta(p), s: linha(k) }); };
  const m = doPeriodo('mensagens'), v = doPeriodo('vendas'), t = pct(v.v, m.v);
  $('#vxKpis').innerHTML = N.map(um).join('') + card({ nome: 'Conversões', mascara: 1, v: t.toLocaleString('pt-BR') + '%', d: `<em class="${v.v ? 'up' : ''}">${num(v.v)} ${v.v === 1 ? 'venda' : 'vendas'}</em>`, s: linha('vendas') });
  $('#vxKpis').setAttribute('aria-label', 'Indicadores: ' + faixa);
  const q = d.totais.qualificadas;
  $('#vxDuo').innerHTML = card({ nome: 'Empresas Qualificadas', ic: IC.selo, v: num(q), d: `<em>${pct(q, d.totais.encontradas).toLocaleString('pt-BR')}% das encontradas</em>` }) + um(['respostas', 'Respostas Recebidas', IC.fala]);
}
const acumula = (s, k) => { let a = 0; return s.map((x) => (a += x[k] || 0)); };
function sparkline(vals) {
  const max = Math.max(1, ...vals), w = 88, h = 40, passo = Math.max(1, Math.ceil(vals.length / 12)), v = vals.filter((_, i) => i % passo === 0 || i === vals.length - 1), st = (w - 4) / (v.length - 1 || 1);
  const p = v.map((y, i) => [1 + i * st, h - 4 - (y / max) * (h - 9)]), c = curvaDe(p), f = p[p.length - 1];
  return `<svg class="vx-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${c} L${f[0]} ${h} L1 ${h}Z" class="a"/><path d="${c}" class="l"/><circle cx="${f[0]}" cy="${f[1]}" r="1.8"/></svg>`;
}
/* curva que nunca passa do valor real */
function curvaDe(p) { return p.map((q, i) => { if (!i) return `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`; const a = p[i - 1], cx = ((a[0] + q[0]) / 2).toFixed(1); return `C${cx} ${a[1].toFixed(1)} ${cx} ${q[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }).join(' '); }
function porRegiao(k) { const por = { BR: 0, PY: 0, US: 0, EU: 0, XX: 0 }; for (const c of V.dados?.cidades || []) por[['BR', 'PY', 'US', 'EU'].includes(c.pais) ? c.pais : 'XX'] += c[k] || 0; return por; }
function pintarDist() {
  const d = V.dados; if (!d) return;
  const cam = V.camada, nomeCam = CAMADAS.find((c) => c.id === cam).nome.toLowerCase(), bt = $('#vxVerMais'), cidades = V.lista === 'cidades';
  bt.innerHTML = cidades ? '<span aria-hidden="true">←</span> Países' : 'Ver mais <span aria-hidden="true">→</span>'; bt.setAttribute('aria-expanded', cidades);
  $('#vxDistTit').textContent = cidades ? (V.regiao === 'mundo' ? 'Cidades' : 'Cidades · ' + REGIOES.find((r) => r.id === V.regiao).nome) : 'Distribuição por País'; $('#vxDistTit').title = nomeCam;
  if (!cidades) {
    const por = porRegiao(cam), t = Object.values(por).reduce((a, b) => a + b, 0) || 1;
    $('#vxDist').innerHTML = `<ul class="vx-bars">${REGIOES.filter((r) => r.id !== 'mundo').map((r) => { const v = por[r.id], p = pct(v, t); return `<li class="${v ? '' : 'zero'}"><button class="n" data-r="${r.id}" title="${num(v)} ${esc(nomeCam)}">${bandeira(r.id)}${r.nome}</button><span class="bar${cam === 'vendas' ? ' win' : ''}"><i style="width:${v ? Math.max(3, p) : 0}%"></i></span><b>${v && p < 0.1 ? '<0,1' : p.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%</b></li>`; }).join('')}</ul>`;
    return;
  }
  const top = d.cidades.filter(naRegiao).filter((c) => c[cam]).sort((a, b) => b[cam] - a[cam]), max = Math.max(1, ...top.map((c) => c[cam]));
  $('#vxDist').innerHTML = top.length ? `<ul class="vx-bars cities">${top.map((c) => `<li><button class="n" data-cid="${esc(c.cidade)}" title="${esc(c.cidade)}">${esc(c.cidade)}</button><span class="bar${cam === 'vendas' ? ' win' : ''}"><i style="width:${(c[cam] / max) * 100}%"></i></span><b>${num(c[cam])}</b></li>`).join('')}</ul>` : `<p class="vx-none">Nenhum registro de ${esc(nomeCam)} aqui ainda.</p>`;
}
function pintarGrafico() {
  if (!V.dados) return;
  const el = $('#vxChart'), k = V.metrica, cru = serieDias(V.faixa), nomes = { encontradas: 'leads', mensagens: 'mensagens', respostas: 'respostas', vendas: 'vendas' };
  $('#vxGTit').textContent = { encontradas: 'Crescimento de Leads', mensagens: 'Mensagens Enviadas', respostas: 'Respostas Recebidas', vendas: 'Vendas Concluídas' }[k];
  /* a linha soma dia a dia: começa no que já existia antes do período */
  const ini = V.dados.serie.filter((x) => x.dia < cru[0].dia).reduce((a, x) => a + (x[k] || 0), 0);
  /* período longo: agrupa os dias para a linha respirar */
  const g = V.faixa > 90 ? 14 : V.faixa > 30 ? 4 : V.faixa > 7 ? 2 : 1, s = []; for (let i = cru.length; i > 0; i -= g) s.unshift(cru.slice(Math.max(0, i - g), i));
  let ac = ini; const pto = s.map((b) => { const n = b.reduce((a, x) => a + x[k], 0); ac += n; return { de: b[0].dia, ate: b[b.length - 1].dia, n, ac }; });
  const W = el.clientWidth || 800, H = el.clientHeight || 150, pt = 26, pb = 20, topo = Math.max(1, ...pto.map((p) => p.ac)) * 1.04, base = ini * 0.9;
  const X = (i) => 1 + (i * (W - 2)) / (pto.length - 1 || 1), Y = (v) => pt + (1 - (v - base) / (topo - base || 1)) * (H - pt - pb), pts = pto.map((p, i) => [X(i), Y(p.ac)]), curva = curvaDe(pts), win = k === 'vendas';
  const dm = (x) => x.slice(8, 10) + '/' + x.slice(5, 7), cada = Math.max(1, Math.ceil(pto.length / Math.max(3, Math.floor(W / 120)))), colunas = pto.map((_, i) => i).filter((i) => i % cada === 0);
  const total = pto.reduce((a, p) => a + p.n, 0); let melhor = 0; pto.forEach((p, i) => { if (p.n > pto[melhor].n) melhor = i; });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="vx-line${win ? ' win' : ''}" role="img" aria-label="${nomes[k]} somando dia a dia nos últimos ${V.faixa} dias: ${num(total)} no período">
    <defs><linearGradient id="vxArea" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity=".05"/><stop offset="1" stop-color="currentColor" stop-opacity=".28"/></linearGradient><linearGradient id="vxQueda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient><mask id="vxM"><rect width="${W}" height="${H}" fill="url(#vxQueda)"/></mask></defs>
    <g class="grid">${[0, 1 / 3, 2 / 3, 1].map((f) => `<line x1="0" x2="${W}" y1="${pt + f * (H - pt - pb)}" y2="${pt + f * (H - pt - pb)}"/>`).join('')}${colunas.map((i) => `<line x1="${X(i)}" x2="${X(i)}" y1="${pt}" y2="${H - pb}"/>`).join('')}</g>
    <g class="ax">${colunas.map((i) => `<text x="${X(i)}" y="${H - 4}" text-anchor="${i ? 'middle' : 'start'}">${dm(pto[i].ate)}</text>`).join('')}</g>
    <path class="area" mask="url(#vxM)" d="${curva} L${X(pto.length - 1)} ${H - pb} L${X(0)} ${H - pb}Z" fill="url(#vxArea)"/><path class="ln brilho" d="${curva}"/><path class="ln" d="${curva}"/>
    ${pts.map((p, i) => (pto[i].n ? `<circle class="no" cx="${p[0]}" cy="${p[1]}" r="2"/>` : '')).join('')}<line class="cross" y2="${H - pb}"/><circle class="dot" r="5.5"/></svg><div class="vx-ctip"></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.vx-ctip'), cr = svg.querySelector('.cross'), dot = svg.querySelector('.dot');
  const marca = (i) => {
    const [x, y] = pts[i], p = pto[i]; cr.setAttribute('x1', x); cr.setAttribute('x2', x); cr.setAttribute('y1', y); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
    tip.innerHTML = `<i></i><b>+${num(p.n)}</b><small>${p.de === p.ate ? dm(p.ate) : dm(p.de) + ' a ' + dm(p.ate)} · total ${num(p.ac)}</small>`;
    const m = tip.offsetWidth / 2 + 2; tip.style.left = Math.min(W - m, Math.max(m, x)) + 'px'; tip.style.top = y + 'px'; tip.classList.toggle('baixo', y < 44);
  };
  const padrao = total ? melhor : pto.length - 1; marca(padrao);
  svg.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(); marca(Math.max(0, Math.min(pto.length - 1, Math.round(((e.clientX - r.left) / r.width) * (pto.length - 1))))); });
  svg.addEventListener('pointerleave', () => marca(padrao));
}
function linhasSistema() {
  const d = V.dados, s = d?.sistema; if (!d || V.erro) return [['Robôs', 'sem resposta', false]];
  return [['Robô Brasil', V.robos?.br ? 'ligado' : 'desligado', !!V.robos?.br], ['WhatsApp 01', s.conectado ? (s.pausado ? 'pausado' : 'conectado') : 'desconectado', s.conectado && !s.pausado], ...Object.keys(MERC).filter((m) => m !== 'br').map((m) => [MERC[m].nome, V.robos?.[m] ? 'ligado' : 'desligado', !!V.robos?.[m]]), ['Envios hoje pelo WhatsApp 01', num(s.enviadosHoje), true], ['Último envio', s.ultimoEnvio ? quando(s.ultimoEnvio) : '—', true]];
}
function pintarSistema() {
  const d = V.dados, s = d?.sistema, vivo = Object.values(V.robos || {}).filter(Boolean).length, ok = !!d && !V.erro && vivo > 0, bem = ok && s.conectado && !s.pausado;
  const t = !d && !V.erro ? 'Conectando' : bem ? 'Sistema Ativo' : ok ? 'Sistema com pendência' : 'Sistema offline';
  const txt = !d && !V.erro ? 'Buscando os robôs neste computador.' : ok ? `${vivo} ${vivo === 1 ? 'robô ligado' : 'robôs ligados'}. Números das ${new Date(d.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : d ? 'Mostrando os últimos números salvos.' : 'Ligue o robô para ver os dados reais.';
  $('#vxSys').innerHTML = `<span class="vx-dotst ${bem ? 'ok' : 'off'}" title="${esc(t)}"></span><div class="vx-radar" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="32" class="a"/><circle cx="40" cy="40" r="22" class="b"/><circle cx="40" cy="40" r="32" class="c"/><circle cx="40" cy="40" r="22" class="d"/><path d="M40 3v9M40 68v9M3 40h9M68 40h9"/><circle cx="40" cy="40" r="11" class="e"/><circle cx="40" cy="40" r="6" class="f"/></svg></div>
    <div class="vx-sys-b"><h2>${t}</h2><p>${esc(txt)}</p></div><button class="vx-pil" data-detalhes="1">Ver detalhes <span aria-hidden="true">→</span></button>`;
  if ($('#vxDlg').open) abrirSistema();
}
function abrirSistema() {
  const g = $('#vxDlg');
  g.innerHTML = `<button class="vx-x" data-fim="1" aria-label="Fechar">×</button><h2 id="vxDlgT">Detalhes do sistema</h2><dl class="vx-dls">${linhasSistema().map(([k, v, bom]) => `<div><dt>${esc(k)}</dt><dd class="${bom ? '' : 'bad'}">${esc(v)}</dd></div>`).join('')}</dl><p class="vx-sub">Os números se atualizam sozinhos a cada 30 segundos enquanto esta tela está aberta.</p>`;
  if (!g.open) g.showModal();
}
/* resultados por mercado: contatos e respostas vêm dos robôs; fechado e recebido vêm do CRM do app, na moeda de cada venda, com total em R$ */
function pintarMercados() {
  const crm = Object.values((LV?.loadCRM?.()) || {}); const C = window.Cambio; if (!C) return;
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
  let ren, cena, cam, ctl, raiz, atlas, luzCv, luzTex, luzM, marcas = [], alvos = [], sats = [], voo = null, hover = null, pronto = false, rodando = false, caixa, ancora = null, meio = false;
  const raio = new THREE.Raycaster(), mouse = new THREE.Vector2(-9, -9), incl = { x: 0, y: 0 };
  const TOPO = 84, BASE = -57, yT = my(TOPO), yB = my(BASE), leve = matchMedia('(max-width:760px)').matches;
  const TW = leve ? 2048 : 4096, TH = Math.round((TW * (yT - yB)) / 360), E = TW / 4096;
  const px = (lng) => ((lng + 180) / 360) * TW, py = (lat) => ((yT - my(Math.max(BASE, Math.min(TOPO, lat)))) / (yT - yB)) * TH;
  const bola = (n, rgb, ps) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (const [p, a] of ps) r.addColorStop(p, `rgba(${rgb},${a})`); g.fillStyle = r; g.fillRect(0, 0, n, n); return c; };
  const tex = new THREE.CanvasTexture(bola(64, '255,255,255', [[0, 1], [.18, .75], [.45, .16], [1, 0]]));
  const pincel = (rgb) => bola(48, rgb, [[0, 1], [.16, .7], [.42, .14], [1, 0]]);
  const tela = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return c; };
  /* o arquivo guarda cada ponto como diferença do anterior, em décimos de grau */
  function tracar(g, ln) { let x = 0, y = 0, ant = null; for (let i = 0; i < ln.length; i += 2) { x += ln[i]; y += ln[i + 1]; const X = px(x / 10), Y = py(y / 10); if (ant === null || Math.abs(X - ant) > TW / 2) g.moveTo(X, Y); else g.lineTo(X, Y); ant = X; } }
  const caminho = (g, partes) => { g.beginPath(); for (const a of partes) { tracar(g, a); g.closePath(); } };

  function desenharTerra() {
    const c = tela(), g = c.getContext('2d'), todos = Object.values(atlas.paises).flat();
    const solo = g.createLinearGradient(0, 0, 0, TH); solo.addColorStop(0, '#23262f'); solo.addColorStop(.45, '#1e2129'); solo.addColorStop(1, '#181a21'); caminho(g, todos); g.fillStyle = solo; g.fill('evenodd');
    /* relevo: manchas suaves só por cima da terra */
    g.save(); g.clip('evenodd'); let sem_ = 7; const r = () => ((sem_ = (sem_ * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) { const x = r() * TW, y = r() * TH, w = (20 + r() * 110) * E, cl = r() > .5, gr = g.createRadialGradient(x, y, 0, x, y, w); gr.addColorStop(0, cl ? 'rgba(150,165,190,.055)' : 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - w, y - w, w * 2, w * 2); }
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 12 * E; caminho(g, todos); g.stroke(); g.restore();
    g.strokeStyle = 'rgba(150,165,190,.34)'; g.lineWidth = 1.3 * E; caminho(g, todos); g.stroke();
    g.strokeStyle = 'rgba(140,155,180,.2)'; g.lineWidth = E; g.beginPath(); for (const l of atlas.fronteiras) tracar(g, l); g.stroke();
    /* cidades do mundo: luz fria e fraca, com fios entre as vizinhas */
    const ci = []; for (const [k, v] of Object.entries(atlas.cidades)) for (let i = 0; i < v.length; i += 3) ci.push([px(v[i] / 10), py(v[i + 1] / 10), v[i + 2] / 10, k]);
    atlas.pts = ci; const gr = ci.filter((x) => x[2] >= 5.2); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(150,180,230,.075)'; g.lineWidth = .9 * E; g.beginPath();
    for (const a of gr) { const v = []; for (const b of gr) { const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; if (d > 4 && d < (62 * E) ** 2) v.push([d, b]); } v.sort((m, n) => m[0] - n[0]); for (const [, b] of v.slice(0, 2)) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } } g.stroke();
    const p = pincel('190,208,240'); for (const [x, y, w] of ci) { const f = Math.max(0, w - 3.6) / 3.8, t = (2.6 + f * 15) * E; g.globalAlpha = .16 + f * .5; g.drawImage(p, x - t / 2, y - t / 2, t, t); }
    return c;
  }
  function silhueta(cor) { const c = document.createElement('canvas'); c.width = TW / 2; c.height = TH / 2; const g = c.getContext('2d'); g.scale(.5, .5); caminho(g, Object.values(atlas.paises).flat()); g.fillStyle = cor; g.fill('evenodd'); return c; }
  /* país de cada cidade da operação, pelo contorno, para acender o país certo */
  function paisDe(c) {
    const ch = c.pos.join(); atlas.iso ??= {}; if (ch in atlas.iso) return atlas.iso[ch]; const X = c.pos[1] * 10, Y = c.pos[0] * 10; let perto = null, dm = 1e9;
    for (const [k, ps] of Object.entries(atlas.paises)) for (const ln of ps) {
      let x = 0, y = 0, ax, ay, fx, fy, dentro = false; const passo = (bx, by) => { if ((ay > Y) !== (by > Y) && X < ((bx - ax) * (Y - ay)) / (by - ay) + ax) dentro = !dentro; };
      for (let i = 0; i < ln.length; i += 2) { x += ln[i]; y += ln[i + 1]; const d = (x - X) ** 2 + (y - Y) ** 2; if (d < dm) { dm = d; perto = k; } if (i) passo(x, y); else { fx = x; fy = y; } ax = x; ay = y; }
      passo(fx, fy); if (dentro) return (atlas.iso[ch] = k);
    }
    return (atlas.iso[ch] = dm < 400 ? perto : null);
  }
  /* luz azul: só nos países com registro na camada escolhida, mais forte onde há mais */
  function acender() {
    const g = luzCv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, TW, TH); luzTex.needsUpdate = true; const d = V.dados; if (!d) return;
    const k = V.camada, por = {}; for (const c of d.cidades) if (c.pos && c[k]) { const p = paisDe(c); if (p) por[p] = (por[p] || 0) + c[k]; }
    const max = Math.max(1, ...Object.values(por)), rgb = k === 'vendas' ? '95,214,150' : k === 'mensagens' ? '190,206,236' : '82,134,255', claro = k === 'vendas' ? '190,255,220' : '190,214,255', p = pincel(rgb), p2 = pincel(claro); g.lineJoin = 'round';
    for (const [iso, v] of Object.entries(por)) {
      const f = .34 + .66 * Math.sqrt(v / max); caminho(g, atlas.paises[iso]); g.fillStyle = `rgba(${rgb},${.07 + f * .1})`; g.fill('evenodd');
      g.save(); g.shadowColor = `rgba(${rgb},${f})`; g.shadowBlur = 26 * E; g.strokeStyle = `rgba(${claro},${f * .78})`; g.lineWidth = (1 + f * 1.5) * E; g.stroke(); g.shadowBlur = 9 * E; g.stroke();
      if (atlas.estados[iso]) { g.strokeStyle = `rgba(${claro},${f * .8})`; g.lineWidth = 1.5 * E; g.beginPath(); for (const l of atlas.estados[iso]) tracar(g, l); g.stroke(); } g.restore();
      g.globalCompositeOperation = 'lighter';
      for (const [x, y, w, pk] of atlas.pts) if (pk === iso) { const z = Math.max(0, w - 3.6) / 3.6, t = (12 + z * 74 * f) * E, q = (2.5 + z * 9) * E; g.globalAlpha = (.22 + z * .5) * f; g.drawImage(p, x - t / 2, y - t / 2, t, t); g.globalAlpha = .75 * f; g.drawImage(p2, x - q / 2, y - q / 2, q, q); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    g.globalCompositeOperation = 'lighter'; const mc = Math.max(1, ...d.cidades.map((c) => c[k]));
    for (const c of d.cidades) if (c.pos && c[k]) { const f = Math.sqrt(c[k] / mc), t = (70 + f * 210) * E; g.globalAlpha = .34 + f * .5; g.drawImage(p, px(c.pos[1]) - t / 2, py(c.pos[0]) - t / 2, t, t); }
    g.globalAlpha = 1;
  }

  async function iniciar(el) {
    caixa = el; atlas = await fetch('js/dados/mundo.json').then((r) => { if (!r.ok) throw Error('arquivo do mapa não abriu'); return r.json(); });
    ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.setClearColor(0x000000, 0); el.appendChild(ren.domElement);
    cena = new THREE.Scene(); cam = new THREE.PerspectiveCamera(28, 1, 0.5, 2000); cam.up.set(0, 0, 1);
    ctl = new OrbitControls(cam, ren.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, minDistance: 20, maxDistance: 600, minPolarAngle: 0.02, maxPolarAngle: 1.1, rotateSpeed: 0.5, panSpeed: 0.8, screenSpacePanning: true, enableZoom: false, minAzimuthAngle: -0.7, maxAzimuthAngle: 0.7 });
    ren.domElement.style.touchAction = 'pan-y'; raiz = new THREE.Group(); cena.add(raiz);
    const geo = new THREE.PlaneGeometry(360 * K, (yT - yB) * K), cy = ((yT + yB) / 2) * K, an = ren.capabilities.getMaxAnisotropy();
    const plano = (cv, z, o = {}) => { const t = cv.isTexture ? cv : new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, ...o })); m.position.set(0, cy, z); m.renderOrder = z * 10 + 50; raiz.add(m); return m; };
    /* espessura: camadas escuras embaixo da terra dão volume quando o mapa inclina */
    const s1 = new THREE.CanvasTexture(silhueta('#08090c')); for (const z of [-1.6, -1.25, -.9, -.55]) plano(s1, z); plano(silhueta('#2b313c'), -.22, { opacity: .9 });
    plano(desenharTerra(), 0); luzCv = tela(); luzM = plano(luzCv, .12, { blending: THREE.AdditiveBlending }); luzTex = luzM.material.map;
    /* anéis orbitais discretos (inspiração em Saturno, sem planeta) */
    const anel = (rx, ry, rot, ix, op, pts) => {
      const cur = new THREE.EllipseCurve(0, 0, rx, ry, 0, Math.PI * 2), gg = new THREE.BufferGeometry().setFromPoints(cur.getPoints(260).map((p) => new THREE.Vector3(p.x, p.y, 0)));
      const pv = new THREE.Group(); pv.position.set(4, 8, -2.4); pv.rotation.set(ix, 0, rot); pv.add(new THREE.LineLoop(gg, new THREE.LineBasicMaterial({ color: 0xb9ccec, transparent: true, opacity: op, depthWrite: false }))); raiz.add(pv);
      for (const [t0, tam, v] of pts) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xd6e4ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(tam); pv.add(s); const o = { s, cur, t0, v }; posSat(o, 0); sats.push(o); }
    };
    anel(106, 60, 0, 0, .17, [[.68, 3.4, 1], [.41, 1.8, 1]]); anel(118, 47, -.16, .1, .1, [[.1, 2, -.7]]); anel(92, 68, .3, -.06, .055, [[.8, 1.5, .5]]);

    $('#vxMapMsg').remove(); pronto = true; tamanho(); marcadores(); enquadrar(V.regiao, true);
    new ResizeObserver(() => { tamanho(); if (!voo) enquadrar(V.sel ? null : V.regiao, true); }).observe(el);
    const cv = ren.domElement;
    cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); });
    cv.addEventListener('pointerleave', () => { mouse.set(-9, -9); });
    cv.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? .5 : -.5); }, { passive: false });
    let baixo = null; cv.addEventListener('pointerdown', (e) => { baixo = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', (e) => { if (baixo && Math.hypot(e.clientX - baixo[0], e.clientY - baixo[1]) < 5 && hover) irCidade(hover); baixo = null; });
    ctl.addEventListener('start', () => { voo = null; }); el.classList.add('pronto'); ligar();
  }
  const posSat = (o, t) => { const p = o.cur.getPoint((((t / 60000) * o.v + o.t0) % 1 + 1) % 1); o.s.position.set(p.x, p.y, 0); };
  function tamanho() { const w = caixa.clientWidth, h = caixa.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  /* área livre entre os cartões: o mapa é centralizado nela */
  function livre(mundo) {
    const b = caixa.getBoundingClientRect(), l = $('#vxLivre').getBoundingClientRect(); if (innerWidth < 1180) return { x: l.left - b.left, y: l.top - b.top, w: l.width, h: l.height - 34 };
    const g = $('.vx-growth').getBoundingClientRect(), c = $('#vxRegioes').getBoundingClientRect(), y = mundo ? 0 : c.bottom - b.top + 8, x = l.left - b.left;
    return { x: x - (mundo ? 26 : 0), y, w: mundo ? b.width - x - 6 : l.width, h: g.top - b.top - y - 34 };
  }
  function caixaDe(id) {
    const r = REGIOES.find((x) => x.id === id) || REGIOES[0]; if (id !== 'XX') return r.caixa; const cs = (V.dados?.cidades || []).filter((c) => c.pos && !['BR', 'PY', 'US', 'EU'].includes(c.pais)); if (!cs.length) return r.caixa;
    const lo = cs.map((c) => c.pos[1]), la = cs.map((c) => c.pos[0]); return [Math.min(...lo) - 8, Math.max(-55, Math.min(...la) - 8), Math.max(...lo) + 8, Math.min(75, Math.max(...la) + 8)];
  }
  function alvoDe(cx, id) {
    const a = lonLat(cx[0], cx[1]), b = lonLat(cx[2], cx[3]), mundo = id === 'mundo', f = livre(mundo), H = caixa.clientHeight, W = caixa.clientWidth; cam.setViewOffset(W, H, -(f.x + f.w / 2 - W / 2), -(f.y + f.h / 2 - H / 2), W, H);
    const un = Math.max((b.x - a.x) / f.w, (b.y - a.y) / f.h) * (mundo ? 1 : 1.06), dist = Math.max(24, (un * H) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)))), inc = mundo ? .16 : .5, c = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
    return { c, p: new THREE.Vector3(c.x, c.y - dist * Math.sin(inc), dist * Math.cos(inc)) };
  }
  function enquadrar(id, ja) { if (!id || !caixa.clientWidth) return; const { c, p } = alvoDe(caixaDe(id), id); if (ja || reduz) { ctl.target.copy(c); cam.position.copy(p); ctl.update(); voo = null; return; } voo = { t: 0, de: cam.position.clone(), ate: p, alvoDe: ctl.target.clone(), alvoAte: c }; }
  function voar(id) { if (pronto) { enquadrar(id); balao(); } }
  function zoom(s) { if (!pronto) return; const d = cam.position.clone().sub(ctl.target), n = Math.max(22, Math.min(560, d.length() * (s > 0 ? 1 - .28 * s : 1 - .4 * s))); voo = { t: 0, de: cam.position.clone(), ate: ctl.target.clone().add(d.setLength(n)), alvoDe: ctl.target.clone(), alvoAte: ctl.target.clone(), curto: 1 }; }
  function focarCidade(nome) { const c = V.dados?.cidades.find((x) => x.cidade === nome); if (!pronto || !c?.pos) return; const { c: alvo, p } = alvoDe([c.pos[1] - 13, c.pos[0] - 9, c.pos[1] + 13, c.pos[0] + 9], 'cidade'); voo = { t: 0, de: cam.position.clone(), ate: p, alvoDe: ctl.target.clone(), alvoAte: alvo }; }
  function marcadores() {
    if (!pronto) return; for (const m of marcas) raiz.remove(m); marcas = []; alvos = []; acender();
    const d = V.dados; if (!d) return; const k = V.camada, cor = new THREE.Color(CAMADAS.find((x) => x.id === k).cor), max = Math.max(1, ...d.cidades.map((c) => c[k]));
    for (const c of d.cidades) {
      if (!c.pos) continue; const v = c[k], gr = new THREE.Group(), f = v ? Math.sqrt(v / max) : 0; gr.position.copy(lonLat(c.pos[1], c.pos[0])); gr.position.z = .2; gr.userData = { cidade: c.cidade };
      const sp = (t, op, z, cr) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: cr, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.z = z; s.scale.setScalar(t); s.renderOrder = 90; gr.add(s); };
      if (v) { const h = .6 + f * 3.2, l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, h)]), new THREE.LineBasicMaterial({ color: cor, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); l.renderOrder = 80; gr.add(l); sp(1.5 + f * 2, 1, h, 0xffffff); sp(1.2 + f * 1.4, .8, 0, cor); } else sp(.9, .35, 0, 0x8a96aa);
      if (c.vendas) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.02, 48), new THREE.MeshBasicMaterial({ color: 0x5fcf8f, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); r.userData.pulso = true; r.renderOrder = 95; gr.add(r); }
      const alvo = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 8), new THREE.MeshBasicMaterial({ visible: false })); alvo.userData.cidade = c.cidade; gr.add(alvo); alvos.push(alvo); raiz.add(gr); marcas.push(gr);
    }
    balao();
  }
  /* balão: a região com mais registros (ou a escolhida), preso à cidade mais a leste dela */
  function balao() {
    const b = $('#vxBalao'), d = V.dados, k = V.camada; if (!b) return; ancora = null; b.hidden = true; if (!d || !pronto) return;
    const por = porRegiao(k), id = V.regiao !== 'mundo' ? V.regiao : Object.entries(por).sort((x, y) => y[1] - x[1])[0][0], n = por[id]; if (!n) return;
    const cs = d.cidades.filter((c) => c.pos && c[k] && (id === 'XX' ? !['BR', 'PY', 'US', 'EU'].includes(c.pais) : c.pais === id)).sort((x, y) => y.pos[1] - x.pos[1]); if (!cs.length) return;
    ancora = lonLat(cs[0].pos[1], cs[0].pos[0]); const s = id === 'BR' ? d.seriePor?.br : null; let v = '';
    if (s) { const i7 = serieDias(7).map((x) => x.dia), g = s.filter((x) => i7.includes(x.dia)).reduce((a, x) => a + (x[k] || 0), 0); if (g) v = `<em>↑ +${num(g)} em 7 dias</em>`; }
    b.dataset.reg = id; b.innerHTML = `${bandeira(id)}<span><b>${REGIOES.find((r) => r.id === id).nome}</b><small>${num(n)} ${k === 'encontradas' ? (n === 1 ? 'lead' : 'leads') : k === 'mensagens' ? (n === 1 ? 'mensagem' : 'mensagens') : n === 1 ? 'venda' : 'vendas'} ${v}</small></span>`; b.hidden = false;
  }
  function quadro(t) {
    if (!rodando) return; requestAnimationFrame(quadro); if (!voo && mouse.x < -2 && (meio = !meio)) return; /* parado: metade dos quadros */
    if (voo) { voo.t = Math.min(1, voo.t + 0.016 / (voo.curto ? .45 : 1.25)); const e = voo.t < .5 ? 4 * voo.t ** 3 : 1 - (-2 * voo.t + 2) ** 3 / 2; cam.position.lerpVectors(voo.de, voo.ate, e); ctl.target.lerpVectors(voo.alvoDe, voo.alvoAte, e); if (voo.t >= 1) voo = null; }
    ctl.update(); const fora = mouse.x < -2;
    if (!reduz) { incl.x += ((fora ? 0 : -mouse.y * .05) - incl.x) * .04; incl.y += ((fora ? 0 : mouse.x * .06) - incl.y) * .04; raiz.rotation.set(incl.x, incl.y, 0); for (const o of sats) posSat(o, t); }
    /* de perto a luz diminui para não estourar */
    const dist = cam.position.distanceTo(ctl.target), perto = Math.max(.3, Math.min(1, (dist - 14) / 130)), ponto = Math.max(.3, Math.min(1, dist / 150)); luzM.material.opacity = perto * (reduz ? 1 : .92 + Math.sin(t / 1500) * .08);
    for (const m of marcas) m.scale.setScalar(ponto * (m.userData.cidade === hover ? 1.35 : 1));
    for (const m of marcas) for (const o of m.children) if (o.userData.pulso) { const c = reduz ? .3 : (t / 1800) % 1; o.scale.setScalar(1 + c * 1.8); o.material.opacity = .9 * (1 - c); }
    raio.setFromCamera(mouse, cam); const hit = raio.intersectObjects(alvos, false)[0], novo = hit?.object.userData.cidade || null;
    if (novo !== hover) { hover = novo; ren.domElement.style.cursor = hover ? 'pointer' : ''; }
    dica(hit); const b = $('#vxBalao');
    if (ancora && !b.hidden) { b.style.visibility = V.sel ? 'hidden' : ''; const [x, y] = naTela(raiz.localToWorld(ancora.clone())); b.style.transform = `translate(${Math.min(x + 26, caixa.clientWidth + caixa.offsetLeft - b.offsetWidth - 12).toFixed(1)}px,${(y - b.offsetHeight / 2).toFixed(1)}px)`; }
    ren.render(cena, cam);
  }
  const naTela = (v) => { const p = v.project(cam); return [((p.x + 1) / 2) * caixa.clientWidth + caixa.offsetLeft, ((1 - p.y) / 2) * caixa.clientHeight + caixa.offsetTop]; };
  function dica(hit) {
    const tip = $('#vxTip'); if (!hit || !V.dados) { tip.hidden = true; return; }
    const c = V.dados.cidades.find((x) => x.cidade === hover), [x, y] = naTela(hit.object.getWorldPosition(new THREE.Vector3())); tip.hidden = false; tip.style.left = x + 'px'; tip.style.top = y + 'px';
    tip.innerHTML = `<b>${esc(c.cidade)}${c.uf ? ' · ' + esc(c.uf) : ''}</b><span><i style="--c:#a8c7ff"></i>${num(c.encontradas)} encontradas</span><span><i style="--c:#eef2f8"></i>${num(c.mensagens)} contatadas · ${num(c.respostas)} responderam</span><span><i style="--c:#5fcf8f"></i>${num(c.vendas)} ${c.vendas === 1 ? 'venda' : 'vendas'}</span>`;
  }
  function ligar() { if (pronto && V.visivel && !document.hidden && !rodando) { rodando = true; requestAnimationFrame(quadro); } }
  function desligar() { rodando = false; }
  return { iniciar, voar, marcadores, focarCidade, ligar, desligar, zoom, balao };
})();

/* ------------------------------------------------------------ ciclo de vida: só trabalha com a aba visível */
function mostrar(v) {
  V.visivel = v === 'visao';
  if (!V.visivel) { Mapa.desligar(); clearInterval(V.timer); return; }
  if (!V.montado) { montar(); pintar(); }
  carregar(); clearInterval(V.timer); V.timer = setInterval(() => { if (!document.hidden) carregar(); }, 30000); Mapa.ligar();
}
V.carregar = () => carregar();
document.addEventListener('lv:view', (e) => mostrar(e.detail));
document.addEventListener('visibilitychange', () => (document.hidden ? Mapa.desligar() : Mapa.ligar()));
addEventListener('resize', () => { clearTimeout(V.rs); V.rs = setTimeout(pintarGrafico, 150); });
mostrar((location.hash.match(/#\/(\w+)/) || [])[1] || 'visao');
