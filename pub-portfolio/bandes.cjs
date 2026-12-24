// node bandes.cjs : sections des sites en bandes fixes de 1080x2160 (120 px de marge en haut et en bas) -> /home/user/pub3d/portfolio/bandes/
const{chromium}=require('playwright'),fs=require('fs'),D='/home/user/pub3d/portfolio/bandes/';fs.mkdirSync(D,{recursive:true});
const S={restaurant:[['matin',762],['carte',1480],['salle',3186]],couvreur:[['fuite',4560],['mat',5126]]};
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}});
await Promise.all(Object.entries(S).map(async([site,L])=>{const c=await b.newContext({viewport:{width:405,height:720},deviceScaleFactor:1080/405,isMobile:true,hasTouch:true}),p=await c.newPage();await p.goto(`http://127.0.0.1:8123/${site}/index.html`);
await p.evaluate(async()=>{await document.fonts.ready;document.documentElement.style.scrollBehavior='auto';for(let y=0;y<document.body.scrollHeight;y+=300){scrollTo(0,y);await new Promise(r=>setTimeout(r,80))}});
if(site==='restaurant'){await p.evaluate(()=>scrollTo(0,1480));await p.waitForTimeout(700);const h=await p.evaluate(()=>document.querySelector('#tete').offsetHeight);await p.screenshot({path:D+'tete.png',clip:{x:0,y:0,width:405,height:h}});console.log('tete',h);await p.addStyleTag({content:'#tete{visibility:hidden!important}'})}
for(const[n,y]of L){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(700);await p.screenshot({path:D+n+'.jpg',type:'jpeg',quality:95,fullPage:true,clip:{x:0,y:y-45,width:405,height:810}});console.log(n)}}));await b.close()})()
