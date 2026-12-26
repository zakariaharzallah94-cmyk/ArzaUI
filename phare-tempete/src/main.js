// Point d'entrée : rendu (HDR, MSAA, bloom, étalonnage), chargement des ressources avec progression réelle,
// monde, boucle de jeu, caméras de cinématique, réglages de qualité et menus.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { makeHeightTexture, makePathTexture, buildTerrainMesh, heightAt, coastDistance, POS } from './terrain.js';
import { createOcean, waveHeight } from './ocean.js';
import { createSky, Lightning, FOG_COLOR, MOON_DIR } from './sky.js';
import { createRain } from './rain.js';
import { Structures } from './structures.js';
import { Boat, Glow } from './boat.js';
import { Beams } from './beam.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Hud } from './hud.js';
import { Game, TOTAL_TIME } from './game.js';
import { clamp, smoothstep, lerp } from './util.js';
import { niveau, cadence, regulateur, suivi, essai } from '../../bois-labbe/src/telephone.js'; // réglage automatique commun à nos jeux

/* global __MANIFEST__ */
const MANIFEST = __MANIFEST__; // [{ path, size }]

const QUALITY = {
  high: { pr: 1.5, msaa: 4, shadow: 2048, ocean: 440, rain: 9000, bloom: true, flashShadow: true },
  medium: { pr: 1.15, msaa: 2, shadow: 1024, ocean: 300, rain: 5500, bloom: true, flashShadow: false },
  low: { pr: 0.85, msaa: 0, shadow: 512, ocean: 190, rain: 2800, bloom: true, flashShadow: false },
};
// sur téléphone : scène calculée entre `depart` et `haut`, puis remontée proprement à la définition `ecran` (le régulateur choisit)
const MOBILE = { high: { depart: 1.6, haut: 2.2, ecran: 3, msaa: 4 }, medium: { depart: 1.35, haut: 1.8, ecran: 2.5, msaa: 4 }, low: { depart: 1.1, haut: 1.5, ecran: 2, msaa: 4 } };
const NOM = { bas: 'low', moyen: 'medium', haut: 'high' };

const store = {
  get(k, d) { try { const v = localStorage.getItem('phare.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('phare.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFlash: { value: 0 }, uGlare: { value: 0 }, uGrain: { value: 0.035 }, uAspect: { value: 1 }, uTL: { value: new THREE.Vector4(1, 1, 1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
uniform sampler2D tDiffuse;
uniform float uTime, uFlash, uGlare, uGrain, uAspect; uniform vec4 uTL;
varying vec2 vUv;
// remontée qui suit les contours (principe « EASU » de FidelityFX FSR 1, © AMD, licence MIT)
vec3 pr(vec2 i) { return texture2D(tDiffuse, (i + .5) * uTL.xy).rgb; } float lu(vec3 c) { return c.g + .5 * (c.r + c.b); }
void bord(inout vec2 d, inout float l, float w, float a, float b, float c, float e, float f) {
  float x = e - b, y = f - a; d += vec2(x, y) * w; float lx = clamp(abs(x) / max(max(abs(e - c), abs(c - b)), 1e-4), 0., 1.), ly = clamp(abs(y) / max(max(abs(f - c), abs(c - a)), 1e-4), 0., 1.); l += (lx * lx + ly * ly) * w; }
void prise(inout vec4 s, vec2 o, vec2 d, vec2 t, float lob, float lim, vec3 c) {
  vec2 v = vec2(dot(o, d), dot(o, vec2(-d.y, d.x))) * t; float r = min(dot(v, v), lim), b = .4 * r - 1., a = lob * r - 1.; b = 1.5625 * b * b - .5625; s += vec4(c, 1.) * (b * a * a); }
vec3 net(vec2 vUv) {
  vec2 p = vUv * uTL.zw - .5, i = floor(p), f = p - i;
  vec3 b = pr(i + vec2(0, -1)), c = pr(i + vec2(1, -1)), e = pr(i + vec2(-1, 0)), m = pr(i), g = pr(i + vec2(1, 0)), h = pr(i + vec2(2, 0)), k0 = pr(i + vec2(-1, 1)), j = pr(i + vec2(0, 1)), k = pr(i + vec2(1, 1)), l = pr(i + vec2(2, 1)), n = pr(i + vec2(0, 2)), o = pr(i + vec2(1, 2));
  float bl = lu(b), cl = lu(c), el = lu(e), ml = lu(m), gl = lu(g), hl = lu(h), il = lu(k0), jl = lu(j), kl = lu(k), ll = lu(l), nl = lu(n), ol = lu(o); vec2 d = vec2(0.); float q = 0.;
  bord(d, q, (1. - f.x) * (1. - f.y), bl, el, ml, gl, jl); bord(d, q, f.x * (1. - f.y), cl, ml, gl, hl, kl); bord(d, q, (1. - f.x) * f.y, ml, il, jl, kl, nl); bord(d, q, f.x * f.y, gl, jl, kl, ll, ol);
  float r = dot(d, d); d = r < 3e-5 ? vec2(1., 0.) : d * inversesqrt(r); q *= .5; q *= q;
  float et = 1. / max(abs(d.x), abs(d.y)), lob = .5 - .29 * q, lim = 1. / lob; vec2 t = vec2(1. + (et - 1.) * q, 1. - .5 * q); vec4 s = vec4(0.);
  prise(s, vec2(0, -1) - f, d, t, lob, lim, b); prise(s, vec2(1, -1) - f, d, t, lob, lim, c); prise(s, vec2(-1, 1) - f, d, t, lob, lim, k0); prise(s, vec2(0, 1) - f, d, t, lob, lim, j); prise(s, -f, d, t, lob, lim, m); prise(s, vec2(-1, 0) - f, d, t, lob, lim, e);
  prise(s, vec2(1, 1) - f, d, t, lob, lim, k); prise(s, vec2(2, 1) - f, d, t, lob, lim, l); prise(s, vec2(2, 0) - f, d, t, lob, lim, h); prise(s, vec2(1, 0) - f, d, t, lob, lim, g); prise(s, vec2(1, 2) - f, d, t, lob, lim, o); prise(s, vec2(0, 2) - f, d, t, lob, lim, n);
  return clamp(s.rgb / s.w, min(min(m, g), min(j, k)), max(max(m, g), max(j, k)));
}
float gh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 c = uTL.x < 0.0 ? texture2D(tDiffuse, vUv).rgb : net(vUv);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, c * vec3(0.9, 1.0, 1.1), (1.0 - smoothstep(0.0, 0.5, l)) * 0.6);
  c += vec3(0.006, 0.009, 0.013);
  vec2 d = (vUv - 0.5) * vec2(uAspect, 1.0) / max(uAspect, 1.0);
  c *= mix(0.5, 1.0, smoothstep(0.75, 0.15, length(d)));
  c += vec3(0.55, 0.62, 0.8) * uFlash * 0.05 + vec3(1.0, 0.84, 0.58) * uGlare * 0.3;
  float g = gh(vUv * 911.0 + fract(uTime * 7.31) * 37.0) + gh(vUv * 517.0 - fract(uTime * 3.17) * 71.0);
  c += (g - 1.0) * uGrain * (0.6 + 0.4 * (1.0 - l));
  gl_FragColor = vec4(c, 1.0);
}`,
};

// ---------- chargement avec progression en octets ----------
async function fetchWithProgress(path, onBytes) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} : ${res.status}`);
  if (!res.body || !res.body.getReader) { const b = await res.arrayBuffer(); onBytes(b.byteLength); return b; }
  const reader = res.body.getReader();
  const chunks = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    n += value.length;
    onBytes(value.length);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out.buffer;
}

// base64 → octets (modèles 3D livrés dans des fichiers JSON)
function base64Bytes(s) {
  const T = new Uint8Array(128);
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  for (let i = 0; i < 64; i++) T[A.charCodeAt(i)] = i;
  let n = s.length;
  while (n > 0 && s.charCodeAt(n - 1) === 61) n--;
  const out = new Uint8Array((n * 3) >> 2);
  let o = 0, i = 0;
  for (; i + 4 <= n; i += 4) {
    const v = (T[s.charCodeAt(i)] << 18) | (T[s.charCodeAt(i + 1)] << 12) | (T[s.charCodeAt(i + 2)] << 6) | T[s.charCodeAt(i + 3)];
    out[o++] = v >> 16; out[o++] = (v >> 8) & 255; out[o++] = v & 255;
  }
  if (n - i >= 2) {
    const v = (T[s.charCodeAt(i)] << 18) | (T[s.charCodeAt(i + 1)] << 12) | (n - i === 3 ? T[s.charCodeAt(i + 2)] << 6 : 0);
    out[o++] = v >> 16;
    if (n - i === 3) out[o++] = (v >> 8) & 255;
  }
  return out;
}

// Images : décodées directement en mémoire (createImageBitmap), sans URL blob: à recharger,
// pour qu'aucune règle de sécurité de la page hôte ne puisse les bloquer.
const blobOfUrl = new Map();
const createURL = URL.createObjectURL.bind(URL);
URL.createObjectURL = (o) => { const u = createURL(o); if (o instanceof Blob) blobOfUrl.set(u, o); return u; };
const memoryImageLoader = {
  isImageBitmapLoader: true,
  setCrossOrigin() { return this; }, setWithCredentials() { return this; }, setRequestHeader() { return this; },
  setPath() { return this; }, setOptions() { return this; }, setPriority() { return this; }, setCache() { return this; },
  load(url, onLoad, _onProgress, onError) {
    const b = blobOfUrl.get(url);
    if (!b) { onError?.(new Error('image introuvable : ' + url)); return; }
    createImageBitmap(b, { premultiplyAlpha: 'none' }).then((bmp) => { blobOfUrl.delete(url); onLoad(bmp); }, onError);
  },
};
async function decodeTexture(buf) {
  const blob = new Blob([buf], { type: 'image/webp' });
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
      const t = new THREE.Texture(bmp);
      t.flipY = false; // déjà retournée par createImageBitmap
      return t;
    } catch { /* ancien navigateur : chemin classique ci-dessous */ }
  }
  const url = createURL(blob);
  const img = new Image();
  img.src = url;
  await img.decode();
  return new THREE.Texture(img);
}

async function loadAssets(onProgress) {
  const total = MANIFEST.reduce((s, f) => s + f.size, 0);
  let got = 0;
  const tick = (b) => { got += b; onProgress(Math.min(got, total), total); };
  const gltf = new GLTFLoader();
  gltf.setMeshoptDecoder(MeshoptDecoder);
  if (typeof createImageBitmap === 'function') gltf.register((parser) => { parser.textureLoader = memoryImageLoader; return { name: 'phare_memory_images' }; });
  const models = {}, tex = {};
  const queue = [...MANIFEST];
  const worker = async () => {
    while (queue.length) {
      const f = queue.shift();
      const buf = await fetchWithProgress(f.path, tick);
      const name = f.path.split('/').pop().replace(/\.[^.]+$/, '');
      if (f.path.endsWith('.glb') || f.path.endsWith('.json')) {
        const bin = f.path.endsWith('.json') ? base64Bytes(JSON.parse(new TextDecoder().decode(buf)).glb).buffer : buf;
        const g = await gltf.parseAsync(bin, '');
        // verre « à transmission » : remplacé par un verre transparent simple (sinon noir dans la main,
        // et la transmission ajoute un rendu complet de la scène à chaque image)
        g.scene.traverse((o) => {
          const m = o.material;
          if (!o.isMesh || !m || !(m.transmission > 0)) return;
          o.material = new THREE.MeshStandardMaterial({
            name: m.name, map: m.map || null, color: 0xf4f1ea, roughness: 0.06, metalness: 0, transparent: true,
            opacity: 0.32, depthWrite: false, envMapIntensity: 1.6, emissive: new THREE.Color(0x2a241a),
          });
          m.dispose();
        });
        models[name] = g.scene;
      } else {
        const t = await decodeTexture(buf);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
        if (name.endsWith('_diff')) t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        tex[name] = t;
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  return { models, tex };
}

// ---------- démarrage ----------
function boot(hotData) {
  const canvas = document.getElementById('c');
  const hud = new Hud();
  const input = new Input(canvas, hud);
  hud.setTouch(input.touch);
  const sound = new Sound();
  const loadBar = document.querySelector('#loadBar i');
  const loadTxt = document.getElementById('loadTxt');
  const btnPlay = document.getElementById('btnPlay');
  const btnResume = document.getElementById('btnResume');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  } catch {
    loadTxt.textContent = 'WebGL n\'est pas disponible sur cet appareil : impossible d\'afficher le jeu.';
    return;
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = input.touch ? 1.6 : 1.25; // téléphone : souvent en plein jour, la nuit doit rester lisible
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x05080b);

  const mobile = input.touch, choix = store.get('quality', null), auto0 = mobile && !QUALITY[choix] ? NOM[niveau(renderer.getContext(), 'phare').nom] : null; // rien choisi : le téléphone décide
  if (auto0) { renderer.resetState(); if (auto0 !== 'low') essai('phare', true); }
  const rythme = mobile ? cadence() : null;
  let auto = Boolean(auto0) && !hotData.quality, qName = hotData.quality || choix || auto0 || 'high', regle = null, net = 1;
  if (!QUALITY[qName]) qName = auto0 || 'high';
  let Q = QUALITY[qName];
  let scale = 1;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(FOG_COLOR.clone(), 0.0068);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 3200);
  camera.position.set(-30, 40, 60);

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: mobile ? MOBILE[qName].msaa : Q.msaa });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.45, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);

  function resize() {
    const w = innerWidth, h = innerHeight;
    const m = mobile && MOBILE[qName], fin = m && Math.min(devicePixelRatio || 1, m.ecran), prc = m ? Math.min(net, fin) : clamp(Math.min(devicePixelRatio || 1, Q.pr) * scale, 0.5, 2);
    renderer.setPixelRatio(m ? fin : prc);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(prc);
    composer.setSize(w, h);
    camera.aspect = w / h;
    const hf = 72;
    camera.fov = clamp((2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(hf / 2)) / Math.max(camera.aspect, 1e-3)) * 180) / Math.PI, 62, 96);
    if (camera.aspect >= 1.2) camera.fov = 68;
    camera.updateProjectionMatrix();
    grade.uniforms.uAspect.value = camera.aspect;
    const L = composer.renderTarget1.width, H = composer.renderTarget1.height; if (m && prc < fin * .97) grade.uniforms.uTL.value.set(1 / L, 1 / H, L, H); else grade.uniforms.uTL.value.x = -1;
  }
  // téléphone : netteté réglée pendant la partie, qualité corrigée au lancement suivant (voir telephone.js)
  async function regler() {
    if (!mobile) return;
    const m = MOBILE[qName], fin = Math.min(devicePixelRatio || 1, m.ecran), haut = Math.min(fin, m.haut), nom = Object.keys(NOM).find((k) => NOM[k] === qName); net = Math.min(haut, m.depart); regle = null;
    const lent = await rythme > 28, suite = auto && suivi({ cle: 'phare', nom, haut, lent });
    if (MOBILE[qName] === m) regle = regulateur({ depart: net, haut, lent, appliquer(v) { net = v; resize(); }, bilan(b) { suite && suite(b); } });
  }
  addEventListener('resize', resize);
  regler(); resize();

  // ciel et éclairs dès l'écran titre
  const sky = createSky();
  scene.add(sky);
  const hemi = new THREE.HemisphereLight(0x3a4a5e, 0x0b0d0b, 1.0);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xa8bed8, 0.75);
  moon.position.copy(MOON_DIR).multiplyScalar(300);
  scene.add(moon);
  const flashLight = new THREE.DirectionalLight(0xc8d6ff, 0);
  flashLight.castShadow = Q.flashShadow;
  flashLight.shadow.mapSize.set(2048, 2048);
  Object.assign(flashLight.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 600 });
  flashLight.shadow.bias = -0.0006;
  flashLight.shadow.normalBias = 0.04;
  flashLight.shadow.autoUpdate = false;
  scene.add(flashLight, flashLight.target);

  let world = null;
  const lightning = new Lightning(scene, (delay, amp, dist) => {
    sound.thunder(delay, amp, dist);
    if (!world) return;
    if (dist < 700) world.player.lampFlicker = 0.35;
    if (dist < 500) world.player.shake = Math.max(world.player.shake, 0.4 * amp);
    if (Q.flashShadow) {
      const p = camera.position;
      flashLight.target.position.set(p.x, 0, p.z);
      flashLight.position.set(p.x + lightning.dir.x * 300, Math.max(120, lightning.dir.y * 300), p.z + lightning.dir.z * 300);
      flashLight.target.updateMatrixWorld();
      flashLight.updateMatrixWorld();
      flashLight.shadow.needsUpdate = true;
    }
  });

  let t = 0, last = performance.now(), paused = false, frameAvg = 16, tuneT = 0;
  let state = 'loading';
  let titleT = 0;

  // ---------- construction du monde ----------
  function buildWorld({ models, tex }) {
    const heightTex = makeHeightTexture();
    const pathTex = makePathTexture();
    tex.pathMask = pathTex;
    const pathData = pathTex.image.getContext('2d').getImageData(0, 0, 512, 512).data;
    const terrain = buildTerrainMesh(tex);
    scene.add(terrain);
    // reflets : le ciel capturé en carte d'environnement
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const envSky = createSky();
    envSky.material.uniforms.uTime.value = 30;
    envScene.add(envSky);
    const envRT = pmrem.fromScene(envScene, 0.02, 1, 3000);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 1.0;
    pmrem.dispose();

    const ocean = createOcean({ heightTex, normalTex: tex.waternormals, envMap: null, res: Q.ocean });
    scene.add(ocean);
    const st = new Structures(scene, tex, models);
    const rain = createRain(Q.rain, heightTex);
    scene.add(rain);
    const ru = rain.material.uniforms;
    const sh = st.shed, bh = st.boathouse;
    ru.uShelter.value[0].set(sh.cx, sh.cz, sh.W / 2 + 0.3, sh.D / 2 + 0.3);
    ru.uShelter.value[1].set(bh.cx, bh.cz, bh.W / 2 + 0.3, bh.D / 2 + 0.3);
    ru.uShelter.value[2].set(POS.cottage.x, POS.cottage.z, 5.3, 3.3);
    ru.uShelterTop.value.set(sh.y0 + sh.H + 0.4, bh.y0 + bh.H + 0.4, heightAt(POS.cottage.x, POS.cottage.z) + 6);
    ru.uLantern.value.set(st.lantern.x, st.lantern.z, st.lantern.worldFloor + 3.6, st.lantern.r + 0.05);
    const boat = new Boat(scene);
    const beams = new Beams(scene, st.dyn.lens, st.lampPos);
    const player = new Player({ camera, scene, structures: st, input, models, pathData });
    player.onStep = (s, run, side) => sound.step(s, run, side);
    const buoyGlow = new Glow(new THREE.Color(0.1, 1.25, 0.42), 0.5, { minPx: 2.6, parent: scene });
    const porchGlow = new Glow(new THREE.Color(2.2, 1.2, 0.5), 0.4, { minPx: 2, parent: scene });
    porchGlow.sprite.position.copy(st.lights.porch.position);
    const game = new Game({ scene, camera, st, player, boat, sound, hud, lightning, beams, input });
    world = { terrain, ocean, st, rain, boat, beams, player, game, buoyGlow, porchGlow, heightTex };
    // écran titre : le phare brille encore
    setLampLit(true);
    beams.level = 1;
    beams.speed = 0.63;
    game.onPause = () => pause(true);
    game.onEnd = (win) => showEnd(win);
    game.enterPlay = () => {
      setLampLit(false);
      state = 'play';
      game.state = 'play';
      player.mode = 'walk';
      player.teleport(POS.start.x, heightAt(POS.start.x, POS.start.z), POS.start.z, -1.1, 0.04);
      hud.show(true);
      setTimeout(() => { sound.radio(4); }, 900);
    };
    return world;
  }

  // ampoule et lentille allumées (écran titre) ou grillées (début de partie)
  function setLampLit(on) {
    const d = world.st.dyn;
    d.bulb.visible = true;
    d.bulbMat.color.set(on ? 0xf2eee4 : 0x1e1c1a);
    d.bulbMat.emissiveIntensity = on ? 40 : 0;
    d.lensMat.emissiveIntensity = on ? 0.8 : 0;
    world.st.lights.room.intensity = on ? 9 : 0;
  }

  function resetWorld() {
    const w = world, d = w.st.dyn;
    w.game.reset();
    w.game.cineCam = null;
    w.game.leverAnim = undefined;
    w.st.setPower(false);
    if (d.jerrycan) d.jerrycan.visible = true;
    if (d.spareBulb) d.spareBulb.visible = true;
    d.leverArm.rotation.z = 0.6;
    w.player.setCarry(null);
    w.player.lampOn = true;
    w.boat.state = 'approach';
    w.boat.flare.sprite.visible = false;
    w.boat.glows.forEach((g) => (g.level = 1));
    w.boat.setDistance(2400);
    w.boat.wreckT = 0;
    w.rain.material.uniforms.uWidth.value = 0.006;
    lightning.intensity = 1;
    hud.clearRadio();
    hud.fade(0);
  }

  // ---------- menus ----------
  const titleEl = document.getElementById('title');
  const pauseEl = document.getElementById('pause');
  const endEl = document.getElementById('end');
  function setQualityButtons() {
    document.querySelectorAll('.pill[data-q]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.q === (auto ? 'auto' : qName))));
  }
  setQualityButtons();
  document.querySelectorAll('.pill[data-q]').forEach((b) => b.addEventListener('click', () => {
    auto = b.dataset.q === 'auto';
    if (auto) { store.set('quality', null); qName = NOM[niveau(renderer.getContext(), 'phare').nom]; renderer.resetState(); } else { qName = b.dataset.q; store.set('quality', qName); }
    Q = QUALITY[qName];
    setQualityButtons();
    applyQuality();
  }));
  function applyQuality() {
    scale = 1; regler();
    rt.samples = composer.renderTarget1.samples = composer.renderTarget2.samples = mobile ? MOBILE[qName].msaa : Q.msaa;
    composer.renderTarget1.dispose();
    composer.renderTarget2.dispose();
    bloom.enabled = Q.bloom;
    flashLight.castShadow = Q.flashShadow;
    if (world) {
      world.player.spot.shadow.mapSize.set(Q.shadow, Q.shadow);
      world.player.spot.shadow.map?.dispose();
      world.player.spot.shadow.map = null;
      world.ocean.userData.setRes(Q.ocean);
      world.rain.userData.setCount(Q.rain);
    }
    resize();
  }

  function startGame(resume) {
    sound.start();
    input.enabled = true;
    input.requestLock();
    titleEl.hidden = true;
    endEl.hidden = true;
    pauseEl.hidden = true;
    resetWorld();
    if (resume && hotData.game) {
      world.game.state = 'play';
      state = 'play';
      setLampLit(false);
      world.beams.level = 0;
      world.beams.speed = 0;
      hud.show(true);
      world.game.restore(hotData.game);
      hotData.game = null;
    } else {
      state = 'intro';
      world.game.startIntro();
      setLampLit(true);
    }
  }
  btnPlay.addEventListener('click', () => startGame(false));
  btnResume.addEventListener('click', () => startGame(true));

  function pause(on) {
    if (on && state !== 'play') return;
    paused = on;
    pauseEl.hidden = !on;
    if (on) { input.releaseLock(); sound.suspend(); } else { sound.resume(); input.requestLock(); last = performance.now(); }
  }
  document.getElementById('btnContinue').addEventListener('click', () => pause(false));
  document.getElementById('btnRestart').addEventListener('click', () => { pause(false); startGame(false); });
  const btnMute = document.getElementById('btnMute');
  btnMute.addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    btnMute.setAttribute('aria-pressed', String(sound.muted));
    btnMute.textContent = sound.muted ? 'Remettre le son' : 'Couper le son';
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !paused) pause(true); });

  function showEnd(win) {
    const g = world.game;
    state = 'end';
    input.releaseLock();
    endEl.hidden = false;
    endEl.className = 'screen ' + (win ? 'win' : 'lose');
    const rem = Math.max(0, Math.round(g.remainingAtWin ?? 0));
    const used = TOTAL_TIME - rem;
    const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    let best = store.get('best', null);
    if (win && (best === null || used < best)) { best = used; store.set('best', used); }
    document.getElementById('endKicker').textContent = win ? 'Le feu de Kerlé brille à nouveau' : 'Roches de l\'Ouest · 23 h 52';
    document.getElementById('endTitle').textContent = win ? 'Équipage sauvé' : 'Naufrage';
    document.getElementById('endMsg').textContent = win
      ? `Le Marie-Jeanne a vu ton feu à ${(g.boat.dist / 1000).toFixed(2).replace('.', ',')} km du récif et a viré de bord. Ses cinq marins rentreront au port.`
      : 'Le chalutier s\'est échoué sur le récif. Les secours partent de la côte… Il fallait rallumer le feu plus vite.';
    const stars = win ? g.rating() : 0;
    document.getElementById('endStars').innerHTML = win ? '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i>' : '';
    const stats = document.getElementById('endStats');
    stats.innerHTML = '';
    const add = (v, l) => { const d = document.createElement('div'); d.className = 'stat'; const b = document.createElement('b'); b.textContent = v; const s = document.createElement('span'); s.textContent = l; d.append(b, s); stats.append(d); };
    if (win) { add(fmt(used), 'ton temps'); add(fmt(rem), 'marge'); if (best !== null) add(fmt(best), 'record'); }
    document.getElementById('btnExplore').hidden = !win;
    hud.show(false);
  }
  document.getElementById('btnAgain').addEventListener('click', () => startGame(false));
  document.getElementById('btnExplore').addEventListener('click', () => {
    endEl.hidden = true;
    state = 'free';
    world.game.state = 'free';
    world.game.cine = null;
    world.game.cineCam = null;
    world.player.mode = world.game.flags.inLantern ? 'lantern' : 'walk';
    input.enabled = true;
    input.requestLock();
    hud.show(true);
    document.getElementById('boatCard').hidden = true;
    hud.objective('Le feu brille. La tempête se calme… Promène-toi sur l\'île.', 0, 0);
    lightning.intensity = 0.35;
  });

  // sauvegarde pour la mise à jour à chaud de la page
  window.claude?.hot?.snapshot?.(() => ({
    quality: qName,
    game: world && state === 'play' && !world.game.won && !world.game.lost && !world.game.cine ? world.game.snapshot() : null,
  }));

  // ---------- caméras ----------
  const tmpV = new THREE.Vector3();
  function titleCamera(tt) {
    const a = 2.2 + tt * 0.045;
    const L = POS.lighthouse;
    const r = 86;
    const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r;
    const y = Math.max(heightAt(x, z), waveHeight(x, z, t)) + 18 + Math.sin(tt * 0.2) * 4;
    camera.position.set(x, y, z);
    camera.lookAt(L.x - 8, 24, L.z);
  }

  function cineCamera(g) {
    const c = g.cineCam, k = t - c.t0;
    const L = POS.lighthouse;
    if (c.kind === 'win') {
      if (k < 5.2) {
        const x = 4 + k * 0.6, z = 6 - k * 0.3;
        camera.position.set(x, heightAt(x, z) + 1.8, z);
        camera.lookAt(L.x, 26 + k * 0.6, L.z);
      } else {
        const y = world.st.lantern.worldFloor - 0.5;
        camera.position.set(L.x - 4.2, y, L.z + 0.6 - (k - 5.2) * 0.1);
        tmpV.copy(world.boat.pos).setY(4);
        camera.lookAt(tmpV.lerp(new THREE.Vector3(-60, 0, -40), 0.3));
      }
    } else if (c.kind === 'lose') {
      const x = -60, z = -12 + k * 0.15;
      camera.position.set(x, heightAt(x, z) + 2.6, z);
      tmpV.copy(world.boat.pos).setY(1.5);
      camera.lookAt(tmpV);
    }
  }

  // ---------- boucle ----------
  const listener = { position: new THREE.Vector3(), forward: new THREE.Vector3() };
  let coastT = 0, coast = 40;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; const reel = now - last;
    last = now;
    frameAvg = lerp(frameAvg, dt * 1000, 0.05);
    dt = Math.min(dt, 0.05);
    if (paused) return;
    t += dt;
    step(dt);
    composer.render(dt);
    // résolution dynamique : vise ~45 images/s au minimum
    if (mobile) { if (state !== 'loading') regle?.(reel); return; }
    tuneT += dt;
    if (tuneT > 2.5 && state !== 'loading') {
      tuneT = 0;
      if (frameAvg > 25 && scale > 0.6) { scale = Math.max(0.6, scale - 0.1); resize(); } else if (frameAvg < 15 && scale < 1) { scale = Math.min(1, scale + 0.05); resize(); }
    }
  }

  function step(dt) {
    const su = sky.material.uniforms;
    su.uTime.value = t;
    lightning.update(t, dt, camera.position);
    const fl = lightning.flash;
    su.uFlash.value = fl;
    su.uFlashDir.value.copy(lightning.dir);
    flashLight.intensity = fl * 5.5;
    hemi.intensity = 1.0 + fl * 2.5;
    scene.fog.color.copy(FOG_COLOR).lerp(new THREE.Color(0x3a4658), clamp(fl * 0.6, 0, 1));
    su.uHorizon.value.copy(scene.fog.color);
    scene.environmentIntensity = 1.0 + fl * 9;
    grade.uniforms.uTime.value = t;
    grade.uniforms.uFlash.value = fl;
    if (!world) return;
    const w = world, g = w.game;
    const ou = w.ocean.userData.uniforms;
    ou.uTime.value = t;
    ou.uFlash.value = fl;
    const ru = w.rain.material.uniforms;
    ru.uTime.value = t;
    ru.uFlash.value = fl;

    if (state === 'title') {
      titleT += dt;
      titleCamera(titleT);
    } else if (state === 'intro') {
      titleT += dt;
      titleCamera(titleT);
      g.update(dt, t);
    } else if (state === 'play' || state === 'free' || state === 'end') {
      if (g.cineCam) cineCamera(g);
      else w.player.update(dt, t);
      g.update(dt, t);
    }
    // monde animé
    w.boat.update(t, dt, camera, innerHeight);
    w.beams.update(t, dt, camera);
    grade.uniforms.uGlare.value = w.beams.facing;
    ou.uGlow.value = w.beams.level * 0.15;
    const b = w.st.dyn.buoyBase;
    if (w.st.dyn.buoy) {
      w.st.dyn.buoy.position.y = b.y + waveHeight(b.x, b.z, t) * 0.9;
      w.st.dyn.buoy.rotation.set(Math.sin(t * 0.9) * 0.12, 0, Math.cos(t * 0.7) * 0.1);
      w.buoyGlow.sprite.position.set(b.x, w.st.dyn.buoy.position.y + 2.45, b.z);
      w.buoyGlow.level = (t % 4) < 0.6 ? 1 : 0.0;
      if (w.st.dyn.buoyLamp) w.st.dyn.buoyLamp.emissiveIntensity = w.buoyGlow.level * 3;
      w.buoyGlow.update(camera, innerHeight);
    }
    w.porchGlow.level = 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 7.1);
    w.porchGlow.update(camera, innerHeight);
    w.st.lights.porch.intensity = 1.6 * w.porchGlow.level;
    // pluie : suit la caméra, s'éclaire dans la lampe
    const p = w.player;
    ru.uCam.value.copy(camera.position);
    ru.uFlPos.value.copy(p.spot.position);
    ru.uFlDir.value.subVectors(p.spot.target.position, p.spot.position).normalize();
    ru.uFlOn.value = state === 'play' || state === 'free' ? (p.lampOn ? 1 : 0) : 0;
    ru.uGlow.value = w.beams.level * 0.4;
    p.spot.visible = state === 'play' || state === 'free' || state === 'end';
    p.view.visible = !g.cineCam && (state === 'play' || state === 'free');
    // son
    listener.position.copy(camera.position);
    camera.getWorldDirection(listener.forward);
    coastT -= dt;
    if (coastT < 0) { coastT = 0.5; coast = coastDistance(camera.position.x, camera.position.z) + Math.max(0, camera.position.y - 12) * 0.5; }
    sound.update(dt, {
      listener, inside: state === 'title' ? null : p.inside, storm: state === 'free' ? 0.6 : 1, coast,
      tension: g.tension || 0, genOn: g.flags.power, genPos: w.st.points.generator,
    });
    hud.update(dt);
  }

  // ---------- chargement ----------
  requestAnimationFrame(frame);
  const fmtMB = (b) => (b / 1048576).toFixed(1).replace('.', ',');
  loadAssets((got, total) => {
    loadBar.style.width = ((got / total) * 100).toFixed(1) + '%';
    loadTxt.textContent = `Chargement de l'île… ${fmtMB(got)} / ${fmtMB(total)} Mo`;
  }).then(async (assets) => {
    loadTxt.textContent = 'Préparation des falaises et de la mer…';
    await new Promise((r) => setTimeout(r, 30));
    buildWorld(assets);
    state = 'title';
    try { await renderer.compileAsync(scene, camera); } catch { /* compilation au premier rendu */ }
    document.getElementById('load').hidden = true;
    btnPlay.hidden = false;
    if (hotData.game) btnResume.hidden = false;
    window.__phare.ready = true;
  }).catch((e) => {
    loadTxt.textContent = 'Le chargement a échoué : ' + e.message + '. Recharge la page.';
  });

  // accès de test (captures d'écran automatiques)
  window.__phare = {
    ready: false,
    get world() { return world; },
    get state() { return state; },
    set state(s) { state = s; },
    camera, scene, renderer, lightning, sound, hud,
    setView(x, y, z, yaw, pitch) {
      state = 'play';
      world.game.state = 'play';
      world.player.mode = 'walk';
      world.player.teleport(x, y ?? heightAt(x, z), z, yaw, pitch);
    },
    advance(secs, fps = 30) { for (let i = 0; i < secs * fps; i++) { t += 1 / fps; step(1 / fps); } },
    render() { composer.render(0.016); },
    pause(p) { paused = p; },
    startGame,
    setLampLit: (on) => setLampLit(on),
  };
}

function start(data) {
  try { boot(data || {}); } catch (e) {
    const el = document.getElementById('loadTxt');
    if (el) el.textContent = 'Erreur au démarrage : ' + e.message;
    throw e;
  }
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
