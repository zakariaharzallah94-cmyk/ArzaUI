// Vraies lumières ponctuelles pour les lampes proches, halos, braises et poussières.
import * as THREE from 'three';
import { U, COMMUN } from './ambiance-glsl.js';

export function creerLampes(ctx) {
  const n = ctx.q.lumieres, L = [];
  for (let i = 0; i < n; i++) { const p = new THREE.PointLight(0xffffff, 0, 12, 2); p.castShadow = false; p.userData.k = 0; p.userData.l = null; ctx.scene.add(p); L.push(p); }
  let liste = [], grille = new Map(), C = 24, attente = 0; const cle = (a, b) => a * 4099 + b;
  return {
    L, remplir(l) { liste = l; grille = new Map(); l.forEach((o, i) => { o.phase = (i * .6180339) % 1 * 60; const k = cle(Math.floor(o.x / C), Math.floor(o.z / C)); (grille.get(k) || grille.set(k, []).get(k)).push(o); }); },
    suivre(cam, dt, t, saut) {
      attente -= dt;
      if (saut || attente <= 0) { // choix des plus proches, avec un petit avantage à celles déjà allumées
        attente = .25; const a = Math.floor(cam.x / C), b = Math.floor(cam.z / C), V = [];
        for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const o of grille.get(cle(a + i, b + j)) || []) { const d = Math.hypot(o.x - cam.x, (o.y - cam.y) * .6, o.z - cam.z); if (d < o.portee + 32) V.push([d - o.portee * .4 - (o.prise ? 3 : 0), o]); }
        V.sort((x, y) => x[0] - y[0]); const voulues = new Set(V.slice(0, n).map((x) => x[1]));
        for (const p of L) if (p.userData.l && !voulues.has(p.userData.l)) { p.userData.fin = true; if (saut) { p.userData.l.prise = false; p.userData.l = null; p.userData.k = 0; } } else p.userData.fin = false;
        for (const p of L) if (!p.userData.l) for (const o of voulues) if (!o.prise) { p.userData.l = o; o.prise = true; p.userData.fin = false; p.userData.k = saut ? 1 : 0; p.position.set(o.x, o.y, o.z); p.color.setRGB(o.r, o.g, o.b); p.distance = o.portee; break; }
      }
      for (const p of L) {
        const u = p.userData, o = u.l; if (!o) { p.intensity = 0; continue; }
        u.k = Math.min(1, Math.max(0, u.k + (u.fin ? -dt * 2.2 : dt * 2.2))); if (u.fin && u.k === 0) { o.prise = false; u.l = null; p.intensity = 0; continue; }
        const w = t * 7 + o.phase, v = o.vacille ? 1 + o.vacille * .5 * (Math.sin(w) * .4 + Math.sin(w * 2.37 + 1) * .3 + Math.sin(w * 5.1) * .18 - .12) : 1;
        p.intensity = o.I * .55 * u.k * v * U.uAmbLampe.value; if (o.vacille) p.position.set(o.x + Math.sin(w * 1.3) * .03 * o.vacille, o.y + Math.sin(w * 1.9) * .025 * o.vacille, o.z + Math.cos(w * 1.1) * .03 * o.vacille);
      }
    },
  };
}

// Halos : billes additives dessinées dans le petit tampon de lumière diffuse, masquées selon la profondeur
export function creerHalos() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, tProf: { value: null }, uPN: { value: new THREE.Vector2() }, uForce: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */`
attribute vec4 aPos; attribute vec4 aCoul; uniform sampler2D tProf; uniform vec2 uPN; uniform float uAmbTemps, uForce; uniform vec4 uAmbBrume; varying vec2 vUv; varying vec3 vC;
float prof(vec2 u) { float z = textureLod(tProf, u, 0.).r * 2. - 1.; return 2. * uPN.x * uPN.y / (uPN.y + uPN.x - z * (uPN.y - uPN.x)); }
void main() {
  vUv = position.xy; vec4 v = viewMatrix * vec4(aPos.xyz, 1.); float D = -v.z; vC = vec3(0.); gl_Position = vec4(2., 2., 2., 1.); if (D < .4 || D > 420.) return;
  vec4 c = projectionMatrix * v; vec2 s = c.xy / c.w; if (abs(s.x) > 1.5 || abs(s.y) > 1.6) return;
  vec2 e = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * .16 / D; float vis = 0., dd = D - .45 - D * .004;
  for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : i == 1 ? vec2(1., .4) : i == 2 ? vec2(-.4, 1.) : i == 3 ? vec2(-1., -.4) : vec2(.4, -1.); vec2 u = clamp(s + o * e, -.999, .999) * .5 + .5; vis += .2 * step(dd, prof(u)); }
  if (vis < .01) return;
  float r = aPos.w * (1. + D * .010), px = 2. / 300.; float ry = r * projectionMatrix[1][1] / D, mini = max(px * 2.2 / ry, 1.); r *= mini;
  float va = 1. + aCoul.w * .35 * (sin(uAmbTemps * 7. + aPos.x * 3.) * .5 + sin(uAmbTemps * 16.6 + aPos.z) * .3);
  float tau = D * (uAmbBrume.x * .6 + uAmbBrume.y * .45); vC = aCoul.rgb * vis * va * uForce * exp(-tau) / (mini * mini) * smoothstep(420., 260., D) * (1. - .55 * exp(-D * .16));
  v.xy += position.xy * r; gl_Position = projectionMatrix * v; gl_Position.z = 0.;
}`,
    fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 vC; void main() { float d = length(vUv); if (d > 1.) discard; float f = 1. - d; gl_FragColor = vec4(vC * (f * f * f * .34 + .9 * exp(-d * d * 46.) + .30 * exp(-d * 9.) * f), 0.); }`,
  });
  const mesh = new THREE.Mesh(g, m), sc = new THREE.Scene(); mesh.frustumCulled = false; sc.add(mesh); sc.matrixWorldAutoUpdate = false;
  return { scene: sc, m, remplir(l) {
    const p = new Float32Array(l.length * 4), c = new Float32Array(l.length * 4);
    l.forEach((o, i) => { const f = o.halo ?? 1, k = Math.min(1.6, .5 + .5 * Math.sqrt(o.intensite)) * f; p.set([o.x, o.y, o.z, Math.min(3.4, .55 + o.portee * .085)], i * 4); c.set([o.r * k, o.g * k, o.b * k, o.vacille || 0], i * 4); });
    g.setAttribute('aPos', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('aCoul', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = l.length; mesh.visible = l.length > 0;
  } };
}

export function creerPoussieres(ctx) {
  const n = { bas: 170, moyen: 420, haut: 800 }[ctx.q.nom] || 400, a = new Float32Array(n * 3), b = new Float32Array(n * 4); let s = 99; const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { a.set([h(), h(), h()], i * 3); b.set([h(), h(), h(), i % 5 < 2 ? 1 : 0], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aG', new THREE.BufferAttribute(b, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uPx: { value: 540 }, uSolY: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`attribute vec4 aG; uniform float uPx, uSolY; varying vec3 vC; varying float vA; ${COMMUN}
void main() {
  float t = uAmbTemps, R = aG.w > .5 ? 17. : 11.; vec3 vit = aG.w > .5 ? vec3(.55, .30 + .5 * aG.x, .22) : vec3(.18, -.05 - .06 * aG.x, .08), b = position * vec3(2. * R, 11., 2. * R) + vit * t + .7 * vec3(sin(t * .7 + aG.x * 40.), .4 * sin(t * .9 + aG.y * 40.), cos(t * .6 + aG.z * 40.));
  vec3 o = vec3(cameraPosition.x - R, uSolY, cameraPosition.z - R); vec3 p = mod(b - o, vec3(2. * R, 11., 2. * R)) + o; vec3 v = p - cameraPosition; float D = length(v);
  vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; float bord = smoothstep(R, R * .55, length(v.xz)) * smoothstep(.4, 1.3, D) * smoothstep(0., .6, p.y - uSolY) * smoothstep(11., 7., p.y - uSolY);
  float taille = aG.w > .5 ? .009 + .013 * aG.z * aG.z : .006 + .006 * aG.y, px = taille * projectionMatrix[1][1] * uPx / max(-q.z, .1), P = max(px, 1.6); gl_PointSize = min(P, 14.) * 1.6;
  vec3 dl; vec3 e = ambLampe(p, 1., dl); vec3 cendre = (vec3(.055, .065, .13) + ambCielBrume(v / D) * .8 + min(e, vec3(2.)) * .16) * .55;
  float vie = fract(aG.x * 7. + t * (.05 + .06 * aG.y)), feu = smoothstep(0., .12, vie) * smoothstep(1., .55, vie) * (.65 + .35 * sin(t * (9. + 9. * aG.z) + aG.x * 90.));
  vC = aG.w > .5 ? mix(vec3(2.6, .34, .06), vec3(3.6, 1.05, .22), aG.y) * feu * step(aG.z, .8) : cendre; vA = bord * clamp(px * px / (P * P), .0, 1.) * (1. - uAmbJour);
}`,
    fragmentShader: 'varying vec3 vC; varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * vA * smoothstep(1., .15, d), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  m.userData.sansAmbiance = true; const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 950; p.name = 'poussieres'; ctx.scene.add(p); return { p, m };
}
