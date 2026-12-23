// Partie automatique : node tools/jeu-partie.mjs <dist-xxx> [dossier=vues/partie] [q=bas] [parties=pc,paysage,portrait]
// De vrais événements (clavier, souris glissée, doigts) pilotent le jeu ; seul le temps est avancé à la main (?test=1). Code de sortie 1 si une étape échoue.
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lancer, PNJ_TEST } from './jeu-commun.mjs';
const [, , dist, dos = 'vues/partie', ...r] = process.argv, o = Object.fromEntries(r.map((x) => x.split('=')));
mkdirSync(dos, { recursive: true }); const bats = JSON.parse(readFileSync(new URL('../public/assets/data/batiments.json', import.meta.url), 'utf8'));
const dans = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };
let echecs = 0; const verifie = (ok, quoi) => { console.log(ok ? '  ok   ' : '  ÉCHEC', quoi); if (!ok) echecs++; };
const { nav, ouvrir } = await lancer(dist);

// chemin A* sur les collisions du jeu (pas de 1 m, le joueur fait 0,33 m de rayon)
const CHEMIN = `(but) => { const B = __bl, J = B.mods.joueur, M = B.monde, p0 = J.position, X = Math.round(p0.x), Z = Math.round(p0.z), K = (x, z) => (x + 700) * 1500 + z + 700, bx = Math.round(but[0]), bz = Math.round(but[1]);
  const libre = (x, z, y) => { const q = { x, z }; M.collisions.resoudre(q, .55, y); return Math.hypot(q.x - x, q.z - z) < .02; };
  const F = [[0, X, Z, p0.y]], G = new Map([[K(X, Z), 0]]), D = new Map(); let n = 0, fin = null;
  const pousse = (e) => { let i = F.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (F[p][0] <= F[i][0]) break; [F[p], F[i]] = [F[i], F[p]]; i = p; } }, tire = () => { const r = F[0], e = F.pop(); if (F.length) { F[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= F.length) break; if (c + 1 < F.length && F[c + 1][0] < F[c][0]) c++; if (F[c][0] >= F[i][0]) break; [F[c], F[i]] = [F[i], F[c]]; i = c; } } return r; };
  while (F.length && n++ < 90000) { const [, x, z, y] = tire(); if (Math.hypot(x - bx, z - bz) < 1.5) { fin = [x, z]; break; }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const x2 = x + a, z2 = z + b, h = J.sol(x2, z2, y); if (Math.abs(h - y) > .9 || !libre(x2, z2, h) || !libre(x + a / 2, z + b / 2, h)) continue; const g = G.get(K(x, z)) + Math.hypot(a, b) + Math.abs(h - y), k = K(x2, z2); if (g < (G.get(k) ?? 1e9) - 1e-6) { G.set(k, g); D.set(k, [x, z]); pousse([g + Math.hypot(x2 - bx, z2 - bz), x2, z2, h]); } } }
  if (!fin) return null; const L = [fin]; let c = fin; while (D.has(K(...c))) { c = D.get(K(...c)); L.push(c); } L.reverse();
  // points de passage : lignes droites dégagées
  const droit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .5); let y = J.sol(a[0], a[1], 1e9); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, h = J.sol(x, z, y); if (Math.abs(h - y) > .5 && i) return false; y = h; if (!libre(x, z, y)) return false; } return true; };
  const R = [L[0]]; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 40); while (j > i + 1 && !droit(L[i], L[j])) j--; R.push(L[j]); i = j; } return R; }`;

async function partie(nom, opt, lieuFinal) {
  console.log('== ' + nom, opt.taille); const S = await ouvrir({ ...opt, q: o.q || 'bas' }), { page, W, H, cdp } = S, photo = async (n) => { await page.evaluate(() => __bl.image()); await page.screenshot({ path: join(dos, `${nom}-${n}.png`), timeout: 180000 }); };
  await S.attendre(); await page.addStyleTag({ content: '*,*::before,*::after{transition-duration:.01s!important;transition-delay:0s!important;animation-duration:.01s!important;animation-iteration-count:1!important}' }); await page.evaluate(PNJ_TEST); await page.evaluate(() => { window.__parle = []; __bl.ecouter('parle', (d) => __parle.push({ nom: d.nom, texte: d.texte })); window.__noms = []; });
  await page.waitForTimeout(200); await page.evaluate(() => __bl.avancer(5, .05));
  const sim = await page.evaluate(() => !!__bl.mods.pnj.simule); if (sim) console.log('  (MUWWEIZ simulé : module pnj absent)');
  // --- doigts
  let doigts = {}; const envoie = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: Object.entries(doigts).map(([id, p]) => ({ id: +id, x: p[0], y: p[1] })) });
  const pose = async (id, x, y) => { doigts[id] = [x, y]; await envoie('touchStart'); }, glisse = async (id, x, y) => { doigts[id] = [x, y]; await envoie('touchMove'); }, leve = async (id) => { delete doigts[id]; await envoie(Object.keys(doigts).length ? 'touchMove' : 'touchEnd'); };
  const presse = async (sel) => { const b = await page.locator(sel).boundingBox(); if (!b) return false; if (opt.mobile) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); return b; };
  await page.waitForFunction(() => document.querySelector('#titre')?.classList.contains('pret'), null, { timeout: 60000 }); await page.waitForTimeout(200);
  await photo('0-titre'); const b0 = await presse('#entrer'); await page.waitForTimeout(300);
  const etat = () => page.evaluate(() => ({ e: __bl.mods.joueur.etat, x: __bl.mods.joueur.position.x, y: __bl.mods.joueur.position.y, z: __bl.mods.joueur.position.z, l: __bl.mods.joueur.lacet, v: __bl.mods.joueur.allure, pres: __bl.mods.interface.pres }));
  let e = await etat(); verifie(e.e === 'jeu', `« Entrer » lance le jeu (${e.e}), bouton ${Math.round(b0.width)}×${Math.round(b0.height)}`);
  const petits = await page.evaluate(() => [...document.querySelectorAll('#hud button, .actions button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.width < 47.5 || r.height < 47.5); }).map((b) => b.id || b.textContent)); verifie(!petits.length, 'boutons d’au moins 48 px ' + petits.join(', '));
  // --- regard : souris glissée (ou capturée), ou doigt droit ; on tourne vraiment par petits gestes
  let mx = W * .7, my = H * .5; const touche = !!opt.mobile;
  if (!touche) { await page.mouse.move(mx, my); await page.mouse.down(); }
  const tourner = async (dl, dt = 0) => { // dl > 0 = vers la gauche
    const k = await page.evaluate((t) => { const E = __bl.mods.joueur.entrees; return t ? .0050 * E.sens * __bl.camera.fov / 68 : .0021 * E.sens * (E.captive ? 1 : 1.7); }, touche); let px = -dl / k;
    while (Math.abs(px) > .5) { const s = Math.max(-W * .22, Math.min(W * .22, px)); px -= s;
      if (touche) { const x0 = s > 0 ? W * .62 : W * .9; await pose(2, x0, H * .45); await glisse(2, x0 + s, H * .45); await leve(2); await page.evaluate(() => __bl.avancer(6, .02)); }
      else { if (mx + s < 20 || mx + s > W - 20) { await page.mouse.up(); mx = s > 0 ? 40 : W - 40; await page.mouse.move(mx, my); await page.mouse.down(); await page.evaluate(() => { const E = __bl.mods.joueur.entrees; E.dx = E.dy = 0; }); } mx += s; await page.mouse.move(mx, my); } } };
  const traverse = [], trace = [];
  const avance = async (on, course) => { if (touche) { if (on) { await pose(1, W * .2, H * .72); await glisse(1, W * .2, H * .72 - 58); if (course) { const b = await page.locator('#bCourir').boundingBox(); await pose(3, b.x + b.width / 2, b.y + b.height / 2); await leve(3); } } else await leve(1); } else { await page.keyboard[on ? 'down' : 'up']('KeyW'); if (course || !on) await page.keyboard[course && on ? 'down' : 'up']('ShiftLeft'); } };
  const aller = async (but, { course = false, arret = 1.2, max = 260 } = {}) => {
    const C = await page.evaluate(`(${CHEMIN})(${JSON.stringify(but)})`); if (!C) { console.log('  pas de chemin vers', but); return false; } C.push(but); let i = 1, n = 0, bloque = 0, marche = false, vmax = 0; e = await etat();
    while (i < C.length && n++ < max) {
      const fin = i === C.length - 1, [cx, cz] = C[i], dx = cx - e.x, dz = cz - e.z, d = Math.hypot(dx, dz); if (d < (fin ? arret : 1.1)) { i++; continue; }
      let dl = (Math.atan2(-dx, -dz) - e.l) % (2 * Math.PI); if (dl > Math.PI) dl -= 2 * Math.PI; if (dl < -Math.PI) dl += 2 * Math.PI;
      if (Math.abs(dl) > .5 && marche) { await avance(false); marche = false; } if (Math.abs(dl) > .025) await tourner(dl);
      if (!marche) { await avance(true, course); marche = true; }
      const pas = await page.evaluate(([d, c]) => { const J = __bl.mods.joueur, T = [], v = c ? 5.5 : 2.6, n = Math.max(3, Math.min(24, Math.round(d / v / .04))); for (let i = 0; i < n; i++) { __bl.avancer(1, .04); T.push([+J.position.x.toFixed(2), +J.position.z.toFixed(2), +J.position.y.toFixed(2), +J.allure.toFixed(2)]); } return T; }, [Math.min(d * .8, 6), course]);
      for (const p of pas) { trace.push(p); vmax = Math.max(vmax, p[3]); for (const b of bats) if (b !== bats[1857] /* auvent du centre commercial : on marche dessous */ && Math.abs(b.r[0][0] - p[0]) < 130 && Math.abs(b.r[0][1] - p[1]) < 130 && dans(b.r, p[0], p[1]) && !(b.t || []).some((t) => dans(t, p[0], p[1]))) traverse.push([p, bats.indexOf(b)]); }
      const a = e; e = await etat(); bloque = Math.hypot(e.x - a.x, e.z - a.z) < .15 ? bloque + 1 : 0; if (bloque > 6) { console.log('  bloqué en', e.x.toFixed(1), e.z.toFixed(1), 'vers', C[i]); break; }
    }
    if (marche) await avance(false); await page.evaluate(() => __bl.avancer(12, .04)); e = await etat(); return { d: Math.hypot(e.x - but[0], e.z - but[1]), vmax };
  };
  const face = async (x, z) => { for (let k = 0; k < 3; k++) { e = await etat(); let dl = (Math.atan2(-(x - e.x), -(z - e.z)) - e.l) % (2 * Math.PI); if (dl > Math.PI) dl -= 2 * Math.PI; if (dl < -Math.PI) dl += 2 * Math.PI; if (Math.abs(dl) < .03) break; await tourner(dl); await page.evaluate(() => __bl.avancer(4, .03)); } e = await etat(); };

  // --- 1. jusqu'à MUWWEIZ
  const pnj = await page.evaluate(() => { const p = __bl.mods.pnj.position; return [p.x, p.z]; }); const l = Math.hypot(e.x - pnj[0], e.z - pnj[1]), pres = [pnj[0] + (e.x - pnj[0]) / l * 2.2, pnj[1] + (e.z - pnj[1]) / l * 2.2];
  await photo('1-depart'); const r1 = await aller(pres, { arret: .5 }); await face(...pnj); await page.evaluate(() => __bl.avancer(4, .04)); e = await etat();
  verifie(r1 && Math.hypot(e.x - pnj[0], e.z - pnj[1]) < 3.2, `à ${Math.hypot(e.x - pnj[0], e.z - pnj[1]).toFixed(2)} m de MUWWEIZ, marche ${r1?.vmax} m/s`); verifie(e.pres, 'bouton « Parler » proposé'); await page.waitForTimeout(200); await photo('2-parler');
  if (touche) await presse('#parler'); else await page.keyboard.press('KeyE'); await page.evaluate(() => __bl.avancer(70, .04)); e = await etat();
  const dit = await page.evaluate(() => ({ p: __parle, nom: document.querySelector('#dialogue strong').textContent, t: document.querySelector('#dialogue p').textContent, vues: document.querySelectorAll('#dialogue p .la').length, vu: document.querySelector('#dialogue').classList.contains('vu') }));
  verifie(dit.p.length === 1, 'événement « parle » reçu'); verifie(dit.nom === 'MUWWEIZ' && /^Bienvenue au Bois-l['’]Abbé\.?$/.test(dit.t), `« ${dit.nom} : ${dit.t} »`); verifie(e.e === 'dialogue' && dit.vu && dit.vues === dit.t.length, 'phrase entièrement écrite'); await page.waitForTimeout(200); await photo('3-dialogue');
  await page.evaluate(() => __bl.avancer(100, .05)); e = await etat(); verifie(e.e === 'jeu', 'le dialogue se ferme seul'); await page.waitForTimeout(200);
  if (touche) await presse('#parler'); else await page.keyboard.press('KeyE'); await page.evaluate(() => __bl.avancer(30, .04)); verifie((await page.evaluate(() => __parle.length)) === 2, 'on peut lui reparler');
  if (touche) await page.touchscreen.tap(W / 2, H * .3); else await page.keyboard.press('KeyE'); await page.evaluate(() => __bl.avancer(4, .04)); if (touche) await page.touchscreen.tap(W / 2, H * .3); else await page.keyboard.press('KeyE'); await page.evaluate(() => __bl.avancer(20, .04)); e = await etat(); verifie(e.e === 'jeu', 'on peut passer le dialogue');
  // --- 2. en courant
  await page.evaluate(() => { const L = document.querySelector('#lieu b'), R = document.querySelector('#rue'); new MutationObserver(() => __noms.push(L.textContent)).observe(L, { childList: true, characterData: true, subtree: true }); new MutationObserver(() => __noms.push(R.textContent)).observe(R, { childList: true, characterData: true, subtree: true }); });
  await aller([31, 64]); // contourne MUWWEIZ et sa lanterne (l'espace entre les deux ne passe pas)
  const r2 = await aller(lieuFinal, { course: true, max: 420, arret: 2 }); verifie(r2 && r2.d < 5, `arrivé à ${r2 ? r2.d.toFixed(1) : '?'} m du but, course ${r2?.vmax} m/s`); verifie(r2 && r2.vmax > 4.6, 'la course accélère vraiment'); verifie(!traverse.length, `aucun mur traversé (${trace.length} positions)` + (traverse.length ? ' : ' + JSON.stringify(traverse.slice(0, 4)) : ''));
  console.log('  noms affichés :', (await page.evaluate(() => [...new Set(__noms)])).join(', ')); await page.waitForTimeout(200); await photo('4-arrivee');
  // --- 3. saut, pause
  const y0 = e.y; if (touche) await presse('#bSaut'); else await page.keyboard.press('Space'); await page.evaluate(() => __bl.avancer(6, .04)); const haut = (await etat()).y - y0; verifie(haut > .25, `saut ${haut.toFixed(2)} m`); await page.evaluate(() => __bl.avancer(40, .04));
  if (!touche) await page.mouse.up(); if (touche) await presse('#bPause'); else await page.keyboard.press('KeyP'); await page.waitForTimeout(200); e = await etat(); verifie(e.e === 'pause', 'pause'); await photo('5-pause'); await presse('#reprendre'); await page.waitForTimeout(300); e = await etat(); verifie(e.e === 'jeu', 'reprise');
  const son = await page.evaluate(() => { const s = __bl.mods.son; return s?.contexte ? { etat: s.contexte.state, pret: s.pret, compte: s.compte, pas: s.dernierPas } : null; }); console.log('  son :', JSON.stringify(son)); verifie(son?.pret && Object.keys(son.compte).length > 0, 'sons lancés');
  const def = await page.evaluate(() => [scrollX, scrollY, document.documentElement.scrollWidth - innerWidth, visualViewport?.scale]); verifie(!def[0] && !def[1] && def[2] <= 0 && def[3] === 1, 'ni défilement ni zoom');
  const err = [...new Set(S.logs)].filter((x) => /error/i.test(x)); verifie(!err.length, 'aucune erreur ' + err.slice(0, 5).join(' | ').slice(0, 700)); await S.cx.close();
}
const parties = (o.parties || 'pc,paysage,portrait').split(',');
if (parties.includes('pc')) await partie('pc', { taille: '960x540' }, [-60, -172]);
if (parties.includes('paysage')) await partie('paysage', { taille: '844x390', mobile: true }, [28, -14]);
if (parties.includes('portrait')) await partie('portrait', { taille: '390x844', mobile: true }, [66, 92]);
await nav.close(); console.log(echecs ? `${echecs} ÉCHEC(S)` : 'PARTIE RÉUSSIE'); process.exit(echecs ? 1 : 0);
