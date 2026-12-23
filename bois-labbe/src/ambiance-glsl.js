// Fonctions GLSL communes (brume, carte de lumière, ombres) et branchement dans les matériaux standards.
import * as THREE from 'three';

const noir = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); noir.needsUpdate = true;
export const RAYON = 700;
export const U = {
  uAmbLum: { value: noir }, uAmbVol: { value: noir }, uAmbTemps: { value: 0 },
  uAmbLune: { value: new THREE.Vector3(0, .3, -1).normalize() }, uAmbDir: { value: new THREE.Vector3(0, .4, -1).normalize() },
  uAmbBrume: { value: new THREE.Vector4(.0016, .0068, 9, 11) }, // densité de fond, densité basse, hauteur, niveau du sol
  uAmbNappe: { value: .05 }, uAmbLampe: { value: 1 }, uAmbJour: { value: 0 }, uAmbRebond: { value: .3 },
  uAmbOmbreT: { value: new THREE.Vector3(1 / 2048, 1 / 2048, 1 / 2048) },
};

export const COMMUN = /* glsl */`
uniform sampler2D uAmbLum, uAmbVol; uniform float uAmbTemps, uAmbNappe, uAmbLampe, uAmbJour, uAmbRebond;
uniform vec3 uAmbLune, uAmbDir; uniform vec4 uAmbBrume;
vec2 ambUv(vec2 p) { return p * ${(1 / (2 * RAYON)).toFixed(9)} + .5; }
// couleur de la brume (et du ciel à l'horizon) dans la direction d
vec3 ambCielBrume(vec3 d) {
  float m = dot(d, uAmbLune), a = m * .5 + .5, p = a * a * a, q = pow(max(m, 0.), 12.), s = pow(max(m, 0.), 90.);
  vec3 c = mix(vec3(.0125, .0205, .052), vec3(.034, .021, .047), p) + vec3(.135, .017, .012) * q + vec3(.22, .030, .012) * s;
  return mix(c * (1.12 - .42 * clamp(d.y * 2., 0., 1.)), vec3(.55, .6, .66), uAmbJour);
}
float ambBruit(vec2 p) {
  p += vec2(sin(p.y * .61 + 1.3), sin(p.x * .53)) * 1.1; p += vec2(sin(p.y * 1.27), sin(p.x * 1.13 + 2.)) * .55;
  float a = sin(p.x) * sin(p.y * 1.13 + .7); p = mat2(.8, -.6, .6, .8) * p * 2.17; return clamp(.5 + .36 * a + .22 * sin(p.x) * sin(p.y), 0., 1.);
}
// lumière des lampes en q : éclairement perpendiculaire, direction vers la lampe
vec3 ambLampe(vec3 q, float niveau, out vec3 dir) {
  vec2 u = ambUv(q.xz); vec3 e = textureLod(uAmbLum, u, niveau).rgb; dir = vec3(0., 1., 0.);
  if (e.r + e.g + e.b < .0004) return vec3(0.);
  vec3 v = textureLod(uAmbVol, u, 0.).xyz; v = vec3(v.x, v.z - q.y, v.y); float d2 = dot(v.xz, v.xz), r2 = d2 + v.y * v.y;
  dir = v / sqrt(r2 + .01); return e * uAmbLampe * min((d2 + 6.75) / (r2 + .5), 7.);
}
vec3 ambBrume(vec3 c, vec3 p, vec3 cam, vec2 dehors, float additif) {
  vec3 v = p - cam; float L = length(v); vec3 d = v / max(L, .001);
  float H = uAmbBrume.z, a = exp(-max(cam.y - uAmbBrume.w, -3.) / H), b = exp(-max(p.y - uAmbBrume.w, -3.) / H);
  float k = abs(v.y) > .02 ? (a - b) * H / v.y : a, tau = L * (uAmbBrume.x + uAmbBrume.y * k);
  float sol = textureLod(uAmbVol, ambUv(p.xz + dehors), 0.).w, h = max(p.y - sol, 0.);          // nappe rampante au ras du sol
  float n = ambBruit(p.xz * .085 + uAmbTemps * vec2(.09, .045)); tau += uAmbNappe * min(L, 55.) * exp(-h * 1.6) * n * n * smoothstep(9., 6., sol - uAmbBrume.w);
  float T = exp(-tau * (1. - uAmbJour));
  vec3 f = ambCielBrume(d) + textureLod(uAmbLum, ambUv(mix(cam.xz, p.xz, .85)), 4.).rgb * .10 * uAmbLampe * exp(-max(p.y - uAmbBrume.w - 4., 0.) * .12);
  return mix(f * (1. - additif), c, T);
}
`;

const OMBRES = /* glsl */`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 2
uniform vec3 uAmbOmbreT;
#define AMB_CASCADES
#if AMB_QUALITE > 1
// filtre en tente 5×5 (9 lectures filtrées) : bords doux et stables, sans grain
float ambPcf(sampler2DShadow m, vec3 c, float t) {
  vec2 uv = c.xy / t, b = floor(uv + .5); float s = uv.x + .5 - b.x, q = uv.y + .5 - b.y; b = (b - .5) * t;
  vec3 wu = vec3(4. - 3. * s, 7., 1. + 3. * s), wv = vec3(4. - 3. * q, 7., 1. + 3. * q);
  vec3 u = vec3((3. - 2. * s) / wu.x - 2., (3. + s) / 7., s / wu.z + 2.) * t + b.x, v = vec3((3. - 2. * q) / wv.x - 2., (3. + q) / 7., q / wv.z + 2.) * t + b.y;
  float r = 0.;
  r += wv.x * (wu.x * texture(m, vec3(u.x, v.x, c.z)) + wu.y * texture(m, vec3(u.y, v.x, c.z)) + wu.z * texture(m, vec3(u.z, v.x, c.z)));
  r += wv.y * (wu.x * texture(m, vec3(u.x, v.y, c.z)) + wu.y * texture(m, vec3(u.y, v.y, c.z)) + wu.z * texture(m, vec3(u.z, v.y, c.z)));
  r += wv.z * (wu.x * texture(m, vec3(u.x, v.z, c.z)) + wu.y * texture(m, vec3(u.y, v.z, c.z)) + wu.z * texture(m, vec3(u.z, v.z, c.z)));
  return r / 144.;
}
#else
float ambPcf(sampler2DShadow m, vec3 c, float t) {
  vec2 o = vec2(.75, .28) * t; return .25 * (texture(m, vec3(c.xy + o, c.z)) + texture(m, vec3(c.xy - o, c.z)) + texture(m, vec3(c.xy + vec2(-o.y, o.x), c.z)) + texture(m, vec3(c.xy + vec2(o.y, -o.x), c.z)));
}
#endif
float ambBord(vec3 c) { vec2 e = abs(c.xy - .5) * 2.; return smoothstep(.84, .97, max(e.x, e.y)); }
float ambOmbre() {
  if (!receiveShadow) return 1.;
  vec3 c0 = vDirectionalShadowCoord[0].xyz, c1 = vDirectionalShadowCoord[1].xyz, c2 = vDirectionalShadowCoord[2].xyz;
  c0.z = min(c0.z + directionalLightShadows[0].shadowBias, 1.); c1.z = min(c1.z + directionalLightShadows[1].shadowBias, 1.); c2.z = min(c2.z + directionalLightShadows[2].shadowBias, 1.);
  float f = ambBord(c0), s0 = 1., s1 = 1.;
  if (f < 1.) s0 = ambPcf(directionalShadowMap[0], c0, uAmbOmbreT.x);
  if (f > 0.) {
    float g = ambBord(c1); if (g < 1.) s1 = ambPcf(directionalShadowMap[1], c1, uAmbOmbreT.y);
    if (g > 0.) { float k = ambBord(c2), s2 = .55; if (k < 1.) s2 = mix(ambPcf(directionalShadowMap[2], c2, uAmbOmbreT.z), .55, k); s1 = mix(s1, s2, g); }
    s0 = mix(s0, s1, f);
  }
  return s0;
}
#endif
`;

const PARTIE_LUMIERE = /* glsl */`
float ambAo = 1., ambOmb = 1.; vec3 ambE = vec3(0.);
// part de ciel visible, par trois cônes dans la carte des hauteurs (immeubles + relief)
float ambCiel(vec3 p, vec3 n) {
  vec3 d = normalize(n + vec3(0., .6, 0.)), q; float o; 
  q = p + d * 2.5; o = 1. - .42 * clamp((textureLod(uAmbVol, ambUv(q.xz), 0.).w - q.y) * .32 + .75, 0., 1.);
  q = p + d * 7.; o *= 1. - .40 * clamp((textureLod(uAmbVol, ambUv(q.xz), 1.5).w - q.y) * .114 + .75, 0., 1.);
#if AMB_QUALITE > 1
  q = p + d * 20.; o *= 1. - .38 * clamp((textureLod(uAmbVol, ambUv(q.xz), 2.8).w - q.y) * .04 + .75, 0., 1.);
#endif
  return o;
}
`;

// boucle des lumières directionnelles : une seule lune, trois cascades
const DIRECT = /* glsl */`
vec3 ambPos = ((vec4(-vViewPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz, ambNor = normalize((vec4(geometryNormal, 0.) * viewMatrix).xyz);
ambAo = ambCiel(ambPos, ambNor);
#if NUM_DIR_LIGHTS > 0 && defined(RE_Direct)
{
  getDirectionalLightInfo(directionalLights[0], directLight);
#ifdef AMB_CASCADES
  ambOmb = ambOmbre();
#endif
  vec3 lune = directLight.color; directLight.color *= ambOmb;
  RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  // contre-jour : liseré sur les surfaces rasantes, lumière au travers des feuilles
  float cj = max(-dot(geometryViewDir, directLight.direction), 0.), ras = 1. - clamp(dot(geometryNormal, geometryViewDir), 0., 1.);
  reflectedLight.directSpecular += lune * ambOmb * (.12 * cj * cj * pow(ras, 4.) * smoothstep(.0, .22, dot(geometryNormal, directLight.direction)));
#ifdef AMB_FEUILLE
  reflectedLight.directDiffuse += lune * ambOmb * diffuseColor.rgb * (.10 + .55 * pow(cj, 4.)) * clamp(.35 - dot(geometryNormal, directLight.direction), 0., 1.);
#endif
}
#endif
#if defined(RE_Direct)
{
  vec3 dl; ambE = ambLampe(ambPos + ambNor * .6, 0., dl);
  if (ambE.r > .0003) {
    directLight.color = ambE; directLight.direction = normalize((viewMatrix * vec4(dl, 0.)).xyz); directLight.visible = true;
#ifdef STANDARD
    float rug = material.roughness; material.roughness = max(rug, .3);
#endif
    RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
#ifdef STANDARD
    material.roughness = rug;
#endif
  }
}
#endif
`;
const APRES = /* glsl */`
#if defined(RE_IndirectDiffuse)
  irradiance += ambE * .10 + textureLod(uAmbLum, ambUv(ambPos.xz + ambNor.xz * 3.), 3.).rgb * uAmbLampe * uAmbRebond * exp(-max(ambPos.y - textureLod(uAmbVol, ambUv(ambPos.xz + ambNor.xz * 4.), 1.).w - 3., 0.) * .16) ;
  irradiance *= mix(ambAo, 1., .12);
#endif
`;

const INDIRECT = /* glsl */`
#if defined(RE_IndirectDiffuse)
  iblIrradiance *= ambAo;
#endif
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
{ // reflets : les immeubles cachent le ciel, leurs murs renvoient les lampes
  vec3 r = normalize((vec4(reflect(-geometryViewDir, geometryNormal), 0.) * viewMatrix).xyz); vec3 q = ambPos + ambNor * 2.2 + r * 9.;
  float o = clamp((textureLod(uAmbVol, ambUv(q.xz), 1.).w - q.y) * .5 + .3, 0., 1.);
#if AMB_QUALITE > 1
  vec3 q2 = ambPos + ambNor * 4. + r * 26.; o = max(o, clamp((textureLod(uAmbVol, ambUv(q2.xz), 2.).w - q2.y) * .22 + .3, 0., 1.));
#endif
  o *= smoothstep(.05, .35, dot(r, ambNor));
  vec3 mur = vec3(.013, .015, .034) + textureLod(uAmbLum, ambUv(ambPos.xz + r.xz * 8.), 2.5).rgb * .035 * uAmbLampe;
  radiance = mix(radiance, mur + radiance * .12, o) * mix(1., ambAo, .55);
#ifdef STANDARD
  radiance *= mix(1., .22, smoothstep(.82, .97, ambNor.y) * smoothstep(.14, .30, material.roughness)); // sol rugueux : pas de voile clair au ras du sol
#endif
}
#endif
`;

const ouvrante = THREE.ShaderChunk.lights_fragment_begin;
const i0 = ouvrante.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), i1 = ouvrante.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
const i2 = ouvrante.indexOf('#if defined( RE_IndirectSpecular )', i1);
if (i0 < 0 || i1 < 0 || i2 < 0) throw new Error('ambiance : découpe three.js inattendue');
const DEBUT_LUMIERES = ouvrante.slice(0, i0) + DIRECT + ouvrante.slice(i1, i2) + APRES + ouvrante.slice(i2);

const eclaires = ['isMeshStandardMaterial', 'isMeshLambertMaterial', 'isMeshPhongMaterial', 'isMeshToonMaterial'];
const bruts = ['isMeshBasicMaterial', 'isPointsMaterial', 'isLineBasicMaterial', 'isSpriteMaterial', 'isMeshMatcapMaterial'];
const faits = new WeakSet();

export function creerBrancher(q) {
  const qual = { bas: 1, moyen: 2, haut: 3 }[q.nom] || 2;
  return function brancher(m) {
    if (!m || faits.has(m) || m.userData?.sansAmbiance || m.isShaderMaterial) return m;
    const lit = eclaires.some((k) => m[k]), brut = !lit && bruts.some((k) => m[k]); if (!lit && !brut) return m;
    faits.add(m); m.fog = false;
    const avant = m.onBeforeCompile, cleProto = m.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey, cle = m.customProgramCacheKey;
    const feuille = lit && (m.userData.feuille ?? (m.alphaTest > 0 && m.side === THREE.DoubleSide)), add = m.blending === THREE.AdditiveBlending;
    const suffixe = `|amb${qual}${lit ? 'L' : 'B'}${feuille ? 'F' : ''}${add ? 'A' : ''}`;
    m.onBeforeCompile = function (s, r) {
      avant.call(this, s, r); Object.assign(s.uniforms, U);
      let f = s.fragmentShader, v = s.vertexShader; const def = `#define AMB_QUALITE ${qual}\n${feuille ? '#define AMB_FEUILLE\n' : ''}`;
      const brume = (p, dehors) => `#include <opaque_fragment>\n gl_FragColor.rgb = ambBrume(gl_FragColor.rgb, ${p}, cameraPosition, ${dehors}, ${add ? '1.' : '0.'}); gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(48.));`;
      if (lit) {
        f = f.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + COMMUN + OMBRES + PARTIE_LUMIERE);
        f = f.replace('#include <lights_fragment_begin>', DEBUT_LUMIERES).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + INDIRECT);
        f = f.replace('#include <opaque_fragment>', brume('ambPos', 'ambNor.xz * 2.3'));
      } else {
        v = v.replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\nvarying vec3 vAmbVue;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vAmbVue = mvPosition.xyz;');
        f = f.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nvarying vec3 vAmbVue;\n' + COMMUN).replace('#include <opaque_fragment>', brume('((vec4(vAmbVue, 1.) - viewMatrix[3]) * viewMatrix).xyz', 'vec2(0.)'));
      }
      s.fragmentShader = def + f; s.vertexShader = v;
    };
    m.customProgramCacheKey = function () { return (cleProto ? avant.toString() : cle.call(this)) + suffixe; };
    m.needsUpdate = true; return m;
  };
}
