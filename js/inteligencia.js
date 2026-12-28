'use strict';
/* LeadSite V2 — INTELIGÊNCIA (#/inteligencia): Review Intelligence + Website Upsell Engine.
   QUEM É → DO QUE RECLAMA → O QUE VENDER → COMO ABORDAR → PIPELINE.
   Dados no robô local (bot/src/inteligencia.js, rotas /ri/*), nunca neste repositório. Nada é enviado daqui: só rascunho para revisar. */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const raiz = () => $('#view-inteligencia');
  const brl = (v) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
  const dt = (s) => (s ? new Date(s + (s.length === 10 ? 'T12:00' : '')).toLocaleDateString('pt-BR') : '—');
  const SITE = { sem: 'Sem site no Google (não verificado)', social: 'Só rede social no Google', tem: 'Tem site', nv: 'Site não verificado' };
  const ABAS = [['buscar', 'Oportunidades do dia'], ['analise', 'Análise'], ['pipeline', 'Pipeline'], ['painel', 'Painel'], ['catalogo', 'Catálogo']];
  const S = { aba: 'buscar', base: null, busca: null, buscando: false, emp: null, aval: [], origem: 'colado', res: null, msgs: null, idioma: 'pt', pipe: null, filtro: {}, painel: null, cat: null, erro: '' };

  /* robô: 3210 (depois de reiniciado) ou o servidor só da Inteligência na 3231 */
  async function api(rota, corpo) {
    const tentar = async (b) => { const r = await fetch(b + rota, corpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : { cache: 'no-store' }); const j = await r.json().catch(() => ({})); return { r, j }; };
    const bases = S.base ? [S.base] : [typeof roboBase === 'function' ? roboBase('br') : 'http://localhost:3210', 'http://localhost:3231'];
    let ult;
    for (const b of bases) {
      try { const { r, j } = await tentar(b); if (r.status === 404 && /rota desconhecida|not found|não existe|não encontrado$/i.test(j.erro || j.error || '') && !S.base) continue; S.base = b; if (!r.ok && r.status !== 409) throw new Error(j.erro || 'Erro ' + r.status); return { ...j, _status: r.status }; }
      catch (e) { ult = e; if (S.base) break; }
    }
    throw new Error(ult?.message?.includes('fetch') || !ult ? 'O robô local não respondeu. Abra o robô (porta 3210) ou rode: node bot/src/ri-dev.js' : ult.message);
  }
  const toastR = (m) => (typeof toast === 'function' ? toast(m) : alert(m));

  /* ---------------- desenho ---------------- */
  function render() {
    const r = raiz(); if (!r) return;
    if (!r.dataset.ok) { r.dataset.ok = 1; r.addEventListener('click', clicar); r.addEventListener('submit', enviar); r.addEventListener('change', mudar); }
    r.innerHTML = `<div class="op ax ri">
      <header class="ax-topo"><div class="op-head"><h1>Inteligência</h1><p>Transforme reclamações em oportunidades de venda.</p></div></header>
      <nav class="ri-abas" role="tablist">${ABAS.map(([id, n]) => `<button type="button" role="tab" aria-selected="${S.aba === id}" data-aba="${id}">${n}</button>`).join('')}</nav>
      ${S.erro ? `<p class="ri-erro" role="alert">${esc(S.erro)}</p>` : ''}
      <div class="ri-corpo">${({ buscar: vBuscar, analise: vAnalise, pipeline: vPipeline, painel: vPainel, catalogo: vCatalogo })[S.aba]()}</div></div>`;
  }
  const carregando = (t = 'Carregando…') => `<p class="op-mut ri-load">${esc(t)}</p>`;

  function vBuscar() {
    const f = S.filtro.busca || { q: '', cidade: '', notaMin: '', notaMax: '', minAv: '', site: '', meta: 20 };
    const lista = S.busca?.lista || [];
    return `<section class="vx-glass"><h2>Encontrar empresas</h2>
      <form class="ri-form" data-f="buscar">
        <label>Segmento ou nome<input name="q" required value="${esc(f.q)}" placeholder="barbearia, hamburgueria, clínica…"></label>
        <label>Cidade ou região<input name="cidade" required value="${esc(f.cidade)}" placeholder="Mossoró, RN"></label>
        <label>Nota mínima<input name="notaMin" type="number" step="0.1" min="0" max="5" value="${esc(f.notaMin)}"></label>
        <label>Nota máxima<input name="notaMax" type="number" step="0.1" min="0" max="5" value="${esc(f.notaMax)}"></label>
        <label>Mín. de avaliações<input name="minAv" type="number" min="0" value="${esc(f.minAv)}"></label>
        <label>Site<select name="site"><option value="">Tanto faz</option><option value="sem" ${f.site === 'sem' ? 'selected' : ''}>Sem site no Google</option><option value="tem" ${f.site === 'tem' ? 'selected' : ''}>Com site</option></select></label>
        <label>Meta do dia<select name="meta">${[10, 20, 30, 50].map((n) => `<option ${Number(f.meta) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <div class="ri-acoes"><button class="btn primary" ${S.buscando ? 'aria-busy="true" disabled' : ''}>${S.buscando ? 'Buscando…' : 'Buscar no Google Maps'}</button><button type="button" class="btn" data-a="manual">Empresa que já conheço</button></div>
      </form>
      <p class="op-mut ri-nota">Usa a mesma chave e cota do Google do robô. "Sem site no Google" quer dizer que o Google não mostra site; confira antes de afirmar.</p></section>
      ${S.busca ? `<section class="vx-glass"><header><h2>${lista.length} empresas · ${esc(S.busca.consulta)}</h2><span class="op-mut">${new Date(S.busca.em).toLocaleString('pt-BR')}</span></header>
      ${lista.length ? `<div class="ri-tab" role="table">${lista.map((e, i) => `<div class="ri-lin" role="row">
        <div><b>${esc(e.nome)}</b><small>${esc(e.endereco)}</small>${e.dup?.aqui ? `<em class="ri-tag">já no pipeline</em>` : ''}${e.dup?.robo ? `<em class="ri-tag alerta">já no robô (${esc(e.dup.robo.etapa)})</em>` : ''}</div>
        <div>${e.rating ? `${String(e.rating).replace('.', ',')} ★` : '—'}<small>${e.reviews} avaliações</small></div>
        <div>${esc(e.siteObs || SITE[e.siteTipo])}${e.site ? `<small><a href="${esc(e.site)}" target="_blank" rel="noopener">abrir</a></small>` : ''}</div>
        <div>${esc(e.telefone || 'sem telefone')}<small>${e.mobile ? 'celular' : e.telefone ? 'fixo' : ''}</small></div>
        <div class="ri-acoes"><button class="btn primary" data-a="analisar" data-i="${i}">Analisar</button>${e.maps ? `<a class="btn" href="${esc(e.maps)}" target="_blank" rel="noopener">Maps</a>` : ''}</div></div>`).join('')}</div>` : '<p class="op-mut">Nada com esses filtros.</p>'}</section>` : ''}`;
  }

  function vAnalise() {
    const e = S.emp;
    if (!e) return `<section class="vx-glass"><h2>Nenhuma empresa escolhida</h2><p class="op-mut">Busque uma empresa em "Oportunidades do dia" ou cadastre uma que você já conhece.</p><div class="ri-acoes"><button class="btn" data-a="manual">Cadastrar empresa</button><button class="btn" data-a="demo">Ver exemplo de demonstração</button></div></section>`;
    const R = S.res;
    return `${e.demo ? '<p class="ri-demo">DADOS DE DEMONSTRAÇÃO: nada aqui é de uma empresa real.</p>' : ''}
      <ol class="ri-fluxo"><li class="on"><span>Quem é</span><b>${esc(e.nome)}</b></li><li class="${R ? 'on' : ''}"><span>Do que reclamam</span><b>${R ? esc(R.analise.problemas.find((p) => p.resolvivel)?.nome || 'Nada que a Nexo resolva') : '—'}</b></li><li class="${R ? 'on' : ''}"><span>O que vender</span><b>${R ? esc(R.oferta.principal?.nome || (R.oferta.site ? 'Site Nexo' : 'Nada recomendado')) : '—'}</b></li><li class="${S.msgs ? 'on' : ''}"><span>Como abordar</span><b>${S.msgs ? 'Mensagem pronta para revisar' : '—'}</b></li></ol>
      <section class="vx-glass"><header><h2>${esc(e.nome)}</h2></header>
        <dl class="ri-dl"><div><dt>Endereço</dt><dd>${esc(e.endereco || '—')}</dd></div><div><dt>Categoria</dt><dd>${esc(e.categoria || e.tipoGoogle || '—')}</dd></div><div><dt>Nota</dt><dd>${e.rating ? String(e.rating).replace('.', ',') + ' ★ · ' + e.reviews + ' avaliações' : '—'}</dd></div><div><dt>Telefone</dt><dd>${esc(e.telefone || '—')}</dd></div><div><dt>Site</dt><dd>${esc(SITE[e.siteTipo] || '—')}${e.site ? ` · <a href="${esc(e.site)}" target="_blank" rel="noopener">abrir</a>` : ''}</dd></div><div><dt>Origem</dt><dd>${e.maps ? `<a href="${esc(e.maps)}" target="_blank" rel="noopener">Google Maps</a>` : esc(e.origem || 'manual')}</dd></div></dl>
      </section>
      <section class="vx-glass"><header><h2>Avaliações para analisar</h2><span class="op-mut">${S.aval.length ? `${S.aval.length} importadas (${esc(S.origem)})` : ''}</span></header>
        <div class="ri-acoes">${e.id && !String(e.id).startsWith('m-') && !e.demo ? '<button class="btn" data-a="google">Puxar do Google (até 5)</button>' : ''}<label class="btn ri-arq">Arquivo CSV ou texto<input type="file" accept=".csv,.txt,text/plain,text/csv" data-c="arquivo" hidden></label></div>
        <label class="ri-cola">Cole as avaliações (uma por bloco, separadas por linha em branco). A resposta do proprietário é ignorada.<textarea id="riTexto" rows="7" placeholder="Copie do Google Maps e cole aqui">${esc(S.texto || '')}</textarea></label>
        <div class="ri-acoes"><button class="btn primary" data-a="rodar">Analisar avaliações</button><label class="ri-check"><input type="checkbox" id="riIA" ${S.semIA ? '' : 'checked'}> usar IA (Gemini grátis)</label></div>
        <p class="op-mut ri-nota">O Google só entrega até 5 avaliações por empresa pela API. Para analisar mais, copie do Maps e cole aqui.</p>
      </section>
      ${R ? vResultado(R) : ''}`;
  }

  function vResultado(R) {
    const a = R.analise, o = R.oferta, p = R.pontos;
    const max = Math.max(1, ...a.problemas.map((x) => x.n));
    const faixa = p.score >= 80 ? 'alta' : p.score >= 60 ? 'boa' : p.score >= 40 ? 'media' : 'baixa';
    return `<section class="vx-glass"><header><h2>O que os clientes dizem</h2><span class="op-mut">${a.total} avaliações analisadas${a.duplicadas ? ` · ${a.duplicadas} repetida(s) removida(s)` : ''}${a.periodo ? ` · ${dt(a.periodo.de)} a ${dt(a.periodo.ate)} (${a.periodo.comData} com data)` : ' · sem datas'} · ${esc(a.fonte)}</span></header>
      <p class="ri-tipos">${Object.entries(a.tipos).filter(([, n]) => n).map(([k, n]) => `<span>${n} ${{ elogio: 'elogio(s)', reclamacao: 'reclamação(ões)', sugestao: 'sugestão(ões)', misto: 'mista(s)', neutro: 'neutra(s)' }[k]}</span>`).join('')}</p>
      ${a.semIA ? '<p class="ri-aviso">Classificado só por palavras-chave: confira os exemplos antes de usar.</p>' : ''}
      ${a.problemas.length ? `<ul class="ri-probs">${a.problemas.map((x) => `<li class="${x.resolvivel ? '' : 'fora'}">
        <div class="ri-pt"><b>${esc(x.nome)}</b><span>${x.n} de ${a.total} · ${String(x.pct).replace('.', ',')}%</span></div>
        <div class="ri-barra" aria-hidden="true"><i style="width:${(x.n / max) * 100}%"></i></div>
        <p class="ri-meta"><span class="ri-tag ${x.recorrente ? '' : 'mut'}">${x.recorrente ? 'se repete' : 'caso isolado'}</span><span>gravidade ${x.gravidade}</span><span>confiança ${x.confianca}</span>${x.recentes || x.antigas ? `<span>${x.recentes} no último ano · ${x.antigas} mais antigas${x.semData ? ` · ${x.semData} sem data` : ''}</span>` : ''}</p>
        <blockquote>${x.exemplos.map((ex) => `<p>“${esc(ex.trecho)}”${ex.nota ? ` <small>${ex.nota}★${ex.data ? ' · ' + dt(ex.data) : ''}</small>` : ''}</p>`).join('')}</blockquote>
        <p class="op-mut">${esc(x.impacto)}</p></li>`).join('')}</ul>` : '<p class="op-mut">Nenhum problema encontrado nessas avaliações.</p>'}
      <p class="op-mut ri-nota">Contagem = o que foi observado nessas avaliações. Gravidade e impacto são interpretação, não fato medido.</p></section>
      <section class="vx-glass ri-score ${faixa}"><header><h2>Score de oportunidade</h2></header><div class="ri-sc"><b>${p.score}</b><span>${esc(p.faixa)}</span></div><ul>${p.motivos.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></section>
      <section class="vx-glass"><header><h2>O que vender</h2>${o.aprovado ? '' : '<span class="ri-tag alerta">preços em proposta, ainda não aprovados</span>'}</header>
        ${o.principal ? `<div class="ri-of"><h3>Solução principal: ${esc(o.principal.nome)}</h3><p>Resolve: ${esc(o.principal.problema)}</p>${o.principal.pronto ? '' : `<p class="ri-aviso">${esc(o.principal.aviso)}</p>`}
          <p>${o.principal.anual != null ? `<b>${brl(o.principal.anual)}</b> por ano (equivale a ${brl(o.principal.mensalEq)}/mês)` : 'Sem preço cadastrado para este mercado'}</p>
          <ol class="ri-linha"><li><span>Implementação grátis</span>${dt(o.principal.launch.implementacao[0])} a ${dt(o.principal.launch.implementacao[1])}</li><li><span>Validação grátis</span>${dt(o.principal.launch.validacao[0])} a ${dt(o.principal.launch.validacao[1])}</li><li><span>1ª cobrança anual</span>${dt(o.principal.launch.primeiraCobranca)}</li><li><span>Fim do 1º ciclo (14 meses)</span>${dt(o.principal.launch.fimCiclo)}</li></ol></div>` : '<p class="op-mut">Nenhum produto da Nexo resolve os problemas encontrados.</p>'}
        ${o.site ? `<div class="ri-of"><h3>Segunda oportunidade: site ${o.site.modo === 'principal' ? '(oferta principal)' : '(complemento)'}</h3><p>${esc(o.site.motivo)}</p><p>${esc(o.site.pacote)} · ${o.site.tipo === 'catalogo' ? 'catálogo digital' : 'site institucional'} · <b>${brl(o.site.preco)}</b> (pagamento único)</p></div>` : `<p class="op-mut">Site: não recomendado${o.principal ? '' : ''}.</p>`}
        ${o.combo ? `<div class="ri-of ri-combo"><h3>Proposta combo</h3><dl class="ri-dl"><div><dt>Opção 1 · só ${esc(o.principal.nome)}</dt><dd>${brl(o.principal.anual)}/ano</dd></div><div><dt>Site separado</dt><dd>${brl(o.site.preco)}</dd></div><div><dt>Separado, total</dt><dd>${brl(o.combo.separado)}</dd></div><div><dt>Opção 2 · combo</dt><dd>${brl(o.combo.combo)}${o.combo.desconto ? ` (${o.combo.desconto}% no site, economia ${brl(o.combo.economia)})` : ' (sem desconto autorizado)'}</dd></div></dl></div>` : ''}
        <div class="ri-acoes"><label>Idioma<select data-c="idioma">${[['pt', 'Português'], ['es', 'Español'], ['en', 'English']].map(([k, n]) => `<option value="${k}" ${S.idioma === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="btn primary" data-a="msgs">Gerar proposta personalizada</button><button class="btn" data-a="pipe">Adicionar ao pipeline</button></div>
      </section>
      ${S.msgs ? vMsgs(S.msgs) : ''}`;
  }
  function vMsgs(m) {
    const B = [['curta', 'Versão curta'], ['consultiva', 'Versão consultiva'], ['direta', 'Versão direta'], ['audio', 'Roteiro de áudio'], ['site', '2ª etapa: apresentar o site'], ['seg1', 'Se respondeu e parou (24 h)'], ['seg2', 'Se respondeu e parou (48 h)']];
    return `<section class="vx-glass"><header><h2>Mensagens para revisar</h2><span class="op-mut">${esc(m.fonte)}</span></header>
      <p class="ri-aviso">Nada é enviado daqui. Quem não respondeu não recebe segunda mensagem.</p>
      <div class="ri-msgs">${B.filter(([k]) => m[k]).map(([k, n]) => `<article><h3>${n}</h3><p>${esc(m[k]).replace(/\n/g, '<br>')}</p><button class="btn" data-a="copiar" data-k="${k}">Copiar</button></article>`).join('')}</div>
      ${m.objecoes && Object.keys(m.objecoes).length ? `<h3 class="ri-h3">Objeções</h3><dl class="ri-obj">${Object.entries(m.objecoes).map(([q, r]) => `<div><dt>${esc(q)}</dt><dd>${esc(r)}</dd></div>`).join('')}</dl>` : ''}</section>`;
  }

  function vPipeline() {
    if (!S.pipe) { carregarPipe(); return carregando(); }
    const f = S.filtro.pipe || {}; const E = S.pipe.empresas;
    const cidades = [...new Set(E.map((e) => e.cidade).filter(Boolean))], cats = [...new Set(E.map((e) => e.categoria || e.tipoGoogle).filter(Boolean))], probs = [...new Set(E.map((e) => e.analise?.top).filter(Boolean))];
    const L = E.filter((e) => (!f.cidade || e.cidade === f.cidade) && (!f.cat || (e.categoria || e.tipoGoogle) === f.cat) && (!f.etapa || e.etapa === f.etapa) && (!f.prob || e.analise?.top === f.prob) && (!f.score || (e.pontos?.score || 0) >= Number(f.score))).sort((a, b) => (b.pontos?.score || 0) - (a.pontos?.score || 0));
    const sel = (k, op, ph) => `<select data-c="fp" data-k="${k}"><option value="">${ph}</option>${op.map(([v, n]) => `<option value="${esc(v)}" ${f[k] === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    return `<section class="vx-glass"><header><h2>Pipeline</h2><span class="op-mut">${L.length} de ${E.length}</span></header>
      <div class="ri-filtros">${sel('cidade', cidades.map((c) => [c, c]), 'Todas as cidades')}${sel('cat', cats.map((c) => [c, c]), 'Todas as categorias')}${sel('prob', probs.map((c) => [c, c]), 'Todos os problemas')}${sel('etapa', S.pipe.etapas.map((x) => [x.id, x.nome]), 'Todas as etapas')}${sel('score', [['80', 'Score 80+'], ['60', 'Score 60+'], ['40', 'Score 40+']], 'Qualquer score')}</div>
      ${L.length ? `<div class="ri-tab">${L.map((e) => `<div class="ri-lin">
        <div><b>${esc(e.nome)}</b>${e.demo ? '<em class="ri-tag mut">DEMO</em>' : ''}${e.noRobo ? '<em class="ri-tag alerta">também no robô</em>' : ''}<small>${esc([e.categoria || e.tipoGoogle, e.cidade].filter(Boolean).join(' · '))}</small></div>
        <div><b>${e.pontos?.score ?? '—'}</b><small>${esc(e.pontos?.faixa || 'sem análise')}</small></div>
        <div>${esc(e.analise?.top || '—')}<small>${esc(e.oferta?.principal?.nome || (e.oferta?.site ? 'Site Nexo' : ''))}</small></div>
        <div><select data-c="etapa" data-id="${esc(e.id)}" aria-label="Etapa de ${esc(e.nome)}">${S.pipe.etapas.map((x) => `<option value="${x.id}" ${e.etapa === x.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select><small>${e.venda?.valor != null ? 'Venda ' + brl(e.venda.valor) : ''}</small></div>
        <div class="ri-acoes"><button class="btn" data-a="abrir" data-id="${esc(e.id)}">Abrir</button>${e.telefone ? `<a class="btn" href="https://wa.me/${esc((e.telDigits && e.telDigits.length <= 11 ? '55' : '') + e.telDigits)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div></div>`).join('')}</div>` : '<p class="op-mut">Nenhuma empresa no pipeline ainda.</p>'}</section>`;
  }

  function vPainel() {
    if (!S.painel) { api('/ri/painel').then((j) => { S.painel = j; render(); }).catch((e) => { S.erro = e.message; render(); }); return carregando(); }
    const P = S.painel; const K = (n, t, s = '') => `<div class="ri-k"><b>${n}</b><span>${t}</span>${s ? `<small>${s}</small>` : ''}</div>`;
    const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 + '%' : '—');
    return `<section class="vx-glass"><header><h2>Funil</h2><span class="op-mut">só dados reais${P.demo ? ` · ${P.demo} de demonstração fora da conta` : ''}</span></header><div class="ri-ks">
      ${K(P.empresas, 'empresas no pipeline')}${K(P.avaliacoes, 'avaliações analisadas')}${K(P.recorrentes, 'problemas recorrentes que vendemos')}${K(P.qualificadas, 'oportunidades com score 60+')}${K(P.propostas, 'propostas geradas')}${K(P.contatos, 'contatos feitos')}${K(P.respostas, 'responderam', pct(P.respostas, P.contatos) + ' dos contatos')}${K(P.vendas, 'vendas', pct(P.vendas, P.contatos) + ' dos contatos')}</div></section>
      <section class="vx-glass"><header><h2>Receita</h2></header><div class="ri-ks">${K(brl(P.receita.contratada), 'contratada')}${K(brl(P.receita.recebida), 'recebida de fato')}${K(brl(P.receita.principal), 'das soluções principais')}${K(brl(P.receita.sites), 'dos sites')}${K(P.attach ? String(P.attach.taxa).replace('.', ',') + '%' : '—', 'attach rate do site', P.attach ? `${P.attach.comSite} de ${P.attach.principais} levaram site junto` : 'sem venda de solução principal ainda')}</div></section>
      <section class="vx-glass ri-2"><div><h2>Problemas que mais geram oportunidade</h2>${P.problemas.length ? `<ol>${P.problemas.map(([n, q]) => `<li>${esc(n)} <small>${q} empresa(s)</small></li>`).join('')}</ol>` : '<p class="op-mut">Ainda sem análises.</p>'}</div><div><h2>Soluções mais recomendadas</h2>${P.solucoes.length ? `<ol>${P.solucoes.map(([n, q]) => `<li>${esc(n)} <small>${q}</small></li>`).join('')}</ol>` : '<p class="op-mut">—</p>'}</div></section>
      <section class="vx-glass"><header><h2>Conversão por segmento</h2></header>${P.segmentos.length ? `<div class="ri-tab">${P.segmentos.map((s) => `<div class="ri-lin c4"><div><b>${esc(s.seg)}</b></div><div>${s.total}<small>no pipeline</small></div><div>${s.respondeu} de ${s.contato}<small>responderam</small></div><div>${s.venda}<small>vendas</small></div></div>`).join('')}</div>` : '<p class="op-mut">—</p>'}</section>
      <section class="vx-glass"><header><h2>Product Lab: problemas sem produto</h2><span class="op-mut">nada é criado sem o seu sim</span></header>${P.lab.length ? `<ul class="ri-lab">${P.lab.map((x) => `<li><b>${esc(x.exemplo)}</b><small>${x.empresas} empresa(s) · ${x.mencoes} menção(ões)</small></li>`).join('')}</ul>` : '<p class="op-mut">Nenhum problema fora do catálogo apareceu ainda.</p>'}</section>`;
  }

  function vCatalogo() {
    if (!S.cat) { api('/ri/catalogo').then((j) => { S.cat = j; render(); }).catch((e) => { S.erro = e.message; render(); }); return carregando(); }
    const C = S.cat;
    return `<form class="vx-glass" data-f="catalogo"><header><h2>Catálogo e preços</h2>${C.aprovado ? '<span class="ri-tag">aprovado</span>' : '<span class="ri-tag alerta">proposta: ainda não aprovado</span>'}</header>
      <p class="op-mut">${esc(C.modelo?.descricao || '')}</p>
      <div class="ri-tab">${C.produtos.map((p) => `<div class="ri-lin c4"><div><b>${esc(p.nome)}</b><small>${esc(p.dor)}</small>${p.obs ? `<small>${esc(p.obs)}</small>` : ''}</div>
        <div><label>Anual (R$)<input type="number" step="0.01" min="0" name="p-${p.id}" value="${p.anual}"></label><small>${brl(p.mensalEq)}/mês equivalente</small></div>
        <div><label>Situação<select name="s-${p.id}"><option value="pronto" ${p.status === 'pronto' ? 'selected' : ''}>Pronto para vender</option><option value="construcao" ${p.status === 'construcao' ? 'selected' : ''}>Em construção</option></select></label></div><div></div></div>`).join('')}
      ${C.sites.map((s) => `<div class="ri-lin c4"><div><b>${esc(s.nome)}</b><small>site · pagamento único</small>${s.obs ? `<small>${esc(s.obs)}</small>` : ''}</div><div><label>Preço (R$)<input type="number" step="0.01" min="0" name="site-${s.id}" value="${s.preco}"></label></div><div></div><div></div></div>`).join('')}</div>
      <h3 class="ri-h3">Descontos autorizados (0 = nenhum)</h3>
      <div class="ri-form"><label>2 produtos (%)<input type="number" min="0" max="30" name="d-doisProdutos" value="${C.descontoCombo?.doisProdutos || 0}"></label><label>3 ou mais (%)<input type="number" min="0" max="30" name="d-tresOuMais" value="${C.descontoCombo?.tresOuMais || 0}"></label><label>Site junto (%)<input type="number" min="0" max="30" name="d-siteJunto" value="${C.descontoCombo?.siteJunto || 0}"></label></div>
      <label class="ri-check"><input type="checkbox" name="aprovado" ${C.aprovado ? 'checked' : ''}> Preços aprovados pelo Yago</label>
      <div class="ri-acoes"><button class="btn primary">Salvar catálogo</button></div></form>`;
  }

  /* ---------------- ações ---------------- */
  const DEMO_EMP = { id: 'demo-hamburgueria', nome: '[DEMO] Hamburgueria Exemplo', categoria: 'hamburgueria', cidade: 'Cidade Demo', telefone: '', rating: 4.2, reviews: 214, siteTipo: 'sem', demo: true, origem: 'demonstração' };
  const DEMO_TXT = `[DEMO] Ninguém responde no WhatsApp, tentei pedir três vezes. 2 estrelas\nhá 1 mês\n\n[DEMO] Tentei entrar em contato e não tive retorno. 2 estrelas\nhá 2 meses\nResposta do proprietário\nDesculpe, vamos melhorar.\n\n[DEMO] Lanche excelente, recomendo! 5 estrelas\nhá 3 semanas\n\n[DEMO] Não achei o cardápio com preços em lugar nenhum. 3 estrelas\nhá 4 meses\n\n[DEMO] Demoraram muito para responder no zap, mas o lanche é bom. 4 estrelas\nhá 1 ano\n\n[DEMO] Pedido veio errado, faltou a batata. 2 estrelas\nhá 5 meses\n\n[DEMO] Não tem cardápio online, tive que perguntar tudo. 3 estrelas\nhá 6 meses`;
  async function carregarPipe() { try { S.pipe = await api('/ri/pipeline'); render(); } catch (e) { S.erro = e.message; S.pipe = { etapas: [], empresas: [] }; render(); } }
  const irAba = (a) => { S.aba = a; S.erro = ''; if (a === 'pipeline') S.pipe = null; if (a === 'painel') S.painel = null; render(); };

  async function clicar(ev) {
    const t = ev.target.closest('[data-aba],[data-a]'); if (!t) return;
    if (t.dataset.aba) return irAba(t.dataset.aba);
    const a = t.dataset.a; S.erro = '';
    if (a === 'manual') { const nome = prompt('Nome da empresa'); if (!nome) return; const cidade = prompt('Cidade') || ''; const telefone = prompt('Telefone comercial (opcional)') || ''; const site = prompt('Site, se tiver (deixe vazio se não souber)') || '';
      S.emp = { nome, cidade, telefone, site, siteTipo: site ? 'tem' : 'nv', origem: 'manual' }; S.aval = []; S.texto = ''; S.res = null; S.msgs = null; return irAba('analise'); }
    if (a === 'demo') { S.emp = { ...DEMO_EMP }; S.texto = DEMO_TXT; S.aval = []; S.res = null; S.msgs = null; return irAba('analise'); }
    if (a === 'analisar') { S.emp = S.busca.lista[Number(t.dataset.i)]; S.aval = []; S.texto = ''; S.res = null; S.msgs = null; return irAba('analise'); }
    if (a === 'abrir') { try { const e = await api('/ri/empresa?id=' + encodeURIComponent(t.dataset.id)); S.emp = e; S.res = e.analise ? { analise: e.analise, pontos: e.pontos, oferta: e.oferta } : null; S.msgs = e.mensagens || null; S.texto = ''; S.aval = e.analise?.avaliacoes || []; irAba('analise'); } catch (er) { S.erro = er.message; render(); } return; }
    if (a === 'google') { t.setAttribute('aria-busy', 'true'); try { const j = await api('/ri/avaliacoes?id=' + encodeURIComponent(S.emp.id)); S.aval = j.avaliacoes; S.origem = j.origem; toastR(`${j.avaliacoes.length} avaliações do Google`); } catch (er) { S.erro = er.message; } S.texto = $('#riTexto')?.value || S.texto; return render(); }
    if (a === 'rodar') {
      S.texto = $('#riTexto')?.value || ''; S.semIA = !$('#riIA')?.checked;
      if (!S.texto.trim() && !S.aval.length) { S.erro = 'Cole avaliações, envie um arquivo ou puxe do Google.'; return render(); }
      t.setAttribute('aria-busy', 'true'); t.textContent = 'Analisando… (até 1 min)';
      try { S.res = await api('/ri/analisar', { empresa: S.emp, avaliacoes: S.aval, texto: S.texto, origem: S.texto.trim() ? (S.aval.length ? S.origem + ' + colado' : 'colado pelo usuário') : S.origem, idioma: S.idioma, usarIA: !S.semIA }); S.emp = { ...S.emp, ...S.res.empresa, demo: S.emp.demo }; S.msgs = null; } catch (er) { S.erro = er.message; }
      return render();
    }
    if (a === 'msgs') { t.setAttribute('aria-busy', 'true'); t.textContent = 'Escrevendo…'; try { S.msgs = await api('/ri/mensagens', { empresa: S.emp, analise: S.res.analise, oferta: S.res.oferta, idioma: S.idioma }); } catch (er) { S.erro = er.message; } return render(); }
    if (a === 'copiar') { try { await navigator.clipboard.writeText(S.msgs[t.dataset.k]); toastR('Copiado'); } catch { toastR('Não deu para copiar'); } return; }
    if (a === 'pipe') {
      const corpo = { empresa: S.emp, analise: S.res.analise, pontos: S.res.pontos, oferta: S.res.oferta, mensagens: S.msgs };
      try { let j = await api('/ri/pipeline', corpo); if (j._status === 409) { if (!confirm(j.msg + '\n\nAtualizar a ficha existente com esta análise?')) return; j = await api('/ri/pipeline', { ...corpo, atualizar: true }); }
        toastR('Salvo no pipeline'); if (j.avisoRobo) alert(j.avisoRobo); } catch (er) { S.erro = er.message; render(); }
    }
  }
  async function mudar(ev) {
    const t = ev.target;
    if (t.dataset.c === 'idioma') { S.idioma = t.value; S.msgs = null; return render(); }
    if (t.dataset.c === 'fp') { (S.filtro.pipe ||= {})[t.dataset.k] = t.value; return render(); }
    if (t.dataset.c === 'arquivo') { const f = t.files[0]; if (!f) return; if (f.size > 2e6) { S.erro = 'Arquivo grande demais (máximo 2 MB).'; return render(); } S.texto = await f.text(); S.origem = 'arquivo ' + f.name; return render(); }
    if (t.dataset.c === 'etapa') {
      const corpo = { id: t.dataset.id, etapa: t.value };
      if (t.value === 'venda') { const num = (q) => { const v = prompt(q); return v == null || v.trim() === '' ? null : Number(v.replace(/\./g, '').replace(',', '.')); };
        corpo.venda = { principal: prompt('Produto principal vendido (vazio se foi só site)') || null }; corpo.venda.site = confirm('Levou site junto?'); corpo.venda.valorPrincipal = num('Valor da solução principal (R$)'); corpo.venda.valorSite = corpo.venda.site ? num('Valor do site (R$)') : null; corpo.venda.valor = (corpo.venda.valorPrincipal || 0) + (corpo.venda.valorSite || 0); corpo.venda.recebido = num('Quanto já recebeu de fato (R$)'); }
      if (t.value === 'perdido') corpo.motivo = prompt('Motivo da perda') || '';
      try { await api('/ri/etapa', corpo); toastR('Etapa atualizada'); S.pipe = null; render(); } catch (er) { S.erro = er.message; render(); }
    }
  }
  async function enviar(ev) {
    ev.preventDefault(); const f = ev.target, d = Object.fromEntries(new FormData(f));
    if (f.dataset.f === 'buscar') {
      S.filtro.busca = d; S.buscando = true; render();
      try { const q = new URLSearchParams({ q: d.q, cidade: d.cidade, max: d.meta || 20, notaMin: d.notaMin || '', notaMax: d.notaMax || '', minAv: d.minAv || '', site: d.site || '' }); S.busca = await api('/ri/buscar?' + q); } catch (er) { S.erro = er.message; }
      S.buscando = false; return render();
    }
    if (f.dataset.f === 'catalogo') {
      const C = S.cat; const corpo = { produtos: C.produtos.map((p) => ({ id: p.id, anual: d['p-' + p.id], status: d['s-' + p.id] })), sites: C.sites.map((s) => ({ id: s.id, preco: d['site-' + s.id] })), descontoCombo: { doisProdutos: d['d-doisProdutos'], tresOuMais: d['d-tresOuMais'], siteJunto: d['d-siteJunto'] }, aprovado: !!d.aprovado };
      try { S.cat = await api('/ri/catalogo', corpo); toastR('Catálogo salvo'); } catch (er) { S.erro = er.message; } render();
    }
  }
  window.Inteligencia = { render };
})();
