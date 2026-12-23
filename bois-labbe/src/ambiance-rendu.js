// Rendu final : scène HDR multi-échantillonnée → (occlusion + brume volumétrique + halos, demi-taille) → éclat → étalonnage.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U, COMMUN } from './ambiance-glsl.js';

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const PROF = /* glsl */`uniform sampler2D tProf; uniform vec2 uPN; float lin(float z) { z = z * 2. - 1.; return 2. * uPN.x * uPN.y / (uPN.y + uPN.x - z * (uPN.y - uPN.x)); } float prof(vec2 u) { return lin(textureLod(tProf, u, 0.).r); }`;
const passe = (uniforms, fragmentShader, defines = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, defines, depthTest: false, depthWrite: false, toneMapped: false }));

export function halfFloatOk(renderer) {
  const gl = renderer.getContext(); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;
  const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(t); gl.deleteFramebuffer(f); renderer.resetState(); return ok;
}

export function creerRendu(ctx, { ombres, halos, reglages }) {
  const { renderer: R, scene, camera, q } = ctx, niv = q.post, HF = THREE.HalfFloatType, taille = R.getDrawingBufferSize(new THREE.Vector2());
  let W = taille.x, H = taille.y;
  const cible = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o });
  const S = cible(W, H, { depthBuffer: true, samples: Math.min(4, R.capabilities.maxSamples) }); S.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  const A = cible(W / 2, H / 2), B = cible(W / 2, H / 2), nB = niv > 1 ? 6 : 4, base = niv > 1 ? 2 : 4, bl = [];
  for (let i = 0; i < nB; i++) bl.push([cible(W / base >> i, H / base >> i), cible(W / base >> i, H / base >> i)]);
  const uPN = { value: new THREE.Vector2(camera.near, camera.far) }, tProf = { value: S.depthTexture }, uTx = { value: new THREE.Vector2(1 / W, 1 / H) }, uInvP = { value: camera.projectionMatrixInverse }, uCamM = { value: camera.matrixWorld }, uProj = { value: camera.projectionMatrix };
  const uOmb = { value: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()] }, tO1 = { value: null }, tO2 = { value: null }, uVol = { value: new THREE.Vector4(1, 1, 1, 0) }, uAo = { value: 1 };
  halos.m.uniforms.tProf = tProf; halos.m.uniforms.uPN = uPN;

  // 1. demi-taille : occlusion par horizons (a) + lumière diffusée par la brume (rvb)
  const diffus = niv > 1 ? passe({ ...U, tProf, uPN, uTx, uInvP, uCamM, uProj, uOmb, tO1, tO2, uVol, uAo }, /* glsl */`
precision highp float; precision highp sampler2DShadow; varying vec2 vUv; uniform vec2 uTx; uniform mat4 uInvP, uCamM, uProj; uniform mat4 uOmb[3]; uniform sampler2DShadow tO1, tO2; uniform vec4 uVol; uniform float uAo;
${PROF} ${COMMUN}
vec3 pos(vec2 u) { u = (floor(u / uTx) + .5) * uTx; float z = prof(u); vec2 n = u * 2. - 1.; return vec3(n.x * z / uProj[0][0], n.y * z / uProj[1][1], -z); }
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec2 uc; // centre d'un vrai pixel : au quart de l'image réduite, vUv tombe entre deux pixels
float occ(vec3 p, vec3 n, float g) {
  vec3 V = normalize(-p); float ray = 1.35, sc = min(ray * uProj[1][1] * .5 / -p.z, .22), as = uProj[0][0] / uProj[1][1], ao = 0.; if (sc < uTx.y * 2.) return 1.;
  for (int i = 0; i < DIRS; i++) {
    float f = (float(i) + g) * 3.14159 / float(DIRS); vec2 o = vec2(cos(f), sin(f)); vec3 dv = vec3(o, 0.), od = dv - dot(dv, V) * V, ax = normalize(cross(dv, V)), pn = n - ax * dot(n, ax); float lp = length(pn) + 1e-4, cn = clamp(dot(pn, V) / lp, -1., 1.), na = sign(dot(od, pn)) * acos(cn); 
    vec2 h = vec2(-1.);
    for (int k = 0; k < PAS; k++) { float t = (float(k) + fract(g * 7.3 + float(i) * .618) * .9 + .1) / float(PAS); t *= t; vec2 e = o * vec2(as, 1.) * max(t * sc, uTx.y * 2.5);
      for (int c = 0; c < 2; c++) { vec2 u = uc + (c == 0 ? e : -e); if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) continue; vec3 s = pos(u) - p; float l = length(s), w = clamp(1.25 - l / ray, 0., 1.) * step(.0015 * -p.z, l); float v = mix(-1., dot(s / max(l, 1e-4), V) - .035, w); if (c == 0) h.x = max(h.x, v); else h.y = max(h.y, v); } }
    float a = na + clamp(acos(h.x) - na, -1.5708, 1.5708), b = na + clamp(-acos(h.y) - na, -1.5708, 1.5708);
    ao += lp * .25 * ((cn + 2. * a * sin(na) - cos(2. * a - na)) + (cn + 2. * b * sin(na) - cos(2. * b - na)));
  }
  return clamp(ao / float(DIRS), 0., 1.);
}
void main() {
  uc = (floor(gl_FragCoord.xy) * 2. + .5) * uTx; float z0 = prof(uc), g = grain(gl_FragCoord.xy); vec3 p = pos(uc); float ao = 1.;
  if (z0 < 90.) {
    vec2 dx = vec2(uTx.x, 0.), dy = vec2(0., uTx.y); vec3 r = pos(uc + dx) - p, l = p - pos(uc - dx), t = pos(uc + dy) - p, b = p - pos(uc - dy); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
    ao = mix(1., mix(1., occ(p, n, g), uAo), smoothstep(90., 45., z0));
  }
  // marche dans la brume : lune masquée par les immeubles + lueur des lampes
  vec3 cam = uCamM[3].xyz, dir = mat3(uCamM) * p; float L = length(dir); dir /= L; L = min(L, uVol.z); vec3 som = vec3(0.); float T = 1.;
  float mu = max(dot(dir, uAmbDir), 0.), ph = .04 + .20 * pow(mu, 3.) + .62 * pow(mu, 12.);
  for (int i = 0; i < MARCHE; i++) {
    float f0 = float(i) / float(MARCHE), f1 = float(i + 1) / float(MARCHE), a = f0 * f0 * L, dl = f1 * f1 * L - a; vec3 s = cam + dir * (a + dl * g);
    float bas = exp(-max(s.y - uAmbBrume.w, -3.) / uAmbBrume.z), n = ambBruit(s.xz * .055 + vec2(s.y * .12) + uAmbTemps * vec2(.07, .03)), de = uAmbBrume.x * .8 + uAmbBrume.y * bas * (.35 + 1.3 * n);
    vec3 c = (uOmb[1] * vec4(s, 1.)).xyz; vec2 e = abs(c.xy - .5); float o;
    if (max(e.x, e.y) < .49) o = texture(tO1, vec3(c.xy, min(c.z, 1.))); else { c = (uOmb[2] * vec4(s, 1.)).xyz; e = abs(c.xy - .5); o = max(e.x, e.y) < .49 ? texture(tO2, vec3(c.xy, min(c.z, 1.))) : .5; }
    vec3 dll, la = ambLampe(s, 1., dll); la = min(la, vec3(2.5));
    T *= exp(-de * dl); som += T * de * dl * (vec3(1., .125, .065) * o * ph * uVol.x + la * .085 * uVol.y);
  }
  if (z0 > 1500.) som *= 1. - .75 * smoothstep(.988, .9955, dot(dir, uAmbLune)); // la lune perce
  gl_FragColor = vec4(min(som, vec3(6.)) * (1. - uAmbJour), ao);
}`, { DIRS: niv > 2 ? 3 : 2, PAS: niv > 2 ? 5 : 4, MARCHE: niv > 2 ? 18 : 11 }) : null;

  // 2. lissage croisé qui respecte la profondeur
  const uDir = { value: new THREE.Vector2() }, tIn = { value: null }, lisse = niv > 1 ? passe({ tProf, uPN, tIn, uDir }, /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uDir; ${PROF}
void main() { float z = prof(vUv), w = 1.; vec4 s = texture2D(tIn, vUv);
  for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 u = vUv + uDir * float(i) * 1.15; float k = exp(-float(i * i) * .13) * exp(-abs(prof(u) - z) / (.05 * z + .08)); s += texture2D(tIn, u) * k; w += k; }
  gl_FragColor = s / w; }`) : null;

  // 1 bis. téléphone : rayons par simple balayage vers la lune
  const uL2 = { value: new THREE.Vector3() }, rayons = niv < 2 ? passe({ ...U, tProf, uPN, uL2, uInvP, uCamM, uProj, uVol }, /* glsl */`
precision highp float; varying vec2 vUv; uniform vec3 uL2; uniform mat4 uCamM, uProj; uniform vec4 uVol; ${PROF} ${COMMUN}
void main() { vec3 d = normalize(mat3(uCamM) * vec3((vUv * 2. - 1.) / vec2(uProj[0][0], uProj[1][1]), -1.)); float mu = max(dot(d, uAmbLune), 0.), v = 0., g = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  if (uL2.z > 0. && mu > .3) { vec2 e = (uL2.xy - vUv) / 9.; e *= min(1., .75 / max(length(e) * 9., .001)); for (int i = 0; i < 9; i++) v += step(1200., prof(vUv + e * (float(i) + g))); v /= 9.; }
  gl_FragColor = vec4(vec3(1., .125, .065) * v * (.018 * pow(mu, 3.) + .085 * pow(mu, 14.)) * uVol.x * (1. - uAmbJour), 1.); }`) : null;

  // 3. éclat (chaîne de réductions)
  const uE = { value: new THREE.Vector2() }, tB = { value: null }, uPrem = { value: 1 }, uR = { value: 1 };
  const bas = passe({ tIn, uE, uPrem }, /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uE; uniform float uPrem; vec3 t(vec2 o) { return min(texture2D(tIn, vUv + o * uE).rgb, vec3(24.)); } float k(vec3 c) { return uPrem > .5 ? 1. / (1. + max(c.r, max(c.g, c.b))) : 1.; }
void main() { vec3 a = t(vec2(0.)), b = t(vec2(-1., -1.)), c = t(vec2(1., -1.)), d = t(vec2(-1., 1.)), e = t(vec2(1., 1.)), f = .25 * (t(vec2(-2., 0.)) + t(vec2(2., 0.)) + t(vec2(0., -2.)) + t(vec2(0., 2.)));
  float ka = k(a) * .24, kb = k(b) * .14, kc = k(c) * .14, kd = k(d) * .14, ke = k(e) * .14, kf = k(f) * .20; vec3 s = (a * ka + b * kb + c * kc + d * kd + e * ke + f * kf) / (ka + kb + kc + kd + ke + kf);
  if (uPrem > .5) { float l = max(s.r, max(s.g, s.b)), q = clamp(l - .32, 0., .5); s *= max(q * q * 1., l - .57) / max(l, 1e-4); }
  gl_FragColor = vec4(max(s, 0.), 1.); }`);
  const hautP = passe({ tIn, tB, uE, uR }, /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tIn, tB; uniform vec2 uE; uniform float uR;
void main() { vec2 e = uE; vec3 s = 4. * texture2D(tIn, vUv).rgb; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { if (i == 0 && j == 0) continue; s += texture2D(tIn, vUv + e * vec2(i, j)).rgb * (i == 0 || j == 0 ? 2. : 1.); } gl_FragColor = vec4(texture2D(tB, vUv).rgb + s / 16. * uR, 1.); }`);

  // 4. étalonnage
  const uF = { value: new THREE.Vector4() }, uG = { value: 0 }, uGr = { value: 1 }, tS = { value: S.texture }, tD = { value: A.texture }, tEcl = { value: bl[0][1].texture }, uT2 = { value: new THREE.Vector2() };
  const fin = passe({ ...U, tS, tD, tEcl, tProf, uPN, uTx, uT2, uF, uG, uGr }, /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tS, tD, tEcl; uniform vec2 uTx, uT2; uniform vec4 uF; uniform float uG, uGr, uAmbJour; ${PROF}
float bruit(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 lu(vec2 u) { vec3 x = texture2D(tS, u).rgb; return any(isnan(x)) ? vec3(.2, .1, .05) : clamp(x, 0., 48.); } // pas de pixel infini près des lampes
vec3 courbe(vec3 x) { return clamp(x * (2.32 * x + .10) / (x * (2.26 * x + .62) + .115), 0., 1.); } // filmique, pied adouci
void main() {
  vec3 c = lu(vUv);
#if NIV > 1
  vec3 v = .25 * (lu(vUv + vec2(uTx.x, 0.)) + lu(vUv - vec2(uTx.x, 0.)) + lu(vUv + vec2(0., uTx.y)) + lu(vUv - vec2(0., uTx.y)));
  vec3 dt = c - v; c = max(c + clamp(dt * .55, -.35 * (v + .01), .35 * (v + .01)), 0.);
  // remontée en taille guidée par la profondeur
  float z = prof(vUv), sw = 1e-4; vec4 d = vec4(0.); vec2 b = vUv / uT2 - .5, i0 = floor(b), f = b - i0;
  for (int j = 0; j < 4; j++) { vec2 o = vec2(j & 1, j >> 1), u = (i0 + o + .5) * uT2; float w = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) * exp(-abs(prof(u) - z) / (.03 * z + .05)) + 1e-4; d += texture2D(tD, u) * w; sw += w; } d /= sw;
  float l0 = dot(c, vec3(.3, .55, .15)), ao = mix(d.a, 1., clamp(l0 * .9, 0., .75)); c *= mix(vec3(.40, .42, .56) * ao + ao * vec3(.60, .58, .44), vec3(1.), ao);
#else
  vec4 d = texture2D(tD, vUv);
#endif
  c += d.rgb + texture2D(tEcl, vUv).rgb * uF.y; c *= uF.x;
  // étalonnage : ombres indigo, hautes lumières rouge-orangé
  float l = dot(c, vec3(.2126, .7152, .0722)); vec3 tein = mix(vec3(.90, .97, 1.22), vec3(1.07, .985, .90), smoothstep(.015, .45, l)); c = mix(vec3(l), c, uF.z) * mix(tein, vec3(1.), uAmbJour);
  c.b *= 1. - .42 * smoothstep(.25, .8, (c.r - max(c.g, c.b)) / (c.r + 1e-4)) * (1. - uAmbJour); // le rouge reste rouge, pas magenta
  float pic = max(c.r, max(c.g, c.b)); c = mix(c, vec3(pic), smoothstep(1.2, 9., pic) * .38); // les très hautes lumières pâlissent
  c = courbe(c) + mix(vec3(.0011, .0015, .0040), vec3(0.), uAmbJour);
  vec2 q = vUv - .5; c *= 1. - uF.w * smoothstep(.22, .82, length(q * vec2(1.05, 1.)));
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  float gr = bruit(gl_FragCoord.xy + uG * 61.7) + bruit(gl_FragCoord.yx * 1.3 + uG * 17.) - 1.; c += gr * uGr * (.013 * (1. - .6 * l) + .003) * (1. - uAmbJour);
  gl_FragColor = vec4(c, 1.);
}`, { NIV: niv });

  // 5. remontée à la définition de l'écran, qui suit les contours (principe « EASU » de FidelityFX FSR 1, © AMD, licence MIT) + grain
  const fine = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), tL = { value: fine.texture }, uTL = { value: new THREE.Vector4() };
  const monte = passe({ ...U, tL, uTL, uG }, /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tL; uniform vec4 uTL; uniform float uG, uAmbJour;
float bruit(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 pr(vec2 i) { return texture2D(tL, (i + .5) * uTL.xy).rgb; } float lu(vec3 c) { return c.g + .5 * (c.r + c.b); }
void bord(inout vec2 d, inout float l, float w, float a, float b, float c, float e, float f) {
  float x = e - b, y = f - a; d += vec2(x, y) * w; float lx = clamp(abs(x) / max(max(abs(e - c), abs(c - b)), 1e-4), 0., 1.), ly = clamp(abs(y) / max(max(abs(f - c), abs(c - a)), 1e-4), 0., 1.); l += (lx * lx + ly * ly) * w; }
void prise(inout vec4 s, vec2 o, vec2 d, vec2 t, float lob, float lim, vec3 c) {
  vec2 v = vec2(dot(o, d), dot(o, vec2(-d.y, d.x))) * t; float r = min(dot(v, v), lim), b = .4 * r - 1., a = lob * r - 1.; b = 1.5625 * b * b - .5625; s += vec4(c, 1.) * (b * a * a); }
void main() {
  vec2 p = vUv * uTL.zw - .5, i = floor(p), f = p - i;
  vec3 b = pr(i + vec2(0, -1)), c = pr(i + vec2(1, -1)), e = pr(i + vec2(-1, 0)), m = pr(i), g = pr(i + vec2(1, 0)), h = pr(i + vec2(2, 0)), k0 = pr(i + vec2(-1, 1)), j = pr(i + vec2(0, 1)), k = pr(i + vec2(1, 1)), l = pr(i + vec2(2, 1)), n = pr(i + vec2(0, 2)), o = pr(i + vec2(1, 2));
  float bl = lu(b), cl = lu(c), el = lu(e), ml = lu(m), gl = lu(g), hl = lu(h), il = lu(k0), jl = lu(j), kl = lu(k), ll = lu(l), nl = lu(n), ol = lu(o); vec2 d = vec2(0.); float q = 0.;
  bord(d, q, (1. - f.x) * (1. - f.y), bl, el, ml, gl, jl); bord(d, q, f.x * (1. - f.y), cl, ml, gl, hl, kl); bord(d, q, (1. - f.x) * f.y, ml, il, jl, kl, nl); bord(d, q, f.x * f.y, gl, jl, kl, ll, ol);
  float r = dot(d, d); d = r < 3e-5 ? vec2(1., 0.) : d * inversesqrt(r); q *= .5; q *= q;
  float et = 1. / max(abs(d.x), abs(d.y)), lob = .5 - .29 * q, lim = 1. / lob; vec2 t = vec2(1. + (et - 1.) * q, 1. - .5 * q); vec4 s = vec4(0.);
  prise(s, vec2(0, -1) - f, d, t, lob, lim, b); prise(s, vec2(1, -1) - f, d, t, lob, lim, c); prise(s, vec2(-1, 1) - f, d, t, lob, lim, k0); prise(s, vec2(0, 1) - f, d, t, lob, lim, j); prise(s, -f, d, t, lob, lim, m); prise(s, vec2(-1, 0) - f, d, t, lob, lim, e);
  prise(s, vec2(1, 1) - f, d, t, lob, lim, k); prise(s, vec2(2, 1) - f, d, t, lob, lim, l); prise(s, vec2(2, 0) - f, d, t, lob, lim, h); prise(s, vec2(1, 0) - f, d, t, lob, lim, g); prise(s, vec2(1, 2) - f, d, t, lob, lim, o); prise(s, vec2(0, 2) - f, d, t, lob, lim, n);
  vec3 x = clamp(s.rgb / s.w, min(min(m, g), min(j, k)), max(max(m, g), max(j, k)));
  float gr = bruit(gl_FragCoord.xy + uG * 61.7) + bruit(gl_FragCoord.yx * 1.3 + uG * 17.) - 1.; gl_FragColor = vec4(x + gr * .012 * (1. - uAmbJour), 1.);
}`, { NIV: niv });

  const dess = (p, t) => { R.setRenderTarget(t); p.render(R); };
  let grand = false; const tailler = () => {
    R.getDrawingBufferSize(taille); const ech = ctx.echelle ?? 1; grand = ech < .97; W = Math.max(2, Math.round(taille.x * (grand ? ech : 1))); H = Math.max(2, Math.round(taille.y * (grand ? ech : 1))); if (grand) { fine.setSize(W, H); uTL.value.set(1 / W, 1 / H, W, H); } uGr.value = grand ? 0 : 1; S.setSize(W, H); A.setSize(Math.ceil(W / 2), Math.ceil(H / 2)); B.setSize(Math.ceil(W / 2), Math.ceil(H / 2));
    bl.forEach((p, i) => p.forEach((t) => t.setSize(Math.max(2, W / base >> i), Math.max(2, H / base >> i)))); uTx.value.set(1 / W, 1 / H); uT2.value.set(1 / A.width, 1 / A.height);
  };
  tailler(); ctx.ecouter('taille', tailler);
  const v = new THREE.Vector3(); let img = 0;
  return {
    cibles: { S, A, B, bl },
    rendre() {
      const auto = R.autoClear; R.autoClear = true; uPN.value.set(camera.near, camera.far);
      R.setRenderTarget(S); R.render(scene, camera); R.autoClear = false;
      const L = ombres.lumieres; for (let i = 1; i < 3; i++) { uOmb.value[i].copy(L[i].shadow.matrix); } tO1.value = L[1].shadow.map?.depthTexture || null; tO2.value = L[2].shadow.map?.depthTexture || null;
      uVol.value.set(reglages.rayons, reglages.lueur, niv > 2 ? 190 : 150, 0); uAo.value = reglages.occlusion;
      if (diffus) { dess(diffus, A); tIn.value = A.texture; uDir.value.set(1 / A.width, 0); dess(lisse, B); tIn.value = B.texture; uDir.value.set(0, 1 / A.height); dess(lisse, A); }
      else { v.copy(U.uAmbLune.value).multiplyScalar(1000).add(camera.position).project(camera); uL2.value.set(v.x * .5 + .5, v.y * .5 + .5, v.z < 1 && v.z > -1 ? 1 : 0); dess(rayons, A); }
      R.setRenderTarget(A); halos.m.uniforms.uForce.value = reglages.halos * (1 - U.uAmbJour.value); R.render(halos.scene, camera);
      let src = S.texture, w = W, h = H; for (let i = 0; i < nB; i++) { tIn.value = src; uE.value.set((i ? 1 : base / 2) / w, (i ? 1 : base / 2) / h); uPrem.value = i ? 0 : 1; dess(bas, bl[i][0]); src = bl[i][0].texture; w = bl[i][0].width; h = bl[i][0].height; }
      let bs = bl[nB - 1][0].texture; for (let i = nB - 2; i >= 0; i--) { tIn.value = bs; tB.value = bl[i][0].texture; uE.value.set(1 / bl[i + 1][0].width, 1 / bl[i + 1][0].height); uR.value = .82; dess(hautP, bl[i][1]); bs = bl[i][1].texture; }
      uF.value.set(reglages.exposition, reglages.eclat / nB, reglages.saturation, reglages.vignette); uG.value = ctx.test ? 1 : (img++ % 64); dess(fin, grand ? fine : null); if (grand) dess(monte, null); R.autoClear = auto;
    },
  };
}
