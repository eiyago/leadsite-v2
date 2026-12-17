/* GIF e MP4 curtos da prévia de um cliente, para mandar junto com o link.
   Abre a prévia num Chrome invisível do tamanho de um celular, espera o topo animar,
   rola a página devagar e monta:
     <saida>.gif  (gifenc; serve para Instagram, e-mail e portfólio)
     <saida>.mp4  (gravado pelo próprio Chrome; o WhatsApp toca em repetição como GIF)
   Uso: node tools/gif-previa.mjs <url | id-do-lead> <saida-sem-extensao> [--mp4 = só o vídeo]
   Não envia nada a ninguém. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;

const args = process.argv.slice(2), soMp4 = args.includes('--mp4'); const [alvo, saida] = args.filter((a) => a !== '--mp4');
if (!alvo || !saida) { console.error('uso: node tools/gif-previa.mjs <url | id-do-lead> <saida-sem-extensao>'); process.exit(1); }

const W = 375, H = 740, LARG = 320; // tela do celular e largura final
const PASSO = 110; // ms por quadro

async function urlDoAlvo(a) {
  if (/^https?:\/\//.test(a)) return a;
  const { DB } = await import('../src/db.js');
  const { linkLongo } = await import('../src/site-link.js');
  const l = DB.lead(a); if (!l) throw new Error('lead não encontrado: ' + a);
  return linkLongo(l); // link longo: não passa pelo encurtador
}

const CHROMES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function abrirChrome() {
  const exe = CHROMES.find((p) => fs.existsSync(p)); if (!exe) throw new Error('Chrome não encontrado');
  const porta = 9300 + Math.floor(Math.random() * 500);
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'gifprev-'));
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, '--hide-scrollbars', '--mute-audio', '--no-first-run', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { const r = await fetch(`http://127.0.0.1:${porta}/json/list`); const t = (await r.json()).find((x) => x.type === 'page'); if (t) return { proc, perfil, ws: t.webSocketDebuggerUrl }; } catch {} await espera(200); }
  proc.kill(); throw new Error('Chrome não respondeu');
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const pend = new Map(); const ouv = [];
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else ouv.forEach((f) => f(m)); };
  const pronto = new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  const send = (method, params = {}) => new Promise((res, rej) => { const k = ++id; pend.set(k, { res, rej }); ws.send(JSON.stringify({ id: k, method, params })); });
  const evento = (nome, ms = 30000) => new Promise((res) => { const f = (m) => { if (m.method === nome) { ouv.splice(ouv.indexOf(f), 1); res(m.params); } }; ouv.push(f); setTimeout(res, ms); });
  return { pronto, send, evento, fechar: () => ws.close() };
}

async function capturar(c, url) {
  await c.send('Page.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const carregou = c.evento('Page.loadEventFired');
  await c.send('Page.navigate', { url }); await carregou;
  // espera a tela de carregamento sair (o título fica à vista, sem nada por cima): o 1º quadro vira a capa no WhatsApp
  const livre = "(()=>{const h=document.querySelector('h1');if(!h)return false;const r=h.getBoundingClientRect();if(r.height<4||r.bottom<0||r.top>innerHeight)return false;const e=document.elementFromPoint(Math.min(innerWidth-2,r.left+Math.min(r.width,200)/2),r.top+r.height/2);return !!e&&(h.contains(e)||e.contains(h))})()";
  for (let i = 0; i < 60; i++) { if ((await c.send('Runtime.evaluate', { expression: livre, returnByValue: true })).result.value) break; await espera(200); }
  await espera(1400); // deixa a entrada do título terminar
  const foto = async () => Buffer.from((await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data, 'base64');
  const quadros = [];
  // 1) o topo já montado (≈1,1 s)
  for (let i = 0; i < 10; i++) { const t = Date.now(); quadros.push(await foto()); await espera(Math.max(0, PASSO - (Date.now() - t))); }
  // 2) rolagem suave até ~2,6 telas, com uma pausa no meio
  const alturaTotal = (await c.send('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true })).result.value;
  const fim = Math.min(alturaTotal - H, Math.round(H * 2.6)); const passos = 30;
  for (let i = 1; i <= passos; i++) {
    const e = i / passos; const y = Math.round(fim * (e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2));
    await c.send('Runtime.evaluate', { expression: `window.scrollTo(0,${y})` });
    const t = Date.now(); await espera(40); quadros.push(await foto()); await espera(Math.max(0, PASSO - (Date.now() - t)));
    if (i === Math.round(passos / 2)) for (let k = 0; k < 6; k++) { await espera(PASSO); quadros.push(await foto()); }
  }
  for (let k = 0; k < 8; k++) { await espera(PASSO); quadros.push(await foto()); }
  return quadros;
}

async function montarGif(quadros, arq) {
  const g = GIFEncoder(); let h = 0;
  for (let i = 0; i < quadros.length; i++) {
    const { data, info } = await sharp(quadros[i]).resize(LARG).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); h = info.height;
    const pal = quantize(data, 160); const idx = applyPalette(data, pal);
    g.writeFrame(idx, info.width, info.height, { palette: pal, delay: i === quadros.length - 1 ? 1500 : PASSO, repeat: 0 });
  }
  g.finish(); fs.writeFileSync(arq, g.bytes()); return h;
}

/* MP4: o próprio Chrome desenha os quadros num canvas e grava com MediaRecorder (sem ffmpeg) */
async function montarMp4(c, quadros, arq) {
  const largura = 540; // um pouco maior que o GIF: o vídeo comprime bem melhor
  const imgs = await Promise.all(quadros.map(async (q) => 'data:image/jpeg;base64,' + (await sharp(q).resize(largura).jpeg({ quality: 82 }).toBuffer()).toString('base64')));
  await c.send('Page.navigate', { url: 'about:blank' }); await espera(300);
  await c.send('Runtime.evaluate', { expression: `window.__q=${JSON.stringify(imgs)};1` });
  const r = await c.send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true, expression: `(async()=>{
      const tipo=['video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
      if(!tipo) return {erro:'Chrome sem gravação em MP4'};
      const im=await Promise.all(__q.map(s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s})));
      const cv=document.createElement('canvas');cv.width=im[0].width;cv.height=im[0].height&~1;document.body.append(cv);const x=cv.getContext('2d');
      const st=cv.captureStream(30);const rec=new MediaRecorder(st,{mimeType:tipo,videoBitsPerSecond:2500000});const partes=[];rec.ondataavailable=e=>partes.push(e.data);
      const fim=new Promise(r=>rec.onstop=r);x.drawImage(im[0],0,0);rec.start();
      for(let i=0;i<im.length;i++){x.drawImage(im[i],0,0);await new Promise(r=>setTimeout(r,${PASSO}));}
      await new Promise(r=>setTimeout(r,1500));rec.stop();await fim;
      const b=new Blob(partes,{type:tipo});const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));
      return {tipo,b64:btoa(s)};})()` });
  const v = r.result.value || {}; if (v.erro || !v.b64) return v.erro || 'falhou';
  fs.writeFileSync(arq, Buffer.from(v.b64, 'base64')); return null;
}

const url = await urlDoAlvo(alvo);
const { proc, perfil, ws } = await abrirChrome();
const c = cdp(ws);
try {
  await c.pronto;
  const quadros = await capturar(c, url);
  const altura = soMp4 ? '-' : await montarGif(quadros, saida + '.gif');
  const erroMp4 = await montarMp4(c, quadros, saida + '.mp4');
  const kb = (f) => fs.existsSync(f) ? Math.round(fs.statSync(f).size / 1024) + ' KB' : '-';
  console.log(`quadros ${quadros.length} · GIF ${LARG}x${altura} ${kb(saida + '.gif')} · MP4 ${erroMp4 ? 'não saiu: ' + erroMp4 : kb(saida + '.mp4')}`);
} finally { c.fechar(); proc.kill(); setTimeout(() => { try { fs.rmSync(perfil, { recursive: true, force: true }); } catch {} }, 1500); }
setTimeout(() => process.exit(0), 2000);
