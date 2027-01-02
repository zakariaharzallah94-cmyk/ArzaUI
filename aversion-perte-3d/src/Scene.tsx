import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayV2, LookV2, PoseV2, v } from './components/ClayV2';
import { CameraRig, Shadowed, WaitForEffects } from './common';
import { Balance, Coin, Gold } from './props';
import {
  A_CTA,
  BAL_ARM,
  BAL_AT,
  BAL_HANG,
  BAL_IN,
  BAL_PIVOT,
  BAL_RIM,
  COIN_R,
  CTA_HEAD,
  DROP,
  HEIGHT,
  HERO_AT,
  HERO_HEAD,
  KEY,
  P,
  SMALL_R,
  TOSS,
  WIDTH,
  Vec3,
  balanceDrop,
  balanceTilt,
  cameraVideo,
  coinAir,
  coinFall,
  coinFlip,
  dropOffset,
  dropVisible,
  heroRot,
  lerp,
  popAt,
  project,
  setAt,
  shotAt,
  warp,
  weightLift,
  window01,
} from './timeline';

RectAreaLightUniformsLib.init();

/*
 * « L'aversion à la perte » — studio premium (Indigo Pop).
 * Le héros (sweat menthe) a lancé une pièce géante : PILE +15 € / FACE −10 € (écrits dans la pièce 3D).
 * Derrière lui, une balance à plateaux dorée : +10 € à gauche, −10 € à droite… puis un poids « ×2 » s'abat sur la perte.
 * Lumières d'histoire : rouge quand la perte écrase la balance, menthe quand l'équilibre revient.
 */

const col = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(Math.max(t, 0), 1));
type V = THREE.Vector3;

/* -------------------------------------------------------------------------- */
/*  Post-traitement                                                             */
/* -------------------------------------------------------------------------- */

const Effects: React.FC<{ eve: number }> = ({ eve }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus, range } = cameraVideo(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.5} distanceFalloff={0.8} intensity={1.5} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range ?? 1.5} bokehScale={2.4} resolutionScale={0.5} />
      <Bloom intensity={0.55 + 0.25 * eve} luminanceThreshold={0.78 - 0.1 * eve} luminanceSmoothing={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
      <Vignette offset={0.32} darkness={0.4} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le studio                                                                    */
/* -------------------------------------------------------------------------- */

const useCyclo = () =>
  useMemo(() => {
    const prof: [number, number][] = [];
    for (let z = 10; z > -2; z -= 0.5) prof.push([0, z]);
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * (Math.PI / 2);
      prof.push([3.2 - 3.2 * Math.cos(t), -2 - 3.2 * Math.sin(t)]);
    }
    for (let y = 3.7; y <= 16; y += 0.6) prof.push([y, -5.2]);
    const W = 40;
    const pos: number[] = [];
    const idx: number[] = [];
    prof.forEach(([y, z]) => pos.push(-W / 2, y, z, W / 2, y, z));
    for (let i = 0; i < prof.length - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);

const GLOW_VERT = /* glsl */ `
varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor; uniform vec3 uCenter; uniform float uRadius; uniform float uOpacity;
varying vec3 vW;
void main() {
  float d = distance(vW * vec3(1.0, 0.8, 1.0), uCenter * vec3(1.0, 0.8, 1.0));
  float a = uOpacity * pow(1.0 - smoothstep(0.0, uRadius, d), 1.6);
  gl_FragColor = vec4(uColor, a);
}`;
const useGlowMat = () =>
  useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GLOW_VERT,
        fragmentShader: GLOW_FRAG,
        uniforms: { uColor: { value: new THREE.Color(P.halo) }, uCenter: { value: new THREE.Vector3(0, 2.3, -5.2) }, uRadius: { value: 5.6 }, uOpacity: { value: 0.75 } },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide,
      }),
    [],
  );

const Glossy: React.FC<{ color: string; glow?: number }> = ({ color, glow = 0.2 }) => (
  <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} metalness={0.05} />
);

/** Formes « motion design » qui flottent : pièces dorées et billes aux couleurs de la palette. */
const FLOAT_AT: Vec3[] = [
  [-1.7, 1.95, -1.6],
  [1.75, 2.45, -1.4],
  [1.55, 0.7, -0.4],
  [-1.3, 0.85, -0.4],
  [-1.75, 1.45, -2.0],
  [2.0, 1.45, -2.2],
];
const Floaters: React.FC<{ f: number; vf: number }> = ({ f, vf }) => {
  const bob = (k: number) => 0.07 * Math.sin(f * 0.045 + k * 1.7);
  const pop = (k: number) => {
    const p = project(FLOAT_AT[k], vf);
    const x = p.x / WIDTH;
    const head = project(setAt(vf) === 'cta' ? CTA_HEAD : HERO_HEAD, vf);
    const nearHead = Math.hypot(p.x - head.x, p.y - head.y) / WIDTH;
    const clear =
      lerp(p.y / HEIGHT, [0.22, 0.3], [0, 1], null) *
      lerp(x, [0.05, 0.12], [0, 1], null) *
      lerp(x, [0.8, 0.86], [1, 0], null) *
      lerp(p.y / HEIGHT, [0.7, 0.76], [1, 0], null) *
      lerp(nearHead, [0.36, 0.44], [0, 1], null);
    return popAt(f, 2 + k * 4, 18) * clear;
  };
  const at = (k: number): Vec3 => [FLOAT_AT[k][0], FLOAT_AT[k][1] + bob(k), FLOAT_AT[k][2]];
  return (
    <>
      <mesh position={at(0)} rotation={[1.2 + 0.3 * Math.sin(f * 0.03), f * 0.02, 0.4]} scale={pop(0)}>
        <cylinderGeometry args={[0.11, 0.11, 0.025, 40]} />
        <Gold glow={0.22} />
      </mesh>
      <mesh position={at(1)} rotation={[0.9, f * 0.018, 0.9]} scale={pop(1)}>
        <cylinderGeometry args={[0.09, 0.09, 0.02, 40]} />
        <Gold glow={0.22} />
      </mesh>
      <mesh position={at(2)} scale={pop(2)}>
        <sphereGeometry args={[0.11, 32, 24]} />
        <Glossy color={P.accent3} />
      </mesh>
      <mesh position={at(3)} scale={pop(3)}>
        <sphereGeometry args={[0.07, 32, 24]} />
        <Glossy color={P.accent2} />
      </mesh>
      <mesh position={at(4)} rotation={[1.4, 0.5 + f * 0.012, 0.2]} scale={pop(4)}>
        <cylinderGeometry args={[0.1, 0.1, 0.022, 40]} />
        <Gold glow={0.22} />
      </mesh>
      <mesh position={at(5)} rotation={[0.6, f * 0.012, 0.3]} scale={pop(5)}>
        <boxGeometry args={[0.18, 0.18, 0.18]} />
        <Glossy color={P.accent} />
      </mesh>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Textures dessinées : faces des pièces, étiquette du poids « ×2 »             */
/* -------------------------------------------------------------------------- */

const FONT = 'Outfit, Inter, sans-serif';
const useCoinTex = (label: string, value: string, ink: string) =>
  useMemo(() => {
    const N = 512;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(N * 0.4, N * 0.36, 10, N / 2, N / 2, N / 2);
    g.addColorStop(0, '#ffe39a');
    g.addColorStop(0.62, '#eeb948');
    g.addColorStop(1, '#b77b22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, N, N);
    ctx.strokeStyle = '#b07420';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(N / 2, N / 2, N / 2 - 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(176,116,32,0.85)';
    for (let k = 0; k < 56; k++) {
      const a = (k / 56) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(N / 2 + Math.cos(a) * (N / 2 - 46), N / 2 + Math.sin(a) * (N / 2 - 46), 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (label) {
      ctx.fillStyle = '#8a5a12';
      ctx.font = `900 60px ${FONT}`;
      ctx.fillText(label, N / 2, N * 0.29);
    }
    let size = 176;
    ctx.font = `900 ${size}px ${FONT}`;
    const w = ctx.measureText(value).width;
    if (w > 370) {
      size = Math.floor((size * 370) / w);
      ctx.font = `900 ${size}px ${FONT}`;
    }
    const y = label ? N * 0.58 : N * 0.52;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 16;
    ctx.strokeText(value, N / 2, y);
    ctx.fillStyle = ink;
    ctx.fillText(value, N / 2, y);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [label, value, ink]);

const useWeightTex = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 150px ${FONT}`;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#7a1020';
    ctx.lineWidth = 14;
    ctx.strokeText('×2', 128, 136);
    ctx.fillStyle = '#ffd84d';
    ctx.fillText('×2', 128, 136);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

const GREEN = '#067a4e';
const RED = '#c4122f';

/* -------------------------------------------------------------------------- */
/*  Les objets de l'histoire                                                     */
/* -------------------------------------------------------------------------- */

/** Le poids en fonte « ×2 » (tronc de pyramide + anse). Base à y = −0,08. */
const Weight: React.FC<{ tex: THREE.Texture; glow: number }> = ({ tex, glow }) => (
  <group>
    <mesh rotation={[0, Math.PI / 4, 0]} castShadow>
      <cylinderGeometry args={[0.09, 0.13, 0.16, 4, 1]} />
      <meshPhysicalMaterial color="#2a2f5e" metalness={0.6} roughness={0.4} clearcoat={0.4} clearcoatRoughness={0.3} emissive="#ff2a3d" emissiveIntensity={glow} flatShading />
    </mesh>
    <mesh position={[0, 0.112, 0]} castShadow>
      <torusGeometry args={[0.04, 0.013, 10, 28]} />
      <meshPhysicalMaterial color="#2a2f5e" metalness={0.6} roughness={0.35} emissive="#ff2a3d" emissiveIntensity={glow} />
    </mesh>
    <mesh position={[0, 0.002, 0.08]} rotation={[-0.176, 0, 0]}>
      <planeGeometry args={[0.15, 0.15]} />
      <meshStandardMaterial map={tex} transparent roughness={0.4} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.45} depthWrite={false} />
    </mesh>
  </group>
);

/** Fond d'un plateau (rayon BAL_RIM) : hauteur de la coupe à la distance x du centre (rebord à y = 0). */
const PAN_R = BAL_RIM / Math.sin(Math.PI * 0.25);
const bowlY = (x: number) => BAL_RIM - Math.sqrt(PAN_R * PAN_R - x * x);

/** Une pièce qui tombe dans un plateau, debout, légèrement penchée en arrière (lisible de face). */
const PanCoin: React.FC<{ f: number; at: number; x: number; z: number; rz: number; tex: THREE.Texture; glow?: number }> = ({ f, at, x, z, rz, tex, glow = 0.12 }) => {
  if (!dropVisible(f, at)) return null;
  const y = bowlY(x) + SMALL_R * 0.96 + dropOffset(f, at);
  const wob = f < at ? 0.3 * Math.sin((f - at) * 0.9) : 0.07 * Math.exp(-(f - at) / 5) * Math.sin((f - at) * 1.6);
  return (
    <group position={[x, y, z]} rotation={[-0.2, 0, rz + wob]}>
      <Coin r={SMALL_R} h={0.024} front={tex} back={tex} light={0.12} glow={glow} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Poses                                                                       */
/* -------------------------------------------------------------------------- */

const blinkAt = (f: number, seed: number) => {
  const t = (Math.floor(f) + seed) % 72;
  return t < 4 ? Math.sin((t / 4) * Math.PI) : 0;
};
/** Repère du héros → monde (rotation autour de Y). */
const toWorld = (p: V, at: Vec3, rot: number): Vec3 => [at[0] + p.x * Math.cos(rot) + p.z * Math.sin(rot), at[1] + p.y, at[2] - p.x * Math.sin(rot) + p.z * Math.cos(rot)];

/** La pièce tenue : au-dessus de la main, un peu devant. */
const HELD = v(0, 0.12, 0.05);

/**
 * Le héros : main ouverte sous la pièce qui tourne (tenté), hésite, la rattrape et refuse d'un geste, la regarde
 * (« gagnant ? ») ; grimace quand la perte écrase la balance ; réfléchit (main au menton), se tapote la tempe.
 */
const poseHero = (f: number): PoseV2 => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  const tempt = 1 - lerp(f, [KEY.dix - 6, KEY.dix + 2], [0, 1]);
  const worry = window01(f, KEY.dix - 4, KEY.dix + 4, KEY.refusent - 6, KEY.refusent);
  const open = 1 - lerp(f, [KEY.refusent - 8, KEY.refusent - 3], [0, 1]);
  const nope = window01(f, KEY.refusent - 3, KEY.refusent + 5, KEY.gagnant - 9, KEY.gagnant - 3);
  const look = window01(f, KEY.gagnant - 7, KEY.gagnant + 1, KEY.c3 + 4, KEY.c3 + 12);
  const flinch = window01(f, KEY.deux - 1, KEY.deux + 4, KEY.aversion - 4, KEY.aversion + 6);
  const knowing = window01(f, KEY.aversion - 2, KEY.aversion + 8, KEY.c6 - 8, KEY.c6);
  const think = window01(f, KEY.c6 - 4, KEY.c6 + 6, KEY.demande - 6, KEY.demande);
  const tap = window01(f, KEY.demande - 4, KEY.demande + 4, KEY.peur + 4, KEY.peur + 12);
  const shake = nope * 0.2 * Math.sin((f - KEY.refusent) * 0.55);
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  // la main droite (côté +x) : ouverte sous la pièce, puis la tient (à hauteur de poitrine), puis le long du corps
  const rOpen = v(0.3, 1.27 - 0.08 * lerp(f, [KEY.joues, KEY.refusent - 4], [0, 1]), 0.3);
  const rCatch = v(0.3, 1.16, 0.32); // la pièce tombe à côté du visage, pas devant
  const rShow = v(0.18, 1.12, 0.32);
  const rCarry = v(0.27, 0.86 + 0.01 * breathe, 0.06);
  let rHand = rCatch.clone().lerp(rOpen, open);
  rHand = rHand.lerp(rShow, lerp(f, [KEY.refusent + 2, KEY.refusent + 12], [0, 1]));
  rHand = rHand.lerp(rCarry, lerp(f, [KEY.c3 + 4, KEY.c3 + 14], [0, 1]));
  lHand = lHand.lerp(v(-0.33, 1.48, 0.3), nope);
  lHand = lHand.lerp(v(-0.2, 1.3, 0.3), flinch);
  lHand = lHand.lerp(v(-0.36, 1.0, 0.22), knowing);
  lHand = lHand.lerp(v(-0.06, 1.47, 0.2), think);
  lHand = lHand.lerp(v(-0.2, 1.69 + 0.016 * Math.sin(f * 0.9), 0.1), tap);
  // il regarde la pièce en l'air (à sa gauche, +x, au-dessus), puis dans sa main
  const upAtCoin = Math.max(tempt, worry) * (1 - nope);
  return {
    lHand,
    rHand,
    lean: 0.02 - 0.07 * flinch + 0.03 * look,
    headPitch: -0.22 * upAtCoin + 0.26 * look - 0.04 * flinch + 0.05 * think,
    headYaw: -0.34 * upAtCoin - 0.28 * look + 0.3 * flinch + shake + 0.08 * tap,
    headRoll: 0.06 * tempt + 0.1 * think - 0.12 * flinch,
    gaze: [-0.38 * upAtCoin - 0.3 * look + 0.15 * think, 0.42 * upAtCoin - 0.42 * look + 0.32 * think],
    blink: Math.max(blinkAt(f, 11) * (1 - flinch), 0.9 * flinch, 0.25 * nope),
    brows: 0.45 * tempt + 0.75 * worry + 0.15 * nope + 0.85 * look - 0.65 * flinch + 0.35 * knowing + 0.3 * think + 0.55 * tap,
    smile: 0.45 * tempt - 0.3 * worry - 0.15 * nope + 0.05 * look - 0.95 * flinch + 0.3 * knowing + 0.05 * think + 0.3 * tap,
    mouthOpen: 0.1 * tempt + 0.06 * worry + 0.25 * look + 0.1 * flinch,
    breathe,
  };
};

/** Fin : debout, face à nous, la pièce montrée ; il salue, montre les boutons, puis relance la pièce. */
const poseCta = (f: number): PoseV2 => {
  const wave = window01(f, KEY.cta + 2, KEY.cta + 8, KEY.cta + 40, KEY.cta + 48);
  const point = window01(f, KEY.cta + 44, KEY.cta + 54, 9000, 9001);
  const toss = window01(f, TOSS - 5, TOSS, TOSS + 3, TOSS + 12);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  let rHand = v(0.45, 1.36, 0.2);
  lHand = lHand.lerp(v(-0.32 - 0.06 * Math.sin(f * 0.5), 1.58, 0.12), wave);
  lHand = lHand.lerp(v(-0.16, 1.2, 0.42), point);
  rHand = rHand.lerp(v(0.4, 1.56, 0.24), toss);
  return { lHand, rHand, lean: 0.02, headPitch: 0.04 - 0.1 * toss, headYaw: 0.05 * Math.sin(f * 0.04), headRoll: 0.04, gaze: [0, 0.05 + 0.3 * toss], blink: blinkAt(f, 5), brows: 0.35 + 0.2 * toss, smile: 0.85, mouthOpen: 0.1 * toss, breathe };
};

/** La pièce du pari : position, retournement (autour de son axe horizontal), elle fait toujours face à la caméra. */
const coinState = (f: number, vf: number): { pos: Vec3; flip: number; yaw: number; scale: number } => {
  let pos: Vec3;
  let flip = coinFlip(f);
  let scale = 0.75;
  if (setAt(vf) === 'cta') {
    const base = toWorld(poseCta(Math.min(f, TOSS)).rHand.clone().add(HELD), A_CTA, 0);
    const u = Math.min(Math.max((f - TOSS) / 26, 0), 1);
    pos = [base[0] - 0.05 * u, base[1] + 0.55 * (1 - (1 - u) * (1 - u)), base[2] + 0.08 * u];
    flip = -Math.PI * 3.3 * u * (0.6 + 0.4 * u);
    scale = 0.75 + 0.25 * u;
  } else {
    const held = toWorld(poseHero(f).rHand.clone().add(HELD), HERO_AT, heroRot(f));
    if (f < KEY.joues + 4) {
      pos = coinAir(f);
      scale = 1;
    } else if (f < KEY.refusent - 4) {
      const k = coinFall(f);
      const a = coinAir(f);
      scale = 1 - 0.25 * k;
      pos = [a[0] + (held[0] - a[0]) * k, a[1] + (held[1] - a[1]) * k, a[2] + (held[2] - a[2]) * k];
    } else pos = held;
    if (f >= KEY.c3 + 4) scale = 0; // rangée dans sa poche (hors champ, pendant le plan large de la balance)
  }
  const cam = cameraVideo(vf).pos;
  return { pos, flip, scale, yaw: Math.atan2(cam[0] - pos[0], cam[2] - pos[2]) };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

const LOOK_HERO: LookV2 = { skin: P.skin, hair: P.hair, hoodie: '#5ff2c8', pants: '#26305a', shoe: '#fbfaf7', accent: '#ffd166' };

export const Scene: React.FC = () => {
  const vf = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = warp(vf);
  const cta = setAt(vf) === 'cta';
  const cyclo = useCyclo();
  const glowMat = useGlowMat();
  const pile = useCoinTex('PILE', '+15 €', GREEN);
  const faceT = useCoinTex('FACE', '−10 €', RED);
  const gainT = useCoinTex('', '+10 €', GREEN);
  const lossT = useCoinTex('', '−10 €', RED);
  const weightT = useWeightTex();

  // lumières d'histoire : rouge (la perte écrase), menthe (l'équilibre, puis le gain l'emporte)
  const slam = f >= DROP.x2 ? Math.exp(-(f - DROP.x2) / 7) : 0;
  const fear = window01(f, KEY.mauvais - 2, KEY.mauvais + 8, DROP.lift + 2, DROP.lift + 14);
  const redK = Math.max(window01(f, DROP.x2 - 1, DROP.x2 + 3, DROP.gain2 - 2, DROP.gain2 + 10), 0.9 * fear);
  const mintK = Math.max(
    0.6 * window01(f, DROP.gain1 - 1, DROP.gain1 + 3, DROP.loss - 2, DROP.loss + 6),
    window01(f, DROP.gain2 - 1, DROP.gain2 + 4, KEY.c6 - 4, KEY.c6 + 8),
    window01(f, DROP.lift + 6, DROP.lift + 16, 99999, 100000),
  );
  const halo = col(P.halo, '#ff6f8e', 0.42 * redK * (cta ? 0 : 1)).lerp(new THREE.Color('#7ff5d6'), 0.28 * mintK * (cta ? 0 : 1));
  glowMat.uniforms.uColor.value.copy(halo);
  glowMat.uniforms.uOpacity.value = 0.8;

  const coin = coinState(f, vf);
  const tilt = balanceTilt(f);
  const lift = weightLift(f);
  const wGlow = 0.02 + 0.4 * slam + fear * (0.12 + 0.06 * Math.sin(f * 0.9));
  const tremble = fear * 0.006 * Math.sin(f * 2.1);

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 200, position: [0, 1.5, 3] }} gl={{ antialias: true }} dpr={1} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[P.bg]} />
      <fog attach="fog" args={[P.bgTop, 9, 26]} />
      <mesh geometry={cyclo} material={glowMat} renderOrder={1} />
      <mesh geometry={cyclo} receiveShadow>
        <meshStandardMaterial color={P.bg} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Éclairage de photo produit : softbox chaude, grand panneau de face, contre-jours */}
      <hemisphereLight args={['#8a7cff', '#1d1660', 0.8]} />
      <spotLight position={[-2.6, 4.6, 3.2]} angle={0.6} penumbra={1} intensity={70} distance={14} decay={1.6} color={P.key} target-position={[0, 1, 0]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.015} shadow-radius={8} />
      <rectAreaLight position={[1.8, 1.9, 2.8]} width={2.6} height={2.4} intensity={3.0} color={P.fill} onUpdate={(l) => l.lookAt(0, 1.2, 0)} />
      <spotLight position={[2.4, 2.8, -2.2]} angle={0.6} penumbra={1} intensity={30} distance={8} decay={1.6} color={P.rim} target-position={[0.6, 1.3, -0.5]} />
      <spotLight position={[-2.4, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={20} distance={8} decay={1.6} color={P.rim} target-position={[-0.6, 1.2, 0]} />
      <spotLight position={[0, 0.6, -1.4]} angle={0.75} penumbra={1} intensity={45} distance={10} decay={1.4} color={P.fill} target-position={[0, 2.4, -5.2]} />
      {/* lumières d'histoire sur les plateaux */}
      {!cta ? (
        <>
          <pointLight position={[BAL_AT[0] + BAL_ARM + 0.15, 1.05, BAL_AT[2] + 0.85]} color="#ff3b4e" intensity={3.4 * redK + 2.5 * slam} distance={2.6} decay={2} />
          <pointLight position={[BAL_AT[0] - BAL_ARM - 0.15, 1.05, BAL_AT[2] + 0.85]} color="#5ff2c8" intensity={2.8 * mintK} distance={2.6} decay={2} />
        </>
      ) : null}
      {/* douce lumière de face (réduite à la fin : le visage restait pâle) */}
      <pointLight position={cta ? [0, 1.85, 1.0] : [HERO_AT[0] - 0.15, 1.8, HERO_AT[2] + 0.8]} color="#ffd2b0" intensity={cta ? 1.3 : 2.0} distance={4} decay={2} />

      <Shadowed>
        {!cta ? (
          <>
            {/* estrade ronde sous la balance */}
            <mesh position={[BAL_AT[0], 0.015, BAL_AT[2]]} receiveShadow>
              <cylinderGeometry args={[0.62, 0.64, 0.03, 64]} />
              <meshPhysicalMaterial color="#3b2cc0" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.25} />
            </mesh>
            <mesh position={[BAL_AT[0], 0.031, BAL_AT[2]]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.6, 0.012, 10, 72]} />
              <Gold glow={0.2} />
            </mesh>
            <group position={[BAL_AT[0], BAL_AT[1] + balanceDrop(f), BAL_AT[2]]} visible={f >= BAL_IN}>
              <Balance
                tilt={tilt}
                arm={BAL_ARM}
                pivotY={BAL_PIVOT}
                hang={BAL_HANG}
                rim={BAL_RIM}
                leftGlow={0.12 + 0.45 * mintK}
                rightGlow={0.12 + 0.5 * redK + 0.4 * slam}
                left={
                  <>
                    <PanCoin f={f} at={DROP.gain1} x={-0.11} z={-0.025} rz={0.1} tex={gainT} />
                    <PanCoin f={f} at={DROP.gain2} x={0.11} z={0.03} rz={-0.08} tex={gainT} />
                  </>
                }
                right={
                  <>
                    <PanCoin f={f} at={DROP.loss} x={-0.1} z={0.04} rz={0.07} tex={lossT} glow={0.12 + 0.25 * redK} />
                    {dropVisible(f, DROP.x2) && lift < 0.999 ? (
                      <group position={[0.12 + tremble + 0.9 * lift * lift, -0.035 + 0.08 + dropOffset(f, DROP.x2) + 0.65 * lift * (2 - lift), -0.03]} rotation={[0, -0.12 - 0.6 * lift, -0.08 - 0.9 * lift]} scale={1 + 0.6 * lift}>
                        <Weight tex={weightT} glow={wGlow} />
                      </group>
                    ) : null}
                  </>
                }
              />
            </group>
            <group position={HERO_AT} rotation={[0, heroRot(f), 0]}>
              <ClayV2 position={[0, 0, 0]} pose={poseHero(f)} look={LOOK_HERO} />
            </group>
          </>
        ) : (
          <ClayV2 position={A_CTA} rotY={0} pose={poseCta(f)} look={LOOK_HERO} />
        )}
        {/* la pièce du pari */}
        <group position={coin.pos} rotation={[0, coin.yaw, 0]} scale={Math.max(coin.scale, 0.001)} visible={coin.scale > 0.001}>
          <group rotation={[coin.flip, 0, 0]}>
            <Coin r={COIN_R} h={0.034} front={pile} back={faceT} light={0.1} glow={0.14} tint={shotAt(vf).id === 'flip' ? '#9c9c9c' : shotAt(vf).id === 'hook' ? '#d6d6d6' : '#ffffff'} />
          </group>
        </group>
        <Floaters f={f} vf={vf} />
      </Shadowed>

      <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.45} far={2.2} resolution={1024} color="#000000" />
      <Effects eve={0.3} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
