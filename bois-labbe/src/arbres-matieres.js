// Matières des arbres : écorce + rameaux détourés, translucidité à contre-jour de la lune, vent, fondus tramés entre niveaux de détail.
import * as THREE from 'three';

export const GLSL_VENT = /* glsl */`
uniform float uTemps; uniform vec2 uVent;
vec3 ventArbre(vec3 p, vec3 o, float h, float souple, float ph) {
  float f = length(uVent); vec2 d = uVent / max(f, 1e-3);
  float raf = .5 + .5 * sin(dot(o.xz, d) * .045 - uTemps * .55) * sin(uTemps * .23 + o.z * .02);
  vec3 r = vec3(0.); float hh = max(h, 0.);
  r.xz += d * hh * hh * .00030 * f * (1.1 + sin(uTemps * .9 + o.x * .3) + raf * 1.8);
  float b = smoothstep(1.2, 7., hh) * .075 * f * (.35 + raf);
  r += b * vec3(sin(uTemps * 1.3 + p.x * .7 + p.y * .4), .55 * sin(uTemps * 1.7 + p.z * .8 + p.x * .3), cos(uTemps * 1.1 + p.z * .7 + p.y * .45));
  r += souple * .055 * f * (.3 + raf) * vec3(sin(uTemps * 5.1 + ph * 40. + p.x * 3.), .7 * sin(uTemps * 6.3 + ph * 60.), cos(uTemps * 4.7 + ph * 50.));
  return r;
}`;
export const GLSL_TRAME = /* glsl */`float trame() { return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); }`;
// lune à travers les feuilles : à placer juste après <lights_fragment_begin> (directLight = dernière lumière directionnelle, ombre comprise)
export const contreJour = (feuille, ao) => /* glsl */`
#if ( NUM_DIR_LIGHTS > 0 ) || ( NUM_SUN_LIGHTS > 0 )
{ float ct = saturate(dot(geometryViewDir, -directLight.direction)), dos = saturate(.35 - dot(geometryNormal, directLight.direction));
  reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * RECIPROCAL_PI * ((pow(ct, 5.) * uContre + dos * .55) * ${feuille} * ${ao}); }
#endif`;

export async function chargerTextures(ctx) {
  const [feuilles, ec, en] = await Promise.all([ctx.charge.texture('tex/arbres-feuilles.webp', { retourner: false, repete: false, couleur: false }), ctx.charge.texture('tex/arbres-ecorce.webp', { retourner: false, couleur: false }), ctx.charge.texture('tex/arbres-ecorce-n.webp', { retourner: false, couleur: false })]);
  const couches = (t) => { const im = t.image, s = im.width, c = document.createElement('canvas'); c.width = s; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const a = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, s, im.height).data.buffer), s, s, im.height / s); a.format = THREE.RGBAFormat; a.wrapS = a.wrapT = THREE.RepeatWrapping; a.magFilter = THREE.LinearFilter; a.minFilter = THREE.LinearMipmapLinearFilter; a.generateMipmaps = true; a.anisotropy = 4; a.needsUpdate = true; t.dispose(); return a; };
  return { feuilles, ecorce: couches(ec), ecorceN: couches(en) };
}

// Bois : teintes par couche d'écorce (érable gris, platane clair, pin roux, cèdre sombre)
const BOIS = [[.42, .38, .36], [.60, .56, .50], [.40, .27, .22], [.26, .22, .21]];

/** niveau 0 = détaillé, 1 = allégé ; uN = distances de fondu [d0a, d0b, d1a, d1b] en mètres pour un arbre de 10 m */
export function matiereArbre(ctx, tex, niveau, U) {
  const m = new THREE.MeshLambertMaterial({ map: tex.feuilles, side: THREE.DoubleSide, vertexColors: false }); m.defines = { ['ARBRE_N' + niveau]: 1 };
  const uniformes = { uTemps: ctx.uniforms.uTemps, uVent: ctx.uniforms.uVent, uEcorce: { value: tex.ecorce }, uEcorceN: { value: tex.ecorceN }, uBois: { value: BOIS.map((b) => new THREE.Vector3(...b)) }, ...U };
  m.alphaToCoverage = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformes);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 extra; varying vec4 vX; varying vec3 vTeinte; varying float vF; uniform vec4 uNiveaux; uniform vec3 uOeil;
${GLSL_VENT}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec3 o = batchingMatrix[3].xyz; vec4 pm = batchingMatrix * vec4(transformed, 1.); vec3 v = ventArbre(pm.xyz, o, pm.y - o.y, extra.z, extra.w); transformed += (v * mat3(batchingMatrix)) / dot(batchingMatrix[1].xyz, batchingMatrix[1].xyz);
  vec4 ci = getBatchingColor(getIndirectIndex(gl_DrawID)); vTeinte = ci.rgb; vX = vec4(extra.x, extra.y * 255., extra.z, extra.w); float dd = distance(o.xz, uOeil.xz) / ci.w, f0 = 1. - smoothstep(uNiveaux.x, uNiveaux.y, dd), f1 = 1. - smoothstep(uNiveaux.z, uNiveaux.w, dd);
#ifdef ARBRE_N0
  vF = f0;
#else
  vF = f0 > 0. ? -f0 : f1;
#endif
}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
#ifdef ARBRE_N0
  if (vF <= 0.) gl_Position = vec4(0., 0., -9., 1.);
#else
  if (vF <= -1. || vF == 0.) gl_Position = vec4(0., 0., -9., 1.);
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uEcorce, uEcorceN; uniform vec3 uBois[4]; uniform float uContre; varying vec4 vX; varying vec3 vTeinte; varying float vF;
${GLSL_TRAME}`)
      .replace('#include <map_fragment>', `
{ float tr = trame(); if (vF > 0. ? tr > vF : tr < -vF) discard; }
float estBois = step(.5, vX.y); vec4 f4 = texture2D(map, vMapUv); int couche = int(max(vX.y - .5, 0.)); vec3 ec = texture(uEcorce, vec3(vMapUv, float(couche))).rgb, ecN = texture(uEcorceN, vec3(vMapUv, float(couche))).rgb * 2. - 1.;
if (estBois < .5) {
  vec2 dx = dFdx(vMapUv) * 2048., dy = dFdy(vMapUv) * 2048.; float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))), a = f4.a * (1. + lod * .24);
  vec3 nf = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); a *= smoothstep(.04, .28, abs(dot(nf, normalize(vViewPosition)))); a = clamp((a - .44) / max(fwidth(a), .06) + .5, 0., 1.); if (a < .04) discard; diffuseColor.a = a; // bord des feuilles adouci par le multi-échantillonnage
  vec3 A = vTeinte * vec3(1.10, .74, .80), B = vTeinte * vec3(1.02, 1.42, .92); diffuseColor.rgb = mix(vec3(.10, .075, .06), mix(A, B, f4.g), f4.b) * (f4.r * 1.75);
} else diffuseColor.rgb = uBois[couche] * ec * 1.5;
float feu = (1. - estBois) * f4.b, aoA = vX.x;`)
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
if (estBois < .5) normal = normalize(vNormal);
else { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapUv), s1 = dFdy(vMapUv); vec3 g1 = cross(q1, normal), g0 = cross(normal, q0), T = g1 * s0.x + g0 * s1.x, Bt = g1 * s0.y + g0 * s1.y; float dt = max(dot(T, T), dot(Bt, Bt)); if (dt > 0.) normal = normalize(mat3(T * inversesqrt(dt), Bt * inversesqrt(dt), normal) * vec3(ecN.xy * 1.3, max(ecN.z, .2))); }`)
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + contreJour('feu', 'mix(.35, 1., aoA)'))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= aoA * 1.15; reflectedLight.directDiffuse *= mix(.35, 1., aoA);`);
  };
  m.customProgramCacheKey = () => 'arbre' + niveau; return m;
}
export function matiereOmbre(ctx, tex) {
  const m = new THREE.MeshDepthMaterial({ map: tex.feuilles, side: THREE.DoubleSide }); m.defines = { ARBRE_OMBRE: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTemps: ctx.uniforms.uTemps, uVent: ctx.uniforms.uVent });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 extra; varying float vMat;
${GLSL_VENT}`).replace('#include <begin_vertex>', `#include <begin_vertex>
vMat = extra.y * 255.; { vec3 o = batchingMatrix[3].xyz; vec4 pm = batchingMatrix * vec4(transformed, 1.); vec3 v = ventArbre(pm.xyz, o, pm.y - o.y, extra.z, extra.w); transformed += (v * mat3(batchingMatrix)) / dot(batchingMatrix[1].xyz, batchingMatrix[1].xyz); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMat;').replace('#include <map_fragment>', 'if (vMat < .5 && texture2D(map, vMapUv).a < .38) discard;');
  };
  m.customProgramCacheKey = () => 'arbre-ombre'; m.userData.sansAmbiance = true; return m;
}
