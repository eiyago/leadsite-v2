(async()=>{const D=ms=>new Promise(r=>setTimeout(r,ms)),S=sessionStorage;const q=JSON.parse(S.nxq),o=JSON.parse(S.nxo||'{}'),cur=S.nxc;
const go=()=>{const p=q.shift();S.nxq=JSON.stringify(q);if(p){S.nxc=p[0];setTimeout(()=>{location.href=p[1]},200)}else S.nxc=''};
if(!cur){go();return 'inicio '+q.length}
if(/challenge|accounts\/login|suspended/.test(location.href))return 'PAROU '+location.pathname;
for(let i=0;i<24&&!document.querySelector('header img');i++)await D(500);await D(1500);
const tx=document.body.innerText;if(/Tente novamente mais tarde|Aguarde alguns minutos|Please wait a few/i.test(tx))return 'PAROU limite';
scrollBy(0,1500);await D(2000);scrollTo(0,0);await D(400);
const h=location.pathname.split('/').filter(Boolean)[0]||'';
const M=i=>{const c=(i.srcset||'').split(',').map(s=>s.trim().split(/\s+/)).filter(p=>p[0]).map(p=>({u:p[0],w:parseInt(p[1])||0})).sort((a,b)=>b.w-a.w);return c[0]?.u||i.currentSrc||i.src};
const lg=[...document.images].find(i=>/perfil de|profile picture/i.test(i.alt||'')&&(i.alt||'').toLowerCase().includes(h.toLowerCase())&&i.closest('header'))||document.querySelector('header img');
const V=new Set(),ps=[...document.querySelectorAll('a[href*="/p/"] img,a[href*="/reel/"] img')].filter(i=>{const u=M(i);return u&&!V.has(u)&&V.add(u)}).slice(0,15).map(i=>({u:M(i),alt:(i.alt||'').slice(0,420),w:i.naturalWidth,h:i.naturalHeight,reel:/\/reel\//.test(i.closest('a').href)}));
const hd=document.querySelector('header');const bio=(hd?.innerText||'').replace(/\n+/g,' | ').slice(0,700);
const dest=[...document.querySelectorAll('a[href*="/stories/highlights/"]')].map(a=>a.innerText.trim()).filter(Boolean).slice(0,12);
const lk=[...(hd?.querySelectorAll('a[href*="l.instagram.com"],a[rel*=nofollow]')||[])].map(a=>a.innerText.trim()).slice(0,3);
o[cur]={id:cur,h,logo:lg?M(lg):'',posts:ps,bio,dest,lk,ok:!!hd};S.nxo=JSON.stringify(o);go();
return h+' p'+ps.length+' L'+(lg?1:0)+' falta'+(q.length+1)})()
