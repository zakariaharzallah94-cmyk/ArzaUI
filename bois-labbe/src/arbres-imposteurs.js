// Imposteurs : 8 vues de chaque modèle cuites au chargement (clarté/mélange/feuille + normale/lumière), affichées sur un panneau par arbre.
import * as THREE from 'three';
import { GLSL_TRAME, contreJour } from './arbres-matieres.js';
const COL = 16;
export function cuire(ctx, tex, geos, boites) {
  const n = geos.length, lig = Math.ceil(n / 2), L = ctx.q.nom === 'bas' ? 1024 : 2048, r = ctx.renderer;
  const rt = new THREE.WebGLRenderTarget(L, L, { count: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, toneMapped: false, uniforms: { f: { value: tex.feuilles }, e: { value: tex.ecorce } },
    vertexShader: 'in vec4 extra; out vec2 u; out vec3 n; out vec4 x; void main(){ u=uv; n=normal; x=extra; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp sampler2DArray; uniform sampler2D f; uniform sampler2DArray e; in vec2 u; in vec3 n; in vec4 x; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
void main(){ float m=x.y*255.; vec4 t=texture(f,u,-1.); vec3 c=texture(e,vec3(u,max(m-1.,0.))).rgb; if(m<.5&&t.a<.4) discard; a=m<.5?vec4(t.rgb,1.):vec4(c.g*(m<1.5?.55:m<2.5?.85:.42),0.,0.,1.); b=vec4(normalize(n)*.5+.5,x.x); }` });
  const sc = new THREE.Scene(), me = new THREE.Mesh(geos[0], mat), cam = new THREE.OrthographicCamera(); sc.add(me); me.frustumCulled = false;
  const av = r.getRenderTarget(), ac = r.autoClear, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.autoClear = false;
  for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, [W, H] = boites[i], l = L / COL, h = L / lig; me.geometry = geos[i];
    Object.assign(cam, { left: -W, right: W, bottom: -.4, top: H + .1, near: 1, far: 90 }); cam.updateProjectionMatrix(); cam.position.set(Math.sin(a) * 45, 0, Math.cos(a) * 45); cam.rotation.set(0, a, 0);
    rt.viewport.set((k + 8 * (i % 2)) * l + 1, Math.floor(i / 2) * h + 1, l - 2, h - 2); rt.scissor.copy(rt.viewport); rt.scissorTest = true; r.setRenderTarget(rt); r.render(sc, cam);
  }
  rt.viewport.set(0, 0, L, L); rt.scissorTest = false; r.setRenderTarget(av); r.autoClear = ac; r.setClearColor(cc, ca); mat.dispose(); return { rt, lig, L };
}
export function imposteurs(ctx, at, boites, arbres, U) {
  const n = arbres.length, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  arbres.forEach((t, i) => { a.set([t.x, t.y, t.z, t.rot], i * 4); b.set([boites[t.m][0] * t.sx, boites[t.m][1] * t.sy, t.m, t.w], i * 4); c.set([t.c.r, t.c.g, t.c.b, .4 * t.sy], i * 4); });
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.defines = { ARBRE_LOIN: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uAt: { value: at.rt.textures[0] }, uNo: { value: at.rt.textures[1] }, uLig: { value: at.lig }, uTemps: ctx.uniforms.uTemps, ...U });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 iA, iB, iC; uniform vec4 uNiveaux; uniform vec3 uOeil; uniform float uTemps; varying vec3 vTeinte; varying vec2 vQ; flat varying vec3 vK; varying vec2 vRot; varying float vF;`)
      .replace('#include <begin_vertex>', `vec2 vd = uOeil.xz - iA.xz; float an = atan(vd.x, vd.y), dd = length(vd) / iB.w; vF = smoothstep(uNiveaux.z, uNiveaux.w, dd);
float kf = mod((an - iA.w) / .7853982 + 16., 8.); vK = vec3(floor(kf), fract(kf), iB.z); vQ = vec2(position.x * .5 + .5, position.y); vRot = vec2(cos(iA.w), sin(iA.w)); vTeinte = iC.rgb;
float ha = position.y * (iB.y + .1 + iC.w) - iC.w; vec3 transformed = iA.xyz + vec3(cos(an), 0., -sin(an)) * position.x * iB.x + vec3(0., ha, 0.); transformed.x += sin(uTemps * .8 + iA.x) * ha * ha * .0003;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nif (vF <= 0.) gl_Position = vec4(0., 0., -9., 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uAt, uNo; uniform float uLig, uContre; varying vec3 vTeinte; varying vec2 vQ; flat varying vec3 vK; varying vec2 vRot; varying float vF;
${GLSL_TRAME}`)
      .replace('#include <map_fragment>', `float tr = trame(); if (tr > vF) discard; float kk = mod(vK.x + step(fract(tr * 7.13), smoothstep(.3, .7, vK.y)), 8.);
vec2 q = clamp(vQ, .008, .992), dx = dFdx(q) / vec2(16., uLig), dy = dFdy(q) / vec2(16., uLig), uvI = (vec2(kk + 8. * mod(vK.z, 2.), floor(vK.z * .5)) + q) / vec2(16., uLig);
vec4 f4 = textureGrad(uAt, uvI, dx, dy), n4 = textureGrad(uNo, uvI, dx, dy); float lod = max(0., log2(max(length(dx), length(dy)) * ${at.L}.)); if (f4.a * (1. + lod * .35) < .42) discard; f4 /= max(f4.a, .05); n4 /= max(textureGrad(uAt, uvI, dx, dy).a, .05);
vec3 A = vTeinte * vec3(1.10, .74, .80), B = vTeinte * vec3(1.02, 1.42, .92); float feu = clamp(f4.b, 0., 1.), aoA = clamp(n4.a, 0., 1.); diffuseColor.rgb = mix(vec3(1., .92, .86) * f4.r * .9, mix(A, B, f4.g) * f4.r * 1.75, feu);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{ vec3 l = normalize(n4.xyz * 2. - 1. + 1e-4); normal = normalize((viewMatrix * vec4(l.x * vRot.x + l.z * vRot.y, l.y, -l.x * vRot.y + l.z * vRot.x, 0.)).xyz); }`)
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + contreJour('feu', 'mix(.35, 1., aoA)'))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= aoA * 1.15; reflectedLight.directDiffuse *= mix(.35, 1., aoA);`);
  };
  m.customProgramCacheKey = () => 'arbre-loin'; const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; me.matrixAutoUpdate = false; me.name = 'arbres-loin'; return me;
}
