// Réglage automatique sur téléphone : premier lancement, menu, retour après plantage. node tools/jeu-telephone.mjs <dist> <dossier-images>
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFileSync, existsSync, mkdirSync } from 'node:fs'; import { join, extname } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = join(new URL('..', import.meta.url).pathname, process.argv[2] || 'dist'), out = process.argv[3] || 'vues/telephone'; mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' }; let ko = 0;
const ok = (v, t) => { console.log((v ? 'ok     ' : 'ÉCHEC  ') + t); if (!v) ko++; };
const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(root, p === '/' ? 'index.html' : p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise((f) => srv.listen(4181, '127.0.0.1', f)); const U = 'http://127.0.0.1:4181/';
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), err = [];
const cx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const ouvrir = async (avant) => { const p = await cx.newPage(); if (avant) await p.addInitScript(avant); p.on('pageerror', (e) => err.push(e.message)); await p.goto(U); await p.waitForFunction(() => window.__bl?.pret && document.querySelector('#titre')?.classList.contains('pret'), null, { timeout: 70000 }); await p.evaluate(() => __bl.renderer.setAnimationLoop(null)); return p; };
const etat = (p) => p.evaluate(() => ({ q: __bl.q.nom, auto: __bl.auto, m: __bl.mesure, L: { ...localStorage }, bouton: document.querySelector('#titre [aria-pressed=true]').dataset.q }));
let p = await ouvrir(), e = await etat(p); console.log(JSON.stringify(e));
ok(e.auto && e.bouton === 'auto', 'premier lancement : réglage automatique'); ok(e.m.note > 0, 'épreuve de la puce : ' + e.m.note.toFixed(1)); ok(e.q === (e.m.note >= 90 ? 'moyen' : 'bas'), 'qualité de départ : ' + e.q);
ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390 && [...document.querySelectorAll('#titre button')].every((b) => { const r = b.getBoundingClientRect(); return !r.width || (r.left >= 0 && r.right <= 390); })), 'boutons du titre dans l’écran'); await p.waitForTimeout(2500); await p.screenshot({ path: out + '/titre.png' });
await p.evaluate(() => { __bl.mods.joueur.changer('jeu'); __bl.mesure.ms = 17; document.querySelector('#titre').hidden = true; document.querySelector('#bPause').click(); }); await p.waitForTimeout(300); const l = await p.locator('#mesure').textContent(); ok(/images par seconde/.test(l), 'mesure affichée : ' + l); await p.screenshot({ path: out + '/pause.png' });
await p.evaluate(() => { localStorage['bl.auto'] = 'moyen'; localStorage['bl.essai'] = 1; }); await p.close();
p = await ouvrir(); e = await etat(p); ok(e.q === 'bas' && e.L['bl.retombe'] && !e.L['bl.essai'], 'après un plantage en « Équilibré », retour en « Fluide »'); await p.close();
p = await ouvrir(() => { localStorage['bl.qualite'] = 'haut'; }); e = await etat(p); ok(e.q === 'haut' && !e.auto && e.bouton === 'haut', 'le choix du joueur passe avant'); await p.close();
ok(!err.length, 'aucune erreur ' + err.slice(0, 3).join(' | ')); await nav.close(); srv.close(); console.log(ko ? ko + ' ÉCHEC(S)' : 'TÉLÉPHONE RÉUSSI'); process.exit(ko ? 1 : 0);
