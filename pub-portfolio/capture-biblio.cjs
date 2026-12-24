// Vraie page du menuisier, horloge commandée : la bibliothèque s'étire puis change de bois. node capture-biblio.cjs <dossier> [images...]
const {chromium}=require('playwright'),fs=require('fs');const O=process.argv[2];fs.mkdirSync(O,{recursive:true});const K=1080/390;
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}});const p=await b.newPage({viewport:{width:390,height:693},deviceScaleFactor:K,hasTouch:true,isMobile:true});p.on('pageerror',e=>console.log(e.message));
await p.clock.install({time:new Date('2026-12-24T10:00:00')});await p.goto('http://127.0.0.1:8123/menuisier/index.html');for(let i=0;i<14;i++){await p.clock.runFor(250);await p.waitForTimeout(120)}
await p.evaluate(()=>{regle(1.5,1.6);__M.pose()});await p.clock.runFor(300);
const N=+process.argv[3]||6,ec=x=>x<=0?0:x>=1?1:x*x*(3-2*x);const t0=Date.now();
for(let i=0;i<N;i++){const t=i/60;if(i===Math.round(1.55*60))await p.evaluate(()=>document.querySelector('[name=b][value=noyer]').click());
 if(t<1.5)await p.evaluate(([w,h])=>regle(w,h),[1.5+1.75*ec((t-.12)/.75),1.6+.85*ec((t-.72)/.7)]);
 await p.clock.runFor(i%3?17:16);await p.screenshot({path:`${O}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:95});if(i===4)console.log('s/image',(Date.now()-t0)/5000)}
await b.close()})()
