/* Lê no direct só as conversas cuja última mensagem é do cliente. Rodar em instagram.com/direct/inbox/ (javascript do navegador).
   Devolve [{insta, nome, msgs}] para POST localhost:3210/direct, que acha o número e coloca o cliente na fila do TXT.
   Não envia nada. Opcional: window.nxNomes = ['Nome da conversa'] lê também essas conversas. */
(async () => {
  const D = (ms) => new Promise((r) => setTimeout(r, ms));
  if (/challenge|accounts\/login|suspended/.test(location.href)) return 'PAROU ' + location.pathname;
  const linhas = () => [...document.querySelectorAll('div[role=button]')].map((e) => ({ e, t: (e.innerText || '').split('\n').map((x) => x.trim()).filter((x) => x && !/^(Online|Ativo)/i.test(x)) }))
    .filter((x) => x.t.length >= 3 && x.t.length < 9 && x.t.includes('·') && x.e.querySelector('img'));
  for (let i = 0; i < 20 && !linhas().length; i++) await D(500);
  if (!linhas().length) return 'PAROU lista de conversas não abriu';
  const extra = window.nxNomes || [];
  const nossa = (t) => /^(Você|You):|^Você (enviou|curtiu|reagiu)|não pode receber|^Enviad[oa]|^Vist[oa]/i.test(t);
  const rolo = () => { let e = linhas()[0]?.e; while (e && !(e.scrollHeight > e.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e; };
  const out = [], vistos = new Set(); let parado = 0;
  while (out.length < 12 && parado < 3) {
    const alvo = linhas().find(({ t }) => !vistos.has(t[0]) && (extra.includes(t[0]) || !nossa(t[1])));
    if (!alvo) { const r = rolo(), y = r?.scrollTop; linhas().forEach(({ t }) => vistos.add(t[0])); r?.scrollBy(0, 600); await D(900); parado = !r || r.scrollTop === y ? parado + 1 : 0; continue; }
    const nome = alvo.t[0], antes = location.pathname; vistos.add(nome);
    alvo.e.click();
    for (let i = 0; i < 16 && location.pathname === antes; i++) await D(300);
    await D(2500);
    if (!location.pathname.startsWith('/direct/t/') || location.pathname === antes) { out.push({ nome, erro: 'não abriu' }); continue; }
    const esq = (linhas()[0]?.e || alvo.e).getBoundingClientRect().right;
    const insta = ([...document.querySelectorAll('a[href]')].filter((a) => a.getBoundingClientRect().left > esq - 5).map((a) => (a.getAttribute('href').match(/^\/([\w.]+)\/?$/) || [])[1]).find((h) => h && !/^(direct|explore|reels|nexo\.digitall(?:co|br))$/.test(h))) || '';
    const b = [...document.querySelectorAll('div[dir=auto]')].filter((e) => e.innerText && !e.querySelector('div[dir=auto]')).map((e) => ({ r: e.getBoundingClientRect(), t: e.innerText.trim() })).filter((x) => x.r.left > esq && x.r.width);
    const dir = innerWidth - 80; // as nossas mensagens encostam na direita
    out.push({ insta, nome, msgs: b.filter((x) => x.r.right < dir).map((x) => x.t.slice(0, 500)).slice(-8) });
  }
  return (window.nxDirect = JSON.stringify(out)); // se o navegador cortar a espera, leia window.nxDirect
})()
