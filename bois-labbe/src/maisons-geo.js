// Fabrique de géométrie : tas de quadrilatères fusionnés, façades percées, toits, auvents.
import * as THREE from 'three';
import { UV } from './maisons-atlas.js';

export const C = { enduit: 0, tuile: 1, plate: 2, japon: 3, beton: 4, panneau: 5, bardage: 6, rideau: 7, parpaing: 8, brique: 9, gravier: 10, bitume: 11, dalle: 12, bois: 13, haie: 14, zinc: 15, atlas: 16 };
export const hex = (h) => { const n = typeof h === 'string' ? parseInt(h.replace('#', ''), 16) : h; return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const mul = (t, k) => [t[0] * k, t[1] * k, t[2] * k];
export const hasard = (g) => { let s = (g * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
export const ccw = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a >= 0 ? p : [...p].reverse(); };
export const dansPoly = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };

export class Tas {
  constructor(cap = 2048) { this.n = 0; this.alloue(cap); }
  alloue(cap) {
    const v = cap * 4, p = this.p, o = this.o, u = this.u, t = this.t, m = this.m;
    this.cap = cap; this.p = new Float32Array(v * 3); this.o = new Int8Array(v * 4); this.u = new Float32Array(v * 2); this.t = new Uint8Array(v * 4); this.m = new Uint8Array(v * 4);
    if (p) { this.p.set(p); this.o.set(o); this.u.set(u); this.t.set(t); this.m.set(m); }
  }
  // a,b,c,d vus de l'extérieur dans le sens direct (bas-gauche, bas-droite, haut-droite, haut-gauche) ; m = {c, t, e, f, H, s, ao:[bas,haut]}
  quad(a, b, c, d, m, u0, v0, u1, v1, lisse) {
    if (this.n >= this.cap) this.alloue(this.cap * 2);
    const i = this.n++ * 4, P = this.p, j = i * 3; let ax = c[0] - a[0], ay = c[1] - a[1], az = c[2] - a[2], bx = d[0] - b[0], by = d[1] - b[1], bz = d[2] - b[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx *= 127 / l; ny *= 127 / l; nz *= 127 / l;
    const V = [a, b, c, d], U = [u0, v0, u1, v0, u1, v1, u0, v1], t = m.t || BLANC, e = (m.e || 0) * 255, ao = m.ao;
    for (let k = 0; k < 4; k++) {
      P[j + k * 3] = V[k][0]; P[j + k * 3 + 1] = V[k][1]; P[j + k * 3 + 2] = V[k][2]; const q = (i + k) * 4, r = (i + k) * 2;
      if (lisse) { this.o[q] = lisse[k][0] * 127; this.o[q + 1] = lisse[k][1] * 127; this.o[q + 2] = lisse[k][2] * 127; } else { this.o[q] = nx; this.o[q + 1] = ny; this.o[q + 2] = nz; }
      this.u[r] = U[k * 2]; this.u[r + 1] = U[k * 2 + 1]; const g = 255 * (ao ? ao[k > 1 ? 1 : 0] : 1);
      this.t[q] = Math.min(255, t[0] * g); this.t[q + 1] = Math.min(255, t[1] * g); this.t[q + 2] = Math.min(255, t[2] * g); this.t[q + 3] = m.ev ? m.ev[k > 1 ? 1 : 0] * 255 : Math.min(255, e);
      this.m[q] = m.c; this.m[q + 1] = m.f || 0; this.m[q + 2] = Math.min(255, (m.H || 0) * 10); this.m[q + 3] = Math.min(255, (m.s ?? 0) * 255);
    }
  }
  metres(a, b, c, d, m, u = 0, v = 0) { this.quad(a, b, c, d, m, u, v, u + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), v + Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])); }
  // triangle dont l'uv suit x,z ; toujours tourné vers le haut
  sol(a, b, c, m) { if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, c] = [c, b]; this.quad(a, b, c, c, m, 0, 0, 0, 0); const k = (this.n - 1) * 8; [a, b, c, c].forEach((p, i) => { this.u[k + i * 2] = p[0]; this.u[k + i * 2 + 1] = p[2]; }); }
  geometrie() {
    if (!this.n) return null; const v = this.n * 4, g = new THREE.BufferGeometry(), I = new Uint32Array(this.n * 6);
    for (let i = 0, k = 0; i < this.n; i++) { const a = i * 4; I[k++] = a; I[k++] = a + 1; I[k++] = a + 2; I[k++] = a; I[k++] = a + 2; I[k++] = a + 3; }
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, v * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.o.slice(0, v * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.u.slice(0, v * 2), 2));
    g.setAttribute('aTeinte', new THREE.BufferAttribute(this.t.slice(0, v * 4), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(this.m.slice(0, v * 4), 4, false)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  }
}
const BLANC = [1, 1, 1];

// Façade : repère d'un mur vu de dehors, u vers la droite, v vers le haut, w vers l'extérieur
export class Face {
  constructor(p0, p1, y = 0) { this.L = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) || 1e-6; this.dx = (p0[0] - p1[0]) / this.L; this.dz = (p0[1] - p1[1]) / this.L; this.ox = p1[0]; this.oz = p1[1]; this.nx = -this.dz; this.nz = this.dx; this.y = y; }
  pt(u, v, w = 0) { return [this.ox + this.dx * u + this.nx * w, this.y + v, this.oz + this.dz * u + this.nz * w]; }
  xz(u, w = 0) { return [this.ox + this.dx * u + this.nx * w, this.oz + this.dz * u + this.nz * w]; }
  rect(T, u0, v0, u1, v1, w, m, du = 0) { T.quad(this.pt(u0, v0, w), this.pt(u1, v0, w), this.pt(u1, v1, w), this.pt(u0, v1, w), m, u0 + du, v0, u1 + du, v1); }
  // image de l'atlas ; rep = répétition horizontale simulée par plusieurs quads
  image(T, u0, v0, u1, v1, w, nom, o = {}) { const r = Array.isArray(nom) ? nom : UV[nom]; T.quad(this.pt(u0, v0, w), this.pt(u1, v0, w), this.pt(u1, v1, w), this.pt(u0, v1, w), { c: C.atlas, e: 1, ...o }, r[0], r[1], r[2], r[3]); }
  boite(T, u0, v0, w0, u1, v1, w1, m, f = 'fgdhb') {
    const p = (u, v, w) => this.pt(u, v, w), A = u1 - u0, B = v1 - v0, W = w1 - w0;
    if (f.includes('f')) T.quad(p(u0, v0, w1), p(u1, v0, w1), p(u1, v1, w1), p(u0, v1, w1), m, u0, v0, u1, v1);
    if (f.includes('a')) T.quad(p(u1, v0, w0), p(u0, v0, w0), p(u0, v1, w0), p(u1, v1, w0), m, u0, v0, u1, v1);
    if (f.includes('g')) T.quad(p(u0, v0, w0), p(u0, v0, w1), p(u0, v1, w1), p(u0, v1, w0), m, 0, v0, W, v1);
    if (f.includes('d')) T.quad(p(u1, v0, w1), p(u1, v0, w0), p(u1, v1, w0), p(u1, v1, w1), m, 0, v0, W, v1);
    if (f.includes('h')) T.quad(p(u0, v1, w1), p(u1, v1, w1), p(u1, v1, w0), p(u0, v1, w0), m, u0, 0, u1, W);
    if (f.includes('b')) T.quad(p(u0, v0, w0), p(u1, v0, w0), p(u1, v0, w1), p(u0, v0, w1), m, u0, 0, u1, W);
  }
  // mur [u0..u1]×[v0..v1] avec trous O = [{u,v,l,h,r,A,e,t,f,tab}] ; fin=false : mur plein et images posées devant
  percer(T, u0, v0, u1, v1, m, O, fin, w = 0) {
    const M = { ...m, H: m.H ?? v1 }; if (!fin) { this.rect(T, u0, v0, u1, v1, w, M); for (const o of O) if (o.A && !o.fin) this.image(T, o.u, o.v, o.u + o.l, o.v + o.h, w + .1, o.A, o); return; }
    const B = [v0, v1]; for (const o of O) { if (o.v > v0 && o.v < v1) B.push(o.v); if (o.v + o.h > v0 && o.v + o.h < v1) B.push(o.v + o.h); } B.sort((a, b) => a - b);
    for (let k = 0; k < B.length - 1; k++) {
      const a = B[k], b = B[k + 1]; if (b - a < .002) continue; const t = O.filter((o) => o.v < b - .001 && o.v + o.h > a + .001).sort((p, q) => p.u - q.u); let u = u0;
      for (const o of t) { if (o.u > u + .001) this.rect(T, u, a, o.u, b, w, M); u = Math.max(u, o.u + o.l); } if (u < u1 - .001) this.rect(T, u, a, u1, b, w, M);
    }
    for (const o of O) {
      const r = o.r ?? .16, t = o.tab || { ...m, s: 0, H: 0, t: mul(m.t || BLANC, .82) }, x0 = o.u, x1 = o.u + o.l, y0 = o.v, y1 = o.v + o.h, p = (a, b, c) => this.pt(a, b, c + w), s = { ...t, ao: null };
      T.metres(p(x0, y0, 0), p(x0, y0, -r), p(x0, y1, -r), p(x0, y1, 0), { ...s, t: mul(t.t, .8) }); T.metres(p(x1, y0, -r), p(x1, y0, 0), p(x1, y1, 0), p(x1, y1, -r), { ...s, t: mul(t.t, .8) });
      T.metres(p(x0, y1, -r), p(x1, y1, -r), p(x1, y1, 0), p(x0, y1, 0), { ...s, t: mul(t.t, .5) }); if (y0 > v0 + .01 || o.seuil) T.metres(p(x0, y0, 0), p(x1, y0, 0), p(x1, y0, -r), p(x0, y0, -r), s);
      if (o.A) this.image(T, x0, y0, x1, y1, w - r, o.A, o);
    }
  }
}

// Repère local d'un bâtiment (centre, angle) et toits rectangulaires
export class Repere {
  constructor(cx, cz, th) { this.cx = cx; this.cz = cz; this.th = th; this.c = Math.cos(th); this.s = Math.sin(th); }
  p(u, v, y) { return [this.cx + u * this.c - v * this.s, y, this.cz + u * this.s + v * this.c]; }
  xz(u, v) { return [this.cx + u * this.c - v * this.s, this.cz + u * this.s + v * this.c]; }
  tourne() { return new Repere(this.cx, this.cz, this.th + Math.PI / 2); } // u' = v, v' = -u
}

// Toit d'un rectangle. type u (faîtage selon u), v, h (4 pans), p (plat), su/su-/sv/sv- (une pente). Rend la hauteur du faîtage.
export function toit(T, R, q, m, o) {
  let [u0, v0, u1, v1, type, he, hr] = q; const y = o.y, g = o.pignon ?? .18, d = o.debord ?? .38, fin = o.fin, bord = o.bord || { c: C.bois, t: [.5, .42, .36] };
  if (type[0] === 'v' || type.startsWith('sv')) { R = R.tourne(); [u0, v0, u1, v1] = [v0, -u1, v1, -u0]; type = type === 'v' ? 'u' : type === 'sv' ? 'su-' : 'su'; }
  const L = u1 - u0, W = v1 - v0, vm = (v0 + v1) / 2, um = (u0 + u1) / 2, p = (u, v, h) => R.p(u, v, y + h);
  const rive = (a, b, h) => { const e = h ?? .17; T.metres([a[0], a[1] - e, a[2]], [b[0], b[1] - e, b[2]], b, a, bord); };
  const pan = (a, b, c, e, k = 0) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), s = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]); T.quad(a, b, c, e, m, k, 0, k + l, s); };
  if (type === 'p') {
    const t = o.plat || { c: C.gravier, t: [.62, .6, .58] }, e = .12; T.quad(p(u0 - e, v1 + e, he), p(u1 + e, v1 + e, he), p(u1 + e, v0 - e, he), p(u0 - e, v0 - e, he), t, 0, 0, L, W);
    const S = [[u0 - e, v1 + e, u1 + e, v1 + e], [u1 + e, v1 + e, u1 + e, v0 - e], [u1 + e, v0 - e, u0 - e, v0 - e], [u0 - e, v0 - e, u0 - e, v1 + e]]; for (const s of S) rive(p(s[0], s[1], he), p(s[2], s[3], he), .22); return he;
  }
  if (type === 'su' || type === 'su-') {
    const k = (hr - he) / W, s = type === 'su' ? 1 : -1, bas = s > 0 ? v0 : v1, haut = s > 0 ? v1 : v0, yb = he - d * k, yh = hr + .12 * k, A = p(u0 - g, bas - s * d, yb + .1), B = p(u1 + g, bas - s * d, yb + .1), D = p(u0 - g, haut + s * .12, yh + .1), E = p(u1 + g, haut + s * .12, yh + .1);
    if (s > 0) { pan(B, A, D, E); rive(B, A); rive(D, E); rive(A, D); rive(E, B); } else { pan(A, B, E, D); rive(A, B); rive(E, D); rive(D, A); rive(B, E); } return hr;
  }
  if (type === 'h') {
    if (W > L) { return toit(T, R.tourne(), [v0, -u1, v1, -u0, 'h', he, hr], m, o); }
    const M = W / 2, k = (hr - he) / M, yb = he - d * k, a = p(u0 - d, v1 + d, yb), b = p(u1 + d, v1 + d, yb), c = p(u1 + d, v0 - d, yb), e = p(u0 - d, v0 - d, yb), f1 = p(u0 + M, vm, hr), f2 = p(u1 - M, vm, hr), l = W + 2 * d, s = Math.hypot(M + d, hr - yb);
    const tz = (A, B, F2, F1, Lb) => { const r = (M + d); T.quad(A, B, F2, F1, m, 0, 0, Lb, s); const q = (T.n - 1) * 8; T.u[q + 4] = Lb - r; T.u[q + 6] = r; }; tz(a, b, f2, f1, L + 2 * d); tz(c, e, f1, f2, L + 2 * d); tz(b, c, f2, f2, l); tz(e, a, f1, f1, l);
    rive(a, b); rive(b, c); rive(c, e); rive(e, a);
    if (fin) { const mf = { ...m, t: mul(m.t, .8) }, ar = (A, B) => T.metres([A[0] - .1, A[1] + .02, A[2] - .1], [B[0] - .1, B[1] + .06, B[2] - .1], [B[0] + .1, B[1] + .06, B[2] + .1], [A[0] + .1, A[1] + .02, A[2] + .1], mf); faitage(T, f1, f2, mf); gouttieres(T, [[a, b], [b, c], [c, e], [e, a]]); }
    return hr;
  }
  const k = (hr - he) / (W / 2), yb = he - d * k, a = p(u0 - g, v1 + d, yb), b = p(u1 + g, v1 + d, yb), c = p(u1 + g, v0 - d, yb), e = p(u0 - g, v0 - d, yb), f1 = p(u0 - g, vm, hr), f2 = p(u1 + g, vm, hr);
  pan(a, b, f2, f1); pan(c, e, f1, f2); rive(a, b); rive(c, e); rive(b, f2); rive(f2, c); rive(e, f1); rive(f1, a);
  if (fin) { faitage(T, f1, f2, { ...m, t: mul(m.t, .8) }); gouttieres(T, [[a, b], [c, e]]); const db = { ...bord, t: mul(bord.t, .45) }, zz = (A, B, C_, D) => T.metres(A, B, C_, D, db), bas = .17; zz(p(u0 - g, v1, yb + d * k - bas), p(u1 + g, v1, yb + d * k - bas), p(u1 + g, v1 + d, yb - bas), p(u0 - g, v1 + d, yb - bas)); zz(p(u1 + g, v0, yb + d * k - bas), p(u0 - g, v0, yb + d * k - bas), p(u0 - g, v0 - d, yb - bas), p(u1 + g, v0 - d, yb - bas)); }
  return hr;
}
function faitage(T, a, b, m) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l < .4) return; const x = -(b[2] - a[2]) / l * .17, z = (b[0] - a[0]) / l * .17, h = .1, o = (p, k, y) => [p[0] + x * k, p[1] + y, p[2] + z * k]; T.metres(o(a, 1, -.06), o(b, 1, -.06), o(b, 0, h), o(a, 0, h), m); T.metres(o(b, -1, -.06), o(a, -1, -.06), o(a, 0, h), o(b, 0, h), m); }
function gouttieres(T, L) { const m = { c: C.zinc, t: [.42, .43, .46] }; for (const [a, b] of L) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), x = -(b[2] - a[2]) / l * .13, z = (b[0] - a[0]) / l * .13, o = (p, k, y) => [p[0] + x * k, p[1] + y, p[2] + z * k]; T.metres(o(a, 1, -.13), o(b, 1, -.13), o(b, 1, -.01), o(a, 1, -.01), m); T.metres(o(a, 0, -.15), o(b, 0, -.15), o(b, 1, -.13), o(a, 1, -.13), m); } }

// Auvent japonais : tuiles sombres, profil creusé, coins relevés. F = Face ; u0..u1, v = attache au mur, prof = avancée
export function auvent(T, F, u0, u1, v, prof, o = {}) {
  const { fin = true, chute = prof * .55, releve = .38, w0 = 0, retour = .35, bois = true } = o, L = u1 - u0, nu = Math.max(4, Math.min(o.nu || 40, Math.round(L / (fin ? .9 : 2.4)))), nw = fin ? 4 : 2, m = { c: C.japon, t: o.t || [.40, .42, .52], s: 0 }, P = [];
  const bout = (x) => { const e = Math.min(2.2, L * .3), k = Math.max(0, 1 - x / e, 1 - (L - x) / e); return k * k; };
  for (let j = 0; j <= nw; j++) { const f = j / nw, r = []; for (let i = 0; i <= nu; i++) { const x = i / nu * L, b = bout(x) * releve, ec = (i / nu - .5) * 2 * retour * f; r.push(F.pt(u0 + x + ec, v - chute * (1 - (1 - f) * (1 - f)) + b * f * f, w0 + prof * f + b * .3 * f)); } P.push(r); }
  for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) T.quad(P[j + 1][i], P[j + 1][i + 1], P[j][i + 1], P[j][i], m, u0 + i / nu * L, (nw - j - 1) / nw * prof * 1.15, u0 + (i + 1) / nu * L, (nw - j) / nw * prof * 1.15);
  const bas = P[nw], e = .11, D = (p, k) => [p[0], p[1] - k, p[2]], bm = { c: C.japon, t: mul(m.t, 1.25) };
  for (let i = 0; i < nu; i++) { T.metres(D(bas[i], e), D(bas[i + 1], e), bas[i + 1], bas[i], bm, i); if (bois) { const mb = { c: C.bois, t: [.30, .17, .13] }, q = (j, k) => D(P[j][k], e); T.metres(q(0, i), q(0, i + 1), q(nw, i + 1), q(nw, i), mb); } }
  for (const [i, s] of [[0, 0], [nu, 1]]) for (let j = 0; j < nw; j++) { const a = P[j][i], b = P[j + 1][i]; s ? T.metres(D(b, e), D(a, e), a, b, bm) : T.metres(D(a, e), D(b, e), b, a, bm); }
  if (!fin) return;
  F.boite(T, u0 - .05, v - .03, w0, u1 + .05, v + .16, w0 + .16, bm, 'fgdh');
  const nr = Math.min(60, Math.round(L / .48)); // couvre-joints ronds et abouts
  for (let k = 0; k <= nr; k++) { const x = k / nr * L, i = Math.min(nu - 1, Math.floor(x / L * nu)), a = x / L * nu - i, at = (j, du, dy) => { const p = P[j][i], q = P[j][i + 1]; return [p[0] + (q[0] - p[0]) * a + F.dx * du, p[1] + (q[1] - p[1]) * a + dy, p[2] + (q[2] - p[2]) * a + F.dz * du]; }; for (let j = 0; j < nw; j += 2) { const J = Math.min(nw, j + 2); T.metres(at(J, -.065, 0), at(J, 0, .075), at(j, 0, .075), at(j, -.065, 0), bm); T.metres(at(J, 0, .075), at(J, .065, 0), at(j, .065, 0), at(j, 0, .075), bm); } T.metres(at(nw, -.07, -.1), at(nw, .07, -.1), at(nw, .07, .07), at(nw, -.07, .07), { c: C.japon, t: [.62, .60, .62] }); }
}

// Chapeau carré à quatre pans courbes (campanile, kiosque)
export function chapeau(T, cx, cz, th, r, y, h, o = {}) {
  const n = o.fin === false ? 3 : 6, m = o.m || { c: C.japon, t: [.40, .42, .52] }, creux = o.creux ?? 1.7, rel = o.releve ?? .3, K = [[1, 1], [-1, 1], [-1, -1], [1, -1]], c = Math.cos(th), s = Math.sin(th);
  const pt = (x, z, f) => { const k = r * (1 - f), a = Math.max(Math.abs(x), Math.abs(z)), co = Math.min(Math.abs(x), Math.abs(z)) / (a || 1); return [cx + (x * c - z * s) * k, y + h * Math.pow(f, creux) + rel * Math.pow(co, 3) * Math.pow(1 - f, 2), cz + (x * s + z * c) * k]; };
  for (let i = 0; i < 4; i++) { const A = K[i], B = K[(i + 1) % 4]; for (let j = 0; j < n; j++) for (let q = 0; q < 4; q++) { const e = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], a = e(q / 4), b = e((q + 1) / 4), f = j / n, g = (j + 1) / n; T.quad(pt(...b, f), pt(...a, f), pt(...a, g), pt(...b, g), m, q * r / 2, f * r * 1.3, (q + 1) * r / 2, g * r * 1.3); if (!j) { const D = (p) => [p[0], p[1] - .12, p[2]]; T.metres(D(pt(...b, 0)), D(pt(...a, 0)), pt(...a, 0), pt(...b, 0), { ...m, t: mul(m.t, 1.2) }); } } }
  T.quad([cx + r * (c - s) * .97, y, cz + r * (s + c) * .97], [cx + r * (c + s) * .97, y, cz + r * (s - c) * .97], [cx - r * (c - s) * .97, y, cz - r * (s + c) * .97], [cx - r * (c + s) * .97, y, cz - r * (s - c) * .97], { c: C.bois, t: [.2, .12, .1] }, 0, 0, r * 2, r * 2);
}

// Toit-terrasse d'un contour quelconque avec acrotère
export function terrasse(T, poly, yMur, o = {}) {
  const P = ccw(poly), y = yMur - (o.creux ?? .35), m = o.m || { c: C.gravier, t: [.6, .58, .56] }, tri = THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const t of tri) T.sol(...t.map((k) => [P[k][0], y, P[k][1]]), m);
  const n = P.length, ep = o.ep ?? .28, cap = o.cap || { c: C.zinc, t: [.55, .55, .58] };
  const I = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, n1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2 = [-(b[1] - p[1]) / l2, (b[0] - p[0]) / l2], k = 1 + n1[0] * n2[0] + n1[1] * n2[1], f = ep / Math.max(.35, k); return [p[0] + (n1[0] + n2[0]) * f, p[1] + (n1[1] + n2[1]) * f]; });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = P[i], b = P[j], c = I[j], d = I[i], v = (p, h) => [p[0], h, p[1]]; T.metres(v(b, yMur), v(a, yMur), v(d, yMur), v(c, yMur), cap); T.metres(v(d, y), v(c, y), v(c, yMur), v(d, yMur), cap); if (o.nez) { const F = new Face(a, b, yMur); F.boite(T, 0, -o.nez, 0, F.L, .02, .05, cap, 'fbh'); } }
}
// Garde-corps à barreaux : lisse haute et basse en volume, barreaux en transparence (V) ou en volume
export function gardeCorps(T, V, p0, p1, y0, y1, o = {}) {
  const h = o.h ?? 1.05, t = o.t || [.80, .80, .78], m = { c: C.zinc, t }, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), F = new Face(p0, p1, 0), y = (u) => y1 + (y0 - y1) * u / L, n = Math.max(1, Math.round(L / (o.pas || 2.1)));
  const barre = (u0, u1, a, b, e) => { const q = (u, v, w) => { const p = F.pt(u, 0, w); p[1] = y(u) + v; return p; }; T.metres(q(u0, a, e), q(u1, a, e), q(u1, b, e), q(u0, b, e), m); T.metres(q(u1, a, -e), q(u0, a, -e), q(u0, b, -e), q(u1, b, -e), m); T.metres(q(u0, b, e), q(u1, b, e), q(u1, b, -e), q(u0, b, -e), m); };
  barre(0, L, h - .05, h, .03); barre(0, L, .09, .13, .015); for (let i = 0; i <= n; i++) { const u = Math.min(L - .03, Math.max(.03, i / n * L)); barre(u - .03, u + .03, 0, h - .03, .03); }
  const q = (u, v) => { const p = F.pt(u, 0, 0); p[1] = y(u) + v; return p; };
  if (o.volume) { const k = Math.round(L / .13); for (let i = 1; i < k; i++) { const u = i / k * L; barre(u - .012, u + .012, .12, h - .05, .012); } } else if (V) V.quad(q(0, .1), q(L, .1), q(L, h - .04), q(0, h - .04), { c: 2, t, H: 1.3, s: .16 }, 0, 0, L, h);
}
