// Pièces du mobilier : petites géométries fusionnées, une seule matière (couleur par sommet + atlas).
import * as THREE from 'three';
const { Matrix4, Vector3, Quaternion, Color, Euler } = THREE, A = 2048, Y = new Vector3(0, 1, 0), m4 = new Matrix4(), n3 = new THREE.Matrix3(), v = new Vector3(), q = new Quaternion();
export class Forme {
  constructor(cases) { this.cases = cases; this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; }
  // o : r rugosité, m métal, e lumière propre, case (atlas), uv [u,v] fixe, a opacité, sale
  pose(g, mat, col = 0xffffff, o = {}) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, b = this.p.length / 3, c = new Color(col), k = o.case && this.cases[o.case]; n3.getNormalMatrix(mat);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(mat); this.p.push(v.x, v.y, v.z); const s = (o.sale ?? 1) * .4 * Math.max(0, 1 - v.y / .7), f = 1 - s;
      this.c.push(c.r * f, c.g * f * (1 - s * .06), c.b * f * (1 - s * .18), o.a ?? 1); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); this.n.push(v.x, v.y, v.z); this.m.push(o.r ?? .5, o.m ?? 0, o.e ?? 0);
      if (o.uvs) this.u.push(o.uvs[i * 2], o.uvs[i * 2 + 1]); else if (k) this.u.push((k[0] + .5 + U.getX(i) * (k[2] - 1)) / A, 1 - (k[1] + .5 + (1 - U.getY(i)) * (k[3] - 1)) / A); else this.u.push(...(o.uv || [.016, .984]));
    }
    if (g.index) for (const i of g.index.array) this.i.push(b + i); else for (let i = 0; i < P.count; i++) this.i.push(b + i);
    return this;
  }
  boite(x, y, z, l, h, p, col, o = {}) { return this.pose(new THREE.BoxGeometry(l, h, p), m4.compose(new Vector3(x, y, z), q.setFromEuler(new Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new Vector3(1, 1, 1)), col, o); }
  tube(a, b, r0, r1, seg, col, o = {}) { const d = new Vector3().subVectors(b, a), l = d.length(); return this.pose(new THREE.CylinderGeometry(r1, r0, l, seg, 1, !o.plein), m4.compose(new Vector3().addVectors(a, b).multiplyScalar(.5), q.setFromUnitVectors(Y, d.normalize()), new Vector3(1, 1, 1)), col, o); }
  boule(x, y, z, r, s, col, o = {}) { return this.pose(new THREE.SphereGeometry(r, s, Math.max(4, s >> 1), 0, 6.2832, 0, o.demi ? 1.5708 : 3.1416), m4.compose(new Vector3(x, y, z), q.identity(), new Vector3(1, o.sy || 1, 1)), col, o); }
  tore(x, y, z, R, r, col, o = {}) { return this.pose(new THREE.TorusGeometry(R, r, 5, o.s || 12), m4.compose(new Vector3(x, y, z), q.setFromEuler(new Euler(o.rx || 0, 0, 0)), new Vector3(1, 1, 1)), col, o); }
  face(cas, x, y, z, l, h, o = {}) { // panneau vers +z, dos en option (même case ou gris)
    const g = o.g || new THREE.PlaneGeometry(1, 1), s = new Vector3(l, h, 1);
    this.pose(g, m4.compose(new Vector3(x, y, z), q.setFromEuler(new Euler(o.rx || 0, o.ry || 0, 0)), s), o.col ?? 0xffffff, { ...o, case: cas });
    if (o.dos !== undefined) { const e = o.ep || .012, a = o.ry || 0; this.pose(g, m4.compose(new Vector3(x - Math.sin(a) * e, y, z - Math.cos(a) * e), q.setFromEuler(new Euler(0, a + Math.PI, 0)), s), o.dos ? 0xffffff : 0x5a5d60, { ...o, e: o.dos ? o.e : 0, case: o.dos || undefined }); }
    return this;
  }
  ajoute(f, mat) { // autre forme déjà faite, déplacée
    const b = this.p.length / 3; n3.getNormalMatrix(mat);
    for (let i = 0; i < f.p.length; i += 3) { v.set(f.p[i], f.p[i + 1], f.p[i + 2]).applyMatrix4(mat); this.p.push(v.x, v.y, v.z); v.set(f.n[i], f.n[i + 1], f.n[i + 2]).applyMatrix3(n3); this.n.push(v.x, v.y, v.z); }
    for (const k of 'ucm') for (let i = 0; i < f[k].length; i++) this[k].push(f[k][i]);
    for (const i of f.i) this.i.push(b + i); return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), a = (n, t, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(t, k, norm));
    a('position', new Float32Array(this.p), 3); a('normal', new Int8Array(this.n.map((x) => Math.round(x * 127))), 3, true); a('uv', new Float32Array(this.u), 2); a('color', new Uint8Array(this.c.map((x) => Math.round(Math.min(1, x) * 255))), 4, true); a('aMat', new Float32Array(this.m), 3);
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g;
  }
}
const V = (x, y, z) => new Vector3(x, y, z), NOIR = 0x1b1e23, GRIS = 0x4a4e52, ZINC = 0x8a8f92, FER = { r: .42, m: .75 };

export function barriere(C, fin) {
  const f = new Forme(C), c = 0xffffff, o = { r: .4, m: .35 };
  for (const s of [-1, 1]) f.boite(s * .92, .5, 0, .05, 1.04, .05, c, o);
  f.boite(0, .995, 0, 1.92, .05, .055, c, o);
  if (!fin) { f.boite(0, .86, 0, 1.8, .03, .03, c, o).boite(0, .13, 0, 1.8, .05, .03, c, o); for (const s of [-1, 1]) f.boite(0, .5, 0, 1.72, .03, .02, c, { ...o, rz: s * .4 }); return f.tube(V(0, .5, -.02), V(0, .5, .02), .09, .09, 6, c, { ...o, plein: 1 }).geo(); }
  f.boite(0, .86, 0, 1.8, .03, .03, c, o).boite(0, .18, 0, 1.8, .03, .03, c, o).boite(0, .07, 0, 1.8, .03, .03, c, o);
  for (const s of [-1, 1]) { f.boite(s * .8, .52, 0, .025, .68, .025, c, o); f.boite(0, .52, 0, 1.72, .026, .022, c, { ...o, rz: s * .405 }); f.boule(s * .92, 1.04, 0, .032, 8, c, { ...o, demi: 1 }); }
  for (const x of [-.6, 0, .6]) f.tore(x, .925, 0, .04, .008, c, o); for (const x of [-.45, .45]) f.tore(x, .125, 0, .036, .008, c, { ...o, s: 9 });
  return f.tube(V(0, .52, -.022), V(0, .52, .022), .1, .1, 18, c, { ...o, plein: 1 }).tore(0, .52, 0, .1, .014, c, { ...o, s: 18 }).geo();
}
export function potelet(C, fin) {
  const f = new Forme(C), s = fin ? 10 : 5, o = { r: .38, m: .3 }; f.tube(V(0, -.05, 0), V(0, 1, 0), .038, .038, s, 0x8a8a8a, o);
  if (fin) f.tube(V(0, 0, 0), V(0, .05, 0), .075, .05, 10, 0x707070, { ...o, plein: 1 }).tore(0, .8, 0, .042, .01, 0x9a9a9a, { ...o, rx: 1.5708, s: 10 }).tube(V(0, .98, 0), V(0, 1.03, 0), .055, .03, 10, 0x9a9a9a, { ...o, plein: 1 });
  return f.boule(0, 1.08, 0, .066, fin ? 12 : 6, 0xffffff, { r: .3 }).geo();
}
export const sphere = (C) => new Forme(C).boule(0, -.03, 0, .27, 14, 0x9c968a, { demi: 1, r: .85, sy: 1.15 }).geo();
// lampadaires : 0 bas de place, 1 mât courbé à vasque plate, 2 mât d'avenue à crosse
export const HAUT = [[0, 3.95], [1.12, 7.95], [1.85, 9.15]];
export function lampe(C, t, fin) {
  const f = new Forme(C), s = fin ? 9 : 5, o = { r: .4, m: .5 }, L = { r: .3, e: 9, sale: 0 }, c = [0x23272b, 0x1a1d21, 0x565c5e][t], or = 0xffa04a;
  if (fin) f.boite(0, .02, 0, .34, .06, .34, GRIS, FER).tube(V(0, 0, 0), V(0, .85, 0), .095 + .02 * t, .08 + .02 * t, s, c, o).boite(-.09 - .02 * t, .55, 0, .02, .34, .1, 0x0c0d0f, o);
  if (t === 0) { f.tube(V(0, 0, 0), V(0, 3.9, 0), .06, .045, s, c, o); f.tube(V(0, 3.9, 0), V(0, 4.02, 0), .05, .16, s, c, o).tube(V(0, 4.12, 0), V(0, 4.32, 0), .36, .06, fin ? 18 : 7, c, o).tube(V(0, 4.12, 0), V(0, 4.02, 0), .3, .2, fin ? 16 : 6, or, L).tube(V(0, 4.1, 0), V(0, 4.13, 0), .37, .37, fin ? 18 : 7, c, { ...o, plein: 1 }); }
  else if (t === 1) {
    const P = (k) => V(1.0 * k * k * k - .22 * Math.sin(Math.PI * k), 7.9 * k, 0), n = fin ? 7 : 3; for (let i = 0; i < n; i++) f.tube(P(i / n), P((i + 1) / n), .085 - .045 * i / n, .085 - .045 * (i + 1) / n, s, c, o);
    for (const z of fin ? [-.3, .3] : [0]) f.tube(V(.93, 7.65, 0), V(1.12, 8.08, z), .018, .018, 5, c, o);
    f.tube(V(1.12, 8.06, 0), V(1.12, 8.14, 0), .46, .4, fin ? 22 : 7, c, { ...o, plein: 1 }).tube(V(1.12, 8.045, 0), V(1.12, 8.06, 0), .33, .36, fin ? 18 : 6, or, { ...L, plein: 1 });
  } else {
    f.tube(V(0, 0, 0), V(0, 8, 0), .1, .06, s, c, o); const P = (k) => V(1.6 * (1 - Math.cos(k * 1.35)), 8 + 1.35 * Math.sin(k * 1.35), 0), n = fin ? 6 : 2; for (let i = 0; i < n; i++) f.tube(P(i / n), P((i + 1) / n), .05, .045, s, c, o);
    f.boite(1.75, 9.33, 0, .8, .11, .27, c, { ...o, rz: .08 }).boite(1.85, 9.265, 0, .46, .03, .2, or, { ...L, rz: .08 });
    f.tube(V(0, 4.9, 0), V(-.95, 5.35, 0), .035, .03, s, c, o).boite(-1.15, 5.37, 0, .5, .09, .2, c, o).boite(-1.17, 5.31, 0, .3, .03, .15, or, L);
  }
  return f.geo();
}
const tri = (haut) => { const g = new THREE.BufferGeometry(), y0 = haut ? 40 / 512 : 1 - 40 / 512, y1 = haut ? 1 - 30 / 512 : 30 / 512, P = haut ? [[.012, y0], [.988, y0], [.5, y1]] : [[.988, y0], [.012, y0], [.5, y1]]; g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(([x, y]) => [x - .5, y - .5, 0]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flat(), 2)); return g; };
const ROND = new THREE.CircleGeometry(.5, 26), OCTO = new THREE.CircleGeometry(.5, 8, Math.PI / 8), SILH = [ROND, OCTO, tri(0), 0, 0, ROND, tri(1), 0, 0, tri(1), ROND, ROND];
const mat = (f, h, r = .03) => f.tube(V(0, 0, 0), V(0, h, 0), r, r, 8, ZINC, FER).boule(0, h, 0, r, 8, ZINC, { ...FER, demi: 1 });
// pièces fixes, fusionnées par secteur ; v : matière transparente (vitres), p : paramètres
export const FIXES = {
  gros: (f) => f.tube(V(0, 0, 0), V(0, .98, 0), .13, .125, 16, NOIR, { r: .45 }).tube(V(0, .98, 0), V(0, 1.02, 0), .125, .09, 16, NOIR, { r: .4, plein: 1 }).tube(V(0, .8, 0), V(0, .86, 0), .134, .134, 16, 0x9a968a, { r: .5 }),
  cones: (f) => f.tube(V(0, 0, 0), V(0, .12, 0), .36, .34, 18, 0x8d877b, { r: .9 }).tube(V(0, .12, 0), V(0, .78, 0), .32, .14, 18, 0x9a9488, { r: .9, plein: 1 }),
  panneaux: (f, v, [k]) => { mat(f, 2.55); f.boite(0, 2.2, .02, .1, .04, .05, GRIS, FER); f.face('p' + k, 0, 2.2, .05, .64, .64, { g: SILH[k] || undefined, r: .35, dos: 0, sale: 0 }); },
  plaques: (f, v, [a0, n1, a1, n2]) => { const r = (a1 - a0) * Math.PI / 180; mat(f, 2.78, .032); f.face('rue' + n1, 0, 2.55, 0, .72, .395, { r: .22, dos: 'rue' + n1, ep: .02, sale: 0 }); f.face('rue' + n2, 0, 2.12, 0, .72, .395, { ry: r, r: .22, dos: 'rue' + n2, ep: .02, sale: 0 }); },
  arrets: (f, v, [n]) => { mat(f, 2.7, .04); f.boite(0, 2.3, 0, 1.0, .6, .05, 0x12264e, { r: .35 }); for (const s of [0, Math.PI]) f.face('arret' + n, 0, 2.42, s ? -.027 : .027, .96, .18, { ry: s, r: .35, sale: 0 }); f.face('plan', 0, 1.35, .045, .36, .54, { r: .3, dos: 0 }); },
  abribus: (f, v, [n]) => {
    const c = 0x22262b, o = { r: .4, m: .5 }, W = 2.05, U = [.0264, .48], g = { r: .06, a: .2, uv: U, sale: 0 };
    for (const x of [-W, W]) for (const z of [-.72, .3]) f.boite(x, 1.2, z, .07, 2.4, .07, c, o); f.boite(0, 1.2, -.72, .05, 2.4, .05, c, o);
    f.boite(0, 2.46, -.05, 4.5, .1, 1.7, c, o).boite(0, 2.4, -.05, 4.2, .03, 1.4, 0x3a3f45, { r: .7 }).boite(0, 2.375, -.1, 1.6, .03, .1, 0xcfe0ff, { e: 2.6, sale: 0 });
    f.face('arret' + n, 0, 2.47, .802, 1.6, .2, { ry: 0, r: .3, e: .35, sale: 0 }); f.face('arret' + n, 0, 2.47, -.902, 1.6, .2, { ry: Math.PI, r: .3, e: .2, sale: 0 });
    f.boite(-.55, .46, -.45, 2.4, .06, .34, 0x6b5a48, { r: .6 }).boite(-1.5, .22, -.45, .05, .44, .3, c, o).boite(.4, .22, -.45, .05, .44, .3, c, o); f.face('plan', 1.25, 1.45, -.68, .7, 1.04, { r: .3, e: .12, sale: 0 });
    for (const x of [-1.02, 1.02]) { v.pose(new THREE.PlaneGeometry(1.94, 1.95), new Matrix4().makeTranslation(x, 1.28, -.72), 0xb9cfd8, g); f.boite(x, .29, -.72, 1.98, .04, .04, c, o); }
    v.pose(new THREE.PlaneGeometry(.95, 1.95), new Matrix4().makeRotationY(Math.PI / 2).setPosition(-W, 1.28, -.21), 0xb9cfd8, g);
    f.boite(W, 1.2, -.18, .16, 1.95, 1.3, c, o); const a = 'aff' + n % 4; for (const s of [1, -1]) f.face(s > 0 ? a : 'aff' + (n + 1) % 4, W + s * .083, 1.22, -.18, 1.12, 1.66, { ry: s * Math.PI / 2, r: .12, e: .42, sale: 0 });
  },
  bacs: (f, v, [t, tag]) => {
    const c = 0x2a2d2f, o = { r: .55 }, g = new THREE.CylinderGeometry(.7071, .62, 1, 4, 1); g.rotateY(Math.PI / 4); const j = t ? [.56, .92, .6] : [1.22, 1.0, .86], y = t ? .07 : .2;
    f.pose(g, new Matrix4().makeScale(...j).setPosition(0, y + j[1] / 2, 0), c, o).boite(0, y + j[1] + .01, 0, j[0] * 1.04, .06, j[2] * 1.04, c, o).boite(0, y + j[1] + .075, .02, j[0] * 1.03, .07, j[2] * 1.0, 0xc79a10, { r: .42, rx: t ? .06 : .03, sale: 0 }).tube(V(-j[0] * .45, y + j[1] + .02, -j[2] * .56), V(j[0] * .45, y + j[1] + .02, -j[2] * .56), .018, .018, 6, c, o);
    for (const x of [-1, 1]) for (const z of t ? [-1] : [-1, 1]) f.tube(V(x * j[0] * .4 - .025, .1, z * j[2] * .38), V(x * j[0] * .4 + .025, .1, z * j[2] * .38), .1, .1, 12, 0x0d0d0e, { r: .8, plein: 1 }); if (tag) f.face('bar', 0, y + j[1] * .55, j[2] * .477, j[0] * .6, j[0] * .3, { rx: -.06, r: .55, col: 0xc8c8c4 });
  },
  tri: (f, v, [k]) => { const c = [0x1f4a2c, 0x1c3a66, 0x9a7a14][k]; f.boite(0, .06, 0, 1.5, .12, 1.3, 0x55534e, { r: .9 }).boite(0, .82, 0, 1.4, 1.4, 1.2, c, { r: .5 }).boite(0, 1.6, 0, 1.28, .2, 1.05, c, { r: .5 }).boite(0, 1.22, .604, .7, .24, .02, 0x08090a, { r: .4 }).boite(0, .72, .606, .66, .4, .01, 0xc8c4b6, { r: .5 }).tube(V(0, 1.7, -.15), V(0, 1.7, .15), .09, .09, 8, GRIS, FER); },
  postes: (f) => { f.boite(0, .5, 0, .1, 1, .1, GRIS, FER).boite(0, 1.22, 0, .44, .62, .32, 0xc9930f, { r: .4 }).face('poste', 0, 1.22, .163, .42, .58, { r: .4 }); },
  armoires: (f) => { f.boite(0, .06, 0, 1.0, .12, .42, 0x6d685f, { r: .95 }).boite(0, .72, 0, .94, 1.2, .36, 0x70736b, { r: .6 }).boite(0, 1.34, 0, 1.0, .05, .42, 0x5c5f58, { r: .6 }).face('armoire', 0, .72, .183, .92, 1.18, { r: .6 }); },
  corbeilles: (f, v, [k]) => { if (k) return f.tube(V(0, 0, 0), V(0, .95, 0), .025, .025, 6, GRIS, FER).tube(V(.2, .3, 0), V(.2, .92, 0), .15, .2, 12, 0x2b4a36, { r: .5 }).tore(.2, .92, 0, .2, .014, 0x2b4a36, { r: .5, rx: 1.5708 }).tube(V(.2, .34, 0), V(.2, .35, 0), .14, .14, 12, 0x101010, { plein: 1 }); f.boite(-.22, .5, 0, .05, 1, .05, NOIR, { r: .4 }).boite(.22, .5, 0, .05, 1, .05, NOIR, { r: .4 }).tube(V(0, .22, 0), V(0, .84, 0), .18, .2, 14, 0x2c3035, { r: .45, m: .4 }).tube(V(0, .8, 0), V(0, .82, 0), .17, .17, 14, 0x050505, { plein: 1 }).tore(0, .84, 0, .2, .016, NOIR, { r: .4, rx: 1.5708, s: 14 }).tube(V(0, 1.0, 0), V(0, 1.05, 0), .27, .22, 14, NOIR, { r: .4, plein: 1 }); },
  bancs: (f) => { for (const x of [-.72, .72]) f.boite(x, .21, 0, .06, .42, .4, NOIR, { r: .5 }).boite(x, .62, -.22, .05, .5, .05, NOIR, { r: .5, rx: -.18 }); for (const z of [-.15, 0, .15]) f.boite(0, .45, z, 1.8, .045, .12, 0x5e4630, { r: .65 }); for (const y of [.62, .79]) f.boite(0, y, -.2 - (y - .5) * .18, 1.8, .11, .035, 0x5e4630, { r: .65, rx: -.18 }); },
  arceaux: (f) => { for (let i = -1; i < 2; i++) f.tube(V(-.35, 0, i * .8), V(-.35, .8, i * .8), .025, .025, 7, ZINC, FER).tube(V(.35, 0, i * .8), V(.35, .8, i * .8), .025, .025, 7, ZINC, FER).tube(V(-.36, .8, i * .8), V(.36, .8, i * .8), .025, .025, 7, ZINC, FER); },
  feux: (f) => { f.tube(V(0, 0, 0), V(0, 3.1, 0), .06, .05, 10, 0x3c4144, FER).boite(0, 2.72, .13, .28, .86, .2, 0x0b0c0d, { r: .5 }); [[2.98, 0xff2416, 5], [2.72, 0x3a2804, 0], [2.46, 0x06230f, 0]].forEach(([y, c, e]) => { f.face('', 0, y, .235, .19, .19, { g: ROND, col: c, e, r: .3, sale: 0 }).tube(V(0, y, .23), V(0, y + .01, .34), .1, .105, 12, 0x08090a, { r: .6 }); }); f.boite(.13, 1.6, .0, .18, .3, .16, 0x0b0c0d, { r: .5 }); },
  affiches: (f, v, [k, i]) => {
    const c = 0x25292d, o = { r: .4, m: .5 };
    if (k === 1) { f.boite(0, .25, 0, .5, .5, .16, c, o).boite(0, 1.5, 0, 1.34, 2.0, .2, c, o).boite(0, 2.53, 0, 1.4, .07, .24, c, o); f.face('aff' + i % 4, 0, 1.5, .103, 1.16, 1.78, { r: .1, e: .4, sale: 0 }).face('plan', 0, 1.5, -.103, 1.16, 1.78, { ry: Math.PI, r: .1, e: .3, sale: 0 }); }
    else if (k === 0) { for (const x of [-.85, .85]) f.tube(V(x, 0, 0), V(x, 2.25, 0), .04, .04, 8, GRIS, FER); f.boite(0, 1.45, 0, 1.75, 1.3, .06, 0x74706a, { r: .8 }).face('libre', 0, 2.17, .035, 1.6, .2, { r: .6, dos: 'libre', ep: .07 }); [[-.5, 1.42, 3, .04], [.05, 1.5, 0, -.03], [.56, 1.4, 1, .02]].forEach(([x, y, a], j) => { for (const s of [0, Math.PI]) f.face('aff' + (a + (s ? 2 : 0)) % 4, x, y, (s ? -1 : 1) * (.033 + j * .002), .62, .92, { ry: s, r: .75 }); }); }
    else { for (const x of [-1.2, 1.2]) f.boite(x, 1.1, -.06, .1, 2.2, .1, GRIS, FER); f.boite(0, 2.35, 0, 3.4, 2.4, .1, 0x3a3e42, { r: .6 }).face('large', 0, 2.35, .053, 3.2, 2.2, { r: .55 }); f.boite(0, 3.62, .3, 2.4, .04, .05, GRIS, FER).boite(0, 3.6, .32, 1.8, .02, .04, 0xffd9a0, { e: 3 }); }
  },
  jeux: (f, v, [k]) => {
    const J = 0xb08a1c, R = 0x7d1f1c, B = 0x274f6e, o = { r: .45 }, t = (a, b, c, r = .04) => f.tube(V(...a), V(...b), r, r, 7, c, o);
    if (k === 0) { f.tube(V(0, .005, 0), V(0, .02, 0), 3.2, 3.2, 24, 0x4b2a24, { r: .95, plein: 1, sale: 0 }); for (const x of [-.65, .65]) for (const z of [-.6, .6]) f.boite(x, 1.35, z, .1, 2.7, .1, R, o); f.boite(0, 1.2, 0, 1.3, .08, 1.2, 0x5e4630, o); const g = new THREE.ConeGeometry(1.15, .8, 4); g.rotateY(.785); f.pose(g, new Matrix4().makeTranslation(0, 3.05, 0), B, o); f.boite(1.65, .72, 0, 2.3, .04, .5, J, { ...o, rz: -.52 }); for (const z of [-.26, .26]) f.boite(1.65, .82, z, 2.3, .16, .03, J, { ...o, rz: -.52 }); for (let i = 0; i < 5; i++) t([-.95 - .0 - (4 - i) * .08, .22 + i * .22, -.3], [-.95 - (4 - i) * .08, .22 + i * .22, .3], ZINC, .02); for (const z of [-.3, .3]) t([-1.3, 0, z], [-.7, 1.6, z], R, .03); }
    else if (k === 1) { for (const x of [-1.6, 1.6]) { t([x, 0, -.9], [x, 2.3, 0], B); t([x, 0, .9], [x, 2.3, 0], B); } t([-1.65, 2.3, 0], [1.65, 2.3, 0], B, .05); for (const x of [-.75, .75]) { const a = x < 0 ? .16 : -.05, z = Math.sin(a) * 1.8, y = 2.3 - Math.cos(a) * 1.8; for (const s of [-.2, .2]) t([x + s, 2.28, 0], [x + s, y, z], ZINC, .008); f.boite(x, y, z, .46, .04, .2, 0x0c0c0d, { r: .8, rx: -a }); } }
    else if (k === 2) { const n = 10; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const P = (i_, j_) => [Math.cos(i_ * 6.2832 / n) * 1.5 * Math.cos(j_ * .39), 1.55 * Math.sin(j_ * .39), Math.sin(i_ * 6.2832 / n) * 1.5 * Math.cos(j_ * .39)]; if (j < 3) t(P(i, j), P(i, j + 1), j % 2 ? R : J, .02); if (j) t(P(i, j), P(i + 1, j), J, .02); } }
    else if (k === 3) { t([0, 0, 0], [0, .42, 0], 0x15161a, .09); f.boite(0, .58, 0, .9, .28, .22, R, o).boite(.42, .82, 0, .3, .34, .18, R, o); t([.25, .8, -.25], [.25, .8, .25], ZINC, .018); }
    else { for (const x of [-.8, .8]) t([x, 0, 0], [x, k === 4 ? 2.3 : 1.2, 0], B, .05); t([-.8, k === 4 ? 2.25 : 1.15, 0], [.8, k === 4 ? 2.25 : 1.15, 0], ZINC, .025); if (k > 4) t([-.8, .7, 0], [.8, .7, 0], ZINC, .025); if (k === 6) f.boite(1.4, .42, 0, 1.1, .06, .32, 0x5e4630, o).boite(1.4, .2, 0, .08, .4, .1, NOIR, o); }
  },
};
export const CLOTURE = [[2.0, 0x1d3a2a, 1], [1.75, 0x4d5558, 1.35], [3.8, 0x6a7074, 1.2]];
