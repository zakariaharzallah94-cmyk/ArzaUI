// node filme.cjs <scène> <début> <fin> [pas] : filme un vrai site image par image (60 i/s, horloge et animations pilotées ; scène.sous = N : N vues par image là où scène.vite(f), fichiers numérotés f*N+i) -> /home/user/pub3d/portfolio/seq/<scène>/####.jpg (1080x1920)
const{chromium}=require('playwright'),fs=require('fs'),S=require(require('path').resolve(process.env.SCENES||__dirname+'/scenes.cjs'));
const[,,nom,d0,f0,pas='1']=process.argv,s=S[nom],D=(process.env.SEQ||'/home/user/pub3d/portfolio/seq/')+nom;fs.mkdirSync(D,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}});
const c=await b.newContext({viewport:{width:405,height:+(process.env.HAUT||720)},deviceScaleFactor:1080/405,isMobile:true,hasTouch:true}),p=await c.newPage();await p.addInitScript(()=>{let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647});p.on('pageerror',e=>console.log('ERR',e.message));
await p.clock.install({time:new Date('2026-06-12T10:00:00')});
for(const[re,fn]of s.change||[])await p.route(re,async r=>{const q=await r.fetch();await r.fulfill({response:q,body:fn(await q.text())})});
await p.goto('http://127.0.0.1:8123/'+s.url);await p.waitForLoadState('networkidle').catch(()=>{});await p.evaluate(()=>document.fonts.ready);
await p.clock.pauseAt(new Date('2026-06-12T10:01:00'));
const N=s.sous||1,tic=async()=>{await p.clock.runFor(N>1&&tic.fin?Math.round(++tic.m*1e3/60/N)-Math.round((tic.m-1)*1e3/60/N):tic.n++%3?17:16);await p.evaluate(()=>{const n=performance.now();for(const a of document.getAnimations()){if(!a._d){a._d=[n-(a.currentTime||0)];a.pause()}const e=a.effect.getComputedTiming().endTime,v=n-a._d[0];if(v>=e&&a._d[1]!==1){a._d[1]=1;a.finish()}else if(v<e)a.currentTime=v}})};tic.n=0;tic.m=0;
await s.prep?.(p,tic);const A=s.actes||{},de=+d0,fin=+f0;let n=0;const t0=Date.now();
tic.fin=1;
for(let f=0;f<fin;f++){if(A[f])await A[f](p);for(let i=0;i<N;i++){if(s.chaque)await s.chaque(p,f+i/N);await tic();if(i&&!s.vite(f))continue;const o=`${D}/${String(f*N+i).padStart(N>1?5:4,'0')}.jpg`;if(f<de||f%+pas||fs.existsSync(o))continue;await p.screenshot({path:o+'.tmp.jpg',type:'jpeg',quality:94,animations:'allow'});fs.renameSync(o+'.tmp.jpg',o);n++}}
console.log(nom,n,'images',((Date.now()-t0)/Math.max(1,n)).toFixed(0),'ms/image');await b.close()})().catch(e=>{console.log(e);process.exit(1)})
