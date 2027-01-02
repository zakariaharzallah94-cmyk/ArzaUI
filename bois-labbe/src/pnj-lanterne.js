// Bâton planté et lanterne de papier à côté de MUWWEIZ : c'est elle qui éclaire son visage
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const peindre = (g, c, em = 0, f) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 4), p = g.attributes.position; for (let i = 0; i < n; i++) { const k = f ? f(p.getX(i), p.getY(i), p.getZ(i)) : 1; a[i * 4] = c[0] * k; a[i * 4 + 1] = c[1] * k; a[i * 4 + 2] = c[2] * k; a[i * 4 + 3] = em * k; } g.setAttribute('aTeinte', new THREE.BufferAttribute(a, 4)); return g; };
const tube = (pts, r, seg, cot, conique = 1) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, r, cot), p = g.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3(); if (conique !== 1) for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const k = 1 + (conique - 1) * i / seg; for (let j = 0; j <= cot; j++) { const a = i * (cot + 1) + j; v.fromBufferAttribute(p, a).sub(o).multiplyScalar(k * (1 + .10 * Math.sin(i * 2.1 + j * 1.7))).add(o); p.setXYZ(a, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; };

export function lanterne(ctx) {
  const uL = { value: 1 }, m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uL = uL;
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 aTeinte; varying vec4 vT; varying vec3 vPo;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aTeinte; vPo = position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec4 vT; varying vec3 vPo; uniform float uL;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\nfloat ve = .82 + .18 * sin(vPo.y * 90. + sin(vPo.x * 60.) * 1.5) * sin(vPo.x * 35. + vPo.z * 42.); diffuseColor.rgb = vT.rgb * mix(ve, 1., step(.01, vT.a));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vT.a > .01) { float c = pow(max(0., dot(normalize(vNormal), normalize(vViewPosition))), 1.4); float h = smoothstep(.17, -.10, vPo.y + .24); totalEmissiveRadiance += vT.rgb * vT.a * uL * mix(.30, 1.9, c * h) * (.93 + .07 * ve); }');
  };
  const bois = [.060, .038, .026], fer = [.016, .016, .020], corde = [.14, .09, .05], papier = [1, .47, .13];
  // bâton tordu, crosse en haut, ligatures
  const L = [peindre(tube([[0, -.25, 0], [.012, .45, .008], [-.014, 1.05, -.006], [.010, 1.62, .012], [.004, 2.02, .004], [-.05, 2.17, .004], [-.16, 2.20, 0], [-.235, 2.12, 0]], .021, 34, 7, .62), bois, 0, (x, y) => .75 + .35 * Math.sin(y * 23 + x * 90))];
  for (const [y, n] of [[1.02, 5], [1.98, 4]]) for (let i = 0; i < n; i++) { const t = new THREE.TorusGeometry(y > 1.5 ? .0185 : .0215, .0042, 4, 10); t.rotateX(Math.PI / 2 + .12); t.translate(y > 1.5 ? .005 : -.013, y + i * .0085, y > 1.5 ? .005 : -.005); L.push(peindre(t, corde)); }
  const baton = new THREE.Mesh(mergeGeometries(L), m); baton.castShadow = baton.receiveShadow = true;
  // lanterne suspendue : origine au point d'accroche
  const S = [], prof = [[.050, -.105], [.083, -.125], [.098, -.18], [.101, -.24], [.096, -.30], [.080, -.352], [.052, -.372]].map(([r, y]) => new THREE.Vector2(r, y));
  const co = new THREE.LatheGeometry([...prof].reverse(), 16); S.push(peindre(co, papier, 1));
  for (const p of prof) { const t = new THREE.TorusGeometry(p.x + .0012, .0021, 4, 16); t.rotateX(Math.PI / 2); t.translate(0, p.y, 0); S.push(peindre(t, fer)); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; S.push(peindre(tube(prof.map((p) => [Math.cos(a) * (p.x + .003), p.y, Math.sin(a) * (p.x + .003)]), .0028, 10, 4), fer)); }
  const chap = new THREE.LatheGeometry([[.074, -.108], [.070, -.098], [.030, -.080], [.012, -.062], [.0001, -.058]].map(([r, y]) => new THREE.Vector2(r, y)), 12); S.push(peindre(chap, fer));
  const socle = new THREE.LatheGeometry([[.0001, -.402], [.020, -.400], [.048, -.386], [.057, -.370], [.054, -.366]].map(([r, y]) => new THREE.Vector2(r, y)), 12); S.push(peindre(socle, fer));
  const ann = new THREE.TorusGeometry(.016, .0026, 5, 12); ann.translate(0, -.045, 0); S.push(peindre(ann, fer)); S.push(peindre(tube([[0, .004, 0], [.004, -.012, 0], [0, -.032, 0]], .0026, 5, 4), fer));
  S.push(peindre(tube([[0, -.40, 0], [.003, -.45, .002], [-.002, -.50, 0]], .0055, 6, 5, 2.1), [.20, .010, .014])); // gland rouge
  const l = new THREE.Mesh(mergeGeometries(S), m); l.position.set(-.235, 2.115, 0); l.castShadow = true;
  const g = new THREE.Group(); g.add(baton, l);
  return { groupe: g, suspendue: l, foyer: new THREE.Vector3(-.235, 1.875, 0), maj(t, dt) { const v = ctx.uniforms.uVent.value.length(); l.rotation.set(.030 * v * Math.sin(t * 1.31) + .012 * Math.sin(t * 2.7), 0, .042 * v * Math.sin(t * 1.07 + 1) + .02); uL.value = .92 + .08 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + .05 * Math.sin(t * 2.1); } };
}
