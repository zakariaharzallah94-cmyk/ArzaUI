// Les pages filmées pour la pub. Dans le téléphone : 405 × 875 points. Calques plein cadre (892 × 1585) : l'écran du téléphone y occupe x 243,4 à 648,6 et y 422,3 à 1296,8
const tape=q=>async p=>{const r=await p.locator(q).first().boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)},P='portfolio-sites/';
module.exports={
 // états des pages : image 0 = avant le geste, 1 et + = après (le montage choisit les moments, un nouveau minutage ne demande donc pas de refilmer)
 boxe:{url:P+'boxe/index.html',css:'#cv,canvas,.barre{visibility:hidden!important}',actes:Object.fromEntries(['0','1','2'].map((x,i)=>[i,p=>p.evaluate(x=>{document.querySelector('.compte b').textContent=x},x)]))},
 bains:{url:P+'bains/index.html',css:'.barre{display:none!important}',prep:async p=>{await p.evaluate(()=>{document.querySelectorAll('.cou button')[0].click()});for(let i=0;i<150;i++)await p.clock.runFor(17);await p.evaluate(()=>{const r=document.querySelector('.cou').getBoundingClientRect();window.scrollTo({top:scrollY+r.top-655,behavior:'instant'})});for(let i=0;i<30;i++)await p.clock.runFor(17)},actes:{1:p=>p.evaluate(()=>{document.querySelectorAll('.cou button')[5].click()})}},
 parfum:{url:P+'parfum/index.html',css:'canvas,.barre{visibility:hidden!important}#nom h1{opacity:0!important}',prep:async p=>{await p.evaluate(()=>{document.querySelectorAll('.choix button')[3].click()});for(let i=0;i<60;i++)await p.clock.runFor(17);console.log('h1',await p.evaluate(()=>{const e=document.querySelector('#nom h1'),r=e.getBoundingClientRect(),c=getComputedStyle(e);return JSON.stringify([r.left,r.top,r.width,r.height,c.fontSize,c.lineHeight,c.textAlign,c.letterSpacing])}))}},
 elec:{url:P+'electricien/index.html',css:'.barre{display:none!important}',actes:{1:tape('.rail button:nth-child(2)')}},
 sac:{url:'pub-toucher/sac.html',plein:1,alpha:1},
 fumee:{url:'pub-toucher/fumee.html',plein:1,prep:async p=>{console.log('fumee',await p.evaluate(()=>pret()))}},
};
