(async()=>{const D=ms=>new Promise(r=>setTimeout(r,ms)),S=sessionStorage;const q=JSON.parse(S.nxq),o=JSON.parse(S.nxo||'{}');const cur=S.nxc?JSON.parse(S.nxc):null;
const go=()=>{const p=q.shift();S.nxq=JSON.stringify(q);if(p){S.nxc=JSON.stringify(p);setTimeout(()=>{location.href=p[1]},200)}else S.nxc=''};
if(!cur){go();return 'inicio '+q.length}
if(/\/sorry\//.test(location.href))return 'PAROU verificacao';
const N=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const h1=()=>[...document.querySelectorAll('h1')].map(x=>x.innerText.trim()).filter(Boolean).find(t=>N(t).slice(0,8)===N(cur[2]).slice(0,8));
const rep=m=>{const k='t'+cur[0];S[k]=+(S[k]||0)+1;if(+S[k]<4)q.push(cur);else{o[cur[0]]={id:cur[0],falhou:m}}S.nxo=JSON.stringify(o);go();return 'repete '+m+' '+cur[2].slice(0,18)};
for(let i=0;i<30&&!(h1()&&document.querySelectorAll('[role=tab]').length>1);i++)await D(500);await D(900);
const titulo=h1();if(!titulo)return rep('nome');
const T=[...document.querySelectorAll('[role=tab]')];
const H=[...document.querySelectorAll('table tr')].map(t=>t.innerText.replace(/\s+/g,' ').trim()).filter(t=>/^(segunda|terça|quarta|quinta|sexta|sábado|domingo)/i.test(t)).map(t=>t.replace(/^(\S+)\s/,'$1: '));
T.find(t=>/Avalia/.test(t.innerText))?.click();await D(3200);if(!h1()&&N(document.title).slice(0,8)!==N(cur[2]).slice(0,8))return rep('mudou');
const p=document.querySelector('div[role=main] div[tabindex="-1"]')||document.querySelector('div[role=main]');for(let i=0;i<3;i++){p?.scrollBy(0,2500);await D(700)}
document.querySelectorAll('button.w8nwRe').forEach(b=>b.click());await D(500);
const V=new Set(),rv=[...document.querySelectorAll('div[data-review-id]')].map(e=>({a:e.querySelector('.d4r55')?.innerText?.trim(),r:+((e.querySelector('[role=img][aria-label*=estrela]')?.getAttribute('aria-label')||'').match(/\d/)?.[0]||0),t:(e.querySelector('.wiI7pd')?.innerText||'').replace(/\s+/g,' ').trim()})).filter(v=>v.a&&v.t.length>=35&&v.r>=4&&!V.has(v.a)&&V.add(v.a)).slice(0,6);
T.find(t=>/Visão/.test(t.innerText))?.click();await D(1800);
const hero=document.querySelector('button[jsaction*="heroHeaderImage"]')||document.querySelector('button[aria-label^="Foto de"]');let tabs=[],dono=false,f=[];
if(hero){hero.click();await D(3500);const gt=[...document.querySelectorAll('[role=tab]')];tabs=gt.map(t=>t.innerText.trim());const own=gt.find(t=>/propriet/i.test(t.innerText));
 const pega=()=>[...new Set([...document.querySelectorAll('a[data-photo-index] [style*="background-image"]')].map(e=>(e.style.backgroundImage.match(/url\("?([^")]+)/)||[])[1]).filter(u=>u&&/googleusercontent/.test(u)).map(u=>u.replace(/=[^=/]*$/,'')+'=w1200-h1200-k-no'))];
 if(own){own.click();await D(2500);f=pega();dono=f.length>=4}if(!dono){gt[0]?.click();await D(2000);f=[...new Set([...f,...pega()])]}}
o[cur[0]]={id:cur[0],titulo,fotos:f.slice(0,14),dono,tabs,avaliacoes:rv,horarios:H};S.nxo=JSON.stringify(o);go();
return titulo.slice(0,18)+' f'+f.length+(dono?'D':'')+' r'+rv.length+' h'+H.length+' falta'+(q.length+1)})()
