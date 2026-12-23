// Navigateur de test partagé par jeu-vues.mjs et jeu-partie.mjs (même serveur fictif que vue.mjs, au plus 2 navigateurs sur la machine)
import { createRequire } from 'node:module';
import { readFileSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { join, extname } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
export async function lancer(dist) {
  let place = -1; const vivant = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
  while (place < 0) { for (const i of [0, 1]) { const f = `/tmp/bl-place-${i}`; try { writeFileSync(f, String(process.pid), { flag: 'wx' }); place = i; break; } catch { try { if (!vivant(+readFileSync(f, 'utf8'))) rmSync(f); } catch {} } } if (place < 0) await new Promise((r) => setTimeout(r, 700)); }
  process.on('exit', () => { try { rmSync(`/tmp/bl-place-${place}`); } catch {} });
  const root = join(new URL('..', import.meta.url).pathname, dist), nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
  const ouvrir = async ({ taille = '960x540', mobile = false, q = 'bas', plus = '', dpr = 1 } = {}) => {
    const [W, H] = taille.split('x').map(Number), cx = await nav.newContext({ viewport: { width: W, height: H }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: dpr }), page = await cx.newPage(), logs = [];
    page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`)); page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
    await page.route('http://bl.test/**', (r) => { const p = decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) || 'index.html', f = join(root, p); if (!existsSync(f)) return r.fulfill({ status: 404, body: 'nf' }); let b = readFileSync(f); if (p === 'index.html') b = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${b}</body></html>`; r.fulfill({ status: 200, body: b, headers: { 'content-type': types[extname(p)] || 'application/octet-stream' } }); });
    await page.addInitScript(() => { Element.prototype.requestPointerLock = () => Promise.reject(new Error('test')); }); // capture de souris inutilisable sans écran : on glisse
    await page.goto(`http://bl.test/index.html?test=1&ecran=titre&q=${q}${plus}`);
    const attendre = () => page.waitForFunction(() => window.__bl?.pret || window.__bl?.erreur, null, { timeout: 400000 });
    return { page, cx, logs, W, H, attendre, cdp: await cx.newCDPSession(page) };
  };
  return { nav, ouvrir };
}
// MUWWEIZ fictif, seulement si le vrai module n'est pas là
export const PNJ_TEST = `(() => { const B = window.__bl; B.mods.pnj ||= {}; if (!B.mods.pnj.position) { const p = new B.THREE.Vector3(B.pnjPlace.x, B.monde.hauteur(B.pnjPlace.x, B.pnjPlace.z), B.pnjPlace.z); B.mods.pnj.position = p; B.mods.pnj.simule = true;
  const m = new B.THREE.Group(), M = new B.THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: .8 }), N = new B.THREE.MeshStandardMaterial({ color: 0x20242f, roughness: .9 }); const t = new B.THREE.Mesh(new B.THREE.SphereGeometry(.115, 24, 18), M); t.scale.y = 1.25; t.position.y = 1.63; const c = new B.THREE.Mesh(new B.THREE.CapsuleGeometry(.2, .95, 6, 16), N); c.position.y = .78; m.add(t, c); m.position.copy(p); B.scene.add(m);
  B.mods.pnj.parler = () => B.emettre('parle', { nom: 'MUWWEIZ', texte: "Bienvenue au Bois-l'Abbé", duree: 2.4, son: null }); } })()`;
