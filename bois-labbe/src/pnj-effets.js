// Lueur des yeux et traînées, braises, fumée noire : 3 appels de dessin, billes face caméra calculées dans le shader
import * as THREE from 'three';
const mat = (o) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...o }); m.userData.sansAmbiance = true; return m; };
const alea = (() => { let s = 9; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

export function effets(ctx, uFeu, vent) {
  const g = new THREE.Group(), { uTemps } = ctx.uniforms, bas = ctx.q.nom === 'bas';
  // --- yeux : 2 halos + 2 rubans ---
  const N = 13, nv = 8 + 2 * N * 2, pos = new Float32Array(nv * 3), inf = new Float32Array(nv * 3), ix = []; // infos : u, v, genre (0 halo, 1 traînée)
  for (let e = 0; e < 2; e++) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((c, k) => inf.set([c[0], c[1], 0], (e * 4 + k) * 3)); ix.push(e * 4, e * 4 + 1, e * 4 + 2, e * 4, e * 4 + 2, e * 4 + 3); }
  for (let e = 0; e < 2; e++) for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a = 8 + e * N * 2 + i * 2 + k; inf.set([i / (N - 1), k * 2 - 1, 1], a * 3); if (i < N - 1 && !k) ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const gy = new THREE.BufferGeometry(); gy.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); gy.setAttribute('infos', new THREE.BufferAttribute(inf, 3)); gy.setIndex(ix);
  const my = mat({ blending: THREE.AdditiveBlending, uniforms: { uFeu, uVis: { value: 1 } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 infos; varying vec3 vI; uniform float uFeu; void main() { vI = infos; vec4 p = viewMatrix * vec4(position, 1.);
      if (infos.z < .5) { p.xy += infos.xy * vec2(1.5, .85) * (.020 + .030 * uFeu); p.z += .016; } gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 vI; uniform float uFeu, uVis; void main() { float a;
      if (vI.z < .5) { float r = length(vI.xy); a = (exp(-5. * r * r) - .0067) * (.10 + .60 * uFeu); if (r > 1.) discard; } else a = pow(1. - vI.x, 1.7) * smoothstep(0., .10, vI.x) * (1. - vI.y * vI.y) * (.12 + .75 * uFeu);
      gl_FragColor = vec4(mix(vec3(1., .055, .03), vec3(1., .30, .16), a * a) * a * uVis, 1.); }` });
  const yeux = new THREE.Mesh(gy, my); yeux.frustumCulled = false; yeux.renderOrder = 6; g.add(yeux);
  const hist = [[], []], P = new THREE.Vector3(), D = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Vector3(); let hor = 0;
  // --- braises ---
  const nb = bas ? 14 : 26, quad = [-1, -1, 1, -1, 1, 1, -1, 1], bill = (n) => { const b = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = alea(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); b.setIndex([0, 1, 2, 0, 2, 3]); b.setAttribute('h', new THREE.InstancedBufferAttribute(a, 4)); b.instanceCount = n; return b; };
  const uV = { value: new THREE.Vector3(vent.x, 0, vent.y) };
  const braises = new THREE.Mesh(bill(nb), mat({ blending: THREE.AdditiveBlending, uniforms: { uTemps, uV, uFeu },
    vertexShader: `attribute vec4 h; varying vec2 vU; varying float vA; uniform float uTemps, uFeu; uniform vec3 uV; void main() { vU = position.xy; float t = fract(uTemps * (.09 + .10 * h.x) + h.y), a = h.z * 6.283 + uTemps * (.35 + .5 * h.w) * (h.x > .5 ? 1. : -1.); float r = mix(.95, .42, t) * (.55 + .7 * h.w);
      vec3 p = vec3(cos(a) * r, .05 + t * (1.5 + 1.2 * h.x), sin(a) * r) + uV * t * t * .9 + .05 * sin(uTemps * vec3(2.3, 1.1, 1.9) + h.xyz * 40.); vA = smoothstep(0., .12, t) * (1. - smoothstep(.55, 1., t)) * (.55 + .45 * sin(uTemps * (9. + 8. * h.w) + h.x * 50.)) * (.7 + .8 * uFeu);
      vec4 q = modelViewMatrix * vec4(p, 1.); q.xy += position.xy * (.0055 + .0075 * h.w * h.w); gl_Position = projectionMatrix * q; }`,
    fragmentShader: 'varying vec2 vU; varying float vA; void main() { float r = dot(vU, vU); if (r > 1.) discard; float k = exp(-4.5 * r); gl_FragColor = vec4(mix(vec3(1., .20, .03), vec3(1., .75, .40), k * k) * k * vA * 1.6, 1.); }' }));
  braises.frustumCulled = false; braises.renderOrder = 7; g.add(braises);
  // --- fumée noire : au sol autour de lui et montant des épaules ---
  const nf = bas ? 8 : 16, fumee = new THREE.Mesh(bill(nf), mat({ uniforms: { uTemps, uV, uFeu },
    vertexShader: `attribute vec4 h; varying vec2 vU; varying float vA, vS, vH; uniform float uTemps; uniform vec3 uV; void main() { float t = fract(uTemps * (.045 + .03 * h.x) + h.y), haut = step(.55, h.w), a = h.z * 6.283 + uTemps * .12; float r = mix(.42, .20, haut) + .25 * t;
      vec3 p = vec3(cos(a) * r, mix(.10 + .55 * t, 1.18 + .85 * t, haut), sin(a) * r - .10 * haut) + uV * t * (.35 + .5 * haut); float s = sin(h.x * 40.) * uTemps * .10 + h.y * 6.; vA = smoothstep(0., .22, t) * (1. - smoothstep(.45, 1., t)) * mix(.62, .40, haut); vS = h.x * 17.; vH = p.y;
      vec4 q = modelViewMatrix * vec4(p, 1.); mat2 R = mat2(cos(s), sin(s), -sin(s), cos(s)); q.xy += R * position.xy * (mix(.24, .15, haut) + .26 * t); q.z -= .12; vU = position.xy; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying vec2 vU; varying float vA, vS, vH; uniform float uTemps; float ha(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float no(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ha(i), ha(i + vec2(1, 0)), f.x), mix(ha(i + vec2(0, 1)), ha(i + 1.), f.x), f.y); }
      void main() { float r = length(vU); if (r > 1.) discard; vec2 q = vU * 1.6 + vS; q += .6 * no(q * 1.3 + uTemps * .12); float n = .62 * no(q * 1.4) + .38 * no(q * 3.3 - uTemps * .10); float a = smoothstep(.34, .78, n) * pow(1. - r * r, 1.6) * vA; gl_FragColor = vec4(mix(vec3(.010, .010, .020), vec3(.075, .020, .024), n * n * .8), a); }` }));
  fumee.frustumCulled = false; fumee.renderOrder = 4; g.add(fumee); quad.length = 0;

  return { groupe: g, braises, fumee, yeux,
    // yeuxMonde : [{p, cote}] position de chaque œil et direction vers la tempe
    maj(dt, oeils) {
      hor += dt; const pas = hor > .045; if (pas) hor = 0; C.copy(ctx.camera.position);
      oeils.forEach((o, e) => {
        for (let k = 0; k < 4; k++) pos.set([o.p.x, o.p.y, o.p.z], (e * 4 + k) * 3);
        const H = hist[e]; if (!H.length) for (let i = 0; i < N; i++) H.push(o.p.clone());
        if (pas) { const d = H.pop(); d.copy(o.p); H.unshift(d); }
        H[0].copy(o.p);
        const f = uFeu.value; for (let i = 1; i < N; i++) { const h = H[i], k = i / (N - 1); h.addScaledVector(o.cote, dt * (.10 + .26 * f) * (1 - .6 * k)); h.y += dt * (.045 + .11 * f + .05 * k + .03 * Math.sin(uTemps.value * 5 + i * .9 + e * 2)); h.x += vent.x * dt * .05; h.z += vent.y * dt * .05; }
        for (let i = 0; i < N; i++) {
          P.copy(H[i]); D.copy(H[Math.max(0, i - 1)]).sub(H[Math.min(N - 1, i + 1)]); V.copy(C).sub(P); D.cross(V); const l = D.length(); if (l > 1e-7) D.multiplyScalar((.0042 + .003 * f) * (1 - .75 * i / (N - 1)) / l); else D.set(0, 0, 0);
          const a = (8 + e * N * 2 + i * 2) * 3; pos[a] = P.x - D.x; pos[a + 1] = P.y - D.y; pos[a + 2] = P.z - D.z; pos[a + 3] = P.x + D.x; pos[a + 4] = P.y + D.y; pos[a + 5] = P.z + D.z;
        }
      });
      gy.attributes.position.needsUpdate = true;
    } };
}
