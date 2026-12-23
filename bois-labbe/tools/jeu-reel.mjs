// Le vrai jeu (sans ?test) : boucle, netteté adaptative, erreurs. node tools/jeu-reel.mjs <dist> [secondes]
import { lancer } from './jeu-commun.mjs';
const { ouvrir, nav } = await lancer(process.argv[2]), S = await ouvrir({ taille: '390x844', mobile: true, dpr: 3 }), { page, logs } = S; logs.length = 0; const T = Date.now(), manque = [];
page.on('response', (r) => { if (r.status() >= 400) manque.push(r.url()); }); page.on('request', (r) => { if (!r.url().startsWith('http://bl.test/')) manque.push('externe ' + r.url().slice(0, 80)); });
await page.goto('http://bl.test/index.html'); await page.waitForFunction(() => document.querySelector('#titre')?.classList.contains('pret'), null, { timeout: 60000 }); console.log('prêt en', ((Date.now() - T) / 1000).toFixed(1), 's');
const net = () => page.evaluate(() => [__bl.renderer.getPixelRatio().toFixed(2), __bl.renderer.domElement.width + 'x' + __bl.renderer.domElement.height, __bl.mods.joueur.etat, Object.entries(__bl.mods).filter(([, m]) => m.casse).map(([n]) => n)].join(' ')); console.log('netteté', await net());
await page.locator('#entrer').tap(); await page.waitForTimeout(+(process.argv[3] || 25) * 1000); console.log('netteté', await net()); await page.screenshot({ path: 'vues/reel.png', timeout: 60000 });
console.log('manquants ou externes :', manque.length ? manque.slice(0, 5) : 'aucun'); console.log('messages :', logs.filter((l) => /error|rror/i.test(l) && !/Driver/.test(l)).slice(0, 6)); await nav.close();
