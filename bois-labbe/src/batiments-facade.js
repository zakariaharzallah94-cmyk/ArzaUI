// Façades : un quadrilatère par travée et par étage ; relief en creux (embrasures, loggias), menuiseries, volets,
// intérieurs et usure sont calculés exactement dans le shader (même rendu de près et de loin, sans couture).
import * as THREE from 'three';

export const COUCHES = 12;
// deux tableaux de textures : couleur (RGB x cavité) et relief (normale xy, hauteur)
export async function tableaux(ctx) {
  const lire = async (p) => { const im = await createImageBitmap(await (await fetch('assets/tex/' + p)).blob(), { premultiplyAlpha: 'none' }); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return { d: g.getImageData(0, 0, im.width, im.height).data, n: im.width }; };
  const [C, H] = await Promise.all([lire('batiments-couleur.webp'), lire('batiments-relief.webp')]), n = C.n, A = new Uint8Array(n * n * 4 * COUCHES), B = new Uint8Array(n * n * 4 * COUCHES);
  for (let k = 0; k < COUCHES; k++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const src = (k * n + y) * n, o = (k * n * n + (n - 1 - y) * n + x) * 4, i = (src + x) * 4; // v vers le haut
    const h = (X, Y) => H.d[((k * n + ((Y + n) % n)) * n + ((X + n) % n)) * 4];
    A[o] = C.d[i]; A[o + 1] = C.d[i + 1]; A[o + 2] = C.d[i + 2]; A[o + 3] = H.d[i];
    const gx = (h(x + 1, y) - h(x - 1, y)) / 255 * 3, gy = (h(x, y - 1) - h(x, y + 1)) / 255 * 3, l = 1 / Math.hypot(gx, gy, 1);
    B[o] = 127.5 - gx * l * 127.5; B[o + 1] = 127.5 - gy * l * 127.5; B[o + 2] = H.d[i]; B[o + 3] = 255;
  }
  const tab = (D) => { const t = new THREE.DataArrayTexture(D, n, n, COUCHES); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = ctx.q.nom === 'bas' ? 2 : 6; t.needsUpdate = true; return t; };
  return { uCoul: { value: tab(A) }, uRel: { value: tab(B) } };
}

export const TYPES = { mur: 0, fenetre: 1, porteFenetre: 2, bande: 3, claustra: 4, ruban: 5, loggia: 6, hall: 7, rideau: 8, grille: 9, ventelles: 10, paves: 11, garage: 12, murRideau: 13, duplex: 14, vitrine: 15, porte: 16, vide: 17 };
export const F = { joint: 1, rainure: 2, appui: 4, cale: 8, cadre: 16, sansJoint: 32, roulant: 64 };

// 16 colonnes x styles (voir batiments-types.js) : ['#couleur', alpha] ou [x, y, z, w]
export function palette(styles) {
  const n = styles.length, D = new Float32Array(16 * n * 4), c = new THREE.Color();
  styles.forEach((s, j) => s.pal.forEach((v, i) => { const o = (j * 16 + i) * 4; if (typeof v[0] === 'string') { c.set(v[0]); D.set([c.r, c.g, c.b, v[1] ?? 0], o); } else D.set(v, o); }));
  const t = new THREE.DataTexture(D, 16, n, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return { value: t };
}

export const COMMUN = /* glsl */`
uniform highp sampler2DArray uCoul; uniform highp sampler2DArray uRel;
const float ECH[12] = float[12](4., 2., 2.94, 1.2, 2.94, 1.3, 2.4, 2., 1.2, 1.2, 1., 4.);
const float RUG[12] = float[12](.86, .9, .62, .55, .85, .8, .5, .88, .42, .7, .45, .8);
vec4 txc(vec2 m, float k, vec2 dx, vec2 dy) { float e = 1. / ECH[int(k)]; return textureGrad(uCoul, vec3(m * e, k), dx * e, dy * e); }
vec3 txn(vec2 m, float k, vec2 dx, vec2 dy) { float e = 1. / ECH[int(k)]; return textureGrad(uRel, vec3(m * e, k), dx * e, dy * e).xyz; }
float ha(uint s, uint k) { uint x = s * 747796405u + k * 2891336453u + 12345u; x = ((x >> ((x >> 28) + 4u)) ^ x) * 277803737u; x = (x >> 22) ^ x; return float(x >> 8) / 16777216.; }
`;

const VERT_DECL = /* glsl */`
attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD; attribute vec4 iE;
flat varying vec4 fB; flat varying vec4 fC; flat varying vec4 fD; flat varying vec4 fE; flat varying vec2 fR; varying vec2 vC; varying vec3 vVt;
`;
const FRAG_DECL = /* glsl */`
flat varying vec4 fB; flat varying vec4 fC; flat varying vec4 fD; flat varying vec4 fE; flat varying vec2 fR; varying vec2 vC; varying vec3 vVt;
uniform sampler2D uPal; uniform sampler2D uMotifs; uniform vec3 uLune; uniform vec4 uNuit;
${COMMUN}
struct Surf { vec3 c; float r; vec3 n; vec3 e; float ao; };
vec4 pal(int i) { return texelFetch(uPal, ivec2(i, int(fD.y)), 0); }
// couverture exacte d'un rectangle / d'une trame par le pixel (pas de scintillement au loin)
float bx(vec2 p, vec4 r, vec2 f) { vec2 o = clamp((min(p + .5 * f, r.zw) - max(p - .5 * f, r.xy)) / f, 0., 1.); return o.x * o.y; }
float raie(float x, float per, float larg, float f) { float t = x / per, g = f / per, l = larg / per; vec2 a = vec2(t + .5 * g, t - .5 * g), I = floor(a) * l + min(fract(a), l); return clamp((I.x - I.y) / g, 0., 1.); }
float seg(vec2 p, vec2 a, vec2 b, float e, float f) { vec2 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.), l = length(q - d * h); return clamp((e * .5 - l) / f + .5, 0., 1.) * min(1., e / f + .35); }
vec4 motif(vec4 r, vec2 u, float lod) { return textureLod(uMotifs, vec2(mix(r.x, r.z, u.x), 1. - mix(r.w, r.y, u.y)), lod); }
vec3 cielReflet(vec3 d) {
  float h = max(d.y, 0.), m = max(dot(d, uLune), 0.);
  vec3 c = mix(vec3(.060, .062, .120), vec3(.012, .018, .048), sqrt(h)) + vec3(.55, .10, .055) * pow(m, 5.) * .55 + vec3(1., .22, .12) * pow(m, 90.) * 2.2;
  return mix(vec3(.010, .009, .012), c, smoothstep(-.06, .05, d.y));
}
vec3 teinteLampe(float t) { return t < .30 ? vec3(1., .45, .14) : t < .58 ? vec3(1., .54, .22) : t < .82 ? vec3(1., .36, .08) : t < .93 ? vec3(.95, .66, .38) : vec3(1., .10, .04); }
// pièce simulée derrière la vitre : murs, lampe, meubles, rideaux
vec3 piece(vec2 q, vec2 dim, vec3 v, uint sd, float code, float hb, vec2 f) {
  vec3 L = teinteLampe(code); float puis = mix(.55, 1.25, ha(sd, 3u)); vec2 o = -v.xy / max(v.z, .12);
  float W = dim.x + 1.3, H = 2.5, D = mix(2.8, 4.4, ha(sd, 4u)); vec3 P = vec3(q.x + .65, q.y + hb, 0.);
  float tx = (o.x > 0. ? W - P.x : -P.x) / (abs(o.x) < 1e-3 ? 1e-3 : o.x), ty = (o.y > 0. ? H - P.y : -P.y) / (abs(o.y) < 1e-3 ? 1e-3 : o.y);
  if (tx < 0.) tx = 1e3; if (ty < 0.) ty = 1e3; float t = min(D, min(tx, ty)); vec3 h = P + vec3(o * t, t), l = vec3(W * .5, H - .35, D * .5) - h;
  float r = ha(sd, 5u); vec3 mur = r < .4 ? vec3(.80, .70, .54) : r < .6 ? vec3(.62, .66, .66) : r < .8 ? vec3(.78, .56, .42) : vec3(.70, .62, .60);
  if (t == ty) mur = o.y > 0. ? vec3(.86, .82, .76) : vec3(.34, .22, .14);
  vec3 c = mur * L * (.10 + 1.15 / (.55 + dot(l, l))); float zf = D - .75;
  if (t > zf) { vec3 g = P + vec3(o * zf, zf); float u = g.x / W * 2. + ha(sd, 6u) * 3., i = floor(ha(sd, 7u + uint(int(floor(u)) + 4)) * 6.99); vec2 k = vec2(fract(u), g.y / 2.7);
    if (k.y > 0. && k.y < 1.) { vec4 s = motif(vec4(.125 + i * .125, .125, .25 + i * .125, .375), k, clamp(log2(f.x * 90.), 0., 5.)); c = mix(c, L * (s.g * .42) * (.35 + .6 / (.6 + dot(l, l))) + (s.g > .9 ? L * 1.6 : vec3(0.)), smoothstep(.3, .7, s.r)); } }
  c *= puis * 2.1; float k = ha(sd, 8u), lod = clamp(log2(f.x * 170.), 0., 6.); vec2 ur = fract(vec2(q.x / 1.5 + ha(sd, 9u), q.y / 2.2));
  if (k < .30) { vec4 s = motif(vec4(0., .375, .25, .625), ur, lod); float ouv = mix(0., .55, ha(sd, 10u)), a = smoothstep(ouv * .5, ouv * .5 + .02, abs(q.x / dim.x - mix(.35, .65, ha(sd, 11u)))); c = mix(c, L * s.g * puis * .62 * mix(.5, 1.15, q.y / dim.y), s.r * a); }
  else if (k < .62) { vec4 s = motif(vec4(.25, .375, .5, .625), ur, lod); c = mix(c, L * s.g * puis * .85 * mix(.62, 1.1, q.y / dim.y), s.r * .92); }
  else if (k < .74) { vec4 s = motif(vec4(.5, .375, .75, .625), ur, lod); vec3 tt = ha(sd, 12u) < .5 ? vec3(1., .42, .22) : vec3(.95, .7, .4); c = L * tt * s.g * puis * .42 * mix(.45, 1.1, q.y / dim.y); }
  return c;
}
void verre(inout Surf s, float cov, vec2 q, vec2 dim, vec3 v, vec3 N, vec3 R, vec3 U, uint sd, float code, float hb, vec2 f) {
  if (cov < .003) return; bool lit = code > .001; vec3 e = vec3(.0035, .004, .0075) * (1. - .6 * q.y / dim.y);
  if (lit) e = f.x < .5 ? piece(q, dim, v, sd, code, hb, f) : teinteLampe(code) * .62;
  vec2 g = (vec2(ha(sd, 20u), ha(sd, 21u)) - .5) * .05 + .012 * vec2(sin(q.x * 5. + q.y * 2.3 + ha(sd, 22u) * 6.), sin(q.y * 4. - q.x * 1.7)); g *= clamp(1. - f.x * 2., .25, 1.);
  vec3 n = normalize(vec3(g, 1.)), rf = reflect(-v, n); rf.z = abs(rf.z); vec3 w = R * rf.x + U * rf.y + N * rf.z; float fr = .055 + .945 * pow(1. - clamp(dot(v, n), 0., 1.), 5.);
  e += cielReflet(w) * fr * uNuit.x * (lit ? .5 : 1.35);
  s.c = mix(s.c, vec3(.012, .013, .017), cov); s.r = mix(s.r, .16, cov); s.e = mix(s.e, e, cov); s.n = mix(s.n, vec3(0., 0., 1.), cov); s.ao = mix(s.ao, 1., cov);
}
void peint(inout Surf s, float cov, vec3 c, float r) { s.c = mix(s.c, c, cov); s.r = mix(s.r, r, cov); s.e *= 1. - cov; s.n = mix(s.n, vec3(0., 0., 1.), cov); }
// fenêtre PVC : dormant, vantaux, volets accordéon (verticaux) ou roulants
void fenetre(inout Surf s, vec2 q, vec2 d, float nb, vec3 v, vec3 N, vec3 R, vec3 U, uint sd, float code, float hb, vec2 f, float volets, float roulant) {
  float dans = bx(q, vec4(0., 0., d), f); if (dans < .002) return; vec3 M = pal(3).rgb, V = pal(4).rgb; bool lit = code > .001;
  Surf w = Surf(M * mix(.86, 1.04, ha(sd, 30u)), .42, vec3(0., 0., 1.), vec3(0.), 1.);
  float l = d.x / nb, i = clamp(floor(q.x / l), 0., nb - 1.), bord = .062; vec4 r = vec4(i * l + (i > .5 ? .04 : bord), bord, (i + 1.) * l - (i < nb - 1.5 ? .04 : bord), d.y - bord);
  float gl = d.y > 1.75 ? max(bx(q, vec4(r.x, bord, r.z, .72), f), bx(q, vec4(r.x, .80, r.z, r.w), f)) : bx(q, r, f);
  if (f.x < .05) { vec2 e = min(q - r.xy, r.zw - q); w.ao = mix(.70, 1., smoothstep(0., .03, abs(min(e.x, e.y)))); }
  verre(w, gl, q, d, v, N, R, U, sd, code, hb, f);
  if (volets > .5) {
    float k = ha(sd, 31u); vec3 vc = V * mix(vec3(.80, .77, .70), vec3(1.03), ha(sd, 32u));
    if (roulant > .5) { float c = k < .3 ? 0. : k < .62 ? mix(.15, .75, ha(sd, 33u)) : 1.; if (lit) c = min(c, .72);
      if (c > .02) { float y0 = d.y * (1. - c), cv = bx(q, vec4(0., y0, d), f); peint(w, cv, vc * (1. - .5 * raie(q.y, .052, .012, f.y)), .5); w.n = mix(w.n, normalize(vec3(0., (fract(q.y / .052) - .5) * .5, 1.)), cv * clamp(1. - f.y * 30., 0., 1.)); if (c < .98) peint(w, bx(q, vec4(0., y0 - .03, d.x, y0 + .03), f), vc * .6, .5); } }
    else { float a, b; if (k < .34) { a = b = .5; } else if (k < .72) { a = mix(.12, .42, ha(sd, 33u)); b = mix(.12, .42, ha(sd, 34u)); } else a = b = .11; if (lit && k < .34) { a = .40; b = .43; }
      float cv = min(1., bx(q, vec4(0., 0., a * d.x, d.y), f) + bx(q, vec4((1. - b) * d.x, 0., d), f)), pl = .118, sg = mod(floor(q.x / pl), 2.) * 2. - 1.;
      vec3 c = vc * (1. - .55 * raie(q.x - .004, pl, .012, f.x)) * mix(.80, 1., smoothstep(0., .16, q.y)) * mix(1., .55, smoothstep(d.y - .10, d.y, q.y));
      peint(w, cv, c, .55); if (lit) w.e += teinteLampe(code) * raie(q.x - .003, pl * 2., .006, f.x) * .5 * cv; w.n = mix(w.n, normalize(vec3(sg * .30, 0., 1.)), cv * clamp(1. - f.x * 14., 0., 1.)); }
  }
  s.c = mix(s.c, w.c, dans); s.r = mix(s.r, w.r, dans); s.e = mix(s.e, w.e, dans); s.n = mix(s.n, w.n, dans); s.ao = mix(s.ao, w.ao, dans);
}
// garde-corps dessinés dans le plan de la façade
void croisillon(inout Surf s, vec2 q, vec2 d, vec2 f, vec3 c) {
  float e = .026, h = .98, b = .07, m = h * .5 + .2, ff = max(f.x, f.y);
  float k = max(max(bx(q, vec4(0., h - e, d.x, h + e * .6), f), bx(q, vec4(0., b, d.x, b + e), f)), bx(q, vec4(0., m, d.x, m + e * .7), f));
  k = max(k, max(seg(q, vec2(0., b), vec2(d.x, m), e * .8, ff), seg(q, vec2(0., m), vec2(d.x, b), e * .8, ff))); k = max(k, max(bx(q, vec4(0., b, e, h), f), bx(q, vec4(d.x - e, b, d.x, h), f))); peint(s, k, c, .5);
}
void barreaux(inout Surf s, vec2 q, float w, float h, vec2 f, vec3 c, float pas) { float k = raie(q.x, pas, .018, f.x) * bx(q, vec4(0., .06, w, h), f); peint(s, max(k, max(bx(q, vec4(0., h - .02, w, h + .03), f), bx(q, vec4(0., .06, w, .10), f))), c, .5); }
void chiffres(inout Surf s, vec2 q, float n, float t, vec2 f, vec3 c) { float k = n > 9.5 ? 2. : 1.; vec2 u = q / vec2(t * .75, t); if (u.x < 0. || u.y < 0. || u.y > 1. || u.x > k) return; float dg = k > 1.5 && u.x < 1. ? floor(n / 10.) : mod(n, 10.); s.c = mix(s.c, c, motif(vec4(dg * .09375, 0., (dg + 1.) * .09375, .125), vec2(fract(u.x), u.y), clamp(log2(f.x / t * 128.), 0., 5.)).r); }
float ombreCreux = 1., fRug, fAo; vec3 fNt, fEmi, fR_, fU_, fN_;
`;
const FRAG_CORPS = /* glsl */`
{
  vec2 dx = dFdx(vC), dy = dFdy(vC), f = max(abs(dx) + abs(dy), vec2(1e-4)), c = vC; float W = fB.x, Hc = fB.y, prof = fB.w; int type = int(fD.x + .5); uint sd = uint(fD.w + .5), dz = uint(fD.z + .5), dr = dz >> 4u; int slot = int(dz & 15u);
  float st = sin(fB.z), ct = cos(fB.z); fR_ = vec3(fR.x, 0., fR.y); fN_ = vec3(-fR.y * ct, st, fR.x * ct); fU_ = cross(fN_, fR_); vec3 v = normalize(vVt), lm = vec3(dot(uLune, fR_), dot(uLune, fU_), dot(uLune, fN_)), N = fN_, R = fR_, U = fU_;
  float nb = floor(fE.w), cod = fract(fE.w); vec4 T = fC, PR = pal(8), P2 = pal(9);
  float trou = type == 0 ? 0. : bx(c, T, f); Surf s = Surf(vec3(.02), .8, vec3(0., 0., 1.), vec3(0.), 1.);
  if (trou < .999) { // ---- mur
    vec4 m = pal(slot); vec2 uv = vec2(fE.x + c.x, (dr & 8u) > 0u ? c.y : fE.y + c.y); vec4 t = txc(uv, m.a, dx, dy); vec3 n = txn(uv, m.a, dx, dy) * 2. - 1.; float pres = clamp(1.4 - f.x * 14., 0., 1.);
    vec3 a = m.rgb * t.rgb * 2.; float yb = fE.y + c.y, yh = max(fE.z - c.y, 0.), rg = RUG[int(m.a)] + (.5 - t.a) * .35; vec2 e1 = vec2(.55, .06);
    vec4 cl = txc(uv * e1 + 3.7, 0., dx * e1, dy * e1), gr = txc(uv * .21 + 1.3, 0., dx * .21, dy * .21); float coul = smoothstep(.485, .60, cl.g), nuage = smoothstep(.42, .60, gr.r), sale = PR.w;
    a *= mix(1., mix(.86, 1.06, nuage), sale);
    if (type != 0) { float sous = T.y - c.y > 0. ? T.y - c.y : Hc - c.y + T.y, k = smoothstep(T.x - .16, T.x + .05, c.x) * smoothstep(T.z + .16, T.z - .05, c.x), bo = exp(-pow((c.x - T.x) / .12, 2.)) + exp(-pow((c.x - T.z) / .12, 2.)); a *= 1. - sale * (coul * k * .34 + bo * .20 * (.4 + coul)) * exp(-sous * .85); }
    a *= 1. - sale * .42 * coul * exp(-yh * .55) - sale * .16 * exp(-yh * 3.);
    float pied = exp(-max(yb, 0.) * 1.5) * (.55 + .8 * nuage); a = mix(a, a * vec3(.42, .45, .40), clamp(pied * sale, 0., .85)); rg = mix(rg, .55, clamp(pied, 0., 1.) * .6);
    if (pres > 0.) a *= mix(1., .55 + .9 * txc(uv * 5.3, 0., dx * 5.3, dy * 5.3).r, pres * .7);
    float occ = 1.;
    if ((dr & 2u) > 0u) { float gx = min(c.x, W - c.x), sg = c.x < W * .5 ? 1. : -1., e = exp(-pow(gx / .20, 2.)); n.x += sg * .85 * e * smoothstep(0., .05, gx); occ *= 1. - .42 * exp(-pow(gx / .055, 2.)) - .10 * e; }
    if ((dr & 32u) == 0u) { float j = bx(c, vec4(-1., -.008, W + 1., .010), f); if ((dr & 1u) > 0u) j = max(j, bx(c, vec4(-.012, -1., .012, Hc + 1.), f)); a *= 1. - .5 * j; n.y += exp(-pow(c.y / .03, 2.)) * .3 * pres; }
    s = Surf(a, clamp(rg, .3, 1.), normalize(vec3(n.xy * 1.15, 1.)), vec3(0.), occ * mix(.72, 1., t.a * .6 + .4));
    if (type != 0) { float E = PR.x, lin = PR.z;
      if ((dr & 16u) > 0u && E > 0.) { float k = max(bx(c, vec4(T.x - E, T.w, T.z + E, T.w + lin), f), max(bx(c, vec4(T.x - E, T.y, T.x, T.w), f), bx(c, vec4(T.z, T.y, T.z + E, T.w), f))); s.c *= 1. - .3 * bx(c, vec4(T.x - E, T.y - .02, T.z + E, T.y), f); peint(s, k, pal(2).rgb * mix(.72, 1.1, nuage) * mix(1., .65, coul * .7), .55); }
      if ((dr & 4u) > 0u) { float k = bx(c, vec4(T.x - .07, T.y - .085, T.z + .07, T.y), f), o = clamp(1. - (T.y - .085 - c.y) / .16, 0., 1.) * step(c.y, T.y - .085) * smoothstep(T.x - .09, T.x - .04, c.x) * smoothstep(T.z + .09, T.z + .04, c.x); s.c *= 1. - .45 * o; s.ao *= 1. - .3 * o; s.c = mix(s.c, pal(6).rgb * mix(.70, 1.15, nuage), k); s.n = mix(s.n, normalize(vec3(0., .45, 1.)), k * .8); }
    } }
  if (trou > .001) { // ---- creux : rayon exact dans la boîte de profondeur prof
    vec2 o = -v.xy / max(v.z, .06), q = c + o * prof; float pan = bx(q, T, f), kx = (o.x > 0. ? T.z - c.x : T.x - c.x) / (abs(o.x) < 1e-4 ? 1e-4 : o.x), ky = (o.y > 0. ? T.w - c.y : T.y - c.y) / (abs(o.y) < 1e-4 ? 1e-4 : o.y), k = clamp(min(kx, ky), 0., prof), dep = prof; vec2 h = c + o * k;
    vec4 E = (dr & 16u) > 0u ? pal(2) : pal(slot); bool lat = kx < ky; vec4 tr = txc(lat ? vec2(k, h.y) : vec2(h.x, k), 0., dx, dy);
    Surf rv = Surf(E.rgb * tr.rgb * 2. * (lat ? .9 : o.y > 0. ? .62 : 1.02), .8, lat ? vec3(o.x > 0. ? -1. : 1., 0., 0.) : vec3(0., o.y > 0. ? -1. : 1., 0.), vec3(0.), mix(1., .5, k / max(prof, .01))), w = rv;
    vec2 p = q - T.xy, d = T.zw - T.xy; Surf g = Surf(vec3(.03), .7, vec3(0., 0., 1.), vec3(0.), .9); float roul = (dr & 64u) > 0u ? 1. : 0.;
    if (pan > .001) {
      if (type == 1 || type == 2) fenetre(g, p, d, nb < 1. ? 2. : nb, v, N, R, U, sd, cod, type == 1 ? .95 : .1, f, PR.y, roul);
      else if (type == 3) { // fenêtre, panneau blanc, fenêtre
        float a = d.x * .40, b = d.x * .60; vec4 tp = txc(p, 10., dx, dy);
        if (p.x < a + f.x) fenetre(g, p, vec2(a, d.y), 3., v, N, R, U, sd, ha(sd, 50u) < .7 ? cod : 0., .95, f, PR.y, roul);
        if (p.x > b - f.x) fenetre(g, p - vec2(b, 0.), vec2(d.x - b, d.y), 3., v, N, R, U, sd + 7919u, ha(sd, 50u) > .35 ? cod : 0., .95, f, PR.y, roul);
        peint(g, bx(p, vec4(a, 0., b, d.y), f), pal(7).rgb * tp.rgb * 2. * (1. - .55 * (bx(p, vec4(a, 0., a + .02, d.y), f) + bx(p, vec4(b - .02, 0., b, d.y), f))), .4); }
      else if (type == 4) { // claustra de béton, lumière d'escalier derrière
        vec3 be = pal(6).rgb * .82, L = vec3(1., .60, .27) * (cod > 0. ? .55 : .028); vec2 q2 = p + o * .16; g.e = L * raie(q2.x - .1, d.x / 3., d.x / 3. - .1, f.x) * (.45 + .55 * smoothstep(0., d.y, q2.y)) * mix(.75, 1.1, ha(sd, 51u)); g.c = vec3(.05);
        float per = d.y / 6., sl = raie(p.y + .02, per, per * .40, f.y); peint(g, raie(p.y + .02 - per * .40, per, clamp(-o.y * .14, 0., per * .5) + 1e-4, f.y), be * .75, .9); peint(g, sl, be, .85); g.n = mix(g.n, normalize(vec3(0., (fract((p.y + .02) / per) / .4 - .5) * .9, 1.)), sl * clamp(1. - f.y * 9., 0., 1.));
        float cd = max(1. - bx(p, vec4(.055, .05, d.x - .055, d.y - .05), f), max(bx(p, vec4(d.x * .333 - .03, 0., d.x * .333 + .03, d.y), f), bx(p, vec4(d.x * .667 - .03, 0., d.x * .667 + .03, d.y), f))); peint(g, cd, be * 1.05, .85); g.ao = 1.; }
      else if (type == 5) { // ruban de vantaux (véranda, tour)
        float n = max(nb, 1.), l = d.x / n, i = clamp(floor(p.x / l), 0., n - 1.), bo = .038, al = P2.x; uint s2 = sd + uint(i) * 101u; bool ouv = ha(s2, 40u) < .05, opq = ha(s2, 42u) < P2.y; g = Surf(pal(3).rgb * mix(.85, 1.02, ha(sd, 41u)), .4, vec3(0., 0., 1.), vec3(0.), 1.);
        vec4 r1 = vec4(i * l + bo, al + bo, (i + 1.) * l - bo, d.y - bo), r2 = vec4(r1.x, bo, r1.z, al - bo); float gl = bx(p, r1, f), kb = al > 0. ? bx(p, r2, f) : 0.; if (P2.z < .5) gl = max(gl, kb); verre(g, gl, p, d, v, N, R, U, opq ? s2 : sd, cod, .9, f); if (P2.z > .5) peint(g, kb, pal(7).rgb * mix(.8, 1.05, ha(s2, 43u)), .35);
        if (cod <= 0. && (ouv || opq)) g.c = mix(g.c, opq ? vec3(.30, .28, .26) * motif(vec4(0., .375, .25, .625), fract(vec2(p.x / 1.2, p.y / 2.)), clamp(log2(f.x * 170.), 0., 6.)).g * mix(.4, 1.1, ha(s2, 44u)) : vec3(.004), gl * .85); }
      else if (type == 6) { // fond de loggia ouverte : mur, porte-fenêtre, fenêtre
        vec4 m = pal(0), t = txc(q, m.a, dx, dy); g = Surf(m.rgb * t.rgb * 1.7, .9, vec3(0., 0., 1.), vec3(0.), .62 + .2 * smoothstep(d.y, 0., p.y)); bool mir = ha(sd, 45u) < .5; vec2 pp = vec2(mir ? d.x - p.x : p.x, p.y); vec3 vv = vec3(mir ? -v.x : v.x, v.yz), Rm = mir ? -R : R; float x0 = d.x * .06, l1 = d.x * .52, x2 = d.x * .66, l2 = d.x * .28;
        fenetre(g, pp - vec2(x0, .06), vec2(l1, 2.12), 3., vv, N, Rm, U, sd, cod, .1, f, 0., 0.); fenetre(g, pp - vec2(x2, .95), vec2(l2, 1.23), 2., vv, N, Rm, U, sd + 31u, ha(sd, 46u) < .5 ? cod : 0., .95, f, 0., 0.);
        if (cod > 0.) { vec2 z = (pp - vec2(x0 + l1 * .5, 1.1)) / vec2(l1, 1.6); g.e += g.c * teinteLampe(cod) * .5 * exp(-dot(z, z) * 1.6); } }
      else if (type == 7) { // hall d'immeuble éclairé
        g = Surf(pal(5).rgb, .45, vec3(0., 0., 1.), vec3(0.), 1.); float hp = min(2.35, d.y - .1), x1 = d.x * .52, x2 = d.x * .66, LW = d.x + 2.4, HH = 2.7, D = 7.; vec3 P = vec3(p.x + 1.2, p.y, 0.), L = vec3(1., .66, .32);
        float tx = (o.x > 0. ? LW - P.x : -P.x) / (abs(o.x) < 1e-3 ? 1e-3 : o.x), ty = (o.y > 0. ? HH - P.y : -P.y) / (abs(o.y) < 1e-3 ? 1e-3 : o.y); if (tx < 0.) tx = 1e3; if (ty < 0.) ty = 1e3; float tt = min(D, min(tx, ty)), e1 = 0.; vec3 hh = P + vec3(o * tt, tt);
        vec3 cm = tt == ty ? (o.y > 0. ? vec3(.8) : vec3(.36, .27, .20) * (.7 + .5 * step(.5, fract(hh.x * 1.6 - floor(hh.z * 1.6) * .5)))) : tt == tx ? vec3(.70, .58, .42) : vec3(.62, .30, .20); if (tt == tx && hh.y > .9 && hh.y < 1.7 && hh.z > 1.5 && hh.z < 4.) cm = vec3(.42, .40, .36) * (1. - .5 * max(raie(hh.z, .3, .03, .01), raie(hh.y, .2, .03, .01))); if (tt == D && abs(hh.x - LW * .5) < .5 && hh.y < 2.1) cm *= .35;
        for (int j = 0; j < 2; j++) { vec3 lp = vec3(LW * .5, HH - .15, 1.6 + 3.2 * float(j)) - hh; e1 += 1.3 / (.4 + dot(lp, lp)); } vec3 li = cm * L * (.12 + e1) * 1.7; if (tt == ty && o.y > 0. && (abs(hh.z - 1.6) < .25 || abs(hh.z - 4.8) < .25) && abs(hh.x - LW * .5) < .3) li = L * 4.;
        float vi = max(max(bx(p, vec4(.09, .10, x1 - .09, .95), f), bx(p, vec4(.09, 1.05, x1 - .09, hp - .09), f)), max(bx(p, vec4(x2 + .05, .10, d.x - .08, .95), f), bx(p, vec4(x2 + .05, 1.05, d.x - .08, hp - .09), f))); g.c = mix(g.c, vec3(.01), vi); g.r = mix(g.r, .15, vi); g.e = mix(g.e, li, vi); peint(g, bx(p, vec4(x1 + .02, .06, x2 - .02, hp - .03), f), pal(1).rgb * .9, .5);
        peint(g, bx(p, vec4(x1 - .17, .98, x1 - .11, 1.25), f), vec3(.6), .3); peint(g, bx(p, vec4(x1 + .06, 1.2, x1 + .17, 1.55), f), vec3(.25, .26, .28), .35); g.e += vec3(.9, .45, .15) * .5 * bx(p, vec4(x1 + .10, 1.47, x1 + .12, 1.49), f);
        if (d.y > 2.5) { peint(g, bx(p, vec4(0., hp + .03, d.x, d.y), f), pal(7).rgb * .8, .5); if (nb > 0.) chiffres(g, p - vec2(.14, hp + .09), nb, d.y - hp - .16, f, vec3(.09, .10, .13)); } }
      else if (type == 8) { vec3 a = pal(4).rgb * mix(vec3(.45, .47, .52), vec3(.9, .88, .84), ha(sd, 52u)); g = Surf(a * txc(p * vec2(1., .3), 0., dx, dy).rgb * 1.9 * (1. - .35 * raie(p.y, .08, .02, f.y)), .5, normalize(vec3(0., sin(p.y * 78.5) * .6 * clamp(1. - f.y * 20., 0., 1.), 1.)), vec3(0.), 1.); peint(g, bx(p, vec4(0., d.y - .32, d), f), a * .8, .5); g.c *= mix(.55, 1., smoothstep(0., .5, p.y)); }
      else if (type == 9) { // grille ornementale rouge devant un passage
        float l = d.x / max(nb, 1.), xi = fract(p.x / l); vec2 u = vec2(xi, p.y / d.y), q2 = p + o * 2.5; vec3 a = pal(2).rgb * 1.15; g.e = vec3(1., .5, .2) * .10 * smoothstep(d.y + .5, 0., abs(q2.y - .8)) * (cod > 0. ? 1. : .25); g.c = vec3(.03, .02, .022);
        float k2 = motif(vec4(0., .125, .125, .375), clamp((u - vec2(.10, .05)) / vec2(.80, .90), 0., 1.), clamp(log2(f.x / l * 128.), 0., 6.)).r * bx(u, vec4(.10, .05, .90, .95), f / vec2(l, d.y)); k2 = max(k2, bx(vec2(xi * l, p.y), vec4(0., 0., .06 * l, d.y), f)); k2 = max(k2, max(bx(p, vec4(0., 0., d.x, .07), f), bx(p, vec4(0., d.y - .08, d), f))); peint(g, k2, a, .45); g.n = mix(g.n, normalize(vec3(.25, .3, 1.)), k2 * .5); }
      else if (type == 10) { vec3 a = pal(5).rgb; float per = .14, k2 = raie(p.y, per, per * .55, f.y); g = Surf(mix(a * .10, a, k2), .6, normalize(vec3(0., .5 * k2 * clamp(1. - f.y * 9., 0., 1.), 1.)), vec3(0.), 1.); peint(g, max(raie(p.x, d.x / max(nb, 1.), .06, f.x), 1. - bx(p, vec4(.05, .05, d - .05), f)), a * 1.15, .5); }
      else if (type == 11) { vec2 id = floor(p / .196), fu = fract(p / .196) - .5; float hs = ha(uint(id.x * 57. + id.y * 131. + 4000.) + sd, 1u); g = Surf(vec3(.20, .23, .23), .18, normalize(vec3(fu * .8, 1.)), vec3(1., .72, .42) * (cod > 0. ? .42 : .02) * (.5 + .7 * hs) * (1. - 1.8 * dot(fu, fu)), 1.); g.e += cielReflet(R * fu.x * .8 + U * (fu.y * .8 - v.y * .3) + N) * .16; peint(g, max(raie(p.x, .196, .02, f.x), raie(p.y, .196, .02, f.y)), pal(6).rgb * .7, .9); }
      else if (type == 12) { vec3 a = pal(4).rgb * mix(.72, .98, ha(sd, 53u)); g = Surf(a * txc(p * vec2(1., .3), 0., dx, dy).rgb * 2. * (1. - .5 * raie(p.x, .14, .018, f.x)) * mix(.5, 1., smoothstep(0., .45, p.y)), .5, vec3(0., 0., 1.), vec3(0.), 1.); peint(g, bx(p, vec4(d.x * .5 - .08, .92, d.x * .5 + .08, .97), f), vec3(.1), .4); }
      else if (type == 13) { // mur-rideau : verre et panneaux colorés
        float n = max(nb, 1.), l = d.x / n, i = clamp(floor(p.x / l), 0., n - 1.), al = d.y * .36, bo = .035; uint s2 = sd + uint(i) * 97u; g = Surf(pal(3).rgb, .45, vec3(0., 0., 1.), vec3(0.), 1.); vec4 r1 = vec4(i * l + bo, al + bo, (i + 1.) * l - bo, d.y - bo); vec3 cp = ha(s2, 60u) < .5 ? pal(1).rgb : pal(7).rgb; peint(g, bx(p, vec4(r1.x, bo, r1.z, al - bo), f), cp * mix(.8, 1.05, ha(s2, 61u)), .3); if (ha(s2, 62u) < .22) peint(g, bx(p, r1, f), cp, .3); else verre(g, bx(p, r1, f), p, d, v, N, R, U, sd, cod, .9, f); }
      else if (type == 14) { // cadre de deux étages dans l'ardoise
        g = Surf(pal(7).rgb * txc(p, 7., dx, dy).rgb * 1.7, .8, vec3(0., 0., 1.), vec3(0.), .9); fenetre(g, p - vec2(.03, d.y - 1.32), vec2(d.x - .06, 1.28), 2., v, N, R, U, sd, cod, .95, f, PR.y, 0.); fenetre(g, p - vec2(.03, .04), vec2(d.x - .06, 1.34), 2., v, N, R, U, sd + 577u, ha(sd, 47u) < .5 ? cod : 0., .95, f, PR.y, 0.); peint(g, bx(p, vec4(0., d.y - 1.40, d.x, d.y - 1.32), f) + bx(p, vec4(0., 1.38, d.x, 1.46), f), pal(2).rgb, .5); }
      else if (type == 15) { // vitrine et enseigne
        float hv = min(d.y - .55, 2.5), dl = d.x / 3., i = clamp(floor(p.x / dl), 0., 2.), k2 = bx(p, vec4(i * dl + .05, .35 * abs(i - 1.) + .08, (i + 1.) * dl - .05, hv - .05), f), on = cod > 0. ? 1. : .03; g = Surf(pal(5).rgb * .8, .4, vec3(0., 0., 1.), vec3(0.), 1.); vec3 L = mix(vec3(1., .70, .38), vec3(1., .5, .22), ha(sd, 54u)); vec2 pr = p + o * 1.4; float ry = floor((pr.y - .2) / .42); uint co = uint(floor(pr.x / .13) + 40.); float art = step(.35, ha(co + uint(ry + 9.) * 71u + sd, 2u)) * step(fract((pr.y - .2) / .42), .35 + .5 * ha(co + sd, 3u));
        vec3 li = L * (.28 + .9 * smoothstep(0., 2.6, pr.y)) * (1. - .55 * raie(pr.y - .2, .42, .05, f.y)) * mix(vec3(1.), vec3(.55, .34, .22) * (.5 + ha(co + sd, 5u)), art * .8) * on; g.c = mix(g.c, vec3(.01), k2); g.r = mix(g.r, .12, k2); g.e = mix(g.e, li * 1.5, k2);
        float ke = bx(p, vec4(0., hv + .04, d.x, d.y), f); vec3 ce = ha(sd, 55u) < .5 ? vec3(.33, .045, .035) : vec3(.42, .25, .055); peint(g, ke, ce, .5); g.e = mix(g.e, ce * on * .75, ke); vec2 u = vec2((p.x - .15) / (d.x - .3), (p.y - hv - .08) / (d.y - hv - .12)); if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { float ix = mod(nb, 12.), lx = mod(ix, 2.) * .5, ly = .625 + floor(ix * .5) * .0625, a = motif(vec4(lx, ly, lx + .5, ly + .0625), u, clamp(log2(f.x / d.x * 512.), 0., 5.)).r; g.c = mix(g.c, vec3(.8, .7, .5), a); g.e = mix(g.e, vec3(1., .82, .55) * on * 1.5, a); } }
      else if (type == 16) { g = Surf(pal(int(nb) == 0 ? 5 : 2).rgb * txc(p, 10., dx, dy).rgb * 2., .5, vec3(0., 0., 1.), vec3(0.), 1.); g.c *= 1. - .6 * bx(p, vec4(d.x * .5 - .006, 0., d.x * .5 + .006, d.y), f) * step(1.3, d.x); g.c *= (1. - .3 * raie(p.y - .02, .5, .02, f.y)) * mix(.6, 1., smoothstep(0., .4, p.y)); peint(g, bx(p, vec4(d.x * .5 + .05, .98, d.x * .5 + .11, 1.12), f), vec3(.5), .3); }
      else g = Surf(vec3(.012), .9, vec3(0., 0., 1.), vec3(0.), .5);
      vec2 bd = min(p, d - p); g.ao *= mix(1., smoothstep(-.05, prof * 1.1, min(bd.x, d.y - p.y)) * .55 + .45, .8);
      w = Surf(mix(rv.c, g.c, pan), mix(rv.r, g.r, pan), normalize(mix(rv.n, g.n, pan)), mix(rv.e, g.e, pan), mix(rv.ao, g.ao, pan)); dep = mix(k, prof, pan); h = mix(h, q, pan);
    }
    if (type == 6 && cod > 0.) w.e += w.c * teinteLampe(cod) * .35 * (k / prof) * (1. - pan);
    vec2 pf = c - T.xy; vec3 G = pal(5).rgb;
    if (type == 2 && P2.w > .5) { if (P2.w < 1.5) croisillon(w, pf, d, f, G); else barreaux(w, pf, d.x, 1., f, G, .115); }
    if (type == 6) { float t = ha(sd, 48u); if (t < .52) peint(w, bx(pf, vec4(0., .08, d.x, .98), f), (t < .38 ? vec3(.115, .30, .27) : vec3(.52, .50, .46)) * mix(.82, 1.05, raie(pf.x, .10, .05, f.x)) * mix(.7, 1., smoothstep(0., .5, pf.y)), .5); else if (t < .76) peint(w, bx(pf, vec4(0., .1, d.x, .9), f) * .93, vec3(.13, .12, .13) * txc(pf * vec2(2., .4), 9., dx * vec2(2., .4), dy * vec2(2., .4)).rgb * 2., .8); barreaux(w, pf, d.x, 1.02, f, G, .12); peint(w, bx(pf, vec4(0., -.02, d.x, .08), f), pal(6).rgb * .8, .85); }
    float ol = 1.; if (lm.z > .02 && prof > .02) ol = bx(h + lm.xy / lm.z * dep, T, f + .02 + dep * .05); // ombre exacte de la lune dans le creux
    ombreCreux = mix(1., ol, trou);
    s = Surf(mix(s.c, w.c, trou), mix(s.r, w.r, trou), normalize(mix(s.n, w.n, trou)), mix(s.e, w.e, trou), mix(s.ao, w.ao, trou));
  }
  diffuseColor = vec4(s.c, 1.); fRug = s.r; fNt = s.n; fEmi = s.e; fAo = s.ao;
}
`;

export function materiauFacade(ctx, T, pal, motifs) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'batiments-facade';
  const uNuit = { value: new THREE.Vector4(1, .72, 1, 1) }; m.userData.uNuit = uNuit; // x reflets du ciel, y fenêtres
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, T, { uPal: pal, uMotifs: { value: motifs }, uLune: ctx.uniforms.uLune, uNuit });
    s.vertexShader = VERT_DECL + s.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float _st = sin(iB.z), _ct = cos(iB.z); vec3 _R = vec3(cos(iA.w), 0., sin(iA.w)), _N = vec3(-_R.z * _ct, _st, _R.x * _ct), _U = cross(_N, _R); objectNormal = _N;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vC = position.xy * iB.xy; transformed = iA.xyz + _R * vC.x + _U * vC.y; fB = iB; fC = iC; fD = iD; fE = iE; fR = _R.xz;
        vec3 _V = cameraPosition - transformed; vVt = vec3(dot(_V, _R), dot(_V, _U), dot(_V, _N));`);
    s.fragmentShader = FRAG_DECL + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + FRAG_CORPS)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = fRug;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(fR_ * fNt.x + fU_ * fNt.y + fN_ * fNt.z, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fEmi * uNuit.y;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= mix(.12, 1., ombreCreux) * mix(1., fAo, .5); reflectedLight.directSpecular *= ombreCreux; reflectedLight.indirectDiffuse *= fAo; reflectedLight.indirectSpecular *= fAo;`);
  };
  m.customProgramCacheKey = () => 'batiments-facade';
  return m;
}
