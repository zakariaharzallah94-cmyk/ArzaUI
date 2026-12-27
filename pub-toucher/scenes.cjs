// Les pages filmées pour la pub. Dans le téléphone : 405 × 875 points. Calques plein cadre (892 × 1585) : l'écran du téléphone y occupe x 243,4 à 648,6 et y 422,3 à 1296,8
const tape=q=>async p=>{const r=await p.locator(q).first().boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)},P='portfolio-sites/';
module.exports={
 boxe:{url:P+'boxe/index.html',css:'#cv,canvas,.barre{visibility:hidden!important}'},
 bains:{url:P+'bains/index.html',css:'.barre{display:none!important}'},
 parfum:{url:P+'parfum/index.html',css:'canvas,.barre{visibility:hidden!important}'},
 elec:{url:P+'electricien/index.html',css:'.barre{display:none!important}'},
 sac:{url:'pub-toucher/sac.html',plein:1,alpha:1},
 fumee:{url:'pub-toucher/fumee.html',plein:1},
};
