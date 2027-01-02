// Cuisson des lampes et des hauteurs dans deux textures vues de dessus (±700 m).
// lum : éclairement RVB (RGB9E5) à 2,5 m sous/sur la lampe ; vol : vecteur horizontal vers la lampe (x, z), hauteur absolue de la lampe, hauteur du bâti.
import * as THREE from 'three';
import { RAYON } from './ambiance-glsl.js';

const f32 = new Float32Array(1), i32 = new Int32Array(f32.buffer);
const e5 = (r, g, b) => {
  const m = Math.max(r, g, b); if (m < 1e-6) return 0; f32[0] = Math.min(m, 65000); let e = Math.max(-16, ((i32[0] >> 23) & 255) - 127) + 16, d = 2 ** (e - 24);
  if (Math.round(m / d) > 511) { e++; d *= 2; } return (Math.min(511, Math.round(r / d)) | Math.min(511, Math.round(g / d)) << 9 | Math.min(511, Math.round(b / d)) << 18 | e << 27) >>> 0;
};
const moitie = (s, n, c) => { // réduction 2×2
  const m = n >> 1, o = new Float32Array(m * m * c);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = (j * 2 * n + i * 2) * c, b = a + n * c, k = (j * m + i) * c; for (let q = 0; q < c; q++) o[k + q] = (s[a + q] + s[a + c + q] + s[b + q] + s[b + c + q]) * .25; }
  return o;
};

export function cuire(ctx) {
  const { monde, q, lumieres } = ctx, N = q.nom === 'bas' ? 1024 : 2048, M = 1024, px = 2 * RAYON / N, pm = 2 * RAYON / M;
  // 1. hauteurs : relief puis immeubles (remplissage par lignes)
  const S = new Float32Array(M * M);
  for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k++) S[k] = monde.hauteur((i + .5) * pm - RAYON, (j + .5) * pm - RAYON);
  for (const b of monde.batiments) {
    const haut = b.y + b.h, A = [b.r, ...(b.t || [])]; let z0 = 1e9, z1 = -1e9; for (const p of b.r) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let j = Math.max(0, Math.ceil((z0 + RAYON) / pm - .5)); j < M && (j + .5) * pm - RAYON < z1; j++) {
      const z = (j + .5) * pm - RAYON, X = [];
      for (const c of A) for (let i = 0; i < c.length; i++) { const p = c[i], r = c[(i + 1) % c.length]; if ((p[1] > z) !== (r[1] > z)) X.push(p[0] + (z - p[1]) * (r[0] - p[0]) / (r[1] - p[1])); }
      X.sort((a, b) => a - b);
      for (let e = 0; e + 1 < X.length; e += 2) for (let i = Math.max(0, Math.ceil((X[e] + RAYON) / pm - .5)); i < M && (i + .5) * pm - RAYON < X[e + 1]; i++) { const k = j * M + i; if (haut > S[k]) S[k] = haut; }
    }
  }
  const bati = (x, z) => { const i = (x + RAYON) / pm | 0, j = (z + RAYON) / pm | 0; return i < 0 || j < 0 || i >= M || j >= M ? 0 : S[j * M + i]; };
  // 2. lampes
  const C = new Float32Array(N * N * 3), V = new Float32Array(M * M * 4), W = new Float32Array(M * M), ANG = 72, port = new Float32Array(ANG + 1), c = new THREE.Color();
  const liste = [];
  for (const l of lumieres) {
    if (!(l.portee > 0) || !(l.intensite > 0) || !isFinite(l.x + l.y + l.z)) continue;
    c.set(l.couleur); const I = l.intensite * l.portee * l.portee * .45, R = l.portee, sol = monde.hauteur(l.x, l.z), seuil = Math.min(l.y - .2, sol + 2.6);
    liste.push({ ...l, r: c.r, g: c.g, b: c.b, I });
    for (let a = 0; a < ANG; a++) { // portée libre par direction (les murs arrêtent la lumière)
      const ca = Math.cos(a / ANG * 6.28319), sa = Math.sin(a / ANG * 6.28319); let d = R + 2, libre = false;
      for (let s = .2; s < R + 1; s += .6) { const dur = bati(l.x + ca * s, l.z + sa * s) > seuil; if (!dur) libre = true; else if (libre || s > 1.9) { d = libre ? s : .4; break; } }
      port[a] = d;
    }
    port[ANG] = port[0];
    const voit = (dx, dz, d) => { let t = Math.atan2(dz, dx) / 6.28319 * ANG; if (t < 0) t += ANG; const i = t | 0, f = t - i, p = port[i] + (port[i + 1] - port[i]) * f; return Math.min(1, Math.max(0, (p + 1.1 - d) / 1.1)); };
    const att = (d2) => { const u = d2 / (R * R), w = 1 - u * u; return w > 0 ? I * w * w / (d2 + 6.75) : 0; };
    let i0 = Math.max(0, (l.x - R + RAYON) / px | 0), i1 = Math.min(N - 1, (l.x + R + RAYON) / px | 0), j0 = Math.max(0, (l.z - R + RAYON) / px | 0), j1 = Math.min(N - 1, (l.z + R + RAYON) / px | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) * px - RAYON - l.x, dz = (j + .5) * px - RAYON - l.z, d2 = dx * dx + dz * dz; let e = att(d2); if (e <= 0) continue; e *= voit(dx, dz, Math.sqrt(d2)); if (!e) continue; const k = (j * N + i) * 3; C[k] += c.r * e; C[k + 1] += c.g * e; C[k + 2] += c.b * e; }
    const R2 = R * 1.25; i0 = Math.max(0, (l.x - R2 + RAYON) / pm | 0); i1 = Math.min(M - 1, (l.x + R2 + RAYON) / pm | 0); j0 = Math.max(0, (l.z - R2 + RAYON) / pm | 0); j1 = Math.min(M - 1, (l.z + R2 + RAYON) / pm | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) * pm - RAYON - l.x, dz = (j + .5) * pm - RAYON - l.z, d2 = dx * dx + dz * dz, w = att(d2) * (voit(dx, dz, Math.sqrt(d2)) + .02) + 1e-5 * I / (d2 + 1), k = j * M + i; W[k] += w; V[k * 4] -= dx * w; V[k * 4 + 1] -= dz * w; V[k * 4 + 2] += l.y * w; }
  }
  for (let k = 0; k < M * M; k++) { const w = W[k], o = k * 4; if (w > 0) { V[o] /= w; V[o + 1] /= w; V[o + 2] /= w; } V[o + 3] = S[k]; }
  // 3. textures et niveaux réduits
  const lm = [], vm = [];
  for (let n = N, d = C; n >= 1; d = n > 1 ? moitie(d, n, 3) : d, n >>= 1) { const o = new Uint32Array(n * n); for (let k = 0; k < n * n; k++) { const r = d[k * 3], g = d[k * 3 + 1], b = d[k * 3 + 2]; if (r + g + b > 0) o[k] = e5(r, g, b); } lm.push({ data: o, width: n, height: n }); }
  for (let n = M, d = V; n >= 1; d = n > 1 ? moitie(d, n, 4) : d, n >>= 1) { const o = new Uint16Array(n * n * 4); for (let k = 0; k < n * n * 4; k++) if (d[k]) o[k] = THREE.DataUtils.toHalfFloat(d[k]); vm.push({ data: o, width: n, height: n }); }
  const tex = (m, format, type) => { const t = new THREE.DataTexture(m[0].data, m[0].width, m[0].height, format, type); t.mipmaps = m; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
  return { lum: tex(lm, THREE.RGBFormat, THREE.UnsignedInt5999Type), vol: tex(vm, THREE.RGBAFormat, THREE.HalfFloatType), liste, bati };
}
