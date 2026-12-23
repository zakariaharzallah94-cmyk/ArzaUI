// Lune : une lumière et trois cartes d'ombre calées au texel. Proche : chaque image ; moyenne : par intervalles ; lointaine : quand on se déplace.
import * as THREE from 'three';
import { U } from './ambiance-glsl.js';

export function creerOmbres(ctx) {
  const { scene, q } = ctx, T = q.ombres, haut = q.nom === 'haut', bas = q.nom === 'bas';
  const P = [
    { r: bas ? 20 : 26, t: Math.min(T, 2048), recul: 330, avance: .55, tous: bas ? 2 : 1, marge: 0 },
    { r: bas ? 78 : 105, t: T, recul: 380, avance: .3, tous: haut ? 3 : bas ? 8 : 5, marge: 7, calque: 11 },
    { r: bas ? 300 : 430, t: Math.min(T, 2048), recul: 560, avance: 0, tous: 0, marge: 45, calque: 12 },
  ];
  const Z = new THREE.Vector3().copy(ctx.lune).normalize(), X = new THREE.Vector3(0, 1, 0).cross(Z).normalize(), Y = Z.clone().cross(X), v = new THREE.Vector3(), av = new THREE.Vector3();
  const L = P.map((p, i) => {
    const d = new THREE.DirectionalLight(0xff5038, 0), s = d.shadow, c = s.camera; d.castShadow = true; d.name = 'lune' + i;
    s.mapSize.set(p.t, p.t); s.autoUpdate = false; s.needsUpdate = true; if (p.calque) c.layers.set(p.calque);
    Object.assign(c, { left: -p.r, right: p.r, top: p.r, bottom: -p.r, near: 1, far: p.recul + p.r * 1.25 + 30 }); c.updateProjectionMatrix();
    const tx = 2 * p.r / p.t; s.bias = -(tx * .3 + .004) / (c.far - c.near); s.normalBias = tx * 1.0 + .004; p.pas = tx; p.centre = new THREE.Vector3(1e9, 0, 0); p.compte = i * 2;
    d.matrixAutoUpdate = d.target.matrixAutoUpdate = false; scene.add(d, d.target); return d;
  });
  U.uAmbOmbreT.value.set(1 / P[0].t, 1 / P[1].t, 1 / P[2].t);
  const place = (i, centre) => {
    const p = P[i], d = L[i], a = Math.round(centre.dot(X) / p.pas) * p.pas, b = Math.round(centre.dot(Y) / p.pas) * p.pas, c = Math.round(centre.dot(Z) / 2) * 2;
    v.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(Z, c); d.target.position.copy(v); d.position.copy(v).addScaledVector(Z, p.recul);
    d.updateMatrix(); d.target.updateMatrix(); d.updateMatrixWorld(true); d.target.updateMatrixWorld(true); d.shadow.needsUpdate = true; p.centre.copy(centre); p.compte = 0;
  };
  const cible = new THREE.Vector3();
  return {
    lumieres: L, P,
    // calques : les petits objets ne comptent que de près
    classer(o) {
      if (!o.isMesh || !o.castShadow) return; const g = o.geometry; if (!g?.attributes?.position) return;
      if (!g.boundingSphere) g.computeBoundingSphere(); let e = o.matrixWorld.getMaxScaleOnAxis();
      if (o.isInstancedMesh && o.count) { const m = new THREE.Matrix4(); o.getMatrixAt(0, m); e *= m.getMaxScaleOnAxis(); }
      const r = o.userData.ombre === 'proche' ? 0 : o.userData.ombre === 'loin' ? 99 : g.boundingSphere.radius * e;
      if (r > .7) o.layers.enable(11); if (r > 2.2) o.layers.enable(12);
    },
    suivre(cam, saut) {
      av.set(0, 0, -1).transformDirection(cam.matrixWorld); av.y = 0; if (av.lengthSq() > 1e-4) av.normalize();
      for (let i = 0; i < 3; i++) {
        const p = P[i]; p.compte++; cible.copy(cam.position).addScaledVector(av, p.r * p.avance);
        const loin = p.centre.distanceTo(cible) > p.marge; if (saut || (i === 0 ? p.compte >= p.tous : loin || (p.tous && p.compte >= p.tous))) place(i, i && !loin && !saut ? p.centre.clone() : cible.clone());
      }
    },
    tout() { for (const p of P) p.centre.x = 1e9; },
  };
}
