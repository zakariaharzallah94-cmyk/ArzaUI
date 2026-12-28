/* Du verre calculé en direct : la paraison, son épaisseur (le volume de verre ne change jamais), la lumière qui le traverse
   et les taches claires qu'il pose sur la table et le mur. WebGL2, aucune bibliothèque. 1 unité = 10 cm. */
const Verre = (() => {
  const GR = 88, GY = 208, RM = 1.7, Y0 = -.3, Y1 = 3.9, N = 72, D = 2.5;
  const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, dou = x => (x = borne(x), x * x * (3 - 2 * x));

  /* ---------- la forme ---------- */
  const COL = .118, UC = .42;
  const U = Array.from({ length: N + 1 }, (_, k) => (1 - Math.cos(Math.PI * k / N)) / 2);
  const bulle = u => u < UC ? Math.sqrt(Math.max(0, 1 - ((UC - u) / UC) ** 2)) : 1;
  const col = u => { const w = borne((u - UC) / (1 - UC)); return .5 * (.5 + .5 * Math.cos(Math.PI * w)) + .5 * (1 - w ** 2.3); };
  function courbe(pts) {   // passe par des points [hauteur, rayon] sans jamais dépasser
    const n = pts.length, h = [], m = [], s = [];
    for (let i = 0; i < n - 1; i++) { h[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / h[i]; }
    for (let i = 0; i < n; i++) s[i] = i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : 2 * m[i - 1] * m[i] / (m[i - 1] + m[i]);
    const brut = u => { let i = 0; while (i < n - 2 && u > pts[i + 1][0]) i++; const t = borne((u - pts[i][0]) / h[i]), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h[i] * s[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h[i] * s[i + 1]; };
    // adoucie : sans cela le reflet de la fenêtre casse à chaque point
    const M = 160, L = 13, prol = k => k < 0 ? 2 * brut(0) - brut(-k / M) : k > M ? 2 * brut(1) - brut(2 - k / M) : brut(k / M), T = Array.from({ length: M + 1 }, (_, k) => { let a = 0, b = 0; for (let q = -L; q <= L; q++) { const w = Math.exp(-q * q / 60); a += prol(k + q) * w; b += w; } return a / b; });
    return u => { const x = borne(u) * M, k = Math.min(M - 1, Math.floor(x)); return T[k] + (T[k + 1] - T[k]) * (x - k); };
  }
  // silhouettes : [hauteur, rayon] entre 0 et 1, puis hauteur et rayon réels pour 620 g de verre
  const FORMES = {
    vase: { nom: 'Vase', h: 2.75, r: .86, p: courbe([[0, .50], [.10, .66], [.34, 1], [.58, .86], [.80, .46], [.90, .42], [1, .56]]) },
    carafe: { nom: 'Carafe', h: 2.85, r: .80, p: courbe([[0, .80], [.08, .95], [.20, 1], [.42, .78], [.64, .38], [.84, .33], [1, .44]]) },
    gobelet: { nom: 'Gobelet', h: 1.25, r: .52, p: courbe([[0, .72], [.10, .82], [.40, .90], [.75, .95], [1, 1]]) },
    coupe: { nom: 'Coupe', h: 1.15, r: 1.28, p: courbe([[0, .36], [.05, .47], [.22, .74], [.52, .93], [.80, .99], [1, 1]]) },
    globe: { nom: 'Globe', h: 2.0, r: 1.02, p: courbe([[0, .24], [.07, .52], [.25, .86], [.48, 1], [.72, .84], [.90, .44], [1, .36]]) }
  };

  const FLAQUE = courbe([[0, .86], [.10, .97], [.30, 1], [.62, .80], [.88, .42], [1, .20]]);
  function profil(e) {   // e : { air (cl), masse (g), m (0 bulle, 1 pièce ouverte), forme, touches (Float32Array N+1), tire }
    const V = e.masse / 2.5 / 1000, A = Math.max(.004, e.air / 100), q = Math.cbrt(A / (A + V)), f = FORMES[e.forme];
    const ray = Math.cbrt((A + V) * 3 / (4 * Math.PI)), hb = ray * (2.12 + .5 * e.tire), rb = ray * (.94 - .10 * e.tire);
    const g = Math.cbrt((A + V) / f.vol), af = dou(e.fond), hf = f.h * g * (1 - .62 * af), rf = mix(f.r * g, .80 * g, af), h = mix(hb, hf, e.m), O = [], I = [];
    const base = mix(0, mix(f.p(0), FLAQUE(0), af) * rf, e.m), coin = Math.min(.13, base * .55);
    if (base > .02) for (let i = 0; i <= 8; i++) O.push([(base - coin) * i / 8 + 1e-4, .028 * (1 - (i / 8) ** 2) * e.m * (1 - dou(af * 3))]);
    for (let k = 0; k <= N; k++) {
      const u = U[k], b = mix(COL * (1 - .1 * e.m), 1, col(u)) * bulle(u), rB = u < UC ? bulle(u) * rb : Math.max(COL, b * rb) * (1 - .24 * dou((u - .93) / .07)), rF = mix(f.p(u), FLAQUE(u), af) * rf;
      let r = mix(rB, rF, e.m) * (1 + e.touches[k] * (1 - af)), y = u * h;
      if (base > .02 && y < coin) { const w = 1 - y / coin; r = Math.min(r, r - coin * (1 - Math.sqrt(Math.max(0, 1 - w * w)))); }
      O.push([Math.max(k ? .012 : 1e-4, r), y]);
    }
    const nP = O.length, serre = e.serre || 0, rt = O[nP - 1][0], hc = Math.min(.55, .95 * Math.max(0, rt - COL)) * serre;   // la calotte : tant qu'il est chaud, le haut reste pris à la canne
    if (hc > .01) { const rc = mix(rt, COL * .9, serre); for (let i = 1; i <= 16; i++) O.push([mix(rc, rt, col(UC + (1 - UC) * i / 16)), h + hc * i / 16]); if (serre > .98) O.push([rc, h + hc + .015]);
      const n = O.length, s = [0]; for (let k = 1; k < n; k++) s[k] = s[k - 1] + Math.hypot(O[k][0] - O[k - 1][0], O[k][1] - O[k - 1][1]); const s0 = s[nP - 1], Z = Math.min(.9, 1.5 * (rt - COL)), C = O.map(p => [...p]);
      for (let k = 10; k < n - 1; k++) { const d = Math.min(Math.abs(s[k] - s0) / Z, 1); if (d >= 1) continue; const g = Math.min(.24 * Z * serre * (1 - d * d), (s[n - 1] - s[k]) / 2.6); if (g < .004) continue; let a = 0, b = 0, w = 0; for (let q = 9; q < n; q++) { const e = (s[q] - s[k]) / g; if (Math.abs(e) > 2.6) continue; const m = Math.exp(-e * e / 2) * (s[Math.min(n - 1, q + 1)] - s[q - 1]); a += C[q][0] * m; b += C[q][1] * m; w += m; } O[k] = [a / w, b / w]; } }
    // surface, puis épaisseur : même verre partout, un peu plus au fond et au col
    let S = 0; const nr = normales(O, 1), poids = O.map(p => 1 + .9 * Math.exp(-p[1] / (.16 * h)) + .35 * e.m * Math.exp(-Math.abs(h - p[1]) / .10) + (hc > .01 && serre <= .98 ? 1.1 * Math.exp(-(O[O.length - 1][1] - p[1]) / .06) : 0));
    for (let k = 1; k < nP; k++) { const l = Math.hypot(O[k][0] - O[k - 1][0], O[k][1] - O[k - 1][1]); S += Math.PI * (O[k][0] + O[k - 1][0]) * l * (poids[k] + poids[k - 1]) / 2; }
    const ep = borne(V / S, .012, .5), cy = h * .46;
    for (let k = 0; k < O.length; k++) {
      const p = O[k], t = Math.min(ep * poids[k], p[0] * .9 + .02), a = [p[0] - nr[k][0] * t, p[1] - nr[k][1] * t], b = [p[0] * q, cy + (p[1] - cy) * q], w = dou(e.m * 1.6);
      I.push([Math.max(1e-4, mix(b[0], a[0], w)), mix(b[1], a[1], w)]);
    }
    for (let k = 1; k < I.length; k++) if (I[k][1] < I[k - 1][1]) I[k][1] = I[k - 1][1] + 1e-4;
    const ouvert = e.m > .5 && serre <= .98, yT = O[O.length - 1][1], fin = O[O.length - 1], fi = I[I.length - 1];
    if (ouvert) { const c = [(fin[0] + fi[0]) / 2, yT], ra = Math.max(.01, (fin[0] - fi[0]) / 2); for (let i = 1; i <= 6; i++) { const w = Math.PI * i / 6; O.push([c[0] + ra * Math.cos(w), yT + ra * .9 * Math.sin(w)]); } fi[1] = yT; I.push([fi[0] + .004, yT + ra], [fi[0] + .06, yT + 1.2], [1e-4, yT + 1.2]); }
    O.push([1e-4, O[O.length - 1][1]]);
    if (!ouvert) I.push([1e-4, I[I.length - 1][1] + 1e-3]);
    let cap = 0, rx = 0; for (let k = 1; k < Math.min(nP, I.length - (ouvert ? 3 : 1)); k++) cap += Math.PI * (I[k][0] ** 2 + I[k][0] * I[k - 1][0] + I[k - 1][0] ** 2) / 3 * Math.max(0, I[k][1] - I[k - 1][1]);
    for (const p of O) rx = Math.max(rx, p[0]);
    return { O, I, h, H: yT, rt, ep, rx, cl: cap * 100, haut: h * 10, large: rx * 20, mm: ep * 100 };
  }
  function normales(P, s) { return P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], x = b[1] - a[1], y = -(b[0] - a[0]), l = Math.hypot(x, y) || 1; return k === 0 ? [0, -1] : [s * x / l, s * y / l]; }); }
  for (const f of Object.values(FORMES)) { let v = 0; for (let k = 1; k <= 200; k++) { const r = f.p((k - .5) / 200) * f.r; v += Math.PI * r * r * f.h / 200; } f.vol = v; }

  /* ---------- la forme devient deux champs de distance (dehors, dedans) ---------- */
  const DI = new Float32Array(GR * GY * 4), NO = new Float32Array(GR * GY * 4);
  function champ(P, c) {
    const n = P.length, nr = normales(P, 1), dy = (Y1 - Y0) / (GY - 1), dr = RM / (GR - 1), X = [];
    let k0 = 0;
    for (let j = 0; j < GY; j++) {
      const y = Y0 + j * dy; X.length = 0;
      for (let k = 1; k < n; k++) { const a = P[k - 1], b = P[k]; if ((a[1] <= y) !== (b[1] <= y)) X.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
      while (k0 < n - 2 && P[k0][1] < y) k0++;
      for (let i = 0; i < GR; i++) {
        const r = i * dr; let best = 1e9, bk = 0, bt = 0;
        for (let s = 0; s < 2; s++) for (let k = s ? k0 : k0 - 1; s ? k < n - 1 : k >= 0; s ? k++ : k--) {
          const a = P[k], b = P[k + 1], ex = b[0] - a[0], ey = b[1] - a[1], w = Math.max(0, a[1] < b[1] ? Math.max(a[1] - y, y - b[1]) : Math.max(b[1] - y, y - a[1])); if (w * w > best) { if (k > 10 && k < n - 10) break; continue; }
          const l = ex * ex + ey * ey, t = l ? borne(((r - a[0]) * ex + (y - a[1]) * ey) / l) : 0, qx = r - a[0] - ex * t, qy = y - a[1] - ey * t, d = qx * qx + qy * qy; if (d < best) { best = d; bk = k; bt = t; }
        }
        let dedans = 0; for (const x of X) if (x > r) dedans ^= 1;
        const o = (j * GR + i) * 4, na = nr[bk], nb = nr[bk + 1]; let nx = na[0] + (nb[0] - na[0]) * bt, ny = na[1] + (nb[1] - na[1]) * bt; const l = Math.hypot(nx, ny) || 1;
        DI[o + c] = Math.sqrt(best) * (dedans ? -1 : 1); NO[o + 2 * c] = nx / l; NO[o + 2 * c + 1] = ny / l;
      }
    }
  }

  /* ---------- nuanceurs ---------- */
  const COMMUN = `precision highp float; precision highp sampler2D;
uniform sampler2D uD, uN; uniform vec4 uB; uniform vec3 uT, uTeinte; uniform float uY, uCanne, uTour, uCuit; uniform vec2 uPlie, uCotes;
const float RM = ${RM.toFixed(3)}, Y0 = ${Y0.toFixed(3)}, YH = ${(Y1 - Y0).toFixed(3)}, MUR = ${D.toFixed(3)}; const vec2 G = vec2(${GR}., ${GY}.);
vec2 uvd(vec3 p, out float e){ vec2 u = vec2(length(p.xz) / RM, (p.y - Y0) / YH), q = clamp(u, 0., 1.); e = length((u - q) * vec2(RM, YH)); return (q * (G - 1.) + .5) / G; }
vec3 loc(vec3 p){ p.y -= uY; float w = max(0., uB.y - p.y); p.x -= uPlie.x * w * w; p.z -= uPlie.y * w * w; return p; }
vec2 dd(vec3 p){ float e; vec2 u = uvd(loc(p), e); return textureLod(uD, u, 0.).rg + e; }
float ha(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ha(i), ha(i + vec2(1, 0)), f.x), mix(ha(i + vec2(0, 1)), ha(i + 1.), f.x), f.y); }
vec3 nor(vec3 p, bool dehors){ vec3 q = loc(p); float e; vec4 n = textureLod(uN, uvd(q, e), 0.); vec2 m = dehors ? n.xy : -n.zw; float r = max(1e-4, length(q.xz)); vec3 v = vec3(m.x * q.x / r, m.y, m.x * q.z / r);
  float a = atan(q.z, q.x) + uTour; v += .011 * uB.w * vec3(sin(a * 5. + q.y * 3.1) + .6 * sin(a * 11. - q.y * 7.), .7 * sin(a * 3. + q.y * 9.), cos(a * 7. + q.y * 4.3));
  if (dehors && uCotes.x > 0.) v += uCotes.x * sin(a * 14. + q.y * uCotes.y) * smoothstep(.10, .34, r) * vec3(-q.z / r, 0., q.x / r); return normalize(v); }   // côtes torsadées
// avance jusqu'à la surface ; s = 1 dans l'air, -1 dans le verre
float marche(vec3 o, vec3 d, float s, float tm, out bool dehors){ float t = 0.; dehors = true;
  for (int i = 0; i < PAS; i++) { vec2 q = dd(o + d * t); float v = max(q.x, -q.y) * s; if (v < .0016) { dehors = abs(q.x) < abs(q.y); return t; } t += max(v * .96, .003); if (t > tm) return -1.; } return s < 0. ? t : -1.; }
vec2 boite(vec3 o, vec3 d){   // le cylindre qui contient la pièce
  vec2 c = o.xz, e = d.xz; float a = dot(e, e), b = dot(c, e), R = uB.x + .06 + length(uPlie) * 3., k = b * b - a * (dot(c, c) - R * R); if (k < 0. && a > 1e-6) return vec2(1., -1.);
  float s = sqrt(max(k, 0.)); vec2 r = a > 1e-6 ? vec2(-b - s, -b + s) / a : vec2(-1e3, 1e3); vec2 y = (vec2(uY - .08, uY + uB.y + .10) - o.y) / (abs(d.y) < 1e-5 ? 1e-5 : d.y); if (y.x > y.y) y = y.yx; return vec2(max(max(r.x, y.x), 0.), min(r.y, y.y)); }
float fresnel(float c, float n){ float g = n * n - 1. + c * c; if (g < 0.) return 1.; g = sqrt(g); float a = (g - c) / (g + c), b = (c * (g + c) - 1.) / (c * (g - c) + 1.); return .5 * a * a * (1. + b * b); }
vec3 absorbe(float l){ return exp(-uTeinte * l); }
`;
  const PHOTON_V = `#version 300 es
#define PAS 26
${COMMUN}
uniform vec3 uL, uLu, uLv, uC; uniform vec2 uGr; uniform vec4 uCarte; uniform float uIor, uAmpoule; out vec2 vO; out vec3 vE;
float carreaux(vec2 p);
void main(){
  int n = int(uGr.x); vec2 g = vec2(gl_VertexID % n, gl_VertexID / n) / (uGr.x - 1.) * 2. - 1.; vec3 o, d;
  if (uAmpoule > .5) { float f = g.x * 3.14159, c = g.y * .998, s = sqrt(1. - c * c); d = vec3(s * cos(f), c, s * sin(f)); o = uC; vO = vec2(f, c); }
  else { d = uL; vO = g * uGr.y; o = uC + uLu * vO.x + uLv * vO.y - d * 7.; }
  vec3 e = vec3(1.); bool verre = false, dh; vec2 b = boite(o, d);
  if (b.y > b.x) { o += d * b.x; float reste = b.y - b.x + .3;
    for (int k = 0; k < 8; k++) { float t = marche(o, d, verre ? -1. : 1., verre ? 8. : reste, dh); if (t < 0.) break; o += d * t; if (verre) e *= absorbe(t);
      vec3 m = nor(o, dh); if (verre) m = -m; if (dot(m, d) > 0.) m = -m; float c = -dot(m, d), r = verre ? 1. / uIor : uIor, F = fresnel(c, r); vec3 w = refract(d, m, 1. / r);
      if (dot(w, w) < .5) { d = reflect(d, m); o += m * .0036; } else { e *= 1. - F; d = w; verre = !verre; o -= m * .0036; } reste = 6.; if (k == 7) e *= .0; } }
  float tt = d.y < -1e-4 ? -o.y / d.y : 1e4, tm = d.z < -1e-4 ? (-MUR - o.z) / d.z : 1e4; vec2 p; if (tt < tm) { vec3 q = o + d * tt; p = vec2(q.x, q.z); } else { vec3 q = o + d * tm; p = vec2(q.x, -MUR - q.y); }
  if (min(tt, tm) > 60.) { p = vec2(50.); }
  vE = e; gl_Position = vec4((p - uCarte.xy) / uCarte.zw, 0., 1.);
}`;
  const CARREAUX = `float carreaux(vec2 p){ p += vec2(.42, .30); vec2 c = vec2(1.62, 1.30), f = abs(fract(p / c + .5) - .5) * c; float b = smoothstep(.055, .115, f.x) * smoothstep(.045, .10, f.y), d = smoothstep(4.05, 3.9, abs(p.x)) * smoothstep(3.0, 2.85, abs(p.y + .1)); return b * d; }`;
  const PHOTON_F = `#version 300 es
precision highp float; in vec2 vO; in vec3 vE; uniform float uPix, uAmpoule; uniform vec3 uMasque; out vec4 c; ${CARREAUX}
void main(){ vec2 a = dFdx(vO), b = dFdy(vO); float s = abs(a.x * b.y - a.y * b.x) * uPix; c = vec4(uMasque * vE * min(s, 60.) * (uAmpoule > .5 ? 1. : carreaux(vO)), 1.); }`;
  const FOND_V = `#version 300 es
out vec2 v; void main(){ v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2. - 1., 0., 1.); }`;
  const SCENE_F = (pas, rebonds) => `#version 300 es
#define PAS ${pas}
#define REB ${rebonds}
${COMMUN}
in vec2 v; out vec4 sortie; uniform sampler2D uMur, uMot, uLum; uniform vec3 uCam, uX, uYy, uZ, uL, uLu, uLv, uC, uSol, uAmb; uniform vec2 uEcran, uCadre; uniform vec4 uCarte, uMotP; uniform float uLampe, uRc, uLod, uLodM, uDemi, uFour, uNuit, uTemps, uAmpoule, uIor, uPuis, uAlea, uPoli, uCol; uniform vec2 uJit; bool touche, chiffre = false; ${CARREAUX}
vec3 feu(float T){ float x = clamp((T - 560.) / 590., 0., 1.15); return vec3(1.6, .40, .05) * pow(x, 1.9) * 1.75 + vec3(1., .10, .012) * smoothstep(590., 740., T) * (1. - smoothstep(780., 1010., T)) * .62 + vec3(1.1, .74, .24) * pow(max(0., x - .56), 1.7) * 3.1; }
vec3 lueur(vec3 p, vec3 n){ vec3 c = vec3(0., uY + uB.y * .42, 0.), d = c - p; float l2 = dot(d, d), a = uB.x * uB.x; return feu(uT.x) * uB.x * uB.x * (.30 + .70 * clamp(dot(n, d) / sqrt(l2), 0., 1.)) / (l2 + a) * 1.25; }
vec3 brasier(vec3 p, vec3 n){ vec3 d = vec3(3.5, .35, .5) - p; float l2 = dot(d, d); return vec3(1., .33, .075) * uFour * 3.1 * max(0., dot(n, d) / sqrt(l2)) / (l2 + 1.5); }
vec3 gueule(vec3 d){ float f = max(0., dot(d, normalize(vec3(.82, .10, .56)))); return feu(1120.) * uFour * (pow(f, 46.) * 1.25 + .10 * pow(f, 6.)) * (1. - .4 * uCuit); }
// le ciel de l'atelier : verrière à gauche, plafond sombre, gueule du four à droite
vec3 ciel(vec3 d){
  vec3 c = mix(vec3(.17, .155, .14), vec3(.055, .05, .048), smoothstep(-.2, .8, d.y)) * uAmb * 2.2;
  vec3 g = normalize(-uL); vec2 q = vec2(dot(d, uLu), dot(d, uLv)); float f = dot(d, g); if (f > 0.) { vec2 w = q / f; vec2 a = abs(w - vec2(-.04, .02)), z = abs(fract(w * vec2(2.9, 2.35) + vec2(.12, .45)) - .5); float b = smoothstep(.39, .29, a.x) * smoothstep(.50, .38, a.y) * mix(.45, 1., smoothstep(.485, .40, z.x) * smoothstep(.485, .41, z.y)) * (1. - step(.5, uLampe)); c += uSol * (2.1 + 1.5 * w.y) * b; c += uSol * .22 * pow(f, 3.) * (1. - step(.5, uLampe)); }
  c += gueule(d);
  float b = smoothstep(.10, .0, abs(d.x + .72 - .1 * d.y)) * smoothstep(-.1, .25, d.z) * smoothstep(-.35, .1, d.y); c += uAmb * vec3(.9, .95, 1.) * b * 1.2; return c; }
vec3 carte(vec2 p){ vec2 u = (p - uCarte.xy) / uCarte.zw * .5 + .5, b = abs(u - .5) * 2.; return textureLod(uLum, u, 0.).rgb * uPuis * (uLampe > .5 ? smoothstep(1., .84, max(b.x, b.y)) : 1.); }
vec3 soleil(vec3 p, vec3 n){   // direct, ou à travers le verre
  vec2 q = p.z > -MUR + .001 ? vec2(p.x, p.z) : vec2(p.x, -MUR - p.y); if (uLampe > .5) return carte(q);
  vec3 r = p - uC; vec2 o = vec2(dot(r, uLu), dot(r, uLv)); vec3 dir = vec3(carreaux(o) * max(0., -dot(n, uL))); vec2 a = abs(o) / uB.z; float k = max(a.x, a.y); return k > .97 ? dir : mix(carte(q), dir, smoothstep(.90, .96, k)); }
vec3 table(vec3 p, vec3 rd){ vec3 x = textureLod(uMur, p.xz * .16 + vec2(.13, .31), uLod).rgb; float g = no(p.xz * 2.3) * .5 + no(p.xz * 9.) * .3 + no(p.xz * 41.) * .2; vec3 n = normalize(vec3((x.xy - .5) * .22, 1.).xzy);
  vec3 al = mix(vec3(.30, .262, .22), vec3(.45, .405, .345), g) * (.82 + .36 * x.z); al *= 1. - .20 * smoothstep(.62, .7, no(p.xz * 1.1 + 7.)) * no(p.xz * 13.); float r = length(p.xz - uPlie * 0.), oc = 1. - .62 * exp(-max(0., r - uB.x * .55) * 3.2) * exp(-uY * 2.6), bord = 1.;
  vec3 e = uAmb * (.55 + .45 * smoothstep(-MUR, 0., p.z)) * oc + soleil(p, vec3(0, 1, 0)) * uSol * (1. + dot(n - vec3(0, 1, 0), uLampe > .5 ? normalize(uC - p) : -uL) * 1.3) + lueur(p, vec3(0, 1, 0)) + brasier(p, normalize(n + vec3(0, .0, 0))); vec3 c = al * e;
  float F = .035 + .5 * pow(1. - max(0., -rd.y), 5.); vec3 q = reflect(rd, n); c += F * .5 * (q.z < 0. ? uAmb * .5 + .4 * lueur(vec3(p.x, .8, -MUR), vec3(0, 0, 1)) : ciel(q)); return c * bord; }
vec3 mur(vec3 p){ vec3 x = textureLod(uMur, p.xy * .115 + vec2(.31, .07), uLod).rgb; vec2 b = (x.xy - .5) * 1.5; vec3 n = normalize(vec3(b, 1.)); float g = no(p.xy * 1.3) * .6 + no(p.xy * 5.) * .4;
  vec3 al = mix(vec3(.60, .545, .475), vec3(.74, .69, .62), g) * (.60 + .75 * x.z); vec2 m = (p.xy - uMotP.xy) / uMotP.zw; vec2 o = uL.xy / max(.2, -uL.z) * .028;
  float t = 0., so = 0.; if (abs(m.x) < .5 && abs(m.y) < .5) { chiffre = true; vec2 u = vec2(m.x + .5, .5 - m.y); t = textureLod(uMot, u, uLodM).r; vec2 w = (p.xy - o - uMotP.xy) / uMotP.zw; so = textureLod(uMot, vec2(w.x + .5, .5 - w.y), uLodM + 1.5).r; }
  vec3 s = soleil(p, vec3(0, 0, 1)) * uSol * max(0., 1. + dot(n - vec3(0, 0, 1), uLampe > .5 ? normalize(uC - p) : -uL) * 1.9) * (1. - .55 * max(0., so - t)); vec3 l = lueur(p, vec3(0, 0, 1)); l *= max(0., 1. + dot(n - vec3(0, 0, 1), normalize(vec3(0., uY + uB.y * .4, 0.) - p)) * 1.6);
  al = mix(al, vec3(.115, .10, .092) * (.7 + .6 * x.z), t); float oc = 1. - .45 * exp(-p.y * 2.6); return al * (uAmb * oc * (.72 + .28 * no(p.xy * .5)) + s + l + brasier(p, normalize(vec3(b * .8, 1.)))); }
float cyl(vec3 o, vec3 d, float r2, float y0, float y1){ vec2 c = o.xz, e = d.xz; float a = dot(e, e), b = dot(c, e), k = b * b - a * (dot(c, c) - r2); if (k < 0.) return 1e5; float t = (-b - sqrt(k)) / a, y = o.y + d.y * t; return t > 0. && y > y0 && y < y1 ? t : 1e5; }
int quoi; float canne(vec3 o, vec3 d){ float t = cyl(o, d, uRc, uLampe > .5 ? uC.y + .30 : uCanne, 1e3); quoi = 0;
  if (uLampe > .5) { float u = cyl(o, d, .0056, uC.y + .05, uC.y + .33); if (u < t) { t = u; quoi = 1; } float yc = uCanne + .165, k2 = uCol + .012; u = cyl(o, d, k2 * k2, yc - .045, yc); if (u < t) { t = u; quoi = 3; } u = cyl(o, d, uCol * uCol * .30, yc, yc + .13); if (u < t) { t = u; quoi = 3; } u = cyl(o, d, .0022, yc + .13, yc + .24); if (u < t) { t = u; quoi = 3; } u = (yc - o.y) / d.y; if (u > 0. && u < t && length((o + d * u).xz) < k2) { t = u; quoi = 4; } vec3 m = o - uC; float b = dot(m, d), k = b * b - dot(m, m) + .0090; if (k > 0. && -b - sqrt(k) > 0. && -b - sqrt(k) < t) { t = -b - sqrt(k); quoi = 2; } }
  return t < 9e4 ? t : -1.; }
vec3 acier(vec3 p, vec3 d){ vec3 n = normalize(vec3(p.x, 0., p.z));
  if (quoi == 2) { n = normalize(p - uC); float c = max(0., -dot(n, d)); return vec3(1., .74, .44) * uAmpoule * (7. + 16. * c * c) + ciel(reflect(d, n)) * .35 + vec3(.05, .045, .04) * uAmb * 6.; }
  vec3 r = reflect(d, n); float y = p.y - uCanne, a = atan(p.z, p.x) + uTour; if (quoi > 0) { if (quoi == 4) { n = vec3(0., 1., 0.); r = reflect(d, n); } float s = pow(max(0., dot(r, normalize(vec3(-.72, .12, .68)))), 9.), s2 = pow(max(0., dot(r, normalize(vec3(.88, .0, .47)))), 26.), g = quoi == 1 ? 1. - .45 * smoothstep(.30, .5, abs(fract((p.y - uC.y) * 26.) - .5)) * step(p.y, uC.y + .17) : 1.;
    return vec3(.88, .60, .27) * g * (.07 + .10 * max(0., n.z) + .95 * s + .55 * s2) * (uAmb * 7. + uAmpoule * (quoi == 1 ? .95 : .34)); }
  if (uLampe > .5) return vec3(.05, .046, .042) * (uAmb * 6. + uAmpoule);
  vec3 c = ciel(r) * vec3(.52, .50, .48) * (.75 + .25 * sin(a * 9.)) + vec3(.05) * uAmb; c += lueur(p, n) * .16; return c * .42 * (1. - .86 * smoothstep(.1, 1.25, y)) + feu(uT.x - 20. - y * 1250.) * .8; }
vec3 monde(vec3 o, vec3 d){ float t = d.y < -1e-4 ? -o.y / d.y : 1e4, m = d.z < -1e-4 ? (-MUR - o.z) / d.z : 1e4; vec3 p = o + d * min(t, m); if (t < m && t < 1e3) return table(p, d); if (m < 1e3) return mur(p); return ciel(d); }
vec3 fondre(vec3 o, vec3 d){ float t = canne(o, d); return t > 0. ? acier(o + d * t, d) : monde(o, d); }
float chaud(vec3 p){ float y = clamp((p.y - uY) / uB.y, 0., 1.); float a = atan(p.z, p.x) + uTour; return uT.x - uT.y * smoothstep(.15, 1., y) * 3. + uT.z * smoothstep(.45, 0., y) + (no(vec2(a * 1.6, y * 5.)) - .5) * uT.y * 2.4; }
vec3 regarde(vec3 o, vec3 d, int nb){
  touche = false; vec2 b = boite(o, d); float tc = canne(o, d); if (b.y < b.x || tc > 0. && tc < b.x) return tc > 0. ? acier(o + d * tc, d) : monde(o, d);
  vec3 c = vec3(0.), e = vec3(1.), o0 = o; bool verre = false, dh = true; o += d * b.x; float reste = b.y - b.x + .3;
  for (int k = 0; k < nb; k++) {
    float t = marche(o, d, verre ? -1. : 1., verre ? 8. : reste, dh), tp = verre ? -1. : canne(o, d);
    if (tp > 0. && (t < 0. || tp < t)) return c + e * acier(o + d * tp, d);
    if (t < 0.) return c + e * monde(o, d);
    if (verre) { vec3 m = o + d * t * .5; float op = 1. - exp(-t * 2.6), f = no(vec2(atan(m.z, m.x) * 2.2 + uTour * 2.2, m.y * 2.4)); float mince = 1. - smoothstep(.03, .26, t); c += e * feu(chaud(m) - (60. * f + 120. * mince) * clamp(uT.y / 40., .0, 1.)) * op * mix(2.1, 1.35, mince); e *= absorbe(t) * mix(1., exp(-t * .9), uCuit); }
    touche = true; o += d * t; vec3 n = nor(o, dh); if (verre) n = -n; if (dot(n, d) > 0.) n = normalize(n - d * (dot(n, d) + .02));
    float r = verre ? 1. / uIor : uIor, F = fresnel(-dot(n, d), r); vec3 w = refract(d, n, 1. / r), q = reflect(d, n);
    if (k == 0 && uCuit > 0.) { float g = 1. + dot(n, d); c += feu(chaud(o)) * uCuit * (.05 * g + .34 * g * g * g) * (1. - .7 * smoothstep(.93, 1., g)); }
    if (dot(w, w) < .5) { d = q; o += n * .0036; }
    else { if (k < 3) c += e * F * (verre ? feu(chaud(o)) * .25 + ciel(q) * .5 : (q.y < 0. && o.y < 3. ? (k == 0 ? monde(o + q * .02, q) + gueule(q) * smoothstep(-.6, 0., q.y) : ciel(q)) : ciel(q))); e *= 1. - F; d = w; verre = !verre; o -= n * .0036; }
    reste = 6.; if (dot(e, vec3(1.)) < .02) return c;
  }
  return c + e * monde(o, d); }
void main(){
  vec2 p = ((v + uJit / uEcran) * 2. - 1.) * vec2(uEcran.x / uEcran.y, 1.) * uDemi + uCadre; vec3 d = normalize(uX * p.x + uYy * p.y - uZ); vec3 c = regarde(uCam, d, REB); float peint = chiffre && !touche ? 1. : 0.;
  float h1 = ha(gl_FragCoord.xy * .731 + uAlea), h2 = ha(gl_FragCoord.yx * .517 + uAlea * 1.7 + 3.1), t = d.y < -1e-4 ? -uCam.y / d.y : 1e4, m = d.z < -1e-4 ? (-MUR - uCam.z) / d.z : 1e4; bool verre = touche;
  float F = 1.25 * (.05 + .62 * pow(1. - max(0., -d.y), 5.) - .145); if (!verre && t < m && F > 0.) { vec3 q = uCam + d * t, x = textureLod(uMur, q.xz * .16 + vec2(.13, .31), uLod + 1.).rgb, n = normalize(vec3((x.x - .5) * .034 + (h1 - .5) * .008, 1., (x.y - .5) * .034 + (h2 - .5) * .014)), w = reflect(d, n); vec2 b = boite(q, w);
    if (b.y > b.x && canne(uCam, d) < 0.) { vec3 e = regarde(q + w * .003, w, 5); if (touche) c = mix(c, e, F * uPoli * (.80 + .4 * (x.z - .5))); } }
  if (uLampe < .5 && uSol.x > .02) { float T = min(min(t, m), 40.), a = 0.; for (int i = 0; i < 4; i++) { vec3 q = uCam + d * T * mix(.34, 1., (float(i) + h1) / 4.) - uC; a += carreaux(vec2(dot(q, uLu), dot(q, uLv))); } c += uSol * a / 4. * .017 * uPoli; }
  sortie = vec4(min(max(c, 0.), vec3(40.)), peint); }`;
  const FLOU_F = `#version 300 es
precision highp float; in vec2 v; out vec4 c; uniform sampler2D uI; uniform vec2 uD; uniform float uS;
void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = -5; i <= 5; i++) { float g = exp(-float(i * i) / 11.); vec3 q = texture(uI, v + uD * float(i)).rgb; s += (uS > 0. ? q * max(0., 1. - uS / max(1e-3, dot(q, vec3(.5, .4, .1)))) : q) * g; w += g; } c = vec4(s / w, 1.); }`;
  const TEMPS_F = `#version 300 es
precision highp float; in vec2 v; out vec4 c; uniform sampler2D uI, uP; uniform vec2 uPx, uA;
vec3 k(vec3 x){ return x / (1. + max(x.r, max(x.g, x.b))); }
void main(){ vec4 x = texture(uI, v); float f = x.a; vec3 m = k(x.rgb), a = m, b = m, s = m, s2 = m * m; for (int i = 0; i < 8; i++) { int j = i + (i > 3 ? 1 : 0); x = texture(uI, v + vec2(j % 3 - 1, j / 3 - 1) * uPx); f = min(f, x.a); vec3 q = k(x.rgb); a = min(a, q); b = max(b, q); s += q; s2 += q * q; }
  s /= 9.; vec3 e = sqrt(max(vec3(0.), s2 / 9. - s * s)) * 1.6 + .004; vec3 h = clamp(k(texture(uP, v).rgb), max(a, s - e), min(b, s + e)); m = mix(h, m, mix(uA.x, uA.y, f)); c = vec4(m / max(1e-3, 1. - max(m.r, max(m.g, m.b))), 1.); }`;
  const SOMME_F = `#version 300 es
precision highp float; in vec2 v; out vec4 c; uniform sampler2D uI; uniform vec2 uR, uJit; uniform float uK;
void main(){ vec2 s = v * uR - uJit, i = floor(s), d = s - i - .5; float w = exp(-dot(d, d) * uK) + 1e-4; vec3 x = texelFetch(uI, clamp(ivec2(i), ivec2(0), ivec2(uR) - 1), 0).rgb; c = vec4(x / (1. + max(x.r, max(x.g, x.b))) * w, w); }`;
  const FINAL_F = `#version 300 es
precision highp float; in vec2 v; out vec4 c; uniform sampler2D uI, uS, uH, uH2; uniform float uTemps, uExpo, uVoile, uMel, uNet; uniform vec2 uR;
float ha(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 ton(vec3 x){ x *= uExpo; x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return pow(clamp(x, 0., 1.), vec3(1. / 2.2)); }
vec3 k(vec3 x){ return x / (1. + max(x.r, max(x.g, x.b))); }
vec3 net(vec2 u){   // agrandissement net (Catmull-Rom en neuf lectures)
  vec2 p = u * uR, c1 = floor(p - .5) + .5, f = p - c1, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2, a = (c1 - 1.) / uR, b = (c1 + w2 / w12) / uR, e = (c1 + 2.) / uR;
  vec3 s = k(texture(uI, vec2(b.x, a.y)).rgb) * w12.x * w0.y + k(texture(uI, vec2(a.x, b.y)).rgb) * w0.x * w12.y + k(texture(uI, b).rgb) * w12.x * w12.y + k(texture(uI, vec2(e.x, b.y)).rgb) * w3.x * w12.y + k(texture(uI, vec2(b.x, e.y)).rgb) * w12.x * w3.y; float w = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y; return max(s / w, 0.); }
void main(){
  vec3 m = vec3(0.); if (uMel < 1.) { m = net(v); vec2 q = 1. / uR; vec3 f = (k(texture(uI, v + vec2(q.x, 0.)).rgb) + k(texture(uI, v - vec2(q.x, 0.)).rgb) + k(texture(uI, v + vec2(0., q.y)).rgb) + k(texture(uI, v - vec2(0., q.y)).rgb)) * .25; m = clamp(m + (m - f) * uNet, 0., .985); }
  if (uMel > 0.) { vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0); m = mix(m, s.rgb / max(s.a, 1e-5), uMel); } m = min(m, .985); m = m / (1. - max(m.r, max(m.g, m.b)));
  m += texture(uH, v).rgb * .30 + texture(uH2, v).rgb * .22; vec2 q = v - .5; m *= 1. - .55 * dot(q, q); m = ton(m); m += (ha(v * 917. + fract(uTemps)) - .5) * .016; c = vec4(m * (1. - uVoile), 1.); }`;

  function creer(toile, o = {}) {
    const gl = toile.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.garde }); if (!gl) return null;
    const demi = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')), petit = !!o.petit;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(p)); const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); U[a.name] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, U }; };
    const met = (P, vals) => { let u = 0; gl.useProgram(P.p); for (const [k, x] of Object.entries(vals)) { const q = P.U[k]; if (!q) continue; const [l, t] = q; if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(l, u++); } else if (t === gl.FLOAT) gl.uniform1f(l, x); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, x); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, x); else gl.uniform4fv(l, x); } };
    const pPh = prog(PHOTON_V.replace('float carreaux(vec2 p);', ''), PHOTON_F), pSc = prog(FOND_V, SCENE_F(petit ? 30 : 44, petit ? 8 : 10)), pFl = prog(FOND_V, FLOU_F), pFi = prog(FOND_V, FINAL_F), pTe = prog(FOND_V, TEMPS_F), pSo = prog(FOND_V, SOMME_F);
    const tex = (f, l = gl.CLAMP_TO_EDGE, mip = false) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, l); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, l); return t; };
    const tD = tex(gl.LINEAR), tN = tex(gl.LINEAR), tMur = tex(gl.LINEAR, gl.REPEAT, true), tMot = tex(gl.LINEAR, gl.CLAMP_TO_EDGE, true), vao = gl.createVertexArray(), vaoG = gl.createVertexArray(), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    gl.bindTexture(gl.TEXTURE_2D, tMur); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255])); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.bindTexture(gl.TEXTURE_2D, tMot); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.generateMipmap(gl.TEXTURE_2D);
    const cible = (w, h, f) => { const t = tex(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, demi && f ? gl.RGBA16F : gl.RGBA, w, h, 0, gl.RGBA, demi && f ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b, w, h, jette() { gl.deleteTexture(t); gl.deleteFramebuffer(b); } }; };
    const M = petit ? 512 : 896, NG = petit ? 170 : 260, lum = cible(M, M, true), lum2 = cible(M, M, true), CX = 3.6, CV = [-(D + 1.0), 3.7];   // carte dépliée : la table, puis le mur
    const id = new Uint32Array((NG - 1) * (NG - 1) * 6); { let k = 0; for (let j = 0; j < NG - 1; j++) for (let i = 0; i < NG - 1; i++) { const a = j * NG + i; id.set([a, a + 1, a + NG, a + 1, a + NG + 1, a + NG], k); k += 6; } }
    gl.bindVertexArray(vaoG); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, id, gl.STATIC_DRAW); gl.bindVertexArray(null);
    let sc = null, ta = null, tb = null, vieux = null, somme = null, nS = 0, nJ = 0, h1 = null, h1b = null, h2 = null, h2b = null, P = null, forme = true, motP = [0, 2, 1, 1], motL = 1;
    const E = { air: 0, masse: 620, m: 0, forme: 'vase', touches: new Float32Array(N + 1), tire: .35, T: [1130, 30, 0], teinte: [.10, .035, .06], serre: 0, y: 1.0, canne: 0, collee: true, tour: 0, onde: 1, cotes: [0, 0], plie: [0, 0], nuit: 1, fond: 0, lampe: 0, soleil: [-.62, -.60, -.42], four: 1, ampoule: 0, expo: 1, voile: 0, ior: 1.52, cam: { d: 9.2, az: 0, el: .09, but: [0, 1.75, 0], fov: 25, cx: 0, cy: 0 }, temps: 0 };
    const nm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

    function moule() { P = profil(E); champ(P.O, 0); champ(P.I, 1); for (const [t, a] of [[tD, DI], [tN, NO]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GR, GY, 0, gl.RGBA, gl.FLOAT, a); } forme = false; return P; }
    function commun() { return { uD: tD, uN: tN, uB: [P.rx, P.H, Math.hypot(P.H / 2, P.rx) + .12, E.onde], uT: E.T, uTeinte: E.teinte.map(x => x * (1 - .88 * dou((E.T[0] - 420) / 380))), uY: E.y, uCanne: E.lampe ? E.y + P.h - .12 : E.collee ? E.y + P.H - .10 : E.canne, uCol: P.rt, uTour: E.tour, uCuit: dou((E.T[0] - 500) / 400), uPlie: E.plie, uCotes: E.cotes }; }
    function lumiere() { const l = nm(E.soleil), u = nm(cr([0, 1, 0], l)), w = cr(l, u); return { uL: l, uLu: u, uLv: w, uC: [0, E.y + P.h * (E.lampe ? .54 : .5), 0], uCarte: E.lampe ? [0, -1.1 - D / 2, 5.6, 3.7 + D / 2] : [0, (CV[1] - D * 1 + CV[0] - .6) / 2 + .35, CX, (CV[1] - CV[0]) / 2 + .55] }; }
    let cle = '';
    function photons(C, L) {
      if (E.lampe ? !E.ampoule : E.nuit > .985) return;
      const k = JSON.stringify([L.uL, E.y, E.teinte, E.lampe, P.H, P.rx, P.cl, E.plie, E.cotes, E.m, forme]) + P.n; if (k === cle) return; cle = k;
      gl.bindFramebuffer(gl.FRAMEBUFFER, lum.b); gl.viewport(0, 0, M, M); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(vaoG);
      const px = (2 * L.uCarte[2] / M) * (2 * L.uCarte[3] / M);
      for (const [i, m] of [[E.ior - .008, [1, 0, 0]], [E.ior, [0, 1, 0]], [E.ior + .011, [0, 0, 1]]]) { met(pPh, { ...C, ...L, uB: [C.uB[0], C.uB[1], C.uB[2], E.lampe ? E.onde : 1.0 + E.onde * 1.6], uGr: [NG, C.uB[2]], uIor: i, uAmpoule: E.lampe, uPix: (demi ? 1 : .12) / px, uMasque: m }); gl.drawElements(gl.TRIANGLES, id.length, gl.UNSIGNED_INT, 0); }
      gl.disable(gl.BLEND); gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, lum2.b); met(pFl, { uI: lum.t, uD: [.35 / M, 0], uS: 0 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, lum.b); met(pFl, { uI: lum2.t, uD: [0, .35 / M], uS: 0 }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function taille(w, h, lw = w, lh = h) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); lw = Math.max(2, Math.round(lw)); lh = Math.max(2, Math.round(lh));
      if (toile.width !== lw || toile.height !== lh || !somme) { if (somme) somme.jette(); toile.width = lw; toile.height = lh; somme = cible(lw, lh, true); nS = 0; }
      if (sc && sc.w === w && sc.h === h) return; for (const c of [sc, tb, vieux, h1, h1b, h2, h2b]) if (c) c.jette(); vieux = ta; sc = cible(w, h, true); ta = cible(w, h, true); tb = cible(w, h, true); nS = 0; const a = [Math.ceil(w / 4), Math.ceil(h / 4)], b = [Math.ceil(w / 14), Math.ceil(h / 14)]; h1 = cible(...a, true); h1b = cible(...a, true); h2 = cible(...b, true); h2b = cible(...b, true); }
    const suite = (i, b) => { let f = 1, x = 0; while (i > 0) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };
    // mode : 'bouge' = lissé dans le temps, 'fixe' = les images s'additionnent, rien = une image seule
    function dessine(mode, vif = 0, mot = 0) {
      if (gl.isContextLost()) return; if (forme || !P) moule();
      const C = commun(), L = lumiere(), K = E.cam, j = 1 - E.nuit; photons(C, L);
      const ce = Math.cos(K.el), z = [Math.sin(K.az) * ce, Math.sin(K.el), Math.cos(K.az) * ce], cam = K.but.map((b, i) => b + z[i] * K.d), x = nm(cr([0, 1, 0], z)), y = cr(z, x);
      const ppu = 2 * Math.tan(K.fov * Math.PI / 360) * (K.d + 1) / sc.h;   // taille d'un pixel sur le mur
      if (mode !== 'fixe') nS = 0; nJ++; const n = mode === 'fixe' ? nS : nJ % 16, jit = mode ? [suite(n + 1, 2) - .5, suite(n + 1, 3) - .5] : [0, 0];
      gl.disable(gl.BLEND); gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, sc.b); gl.viewport(0, 0, sc.w, sc.h);
      met(pSc, { ...C, ...L, uMur: tMur, uMot: tMot, uLum: lum.t, uCam: cam, uX: x, uYy: y, uZ: z, uEcran: [sc.w, sc.h], uCadre: [K.cx, K.cy], uDemi: Math.tan(K.fov * Math.PI / 360), uLampe: E.lampe, uRc: E.lampe ? .00026 : .0082, uSol: E.lampe ? [13 * E.ampoule, 9.2 * E.ampoule, 5.4 * E.ampoule] : [2.75 * j, 2.36 * j, 1.86 * j], uAmb: [mix(.33, .020, E.nuit) + .060 * E.ampoule, mix(.37, .019, E.nuit) + .044 * E.ampoule, mix(.44, .024, E.nuit) + .028 * E.ampoule], uFour: E.four * E.nuit, uNuit: E.nuit, uTemps: E.temps, uAmpoule: E.ampoule, uIor: E.ior, uPuis: demi ? 1 : 1 / .12, uMotP: motP, uJit: jit, uAlea: mode ? nJ % 64 * .618 : 0, uPoli: 1, uLod: Math.max(0, Math.log2(1024 * .14 * ppu)), uLodM: Math.max(0, Math.log2(motL / motP[2] * ppu)) });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const f = (s, d, u, k) => { gl.bindFramebuffer(gl.FRAMEBUFFER, d.b); gl.viewport(0, 0, d.w, d.h); met(pFl, { uI: s.t, uD: u, uS: k }); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      gl.bindFramebuffer(gl.FRAMEBUFFER, tb.b); gl.viewport(0, 0, sc.w, sc.h); met(pTe, { uI: sc.t, uP: (vieux || ta).t, uPx: [1 / sc.w, 1 / sc.h], uA: mode && (vieux || nJ > 2) ? [borne(.12 + vif, .12, .6), borne(.12 + vif + mot, .12, .6)] : [1, 1] }); gl.drawArrays(gl.TRIANGLES, 0, 3); [ta, tb] = [tb, ta]; if (vieux) { vieux.jette(); vieux = null; }
      let mel = 0; if (mode === 'fixe' && !demi) nS++; else if (mode === 'fixe') { const k = toile.width / sc.w; gl.bindFramebuffer(gl.FRAMEBUFFER, somme.b); gl.viewport(0, 0, somme.w, somme.h); if (!nS) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); met(pSo, { uI: sc.t, uR: [sc.w, sc.h], uJit: jit, uK: 2.3 * k * k }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); nS++; mel = borne((nS - 8) / 14); }
      f(ta, h1, [1.4 / h1.w, 0], .85); f(h1, h1b, [0, 1.4 / h1.h], 0); f(h1b, h2, [1.5 / h2.w, 0], 0); f(h2, h2b, [0, 1.5 / h2.h], 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, toile.width, toile.height); met(pFi, { uI: ta.t, uS: somme.t, uH: h1b.t, uH2: h2b.t, uTemps: E.temps, uExpo: E.expo, uVoile: E.voile, uMel: mel, uNet: mode ? .55 : 0, uR: [sc.w, sc.h] }); gl.drawArrays(gl.TRIANGLES, 0, 3); return nS;
    }
    return { E, gl, taille, dessine, moule, change() { forme = true; }, get piece() { return forme || !P ? moule() : P; },
      mur(img) { gl.bindTexture(gl.TEXTURE_2D, tMur); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); },
      mot(cv, x, y, l, h) { motP = [x, y, l, h]; motL = cv.width; gl.bindTexture(gl.TEXTURE_2D, tMot); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); }, placeMot(x, y) { motP[0] = x; motP[1] = y; } };
  }
  return { creer, FORMES, U, N, profil, borne, mix, dou };
})();
if (typeof module !== 'undefined') module.exports = Verre;
