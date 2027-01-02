// Où peut-on aller à pied depuis le départ ? node tools/jeu-acces.mjs <dist> <sortie.pgm>   (blanc = accessible, gris = libre mais coupé, noir = obstacle)
import { writeFileSync } from 'node:fs';
import { lancer } from './jeu-commun.mjs';
const { ouvrir, nav } = await lancer(process.argv[2]), S = await ouvrir({ q: 'bas' }), { page } = S; await S.attendre();
const r = await page.evaluate(async () => { const B = __bl, M = B.monde, J = B.mods.joueur, R = 400, n = R * 2 + 1, K = (x, z) => (z + R) * n + x + R, Y = new Float32Array(n * n).fill(NaN), q = { x: 0, z: 0 };
  const libre = (x, z, y) => { q.x = x; q.z = z; M.collisions.resoudre(q, .45, y); return Math.hypot(q.x - x, q.z - z) < .05; };
  const X = Math.round(B.depart.x), Z = Math.round(B.depart.z), F = [[X, Z]]; Y[K(X, Z)] = M.hauteur(X, Z); let i = 0;
  while (i < F.length) { const [x, z] = F[i++], y = Y[K(x, z)]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x2 = x + a, z2 = z + b; if (Math.abs(x2) > R || Math.abs(z2) > R || !Number.isNaN(Y[K(x2, z2)])) continue; const h = J.sol(x2, z2, y); if (Math.abs(h - y) > .9 || !libre(x2, z2, h) || !libre(x + a / 2, z + b / 2, h)) continue; Y[K(x2, z2)] = h; F.push([x2, z2]); } }
  const L = await B.charge.json('data/interface-lieux.json'), res = L.map((l) => { let ok = 0; for (let z = -R; z <= R; z += 2) for (let x = -R; x <= R; x += 2) { if (Number.isNaN(Y[K(x, z)])) continue; let d = false; const P = l.p; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; if (d) ok++; } return [l.nom, ok * 4]; });
  let s = ''; for (let k = 0; k < n * n; k++) { const x = k % n - R, z = Math.floor(k / n) - R; s += String.fromCharCode(Number.isNaN(Y[k]) ? (M.zone(x, z) === 7 ? 0 : libre(x, z, M.hauteur(x, z)) ? 110 : 40) : 250); } return { n, s, res, tot: F.length }; });
writeFileSync(process.argv[3], Buffer.concat([Buffer.from(`P5\n${r.n} ${r.n}\n255\n`), Buffer.from(r.s, 'latin1')])); console.log('surface accessible', r.tot, 'm² ;', r.res.map((a) => a.join(' : ') + ' m²').join(' | ')); await nav.close();
