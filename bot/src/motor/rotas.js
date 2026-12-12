/* NEXO AI ENGINE — rotas HTTP do robô (localhost:3210). Chaves nunca saem daqui.
   Alterações (config, gerar, testar) só são aceitas do painel: localhost ou eiyago.github.io. */
import { status, salvarConfig, testar, uso, executar } from './motor.js';
import { criarJob, lerJob, retomar, listarJobs } from './tarefas.js';

const ORIGENS = /^(https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?|https:\/\/eiyago\.github\.io)$/;
const corpo = (req) => new Promise((ok) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > 2e6) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch { ok({}); } }); });

export async function rotaMotor(req, url, send) {
  const p = url.pathname, post = req.method === 'POST';
  if (post && req.headers.origin && !ORIGENS.test(req.headers.origin)) return send({ ok: false, erro: 'origem não autorizada' }, 403);
  try {
    if (p === '/motor/status') return send({ ok: true, ...status(), tarefas: listarJobs(20) });
    if (p === '/motor/uso') return send({ ok: true, ...uso({ dias: Number(url.searchParams.get('dias')) || 30 }) });
    if (post && p === '/motor/config') return send({ ok: true, config: salvarConfig(await corpo(req)) });
    const mt = p.match(/^\/motor\/testar\/(\w+)$/);
    if (post && mt) return send(await testar(mt[1]));
    if (post && p === '/motor/gerar') { const d = await corpo(req); const j = criarJob(d.lead, { lg: d.lg }); return send({ ok: true, id: j.id }); }
    const mj = p.match(/^\/motor\/job\/([\w-]+)(\/retomar)?$/);
    if (mj && post && mj[2]) return send({ ok: true, job: retomar(mj[1]) });
    if (mj && !mj[2]) { const j = lerJob(mj[1]); return j ? send({ ok: true, job: j }) : send({ ok: false, erro: 'tarefa não encontrada' }, 404); }
    /* tarefa avulsa (ex.: reescrever uma seção, traduzir): passa pelo roteador como qualquer outra */
    if (post && p === '/motor/tarefa') {
      const d = await corpo(req);
      if (!d.prompt) return send({ ok: false, erro: 'sem prompt' }, 400);
      const r = await executar({ categoria: d.categoria || 'copy', nivel: d.nivel, sistema: String(d.sistema || 'Você é um assistente da Nexo Digital. Nunca invente fatos, números ou depoimentos.').slice(0, 4000), prompt: String(d.prompt).slice(0, 20000), json: !!d.json, projeto: d.projeto || 'avulsa' });
      return send({ ok: true, ...r });
    }
    return send({ ok: false, erro: 'rota do motor não existe' }, 404);
  } catch (e) { return send({ ok: false, erro: e.message }, e.status && e.status >= 400 ? e.status : 500); }
}
