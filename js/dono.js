/* Painel escondido do dono — dentro do próprio site efetivado.
   Acesso: site + "#painel" no fim do link (ou 3 cliques no rodapé). Login com o código de acesso que a Nexo entrega.
   O dono vê os números (visitas, WhatsApp, de onde vêm) e edita título, textos, serviços/preços e contatos — sem manutenção.
   Gravação via funções seguras do Supabase (só com o código); a chave usada aqui é a publishable. */
(function () {
  var C = function () { return window.NEXO_PUB || {}; };
  var rpc = function (fn, body) {
    return fetch(C().url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: C().key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* aplica as edições do dono antes de montar a página */
  window.NexoConteudo = function (d) {
    if (!d || !d.x || !d.sid || !C().url) return Promise.resolve(d);
    return rpc('site_conteudo_ler', { p_site: d.sid }).then(function (o) { return o && typeof o === 'object' && !o.code ? Object.assign({}, d, o) : d; }).catch(function () { return d; });
  };

  window.NexoDono = function (d) {
    if (!d || !d.x || !d.sid || !C().url) return;
    var KEY = 'nx_dono_' + d.sid;
    var css = '.nxd-bg{position:fixed;inset:0;background:rgba(5,5,8,.72);backdrop-filter:blur(6px);z-index:99998;display:flex;align-items:center;justify-content:center;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:#f2f0ea}' +
      '.nxd{background:#121218;border:1px solid #26262f;border-radius:20px;width:min(560px,94vw);max-height:90vh;overflow:auto;padding:26px}' +
      '.nxd h3{font-size:20px;margin:0 0 4px;font-weight:700}.nxd p.s{color:#9a98a6;margin:0 0 18px;font-size:14px}' +
      '.nxd label{display:block;font-size:13px;color:#9a98a6;margin:14px 0 6px}.nxd input,.nxd textarea{width:100%;background:#0b0b0f;border:1px solid #2c2c36;border-radius:12px;color:#f2f0ea;padding:12px;font:inherit;box-sizing:border-box}' +
      '.nxd textarea{min-height:84px;resize:vertical}.nxd input:focus,.nxd textarea:focus{outline:none;border-color:#d4a843}' +
      '.nxd .bt{background:#f2f0ea;color:#111;border:0;border-radius:999px;padding:12px 20px;font:700 14px system-ui;cursor:pointer;min-height:44px}.nxd .bt.sec{background:transparent;color:#f2f0ea;border:1px solid #2c2c36}' +
      '.nxd .row{display:flex;gap:10px;justify-content:flex-end;margin-top:22px;flex-wrap:wrap}.nxd .tabs{display:flex;gap:6px;margin-bottom:16px}.nxd .tabs button{flex:1;background:#0b0b0f;border:1px solid #26262f;color:#9a98a6;border-radius:12px;padding:10px;font:600 14px system-ui;cursor:pointer}.nxd .tabs button.on{background:#f2f0ea;color:#111}' +
      '.nxd .k{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.nxd .k div{background:#0b0b0f;border:1px solid #26262f;border-radius:14px;padding:14px}.nxd .k b{display:block;font-size:28px;font-weight:800}.nxd .k small{color:#9a98a6;font-size:12px}' +
      '.nxd .sv{border:1px solid #26262f;border-radius:14px;padding:12px;margin-top:10px}.nxd .sv input{margin-top:6px}.nxd .err{color:#ff7a7a;font-size:13px;margin-top:10px}.nxd .ok{color:#25d366;font-size:13px;margin-top:10px}';
    function abre(html) {
      fecha(); var st = document.createElement('style'); st.id = 'nxd-css'; st.textContent = css; document.head.appendChild(st);
      var bg = document.createElement('div'); bg.className = 'nxd-bg'; bg.id = 'nxd'; bg.innerHTML = '<div class="nxd" role="dialog" aria-modal="true">' + html + '</div>';
      bg.addEventListener('click', function (e) { if (e.target === bg) fecha(); }); document.body.appendChild(bg); return bg;
    }
    function fecha() { var a = document.getElementById('nxd'); if (a) a.remove(); var b = document.getElementById('nxd-css'); if (b) b.remove(); }

    function login() {
      var m = abre('<h3>Painel do dono</h3><p class="s">Entre com o código de acesso que a Nexo te entregou.</p><label for="nxd-c">Código de acesso</label><input id="nxd-c" autocomplete="off" autocapitalize="off"><div class="err" id="nxd-e"></div><div class="row"><button class="bt sec" id="nxd-x">Fechar</button><button class="bt" id="nxd-ok">Entrar</button></div>');
      var go = function () {
        var c = m.querySelector('#nxd-c').value.trim(); if (!c) return;
        rpc('site_login', { p_site: d.sid, p_token: c }).then(function (r) {
          if (r && r.ok) { localStorage.setItem(KEY, c); painel(c, 'num'); } else m.querySelector('#nxd-e').textContent = 'Código não confere.';
        }).catch(function () { m.querySelector('#nxd-e').textContent = 'Sem conexão agora. Tente de novo.'; });
      };
      m.querySelector('#nxd-ok').onclick = go; m.querySelector('#nxd-x').onclick = fecha;
      m.querySelector('#nxd-c').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      setTimeout(function () { m.querySelector('#nxd-c').focus(); }, 50);
    }

    function painel(tok, aba) {
      var tabs = '<div class="tabs"><button data-a="num" class="' + (aba === 'num' ? 'on' : '') + '">Números</button><button data-a="ed" class="' + (aba === 'ed' ? 'on' : '') + '">Editar site</button></div>';
      if (aba === 'num') {
        var m = abre('<h3>' + esc(d.n) + '</h3><p class="s">Seus números reais</p>' + tabs + '<div id="nxd-n" class="s">Carregando…</div><div class="row"><button class="bt sec" id="nxd-sair">Sair</button><button class="bt" id="nxd-x">Fechar</button></div>');
        rpc('painel', { p_site: d.sid, p_token: tok }).then(function (r) {
          if (!r || r.erro) { m.querySelector('#nxd-n').textContent = 'Não consegui carregar.'; return; }
          var bloco = function (t, p) { p = p || {}; var tx = p.visitas ? Math.round((p.whatsapp / p.visitas) * 100) + '%' : '—'; return '<label>' + t + '</label><div class="k"><div><small>Visitas</small><b>' + (p.visitas || 0) + '</b></div><div><small>WhatsApp</small><b>' + (p.whatsapp || 0) + '</b></div><div><small>Viraram contato</small><b>' + tx + '</b></div></div>'; };
          var orig = Object.entries(r.origem || {}).sort(function (a, b) { return b[1] - a[1]; }).map(function (o) { return esc(o[0]) + ': ' + o[1]; }).join(' · ');
          m.querySelector('#nxd-n').innerHTML = bloco('Hoje', r.hoje) + bloco('Últimos 7 dias', r.d7) + bloco('Últimos 30 dias', r.d30) + (orig ? '<label>De onde vieram (30 dias)</label><p class="s">' + orig + '</p>' : '');
        });
        liga(m, tok);
      } else {
        var sv = (d.sv || []).slice(0, 8); while (sv.length < 3) sv.push(['', '', '']);
        var m2 = abre('<h3>Editar site</h3><p class="s">Mude o que quiser e salve. O site atualiza na hora.</p>' + tabs +
          '<label>Título principal</label><input id="f-hl" value="' + esc(d.hl || '') + '" maxlength="80">' +
          '<label>Frase abaixo do título</label><textarea id="f-sub" maxlength="180">' + esc(d.sub || '') + '</textarea>' +
          '<label>Sobre o negócio</label><textarea id="f-ab" maxlength="600">' + esc(d.ab || '') + '</textarea>' +
          '<label>Serviços / produtos e preços</label><div id="f-sv">' + sv.map(function (s, i) { return '<div class="sv"><input data-i="' + i + '" data-c="0" placeholder="Nome" value="' + esc(s[0]) + '" maxlength="60"><input data-i="' + i + '" data-c="1" placeholder="Descrição curta" value="' + esc(s[1]) + '" maxlength="140"><input data-i="' + i + '" data-c="2" placeholder="Preço (ex.: R$ 45)" value="' + esc(s[2]) + '" maxlength="20"></div>'; }).join('') + '</div>' +
          '<label>WhatsApp / telefone</label><input id="f-t" value="' + esc(d.t || '') + '" maxlength="20" inputmode="tel">' +
          '<label>Endereço</label><input id="f-a" value="' + esc(d.a || '') + '" maxlength="160">' +
          '<div id="nxd-st"></div><div class="row"><button class="bt sec" id="nxd-x">Fechar</button><button class="bt" id="nxd-sv">Salvar alterações</button></div>');
        m2.querySelector('#nxd-sv').onclick = function () {
          var q = function (id) { return m2.querySelector(id).value.trim(); };
          var linhas = []; m2.querySelectorAll('#f-sv input').forEach(function (inp) { var i = +inp.dataset.i, c = +inp.dataset.c; (linhas[i] = linhas[i] || ['', '', ''])[c] = inp.value.trim(); });
          var fotos = (d.sv || []).map(function (s) { return s[3] || ''; });
          var dados = { hl: q('#f-hl'), sub: q('#f-sub'), ab: q('#f-ab'), t: q('#f-t'), a: q('#f-a'), sv: linhas.filter(function (s) { return s && s[0]; }).map(function (s, i) { return fotos[i] ? s.concat(fotos[i]) : s; }) };
          Object.keys(dados).forEach(function (k) { if (dados[k] === '' || (Array.isArray(dados[k]) && !dados[k].length)) delete dados[k]; });
          var st = m2.querySelector('#nxd-st'); st.className = ''; st.textContent = 'Salvando…';
          rpc('site_conteudo_salvar', { p_site: d.sid, p_token: tok, p_dados: dados }).then(function (r) {
            if (r && r.ok) { st.className = 'ok'; st.textContent = 'Salvo! Atualizando o site…'; setTimeout(function () { location.hash = ''; location.reload(); }, 900); }
            else { st.className = 'err'; st.textContent = (r && r.erro) || 'Não consegui salvar.'; }
          }).catch(function () { st.className = 'err'; st.textContent = 'Sem conexão agora. Tente de novo.'; });
        };
        liga(m2, tok);
      }
    }
    function liga(m, tok) {
      m.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { painel(tok, b.dataset.a); }; });
      var x = m.querySelector('#nxd-x'); if (x) x.onclick = fecha;
      var s = m.querySelector('#nxd-sair'); if (s) s.onclick = function () { localStorage.removeItem(KEY); fecha(); };
    }
    function entrar() { var t = localStorage.getItem(KEY); if (t) painel(t, 'num'); else login(); }

    if (/^#(painel|dono)$/.test(location.hash)) entrar();
    window.addEventListener('hashchange', function () { if (/^#(painel|dono)$/.test(location.hash)) entrar(); });
    var n = 0, tm; var ft = document.querySelector('footer');
    if (ft) ft.addEventListener('click', function () { n++; clearTimeout(tm); tm = setTimeout(function () { n = 0; }, 700); if (n >= 3) { n = 0; entrar(); } });
  };
})();
