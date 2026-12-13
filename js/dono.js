/* Painel do dono — parte que roda dentro do site (o painel em si é a página painel.html).
   Acesso: cadeado no rodapé (ou "#painel" no fim do link). Abre painel.html com o mesmo endereço do site.
   Vale para todo site: oficial usa o sid do cadastro; prévia usa um id próprio (p-...) calculado do nome + telefone.
   Gravação via funções seguras do Supabase (só com a senha); a chave usada aqui é a publishable. */
(function () {
  var C = function () { return window.NEXO_PUB || {}; };
  var rpc = function (fn, body) {
    return fetch(C().url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: C().key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.status === 204 ? null : r.json(); });
  };
  var demo = function (d) { return /\bModelo$/.test(d.n || ''); }; // vitrine da Nexo: mostra o painel, mas não deixa salvar

  /* id estável da prévia (cyrb53 de nome + telefone originais) */
  function idPrevia(d) {
    var s = String(d.n || '').toLowerCase() + '|' + String(d.t || '').replace(/[^0-9]/g, ''), a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return 'p-' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, '0');
  }

  /* só os campos que o painel edita, sem HTML; imagem só do próprio site (original ou enviada pelo painel) */
  function limpa(o, d) {
    var r = {}, t = function (v, n) { return String(v == null ? '' : v).replace(/[<>]/g, '').slice(0, n); };
    var orig = {}; [d.lg, d.hb].concat(d.ph || [], (d.sv || []).map(function (s) { return s[3]; }), (d.eq || []).map(function (x) { return x.f; }), (d.mc || []).map(function (m) { return m[1]; })).forEach(function (u) { if (u) orig[u] = 1; });
    var pasta = C().url + '/storage/v1/object/public/sites/' + d.sid + '/';
    var img = function (u) { u = String(u || ''); return orig[u] || (u.indexOf(pasta) === 0 && /^[\w-]+\.(webp|jpg|png)$/.test(u.slice(pasta.length))) ? u : ''; };
    [['dn', 60], ['hl', 80], ['sub', 180], ['ab', 900], ['t', 20], ['a', 160], ['ig', 40]].forEach(function (k) { if (typeof o[k[0]] === 'string') r[k[0]] = t(o[k[0]], k[1]); });
    if (!r.dn) delete r.dn; else r.sn = d.dn || d.n; // o nome muda, o desenho do site não
    if (typeof r.ig === 'string') r.ig = r.ig.replace(/[^\w.]/g, '');
    if (typeof o.m === 'string') r.m = /^https:\/\/(www\.google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)[^\s"'<>\\]*$/.test(o.m) ? o.m : '';
    if (/^#[0-9a-f]{6}$/i.test(o.ac || '')) r.ac = o.ac;
    if (typeof o.lg === 'string') { r.lg = img(o.lg); if (r.lg !== (d.lg || '')) r.bm = null; } // logo nova: sai a assinatura antiga
    if (typeof o.hb === 'string') r.hb = img(o.hb);
    if (Array.isArray(o.ph)) { r.ph = o.ph.slice(0, 24).map(img).filter(Boolean); r.ft = null; }
    if (Array.isArray(o.h)) r.h = o.h.slice(0, 7).map(function (x) { return t(x, 70); }).filter(function (x) { return x.indexOf(':') > 0; });
    if (Array.isArray(o.sv)) r.sv = o.sv.slice(0, 30).filter(Array.isArray).map(function (s) { var l = [t(s[0], 60), t(s[1], 140), t(s[2], 20)], f = img(s[3]); if (f) l.push(f); return l; });
    if (Array.isArray(o.eq)) r.eq = o.eq.slice(0, 12).filter(function (x) { return x && x.n; }).map(function (x) { return { n: t(x.n, 50), c: t(x.c, 50), e: t(x.e, 80), b: t(x.b, 200), f: img(x.f) }; });
    if (Array.isArray(o.mc)) r.mc = o.mc.slice(0, 60).filter(function (m) { return Array.isArray(m) && m[0]; }).map(function (m) { return [t(m[0], 40), img(m[1])]; });
    return r;
  }

  /* garante o id do site no banco e devolve o conteúdo salvo pelo dono */
  function conteudo(d) {
    var previa = !d.sid; if (previa) d.sid = idPrevia(d);
    return (previa ? rpc('site_previa', { p_site: d.sid }) : Promise.resolve()).then(function () { return demo(d) ? {} : rpc('site_conteudo_ler', { p_site: d.sid }); })
      .then(function (o) { return o && typeof o === 'object' && !o.code ? o : {}; });
  }
  /* kit publicado depois que o link foi enviado (logo, fotos, serviços, avaliações reais): o mesmo link ganha o material novo */
  var KIT = ['lg', 'ph', 'ft', 'rv', 'h', 'hl', 'sub', 'ab', 'sv', 'ig', 'pk', 'ac', 'dir', 'hb', 'eq', 'k', 'es', 'dn', 'c', 'r', 'u', 'mc', 'bm'];
  function kit(d) {
    if (!d || d.sid || demo(d)) return Promise.resolve(d);
    var busca = fetch('img/l/k/' + idPrevia(d) + '.json').then(function (r) { return r.ok ? r.json() : null; });
    return Promise.race([busca, new Promise(function (ok) { setTimeout(ok, 2500); })]).then(function (k) {
      if (!k) return d;
      var r = Object.assign({}, d); KIT.forEach(function (c) { if (k[c] != null) r[c] = k[c]; }); if (k.ph && !k.ft) delete r.ft; return r;
    }).catch(function () { return d; });
  }
  window.NexoKit = kit;
  window.NexoBase = { kit: kit, rpc: rpc, demo: demo, limpa: limpa, conteudo: conteudo, cfg: C, chave: function (d) { return 'nx_dono_' + d.sid; } };

  /* aplica as edições do dono antes de montar a página */
  window.NexoConteudo = function (d) {
    if (!d || !C().url) return Promise.resolve(d);
    var espera = new Promise(function (ok) { setTimeout(function () { ok({}); }, 2500); }); // banco lento não segura o site
    return Promise.race([conteudo(d), espera]).then(function (o) { return Object.assign({}, d, limpa(o, d)); }).catch(function () { return d; });
  };

  window.NexoDono = function (d) {
    if (!d || !d.sid || !C().url) return;
    var url = new URL('painel.html', location.href); url.search = location.search;
    if (/^#(painel|dono)$/.test(location.hash)) { location.replace(url.href); return; }
    window.addEventListener('hashchange', function () { if (/^#(painel|dono)$/.test(location.hash)) location.href = url.href; });
    /* cadeado no fim do site */
    var ft = document.querySelector('.nxf .by') || document.querySelector('footer .ft') || document.querySelector('footer'); // rodapé padrão Nexo primeiro
    if (ft && !document.getElementById('nxd-cad')) {
      var b = document.createElement('a'); b.id = 'nxd-cad'; b.href = url.href; b.title = 'Área do dono'; b.rel = 'nofollow'; b.setAttribute('aria-label', 'Abrir o painel do dono');
      b.style.cssText = 'width:44px;height:44px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:1px solid currentColor;border-radius:50%;color:inherit;opacity:.6';
      b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
      ft.appendChild(b);
    }
  };
})();
