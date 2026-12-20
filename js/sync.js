'use strict';
/* LeadSite V2 — mesmos dados em qualquer aparelho (igual ao TXT).
   Guarda no Supabase (tabela app_dados, criada por bot/app-sync.sql) o CRM, as configurações, as metas e os
   últimos números do robô. Só funciona com a senha do painel: as funções do banco conferem a senha em cada leitura e gravação.
   - A senha fica só neste aparelho (localStorage "lv.sync"); nunca vai para a nuvem.
   - Chaves de API e senhas das Configurações NÃO sobem: continuam só no aparelho onde foram digitadas.
   - Cada lead é um item separado ("crm:<id>"): o celular e o computador podem mexer em leads diferentes ao mesmo tempo.
   - Conflito no mesmo item: vale a mudança mais recente. */
(function () {
  const PUB = window.NEXO_PUB || {};
  const URL_ = String(PUB.url || '').replace(/\/+$/, ''), KEY = PUB.key || '';
  const K_SYNC = 'lv.sync', K_STAMP = 'lv.sync.stamps', K_SNAP = 'lv.sync.snap';
  const CRM = 'lv2_crm';
  /* chaves inteiras que sobem como estão (as do CRM vão lead a lead) */
  const SIMPLES = ['lv2_config', 'lv2_metas', 'lv2_jarvis', 'lv2_mapa_br', 'lv2_mapa_en', 'lv2_mapa_es', 'lv2_campanhas', 'lv2_links', 'lv2_cc', 'lv2_campanhas_v2', 'lv2_wa', 'lv2_ads_cache']; // lv2_ads_cache: última leitura da ADS, sem token; lv2_campanhas: aba Campanhas (sem token nem dado de lead além do id); lv2_links: links de pagamento salvos; lv2_cc: ajustes do Atendimento
  const PREFIXOS = ['lv2_marco_'];
  const SEGREDO = /key|token|senha|secret|password/i; // campos que nunca saem do aparelho

  const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço */ } };
  let conf = ler(K_SYNC, {}); // { senha, desde, ultimo, erro }
  let stamps = ler(K_STAMP, {}); // item → hora (ms) da última mudança conhecida
  let snap = ler(K_SNAP, null); // item → texto JSON já sincronizado
  let ocupado = false, timer = null;

  const semSegredo = (o) => { if (!o || typeof o !== 'object') return o; const c = {}; for (const [k, v] of Object.entries(o)) if (!SEGREDO.test(k)) c[k] = v; return c; };

  /* estado local → itens { chave: textoJSON } */
  function itensLocais() {
    const out = {};
    for (const k of SIMPLES) { const raw = localStorage.getItem(k); if (raw == null) continue; out[k] = k === 'lv2_config' ? JSON.stringify(semSegredo(ler(k, {}))) : raw; }
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (PREFIXOS.some((p) => k.startsWith(p))) out[k] = localStorage.getItem(k); }
    const crm = ler(CRM, {}); for (const [id, l] of Object.entries(crm)) out['crm:' + id] = JSON.stringify(l);
    return out;
  }

  /* aplica um item que veio da nuvem */
  function aplicar(chave, valor) {
    if (chave.startsWith('crm:')) {
      const id = chave.slice(4), crm = ler(CRM, {});
      if (valor == null) delete crm[id]; else crm[id] = valor;
      gravar(CRM, crm); return;
    }
    if (chave === 'lv2_config') { const atual = ler(chave, {}); const seg = {}; for (const [k, v] of Object.entries(atual)) if (SEGREDO.test(k)) seg[k] = v; gravar(chave, { ...(valor || {}), ...seg }); return; }
    if (valor == null) localStorage.removeItem(chave); else gravar(chave, valor);
  }

  async function rpc(fn, args) {
    const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
      method: 'POST', cache: 'no-store',
      headers: { apikey: KEY, ...(KEY.startsWith('eyJ') ? { Authorization: `Bearer ${KEY}` } : {}), 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const t = await r.text();
    if (!r.ok) { if (r.status === 404 || /PGRST202|Could not find the function/.test(t)) throw new Error('tabela'); if (/\bsenha\b/.test(t.replace(/p_senha/g, ''))) throw new Error('senha'); throw new Error(`erro ${r.status}`); }
    return t ? JSON.parse(t) : null;
  }

  const salvarEstado = () => { gravar(K_SYNC, conf); gravar(K_STAMP, stamps); gravar(K_SNAP, snap); };
  const avisar = (mudou) => window.dispatchEvent(new CustomEvent('lv:sync', { detail: { mudou, ...status() } }));

  /* uma rodada: baixa o que mudou na nuvem, depois sobe o que mudou aqui */
  async function rodada() {
    if (!conf.senha || !URL_ || ocupado) return;
    ocupado = true;
    try {
      const primeira = !snap;
      const local = itensLocais();
      // 1) baixar
      const linhas = await rpc('app_ler', { p_senha: conf.senha, p_desde: conf.desde || null }) || [];
      let mudou = 0;
      for (const ln of linhas) {
        const meu = stamps[ln.chave] || 0;
        const novo = primeira ? true : ln.atualizado > meu; // no primeiro contato a nuvem vence (este aparelho pode estar desatualizado)
        if (novo) { aplicar(ln.chave, ln.valor); stamps[ln.chave] = ln.atualizado; mudou++; }
        if (!conf.desde || ln.recebido > conf.desde) conf.desde = ln.recebido;
      }
      if (primeira) { snap = {}; for (const ln of linhas) snap[ln.chave] = '__nuvem__'; }
      const depois = mudou ? itensLocais() : local;
      if (mudou) for (const ln of linhas) if (depois[ln.chave] != null) snap[ln.chave] = depois[ln.chave];
      // 2) subir: o que é diferente do último estado sincronizado
      const agora = Date.now(), enviar = [];
      for (const [k, txt] of Object.entries(depois)) if (snap[k] !== txt && (!primeira || snap[k] === undefined)) enviar.push({ chave: k, valor: JSON.parse(txt), atualizado: agora });
      for (const k of Object.keys(snap)) if (k.startsWith('crm:') && depois[k] == null && snap[k] !== '__nuvem__') enviar.push({ chave: k, valor: null, atualizado: agora });
      for (let i = 0; i < enviar.length; i += 150) {
        const lote = enviar.slice(i, i + 150);
        await rpc('app_gravar', { p_senha: conf.senha, p_itens: lote });
        for (const it of lote) { stamps[it.chave] = it.atualizado; if (it.valor == null) delete snap[it.chave]; else snap[it.chave] = depois[it.chave]; }
      }
      for (const k of Object.keys(snap)) if (snap[k] === '__nuvem__') snap[k] = depois[k] ?? null;
      conf.ultimo = new Date().toISOString(); conf.erro = null; conf.enviados = enviar.length; conf.recebidos = mudou;
      salvarEstado();
      if (mudou || enviar.length) avisar(mudou);
    } catch (e) {
      conf.erro = e.message === 'senha' ? 'Senha incorreta' : e.message === 'tabela' ? 'Falta criar a tabela no Supabase (bot/app-sync.sql)' : 'Sem conexão com a nuvem agora';
      gravar(K_SYNC, conf); avisar(0);
    } finally { ocupado = false; }
  }

  function status() { return { ligado: !!conf.senha, ultimo: conf.ultimo || null, erro: conf.erro || null, configurado: !!URL_ }; }

  async function conectar(senha) {
    if (!URL_) throw new Error('Supabase não configurado (js/config-publica.js)');
    const ok = await rpc('app_entrar', { p_senha: senha }).catch((e) => { if (e.message === 'tabela') throw new Error('Falta criar a tabela no Supabase: rode bot/app-sync.sql'); if (e.message === 'senha') throw new Error('Senha incorreta'); throw new Error('Sem conexão com a nuvem agora'); });
    if (!ok) throw new Error('Senha incorreta');
    conf = { senha }; snap = null; stamps = {}; salvarEstado();
    await rodada(); iniciar(); return status();
  }
  function desconectar() { conf = {}; snap = null; stamps = {}; salvarEstado(); clearInterval(timer); timer = null; avisar(0); }
  function iniciar() {
    if (timer || !conf.senha) return;
    timer = setInterval(rodada, 20000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' || document.visibilityState === 'hidden') rodada(); });
  }

  window.Sync = { conectar, desconectar, rodada, status };
  if (conf.senha) { iniciar(); setTimeout(rodada, 800); }
})();
