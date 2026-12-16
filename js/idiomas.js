/* LeadSite V2 — site em mais de um idioma (usuário, 16/12/2026: bônus grátis do cliente).
   O site nasce no idioma do negócio (d.li) e já abre também nos outros: pt, es e en. d.ls troca a lista (ex.: ['es','en']); só um idioma desliga.
   Textos próprios do cliente na outra língua: d.tr = { en: { hl, sub, ab, c, sv: [[nome, descrição, preço]] } }. Sem tradução, título e textos
   próprios dão lugar aos do modelo naquele idioma; serviços, nomes e avaliações ficam como o cliente escreveu (nada é inventado). */
var NX_ID = (function () {
  var PAD = { pt: ['pt', 'en', 'es'], es: ['es', 'en', 'pt'], en: ['en', 'es', 'pt'] }, NOME = { pt: 'Português', es: 'Español', en: 'English' }, ROT = { pt: 'Trocar o idioma', es: 'Cambiar el idioma', en: 'Change language' };
  /* nome do ramo nos três idiomas (o resto do texto do cliente só muda com d.tr) */
  var RAMO = { barbearia: ['Barbearia', 'Barbershop', 'Barbería'], unhas: ['Nail designer', 'Nail salon', 'Salón de uñas'], salao: ['Salão de beleza', 'Hair salon', 'Salón de belleza'], estetica: ['Clínica de estética', 'Beauty clinic', 'Centro de estética'], hamburgueria: ['Hamburgueria', 'Burger restaurant', 'Hamburguesería'], pizzaria: ['Pizzaria', 'Pizzeria', 'Pizzería'], cafe: ['Cafeteria', 'Coffee shop', 'Cafetería'], restaurante: ['Restaurante', 'Restaurant', 'Restaurante'], academia: ['Academia', 'Gym', 'Gimnasio'], pet: ['Pet shop', 'Pet shop', 'Tienda de mascotas'], odonto: ['Dentista', 'Dentist', 'Dentista'], clinica: ['Clínica', 'Medical clinic', 'Clínica'], oficina: ['Oficina mecânica', 'Auto repair shop', 'Taller mecánico'], imobiliaria: ['Imobiliária', 'Real estate agency', 'Inmobiliaria'], obras: ['Construtora', 'Construction company', 'Constructora'], tatuagem: ['Estúdio de tatuagem', 'Tattoo studio', 'Estudio de tatuajes'] };
  var RX = [[/advoc|law|abogad|lawyer|attorney/i, ['Advocacia', 'Law firm', 'Estudio jurídico']], [/cont[aá]b|accountant/i, ['Contabilidade', 'Accounting firm', 'Estudio contable']], [/roupa|moda|clothing|boutique|\bropa\b/i, ['Loja de roupas', 'Clothing store', 'Tienda de ropa']], [/^servi(ços|cios|ces)$/i, ['Serviços', 'Services', 'Servicios']]];
  function ramo(d, g) { try { var c = String(d.c || ''), k = d.k || LSite.nicheOf(c), x = { pt: 0, en: 1, es: 2 }[g], e = RX.filter(function (p) { return p[0].test(c); })[0]; return e ? e[1][x] : RAMO[k] ? RAMO[k][x] : d.c; } catch (er) { return d.c; } }
  function base(d) { return PAD[d.li] ? d.li : 'pt'; }
  function lista(d) { var l = (Array.isArray(d.ls) ? d.ls : PAD[base(d)]).filter(function (x) { return PAD[x]; }); return l.indexOf(base(d)) < 0 ? [base(d)].concat(l) : l; }
  /* idioma desta visita: o escolhido no botão; no site já publicado, o do aparelho de quem é de fora (inglês quando não temos a língua dele) */
  function atual(d) {
    var l = lista(d), b = base(d), p = new URLSearchParams(location.search).get('i'), k = 'nx_i_' + (d.sid || d.n || '');
    /* escolha lembrada só no aparelho do visitante */
    if (p && l.indexOf(p) >= 0) { try { localStorage.setItem(k, p); } catch (e) { /* sem armazenamento */ } return p; }
    if (l.length > 1 && location.hash !== '#vitrine') { try { var s = localStorage.getItem(k); if (s && l.indexOf(s) >= 0) return s; } catch (e) { /* idem */ } }
    if (!d.x || l.length < 2 || location.hash === '#vitrine') return b;
    var n = String(navigator.language || '').slice(0, 2).toLowerCase(); return !n || n === b ? b : l.indexOf(n) >= 0 ? n : l.indexOf('en') >= 0 ? 'en' : b;
  }
  function usar(d) {
    var g = atual(d), b = base(d); if (g === b) return d;
    var o = Object.assign({}, d, { li: g, li0: b, k: d.k || LSite.nicheOf(d.c), c: ramo(d, g) }), tr = (d.tr || {})[g] || {};
    ['hl', 'sub', 'ab', 'svT'].forEach(function (k) { delete o[k]; });
    /* número do Brasil sem código do país: nos outros idiomas o gerador pede o número completo */
    if (b === 'pt' && !o.tw && !o.ti) { var t = String(d.t || '').replace(/\D/g, ''); if (t.length >= 10) o.tw = t.length > 11 ? t : '55' + t; }
    return Object.assign(o, tr);
  }
  function botao(d0) {
    var l = lista(d0), g = atual(d0); if (l.length < 2 || location.hash === '#vitrine') return;
    var u = function (x) { var q = new URLSearchParams(location.search); q.set('i', x); return location.pathname + '?' + q.toString(); };
    var e = document.createElement('details'); e.className = 'nxid';
    e.innerHTML = '<style>.nxid{transition:opacity .25s,visibility .25s;position:fixed;right:10px;top:50%;z-index:70;transform:translateY(-50%);font:600 13px/1 system-ui,sans-serif;color:#fff}.nxid.some{opacity:0;visibility:hidden}.nxid summary{list-style:none;display:grid;place-items:center;width:44px;height:44px;border-radius:99px;background:rgba(14,14,16,.72);border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);cursor:pointer;transition:opacity .25s,transform .16s cubic-bezier(.23,1,.32,1)}.nxid summary::-webkit-details-marker{display:none}.nxid summary:active{transform:scale(.95)}.nxid summary:focus-visible,.nxid a:focus-visible{outline:2px solid #fff;outline-offset:2px}.nxid div{position:absolute;right:0;top:50px;display:grid;gap:2px;padding:6px;border-radius:16px;background:rgba(14,14,16,.94);border:1px solid rgba(255,255,255,.2)}.nxid a{display:flex;align-items:center;min-height:44px;padding:0 16px;border-radius:11px;color:#fff;text-decoration:none;font-weight:500;font-size:15px}.nxid a[aria-current]{background:rgba(255,255,255,.16)}@media print{.nxid.some,.nxid{display:none}}</style>' +
      '<summary aria-label="' + ROT[g] + '" title="' + ROT[g] + '">' + g.toUpperCase() + '</summary><div>' + l.map(function (x) { return '<a lang="' + x + '" hreflang="' + x + '"' + (x === g ? ' aria-current="true"' : '') + '>' + NOME[x] + '</a>'; }).join('') + '</div>';
    [].forEach.call(e.querySelectorAll('a'), function (a, i) { a.href = u(l[i]); a.addEventListener('click', function (ev) { ev.preventDefault(); location.replace(a.href); }); });
    document.addEventListener('click', function (ev) { if (!e.contains(ev.target)) e.open = false; });
    document.body.appendChild(e);
    /* no celular o botão sai da frente do texto no meio da página: aparece no topo e no fim */
    if (innerWidth < 860) { var ver = function () { var y = scrollY, f = document.documentElement.scrollHeight - innerHeight; e.classList.toggle('some', !e.open && y > innerHeight * .5 && y < f - innerHeight * .4); }; addEventListener('scroll', ver, { passive: true }); ver(); }
  }
  return { usar: usar, botao: botao, atual: atual, lista: lista };
})();
if (typeof globalThis !== 'undefined') globalThis.NX_ID = NX_ID;
