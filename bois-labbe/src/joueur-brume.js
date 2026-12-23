// Rideau de brume au bout du monde (4 pans), visible seulement quand on s'en approche.
import * as THREE from 'three';
export function brumeDuBord(ctx) {
  const L = 660, H = 46, mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: ctx.uniforms.uTemps, uK: { value: 0 } },
    vertexShader: 'varying vec3 vP; varying vec2 vU; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vU = uv; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float uT, uK; varying vec3 vP; varying vec2 vU;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vec2((vP.x + vP.z) * .035, vP.y * .07); float b = n(p + vec2(uT * .07, 0.)) * .55 + n(p * 2.3 - vec2(uT * .11, uT * .02)) * .3 + n(p * 5.1) * .15;
        float d = distance(cameraPosition, vP), a = smoothstep(.18, .62, b + .32 * (1. - vU.y)) * (1. - smoothstep(.45, 1., vU.y)) * (1. - smoothstep(70., 190., d));
        gl_FragColor = vec4(mix(vec3(.030, .036, .075), vec3(.16, .10, .15), b * b), a * uK * .96); }`,
  });
  mat.userData.sansAmbiance = true; const G = new THREE.Group(); G.visible = false;
  for (const [x, z, r] of [[0, -L, 0], [0, L, 0], [-L, 0, Math.PI / 2], [L, 0, Math.PI / 2]]) for (const e of [0, 5]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, H), mat); m.position.set(x - Math.sign(x) * e, H / 2 - 4, z - Math.sign(z) * e); m.rotation.y = r; m.renderOrder = 5; m.frustumCulled = true; G.add(m); }
  const base = G.children.map((m) => m.position.y);
  ctx.scene.add(G);
  return { maj(p) { const d = Math.max(Math.abs(p.x), Math.abs(p.z)), k = Math.min(1, Math.max(0, (d - 470) / 90)); G.visible = k > 0; mat.uniforms.uK.value = k; if (k > 0) G.children.forEach((m, i) => { m.position.y = base[i] + p.y; }); } };
}
