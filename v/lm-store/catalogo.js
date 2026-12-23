/* Catálogo da LM_Store: base inicial + o que o dono salva no painel (painel.html).
   Os dados do dono ficam no banco do painel Nexo (site_conteudo), com a senha do painel. */
(function () {
  var SITE = 'p-lmstore';
  var T = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'];
  /* categorias de moda e os talles que cada uma sugere no painel */
  var NUM = ['34', '35'].concat(T), ROPA = ['XS', 'S', 'M', 'L', 'XL', 'XXL'], NINO = ['2', '4', '6', '8', '10', '12', '14', '16'];
  var P = function (id, i, b, n, t, c) { return { id: id, c: c || 'zap', b: b, n: n, t: t || '', i: 'img/' + i + '.jpg', sz: T.slice() }; };
  var BASE = {
    cats: [
      { id: 'zap', n: 'Zapatillas', tl: NUM }, { id: 'bot', n: 'Botines', tl: NUM }, { id: 'rem', n: 'Remeras', tl: ROPA },
      { id: 'buz', n: 'Buzos y camperas', tl: ROPA }, { id: 'pan', n: 'Shorts y pantalones', tl: ROPA }, { id: 'con', n: 'Conjuntos', tl: ROPA },
      { id: 'nin', n: 'Niños', tl: NINO }, { id: 'acc', n: 'Accesorios', tl: ['Único'] }
    ],
    marcas: ['ON', 'Nike', 'Adidas', 'Onitsuka Tiger', 'Salomon', 'Zegna'],
    prods: [
      P('a1', 'p09', 'ON', 'Cloudboom Strike LS', 'Running'),
      P('a2', 'p08', 'ON', 'Cloudmonster 3', 'Running'),
      P('a3', 'p17', 'ON', 'The Roger Pro 3 Clay', 'Tenis'),
      P('a4', 'p10', 'Adidas', 'Adizero Evo SL 2', 'Running'),
      P('a5', 'p18', 'Adidas', 'Adizero Dropset', 'Training'),
      P('a6', 'p12', 'Onitsuka Tiger', 'Onitsuka Tiger', 'Clásico'),
      P('a7', 'p13', 'Nike', 'Nike Mind 001', 'Nuevo'),
      P('a8', 'p20', 'Nike', 'Air Max Total 90'),
      P('a9', 'p21', 'Nike', 'Mercurial Superfly', 'Fútbol', 'bot'),
      P('a10', 'p23', 'Nike', 'Metcon 7', 'Training'),
      P('a11', 'p24', 'Salomon', 'Salomon'),
      P('a12', 'p00', 'ON', 'ON · verde y lila'),
      P('a13', 'p01', 'ON', 'ON · negro'),
      P('a14', 'p04', 'ON', 'ON · rosa'),
      P('a15', 'p22', 'ON', 'ON · negro total'),
      P('a16', 'p05', 'Nike', 'Nike · blanco y rosa'),
      P('a17', 'p19', 'Nike', 'Nike · gris y rojo'),
      P('a18', 'p16', 'Adidas', 'Adidas · blanco y azul')
    ]
  };
  var cfg = function () { return window.NEXO_PUB || {}; };
  function rpc(fn, body) {
    return fetch(cfg().url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: cfg().key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  var txt = function (v, n) { return String(v == null ? '' : v).replace(/[<>"]/g, '').trim().slice(0, n); };
  var pasta = function () { return cfg().url + '/storage/v1/object/public/sites/' + SITE + '/'; };
  var img = function (u) { u = String(u || ''); return /^img\/p\d\d\.jpg$/.test(u) || (cfg().url && u.indexOf(pasta()) === 0 && /^[\w-]+\.(webp|jpg|png)$/.test(u.slice(pasta().length))) ? u : ''; };
  /* deixa só o que o site sabe mostrar (o painel e o site usam a mesma limpeza) */
  function limpa(d) {
    d = d || {};
    var cats = (Array.isArray(d.cats) ? d.cats : []).slice(0, 20).map(function (c) { return { id: txt(c && c.id, 20).replace(/[^\w-]/g, ''), n: txt(c && c.n, 30), tl: (Array.isArray(c && c.tl) ? c.tl : []).slice(0, 30).map(function (x) { return txt(x, 8); }).filter(Boolean) }; }).filter(function (c) { return c.id && c.n; });
    var marcas = (Array.isArray(d.marcas) ? d.marcas : []).slice(0, 60).map(function (m) { return txt(m, 30); }).filter(Boolean);
    var prods = (Array.isArray(d.prods) ? d.prods : []).slice(0, 200).map(function (p) {
      p = p || {};
      return { id: txt(p.id, 20).replace(/[^\w-]/g, ''), c: txt(p.c, 20), b: txt(p.b, 30), n: txt(p.n, 60), t: txt(p.t, 20), i: img(p.i), off: !!p.off,
        sz: (Array.isArray(p.sz) ? p.sz : []).slice(0, 30).map(function (s) { return txt(s, 8); }).filter(Boolean) };
    }).filter(function (p) { return p.id && p.n; });
    return { cats: cats, marcas: marcas, prods: prods };
  }
  /* carrega o catálogo salvo; se o banco demorar ou estiver vazio, vale a base */
  function carrega() {
    if (!cfg().url) return Promise.resolve(limpa(BASE));
    var lento = new Promise(function (ok) { setTimeout(function () { ok(null); }, 3000); });
    var busca = rpc('site_previa', { p_site: SITE }).catch(function () {}).then(function () { return rpc('site_conteudo_ler', { p_site: SITE }); })
      .then(function (o) { return o && o.lm && Array.isArray(o.lm.prods) ? limpa(o.lm) : null; }).catch(function () { return null; });
    return Promise.race([busca, lento]).then(function (d) { return d || limpa(BASE); });
  }
  window.LM = { site: SITE, base: function () { return limpa(BASE); }, limpa: limpa, carrega: carrega, rpc: rpc, cfg: cfg, tallas: T, ropa: ROPA };
})();
