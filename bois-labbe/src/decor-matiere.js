// Matières du décor : tableau de textures (une seule matière pour tout le solide), papier des lanternes, tissu, flammes, braises.
import * as THREE from 'three';

export async function chargerCouches(ctx, noms) {
  const n = noms.length, S = ctx.q.nom === 'bas' ? 256 : 512;
  const lire = async (p) => createImageBitmap(await (await fetch('assets/tex/' + p)).blob(), { premultiplyAlpha: 'none' });
  const [a, b] = await Promise.all([lire('decor-couleurs.webp'), lire('decor-reliefs.webp')]), c = document.createElement('canvas'); c.width = S * 3; c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }), C = new Uint8Array(S * S * 4 * n), R = new Uint8Array(S * S * 4 * n);
  for (let k = 0; k < n; k++) {
    g.drawImage(a, 0, k * 512, 512, 512, 0, 0, S, S); C.set(g.getImageData(0, 0, S, S).data, k * S * S * 4);
    g.drawImage(b, 0, k * 512, 1536, 512, 0, 0, S * 3, S); const d = g.getImageData(0, 0, S * 3, S).data;
    for (let y = 0, o = k * S * S * 4; y < S; y++) for (let x = 0; x < S; x++, o += 4) { const i = (y * S * 3 + x) * 4; R[o] = d[i]; R[o + 1] = d[i + S * 4]; R[o + 2] = d[i + S * 8]; R[o + 3] = 255; }
  }
  a.close?.(); b.close?.(); c.width = c.height = 1;
  const fait = (t, srgb) => { const x = new THREE.DataArrayTexture(t, S, S, n); x.format = THREE.RGBAFormat; x.type = THREE.UnsignedByteType; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = ctx.q.nom === 'bas' ? 2 : 4; x.onUpdate = () => { x.image.data = null; }; x.needsUpdate = true; return x; };
  return { couleurs: fait(C, true), reliefs: fait(R, false) };
}

const RELIEF = /* glsl */`
vec3 decRelief(vec3 N, vec3 vue, vec2 uv, vec2 r) { // repère tangent par dérivées
  vec3 q0 = dFdx(vue), q1 = dFdy(vue); vec2 a = dFdx(uv), b = dFdy(uv); vec3 p1 = cross(q1, N), p0 = cross(N, q0), T = p1 * a.x + p0 * b.x, B = p1 * a.y + p0 * b.y;
  float d = max(dot(T, T), dot(B, B)), s = d == 0. ? 0. : inversesqrt(d); return normalize((T * r.x + B * r.y) * s + N * sqrt(max(1. - dot(r, r), .04)));
}`;

export function matiereSolide(ctx, T, noms) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), sc = noms.indexOf('renard'), gr = noms.indexOf('granite'), fer = noms.indexOf('fer');
  m.onBeforeCompile = (s) => {
    s.uniforms.uDecC = { value: T.couleurs }; s.uniforms.uDecR = { value: T.reliefs }; s.uniforms.uTemps = ctx.uniforms.uTemps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aUv; attribute vec4 aCoul; attribute vec2 aMat; varying vec2 vDecUv; varying vec4 vDecC; varying vec3 vDecP; varying vec3 vDecN; varying float vDecMo; flat varying float vDecK;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vDecUv = aUv; vDecC = vec4(aCoul.rgb * 1.25, aCoul.a); vDecMo = aMat.y; vDecK = floor(aMat.x * 255. + .5); vDecP = (modelMatrix * vec4(position, 1.)).xyz; vDecN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uDecC, uDecR; uniform float uTemps; varying vec2 vDecUv; varying vec4 vDecC; varying vec3 vDecP; varying vec3 vDecN; varying float vDecMo; flat varying float vDecK; vec4 decR; float decMousse;' + RELIEF)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 decT = texture(uDecC, vec3(vDecUv, vDecK)).rgb; decR = texture(uDecR, vec3(vDecUv, vDecK));
        vec4 decG = texture(uDecC, vec3(vDecP.xz * .11 + vDecP.y * vec2(.07, .13), ${gr}.)); float decL = dot(decG.rgb, vec3(.33)) * 5.5;   // grandes variations
        if (vDecK >= ${sc}.) { vec2 u = vDecUv * 4.3; decT *= .55 + dot(texture(uDecC, vec3(u, ${gr}.)).rgb, vec3(1.)) * 1.05; vec4 r = texture(uDecR, vec3(u, ${gr}.)); decR.xy = clamp(decR.xy + (r.xy - .5) * .55, .02, .98); }
        diffuseColor.rgb *= decT * vDecC.rgb * mix(.78, 1.16, clamp(decL, 0., 1.));
        decMousse = vDecMo * smoothstep(.25, .8, vDecN.y * .62 + (decL - .5) * .5 + (.5 - decR.b) * .5 + .12); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.028, .036, .010) * (.6 + decL), decMousse * .85);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(decR.b, .92, decMousse * .7);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = decRelief(normal, -vViewPosition, vDecUv, (decR.xy * 2. - 1.) * (1. - decMousse * .4));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (vDecC.a > .004) { float ph = dot(floor(vDecP * .8), vec3(1.7, 3.1, 2.3)), w = uTemps * 6. + ph, f = .86 + .1 * sin(w) * sin(w * 1.73 + 1.) + .05 * sin(w * 3.7);
          if (vDecK == ${fer}.) { float b = texture(uDecC, vec3(vDecP.xz * 3. + vec2(0., uTemps * .02), ${gr}.)).g; f *= .35 + 1.3 * smoothstep(.05, .32, b) * (.75 + .25 * sin(uTemps * 1.7 + ph + b * 20.)); }
          totalEmissiveRadiance += vDecC.rgb * vDecC.rgb * vDecC.a * f * ${ctx.q.nom === 'bas' ? '2.6' : '3.2'} * (.6 + .5 * decT.r); }`);
  };
  m.customProgramCacheKey = () => 'decor-solide'; m.name = 'decor-solide'; return m;
}

// Balancement : pivot en y = 0 (attache), petit angle selon le vent
const BALANCE = /* glsl */`
vec3 decBalance(vec3 p, float ph, float k) { float t = uTemps; vec2 v = uVent * (.05 + .045 * sin(t * .9 + ph) + .03 * sin(t * 2.3 + ph * 1.7)) * k; v += .03 * k * vec2(sin(t * 1.35 + ph * 2.1), cos(t * 1.13 + ph)); return vec3(p.x + p.y * -v.x, p.y * (1. - .5 * dot(v, v)), p.z + p.y * -v.y); }`;

export function matierePapier(ctx, embleme) {   // lanternes suspendues : aL = (1 papier / 0 laque, u autour, v haut)
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTemps: ctx.uniforms.uTemps, uVent: ctx.uniforms.uVent, uEmb: { value: embleme } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL; attribute vec4 aI; uniform float uTemps; uniform vec2 uVent; varying vec3 vL; varying vec4 vI; varying float vSol;' + BALANCE)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = aL; vI = aI; transformed = decBalance(transformed, aI.x, 1.); vSol = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTemps; uniform sampler2D uEmb; varying vec3 vL; varying vec4 vI; varying float vSol; float decPap;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        decPap = smoothstep(.45, .55, vL.x); float co = abs(fract(vL.z * 13.) - .5) * 2., nerv = smoothstep(.0, .3, co);       // cerclages de bambou
        vec2 e = vec2((fract(vL.y * 2.) - .5) * 1.75, (vL.z - .5) * 1.18) + .5; vec4 em = texture2D(uEmb, vec2(e.x, e.y)); float emb = (e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1. ? em.a : 0.) * vI.z;
        float tache = .9 + .1 * sin(vL.y * 23. + vI.x) * sin(vL.z * 17. + vI.x * 2.); vec3 pap = mix(vec3(.72, .60, .42), vec3(.42, .035, .03), vI.y) * (.55 + .45 * nerv) * tache; pap = mix(pap, vec3(.05, .012, .012), emb * .92);
        diffuseColor.rgb = mix(vec3(.012, .012, .016), pap, decPap);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.3, .7, decPap);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float w = uTemps * 5.5 + vI.x * 3., f = .88 + .09 * sin(w) * sin(w * 1.71 + 1.) + .05 * sin(w * 3.9), nv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.);
          float coeur = exp(-pow((vL.z - .4) * 2.3, 2.)) * (.42 + .58 * pow(nv, 1.4)); vec3 c = mix(vec3(1., .40, .085), vec3(1., .085, .022), vI.y);
          totalEmissiveRadiance += decPap * (c * coeur + vec3(1., .72, .3) * pow(coeur, 5.) * .5 * (1. - vI.y)) * (.45 + .55 * nerv) * (1. - emb * .93) * tache * f * vI.w; }`);
  };
  m.customProgramCacheKey = () => 'decor-papier'; m.name = 'decor-papier'; return m;
}

export function matiereTissu(ctx, carte) {   // bannières : aT = (phase, variante, rigidité bas, mur) ; le haut est fixé
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .88, side: THREE.DoubleSide, alphaTest: .5, map: carte }); m.userData.feuille = true;
  const VENT = /* glsl */`
  vec3 decDrap(vec3 p, vec4 a, vec2 dim) { float h = clamp(-p.y / dim.y, 0., 1.), t = uTemps * 1.15 + a.x, x = p.x / dim.x, k = h * h * .6 + h * .4;
    float o = sin(h * 5.2 - t * 2.6 + x * 1.7) * .5 + sin(h * 9.7 - t * 4.1 + x * 3.1 + a.x) * .22 + sin(t * .7 + a.x * 2.) * .45 + .25 * sin(x * 8. + h * 3. - t * 1.9) * .4;
    float amp = dim.y * .085 * a.z; float dz = k * amp * (o + .75); dz = mix(dz, abs(dz) * .8 + .02, a.w); p.z += dz; p.x += k * amp * .45 * sin(t * 1.1 + h * 3. + a.x); p.y += h * h * amp * .35; p.z += (1. - h) * .035 * sin(x * 21. + a.x) * smoothstep(0., .1, h); return p; }`;
  const avant = (s) => {
    Object.assign(s.uniforms, { uTemps: ctx.uniforms.uTemps });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT; attribute vec2 aDim; uniform float uTemps; varying vec2 vDrapS;' + VENT)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = vec2((uv.x + aT.y) * .25, uv.y);')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vec3 dp = vec3(position.x * aDim.x, position.y * aDim.y, 0.); vec3 d0 = decDrap(dp, aT, aDim), d1 = decDrap(dp + vec3(.04, 0., 0.), aT, aDim), d2 = decDrap(dp - vec3(0., .05, 0.), aT, aDim); objectNormal = normalize(cross(d1 - d0, d0 - d2)); vDrapS = vec2(d0.z, position.y);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = d0;');
  };
  m.onBeforeCompile = avant; m.customProgramCacheKey = () => 'decor-tissu'; m.name = 'decor-tissu';
  const p = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide, alphaTest: .5, map: carte });
  p.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTemps: ctx.uniforms.uTemps }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT; attribute vec2 aDim; uniform float uTemps;' + VENT).replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = vec2((uv.x + aT.y) * .25, uv.y);').replace('#include <begin_vertex>', 'vec3 transformed = decDrap(vec3(position.x * aDim.x, position.y * aDim.y, 0.), aT, aDim);'); };
  p.customProgramCacheKey = () => 'decor-tissu-ombre'; return { m, ombre: p };
}

export function matiereFlammes(ctx) {   // aF = (x, y, z, taille), aG = (graine, largeur, intensité, décalage de profondeur)
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, userData: { sansAmbiance: true }, uniforms: { uTemps: ctx.uniforms.uTemps, uVent: ctx.uniforms.uVent },
    vertexShader: /* glsl */`
    attribute vec4 aF, aG; uniform float uTemps; uniform vec2 uVent; varying vec2 vU; varying vec3 vG; varying float vD;
    void main() { vU = vec2(position.x, position.y); vG = aG.xyz; vec3 c = aF.xyz, v = cameraPosition - c; v.y = 0.; v = normalize(v + vec3(1e-4)); vec3 d = vec3(v.z, 0., -v.x); float h = position.y;
      vec3 p = c + d * position.x * aF.w * aG.y + vec3(0., h * aF.w, 0.) + v * aG.w; p.xz += uVent * h * h * aF.w * (.13 + .1 * sin(uTemps * 1.7 + aG.x)); p += d * h * h * aF.w * .12 * sin(uTemps * 3.1 + aG.x * 7.);
      vec4 m = viewMatrix * vec4(p, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */`
    uniform float uTemps; varying vec2 vU; varying vec3 vG; varying float vD;
    float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float br(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      float y = vU.y, x = vU.x * 2., t = uTemps * 1.5 + vG.x * 13.; vec2 q = vec2(x * 1.5 + vG.x * 9., y * 1.9 - t * 1.25);
      float n = br(q * 1.7) * .55 + br(q * 3.7 + vec2(0., -t * .9)) * .3 + br(q * 8.1 + vec2(3., -t * 1.6)) * .15; x += (n - .5) * 1.15 * y; x += (br(vec2(t * .8, y * 2.)) - .5) * .5 * y;
      float prof = mix(.62, .0, pow(y, .85)) * smoothstep(-.02, .16, y) + .06 * (1. - y); float f = 1. - abs(x) / max(prof, .001); f = clamp(f, 0., 1.); f *= smoothstep(1., .55, y + (n - .42) * 1.15);
      float c = f * (.45 + n * 1.1); if (c < .015) discard; float w = 1. - y;
      vec3 col = mix(vec3(.55, .035, .004), vec3(1., .25, .028), smoothstep(.05, .5, c)); col = mix(col, vec3(1., .62, .17), smoothstep(.42, .95, c * (.62 + w * .6))); col = mix(col, vec3(1., .9, .62), smoothstep(.95, 1.45, c * (.5 + w)));
      float bas = smoothstep(0., .12, y); col *= mix(vec3(.5, .55, 1.1), vec3(1.), bas * .7 + .3); float a = smoothstep(.0, .42, c) * bas; gl_FragColor = vec4(col * a * 3.1 * vG.z, a * .35);
    }` });
}

export function matiereBraises(ctx) {   // aF = (x, y, z, hauteur), aG = (graine, vie, rayon, taille)
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, userData: { sansAmbiance: true }, uniforms: { uTemps: ctx.uniforms.uTemps, uVent: ctx.uniforms.uVent },
    vertexShader: /* glsl */`
    attribute vec4 aF, aG; uniform float uTemps; uniform vec2 uVent; varying vec2 vU; varying vec2 vA;
    void main() { float k = fract(uTemps / aG.y + aG.x), s = aG.x * 97. + floor(uTemps / aG.y + aG.x) * 5.3, a = s * 2.4; float m = k * aF.w;
      vec3 p = aF.xyz + vec3(cos(a), 0., sin(a)) * aG.z * (.5 + k) + vec3(0., m, 0.); p.xz += uVent * k * k * aF.w * .5 + vec2(sin(k * 9. + s), cos(k * 7. + s * 1.3)) * .16 * (.3 + k) * aF.w * .4;
      vec4 v = viewMatrix * vec4(p, 1.); float t = max(aG.w * (1. - k * .7), -v.z * .0011); v.xy += position.xy * vec2(t, t * (1.4 + sin(s))); vU = position.xy * 2.; vA = vec2(smoothstep(0., .06, k) * smoothstep(1., .55, k) * (.55 + .45 * sin(uTemps * 11. + s * 3.)), k); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec2 vU; varying vec2 vA; void main() { float r = 1. - dot(vU, vU); if (r <= 0.) discard; gl_FragColor = vec4(mix(vec3(1., .5, .13), vec3(1., .12, .02), vA.y) * r * vA.x * 5., 1.); }' });
}
