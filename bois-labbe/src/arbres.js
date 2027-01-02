// Arbres réels du quartier (relevé laser + photos) : modèles proches, imposteurs au loin, herbe et feuilles.
import * as THREE from 'three';
import { chargerTextures, matiereArbre, matiereOmbre } from './arbres-matieres.js';
import { cuire, imposteurs } from './arbres-imposteurs.js';
import { herbe, litiere, chute } from './arbres-sol.js';

function lireModeles(buf) {
  const n = new DataView(buf).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), B = 4 + n;
  for (const e of J) e.geo = [0, 1].map((k) => {
    const { o, v, i } = e['n' + k], P = new Int16Array(buf, B + o[0], v * 3), N = new Int8Array(buf, B + o[1], v * 3), U = new Uint16Array(buf, B + o[2], v * 2), X = new Uint8Array(buf, B + o[3], v * 4), p = new Float32Array(v * 3), u = new Float32Array(v * 2), s = e['k' + k];
    for (let j = 0; j < v * 3; j++) p[j] = P[j] * s;
    for (let j = 0; j < v; j++) { const bois = X[j * 4 + 1] > 0; for (const q of [0, 1]) u[j * 2 + q] = bois ? U[j * 2 + q] / 2048 - 1 : U[j * 2 + q] / 65535; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('extra', new THREE.BufferAttribute(X, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, B + o[4], i), 1)); return g;
  });
  return J;
}
// Corde de paille et papiers blancs autour de l'arbre sacré
function corde(ctx, t) {
  const R = 1.32, g = new THREE.Group(), paille = new THREE.MeshStandardMaterial({ color: 0xb08a4e, roughness: 1 }), papier = new THREE.MeshStandardMaterial({ color: 0xe9dcc3, roughness: .9, side: THREE.DoubleSide });
  for (const d of [0, 2.094, 4.189]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => { const a = i / 90 * 6.2832, b = a * 15 + d, r = R + Math.cos(b) * .06; return new THREE.Vector3(Math.cos(a) * r, Math.sin(b) * .06 - .05 * Math.cos(a * 2), Math.sin(a) * r); }), true); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 260, .062, 5, true), paille); m.castShadow = true; g.add(m); }
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.2832 + .3, p = [], ix = []; for (let j = 0; j < 4; j++) { const o = (j % 2 ? .07 : -.05), y = -.06 - j * .13, n = p.length / 3; p.push(o - .075, y, 0, o + .075, y, 0, o - .075, y - .15, .02, o + .075, y - .15, .02); ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setIndex(ix); h.computeVertexNormals(); const m = new THREE.Mesh(h, papier); m.position.set(Math.cos(a) * (R + .13), 0, Math.sin(a) * (R + .13)); m.rotation.y = Math.PI / 2 - a; g.add(m); }
  g.position.set(t.x, t.y + 1.75, t.z); ctx.scene.add(g);
}

export async function creer(ctx) {
  const M = ctx.monde, nq = ctx.q.nom, [bm, bp, tex] = await Promise.all([ctx.charge.binaire('models/arbres-modeles.bin'), ctx.charge.binaire('data/arbres-places.bin'), chargerTextures(ctx)]);
  const J = lireModeles(bm), D = new DataView(bp), arbres = [];
  for (let i = 0; i < bp.byteLength / 12; i++) {
    const o = i * 12, x = D.getInt16(o, true) / 20, z = D.getInt16(o + 2, true) / 20, h = D.getUint8(o + 4) / 6, r = D.getUint8(o + 5) / 16, m = D.getUint8(o + 6), e = J[m], c = [8, 9, 10].map((k) => (D.getUint8(o + k) / 255) ** 2);
    const sy = Math.min(Math.max(h / e.H, .45), 1.6), sx = Math.min(Math.max(r / e.boite[2], sy * .6), sy * 1.45), t = { i, x, z, y: M.hauteur(x, z) - .05, h, r, m, nom: e.nom, sx, sy, rot: D.getUint8(o + 7) / 255 * 6.2832, c: new THREE.Color(...c), w: Math.min(Math.max(h / 10, .6), 2) ** .7, feuillu: m < 14 || m === 21 || m === 22 || m === 27 };
    arbres.push(t); if (t.nom !== 'buisson') M.collisions.cercle(x, z, t.nom === 'sacre' ? 1.25 : t.nom.startsWith('vieux') ? .75 : Math.max(.12, h * .021), t.y - 2, t.y + 3);
  }
  const C = 50, grille = new Map(); for (const t of arbres) { const k = Math.floor(t.x / C) + ',' + Math.floor(t.z / C); (grille.get(k) || grille.set(k, []).get(k)).push(t); }
  const REG = { bas: [16, 42, 40e3, 110], moyen: [30, 68, 120e3, 210], haut: [48, 115, 380e3, 480] }[nq], boites = J.map((e) => e.boite);
  const U = { uNiveaux: { value: new THREE.Vector4() }, uOeil: { value: new THREE.Vector3(1e6, 0, 0) }, uContre: { value: 2.2 } };
  const loin = imposteurs(ctx, cuire(ctx, tex, J.map((e) => e.geo[0]), boites), boites, arbres, U); ctx.scene.add(loin);
  const lot = (k, max) => { const L = J.map((e) => e.geo[k]), b = new THREE.BatchedMesh(max, L.reduce((s, g) => s + g.attributes.position.count, 0), L.reduce((s, g) => s + g.index.count, 0), matiereArbre(ctx, tex, k, U)), ids = L.map((g) => b.addGeometry(g)); for (let i = 0; i < max; i++) { const s = b.addInstance(ids[0]); b.setColorAt(s, new THREE.Vector4(1, 1, 1, 1)); b.setVisibleAt(s, false); } b.frustumCulled = false; b.receiveShadow = true; b.name = 'arbres-' + k; ctx.scene.add(b); return { b, ids, max, n: 0 }; };
  const L0 = lot(0, 110), L1 = lot(1, REG[3]); L1.b.castShadow = true; L1.b.customDepthMaterial = matiereOmbre(ctx, tex);
  const H = herbe(ctx), F = litiere(ctx, tex), V = chute(ctx, tex), sac = arbres.find((t) => t.nom === 'sacre'); if (sac) corde(ctx, sac);
  const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), v4 = new THREE.Vector4(), avant = new THREE.Vector3(1e6, 0, 0);
  const poser = (l, T) => { T.forEach((t, i) => { l.b.setMatrixAt(i, mt.compose(p3.set(t.x, t.y, t.z), qt.setFromAxisAngle(Y, t.rot), s3.set(t.sx, t.sy, t.sx))); l.b.setGeometryIdAt(i, l.ids[t.m]); l.b.setColorAt(i, v4.set(t.c.r, t.c.g, t.c.b, t.w)); l.b.setVisibleAt(i, true); }); for (let i = T.length; i < l.n; i++) l.b.setVisibleAt(i, false); l.n = T.length; };
  const trier = (c) => {
    if (Math.hypot(c.x - avant.x, c.z - avant.z) < 2.5) return; avant.copy(c); const R = REG[1] * 1.65 + 6, T = [];
    for (let a = Math.floor((c.x - R) / C); a <= Math.floor((c.x + R) / C); a++) for (let b = Math.floor((c.z - R) / C); b <= Math.floor((c.z + R) / C); b++) for (const t of grille.get(a + ',' + b) || []) { t.d = Math.hypot(t.x - c.x, t.z - c.z); t.e = t.d / t.w; if (t.e < REG[1] + 5) T.push(t); }
    T.sort((a, b) => a.e - b.e); let d1 = REG[1], d0 = REG[0]; if (T.length > L1.max) { d1 = T[L1.max].e - 4; T.length = L1.max; }
    let tri = 0, k = 0; while (k < T.length && k < L0.max && T[k].e < REG[0] + 5) { tri += J[T[k].m].n0.i / 3; if (tri > REG[2]) break; k++; } if (k < T.length) d0 = Math.min(d0, Math.max(T[k].e - 3, 6)); d1 = Math.max(d1, d0 + 6);
    U.uNiveaux.value.set(d0 * .85, d0, d1 * .92, d1); poser(L0, T.slice(0, k)); poser(L1, T); const f = T.filter((t) => t.feuillu).sort((a, b) => a.d - b.d); F.maj(f); V.maj(f.filter((t) => t.c.r > t.c.g * 1.05));
  };
  const suivre = (c) => { U.uOeil.value.copy(c); trier(c); H.maj(c); };
  loin.onBeforeRender = (r, s, c) => { if (c === ctx.camera) suivre(c.position); };
  return { arbres, reglages: U, maj() { suivre(ctx.camera.position); } };
}
