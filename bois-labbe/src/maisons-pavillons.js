// Pavillons, garages et clôtures : volumes déduits du LiDAR (data/maisons-bati.json), habillage tiré au sort par bâtiment.
import { C, Face, Repere, toit, auvent, hasard, hex, mul } from './maisons-geo.js';
import { UD } from './maisons-atlas.js';
const ENDUITS = ['#d8cfbd', '#cfc3aa', '#e0d9cb', '#c9b694', '#d3c2b0', '#bfb5a6', '#d9c7a3', '#c4a98a', '#e3ddd2', '#b9ad9c', '#cbb7a5', '#a99f92'].map(hex);
const VOLETS = ['#d6d3cb', '#6b4630', '#3f5a48', '#6a2a2a', '#4a5d74', '#8b8a84', '#54392a', '#2f3f4c'].map(hex);
const LIT = ['fen0', 'fen1', 'fen2', 'fen3', 'fen4', 'fen5', 'fen1', 'fen0', 'fen6', 'fen7'], NOIR = ['fen8', 'fen9', 'fen10', 'fen11', 'fen12', 'fen15'];

export function matiereToit(col, r) {
  const [R, G, B] = hex(col), l = Math.max(.12, (R + G + B) / 3), rouge = (R - B) / l, k = .62 / l, t = [R * k, G * k, B * k].map((v) => Math.min(1, v));
  if (rouge > .28) return { c: C.tuile, t: [Math.min(1, t[0] * 1.02), t[1] * .80, t[2] * .70], s: 0 };
  if (rouge > .10) return { c: r() < .5 ? C.plate : C.tuile, t: [t[0] * .92, t[1] * .76, t[2] * .68], s: 0 };
  return { c: C.plate, t: [t[0] * .74, t[1] * .76, t[2] * .84], s: 0 };
}

export function maison(ctx, i, b, d, routeDe) {
  const M = ctx.monde, [cx, cz, th, col, , rects] = d, R = new Repere(cx, cz, th), g = hasard(i + 17), grand = b.cat === 'maison' || b.usage === 'Résidentiel', collectif = b.surf > 230 && grand;
  const enduit = ENDUITS[Math.floor(g() * ENDUITS.length)], brique = g() < .09, mur = grand ? (brique ? { c: C.brique, t: [.86, .72, .66], s: .7 } : { c: C.enduit, t: enduit, s: .55 + g() * .4 }) : { c: g() < .4 ? C.parpaing : C.enduit, t: mul(enduit, .85), s: .9 };
  const volet = VOLETS[Math.floor(g() * VOLETS.length)], toitM = matiereToit(col, g), bord = { c: C.bois, t: g() < .5 ? [.72, .70, .66] : [.42, .32, .26] }, vide = g() < .34, battants = g() < .62, japon = grand && !collectif && g() < .075;
  const y = b.y, Fs = [];
  for (const q of rects) { const [u0, v0, u1, v1, t, he, hr] = q, K = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => R.xz(...p)); for (let k = 0; k < 4; k++) { const F = new Face(K[k], K[(k + 1) % 4], y); F.q = q; F.k = k; Fs.push(F); } }
  if (!rects.length) for (let k = 0; k < b.r.length; k++) { const F = new Face(b.r[k], b.r[(k + 1) % b.r.length], y); F.q = [0, 0, 0, 0, 'p', b.h, b.h]; Fs.push(F); }
  // ouvertures, une fois pour toutes (le détail proche et le lointain doivent coïncider)
  let porteF = null, dm = 1e9;
  for (const F of Fs) { F.O = []; F.dehors = (u) => { const [x, z] = F.xz(u, .9); return M.zone(x, z) !== 7 && !rects.some((q) => q !== F.q && dansRect(R, q, x, z)); }; const [x, z] = F.xz(F.L / 2, 1); F.route = routeDe(x, z, F.nx, F.nz); if (F.L > 2.4 && F.route < dm && F.dehors(F.L / 2)) { dm = F.route; porteF = F; } }
  for (const F of Fs) {
    const he = F.q[5], L = F.L, et = he > 7.4 ? 3 : he > 4.7 ? 2 : 1, H = he / et;
    if (!grand) { if (F === porteF && L > 2.3) { const n = Math.max(1, Math.floor(L / 3)), l = Math.min(2.5, L / n - .4), h = Math.min(2.15, he - .3); for (let k = 0; k < n; k++) { const u = L * (k + .5) / n; if (F.dehors(u)) F.O.push({ u: u - l / 2, v: .02, l, h, r: .14, A: g() < .6 ? 'garage0' : 'garage1', t: mul([1, 1, 1], .55 + g() * .4), e: 0 }); } } continue; }
    if (L < 2.2) continue; const n = Math.max(1, Math.floor((L - .5) / (collectif ? 2.7 : 3.05))), pas = L / n, lf = Math.min(pas - .9, F.k % 2 && n === 1 ? 1.0 : 1.05 + g() * .35), po = F === porteF ? Math.floor(g() * n) : -1, ga = F === porteF && !collectif && n > 1 && g() < .4 ? (po + 1) % n : -1;
    if (lf < .5) continue; const pignonAveugle = F.route > 60 && g() < .3;
    for (let e = 0; e < et; e++) for (let k = 0; k < n; k++) {
      const u = pas * (k + .5); if (!F.dehors(u)) continue;
      if (!e && k === po) { F.O.push({ u: u - .5, v: .16, l: 1.0, h: 2.12, r: .2, A: 'porte' + Math.floor(g() * 3), e: vide ? 0 : .9, porte: 1, t: [1, 1, 1] }); continue; }
      if (!e && k === ga) { const l = Math.min(2.45, pas - .3); F.O.push({ u: u - l / 2, v: .03, l, h: 2.1, r: .18, A: 'garage' + (g() < .7 ? 0 : 1), t: mul([1, .98, .94], .7 + g() * .3), e: 0, gar: 1 }); continue; }
      if (pignonAveugle || g() < .13) continue; const lit = !vide && g() < .36, h = Math.min(1.28, H - 1.25), ferme = !lit && g() < .4; if (h < .5) continue;
      F.O.push({ u: u - lf / 2, v: e * H + Math.min(1.0, H - h - .3), l: lf, h, r: .17, A: lit ? LIT[Math.floor(g() * LIT.length)] : ferme ? 'fen13' : NOIR[Math.floor(g() * NOIR.length)], e: lit ? .55 + g() * .45 : 0, f: 0, ferme, fen: 1, t: ferme ? volet : [1, 1, 1] });
      const o = F.O[F.O.length - 1]; if (o.A === 'fen6') o.f = 1;
    }
    if (F.q[4][0] === 'u' && F.k % 2 && F.q[6] - he > 2.1 && F.dehors(L / 2)) F.gren = { u: L / 2 - .42, v: he + .3, l: .84, h: .95, r: .12, A: !vide && g() < .3 ? 'fen2' : 'fen10', e: .7 };
    if (F.q[4][0] === 'v' && !(F.k % 2) && F.q[6] - he > 2.1 && F.dehors(L / 2)) F.gren = { u: L / 2 - .42, v: he + .3, l: .84, h: .95, r: .12, A: !vide && g() < .3 ? 'fen2' : 'fen10', e: .7 };
  }
  const chem = grand && rects.length && g() < .8 ? { r: g(), s: g() < .5 ? -1 : 1, deux: g() < .3, b: g() < .6 } : null, velux = g() < .3 && rects.length ? [g(), g()] : null, haut = Math.max(b.h, ...rects.map((q) => q[6]));
  if (porteF && !vide && grand && g() < .5) { const o = porteF.O.find((o) => o.porte); if (o) { const [x, , z] = porteF.pt(o.u + .5, 0, .5); ctx.ajouterLumiere({ x, y: y + 2.35, z, couleur: japon ? 0xff7a30 : 0xffa552, portee: 7, intensite: .55, vacille: japon ? .5 : 0, source: 'maisons' }); } }
  M.collisions.polygone(b.r, y - 2, y + b.h);

  return (T, V, fin) => {
    const socle = { ...mur, c: C.beton, t: [.62, .60, .57], s: 1 };
    for (const F of Fs) {
      const [, , , , t, he, hr] = F.q, O = F.gren ? F.O : F.O; F.percer(T, 0, fin ? .32 : -1.2, F.L, he, mur, O, fin); if (fin) F.boite(T, -.03, -1.4, 0, F.L + .03, .32, .035, socle, 'fgdh');
      // pignons
      const G = t[0] === 'u' && F.k % 2 || t[0] === 'v' && !(F.k % 2), P = (t === 'su' || t === 'su-') && F.k % 2 || (t === 'sv' || t === 'sv-') && !(F.k % 2), ph = (t === 'su' && F.k === 2) || (t === 'su-' && F.k === 0) || (t === 'sv' && F.k === 1) || (t === 'sv-' && F.k === 3);
      if (G) { const m = { ...mur, H: hr, ao: [1, .8] }; T.quad(F.pt(0, he), F.pt(F.L, he), F.pt(F.L / 2, hr - .06), F.pt(F.L / 2, hr - .06), m, 0, he, F.L, hr); const k = (T.n - 1) * 8; T.u[k + 4] = T.u[k + 6] = F.L / 2; if (F.gren) { F.image(T, F.gren.u, F.gren.v, F.gren.u + F.gren.l, F.gren.v + F.gren.h, .03, F.gren.A, F.gren); if (fin) F.boite(T, F.gren.u - .06, F.gren.v - .07, 0, F.gren.u + F.gren.l + .06, F.gren.v, .1, { c: C.beton, t: [.7, .68, .64] }, 'fgdh'); } }
      if (P) { const g0 = (t === 'su') === (F.k === 1) && t[1] === 'u' || t[1] === 'v' && (t === 'sv') === (F.k === 2); const m = { ...mur, H: hr }, a = F.pt(g0 ? F.L : 0, hr); g0 ? T.quad(F.pt(0, he), F.pt(F.L, he), a, a, m, 0, he, F.L, hr) : T.quad(F.pt(0, he), F.pt(F.L, he), a, a, m, 0, he, F.L, hr); }
      if (ph && hr > he + .05) F.rect(T, 0, he, F.L, hr, 0, { ...mur, H: hr });
      if (!fin) continue;
      for (const o of F.O) {
        const x0 = o.u, x1 = o.u + o.l, y0 = o.v, y1 = o.v + o.h;
        if (o.fen) {
          F.boite(T, x0 - .08, y0 - .08, 0, x1 + .08, y0, .13, { c: C.beton, t: [.74, .71, .66] }, 'fgdhb');
          if (battants && !o.ferme) for (const s of [0, 1]) { const w = Math.min(.62, o.l / 2 + .02), a = s ? x1 + .02 : x0 - w - .02; F.boite(T, a, y0 - .02, .01, a + w, y1 + .02, .055, { c: C.bois, t: mul(volet, 1.15) }, 'fgdh'); }
          else if (!battants) F.boite(T, x0, y1 - .02, -.14, x1, y1 + .001, -.01, { c: C.zinc, t: [.6, .6, .6] }, 'fb');
        }
        if (o.porte) {
          F.boite(T, x0 - .35, -.5, 0, x1 + .35, .15, .95, { c: C.beton, t: [.58, .56, .53], s: .4, H: 9 }, 'fgdh'); F.boite(T, x0 - .35, -.5, .95, x1 + .35, -.02, 1.3, { c: C.beton, t: [.52, .5, .48] }, 'fgdh');
          if (japon) auvent(T, F, x0 - .7, x1 + .7, y1 + .85, 1.35, { fin }); else F.boite(T, x0 - .28, y1 + .17, 0, x1 + .28, y1 + .27, .85, { c: C.zinc, t: [.36, .37, .40] }, 'fgdhb');
          F.boite(T, x1 + .16, y1 - .35, 0, x1 + .28, y1 - .13, .13, { c: C.beton, t: [1, .72, .42], e: vide ? 0 : 1 }, 'fgdhb');
        }
      }
      if (F.L > 3 && he > 2.6 && (F.k === 0 || F.k === 2)) F.boite(T, .06, -.2, .03, .15, he - .05, .12, { c: C.zinc, t: [.42, .43, .46] }, 'fgd');
    }
    for (const q of rects) toit(T, R, q, q[6] - q[5] > .3 || q[4] !== 'p' ? toitM : toitM, { y, fin, bord, plat: { c: C.gravier, t: [.55, .53, .52] }, debord: grand ? .42 : .2 });
    if (!rects.length) for (const F of Fs) { const a = F.pt(0, b.h), c = F.pt(F.L, b.h); T.sol(a, c, [cx, y + b.h, cz], { c: C.gravier, t: [.55, .53, .52] }); }
    if (chem) { const q = rects[0], lu = q[4][0] !== 'v', a = lu ? q[0] : q[1], z = lu ? q[2] : q[3], pos = [a + (z - a) * (.18 + .1 * chem.r), chem.deux && a + (z - a) * .82], mm = lu ? (q[1] + q[3]) / 2 : (q[0] + q[2]) / 2; for (const c of pos) if (c) souche(T, R, lu ? c : mm + chem.s * .5, lu ? mm + chem.s * .5 : c, y + q[6] - .9, y + q[6] + .75, chem.b ? { c: C.brique, t: [.8, .62, .55] } : { ...mur, s: 0 }, fin); }
    if (velux && fin && rects[0][4] === 'u' && rects[0][6] - rects[0][5] > 1.5) { const [u0, v0, u1, v1, , he, hr] = rects[0], u = u0 + (u1 - u0) * (.25 + .5 * velux[0]), W = (v1 - v0) / 2, k = (hr - he) / W, s = velux[1] < .5 ? 1 : -1, vm = (v0 + v1) / 2, f = (a, r) => R.p(a, vm + s * W * r, y + hr - k * W * r + .09), p = [f(u - .4, .62), f(u + .4, .62), f(u + .4, .34), f(u - .4, .34)]; s > 0 ? T.quad(p[0], p[1], p[2], p[3], { c: C.atlas, e: vide ? 0 : .8 }, .1885, .8885, .234, .989) : T.quad(p[1], p[0], p[3], p[2], { c: C.atlas, e: vide ? 0 : .8 }, .1885, .8885, .234, .989); }
  };
}
const dansRect = (R, q, x, z) => { const dx = x - R.cx, dz = z - R.cz, u = dx * R.c + dz * R.s, v = -dx * R.s + dz * R.c; return u > q[0] - .1 && u < q[2] + .1 && v > q[1] - .1 && v < q[3] + .1; };
function souche(T, R, u, v, y0, y1, m, fin) { const a = .3, b = .42, K = [R.xz(u - b, v - a), R.xz(u + b, v - a), R.xz(u + b, v + a), R.xz(u - b, v + a)]; for (let k = 0; k < 4; k++) { const F = new Face(K[k], K[(k + 1) % 4], y0); F.rect(T, 0, 0, F.L, y1 - y0, 0, m); if (fin) F.boite(T, -.05, y1 - y0 - .12, 0, F.L + .05, y1 - y0, .06, { c: C.beton, t: [.6, .57, .53] }, 'fbh'); } T.metres([K[3][0], y1, K[3][1]], [K[2][0], y1, K[2][1]], [K[1][0], y1, K[1][1]], [K[0][0], y1, K[0][1]], { c: C.beton, t: [.3, .28, .27] }); if (fin) for (const s of [-.2, .2]) { const p = R.xz(u + s, v), r = .09; const Q = [[p[0] - r, p[1] - r], [p[0] + r, p[1] - r], [p[0] + r, p[1] + r], [p[0] - r, p[1] + r]]; for (let k = 0; k < 4; k++) new Face(Q[k], Q[(k + 1) % 4], y1).rect(T, 0, 0, r * 2, .3, 0, { c: C.brique, t: [.75, .45, .33] }); } }

// ---- clôtures : bords de parcelle côté rue et séparations
const MURS = ['#cbbfa9', '#bdb3a4', '#d5ccbb', '#a89f92', '#c3ad8f'].map(hex);
export function cloture(ctx, s, sep) {
  const M = ctx.monde, [x0, z0, x1, z1, parc = 0, principal = 0] = s, L = Math.hypot(x1 - x0, z1 - z0), g = hasard(Math.round((x0 + x1) * 31 + (z0 - z1) * 17) + 9), gp = hasard(parc + 5), type = sep ? (g() < .4 ? 'haie' : g() < .55 ? 'plaques' : 'grillage') : ['grille', 'plein', 'haie', 'grille', 'bois', 'murhaie', 'plein', 'haie'][Math.floor(gp() * 8)], c = MURS[Math.floor(gp() * MURS.length)], hp = 1.5 + gp() * .4, vol = VOLETS[Math.floor(gp() * VOLETS.length)];
  const tr = [], portail = principal && L > 6 ? { a: Math.min(L - 4.4, 1 + gp() * (L - 5.4)), l: 3 } : null, n = Math.max(1, Math.ceil(L / 5)), P = (u) => [x0 + (x1 - x0) * u / L, z0 + (z1 - z0) * u / L];
  const add = (a, b) => { const k = Math.max(1, Math.round((b - a) / (L / n))); for (let i = 0; i < k; i++) tr.push([a + (b - a) * i / k, a + (b - a) * (i + 1) / k]); };
  if (portail) { add(0, portail.a); add(portail.a + portail.l, L); } else add(0, L);
  M.collisions.mur(x0, z0, x1, z1, -1e3, 1e3); const Y = (u) => { const [x, z] = P(u); return M.hauteurTerrain(x, z); }, TR = tr.filter((t) => t[1] - t[0] > .15).map(([a, b]) => [P(a), P(b), Y(a), Y(b), b - a]), PO = portail && [P(portail.a), P(portail.a + portail.l), Y(portail.a), Y(portail.a + portail.l)];
  return (T, V, fin) => {
    const pan = (t, h0, h1, e, m, haut = true) => { const [p, q, ya, yb, l] = t, nx = -(q[1] - p[1]) / l * e, nz = (q[0] - p[0]) / l * e, K = (r, y, s) => [r[0] + nx * s, y, r[1] + nz * s], mm = { ...m, H: m.H ?? h1 }; const Q = (a, b, c, d) => T.quad(a, b, c, d, mm, 0, h0, l, h1); Q(K(q, yb + h0, -1), K(p, ya + h0, -1), K(p, ya + h1, -1), K(q, yb + h1, -1)); Q(K(p, ya + h0, 1), K(q, yb + h0, 1), K(q, yb + h1, 1), K(p, ya + h1, 1)); if (haut) T.metres(K(p, ya + h1, 1), K(q, yb + h1, 1), K(q, yb + h1, -1), K(p, ya + h1, -1), { ...mm, s: 0 }); };
    const barres = (t, h0, h1, tt, pas, b) => { const [p, q, ya, yb, l] = t; if (V) V.quad([p[0], ya + h0, p[1]], [q[0], yb + h0, q[1]], [q[0], yb + h1, q[1]], [p[0], ya + h1, p[1]], { c: 2, t: tt, H: pas * 10, s: b, e: 1 }, 0, 0, l, h1 - h0); };
    const murM = { c: C.enduit, t: c, s: .9 }, haieM = (k) => ({ c: C.haie, t: [k * .95, k, k * .9], ao: [.45, 1] });
    for (const t of TR) {
      if (type === 'plein') { pan(t, -.4, hp, .09, murM); if (fin) pan(t, hp, hp + .06, .14, { c: C.tuile, t: [.75, .5, .42] }); }
      else if (type === 'plaques') { pan(t, -.4, 1.75, .03, { c: C.beton, t: [.62, .6, .57], s: .9 }); }
      else if (type === 'haie') pan(t, -.1, hp + .25, .32, haieM(.8 + g() * .2));
      else if (type === 'bois') pan(t, .05, hp, .025, { c: C.bois, t: [.86, .8, .74], s: .5 });
      else if (type === 'grillage') { if (fin) { barres(t, 0, 1.5, [.25, .33, .28], .05, .08); } }
      else { pan(t, -.4, .78, .1, murM); if (fin) pan(t, .78, .85, .14, { c: C.beton, t: [.66, .62, .57] }); if (type === 'murhaie') pan(t, .8, 1.9, .24, haieM(.85)); else if (fin) { barres(t, .85, hp + .1, mul(vol, .8), .12, .18); pan(t, hp + .02, hp + .06, .02, { c: C.zinc, t: mul(vol, .9) }); } }
    }
    if (PO) { const [p, q, ya, yb] = PO, t = [p, q, ya, yb, Math.hypot(q[0] - p[0], q[1] - p[1])], y = Math.max(ya, yb), l = t[4], dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; pan([p, q, y, y, l], .08, 1.55, .03, { c: gp.k ? C.bois : C.bardage, t: mul(vol, .95) }, false); if (fin) for (const r of [p, q]) { const K = [[-.17, -.17], [.17, -.17], [.17, .17], [-.17, .17]].map(([a, b]) => [r[0] + dx * a - dz * b, r[1] + dz * a + dx * b]); for (let k = 0; k < 4; k++) { const F = new Face(K[k], K[(k + 1) % 4], y - .4); F.rect(T, 0, 0, F.L, 2.2, 0, { ...murM, H: 2.2 }); } K.reverse(); T.metres([K[0][0], y + 1.8, K[0][1]], [K[1][0], y + 1.8, K[1][1]], [K[2][0], y + 1.8, K[2][1]], [K[3][0], y + 1.8, K[3][1]], { c: C.beton, t: [.6, .57, .52] }); } }
  };
}
