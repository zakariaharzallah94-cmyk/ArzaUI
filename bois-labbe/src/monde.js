// Base commune : données, relief, zones, collisions, chargement. Repère : x = est, y = haut, z = SUD (nord = -z), mètres.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const b64 = (s) => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
export const json = async (p) => { const r = await fetch('assets/' + p); if (!r.ok) throw new Error('manque ' + p); return r.json(); };
export const binaire = async (p) => b64((await json(p + '.json')).b64);
export const audioOctets = async (p) => (await fetch('assets/' + p)).arrayBuffer();

export function chargeur(renderer) {
  const cache = new Map(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  // image décodée en mémoire, jamais d'URL blob: (interdit par l'hébergeur)
  const texture = (p, o = {}) => {
    const k = p + JSON.stringify(o);
    if (!cache.has(k)) cache.set(k, (async () => {
      const im = await createImageBitmap(await (await fetch('assets/' + p)).blob(), { imageOrientation: o.retourner === false ? 'none' : 'flipY', premultiplyAlpha: 'none' });
      const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
      t.wrapS = t.wrapT = o.repete === false ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      t.colorSpace = o.couleur === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? aniso; t.needsUpdate = true; return t;
    })());
    return cache.get(k);
  };
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  gl.register((parser) => { // textures des GLB décodées en mémoire
    parser.loadTextureImage = async function (ti, si) {
      const d = this.json, s = d.images[si], tx = d.textures[ti], buf = await this.getDependency('bufferView', s.bufferView);
      const t = new THREE.Texture(await createImageBitmap(new Blob([buf], { type: s.mimeType }), { premultiplyAlpha: 'none' })); t.flipY = false;
      const sm = (d.samplers || {})[tx.sampler] || {}; t.wrapS = sm.wrapS === 33071 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = sm.wrapT === 33071 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      t.anisotropy = aniso; t.needsUpdate = true; this.associations.set(t, { textures: ti }); return t;
    };
    return { name: 'textures-memoire' };
  });
  const modele = (p) => { if (!cache.has(p)) cache.set(p, binaire(p).then((b) => gl.parseAsync(b, ''))); return cache.get(p); };
  return { texture, modele, json, binaire, audioOctets };
}

// 0 herbe, 1 route, 2 trottoir, 3 parking, 4 allée piétonne, 5 sous-bois, 6 sport, 7 bâtiment
export const ZONES = ['herbe', 'route', 'trottoir', 'parking', 'allee', 'bois', 'sport', 'batiment'];

export async function chargerMonde() {
  const [ti, tb, zb, batiments, routes] = await Promise.all([json('data/terrain.json'), binaire('data/terrain.bin'), binaire('data/zones.bin'), json('data/batiments.json'), json('data/routes.json')]);
  const T = new Int16Array(tb), Z = new Uint8Array(zb), n = ti.n, R = -ti.x0, nz = Math.round(Math.sqrt(Z.length));
  const h = (i, j) => T[Math.min(Math.max(j, 0), n - 1) * n + Math.min(Math.max(i, 0), n - 1)] * ti.unite;
  // même découpe en triangles que la grille du sol (diagonale haut-gauche → bas-droite)
  const hauteurTerrain = (x, z) => {
    const u = (x + R) / ti.pas, v = (z + R) / ti.pas, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h00 = h(i, j), h11 = h(i + 1, j + 1);
    return a > b ? h00 + (h(i + 1, j) - h00) * a + (h11 - h(i + 1, j)) * b : h00 + (h11 - h(i, j + 1)) * a + (h(i, j + 1) - h00) * b;
  };
  // Dalles praticables au-dessus du relief (passage couvert, terrasse, passerelle). y = nombre, ou (x,z)=>nombre pour une rampe.
  // hauteur(x,z) : dalle la plus haute, sinon terrain ; hauteur(x,z,pieds) : ignore les dalles au-dessus des pieds + 0,6 m (on passe dessous).
  const dalles = [], dansPoly = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };
  const dalle = (poly, y) => { const X = poly.map((p) => p[0]), Zs = poly.map((p) => p[1]); dalles.push({ poly, y, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Zs), z1: Math.max(...Zs) }); };
  const hauteur = (x, z, pieds = 1e9) => { let h = hauteurTerrain(x, z); for (const d of dalles) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1 && dansPoly(d.poly, x, z)) { const y = typeof d.y === 'function' ? d.y(x, z) : d.y; if (y > h && y <= pieds + .6) h = y; } return h; };
  const zone = (x, z) => { const i = Math.floor((x + R) * nz / (2 * R)), j = Math.floor((z + R) * nz / (2 * R)); return i < 0 || j < 0 || i >= nz || j >= nz ? 0 : Z[j * nz + i]; };

  // Collisions 2D : murs (segments) et cercles, avec bas/haut pour passer dessous ou dessus
  const C = 8, grille = new Map(), clef = (a, b) => a * 100003 + b;
  const range = (o, x0, z0, x1, z1) => { for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) for (let b = Math.floor(z0 / C); b <= Math.floor(z1 / C); b++) { const k = clef(a, b); (grille.get(k) || grille.set(k, []).get(k)).push(o); } };
  const collisions = {
    actives: true,
    mur(x1, z1, x2, z2, bas = -1e3, haut = 1e3) { range({ m: 1, x1, z1, x2, z2, bas, haut }, Math.min(x1, x2) - .6, Math.min(z1, z2) - .6, Math.max(x1, x2) + .6, Math.max(z1, z2) + .6); },
    polygone(pts, bas, haut) { pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; this.mur(p[0], p[1], q[0], q[1], bas, haut); }); },
    cercle(x, z, r, bas = -1e3, haut = 1e3) { range({ m: 0, x, z, r, bas, haut }, x - r - .6, z - r - .6, x + r + .6, z + r + .6); },
    // pousse p {x,z} hors des obstacles (rayon r, pieds à y)
    resoudre(p, r = .35, y = p.y ?? 0) {
      if (!this.actives) return p;
      for (let it = 0; it < 3; it++) for (const o of grille.get(clef(Math.floor(p.x / C), Math.floor(p.z / C))) || []) {
        if (y + 1.6 < o.bas || y + .35 > o.haut) continue;
        let cx, cz, R2 = r;
        if (o.m) { const dx = o.x2 - o.x1, dz = o.z2 - o.z1, k = Math.min(1, Math.max(0, ((p.x - o.x1) * dx + (p.z - o.z1) * dz) / (dx * dx + dz * dz || 1))); cx = o.x1 + dx * k; cz = o.z1 + dz * k; } else { cx = o.x; cz = o.z; R2 += o.r; }
        const ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez);
        if (d < R2 && d > 1e-5) { p.x = cx + ex / d * R2; p.z = cz + ez / d * R2; }
      }
      return p;
    },
  };
  return { rayon: R, terrain: { T, ...ti, hauteurGrille: h }, hauteur, hauteurTerrain, dalle, zone, Z, nz, batiments, routes, collisions, limite: 640 };
}
