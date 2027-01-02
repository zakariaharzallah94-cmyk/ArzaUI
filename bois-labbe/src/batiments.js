// Grands ensembles : tours, barres, collectifs, construits sur les contours réels (Tour Rodin = n° 1).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TYPES as Y, F, palette, tableaux, materiauFacade, COMMUN } from './batiments-facade.js';
import { STYLES, BATIMENTS, HALLS, defaut } from './batiments-types.js';

const E = 2.78, TR = 2.94, PAVE = 340, NS = Object.keys(STYLES), DEG = Math.PI / 180;
const alea = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const LARG = { F: TR, f: TR, W: TR, C: TR, P: TR, S: TR, D: TR, G: TR, L: 5.87, O: 5.87, R: 5.87, N: 5.87, M: 3 };

export async function creer(ctx) {
  const { monde, scene, q } = ctx, [parts, T, motifs, texL] = await Promise.all([ctx.charge.json('data/batiments-parts.json'), tableaux(ctx), ctx.charge.texture('tex/batiments-motifs.webp', { couleur: false, repete: false }), ctx.charge.texture('tex/batiments-lierre.webp', { repete: false })]);
  const pal = palette(NS.map((n) => STYLES[n])), pavés = new Map(), toits = [], lierre = [], sol = monde.hauteurTerrain, col = monde.collisions, C3 = new THREE.Color();
  const pavé = (x, z) => { const k = Math.floor(x / PAVE) + ',' + Math.floor(z / PAVE); if (!pavés.has(k)) pavés.set(k, { c: [], b: [] }); return pavés.get(k); };
  let graine = 1;
  // boîte : centre, angle, taille, couche, couleur, roulis (dans le plan), bascule
  const boite = (L, x, y, z, a, sx, sy, sz, couche, coul, rol = 0, bas = 0, feu = 0) => L.push([x, y, z, a, sx, sy, sz, couche, coul, rol, bas, feu]);

  for (const p of parts) {
    if (p.i === 24) continue; // fait par « maisons »
    const b = monde.batiments[p.i]; b.i = p.i; const n = p.r.length, D = BATIMENTS[p.i] || defaut(b, n), S = NS.indexOf(D.s), couls = STYLES[D.s].pal, pv = pavé(b.r[0][0], b.r[0][1]), c0 = (i) => couls[i][0];
    // arêtes : gauche → droite vues de dehors
    const A = p.r.map((g, k) => { const d = p.r[(k + 1) % n], L = Math.hypot(d[0] - g[0], d[1] - g[1]) || .001, rx = (g[0] - d[0]) / L, rz = (g[1] - d[1]) / L; return { k, L, x: d[0], z: d[1], rx, rz, nx: -rz, nz: rx, ang: Math.atan2(rz, rx), az: (Math.atan2(-rz, -rx) / DEG + 360) % 360, cache: [] }; });
    for (const [k, v] of p.cache || []) A[k].cache = v.map(([a, c, h]) => [A[k].L - c, A[k].L - a, h]);
    const pt = (e, s, o = 0) => [e.x + e.rx * s + e.nx * o, e.z + e.rz * s + e.nz * o], tr = (e, s) => { const [x, z] = pt(e, s, .6); return sol(x, z); };
    const gs = A.filter((e) => e.L > 3).flatMap((e) => [.15, .5, .85].map((t) => tr(e, e.L * t))).sort((a, c) => a - c), g0 = gs[Math.floor(gs.length * .3)] ?? b.y, acr = D.tour ? .5 : .45, haut = p.toit - acr;
    const petit = haut - g0 < 4.2, nb = D.leve ?? (petit ? 0 : Math.max(0, Math.floor((haut - g0 - (D.tour ? 5 : 2.3)) / E))), y1 = haut - nb * E; // y1 = plancher du premier étage
    const Lm = Math.max(...A.map((e) => e.L)), ref = A.find((e) => e.L === Lm), ecart = (a, c) => Math.abs(((a - c + 540) % 360) - 180), barre = Lm > 26 && !D.tour && !D.t47 && !D.plot;
    const az = D.az ?? (alea(p.i) < .5 ? ref.az : (ref.az + 180) % 360);
    const passages = p.i === 2258 ? [] : D.pas || [], trous = [];
    if (p.i === 2258) { const e = A.filter((e) => ecart(e.az, 48) < 40).sort((a, c) => c.L - a.L)[0], m = pt(e, e.L / 2, 2), w = pt(e, e.L / 2, -16); passages.push([m[0], m[1], w[0], w[1], 8]); }

    const cellule = (e, x, y, w, h, spec, tilt = 0, dehors = 0) => { // une travée d'un étage
      const m = x + w / 2; for (const [a, c, H] of e.cache) if (m > a && m < c && y + h * .6 < H) return;
      const [ox, oz] = pt(e, x, dehors), t = tr(e, m); if (y + h < t - .3) return;
      const { t: ty = 0, r = [0, 0, 0, 0], p: pr = 0, nb: nv = 0, slot = 0, fl = F.joint, lit = .19 } = spec, sd = (graine++ * 7919) & 0x3fffff, l = alea(sd) < lit ? .02 + .96 * alea(sd + 1) : 0;
      pv.c.push([ox, y, oz, e.ang, w, h, tilt, pr, r[0], r[1], r[2], r[3], ty, S, slot + (fl << 4), sd, x, y - t, haut + acr - y, nv + l]);
    };
    const J = F.joint, R0 = D.s === 'cannele' || D.s === 'tour' ? J | F.rainure : J, cadre = couls[8][0] > 0 ? F.cadre : 0, R = R0 | F.appui | cadre;
    const spec = (c, w, h, k, i) => { // contenu d'une travée
      const m = w / 2, W = (l, y0, y1, o) => ({ r: [m - l / 2, y0, m + l / 2, y1], ...o });
      if (c === 'F' || c === 'f') c = (k + (c === 'f')) % 2 ? 'W' : 'V';
      switch (c) {
        case 'V': return W(1.28, .08, 2.26, { t: Y.porteFenetre, p: .2, fl: R0 | cadre });
        case 'W': return W(1.86, .98, 2.2, { t: Y.fenetre, p: .2, fl: R });
        case 'S': return W(D.tour ? 2.3 : .9, 1.05, 2.2, { t: Y.fenetre, p: .18, nb: D.tour ? 3 : 1, fl: R });
        case 'D': return W(1.9, .95, 2.25, { t: Y.fenetre, p: .22, fl: R, slot: 0 });
        case 'C': return W(1.95, .75, 2.15, { t: Y.claustra, p: .22, fl: R0, slot: D.s === 'saumon' ? 1 : 0, lit: .5 });
        case 'L': return W(w - .34, .1, h - .16, { t: Y.ruban, p: .14, nb: 5, fl: R0 });
        case 'O': return W(w - .4, .16, h - .16, { t: Y.loggia, p: 1.5, fl: R0 });
        case 'R': return W(w - .5, .06, h - .1, { t: Y.ruban, p: .16, nb: 6, fl: J });
        case 'N': return W(w - .5, .06, h - .1, { t: Y.loggia, p: 1.3, fl: J });
        case 'G': return W(2.1, .06, 2.3, { t: Y.porteFenetre, p: .25, nb: 2, fl: R0 | cadre });
        case 'M': return W(w - .06, .04, h - .04, { t: Y.murRideau, p: .08, nb: 2, fl: F.sansJoint, lit: .1 });
        default: return { t: 0, fl: R0 };
      }
    };
    const motif = (e) => { // suite de travées d'une face
      const L = e.L, plein = (k) => 'P'.repeat(k); if (L < 2.2) return 'P';
      if (D.tour) { if (L > 30) return 'RRRRNRRR'; if (L < 12) return 'P'; return e.az > 90 && e.az < 200 ? 'PPPSPP' : 'PSPPSP'; }
      if (D.t47) return L > 15 ? 'PPDDDDD' : L > 5 ? plein(1) + 'D'.repeat(Math.max(1, Math.round(L / TR) - 1)) : 'P';
      if (D.ec) return 'M'.repeat(Math.max(1, Math.round(L / 3)));
      const n = Math.max(1, Math.round(L / TR));
      if (D.plot) return L > 12 ? 'PSP'.slice(0, Math.max(1, n - 3)) + 'WWF' : L > 4.4 ? 'O' + 'P'.repeat(Math.max(0, Math.round((L - 5.87) / TR))) : 'P';
      if (D.m) { let s = ''; for (let i = 0; i < n; i++) s += 'WGSPW'[Math.floor(alea(p.i * 31 + e.k * 7 + i) * 5)]; return s; }
      if (barre && L > Math.max(20, Lm * .5)) { const m = ecart(e.az, az) < 90 ? D.c : D.r, lm = [...m].reduce((a, c) => a + LARG[c], 0), k = Math.max(1, Math.round(L / lm)); if (Math.abs(L / (k * lm) - 1) < .16) return m.repeat(k); let s = '', w = 0, i = 0; while (w + LARG[m[i % m.length]] * .5 < L) { const c = m[i++ % m.length]; s += c; w += LARG[c]; } return s; }
      return D.pg ? plein(n - 1) + D.pg : L > 9 ? plein(Math.floor((n - 1) / 2)) + (barre ? 'P' : 'S') + plein(Math.ceil((n - 1) / 2)) : barre ? plein(n) : 'W'.repeat(n);
    };
    let hall = 0;
    for (const e of A) {
      if (e.L < .25) continue; const m = motif(e), lm = [...m].reduce((a, c) => a + LARG[c], 0), kx = e.L / lm, longue = barre && e.L > Math.max(20, Lm * .5), rue = longue && ecart(e.az, az) >= 90, plein = !/[^P]/.test(m), acc = D.pgAccent && !longue && ecart(e.az, D.pgAccent) < 45 ? 1 : D.tour && e.L < 30 ? 1 : 0;
      const nAr = D.ar ? (D.ar === 1 ? 2 : 1) : 0; let x = 0, i = -1; const bouche = [];
      for (const c of m) {
        const w = LARG[c] * kx; i++; const s = x; x += w;
        for (let k = 0; k < nb; k++) { // étages
          const y = y1 + k * E, ard = k >= nb - nAr, sp = plein ? { t: 0, fl: R0 } : spec(c, w, E, k, i);
          if (ard && nAr === 2 && longue) { if (k === nb - 2) { cellule(e, s, y, w, E * 2, c === 'C' || c === 'L' && !rue ? { t: 0, slot: 1, fl: F.sansJoint } : { t: Y.duplex, r: [w / 2 - .85, .95, w / 2 + .85, 5.1], p: .12, slot: 1, fl: F.sansJoint | F.cadre }, 4 * DEG, .2); } continue; }
          if (ard && !longue || ard && nAr === 1) { sp.slot = 1; sp.fl |= F.sansJoint; } if (acc) sp.slot = 1; if (D.haut && k === nb - 1) sp.slot = 1; if (D.s === 'moderouge' && k === nb - 1) sp.slot = 1;
          if (D.t47 && k >= nb - 8 && (i === 3 || i === 5) && D.s === 'tour') sp.slot = 1; if (D.s === 'tourverte' && k % 4 === 3 && c === 'D') sp.slot = 1; if (D.s === 'renove' && !longue) sp.slot = 0;
          cellule(e, s, y, w, E, sp);
        }
        // rez-de-chaussée
        const t = tr(e, s + w / 2), pas = passages.some(([ax, az2, bx, bz, l]) => { const d = (bx - ax) * e.nx + (bz - az2) * e.nz; if (Math.abs(d) < 1e-3) return false; const u = ((e.x - ax) * e.nx + (e.z - az2) * e.nz) / d; if (u < -.6 || u > 1.6) return false; const sx = (ax + (bx - ax) * u - e.x) * e.rx + (az2 + (bz - az2) * u - e.z) * e.rz; return Math.abs(sx - s - w / 2) < l / 2 + w * .1; });
        if (D.leve) continue;
        if (pas && e.L > 20) { bouche.push([s, x]); continue; }
        const H0 = y1 - t, yb = D.tour ? t : H0 > 3.3 ? y1 - E : Math.min(y1 - .01, Math.max(t, y1 - 3.3)), h = y1 - yb, soc = yb - t; let sp = { t: 0, slot: 6, fl: J };
        const hc = !petit && (c === 'C' || D.tour && c === 'R' && i === 3 || (D.plot || D.m) && !plein && HALLS.some(([hx, hz]) => { const [px, pz] = pt(e, s + w / 2); return Math.hypot(px - hx, pz - hz) < 2.2; }) || D.t47 && i === 3 && e.k === ref.k || D.m && e === ref && i === Math.floor(m.length / 2));
        if (hc && H0 > 1.9) { const hh = Math.min(H0, D.tour ? 5.2 : 4.2), l = Math.min(D.tour ? 3.4 : 2.3, w - .3), ht = Math.min(hh - .12, 3); hall++;
          cellule(e, s, t - .02, w, y1 - t + .02, { t: Y.hall, r: [w / 2 - l / 2, .1, w / 2 + l / 2, ht], p: .3, nb: (p.i * 3 + hall * 2) % 58 + 1, slot: D.s === 'saumon' || D.s === 'cannele' ? 1 : 6, fl: J, lit: 1 });
          const [hx, hz] = pt(e, s + w / 2, .75), [lx, lz] = pt(e, s + w / 2, 1.5), tui = D.tuiles || alea(p.i + hall) < .3; ctx.ajouterLumiere({ x: lx, y: t + 2.5, z: lz, couleur: 0xffa860, portee: D.tour ? 13 : 9, intensite: D.tour ? 1.2 : .8, vacille: alea(graine) < .15 ? .5 : 0 });
          if (tui) { boite(pv.b, hx + e.nx * .1, t + ht + .32, hz + e.nz * .1, e.ang, l + 1.5, .1, 1.9, 8, '#3a3f4b', 0, 24 * DEG); const [q0, q1] = pt(e, s + w / 2, .1); boite(pv.b, q0, t + ht + .72, q1, e.ang, l + 1.7, .2, .22, 8, '#30343e'); for (const u of [-1, 1]) { const [a, d] = pt(e, s + w / 2 + u * (l / 2 + .55), 1.45); boite(pv.b, a, t + ht / 2, d, e.ang, .16, ht + .1, .16, 9, '#4a1d1c'); } }
          else boite(pv.b, hx, t + ht + .12, hz, e.ang, D.tour ? 8 : l + .7, .18, 1.5, 0, D.tour ? '#4b4d52' : c0(6));
          const [m0, m1] = pt(e, s + w / 2, .6); boite(pv.b, m0, t - .05, m1, e.ang, l + .8, .3, 1.4, 0, '#8d877c'); const [g2, g3] = pt(e, s + w / 2 + l / 2 + .25, .14); boite(pv.b, g2, t + 2.2, g3, e.ang, .16, .24, .16, 10, '#ffb060', 0, 0, 1); continue; }
        if (soc > .02) cellule(e, s, t - 1.2, w, soc + 1.2, { t: 0, slot: 6, fl: F.sansJoint }); else cellule(e, s, yb - 1.4, w, 1.4, { t: 0, slot: 6, fl: F.sansJoint });
        const ok = h > 2.2 && t < yb + .5, W = (l, a, d, o) => ({ r: [w / 2 - l / 2, a, w / 2 + l / 2, Math.min(d, h - .1)], slot: 6, fl: J, ...o }), al = alea(p.i * 13 + e.k * 57 + i);
        if (ok && !(plein && !D.tour)) {
          if (D.tour) sp = e.L > 30 ? W(w - .6, .3, 4.9, al < .4 ? { t: Y.ventelles, p: .15, nb: 4 } : al < .7 ? { t: Y.rideau, p: .2 } : { t: Y.ruban, p: .2, nb: 6 }) : W(2.2, .1, 2.6, { t: c === 'S' ? Y.rideau : 0, p: .15 });
          else if (D.shops && ecart(e.az, D.shops) < 45 && longue) sp = al < .34 ? W(w - .5, .1, 2.9, { t: Y.rideau, p: .18 }) : al < .56 ? W(w - .5, .08, 3.1, { t: Y.vitrine, p: .2, nb: Math.floor(al * 97) % 12, lit: .7 }) : al < .78 ? W(w - .6, .5, 2.7, { t: Y.paves, p: .1, lit: .4 }) : W(w - .5, .1, 2.8, { t: Y.ventelles, p: .12, nb: 2 });
          else if (D.grille && rue && c === 'L') sp = W(w - .3, .05, 2.9, { t: Y.grille, p: .15, nb: 4, lit: .5 });
          else if (D.ventelles && rue) sp = W(w - .5, .15, 3, { t: Y.ventelles, p: .15, nb: c === 'L' ? 4 : 2 });
          else if (c === 'L' || c === 'O') sp = W(w - .6, .1, 2.35, { t: Y.garage, p: .2 });
          else if (c === 'M') sp = spec(c, w, h, 0, i);
          else if (c === 'P') sp = { t: 0, slot: 6, fl: J };
          else if (al < .13 && !D.plot) sp = W(1.05, .06, 2.2, { t: Y.porte, p: .18 }); else sp = W(c === 'S' ? .9 : 1.6, 1.05, 2.2, { t: Y.fenetre, p: .2, fl: J | F.appui });
        }
        if (acc && !D.tour) sp.slot = 1; cellule(e, s, yb, w, h, sp);
      }
      cellule(e, 0, haut, e.L, acr, { t: 0, slot: D.s === 'saumon' ? 1 : 0, fl: F.sansJoint });
      // couronnement, descentes d'eau, nez de dalle
      const vu = !e.cache.some(([a, c, H]) => H > p.toit - .5 && c - a > e.L * .6); if (vu && e.L > 1) { const [x0, z0] = pt(e, e.L / 2, -.1); boite(pv.b, x0, p.toit + .04, z0, e.ang, e.L + .1, .1, .32, 0, nAr ? '#5a2229' : c0(0)); }
      if (longue && !D.leve) for (let s = 23.5; s < e.L - 4; s += 23.5) { const [x0, z0] = pt(e, s * e.L / (Math.round(e.L / 23.5) * 23.5), .08), t = sol(x0, z0); if (!bouche.some(([a, c]) => s > a - .3 && s < c + .3)) boite(pv.b, x0, (t + haut) / 2 - (nAr ? E : 0), z0, e.ang, .12, haut - t - (nAr ? 2 * E : 0), .12, 10, '#8f8a80'); }
      if (nAr === 2 && longue) { const [x0, z0] = pt(e, e.L / 2, .1); boite(pv.b, x0, haut - 2 * E, z0, e.ang, e.L + .3, .22, .34, 10, '#7c2731'); for (const s of [.1, e.L - .1]) { const [a, d] = pt(e, s, .02); boite(pv.b, a, haut - E, d, e.ang, .3, 2 * E, .46, 10, '#7c2731'); } }
      if (D.tour && e.L > 30) for (let k = 0; k <= 8; k++) { const [x0, z0] = pt(e, e.L * k / 8, .16); if (vu) boite(pv.b, x0, (y1 + haut) / 2 + .2, z0, e.ang, .46, haut - y1 + .6, .5, 10, '#e9eae8'); }
      if (D.tour && e.L > 12 && vu) { const [x0, z0] = pt(e, e.L / 2, 1.1); boite(pv.b, x0, y1 - .25, z0, e.ang, e.L + 1, .4, 2.4, 0, '#4b4d52'); }
      if (D.t47 && e.L > 15) for (let k = 2; k <= 7; k++) { const [x0, z0] = pt(e, e.L * k / 7, .12); boite(pv.b, x0, (g0 + haut) / 2, z0, e.ang, .34, haut - g0, .3, 0, c0(2) === '#4c8c6c' ? c0(0) : c0(2)); }
      if (D.fronton && rue) { let s = 0; for (const c of m) { const w = LARG[c] * kx; if (c === 'L') { const [a, d] = pt(e, s + w / 2, .1); for (const u of [-1, 1]) boite(pv.b, a + e.rx * u * w * .24, p.toit + .55, d + e.rz * u * w * .24, e.ang, w * .54, .14, .5, 8, '#3a3f4b', -u * 20 * DEG); } s += w; } }
      if (D.tuiles && longue) for (let s = 0; s < e.L - 1; s += 11.74) { const w = Math.min(11.74, e.L - s), [a, d] = pt(e, s + w / 2, .25); boite(pv.b, a, p.toit + .12, d, e.ang, w, .09, 1.15, 8, '#343945', 0, 27 * DEG); }
      if ((D.s === 'modeblanc' || D.s === 'modebeige' || D.s === 'moderouge')) { let s = 0; for (const [ii, c] of [...m].entries()) { const w = LARG[c] * kx; if (c === 'G') for (let k = 0; k < nb; k++) { const y = y1 + k * E, [a, d] = pt(e, s + w / 2, .65); if (e.cache.some(([a0, c1]) => s > a0 && s < c1)) continue; boite(pv.b, a, y - .02, d, e.ang, w * .96, .18, 1.3, 0, '#cfc9bd'); const [a2, d2] = pt(e, s + w / 2, 1.27); boite(pv.b, a2, y + .55, d2, e.ang, w * .96, .95, .05, 9, c0(1)); for (const u of [-1, 1]) { const [a3, d3] = pt(e, s + w / 2 + u * w * .47, .65); boite(pv.b, a3, y + .55, d3, e.ang, .05, .95, 1.24, 9, c0(1)); } } s += w; } }
      if (D.lierre && !longue && e.L > 9 && ecart(e.az, D.lierre) < 45) lierre.push({ e, pt, tr, h: Math.min(26, (haut - g0) * .8) });
      // collisions, avec les passages laissés libres
      let s0 = 0; const sg = []; if (bouche.length) { const a = bouche[0][0], c = bouche[bouche.length - 1][1]; trous.push({ e, a, c }); sg.push([0, a], [c, e.L]); } else sg.push([0, e.L]);
      const bas = D.leve ? y1 - .3 : g0 - 6; for (const [a, c] of sg) if (c - a > .05) { const P = pt(e, a), Q = pt(e, c); col.mur(P[0], P[1], Q[0], Q[1], bas, p.toit); }
    }
    // tunnel sous l'immeuble : murs, plafond, lampes, piliers
    if (trous.length === 2) { const [a, c] = trous, P = [a.e.x + a.e.rx * a.a, a.e.z + a.e.rz * a.a], Q = [a.e.x + a.e.rx * a.c, a.e.z + a.e.rz * a.c], U = [c.e.x + c.e.rx * c.a, c.e.z + c.e.rz * c.a], V = [c.e.x + c.e.rx * c.c, c.e.z + c.e.rz * c.c];
      for (const [M, N] of [[P, V], [U, Q]]) { const L = Math.hypot(N[0] - M[0], N[1] - M[1]), e = { x: M[0], z: M[1], L, rx: (N[0] - M[0]) / L, rz: (N[1] - M[1]) / L, cache: [] }; e.nx = -e.rz; e.nz = e.rx; e.ang = Math.atan2(e.rz, e.rx); const t = Math.min(sol(M[0], M[1]), sol(N[0], N[1])); cellule(e, 0, t - 1, L, y1 - t + 1, { t: 0, slot: 6, fl: F.sansJoint }); col.mur(M[0], M[1], N[0], N[1], g0 - 6, y1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([P, Q, U, P, U, V, P, U, Q, P, V, U].flatMap(([x, z]) => [x, y1 - .02, z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(12).fill([0, -1, 0]).flat(), 3)); toits.push(g);
      const mx = (P[0] + U[0]) / 2, mz = (P[1] + U[1]) / 2; ctx.ajouterLumiere({ x: mx, y: y1 - .5, z: mz, couleur: 0xffa050, portee: 12, intensite: .9, vacille: .3 }); boite(pv.b, mx, y1 - .1, mz, a.e.ang, 1.2, .1, .2, 10, '#ffb060', 0, 0, 1);
      if (a.c - a.a > 6) for (const [M, N] of [[P, Q], [U, V]]) { const x = (M[0] + N[0]) / 2, z = (M[1] + N[1]) / 2, t = sol(x, z); boite(pv.b, x, (t + y1) / 2, z, a.e.ang, .7, y1 - t + .4, .7, 5, '#b9573a'); col.cercle(x, z, .5, g0 - 6, y1); } }
    // toit et dessous
    { const s = new THREE.Shape(p.r.map(([x, z]) => new THREE.Vector2(x, -z))), dessus = new THREE.ShapeGeometry(s).toNonIndexed(); dessus.deleteAttribute('uv'); const dess = D.leve && dessus.clone(); dessus.rotateX(-Math.PI / 2).translate(0, haut + .08, 0); toits.push(dessus); if (dess) { dess.rotateX(-Math.PI / 2).translate(0, y1, 0); const P = dess.attributes.position.array; for (let i = 0; i < P.length; i += 9) for (let j = 0; j < 3; j++) { const v = P[i + 3 + j]; P[i + 3 + j] = P[i + 6 + j]; P[i + 6 + j] = v; } dess.attributes.normal.array.forEach((v, i, a) => { a[i] = i % 3 === 1 ? -1 : 0; }); toits.push(dess); } }
    for (const [x, z, L, l, h] of p.ed || []) { if (D.tour) continue; boite(pv.b, x, haut + h / 2 + .1, z, ref.ang, L, h + .2, l, 0, c0(0)); boite(pv.b, x, haut + h + .25, z, ref.ang, L + .3, .14, l + .3, 0, '#4a4742'); if (alea(x * 9 | 0) < .5) { boite(pv.b, x, haut + h + 2, z, ref.ang, .05, 3.6, .05, 10, '#5a5c60'); for (const k of [.8, 1.3, 1.8]) boite(pv.b, x, haut + h + 1.6 + k, z, ref.ang + .6, 1.3 - k * .4, .03, .03, 10, '#5a5c60'); } }
    if (haut - g0 > 8 && b.surf > 120) for (let k = 0, m = Math.min(9, b.surf / 90 | 0); k < m; k++) { const u = p.r[k % n], w = p.r[(k + (n >> 1)) % n], f = .25 + .5 * alea(p.i + k * 3), x = u[0] + (w[0] - u[0]) * f, z = u[1] + (w[1] - u[1]) * f; boite(pv.b, x, haut + .6, z, ref.ang, .6 + alea(k) * .5, 1.2, .5, 5, '#8a6a58'); }
    // sommet de la Tour Rodin : étage technique en retrait, édicule, pylône
    if (D.tour && p.toit > 98) { const cx = A.reduce((s, e) => s + e.x, 0) / n, cz = A.reduce((s, e) => s + e.z, 0) / n, ca = Math.cos(ref.ang), sa = Math.sin(ref.ang), L = Lm * .74, l = 10.5, y = haut + .1, Bx = (u, h, v, a, d, c, k, cl, r = 0, f = 0) => boite(pv.b, cx + ca * u - sa * v, y + h, cz + sa * u + ca * v, ref.ang, a, d, c, k, cl, r, 0, f);
      const re = [[-L / 2, l / 2, L, 0], [L / 2, -l / 2, L, Math.PI], [L / 2, l / 2, l, -Math.PI / 2], [-L / 2, -l / 2, l, Math.PI / 2]]; for (const [u, v, w, da] of re) { const an = ref.ang + da, e = { x: cx + ca * u - sa * v, z: cz + sa * u + ca * v, L: w, rx: Math.cos(an), rz: Math.sin(an), ang: an, cache: [] }; e.nx = -e.rz; e.nz = e.rx; const k = Math.round(w / 4.4), ww = w / k; for (let i = 0; i < k; i++) cellule(e, i * ww, y, ww, 4.2, { t: Y.ruban, r: [.15, .5, ww - .15, 3.5], p: .15, nb: 4, fl: F.sansJoint, lit: .3 }); }
      Bx(0, 4.3, 0, L + .8, .24, l + .8, 0, '#6d4a42'); Bx(-3, 5.9, 0, 15, 3.2, 8, 6, '#aebac6'); Bx(-3, 7.6, 0, 15.4, .2, 8.4, 0, '#4d4f55'); const mu = 4, H = 27; for (const [u, v] of [[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]]) Bx(mu + u, 4.3 + H / 2, v, .08, H, .08, 10, '#8c3a34'); for (let k = 0; k < 18; k++) { const h = 5 + k * 1.45; for (const v of [-.45, .45]) { Bx(mu, h, v, .9, .05, .05, 10, '#a8a29c'); Bx(mu, h + .72, v, 1.7, .05, .05, 10, '#8c3a34', k % 2 ? 1.01 : -1.01); } for (const u of [-.45, .45]) Bx(mu + u, h, 0, .05, .05, .9, 10, '#a8a29c'); } Bx(mu, 4.3 + H + 2.5, 0, .07, 5, .07, 10, '#8c8a88'); Bx(mu, 4.3 + H + .3, 0, .34, .4, .34, 10, '#ff3018', 0, 1); for (const [u, w] of [[-14, 5], [12, 4], [-9, 6]]) { Bx(u, 4.4 + w / 2, 2, .09, w, .09, 10, '#6b6e74'); Bx(u, 4.4 + w * .8, 2.2, .3, 1.5, .16, 10, '#c9ccce'); } }
  }

  // ---- matériaux et maillages
  const mF = materiauFacade(ctx, T, pal, motifs), quad = new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0), mD = new THREE.MeshDepthMaterial(); mD.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec4 iA; attribute vec4 iB;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 _R = vec3(cos(iA.w), 0., sin(iA.w)), _N = vec3(-_R.z * cos(iB.z), sin(iB.z), _R.x * cos(iB.z)), transformed = iA.xyz + _R * position.x * iB.x + cross(_N, _R) * position.y * iB.y;'); }; mD.customProgramCacheKey = () => 'batiments-ombre';
  const mB = new THREE.MeshStandardMaterial({ roughness: .85 }); mB.name = 'batiments-volumes';
  mB.onBeforeCompile = (s) => { Object.assign(s.uniforms, T);
    s.vertexShader = 'attribute vec2 aCouche; varying vec3 vBo; varying vec3 vBn; flat varying vec2 vBc;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBo = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + instanceMatrix[3].xyz * vec3(0., 1., 0.); vBn = normal; vBc = aCouche;');
    s.fragmentShader = 'varying vec3 vBo; varying vec3 vBn; flat varying vec2 vBc;\n' + COMMUN + s.fragmentShader.replace('#include <map_fragment>', 'vec2 bu = abs(vBn.x) > .5 ? vBo.zy : abs(vBn.y) > .5 ? vBo.xz : vBo.xy; vec4 bt = txc(bu, vBc.x, dFdx(bu), dFdy(bu)); diffuseColor.rgb *= bt.rgb * 2.;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = RUG[int(vBc.x)];').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vBc.y * diffuseColor.rgb * 4.;'); }; mB.customProgramCacheKey = () => 'batiments-volumes';
  const cube = new THREE.BoxGeometry(1, 1, 1), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(0, 0, 0, 'YXZ'), Vp = new THREE.Vector3(), Vs = new THREE.Vector3();
  const mettre = (m, i, b) => { Q.setFromEuler(Eu.set(b[10], -b[3], b[9])); M4.compose(Vp.set(b[0], b[1], b[2]), Q, Vs.set(b[4], b[5], b[6])); m.setMatrixAt(i, M4); m.setColorAt(i, C3.set(b[8])); m.geometry.attributes.aCouche.setXY(i, b[7], b[11]); };
  const lot = (n) => { const g = cube.clone(); g.setAttribute('aCouche', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); const m = new THREE.InstancedMesh(g, mB, n); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.uBatiment = 1; return m; };
  let nC = 0, nB = 0; const cases = new Map();
  for (const { c, b } of pavés.values()) {
    if (c.length) { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, quad.attributes[k]); const bo = new THREE.Box3(); ['iA', 'iB', 'iC', 'iD', 'iE'].forEach((k, j) => { const a = new Float32Array(c.length * 4); c.forEach((v, i) => { for (let u = 0; u < 4; u++) a[i * 4 + u] = v[j * 4 + u]; }); g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4)); }); g.instanceCount = c.length;
      for (const v of c) { bo.expandByPoint(Vp.set(v[0], v[1], v[2])); bo.expandByPoint(Vp.set(v[0] + Math.cos(v[3]) * v[4], v[1] + v[5], v[2] + Math.sin(v[3]) * v[4])); if ([1, 2, 3, 4, 5, 6].includes(v[12])) { const k = Math.floor(v[0] / 24) * 1000 + Math.floor(v[2] / 24); (cases.get(k) || cases.set(k, []).get(k)).push(v); } }
      g.boundingBox = bo; g.boundingSphere = bo.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mF); m.customDepthMaterial = mD; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); nC += c.length; }
    if (b.length) { const m = lot(b.length); b.forEach((v, i) => mettre(m, i, v)); m.computeBoundingSphere(); scene.add(m); nB += b.length; }
  }
  const gT = mergeGeometries(toits), P = gT.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i); uv[i * 2 + 1] = P.getZ(i); } gT.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mT = new THREE.MeshStandardMaterial({ color: 0x6b6660, roughness: .9 }); mT.onBeforeCompile = (s) => { Object.assign(s.uniforms, T); s.vertexShader = 'varying vec2 vTo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTo = uv;'); s.fragmentShader = 'varying vec2 vTo;\n' + COMMUN + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb *= txc(vTo, 11., dFdx(vTo), dFdy(vTo)).rgb * 2.;'); }; mT.customProgramCacheKey = () => 'batiments-toits';
  const toit = new THREE.Mesh(gT, mT); toit.castShadow = toit.receiveShadow = true; toit.matrixAutoUpdate = false; scene.add(toit);

  // ---- lierre noir et racines sur quelques pignons
  if (lierre.length) { const L = [], rac = [];
    for (const { e, pt, tr, h } of lierre) for (let t = 0, nt = q.nom === 'bas' ? 8 : 17; t < nt; t++) { let s = e.L * Math.pow(alea(t * 17 + e.k), .7) * (t % 3 ? .55 : 1), y = tr(e, s) - .3, d = (alea(t * 5) - .4) * .5; const hm = h * (.35 + .65 * alea(t * 29 + 3)); const y0 = y;
      while (y < y0 + hm) { const f = (y - y0) / hm, ns = Math.min(e.L - .2, Math.max(.2, s + d * .55)), [a, z] = pt(e, (s + ns) / 2, .05); rac.push([a, y + .28, z, e.ang, .13 * (1.15 - f), .66, .1 * (1.15 - f), 9, '#1d1619', Math.atan2(-(ns - s), .56), 0, 0]); for (let k = 0; k < 5; k++) { const [x, zz] = pt(e, ns + (alea(L.length * 3) - .5) * 1.5 * (1.2 - f), .09 + alea(L.length) * .12); L.push([x, y + alea(L.length * 7) * .6, zz, e.ang, 1.7 - f * .75]); } s = ns; d += (alea(L.length * 11) - .5) * .5; d *= .93; y += .55; } }
    const g = new THREE.PlaneGeometry(1, 1), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * .5, u.getY(i) * .5); const cad = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 2), 2); g.setAttribute('aCadre', cad);
    const mL = new THREE.MeshStandardMaterial({ map: texL, alphaTest: .45, roughness: .55, side: THREE.DoubleSide, color: 0x9a8f98 }); mL.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec2 aCadre;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv += aCadre;'); }; mL.customProgramCacheKey = () => 'batiments-lierre';
    const m = new THREE.InstancedMesh(g, mL, L.length); L.forEach((v, i) => { Q.setFromEuler(Eu.set((alea(i) - .5) * .7, -v[3] + (alea(i + 9) - .5) * .9, alea(i * 3) * 6.28)); M4.compose(Vp.set(v[0], v[1], v[2]), Q, Vs.setScalar(v[4] * (.8 + .5 * alea(i * 5)))); m.setMatrixAt(i, M4); cad.setXY(i, alea(i * 13) < .5 ? 0 : .5, alea(i * 19) < .5 ? 0 : .5); }); m.receiveShadow = true; m.matrixAutoUpdate = false; m.computeBoundingSphere(); scene.add(m);
    const r = lot(rac.length); rac.forEach((v, i) => mettre(r, i, v)); r.computeBoundingSphere(); scene.add(r); }

  // ---- vrais volumes près du joueur : appuis, garde-corps, cadres, nez de dalles
  const RAY = { bas: 26, moyen: 44, haut: 66 }[q.nom], MAX = { bas: 2500, moyen: 6500, haut: 14000 }[q.nom], pres = lot(MAX); pres.frustumCulled = false; pres.count = 0; scene.add(pres); const der = new THREE.Vector3(1e9, 0, 0);
  const autour = (X, Z, Y0) => { const L = [];
    for (let a = Math.floor((X - RAY) / 24); a <= Math.floor((X + RAY) / 24); a++) for (let c = Math.floor((Z - RAY) / 24); c <= Math.floor((Z + RAY) / 24); c++) for (const v of cases.get(a * 1000 + c) || []) {
      const co = Math.cos(v[3]), si = Math.sin(v[3]), d = Math.hypot(v[0] + co * v[4] / 2 - X, v[2] + si * v[4] / 2 - Z, v[1] - Y0); if (d > RAY || (X - v[0]) * -si + (Z - v[2]) * co < 0) continue; L.push([d, v, co, si]); }
    L.sort((a, c) => a[0] - c[0]); let i = 0; const out = [];
    for (const [d, v, co, si] of L) { if (out.length > MAX - 40) break; const st = STYLES[NS[v[13]]].pal, [x0, y0, x1, y1] = [v[8], v[9], v[10], v[11]], w = x1 - x0, m = (x0 + x1) / 2, B = (u, y, o, sx, sy, sz, k, c, r = 0) => out.push([v[0] + co * u - si * o, v[1] + y, v[2] + si * u + co * o, v[3], sx, sy, sz, k, c, r, 0, 0]), t = v[12], fl = v[14] >> 4;
      if (fl & F.appui) B(m, y0 - .045, .04, w + .14, .08, .2, 0, st[6][0]);
      if (fl & F.cadre && st[8][0] > 0) { const e = st[8][0], c = st[2][0]; B(m, y1 + st[8][2] / 2, .02, w + e * 2, st[8][2], .1, 10, c); for (const u of [x0 - e / 2, x1 + e / 2]) B(u, (y0 + y1) / 2, .02, e, y1 - y0, .1, 10, c); }
      if (t === 2 || t === 6) { const g = st[5][0], gd = t === 6 ? 1.02 : .98, X2 = st[9][3] === 1 && t === 2; B(m, y0 + gd, .07, w + .1, .05, .06, 10, g); B(m, y0 + .08, .07, w + .1, .035, .04, 10, g); for (const u of [x0, x1]) B(u, y0 + gd / 2, .07, .04, gd, .04, 10, g); if (d < RAY * .6) { if (X2) { const a = Math.atan2(.62, w); for (const u of [-1, 1]) B(m, y0 + .39, .07, Math.hypot(w, .62), .025, .025, 10, g, a * u); B(m, y0 + .7, .07, w, .025, .025, 10, g); } else for (let u = x0 + .12; u < x1 - .05; u += .23) B(u, y0 + gd / 2, .07, .018, gd - .1, .018, 10, g); } if (t === 6) B(m, y0 - .07, .06, w + .4, .2, .16, 0, st[6][0]); }
      if (t === 5 || t === 3) B(m, y0 - .03, .05, w + .1, .07, .16, 10, st[3][0]); if (t === 4) { B(m, y1 + .05, .03, w + .2, .1, .12, 0, st[6][0]); B(m, y0 - .05, .03, w + .2, .1, .16, 0, st[6][0]); } }
    out.length = Math.min(out.length, MAX); for (const b of out) mettre(pres, i++, b); pres.count = i; if (pres.instanceColor) pres.instanceColor.needsUpdate = true; pres.instanceMatrix.needsUpdate = pres.geometry.attributes.aCouche.needsUpdate = true; };
  if (ctx.test) console.log(`module batiments ${nC} travées, ${nB} volumes, ${toits.length} toits`);
  return { reglages: mF.userData.uNuit.value, maj() { const p = ctx.camera.position; if (der.distanceTo(p) > RAY * .16) { der.copy(p); autour(p.x, p.z, p.y); } } };
}
