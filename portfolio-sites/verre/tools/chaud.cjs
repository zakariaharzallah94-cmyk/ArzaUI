// node chaud.cjs <sortie> <LxH> <dpr> <q> <images> : la vraie boucle de la page, verre chaud en mouvement (rien n'est additionné)
const { chromium } = require('playwright'); const [, , out, taille, dpr, q, n, forme = 'vase'] = process.argv, [w, h] = taille.split('x').map(Number);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +dpr }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => { const L = []; window.requestAnimationFrame = f => { L.push(f); return L.length; }; let t = 1000; window.avance = ms => { t += ms; performance.now = () => t; const M = L.splice(0); for (const f of M) f(t); }; });
  await p.goto(`http://127.0.0.1:8123/portfolio-sites/verre/index.html?test&q=${q}`); await p.waitForFunction('window.__v'); await p.waitForTimeout(700);
  await p.evaluate(f => { avance(16); __v.P.air = f === 'coupe' ? 150 : 235; __v.P.T = 1080; __v.oxyde(1); __v.forme(f); __v.P.m = 1; __v.P.cible = 1; __v.V.change(); }, forme);
  const t0 = Date.now(); for (let i = 0; i < +n; i++) { await p.evaluate(() => { avance(16.7); __v.V.gl.finish(); }); if (Date.now() - t0 > 42000) { console.log('arrêt à', i); break; } }
  console.log(((Date.now() - t0) / n).toFixed(0), 'ms/image'); await p.screenshot({ path: out }); await b.close(); })();
