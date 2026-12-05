// Coleta no perfil do Instagram (rodar com javascript_tool em https://www.instagram.com/<insta>/ — só lê o que a página mostra)
// Devolve { handle, logo, fotos, fotoTags, slogans, bio } do próprio perfil.
// fotoTags: o tipo de cada foto, lido do texto alternativo do Instagram, para cada seção receber a imagem certa:
//   ambiente (interior/espaço) · fachada (por fora) · trabalho (resultado: cabelo, unha, tatuagem, prato, carro...)
//   pessoa (gente/profissional) · produto · texto (arte com texto/flyer — nunca vai para a capa)
(async () => {
  const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
  await dorme(3000);
  window.scrollBy(0, 2200); await dorme(1800); window.scrollTo(0, 0); await dorme(500);
  const handle = location.pathname.split('/').filter(Boolean)[0];
  const maior = (img) => {
    const c = (img.srcset || '').split(',').map((s) => s.trim().split(/\s+/)).filter((p) => p[0]).map((p) => ({ u: p[0], w: parseInt(p[1]) || 0 }));
    return (c.sort((a, b) => b.w - a.w)[0]?.u) || img.currentSrc || img.src;
  };
  const logoImg = [...document.images].find((i) => new RegExp('perfil de ' + handle + '$', 'i').test(i.alt || ''));
  const RUIM = /meme|humor|😂|🤣|sorteio|promo[cç][aã]o|feriado|aviso|comunicado|vaga|contrata|black ?friday|desconto|%\s*off/i;
  const tipo = (alt) => {
    const a = (alt || '').toLowerCase();
    if (/texto que diz|text that says|poster|cartaz/.test(a)) return 'texto';
    if (/ao ar livre|fachada|rua|pr[eé]dio|cal[cç]ada|outdoors|building/.test(a)) return 'fachada';
    if (/interior|sala|ambiente|cadeira|espelho|balc[aã]o|recep[cç][aã]o|mesa|indoor|room/.test(a)) return 'ambiente';
    if (/cabelo|unha|tatuagem|tattoo|piercing|comida|prato|hamb[uú]rguer|pizza|bolo|doce|carro|ve[ií]culo|sobrancelha|c[ií]lios|maquiagem|hair|food|car/.test(a)) return 'trabalho';
    if (/garrafa|frasco|produto|embalagem|bottle|product/.test(a)) return 'produto';
    if (/pessoa|pessoas|sorrindo|selfie|homem|mulher|crian[cç]a|person|people|smiling/.test(a)) return 'pessoa';
    return 'trabalho';
  };
  const posts = [...document.querySelectorAll('a[href*="/p/"] img, a[href*="/reel/"] img')]
    .filter((i) => (i.closest('a')?.getAttribute('href') || '').startsWith('/' + handle + '/') || !/^\/[^/]+\/(p|reel)\//.test(i.closest('a')?.getAttribute('href') || ''))
    .filter((i) => !RUIM.test(i.alt || '') && (i.naturalWidth || 0) >= 300);
  const vistos = new Set(), fotos = [], fotoTags = [];
  for (const i of posts) { const u = maior(i); if (vistos.has(u)) continue; vistos.add(u); const t = tipo(i.alt); if (t === 'texto' && fotoTags.filter((x) => x === 'texto').length >= 1) continue; fotos.push(u); fotoTags.push(t); if (fotos.length >= 10) break; }
  const slogans = [...new Set(posts.map((i) => ((i.alt || '').match(/[“"]([^”"]{12,70})[”"]/) || [])[1]).filter(Boolean))];
  const header = document.querySelector('header section') || document.querySelector('header');
  const bio = (header?.innerText || '').split('\n').filter((t) => t.length > 18 && !/seguidores|seguindo|posts|Seguir|Enviar mensagem/i.test(t)).slice(0, 4).join(' ');
  return { handle, logo: logoImg ? maior(logoImg) : '', fotos, fotoTags, slogans, bio };
})();
