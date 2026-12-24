// Éléments d'interface des vrais sites, un PNG transparent par élément + leur place (ui.json). Serveur local sur 8123.
const {chromium}=require('playwright'),fs=require('fs'),{execFileSync}=require('child_process');
const K=1080/390,O=__dirname+'/public/ui/',J={};
const G={
 restaurant:[['tete','#tete'],['h1','h1'],['nom','#nom'],['quoi','#quoi'],['prix','#prix'],['bt','#scene .bt:not(#tete .bt)'],['fl','#av,#ap']],
 hotel:[['tete','#tete'],['h1','h1'],['moment','#moment'],['traits','#traits'],['bouton','#bouton']],
 couvreur:[['tete','#tete'],['mot','#motl'],['h1','#intro h1'],['bt','#intro .bt'],['e1','.etape',0],['e3','.etape',2],['e4','.etape',3]],
 garage:[['tete','header'],['h1','h1'],['p','h1+p'],['nuancier','#nuancier'],['tout','#tout'],['chiffon','#chiffon']],
 menuisier:[['tete','#tete'],['dire','#dire'],['regle','#regle']]};
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}});
for(const s of process.argv.slice(2)){const p=await b.newPage({viewport:{width:390,height:693},deviceScaleFactor:K,hasTouch:true,isMobile:true});await p.goto(`http://127.0.0.1:8123/${s}/index.html`);await p.waitForTimeout(s==='hotel'?6500:s==='menuisier'?5000:2500);
 await p.addStyleTag({content:`html,body{background:none!important}*{visibility:hidden!important}.__v,.__v *{visibility:visible!important;opacity:1}.etape{opacity:1!important;transform:none!important}`});J[s]={};
 for(let d=0;d<(s==='restaurant'?4:1);d++){if(d){await p.evaluate(()=>document.querySelector('#ap').click());await p.waitForTimeout(1600)}
  for(const[n,q,i]of G[s]){const ok=await p.evaluate(([q,i])=>{document.querySelectorAll('.__v').forEach(e=>e.classList.remove('__v'));const l=[...document.querySelectorAll(q)].filter((_,k)=>i===undefined||i===k);l.forEach(e=>{e.classList.add('__v');if(e.closest('.mot'))e.closest('.mot').style.transform='none'});return l.length},[q,i]);if(!ok){console.log('absent',s,n);continue}
   await p.waitForTimeout(120);const f=`${s}-${n}${d||s==='restaurant'?d:''}`;await p.screenshot({path:O+f+'.png',omitBackground:true});
   const g=execFileSync('convert',[O+f+'.png','-trim','-format','%w %h %X %Y','info:']).toString().split(' ').map(Number);execFileSync('convert',[O+f+'.png','-crop',`${g[0]}x${g[1]}+${g[2]}+${g[3]}`,'+repage',O+f+'.png']);J[s][f.slice(s.length+1)]=[g[2],g[3],g[0],g[1]].map(v=>+(v/K).toFixed(3))}}
 fs.writeFileSync(O+s+'.json',JSON.stringify(J[s]));await p.close()}await b.close()})()
