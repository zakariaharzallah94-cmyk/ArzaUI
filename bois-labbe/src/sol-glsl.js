// Matière du sol : 8 couches détaillées mélangées selon les cartes de poids, humidité, flaques, feuilles mortes, vieilles dalles.
export const SOMMET = `
attribute vec4 aSol; varying vec3 vSolP, vSolM, vSolN;`;
export const BRUIT = `
varying vec3 vSolP, vSolM, vSolN;
float solAlea(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float solBruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(solAlea(i), solAlea(i + vec2(1, 0)), f.x), mix(solAlea(i + vec2(0, 1)), solAlea(i + 1.), f.x), f.y); }
float solFbm(vec2 p) { return solBruit(p) * .55 + solBruit(p * 2.13 + 7.7) * .29 + solBruit(p * 4.4 + 3.1) * .16; }`;
export const COMMUN = `
precision highp sampler2DArray;
uniform sampler2DArray uSolC, uSolN; uniform sampler2D uSolP1, uSolP2, uSolT, uSolH; uniform float uSolTemps; uniform vec3 uSolLune;` + BRUIT + `
// même déformation que tools/sol_cartes.py (cœur plus fin)
vec2 solUv(vec2 p) {
  float u = p.x < -540. ? (p.x + 700.) / 160. * .08 : p.x < 360. ? .08 + (p.x + 540.) / 900. * .8 : .88 + (p.x - 360.) / 340. * .12;
  float v = p.y < -440. ? (p.y + 700.) / 260. * .13 : p.y < 340. ? .13 + (p.y + 440.) / 780. * .7 : .83 + (p.y - 340.) / 360. * .17;
  return vec2(u, v);
}
const mat2 SOL_AXE = mat2(.6587, -.7524, .7524, .6587); // les rues du quartier sont tournées de 48,8 degrés
void solCouche(int i, vec2 p, out vec4 c, out vec3 n) {
  float e = i == 0 ? .345 : i == 1 ? .5 : i == 2 ? .55 : i == 3 ? .36 : i == 4 ? .47 : i == 5 ? .62 : i == 6 ? .40 : .48;
  vec2 u = SOL_AXE * p * e, dx = dFdx(u), dy = dFdy(u); float z = float(i);
#ifdef SOL_SIMPLE
  c = textureGrad(uSolC, vec3(u, z), dx, dy); n = textureGrad(uSolN, vec3(u, z), dx, dy).xyz;
#else
  if (i == 6 || i == 7) { c = textureGrad(uSolC, vec3(u, z), dx, dy); n = textureGrad(uSolN, vec3(u, z), dx, dy).xyz; }
  else { // deux tirages décalés, mélangés par un bruit lent : pas de répétition visible
    float l = solBruit(p * (i == 1 ? .11 : .31) + z * 17.) * 7., a = floor(l), f = l - a; vec2 oa = sin(vec2(3., 7.) * (a + z)), ob = sin(vec2(3., 7.) * (a + 1. + z));
    if (i == 1) { oa = floor(oa * vec2(5., 3.5)) / vec2(10., 7.); ob = floor(ob * vec2(5., 3.5)) / vec2(10., 7.); }
    vec4 ca = textureGrad(uSolC, vec3(u + oa, z), dx, dy), cb = textureGrad(uSolC, vec3(u + ob, z), dx, dy);
    f = smoothstep(.2, .8, f - .25 * (ca.a - cb.a)); c = mix(ca, cb, f); n = mix(textureGrad(uSolN, vec3(u + oa, z), dx, dy).xyz, textureGrad(uSolN, vec3(u + ob, z), dx, dy).xyz, f);
  }
#endif
  n.xy = n.xy * 2. - 1.; n.xy = vec2(n.x, -n.y) * SOL_AXE; // normale en repère monde (x, z)
}
// feuilles mortes : une feuille au plus par case, forme étoilée ; rend couleur + opacité
vec4 solFeuilles(vec2 p, float dens, float pas, float g, out vec2 pente) {
  vec2 q = p / pas, i = floor(q), f = fract(q) - .5; float w = max(length(fwidth(q)) * .6, .01), a = solAlea(i + g), b = solAlea(i * 1.7 + g + 9.1), t = solAlea(i * 2.3 + g + 4.7); pente = vec2(0.);
  if (a > dens) return vec4(0.);
  f -= (vec2(b, t) - .5) * .4; float ang = b * 43., cs = cos(ang), sn = sin(ang); f = mat2(cs, sn, -sn, cs) * f; f.x *= 1. + t * .5;
  float r = length(f), th = atan(f.y, f.x), lobes = t < .62 ? .5 + .5 * pow(abs(cos(th * 2.5)), .8) : .8 - .25 * abs(sin(th)), R = (.19 + .11 * solAlea(i + 31.)) * lobes, o = smoothstep(R + w, R - w, r);
  if (o <= 0.) return vec4(0.);
  vec3 c = t < .34 ? vec3(.36, .035, .022) : t < .60 ? vec3(.46, .15, .025) : t < .82 ? vec3(.50, .30, .05) : vec3(.16, .075, .035);
  c *= .55 + .6 * b; pente = f * 2.2; return vec4(c * (1. + smoothstep(.02, .0, abs(f.y)) * .35), o);
}`;
export const MATIERE = `
vec3 solC, solNor = normalize(vSolN); float solR, solEau = 0.;
{
  vec2 p = vSolP.xz, uvM = (p + 700.) / 1400.; vec3 P1 = texture2D(uSolP1, solUv(p)).rgb, P2 = texture2D(uSolP2, solUv(p)).rgb, teinte = texture2D(uSolT, uvM).rgb * 2., hum = texture2D(uSolH, uvM).rgb;
  float loin = length(vSolP - cameraPosition), pres = smoothstep(70., 25., loin), g1 = solFbm(p * .42), g2 = solBruit(p * 1.9), g3 = solBruit(p * .07);
  vec4 c, c2; vec3 n, n2; float mt = vSolM.x, dur = 1., mousse = 0.; bool sol = mt < .5;
  float raide = smoothstep(.74, .6, vSolN.y); const vec3 RB = vec3(1.30, .50, .44), RP = vec3(.86, .35, .33);
  if (sol) {
    float ro = P1.r, pa = P1.g, be = P1.b, he = P2.r, te = P2.g, nat = (g2 - .5) * .34 + (g1 - .5) * .3;
    he += nat * smoothstep(0., .3, he) * smoothstep(1., .7, he); te += nat * smoothstep(0., .3, te) * smoothstep(1., .7, te);
    float bi = max(0., 1. - pa - be - he - te), w1 = bi, w2 = -1.; int i1 = 0, i2 = 0;
    if (pa > w1) { i2 = i1; w2 = w1; i1 = 1; w1 = pa; } else if (pa > w2) { i2 = 1; w2 = pa; }
    if (be > w1) { i2 = i1; w2 = w1; i1 = 2; w1 = be; } else if (be > w2) { i2 = 2; w2 = be; }
    if (he > w1) { i2 = i1; w2 = w1; i1 = 4; w1 = he; } else if (he > w2) { i2 = 4; w2 = he; }
    if (te > w1) { i2 = i1; w2 = w1; i1 = 5; w1 = te; } else if (te > w2) { i2 = 5; w2 = te; }
    solCouche(i1, p, c, n); ro = smoothstep(.42, .58, ro); dur = i1 >= 4 ? 0. : 1.;
    c.rgb *= i1 == 0 ? mix(vec3(1.), RB, ro) : i1 == 1 ? mix(vec3(1.), RP, ro) : vec3(1.);
    if (w1 - w2 < .34) { solCouche(i2, p, c2, n2); c2.rgb *= i2 == 0 ? mix(vec3(1.), RB, ro) : i2 == 1 ? mix(vec3(1.), RP, ro) : vec3(1.);
      float doux = (i1 >= 4 || i2 >= 4) ? .16 : .05, k = max(.5, smoothstep(-doux, doux, w1 - w2 + (c.a - c2.a) * doux)); c = mix(c2, c, k); n = mix(n2, n, k); dur = mix(i2 >= 4 ? 0. : 1., dur, k); }
    c.rgb *= mix(vec3(1.), teinte, .8);
    // enrobé : raccords de tranchées, plaques, usure
    float enr = i1 == 0 ? 1. : 0.; vec2 q = SOL_AXE * p, cs = floor(q / vec2(7.3, 11.)); float al = solAlea(cs + 3.), rx = q.x - (cs.x + .2 + .5 * solAlea(cs)) * 7.3, rz = q.y - (cs.y + .5) * 11.; vec2 dm = vec2(.35 + 1.3 * solAlea(cs + 8.), 1. + 3.6 * al);
    float dr = max(abs(rx) - dm.x, abs(rz) - dm.y), rap = step(.62, al) * enr; c.rgb *= 1. - rap * .24 * smoothstep(.03, -.03, dr); c.rgb *= 1. - rap * .45 * smoothstep(.035, .01, abs(dr)) * pres;
    c.rgb *= (.80 + .42 * g3 + (g1 - .5) * .5) * mix(1.22, 1.75, enr) * mix(1., .62 + .76 * c.a, enr);
    float da = P2.b * dur; // vieilles dalles sombres qui percent
    if (da > .04) { float dv = da + (g1 - .5) * .85 + (g2 - .5) * .22, m = smoothstep(.50, .53, dv); c.rgb *= 1. - .6 * smoothstep(.38, .5, dv) * (1. - m);
      if (m > 0.) { solCouche(6, p, c2, n2); mousse = m * smoothstep(.42, .12, c2.a) * smoothstep(.35, .6, solBruit(p * .8 + 4.)); c2.rgb *= 1.5 * smoothstep(.0, .5, c2.a); c = mix(c, c2, m); n = mix(n, n2 * vec3(1.35, 1.35, 1.), m); } }
    if (raide > 0.) { vec2 t = normalize(vec2(-vSolN.z, vSolN.x) + 1e-5), um = vec2(dot(p, t), -vSolP.y) * .48; c2 = texture(uSolC, vec3(um, 7.)); n2 = texture(uSolN, vec3(um, 7.)).xyz; n2.xy = t * (n2.x * 2. - 1.); c = mix(c, c2, raide); n = mix(n, n2, raide); mousse = max(mousse, raide * smoothstep(.4, .7, g1)); dur *= 1. - raide; }
  } else { // bordures (2), caniveaux (3), parois (4)
    vec2 u = vSolM.yz * .01; float lg = mt > 3.5 ? 50. : mt > 2.5 ? .5 : 1., jt = lg * .5 - abs(fract(u.x / lg) - .5) * lg, al = solAlea(vec2(floor(u.x / lg), 1.)), z = mt > 3.5 ? 7. : 3.; vec2 w = mt > 3.5 ? u * .48 : vec2(u.x * .36, u.y * .9 + al);
    c = texture(uSolC, vec3(w, z)); n = texture(uSolN, vec3(w, z)).xyz; n.xy = n.xy * 2. - 1.; c.rgb *= (.72 + .5 * al) * (1. - .7 * (1. - smoothstep(.004, .012 + loin * .0012, jt)) * step(mt, 3.5) * pres);
    c.rgb *= mix(vec3(1.), vec3(.62, .60, .55), smoothstep(.45, .75, g1) * .8); mousse = smoothstep(.58, .8, g2 * .5 + g1 * .5 + (mt > 2.5 ? .1 : 0.)) * .75; if (mt < 3.5) c.rgb *= 1.15; else dur = 0.;
  }
  c.rgb = mix(c.rgb, vec3(.035, .062, .018) * (.6 + g2), mousse * .85); solR = mix(n.z, .95, mousse);
  // eau : creux du relief, caniveaux, flaques
  float e = hum.b * (mt > 2.5 && mt < 3.5 ? 1.25 : 1.) + (g1 - .5) * .85, plat = smoothstep(.988, .996, vSolN.y) * (mt > 1.5 && mt < 2.5 ? 0. : 1.) * step(mt, 3.5), mou = smoothstep(.18, .52, e);
  solEau = smoothstep(.68, .75, e - (c.a - .5) * .16) * plat * dur; float film = smoothstep(.44, .62, e - (c.a - .5) * .7) * dur;
  vec2 pt = vec2(0.), pq; float fd = hum.g * (sol ? .80 : .55); vec4 fe = vec4(0.);
  if (fd > .015 && raide < .5) { fd *= .35 + 1.3 * solBruit(p * .5 + 11.); fe = solFeuilles(p, fd * .62, .27, 1., pt); vec4 f2 = solFeuilles(p + 13.7, fd * .5, .19, 5., pq); if (f2.a > fe.a) { fe = f2; pt = pq; } fe.a *= mix(.75, 1., pres); }
  c.rgb *= mix(vec3(1.), mix(vec3(.72), vec3(.66, .67, .72), dur), mou); solR = mix(solR, max(.30, solR * .62), mou * .8); solR = mix(solR, .30, film * .32); c.rgb *= mix(1., .58, dur);
  c.rgb = mix(c.rgb, c.rgb * .42 + vec3(.0015, .002, .003), solEau); solR = mix(solR, .045, solEau);
  c.rgb = mix(c.rgb, fe.rgb * mix(1., .7, solEau), fe.a); solR = mix(solR, .5, fe.a);
  solC = c.rgb * mix(hum.r, 1., .15);
  float fn = mix(1.7, .7, smoothstep(8., 60., loin)) * (1. - solEau) * (1. - fe.a) * (1. - film * .55); vec2 onde = vec2(solBruit(p * 5. + uSolTemps * .35), solBruit(p * 5. + 40. - uSolTemps * .3)) - .5;
  solNor = normalize(solNor + vec3(n.x, 0., n.y) * fn + vec3(pt.x, 0., pt.y) * fe.a * .5 + vec3(onde.x, 0., onde.y) * .012 * solEau); solNor = normalize(mix(solNor, vec3(0., 1., 0.), solEau * .9 * (1. - fe.a)));
}
diffuseColor.rgb = solC;`;
// flaques : reflet du ciel indigo et du halo de la lune rouge
export const CIEL = `
if (solEau > .01) { vec3 v = normalize(cameraPosition - vSolP), r = reflect(-v, solNor); float f = .03 + .97 * pow(1. - clamp(dot(v, solNor), 0., 1.), 5.), m = max(dot(r, normalize(uSolLune)), 0.);
  vec3 ciel = mix(vec3(.115, .055, .105), vec3(.022, .022, .075), smoothstep(0., .55, r.y)) + vec3(.62, .13, .05) * (pow(m, 7.) * .45 + pow(m, 60.) * .7); totalEmissiveRadiance += ciel * f * 1.5 * solEau; }`;
// peinture usée (0), plaque ronde (1), plaque carrée (2)
export const MARQUE = `
float marR = .6;
{
  vec2 p = vSolP.xz; float u1 = solFbm(p * 2.6), u2 = solBruit(p * 23.), u3 = solBruit(p * .33);
  if (vSolM.x < .5) { vec2 b = min(vSolM.yz, vec2(1.) - vSolM.yz); diffuseColor = vec4(vec3(.50, .48, .44) * (.75 + .4 * u1), smoothstep(.30, .52, u1 * .62 + u2 * .30 + (1. - u3) * .22) * .93); marR = .42; }
  else { vec2 q = vSolM.yz * 2. - 1.; float r = vSolM.x < 1.5 ? length(q) : max(abs(q.x), abs(q.y)), bord = smoothstep(.80, .83, r) * smoothstep(.92, .89, r); vec2 g = abs(fract(q * 5.) - .5); float rel = smoothstep(.16, .22, min(g.x, g.y));
    diffuseColor = vec4(mix(vec3(.050, .047, .046), vec3(.022), rel * .8) * (.8 + u1 * .6), smoothstep(1., .97, r)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008), bord); marR = .34 + rel * .3; }
}`;
