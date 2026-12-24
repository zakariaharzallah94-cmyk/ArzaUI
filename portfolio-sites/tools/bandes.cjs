// Images des bandes du portfolio, prises dans les vrais sites sans leur texte : node tools/bandes.cjs garage|couvreur <dossier>
const{chromium}=require('playwright'),[,,nom,D]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}}),p=await b.newPage({viewport:{width:900,height:1125},deviceScaleFactor:1.2,reducedMotion:'reduce'});
await p.route(/garage\/index\.html/,async r=>{const q=await r.fetch();await r.fulfill({response:q,body:(await q.text()).replace('let tourne=false,avant=0','window.__vise=(x,y)=>{dernier=performance.now()+1e6;vise(x,y);lx.x=x;lx.y=y};let tourne=false,avant=0')})});
await p.goto(`http://127.0.0.1:8123/${nom}/index.html`);await p.waitForTimeout(6000);
const cache=c=>p.addStyleTag({content:c+'{visibility:hidden!important}'});
if(nom==='garage'){await cache('header,#lum h1,#lum .bas,.creux,.note,#lum .jeu');await p.evaluate(()=>__vise(.2,.55));await p.waitForTimeout(3500);await p.screenshot({path:D+'/auto-a.png'});await p.evaluate(()=>document.querySelector('#lum').classList.add('gagne'));await p.waitForTimeout(6000);await p.screenshot({path:D+'/auto-b.png'})}
else{await cache('header,#toit h1,#toit .temps,#toit .bas,#toit a,#toit button,#toit p');for(const t of['pluie','neige']){await p.evaluate(t=>document.querySelector(`button[data-t=${t}]`).click(),t);await p.waitForTimeout(9000);await p.screenshot({path:`${D}/toit-${t}.png`})}}
await b.close()})()
