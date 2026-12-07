/* Painel escondido do dono — dentro do próprio site efetivado.
   Acesso: cadeado no rodapé (ou "#painel" no fim do link). Senha inicial padrão da Nexo; o dono pode trocar pela dele em "Senha".
   Vale para todo site: oficial usa o sid do cadastro; prévia usa um id próprio (p-...) calculado do nome + telefone.
   O dono vê os números (visitas, WhatsApp, de onde vêm) e edita título, textos, serviços/preços e contatos — sem manutenção.
   Gravação via funções seguras do Supabase (só com o código); a chave usada aqui é a publishable. */
(function () {
  var C = function () { return window.NEXO_PUB || {}; };
  var rpc = function (fn, body) {
    return fetch(C().url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: C().key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.status === 204 ? null : r.json(); });
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var demo = function (d) { return /\bModelo$/.test(d.n || ''); }; // vitrine da Nexo: mostra o painel, mas não deixa editar
  /* id estável da prévia (cyrb53 de nome + telefone originais) */
  function idPrevia(d) {
    var s = String(d.n || '').toLowerCase() + '|' + String(d.t || '').replace(/[^0-9]/g, ''), a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return 'p-' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, '0');
  }
  /* só os campos que o painel edita, sem HTML (o conteúdo vem do banco) */
  function limpa(o) {
    var r = {}, t = function (v, n) { return String(v == null ? '' : v).replace(/[<>]/g, '').slice(0, n); };
    [['hl', 80], ['sub', 180], ['ab', 600], ['t', 20], ['a', 160]].forEach(function (k) { if (typeof o[k[0]] === 'string' && o[k[0]]) r[k[0]] = t(o[k[0]], k[1]); });
    if (Array.isArray(o.sv) && o.sv.length) r.sv = o.sv.slice(0, 30).filter(Array.isArray).map(function (s) { var l = [t(s[0], 60), t(s[1], 140), t(s[2], 20)]; if (/^https:\/\/[^\s"'()<>\\]+$/.test(s[3] || '')) l.push(s[3]); return l; });
    return r;
  }

  /* aplica as edições do dono antes de montar a página */
  window.NexoConteudo = function (d) {
    if (!d || !C().url) return Promise.resolve(d);
    var previa = !d.sid; if (previa) d.sid = idPrevia(d);
    if (demo(d)) return rpc('site_previa', { p_site: d.sid }).then(function () { return d; }, function () { return d; });
    var espera = new Promise(function (ok) { setTimeout(function () { ok(null); }, 2500); }); // banco lento não segura o site
    var ler = (previa ? rpc('site_previa', { p_site: d.sid }) : Promise.resolve()).then(function () { return rpc('site_conteudo_ler', { p_site: d.sid }); });
    return Promise.race([ler, espera]).then(function (o) { return o && typeof o === 'object' && !o.code ? Object.assign({}, d, limpa(o)) : d; }).catch(function () { return d; });
  };

  window.NexoDono = function (d) {
    if (!d || !d.sid || !C().url) return;
    var KEY = 'nx_dono_' + d.sid, DEMO = demo(d);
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
      var m = abre('<h3>Painel do dono</h3><p class="s">Área do dono do site. Digite a senha para entrar.</p><label for="nxd-c">Senha</label><input id="nxd-c" type="password" autocomplete="current-password" autocapitalize="off"><div class="err" id="nxd-e"></div><div class="row"><button class="bt sec" id="nxd-x">Fechar</button><button class="bt" id="nxd-ok">Entrar</button></div>');
      var go = function () {
        var c = m.querySelector('#nxd-c').value.trim(); if (!c) return;
        rpc('site_login', { p_site: d.sid, p_token: c }).then(function (r) {
          if (r && r.ok) { localStorage.setItem(KEY, c); painel(c, 'num'); } else m.querySelector('#nxd-e').textContent = 'Senha não confere.';
        }).catch(function () { m.querySelector('#nxd-e').textContent = 'Sem conexão agora. Tente de novo.'; });
      };
      m.querySelector('#nxd-ok').onclick = go; m.querySelector('#nxd-x').onclick = fecha;
      m.querySelector('#nxd-c').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      setTimeout(function () { m.querySelector('#nxd-c').focus(); }, 50);
    }

    function painel(tok, aba) {
      var tabs = '<div class="tabs"><button data-a="num" class="' + (aba === 'num' ? 'on' : '') + '">Números</button><button data-a="ed" class="' + (aba === 'ed' ? 'on' : '') + '">Editar site</button><button data-a="pw" class="' + (aba === 'pw' ? 'on' : '') + '">Senha</button></div>';
      if (aba === 'pw') {
        var m3 = abre('<h3>Trocar senha</h3><p class="s">Crie uma senha só sua. A senha inicial deixa de funcionar.</p>' + tabs + '<label for="f-p1">Nova senha (6 ou mais caracteres)</label><input id="f-p1" type="password" autocomplete="new-password" maxlength="60"><label for="f-p2">Repita a nova senha</label><input id="f-p2" type="password" autocomplete="new-password" maxlength="60"><div id="nxd-st" role="status"></div><div class="row"><button class="bt sec" id="nxd-x">Fechar</button><button class="bt" id="nxd-pw">Salvar senha</button></div>');
        m3.querySelector('#nxd-pw').onclick = function () {
          var a = m3.querySelector('#f-p1').value.trim(), b = m3.querySelector('#f-p2').value.trim(), st = m3.querySelector('#nxd-st');
          st.className = 'err';
          if (DEMO) { st.textContent = 'Este é um site de demonstração: a senha não muda aqui.'; return; }
          if (a.length < 6) { st.textContent = 'Use pelo menos 6 caracteres.'; return; }
          if (a !== b) { st.textContent = 'As duas senhas estão diferentes.'; return; }
          rpc('site_senha', { p_site: d.sid, p_token: tok, p_nova: a }).then(function (r) {
            if (r && r.ok) { tok = a; localStorage.setItem(KEY, a); st.className = 'ok'; st.textContent = 'Senha trocada.'; } else st.textContent = (r && r.erro) || 'Não consegui trocar a senha.';
          }).catch(function () { st.textContent = 'Sem conexão agora. Tente de novo.'; });
        };
        liga(m3, function () { return tok; });
      } else if (aba === 'num') {
        var m = abre('<h3>' + esc(d.n) + '</h3><p class="s">Seus números reais</p>' + tabs + '<div id="nxd-n" class="s">Carregando…</div><div class="row"><button class="bt sec" id="nxd-sair">Sair</button><button class="bt" id="nxd-x">Fechar</button></div>');
        rpc('painel', { p_site: d.sid, p_token: tok }).then(function (r) {
          if (r && r.erro) { localStorage.removeItem(KEY); login(); return; } // senha trocada em outro aparelho
          if (!r || !r.d30) { m.querySelector('#nxd-n').textContent = 'Não consegui carregar.'; return; }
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
          if (DEMO) { var sd = m2.querySelector('#nxd-st'); sd.className = 'err'; sd.textContent = 'Este é um site de demonstração: as mudanças não são salvas aqui.'; return; }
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
      m.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { painel(typeof tok === 'function' ? tok() : tok, b.dataset.a); }; });
      var x = m.querySelector('#nxd-x'); if (x) x.onclick = fecha;
      var s = m.querySelector('#nxd-sair'); if (s) s.onclick = function () { localStorage.removeItem(KEY); fecha(); };
    }
    function entrar() { var t = localStorage.getItem(KEY); if (t) painel(t, 'num'); else login(); }

    if (/^#(painel|dono)$/.test(location.hash)) entrar();
    window.addEventListener('hashchange', function () { if (/^#(painel|dono)$/.test(location.hash)) entrar(); });
    /* cadeado no fim do site */
    var ft = document.querySelector('footer .ft') || document.querySelector('footer');
    if (ft && !document.getElementById('nxd-cad')) {
      var b = document.createElement('button'); b.id = 'nxd-cad'; b.type = 'button'; b.title = 'Área do dono'; b.setAttribute('aria-label', 'Abrir o painel do dono');
      b.style.cssText = 'width:44px;height:44px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:transparent;border:1px solid currentColor;border-radius:50%;color:inherit;opacity:.6;cursor:pointer;padding:0';
      b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
      b.onclick = entrar; ft.appendChild(b);
    }
  };
})();
