/* Página do painel do dono (painel.html): números reais do site e edição completa.
   Recebe o mesmo endereço do site (?s=...). Tudo passa pelas funções do banco com a senha do dono. */
(async function () {
  const B = window.NexoBase, app = document.getElementById('app');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n) => Number(n || 0).toLocaleString('pt-BR'), copia = (o) => JSON.parse(JSON.stringify(o));
  const ICO = {
    num: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', ed: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>', pw: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    ver: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', sair: '<path d="M10 4H4v16h6M15 8l4 4-4 4M19 12H9"/>', cima: '<path d="m6 15 6-6 6 6"/>', baixo: '<path d="m6 9 6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', esq: '<path d="m15 6-6 6 6 6"/>',
  };
  const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
  const erroTela = (t) => { app.innerHTML = `<p class="carrega">${esc(t)}</p>`; };

  /* ---------- dados do site (mesmo formato do demo.html) ---------- */
  const bytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function ler() {
    const p = new URLSearchParams(location.search), s = p.get('s');
    if (!s) return JSON.parse(new TextDecoder().decode(bytes(p.get('d'))));
    if (s[0] !== 'z') return JSON.parse(new TextDecoder().decode(bytes(s.slice(1))));
    return JSON.parse(await new Response(new Blob([bytes(s.slice(1))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
  }
  let D, salvo;
  try { D = await ler(); } catch { return erroTela('Abra o painel pelo cadeado que fica no fim do seu site.'); }
  if (!B || !B.cfg().url) return erroTela('O painel ainda não está ligado. Fale com a Nexo Digital.');
  if (B.kit) D = await B.kit(D);
  if (D.lg && !D.ac && LSite.corDaLogo) { try { const c = await LSite.corDaLogo(D.lg); if (c) D.ac = c; } catch { /* sem cor */ } }
  try { salvo = await B.conteudo(D); } catch { return erroTela('Sem conexão agora. Recarregue a página para tentar de novo.'); }
  const DEMO = B.demo(D), KEY = B.chave(D), SITE = (() => { const u = new URL('demo.html', location.href); u.search = location.search; return u.href; })();
  const nomeLimpo = (n) => String(n || '').split(/\s+[|–—-]\s+/)[0].trim() || String(n || '');
  const atual = () => Object.assign({}, D, B.limpa(salvo, D));
  const nome = () => { const a = atual(); return a.dn || nomeLimpo(a.n); };
  let senha = localStorage.getItem(KEY) || '', aba = 'num', dias = 30, ultimo = null;

  const toast = (t) => { let e = $('.toast'); if (!e) { e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 3200); };

  /* ---------- entrada ---------- */
  function login(msg) {
    document.title = 'Painel · ' + nome();
    app.innerHTML = `<div class="login"><div class="lado"><img src="nexo/nexo-logotipo-branco.png" alt="Nexo Digital"><h1>Seu site, seus números, do seu jeito.</h1><p>Veja quem visita, de onde vem e quem chama. Mude o que quiser, quando quiser.</p></div>
      <form><h2>${esc(nome())}</h2><p class="mut">Área do dono do site</p><label class="c"><span>Senha</span><input id="sn" type="password" autocomplete="current-password" autocapitalize="off" required></label><button class="bt">Entrar</button><p class="st err" role="alert">${esc(msg || '')}</p>
      <small>Esqueceu a senha? ${D.w ? `<a href="https://wa.me/${esc(String(D.w).replace(/\D/g, ''))}?text=${encodeURIComponent('Oi! Esqueci a senha do painel do site ' + nome() + '.')}" target="_blank" rel="noopener">Fale com a Nexo Digital</a>` : 'Fale com a Nexo Digital'}</small></form></div>`;
    $('#sn').focus();
    $('form').onsubmit = async (e) => {
      e.preventDefault(); const s = $('#sn').value.trim(), st = $('.st'), b = $('form .bt'); if (!s) return; b.disabled = true; st.textContent = '';
      try { const r = await B.rpc('site_login', { p_site: D.sid, p_token: s }); if (r && r.ok) { senha = s; localStorage.setItem(KEY, s); return tela(); } st.textContent = 'Senha não confere.'; } catch { st.textContent = 'Sem conexão agora. Tente de novo.'; }
      b.disabled = false;
    };
  }
  const sair = (msg) => { if (mudou() && !msg && !confirm('Sair sem salvar as alterações?')) return; localStorage.removeItem(KEY); senha = ''; E = null; login(msg); };

  function tela() {
    const a = atual();
    app.innerHTML = `<div class="tela"><aside class="menu"><div class="marca">${a.lg ? `<img class="lg" src="${esc(a.lg)}" alt="">` : `<span class="lg">${esc(nome().charAt(0).toUpperCase())}</span>`}<b>${esc(nome())}</b></div>
      <nav aria-label="Painel">${[['num', 'Números'], ['ed', 'Editar site'], ['pw', 'Senha']].map(([k, t]) => `<button data-a="${k}">${ic(k)}${t}</button>`).join('')}</nav>
      <div class="pe"><a class="bt sec" href="${esc(SITE)}" target="_blank" rel="noopener" aria-label="Abrir meu site">${ic('ver')}<span class="tx">Abrir meu site</span></a><button class="bt sec" id="sair" aria-label="Sair">${ic('sair')}<span class="tx">Sair</span></button><img src="nexo/nexo-logotipo-branco.png" alt="Nexo Digital"></div></aside><main></main></div>`;
    $$('.menu nav button').forEach((b) => { b.onclick = () => { aba = b.dataset.a; abre(); }; }); $('#sair').onclick = () => sair(); abre();
  }
  function abre() {
    $$('.menu nav button').forEach((b) => { const on = b.dataset.a === aba; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
    const b = $('.barra'); if (b) b.remove(); scrollTo(0, 0); ({ num: numeros, ed: editar, pw: trocar })[aba]();
  }

  /* ---------- números ---------- */
  async function numeros() {
    const m = $('main');
    m.innerHTML = `<div class="topo"><div><h1>Números do site</h1><p class="mut">Visitas e contatos reais, contados pelo próprio site.</p></div><div class="seg" role="group" aria-label="Período">${[7, 30, 90].map((n) => `<button data-d="${n}" class="${n === dias ? 'on' : ''}" aria-pressed="${n === dias}">${n} dias</button>`).join('')}</div></div><div id="n"><p class="mut">Carregando…</p></div>`;
    $$('.seg button').forEach((b) => { b.onclick = () => { dias = +b.dataset.d; numeros(); }; });
    let r; const pedido = dias; try { r = await B.rpc('painel_dados', { p_site: D.sid, p_token: senha, p_dias: dias }); } catch { r = null; }
    if (!$('#n') || pedido !== dias) return;
    if (r && r.erro) return sair('A senha mudou. Entre de novo.');
    if (!r || !r.dias) { $('#n').innerHTML = '<p class="err">Não consegui carregar os números. Tente de novo em instantes.</p>'; return; }
    ultimo = r; desenha(r);
  }
  const data = (s, o) => new Date(s + 'T12:00:00').toLocaleDateString('pt-BR', o || { day: '2-digit', month: '2-digit' });
  const SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const ORI = { google: 'Google', instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', direto: 'Link direto', outro: 'Outros sites' };
  function desenha(r) {
    const a = r.atual, b = r.antes, v = a.visita || 0, c = (a.whatsapp || 0) + (a.ligar || 0), v0 = b.visita || 0, c0 = (b.whatsapp || 0) + (b.ligar || 0);
    const dif = (x, y) => { if (!y) return '<em>Sem período anterior para comparar</em>'; const p = Math.round((x - y) / y * 100); return `<em class="${p > 0 ? 'up' : p < 0 ? 'dn' : ''}"><i>${p > 0 ? '▲ ' : p < 0 ? '▼ ' : ''}${Math.abs(p)}%</i> ${p ? 'contra' : 'igual a'} os ${dias} dias anteriores</em>`; };
    const melhor = r.dias.reduce((x, y) => (y.v > x.v ? y : x), r.dias[0]), hoje = r.dias[r.dias.length - 1];
    const barras = (l) => { const t = l.filter((x) => x[1]).sort((x, y) => y[1] - x[1]), mx = Math.max(1, ...t.map((x) => x[1])), s = t.reduce((q, x) => q + x[1], 0); return t.length ? `<div class="hb">${t.map((x) => `<div><span>${esc(x[0])}</span><span>${nf(x[1])} <small class="mut">(${Math.round(x[1] / s * 100)}%)</small></span><u><i style="width:${x[1] / mx * 100}%"></i></u></div>`).join('')}</div>` : '<p class="vazio">Ainda sem registros neste período.</p>'; };
    /* leitura em palavras (data-storytelling): o que os números dizem e um próximo passo. Só com 20 visitas ou mais, para não tirar conclusão de pouco dado */
    const leitura = () => {
      if (v < 20) return '';
      const ori = Object.entries(r.origem).sort((x, y) => y[1] - x[1])[0], h = r.horas.indexOf(Math.max(...r.horas)), taxa = Math.round(c / v * 100);
      const fato = `${ori && ori[1] ? `A maior parte das visitas veio de <b>${esc(ORI[ori[0]] || ori[0])}</b>, e o` : 'O'} horário mais movimentado foi das <b>${h}h às ${h + 1}h</b>. A cada 100 visitas, <b>${nf(taxa)}</b> ${taxa === 1 ? 'virou' : 'viraram'} contato.`;
      const passo = !c ? 'Ninguém tocou no WhatsApp ainda. Confira em Editar site se o número está certo e deixe seus principais serviços no começo.' : v0 >= 20 && v < v0 * .8 ? 'As visitas caíram. Poste o link do site nos Stories e confira se ele está na bio e no perfil do Google.' : `Responda rápido nesse horário e poste um pouco antes das ${h}h.`;
      return `<div class="aviso"><p><b>O que os números dizem.</b> ${fato}<br><b>Próximo passo:</b> ${passo}</p></div>`;
    };
    $('#n').innerHTML = `${r.inicial && !DEMO ? '<div class="aviso"><p><b>Você ainda usa a senha inicial.</b> Crie a sua para que só você possa mexer no site.</p><button class="bt p" id="cria">Criar minha senha</button></div>' : ''}
      ${v ? '' : '<div class="aviso"><p><b>Nenhuma visita neste período.</b> Coloque o link do site no Instagram, no WhatsApp e no perfil do Google.</p><button class="bt p" id="cp">Copiar link do site</button></div>'}
      ${leitura()}
      <div class="kp"><div class="card"><span>Visitas</span><b>${nf(v)}</b>${dif(v, v0)}</div><div class="card"><span>Contatos</span><b>${nf(c)}</b>${dif(c, c0)}</div>
      <div class="card"><span>Contatos a cada 100 visitas</span><b>${v ? nf(Math.round(c / v * 100)) : '–'}</b><em>WhatsApp e ligações</em></div><div class="card"><span>Visitas hoje</span><b>${nf(hoje.v)}</b><em>${melhor.v ? `Melhor dia: ${data(melhor.d)}, com ${nf(melhor.v)}` : 'Contando desde ' + data(r.desde)}</em></div></div>
      <div class="gr"><section class="card w6"><h2>Visitas e contatos por dia</h2><div class="leg"><span><i style="background:var(--v)"></i>Visitas</span><span><i style="background:var(--c)"></i>Contatos</span></div><div class="plot" id="g1"></div>
      <details class="tb"><summary>Ver em tabela</summary><div><table><thead><tr><th>Dia</th><th>Visitas</th><th>Contatos</th></tr></thead><tbody>${r.dias.slice().reverse().map((x) => `<tr><td>${data(x.d)}</td><td>${nf(x.v)}</td><td>${nf(x.c)}</td></tr>`).join('')}</tbody></table></div></details></section>
      <section class="card w2"><h2>De onde vieram</h2>${barras(Object.entries(r.origem).map(([k, n]) => [ORI[k] || k, n]))}</section>
      <section class="card w2"><h2>O que tocaram no site</h2>${barras([['WhatsApp', a.whatsapp || 0], ['Ligar', a.ligar || 0], ['Como chegar', a.mapa || 0], ['Instagram', a.instagram || 0]])}</section>
      <section class="card w2"><h2>Aparelho usado</h2>${barras([['Celular', r.disp.celular || 0], ['Computador', r.disp.computador || 0]])}</section>
      <section class="card"><h2>Visitas por horário</h2><p>Bom para saber quando responder e postar</p><div class="plot" id="g2"></div></section><section class="card"><h2>Visitas por dia da semana</h2><p>Soma dos últimos ${dias} dias</p><div class="plot" id="g3"></div></section></div>`;
    if ($('#cria')) $('#cria').onclick = () => { aba = 'pw'; abre(); };
    if ($('#cp')) $('#cp').onclick = () => navigator.clipboard.writeText(SITE).then(() => toast('Link copiado.'), () => toast('Não consegui copiar. Abra o site e copie o endereço.'));
    graficos();
  }
  const teto = (m) => { if (m <= 4) return 4; const p = 10 ** Math.floor(Math.log10(m)); return [1, 2, 4, 6, 8, 10].map((x) => x * p).find((x) => x >= m); };
  function graficos() {
    if (!ultimo || !$('#g1')) return; linhas($('#g1'), ultimo.dias);
    colunas($('#g2'), ultimo.horas.map((n, i) => ({ n, t: `${i}h às ${i + 1}h`, r: i % 6 ? '' : i + 'h' })));
    colunas($('#g3'), [1, 2, 3, 4, 5, 6, 0].map((i) => ({ n: ultimo.semana[i], t: SEM[i], r: SEM[i].slice(0, 3) })));
  }
  const dica = (el, html, x) => { const t = $('.tip', el); t.innerHTML = html; t.style.opacity = 1; const w = t.offsetWidth; t.style.transform = `translate(${Math.max(0, Math.min(el.clientWidth - w, x - w / 2))}px,-100%)`; };
  const grade = (W, H, L, T, base, mx) => [0, .5, 1].map((f) => { const y = base - f * (base - T); return `<line x1="${L}" x2="${W}" y1="${y}" y2="${y}" stroke="#262a66"/><text x="${L - 10}" y="${y + 4}" text-anchor="end">${nf(mx * f)}</text>`; }).join('');
  function linhas(el, l) {
    const W = el.clientWidth, H = 250, L = 40, T = 10, base = H - 28, mx = teto(Math.max(...l.map((x) => Math.max(x.v, x.c)))), X = (i) => L + 6 + i * (W - L - 12) / Math.max(1, l.length - 1), Y = (n) => base - n / mx * (base - T);
    const cam = (k) => l.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x[k]).toFixed(1)).join(''), passo = Math.ceil(l.length / Math.max(3, Math.floor(W / 90)));
    el.innerHTML = `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Visitas e contatos por dia; os valores estão na tabela abaixo" tabindex="0">${grade(W, H, L, T, base, mx)}<path d="${cam('v')}L${X(l.length - 1)} ${base}L${X(0)} ${base}Z" fill="#6a70ff" opacity=".12"/>
      <path d="${cam('v')}" fill="none" stroke="#6a70ff" stroke-width="2" stroke-linejoin="round"/><path d="${cam('c')}" fill="none" stroke="#1fa463" stroke-width="2" stroke-linejoin="round"/>
      ${l.map((x, i) => ((l.length - 1 - i) % passo ? '' : `<text x="${X(i)}" y="${H - 6}" text-anchor="${i === l.length - 1 ? 'end' : i ? 'middle' : 'start'}">${data(x.d)}</text>`)).join('')}<g class="cr" visibility="hidden"><line y1="${T}" y2="${base}" stroke="#a9add9"/><circle r="5" fill="#6a70ff" stroke="#10123a" stroke-width="2"/><circle r="5" fill="#1fa463" stroke="#10123a" stroke-width="2"/></g></svg><div class="tip"></div>`;
    const s = $('svg', el), g = $('.cr', el), [k1, k2] = $$('circle', g); let cur = l.length - 1;
    const vai = (i) => { cur = Math.max(0, Math.min(l.length - 1, i)); const x = X(cur), d = l[cur]; g.setAttribute('visibility', 'visible'); $('line', g).setAttribute('x1', x); $('line', g).setAttribute('x2', x); k1.setAttribute('cx', x); k1.setAttribute('cy', Y(d.v)); k2.setAttribute('cx', x); k2.setAttribute('cy', Y(d.c)); dica(el, `${data(d.d, { weekday: 'short', day: '2-digit', month: '2-digit' })}<br><b>${nf(d.v)}</b> visitas · <b>${nf(d.c)}</b> contatos`, x); };
    const some = () => { g.setAttribute('visibility', 'hidden'); $('.tip', el).style.opacity = 0; };
    s.onpointermove = s.onpointerdown = (e) => vai(Math.round((e.clientX - s.getBoundingClientRect().left - L - 6) / ((W - L - 12) / Math.max(1, l.length - 1)))); s.onpointerleave = s.onblur = some;
    s.onkeydown = (e) => { if (e.key === 'ArrowLeft') { vai(cur - 1); e.preventDefault(); } if (e.key === 'ArrowRight') { vai(cur + 1); e.preventDefault(); } };
  }
  function colunas(el, l) {
    const W = el.clientWidth, H = 190, L = 36, T = 10, base = H - 26, mx = teto(Math.max(...l.map((x) => x.n))), pas = (W - L) / l.length, w = Math.min(34, Math.max(3, pas - 4));
    el.innerHTML = `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(l.filter((x) => x.n).map((x) => x.t + ': ' + x.n).join('; ') || 'Sem visitas')}">${grade(W, H, L, T, base, mx)}${l.map((x, i) => { const h = x.n / mx * (base - T), cx = L + pas * (i + .5), r = Math.min(4, h, w / 2); return (h ? `<path d="M${cx - w / 2} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="#6a70ff"/>` : '') + (x.r ? `<text x="${cx}" y="${H - 6}" text-anchor="middle">${x.r}</text>` : '') + `<rect data-i="${i}" x="${L + pas * i}" y="0" width="${pas}" height="${base}" fill="transparent"/>`; }).join('')}</svg><div class="tip"></div>`;
    const s = $('svg', el); s.onpointermove = s.onpointerdown = (e) => { const i = e.target.dataset && e.target.dataset.i; if (i == null) return; dica(el, `${esc(l[i].t)}<br><b>${nf(l[i].n)}</b> visitas`, L + pas * (+i + .5)); }; s.onpointerleave = () => { $('.tip', el).style.opacity = 0; };
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (aba === 'num') graficos(); }, 150); });

  /* ---------- edição ---------- */
  const DIA = ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo'];
  const CAMPOS = ['dn', 'hl', 'sub', 'ab', 't', 'a', 'ig', 'm', 'ac', 'lg', 'hb', 'ph', 'h', 'sv', 'mc', 'eq'], LISTAS = { ph: 1, h: 1, sv: 1, mc: 1, eq: 1 };
  let E = null, sec = 'txt';
  const forma = (d) => { const o = {}; CAMPOS.forEach((k) => { o[k] = LISTAS[k] ? copia(d[k] || []) : String(d[k] || ''); }); o.dn = d.dn || nomeLimpo(d.n); o.ac = d.ac || ''; o.ig = o.ig.replace(/^@|https?:\/\/(www\.)?instagram\.com\//g, '').replace(/\/$/, ''); return o; };
  const base = () => forma(atual());
  function mudou() { return !!E && JSON.stringify(E) !== JSON.stringify(base()); }
  /* grava só o que difere do site original: assim o que o dono nunca tocou continua vindo do cadastro */
  function dados() { const o = forma(D), r = {}; CAMPOS.forEach((k) => { if (JSON.stringify(E[k]) !== JSON.stringify(o[k])) r[k] = E[k]; }); if (r.sv) r.sv = r.sv.filter((s) => s[0].trim()); if (r.eq) r.eq = r.eq.filter((x) => x.n.trim()); if (r.mc) r.mc = r.mc.filter((m) => m[0].trim()); return r; }
  let pv; const toca = () => { $('.barra') && $('.barra').classList.toggle('on', mudou()); clearTimeout(pv); pv = setTimeout(previa, 500); };
  function previa() {
    const f = $('.cel iframe'); if (!f) return; let y = 0; try { y = f.contentWindow.scrollY; } catch { /* ok */ }
    f.onload = () => { try { f.contentWindow.scrollTo(0, y); f.contentDocument.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a && !/^#/.test(a.getAttribute('href') || '')) e.preventDefault(); }, true); } catch { /* ok */ } };
    /* site Signature (vídeo/animação) aparece como ele é, não como o modelo Pro do ramo */
    var dd = Object.assign({}, D, B.limpa(dados(), D)), sg = dd.pro && window.NX_BIB && NX_BIB.B[dd.pro] && NX_BIB.B[dd.pro].sig && window.NX_SIG;
    f.srcdoc = (sg ? NX_SIG.page(dd.pro, dd) : LSite.page(dd, { exported: true })).replace('</head>', '<style>.intro,.fwa,.pv,.pv2,.cur,.cur2,.nxm-cv{display:none!important}html{scrollbar-width:none}</style></head>');
  }
  /* foto: reduz no aparelho, pede um caminho ao banco com a senha e envia */
  async function envia(arq, logo) {
    if (DEMO) throw new Error('Este é um site de demonstração: as fotos não são enviadas.');
    if (!/^image\//.test(arq.type)) throw new Error('Escolha um arquivo de imagem.');
    let im; try { im = await createImageBitmap(arq); } catch { throw new Error('Não consegui abrir esta imagem. Tente em JPG ou PNG.'); }
    const mx = logo ? 512 : 1600, k = Math.min(1, mx / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const blob = (t, q) => new Promise((ok) => c.toBlob(ok, t, q));
    let b = await blob('image/webp', .82); if (!b || b.type !== 'image/webp') b = await blob(logo ? 'image/png' : 'image/jpeg', .82);
    if (b.size > 1500000) b = await blob('image/jpeg', .6);
    const r = await B.rpc('site_envio_novo', { p_site: D.sid, p_token: senha, p_ext: { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' }[b.type] });
    if (!r || !r.ok) throw new Error((r && r.erro) || 'Não consegui enviar agora.');
    const C = B.cfg(), u = await fetch(`${C.url}/storage/v1/object/sites/${r.caminho}`, { method: 'POST', headers: { apikey: C.key, 'Content-Type': b.type, 'cache-control': 'max-age=31536000' }, body: b });
    if (!u.ok) throw new Error('A foto não foi aceita. Tente outra.');
    return `${C.url}/storage/v1/object/public/sites/${r.caminho}`;
  }
  const foto = (id, url, txt, cls = '') => `<div class="ft ${cls}">${url ? `<img src="${esc(url)}" alt="">` : `<span>${txt}</span>`}<input type="file" accept="image/*" data-f="${id}" aria-label="${esc(txt)}"${id === 'gal' ? ' multiple' : ''}></div>`;
  const campo = (k, t, o = {}) => `<label class="c"><span>${t}${o.mx && o.area ? `<small data-n="${k}">${E[k].length}/${o.mx}</small>` : ''}</span>${o.area ? `<textarea data-k="${k}" maxlength="${o.mx}" placeholder="${esc(o.ph || '')}">${esc(E[k])}</textarea>` : `<input data-k="${k}" value="${esc(E[k])}" maxlength="${o.mx || 200}" placeholder="${esc(o.ph || '')}" ${o.at || ''}>`}${o.d ? `<small>${o.d}</small>` : ''}</label>`;
  const faixas = (s) => { if (/24 horas/i.test(s)) return [['00:00', '23:59']]; const r = [], re = /(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/g; let m; while ((m = re.exec(s))) r.push([m[1].padStart(2, '0') + ':' + m[2], m[3].padStart(2, '0') + ':' + m[4]]); return r.slice(0, 2); };
  const doDia = (i) => { const l = E.h.find((x) => x.toLowerCase().startsWith(DIA[i].slice(0, 3))); return l ? faixas(l.slice(l.indexOf(':') + 1)) : []; };
  const SECS = {
    txt: ['Textos', () => `<h2>Textos</h2><p>O que o visitante lê primeiro</p>${campo('hl', 'Título principal', { mx: 80, ph: 'Frase grande do topo do site' })}${campo('sub', 'Frase de apoio', { area: 1, mx: 180, ph: 'Complemento abaixo do título' })}${campo('ab', 'Sobre o negócio', { area: 1, mx: 900, ph: 'Conte a história, o que você faz e para quem' })}<p class="dica" style="margin-top:14px">Campo vazio usa o texto padrão do seu segmento.</p>`],
    marca: ['Logo e cor', () => `<h2>Logo e cor</h2><p>A identidade do seu site</p>${campo('dn', 'Nome do negócio', { mx: 60 })}<div style="margin-top:20px"><div class="rot">Logo</div><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="width:130px">${foto('lg', E.lg, 'Enviar logo', 'cont')}</div><div><p class="dica">Toque na imagem para trocar.<br>De preferência quadrada, em PNG ou JPG.</p>${E.lg ? '<button class="bt sec p" data-limpa="lg" style="margin-top:8px">Remover logo</button>' : ''}</div></div></div>
      <div style="margin-top:22px"><div class="rot">Cor de destaque</div><div class="cor"><input type="color" id="cor" value="${esc(E.ac || corPadrao())}" aria-label="Cor de destaque"><p class="dica">Usada nos botões e detalhes.</p></div></div>`],
    serv: ['Serviços', () => `<h2>Serviços e preços</h2><p>Com foto, o site mostra em cartões</p>${E.sv.length ? '' : '<p class="vazio">Seu site usa serviços padrão do segmento. Adicione os seus para substituir.</p>'}${E.sv.map((s, i) => `<div class="it">${foto('sv.' + i, s[3], 'Foto')}<div class="cps"><input class="tt" data-l="sv.${i}.0" value="${esc(s[0])}" maxlength="60" placeholder="Nome do serviço" aria-label="Nome do serviço ${i + 1}"><input data-l="sv.${i}.1" value="${esc(s[1])}" maxlength="140" placeholder="Descrição curta" aria-label="Descrição do serviço ${i + 1}"><input data-l="sv.${i}.2" value="${esc(s[2])}" maxlength="20" placeholder="R$ 45" aria-label="Preço do serviço ${i + 1}"></div>${mexe('sv', i)}</div>`).join('')}${E.sv.length < 30 ? '<button class="bt sec" data-mais="sv" style="margin-top:16px">Adicionar serviço</button>' : ''}`],
    marcas: ['Marcas', () => `<h2>Marcas com que você trabalha</h2><p>As 4 primeiras ficam em destaque. O site mostra 8 e o botão “Ver todas” abre o resto.</p><label class="c"><span>Adicionar marcas<small>${E.mc.length} de 60</small></span><textarea id="mcn" maxlength="2000" placeholder="Uma por linha, ou separadas por vírgula"></textarea></label><button class="bt sec" id="mca" style="margin-top:12px">Adicionar à lista</button>${E.mc.length ? E.mc.map((m, i) => `${i === 4 || i === 8 ? `<div class="rot" style="margin-top:22px">${i === 4 ? 'Também aparecem' : 'No botão “Ver todas”'}</div>` : i ? '' : '<div class="rot" style="margin-top:24px">Em destaque</div>'}<div class="it mn">${foto('mc.' + i, m[1], 'Logo', 'cont')}<div class="cps"><input class="tt" data-l="mc.${i}.0" value="${esc(m[0])}" maxlength="40" placeholder="Nome da marca" aria-label="Nome da marca ${i + 1}">${m[1] ? `<button class="bt sec p" data-mcl="${i}">Tirar logo</button>` : ''}</div>${mexe('mc', i)}</div>`).join('') : '<p class="vazio">Nenhuma marca ainda. A seção aparece no site quando você adicionar a primeira.</p>'}<p class="dica" style="margin-top:14px">A logo é opcional: sem ela, o site escreve o nome da marca. Prefira logo com fundo branco ou transparente.</p>`],
    fotos: ['Fotos', () => `<h2>Fotos</h2><p>As suas fotos entram no lugar das ilustrativas</p><div style="margin-top:18px"><div class="rot">Foto de capa</div><div style="max-width:420px">${foto('hb', E.hb || E.ph[0], 'Enviar foto de capa').replace('class="ft ', 'style="aspect-ratio:16/9" class="ft ')}</div>${E.hb ? '<button class="bt sec p" data-limpa="hb" style="margin-top:10px">Voltar à capa automática</button>' : ''}</div>
      <div style="margin-top:26px"><div class="rot"><span>Galeria</span><small class="dica">${E.ph.length} de 24</small></div><p class="dica">A galeria aparece no site com 4 fotos ou mais.</p><div class="gal">${E.ph.map((u, i) => `<figure><img src="${esc(u)}" alt="Foto ${i + 1}" loading="lazy"><div class="bs"><button class="ic" data-mv="ph.${i}.-1" aria-label="Mover foto ${i + 1} para antes" ${i ? '' : 'disabled'}>${ic('esq')}</button><button class="ic" data-rm="ph.${i}" aria-label="Remover foto ${i + 1}">${ic('x')}</button></div></figure>`).join('')}${E.ph.length < 24 ? foto('gal', '', 'Adicionar fotos') : ''}</div></div>`],
    cont: ['Contato e local', () => `<h2>Contato e localização</h2><p>Para onde o cliente chama e como chega</p>${campo('t', 'WhatsApp ou telefone com DDD', { mx: 20, ph: '(00) 00000-0000', at: 'inputmode="tel"', d: 'Os botões de WhatsApp do site usam este número.' })}${campo('ig', 'Instagram', { mx: 40, ph: 'seunegocio', d: 'Só o nome de usuário, sem @.' })}${campo('a', 'Endereço completo', { mx: 160, ph: 'Rua, número, bairro, cidade - UF' })}${campo('m', 'Link do Google Maps (opcional)', { mx: 400, ph: 'https://maps.app.goo.gl/…', d: 'No Google Maps, toque em Compartilhar e copie o link.' })}<iframe class="mapa" title="Mapa do endereço" loading="lazy" src="${esc(mapa())}"></iframe>`],
    hora: ['Horários', () => `<h2>Horário de funcionamento</h2><p>O site mostra “aberto agora” sozinho</p><div style="margin-top:14px">${DIA.map((n, i) => { const f = doDia(i); return `<div class="hr"><label><input type="checkbox" data-hd="${i}" ${f.length ? 'checked' : ''}>${n.charAt(0).toUpperCase() + n.slice(1)}</label><div class="fx">${f.length ? f.map((x, j) => `${j ? '<span class="mut">e</span>' : ''}<input type="time" data-h="${i}.${j}.0" value="${x[0]}" aria-label="${n}, abre"><span class="mut">às</span><input type="time" data-h="${i}.${j}.1" value="${x[1]}" aria-label="${n}, fecha">`).join('') + `<button class="bt sec p" data-hi="${i}">${f.length > 1 ? 'Tirar intervalo' : 'Pôr intervalo'}</button>` : '<span class="mut">Fechado</span>'}</div></div>`; }).join('')}</div><button class="bt sec" id="rep" style="margin-top:14px">Repetir o horário de segunda até sexta</button>`],
    eq: ['Equipe', () => `<h2>Equipe</h2><p>Aparece no site quando há pelo menos uma pessoa</p>${E.eq.map((x, i) => `<div class="it">${foto('eq.' + i, x.f, 'Foto')}<div class="cps"><input class="tt" data-l="eq.${i}.n" value="${esc(x.n)}" maxlength="50" placeholder="Nome" aria-label="Nome da pessoa ${i + 1}"><input class="tt" data-l="eq.${i}.c" value="${esc(x.c)}" maxlength="50" placeholder="Função" aria-label="Função da pessoa ${i + 1}"></div>${mexe('eq', i)}</div>`).join('')}${E.eq.length < 12 ? '<button class="bt sec" data-mais="eq" style="margin-top:16px">Adicionar pessoa</button>' : ''}`],
  };
  const mexe = (k, i) => `<div class="ac"><button class="ic" data-mv="${k}.${i}.-1" aria-label="Subir" ${i ? '' : 'disabled'}>${ic('cima')}</button><button class="ic" data-mv="${k}.${i}.1" aria-label="Descer" ${i < E[k].length - 1 ? '' : 'disabled'}>${ic('baixo')}</button><button class="ic" data-rm="${k}.${i}" aria-label="Remover">${ic('x')}</button></div>`;
  const corPadrao = () => { try { const c = LSite.plan(Object.assign({}, D, { n: D.dn || nomeLimpo(D.n) })).pal.ac; return /^#[0-9a-f]{6}$/i.test(c) ? c : '#3628f9'; } catch { return '#3628f9'; } };
  const mapa = () => 'https://www.google.com/maps?q=' + encodeURIComponent(E.dn + ' ' + E.a) + '&output=embed';

  function editar() {
    if (!E) E = base();
    $('main').innerHTML = `<div class="topo"><div><h1>Editar site</h1><p class="mut">${DEMO ? 'Site de demonstração: experimente à vontade, nada é salvo.' : 'Mude, confira na prévia e salve.'}</p></div><button class="bt sec so-cel" id="vp">Ver prévia</button></div><div class="abas" role="group" aria-label="Partes do site">${Object.entries(SECS).map(([k, s]) => `<button data-s="${k}">${s[0]}</button>`).join('')}</div><div class="ed"><section class="card" id="sec"></section><div class="cel"><button class="bt sec x">Fechar prévia</button><p>Prévia no celular</p><div class="tel"><iframe title="Prévia do site"></iframe></div></div></div>`;
    const b = document.createElement('div'); b.className = 'barra'; b.innerHTML = '<p role="status">Alterações não salvas</p><button class="bt sec" id="desc">Descartar</button><button class="bt" id="salva">Salvar</button>'; $('.tela').appendChild(b);
    $$('.abas button').forEach((x) => { x.onclick = () => { sec = x.dataset.s; secao(); }; });
    $('#vp').onclick = () => { $('.cel').classList.add('on'); previa(); }; $('.cel .x').onclick = () => $('.cel').classList.remove('on');
    $('#desc').onclick = () => { E = base(); secao(); toca(); }; $('#salva').onclick = salvar;
    secao(); previa(); b.classList.toggle('on', mudou());
  }
  function secao() {
    $$('.abas button').forEach((x) => { const on = x.dataset.s === sec; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    const s = $('#sec'); s.innerHTML = SECS[sec][1]();
    const re = () => { secao(); toca(); };
    $$('[data-k]', s).forEach((i) => { i.oninput = () => { const k = i.dataset.k; if (k === 'a' && E.m === base().m) { E.m = ''; const m = $('[data-k=m]', s); if (m) m.value = ''; } E[k] = k === 'ig' ? i.value.replace(/^.*instagram\.com\//, '').replace(/[^\w.]/g, '') : i.value; const n = $(`[data-n=${k}]`, s); if (n) n.textContent = i.value.length + '/' + i.maxLength; toca(); }; if (i.dataset.k === 'a') i.onchange = () => { $('.mapa').src = mapa(); }; });
    $$('[data-l]', s).forEach((i) => { i.oninput = () => { const [k, n, c] = i.dataset.l.split('.'); E[k][n][c] = i.value; toca(); }; });
    $$('[data-limpa]', s).forEach((b) => { b.onclick = () => { E[b.dataset.limpa] = ''; re(); }; });
    $$('[data-rm]', s).forEach((b) => { b.onclick = () => { const [k, n] = b.dataset.rm.split('.'); E[k].splice(n, 1); re(); }; });
    $$('[data-mv]', s).forEach((b) => { b.onclick = () => { const [k, n, d] = b.dataset.mv.split('.'), x = E[k].splice(n, 1)[0]; E[k].splice(+n + +d, 0, x); re(); }; });
    $$('[data-mais]', s).forEach((b) => { b.onclick = () => { const k = b.dataset.mais; E[k].push(k === 'sv' ? ['', '', ''] : { n: '', c: '', e: '', b: '', f: '' }); re(); const t = $$('.it .tt', s).filter((x) => x.dataset.l.startsWith(`${k}.${E[k].length - 1}.`))[0]; if (t) t.focus(); }; });
    $$('[data-f]', s).forEach((i) => { i.onchange = async () => {
      const fs = [...i.files]; if (!fs.length) return; const id = i.dataset.f, cx = i.parentElement, [k, n] = id.split('.'), alvo = n != null ? E[k][n] : null; cx.classList.add('up'); i.disabled = true;
      try { for (const f of fs) { if (id === 'gal' && E.ph.length >= 24) break; const u = await envia(f, id === 'lg' || k === 'mc'); if (id === 'gal') E.ph.push(u); else if (k === 'sv') alvo[3] = u; else if (k === 'eq') alvo.f = u; else if (k === 'mc') alvo[1] = u; else E[id] = u; } } catch (e) { toast(e.message || 'Não consegui enviar a foto.'); }
      if (aba === 'ed' && $('#sec')) { secao(); toca(); }
    }; });
    /* marcas: cola várias de uma vez, sem repetir */
    const mca = $('#mca', s); if (mca) mca.onclick = () => { const tem = new Set(E.mc.map((m) => m[0].trim().toLowerCase())); let n = 0; $('#mcn', s).value.split(/[\n,;/]+/).map((x) => x.trim().slice(0, 40)).filter(Boolean).forEach((x) => { if (E.mc.length < 60 && !tem.has(x.toLowerCase())) { tem.add(x.toLowerCase()); E.mc.push([x, '']); n++; } }); if (!n) return toast(E.mc.length >= 60 ? 'O limite é de 60 marcas.' : 'Escreva pelo menos uma marca nova.'); re(); toast(n > 1 ? n + ' marcas adicionadas.' : 'Marca adicionada.'); };
    $$('[data-mcl]', s).forEach((b) => { b.onclick = () => { E.mc[b.dataset.mcl][1] = ''; re(); }; });
    const cor = $('#cor', s); if (cor) cor.oninput = () => { E.ac = cor.value; toca(); };
    /* horários: sempre grava os 7 dias, no formato que o site lê */
    const grava = (f) => { E.h = DIA.map((n, i) => `${n}: ${f[i].length ? f[i].map((x) => x.join(' – ')).join(', ') : 'Fechado'}`); };
    const todos = () => DIA.map((_, i) => doDia(i));
    $$('[data-hd]', s).forEach((c) => { c.onchange = () => { const f = todos(); f[c.dataset.hd] = c.checked ? [['09:00', '18:00']] : []; grava(f); re(); }; });
    $$('[data-hi]', s).forEach((b) => { b.onclick = () => { const f = todos(), i = +b.dataset.hi, x = f[i]; f[i] = x.length > 1 ? [[x[0][0], x[1][1]]] : [[x[0][0], '12:00'], ['13:00', x[0][1]]]; grava(f); re(); }; });
    $$('[data-h]', s).forEach((t) => { t.onchange = () => { if (!t.value) return; const f = todos(), [i, j, k] = t.dataset.h.split('.'); f[i][j][k] = t.value; grava(f); toca(); }; });
    const rep = $('#rep', s); if (rep) rep.onclick = () => { const f = todos(); for (let i = 1; i < 5; i++) f[i] = copia(f[0]); grava(f); re(); };
  }
  async function salvar() {
    if (DEMO) return toast('Site de demonstração: as mudanças não são salvas.');
    const tel = E.t.replace(/\D/g, ''); if (tel && (tel.length < 10 || tel.length > 13)) { sec = 'cont'; secao(); return toast('Confira o telefone: coloque o DDD e o número.'); }
    if (E.m && !B.limpa({ m: E.m }, D).m) { sec = 'cont'; secao(); return toast('O link do mapa precisa ser do Google Maps.'); }
    const b = $('#salva'), d = dados(); b.disabled = true; b.textContent = 'Salvando…'; let r;
    try { r = await B.rpc('site_conteudo_salvar', { p_site: D.sid, p_token: senha, p_dados: d }); } catch { r = null; }
    b.disabled = false; b.textContent = 'Salvar';
    if (!r || !r.ok) return toast((r && r.erro) || 'Não consegui salvar. Tente de novo.');
    salvo = d; E = base(); tela(); toast('Salvo. O site já está atualizado.');
  }
  addEventListener('beforeunload', (e) => { if (mudou() && !DEMO) e.preventDefault(); });

  /* ---------- senha ---------- */
  function trocar() {
    $('main').innerHTML = `<div class="topo"><div><h1>Senha</h1><p class="mut">Crie uma senha só sua. A anterior deixa de funcionar.</p></div></div><form class="card" style="max-width:480px"><label class="c" style="margin-top:0"><span>Nova senha</span><input id="p1" type="password" autocomplete="new-password" maxlength="60"><small>Pelo menos 6 caracteres</small></label><label class="c"><span>Repita a nova senha</span><input id="p2" type="password" autocomplete="new-password" maxlength="60"></label><button class="bt" style="margin-top:20px">Salvar senha</button><p class="st" role="alert"></p></form>`;
    $('main form').onsubmit = async (e) => {
      e.preventDefault(); const a = $('#p1').value.trim(), b = $('#p2').value.trim(), st = $('.st'); st.className = 'st err';
      if (DEMO) { st.textContent = 'Este é um site de demonstração: a senha não muda aqui.'; return; }
      if (a.length < 6) { st.textContent = 'Use pelo menos 6 caracteres.'; return; } if (a !== b) { st.textContent = 'As duas senhas estão diferentes.'; return; }
      let r; try { r = await B.rpc('site_senha', { p_site: D.sid, p_token: senha, p_nova: a }); } catch { r = null; }
      if (r && r.ok) { senha = a; localStorage.setItem(KEY, a); $('main form').reset(); st.className = 'st okk'; st.textContent = 'Senha trocada.'; } else st.textContent = (r && r.erro) || 'Não consegui trocar a senha.';
    };
  }

  if (senha) { document.title = 'Painel · ' + nome(); tela(); } else login();
})();
