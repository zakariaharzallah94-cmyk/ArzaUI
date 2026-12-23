// Le clan ancien dans la vraie cité : toriis, lanternes tendues entre les trottoirs, bannières, braseros, statues, autels, sabres.
import * as THREE from 'three';
import { chargerCouches, matiereSolide, matierePapier, matiereTissu, matiereFlammes, matiereBraises } from './decor-matiere.js';

const PAVE = 64, PRES = { bas: 38, moyen: 62, haut: 95 }, rad = Math.PI / 180;
const alea = (g) => () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 4294967296; };
// rayon de collision par modèle
const RAYON = { brasero: .42, toro: .44, gardien: .52, renard: .36, stele: .5, hokora: 1.12, mat5: .3, mat7: .3, hampe: .22, andon: .22, autel: .95, poteau: .18, roc0: .5, roc1: .42, roc2: .45, muret: .5 };

function lanterne(bas) {   // attache en y = 0 ; aL = (papier, u autour, v haut)
  const nu = bas ? 8 : 12, P = [], N = [], L = [], I = [], pro = [[.02, -.02, 0], [.02, -.17, 0], [.13, -.18, 0], [.13, -.23, 0], [.125, -.23, 1], [.215, -.31, 1], [.25, -.43, 1], [.245, -.57, 1], [.19, -.69, 1], [.12, -.75, 1], [.13, -.75, 0], [.13, -.80, 0], [.012, -.81, 0], [.012, -1.02, 0], [.045, -1.03, 0], [.05, -1.17, 0]];
  pro.forEach(([r, y, p], i) => { const a = pro[Math.max(0, i - 1)], b = pro[Math.min(pro.length - 1, i + 1)], dx = b[1] - a[1], dr = b[0] - a[0], l = Math.hypot(dx, dr) || 1; for (let k = 0; k <= nu; k++) { const t = k / nu * Math.PI * 2; P.push(Math.cos(t) * r, y, Math.sin(t) * r); N.push(Math.cos(t) * -dx / l, dr / l, Math.sin(t) * -dx / l); L.push(p, k / nu, Math.min(1, Math.max(0, (y + .75) / .52))); } });
  const m = nu + 1; for (let i = 0; i < pro.length - 1; i++) for (let k = 0; k < nu; k++) { const a = i * m + k; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 3)); g.setIndex(I); return g;
}

async function toiles() {   // 4 bannières : indigo, sang, papier au nom du quartier, noire ; bas déchiré
  const im = await createImageBitmap(await (await fetch('assets/tex/embleme.webp')).blob()), c = document.createElement('canvas'), W = 256, H = 1024; c.width = W * 4; c.height = H; const g = c.getContext('2d'), r = alea(9);
  const teinte = document.createElement('canvas'); teinte.width = teinte.height = 256; const t = teinte.getContext('2d');
  const emb = (x, y, s, coul) => { t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, 256, 256); t.drawImage(im, 0, 0, 256, 256); if (coul) { t.globalCompositeOperation = 'source-in'; t.fillStyle = coul; t.fillRect(0, 0, 256, 256); } g.drawImage(teinte, x - s / 2, y - s / 2, s, s); };
  [['#141c3a', '#c42420'], ['#7d1016', '#120608'], ['#cdbf9f', '#8f1218'], ['#101015', '#b81f1c']].forEach(([f, e], k) => {
    const x = k * W; g.save(); g.beginPath(); g.rect(x + 3, 0, W - 6, H); g.clip(); g.fillStyle = f; g.fillRect(x, 0, W, H);
    for (let i = 0; i < 240; i++) { g.globalAlpha = .05 + r() * .07; g.fillStyle = r() < .6 ? '#000' : '#fff'; const h = 60 + r() * 500; g.fillRect(x + r() * W, r() * H, 1 + r() * 2, h); }
    for (let i = 0; i < 26; i++) { g.globalAlpha = .06 + r() * .1; g.fillStyle = '#060304'; g.beginPath(); g.ellipse(x + r() * W, H * (.35 + r() * .65), 10 + r() * 50, 20 + r() * 90, 0, 0, 7); g.fill(); }
    g.globalAlpha = .9; g.fillStyle = e; g.fillRect(x + 12, 0, 6, H); g.fillRect(x + W - 18, 0, 6, H); g.globalAlpha = 1; emb(x + W / 2, 190, 190, e);
    if (k === 2) { g.fillStyle = '#17100f'; g.font = '700 74px "Shippori Mincho", "Cormorant Garamond", Georgia, serif'; g.textAlign = 'center'; [...'BOIS'].forEach((l, i) => g.fillText(l, x + W / 2, 390 + i * 74)); [...'L’ABBÉ'].filter((l) => l !== '’').forEach((l, i) => g.fillText(l, x + W / 2, 712 + i * 66)); }
    else { g.globalAlpha = .85; g.fillStyle = e; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 50, 420 + i * 46); g.lineTo(x + W / 2, 450 + i * 46); g.lineTo(x + W - 50, 420 + i * 46); g.lineTo(x + W - 50, 436 + i * 46); g.lineTo(x + W / 2, 466 + i * 46); g.lineTo(x + 50, 436 + i * 46); g.fill(); } }
    g.restore(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; let y = H - 30; g.beginPath(); g.moveTo(x, H); for (let i = 0; i <= 18; i++) { y = H - 8 - r() * (i % 4 === 1 ? 150 : 46); g.lineTo(x + i / 18 * W, y); } g.lineTo(x + W, H); g.fill();
    for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x + 30 + r() * 190, 620 + r() * 330, 3 + r() * 7, 8 + r() * 22, r(), 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
  });
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}

export async function creer(ctx) {
  const { scene, monde: M, q } = ctx, bas = q.nom === 'bas', r = alea(41);
  const [J, brut, emb, carte] = await Promise.all([ctx.charge.json('data/decor-modeles.json'), ctx.charge.binaire('data/decor-modeles.bin'), ctx.charge.texture('tex/embleme.webp'), toiles()]);
  const { nv, ni } = J; let o = 0; const lire = (T, n) => { const a = new T(brut, o, n); o += n * T.BYTES_PER_ELEMENT; return a; };
  const bP = lire(Int16Array, nv * 3), bU = lire(Int16Array, nv * 2), bI = lire(Uint16Array, ni), bN = lire(Int8Array, nv * 3), bC = lire(Uint8Array, nv * 4), bM = lire(Uint8Array, nv * 2);
  const T = await chargerCouches(ctx, J.couches), mat = matiereSolide(ctx, T, J.couches), papier = matierePapier(ctx, emb), tissu = matiereTissu(ctx, carte);
  const pieces = [], cordes = [], lampions = [], toile = [], feux = [], braises = [], depart = ctx.depart, pnj = ctx.pnjPlace;

  // --- pose ---
  const essai = { x: 0, z: 0 };
  const libre = (x, z, R, zones) => {
    if (Math.abs(x) > 620 || Math.abs(z) > 620 || Math.hypot(x - pnj.x, z - pnj.z) < 3 + R || Math.hypot(x - depart.x, z - depart.z) < 2.5 + R) return false;
    const y = M.hauteur(x, z); for (let i = 0; i < 9; i++) { const a = i * .785, k = i ? R : 0, px = x + Math.cos(a) * k, pz = z + Math.sin(a) * k; if (zones && !zones.includes(M.zone(px, pz))) return false; if (Math.abs(M.hauteur(px, pz) - y) > .14 + R * .32) return false; essai.x = px; essai.z = pz; M.collisions.resoudre(essai, .3, y); if (Math.hypot(essai.x - px, essai.z - pz) > 1e-4) return false; }
    return true;
  };
  const pose = (nom, x, z, ry = 0, s = 1, y = null, inc = 0) => { y ??= M.hauteur(x, z); pieces.push({ nom, x, y, z, ry, s, inc }); if (RAYON[nom] && !inc) M.collisions.cercle(x, z, RAYON[nom] * s, y - 1, y + 2.4); return y; };
  const chercher = (x, z, R, zones, max = 9) => { for (let d = 0; d <= max; d += .7) for (let i = 0, n = d ? 10 : 1; i < n; i++) { const a = i / n * 6.283 + d, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (libre(px, pz, R, zones)) return [px, pz]; } return null; };
  const SOL = [0, 2, 3, 4, 5];
  const lampe = (x, y, z, i = .5, portee = 11, c = 0xff9a3d) => ctx.ajouterLumiere({ x, y, z, couleur: c, portee, intensite: i, vacille: .3 });
  const feu = (x, y, z, taille, n = 3) => { for (let i = 0; i < n; i++) feux.push([x + (r() - .5) * taille * .35, y, z + (r() - .5) * taille * .35, taille * (.75 + r() * .5), r(), .75 + r() * .3, .7 + r() * .3, .05 * i]); };
  const brasero = (x, z, s = 1) => { const y = pose('brasero', x, z, r() * 6, s); feu(x, y + 1.08 * s, z, .95 * s, 4); for (let i = 0; i < (bas ? 5 : 11); i++) braises.push([x, y + 1.2 * s, z, 2.2 + r() * 2.4, r(), 2.4 + r() * 2.6, .24, .022 + r() * .02]); lampe(x, y + 1.7 * s, z, .62, 13, 0xff7a2a); };
  const toro = (x, z, ry) => { const y = pose('toro', x, z, ry); lampe(x, y + 1.35, z, .20, 7); };
  const andon = (x, z, ry = r() * 6) => { const y = pose('andon', x, z, ry); lampe(x, y + .45, z, .16, 6); };
  const bougies = (x, y, z) => { pose('bougies', x, z, 0, 1, y); J.bougies.forEach(([a, h, c]) => feux.push([x + a, y + h, z + c, .075, r(), .5, .9, 0])); };
  const lampion = (x, y, z, rouge = 0, s = 1, e = 1, f = 1) => lampions.push({ x, y, z, s, ry: r() * 6.28, i: [r() * 6.28, rouge, e, f] });
  const corde = (a, b, fl) => { const n = 14, P = []; for (let i = 0; i <= n; i++) { const k = i / n; P.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - fl * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]); } cordes.push(P); return (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - fl * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]; };
  const banniere = (x, z, ry, v, L = 3.9) => { const y = pose('hampe', x, z, ry); toile.push({ x: x + Math.cos(ry) * .55, y: y + 5.40, z: z - Math.sin(ry) * .55, ry, a: [r() * 6.28, v, 1, 0], d: [.86, L] }); };
  const torii = (x, z, lacet, grand = true) => { // ouverture dans l'axe du lacet
    const ry = lacet * rad, c = Math.cos(ry), s = Math.sin(ry), e = grand ? 2.95 : 1.5; const y = Math.min(M.hauteur(x + c * e, z - s * e), M.hauteur(x - c * e, z + s * e), M.hauteur(x, z)); pieces.push({ nom: grand ? 'torii_grand' : 'torii_petit', x, y, z, ry, s: 1, inc: 0 });
    for (const k of [-e, e]) { M.collisions.cercle(x + c * k, z - s * k, grand ? .42 : .17, y - 2, y + 6); if (grand) for (const l of [-1.5, 1.5]) M.collisions.cercle(x + c * k + s * l, z - s * k + c * l, .22, y - 2, y + 3); }
    return y;
  };

  // --- 1. l'entrée : torii sous la lune, derrière MUWWEIZ ---
  const L0 = depart.lacet / rad, ax = -Math.sin(depart.lacet), az = -Math.cos(depart.lacet), lx = -az, lz = ax; // avant et droite du premier regard
  const D = (av, dr) => [depart.x + ax * av + lx * dr, depart.z + az * av + lz * dr];
  { const [x, z] = D(25, 0), y = torii(x, z, L0); for (const k of [-1.35, 1.35]) lampion(x + lx * k, y + 5.35, z + lz * k, 0, 1.25);
    for (const [av, dr, f] of [[22, -5.6, 'gardien'], [22, 5.6, 'gardien'], [18.5, -5.2, 'brasero'], [18.5, 5.4, 'brasero'], [30, -4.6, 'toro'], [30, 4.6, 'toro'], [36, -4.6, 'toro'], [36, 4.6, 'toro']]) { const p = chercher(...D(av, dr), .55, null, 4); if (!p) continue; if (f === 'brasero') brasero(...p); else if (f === 'toro') toro(p[0], p[1], depart.lacet); else pose('gardien', p[0], p[1], depart.lacet); }
    for (const [av, dr, v] of [[13, -7.4, 0], [15, 8.4, 1], [27, -8, 2], [28, 8.6, 3]]) { const p = chercher(...D(av, dr), .3, null, 5); if (p) banniere(p[0], p[1], depart.lacet, v); } }

  // --- 2. guirlandes de lanternes au-dessus des vraies rues, bannières entre deux ---
  const vus = []; let nG = 0; const maxG = bas ? 22 : 40;
  const rues = M.routes.filter((R) => R.w >= 5 && R.l.length > 1 && !/sentier|empierr|chemin/i.test(R.nature || '')).map((R) => ({ R, d: Math.min(...R.l.map((p) => Math.min(Math.hypot(p[0] - 5, p[1] - 30), Math.hypot(p[0] + 110, p[1] + 160), Math.hypot(p[0] + 60, p[1] + 60)))) })).filter((a) => a.d < 230).sort((a, b) => a.d - b.d);
  for (const { R } of rues) {
    let s = 9; for (let i = 0; i < R.l.length - 1; i++) { const [x1, z1] = R.l[i], [x2, z2] = R.l[i + 1], l = Math.hypot(x2 - x1, z2 - z1); if (l < .5) continue; const ux = (x2 - x1) / l, uz = (z2 - z1) / l;
      for (; s < l; s += 13) { const x = x1 + ux * s, z = z1 + uz * s; if (vus.some((v) => Math.hypot(v[0] - x, v[1] - z) < 12.5) || Math.hypot(x - depart.x, z - depart.z) < 24) continue;
        const cote = (k) => { for (let d = R.w / 2 + .5; d < R.w / 2 + 4.5; d += .45) { const px = x - uz * d * k, pz = z + ux * d * k; if (M.zone(px, pz) !== 1 && libre(px, pz, .3, [0, 2, 4, 5])) return [px, pz]; } return null; };
        const a = cote(1), b = cote(-1), tour = vus.length % 2; if (!a || !b) { vus.push([x, z]); continue; } vus.push([x, z]);
        if (tour === 0 && nG < maxG) { nG++; const ya = pose('mat5', a[0], a[1], r() * 6), yb = pose('mat5', b[0], b[1], r() * 6), f = corde([a[0], ya + 5.35, a[1]], [b[0], yb + 5.35, b[1]], .55), n = Math.max(3, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.9)); for (let k = 1; k < n; k++) lampion(...f(k / n), r() < .3 ? 1 : 0, .8 + r() * .35, r() < .5 ? 1 : 0); const c = f(.5); lampe(c[0], c[1] - .5, c[2], .42, 12); }
        else if (tour && toile.length < (bas ? 24 : 44)) { const ry = Math.atan2(uz, -ux) + Math.PI / 2; banniere(a[0], a[1], ry, Math.floor(r() * 4)); banniere(b[0], b[1], ry + Math.PI, Math.floor(r() * 4)); }
      } s -= l; }
  }

  // --- 3. place Rodin : allée de toriis vers l'arbre rouge, sanctuaire, renards ---
  { let y0 = 0; for (let i = 0; i < 10; i++) { const z = -174.5 - i * 2.3, x = -90.4 + i * .12; if (libre(x - 1.5, z, .2, null) && libre(x + 1.5, z, .2, null)) { y0 = torii(x, z, 0, false); if (i % 3 === 1) lampe(x, y0 + 2.4, z, .24, 7, 0xff5a2a); if (i % 3 === 1) lampion(x, y0 + 2.95, z, 1, .7, 0); } }
    const g = [-124, -168]; if (libre(g[0], g[1], 1, null)) { const y = torii(g[0], g[1], -58); lampion(g[0], y + 5.35, g[1], 1, 1.35); }
    for (const [x, z, n] of [[-129, -172, 'gardien'], [-120, -162, 'gardien'], [-131, -166, 'brasero'], [-125, -158.5, 'brasero'], [-112, -172, 'toro'], [-106, -165, 'toro'], [-100, -178, 'toro'], [-108, -190, 'toro']]) { const p = chercher(x, z, .55, SOL, 5); if (!p) continue; const ry = Math.atan2(-102 - p[0], -184 - p[1]); if (n === 'brasero') brasero(...p); else if (n === 'toro') toro(p[0], p[1], ry); else pose(n, p[0], p[1], ry + Math.PI); } }

  // --- 4. un petit sanctuaire dans chaque vrai square, tourné vers la lune ---
  const sanctuaire = (cx, cz) => { const c = chercher(cx, cz, 1.7, [0, 2, 4, 5], 26); if (!c) return; const ry = Math.atan2(depart.x - c[0], depart.z - c[1]), f = [Math.sin(ry), Math.cos(ry)], d = [f[1], -f[0]], P = (a, b) => [c[0] + f[0] * a + d[0] * b, c[1] + f[1] * a + d[1] * b];
    const y = pose('hokora', c[0], c[1], ry); lampe(c[0] + f[0] * 1.3, y + 1.7, c[1] + f[1] * 1.3, .42, 10); bougies(c[0] + f[0] * .62, y + .72, c[1] + f[1] * .62);
    for (const [a, b, n] of [[2.1, -1.35, 'renard'], [2.1, 1.35, 'renard'], [3.6, -1.7, 'toro'], [3.6, 1.7, 'toro'], [.4, 2.3, 'stele'], [1.2, -2.2, 'andon'], [4.8, 1.2, 'andon']]) { const p = P(a, b); if (!libre(p[0], p[1], .35, null)) continue; if (n === 'toro') toro(p[0], p[1], ry); else if (n === 'andon') andon(p[0], p[1]); else pose(n, p[0], p[1], ry); }
    const t = P(6.4, 0); if (libre(t[0] + d[0] * 1.5, t[1] + d[1] * 1.5, .25, null) && libre(t[0] - d[0] * 1.5, t[1] - d[1] * 1.5, .25, null)) torii(t[0], t[1], ry / rad, false); };
  [[-104, -194], [-221, -5], [-220, -237], [-302, -41], [-413, -72], [83, -358], [58, 24], [-45, 34], [92, 172], [150, 60]].forEach((p) => sanctuaire(...p));

  // --- 5. la colline aux sabres ---
  { const c = [100, 128]; let n = 0; const y = M.hauteur(...c); const a = chercher(c[0], c[1], 1.2, [0, 4, 5], 12) || c; const ya = pose('autel', a[0], a[1], Math.atan2(depart.x - a[0], depart.z - a[1])); bougies(a[0] - .7, ya + .98, a[1]); lampe(a[0], ya + 1.6, a[1], .4, 10);
    for (let i = 0; i < 260 && n < (bas ? 34 : 64); i++) { const t = r() * 6.283, d = 3 + 15 * Math.sqrt(r()), x = a[0] + Math.cos(t) * d, z = a[1] + Math.sin(t) * d; if (!libre(x, z, .25, [0, 5])) continue; n++; pose('sabre', x, z, r() * 6, 1.05 + r() * .25, M.hauteur(x, z) + .02, (r() - .5) * .5); if (r() < .16) pose('roc' + Math.floor(r() * 3), x + .5, z + .3, r() * 6, .7 + r() * .7); }
    for (const [x, z] of [[a[0] - 6, a[1] + 2], [a[0] + 6, a[1] - 3]]) { const p = chercher(x, z, .5, [0, 4, 5], 4); if (p) brasero(...p); } void y; }

  // --- 6. halls et lieux publics : andons et braseros ---
  [[2, -4], [18, 14], [-20, 8], [66, 160], [-60, -196], [-75, -150], [-140, -178], [-45, -46], [-190, -18], [-250, 4]].forEach(([x, z], i) => { const p = chercher(x, z, .5, SOL, 8); if (p) (i % 2 ? andon : brasero)(p[0], p[1]); });

  // --- assemblage par pavés : une seule matière, deux niveaux de détail ---
  const paves = new Map(), pave = (x, z) => { const a = Math.floor(x / PAVE), b = Math.floor(z / PAVE), k = a * 1000 + b; if (!paves.has(k)) paves.set(k, { cx: (a + .5) * PAVE, cz: (b + .5) * PAVE, p: [], c: [], l: [], t: [] }); return paves.get(k); };
  pieces.forEach((p) => pave(p.x, p.z).p.push(p)); cordes.forEach((c) => pave(c[7][0], c[7][2]).c.push(c)); lampions.forEach((l) => pave(l.x, l.z).l.push(l)); toile.forEach((t) => pave(t.x, t.z).t.push(t));
  const gL = lanterne(bas), gT = new THREE.PlaneGeometry(1, 1, bas ? 3 : 6, bas ? 8 : 16); gT.translate(0, -.5, 0); const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3(), w = new THREE.Vector3(), kC = J.couches.indexOf('corde');
  const fondre = (P, niv) => {
    let n = 0, t = 0; for (const p of P.p) { n += J.modeles[p.nom][niv][1]; t += J.modeles[p.nom][niv][3]; } const cN = 15 * 3; n += P.c.length * cN; t += P.c.length * 14 * 18; if (!n) return null;
    const A = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Float32Array(n * 2), C = new Uint8Array(n * 4), K = new Uint8Array(n * 4), I = n < 65536 ? new Uint16Array(t) : new Uint32Array(t); let i = 0, j = 0;
    for (const p of P.p) { const [v0, vn, i0, im] = J.modeles[p.nom][niv]; m4.compose(v.set(p.x - P.cx, p.y, p.z - P.cz), qt.setFromEuler(eu.set(p.inc, p.ry, p.inc * .7)), w.setScalar(p.s)); const e = m4.elements;
      for (let k = 0; k < vn; k++) { const a = (v0 + k) * 3, x = bP[a] / 2048, y = bP[a + 1] / 2048, z = bP[a + 2] / 2048, b = (i + k) * 3, nx = bN[a], ny = bN[a + 1], nz = bN[a + 2], c4 = (i + k) * 4;
        A[b] = e[0] * x + e[4] * y + e[8] * z + e[12]; A[b + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; A[b + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        N[c4] = (e[0] * nx + e[4] * ny + e[8] * nz) / p.s; N[c4 + 1] = (e[1] * nx + e[5] * ny + e[9] * nz) / p.s; N[c4 + 2] = (e[2] * nx + e[6] * ny + e[10] * nz) / p.s;
        U[(i + k) * 2] = bU[(v0 + k) * 2] / 1024; U[(i + k) * 2 + 1] = bU[(v0 + k) * 2 + 1] / 1024; C.set(bC.subarray((v0 + k) * 4, (v0 + k) * 4 + 4), c4); K[c4] = bM[(v0 + k) * 2]; K[c4 + 1] = bM[(v0 + k) * 2 + 1]; }
      for (let k = 0; k < im; k++) I[j + k] = bI[i0 + k] + i; i += vn; j += im; }
    for (const c of P.c) { c.forEach((p, k) => { for (let s = 0; s < 3; s++) { const a = s * 2.094 + .5, b = (i + k * 3 + s), dx = c[14][0] - c[0][0], dz = c[14][2] - c[0][2], l = Math.hypot(dx, dz) || 1, h = Math.cos(a), g = Math.sin(a); A[b * 3] = p[0] - P.cx - dz / l * h * .017; A[b * 3 + 1] = p[1] + g * .017; A[b * 3 + 2] = p[2] - P.cz + dx / l * h * .017; N[b * 4] = -dz / l * h * 127; N[b * 4 + 1] = g * 127; N[b * 4 + 2] = dx / l * h * 127; U[b * 2] = s / 3; U[b * 2 + 1] = k * .9; C.set([110, 90, 70, 0], b * 4); K[b * 4] = kC; } });
      for (let k = 0; k < 14; k++) for (let s = 0; s < 3; s++) { const a = i + k * 3 + s, b = i + k * 3 + (s + 1) % 3; I.set([a, a + 3, b, b, a + 3, b + 3], j); j += 6; } i += cN; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aCoul', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(K, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  };
  const suivis = [], fixe = (m) => { m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); scene.add(m); return m; };
  for (const P of paves.values()) {
    const L = ['pres', 'loin'].map((n) => { const g = fondre(P, n); if (!g) return null; const m = new THREE.Mesh(g, mat); m.name = 'decor-' + n; m.position.set(P.cx, 0, P.cz); m.castShadow = m.receiveShadow = true; m.visible = n === 'loin'; return fixe(m); });
    if (L[0]) suivis.push({ x: P.cx, z: P.cz, L });
    if (P.l.length) { const g = gL.clone(), A = new Float32Array(P.l.length * 4), m = new THREE.InstancedMesh(g, papier, P.l.length); P.l.forEach((l, i) => { A.set(l.i, i * 4); m.setMatrixAt(i, m4.compose(v.set(l.x, l.y, l.z), qt.setFromEuler(eu.set(0, l.ry, 0)), w.setScalar(l.s))); }); g.setAttribute('aI', new THREE.InstancedBufferAttribute(A, 4)); m.name = 'decor-lanternes'; m.computeBoundingSphere(); fixe(m); }
    if (P.t.length) { const g = gT.clone(), A = new Float32Array(P.t.length * 4), E = new Float32Array(P.t.length * 2), m = new THREE.InstancedMesh(g, tissu.m, P.t.length); P.t.forEach((l, i) => { A.set(l.a, i * 4); E.set(l.d, i * 2); m.setMatrixAt(i, m4.compose(v.set(l.x, l.y, l.z), qt.setFromEuler(eu.set(0, l.ry, 0)), w.setScalar(1))); }); g.setAttribute('aT', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aDim', new THREE.InstancedBufferAttribute(E, 2)); m.name = 'decor-bannieres'; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = tissu.ombre; m.computeBoundingSphere(); m.boundingSphere.radius += 4; fixe(m); }
  }
  const billes = (L, m, y0, nom) => { if (!L.length) return; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, y0, 0, .5, y0, 0, .5, y0 + 1, 0, -.5, y0 + 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const F = new Float32Array(L.length * 4), G = new Float32Array(L.length * 4); L.forEach((l, i) => { F.set(l.slice(0, 4), i * 4); G.set(l.slice(4, 8), i * 4); }); g.setAttribute('aF', new THREE.InstancedBufferAttribute(F, 4)); g.setAttribute('aG', new THREE.InstancedBufferAttribute(G, 4)); g.instanceCount = L.length; const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 910; x.name = nom; fixe(x); };
  billes(feux, matiereFlammes(ctx), 0, 'decor-flammes'); billes(braises, matiereBraises(ctx), -.5, 'decor-braises');
  console.log(`decor : ${pieces.length} pièces, ${nG} guirlandes, ${lampions.length} lanternes, ${toile.length} bannières, ${feux.length} flammes, ${paves.size} pavés`);

  let att = 0; const pres = PRES[q.nom] ?? 62;
  return { pieces, maj(dt) { att -= dt; if (att > 0) return; att = .3; const c = ctx.camera.position; for (const s of suivis) { const d = Math.max(Math.abs(c.x - s.x), Math.abs(c.z - s.z)) - PAVE / 2, p = d < (s.L[0].visible ? pres * .5 + 6 : pres * .5); s.L[0].visible = p; s.L[1].visible = !p && d < 420; } } };
}
