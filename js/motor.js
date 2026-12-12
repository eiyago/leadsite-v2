/* NEXO AI ENGINE — painel (aba "Motor de IA") e botão no Studio Premium.
   Tudo passa pelo robô do PC (localhost:3210): as chaves das IAs ficam só no bot/.env, nunca no navegador. */
(function () {
  const ROBO = 'http://localhost:3210';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const usd = (v) => 'US$ ' + (Number(v) || 0).toFixed(v < 0.01 && v > 0 ? 4 : 2);
  const num = (n) => (Number(n) || 0).toLocaleString('pt-BR');
  async function api(caminho, corpo) {
    let r; try { r = await fetch(ROBO + caminho, corpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }); }
    catch { throw new Error('robô do PC desligado (localhost:3210): ligue o robô para usar o motor de IA'); }
    const j = await r.json().catch(() => ({})); if (!j.ok && j.ok !== undefined && r.status >= 400) throw new Error(j.erro || 'erro ' + r.status); return j;
  }
  const ETAPAS = [['pesquisa', 'Pesquisador', 'analisa a empresa, o segmento e as avaliações'], ['direcao', 'Diretor criativo', 'escolhe o modelo Pro e a cor'], ['redacao', 'Redator', 'escreve título, sobre, serviços e diferenciais'], ['qualidade', 'Controle de qualidade', 'confere fatos, idioma e números'], ['montagem', 'Montagem', 'aplica no modelo Pro (design, código e animação testados)']];

  /* ---------- painel ---------- */
  async function render() {
    const box = $('#motorBox'); if (!box) return;
    box.innerHTML = '<p class="muted">Carregando o motor…</p>';
    let st, us;
    try { [st, us] = await Promise.all([api('/motor/status'), api('/motor/uso?dias=30')]); } catch (e) { box.innerHTML = `<div class="ws-aviso">${esc(e.message)}</div>`; return; }
    const ativos = st.provedores.filter((p) => p.temChave && p.ligado);
    box.innerHTML = `
      <div class="mt-kpis">
        <div><b>${ativos.length}</b><span>provedores com chave</span></div>
        <div><b>${num(us.mes.req)}</b><span>chamadas no mês</span></div>
        <div><b>${num(us.mes.ent + us.mes.sai)}</b><span>tokens no mês</span></div>
        <div><b>${usd(st.gastoMes)}</b><span>custo estimado no mês${st.orcamentoMes ? ' de ' + usd(st.orcamentoMes) : ''}</span></div>
        <div><b>${num(us.fallbacks)}</b><span>fallbacks em 30 dias</span></div>
      </div>
      <h3 class="mt-h">Provedores</h3>
      <div class="mt-tab"><table><thead><tr><th>Provedor</th><th>Situação</th><th>Modelos (simples · médio · avançado)</th><th>Latência</th><th>Prioridade</th><th>Grátis</th><th>Ligado</th><th></th></tr></thead><tbody>
      ${st.provedores.map((p) => `<tr data-p="${p.id}"><td><b>${esc(p.nome)}</b>${p.planoGratis ? `<div class="small" style="color:#5fd68f">grátis: ${esc(p.planoGratis)}</div>` : '<div class="small muted">pago</div>'}<div class="muted small">${p.temChave ? 'chave no bot/.env' : `sem chave: <code>${esc(p.variavel)}</code> · <a href="${esc(p.site)}" target="_blank" rel="noopener">criar chave</a>`}</div></td>
        <td><span class="mt-st ${p.situacao === 'ok' ? 'ok' : /pausado/.test(p.situacao) ? 'pa' : p.temChave ? 'nt' : 'off'}">${esc(p.situacao)}</span>${p.ultimoErro ? `<div class="muted small mt-err" title="${esc(p.ultimoErro)}">${esc(p.ultimoErro.slice(0, 90))}</div>` : ''}</td>
        <td class="small">${p.modeloAtivo ? esc([p.modeloAtivo.low, p.modeloAtivo.medium, p.modeloAtivo.high].join(' · ')) : '—'}</td>
        <td>${p.latencia ? (p.latencia / 1000).toFixed(1) + ' s' : '—'}</td>
        <td><input type="number" min="1" max="99" value="${p.prioridade}" data-prio style="width:64px"></td>
        <td><input type="checkbox" data-gratis ${p.gratis ? 'checked' : ''} title="Marque se a conta não cobra (ex.: Gemini sem faturamento, modelos :free)"></td>
        <td><input type="checkbox" data-lig ${p.ligado ? 'checked' : ''}></td>
        <td><button class="btn" data-testar ${p.temChave ? '' : 'disabled'}>Testar</button></td></tr>`).join('')}
      </tbody></table></div>
      <div class="mt-ctrl"><label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="mtGratis" ${st.somenteGratis ? 'checked' : ''} style="width:auto"> Só IAs gratuitas (as pagas nunca são chamadas)</label><label>Orçamento mensal (US$) para provedores pagos <input type="number" min="0" step="1" id="mtOrc" value="${st.orcamentoMes}"></label>
        <label>Limite por site (US$) <input type="number" min="0" step="0.1" id="mtLim" value="${st.limitePorTarefa}"></label>
        <button class="btn primary" id="mtSalvar">Salvar controles</button>
        <span class="muted small">Sem orçamento, o motor só usa provedores marcados como grátis. Prioridade menor = tentado primeiro; a ordem também considera falhas recentes, latência e custo.</span></div>
      <h3 class="mt-h">Tarefas (sites)</h3>
      ${st.tarefas.length ? `<div class="mt-tab"><table><thead><tr><th>Lead</th><th>Estado</th><th>Etapa</th><th>Custo</th><th>Fallbacks</th><th>Atualizado</th><th></th></tr></thead><tbody>${st.tarefas.map((t) => `<tr><td>${esc(t.lead)}</td><td>${esc(t.estado)}${t.erro ? `<div class="muted small mt-err">${esc(t.erro.slice(0, 120))}</div>` : ''}</td><td>${esc(t.etapa || '—')}</td><td>${usd(t.custo)}</td><td>${t.fallbacks || 0}</td><td class="small">${new Date(t.atualizado).toLocaleString('pt-BR')}</td><td>${['erro', 'aguardando credencial'].includes(t.estado) ? `<button class="btn" data-retomar="${t.id}">Retomar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Nenhum site gerado com IA ainda. Use o botão "Gerar com IA" no Studio Premium de um cliente.</p>'}
      <h3 class="mt-h">Consumo por provedor (30 dias)</h3>
      <div class="mt-tab"><table><thead><tr><th>Provedor</th><th>Chamadas</th><th>Erros</th><th>Tokens</th><th>Custo estimado</th></tr></thead><tbody>${Object.entries(us.porProvedor).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${num(v.req)}</td><td>${num(v.erros)}</td><td>${num(v.ent + v.sai)}</td><td>${usd(v.custo)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Sem uso ainda</td></tr>'}</tbody></table></div>
      <h3 class="mt-h">Histórico recente</h3>
      <div class="mt-tab"><table><thead><tr><th>Quando</th><th>Categoria</th><th>Provedor / modelo</th><th>Resultado</th><th>Tempo</th></tr></thead><tbody>${us.recentes.slice(0, 25).map((r) => `<tr><td class="small">${new Date(r.em).toLocaleString('pt-BR')}</td><td>${esc(r.categoria)} · ${esc(r.nivel || '')}</td><td class="small">${esc(r.prov)} / ${esc(r.modelo || '')}</td><td>${r.ok ? (r.cache ? 'cache' : 'ok') + (r.fallback ? ' · fallback' : '') : `<span class="mt-err">${esc(String(r.erro || 'erro').slice(0, 80))}</span>`}</td><td>${r.ms ? (r.ms / 1000).toFixed(1) + ' s' : '—'}</td></tr>`).join('')}</tbody></table></div>`;
  }
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.matches('#motorBox [data-testar]')) {
      const id = t.closest('tr').dataset.p; t.disabled = true; t.textContent = 'Testando…';
      try { const r = await api('/motor/testar/' + id, {}); toast(r.ok ? `${id}: conectado (${r.modelos} modelos, ${(r.ms / 1000).toFixed(1)} s)` : `${id}: ${r.erro}`); } catch (er) { toast(er.message); }
      return render();
    }
    if (t.id === 'mtSalvar') {
      const provedores = {}; document.querySelectorAll('#motorBox tr[data-p]').forEach((tr) => { provedores[tr.dataset.p] = { prioridade: Number($('[data-prio]', tr).value), ligado: $('[data-lig]', tr).checked, gratis: $('[data-gratis]', tr).checked }; });
      try { await api('/motor/config', { somenteGratis: $('#mtGratis').checked, orcamentoMes: Number($('#mtOrc').value), limitePorTarefa: Number($('#mtLim').value), provedores }); toast('Controles do motor salvos'); } catch (er) { toast(er.message); }
      return render();
    }
    if (t.dataset.retomar) { try { await api(`/motor/job/${t.dataset.retomar}/retomar`, {}); toast('Tarefa retomada da etapa em que parou'); } catch (er) { toast(er.message); } return setTimeout(render, 800); }
    if (t.dataset.motorGerar) return gerar(t.dataset.motorGerar);
  });

  /* ---------- Studio: gerar com IA ---------- */
  const lgDe = (l) => (window.Cambio ? { br: 'pt', en: 'en', es: 'es' }[Cambio.mercadoDe(l)] || 'pt' : 'pt');
  function studioHTML(l) {
    return `<details class="ws-sec mt-st-box" open><summary>✨ Nexo AI Engine</summary>
      <p class="muted small" style="margin:6px 0 10px">Os agentes analisam a empresa e as avaliações, escolhem o modelo Pro e escrevem título, sobre, serviços e diferenciais em ${lgDe(l) === 'pt' ? 'português' : lgDe(l) === 'en' ? 'inglês' : 'espanhol'}, só com fatos reais. Entra no rascunho para você revisar.</p>
      <div class="ws-acts"><button type="button" class="btn primary" data-motor-gerar="${esc(l.id)}">Gerar com IA</button></div>
      <ol class="mt-prog" id="mtProg" hidden>${ETAPAS.map(([k, n, d]) => `<li data-e="${k}"><b>${n}</b><span>${d}</span><em></em></li>`).join('')}</ol>
      <div id="mtRes" class="small">${ultimo[l.id] || ''}</div></details>`;
  }
  let pollT = 0; const ultimo = {}; // resumo do último resultado por lead (sobrevive ao redesenho do Studio)
  async function gerar(id) {
    const l = S.crm[id]; if (!l) return;
    /* respeita Configurações › Disponibilidade (Premium do mercado ativo, ou projeto Premium que já existia) */
    if (window.Disp && !Disp.ativo(Cambio.mercadoDe(l), 'premium') && !Disp.jaTem(l, 'premium')) return toast(Disp.pode(l, 'premium').msg);
    const { fotos, studio, conversa, ...lead } = l; // fotos e histórico não vão para a IA
    const btn = document.querySelector(`[data-motor-gerar="${CSS.escape(id)}"]`); if (btn) { btn.disabled = true; btn.textContent = 'Gerando…'; }
    try { const r = await api('/motor/gerar', { lead: { ...lead, id }, lg: lgDe(l) }); acompanhar(r.id, id); }
    catch (e) { toast(e.message); if (btn) { btn.disabled = false; btn.textContent = 'Gerar com IA'; } }
  }
  function acompanhar(job, leadId) {
    clearTimeout(pollT);
    const passo = async () => {
      let j; try { j = (await api('/motor/job/' + job)).job; } catch (e) { toast(e.message); return; }
      const prog = $('#mtProg'), res = $('#mtRes'), btn = document.querySelector(`[data-motor-gerar="${CSS.escape(leadId)}"]`);
      if (prog) {
        prog.hidden = false;
        prog.querySelectorAll('li').forEach((li) => { const k = li.dataset.e, g = j.log.find((x) => x.etapa === k); li.className = g ? 'ok' : j.etapa === k ? (j.estado === 'rodando' ? 'now' : 'bad') : ''; li.querySelector('em').textContent = g ? `${g.prov}${g.modelo && g.prov !== 'local' ? ' · ' + g.modelo : ''}${g.cache ? ' · cache' : ''}${g.falhas.length ? ' · ' + g.falhas.length + ' fallback' : ''}` : ''; });
      }
      if (j.estado === 'pronto') {
        if (btn) { btn.disabled = false; btn.textContent = 'Gerar de novo'; }
        if (res) res.innerHTML = `<p><b>Pronto</b> · custo estimado ${usd(j.custo)}.</p>${j.resultado.confirmar?.length ? `<p class="muted">Confirmar com o cliente antes de publicar:</p><ul>${j.resultado.confirmar.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}`;
        ultimo[leadId] = res ? res.innerHTML : ''; window.Studio?.aplicarIA(leadId, j.resultado.sx); return;
      }
      if (['erro', 'aguardando credencial'].includes(j.estado)) {
        if (btn) { btn.disabled = false; btn.textContent = 'Gerar com IA'; }
        if (res) res.innerHTML = `<p class="mt-err">${esc(j.estado)}: ${esc(j.erro)}</p><button type="button" class="btn" data-retomar-st="${j.id}">Retomar de onde parou</button>`;
        const b = res?.querySelector('[data-retomar-st]'); if (b) b.onclick = async () => { await api(`/motor/job/${j.id}/retomar`, {}); acompanhar(j.id, leadId); };
        return;
      }
      pollT = setTimeout(passo, 1500);
    };
    passo();
  }

  window.Motor = { render, studioHTML, gerar };
})();
