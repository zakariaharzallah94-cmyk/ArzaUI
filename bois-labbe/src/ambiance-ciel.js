// Ciel : dégradé indigo, lune géante, nuages déchirés éclairés par-dessous, étoiles, lignes d'horizon, corbeaux. Sert aussi à la carte de reflets.
import * as THREE from 'three';
import { U, COMMUN } from './ambiance-glsl.js';

const FRAG = /* glsl */`
precision highp float; varying vec3 vDir; uniform sampler2D tLune, tNuages; uniform float uRayon, uEnv; uniform vec2 uVentC;
${COMMUN}
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float b1(float x) { float i = floor(x), f = fract(x); return mix(h11(i), h11(i + 1.), f * f * (3. - 2. * f)); }
// ligne d'horizon lointaine : bois et immeubles
float crete(float a, float g) { float e = a * 57.3, r = .008 + .010 * b1(e * .23 + g) + .0035 * b1(e * 2.3 + g * 3.) + .0018 * b1(e * 9. + g); float c = floor(e * .55 + g * 7.), k = h11(c + g * 13.); if (k > .62) r = max(r, .010 + .021 * h11(c * 3.7 + g) * step(.12, fract(e * .55 + g * 7.)) * step(fract(e * .55 + g * 7.), .3 + .55 * h11(c + 5.))); return r; }
void main() {
  vec3 d = normalize(vDir); float y = d.y, mu = clamp(dot(d, uAmbLune), -1., 1.), a = acos(mu);
  vec3 bas = ambCielBrume(d), rouge = vec3(1., .105, .055);
  vec3 c = mix(vec3(.0040, .0060, .0215), vec3(.0110, .0145, .048), exp(-max(y, 0.) * 2.6));
  c += rouge * (.010 * exp(-a * 1.5) + .060 * exp(-a * 5.5));
  // étoiles
  if (y > .02 && uEnv < .5) {
    vec3 s = abs(d); vec2 g = s.y > .6 ? d.xz / d.y : s.x > s.z ? d.zy / d.x : d.xy / d.z; g = g * 95. + (s.y > .6 ? 0. : s.x > s.z ? 91. : 217.); vec2 i = floor(g), f = fract(g) - .5; float r = h21(i);
    if (r > .80) { vec2 o = (vec2(h21(i + 7.3), h21(i + 3.1)) - .5) * .7; float t = length(f - o), w = max(fwidth(g.x) + fwidth(g.y), .012) * .55, m = pow((r - .80) * 5., 5.); w = min(w, .2);
      c += mix(vec3(.75, .82, 1.), vec3(1., .72, .6), h21(i + 1.7)) * smoothstep(w * 1.1, 0., t) * (.03 + .75 * m) * (.8 + .2 * sin(uAmbTemps * (1. + 3. * r) + r * 90.)) * smoothstep(.03, .25, y) * smoothstep(.12, .5, a); }
  }
  // lune
  vec3 lx = normalize(cross(vec3(0., 1., 0.), uAmbLune)), ly = cross(uAmbLune, lx); vec2 p = vec2(dot(d, lx), dot(d, ly)) / sin(uRayon); float r2 = length(p), fw = fwidth(r2) + .002, disque = mu > 0. ? smoothstep(1. + fw, 1. - fw, r2) : 0.;
  if (disque > 0.) {
    float l = texture2D(tLune, p * .4975 + .5).r; l = pow(l, 1.55);
    vec3 m = mix(vec3(.085, .0028, .0050), vec3(1.30, .115, .055), smoothstep(.02, .78, l)); m += vec3(1.1, .34, .14) * smoothstep(.50, 1., l); m *= .62 + .38 * smoothstep(-1.1, .7, p.y) ;
    m *= mix(1., .35, uEnv); c = mix(c, m + bas * .10, disque);
  }
  c += rouge * (1. - disque) * .22 * exp(-max(a - uRayon, 0.) * 22.);
  // nuages : voile haut puis nappes déchirées
  float hz = smoothstep(.015, .16, y); vec2 q = d.xz / (max(y, 0.) + .11), ql = uAmbLune.xz / (uAmbLune.y + .11), vl = normalize(ql - q + 1e-4);
  float pr = exp(-a * 3.2), pg = exp(-a * 1.25);
  if (y > .0) {
    float v = texture2D(tNuages, q * .046 + uVentC * .35 + .37).g; v = smoothstep(.30, .95, v) * hz; c = mix(c, vec3(.0135, .0145, .040) + rouge * (.055 * pg + .20 * pr), v * .42 * (1. - .75 * disque));
    vec2 uv = q * .083 + uVentC; vec4 t0 = texture2D(tNuages, uv), t1 = texture2D(tNuages, uv + vl * .017); float n = t0.r * .86 + .14 * texture2D(tNuages, uv * 3.1 + uVentC * .6).r, n1 = t1.r;
    float al = smoothstep(.22, .74, n) * hz, bord = clamp((n - n1) * 2.6 + .28, 0., 1.), fin = al * (1. - al) * 4.;
    vec3 k = vec3(.0078, .0088, .024) + rouge * (bord * (.009 + .055 * pg + .44 * pr) + fin * (.005 + .26 * pr) + .005 * pg) + vec3(.004, .006, .018) * bord;
    c = mix(c, k, al * mix(.94, .34 , disque));
  }
  // horizon : brume et silhouettes
  c = mix(c, bas, exp(-max(y, 0.) * 13.) * .93);
  if (uEnv < .5 && y < .06 && y > -.02) {
    float az = atan(d.x, d.z), f = fwidth(y) + .0004, k1 = crete(az, 3.), k2 = crete(az, 11.) * .62;
    c = mix(c, bas * .80 + vec3(.001, .001, .003), smoothstep(f, -f, y - k1) * .85);
    c = mix(c, bas * .62, smoothstep(f, -f, y - k2) * .85);
    vec2 g = vec2(az * 420., y * 420.), i = floor(g); float lu = step(.987, h21(i)) * step(y, k2 - .002) * smoothstep(.5, .1, length(fract(g) - .5)); c += vec3(1., .42, .12) * lu * .30;
  }
  if (y < 0.) c = mix(c, mix(bas * .8, vec3(.012, .012, .020), uEnv), smoothstep(0., -.05, y));
  if (uEnv > .5) c += vec3(.10, .045, .018) * exp(-abs(y - .015) * 16.) * .28; // lueur de la ville dans les reflets
  c = mix(c, mix(vec3(.62, .68, .76), vec3(.30, .42, .62), clamp(y * 1.6, 0., 1.)), uAmbJour);
  gl_FragColor = vec4(max(c, 0.), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const VOL = /* glsl */`
attribute vec4 aVol; uniform float uAmbTemps; uniform vec3 uCentre; varying vec3 vP;
void main() {
  float t = uAmbTemps, f = aVol.x, w = .055 + .035 * fract(f * 7.3), an = f * 6.283 + t * w * (fract(f * 13.7) > .22 ? 1. : -1.), ray = 26. + 74. * aVol.y;
  vec3 c = uCentre + vec3(cos(an) * ray, 14. * sin(f * 40. + t * .23) + 26. * aVol.z, sin(an) * ray);
  vec3 av = normalize(vec3(-sin(an), .12 * cos(f * 40. + t * .23), cos(an))) * (fract(f * 13.7) > .22 ? 1. : -1.), co = normalize(cross(av, vec3(0., 1., 0.)));
  float plane = smoothstep(.2, .8, sin(t * .5 + f * 30.) * .5 + .5), b = sin(t * (7.5 + 3. * aVol.w) + f * 50.) * mix(1., .12, plane) * .75 + .15;
  vec3 p = position * 1.15; p = c + co * p.x * cos(b) * 1. + vec3(0., 1., 0.) * (abs(p.x) * sin(b) + p.y) + av * p.z; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

export async function creerCiel(ctx) {
  const [tl, tn] = await Promise.all([ctx.charge.texture('tex/ambiance-lune.webp', { repete: false, couleur: false }), ctx.charge.texture('tex/ambiance-nuages.webp', { couleur: false })]);
  const vent = { value: new THREE.Vector2() }, faire = (env) => new THREE.ShaderMaterial({
    uniforms: { ...U, tLune: { value: tl }, tNuages: { value: tn }, uRayon: { value: .098 }, uEnv: { value: env }, uVentC: vent }, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: FRAG,
  });
  const m = faire(0), ciel = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m); m.userData.sansAmbiance = true; ciel.frustumCulled = false; ciel.renderOrder = 900; ciel.name = 'ciel'; ctx.scene.add(ciel);
  ctx.scene.background = null; ctx.scene.fog = null;
  // corbeaux : corps + deux ailes, silhouettes devant la lune et autour de la tour
  const g = new THREE.InstancedBufferGeometry(), n = 26, a = new Float32Array(n * 4); let s = 7; const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .55, .13, 0, -.1, 0, 0, -.62, 0, 0, .55, 0, 0, -.62, -.13, 0, -.1, .06, 0, .3, 1, .02, -.02, .06, 0, -.22, -.06, 0, .3, -.06, 0, -.22, -1, .02, -.02, .55, .01, .22, 1, .02, -.02, .06, 0, .3, -.55, .01, .22, -.06, 0, .3, -1, .02, -.02], 3));
  for (let i = 0; i < n * 4; i++) a[i] = h(); g.setAttribute('aVol', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const mc = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uCentre: { value: new THREE.Vector3(-85, 78, -112) } }, vertexShader: VOL, fragmentShader: `precision highp float; varying vec3 vP; ${COMMUN} void main() { gl_FragColor = vec4(ambBrume(vec3(.0025, .002, .004), vP, cameraPosition, vec2(0.), 0.), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  mc.userData.sansAmbiance = true; const corbeaux = new THREE.Mesh(g, mc); corbeaux.frustumCulled = false; corbeaux.name = 'corbeaux'; ctx.scene.add(corbeaux);
  return {
    ciel, corbeaux, vent,
    reflets() { const sc = new THREE.Scene(), me = new THREE.Mesh(ciel.geometry, faire(1)); me.frustumCulled = false; sc.add(me); const p = new THREE.PMREMGenerator(ctx.renderer), r = p.fromScene(sc, 0, .1, 10); p.dispose(); return r.texture; },
  };
}
