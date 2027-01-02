// node tools/essai.cjs <site> <dossier> [largeurs] : captures pleine page, débordements, erreurs, textes coupés
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [,,site,out,larg='1440x900,1024x768,700x900,390x844']=process.argv,racine=path.join(__dirname,'..');
const T={html:'text/html',webp:'image/webp',js:'text/javascript',css:'text/css',json:'application/json',jpg:'image/jpeg',png:'image/png',mp4:'video/mp4'};
const srv=http.createServer((q,r)=>{const f=path.join(racine,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});r.end(b)})}).listen(0,async()=>{
 fs.mkdirSync(out,{recursive:true});const port=srv.address().port,b=await chromium.launch(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}}:{});let ko=0;
 for(const l of larg.split(',')){const [w,h]=l.split('x').map(Number),p=await b.newPage({viewport:{width:w,height:h},hasTouch:w<800});
  p.on('pageerror',e=>{ko++;console.log(l,'ERREUR',e.message)});p.on('response',r=>{if(r.status()>399){ko++;console.log(l,r.status(),r.url())}});p.on('console',m=>m.type()==='error'&&console.log(l,'console',m.text().slice(0,160)));
  await p.goto(`http://127.0.0.1:${port}/${site}/index.html`,{waitUntil:'load'});await p.waitForTimeout(1800);
  await p.screenshot({path:`${out}/${w}-haut.png`});
  const r=await p.evaluate(async()=>{document.querySelectorAll('img').forEach(i=>{i.loading='eager';i.decoding='sync'});await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
   const W=document.documentElement.clientWidth,x=[];for(const e of document.querySelectorAll('body *')){const c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='none')continue;const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!t||e.closest('[aria-hidden=true],script,style'))continue;const q=e.getBoundingClientRect();if(!q.width)continue;
    if(q.right>W+1||q.left<-1)x.push('hors écran: '+e.textContent.trim().slice(0,40));if(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&c.display!=='inline')x.push('coupé: '+e.textContent.trim().slice(0,40)+' '+e.scrollWidth+'>'+e.clientWidth);if(parseFloat(c.fontSize)<13)x.push('petit '+c.fontSize+': '+e.textContent.trim().slice(0,30))}
   for(const e of document.querySelectorAll('a,button,input:not([type=radio]):not([type=checkbox]),select')){const q=e.getBoundingClientRect();if(q.width&&q.height<43.5&&!e.closest('p'))x.push('cible '+Math.round(q.height)+'px: '+(e.textContent||e.id).trim().slice(0,30))}
   return{x:[...new Set(x)],W,s:document.documentElement.scrollWidth,H:document.documentElement.scrollHeight,f:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).filter((a,i,t)=>t.indexOf(a)===i)}});
  if(process.env.REVEL)await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0);await new Promise(r=>setTimeout(r,400))});
  await p.screenshot({path:`${out}/${w}-page.png`,fullPage:true});if(r.s>r.W)ko++;console.log(l,'hauteur',r.H,'largeur',r.s+'/'+r.W,'polices',r.f.join(', '),r.x.length?'\n  '+r.x.join('\n  '):'');await p.close()}
 await b.close();srv.close();console.log(ko?'À CORRIGER '+ko:'OK')});
