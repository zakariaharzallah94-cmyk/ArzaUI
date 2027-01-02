// node pose.cjs <forme> <sortie> <k1,k2…> : la pièce qu'on pose, ouvre et laisse refroidir, vraie boucle à pas fixe
const { chromium } = require('playwright'); const [, , forme, out, ks, taille = '390x780'] = process.argv, [w, h] = taille.split('x').map(Number), K = ks.split(',').map(Number);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => { const L = []; window.requestAnimationFrame = f => { L.push(f); return L.length; }; let t = 1000; window.avance = ms => { t += ms; performance.now = () => t; const M = L.splice(0); for (const f of M) f(t); }; });
  await p.goto(`http://127.0.0.1:8123/portfolio-sites/verre/index.html?test&q=.6`); await p.waitForFunction('window.__v'); await p.waitForTimeout(700);
  await p.evaluate(f => { avance(16); __v.P.air = f === 'coupe' ? 150 : f === 'gobelet' ? 40 : 235; __v.P.T = 1060; __v.oxyde(1); __v.forme(f); __v.P.m = 1; __v.P.cible = 1; __v.V.change(); for (let i = 0; i < 4; i++) avance(16); }, forme);
  await p.screenshot({ path: `${out}-0.png` }); await p.evaluate(() => { document.querySelector('#froid').click(); avance(16); });
  let i = 1; for (const k of K) { await p.evaluate(k => { __v.P.k = k - .012; for (let i = 0; i < 6; i++) avance(16.7); __v.V.gl.finish(); }, k); await p.screenshot({ path: `${out}-${i++}.png` }); } await b.close(); })();
