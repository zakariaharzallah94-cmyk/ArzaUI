// Sol du quartier : maillage adaptatif (tools/sol_*.py), bordures en relief, matières mélangées, marquages, flaques.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { SOMMET, BRUIT, COMMUN, MATIERE, CIEL, MARQUE } from './sol-glsl.js';

const pixels = async (charge, p, n) => {
  const im = (await charge.texture(p, { retourner: false, mip: false })).image, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, n, n); return g.getImageData(0, 0, n, n).data;
};
async function tableau(ctx, n) { // 8 couches : couleur + hauteur, normale + rugosité
  const T = n * n * 4, C = new Uint8Array(T * 8), N = new Uint8Array(T * 8);
  for (let i = 0; i < 8; i++) {
    const [c, m, h] = await Promise.all(['c', 'n', 'h'].map((l) => pixels(ctx.charge, `tex/sol-${l}${i}.webp`, n))), o = i * T;
    for (let k = 0; k < T; k += 4) { C[o + k] = c[k]; C[o + k + 1] = c[k + 1]; C[o + k + 2] = c[k + 2]; C[o + k + 3] = h[k]; N[o + k] = m[k]; N[o + k + 1] = m[k + 1]; N[o + k + 2] = m[k + 2]; N[o + k + 3] = 255; }
  }
  return [C, N].map((d, i) => { const t = new THREE.DataArrayTexture(d, n, n, 8); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(ctx.q.nom === 'bas' ? 2 : 8, ctx.renderer.capabilities.getMaxAnisotropy()); t.colorSpace = i ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.needsUpdate = true; return t; });
}

async function lire(buf) {
  await MeshoptDecoder.ready;
  const lg = new DataView(buf).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, lg))), o = 4 + lg;
  return t['pavés'].map((c) => {
    const S = new Uint8Array(c.nv * 16), I = new Uint16Array(c.nt * 3); MeshoptDecoder.decodeVertexBuffer(S, c.nv, 16, new Uint8Array(buf, o + c.s[0], c.s[1])); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(I.buffer), c.nt * 3, 2, new Uint8Array(buf, o + c.i[0], c.i[1]));
    const s = new Uint16Array(S.buffer), n = new Int8Array(S.buffer), P = new Float32Array(c.nv * 3), N = new Int8Array(c.nv * 4), A = new Uint16Array(c.nv * 4);
    for (let i = 0; i < c.nv; i++) {
      const k = i * 8; P[i * 3] = c.x + s[k] * t.pas; P[i * 3 + 1] = s[k + 1] * .001 - 5; P[i * 3 + 2] = c.z + s[k + 2] * t.pas;
      const nx = n[i * 16 + 6], nz = n[i * 16 + 7]; N[i * 4] = nx; N[i * 4 + 1] = Math.sqrt(Math.max(0, 16129 - nx * nx - nz * nz)); N[i * 4 + 2] = nz; A[i * 4] = S[i * 16 + 12]; A[i * 4 + 1] = s[k + 4]; A[i * 4 + 2] = s[k + 5];
    }
    return { P, N, A, I, sol: c.sol };
  });
}

// hauteur exacte du maillage affiché (sans les bordures) : grille de 4 m vers les triangles
function altimetre(paves, secours) {
  const C = 4, n = 350, nb = new Uint32Array(n * n + 1), l = (v) => Math.min(n - 1, Math.max(0, Math.floor((v + 700) / C))), cases = (P, I, k, f) => {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, i0 = l(Math.min(P[a], P[b], P[c])), i1 = l(Math.max(P[a], P[b], P[c])), j1 = l(Math.max(P[a + 2], P[b + 2], P[c + 2]));
    for (let j = l(Math.min(P[a + 2], P[b + 2], P[c + 2])); j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * n + i);
  };
  for (const { P, I, sol } of paves) for (let k = 0; k < sol * 3; k += 3) cases(P, I, k, (c) => nb[c + 1]++);
  for (let i = 0; i < n * n; i++) nb[i + 1] += nb[i];
  const ou = nb.slice(), T = new Uint32Array(nb[n * n]);
  paves.forEach(({ P, I, sol }, q) => { for (let k = 0; k < sol * 3; k += 3) cases(P, I, k, (c) => { T[ou[c]++] = q * 0x20000 + k; }); });
  return (x, z) => {
    const i = Math.floor((x + 700) / C), j = Math.floor((z + 700) / C); if (i < 0 || j < 0 || i >= n || j >= n) return secours(x, z);
    let h = -1e9; const c = j * n + i;
    for (let k = nb[c]; k < nb[c + 1]; k++) {
      const t = T[k], g = paves[Math.floor(t / 0x20000)], s = t % 0x20000, P = g.P, a = g.I[s] * 3, b = g.I[s + 1] * 3, d = g.I[s + 2] * 3, ax = P[a], az = P[a + 2], ux = P[b] - ax, uz = P[b + 2] - az, vx = P[d] - ax, vz = P[d + 2] - az, det = ux * vz - vx * uz;
      if (Math.abs(det) < 1e-7) continue;
      const px = x - ax, pz = z - az, r = (px * vz - vx * pz) / det, w = (ux * pz - px * uz) / det; if (r < -1e-4 || w < -1e-4 || r + w > 1.0002) continue;
      const y = P[a + 1] + r * (P[b + 1] - P[a + 1]) + w * (P[d + 1] - P[a + 1]); if (y > h) h = y;
    }
    return h > -1e8 ? h : secours(x, z);
  };
}

// bandes drapées : marquages, plaques, bordures arasées
function draper(haut) {
  const P = [], A = [], I = [];
  const quad = (x, z, dx, dz, L, l, type, k = 100) => { // centre, direction, longueur, largeur
    const n = Math.max(1, Math.ceil(L / 1.6)), b = P.length / 3;
    for (let i = 0; i <= n; i++) for (const s of [-.5, .5]) { const a = (i / n - .5) * L, X = x + dx * a - dz * l * s, Z = z + dz * a + dx * l * s; P.push(X, haut(X, Z) + .012, Z); A.push(type, i / n * (k < 0 ? L * 100 : k), (s + .5) * (k < 0 ? l * 100 : k), 0); }
    for (let i = 0; i < n; i++) { const a = b + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  };
  const geo = () => { const g = new THREE.BufferGeometry(), N = new Int8Array(P.length / 3 * 4); for (let i = 1; i < N.length; i += 4) N[i] = 127; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aSol', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); return g; };
  return { quad, geo };
}

export async function creer(ctx) {
  const { monde, charge, q, scene } = ctx, bas = q.nom === 'bas', carte = (n, couleur = false) => charge.texture(`tex/sol-${n}.webp`, { retourner: false, repete: false, couleur, aniso: 1 });
  const [buf, [tC, tN], p1, p2, tT, tH, rep] = await Promise.all([charge.binaire('data/sol-maillage.bin'), tableau(ctx, bas ? 512 : 1024), carte('p1'), carte('p2'), carte('teinte'), carte('humide'), charge.json('data/sol-reperes.json')]);
  const paves = await lire(buf), h0 = monde.hauteurTerrain || monde.hauteur, d0 = monde.hauteur, haut = altimetre(paves, h0);
  // le relief affiché remplace la grille de 2 m ; les dalles posées par d'autres modules restent prioritaires
  monde.hauteurTerrain = haut; monde.hauteur = (x, z, pieds) => { const d = d0(x, z, pieds), s = haut(x, z); return d > h0(x, z) + 1e-3 ? Math.max(d, s) : s; };

  const U = { uSolC: { value: tC }, uSolN: { value: tN }, uSolP1: { value: p1 }, uSolP2: { value: p2 }, uSolT: { value: tT }, uSolH: { value: tH }, uSolTemps: ctx.uniforms.uTemps, uSolLune: { value: ctx.lune } };
  const sommet = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SOMMET).replace('#include <begin_vertex>', '#include <begin_vertex>\n vSolP = position; vSolM = aSol.xyz; vSolN = normal;'); };
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); if (bas) mat.defines = { ...mat.defines, SOL_SIMPLE: 1 };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); sommet(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMUN).replace('#include <map_fragment>', '#include <map_fragment>\n' + MATIERE)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(solR, .04, 1.);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize((viewMatrix * vec4(solNor, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + CIEL).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular /= 1. + .55 * max(reflectedLight.directSpecular.r, reflectedLight.directSpecular.g);');
  };
  mat.customProgramCacheKey = () => 'sol' + (bas ? 'b' : '');
  const mq = new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  mq.onBeforeCompile = (s) => { sommet(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BRUIT).replace('#include <map_fragment>', '#include <map_fragment>\n' + MARQUE).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = marR;'); };
  mq.customProgramCacheKey = () => 'sol-marque';
  const poser = (g, m, nom) => { g.computeBoundingSphere(); g.computeBoundingBox(); const o = new THREE.Mesh(g, m); o.name = nom; o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); return o; };
  const blocs = paves.map(({ P, N, A, I }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aSol', new THREE.BufferAttribute(A, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); return poser(g, mat, 'sol'); });

  const M = draper(haut), B = draper(haut), dir = (a, b, c, d) => { const L = Math.hypot(c - a, d - b) || 1; return [(c - a) / L, (d - b) / L, L]; };
  for (const [a, b, c, d, l] of rep.zebres) { const [ux, uz, L] = dir(a, b, c, d), n = Math.max(3, Math.round((L - .8) / 1.05)); for (let i = 0; i < n; i++) { const t = .65 + (L - 1.3) * i / (n - 1); M.quad(a + ux * t, b + uz * t, -uz, ux, l, .5, 0, 1); } }
  for (const [a, b, c, d] of rep.tirets) { const [ux, uz, L] = dir(a, b, c, d); M.quad((a + c) / 2, (b + d) / 2, ux, uz, L, .12, 0, 1); }
  for (const [a, b, c, d, pr, w, st] of rep.places) { const [ux, uz, L] = dir(a, b, c, d), s = Math.sign(pr), e = Math.abs(pr), nx = -uz * s, nz = ux * s; for (let t = 0; t <= L + .1; t += w) { const x = a + ux * t, z = b + uz * t; if (st === 'T') M.quad(x + nx * e / 2, z + nz * e / 2, nx, nz, e, .1, 0, 1); else { M.quad(x + nx * (e - .3), z + nz * (e - .3), nx, nz, .6, .1, 0, 1); M.quad(x + nx * e, z + nz * e, ux, uz, .7, .1, 0, 1); } } }
  for (const [x, z, t] of rep.plaques) M.quad(x, z, .659, .752, t ? .9 : .72, t ? .6 : .72, t ? 2 : 1, 1);
  const suivre = (L, l, type) => { for (const pts of L) for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], [ux, uz, n] = dir(a, b, c, d); B.quad((a + c) / 2, (b + d) / 2, ux, uz, n + .06, l, type, -1); } };
  suivre(rep.arases, .16, 2); suivre(rep.dalles, .5, 3);
  const om = poser(M.geo(), mq, 'sol-marques'), ob = poser(B.geo(), mat, 'sol-arases'); om.renderOrder = 1;

  const pr = await Promise.all([pixels(charge, 'tex/sol-p1.webp', 1024), pixels(charge, 'tex/sol-p2.webp', 1024)]);
  const pl = (v, t) => { for (let i = 1; i < 4; i++) if (v <= t[i][0]) return t[i - 1][1] + (v - t[i - 1][0]) / (t[i][0] - t[i - 1][0]) * (t[i][1] - t[i - 1][1]); return 1; }, WX = [[-700, 0], [-540, .08], [360, .88], [700, 1]], WZ = [[-700, 0], [-440, .13], [340, .83], [700, 1]], idx = (v, t) => Math.min(1023, Math.max(0, Math.floor(pl(v, t) * 1024)));
  const matiere = (x, z) => { const k = (idx(z, WZ) * 1024 + idx(x, WX)) * 4, [a, b] = pr; return b[k] > 128 ? 'herbe' : b[k + 1] > 128 ? 'terre' : a[k + 1] > 128 || a[k + 2] > 128 || b[k + 2] > 150 ? 'dalle' : 'bitume'; };
  const V = new THREE.Vector3();
  return { matiere, hauteur: haut, materiau: mat, maj() { V.copy(ctx.camera.position).setY(12); for (const b of blocs) b.visible = b.geometry.boundingBox.distanceToPoint(V) < q.distance + 60; } };
}
