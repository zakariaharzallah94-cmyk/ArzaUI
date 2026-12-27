/* Le tourbillon : ciel bleu, planète de points, l'homme en ombre, et la plongée au défilement. WebGL pur. */
(() => {
const cv = document.getElementById('mer'); if (!cv) return;
const gl = cv.getContext('webgl', {antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__capture});
/* L : hauteur de la ligne de lumière (0 = tout est encore un plan, 1.1 = tout est réel) ; qui / attendu : silhouette présente / place dessinée ; trace : le plan qui se dessine */
const T = window.Tourbillon = {p: 0, pret: false, ok: !!gl, actif: true, L: 1.1, qui: 'homme', attendu: 'homme', trace: 1};
if (!gl) { document.documentElement.classList.add('sans-gl'); return; }
const mobile = Math.min(innerWidth, innerHeight) < 700;

/* ---------- petites maths ---------- */
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nor = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[i + 4] * b[j * 4 + 1] + a[i + 8] * b[j * 4 + 2] + a[i + 12] * b[j * 4 + 3]; return o; };
const persp = (f, a, n, z) => { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]; };

/* ---------- géométrie commune : la surface qui se creuse ---------- */
const SURF = `
uniform float uD, uT, uSpin; uniform vec3 uSouris;
const float A = 1.7, M = 17., R = 120.;
float creux(float r){ float x = clamp((r - A) / (M - A), 0., 1.); return pow(1. - x, 3.4); }
uniform float uMer;
float cuve(float r){ return 1.15 * smoothstep(1., 9., r) * (1. - smoothstep(13., 46., r)); }
float haut(float r){ return -r * r / (2. * R) - uD * creux(r) + uMer * cuve(r); }
float onde(float r){ return .07 * sin(r * 1.5 - uT * 1.1) * smoothstep(.6, 3., r) * exp(-r * .05); }
/* bras du tourbillon : deux vagues enroulées, montée douce et chute raide ; x = hauteur, y = où l'on est dans la vague */
float tour(float r, float th){ return 2. * (th + 3.6 * log(r + 1.1)) + .55 * sin(2. * th + r * .33) + .6 * sin(r * .62 - th + 1.) - uT * .34; }
float env(float r){ return smoothstep(1.3, 3.6, r) * exp(-r * .05) * .46; }
float profil(float f){ return f < .74 ? pow(f / .74, 1.7) : pow((1. - f) / .26, 1.35); }
vec2 bras(float r, float th){ float f = fract(tour(r, th) / 6.28318); return vec2(profil(f) * env(r), f); }`;
/* la ligne d'eau à l'écran, en fraction de la hauteur : dessous, on est sous la surface */
const LIGNE = `
uniform vec3 uBo; float bord(float x){ return uBo.x + uBo.y * (sin(x * 2.6 + uBo.z * 1.5) * .55 + sin(x * 6.1 - uBo.z * 2.3) * .26 + sin(x * 13. + uBo.z * 3.1) * .09); }`;
const CIELV = `
vec3 cielv(vec3 d, vec3 L){ float y = max(d.y, 0.), a = dot(normalize(d.xz + 1e-4), normalize(L.xz)); float g = exp(-pow(max(1. - a, 0.) / .045, .8)); vec3 c = mix(vec3(.10,.44,.62), vec3(.035,.21,.42), smoothstep(0., .22, y)); c = mix(c, vec3(.022,.12,.27), smoothstep(.18, .75, y)); return c + vec3(.62,.60,.50) * g * exp(-y * 7.5) + vec3(.10,.20,.22) * exp(-y * 4.) * smoothstep(-.2, 1., a); }`;
const COUL = `
uniform float uFond;
vec3 mer(float d){ /* blanc en haut, bleu profond au milieu, blanc tout en bas */
  float t = d / 46.; vec3 c = mix(vec3(.985,.995,1.), vec3(.60,.86,.93), smoothstep(.015,.10,t)); c = mix(c, vec3(.05,.55,.73), smoothstep(.08,.22,t)); c = mix(c, vec3(.027,.33,.55), smoothstep(.2,.36,t)); c = mix(c, vec3(.03,.18,.37), smoothstep(.36,.6,t));
  return c; }
vec3 clair(vec3 c, float t){ return mix(mix(c, vec3(.42,.80,.91), smoothstep(0., .55, t)), vec3(1.), smoothstep(.35, 1., t)); }`;
T.plan = !!gl.getExtension('OES_standard_derivatives');
const prog = (v, f, x = '') => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, (t === gl.FRAGMENT_SHADER ? x : '') + 'precision highp float;' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } const at = {}, m = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); for (let i = 0; i < m; i++) { const a = gl.getActiveAttrib(p, i); at[a.name] = gl.getAttribLocation(p, a.name); } return {p, u, at}; };
const BR = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;

const pCiel = prog(`attribute vec2 a; varying vec2 v; void main(){ v = a; gl_Position = vec4(a, 0., 1.); }`, `varying vec2 v; uniform float uT, uAsp; ${BR}
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(.8, .6, -.6, .8) * p * 2.03 + 3.1; a *= .5; } return s; }
void main(){ vec2 q = v * vec2(max(uAsp, .75), 1.) + vec2(3.7, 1.9); float t = uT * .02, y = v.y * .5 + .5; vec2 w = vec2(fbm(q * vec2(.7, 1.6) + t), fbm(q * vec2(.7, 1.6) + vec2(5.2 - t, 1.3))) - .5; float n = fbm(q * vec2(.55, 1.9) + w * 1.5 + vec2(t, 0.)), m = fbm(q * vec2(1.3, 4.2) + w * 1.1 + vec2(9. - t * 1.6, 2.));
  vec3 c = mix(vec3(.030,.275,.465), vec3(.018,.105,.245), smoothstep(.45, 1., y)); float nu = smoothstep(.40, .74, n), fi = smoothstep(.46, .80, m); c = mix(c, vec3(.030,.36,.545), nu * .62 * smoothstep(1.15, .5, y)); c += vec3(.05,.30,.34) * fi * nu * .55; c = mix(c, vec3(.014,.085,.205), smoothstep(.50, .26, n) * .6);
  gl_FragColor = vec4(c, 1.); }`);
const pFond = prog(`attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, .9999, 1.); }`, `varying vec2 v; uniform sampler2D s; uniform vec2 uPx, uRe; uniform vec4 uLu; ${LIGNE} ${BR}
void main(){ vec2 e = uPx; vec3 c = texture2D(s, v).rgb * .4 + (texture2D(s, v + e).rgb + texture2D(s, v - e).rgb + texture2D(s, v + e * vec2(1,-1)).rgb + texture2D(s, v + e * vec2(-1,1)).rgb) * .15; float ly = v.y - uLu.y, lx = (v.x - uLu.x) * uLu.z; float ta = smoothstep(.7, 1.3, uLu.z), g = exp(-abs(ly) / mix(.010, .026, ta)) * exp(-lx * lx / .16) * .80 + exp(-abs(ly) / mix(.035, .085, ta)) * exp(-lx * lx / .42) * mix(.16, .26, ta); float tx = exp(-pow((ly - .20) / .17, 2.)) * exp(-pow((v.x - .5) * uLu.z / .62, 2.)); c = mix(c, c * vec3(.62,.70,.78), tx * uLu.w); c = mix(c, vec3(.74,.95,1.), g * uLu.w); if (v.y < bord(gl_FragCoord.x / uRe.y)) c = mix(vec3(.006,.085,.215), vec3(.02,.24,.42), smoothstep(.3, 1., v.y)); gl_FragColor = vec4(c + (h2(gl_FragCoord.xy * .0137) - .5) * .022, 1.); }`);
const pSol = prog(`attribute vec2 a; uniform mat4 uM; varying float d, r; varying vec3 vW; ${SURF} void main(){ r = a.x; float y = haut(r); d = -y - r * r / (2. * R); vW = vec3(cos(a.y) * r, y + mix(onde(r), bras(r, a.y).x, uMer), sin(a.y) * r); gl_Position = uM * vec4(vW, 1.); }`,
`varying float d, r; varying vec3 vW; uniform sampler2D uEa, uEc; uniform vec3 uOe; uniform vec2 uRe, uLs; uniform float uBlanc, uNuit, uEcu; ${SURF} ${COUL} ${LIGNE} ${CIELV} ${BR}
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec3 mer3(){
  vec2 P = vW.xz; float rr = max(length(P), .02), th = atan(P.y, P.x); vec2 rh = P / rr, to = vec2(-rh.y, rh.x); vec3 V = normalize(uOe - vW), L = normalize(vec3(uLs.x, .13, uLs.y));
  float loin = smoothstep(11., 30., rr), om = -1.7 / (2.2 + .34 * rr * rr) - .012, T1 = 7., f1 = fract(uT / T1), f2 = fract(uT / T1 + .5), k = abs(1. - 2. * f1);   /* le courant tourne plus vite au centre : deux temps fondus l'un dans l'autre */
  float a1 = om * (f1 - .5) * T1, a2 = om * (f2 - .5) * T1; vec2 p1 = rot(P, -a1), p2 = rot(P, -a2) + 13.7;
  vec3 n1 = texture2D(uEa, p1 * .115).rgb + texture2D(uEa, p1 * .37 + .31).rgb - 1., n2 = texture2D(uEa, p2 * .115).rgb + texture2D(uEa, p2 * .37 + .31).rgb - 1.;
  vec2 pe = mix(rot(n1.xy, a1), rot(n2.xy, a2), k) * .62; float hh = mix(n1.z, n2.z, k);
  vec3 l1 = texture2D(uEa, rot(P, .6) * .034 + uT * vec2(.0045, .0030)).rgb - .5, l2 = texture2D(uEa, rot(P, -.35) * .098 - uT * vec2(.006, -.008) + .5).rgb - .5; pe += (l1.xy * 1.1 + l2.xy * .55) * mix(.36, 1., loin) * smoothstep(1., 5., rr); hh = mix(hh, l1.z + l2.z, loin);
  vec2 br = bras(rr, th); float e = .012; float dh = (profil(fract(br.y + e)) - profil(fract(br.y - e))) / (2. * e) / 6.28318 * env(rr); vec2 gr = (to / rr + 3.6 * rh / (rr + 1.1)) * 2. * dh; gr += rh * (cuve(rr + .1) - cuve(rr - .1)) * 5.; gr = clamp(gr, -.75, .75);
  float an = .035 * sin(rr * 5.2 - uT * 2.4) * exp(-rr * .62) * smoothstep(.25, .9, rr); vec2 so = P - uSouris.xy; float ds = length(so) + .05; pe += so / ds * sin(ds * 7. - uT * 9.) * exp(-ds * .85) * uSouris.z * .34; float fuite = 1. - smoothstep(22., 78., rr) * .72;
  vec3 N = normalize(vec3(-(pe * fuite + gr + rh * an * 5.), 1.).xzy); float nv = max(dot(N, V), .02), F = .02 + .98 * pow(1. - nv, 5.); vec3 Rf = reflect(-V, N); Rf.y = abs(Rf.y);
  /* le corps de l'eau : bleu profond, turquoise là où la lumière traverse la crête */
  float cr = br.x / .46, tr = pow(max(dot(-V.xz, L.xz), 0.), 2.) ; vec3 c = mix(vec3(.008,.090,.205), vec3(.012,.235,.400), smoothstep(-.35, .55, hh + cr * .8 - .2)); c += vec3(.02,.34,.40) * (smoothstep(.45, 1.05, cr + hh * .7) * (.35 + .9 * tr)); c += vec3(.02,.20,.26) * exp(-rr * rr * .035);
  c = mix(c, cielv(Rf, L), min(F * 1.25, 1.)); float sl = max(dot(Rf, L), 0.); float pr = mix(.30, 1., smoothstep(3., 15., dot(P, uLs.xy) + 5.)); c += vec3(.80,.97,1.) * (pow(sl, 420.) * 2.6 + pow(sl, 70.) * .34 * pr + pow(sl, 12.) * .07) * pr;
  /* l'écume : sur la crête, traînée derrière elle, autour des pieds, moutons au loin */
  float ta = mix(texture2D(uEc, p1 * .023).b, texture2D(uEc, p2 * .023).b, k), g = br.y, Lr = log(rr + 1.1), dr = step(0., P.x);
  float ba = 3.6 * Lr - uT * .17, h1 = atan(P.y, P.x), h3 = atan(-P.y, -P.x) + 3.14159265; vec2 q1 = vec2((h1 + ba) * .47746, Lr * 1.7 + uT * .035), q2 = vec2((h3 + ba) * .47746, q1.y);
  float fi = mix(texture2D(uEc, q2).r, texture2D(uEc, q1).r, dr), fj = mix(texture2D(uEc, q2 * vec2(3., 2.3) + .37).r, texture2D(uEc, q1 * vec2(3., 2.3) + .37).r, dr), de = mix(texture2D(uEc, p1 * .30).r, texture2D(uEc, p2 * .30).r, k);
  float cv = smoothstep(.55, .80, g) * (1. - smoothstep(.90, 1., g)) * .95 + (1. - smoothstep(0., .16, g)) * .40 + smoothstep(.12, .62, g) * .30; cv *= smoothstep(1.7, 3.6, rr) * exp(-max(rr - 7., 0.) * .040); cv *= .30 + 1.15 * smoothstep(.30, .70, ta);
  cv += exp(-pow((rr - 1.2) / .34, 2.)) * .34 + uEcu * smoothstep(17., 2., rr) * .42; cv = clamp(cv, 0., .70); float la = max(max(fi, fj * .90), de * .80), ec = smoothstep(1. - cv, 1. - cv + .30, la) * smoothstep(.02, .14, cv);
  float mo = smoothstep(.62, .84, texture2D(uEc, P * .0135 + uT * .0012).b) * smoothstep(.12, .36, l1.z + l2.z * .4) * smoothstep(10., 22., rr); ec = max(ec, mo * smoothstep(.45, .9, texture2D(uEc, P * .19).r) * .8);
  float ndl = clamp(dot(N, normalize(vec3(L.x, .55, L.z))) * .5 + .5, 0., 1.); c = mix(c, mix(vec3(.26,.56,.72), vec3(.93,.985,1.), clamp(ndl * ndl * .95 + (la - .62) * .55, 0., 1.)), ec * (.90 - .35 * loin));
  float kk = dot(P, uLs.xy), la2 = abs(P.x * uLs.y - P.y * uLs.x); vec3 br2 = mix(vec3(.07,.38,.56), vec3(.80,.96,1.), exp(-pow(la2 / max(kk * .30 + 3., 1.), 2.)) * step(0., kk)); return mix(c, br2, smoothstep(26., 84., rr) * .85); }
float voile(vec2 P){ float L = log(r + 1.1), S = L * 1.15 - d * .040 + uT * .012, k = 1.9 * L - d * .055 - uT * .05 - uSpin * 5.5 / (1.6 + r), dr = step(0., P.x); vec2 a = vec2((atan(P.y, P.x) + k) * .31831, S), b = vec2((atan(-P.y, -P.x) + 3.14159265 + k) * .31831, a.y); float f = mix(texture2D(uEc, b).r, texture2D(uEc, a).r, dr), g = mix(texture2D(uEc, b * vec2(.5, .8) + .3).b, texture2D(uEc, a * vec2(.5, .8) + .3).b, dr), h = mix(texture2D(uEc, b * vec2(2., 3.1) + .7).r, texture2D(uEc, a * vec2(2., 3.1) + .7).r, dr); float fin = mix(texture2D(uEc, b * vec2(3., 7.) + .15).r, texture2D(uEc, a * vec2(3., 7.) + .15).r, dr); return smoothstep(.34, .72, g) * (.16 + .84 * smoothstep(.48, .98, f * .45 + h * .30 + fin * .25)) * smoothstep(1.2, 3.6, r) * smoothstep(44., 18., r); }
vec3 dessous(){  /* sous la surface : plus de blanc en haut, des rides de lumière qui dansent */
  vec2 P = vW.xz; vec3 c = mix(vec3(.018,.32,.52), mer(max(d, 12.)) * vec3(.7,.86,.92), smoothstep(2., 14., d)); c = mix(c, vec3(.006,.085,.215), smoothstep(2., 22., r) * (1. - .30 * smoothstep(6., 34., d))); c *= mix(1., .72, smoothstep(10., 30., d)); float a = texture2D(uEa, P * .15 + uT * .013).b, b = texture2D(uEa, P * .21 - uT * .016 + .4).b; float ca = pow(clamp(1. - abs(a + b - 1.) * 5., 0., 1.), 3.); return c + vec3(.22,.52,.56) * ca * .22 * smoothstep(26., 3., d) * smoothstep(17., 1., r) + vec3(.20,.48,.50) * exp(-r * r * .075) + vec3(.02,.16,.19) * exp(-r * .16) ; }
void main(){ vec3 c = mer(d); float bas = uD > 1. ? smoothstep(uD * mix(.62, .10, smoothstep(.1, .8, uBlanc)), uD * .985, d) * smoothstep(8., 30., uD) : 0.;
  if (uNuit > .5) { c = clair(c, max(bas, uBlanc)); c = mix(vec3(.05,.42,.58), vec3(.022,.17,.33), smoothstep(.2, 7., r)); c = mix(c, vec3(.45,.88,.96), exp(-r * r * .20)); }
  else if (gl_FragCoord.y / uRe.y > bord(gl_FragCoord.x / uRe.y)) c = mer3(); else { float vo = voile(vW.xz); c = dessous(); c = mix(c, vec3(.60,.88,.96), vo * mix(.42, .80, smoothstep(2., 20., d))); c *= 1. - .34 * smoothstep(.30, 1.05, length((gl_FragCoord.xy / uRe - .5) * vec2(min(uRe.x / uRe.y, 1.3), 1.))); c = clair(c, max(bas, uBlanc)); c = mix(c, vec3(1.), vo * smoothstep(.05, .45, uBlanc) * (1. - smoothstep(.50, .66, uBlanc)) * .85); c = mix(c, vec3(.26,.68,.86), vo * smoothstep(.50, .72, uBlanc) * .74 * (1. - bas * bas)); }
  gl_FragColor = vec4(c + (h2(gl_FragCoord.xy * .0113) - .5) * .012, 1.); }`);
const pPts = prog(`attribute vec4 a; uniform mat4 uM; uniform float uH, uMin, uNuit; uniform vec2 uRe; varying float vT, vA, vL, vB; uniform float uBlanc; ${SURF} ${LIGNE}
void main(){ float r = a.x, th = a.y + uT * .022 + uSpin * 5.5 / (1.6 + r); float pr = 1. - uNuit; vec2 al = fract(sin(vec2(a.x * 71.3 + a.y * 913.7, a.x * 39.1 + a.y * 517.3)) * 4375.85); r += (al.x - .5) * pr * (.22 + .05 * r); th += (al.y - .5) * pr * .16; vec3 P = vec3(cos(th) * r, 0., sin(th) * r); vec2 m = P.xz - uSouris.xy; float dm = length(m), k = uSouris.z * exp(-dm * dm * .34); P.xz += m / (dm + .15) * k * 1.15; r = length(P.xz);
  float o = onde(r); P.y = haut(r) + o + .012 + k * .35; float mo = fract(al.x * 7. + uT * (.025 + .05 * al.y)); P.y += pr * mo * (2.5 + uD * .10); float d = uD * creux(r); vL = smoothstep(4.5, 10., d) * (1. - smoothstep(uD * .82, uD * .97, d) * step(12., uD)); vT = a.w; vL = max(vL, uNuit * smoothstep(1.6, 4., r)); gl_Position = uM * vec4(P, 1.); float w = gl_Position.w;
  float s = a.z * mix(1., .70 + 4.6 * pow(al.y, 7.), pr) * (.034 + .0030 * r) * (1. + o * 3.2 + k * .7) * uH / w; vA = clamp(s / uMin, 0., 1.) * smoothstep(1.2, 2.6, w) * smoothstep(74., 34., r) * (uD > 12. ? 1. - smoothstep(uD * .93, uD * .995, d) : 1.); gl_PointSize = clamp(s, uMin, 26.); if (uNuit < .5) { vec2 e = gl_Position.xy / w * .5 + .5; float so = smoothstep(0., .03, bord(e.x * uRe.x / uRe.y) - e.y); vA *= so * sin(3.14159 * mo) * (1. - uBlanc) * .9; if (fract(al.x * 31.7 + al.y * 17.3) > .06) { vA = 0.; gl_Position = vec4(2., 2., 2., 1.); } } vB = uNuit < .5 ? smoothstep(3.5, 9., gl_PointSize) : -1.; }`,
`varying float vT, vA, vL, vB; void main(){ float d = length(gl_PointCoord - .5); if (vB >= 0.) { vec2 q = gl_PointCoord - .5; float an = smoothstep(.5, .44, d) * (smoothstep(.24, .46, d) * (.55 + .45 * dot(q, vec2(.7)) / max(d, .01)) + .10) + smoothstep(.15, .04, length(q + .15)); float e = mix(smoothstep(.5, .12, d) * .85, min(an, 1.), vB) * vA; if (e < .02) discard; gl_FragColor = vec4(.90, .985, 1., e); return; } float a = smoothstep(.5, .36, d) * vA; if (a < .02) discard; vec3 c = mix(vec3(.24,.66,.79), vec3(.045,.46,.62), smoothstep(.08,.4,vT)); c = mix(c, vec3(.014,.29,.47), smoothstep(.36,.72,vT)); c = mix(c, vec3(.012,.19,.37), smoothstep(.74,1.,vT)); c = mix(c, vec3(.10,.62,.78), smoothstep(0.,.45,vL)); c = mix(c, mix(vec3(.55,.90,.97), vec3(1.), vT), smoothstep(.4,1.,vL)); gl_FragColor = vec4(c, a); }`);
const pHom = prog(`attribute vec3 a, n; uniform mat4 uM; uniform vec4 uPos; uniform vec3 uOmbre; uniform float uOt; varying vec3 vN; varying float vH; void main(){ vec3 P = a * uPos.w; vH = a.y; P.xz += P.y * uOmbre.xy; if (uOmbre.z > 1.5) { P.x += (sin(P.y * 13. + uOt * 2.6) * .055 + sin(P.y * 29. - uOt * 3.7) * .022) * min(P.y * 1.6, 1.4); P.y = -P.y * 1.04; } else if (uOmbre.z > .5) P.y = .012; vN = n; gl_Position = uM * vec4(P + uPos.xyz, 1.); }`,
`varying vec3 vN; varying float vH; uniform vec4 uC, uF; uniform vec3 uVue; uniform float uOt; ${BR} void main(){ if (uC.a > .85 && uC.a < .95) { float o = sin(vH * 30. + sin(gl_FragCoord.x * .09 + uOt * 1.7) * 1.1 - uOt * 3.2) + sin(vH * 71. + gl_FragCoord.x * .05 + uOt * 2.1) * .5; if (o > 1.34 - vH * .52) discard; } else if (uC.a < .999) { vec2 g = gl_FragCoord.xy / 3.; vec2 f = fract(g) - .5; if (h2(floor(g) * .173) > uC.a || dot(f, f) > .25 + uC.a * .3) discard; } float rim = uC.a > 1.5 ? pow(1. - abs(dot(normalize(vN), uVue)), 3.) : 0.; gl_FragColor = vec4(mix(uC.rgb + vec3(.03,.13,.2) * rim, uF.rgb, smoothstep(.05, 1., vH) * uF.a), 1.); }`);

/* ---------- le plan : même tourbillon, même place, mais personne dedans ---------- */
const DER = '#extension GL_OES_standard_derivatives : enable\n';
const pGrille = T.plan && prog(`attribute vec2 a; void main(){ gl_Position = vec4(a, .9999, 1.); }`, `uniform vec2 uR; uniform float uPas; void main(){ vec2 g = gl_FragCoord.xy / uPas, d = abs(fract(g) - .5), D = abs(fract(g / 5. + .1) - .5);
  float f = max(step(.5 - 1. / uPas, d.x), step(.5 - 1. / uPas, d.y)), F = max(step(.5 - .2 / uPas, D.x), step(.5 - .2 / uPas, D.y)); vec3 c = mix(vec3(.026,.235,.410), vec3(.022,.135,.280), smoothstep(.45, 1., gl_FragCoord.y / uR.y));
  gl_FragColor = vec4(mix(c, vec3(.42,.78,.90), f * .07 + F * .10), 1.); }`);
const pPlan = T.plan && prog(`attribute vec2 a; uniform mat4 uM; varying float r, th; ${SURF} void main(){ r = a.x; th = a.y; gl_Position = uM * vec4(cos(th) * r, haut(r), sin(th) * r, 1.); }`, `varying float r, th; uniform float uEp, uTr, uT2;
float li(float x, float p){ float w = max(fwidth(x), 1e-5), d = abs(fract(x - .5) - .5) / w; return (1. - smoothstep(p * .5 - .4, p * .5 + .6, d)) * smoothstep(.42, .10, w); }
void main(){ float L = log(r + 1.1), k = L * 4.3, s = (th + 1.9 * L) / 6.28318; float bord = uTr * 62.; vec2 P = vec2(cos(th), sin(th)) * r;
  float t = li(k, uEp * 1.15) * .85; t = max(t, li(k * 5., uEp) * .20); t = max(t, li(s * 12., uEp) * .50); t = max(t, li(s * 60., uEp) * .13 * smoothstep(2., 5., r)); t *= smoothstep(.95, 1.15, r) * mix(1., .30, smoothstep(9., 46., r));
  float c = (1. - smoothstep(uEp * .7, uEp * 1.7, abs(r - .98) / max(fwidth(r), 1e-5))) * step(fract(th / 6.28318 * 30. - uT2 * .25), .58);
  float ax = max((1. - smoothstep(uEp * .4, uEp * 1.3, abs(P.x) / max(fwidth(P.x), 1e-5))), (1. - smoothstep(uEp * .4, uEp * 1.3, abs(P.y) / max(fwidth(P.y), 1e-5)))) * step(r, 1.5) * step(.72, r) * .9;
  t = max(t, max(c, ax)); t *= 1. - smoothstep(bord * .9, bord, r); t += (1. - smoothstep(0., .9 + r * .05, abs(r - bord))) * .5 * step(uTr, .985);
  vec3 f = mix(vec3(.022,.355,.560), vec3(.026,.270,.455), smoothstep(4., 40., r)); gl_FragColor = vec4(mix(f, vec3(.62,.90,.97), clamp(t, 0., 1.)), 1.); }`, DER);
const pCon = T.plan && prog(`attribute vec3 a, n; uniform mat4 uM; uniform vec4 uPos; uniform vec2 uR; uniform float uE; varying vec3 vP; void main(){ vP = a; vec3 P = a * uPos.w + uPos.xyz; vec4 q = uM * vec4(P, 1.), k = uM * vec4(P + n * .02, 1.); vec2 d = (k.xy / k.w - q.xy / q.w) * uR; q.xy += d / max(length(d), 1e-4) * uE * 2. / uR * q.w; gl_Position = q; }`,
`varying vec3 vP; uniform float uE, uT2, uTr, uH3; void main(){ if (uE > 0.) { float a = atan(vP.y - .5, vP.x * 2.3) / 6.28318 + .5; if (fract(a * 26. - uT2 * .5) > .62 || a > uTr) discard; gl_FragColor = vec4(.80,.97,1.,1.); } else { float h = step(fract((gl_FragCoord.x + gl_FragCoord.y) / uH3), .22); gl_FragColor = vec4(mix(vec3(.020,.150,.310), vec3(.50,.84,.93), h * .55), .82 * uTr); } }`);
const pLigne = prog(`attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`, `uniform vec2 uR; uniform float uY, uDp, uT2; ${BR} void main(){ float d = (gl_FragCoord.y - uY) / uDp, x = gl_FragCoord.x / uDp, b = abs(d); float ray = pow(h2(vec2(floor(x / 3.), floor(uT2 * 9.))), 7.);
  float a = smoothstep(1.7, .5, b) + exp(-b / 7.) * .55; if (d > 0.) a += exp(-d / 34.) * .22; else a += exp(d / 90.) * .30 + ray * exp(d / 120.) * .34; float c = 1. - .45 * pow(abs(gl_FragCoord.x / uR.x * 2. - 1.), 2.); gl_FragColor = vec4(mix(vec3(.45,.88,1.), vec3(1.), smoothstep(16., 1., b)), clamp(a * c, 0., 1.)); }`);

/* ---------- la bascule : la surface passe sur l'écran, avec son écume et ses bulles ---------- */
const pBasc = prog(`attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`, `uniform vec2 uRe; uniform sampler2D uEc; uniform float uF; ${LIGNE}
void main(){ vec2 q = gl_FragCoord.xy / uRe.y; float t = uBo.z, y = q.y - bord(q.x); vec2 v = vec2(q.x, y);
  float ta = texture2D(uEc, vec2(q.x * .30 + t * .02, y * .22 + .3)).b, l1 = texture2D(uEc, v * vec2(.95, 1.25) + vec2(t * .035, -t * .05)).r, l2 = texture2D(uEc, v * vec2(2.3, 2.7) + vec2(-t * .05, -t * .11)).r, la = max(l1, l2 * .9);
  float e = (y > 0. ? .030 + .075 * ta : .055 + .16 * ta) * uF, cv = clamp(exp(-pow(abs(y) / max(e, .004), 1.25)) * 1.25, 0., 1.), ec = smoothstep(1. - cv, 1. - cv + .24, la * .9 + .1) * smoothstep(.0, .12, cv);
  vec3 c = mix(vec3(.55,.83,.92), vec3(1.), smoothstep(.1, .9, ec * (.55 + .45 * l2))); float a = ec * .96;
  float me = exp(-pow(y / .0045, 2.)); c = mix(c, vec3(.93,1.,1.), me * (1. - a)); a = max(a, me * .85);                    /* le filet d'eau sur la vitre */
  if (y < 0.) { float b1 = texture2D(uEc, vec2(q.x * 1.5 + sin(y * 9. + t) * .012, q.y * 1.5 - t * .16)).g, b2 = texture2D(uEc, vec2(q.x * 3.1 + .4 + sin(y * 14. - t) * .008, q.y * 3.1 - t * .24)).g, bu = max(b1, b2 * .8) * (exp(y / .20) * 1.0 + .10) * smoothstep(.30, .62, ta + .18 * exp(y / .1));
    c = mix(vec3(.86,.98,1.), c, a); a = max(a, clamp(bu * 1.5, 0., .95)); float ra = pow(texture2D(uEc, vec2((q.x - .5 * uRe.x / uRe.y) / (2.4 - q.y) * .55 + t * .006, .13)).b, 2.2) * smoothstep(0., .8, q.y) * exp(y * .5) * .55; c = mix(vec3(.62,.93,.97), c, clamp(a / (a + ra + 1e-3), 0., 1.)); a = max(a, ra * uF); }
  gl_FragColor = vec4(c, a); }`);

/* ---------- données ---------- */
const image = (u, o) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128])); gl.activeTexture(gl.TEXTURE0); const i = new Image(); i.onload = () => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(mobile ? 4 : 8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); gl.activeTexture(gl.TEXTURE0); }; i.src = o; };
image(1, 'img/eau.webp'); image(2, 'img/ecume.webp');
const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
const quad = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
const NR = 112, NA = mobile ? 128 : 192, sol = new Float32Array((NR + 1) * (NA + 1) * 2), idx = new Uint16Array(NR * NA * 6);
for (let i = 0, k = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const x = i / NR; sol[k++] = x < .72 ? 17.5 * Math.pow(x / .72, 1.35) : mix(17.5, 90, Math.pow((x - .72) / .28, 1.6)); sol[k++] = j / NA * Math.PI * 2; }
for (let i = 0, k = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
const bSol = buf(sol), bIdx = buf(idx, gl.ELEMENT_ARRAY_BUFFER);
/* points : posés sur des cercles réguliers (trame de gravure), gardés selon un bruit en spirale */
const hs = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vn3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), l = (k) => mix(mix(hs(X, Y, Z + k), hs(X + 1, Y, Z + k), a), mix(hs(X, Y + 1, Z + k), hs(X + 1, Y + 1, Z + k), a), b); return mix(l(0), l(1), c); };
const G = mobile ? 1.16 : .88, pts = []; let sem = 1; const al = () => (sem = Math.imul(sem, 48271) % 2147483647, (sem & 0x7fffffff) / 2147483647);
for (let r = .42, i = 0; r < 50; i++) { const e = (.037 + .0043 * r + Math.max(0, r - 20) * .009) * G, n = Math.round(Math.PI * 2 * r / e), ph = al() * 6.283; const L = Math.log(r + 1.1);
  for (let j = 0; j < n; j++) { const th = ph + j / n * Math.PI * 2, tw = th + 1.9 * L, c = Math.cos(tw), s = Math.sin(tw);
    const ba = vn3(c * .85 + 9, s * .85 + 4, L * 9.4), st = vn3(c * 3.4 + 2, s * 3.4 + 7, L * 26), gr = vn3(c * 11, s * 11 + 3, L * 60);
    let d = ss(.34, .60, ba) * (.16 + .86 * ss(.25, .75, st)); d *= ss(.3, 1.9, r) * .55 + .45 * ss(1., 3.4, r); d = d * (.38 + 1.05 * gr) + .03;
    const q = al(); if (q > d * 1.55) continue; pts.push(r + (al() - .5) * e * .5, th + (al() - .5) * e / r * .5, .55 + .75 * cl(d) + (al() - .5) * .25, cl(d * .86 + (al() - .5) * .34)); }
  r += e; }
const NP = pts.length / 4, bPts = buf(new Float32Array(pts)); T.points = NP;
let hom = null, homs = null; const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
T.charge = j => { homs = {}; for (const k of ['homme', 'femme']) { const h = j[k], i = new Uint16Array(b64(h.i)); homs[k] = {p: buf(new Int16Array(b64(h.p))), n: buf(new Int8Array(b64(h.n))), i: buf(i, gl.ELEMENT_ARRAY_BUFFER), c: i.length}; } if (T.perso) T.qui = T.attendu = T.perso; hom = homs[T.qui]; sale = true; };

/* ---------- ciel calculé en petit ---------- */
const SW = 192, SH = 128, tx = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SW, SH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

/* ---------- caméra ---------- */
let W = 0, H = 0, ech = 1, sale = true;
const taille = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt((mobile ? 1.8e6 : 3.2e6) / (w * h))) * ech; const nw = Math.round(w * d), nh = Math.round(h * d); if (nw !== W || nh !== H) { W = cv.width = nw; H = cv.height = nh; sale = true; } };
const PROF = 46, sou = {x: 0, z: 0, f: 0, cx: 0, cz: 0, cf: 0}; let M = null, oeil = [0, 0, 0];
const cam = p => { const a = W / H, por = cl((1.15 - a) / .6), fov = mix(.61, .70, por), dive = p, D = PROF * Math.pow(ss(.06, .56, dive), 1.25);
  const e0 = mix(.345, .40, por), d0 = mix(21.5, 17.5, por), k1 = ss(0, .30, dive), k2 = ss(.2, .47, dive), k3 = Math.pow(cl((dive - .30) / .62), 1.35);
  let e = mix(e0, 1.02, k1); e = mix(e, 1.5695, k2); const d = mix(d0, 14.5, k1); let y = Math.sin(e) * d, z = Math.cos(e) * d; const bas = -D + 4.3; y = mix(y, bas, ss(0, 1, k3) * .35 + k3 * .65); z *= 1 - ss(.28, .5, dive);
  const O = [0, y, z], piv = mix(.082, 0, ss(.05, .4, dive)) * mix(1, .52, por), F0 = nor(sub([0, Math.min(mix(.45, -D * .5 - 4, ss(.12, .5, dive)), y - 6 * ss(.2, .5, dive)), 0], O)); const rt = [1, 0, 0]; let up = cr(rt, F0); const F = nor([0, F0[1] * Math.cos(piv) + up[1] * Math.sin(piv), F0[2] * Math.cos(piv) + up[2] * Math.sin(piv)]);
  const ro = 1.15 * ss(.3, .95, dive), U0 = nor(cr(rt, F)), X = [Math.cos(ro), 0, 0].map((v, i) => rt[i] * Math.cos(ro) + U0[i] * Math.sin(ro)), U = cr(X, F);
  const V = [X[0], U[0], -F[0], 0, X[1], U[1], -F[1], 0, X[2], U[2], -F[2], 0, -dot(X, O), -dot(U, O), dot(F, O), 1]; oeil = O; T.vue = {O, F, X, U, fov, a}; return {m: mul(persp(fov, a, .3, 160), V), D, F}; };
const pt = (e) => { const r = cv.getBoundingClientRect(), v = T.vue; if (!v) return; const nx = ((e.clientX - r.left) / r.width * 2 - 1) * Math.tan(v.fov / 2) * v.a, ny = (1 - (e.clientY - r.top) / r.height * 2) * Math.tan(v.fov / 2), d = [0, 1, 2].map(i => v.F[i] + v.X[i] * nx + v.U[i] * ny); if (d[1] > -.02) { sou.cf = 0; return; } const t = -v.O[1] / d[1]; if (t < 0 || t > 90) { sou.cf = 0; return; } if (sou.f < .02) { sou.x = v.O[0] + d[0] * t; sou.z = v.O[2] + d[2] * t; } sou.cx = v.O[0] + d[0] * t; sou.cz = v.O[2] + d[2] * t; sou.cf = 1; };
addEventListener('pointermove', pt, {passive: true}); addEventListener('pointerdown', pt, {passive: true}); addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') sou.cf = 0; }, {passive: true}); addEventListener('pointercancel', () => sou.cf = 0, {passive: true}); document.addEventListener('pointerleave', () => sou.cf = 0);

/* ---------- la lumière : basse, derrière la personne ---------- */
const lumiere = p => { const por = cl((1.15 - W / H) / .6), k = T.nuit ? 0 : 1 - ss(.10, .24, p), x = mix(.15, .055, por), n = Math.hypot(x, 1), d = [x / n, -1 / n]; let hz = -9, hx = 0; for (let r = 6; r < 88; r += 4) { const X = d[0] * r, Z = d[1] * r, Y = -r * r / 240, w = M[3] * X + M[7] * Y + M[11] * Z + M[15], y = (M[1] * X + M[5] * Y + M[9] * Z + M[13]) / w; if (w > 0 && y > hz) { hz = y; hx = (M[0] * X + M[4] * Y + M[8] * Z + M[12]) / w; } } return {k, d, x: hx * .5 + .5, y: hz * .5 + .5}; };

/* ---------- dessin ---------- */
const lier = (b, l, n, t, no, st, of) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, no, st, of); };
/* la ligne d'eau : hors champ en bas au repos, elle monte d'un coup au début de la descente */
const bo = {y: -.4, a: 0}, eauLigne = p => { const k = cl((p - .045) / .135); bo.y = T.nuit ? 9 : mix(-.28, 1.34, k * k * (1.9 - .9 * k)); bo.a = .012 + .05 * Math.sin(Math.PI * k); };
const commun = (q, m, D, t) => { gl.useProgram(q.p); const u = q.u; if (u.uM) gl.uniformMatrix4fv(u.uM, false, m); if (u.uD) gl.uniform1f(u.uD, D); if (u.uT) gl.uniform1f(u.uT, t); if (u.uRe) gl.uniform2f(u.uRe, W, H); if (u.uBo) gl.uniform3f(u.uBo, bo.y, bo.a, t); if (u.uMer) gl.uniform1f(u.uMer, T.nuit ? 0 : 1 - ss(.2, .34, T.p)); if (u.uEa) gl.uniform1i(u.uEa, 1); if (u.uEc) gl.uniform1i(u.uEc, 2); if (u.uOe) gl.uniform3f(u.uOe, ...oeil); if (u.uEcu) gl.uniform1f(u.uEcu, ss(.0, .07, T.p)); if (u.uOt) gl.uniform1f(u.uOt, t); if (u.uSpin) gl.uniform1f(u.uSpin, T.p * T.p * 9); if (u.uSouris) gl.uniform3f(u.uSouris, sou.x, sou.z, sou.f * (1 - ss(.02, .2, T.p))); };
const coupe = () => { for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); };
T.ecran = (x, y, z) => { const v = [0, 1, 3].map(i => M[i] * x + M[4 + i] * y + M[8 + i] * z + M[12 + i]); return [(v[0] / v[2] * .5 + .5) * cv.clientWidth, (.5 - v[1] / v[2] * .5) * cv.clientHeight]; }; T.haut = 1.85;
const plein2 = q => { lier(quad, q.at.a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); coupe(); };
const dessinePlan = (m, D, t, yl) => { const dp = W / cv.clientWidth; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.max(0, yl), W, H); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.clearStencil(0); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.colorMask(true, true, true, false); gl.disable(gl.DEPTH_TEST);
  gl.useProgram(pGrille.p); gl.uniform2f(pGrille.u.uR, W, H); gl.uniform1f(pGrille.u.uPas, Math.round(22 * dp)); plein2(pGrille);
  gl.enable(gl.DEPTH_TEST); commun(pPlan, m, D, t); gl.uniform1f(pPlan.u.uEp, dp); gl.uniform1f(pPlan.u.uTr, T.trace); gl.uniform1f(pPlan.u.uT2, t); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); lier(bSol, pPlan.at.a, 2, gl.FLOAT, false, 0, 0); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); coupe(); gl.disable(gl.DEPTH_TEST);
  const h = homs[T.attendu], q = pCon; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uM, false, m); gl.uniform4f(q.u.uPos, 0, -D, 0, T.haut); gl.uniform2f(q.u.uR, W, H); gl.uniform1f(q.u.uT2, t); gl.uniform1f(q.u.uH3, 7 * dp); gl.uniform1f(q.u.uTr, T.trace); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, h.i); lier(h.p, q.at.a, 3, gl.SHORT, true, 0, 0); lier(h.n, q.at.n, 3, gl.BYTE, true, 0, 0);
  gl.enable(gl.STENCIL_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.stencilFunc(gl.NOTEQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.uniform1f(q.u.uE, 0); gl.drawElements(gl.TRIANGLES, h.c, gl.UNSIGNED_SHORT, 0); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.uniform1f(q.u.uE, 1.9 * dp); gl.drawElements(gl.TRIANGLES, h.c, gl.UNSIGNED_SHORT, 0); gl.disable(gl.STENCIL_TEST); coupe(); gl.disable(gl.SCISSOR_TEST);
  if (T.L > -.02) { gl.useProgram(pLigne.p); gl.uniform2f(pLigne.u.uR, W, H); gl.uniform1f(pLigne.u.uY, T.L * H); gl.uniform1f(pLigne.u.uDp, dp); gl.uniform1f(pLigne.u.uT2, t); plein2(pLigne); } gl.disable(gl.BLEND); };
T.dessine = t => { taille(); if (!W) return; const p = T.p, {m, D, F} = cam(p); M = m; const lu = lumiere(p); eauLigne(p); gl.colorMask(true, true, true, true); const blanc = ss(.66, .76, p), plan = T.plan && homs && T.L < 1.09 && p < .3, yl = Math.round(T.L * H); if (homs) hom = homs[T.qui]; gl.disable(gl.SCISSOR_TEST);
  coupe(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  if (p < .5) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SW, SH); gl.useProgram(pCiel.p); gl.uniform1f(pCiel.u.uT, t + 20); gl.uniform1f(pCiel.u.uAsp, W / H); lier(quad, pCiel.at.a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); coupe(); }
  if (plan && yl < H) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, Math.max(0, yl)); }
  gl.viewport(0, 0, W, H); gl.colorMask(true, true, true, true); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.colorMask(true, true, true, false);
  if (p < .5) { commun(pFond, m, D, t); gl.uniform1i(pFond.u.s, 0); gl.uniform2f(pFond.u.uPx, .7 / SW, .7 / SH); gl.uniform4f(pFond.u.uLu, lu.x, lu.y, W / H, lu.k); lier(quad, pFond.at.a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); coupe(); }
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(3, 60); commun(pSol, m, D, t); gl.uniform1f(pSol.u.uBlanc, blanc); gl.uniform2f(pSol.u.uLs, lu.d[0], lu.d[1]); gl.uniform1f(pSol.u.uNuit, T.nuit ? 1 : 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); lier(bSol, pSol.at.a, 2, gl.FLOAT, false, 0, 0); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); coupe();
  const vis = 1 - ss(.63, .73, p);
  if (hom && vis > 0) { const h = mix(T.haut, 1.25, ss(.1, .5, p)), y = -D, q = pHom, lo = mix(.55, 1.05, ss(.08, .5, p)); commun(q, m, D, t); gl.uniform4f(q.u.uF, .05, .24, .38, p < .2 && !T.nuit ? .8 : 0); gl.uniformMatrix4fv(q.u.uM, false, m); gl.uniform4f(q.u.uPos, 0, y, 0, h); if (q.u.uVue) gl.uniform3f(q.u.uVue, -F[0], -F[1], -F[2]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, hom.i); lier(hom.p, q.at.a, 3, gl.SHORT, true, 0, 0); if (q.at.n >= 0) lier(hom.n, q.at.n, 3, gl.BYTE, true, 0, 0);
    gl.disable(gl.DEPTH_TEST); { const an = mix(T.nuit ? .30 : Math.atan2(-lu.d[1], -lu.d[0]), 1.12, ss(.05, .42, p)); if (p < .112 && !T.nuit) gl.uniform3f(q.u.uOmbre, 0, 0, 2); else gl.uniform3f(q.u.uOmbre, lo * Math.cos(an), lo * Math.sin(an), 1); }; if (p < .112 && !T.nuit) gl.uniform4f(q.u.uC, .012, .075, .165, .90); else { const k = vis * (T.nuit ? 1 : ss(.255, .35, p)), b = ss(.31, .36, p), z = ss(.26, .305, p); gl.uniform4f(q.u.uC, mix(mix(mix(.20, .50, z), 1, b), .05, k), mix(mix(mix(.72, .82, z), 1, b), mix(.27, .36, p), k), mix(mix(mix(.95, .91, z), 1, b), mix(.44, .55, p), k), 1); } if (p < .112 || p > .36 || T.nuit) gl.drawElements(gl.TRIANGLES, hom.c, gl.UNSIGNED_SHORT, 0); else if (p > .255) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.drawElements(gl.TRIANGLES, hom.c, gl.UNSIGNED_SHORT, 0); }
    gl.enable(gl.DEPTH_TEST); coupe(); }
  if (p < .97) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); commun(pPts, m, D, t); gl.uniform1f(pPts.u.uNuit, T.nuit ? 1 : 0); gl.uniform1f(pPts.u.uBlanc, blanc); gl.uniform1f(pPts.u.uH, H / (2 * Math.tan(T.vue.fov / 2))); gl.uniform1f(pPts.u.uMin, Math.max(1.3, W / cv.clientWidth * .95)); lier(bPts, pPts.at.a, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, NP); gl.depthMask(true); gl.disable(gl.BLEND); coupe(); }
  if (hom && vis > 0) { const q = pHom; gl.useProgram(q.p); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, hom.i); lier(hom.p, q.at.a, 3, gl.SHORT, true, 0, 0); if (q.at.n >= 0) lier(hom.n, q.at.n, 3, gl.BYTE, true, 0, 0); gl.uniform3f(q.u.uOmbre, 0, 0, 0); gl.uniform4f(q.u.uF, 0, 0, 0, 0); gl.uniform4f(q.u.uC, mix(1, .012, vis), mix(1, .03, vis), mix(1, .06, vis), 2); gl.drawElements(gl.TRIANGLES, hom.c, gl.UNSIGNED_SHORT, 0); coupe(); }
  if (!T.nuit && bo.y > -.27 && p < .34) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); commun(pBasc, m, D, t); gl.uniform1f(pBasc.u.uF, 1 - ss(.24, .34, p)); plein2(pBasc); gl.disable(gl.BLEND); }
  if (plan) { gl.disable(gl.SCISSOR_TEST); dessinePlan(m, D, t, yl); } };

/* ---------- boucle ---------- */
let tw = null; T.vers = (b, ms, e = x => x, fin) => { tw = {a: T.L, b, ms, e, fin, t: 0}; }; T.onde = () => { sou.x = sou.z = sou.cx = sou.cz = 0; sou.cf = 1.5; setTimeout(() => sou.cf = 0, 260); };
const ligne = dt => { if (!tw) return; tw.t += dt * 1000; const k = cl(tw.t / tw.ms), x = tw; T.L = mix(x.a, x.b, x.e(k)); if (T.surL) T.surL(T.L); if (k >= 1) { if (tw === x) tw = null; if (x.fin) x.fin(); } }; T.avance = ligne;
let der = 0, tps = 0, lent = 0; const cible = {p: 0}; T.cible = cible;
const pas = n => { requestAnimationFrame(pas); if (!T.actif && Math.abs(cible.p - T.p) < .0005) { der = n; return; } const dt = Math.min(.05, (n - der) / 1000 || .016), ms = n - der; der = n; tps += dt * (T.calme ? 0 : 1); T.p += (cible.p - T.p) * (1 - Math.exp(-dt * 9)); if (Math.abs(cible.p - T.p) < .0002) T.p = cible.p;
  const k = 1 - Math.exp(-dt * 7); ligne(dt); if (T.trace < 1 && T.pret) T.trace = Math.min(1, T.trace + dt / .8); sou.x += (sou.cx - sou.x) * k; sou.z += (sou.cz - sou.z) * k; sou.f += (sou.cf - sou.f) * (1 - Math.exp(-dt * 4)); T.dessine(tps); if (T.apres) T.apres(T.p);
  if (!T.pret && hom) { T.pret = true; document.documentElement.classList.add('mer-prete'); }
  if (ms > 26 && ms < 200) { if (++lent > 24 && ech > .5) { ech *= .84; lent = 0; } } else if (lent > 0) lent -= .5; };
if (!window.__capture) requestAnimationFrame(pas);
})();
