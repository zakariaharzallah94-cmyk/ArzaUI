// Sonde de test : charge le jeu (navigateur sans écran) puis exécute des étapes décrites dans un fichier JSON :
// [{ "name": "vue1", "js": "code exécuté dans la page", "settle": 1, "shot": true }, ...]
// node tools/probe.mjs <étapes.json> <dossier> [largeur] [hauteur] [qualité]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname;
const steps = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = process.argv[3] || '/tmp/phare-probe';
const W = +(process.argv[4] || 960), H = +(process.argv[5] || 540), Q = process.argv[6] || 'medium';
mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.route('http://phare.test/**', (r) => {
  const p = new URL(r.request().url()).pathname.replace(/^\//, '') || 'index.html';
  const f = join(root, p);
  if (!existsSync(f)) return r.fulfill({ status: 404, body: 'nf' });
  const body = readFileSync(f);
  const html = p.endsWith('.html') ? `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${body}</body></html>` : body;
  r.fulfill({ status: 200, body: html, headers: { 'content-type': types[extname(p)] || 'application/octet-stream' } });
});
await page.addInitScript((q) => { try { localStorage.setItem('phare.quality', JSON.stringify(q)); } catch {} }, Q);
const t0 = Date.now();
await page.goto('http://phare.test/index.html');
await page.waitForFunction(() => window.__phare && (window.__phare.ready || /échoué|Erreur/.test(document.getElementById('loadTxt').textContent)), null, { timeout: 300000 }).catch(() => {});
console.log('prêt en', ((Date.now() - t0) / 1000).toFixed(1), 's');
if (!(await page.evaluate(() => window.__phare && window.__phare.ready))) {
  console.log(logs.join('\n'));
  await page.screenshot({ path: join(out, 'echec.png') }); await browser.close(); process.exit(1);
}
await page.evaluate(() => { document.getElementById('title').hidden = true; window.__phare.hud.show?.(true); window.__phare.pause(true); });
for (const st of steps) {
  const s = Date.now();
  let res;
  try { res = await page.evaluate(`(async () => { const P = window.__phare; ${st.js || ''} })()`); }
  catch (e) { res = 'ERREUR ' + e.message; }
  if (st.settle !== 0) await page.evaluate((n) => { window.__phare.advance(n, 15); }, st.settle ?? 1);
  if (st.shot !== false) {
    await page.evaluate(() => { window.__phare.render(); window.__phare.render(); });
    await page.screenshot({ path: join(out, st.name + '.png') });
  }
  console.log(st.name, ((Date.now() - s) / 1000).toFixed(1), 's', res === undefined ? '' : JSON.stringify(res));
}
const errs = logs.filter((l) => /error|warn/i.test(l));
if (errs.length) console.log(errs.slice(0, 30).join('\n'));
await browser.close();
