// Captures d'écran automatiques du jeu (navigateur sans écran, WebGL logiciel).
// node tools/shots.mjs <dossier> [vues séparées par des virgules] [largeur] [hauteur]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname;
const out = process.argv[2] || '/tmp/phare-shots';
const only = (process.argv[3] || '').split(',').filter(Boolean);
const W = +(process.argv[4] || 960), H = +(process.argv[5] || 540);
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
await page.addInitScript(() => { try { localStorage.setItem('phare.quality', JSON.stringify('medium')); } catch {} });
const t0 = Date.now();
await page.goto('http://phare.test/index.html');
await page.waitForFunction(() => window.__phare && (window.__phare.ready || /échoué|Erreur/.test(document.getElementById('loadTxt').textContent)), null, { timeout: 300000 }).catch(() => {});
console.log('prêt en', ((Date.now() - t0) / 1000).toFixed(1), 's', await page.evaluate(() => document.getElementById('loadTxt').textContent));
console.log(logs.slice(0, 30).join('\n'));
if (!(await page.evaluate(() => window.__phare && window.__phare.ready))) { await page.screenshot({ path: join(out, 'echec.png') }); await browser.close(); process.exit(1); }
const shot = async (name, fn, settle = 1) => {
  if (only.length && !only.includes(name)) return;
  const s = Date.now();
  await page.evaluate(fn);
  await page.evaluate((st) => { window.__phare.pause(true); window.__phare.advance(st, 15); window.__phare.render(); window.__phare.render(); }, settle);
  await page.screenshot({ path: join(out, name + '.png') });
  console.log(name, ((Date.now() - s) / 1000).toFixed(1), 's');
};
await shot('titre', () => {}, 2);
await shot('depart', () => { document.getElementById('title').hidden = true; window.__phare.hud.show(true); window.__phare.setLampLit(false); window.__phare.world.beams.level = 0; window.__phare.setView(10.8, null, -2.4, -1.1, 0.04); });
await shot('cabane', () => window.__phare.setView(20.2, null, 4.0, -1.45, -0.2));
await shot('crique', () => window.__phare.setView(3, null, 30, 2.75, -0.12));
await shot('abri', () => window.__phare.setView(-2.5, null, 41.5, 1.2, -0.12));
await shot('main', () => window.__phare.setView(9, null, 1, -2.4, -0.35));
await shot('falaise', () => window.__phare.setView(-58, null, -6, 1.5, -0.05));
await shot('lanterne', () => { const L = window.__phare.world.st.lantern; const p = window.__phare.world.player; p.mode = 'lantern'; p.teleport(L.x + Math.cos(-1.2) * 1.45, L.worldFloor, L.z + Math.sin(-1.2) * 1.45, 2.0, -0.1); window.__phare.state = 'play'; });
await shot('phare-nuit', () => { const p = window.__phare.world.player; p.mode = 'walk'; window.__phare.setView(14, null, 2, 0.95, 0.32); window.__phare.setLampLit(true); window.__phare.world.beams.level = 1; window.__phare.world.beams.speed = 0.63; }, 2);
console.log(logs.slice(0, 40).join('\n'));
await browser.close();
