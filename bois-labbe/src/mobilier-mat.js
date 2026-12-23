// Matières du mobilier : pièces (couleur par sommet + atlas), transparents (grillages, vitres), voitures, ombre de contact.
import * as THREE from 'three';
const FEU = 'float feuVal(float a, float t){ if (a < .5) return 0.; if (a < 1.5) return 1.; float w = t * 7. + a * 40.; float c = step(.965, fract(sin(floor(t * 9. + a * 91.)) * 437.58)); return max(0., 1. + .45 * (sin(w) * .4 + sin(w * 2.37 + 1.) * .3 + sin(w * 5.1) * .18 - .12)) * (1. - .8 * c); }\n';
function piece(m, ctx, cle) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTemps = ctx.uniforms.uTemps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat; varying vec3 vMat; varying float vFeu; uniform float uTemps;\n#ifdef USE_INSTANCING\nattribute float aPlus;\n#endif\n' + FEU)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat;\n#ifdef USE_INSTANCING\nvFeu = feuVal(aPlus, uTemps);\n#else\nvFeu = 1.;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMat; varying float vFeu;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vMat.z * vFeu;');
  };
  m.customProgramCacheKey = () => cle; return m;
}
export async function matieres(ctx) {
  const T = ctx.charge.texture, [atlas, grille, coul, nr] = await Promise.all([T('tex/mobilier-atlas.webp', { repete: false }), T('tex/mobilier-grille.webp', {}), T('tex/mobilier-autos.webp', { repete: false }), T('tex/mobilier-autos-n.webp', { repete: false, couleur: false })]);
  for (const t of [atlas, grille, coul, nr]) t.anisotropy = ctx.q.nom === 'bas' ? 2 : 8;
  const pieces = piece(new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true }), ctx, 'mob-pieces');
  const claires = piece(new THREE.MeshStandardMaterial({ map: grille, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: .02 }), ctx, 'mob-claires');
  const autos = new THREE.MeshStandardMaterial({ map: coul, normalMap: nr });
  autos.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPlus; varying float vEtat; varying vec3 vPl, vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEtat = aPlus; vPl = position; vNl = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vEtat; varying vec3 vPl, vNl;
float hMob(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bMob(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hMob(i), hMob(i + vec2(1, 0)), f.x), mix(hMob(i + vec2(0, 1)), hMob(i + 1.), f.x), f.y); }`)
      .replace('#include <color_fragment>', `float peint = diffuseColor.a; diffuseColor.rgb *= mix(vec3(1.), vColor.rgb, peint); diffuseColor.a = 1.;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .042, .03), clamp(vEtat * .5 * (.4 + bMob(vPl.xy * 2.3 + vPl.z * 3.)), 0., 1.));
float feuille = 0.;
if (vEtat > .6) { vec2 pf = vPl.xz * 13.; vec2 c = floor(pf), l = fract(pf) - .5 + (vec2(hMob(c + 3.), hMob(c + 9.)) - .5) * .5; float a = hMob(c) * 6.28; l = mat2(cos(a), -sin(a), sin(a), cos(a)) * l;
  feuille = step(length(l * vec2(1., 1.7)), .42) * step(.5 - .55 * bMob(vPl.xz * 1.7), hMob(c + 5.)) * smoothstep(.45, .8, vNl.y); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.13, .022, .012), vec3(.2, .085, .02), hMob(c + 1.)) * (1. - .5 * length(l)), feuille); }`)
      .replace('#include <roughnessmap_fragment>', 'vec3 nr = texture2D(normalMap, vNormalMapUv).xyz; float roughnessFactor = mix(max(.09, nr.z), .8, max(feuille, vEtat * .35));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = peint * .3 * (1. - feuille);')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3((nr.xy * 2. - 1.) * normalScale, 0.); mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);');
  };
  autos.customProgramCacheKey = () => 'mob-autos';
  const n = 48, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = Math.max(0, Math.abs(i / (n - 1) * 2 - 1) - .62) / .38, y = Math.max(0, Math.abs(j / (n - 1) * 2 - 1) - .5) / .5, k = Math.max(0, 1 - Math.hypot(x, y)); d.fill(255 * k * k * (3 - 2 * k) * .86, (j * n + i) * 4, (j * n + i) * 4 + 4); }
  const tc = new THREE.DataTexture(d, n, n); tc.magFilter = tc.minFilter = THREE.LinearFilter; tc.needsUpdate = true;
  const contact = new THREE.MeshBasicMaterial({ color: 0, alphaMap: tc, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return { pieces, claires, autos, contact };
}
