'use strict';
/* LeadSite V2 — ADS: central de tráfego pago (#/ads). Dados do robô local (bot/src/ads.js): GET /ads/estado, /ads/projeto, /ads/serie.
   Hierarquia: ADS → projeto → campanha → conjunto → anúncio. Endereço: #/ads/p/<projeto>/<aba>/<c|s|a>/<id>.
   Nada é estimado: sem leitura da Meta a tela diz que falta a leitura; zero só aparece quando o zero é um fato (campanha que ainda não começou). */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const base = () => (typeof roboBase === 'function' ? roboBase('br') : 'http://localhost:3210');
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raiz = () => $('#view-ads');
  const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço */ } };

  const U = { dias: 0, oculto: false, conta: 'g', met: 'g', busca: '', status: 'todas', plat: '', obj: '', ord: 'recente', ...ler('lv2_ads_ui', {}) }; // preferências deste aparelho
  const salvarU = () => guardar('lv2_ads_ui', U);
  const E = { estado: null, proj: null, offline: false, pag: 1, pagAds: 1, rota: {}, pedido: 0, obs: null, plano: null };

  /* ---------------- números ---------------- */
  const nInt = (v) => Math.round(v).toLocaleString('pt-BR');
  const brl = (v) => (U.oculto ? 'R$ ••••' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' '));
  const pc = (v) => (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  const div = (a, b) => (b ? a / b : null);
  const MET = {
    g: { n: 'Investimento', v: (t) => t.g, f: brl },
    r: { n: 'Conversões', v: (t) => t.r, f: nInt, bom: 1 },
    cpr: { n: 'Custo por conversão', v: (t) => div(t.g, t.r), f: brl, bom: -1 },
    c: { n: 'Cliques no link', v: (t) => t.c, f: nInt, bom: 1 },
    ctr: { n: 'CTR', v: (t) => div(t.c, t.i), f: pc, bom: 1, dica: 'Cliques divididos por impressões' },
    cpc: { n: 'CPC', v: (t) => div(t.g, t.c), f: brl, bom: -1, dica: 'Custo por clique' },
    cpm: { n: 'CPM', v: (t) => (t.i ? (t.g / t.i) * 1000 : null), f: brl, bom: -1, dica: 'Custo por mil impressões' },
    i: { n: 'Impressões', v: (t) => t.i, f: nInt, bom: 1 },
    tx: { n: 'Taxa de conversão', v: (t) => div(t.r, t.c), f: pc, bom: 1, dica: 'Conversões divididas por cliques' },
    al: { n: 'Alcance', v: (t) => t.al ?? null, f: nInt, fixo: 1, dica: 'Pessoas diferentes que viram. A Meta calcula para o período inteiro' },
    fr: { n: 'Frequência', v: (t) => (t.al ? t.i / t.al : null), f: (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }), fixo: 1, dica: 'Vezes que cada pessoa viu, em média' },
    roas: { n: 'ROAS', v: (t) => (t.vendido ? div(t.vendido, t.g) : null), f: (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + 'x', fixo: 1, dica: 'Valor vendido dividido pelo investido' },
  };
  const val = (k, t) => { const v = t?.tem || (k === 'roas' && t?.vendido) ? MET[k].v(t) : null; return v == null ? '—' : MET[k].f(v); };
  const PER = [[1, 'Hoje'], [7, '7 dias'], [14, '14 dias'], [30, '30 dias'], [90, '90 dias'], [0, 'Tudo']];
  const ST = { ativa: 'Ativa', programada: 'Programada', pausada: 'Pausada', analise: 'Em análise', rascunho: 'Em rascunho', reprovada: 'Reprovada', finalizada: 'Finalizada', problema: 'Com problema de integração' };
  const selo = (s) => `<span class="ax-st ${esc(s)}"><i></i>${ST[s] || 'Sem status'}</span>`;
  const PLAT = { meta: 'Meta Ads' };
  const TZ = { timeZone: 'America/Sao_Paulo' };
  const dataH = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { ...TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às') : '—');
  const dataC = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { ...TZ, day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Sem data');
  const diaC = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  const futura = (c) => !!c.inicio && Date.parse(c.inicio) > Date.now();
  const semGasto = (c) => c.status === 'rascunho' || futura(c); // zero é fato: ainda não pode ter gasto
  const gasto = (cs) => { const f = cs.filter((c) => c.t?.tem || semGasto(c)); return f.length ? f.reduce((a, c) => a + (c.t?.g || 0), 0) : cs.length ? null : 0; };
  const plural = (n, a, b) => `${nInt(n)} ${n === 1 ? a : b}`;
  const orcTxt = (o) => (o ? `${brl(o.valor)} ${o.tipo === 'diario' ? 'por dia' : 'no total'}` : 'Não definido');

  const svg = (p, k = '') => `<svg class="ax-i ${k}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const IC = {
    mais: '<path d="M12 5v14M5 12h14"/>', olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>', fecha: '<path d="m4 4 16 16M9.6 5.8A9.700 9.700 0 0 1 12 5.500C18 5.500 21.500 12 21.500 12a17 17 0 0 1-3 3.700M6.200 7.500A16.500 16.500 0 0 0 2.500 12S6 18.500 12 18.500c1.600 0 3-.4 4.200-1.100M9.900 9.900a3 3 0 0 0 4.200 4.200"/>',
    ir: '<path d="m9 5 7 7-7 7"/>', gira: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v4.500h-4.500"/>', lupa: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m20 20-4.800-4.800"/>', ia: '<path d="M12 3.500 13.800 9l5.700 2-5.700 2L12 18.500 10.200 13l-5.700-2 5.700-2z"/><path d="M19 16.500v4M17 18.500h4"/>', toca: '<path d="M8 5.500v13l11-6.500z"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', alerta: '<path d="M12 4 2.800 19.500h18.400z"/><path d="M12 10v4.500M12 17v.3"/>', espera: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  };

  /* contador que rola os dígitos até o valor */
  function contador(v, k) {
    const t = v == null ? 'Sem leitura' : brl(v);
    if (v == null) return `<b class="ax-cont vazio ${k}">Sem leitura</b>`;
    let n = 0; const ds = [...t].map((c) => (/\d/.test(c) ? `<span class="ax-dg"><i style="--n:${c};--o:${n++}">${'0123456789'.split('').map((x) => `<u>${x}</u>`).join('')}</i></span>` : `<span class="ax-sg${c === 'R' || c === '$' ? ' cif' : ''}">${c === ' ' ? '&nbsp;' : c}</span>`)).join('');
    return `<b class="ax-cont ${k}" role="text" aria-label="${esc(t)}"><span aria-hidden="true">${ds}</span></b>`;
  }
  const rolar = () => requestAnimationFrame(() => requestAnimationFrame(() => $$('.ax-cont', raiz()).forEach((e) => e.classList.add('vai'))));
  const btnOlho = () => `<button type="button" class="ax-ico" data-a="ocultar" aria-pressed="${U.oculto}" aria-label="${U.oculto ? 'Mostrar valores' : 'Ocultar valores'}" title="${U.oculto ? 'Mostrar valores' : 'Ocultar valores'}">${svg(U.oculto ? IC.fecha : IC.olho)}</button>`;
  const segConta = () => `<div class="vx-seg txt" role="group" aria-label="O que o contador mostra">${[['g', 'Investido'], ['v', 'Vendido']].map(([k, n]) => `<button type="button" data-a="conta" data-v="${k}" class="${U.conta === k ? 'on' : ''}" aria-pressed="${U.conta === k}">${n}</button>`).join('')}</div>`;
  const selPer = () => `<label class="ax-sel"><span>Período</span><select data-c="dias">${PER.map(([d, n]) => `<option value="${d}" ${U.dias === d ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;

  /* ---------------- dados ---------------- */
  async function api(rota, corpo) {
    let r; try { r = await fetch(base() + rota, corpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : { cache: 'no-store' }); }
    catch { throw Object.assign(new Error('O robô deste computador está desligado. Ligue o robô para ver e mexer nos dados.'), { semRobo: true }); }
    const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw Object.assign(new Error(j.erro || 'O robô respondeu com erro ' + r.status), { status: r.status }); return j;
  }
  /* última leitura fica guardada para abrir sem o robô (ex.: no celular). Só leitura, com aviso na tela */
  async function ver(rota) {
    const c = ler('lv2_ads_cache', {});
    try { const j = await api(rota); E.offline = false; const n = { ...c, [rota]: j }; const ks = Object.keys(n); ks.slice(0, Math.max(0, ks.length - 14)).forEach((k) => delete n[k]); if (JSON.stringify(n) !== JSON.stringify(c)) guardar('lv2_ads_cache', n); return j; }
    catch (e) { const parecida = c[rota] || c[rota.replace(/dias=\d+/, 'dias=0')]; if (e.semRobo && parecida) { E.offline = true; return parecida; } throw e; }
  }
  const CX = { pendente: ['espera', 'Conexão pendente'], pronto: ['espera', 'Pronto para sincronizar'], sincronizando: ['espera', 'Sincronizando'], sincronizado: ['ok', 'Sincronizado'], desatualizado: ['espera', 'Desatualizado'], expirado: ['ruim', 'Token vencido'], erro: ['ruim', 'Falha na integração'] };
  const chipCx = (c, id) => { const [k, n] = E.offline ? ['espera', 'Última leitura guardada'] : CX[c.estado] || CX.pendente; return `<${id ? `a href="#/ads/p/${esc(id)}/rastreamento"` : 'span'} class="ax-cx ${k}"><i></i>${n}${c.ultima ? `<small>${dataH(c.ultima)}</small>` : ''}</${id ? 'a' : 'span'}>`; };

  /* ---------------- órbita: projetos, campanhas, conjuntos e anúncios reais em anéis ---------------- */
  const ORB = { raf: 0, mx: 0, my: 0, tx: 0, ty: 0 };
  function orbita(cv, e) {
    cancelAnimationFrame(ORB.raf); if (!cv) return;
    const ctx = cv.getContext('2d'), vivos = e.campanhas.filter((c) => !c.arquivada), T = Math.PI * 2, pts = [], pos = {};
    const cor = { ativa: '95,207,143', programada: '173,200,251', analise: '173,200,251', pausada: '127,135,150', rascunho: '127,135,150', reprovada: '219,163,156', problema: '219,163,156', finalizada: '127,135,150' };
    const por = (lista, anel, pai, st, ang) => lista.forEach((x, n) => { const a = ang(x, n, lista); pos[x.id] = { a, anel }; pts.push({ id: x.id, a, anel, pai: pai(x), cor: cor[st(x)] || cor.analise }); });
    const ps = e.projetos.filter((p) => !p.arquivado).slice(0, 24);
    por(ps, 0, () => null, () => 'analise', (x, n, l) => (n / l.length) * T);
    const leque = (chavePai, abre) => (x, n, l) => { const irm = l.filter((y) => y[chavePai] === x[chavePai]), k = irm.indexOf(x), p = pos[x[chavePai]]?.a || 0; return p + (irm.length > 1 ? (k / (irm.length - 1) - 0.5) * abre : 0) + 0.45; };
    const lq = T / Math.max(1, ps.length) * 0.7;
    por(vivos.filter((c) => pos[c.projeto]).slice(0, 60), 1, (c) => c.projeto, (c) => c.status, leque('projeto', lq));
    por(e.orbita.conjuntos.map(([id, pai, st]) => ({ id, pai, st })).filter((s) => pos[s.pai]), 2, (s) => s.pai, (s) => s.st, leque('pai', lq * 0.7));
    por(e.orbita.anuncios.map(([id, pai, st]) => ({ id, pai, st })).filter((s) => pos[s.pai]), 3, (s) => s.pai, (s) => s.st, leque('pai', Math.min(1.3, lq)));
    const RA = [0.2, 0.44, 0.69, 0.95], t0 = performance.now(), calma = calmo(); let W = 0, H = 0, dpr = 1;
    const quadro = (agora) => {
      if (!cv.isConnected) return;
      const w = cv.clientWidth, h = cv.clientHeight; if (w !== W || h !== H) { W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; }
      ORB.mx += (ORB.tx - ORB.mx) * 0.05; ORB.my += (ORB.ty - ORB.my) * 0.05;
      const s = Math.max(0, agora - t0) / 1000, abre = calma ? 1 : 1 - Math.pow(1 - Math.min(1, s / 1.4), 4), R = Math.min(w * 0.43, h * 0.74) * abre, cy = h * 0.45, inc = 1.06 + ORB.my * 0.14, gz = -0.2 + ORB.mx * 0.12, giro = calma ? 0.6 : 0.6 + s * 0.05;
      const ci = Math.cos(inc), si = Math.sin(inc), cz = Math.cos(gz), sz = Math.sin(gz);
      const P = (a, r, z = 0) => { const x = Math.cos(a) * r, y = Math.sin(a) * r, y2 = y * ci - z * si, z2 = y * si + z * ci, f = 1 / (1 - z2 * 0.28), X = x * f * R, Y = y2 * f * R; return [w / 2 + X * cz - Y * sz, cy + X * sz + Y * cz, (z2 + 1) / 2]; };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const luz = ctx.createRadialGradient(w / 2, cy, 0, w / 2, cy, Math.max(1, Math.min(w / 2, cy) * abre)); luz.addColorStop(0, 'rgba(134,170,245,.2)'); luz.addColorStop(1, 'rgba(134,170,245,0)'); ctx.fillStyle = luz; ctx.fillRect(0, 0, w, h);
      RA.forEach((r, k) => { // anel com espessura: duas bordas e traços de escala, mais claro na frente
        for (let n = 0; n < 72; n++) { const a = (n / 72) * T, p = P(a, r), q = P(a + T / 72, r), var1 = 0.08 + p[2] * p[2] * 0.6; ctx.strokeStyle = `rgba(196,212,242,${var1})`; ctx.lineWidth = 0.6 + p[2] * 0.9; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); const p2 = P(a, r, -0.045), q2 = P(a + T / 72, r, -0.045); ctx.strokeStyle = `rgba(150,170,210,${var1 * 0.35})`; ctx.beginPath(); ctx.moveTo(p2[0], p2[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke(); }
        if (k === 3) for (let n = 0; n < 120; n++) { const a = (n / 120) * T - giro * 0.4, g = n % 10 ? 0.018 : 0.045, p = P(a, r + 0.02), q = P(a, r + 0.02 + g); ctx.strokeStyle = `rgba(190,206,238,${0.08 + p[2] * 0.42})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
      });
      [0, 1, 2, 3].forEach((k) => { const a = (k * T) / 4, p = P(a, 0.05), q = P(a, 0.13); ctx.strokeStyle = 'rgba(214,226,250,.7)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); });
      const onde = {}; pts.forEach((p) => (onde[p.id] = P(p.a + giro, RA[p.anel])));
      pts.forEach((p) => { if (!p.pai || !onde[p.pai]) return; const a = onde[p.pai], b = onde[p.id], g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, 'rgba(173,200,251,.08)'); g.addColorStop(1, `rgba(173,200,251,${0.2 + b[2] * 0.45})`); ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      pts.map((p) => [p, onde[p.id]]).sort((a, b) => a[1][2] - b[1][2]).forEach(([p, o]) => { const r = ([6.5, 5.5, 4.4, 4][p.anel]) * (0.62 + o[2] * 0.6); const g = ctx.createRadialGradient(o[0], o[1], 0, o[0], o[1], r * 3.4); g.addColorStop(0, `rgba(${p.cor},${0.16 + o[2] * 0.2})`); g.addColorStop(1, `rgba(${p.cor},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o[0], o[1], r * 3.4, 0, T); ctx.fill(); const b = ctx.createRadialGradient(o[0] - r * 0.35, o[1] - r * 0.4, 0, o[0], o[1], r); b.addColorStop(0, '#fff'); b.addColorStop(0.45, `rgb(${p.cor})`); b.addColorStop(1, 'rgba(40,48,66,1)'); ctx.fillStyle = b; ctx.beginPath(); ctx.arc(o[0], o[1], r, 0, T); ctx.fill(); });
      if (!calma || s < 0.1) ORB.raf = requestAnimationFrame(quadro);
    };
    ORB.raf = requestAnimationFrame(quadro);
  }

  /* ---------------- gráfico ---------------- */
  function grafico(el, { serie, antes = [], met, vazio }) {
    const M = MET[met], pts = serie.map((x) => ({ d: x.d, v: M.v(x) })), ant = antes.map((x) => ({ d: x.d, v: M.v(x) }));
    if (!pts.some((p) => p.v != null)) { el.innerHTML = `<div class="ax-gvazio"><svg viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true">${[20, 65, 110, 155].map((y) => `<path d="M0 ${y}H600"/>`).join('')}</svg><p><b>${esc(vazio[0])}</b>${esc(vazio[1])}</p></div>`; return; }
    const desenhar = (entra) => {
      const W = Math.max(280, el.clientWidth), H = W < 560 ? 210 : 270, L = 62, R = 14, T = 16, B = 28, vs = [...pts, ...ant].map((p) => p.v).filter((v) => v != null);
      const bruto = Math.max(...vs, 0) || 1, pot = 10 ** Math.floor(Math.log10(bruto / 3)), passo = [1, 2, 2.5, 5, 10].map((k) => k * pot).find((k) => k * 3 >= bruto), max = (M.f === nInt ? Math.max(1, Math.ceil(passo)) : passo) * 3;
      const x = (n, l) => (l.length < 2 ? (L + W - R) / 2 : L + (n / (l.length - 1)) * (W - L - R)), y = (v) => T + (1 - v / max) * (H - T - B);
      const via = (l) => { let d = '', aberto = false; l.forEach((p, n) => { if (p.v == null) { aberto = false; return; } d += `${aberto ? 'L' : 'M'}${x(n, l).toFixed(1)} ${y(p.v).toFixed(1)}`; aberto = true; }); return d; };
      const cheio = pts.every((p) => p.v != null) && pts.length > 1, cada = Math.ceil(pts.length / Math.max(2, Math.floor((W - L) / 76)));
      el.innerHTML = `<svg class="ax-svg${entra ? ' entra' : ''}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" tabindex="0" role="img" aria-label="${esc(M.n)} por dia. Use as setas para andar pelos dias.">
        <defs><linearGradient id="axg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86aaf5" stop-opacity=".3"/><stop offset="1" stop-color="#86aaf5" stop-opacity="0"/></linearGradient></defs>
        ${[0, 1, 2, 3].map((k) => `<path class="gr" d="M${L} ${y((max / 3) * k)}H${W - R}"/><text x="${L - 10}" y="${y((max / 3) * k) + 4}" text-anchor="end">${esc(M.f((max / 3) * k).replace(/,00$/, ''))}</text>`).join('')}
        ${pts.map((p, n) => (n % cada ? '' : `<text x="${x(n, pts)}" y="${H - 6}" text-anchor="middle">${diaC(p.d)}</text>`)).join('')}
        ${ant.length ? `<path class="ant" d="${via(ant)}"/>` : ''}${cheio ? `<path class="ar" d="${via(pts)}L${x(pts.length - 1, pts)} ${y(0)}L${x(0, pts)} ${y(0)}Z"/>` : ''}<path class="li" pathLength="1" d="${via(pts)}"/>
        ${pts.length < 32 ? pts.map((p, n) => (p.v == null || (pts.length > 1 && pts[n - 1]?.v != null) ? '' : `<circle class="pt" cx="${x(n, pts)}" cy="${y(p.v)}" r="4"/>`)).join('') : ''}
        <g class="mira" hidden><path/><circle r="5"/></g></svg><div class="ax-tip" hidden></div>`;
      const s = $('svg', el), mira = $('.mira', el), tip = $('.ax-tip', el); let at = -1;
      const ir = (n) => { at = Math.max(0, Math.min(pts.length - 1, n)); const p = pts[at], a = ant[at], X = x(at, pts); mira.removeAttribute('hidden'); $('path', mira).setAttribute('d', `M${X} ${T}V${H - B}`); const c = $('circle', mira); c.setAttribute('cx', X); c.setAttribute('cy', p.v == null ? -20 : y(p.v)); tip.hidden = false; tip.innerHTML = `<small>${diaC(p.d)}</small><b>${p.v == null ? '—' : esc(M.f(p.v))}</b>${a ? `<small>Antes (${diaC(a.d)}): ${a.v == null ? '—' : esc(M.f(a.v))}</small>` : ''}`; const tw = tip.offsetWidth; tip.style.transform = `translate(${Math.max(0, Math.min(W - tw, X - tw / 2))}px,${Math.max(0, (p.v == null ? H / 2 : y(p.v)) - tip.offsetHeight - 14)}px)`; };
      const sair = () => { mira.setAttribute('hidden', ''); tip.hidden = true; };
      s.addEventListener('pointermove', (e) => { const r = s.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W; ir(pts.length < 2 ? 0 : Math.round(((px - L) / (W - L - R)) * (pts.length - 1))); });
      s.addEventListener('pointerleave', sair); s.addEventListener('blur', sair);
      s.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); ir(at < 0 ? pts.length - 1 : at + (e.key === 'ArrowRight' ? 1 : -1)); } });
    };
    desenhar(!calmo()); let larg = el.clientWidth; E.obs?.disconnect(); E.obs = new ResizeObserver(() => { if (el.isConnected && Math.abs(el.clientWidth - larg) > 2) { larg = el.clientWidth; desenhar(false); } }); E.obs.observe(el);
  }
  const blocoGrafico = (titulo, mets) => `<section class="ax-graf vx-glass"><header><h2>${titulo}</h2><div class="vx-seg txt ax-mets" role="group" aria-label="Métrica do gráfico">${mets.map((k) => `<button type="button" data-a="met" data-v="${k}" class="${U.met === k ? 'on' : ''}" aria-pressed="${U.met === k}">${MET[k].n}</button>`).join('')}</div></header><div class="ax-chart" id="axChart"></div><p class="ax-leg" id="axLeg" hidden></p></section>`;
  function pintarGrafico(s, antes, vazio) { if (!$('#axChart')) return; if (!$(`.ax-mets [data-v="${U.met}"]`) && !$(`[data-a="met"][data-v="${U.met}"]`)) U.met = 'g'; E.graf = { serie: s, antes, vazio }; grafico($('#axChart'), { serie: s, antes, met: U.met, vazio }); const l = $('#axLeg'); l.hidden = !antes?.length; l.innerHTML = '<span><i></i>Período atual</span><span class="a"><i></i>Período anterior</span>'; }
  const motivoVazio = (cs) => { const f = cs.filter(futura).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]; if (!cs.length) return ['Nenhuma campanha aqui ainda. ', 'O gráfico aparece quando houver entrega.']; if (f && cs.every(semGasto)) return [`Começa em ${dataH(f.inicio)}. `, 'O gráfico aparece com a primeira entrega.']; if (cs.every((c) => c.status === 'rascunho')) return ['Campanha em rascunho. ', 'Nada foi publicado, então não há números.']; return ['Sem leitura neste período. ', 'Os números chegam quando a conta da Meta for conectada.']; };

  /* ---------------- início da ADS ---------------- */
  function filtradas() {
    const e = E.estado, q = U.busca.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), pn = Object.fromEntries(e.projetos.map((p) => [p.id, p.nome]));
    const cmp = { recente: (a, b) => String(b.inicio || b.criadaEm || '').localeCompare(String(a.inicio || a.criadaEm || '')), gasto: (a, b) => (b.t?.g || 0) - (a.t?.g || 0), resultado: (a, b) => (b.t?.r || 0) - (a.t?.r || 0) }[U.ord];
    return e.campanhas.filter((c) => (U.status === 'arquivadas' ? c.arquivada : !c.arquivada && (U.status === 'todas' || c.status === U.status)) && (!U.plat || c.plataforma === U.plat) && (!U.obj || c.objetivo === U.obj) && (!q || `${pn[c.projeto]} ${c.nome}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(q))).sort(cmp);
  }
  const mono = (n) => esc(n.split(/\s+/).slice(0, 2).map((x) => [...x][0] || '').join('').toUpperCase());
  const linhaCamp = (c) => `<a class="ax-camp" href="#/ads/p/${esc(c.projeto)}/geral/c/${esc(c.id)}"><span class="ax-cn"><b title="${esc(c.nome)}">${esc(c.nome)}</b><small>${PLAT[c.plataforma] || 'Outra plataforma'} · ${esc(c.objetivo || 'Sem objetivo')} · ${plural(c.nAnuncios, 'anúncio', 'anúncios')}</small></span>${selo(c.status)}
    <span class="ax-dd"><small>Orçamento</small>${orcTxt(c.orcamento)}</span><span class="ax-dd"><small>Investido</small>${c.t.tem ? brl(c.t.g) : semGasto(c) ? brl(0) : 'Sem leitura'}</span><span class="ax-dd"><small>Conversões</small>${c.t.tem ? nInt(c.t.r) : semGasto(c) ? '0' : 'Sem leitura'}</span><span class="ax-dd"><small>Início</small>${dataC(c.inicio)}</span>${svg(IC.ir, 'ir')}</a>`;
  function pintarLista() {
    const e = E.estado, cs = filtradas(), el = $('#axLista'); if (!el) return; const filtrando = U.busca || U.status !== 'todas' || U.plat || U.obj;
    const ordem = [...new Set(cs.map((c) => c.projeto))], ps = [...ordem.map((id) => e.projetos.find((p) => p.id === id)), ...(filtrando ? [] : e.projetos.filter((p) => !ordem.includes(p.id)))].filter((p) => p && !p.arquivado), mostra = ps.slice(0, E.pag * 12);
    const nA = e.campanhas.filter((c) => c.arquivada).length; $('#axQtd').textContent = `${plural(ps.length, 'projeto', 'projetos')} · ${plural(cs.length, 'campanha', 'campanhas')}`; $('#axArq').textContent = nA ? `Arquivadas (${nA})` : 'Arquivadas';
    if (!ps.length) { el.innerHTML = filtrando ? '<div class="op-vazio"><b>Nada encontrado com esses filtros</b><button type="button" class="btn" data-a="limpar">Limpar filtros</button></div>' : `<div class="op-vazio"><b>Nenhum projeto ainda</b>Conte para a IA o que você quer anunciar e ela monta a primeira estrutura.<button type="button" class="btn primary" data-a="nova">${svg(IC.mais)}Adicionar com IA</button></div>`; return; }
    el.innerHTML = mostra.map((p) => { const meus = cs.filter((c) => c.projeto === p.id), g = gasto(meus); return `<article class="ax-proj vx-glass"><header><span class="ax-mono" aria-hidden="true">${mono(p.nome)}</span><div><h3><a href="#/ads/p/${esc(p.id)}/geral">${esc(p.nome)}</a></h3><small>${plural(meus.length, 'campanha', 'campanhas')}${p.site ? ' · ' + esc(p.site) : ''}</small></div><span class="ax-pv"><small>Investido</small><b>${g == null ? 'Sem leitura' : brl(g)}</b></span><a class="btn" href="#/ads/p/${esc(p.id)}/geral">Abrir projeto</a></header>${meus.length ? meus.slice(0, 6).map(linhaCamp).join('') : '<p class="op-mut ax-semc">Ainda sem campanhas.</p>'}${meus.length > 6 ? `<a class="vx-link" href="#/ads/p/${esc(p.id)}/campanhas">Ver as ${meus.length} campanhas</a>` : ''}</article>`; }).join('') + (ps.length > mostra.length ? `<button type="button" class="btn ax-mais" data-a="mais">Mostrar mais projetos</button>` : '');
  }
  function telaInicio() {
    const e = E.estado, vivas = e.campanhas.filter((c) => !c.arquivada), n = (s) => vivas.filter((c) => c.status === s).length, g = gasto(e.campanhas), vd = e.total.vendido || 0, semLeitura = vivas.filter((c) => !c.t.tem && !semGasto(c)).length;
    const conv = e.total.tem ? e.total.r : e.campanhas.every(semGasto) ? 0 : null, per = PER.find(([d]) => d === U.dias)[1].toLowerCase();
    raiz().innerHTML = `<div class="op ax"><header class="ax-topo"><div class="op-head"><h1>ADS</h1><p>Projetos, campanhas e resultados do tráfego pago.</p></div><div class="ax-acoes">${chipCx(e.conexao, e.projetos[0]?.id)}<button type="button" class="btn primary ax-add" data-a="nova">${svg(IC.mais)}Adicionar com IA</button></div></header>
      <section class="ax-hero vx-glass" data-tilt><div class="ax-hl"><div class="ax-ht"><h2>${U.conta === 'g' ? 'Total investido' : 'Total vendido'}</h2>${segConta()}${btnOlho()}</div>${contador(U.conta === 'g' ? g : vd, 'md')}
        <p class="op-mut">${U.conta === 'g' ? `Todas as campanhas · ${per}${semLeitura && g != null ? ` · ${plural(semLeitura, 'campanha', 'campanhas')} sem leitura` : ''}` : `Vendas ligadas a campanhas · ${per}`}</p>
        <dl class="ax-inds">${[['Projetos', nInt(e.projetos.filter((p) => !p.arquivado).length)], ['Ativas', nInt(n('ativa'))], ...(n('programada') ? [['Programadas', nInt(n('programada'))]] : []), ['Pausadas', nInt(n('pausada'))], ['Em análise', nInt(n('analise'))], ['Anúncios', nInt(vivas.reduce((a, c) => a + c.nAnuncios, 0))], ['Conversões', conv == null ? '—' : nInt(conv)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
        <figure class="ax-orb"><canvas id="axOrb" role="img" aria-label="Anéis com os projetos, campanhas, conjuntos e anúncios cadastrados"></canvas><figcaption><span>Projeto</span><span>Campanha</span><span>Conjunto</span><span>Anúncio</span></figcaption></figure></section>
      ${blocoGrafico('Desempenho geral', ['g', 'r', 'c', 'cpr'])}
      <section class="ax-bl"><header class="ax-lh"><h2>Projetos em andamento</h2><span class="op-mut" id="axQtd"></span></header>
        <div class="ax-filtros"><label class="ax-busca">${svg(IC.lupa)}<input type="search" data-c="busca" value="${esc(U.busca)}" placeholder="Buscar cliente, projeto ou campanha" aria-label="Buscar cliente, projeto ou campanha"></label>
          <label class="ax-sel"><span>Status</span><select data-c="status"><option value="todas">Todas em uso</option>${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${U.status === k ? 'selected' : ''}>${v}</option>`).join('')}<option value="arquivadas" id="axArq" ${U.status === 'arquivadas' ? 'selected' : ''}>Arquivadas</option></select></label>
          <label class="ax-sel"><span>Plataforma</span><select data-c="plat"><option value="">Todas</option>${Object.entries(PLAT).map(([k, v]) => `<option value="${k}" ${U.plat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="ax-sel"><span>Objetivo</span><select data-c="obj"><option value="">Todos</option>${[...new Set(e.campanhas.map((c) => c.objetivo).filter(Boolean))].map((o) => `<option ${U.obj === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>${selPer()}
          <label class="ax-sel"><span>Ordem</span><select data-c="ord">${[['recente', 'Mais recentes'], ['gasto', 'Maior gasto'], ['resultado', 'Mais conversões']].map(([k, v]) => `<option value="${k}" ${U.ord === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <div id="axLista" class="ax-lista"></div></section></div>`;
    pintarLista(); pintarGrafico(e.serie, [], motivoVazio(vivas)); orbita($('#axOrb'), e); rolar();
  }

  /* ---------------- página do projeto, campanha, conjunto e anúncio ---------------- */
  const ABAS = [['geral', 'Visão geral'], ['campanhas', 'Campanhas'], ['conjuntos', 'Conjuntos'], ['anuncios', 'Anúncios'], ['conversoes', 'Conversões'], ['rastreamento', 'Rastreamento'], ['orcamento', 'Orçamento'], ['ia', 'Central de IA'], ['historico', 'Histórico']];
  const SEM = { p: [], c: ['campanhas'], s: ['campanhas', 'conjuntos', 'orcamento', 'ia'], a: ['campanhas', 'conjuntos', 'anuncios', 'rastreamento', 'orcamento', 'ia'] };
  const url = (aba, nv, id) => `#/ads/p/${encodeURIComponent(E.rota.proj)}/${aba}${nv && nv !== 'p' ? `/${nv}/${encodeURIComponent(id)}` : ''}`;
  function escopo() { // o que está selecionado e tudo que fica dentro dele
    const j = E.proj, { nv, id } = E.rota; let a = null, s = null, c = null;
    if (nv === 'a') { a = j.anuncios.find((x) => x.id === id); s = j.conjuntos.find((x) => x.id === a?.conjunto); } if (nv === 's') s = j.conjuntos.find((x) => x.id === id);
    c = nv === 'c' ? j.campanhas.find((x) => x.id === id) : s && j.campanhas.find((x) => x.id === s.campanha);
    const item = nv === 'p' ? j.projeto : { c, s, a }[nv]; if (!item) return null;
    const camps = c ? [c] : j.campanhas.filter((x) => !x.arquivada), sets = s ? [s] : j.conjuntos.filter((x) => camps.some((k) => k.id === x.campanha)), ads = a ? [a] : j.anuncios.filter((x) => sets.some((k) => k.id === x.conjunto));
    return { nv, item, c, s, a, camps, sets, ads };
  }
  const aviso = (x) => { const cx = E.proj.conexao; if (E.offline) return '<p class="ax-aviso">O robô está desligado. Estes são os últimos dados guardados neste aparelho.</p>'; if (x.camps.every((c) => c.status === 'rascunho')) return ''; if (cx.estado === 'pendente') return `<p class="ax-aviso">${svg(IC.espera)}<span>Conta da Meta ainda não conectada ao painel. Os dados cadastrais foram lidos no Gerenciador${x.c?.leituraEm ? ' em ' + dataH(x.c.leituraEm) : ''}; gasto e resultados entram sozinhos depois da conexão.</span><a href="${url('rastreamento', 'p')}">Ver o que falta</a></p>`; if (cx.erro) return `<p class="ax-aviso ruim">${svg(IC.alerta)}<span>${esc(cx.erro)}</span></p>`; return ''; };
  const capa = (a, k = '') => { const src = a.capa ? base() + '/ads/midia/' + encodeURIComponent(a.capa) : /^https:\/\//.test(a.miniatura || '') ? a.miniatura : ''; return `<span class="ax-capa ${k}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<em>${esc(a.formato || 'Anúncio')}</em></span>`; };
  const delta = (k, t, ant) => { const M = MET[k], a = t.tem ? M.v(t) : null, b = ant ? M.v(ant) : null; if (a == null || !b) return ''; const d = (a - b) / b; if (Math.abs(d) < 0.005) return '<em>Igual ao período anterior</em>'; return `<em class="${M.bom ? (d * M.bom > 0 ? 'bom' : 'mal') : ''}">${d > 0 ? '+' : '−'}${Math.abs(d * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}% que antes</em>`; };

  function telaProjeto(S) {
    const x = escopo(), j = E.proj, { aba } = E.rota; if (!x) { falha('Este item não existe mais neste projeto.', url('geral', 'p')); return; }
    const trilha = [['ADS', '#/ads'], [j.projeto.nome, url('geral', 'p')], x.c && [x.c.nome, url('geral', 'c', x.c.id)], x.s && [x.s.nome, url('geral', 's', x.s.id)], x.a && [x.a.nome, '']].filter(Boolean), st = x.nv === 'p' ? '' : selo(x.item.status), abas = ABAS.filter(([k]) => !SEM[x.nv].includes(k));
    const sub = { p: () => [j.projeto.site, plural(x.camps.length, 'campanha', 'campanhas')].filter(Boolean).map(esc).join(' · '), c: () => `${PLAT[x.c.plataforma] || ''} · ${esc(x.c.objetivo)} · ${futura(x.c) ? 'começa em ' + dataH(x.c.inicio) : 'início ' + dataC(x.c.inicio)}${x.c.fim ? ' · termina em ' + dataH(x.c.fim) : ''}`, s: () => esc(x.s.publico || ''), a: () => esc(x.a.formato || '') }[x.nv]();
    const mesma = raiz().dataset.alvo === E.rota.proj + x.nv + E.rota.id;
    raiz().innerHTML = `<div class="op ax ax-int"><nav class="ax-trilha" aria-label="Caminho">${trilha.map(([n, h], k) => (k < trilha.length - 1 ? `<a href="${h}">${esc(n)}</a>${svg(IC.ir)}` : `<span aria-current="page">${esc(n)}</span>`)).join('')}</nav>
      <header class="ax-topo"><div class="op-head"><h1>${esc(x.item.nome)}</h1><p>${st}${sub}</p></div><div class="ax-acoes">${chipCx(j.conexao, j.projeto.id)}${selPer()}${x.nv === 'c' ? `<button type="button" class="btn" data-a="arquivar">${x.c.arquivada ? 'Tirar do arquivo' : 'Arquivar'}</button>` : ''}</div></header>
      <nav class="ax-abas" aria-label="Seções">${abas.map(([k, n]) => `<a href="${url(k, x.nv, E.rota.id)}" class="${aba === k ? 'on' : ''}" ${aba === k ? 'aria-current="page"' : ''}>${n}</a>`).join('')}<i aria-hidden="true"></i></nav>
      <div class="ax-corpo${mesma ? ' troca' : ''}">${(PAG[aba] || PAG.geral)(x, S)}</div></div>`;
    raiz().dataset.alvo = E.rota.proj + x.nv + E.rota.id; risca(); if (aba === 'geral' || !PAG[aba]) pintarGrafico(S.serie, S.antes, motivoVazio(x.camps)); rolar();
  }
  let riscaDe = null;
  function risca() { const n = $('.ax-abas', raiz()), on = n && $('a.on', n), i = n && $('i', n); if (!on) return; n.scrollLeft = on.offsetLeft - n.clientWidth / 2 + on.offsetWidth / 2; const p = (o) => { i.style.width = o.w + 'px'; i.style.transform = `translateX(${o.x}px)`; }, para = { x: on.offsetLeft, w: on.offsetWidth }; if (riscaDe) { i.style.transition = 'none'; p(riscaDe); void i.offsetWidth; i.style.transition = ''; } p(para); riscaDe = para; }

  const tabela = (cab, linhas, vazio) => (linhas.length ? `<div class="ax-tab"><table><thead><tr>${cab.map((c, n) => `<th${n ? ' class="n"' : ''}>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((c, n) => `<td${n ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="op-mut">${vazio}</p>`);
  const item = (k, t, d, extra = '') => `<li class="${k}">${svg(k === 'ok' ? IC.ok : k === 'ruim' ? IC.alerta : IC.espera)}<div><b>${t}</b><span>${d}</span>${extra}</div></li>`;
  const histo = (hs) => (hs.length ? `<ol class="ax-hist">${hs.map((h) => { const c = E.proj.campanhas.find((x) => x.id === h.campanha); return `<li><time>${dataH(h.em)}</time><span class="ax-autor ${h.autor === 'IA' ? 'ia' : ''}">${esc(h.autor)}</span><div>${esc(h.texto)}${c && E.rota.nv === 'p' ? `<small>${esc(c.nome)}</small>` : ''}</div></li>`; }).join('')}</ol>` : '<p class="op-mut">Nada registrado ainda.</p>');
  const doEscopo = (x) => E.proj.historico.filter((h) => x.nv === 'p' || h.campanha === x.c.id);
  const PAG = {
    geral(x, S) {
      const t = S.total, ant = S.anterior, parado = x.camps.length ? x.camps.every(semGasto) : true, g = t.tem ? t.g : parado ? 0 : null, vd = t.vendido || 0, inv = U.conta === 'g';
      const tot = x.nv === 'p' || x.nv === 'c' ? x.camps.filter((c) => c.orcamento?.tipo === 'total').reduce((a, c) => a + c.orcamento.valor, 0) : 0, cT = x.camps.filter((c) => c.orcamento?.tipo === 'total'), usado = cT.every((c) => c.gt?.tem || semGasto(c)) ? cT.reduce((a, c) => a + (c.gt?.g || 0), 0) : null;
      const tile = (k) => { const m = MET[k], c = `<span title="${esc(m.dica || '')}">${m.n}</span><b>${val(k, t)}</b>${delta(k, t, ant)}`; return m.fixo ? `<div class="ax-mt">${c}</div>` : `<button type="button" class="ax-mt ${U.met === k ? 'on' : ''}" data-a="met" data-v="${k}" aria-pressed="${U.met === k}">${c}</button>`; };
      return `${aviso(x)}<div class="ax-g1${x.a ? ' com' : ''}">${x.a ? `<button type="button" class="ax-play" data-a="video" ${x.a.video ? '' : 'disabled'} aria-label="Assistir ao anúncio">${capa(x.a, 'g')}${x.a.video ? `<i>${svg(IC.toca)}</i>` : ''}</button>` : ''}
        <section class="ax-cofre vx-glass" data-tilt><div class="ax-ht"><h2>${inv ? 'Investido' : 'Vendido'}</h2>${segConta()}${btnOlho()}</div>${contador(inv ? g : vd, 'gg')}
          ${inv && tot ? `<div class="ax-barra" role="img" aria-label="Orçamento usado"><i style="--p:${usado == null ? 0 : Math.min(1, usado / tot)}"></i></div><p class="op-mut">Orçamento de <b>${brl(tot)}</b>${usado == null ? '' : ` · restam <b>${brl(Math.max(0, tot - usado))}</b>`}</p>` : `<p class="op-mut">${inv ? PER.find(([d]) => d === U.dias)[1] : 'Compras medidas pelo Pixel e vendas que você registrou'}</p>`}
          ${x.c && futura(x.c) && x.c.status !== 'rascunho' ? `<p class="ax-quando">${svg(IC.espera)}Começa em ${dataH(x.c.inicio)}</p>` : ''}</section>
        <section class="ax-mets2 vx-glass" aria-label="Métricas">${['r', 'cpr', 'c', 'ctr', 'cpc', 'cpm', 'i', 'al', 'fr', 'tx', 'roas'].filter((k) => k !== 'roas' || vd).map(tile).join('')}</section></div>
        ${blocoGrafico('Evolução por dia', ['g', 'r', 'c', 'cpr', 'ctr', 'cpc', 'cpm'])}${x.a?.texto ? `<section class="vx-glass ax-sec"><header><h2>Texto do anúncio</h2></header><p class="ax-resumo">${x.a.titulo ? `<b>${esc(x.a.titulo)}</b><br>` : ''}${esc(x.a.texto)}</p>${x.a.utm ? `<p class="op-mut ax-utm">Destino: ${esc(x.a.destino || '')}<br>${esc(x.a.utm)}</p>` : ''}</section>` : ''}${x.c?.status === 'rascunho' ? rascunho(x.c) : ''}`;
    },
    campanhas: (x) => { const arq = E.proj.campanhas.filter((c) => c.arquivada); return `<section class="vx-glass ax-proj">${x.camps.map(linhaCamp).join('') || '<p class="op-mut">Ainda sem campanhas neste projeto.</p>'}</section>${arq.length ? `<details class="ax-arq"><summary>Arquivadas (${arq.length})</summary><section class="vx-glass ax-proj">${arq.map(linhaCamp).join('')}</section></details>` : ''}`; },
    conjuntos: (x) => (x.sets.length ? `<div class="ax-cards">${x.sets.map((s) => `<a class="ax-cj vx-glass" href="${url('geral', 's', s.id)}" data-tilt><header><b>${esc(s.nome)}</b>${selo(s.status)}</header><p class="op-mut">${esc(s.publico || 'Público não informado')}</p><dl><div><dt>Posicionamentos</dt><dd>${esc(s.posicionamentos || 'Não informado')}</dd></div><div><dt>Conversão</dt><dd>${esc(s.evento || '—')}</dd></div><div><dt>Anúncios</dt><dd>${E.proj.anuncios.filter((a) => a.conjunto === s.id).length}</dd></div><div><dt>Investido</dt><dd>${val('g', s.t)}</dd></div><div><dt>Conversões</dt><dd>${val('r', s.t)}</dd></div><div><dt>Custo por conversão</dt><dd>${val('cpr', s.t)}</dd></div></dl></a>`).join('')}</div>` : '<div class="op-vazio"><b>Nenhum conjunto aqui</b></div>'),
    anuncios(x) {
      const l = [...x.ads].sort((a, b) => (b.t.g || 0) - (a.t.g || 0)); if (!l.length) return '<div class="op-vazio"><b>Nenhum anúncio aqui</b></div>';
      return `${aviso(x)}<div class="ax-ads">${l.slice(0, E.pagAds * 24).map((a) => `<a class="ax-ad vx-glass" href="${url('geral', 'a', a.id)}" data-tilt>${capa(a)}<div><header><b title="${esc(a.nome)}">${esc(a.nome)}</b>${selo(a.status)}</header>${a.titulo ? `<p class="op-mut">${esc(a.titulo)}</p>` : ''}<dl>${['g', 'i', 'c', 'ctr', 'cpc', 'r', 'cpr'].map((k) => `<div><dt>${k === 'cpr' ? 'Custo/conversão' : MET[k].n}</dt><dd>${val(k, a.t)}</dd></div>`).join('')}</dl></div></a>`).join('')}</div>${l.length > E.pagAds * 24 ? '<button type="button" class="btn ax-mais" data-a="maisads">Mostrar mais anúncios</button>' : ''}`;
    },
    conversoes(x, S) {
      const t = S.total, px = E.proj.projeto.pixel, ev = E.proj.eventos, vs = E.proj.vendas.filter((v) => x.camps.some((c) => c.id === v.campanha)), nomeEv = x.c?.evento || 'Lead';
      const et = [['Cliques no link', t.c], ['Visitas à página', t.pv], ['Contatos (toque no WhatsApp)', t.ct], ['Leads (quiz concluído)', t.l], ...(t.co ? [['Compras', t.co]] : [])], mx = Math.max(1, ...et.map(([, v]) => v));
      return `${aviso(x)}<div class="ax-2"><section class="vx-glass"><header><h2>Do clique à conversão</h2></header>${t.tem ? `<ol class="ax-funil">${et.map(([n, v]) => `<li><span>${n}</span><b>${nInt(v)}</b><i style="--p:${v / mx}"></i></li>`).join('')}</ol>` : `<p class="op-mut">${motivoVazio(x.camps).join('')}</p>`}<dl class="ax-res"><div><dt>Conversões</dt><dd>${val('r', t)}</dd></div><div><dt>Custo por conversão</dt><dd>${val('cpr', t)}</dd></div><div><dt>Taxa de conversão</dt><dd>${val('tx', t)}</dd></div></dl></section>
        <section class="vx-glass"><header><h2>Eventos</h2><span class="vx-sub">${ev ? 'recebidos nos últimos 7 dias' : 'configurados no site'}</span></header>${tabela(['Evento', 'Recebidos'], (px?.eventos || []).map((e) => [`${esc(e)}${e === nomeEv ? ' <span class="ax-tag">conversão da campanha</span>' : ''}`, ev ? nInt(ev.cont[e] || 0) : 'Sem leitura']), 'Nenhum evento configurado neste projeto.')}</section></div>
        <section class="vx-glass ax-sec"><header><h2>Origem das conversões</h2><span class="vx-sub">por anúncio</span></header>${tabela(['Anúncio', 'Conversões', 'Custo por conversão', 'Taxa'], x.ads.slice(0, 50).map((a) => [`<a href="${url('geral', 'a', a.id)}">${esc(a.nome)}</a>`, val('r', a.t), val('cpr', a.t), val('tx', a.t)]), 'Nenhum anúncio aqui.')}</section>
        ${x.nv === 'p' || x.nv === 'c' ? `<section class="vx-glass ax-sec"><header><h2>Vendas que vieram dos anúncios</h2><span class="vx-sub">você registra quando fechar</span></header>${x.camps.length ? `<form class="ax-venda" data-f="venda"><label><span>Campanha</span><select name="campanha">${x.camps.map((c) => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')}</select></label><label><span>Valor (R$)</span><input name="valor" inputmode="decimal" required placeholder="0,00"></label><label><span>Dia</span><input name="dia" type="date" value="${new Date().toLocaleDateString('en-CA', TZ)}"></label><label><span>Cliente (opcional)</span><input name="cliente" maxlength="80"></label><button class="btn">Registrar venda</button></form>` : ''}${tabela(['Cliente', 'Dia', 'Valor', ''], vs.map((v) => [esc(v.cliente || 'Sem nome'), dataC(v.dia + 'T12:00:00Z'), brl(v.valor), `<button type="button" class="vx-link" data-a="tirarvenda" data-v="${esc(v.id)}">Remover</button>`]), 'Nenhuma venda registrada.')}</section>` : ''}`;
    },
    rastreamento() {
      const { projeto: p, conexao: cx, eventos: ev } = E.proj, px = p.pixel, PAD = ['PageView', 'ViewContent', 'Lead', 'Contact', 'CompleteRegistration', 'Purchase'], on = cx.estado === 'sincronizado' || cx.estado === 'desatualizado';
      const mudos = ev && px ? px.eventos.filter((e) => !ev.cont[e]) : [], alertas = [!px?.id && 'Este projeto não tem Pixel. Sem ele, a Meta não sabe quem virou lead.', px?.erro && 'O Pixel não respondeu: ' + px.erro, px?.indisponivel && 'A Meta marcou o Pixel como indisponível.', cx.erro, mudos.length && `Nenhum ${mudos.join(', ')} recebido nos últimos 7 dias.`].filter(Boolean);
      return `${alertas.length ? `<ul class="ax-alertas">${alertas.map((a) => `<li>${svg(IC.alerta)}${esc(a)}</li>`).join('')}</ul>` : ''}<div class="ax-2"><section class="vx-glass"><header><h2>Conexão com a Meta</h2>${chipCx(cx)}</header>
        <ul class="ax-diag">${item(p.conta ? 'ok' : 'falta', 'Conta de anúncios', p.conta ? esc(p.conta) : 'Falta o número da conta')}${item(cx.tokenPresente ? (cx.estado === 'expirado' ? 'ruim' : 'ok') : 'falta', 'Acesso de leitura', cx.tokenPresente ? (cx.estado === 'expirado' ? 'O token venceu' : 'Token encontrado no robô') : 'Falta o token META_ADS_TOKEN no arquivo bot/.env')}${item(cx.ultima ? 'ok' : 'falta', 'Primeira sincronização', cx.ultima ? dataH(cx.ultima) : 'Ainda não aconteceu')}</ul>
        ${cx.tokenPresente ? '' : '<details class="ax-como"><summary>Como conectar</summary><ol><li>No Gerenciador de Negócios da Meta, crie um usuário do sistema com acesso só de leitura a esta conta de anúncios.</li><li>Gere um token para ele com a permissão <code>ads_read</code>.</li><li>Cole no arquivo <code>bot/.env</code>, na linha <code>META_ADS_TOKEN=</code>. Não cole aqui nem no chat.</li><li>Volte e toque em Verificar conexão.</li></ol></details>'}
        <button type="button" class="btn" data-a="sincronizar">${svg(IC.gira)}${cx.tokenPresente ? 'Sincronizar agora' : 'Verificar conexão'}</button></section>
        <section class="vx-glass"><header><h2>Pixel</h2></header><ul class="ax-diag">${item(px?.id ? 'ok' : 'falta', 'Meta Pixel', px?.id ? `ID ${esc(px.id)}` : 'Não configurado')}${item(px?.dominio ? 'ok' : 'falta', 'Domínio', esc(px?.dominio || 'Não informado'))}${item(px?.ultimo ? 'ok' : 'falta', 'Último sinal', px?.ultimo ? dataH(px.ultimo) : on ? 'Nenhum sinal recebido' : 'Aparece depois da conexão')}${item(px?.capi ? 'ok' : 'falta', 'API de Conversões', px?.capi ? 'Ligada' : 'Não configurada. Hoje a medição é só pelo navegador')}${item('falta', 'Qualidade da correspondência', 'A Meta só informa com a API de Conversões ligada')}</ul></section></div>
        <section class="vx-glass ax-sec"><header><h2>Eventos</h2><span class="vx-sub">${ev ? 'últimos 7 dias, lidos em ' + dataH(ev.em) : 'recebimento aparece depois da conexão'}</span></header>${tabela(['Evento', 'No site', 'Recebidos'], PAD.map((e) => { const c = px?.eventos?.includes(e); return [e, c ? '<span class="ax-sim">Configurado</span>' : 'Não usado', ev ? nInt(ev.cont[e] || 0) : '—']; }), '')}</section>`;
    },
    orcamento(x, S) {
      const t = S.total, parado = x.camps.every(semGasto), g = t.tem ? t.g : parado ? 0 : null, tot = x.camps.filter((c) => c.orcamento?.tipo === 'total').reduce((a, c) => a + c.orcamento.valor, 0), dia = x.camps.filter((c) => c.orcamento?.tipo === 'diario').reduce((a, c) => a + c.orcamento.valor, 0), cT = x.camps.filter((c) => c.orcamento?.tipo === 'total'), usado = cT.every((c) => c.gt?.tem || semGasto(c)) ? cT.reduce((a, c) => a + (c.gt?.g || 0), 0) : null, ads = x.ads.filter((a) => a.t.tem && a.t.g > 0).sort((a, b) => b.t.g - a.t.g).slice(0, 12), mx = ads[0]?.t.g || 1, teto = x.nv === 'p' ? E.proj.projeto.teto : 0;
      return `${aviso(x)}<div class="ax-2"><section class="vx-glass"><header><h2>Orçamento</h2>${btnOlho()}</header><dl class="ax-orc"><div><dt>Total</dt><dd>${tot ? brl(tot) : 'Não usado'}</dd></div><div><dt>Por dia</dt><dd>${dia ? brl(dia) : 'Não usado'}</dd></div><div><dt>Investido (${PER.find(([d]) => d === U.dias)[1].toLowerCase()})</dt><dd>${g == null ? 'Sem leitura' : brl(g)}</dd></div><div><dt>Saldo do total</dt><dd>${!tot ? '—' : usado == null ? 'Sem leitura' : brl(Math.max(0, tot - usado))}</dd></div></dl>${teto ? `<p class="op-mut">Teto combinado: ${brl(teto)}, já com o imposto que a Meta soma na cobrança.</p>` : ''}</section>
        <section class="vx-glass"><header><h2>Para onde foi o dinheiro</h2><span class="vx-sub">por anúncio</span></header>${ads.length ? `<ol class="ax-funil">${ads.map((a) => `<li><span>${esc(a.nome)}</span><b>${brl(a.t.g)}</b><i style="--p:${a.t.g / mx}"></i></li>`).join('')}</ol>` : `<p class="op-mut">${motivoVazio(x.camps).join('')}</p>`}</section></div>
        <section class="vx-glass ax-sec"><header><h2>Mudanças de orçamento</h2></header>${histo(doEscopo(x).filter((h) => h.tipo === 'orcamento'))}</section>`;
    },
    ia(x, S) {
      const alvo = x.c?.id || E.proj.projeto.id, a = E.proj.analises[alvo], tem = S.total.tem && S.total.i > 0;
      return `<section class="vx-glass ax-ia"><header><h2>${svg(IC.ia)}Central de IA</h2><button type="button" class="btn primary" data-a="analisar" ${tem ? '' : 'disabled'}>${a ? 'Analisar de novo' : 'Analisar agora'}</button></header><p class="op-mut">${tem ? 'A IA lê só os números reais do período escolhido. Aprovar uma sugestão apenas registra a sua decisão: nada muda na Meta sozinho.' : `${motivoVazio(x.camps).join('').replace('O gráfico aparece', 'A análise libera')} Ela vai comparar anúncios, achar custo alto, oportunidades, problemas de conversão e falhas de rastreamento.`}</p>
        ${a ? `<p class="ax-resumo">${esc(a.resumo)}</p><small class="op-mut">Feita em ${dataH(a.em)} · ${PER.find(([d]) => d === a.dias)[1].toLowerCase()}</small><ol class="ax-sug">${a.sugestoes.map((s) => `<li class="${esc(s.decisao || '')}"><b>${esc(s.titulo)}</b><p>${esc(s.explicacao)}</p><dl><dt>Por quê</dt><dd>${esc(s.justificativa)}</dd><dt>O que fazer</dt><dd>${esc(s.acao)}</dd></dl>${s.decisao ? `<em>${s.decisao === 'aprovada' ? 'Aprovada por você' : 'Dispensada'}</em>` : `<div class="ax-bts"><button type="button" class="btn" data-a="decidir" data-v="aprovada" data-id="${esc(s.id)}">Aprovar</button><button type="button" class="vx-link" data-a="decidir" data-v="dispensada" data-id="${esc(s.id)}">Dispensar</button></div>`}</li>`).join('')}</ol>` : ''}</section>`;
    },
    historico: (x) => `<section class="vx-glass">${histo(doEscopo(x))}</section>`,
  };
  const rascunho = (c) => `<section class="vx-glass ax-sec"><header><h2>Para publicar este rascunho</h2></header><p class="op-mut">${esc(c.notas?.porque || '')}</p><ul class="ax-diag">${[...(c.notas?.faltando || []), ...(c.orcamento ? [] : ['Definir o orçamento'])].map((f) => item('falta', 'Falta', esc(f))).join('')}${(c.notas?.rastreamento || []).map((f) => item('falta', 'Conferir', esc(f))).join('')}</ul></section>`;

  /* ---------------- adicionar com IA ---------------- */
  const OBJS = ['Leads', 'Vendas', 'Tráfego', 'Reconhecimento'];
  function dialogo() { let d = $('#axDlg'); if (!d) { d = document.createElement('dialog'); d.id = 'axDlg'; d.className = 'ax-dlg op'; d.setAttribute('aria-labelledby', 'axDlgT'); document.body.append(d); d.addEventListener('click', clicar); d.addEventListener('submit', enviar); d.addEventListener('close', () => { E.ped = null; }); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); } return d; }
  function abrirIA() {
    const d = dialogo(), ps = E.estado?.projetos || (E.proj ? [E.proj.projeto] : []), at = E.rota.proj; E.plano = null;
    d.innerHTML = `<form data-f="plano"><header><h2 id="axDlgT">${svg(IC.ia)}Adicionar com IA</h2><button type="button" class="ax-ico" data-a="fechar" aria-label="Fechar">${svg(IC.x)}</button></header><p class="op-mut">Conte do seu jeito. A IA monta campanha, conjuntos e anúncios para você revisar. Nada é publicado.</p>
      <label><span>Projeto</span><select name="projeto">${ps.map((p) => `<option value="${esc(p.id)}" ${p.id === at ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}<option value="" ${ps.length ? '' : 'selected'}>Novo cliente ou projeto</option></select></label><label data-novo ${ps.length ? 'hidden' : ''}><span>Nome do novo cliente</span><input name="novoProjeto" maxlength="80"></label>
      <label><span>O que você quer anunciar?</span><textarea name="pedido" rows="5" required minlength="12" placeholder="Produto ou serviço, para quem, região, o que a pessoa deve fazer depois do clique e os vídeos ou fotos que você já tem"></textarea></label>
      <fieldset><legend>Objetivo</legend><label class="ax-chip"><input type="radio" name="objetivo" value="" checked><span>A IA sugere</span></label>${OBJS.map((o) => `<label class="ax-chip"><input type="radio" name="objetivo" value="${o}"><span>${o}</span></label>`).join('')}</fieldset>
      <div class="ax-dupla"><label><span>Orçamento em R$ (opcional)</span><input name="orcamento" inputmode="decimal" placeholder="0,00"></label><label><span>Esse valor é</span><select name="tipo"><option value="total">No total</option><option value="diario">Por dia</option></select></label></div>
      <p class="op-alerta" data-erro hidden></p><footer><button type="button" class="btn" data-a="fechar">Cancelar</button><button class="btn primary">Montar estrutura</button></footer></form>`;
    if (!d.open) d.showModal();
  }
  const dinheiro = (v) => { const s = String(v || '').replace(/[^\d.,]/g, ''); return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s) || 0; };
  const pensando = (t) => { dialogo().innerHTML = `<div class="ax-pensa" role="status"><span class="ax-mira"><i></i><i></i><i></i></span><h2 id="axDlgT">${t}</h2><p class="op-mut">Costuma levar menos de um minuto.</p><button type="button" class="btn" data-a="cancelar">Cancelar</button></div>`; return (E.ped = {}); };
  function verPlano() {
    const { plano: p, b } = E.plano, d = dialogo(), lst = (t, l) => (l?.length ? `<h3>${t}</h3><ul>${l.filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
    d.innerHTML = `<form data-f="ajuste"><header><h2 id="axDlgT">Revise a estrutura</h2><button type="button" class="ax-ico" data-a="fechar" aria-label="Fechar">${svg(IC.x)}</button></header>
      <div class="ax-arvore"><div class="n1"><small>Campanha · ${esc(p.campanha.objetivo)} · conversão ${esc(p.campanha.evento || 'Lead')}</small><b>${esc(p.campanha.nome)}</b><p>${esc(p.campanha.porque || '')}</p><p>Orçamento: ${dinheiro(b.orcamento) ? `${brl(dinheiro(b.orcamento))} ${b.tipo === 'diario' ? 'por dia' : 'no total'}` : 'a definir por você'}</p></div>${p.conjuntos.map((s) => `<div class="n2"><small>Conjunto</small><b>${esc(s.nome)}</b><p>${esc(s.publico || '')}${s.posicionamentos ? ' · ' + esc(s.posicionamentos) : ''}</p>${s.anuncios.map((a) => `<div class="n3"><small>Anúncio · ${esc(a.formato || '')}</small><b>${esc(a.titulo)}</b><p>${esc(a.texto || '')}</p>${a.ideia ? `<p class="op-mut">${esc(a.ideia)}</p>` : ''}</div>`).join('')}</div>`).join('')}</div>
      <div class="ax-notas">${lst('Falta você informar', p.faltando)}${lst('Rastreamento', p.rastreamento)}${lst('Atenção', p.alertas)}</div>
      <label><span>Quer mudar algo?</span><textarea name="ajuste" rows="2" placeholder="Ex.: deixe o público só em São Paulo"></textarea></label><p class="op-alerta" data-erro hidden></p>
      <footer><button class="btn">Pedir ajuste</button><button type="button" class="btn primary" data-a="aprovar">Aprovar e salvar rascunho</button></footer><p class="op-mut">Aprovar salva aqui no painel, como rascunho. Publicar na Meta é outro passo, sempre com a sua autorização.</p></form>`;
  }
  const erroDlg = (m) => { const p = $('[data-erro]', dialogo()); if (p) { p.textContent = m; p.hidden = false; } };
  async function enviar(e) {
    const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); const v = Object.fromEntries(new FormData(f));
    if (f.dataset.f === 'venda') { try { await api('/ads/venda', { ...v, valor: dinheiro(v.valor) }); toastar('Venda registrada'); abrir(); } catch (x) { toastar(x.message); } return; }
    if (f.dataset.f === 'plano') {
      if (!v.projeto && !v.novoProjeto.trim()) return erroDlg('Escreva o nome do cliente.'); const copia = v;
      const meu = pensando('Montando a estrutura'); try { const r = await api('/ads/ia/plano', { ...v, orcamento: dinheiro(v.orcamento) }); if (E.ped !== meu) return; E.plano = { plano: r.plano, b: copia }; verPlano(); }
      catch (x) { if (E.ped !== meu) return; abrirIA(); const g = $('form', dialogo()); for (const [k, w] of Object.entries(copia)) { const c = g.elements[k]; if (c) c.value = w; } $('[data-novo]', g).hidden = !!copia.projeto; erroDlg(x.message); } return;
    }
    if (!v.ajuste.trim()) return erroDlg('Escreva o que você quer mudar.'); const { plano, b } = E.plano, meu = pensando('Ajustando');
    try { const r = await api('/ads/ia/plano', { ...b, orcamento: dinheiro(b.orcamento), anterior: plano, ajuste: v.ajuste }); if (E.ped !== meu) return; E.plano.plano = r.plano; verPlano(); } catch (x) { if (E.ped !== meu) return; verPlano(); erroDlg(x.message); }
  }

  /* ---------------- ações ---------------- */
  const toastar = (t) => (typeof toast === 'function' ? toast(t) : 0);
  async function clicar(e) {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, v = b.dataset.v;
    const tentar = async (rota, corpo, msg) => { b.disabled = true; b.setAttribute('aria-busy', 'true'); try { const r = await api(rota, corpo); if (msg) toastar(msg); abrir(); return r; } catch (x) { toastar(x.message); b.disabled = false; b.removeAttribute('aria-busy'); } };
    if (a === 'ocultar') { U.oculto = !U.oculto; salvarU(); pintar(); } if (a === 'conta') { U.conta = v; salvarU(); pintar(); $(`[data-a="conta"][data-v="${v}"]`, raiz())?.focus(); }
    if (a === 'met') { U.met = v; salvarU(); $$('[data-a="met"]', raiz()).forEach((x) => { x.classList.toggle('on', x.dataset.v === v); x.setAttribute('aria-pressed', x.dataset.v === v); }); grafico($('#axChart'), { ...E.graf, met: v }); }
    if (a === 'limpar') { Object.assign(U, { busca: '', status: 'todas', plat: '', obj: '' }); salvarU(); telaInicio(); }
    if (a === 'mais') { E.pag++; pintarLista(); } if (a === 'maisads') { E.pagAds++; pintar(); } if (a === 'nova') abrirIA(); if (a === 'fechar' || a === 'cancelar') dialogo().close(); if (a === 'tentar') abrir();
    if (a === 'sincronizar') tentar('/ads/sincronizar', {}, 'Dados atualizados'); if (a === 'analisar') { b.textContent = 'Analisando…'; tentar('/ads/ia/analise', { projeto: E.rota.proj, campanha: escopo().c?.id, dias: U.dias }, 'Análise pronta').then((r) => { if (!r) b.textContent = 'Analisar agora'; }); }
    if (a === 'decidir') tentar('/ads/ia/decidir', { alvo: escopo().c?.id || E.rota.proj, id: b.dataset.id, decisao: v }); if (a === 'arquivar') { const c = escopo().c; tentar('/ads/arquivar', { campanha: c.id, arquivar: !c.arquivada }, c.arquivada ? 'Voltou para a lista' : 'Arquivada aqui no painel. Na Meta nada mudou'); } if (a === 'tirarvenda') tentar('/ads/venda/remover', { id: v }, 'Venda removida');
    if (a === 'aprovar') { b.disabled = true; try { const { plano, b: f } = E.plano; const r = await api('/ads/ia/aprovar', { ...f, orcamento: dinheiro(f.orcamento), plano }); dialogo().close(); toastar('Rascunho salvo no projeto'); location.hash = `#/ads/p/${r.projeto}/geral/c/${r.campanha}`; } catch (x) { erroDlg(x.message); b.disabled = false; } }
    if (a === 'video') { const x = escopo().a, vd = document.createElement('video'); vd.src = base() + '/ads/midia/' + encodeURIComponent(x.video); vd.controls = vd.autoplay = vd.playsInline = true; vd.className = 'ax-video'; b.replaceWith(vd); }
  }
  function mudar(e) { const k = e.target.dataset?.c; if (!k) return; U[k] = k === 'dias' ? Number(e.target.value) : e.target.value; E.pag = 1; salvarU(); if (k === 'dias') abrir(); else pintarLista(); }
  function inclinar(e) { if (e.pointerType === 'touch' || calmo()) return; const p = e.target.closest?.('[data-tilt]'); if (E.tilt && E.tilt !== p) { E.tilt.style.setProperty('--rx', '0deg'); E.tilt.style.setProperty('--ry', '0deg'); } E.tilt = p; if (!p) return; const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, f = r.width > 800 ? 1.2 : 4; p.style.setProperty('--ry', ((x - 0.5) * f).toFixed(2) + 'deg'); p.style.setProperty('--rx', ((0.5 - y) * f).toFixed(2) + 'deg'); p.style.setProperty('--lx', (x * 100).toFixed(1) + '%'); p.style.setProperty('--ly', (y * 100).toFixed(1) + '%'); ORB.tx = x * 2 - 1; ORB.ty = y * 2 - 1; }

  /* ---------------- rotas ---------------- */
  const falha = (m, volta) => { raiz().innerHTML = `<div class="op ax"><div class="op-head"><h1>ADS</h1></div><div class="op-vazio">${svg(IC.alerta)}<b>${esc(m)}</b>${volta ? `<a class="btn" href="${volta}">Voltar ao projeto</a>` : '<button type="button" class="btn" data-a="tentar">Tentar de novo</button>'}</div></div>`; };
  const pintar = () => { const y = scrollY; E.rota.proj ? telaProjeto(E.serie) : telaInicio(); scrollTo(0, y); };
  async function abrir() {
    const p = location.hash.split('/').slice(2).map((x) => { try { return decodeURIComponent(x); } catch { return x; } }), antes = E.rota; // ['p', proj, aba, nv, id]
    E.rota = p[0] === 'p' && p[1] ? { proj: p[1], aba: p[2] || 'geral', nv: 'csa'.includes(p[3]) && p[4] ? p[3] : 'p', id: p[3] && p[4] ? p[4] : p[1] } : {}; const R = E.rota, meu = ++E.pedido, outro = antes.proj !== R.proj || antes.id !== R.id; if (outro) { E.pagAds = 1; riscaDe = null; }
    if (!R.proj) delete raiz().dataset.alvo; const chaveT = R.proj || 'inicio'; if (raiz().dataset.tela !== chaveT) { raiz().dataset.tela = chaveT; raiz().innerHTML = '<div class="op ax ax-esq" role="status" aria-label="Carregando"><i></i><i></i><i></i></div>'; }
    /* o Chrome segura o pedido até a pessoa liberar o acesso ao computador: explica em vez de carregar para sempre */
    const dica = setTimeout(async () => { const q = await Promise.any(['loopback-network', 'local-network-access'].map((name) => navigator.permissions.query({ name }))).catch(() => null), k = $('.ax-esq', raiz()); if (k && meu === E.pedido && !$('p', k)) k.insertAdjacentHTML('afterbegin', `<p>${q?.state === 'prompt' ? 'O navegador está pedindo permissão para falar com o robô deste computador. Toque em <b>Permitir</b> no aviso, perto da barra de endereço.' : 'O robô está demorando para responder. Aguarde mais um pouco.'}</p>`); }, 2500);
    try {
      if (!R.proj) { const e = await ver('/ads/estado?dias=' + U.dias); if (meu !== E.pedido) return; E.estado = e; E.proj = null; }
      else { const nv = { p: 'projeto', c: 'campanha', s: 'conjunto', a: 'anuncio' }[R.nv]; const [j, s] = await Promise.all([ver(`/ads/projeto?id=${encodeURIComponent(R.proj)}&dias=${U.dias}`), ver(`/ads/serie?nivel=${nv}&id=${encodeURIComponent(R.id)}&dias=${U.dias}`)]); if (meu !== E.pedido) return; E.proj = j; E.serie = s; }
      pintar(); if (outro) scrollTo(0, 0);
    } catch (e) { if (meu === E.pedido) falha(e.message); } finally { clearTimeout(dica); }
  }
  let pronto = false;
  function render() { if (!pronto) { pronto = true; const r = raiz(); r.addEventListener('click', clicar); r.addEventListener('submit', enviar); r.addEventListener('change', mudar); r.addEventListener('input', (e) => { if (e.target.dataset.c === 'busca') mudar(e); }); r.addEventListener('pointermove', inclinar); r.addEventListener('pointerleave', () => inclinar({ target: document })); document.addEventListener('change', (e) => { if (e.target.name === 'projeto' && e.target.closest('#axDlg')) $('[data-novo]', dialogo()).hidden = !!e.target.value; }); } abrir(); }
  document.addEventListener('lv:view', (e) => { if (e.detail !== 'ads') { cancelAnimationFrame(ORB.raf); E.pedido++; if (raiz()) delete raiz().dataset.tela; $('#axDlg')?.close(); } });
  window.Ads = { render };
})();
