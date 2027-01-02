// Captures d'un site par étapes : node nuit.cjs <site> <dossier> <LxH> '<json : [[nom, "script", attente ms], …]>'
// chaque étape joue le script dans la page puis photographie l'écran ; affiche erreurs, débordements, petits textes
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [site, dir, vp, et = '[]'] = process.argv.slice(2), [w, h] = vp.split('x').map(Number), mob = Math.min(w, h) < 600; fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob }), err = [];
  p.on('console', m => m.type() === 'error' && err.push(m.text().slice(0, 200))); p.on('pageerror', e => err.push('JS ' + e.message)); p.on('requestfailed', r => err.push('REQ ' + r.url().slice(-60))); p.on('response', r => r.status() >= 400 && err.push(r.status() + ' ' + r.url().slice(-50)));
  await p.goto(`http://127.0.0.1:8123/${site}/index.html`, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  for (const [n, js, t = 900] of JSON.parse(et)) { if (js) { const r = await p.evaluate(js).catch(e => 'ERREUR ' + e.message); if (r !== undefined && r !== null && typeof r !== 'object') console.log(n, String(r).slice(0, 300)) } await p.waitForTimeout(t); await p.screenshot({ path: `${dir}/${n}.jpg`, type: 'jpeg', quality: 82 }) }
  console.log(site, vp, JSON.stringify(await p.evaluate(W => { const o = [], pt = new Set; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || s.visibility === 'hidden' || e.closest('svg,.libre')) continue; if (r.right > W + 1 || r.left < -1) o.push((e.id || e.className || e.tagName) + ' ' + Math.round(r.left) + '→' + Math.round(r.right)); if (e.children.length === 0 && e.textContent.trim() && parseFloat(s.fontSize) < 15) pt.add((e.className || e.tagName) + ' ' + s.fontSize) } return { large: document.documentElement.scrollWidth - W, haut: document.documentElement.scrollHeight, deborde: o.slice(0, 6), petits: [...pt].slice(0, 5) } }, w)), 'erreurs', JSON.stringify([...new Set(err)].slice(0, 6)));
  await b.close();
})();
