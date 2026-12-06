import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayV2, LookV2, PoseV2, V as V3, v } from './components/ClayV2';
import { CameraRig, Shadowed, WaitForEffects } from './common';
import { Gold } from './props';
import { Cloud, Puddle, Rain, Umbrella, canopyAt,
  SHAFT, useBadge, useCanopyTex } from './weather';
import {
  CTA_HEAD,
  HEIGHT,
  HERO_AT,
  HERO_HEAD,
  HOP_C,
  KEY,
  N1_AT,
  N1_ROT,
  N2_AT,
  N2_ROT,
  NEIGH_IN,
  OFFER,
  OPEN,
  P,
  PUSH,
  REPOP,
  TOSS,
  WIDTH,
  Vec3,
  cameraVideo,
  shotAt,
  cloudDark,
  cloudPos,
  lerp,
  neighOpen,
  neighVisible,
  popAt,
  project,
  rainIntensity,
  setAt,
  springAt,
  warp,
  wetAt,
  window01,
} from './timeline';

RectAreaLightUniformsLib.init();

/*
 * « Le biais d'optimisme » — studio premium (Indigo Pop).
 * Un nuage de pluie en pâte à modeler (badge « 90 % ») bruine à côté de lui, passe de voisin en voisin (ils ont
 * ouvert leur parapluie), puis s'arrête au-dessus de LUI. Lumière d'histoire : soleil chaud tant qu'il y croit,
 * bleu froid quand il est trempé, chaud de nouveau quand il ouvre enfin le parapluie.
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

/** Formes « motion design » qui flottent : étoiles dorées et billes aux couleurs de la palette. */
const FLOAT_AT: Vec3[] = [
  [-1.75, 2.0, -1.6],
  [1.75, 2.45, -1.4],
  [1.6, 0.75, -0.6],
  [-1.95, 0.85, -0.7],
  [-1.2, 2.55, -2.2],
  [2.1, 1.5, -2.2],
];
/** Distance à l'écran (fraction de la largeur) entre un point projeté et la tête du voisin le plus proche. */
const nearNeighbour = (p: { x: number; y: number }, vf: number) => {
  if (!neighVisible(vf)) return 1;
  return Math.min(
    ...[N1_AT, N2_AT].map((a) => {
      const q = project([a[0], 1.64, a[2]], vf);
      return Math.hypot(p.x - q.x, p.y - q.y) / WIDTH;
    }),
  );
};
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
      lerp(nearHead, [0.36, 0.44], [0, 1], null) *
      lerp(nearNeighbour(p, vf), [0.2, 0.28], [0, 1], null);
    return popAt(f, 2 + k * 4, 18) * clear;
  };
  const at = (k: number): Vec3 => [FLOAT_AT[k][0], FLOAT_AT[k][1] + bob(k), FLOAT_AT[k][2]];
  return (
    <>
      <mesh position={at(0)} rotation={[0.4, f * 0.02, 0.3]} scale={pop(0)}>
        <octahedronGeometry args={[0.11, 0]} />
        <Gold glow={0.5} />
      </mesh>
      <mesh position={at(1)} rotation={[0.9, f * 0.018, 0.4]} scale={pop(1)}>
        <octahedronGeometry args={[0.09, 0]} />
        <Gold glow={0.5} />
      </mesh>
      <mesh position={at(2)} scale={pop(2)}>
        <sphereGeometry args={[0.11, 32, 24]} />
        <Glossy color={P.accent3} />
      </mesh>
      <mesh position={at(3)} scale={pop(3)}>
        <sphereGeometry args={[0.07, 32, 24]} />
        <Glossy color={P.accent2} />
      </mesh>
      <mesh position={at(4)} rotation={[0.3, 0.5 + f * 0.012, 0.2]} scale={pop(4)}>
        <octahedronGeometry args={[0.1, 0]} />
        <Gold glow={0.5} />
      </mesh>
      <mesh position={at(5)} rotation={[0.6, f * 0.012, 0.3]} scale={pop(5)}>
        <boxGeometry args={[0.18, 0.18, 0.18]} />
        <Glossy color={P.accent} />
      </mesh>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Poses                                                                       */
/* -------------------------------------------------------------------------- */

/** Repère → monde (rotation autour de Y). */
const toWorld = (p: V3 | Vec3, at: Vec3, rot: number): Vec3 => {
  const [x, y, z] = Array.isArray(p) ? p : [p.x, p.y, p.z];
  return [at[0] + x * Math.cos(rot) + z * Math.sin(rot), at[1] + y, at[2] - x * Math.sin(rot) + z * Math.cos(rot)];
};
const blinkAt = (f: number, seed: number) => {
  const t = (Math.floor(f) + seed) % 72;
  return t < 4 ? Math.sin((t / 4) * Math.PI) : 0;
};
const shake = (f: number, at: number, len = 16) => (f >= at && f < at + len ? 0.26 * Math.sin(((f - at) / len) * Math.PI * 3) * Math.sin(((f - at) / len) * Math.PI) : 0);

/** Main droite du héros quand il tient le parapluie (poignée), et à la fin (parapluie ouvert penché sur l'épaule). */
const GRIP: Vec3 = [0.2, 1.18, 0.22];
// parapluie tenu penché vers l'extérieur : le manche passe à côté du visage (fermé : plus penché, il frôlait la joue)
const heroTilt = (f: number) => lerp(f, [OPEN, OPEN + 8], [-0.3, -0.12]);
const GRIP_CTA: Vec3 = [0.3, 1.0, 0.24];

/**
 * Le héros : regarde le nuage (sûr de lui), hausse les épaules, repousse le parapluie, croise les bras ; « non » de la
 * tête ; regarde les voisins ; rêvasse (bonnes nouvelles), balaie les mauvaises d'un revers de main ; lève les yeux
 * vers le nuage qui arrive ; trempé, la mine déconfite ; le parapluie revient dans sa main, il l'ouvre et sourit.
 */
const poseHero = (f: number): PoseV2 => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  const lookCloud = 1 - lerp(f, [KEY.toi1 - 4, KEY.toi1 + 2], [0, 1]);
  const shrug = window01(f, KEY.toi1 - 2, KEY.toi1 + 5, PUSH - 6, PUSH);
  const push = window01(f, PUSH - 4, PUSH + 1, PUSH + 9, PUSH + 15);
  const cross = Math.max(window01(f, PUSH + 12, PUSH + 20, HOP_C, HOP_C + 6), window01(f, KEY.c4 + 8, KEY.c4 + 16, KEY.c5 - 4, KEY.c5 + 2));
  const worry = window01(f, HOP_C + 4, HOP_C + 10, KEY.seul - 2, KEY.seul + 4);
  const wet = window01(f, KEY.seul - 2, KEY.seul + 6, KEY.c3 + 2, KEY.c3 + 10);
  const thumb = window01(f, KEY.eux - 4, KEY.zero - 2, KEY.c4 + 8, KEY.c4 + 14);
  const dream = window01(f, KEY.c5 - 2, KEY.c5 + 8, KEY.minimise - 4, KEY.minimise + 2);
  const flick = window01(f, KEY.minimise - 3, KEY.minimise + 3, KEY.minimise + 10, KEY.minimise + 16);
  const lookUp = window01(f, KEY.mauvaises - 4, KEY.mauvaises + 2, REPOP - 2, REPOP + 4);
  const hold = lerp(f, [REPOP - 2, REPOP + 6], [0, 1]);
  const lookUmb = window01(f, REPOP, REPOP + 5, OPEN + 10, OPEN + 18);
  const happy = lerp(f, [OPEN + 4, OPEN + 14], [0, 1]);
  // il s'ébroue comme un chien mouillé (« Des futurs mariés… »)
  const ebroue = f >= KEY.c3 + 2 && f < KEY.c3 + 20 ? 0.32 * Math.sin((f - KEY.c3 - 2) * 1.6) * Math.sin(((f - KEY.c3 - 2) / 18) * Math.PI) : 0;
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  let rHand = v(0.27, 0.86 + 0.01 * breathe, 0.06);
  lHand = lHand.lerp(v(-0.38, 1.02, 0.2), shrug);
  rHand = rHand.lerp(v(0.38, 1.02, 0.2), shrug);
  rHand = rHand.lerp(v(0.22, 1.32, 0.47), push);
  lHand = lHand.lerp(v(0.16, 1.11, 0.23), cross);
  rHand = rHand.lerp(v(-0.16, 1.07, 0.26), cross);
  lHand = lHand.lerp(v(-0.31, 0.8, 0.12), wet);
  rHand = rHand.lerp(v(0.31, 0.8, 0.12), wet);
  rHand = rHand.lerp(v(0.27, 1.42, 0.34), thumb); // pouce levé
  rHand = rHand.lerp(v(0.12, 1.47, 0.3), dream); // la main sous le menton, rêveur
  rHand = rHand.lerp(v(0.46, 1.28, 0.16), flick); // revers de main : « minimisé »
  rHand = rHand.lerp(v(...GRIP), hold);
  return {
    lHand,
    rHand,
    lOpen: Math.max(shrug, 0.5 * wet),
    rOpen: Math.max(shrug, push, flick, 0.5 * wet) * (1 - hold) * (1 - thumb),
    rGrip: Math.max(hold, thumb),
    lean: 0.02 - 0.015 * cross - 0.03 * wet + 0.02 * push + 0.02 * thumb,
    headPitch: -0.28 * lookCloud - 0.2 * dream - 0.45 * worry + 0.16 * wet - 0.32 * lookUp - 0.3 * lookUmb * (1 - happy) - 0.04 * thumb,
    headYaw: 0.42 * lookCloud + 0.18 * cross * (f < HOP_C ? 1 : 0) - 0.2 * dream + ebroue + 0.12 * lookUmb + 0.1 * flick,
    headRoll: 0.12 * shrug + 0.08 * dream - 0.06 * wet + 0.05 * happy + 0.08 * thumb + 0.5 * ebroue,
    gaze: [0.4 * lookCloud + 0.2 * cross * (f < HOP_C ? 1 : 0) - 0.35 * dream + 0.25 * lookUmb, 0.4 * lookCloud + 0.45 * dream + 0.6 * worry - 0.25 * wet + 0.45 * lookUp + 0.4 * lookUmb],
    blink: Math.max(blinkAt(f, 11) * (1 - worry), 0.45 * wet, 0.3 * dream, 0.5 * thumb, ebroue !== 0 ? 0.8 : 0),
    brows: 0.25 + 0.5 * shrug + 0.3 * cross + 0.3 * dream + 0.9 * worry - 0.5 * wet + 0.5 * lookUmb + 0.4 * thumb + 0.5 * lookUp,
    smile: 0.45 + 0.4 * shrug + 0.35 * cross + 0.3 * dream - 1.0 * worry - 1.05 * wet + 0.45 * happy + 0.5 * thumb - 0.5 * lookUp,
    mouthOpen: 0.4 * worry + 0.15 * lookUmb * (1 - happy) + 0.08 * shrug + 0.12 * lookUp,
    breathe,
  };
};

/** Les voisins : chacun tient son parapluie ouvert (main droite qui serre le manche), regarde le héros, rit à la fin. */
// chacun tient le manche côté extérieur, parapluie (×0,9) penché vers l'extérieur : le manche passe à côté du visage
const N_SCALE = 0.9;
const N_TILT = 0.15;
const nGripL = (k: 1 | 2): Vec3 => [k === 1 ? -0.2 : 0.2, 1.1, 0.2];
const nTilt = (k: 1 | 2) => (k === 1 ? N_TILT : -N_TILT);
const poseNeighbour = (k: 1 | 2, f: number): PoseV2 => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1 + k);
  const giggle = window01(f, KEY.trempe - 4, KEY.trempe + 4, KEY.c4, KEY.c4 + 10);
  const rain = k === 2 ? window01(f, NEIGH_IN + 8, NEIGH_IN + 14, HOP_C, HOP_C + 6) : 0;
  const sd = k === 1 ? 1 : -1; // côté de la main libre
  const free = v(sd * 0.25, 0.88 + 0.01 * breathe, 0.1).lerp(v(sd * 0.12, 1.42, 0.25), giggle * 0.6);
  return {
    lHand: k === 1 ? v(...nGripL(1)) : free,
    rHand: k === 1 ? free : v(...nGripL(2)),
    lOpen: k === 1 ? 0 : 0.6 * giggle,
    rOpen: k === 1 ? 0.6 * giggle : 0,
    lGrip: k === 1 ? 1 : 0,
    rGrip: k === 1 ? 0 : 1,
    lean: 0.02,
    headPitch: 0.05 - 0.12 * rain - 0.12 * giggle + 0.06 * Math.sin(1.2 * f) * giggle,
    headYaw: (k === 1 ? 0.35 : -0.35) * (0.4 + 0.6 * giggle) + 0.08 * Math.sin(f * 0.03 + k),
    headRoll: 0.06 * (k === 1 ? 1 : -1),
    gaze: [k === 1 ? 0.3 : -0.3, 0.1 * rain],
    blink: Math.max(blinkAt(f, 23 * k), 0.6 * giggle),
    brows: 0.35 + 0.3 * giggle,
    smile: 0.8 + 0.5 * giggle,
    mouthOpen: 0, // > 0,05 = bouche en « o » : ils avaient l'air surpris au lieu de rire
    breathe,
  };
};

/** Fin : debout, face à nous, parapluie ouvert penché sur l'épaule ; il salue (main ouverte), montre les boutons. */
const poseCta = (f: number): PoseV2 => {
  const wave = window01(f, KEY.cta + 2, KEY.cta + 8, KEY.cta + 40, KEY.cta + 48);
  const point = window01(f, KEY.cta + 44, KEY.cta + 54, 9000, 9001);
  const look = window01(f, TOSS - 4, TOSS + 2, 9000, 9001);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  lHand = lHand.lerp(v(-0.36 - 0.06 * Math.sin(f * 0.5), 1.6, 0.14), wave);
  lHand = lHand.lerp(v(-0.14, 1.2, 0.42), point);
  return {
    lHand,
    rHand: v(...GRIP_CTA),
    lOpen: Math.max(wave, 0.7 * point),
    rGrip: 1,
    lean: 0.02,
    headPitch: 0.04 - 0.1 * look,
    headYaw: 0.05 * Math.sin(f * 0.04) + 0.15 * look,
    headRoll: 0.04,
    gaze: [0.2 * look, 0.05 + 0.3 * look],
    blink: blinkAt(f, 5),
    brows: 0.35 + 0.3 * look,
    smile: 0.85,
    mouthOpen: 0.1 * look,
    breathe,
  };
};

/* -------------------------------------------------------------------------- */
/*  Le parapluie du héros                                                       */
/* -------------------------------------------------------------------------- */

type Pose6 = { pos: Vec3; rot: [number, number, number]; scale: number; open: number };
/** Tendu (il flotte devant lui), repoussé (il s'envole et disparaît), revenu dans sa main, ouvert ; à la fin, sur l'épaule. */
const heroUmbrella = (f: number, cta: boolean): Pose6 | null => {
  // fin : parapluie fermé tenu debout, toile en haut à côté de la tête (ouvert, il chevauchait le sous-titre ;
  // en canne, il disparaissait sous la jauge)
  if (cta) return { pos: toWorld(GRIP_CTA, HERO_AT, 0), rot: [0, 0, -0.1], scale: 0.6, open: 0 };
  if (f >= REPOP) {
    const s = popAt(f, REPOP, 14);
    const open = springAt(f, OPEN, 10);
    return { pos: toWorld(GRIP, HERO_AT, 0), rot: [0, 0, heroTilt(f)], scale: s, open };
  }
  if (f < OFFER) return null;
  const s = popAt(f, OFFER, 14);
  const bob = 0.03 * Math.sin(f * 0.25);
  const at: Vec3 = [0.3, 0.86 + bob, 0.58];
  if (f < PUSH + 1) return { pos: toWorld(at, HERO_AT, 0), rot: [0.1, f * 0.05, -0.15 + 0.05 * Math.sin(f * 0.2)], scale: s, open: 0 };
  const t = (f - PUSH - 1) / 30;
  if (t > 0.5) return null;
  const fly: Vec3 = [at[0] + 2.2 * t, at[1] + 1.6 * t - 4.9 * t * t, at[2] - 0.9 * t];
  return { pos: toWorld(fly, HERO_AT, 0), rot: [0.1 + 3 * t, 6 * t, -0.15 - 5 * t], scale: 1 - lerp(f, [PUSH + 9, PUSH + 15], [0, 1]), open: 0 };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

const LOOK_HERO: LookV2 = { skin: P.skin, hair: P.hair, hoodie: '#5ff2c8', pants: '#26305a', shoe: '#fbfaf7', accent: '#ffd166' };
const LOOK_N1: LookV2 = { skin: '#e2ab84', hair: '#2a1c14', hoodie: '#ff7a6b', pants: '#2c2f55', shoe: '#fbfaf7', accent: '#ffd166' };
const LOOK_N2: LookV2 = { skin: '#f6d2b4', hair: '#b8642a', hoodie: '#ffd166', pants: '#3a2f6e', shoe: '#fbfaf7', accent: '#5ff2c8' };
const hex = (c: THREE.Color) => `#${c.getHexString()}`;

export const Scene: React.FC = () => {
  const vf = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = warp(vf);
  const cta = setAt(vf) === 'cta';
  const cyclo = useCyclo();
  const glowMat = useGlowMat();
  const badge = useBadge('90 %');
  const texHero = useCanopyTex('#ffd84d', '#4b37d6');
  const texN1 = useCanopyTex('#5ff2c8', '#fbfaf7');
  const texN2 = useCanopyTex('#ff7ab6', '#fbfaf7');

  const wet = cta ? 1 : wetAt(f);
  const umb = heroUmbrella(f, cta);
  const heroOpen = umb ? umb.open * umb.scale : 0;
  // lumières d'histoire : soleil chaud tant qu'il y croit, bleu froid quand il est trempé, chaud quand il ouvre le parapluie
  const sun = cta ? 0.8 : Math.max(1 - lerp(f, [HOP_C, HOP_C + 10], [0, 1]), lerp(f, [OPEN, OPEN + 12], [0, 1]));
  const cold = cta ? 0 : window01(f, HOP_C + 4, KEY.seul, OPEN, OPEN + 12);
  const halo = col(P.halo, '#ffd27a', 0.25 * sun).lerp(new THREE.Color('#6f9cff'), 0.35 * cold);
  glowMat.uniforms.uColor.value.copy(halo);
  glowMat.uniforms.uOpacity.value = 0.8;

  const cl = cloudPos(f);
  // en gros plan, les voisins ne seraient que des demi-visages collés aux bords (et sous les icônes TikTok)
  const showN = neighVisible(vf) && !['toi', 'zero', 'cerveau', 'minimise'].includes(shotAt(vf).id);
  const nIn = (k: number) => popAt(f, NEIGH_IN + (k - 1) * 3, 16);
  const nWorld = (k: 1 | 2, p: Vec3): Vec3 => toWorld(p, k === 1 ? N1_AT : N2_AT, k === 1 ? N1_ROT : N2_ROT);
  // axe du parapluie penché : centre de la toile = poignée décalée de −sin(inclinaison) × hauteur du manche
  const nAxis = (k: 1 | 2): Vec3 => { const g = nGripL(k); return nWorld(k, [g[0] - Math.sin(nTilt(k)) * SHAFT * N_SCALE, g[1], g[2]]); };
  // ce qui arrête les gouttes : les parapluies ouverts, sa tête et ses épaules, sinon le sol
  const heroGrip = umb ? umb.pos : ([0, 0, 0] as Vec3);
  const heroAxis: Vec3 = [heroGrip[0] - Math.sin(heroTilt(f)) * SHAFT, heroGrip[1], heroGrip[2]];
  const catcher = (x: number, z: number) => {
    let y = 0;
    const um = (g: Vec3, ax: Vec3, open: number, sc = 1) => {
      const c = canopyAt(open, Math.hypot(x - ax[0], z - ax[2]) / sc);
      if (c !== null) y = Math.max(y, g[1] + c * sc);
    };
    if (umb && !cta) um(heroGrip, heroAxis, heroOpen);
    if (showN) {
      um(nWorld(1, nGripL(1)), nAxis(1), neighOpen(1, f) * nIn(1), N_SCALE);
      um(nWorld(2, nGripL(2)), nAxis(2), neighOpen(2, f) * nIn(2), N_SCALE);
    }
    const hx = cta ? CTA_HEAD[0] : HERO_HEAD[0];
    const hz = cta ? CTA_HEAD[2] : HERO_HEAD[2];
    const dh = Math.hypot(x - hx, z - hz);
    if (dh < 0.21) y = Math.max(y, 1.87 - 3 * dh * dh);
    else if (dh < 0.33 && Math.abs(z - hz) < 0.17) y = Math.max(y, 1.43);
    return y;
  };
  const cloudMood = cta ? 0.6 : f < HOP_C ? 0.35 : f < OPEN ? 1 : -0.7;
  const hoodie = hex(new THREE.Color(LOOK_HERO.hoodie).lerp(new THREE.Color('#2b8f78'), 0.75 * wet));
  const hair = hex(new THREE.Color(LOOK_HERO.hair).lerp(new THREE.Color('#120c18'), 0.6 * wet));
  const lookHero: LookV2 = { ...LOOK_HERO, hoodie, hair };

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
      <spotLight position={[-2.6, 4.6, 3.2]} angle={0.6} penumbra={1} intensity={64 + 8 * sun} distance={14} decay={1.6} color={P.key} target-position={[0, 1, 0]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.015} shadow-radius={8} />
      <rectAreaLight position={[1.8, 1.9, 2.8]} width={2.6} height={2.4} intensity={3.0} color={P.fill} onUpdate={(l) => l.lookAt(0, 1.2, 0)} />
      <spotLight position={[2.4, 2.8, -2.2]} angle={0.6} penumbra={1} intensity={28} distance={8} decay={1.6} color={P.rim} target-position={[0.6, 1.3, -0.5]} />
      <spotLight position={[-2.4, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={18} distance={8} decay={1.6} color={P.rim} target-position={[-0.6, 1.2, 0]} />
      <spotLight position={[0, 0.6, -1.4]} angle={0.75} penumbra={1} intensity={45} distance={10} decay={1.4} color={P.fill} target-position={[0, 2.4, -5.2]} />
      {/* « soleil » doré sur lui tant qu'il y croit ; revient quand il ouvre le parapluie */}
      <spotLight position={[HERO_AT[0] + 0.6, 4.4, HERO_AT[2] + 1.4]} angle={0.34} penumbra={0.9} intensity={34 * sun} distance={8} decay={1.5} color="#ffc66b" target-position={[HERO_AT[0], 1.1, HERO_AT[2]]} />
      {/* lumière froide quand il est trempé */}
      <pointLight position={[HERO_AT[0] + 0.3, 1.5, HERO_AT[2] + 1.35]} color="#7fb0ff" intensity={5.5 * cold} distance={3.5} decay={2} />
      {/* douce lumière de face */}
      <pointLight position={[HERO_AT[0] - 0.55, 1.8, HERO_AT[2] + 1.0]} color="#ffd2b0" intensity={cta ? 1.3 : 1.6} distance={4} decay={2} />

      <Shadowed>
        {!cta ? (
          <>
            <ClayV2 position={HERO_AT} pose={poseHero(f)} look={lookHero} />
            {showN
              ? ([1, 2] as const).map((k) => {
                  const s = nIn(k);
                  return (
                    <group key={k} position={k === 1 ? N1_AT : N2_AT} rotation={[0, k === 1 ? N1_ROT : N2_ROT, 0]} scale={Math.max(s, 0.001)}>
                      <ClayV2 position={[0, 0, 0]} pose={poseNeighbour(k, f)} look={k === 1 ? LOOK_N1 : LOOK_N2} />
                      <group position={nGripL(k)} rotation={[0, 0, nTilt(k)]} scale={N_SCALE}>
                        <Umbrella open={neighOpen(k, f)} tex={k === 1 ? texN1 : texN2} />
                      </group>
                    </group>
                  );
                })
              : null}
          </>
        ) : (
          <ClayV2 position={HERO_AT} pose={poseCta(f)} look={lookHero} />
        )}
        {umb && umb.scale > 0.01 ? (
          <group position={umb.pos} rotation={umb.rot} scale={umb.scale}>
            <Umbrella open={umb.open} tex={texHero} />
          </group>
        ) : null}
        <group position={cl} rotation={[0.08, 0, 0]}>
          <Cloud badge={badge} dark={cloudDark(f)} f={f} mood={cloudMood} blink={blinkAt(f, 37)} />
        </group>
        <Floaters f={f} vf={vf} />
      </Shadowed>
      <Rain f={f} cx={cl[0]} cz={cl[2]} top={cl[1] - 0.22} r={0.5} intensity={rainIntensity(f)} catcher={catcher} cam={cameraVideo(vf).pos} />
      <Puddle at={HERO_AT} size={1.25 * lerp(f, [KEY.seul, KEY.seul + 40], [0, 1]) + (cta ? 1.25 : 0)} />

      <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.45} far={2.2} resolution={1024} color="#000000" />
      <Effects eve={0.3} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
