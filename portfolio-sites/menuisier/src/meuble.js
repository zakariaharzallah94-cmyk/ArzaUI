import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const EP = .03, PROF = .34, BAS = .47, NC = 7, NS = 7;
const h = (a, b = 0, c = 0) => { const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 3.3) * 43758.5453; return n - Math.floor(n); };
const borne = (x, a, b) => Math.min(b, Math.max(a, x));
const LIVRES = ['#2b1033', '#e2382a', '#efe6d6', '#f6c52c', '#2f6f6b', '#8d7cc4', '#e9a88f', '#1d1b22', '#d3cabb', '#5b2a52', '#efe6d6', '#33507f'].map(c => new T.Color(c));
const POTS = ['#f3efe6', '#2b1033', '#e2382a', '#7f6fb8', '#2f6f6b'].map(c => new T.Color(c));

/* boîte unité à arêtes adoucies : aB donne le retrait en mètres, gardé constant quelle que soit l'échelle */
function boite() {
  const P = [], B = [], N = [], I = [], k = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, p = [0, 0, 0], o = [0, 0, 0], n = [0, 0, 0];
    p[a] = s / 2; p[b] = u / 2; p[c] = v / 2; o[b] = -u; o[c] = -v; n[a] = s;
    const g = [0, 0, 0]; g[a] = s; g[b] = u; g[c] = v; k[a + ':' + g] = P.length / 3; P.push(...p); B.push(...o); N.push(...n);
  }
  const v = i => new T.Vector3(P[3 * i] + B[3 * i] * .06, P[3 * i + 1] + B[3 * i + 1] * .06, P[3 * i + 2] + B[3 * i + 2] * .06);
  const tri = (a, b, c) => { const A = v(a), E = v(b).sub(A), F = v(c).sub(A), n = E.cross(F), m = v(a).add(v(b)).add(v(c)); n.dot(m) > 0 ? I.push(a, b, c) : I.push(a, c, b); };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => { const g = [0, 0, 0]; g[a] = s; g[(a + 1) % 3] = u; g[(a + 2) % 3] = w; return k[a + ':' + g]; });
    tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
  }
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const f = (x, w) => { const g = [0, 0, 0]; g[a] = s; g[b] = t; g[c] = w; return k[x + ':' + g]; };
    tri(f(a, -1), f(a, 1), f(b, 1)); tri(f(a, -1), f(b, 1), f(b, -1));
  } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(k['0:' + [x, y, z]], k['1:' + [x, y, z]], k['2:' + [x, y, z]]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(B, 3)); g.setIndex(I); return g;
}

class Lot {
  constructor(geo, mat, max, couleur) {
    this.i = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); geo.setAttribute('aI', this.i);
    this.m = new T.InstancedMesh(geo, mat, max); this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true; this.max = max;
    if (couleur) this.m.setColorAt(0, LIVRES[0]); this.o = new T.Object3D(); this.n = 0;
  }
  met(x, y, z, sx, sy, sz, a = 0, b = 0, c = 0, d = 0, col, rz = 0, ry = 0) {
    if (this.n >= this.max || sx <= 0 || sy <= 0) return; const o = this.o; o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    this.m.setMatrixAt(this.n, o.matrix); this.i.setXYZW(this.n, a, b, c, d); if (col) this.m.setColorAt(this.n, col); this.n++;
  }
  fin() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; this.i.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; this.n = 0; }
}

const VS = `attribute vec3 aB; attribute vec4 aI; varying vec3 vP,vNn,vS,vW; varying vec4 vI;`;
const VB = `vec3 S=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec3 transformed=position+aB*BIS/S; vP=transformed*S; vNn=normal; vS=S; vI=aI; vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`;
const FS = `varying vec3 vP,vNn,vS,vW; varying vec4 vI; float aoV=1.;
 float al(float n){return fract(sin(n*91.7)*4373.1);}`;
const AO = `reflectedLight.indirectDiffuse*=aoV; reflectedLight.directDiffuse*=mix(1.,aoV,.45); reflectedLight.indirectSpecular*=aoV*aoV;`;

function bois(u, instance = true) {
  const m = new T.MeshStandardMaterial({ roughness: .56, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    const tete = instance ? VS : VS.replace('attribute vec3 aB; attribute vec4 aI;', 'uniform vec4 uI;'), corps = instance ? VB : `vec3 transformed=position; vP=position; vNn=normal; vS=vec3(1.); vI=uI; vW=(modelMatrix*vec4(position,1.)).xyz;`;
    s.vertexShader = '#define BIS .0021\n' + tete + '\n' + s.vertexShader.replace('#include <begin_vertex>', corps);
    s.fragmentShader = FS + `uniform sampler2D tA,tB; uniform float uM; uniform vec2 uX;\n` + s.fragmentShader.replace('#include <map_fragment>', `
 vec3 an=abs(vNn); vec2 g; bool bout=false;
 if(vI.z<.5){ if(an.x>.7){g=vec2(vP.z,vP.y*.18);bout=true;} else if(an.y>.7) g=vec2(vP.z,vP.x); else g=vec2(vP.y,vP.x); }
 else { if(an.y>.7){g=vec2(vP.z,vP.x*.18);bout=true;} else if(an.x>.7) g=vec2(vP.z,vP.y); else g=vec2(vP.x,vP.y); }
 g=g*vec2(.95,.62)+vI.xy;
 vec3 ca=texture2D(tA,g).rgb, cb=texture2D(tB,g).rgb;
 float fr=mix(uX.x-.25,uX.y+.25,uM)+.09*sin(vW.y*7.+sin(vW.y*17.)*.8)+.05*sin(vW.y*31.);
 vec3 bo=mix(cb,ca,smoothstep(-.012,.012,vW.x-fr)); float li=uM<.999&&uM>.001?exp(-abs(vW.x-fr)*28.):0.;
 diffuseColor.rgb*=bo*(.9+.2*al(floor(vI.x*97.)+vI.y))*(bout?.72:1.); diffuseColor.rgb+=li*vec3(.5,.42,.3);
 float k=vI.w, pr=clamp((${PROF.toFixed(2)}-vW.z)/${PROF.toFixed(2)},0.,1.), dz=mix(1.,.36,smoothstep(.0,1.,pr));
 if(k<.5){ if(an.y>.5) aoV=dz*(1.-.38*exp(-(vS.x*.5-abs(vP.x))/.045)); }
 else if(k<1.5){ if(an.x>.5) aoV=dz; }
 else if(k<2.5){ vec2 d=vS.xy*.5-abs(vP.xy); aoV=.62*(1.-.42*exp(-d.x/.06))*(1.-(vP.y>0.?.62:.42)*exp(-d.y/.07)); }
 else if(k<3.5){ aoV=.96; }
 else if(k<4.5){ aoV=.3; }
 else if(k<5.5){ if(vNn.y<-.5) aoV=dz; }
 else if(k<6.5){ if(vNn.x>.5) aoV=dz; }
 else if(k<7.5){ if(vNn.x<-.5) aoV=dz; }`).replace('#include <aomap_fragment>', AO);
  };
  m.customProgramCacheKey = () => 'bois' + instance; return m;
}
function livre() {
  const m = new T.MeshStandardMaterial({ roughness: .78 });
  m.onBeforeCompile = s => {
    s.vertexShader = '#define BIS .0016\n' + VS + '\n' + s.vertexShader.replace('#include <begin_vertex>', VB);
    s.fragmentShader = FS + '\n' + s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `#include <color_fragment>
 float y=vP.y/vS.y; if(vNn.z>.6&&vI.x>.32){ float e=vI.y; float t=smoothstep(.013,.009,abs(y-.36))+smoothstep(.013,.009,abs(y+.38)); if(e>.55) t+=smoothstep(.17,.165,abs(y-.05))*smoothstep(.24,.2,abs(vP.x/vS.x))*(.55+.45*step(.4,fract(y*31.))); vec3 en=dot(diffuseColor.rgb,vec3(.33))>.35?vec3(.07,.03,.09):vec3(.86,.72,.46); diffuseColor.rgb=mix(diffuseColor.rgb,en,clamp(t,0.,1.)*.8); }
 if(vNn.y>.7&&abs(vP.x)<vS.x*.5-.0032&&vP.z<vS.z*.5-.004) diffuseColor.rgb=vec3(.78,.72,.6)*(.8+.2*step(.5,fract(vP.x*900.)));
 float pr=clamp((${PROF.toFixed(2)}-vW.z)/${PROF.toFixed(2)},0.,1.); aoV=mix(1.,.3,smoothstep(.12,.95,pr))*mix(.62,1.,smoothstep(-.5,-.28,y));`).replace('#include <aomap_fragment>', AO);
  };
  return m;
}
const tour = p => { const g = new T.LatheGeometry(new T.CatmullRomCurve3(p.map(([x, y]) => new T.Vector3(x, y, 0))).getPoints(40).map(v => new T.Vector2(Math.max(0, v.x), v.y)), 40); return g; };
const FORMES = [
  [[0, 0], [.19, .005], [.3, .14], [.31, .34], [.2, .56], [.09, .7], [.075, .88], [.12, 1], [.09, .99], [.06, .86]],
  [[0, 0], [.16, .005], [.2, .05], [.42, .24], [.55, .5], [.53, .5], [.4, .26], [.18, .1], [0, .08]],
  [[0, 0], [.22, .005], [.42, .2], [.48, .45], [.38, .72], [.2, .84], [.21, .92], [.18, .91], [.17, .82], [.34, .68]]];

const texture = (n, vers) => new T.TextureLoader().load(`img/${n}.webp`, t => { vers?.(); });
const regle = (t, r) => { t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = r.capabilities.getMaxAnisotropy(); return t; };
function rendu(cv, petit) {
  const r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, petit ? 2.25 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.04; return r;
}
const ambiance = (r, s, f) => { const p = new T.PMREMGenerator(r); s.environment = p.fromScene(new RoomEnvironment(), .05).texture; s.environmentIntensity = f; p.dispose(); };

export function meuble(cv, { calme, petit, image }) {
  const r = rendu(cv, petit), sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .5, 60); ambiance(r, sc, .42);
  sc.add(new T.HemisphereLight('#fff6ea', '#9c8bd0', 1.25)); const so = new T.DirectionalLight('#fff0dc', 3.1); so.position.set(-3.4, 5.1, 6.4); so.target.position.set(0, 1.1, 0); so.castShadow = true; so.shadow.mapSize.set(petit ? 1536 : 2560, petit ? 1536 : 2560); so.shadow.radius = 5; so.shadow.bias = -.0004; so.shadow.normalBias = .012; Object.assign(so.shadow.camera, { left: -3.1, right: 3.1, top: 2.6, bottom: -2.2, near: 2, far: 15 }); sc.add(so, so.target);
  const tex = {}, u = { tA: { value: null }, tB: { value: null }, uM: { value: 1 }, uX: { value: new T.Vector2(-1, 1) } };
  const B = new Lot(boite(), bois(u), 190), L = new Lot(boite(), livre(), 760, true), K = new Lot(new T.SphereGeometry(.5, 20, 14), new T.MeshStandardMaterial({ color: '#2a1236', roughness: .35, metalness: .3 }), 20);
  const V = FORMES.map(f => new Lot(tour(f), new T.MeshStandardMaterial({ roughness: .38, side: T.DoubleSide }), 26, true)); sc.add(B.m, L.m, K.m, ...V.map(v => v.m));
  const ombre = new T.ShadowMaterial({ color: '#26102f', opacity: .34 }), mur = new T.Mesh(new T.PlaneGeometry(16, 9), ombre); mur.position.set(0, 4.5, 0); mur.receiveShadow = true;
  const sol = new T.Mesh(new T.PlaneGeometry(40, 16), ombre); sol.rotation.x = -Math.PI / 2; sol.position.set(0, .002, 8); sol.receiveShadow = true;
  const col = new T.Mesh(new T.PlaneGeometry(60, 20), new T.MeshBasicMaterial({ color: '#a797d2', toneMapped: false })); col.rotation.x = -Math.PI / 2; col.position.set(0, 0, 10); col.renderOrder = -3;
  const pl = new T.Mesh(new T.BoxGeometry(60, .085, .014), new T.MeshBasicMaterial({ color: '#dbd2f3', toneMapped: false })); pl.position.set(0, .0425, .004); pl.receiveShadow = true;
  const uh = { d: { value: new T.Vector2(1, 1) } }, halo = v => new T.Mesh(new T.PlaneGeometry(9, 6), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uh, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: v ? 'varying vec3 p;uniform vec2 d;void main(){vec2 q=max(vec2(abs(p.x)-d.x,p.y-d.y),0.);gl_FragColor=vec4(.149,.063,.184,.3*exp(-length(q)/.085));}' : 'varying vec3 p;uniform vec2 d;void main(){vec2 q=max(vec2(abs(p.x)-d.x,p.z-.3),0.);gl_FragColor=vec4(.149,.063,.184,.62*exp(-length(q)/.1));}' }));
  const h1 = halo(true), h2 = halo(false); h1.position.set(0, 3, .001); h2.rotation.x = -Math.PI / 2; h2.position.set(0, .003, 3); sc.add(col, pl, mur, sol, h1, h2);

  const e = { W: .7, H: .6, tW: 2.9, tH: 2.3, vW: 0, vH: 0, n: 0, xf: Array(NC + 1).fill(1), yf: [...Array(NC)].map(() => Array(NS + 1).fill(1)), px: 0, tpx: 0, z: 1 }, vue = { x: 0, b: 0, w: 1, h: 1, lw: 1, lh: 1 };
  let nx = [], ny = [], change = 0, bouge = true, sale = true, dt0 = 0, vivant = false, tour1 = false;
  function plan() {
    const n = borne(Math.round(e.tW / .6), 2, NC), p = [...Array(n)].map((_, i) => .86 + .34 * h(i, 5)), t = p.reduce((a, b) => a + b); let c = 0; nx = Array(NC + 1).fill(1); nx[0] = 0; p.forEach((v, i) => { c += v / t; nx[i + 1] = c; }); nx[n] = 1; e.n = n;
    ny = [...Array(NC)].map((_, i) => { let k = borne(Math.round((e.tH - BAS) / .36), 1, NS - 1); if (k > 2 && h(i, 2) > .5) k--; const q = [...Array(k)].map((_, j) => .78 + .6 * h(i, j, 1)), s = q.reduce((a, b) => a + b); let d = 0; const o = Array(NS + 1).fill(1); o[0] = 0; q.forEach((v, j) => { d += v / s; o[j + 1] = d; }); o[k] = 1; return o; });
  }
  function monte() {
    const { W, H } = e, x = f => -W / 2 + EP + f * (W - 2 * EP), Z = PROF / 2, hi = H - EP - BAS;
    B.met(-W / 2 + EP / 2, H / 2, Z, EP, H, PROF, .1, .2, 1, 6); B.met(W / 2 - EP / 2, H / 2, Z, EP, H, PROF, .7, .5, 1, 7); B.met(0, H - EP / 2, Z - .001, W - 2 * EP, EP, PROF - .002, .3, .1, 0, 5); B.met(0, .03, Z - .02, W - 2 * EP, .06, PROF - .04, .2, .6, 0, 4);
    for (let c = 0; c < NC; c++) {
      const a = c ? e.xf[c] : 0, b = e.xf[c + 1], xa = x(a) + (c ? EP / 2 : 0), xb = x(b) - (b < .999 ? EP / 2 : 0), w = xb - xa, m = (xa + xb) / 2; if (w < .03) continue;
      if (b < .995) B.met(x(b), (H - EP + .06) / 2, Z - .005, EP, H - EP - .06, PROF - .01, h(c, 1), h(c, 3), 1, 1);
      B.met(m, BAS - EP / 2, Z - .006, w, EP, PROF - .012, h(c, 4), h(c, 6), 0, 0);
      const y0 = .066, hf = BAS - EP - y0 - .004;
      if (h(c, 7) > .52) for (let i = 0; i < 2; i++) { const hh = hf / 2 - .002; B.met(m, y0 + hh / 2 + i * (hh + .004), PROF - .012, w - .006, hh, .02, .4 + i * .13, h(c, 8), 0, 3); K.met(m, y0 + hh * .5 + i * (hh + .004), PROF + .012, .022, .022, .022); }
      else { const d = w > .5 ? 2 : 1; for (let i = 0; i < d; i++) { const ww = w / d; B.met(xa + ww * (i + .5), y0 + hf / 2, PROF - .012, ww - .005, hf, .02, h(c, 9) + xa + ww * i, h(c, 8), 1, 3); K.met(d === 2 ? m + (i ? .035 : -.035) : xb - .045, y0 + hf * .8, PROF + .012, .022, .022, .022); } }
      for (let j = 0; j < NS; j++) {
        const f0 = e.yf[c][j], f1 = e.yf[c][j + 1]; if (f1 - f0 < .004) continue; const s0 = BAS + f0 * hi, s1 = BAS + f1 * hi, dernier = f1 > .995, hn = s1 - s0 - (dernier ? 0 : EP);
        if (!dernier) B.met(m, s1 - EP / 2, Z - .006, w, EP, PROF - .012, h(c, j, 4), h(c, j, 6), 0, 0);
        if (hn < .02) continue; B.met(m, s0 + hn / 2, .008, w, hn, .012, .25 + xa * .6, .1 + s0 * .5, 1, 2); remplit(c, j, xa, xb, s0, hn);
      }
    }
    [B, L, K, ...V].forEach(l => l.fin()); uh.d.value.set(W / 2, H); u.uX.value.set(-W / 2, W / 2);
  }
  function remplit(c, j, xa, xb, y, hn) {
    const t = h(c, j, 9), w = xb - xa, g = hn / .36; if (hn < .14) return; const pot = (px, i, ech) => { const f = Math.floor(h(c, j, 20 + i) * 3), hp = Math.min(hn * .8, [.27, .2, .22][f] * ech); V[f].met(px, y, .17, hp, hp, hp, 0, 0, 0, 0, POTS[Math.floor(h(c, j, 30 + i) * POTS.length)], 0, 1); };
    const range = (x0, x1, max, penche) => { let p = x0 + .006; for (let k = 0; k < 40; k++) { const s = Math.floor(k / (2 + Math.floor(h(c, j, 40) * 3))), l = .017 + .026 * h(c, j, s + 50), hb = Math.min(hn * .9, (.2 + .1 * h(c, j, s + 90)) * borne(g, .7, 1.12)) * (1 - .04 * h(k, j)), pz = .13 + .07 * h(c, j, s + 70); if (p + l > x1) break;
      const q = LIVRES[Math.floor(h(c * 3 + s, j * 5, 11) * LIVRES.length)]; L.met(p + l / 2, y + hb / 2, PROF - .055 - pz / 2 - .012 * h(k, c, j), l, hb, pz, h(c, j, s + 13), h(c, j, s + 17), 0, 0, q); p += l + .0012; if (k > max) break; }
      if (penche && p + .1 < x1) { const l = .026, hb = Math.min(hn * .8, .22), an = .27; L.met(p + Math.sin(an) * hb / 2 + l / 2 * Math.cos(an) + .001, y + Math.cos(an) * hb / 2 + Math.sin(an) * l / 2, PROF - .14, l, hb, .16, .6, .7, 0, 0, LIVRES[Math.floor(h(c, j, 61) * LIVRES.length)], an); p += .1; } return p; };
    if (t < .5) range(xa, xa + w * (.72 + .3 * h(c, j, 3)), 40, true);
    else if (t < .74) { const p = range(xa, xa + w * .56, 14, h(c, j, 8) > .5); if (xb - p > .16) pot((p + xb) / 2, 0, 1); }
    else if (t < .87) { if (w > .42) { pot(xa + w * .32, 0, 1.05); pot(xa + w * .7, 1, .7); } else pot(xa + w / 2, 0, 1); }
    else { let q = y; for (let k = 0; k < 3 + Math.floor(h(c, j, 5) * 3); k++) { const l = .02 + .018 * h(c, j, k + 80), lo = Math.min(w * .7, .25 - .012 * k); if (q + l > y + hn * .6) break; L.met(xa + w * .42 + .012 * (h(k, c) - .5), q + l / 2, .19, lo, l, .17, .1, 0, 0, 0, LIVRES[Math.floor(h(c, j, k + 23) * LIVRES.length)], 0, .1 * (h(k, j) - .5)); q += l; } if (hn > .3 && q > y) { const hp = Math.min(.12, hn * .3); V[1].met(xa + w * .42, q, .19, hp, hp, hp, 0, 0, 0, 0, POTS[1]); } }
  }
  function cadre() {
    const { w, h: hh } = vue, lw = petit ? e.W * .72 + vue.mw * .28 : vue.mw, lh = petit ? e.H * .72 + vue.mh * .28 : vue.mh, k = Math.min(vue.lw / lw, vue.lh / lh), d = hh / (2 * Math.tan(cam.fov * Math.PI / 360) * k), cx = -1.05 + e.px, cy = 1.55; e.k = k;
    cam.aspect = w / hh; cam.position.set(cx, cy, PROF + d); cam.setViewOffset(w, hh, w / 2 - cx * k - vue.x, hh / 2 + cy * k - vue.b, w, hh); cam.updateProjectionMatrix();
    image?.({ x0: vue.x - e.W / 2 * k, x1: vue.x + e.W / 2 * k, y0: vue.b - e.H * k, y1: vue.b, k, W: e.W, H: e.H });
  }
  const ressort = (v, c, dt, q) => { const d = c - v; return Math.abs(d) < 1e-4 ? c : (bouge = true, v + d * (1 - Math.exp(-dt * q))); };
  function pas(t) {
    if (!vivant) { dt0 = 0; return; } const dt = dt0 ? Math.min(.05, (t - dt0) / 1000) : .016; dt0 = t; bouge = false;
    if (calme) { e.W = e.tW; e.H = e.tH; } else for (const a of ['W', 'H']) { const v = 'v' + a, d = e['t' + a] - e[a]; if (Math.abs(d) > 2e-4 || Math.abs(e[v]) > 2e-3) { for (let i = 0; i < 4; i++) { e[v] += (((e['t' + a] - e[a]) * 170) - e[v] * 21) * dt / 4; e[a] += e[v] * dt / 4; } bouge = true; } else { e[a] = e['t' + a]; e[v] = 0; } }
    const q = calme ? 1e3 : 9; for (let i = 1; i <= NC; i++) e.xf[i] = ressort(e.xf[i], nx[i], dt, q); for (let c = 0; c < NC; c++) for (let j = 0; j <= NS; j++) e.yf[c][j] = ressort(e.yf[c][j], ny[c][j], dt, q);
    e.px = ressort(e.px, e.tpx, dt, 4); if (u.uM.value < 1) { u.uM.value = calme ? 1 : Math.min(1, u.uM.value + dt / 1.1); bouge = true; if (u.uM.value === 1) u.tA.value = u.tB.value; }
    if (bouge || sale) { monte(); cadre(); if (u.tB.value) r.render(sc, cam); sale = false; } requestAnimationFrame(pas);
  }
  const api = {
    e, r, get k() { return e.k; },
    vue(o) { Object.assign(vue, o); r.setSize(vue.w, vue.h, false); sale = true; }, taille(W, H) { e.tW = W; e.tH = H; plan(); sale = true; },
    bois(n) { return new Promise(ok => { const id = ++change, f = t => { if (id !== change) return ok(); if (!u.tB.value) { u.tA.value = u.tB.value = t; } else { u.tA.value = u.tB.value; u.tB.value = t; u.uM.value = 0; } sale = true; ok(); }; if (tex[n]) return f(tex[n]); const t = texture(n, () => { tex[n] = t; f(t); }); regle(t, r); }); },
    regard(x) { if (!calme) e.tpx = x; }, actif(v) { if (v && !vivant) { vivant = true; sale = true; requestAnimationFrame(pas); } else if (!v) vivant = false; },
    pose() { e.W = e.tW; e.H = e.tH; e.vW = e.vH = 0; for (let i = 1; i <= NC; i++) e.xf[i] = nx[i]; ny.forEach((y, c) => y.forEach((v, j) => e.yf[c][j] = v)); u.uM.value = 1; sale = true; }
  };
  plan(); return api;
}

/* assemblage à queues d'aronde : quatre queues en érable, tenons en noyer */
export function joint(cv, { calme, petit }) {
  const r = rendu(cv, petit), sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 30); ambiance(r, sc, .3); r.toneMappingExposure = 1.12;
  sc.add(new T.HemisphereLight('#ffeedd', '#4b2b66', .8)); const so = new T.DirectionalLight('#ffe9cf', 4.2); so.position.set(2.2, 3.4, 3.2); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); so.shadow.radius = 5; so.shadow.normalBias = .006; so.shadow.bias = -.0004; Object.assign(so.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: .5, far: 9 }); const co = new T.DirectionalLight('#a58be8', 2.4); co.position.set(-3, 1, -1.5); sc.add(so, co);
  let sale = true, vivant = false; const f = () => sale = true, t1 = regle(texture('noyer', f), r), t2 = regle(texture('erable', f), r), mk = (t, i) => bois({ tA: { value: t }, tB: { value: t }, uM: { value: 1 }, uX: { value: new T.Vector2() }, uI: { value: i } }, false);
  const mA = mk(t1, new T.Vector4(.1, .1, 1, 3)), mB = mk(t2, new T.Vector4(.2, .3, 0, 3)); mB.customProgramCacheKey = mA.customProgramCacheKey = () => 'boisfalse';
  const n = 4, ht = 1, ep = .17, p = ht / n, a = .062, b = .088, op = { depth: ep, bevelEnabled: true, bevelThickness: .0035, bevelSize: .0035, bevelOffset: -.0035, bevelSegments: 2 }, forme = q => { const s = new T.Shape(); q.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new T.ExtrudeGeometry(s, op); };
  const q = [[-1.15, 0], [0, 0]]; for (let i = 0; i < n; i++) { const c = (i + .5) * p; q.push([0, c - a], [ep, c - b], [ep, c + b], [0, c + a]); } q.push([0, ht], [-1.15, ht]);
  const pc = m => { m.castShadow = m.receiveShadow = true; return m; }, gB = new T.Group(), gA = new T.Group(); gB.add(pc(new T.Mesh(forme(q), mB)));
  const j = .0012; for (let i = 0; i <= n; i++) { const lo = i ? (i - .5) * p : null, hi = i < n ? (i + .5) * p : null; gA.add(pc(new T.Mesh(forme([[0, i ? lo + a + j : 0], [ep, i ? lo + b + j : 0], [ep, hi !== null ? hi - b - j : ht], [0, hi !== null ? hi - a - j : ht]]), mA))); }
  const g = forme([[0, 0], [ep, 0], [ep, ht], [0, ht]]); g.scale(1, 1, 1.05 / ep); g.translate(0, 0, -1.05 + .003); gA.add(pc(new T.Mesh(g, mA)));
  const G = new T.Group(); G.add(gA, gB); G.position.set(0, -ht / 2, 0); const R = new T.Group(); R.add(G); sc.add(R);
  let o = 1, to = 1, ry = 0, try_ = 0, rx = 0, trx = 0, t0 = 0; const larg = { w: 1, h: 1 };
  function pas(t) { if (!vivant) { t0 = 0; return; } const dt = t0 ? Math.min(.05, (t - t0) / 1000) : .016, k = 1 - Math.exp(-dt * (calme ? 1e3 : 10)); t0 = t; const m = Math.abs(to - o) + Math.abs(try_ - ry) + Math.abs(trx - rx); o += (to - o) * k; ry += (try_ - ry) * k; rx += (trx - rx) * k;
    if (m > 2e-4 || sale) { gB.position.set(-o * .03, 0, o * .95); gB.rotation.z = -o * .05; R.rotation.set(.0 + rx, -.62 + ry - o * .16, 0); R.position.set(.22, 0, .1 - o * .2); r.render(sc, cam); sale = false; } requestAnimationFrame(pas); }
  return { ouvre(v) { to = v; }, regard(x, y) { try_ = x; trx = y; }, get o() { return o; }, taille(w, h2) { r.setSize(w, h2, false); cam.aspect = w / h2; const g = w > h2, d = g ? 4.7 : Math.max(4.3, 3.3 / cam.aspect); cam.setViewOffset(w, h2, g ? -w * .17 : 0, g ? h2 * .015 : h2 * .06, w, h2); cam.position.set(0, d * .36, d * .94); cam.lookAt(0, -.03, 0); cam.updateProjectionMatrix(); sale = true; }, actif(v) { if (v && !vivant) { vivant = true; sale = true; requestAnimationFrame(pas); } else if (!v) vivant = false; } };
}
