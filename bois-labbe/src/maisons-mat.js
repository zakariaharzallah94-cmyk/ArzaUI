// Matériaux des maisons : un seul programme opaque (16 matières en tableau + atlas) et un transparent (décalques, verre, barreaux).
import * as THREE from 'three';
const ECH = [2, 4, 2, 3, 2.5, 2.6, 2, 2, 1.6, 1.5, 2.1, 6, 2, 1.92, 1.6, 2];

async function tableau(chemin, cote, srgb, aniso) {
  const im = await createImageBitmap(await (await fetch('assets/tex/' + chemin)).blob(), { premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = c.height = cote * 4; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cote * 4, cote * 4); im.close?.();
  const D = new Uint8Array(cote * cote * 4 * 16), l = cote * 4; for (let k = 0; k < 16; k++) { const s = g.getImageData((k % 4) * cote, (k >> 2) * cote, cote, cote).data; for (let y = 0; y < cote; y++) D.set(s.subarray(y * l, y * l + l), (k * cote + cote - 1 - y) * l); }
  const t = new THREE.DataArrayTexture(D, cote, cote, 16); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t;
}

const VERT = `attribute vec4 aTeinte; attribute vec4 aMat; varying vec2 vUvm; varying vec4 vTeinte; flat varying vec4 vMat; varying vec3 vPm; varying vec3 vNm; uniform float uTemps;`;
const VERT2 = `vUvm = uv; vTeinte = aTeinte; vMat = aMat; vNm = normal; vPm = position;
if (int(aMat.y + .5) == 2) { float b = 1. - aTeinte.a; float s = sin(uTemps * 1.7 + position.x * 1.3 + position.z) * .6 + sin(uTemps * 2.9 + position.z * 2.1) * .4; transformed += normal * s * .09 * b; }`;
const FRAG = `varying vec2 vUvm; varying vec4 vTeinte; flat varying vec4 vMat; varying vec3 vPm; varying vec3 vNm; uniform float uTemps; uniform vec3 uLune; uniform float uLueur;
vec3 cielReflet(vec3 R){ float h = clamp(R.y, 0., 1.); vec3 c = mix(vec3(.050,.042,.085), vec3(.012,.018,.050), sqrt(h)); float l = max(dot(R, normalize(uLune)), 0.); return c + vec3(1.,.17,.09) * (pow(l, 6.) * .10 + pow(l, 60.) * .5); }`;

export async function materiaux(ctx) {
  const an = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy()), cote = ctx.q.nom === 'bas' ? 256 : 512;
  const [tC, tR, tA, tM, tD] = await Promise.all([tableau('maisons-couches.webp', cote, true, an), tableau('maisons-relief.webp', cote, false, an), ctx.charge.texture('tex/maisons-atlas.webp', { repete: false }), ctx.charge.texture('tex/maisons-masque.webp', { repete: false, couleur: false }), ctx.charge.texture('tex/maisons-decal.webp', { repete: false })]);
  const U = { uTemps: ctx.uniforms.uTemps, uLune: ctx.uniforms.uLune, uLueur: { value: 2.1 }, tCouches: { value: tC }, tRelief: { value: tR }, tAtlas: { value: tA }, tMasque: { value: tM }, tDecal: { value: tD } };

  const opaque = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); opaque.name = 'maisons';
  opaque.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT2);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tCouches; uniform sampler2DArray tRelief; uniform sampler2D tAtlas; uniform sampler2D tMasque;\n${FRAG}\nconst float ECH[16] = float[16](${ECH.map((v) => v.toFixed(3)).join(',')}); float mRug, mLum, mVer; vec3 mNor;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
int mL = int(vMat.x + .5); vec3 mT = pow(vTeinte.rgb, vec3(2.2)); mLum = 0.; mVer = 0.; mNor = vec3(0., 0., 1.);
if (mL < 16) {
  vec2 q = vUvm / ECH[mL]; vec3 c = texture(tCouches, vec3(q, float(mL))).rgb, r = texture(tRelief, vec3(q, float(mL))).rgb; mNor.xy = r.xy * 2. - 1.; mNor.z = sqrt(max(.05, 1. - dot(mNor.xy, mNor.xy))); mRug = r.z; mLum = vTeinte.a * step(vMat.y, 1.5);
  vec2 g = vec2(vPm.x * .71 + vPm.z * .69, vPm.y * 1.1 + (vPm.x - vPm.z) * .35) * .043; float n1 = texture(tCouches, vec3(g, 4.)).g, n2 = texture(tCouches, vec3(g.yx * 2.7 + .37, 4.)).g; float n = clamp((n1 + n2 * .6) * 1.55 - .1, 0., 1.);
  c *= .80 + .38 * n;
  float s = vMat.w / 255.; if (s > 0.) { float H = vMat.z * .1, h = vUvm.y, u = vPm.x * .8 + vPm.z * .83; float cou = texture(tCouches, vec3(u * .19, .31, 4.)).g * .7 + texture(tCouches, vec3(u * .047, .77, 4.)).g * .6;
    float bas = exp(-max(h, 0.) * 1.5) * (.45 + n), haut = exp(-max(H - h, 0.) * (1.1 + 1.6 * cou)) * smoothstep(.22, .62, cou); c = mix(c, c * vec3(.30, .30, .27), clamp(s * bas, 0., .85)); c = mix(c, c * vec3(.33, .32, .34), clamp(s * haut * .9, 0., .8)); c = mix(c, vec3(dot(c, vec3(.33))) * vec3(.42, .50, .30), clamp(s * smoothstep(.62, .95, n) * exp(-max(h, 0.) * .9), 0., .6)); mRug = mix(mRug, .55, clamp(s * bas, 0., .6)); }
  diffuseColor.rgb = c * mT;
} else { vec3 c = texture2D(tAtlas, vUvm).rgb, m = texture2D(tMasque, vUvm).rgb; diffuseColor.rgb = c * mT; mLum = m.r * vTeinte.a; mVer = m.g; mRug = .62; if (vMat.y > .5 && vMat.y < 1.5) mLum *= .55 + .3 * sin(uTemps * 7. + vPm.x) * sin(uTemps * 3.1 + vPm.z) + .15 * step(.4, fract(uTemps * .9 + vPm.x)); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(mRug, .06, 1.), .12, mVer);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (mL < 16) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vUvm), s1 = dFdy(vUvm); vec3 a = cross(q1, normal), b = cross(normal, q0), t = a * s0.x + b * s1.x, d = a * s0.y + b * s1.y; float e = max(dot(t, t), dot(d, d)), k = e == 0. ? 0. : inversesqrt(e); normal = normalize(t * (mNor.x * k) + d * (mNor.y * k) + normal * mNor.z); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * mLum * uLueur;
if (mVer > .01) { vec3 v = normalize(vPm - cameraPosition), nn = normalize(vNm); float f = .06 + .94 * pow(1. - max(dot(-v, nn), 0.), 4.); totalEmissiveRadiance += cielReflet(reflect(v, nn)) * mVer * (f * 1.6 + .25); diffuseColor.rgb *= 1. - .5 * mVer; }`);
  };
  opaque.customProgramCacheKey = () => 'maisons-opaque';

  const clair = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }); clair.name = 'maisons-transparent';
  clair.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT2);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tDecal; ${FRAG}\nfloat mVer, mRug;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
int mL = int(vMat.x + .5); vec3 mT = pow(vTeinte.rgb, vec3(2.2)); mVer = 0.; mRug = .7; vec4 c = vec4(1.);
if (mL == 0) { c = texture2D(tDecal, vUvm); c.rgb *= mT; c.a *= vTeinte.a; }
else if (mL == 1) { c = vec4(mT * .05, .16); mVer = 1.; mRug = .08; }
else { float x = vUvm.x / (vMat.z * .1 * .1), w = fwidth(x), b = vMat.w / 255., d = abs(fract(x) - .5); float a = smoothstep(b * .5 + w * .7, b * .5 - w * .7, d); c = vec4(mT, mix(a, b, clamp(w * 2. - .5, 0., 1.))); mRug = .4; }
diffuseColor = c; if (vMat.y > 2.5) mRug = .9;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mRug;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (vMat.y > 2.5) totalEmissiveRadiance += diffuseColor.rgb * .55;
if (mVer > .5) { vec3 v = normalize(vPm - cameraPosition), nn = normalize(vNm) * (gl_FrontFacing ? 1. : -1.); float f = .05 + .95 * pow(1. - max(dot(-v, nn), 0.), 4.); totalEmissiveRadiance += cielReflet(reflect(v, nn)) * (f * 2.4 + .1); diffuseColor.a = clamp(.10 + f * .6, 0., .8); }`);
  };
  clair.customProgramCacheKey = () => 'maisons-clair';
  return { opaque, clair, U };
}
