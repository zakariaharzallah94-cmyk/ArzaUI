import * as THREE from 'three';
export async function creer(ctx) {
  const { terrain: g } = ctx.monde, n = g.n, geo = new THREE.BufferGeometry(), p = new Float32Array(n * n * 3), ix = new Uint32Array((n - 1) * (n - 1) * 6), c = new Float32Array(n * n * 3);
  const K = [[.05, .08, .05], [.06, .06, .07], [.12, .09, .09], [.08, .07, .075], [.12, .11, .1], [.05, .06, .04], [.1, .06, .05], [.1, .1, .1]];
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 3) { const x = g.x0 + i * g.pas, z = g.z0 + j * g.pas; p[k] = x; p[k + 1] = g.hauteurGrille(i, j); p[k + 2] = z; const q = K[ctx.monde.zone(x, z)]; c[k] = q[0]; c[k + 1] = q[1]; c[k + 2] = q[2]; }
  for (let j = 0, k = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, d = a + n, e = d + 1; ix[k++] = a; ix[k++] = e; ix[k++] = b; ix[k++] = a; ix[k++] = d; ix[k++] = e; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.setIndex(new THREE.BufferAttribute(ix, 1)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); m.receiveShadow = true; ctx.scene.add(m); return {};
}
