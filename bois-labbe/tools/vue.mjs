// Images de contrôle : node tools/vue.mjs <dist-xxx> <dossier-sortie> <vues.json|"nom:x,z,h,lacet°,tangage°;…"> [mods=a,b] [taille=960x540] [q=moyen] [mobile=1]
// lacet 0 = nord, 90 = ouest, 180 = sud, 270 = est ; h = hauteur de l'œil au-dessus du sol. vues.json : [{nom, cam:[x,z,h,lacet,tangage], js, pas}]
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { join, extname } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , dist, out, vues, ...reste] = process.argv, o = Object.fromEntries(reste.map((r) => r.split('=')));
const root = join(new URL('..', import.meta.url).pathname, dist), [W, H] = (o.taille || '960x540').split('x').map(Number);
const V = vues.endsWith('.json') ? JSON.parse(readFileSync(vues, 'utf8')) : vues.split(';').map((v) => { const [nom, c] = v.split(':'); return { nom, cam: c?.split(',').map(Number) }; });
mkdirSync(out, { recursive: true });
// au plus 2 navigateurs à la fois sur la machine (4 cœurs, pas de carte graphique)
let place = -1;
const vivant = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
while (place < 0) { for (const i of [0, 1]) { const f = `/tmp/bl-place-${i}`; try { writeFileSync(f, String(process.pid), { flag: 'wx' }); place = i; break; } catch { try { if (!vivant(+readFileSync(f, 'utf8'))) rmSync(f); } catch {} } } if (place < 0) await new Promise((r) => setTimeout(r, 700)); }
process.on('exit', () => { try { rmSync(`/tmp/bl-place-${place}`); } catch {} });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cx = await nav.newContext({ viewport: { width: W, height: H }, hasTouch: !!o.mobile, isMobile: !!o.mobile, deviceScaleFactor: +(o.dpr || 1) }), page = await cx.newPage(), logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`)); page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
await page.route('http://bl.test/**', (r) => { const p = decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) || 'index.html', f = join(root, p); if (!existsSync(f)) return r.fulfill({ status: 404, body: 'nf' }); let b = readFileSync(f); if (p === 'index.html') b = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${b}</body></html>`; r.fulfill({ status: 200, body: b, headers: { 'content-type': types[extname(p)] || 'application/octet-stream' } }); });
const t0 = Date.now(); await page.goto(`http://bl.test/index.html?test=1&q=${o.q || 'moyen'}${o.mods ? '&mods=' + o.mods : ''}${o.plus ? '&' + o.plus.replaceAll(':', '=').replaceAll('+', '&') : ''}`);
await page.waitForFunction(() => window.__bl?.pret || window.__bl?.erreur, null, { timeout: 240000 }).catch(() => {});
console.log('chargé en', ((Date.now() - t0) / 1000).toFixed(1), 's');
for (const v of V) {
  const t1 = Date.now(); let r;
  try {
    r = await page.evaluate(async ({ cam, js, pas }) => { const B = window.__bl, c = B.camera; let res; if (js) res = await new Function('B', `return (async()=>{${js}})()`)(B); B.avancer(pas ?? 2);
      if (cam) for (let k = 0; k < 2; k++) { if (k) B.avancer(1, .4); const [x, z, h, l, g] = cam; c.position.set(x, B.monde.hauteur(x, z) + (h || 1.7), z); c.rotation.set((g || 0) * Math.PI / 180, (l || 0) * Math.PI / 180, 0, 'YXZ'); c.updateMatrixWorld(); }
      B.image(); if (cam) { B.image(); } const i = B.renderer.info; return { appels: i.render.calls, triangles: i.render.triangles, textures: i.memory.textures, geometries: i.memory.geometries, res }; }, v);
    await page.screenshot({ path: join(out, v.nom + '.png'), timeout: 120000 });
  } catch (e) { r = 'ERREUR ' + e.message; }
  console.log(v.nom, ((Date.now() - t1) / 1000).toFixed(1), 's', JSON.stringify(r));
}
const e = [...new Set(logs)]; console.log(e.filter((l) => /error|warn|module/i.test(l)).slice(0, 40).join('\n')); await nav.close(); process.exit(0);
