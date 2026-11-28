// Gera um vídeo vertical (1080x1920, MP4, ~18s) da Nexo Digital DENTRO da página do TikTok Studio e entrega ao campo de upload.
// Uso (javascript_tool na aba tiktok.com/tiktokstudio/upload): defina window.TK = {...} e cole este arquivo inteiro.
// window.TK = { gancho: ['Sua empresa','aparece no','Google?'], dor1: ['Quem pesquisa','e não te acha…'], dor2: ['vai direto pro','concorrente.'],
//               segmento: 'BARBEARIA EM FOZ DO IGUAÇU', nome: ['Barbearia', 'Modelo'], botao: 'Agendar no WhatsApp' }
// Lições: o painel pode estar escondido → o laço usa MessageChannel (não congela) + captureStream(0)/requestFrame;
// o TikTok só aceitou MP4 (video/mp4;codecs=avc1), WebM do MediaRecorder foi ignorado. Descrição: colar hashtags e depois
// inserir o texto no início com execCommand('insertText'); publicar com button[data-e2e="post_video_button"].
(async () => {
  const K = Object.assign({ gancho: ['Sua empresa', 'aparece no', 'Google?'], dor1: ['Quem pesquisa', 'e não te acha…'], dor2: ['vai direto pro', 'concorrente.'],
    segmento: 'BARBEARIA EM FOZ DO IGUAÇU', nome: ['Barbearia', 'Modelo'], botao: 'Agendar no WhatsApp' }, window.TK || {});
  const W = 1080, H = 1920, F = '"Segoe UI","Helvetica Neue",Arial,sans-serif', D = 18, FPS = 30;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const nx = (X0, Y0, S) => { const k = S / 1024, P = (p) => { x.beginPath(); p.forEach(([u, v], i) => (i ? x.lineTo : x.moveTo).call(x, X0 + u * k, Y0 + v * k)); x.closePath(); x.fill(); }; x.save(); x.beginPath(); x.roundRect(X0, Y0, S, S, S * .22); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#fff'; P([[225, 204], [328, 204], [328, 818], [225, 818]]); P([[225, 204], [325, 204], [797, 818], [668, 818]]); P([[687, 204], [797, 204], [541, 818], [431, 818]]); x.restore(); };
  const txt = (lines, y, size, a, dy, col = '#fff') => { x.globalAlpha = a; x.fillStyle = col; x.font = `800 ${size}px ${F}`; x.textAlign = 'center'; lines.forEach((l, i) => x.fillText(l, W / 2, y + i * size * 1.12 + dy)); x.globalAlpha = 1; };
  function frame(t) {
    x.fillStyle = '#3628f9'; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(W * .8, 300 + Math.sin(t) * 80, 0, W * .8, 300, 1300); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const g2 = x.createRadialGradient(100, H - 200, 0, 100, H - 200, 1000); g2.addColorStop(0, 'rgba(10,4,90,.5)'); g2.addColorStop(1, 'rgba(10,4,90,0)'); x.fillStyle = g2; x.fillRect(0, 0, W, H);
    nx(W / 2 - 46, 170, 92);
    if (t < 4) { const a = ease(t / .6); txt(K.gancho, 720, 124, a, (1 - a) * 60); }
    else if (t < 8) { const a = ease((t - 4) / .6); txt(K.dor1, 640, 104, a, (1 - a) * 60); txt(K.dor2, 1020, 104, ease((t - 5.2) / .6), 0, '#cfcaff'); }
    else if (t < 14) {
      const a = ease((t - 8) / .7); txt(['Olha como fica', 'o seu site:'], 430, 84, a, (1 - a) * 40);
      const y = 620 + (1 - a) * 300; x.globalAlpha = a; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(150, y, W - 300, 980, 46); x.fill();
      x.fillStyle = '#14110f'; x.beginPath(); x.roundRect(150, y, W - 300, 420, [46, 46, 0, 0]); x.fill();
      x.fillStyle = '#c9772f'; x.font = `700 28px ${F}`; x.textAlign = 'left'; x.fillText(K.segmento, 210, y + 110);
      x.fillStyle = '#fff'; x.font = `800 84px ${F}`; x.fillText(K.nome[0], 210, y + 230); x.fillStyle = '#e0904a'; x.font = `italic 800 84px ${F}`; x.fillText(K.nome[1], 210, y + 325);
      x.fillStyle = '#f5b400'; x.font = `700 44px ${F}`; x.fillText('★★★★★', 210, y + 510); x.fillStyle = '#333'; x.font = `600 34px ${F}`; x.fillText('Avaliações do Google na página', 210, y + 565);
      ['✂  Serviços e preços', '📸  Suas fotos', '📍  Mapa e horários'].forEach((s, i) => { x.fillStyle = '#f2f2f4'; x.beginPath(); x.roundRect(210, y + 620 + i * 95, W - 420, 76, 18); x.fill(); x.fillStyle = '#222'; x.font = `600 34px ${F}`; x.fillText(s, 240, y + 670 + i * 95); });
      const p = 1 + Math.sin(t * 6) * .04; x.save(); x.translate(W / 2, y + 920); x.scale(p, p); x.fillStyle = '#1faa59'; x.beginPath(); x.roundRect(-300, -50, 600, 100, 50); x.fill(); x.fillStyle = '#fff'; x.font = `800 38px ${F}`; x.textAlign = 'center'; x.fillText(K.botao, 0, 13); x.restore();
      x.globalAlpha = 1; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `600 30px ${F}`; x.fillText('exemplo de site · negócio fictício', W / 2, 1700);
    } else {
      const a = ease((t - 14) / .6); txt(['Site profissional', 'por R$250'], 600, 110, a, (1 - a) * 50); txt(['sem mensalidade', 'prévia grátis antes de pagar'], 930, 58, ease((t - 14.6) / .6), 0, '#e4e2ff');
      const b = ease((t - 15.3) / .6), p = 1 + Math.sin(t * 6) * .035; x.save(); x.globalAlpha = b; x.translate(W / 2, 1260); x.scale(p, p); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-380, -75, 760, 150, 75); x.fill(); x.fillStyle = '#3628f9'; x.font = `800 50px ${F}`; x.textAlign = 'center'; x.fillText('Chama no WhatsApp', 0, 17); x.restore();
      txt(['link na bio · @nexo.digitallco'], 1440, 40, b, 0, '#fff');
    }
    x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, H - 12, W * (t / D), 12);
  }
  frame(0); const st = c.captureStream(0), tr = st.getVideoTracks()[0];
  const rec = new MediaRecorder(st, { mimeType: 'video/mp4;codecs=avc1.640028', videoBitsPerSecond: 6e6 }); const ch = []; rec.ondataavailable = (e) => e.data.size && ch.push(e.data);
  rec.start(500); const mc = new MessageChannel(), t0 = performance.now(); let last = -1;
  await new Promise((done) => { mc.port1.onmessage = () => { const t = (performance.now() - t0) / 1000; if (t >= D) return done(); const f = Math.floor(t * FPS); if (f !== last) { last = f; frame(t); tr.requestFrame(); } mc.port2.postMessage(0); }; mc.port2.postMessage(0); });
  rec.stop(); await new Promise((r) => (rec.onstop = r));
  const file = new File([new Blob(ch, { type: 'video/mp4' })], 'nexo-tiktok.mp4', { type: 'video/mp4' }); window.__vid = file;
  const inp = document.querySelector('input[type=file]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  window.__tk = `ok: ${Math.round(file.size / 1024)} KB`;
})();
