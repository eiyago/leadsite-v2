/* painel local: o app (aba Pipeline → "Sincronizar robô") lê os leads daqui */
import http from 'node:http';
import fs from 'node:fs';
import { CFG, agoraBR } from './config.js';
import { DB } from './db.js';
import QRCode from 'qrcode';
import { conectado, qrAtual, enviar, enviarVideo, jidDoNumero, proprios, buscarProprios } from './wa.js';
import * as F from './funil.js';
import { placar as placarAB, MIN as MIN_AB } from './ab.js';
import { enriquecer } from './places.js';
import { linkPrevia } from './site-link.js';
import { salvarMidia } from './midia.js';
import { criarAcesso, acessoDe } from './acesso.js';
import { tabelaNova, fechamento } from './funil.js';
import { agendarRetorno, prepararTxt, frioTxt, lerDirect, retornoTxt, aprendizado } from './txt.js';
import { painelMapa } from './mapa.js';
import { linkCurto, midia } from './publicar.js';
import { rotaMotor } from './motor/rotas.js';
import { placarAbertura, rotaScript, audioAuto, temAudios, txtRetorno, marcaAudio } from './script.js';
import { rotaOperador } from './operador.js';
import { cadastrarPT } from './pt.js';
import { rotaAds } from './ads.js';
import { textoLivre, cotaHoje, teste, abordarAgora, leadManual, cidadeAtual, minerarBrasil, dizer, previaWhatsapp, mandarAudio, temAudio } from './robo.js';
/* padrão de personalização (07/12): nenhuma conversa começa e nenhuma prévia sai sem logo, fotos, avaliações e serviços reais da empresa */
const foraDoPadrao = (l) => [!l.sx?.lg && 'logo', (l.fotos?.length || 0) < 4 && 'fotos (4+)', !l.avaliacoes?.length && 'avaliações escritas', !l.sx?.sv?.length && 'serviços',
  /* personalização no nível da Geraal (usuário, 07/12) */
  !l.sx?.ac && 'cor da marca', !l.sx?.hl && 'frase de capa', !l.sx?.sub && 'texto de capa', !l.sx?.ab && 'texto sobre a empresa', !l.horarios?.length && 'horários'].filter(Boolean);

const PAGINA_QR = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Conectar WhatsApp — Robô LeadSite</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f172a;color:#e2e8f0;font:16px system-ui;text-align:center}
.c{background:#fff;color:#111;border-radius:20px;padding:28px 32px;max-width:440px;box-shadow:0 20px 60px rgba(0,0,0,.4)}
img{width:300px;height:300px;image-rendering:pixelated}h1{font-size:20px;margin:0 0 6px}ol{text-align:left;font-size:14px;line-height:1.6;padding-left:20px}.ok{font-size:48px}</style></head>
<body><div class="c" id="c">Carregando…</div><script>
async function t(){try{const r=await fetch('/qr.json');const j=await r.json();const c=document.getElementById('c');
if(j.conectado){c.innerHTML='<div class="ok">✅</div><h1>WhatsApp conectado!</h1><p>Pode fechar esta página. O robô começa no horário configurado.</p>';return;}
if(!j.img){c.innerHTML='<h1>Gerando QR…</h1><p>Aguarde alguns segundos.</p>';}
else c.innerHTML='<h1>Conecte o chip de vendas</h1><img src="'+j.img+'" alt="QR"><ol><li>No celular do <b>chip de vendas</b>, abra o WhatsApp</li><li>Toque em ⋮ ou Configurações → <b>Aparelhos conectados</b></li><li><b>Conectar um aparelho</b> e aponte para o QR</li></ol><small>O QR muda sozinho a cada ~20s.</small>';}catch(e){}
setTimeout(t,3000)}t();</script></body></html>`;

const ETAPA = { dor: 'abordado', oferta: 'followup', materiais: 'followup', oi: 'abordado', pitch: 'abordado', valor: 'followup', preco: 'followup', ig_enviado: 'abordado', ig_oi: 'abordado', ig_pitch: 'abordado', ig_valor: 'followup', ig_preco: 'followup', ig_objecao: 'followup', ig_fu1: 'followup', ig_fu2: 'followup', ig_fu3: 'followup', ig_previa: 'followup', ig_oferta: 'followup', ig_materiais: 'followup', abordado: 'abordado', followup1: 'abordado', followup2: 'followup', followup3: 'followup', conversando: 'followup', negociando: 'agendado', script: 'followup', convertido: 'convertido', optout: 'perdido', perdido: 'perdido' };

function paraApp(l) {
  return {
    id: l.id, nome: l.nome, categoria: l.categoria, cidade: l.cidade, telefone: l.telefone, telDigits: l.telDigits, wa: l.wa, mobile: l.mobile,
    endereco: l.endereco, rating: l.rating, reviews: l.reviews, site: l.site, siteTipo: l.siteTipo, maps: l.maps, score: l.score, temp: l.temp,
    fotos: l.fotos, avaliacoes: l.avaliacoes, horarios: l.horarios, resumoGoogle: l.resumo, resumo: l.resumo, sx: l.sx, midiaEm: l.midiaEm,
    stage: ETAPA[l.etapa], etapaRobo: l.etapa, resumoRobo: l.resumo || '', humano: !!l.humano,
    abordadoEm: l.abordadoEm, respondeuEm: l.respondeuEm, linkPrevia: l.linkPrevia, planoRobo: l.plano || null, funil2: !!l.funil2,
    conversa: (l.conversa || []).slice(-12),
  };
}

export function iniciarServidor() {
  http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    const send = (obj, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/qr') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(PAGINA_QR); }
    if (url.pathname === '/qr.json') {
      const q = qrAtual();
      if (!q) return send({ conectado: conectado(), img: '' });
      return QRCode.toDataURL(q, { margin: 1, width: 600 }).then((img) => send({ conectado: false, img })).catch(() => send({ conectado: false, img: '' }));
    }
    if (url.pathname.startsWith('/motor/')) { rotaMotor(req, url, send); return; } // NEXO AI ENGINE
    if (url.pathname.startsWith('/script/')) { rotaScript(req, url, send); return; } // script de vendas final (aba Atendimento)
    if (url.pathname === '/historico' || url.pathname === '/audio/fila' || url.pathname.startsWith('/operador/') || url.pathname === '/places/buscar') { rotaOperador(req, url, send); return; } // app: histórico, fila do 1º áudio, operador (src/operador.js)
    if (url.pathname.startsWith('/ads/')) { rotaAds(req, res, url, send); return; } // aba ADS: tráfego pago (src/ads.js)
    if (url.pathname === '/mapa') return send(painelMapa()); // visão geral do painel: totais por cidade, dia e canal
    if (url.pathname === '/leads') return send(DB.leads().filter((l) => ETAPA[l.etapa]).map(paraApp));
    if (url.pathname === '/status') {
      const t = agoraBR(); const all = DB.leads();
      return send({ conectado: conectado(), pausado: !!DB.meta.pausado, textosFrios: DB.meta.textosFrios !== false, audioAuto: { chip1: audioAuto(), chip2: DB.meta.audioAuto2 === true }, hoje: DB.enviadosHoje(t.data), cota: cotaHoje(), fila: all.filter((l) => l.etapa === 'fila').length, abordados: all.filter((l) => l.abordadoEm).length, responderam: all.filter((l) => l.respondeu).length, prontos: all.filter((l) => l.etapa === 'negociando').length, cidade: cidadeAtual(), cidadesUsadas: DB.meta.cidadesUsadas || [] });
    }
    if (req.method === 'POST' && url.pathname === '/abordar-agora') {
      return abordarAgora().then((r) => send({ ok: true, ...r })).catch((e) => send({ ok: false, erro: e.message }, 400));
    }
    /* troca o plano do lead à mão (standard | premium); o preço das próximas mensagens segue o plano */
    if (req.method === 'POST' && /^\/lead\/[^/]+\/plano$/.test(url.pathname)) {
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e3) req.destroy(); });
      req.on('end', () => { let d = {}; try { d = JSON.parse(body || '{}'); } catch { /* inválido */ } const id = decodeURIComponent(url.pathname.split('/')[2]), l = DB.lead(id);
        if (!l) return send({ ok: false, erro: 'lead não encontrado' }, 404);
        if (!['standard', 'premium'].includes(d.plano)) return send({ ok: false, erro: 'plano deve ser standard ou premium' }, 400);
        DB.upsert({ id, plano: d.plano }); send({ ok: true, plano: d.plano }); });
      return;
    }
    /* Portugal (src/pt.js): cadastra um lead conferido na fila do WhatsApp 1; não envia na hora */
    if (req.method === 'POST' && url.pathname === '/texto-livre') { // texto do dono, igual, para número novo (src/robo.js)
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e4) req.destroy(); });
      req.on('end', async () => { try { send({ ok: true, ...(await textoLivre(JSON.parse(body || '{}'))) }); } catch (e) { send({ ok: false, erro: e.message }, 400); } });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/lead-pt') {
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e4) req.destroy(); });
      req.on('end', () => { try { send({ ok: true, ...cadastrarPT(JSON.parse(body || '{}')) }); } catch (e) { send({ ok: false, erro: e.message }, 400); } });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/lead') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        let dados = {}; try { dados = JSON.parse(body || '{}'); } catch { /* corpo inválido */ }
        leadManual(dados).then((r) => send({ ok: true, ...r })).catch((e) => send({ ok: false, erro: e.message }, 400));
      });
      return;
    }
    /* Lead Site Premium: link curto fixo e arquivos do cliente hospedados no GitHub Pages (js/premium.js) */
    if (req.method === 'POST' && url.pathname === '/curto') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        let d = {}; try { d = JSON.parse(body || '{}'); } catch { /* corpo inválido */ }
        linkCurto(d).then((r) => send({ ok: true, ...r })).catch((e) => send({ ok: false, erro: e.message }, 400));
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/midia') {
      const partes = []; let tam = 0;
      req.on('data', (c) => { tam += c.length; if (tam <= 46 * 1024 * 1024) partes.push(c); });
      req.on('end', () => {
        if (tam > 46 * 1024 * 1024) return send({ ok: false, erro: 'arquivo maior que 45 MB' }, 413);
        midia({ lead: url.searchParams.get('lead'), nome: url.searchParams.get('nome') || 'arquivo', buf: Buffer.concat(partes) })
          .then((r) => send({ ok: true, ...r })).catch((e) => send({ ok: false, erro: e.message }, 400));
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/teste') {
      return teste().then((r) => send({ ok: true, ...(r || {}) })).catch((e) => send({ ok: false, erro: e.message }, 500));
    }
    /* fila do Instagram: leads sem celular que têm Instagram (nunca recebem WhatsApp) */
    if (url.pathname === '/instagram') {
      const t = agoraBR();
      const dataBR = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: CFG.fuso });
      const handle = (l) => (String(l.site || '').match(/instagram\.com\/([^/?#]+)/i) || [])[1] || '';
      const hoje = DB.leads().filter((l) => (l.igInicio || (l.etapa === 'ig_enviado' && l.igEm)) && dataBR(l.igInicio || l.igEm) === t.data).length;
      /* quem mais respondeu até 08/12: Foz (9 de 31, contra 5 de 53 fora) e nota 4,5 ou mais; 30 a 600 avaliações = negócio de dono, não rede */
      const chance = (l) => (/^Foz/.test(l.cidade) ? 2 : 0) + (l.rating >= 4.5 ? 1 : 0) + (l.reviews >= 30 && l.reviews <= 600 ? 1 : 0);
      const fila = DB.leads().filter((l) => l.etapa === 'ig_fila').sort((a, b) => chance(b) - chance(a) || (b.temp === 'quente') - (a.temp === 'quente') || b.score - a.score)
        .slice(0, 30).map((l) => ({ falta: foraDoPadrao(l), id: l.id, nome: l.nome, categoria: l.categoria, cidade: l.cidade, temp: l.temp, rating: l.rating, reviews: l.reviews,
          insta: handle(l), ...(foraDoPadrao(l).length ? { oi: '', aviso: 'Colete o material e confira o site antes de chamar' } : { oi: F.igEtapa('abertura', l), story: F.insta(l, true), direct: F.insta(l, false) }) })); // sem site no padrão, a fila não entrega a mensagem
      /* conversas em andamento: o que está "devido" se o lead NÃO respondeu (se respondeu, quem decide a próxima etapa é a resposta) */
      const conversas = DB.leads().filter((l) => /^ig_(oi|abertura|apresenta|pitch|dor|valor|previa|oferta|materiais|acompanha|explica|preco|objecao|fu1|fu2|fu3|ultima|confirma)$/.test(l.etapa)).map((l) => {
        const horas = (Date.now() - new Date(l.igEm)) / 36e5; const fu = l.fu || 0;
        let devido = null; if (l.soDono) return { id: l.id, nome: l.nome, insta: handle(l), etapa: l.etapa, fu, desde: l.igEm, devido, aviso: 'o usuário responde' };
        const dias = (Date.parse(t.data) - Date.parse(dataBR(l.igEm))) / 864e5, oi1 = /^ig_(oi|abertura|apresenta)$/.test(l.etapa); // tabela (usuário, 07/12): 2 dias de silêncio → fu1, mais 2 → fu2
        if (l.etapa === 'ig_confirma') devido = dias >= 1 ? 'avisar' : null; // aceitou e sumiu: avisa o Yago, sem desconto
        else if (oi1 && horas >= 24) devido = tabelaNova(l) ? 'dor' : 'pitch';
        else if (l.etapa === 'ig_materiais') devido = 'montar'; // aceitou a prévia: quem deve é a Nexo
        else if (!oi1 && F.funil2(l)) devido = fu >= 3 ? (horas >= 96 ? 'perdido' : null) : dias >= F.DIAS_FU[fu] ? 'fu' + (fu + 1) : null; // 1, 3 e 7 dias (usuário, 16/12)
        else if (!oi1 && fu === 0 && tabelaNova(l) && dias >= 2) devido = 'fu1'; // R$250
        else if (!oi1 && fu === 0 && !tabelaNova(l) && horas >= 48) devido = 'fu1'; // regra do usuário (29/11): no 1º dia o follow-up só quando ele mandar; sozinho só 2 dias depois
        else if (fu === 1 && (tabelaNova(l) ? dias >= 2 : horas >= 44)) devido = 'fu2'; // novos: dia 4 (2 dias depois do fu1), usuário 06/12
        else if (fu >= 2 && horas >= 96) devido = 'perdido';
        if (!l.respondeu && devido !== 'avisar') devido = null; // usuário, 08/12: enquanto o cliente não responder, não vai segunda mensagem
        return { id: l.id, nome: l.nome, insta: handle(l), etapa: l.etapa, fu, desde: l.igEm, horas: Math.round(horas * 10) / 10, devido };
      });
      /* intervalo entre abordagens ativas (usuário, 07/12 à noite): 15 a 20 min, sorteado pelo horário da última mensagem. Resposta a cliente não espera */
      const ultima = Math.max(0, ...DB.leads().map((l) => (l.canal === 'instagram' && Date.parse(l.igEm)) || 0));
      const aguardar = Math.max(0, Math.ceil((ultima + (900 + (Math.imul(ultima % 1e9, 2654435761) >>> 0) % 301) * 1000 - Date.now()) / 1000)); // segundos
      return send({ hoje, limite: 30, aguardar, fila, conversas, enviados: DB.leads().filter((l) => /^ig_(?!fila|pulado)/.test(l.etapa)).length });
    }
    if (req.method === 'POST' && url.pathname.startsWith('/instagram/')) {
      const [, , id, acao] = url.pathname.split('/').map(decodeURIComponent);
      if (!DB.lead(id)) return send({ ok: false, erro: 'lead não encontrado' }, 404);
      /* etapa do funil no Instagram: devolve o texto da etapa e registra (oi → pitch → valor c/ prévia → preco; objecao; fu1; fu2).
         ?so=1 só registra a etapa, sem gerar texto */
      if (acao === 'etapa') {
        const nome = url.pathname.split('/')[4];
        if (!['cta', 'oferta', 'materiais', 'previa', 'acompanha', 'oi', 'abertura', 'apresenta', 'dor', 'explica', 'ultima', 'adiar', 'proposta', 'confirma', 'pitch', 'valor', 'agrega', 'preco', 'objecao', 'fu1', 'fu2', 'fu3'].includes(nome)) return send({ ok: false, erro: 'etapa inválida' }, 400);
        const l = DB.lead(id), v = Number(url.searchParams.get('valor')) || 0;
        if (nome === 'proposta' && ![499, 547, 1127].includes(v)) return send({ ok: false, erro: 'proposta só com preço aprovado: 499, 547 ou 1127' }, 400); /* 18/12 V3.1 */
        if (nome === 'confirma' && !(v >= 50 && v <= 1500)) return send({ ok: false, erro: 'informe ?valor= entre 50 e 1500' }, 400);
        return (async () => {
          /* padrão da Nexo (06/12): prévia só sai com material real da empresa (logo, fotos, avaliações, serviços) */
          if (['pitch', 'valor', 'previa', 'agrega', 'fu1', 'fu2'].includes(nome) && foraDoPadrao(l).length && !url.searchParams.get('forcar') && !url.searchParams.get('so')) return send({ ok: false, erro: 'site fora do padrão, falta: ' + foraDoPadrao(l).join(', ') + '. Colete e envie em POST /lead/' + id + '/midia (se a empresa não tiver mesmo, use ?forcar=1)' }, 409);
          let link = l.linkPrevia;
          if (nome === 'valor' || nome === 'fu1' || nome === 'previa') { if (!link) { try { await enriquecer(l); } catch { /* sem fotos extras */ } } link = await linkPrevia(l); }
          const texto = url.searchParams.get('so') ? '' : F.igEtapa(nome, l, link, nome === 'dor' ? (url.searchParams.get('resp') ? 'resp' : url.searchParams.get('curta') ? 'curta' : '') : nome === 'objecao' ? url.searchParams.get('tipo') : v); // dor?resp=1: respondeu que não tem site · dor?curta=1: já nos apresentamos · objecao?tipo=pensar|instagram|caro|confianca|morna
          const fu = nome === 'fu1' ? 1 : nome === 'fu2' ? 2 : nome === 'fu3' ? 3 : l.fu || 0;
          DB.upsert({ ...l, linkPrevia: link, etapa: ['agrega', 'adiar', 'proposta'].includes(nome) ? l.etapa : 'ig_' + nome, ...(nome === 'confirma' ? { valorCombinado: v, comPainel: F.temPainel(l) } : {}), ...(['valor', 'previa'].includes(nome) ? { previaEm: new Date().toISOString() } : {}), ...(['preco', 'oferta'].includes(nome) && !l.precoEm ? { precoEm: new Date().toISOString() } : {}), canal: 'instagram', igEm: new Date().toISOString(), igInicio: l.igInicio || new Date().toISOString(), fu, ...(['agrega', 'adiar', 'proposta'].includes(nome) ? {} : { igFase: nome }) });
          send({ ok: true, etapa: 'ig_' + nome, texto, link: link || '' });
        })().catch((e) => send({ ok: false, erro: e.message }, 500));
      }
      /* prévia do site (mesmo gerador do app, com a faixa "Prévia por Nexo Digital") + texto pro Direct */
      if (acao === 'previa') {
        const l = DB.lead(id);
        if (foraDoPadrao(l).length && !url.searchParams.get('forcar')) return send({ ok: false, erro: 'site fora do padrão, falta: ' + foraDoPadrao(l).join(', ') + '. Colete e envie em POST /lead/' + id + '/midia (se a empresa não tiver mesmo, use ?forcar=1)' }, 409);
        return (async () => {
          if (!l.linkPrevia) { try { await enriquecer(l); } catch { /* sem fotos extras */ } }
          const link = await linkPrevia(l);
          DB.upsert({ ...l, linkPrevia: link });
          send({ ok: true, link, texto: F.igPrevia(l, link), fotos: (l.fotos || []).length });
        })().catch((e) => send({ ok: false, erro: e.message }, 500));
      }
      if (acao === 'enviado' && /^ig_(fu|pitch|dor|valor|explica|preco|objecao|ultima|confirma)/.test(DB.lead(id)?.etapa || '')) { /* já registrado pela etapa: não volta pro oi */ }
      else if (acao === 'enviado') DB.upsert({ id, etapa: 'ig_oi', canal: 'instagram', fu: 0, igEm: new Date().toISOString(), igInicio: DB.lead(id).igInicio || new Date().toISOString() });
      else if (acao === 'pular') DB.upsert({ id, etapa: 'ig_pulado' });
      else if (acao === 'perdido') DB.upsert({ id, etapa: 'perdido' });
      else if (acao === 'respondeu') DB.upsert({ id, etapa: 'negociando', canal: 'instagram', respondeu: true, respondeuEm: new Date().toISOString() });
      return send({ ok: true });
    }
    /* banco de mídia: quem precisa de coleta (logo, fotos, avaliações) — próximos da fila do WhatsApp, do Instagram e conversas */
    if (url.pathname === '/coletar') {
      const handle = (l) => (String(l.site || '').match(/instagram\.com\/([^/?#]+)/i) || [])[1] || l.sx?.ig || '';
      const sem = (l) => foraDoPadrao(l).length > 0;
      // prioridade: quem está pra fechar → quem já viu prévia → conversas em andamento → filas
      const peso = { negociando: 0, preco: 1, ig_preco: 1, valor: 2, ig_valor: 2, abordado: 3, followup1: 3, followup2: 3, oi: 4, pitch: 4, ig_oi: 4, ig_pitch: 4 };
      const conv = DB.leads().filter((l) => sem(l) && peso[l.etapa] != null).sort((a, b) => peso[a.etapa] - peso[b.etapa]).slice(0, 12);
      const ig = DB.leads().filter((l) => sem(l) && l.etapa === 'ig_fila').sort((a, b) => b.score - a.score).slice(0, 3);
      const wa = DB.leads().filter((l) => sem(l) && l.etapa === 'fila').sort((a, b) => (b.temp === 'quente') - (a.temp === 'quente') || b.score - a.score).slice(0, 3);
      return send([...conv, ...ig, ...wa].map((l) => ({ id: l.id, nome: l.nome, categoria: l.categoria, falta: foraDoPadrao(l), insta: handle(l), maps: `https://www.google.com/maps/place/?q=place_id:${l.id}&hl=pt-BR`, etapa: l.etapa })));
    }
    /* mensagem manual pelo WhatsApp do robô (pedido do usuário): {texto} → envia e registra na conversa */
    if (req.method === 'POST' && /^\/lead\/[^/]+\/mensagem$/.test(url.pathname)) {
      const id = decodeURIComponent(url.pathname.split('/')[2]);
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e4) req.destroy(); });
      req.on('end', async () => {
        try {
          const { texto, wa } = JSON.parse(body || '{}'); const l = DB.lead(id); // wa: número que o cliente passou no Instagram (opcional)
          if (!l || !texto) return send({ ok: false, erro: 'lead ou texto ausente' }, 400);
          if (l.txt && l.txt.estado !== 'falhou') return send({ ok: false, erro: 'esse cliente está com o TXT: responda pelo Inbox de lá' }, 409);
          /* aquecimento (07/12): só quem passou o número ou já conversou; mensagem que nós puxamos tem intervalo, horário, teto do dia e nunca repete texto */
          const ult = (l.conversa || []).at(-1), resposta = ult && ult.papel !== 'eu' && Date.now() - new Date(ult.em || ult.ts || ult.data || 0) < 24 * 36e5;
          if (!wa && !l.jid && !l.respondeu) return send({ ok: false, erro: 'esse cliente não passou o número: chame pelo Instagram' }, 409);
          if (!resposta) {
            const t = agoraBR(), w = DB.meta.waPuxadas?.dia === t.data ? DB.meta.waPuxadas : { dia: t.data, n: 0, livre: DB.meta.waPuxadas?.livre || 0 };
            const h = +new Date().toLocaleString('en-US', { timeZone: CFG.fuso, hour: 'numeric', hourCycle: 'h23' }), dom = new Date().toLocaleDateString('en-US', { timeZone: CFG.fuso, weekday: 'short' }) === 'Sun';
            if (h < 7 || h >= 18 || dom) return send({ ok: false, erro: 'fora do horário (7h às 18h, sem domingo)' }, 409);
            if (w.n >= 5) return send({ ok: false, erro: 'teto de 5 mensagens puxadas hoje' }, 409);
            if (Date.now() < w.livre) return send({ ok: false, erro: 'aguarde ' + Math.ceil((w.livre - Date.now()) / 6e4) + ' min para a próxima' }, 409);
            const limpo = (x) => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
            if (DB.leads().some((x) => (x.conversa || []).some((m) => m.papel === 'eu' && limpo(m.texto) === limpo(texto)))) return send({ ok: false, erro: 'texto já usado: escreva de outro jeito' }, 409);
            DB.setMeta('waPuxadas', { dia: t.data, n: w.n + 1, livre: Date.now() + (40 + Math.random() * 50) * 6e4 }); // 40 a 90 min
          }
          const num = String(wa || l.wa || '').replace(/[^0-9]/g, '');
          const jid = (!wa && l.jid) || (num ? await jidDoNumero(num) : null);
          if (!jid) return send({ ok: false, erro: 'sem WhatsApp' }, 400);
          const real = await enviar(jid, String(texto));
          DB.upsert({ id, jid: real, jids: [...new Set([...(l.jids || []), jid, real])], ...(wa ? { wa: num } : {}) }); // para reconhecer a resposta
          DB.log(id, 'eu', String(texto)); DB.upsert({ id, atendidoEm: new Date().toISOString() });
          /* chamado no Instagram, sem resposta, e o usuário pediu para chamar no WhatsApp: conta no limite do dia e a resposta segue o mesmo caminho dos outros */
          if (l.etapa === 'ig_abertura' && !l.respondeu) { const em = new Date().toISOString(); DB.upsert({ id, etapa: 'oi', canal: 'whatsapp', wppOk: em, abordadoEm: em }); DB.contarEnvio(agoraBR().data); }
          send({ ok: true });
        } catch (e) { send({ ok: false, erro: e.message }, 500); }
      });
      return;
    }
    /* chip:2 em /whatsapp, ou lead que já está no 02: quem envia é o TXT (chip em aquecimento: começa com 1 por dia) */
    /* WhatsApp do robô: /whatsapp {nome, texto} aprova um lead de marca cuidada (sai no ritmo, 5 por dia); /dizer {texto} responde quem respondeu; /previa-whatsapp manda o site pronto */
    if (url.pathname === '/whatsapp') {
      const v = (l) => ({ id: l.id, nome: l.nome, etapa: l.etapa, ultimas: (l.conversa || []).slice(-4).map((m) => m.papel + ': ' + m.texto.slice(0, 300)) });
      const W = DB.leads().filter((l) => l.wppOk);
      const C = DB.leads().filter((l) => l.txt?.frio), hj = agoraBR().data, v2 = (l) => ({ id: l.id, nome: l.nome, fase: l.txt.fase, estado: l.txt.estado, msg: l.txt.msg || '', ultimas: l.txt.conversa || [] });
      const chip02 = { hoje: C.filter((l) => l.txt.chamadoEm && new Date(Date.parse(l.txt.chamadoEm) - 3 * 36e5).toISOString().slice(0, 10) === hj).length, naFila: C.filter((l) => l.txt.fase === 'frio' && l.txt.estado === 'pendente').map((l) => l.nome + (l.txt.msg ? ' (' + l.txt.msg + ')' : '')),
        esperandoSite: C.filter((l) => l.txt.respondeu && l.txt.fase !== 'mostrar' && !l.txt.fim && l.etapa !== 'optout').map(v2), falhou: C.filter((l) => l.txt.estado === 'falhou').map(v2) };
      return send({ chip02, ligado: conectado() && !DB.meta.pausado, hoje: DB.enviadosHoje(agoraBR().data), cota: cotaHoje(), naFila: W.filter((l) => l.etapa === 'fila').map((l) => l.nome), esperandoSite: DB.leads().filter((l) => l.aguardaSite && !l.humano).map(v), soAutomatica: W.filter((l) => l.autoResposta && !l.respondeu).map(v) });
    }
    /* retorno com data marcada: POST {texto, em} marca ou troca; DELETE desmarca; GET mostra */
    if (/^\/lead\/[^/]+\/retorno$/.test(url.pathname)) {
      const id = decodeURIComponent(url.pathname.split('/')[2]), l = DB.lead(id); if (!l) return send({ ok: false, erro: 'lead não encontrado' }, 404);
      if (req.method === 'GET') return send({ ok: true, nome: l.nome, retorno: l.retorno || null, txt: { estado: l.txt?.estado, msg: l.txt?.msg || '' } });
      if (req.method === 'DELETE') { if (l.retorno?.estado === 'marcado') DB.upsert({ id, retorno: { ...l.retorno, estado: 'desmarcado' } }); return send({ ok: true }); }
      let b = ''; req.on('data', (c) => { b += c; if (b.length > 1e4) req.destroy(); });
      req.on('end', () => { try { const u = agendarRetorno(l, JSON.parse(b || '{}')); DB.upsert(u); send({ ok: true, nome: l.nome, retorno: u.retorno }); } catch (e) { send({ ok: false, erro: e.message }, 400); } });
      return;
    }
    if (req.method === 'POST' && /^\/lead\/[^/]+\/(whatsapp|dizer|previa-whatsapp|audio|script)$/.test(url.pathname)) {
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e4) req.destroy(); });
      req.on('end', async () => {
        try {
          const d = JSON.parse(body || '{}'), [, , cod, acao] = url.pathname.split('/'), id = decodeURIComponent(cod), l = DB.lead(id), texto = String(d.texto || '').trim();
          if (!l) return send({ ok: false, erro: 'lead não encontrado' }, 404);
          if (acao === 'whatsapp') {
            const naEspera = Number(d.chip) === 2 && l.etapa === 'txt_frio' && l.txt?.fase === 'frio' && l.txt.estado === 'pendente'; // ainda não saiu: dá para trocar o texto
            if (l.soDono || l.abordadoEm || l.igInicio || (!naEspera && (l.txt || !/^(fila|ig_fila|ig_pulado)$/.test(l.etapa) && !(d.daFilaAudio === true && l.etapa === 'audio_manual')))) return send({ ok: false, erro: 'esse lead já foi chamado ou é só do usuário' }, 409);
            const wa = String(d.wa || (l.mobile && l.wa) || '').replace(/\D/g, ''); // d.wa = WhatsApp que a empresa divulga na bio
            if (!/^55\d{10,11}$/.test(wa)) return send({ ok: false, erro: 'sem WhatsApp' }, 409);
            if (texto.length < 60) return send({ ok: false, erro: 'escreva a primeira mensagem personalizada' }, 400);
            if (d.semSite !== true && !l.semSiteOk) return send({ ok: false, erro: 'o Áudio 1 diz que não achou site: confira (Google, bio e domínios) e mande semSite:true' }, 409);
            const semSiteOk = l.semSiteOk || agoraBR().data;
            /* busca por CNPJ (dono, 21/12): d.cnpj = { cnpj, socio, fonte } conferidos (empresa ativa, endereço igual ao do Maps, telefone do cadastro com WhatsApp e que não é do contador) */
            const cn = d.cnpj && typeof d.cnpj === 'object' ? { cnpj: String(d.cnpj.cnpj || '').replace(/\D/g, ''), socio: String(d.cnpj.socio || '').trim().slice(0, 80), fonte: String(d.cnpj.fonte || '').slice(0, 200) } : null;
            if (cn && (cn.cnpj.length !== 14 || !cn.socio)) return send({ ok: false, erro: 'cnpj: mande cnpj (14 dígitos) e socio' }, 400);
            const extra = { ...(d.nome ? { nome: String(d.nome) } : {}), ...(cn ? { cnpj: { ...cn, ok: true, em: new Date().toISOString() } } : {}) };
            if (Number(d.chip) === 2) {
              if (l.wppOk && l.etapa === 'fila') return send({ ok: false, erro: 'já está na fila do WhatsApp 01' }, 409);
              DB.upsert({ id, ...extra, semSiteOk, wa, textoWpp: texto, txt: frioTxt({ ...l, ...extra }, 'frio', texto, wa), etapa: 'txt_frio', canal: 'whatsapp', ...(d.noite === true ? { noiteEm: agoraBR().data } : {}), ...(d.abreHoje === true ? { abreEm: agoraBR().data } : {}) });
            } else DB.upsert({ id, ...extra, semSiteOk, wa, textoWpp: texto, wppOk: new Date().toISOString(), etapa: 'fila', canal: 'whatsapp', ...(d.noite === true ? { noiteEm: agoraBR().data } : {}), ...(d.abreHoje === true ? { abreEm: agoraBR().data } : {}) });
          } else if (acao === 'audio' && foraDoPadrao(l).length) return send({ ok: false, erro: 'o áudio diz que a prévia já está montada: termine o site antes, falta: ' + foraDoPadrao(l).join(', ') }, 409);
          else if (acao === 'audio' && l.txt?.frio) { if (!temAudio()) return send({ ok: false, erro: 'falta o arquivo de áudio' }, 409); const t = frioTxt(l, 'audio', '[áudio de apresentação]'), link = l.linkPrevia || await linkPrevia(l); DB.upsert({ id, linkPrevia: link, txt: { ...t, depois: F.valor(l, link) } }); }
          else if (acao === 'audio') await mandarAudio(id); // respondeu "áudio": vai o áudio e, em seguida, a prévia
          else if (acao === 'script') return send({ ok: true, apresenta: F.apresenta(l, temAudio() && (!l.txt || l.txt.frio)), problema: F.dor(l, 'resp'), seguir: [1, 2, 3].map((n) => F.seguir(l, n)) }); // só mostra os textos, não envia
          else if (acao === 'dizer' && l.txt?.frio) DB.upsert({ id, txt: frioTxt(l, 'dizer', texto) });
          else if (acao === 'dizer') { if (!texto) return send({ ok: false, erro: 'sem texto' }, 400); await dizer(id, texto); }
          else { if (foraDoPadrao(l).length) return send({ ok: false, erro: 'site fora do padrão, falta: ' + foraDoPadrao(l).join(', ') }, 409);
            if (l.txt?.frio) { const link = l.linkPrevia || await linkPrevia(l); if (!texto.includes(link)) return send({ ok: false, erro: 'o texto precisa levar o link da prévia: ' + link }, 400); DB.upsert({ id, linkPrevia: link, txt: frioTxt(l, 'mostrar', texto) }); }
            else await previaWhatsapp(id); }
          send({ ok: true });
        } catch (e) { send({ ok: false, erro: e.message }, 409); }
      });
      return;
    }
    /* teste da prévia em movimento: {arquivo:.mp4} vai SÓ para o número do dono (MEU_WHATS), nunca para lead */
    if (req.method === 'POST' && url.pathname === '/teste-video') {
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 4e3) req.destroy(); });
      req.on('end', async () => {
        try {
          const d = JSON.parse(body || '{}'), arq = String(d.arquivo || '');
          if (!/\.mp4$/i.test(arq) || !fs.existsSync(arq)) return send({ ok: false, erro: 'arquivo .mp4 não encontrado' }, 400);
          const jid = await jidDoNumero(CFG.meuWhats.startsWith('55') ? CFG.meuWhats : '55' + CFG.meuWhats);
          if (!jid) return send({ ok: false, erro: 'MEU_WHATS sem WhatsApp' }, 409);
          await enviarVideo(jid, arq, String(d.legenda || '').slice(0, 300));
          send({ ok: true });
        } catch (e) { send({ ok: false, erro: e.message }, 409); }
      });
      return;
    }
    /* TXT: {wa, nome, onde, fase, valor} passa o cliente; /txt-retorno recebe o resultado do conector; /aprendizado resume */
    if (url.pathname === '/aprendizado') return send(aprendizado());
    /* teste A/B dos funis (playbook 13/12): números reais por país/plano e modelo; até MIN abordagens por modelo o sorteio é 50/50 */
    if (url.pathname === '/ab') return send({ minimoPorModelo: MIN_AB, criterio: 'aceitou montar a prévia ou virou cliente', grupos: placarAB() });
    if (req.method === 'POST' && (url.pathname === '/txt-licoes' || /^\/lead\/[^/]+\/txt(-retorno)?$/.test(url.pathname))) {
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e5) req.destroy(); });
      req.on('end', async () => {
        try {
          const d = JSON.parse(body || '{}');
          if (url.pathname === '/txt-licoes') { DB.setMeta('licoesTxt', (Array.isArray(d.licoes) ? d.licoes : []).slice(0, 60)); return send({ ok: true }); }
          const id = decodeURIComponent(url.pathname.split('/')[2]), l = DB.lead(id);
          if (!l) return send({ ok: false, erro: 'lead não encontrado' }, 404);
          if (url.pathname.endsWith('-retorno')) { if (!l.txt) return send({ ok: false, erro: 'lead não está no TXT' }, 409); DB.upsert(retornoTxt(l, d)); txtRetorno(id, d); return send({ ok: true }); }
          if (foraDoPadrao(l).length && !url.searchParams.get('forcar')) return send({ ok: false, erro: 'site fora do padrão, falta: ' + foraDoPadrao(l).join(', ') }, 409);
          const txt = prepararTxt(l, d);
          const link = l.linkPrevia || await linkPrevia(l);
          DB.upsert({ id, txt, wa: txt.wa, linkPrevia: link, etapa: 'negociando', respondeu: true, respondeuEm: l.respondeuEm || new Date().toISOString() });
          send({ ok: true, fase: txt.fase, aviso: 'o TXT chama no WhatsApp dentro do horário e do limite de 15 por dia' });
        } catch (e) { send({ ok: false, erro: e.message }, 400); }
      });
      return;
    }
    /* conversas lidas do direct (coleta/direct.js): quem passou o número entra sozinho na fila do TXT, na fase em que parou. ?teste=1 não grava */
    if (req.method === 'POST' && url.pathname === '/direct') {
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e5) req.destroy(); });
      req.on('end', async () => {
        try {
          const lista = JSON.parse(body || '[]'); if (!Array.isArray(lista)) throw new Error('envie a lista de conversas');
          const out = [], teste = url.searchParams.get('teste');
          for (const c of lista.slice(0, 20)) {
            const r = lerDirect(c, DB.leads()); out.push(r); if (r.acao !== 'txt') continue;
            try {
              const l = DB.lead(r.id), falta = foraDoPadrao(l); if (falta.length) throw new Error('passou o número, mas a prévia está fora do padrão, falta: ' + falta.join(', '));
              const txt = prepararTxt(l, { wa: r.wa, fase: r.fase, valor: r.valor }); r.fase = txt.fase; if (teste) continue;
              const link = l.linkPrevia || await linkPrevia(l);
              DB.upsert({ id: r.id, txt, wa: txt.wa, linkPrevia: link, etapa: 'negociando', respondeu: true, respondeuEm: l.respondeuEm || new Date().toISOString() });
            } catch (e) { r.acao = 'avisar'; r.aviso = e.message; }
          }
          send({ ok: true, conversas: out });
        } catch (e) { send({ ok: false, erro: e.message }, 400); }
      });
      return;
    }
    if (req.method === 'POST' && /^\/lead\/[^/]+\/midia$/.test(url.pathname)) {
      const id = decodeURIComponent(url.pathname.split('/')[2]);
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e5) req.destroy(); });
      req.on('end', () => {
        let k; try { k = JSON.parse(body || '{}'); } catch { return send({ ok: false, erro: 'json inválido' }, 400); }
        salvarMidia(id, k).then((r) => send({ ok: true, ...r })).catch((e) => send({ ok: false, erro: e.message }, 400));
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/minerar') {
      const cidades = (url.searchParams.get('cidades') || '').split(';').map((x) => x.trim()).filter(Boolean);
      const rodadas = Math.min(3, Number(url.searchParams.get('rodadas')) || 1);
      if (!cidades.length) return send({ ok: false, erro: 'informe ?cidades=A, UF;B, UF' }, 400);
      const categorias = (url.searchParams.get('categorias') || '').split(';').map((x) => x.trim()).filter(Boolean).slice(0, 6);
      minerarBrasil(cidades, rodadas, categorias); return send({ ok: true, cidades, rodadas, categorias });
    }
    /* liga/desliga só o primeiro texto automático (WhatsApp 1 e 2). Respostas e etapas 2–5 do áudio continuam.
       O WhatsApp 2 lê txt.estado 'pendente' no robo.json: segurado = não sai */
    if (req.method === 'POST' && /^\/textos-frios\/(ligar|desligar)$/.test(url.pathname)) {
      const ligar = url.pathname.endsWith('/ligar'), de = ligar ? 'segurado' : 'pendente', para = ligar ? 'pendente' : 'segurado';
      DB.setMeta('textosFrios', ligar);
      const ls = DB.leads().filter((l) => l.txt?.estado === de && ['frio', 'inicio'].includes(l.txt.fase));
      for (const l of ls) DB.upsert({ id: l.id, txt: { ...l.txt, estado: para } });
      return send({ ok: true, textosFrios: ligar, whatsapp2: ls.length });
    }
    /* ritmo só de hoje (a cota do dia não muda) e prazo da mensagem 5, definido pelo dono */
    if (req.method === 'POST' && url.pathname === '/ritmo-hoje') {
      const p = Number(url.searchParams.get('porHora')); if (!(p >= 1 && p <= 4)) return send({ ok: false, erro: 'porHora de 1 a 4' }, 400);
      DB.setMeta('excecaoHoje', { data: url.searchParams.get('data'), porHora: p }); DB.setMeta('proximoEnvio', Math.min(DB.meta.proximoEnvio || 0, Math.max(Date.now(), (DB.meta.ultimoEnvio || 0) + 60 / p * 60e3))); return send({ ok: true, proximo: new Date(DB.meta.proximoEnvio).toISOString() });
    }
    if (req.method === 'POST' && url.pathname === '/estender-hoje') { const e = { data: agoraBR().data, ate: Math.min(21, Math.max(18, Number(url.searchParams.get('ate')) || 18)) }; DB.setMeta('estenderHoje', e); return send({ ok: true, ...e }); }
    if (req.method === 'GET' && url.pathname === '/teste-abertura') return send({ ok: true, desde: '2026-12-19', audio: 'curto, desde 20/12', padroes: placarAbertura(), antigo: placarAbertura('antigo') });
    if (req.method === 'POST' && url.pathname === '/prazo-entrega') { const t = String(url.searchParams.get('texto') || '').trim().slice(0, 60); DB.setMeta('prazoEntrega', t); return send({ ok: true, prazo: t }); }
    /* frase personalizada que acompanha a 1ª resposta: {id: texto}, só para quem ainda não foi chamado */
    if (req.method === 'POST' && url.pathname === '/audio-auto/frases') {
      let b = ''; req.on('data', (c) => { b += c; if (b.length > 1e5) req.destroy(); });
      req.on('end', () => { try {
        const erros = []; let n = 0;
        for (const [id, t] of Object.entries(JSON.parse(b))) { const l = DB.lead(id), x = String(t || '').trim(); if (!l || l.abordadoEm || l.script || x.length < 60 || x.length > 240) { erros.push(id); continue; } DB.upsert({ id, textoWpp: x, ...(l.txt?.estado === 'segurado' && l.txt.fase === 'frio' ? { txt: { ...l.txt, audio: true, texto: marcaAudio(1, l) } } : {}) }); n++; }
        send({ ok: !erros.length, gravadas: n, erros });
      } catch (e) { send({ ok: false, erro: e.message }, 400); } });
      return;
    }
    /* áudio automático (dono, 19/12): 1 = este WhatsApp; 2 = WhatsApp 2, enviado pelo conector do TXT */
    if (req.method === 'POST' && /^\/audio-auto\/(ligar|desligar)$/.test(url.pathname)) {
      const liga = url.pathname.endsWith('/ligar'), chip = url.searchParams.get('chip');
      if (chip === '1') { if (liga && !temAudios()) return send({ ok: false, erro: 'faltam os áudios do WhatsApp 1' }, 409); DB.setMeta('audioAuto', liga); return send({ ok: true, chip1: liga }); }
      if (chip !== '2') return send({ ok: false, erro: 'informe chip=1 ou chip=2' }, 400);
      DB.setMeta('audioAuto2', liga); let n = 0;
      for (const l of DB.leads()) if (l.txt?.fase === 'frio' && l.txt.estado === (liga ? 'segurado' : 'pendente')) { DB.upsert({ id: l.id, ...(l.txt.audio ? {} : { textoWpp: l.txt.texto }), txt: { ...l.txt, audio: true, texto: marcaAudio(1, l), estado: liga ? 'pendente' : 'segurado' } }); n++; }
      return send({ ok: true, chip2: liga, leads: n });
    }
    if (url.pathname === '/audios/recebidos') { if (req.method !== 'POST') return send(proprios()); buscarProprios(url.searchParams.get('id'), url.searchParams.get('em')).then((r) => send({ ok: true, ...r })).catch((e) => send({ ok: false, erro: e.message }, 409)); return; }
    if (req.method === 'POST' && url.pathname === '/liberar-domingo') { const t = agoraBR(); if (t.dia !== 0) return send({ ok: false, erro: 'hoje não é domingo' }, 409); DB.setMeta('domingoLivre', t.data); return send({ ok: true, data: t.data }); } // vale só hoje
    if (req.method === 'POST' && url.pathname === '/pausar') { DB.setMeta('pausado', true); DB.setMeta('retomarEm', null); return send({ ok: true }); }
    if (req.method === 'POST' && url.pathname === '/retomar') { DB.setMeta('pausado', false); return send({ ok: true }); }
    /* efetivar: cria o acesso do dono (link oficial + senha) e já marca convertido */
    if (req.method === 'POST' && /^\/lead\/[^/]+\/efetivar$/.test(url.pathname)) {
      const id = decodeURIComponent(url.pathname.split('/')[2]); const l = DB.lead(id);
      if (!l) return send({ ok: false, erro: 'lead não encontrado' }, 404);
      criarAcesso(l).then((r) => { DB.upsert({ id, etapa: 'convertido', linkOficial: r.site, efetivadoEm: new Date().toISOString() }); send({ ok: true, ...r }); }).catch((e) => send({ ok: false, erro: e.message }, 500));
      return;
    }
    /* fechar: cliente aceitou → efetiva e devolve a mensagem com Pix (e login, se o painel entrou). ?valor=500|250|100|50
       Painel: vale o que foi dito na confirmação; ?painel=1 para quem pagou os R$249 à parte */
    if (req.method === 'POST' && /^\/lead\/[^/]+\/fechar$/.test(url.pathname)) {
      const id = decodeURIComponent(url.pathname.split('/')[2]); const l = DB.lead(id);
      if (!l) return send({ ok: false, erro: 'lead não encontrado' }, 404);
      const valor = Number(url.searchParams.get('valor')) || null;
      const painel = url.searchParams.get('painel') === '1' || (l.comPainel ?? F.temPainel(l));
      criarAcesso(l, painel).then((r) => { DB.upsert({ id, etapa: 'convertido', linkOficial: r.site, efetivadoEm: new Date().toISOString(), valorFechado: valor, comPainel: painel }); send({ ok: true, site: r.site, senha: r.senha, semPainel: !!r.semPainel, texto: fechamento(l, r, valor).replace(/\*/g, '') }); }).catch((e) => send({ ok: false, erro: e.message }, 500));
      return;
    }
    if (req.method === 'GET' && /^\/lead\/[^/]+\/acesso$/.test(url.pathname)) {
      const a = acessoDe(decodeURIComponent(url.pathname.split('/')[2]));
      return send(a ? { ok: true, site: a.site, senha: a.token, acesso: a.acesso } : { ok: false });
    }
    if (req.method === 'POST' && url.pathname.startsWith('/convertido/')) {
      const id = decodeURIComponent(url.pathname.split('/')[2]); if (DB.lead(id)) DB.upsert({ id, etapa: 'convertido' });
      return send({ ok: true });
    }
    send({ erro: 'não encontrado' }, 404);
  }).listen(CFG.porta, '127.0.0.1', () => console.log(`🖥️  Painel do robô em http://localhost:${CFG.porta}/status`));
}
