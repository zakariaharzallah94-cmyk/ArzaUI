// Au ras du sol : touffes d'herbe autour du joueur, feuilles mortes sous les arbres, feuilles qui tombent.
import * as THREE from 'three';
const has = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export function herbe(ctx) {
  const N = { bas: 36, moyen: 54, haut: 76 }[ctx.q.nom], P = .44, n = N * N, D = N * P * .5, pos = [], nor = [], ix = [], B = 12;
  for (let b = 0; b < B; b++) { const a = b * 2.4, r = .03 + .27 * has(b, 1), x = Math.cos(a) * r, z = Math.sin(a) * r, o = a + has(b, 2) * 2, w = .011 + .008 * has(b, 3), h = .6 + .6 * has(b, 4), c = .25 + .35 * has(b, 5), dx = Math.cos(o), dz = Math.sin(o), k = pos.length / 3;
    for (const [t, l] of [[0, 1], [1, 0]]) for (const s of l ? [-1, 1] : [0]) { pos.push(x + dx * c * t * t * h * .5 - dz * w * s * l, t * h, z + dz * c * t * t * h * .5 + dx * w * s * l); nor.push(dx * .15, .98, dz * .15); }
    ix.push(k, k + 1, k + 2); }
  const g = new THREE.InstancedBufferGeometry(), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); g.setAttribute('iA', a); g.instanceCount = n;
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), uOeil = { value: new THREE.Vector3() }; m.defines = { ARBRE_HERBE: 1 };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uOeil, uTemps: ctx.uniforms.uTemps, uVent: ctx.uniforms.uVent, uD: { value: D } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iA; uniform vec3 uOeil; uniform vec2 uVent; uniform float uTemps, uD; varying vec2 vH;')
      .replace('#include <begin_vertex>', `float an = fract(iA.w * 91.7) * 6.283, ta = iA.w * (1. - smoothstep(uD * .55, uD * .95, distance(iA.xz, uOeil.xz))); vec3 q = position; q.xz = mat2(cos(an), sin(an), -sin(an), cos(an)) * q.xz * 1.15; q.y *= ta;
float raf = sin(dot(iA.xz, uVent) * .5 - uTemps * 1.6) * .5 + .5; q.xz += uVent * position.y * position.y * ta * (.12 + .5 * raf + .08 * sin(uTemps * 7. + iA.x * 9.)); vec3 transformed = iA.xyz + q; vH = vec2(position.y, fract(iA.w * 37.3));`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nif (ta < .012) gl_Position = vec4(0., 0., -9., 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vH;').replace('#include <map_fragment>', 'diffuseColor.rgb = mix(vec3(.11, .115, .06), mix(vec3(.21, .28, .11), vec3(.40, .34, .16), vH.y * vH.y), clamp(vH.x, 0., 1.));')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'arbre-herbe'; const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; me.matrixAutoUpdate = false; me.name = 'arbres-herbe'; ctx.scene.add(me);
  let I = 1e9, J = 1e9; const vu = new Int32Array(n * 2).fill(1e9);
  return { maj(c) { uOeil.value.copy(c); const i0 = Math.floor(c.x / P), j0 = Math.floor(c.z / P); if (i0 === I && j0 === J) return; I = i0; J = j0; const M = ctx.monde, A = a.array;
    for (let i = i0 - (N >> 1); i < i0 + (N >> 1); i++) for (let j = j0 - (N >> 1); j < j0 + (N >> 1); j++) { const k = ((i % N + N) % N) * N + ((j % N + N) % N); if (vu[k * 2] === i && vu[k * 2 + 1] === j) continue; vu[k * 2] = i; vu[k * 2 + 1] = j;
      const x = (i + has(i, j)) * P, z = (j + has(j, i + 7)) * P, zo = M.zone(x, z), ok = (zo === 0 || zo === 5) && M.zone(x + .35, z) === zo && M.zone(x - .35, z) === zo && M.zone(x, z + .35) === zo, v = .5 + .5 * Math.sin(x * .31 + Math.sin(z * .23) * 2) * Math.sin(z * .27);
      A[k * 4] = x; A[k * 4 + 1] = ok ? M.hauteur(x, z) - .015 : -99; A[k * 4 + 2] = z; A[k * 4 + 3] = ok ? (.09 + .15 * v * v + .07 * has(i + 3, j)) * (zo === 5 ? 1.25 : 1) : 0; }
    a.needsUpdate = true; } };
}
export function litiere(ctx, tex) {
  const n = { bas: 90, moyen: 200, haut: 320 }[ctx.q.nom], g = new THREE.BufferGeometry(), p = new Float32Array(n * 12), c = new Float32Array(n * 12), u = new Float32Array(n * 8), no = new Float32Array(n * 12), ix = [];
  for (let i = 0; i < n; i++) { ix.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); u.set([.75, .5, 1, .5, .75, .75, 1, .75], i * 8); for (let k = 0; k < 4; k++) no[i * 12 + k * 3 + 1] = 1; }
  for (const [k, v, t] of [['position', p, 3], ['color', c, 3], ['uv', u, 2], ['normal', no, 3]]) g.setAttribute(k, new THREE.BufferAttribute(v, t)); g.setIndex(ix);
  const m = new THREE.MeshLambertMaterial({ map: tex.feuilles, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.defines = { ARBRE_LITIERE: 1 };
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 f4 = texture2D(map, vMapUv); if (f4.a < .3) discard; diffuseColor.rgb = mix(vec3(1.1, .7, .75), vec3(1., 1.35, .9), f4.g) * f4.r * 1.25;'); };
  m.customProgramCacheKey = () => 'arbre-litiere'; const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; me.name = 'arbres-litiere'; ctx.scene.add(me);
  return { maj(pres) { let i = 0; const M = ctx.monde; p.fill(-99); // pres : feuillus proches, triés par distance
    for (const t of pres) { const nb = Math.min(12, 3 + Math.round(t.r * t.r * .5)); for (let k = 0; k < nb && i < n; k++) { const a = has(t.i, k) * 6.283, r = Math.sqrt(has(k + 1, t.i)) * t.r * 1.25, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (M.zone(x, z) === 7) continue; const s = .75 + .5 * has(k, t.i + 5), ca = Math.cos(a * 5) * s, sa = Math.sin(a * 5) * s;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([e, f], q) => { const X = x + e * ca - f * sa, Z = z + e * sa + f * ca, o = (i * 4 + q) * 3; p[o] = X; p[o + 1] = M.hauteur(X, Z) + .03; p[o + 2] = Z; c[o] = t.c.r; c[o + 1] = t.c.g; c[o + 2] = t.c.b; }); i++; } if (i >= n) break; }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
}
export function chute(ctx, tex) {
  const n = { bas: 45, moyen: 90, haut: 140 }[ctx.q.nom], g = new THREE.InstancedBufferGeometry(), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('iA', a); g.setAttribute('iB', b); g.instanceCount = n;
  const m = new THREE.MeshLambertMaterial({ map: tex.feuilles, side: THREE.DoubleSide }); m.defines = { ARBRE_CHUTE: 1 };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTemps: ctx.uniforms.uTemps, uVent: ctx.uniforms.uVent });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iA, iB; uniform float uTemps; uniform vec2 uVent; varying vec3 vT;')
      .replace('#include <begin_vertex>', `float gr = iB.w, T = iA.w / (.55 + .5 * fract(gr * 7.7)), ph = fract(uTemps / (T + 4.) + gr), y = 1. - min(ph * (T + 4.) / T, 1.), po = step(.0001, y); float w = uTemps * (1.6 + 2. * fract(gr * 13.1)) + gr * 50.;
vec3 c = iA.xyz + vec3(0., y * iA.w + .04, 0.); float de = (1. - y) * iA.w; c.xz += uVent * de * .45 + vec2(sin(w), cos(w * .8)) * .55 * po * min(de, 1.); w *= po;
mat3 R = mat3(cos(w), sin(w), 0., -sin(w), cos(w), 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cos(w * 1.3), sin(w * 1.3), 0., -sin(w * 1.3), cos(w * 1.3)); if (po < .5) R = mat3(1., 0., 0., 0., .1, 1., 0., -1., .1); vec3 transformed = c + R * position * .085; vT = iB.rgb;`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2(.75) + (uv + vec2(step(.5, fract(iB.w * 3.3)), step(.5, fract(iB.w * 9.1)))) * .125;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;').replace('#include <map_fragment>', 'vec4 f4 = texture2D(map, vMapUv); if (f4.a < .4) discard; diffuseColor.rgb = vT * mix(vec3(1.1, .74, .8), vec3(1., 1.4, .9), f4.g) * f4.r * 2.;'); };
  m.customProgramCacheKey = () => 'arbre-chute'; const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.name = 'arbres-chute'; ctx.scene.add(me);
  return { maj(pres) { const L = pres.filter((t) => t.d < 45).slice(0, 14); if (!L.length) return; const M = ctx.monde;
    for (let i = 0; i < n; i++) { const t = L[i % L.length], an = has(t.i, i) * 6.283, r = Math.sqrt(has(i, t.i)) * t.r, x = t.x + Math.cos(an) * r, z = t.z + Math.sin(an) * r; a.array.set([x, M.hauteur(x, z), z, t.h * (.35 + .4 * has(i, 3))], i * 4); b.array.set([t.c.r, t.c.g, t.c.b, has(i, 9)], i * 4); }
    a.needsUpdate = b.needsUpdate = true; } };
}
