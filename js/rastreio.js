/* Rastreio dos sites (painel do dono): grava visita e cliques no Supabase.
   Roda em todo site com id de painel (d.sid, oficial ou prévia). Usa a chave PUBLISHABLE (feita para o navegador):
   pelas regras do banco ela só consegue gravar eventos de sites cadastrados — não lê nada. */
(function () {
  window.NexoRastreio = function (d) {
    var C = window.NEXO_PUB;
    if (!d || !d.sid || !C || !C.url || !C.key) return;
    if (location.hash === '#vitrine') return; // miniatura dentro do site da Nexo
    if (localStorage.getItem('nx_dono_' + d.sid)) return; // o próprio dono não conta como visita
    if (/[?&#]nexo-teste/.test(location.href)) return; // nossas conferências não contam
    var ref = (function () {
      var r = document.referrer || '';
      if (/google\./i.test(r)) return 'google';
      if (/instagram\.com|l\.instagram/i.test(r)) return 'instagram';
      if (/facebook\.com|fb\./i.test(r)) return 'facebook';
      if (/wa\.me|whatsapp/i.test(r)) return 'whatsapp';
      return r ? 'outro' : 'direto';
    })();
    function manda(tipo) {
      try {
        fetch(C.url + '/rest/v1/eventos', {
          method: 'POST', keepalive: true,
          headers: { apikey: C.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify({ site: d.sid, tipo: tipo, ref: tipo === 'visita' ? ref : null, disp: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'celular' : 'computador' }),
        }).catch(function () {});
      } catch (e) { /* sem rede */ }
    }
    /* 1 visita por pessoa a cada 30 min */
    var k = 'nx_v_' + d.sid, agora = Date.now(), ult = +(localStorage.getItem(k) || 0);
    if (agora - ult > 30 * 60 * 1000) { localStorage.setItem(k, String(agora)); manda('visita'); }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      var h = a.getAttribute('href') || '';
      if (/wa\.me|whatsapp/i.test(h)) manda('whatsapp');
      else if (/^tel:/i.test(h)) manda('ligar');
      else if (/instagram\.com/i.test(h)) manda('instagram');
      else if (/google\.[^/]+\/maps|maps\.app|goo\.gl\/maps/i.test(h)) manda('mapa');
    }, true);
  };
})();
