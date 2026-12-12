'use strict';
/* LeadSite V2 — disponibilidade por mercado e modalidade (Standard / Premium × Brasil / English / Español).
   Cada combinação tem um status: ativo, preparacao (em preparação) ou bloqueado.
   - Só "ativo" permite gerar e publicar versões NOVAS. Sites já publicados continuam no ar e o painel do dono segue funcionando.
   - Premium Brasil só ativa com a biblioteca de templates confirmada; mercados internacionais só ativam com
     pagamento, moeda, domínio e condições comerciais confirmados (nada é liberado sozinho).
   Fica em S.cfg.disp (mesmas Configurações do app). */
(function () {
  const MODS = { standard: 'Standard', premium: 'Premium' };
  const MKS = {
    br: { nome: 'Brasil', obs: 'Português · R$' },
    en: { nome: 'Estados Unidos (English)', obs: 'Inglês americano · US$' },
    es: { nome: 'Europa e América Latina (Español)', obs: 'Espanhol · € na zona do euro, moeda local fora dela' },
  };
  const STATUS = { ativo: 'Ativo', preparacao: 'Em preparação', bloqueado: 'Bloqueado' };
  /* padrão pedido pelo dono em 12/12 */
  const PADRAO = {
    br: { standard: 'ativo', premium: 'preparacao' },
    en: { standard: 'bloqueado', premium: 'bloqueado' },
    es: { standard: 'bloqueado', premium: 'bloqueado' },
  };
  /* o que precisa estar confirmado para ativar */
  const REQ = {
    'br.premium': [['templates', 'Biblioteca de templates Premium pronta e revisada']],
    en: [['pagamento', 'Pagamento internacional configurado e testado'], ['moeda', 'Moeda e preços conferidos'], ['dominio', 'Domínio e links funcionando'], ['comercial', 'Mensagens e condições comerciais localizadas']],
  };
  REQ.es = REQ.en;
  const reqDe = (mk, mod) => REQ[mk + '.' + mod] || (mk === 'br' ? [] : REQ[mk]);

  const cfg = () => { S.cfg.disp = S.cfg.disp || {}; return S.cfg.disp; };
  function status(mk, mod) { return cfg().status?.[mk]?.[mod] || PADRAO[mk]?.[mod] || 'bloqueado'; }
  const ativo = (mk, mod) => status(mk, mod) === 'ativo';
  const checado = (mk, mod) => reqDe(mk, mod).every(([k]) => cfg().check?.[mk + '.' + mod]?.[k]);
  /* projeto que já existia (versão gerada ou plano fixado) continua editável mesmo com a modalidade fechada */
  function jaTem(l, mod) {
    if (!l) return false;
    if (mod === 'premium') return l.produto === 'premium' || l.planoRobo === 'premium' || !!(l.studio?.versoes || []).some((v) => v.produto !== 'standard');
    return !!(l.studio?.versoes || []).some((v) => v.produto === 'standard');
  }
  /* pode gerar/publicar uma versão nova desta modalidade para este lead? */
  function pode(l, mod) {
    const mk = window.Cambio ? Cambio.mercadoDe(l) : 'br';
    if (ativo(mk, mod)) return { ok: true };
    return { ok: false, msg: `${MODS[mod]} ${MKS[mk].nome}: ${STATUS[status(mk, mod)].toLowerCase()}. Ative em Configurações › Disponibilidade.` };
  }
  function salvar() { LV.saveConfig(S.cfg); }

  function render() {
    const box = document.getElementById('dispBox'); if (!box) return;
    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    box.innerHTML = `<h2>Disponibilidade por mercado e modalidade</h2>
      <p class="muted small" style="margin:0 0 14px">Só o que está <b>Ativo</b> gera e publica sites novos. Sites já publicados continuam no ar, com o painel do dono funcionando. Para ativar, confirme os itens de cada linha.</p>
      <div class="disp-grid">${Object.keys(MKS).map((mk) => Object.keys(MODS).map((mod) => {
        const st = status(mk, mod), req = reqDe(mk, mod), ck = cfg().check?.[mk + '.' + mod] || {};
        return `<div class="disp-c" data-k="${mk}.${mod}"><div class="disp-h"><b>${MODS[mod]} · ${esc(MKS[mk].nome)}</b><span class="disp-st ${st}">${STATUS[st]}</span></div>
          <div class="muted small">${esc(MKS[mk].obs)}</div>
          ${req.length ? `<div class="disp-req">${req.map(([k, t]) => `<label><input type="checkbox" style="width:16px!important;min-width:16px!important;max-width:16px!important;flex:0 0 16px!important;padding:0!important" data-ck="${k}" ${ck[k] ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>` : ''}
          <div class="disp-b">${Object.keys(STATUS).map((s) => `<button type="button" class="ws-chip ${st === s ? 'on' : ''}" data-st="${s}">${STATUS[s]}</button>`).join('')}</div></div>`;
      }).join('')).join('')}</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#dispBox [data-st]'); if (!b) return;
    const [mk, mod] = b.closest('[data-k]').dataset.k.split('.'), s = b.dataset.st;
    if (s === 'ativo' && !checado(mk, mod)) { toast('Para ativar, confirme todos os itens deste quadro'); return; }
    const c = cfg(); c.status = c.status || {}; c.status[mk] = { ...(c.status[mk] || {}), [mod]: s };
    salvar(); render(); toast(`${MODS[mod]} ${MKS[mk].nome}: ${STATUS[s]}`);
    if (window.Studio?.render && location.hash === '#/gerar') window.Studio.render();
  });
  document.addEventListener('change', (e) => {
    const x = e.target.closest('#dispBox [data-ck]'); if (!x) return;
    const k = x.closest('[data-k]').dataset.k, c = cfg(); c.check = c.check || {}; c.check[k] = { ...(c.check[k] || {}), [x.dataset.ck]: x.checked };
    /* desmarcou um requisito de algo ativo: volta para "em preparação" (não fica ativo sem a confirmação) */
    const [mk, mod] = k.split('.');
    if (!x.checked && status(mk, mod) === 'ativo' && reqDe(mk, mod).length) { c.status = c.status || {}; c.status[mk] = { ...(c.status[mk] || {}), [mod]: 'preparacao' }; toast('Requisito desmarcado: voltou para Em preparação'); }
    salvar(); render();
  });

  window.Disp = { MODS, MKS, STATUS, PADRAO, status, ativo, pode, jaTem, render };
})();
