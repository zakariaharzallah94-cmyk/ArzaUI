import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export async function creer(ctx) {
  const L = [];
  for (const b of ctx.monde.batiments) {
    if (!['tour', 'barre', 'collectif'].includes(b.cat)) continue;
    const s = new THREE.Shape(b.r.map(([x, z]) => new THREE.Vector2(x, -z))); for (const t of b.t) s.holes.push(new THREE.Path(t.map(([x, z]) => new THREE.Vector2(x, -z))));
    const g = new THREE.ExtrudeGeometry(s, { depth: b.h + 1, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, b.y - 1, 0); g.deleteAttribute('uv'); L.push(g); ctx.monde.collisions.polygone(b.r, b.y - 2, b.y + b.h);
  }
  const m = new THREE.Mesh(mergeGeometries(L), new THREE.MeshStandardMaterial({ color: 0x8a8480, roughness: .9 })); m.castShadow = m.receiveShadow = true; ctx.scene.add(m); return {};
}
