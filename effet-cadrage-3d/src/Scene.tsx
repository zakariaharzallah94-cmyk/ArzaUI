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
import { Gold } from './props';
import { Console, IconBoard, MINT, RED, useHeader, usePlate } from './cadre';
import {
  BOARD_AT,
  BOARD_ROT,
  BOARD_Y,
  BTN_L,
  BTN_R,
  CONSOLE_AT,
  DROP,
  HEIGHT,
  HERO_AT,
  HERO_HEAD,
  KEY,
  LAND,
  LIFT,
  P,
  PRESS,
  SPIN,
  TOSS,
  TURN,
  WIDTH,
  Vec3,
  appearAt,
  boardDrop,
  boardVisible,
  cameraVideo,
  litAt,
  lerp,
  lostAt,
  popAt,
  project,
  shotAt,
  spinAt,
  warp,
  window01,
} from './timeline';

RectAreaLightUniformsLib.init();

/*
 * « L'effet de cadrage » — studio premium (Indigo Pop).
 * Un pupitre à deux gros boutons : « 90 % SURVIE » (menthe) et « 10 % MORTALITÉ » (rouge). Il hésite, tape sur la
 * survie. Un panneau suspendu tombe des cintres : 100 patients, 90 s'en sortent. Le cadre pivote (« 10 % MORTALITÉ »),
 * la grille ne change pas. Il retourne lui-même le cadre à la fin, puis le panneau remonte : on retrouve le pupitre.
 */

const col = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(Math.max(t, 0), 1));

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
  [-1.9, 2.35, -1.6],
  [1.75, 2.45, -1.4],
  [1.6, 0.75, -0.6],
  [-2.1, 0.85, -0.9],
  [-1.3, 2.8, -2.4],
  [2.1, 1.5, -2.2],
];
const Floaters: React.FC<{ f: number; vf: number }> = ({ f, vf }) => {
  const bob = (k: number) => 0.07 * Math.sin(f * 0.045 + k * 1.7);
  const pop = (k: number) => {
    const p = project(FLOAT_AT[k], vf);
    const x = p.x / WIDTH;
    const head = project(HERO_HEAD, vf);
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

const blinkAt = (f: number, seed: number) => {
  const t = (Math.floor(f) + seed) % 72;
  return t < 4 ? Math.sin((t / 4) * Math.PI) : 0;
};
/** Monde → repère du héros (tourné de rot autour de Y). */
const toLocal = (w: Vec3, at: Vec3, rot: number): THREE.Vector3 => {
  const dx = w[0] - at[0];
  const dz = w[2] - at[2];
  return v(dx * Math.cos(rot) - dz * Math.sin(rot), w[1] - at[1], dx * Math.sin(rot) + dz * Math.cos(rot));
};

/** Le héros se tourne vers le panneau quand il tombe, et pour le retourner ; face à nous au début et à la fin. */
export const bodyYaw = (f: number) =>
  -0.28 * window01(f, LAND - 2, LAND + 10, KEY.c6 + 6, KEY.c6 + 16) - 0.45 * window01(f, KEY.c7 + 4, KEY.choisir + 4, KEY.cta - 2, KEY.cta + 8);

/** Appui sur le bouton menthe (main gauche) : descend en 3 images, reste, remonte. */
const PRESS_IN = PRESS + 1;
export const pressLAt = (f: number) => window01(f, PRESS_IN - 1, PRESS_IN + 2, PRESS_IN + 9, PRESS_IN + 14);
/** Lueur des boutons : menthe sur « 90 % » / « survie » et à l'appui ; rouge (alerte) sur « 10 % » / « mortalité ». */
export const glowLAt = (f: number) =>
  Math.max(
    0.55 * window01(f, KEY.p90 - 2, KEY.p90 + 2, KEY.p90 + 10, KEY.p90 + 20),
    0.55 * window01(f, KEY.survie1 - 2, KEY.survie1 + 2, KEY.survie1 + 8, KEY.survie1 + 16),
    window01(f, PRESS_IN, PRESS_IN + 2, PRESS_IN + 10, PRESS_IN + 30),
    0.5 * window01(f, KEY.cta + 34, KEY.cta + 38, KEY.cta + 44, KEY.cta + 52),
  );
export const glowRAt = (f: number) =>
  Math.max(
    0.75 * window01(f, KEY.p10 - 2, KEY.p10 + 1, KEY.p10 + 4, KEY.p10 + 7) * (0.6 + 0.4 * Math.cos(f * 0.9)),
    0.9 * window01(f, KEY.mortalite - 2, KEY.mortalite + 2, KEY.mortalite + 16, KEY.mortalite + 26) * (0.65 + 0.35 * Math.cos((f - KEY.mortalite) * 0.7)),
    0.5 * window01(f, KEY.cta + 44, KEY.cta + 48, KEY.cta + 54, KEY.cta + 62),
  );

/**
 * Le héros. Les mains planent au-dessus des deux boutons (hésitation) ; il regarde la survie, puis la mortalité (inquiet,
 * la main droite recule) ; il nous interroge ; il arme la main gauche et tape sur « SURVIE », fier. Le panneau tombe : il
 * sursaute ; main au menton sur le titre ; « même des médecins » (main ouverte levée) ; haussement d'épaules gêné ;
 * il retourne lui-même le cadre ; à la fin il salue et ses mains repartent au-dessus des boutons (boucle).
 */
const poseHero = (f: number): PoseV2 => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  const yaw = bodyYaw(f);
  const hover = (side: -1 | 1, ph: number) => v(side * 0.245, 1.2 + 0.035 * Math.sin(f * 0.32 + ph), 0.33);
  const rest = (side: -1 | 1) => v(side * 0.27, 0.86 + 0.01 * breathe, 0.06);
  // phases
  const hov = Math.max(window01(f, -10, -5, KEY.c3 + 18, KEY.c3 + 26), window01(f, KEY.cta + 30, KEY.cta + 40, 9000, 9001));
  const nearL = window01(f, KEY.p90 - 4, KEY.p90 + 6, KEY.ou - 2, KEY.ou + 4);
  const lookL = window01(f, KEY.p90 - 6, KEY.p90 + 2, KEY.ou - 4, KEY.ou + 2);
  const lookR = window01(f, KEY.ou - 3, KEY.ou + 3, KEY.c2 - 4, KEY.c2 + 2);
  const recoil = window01(f, KEY.mortalite - 1, KEY.mortalite + 4, KEY.c2 - 2, KEY.c2 + 8);
  const worry = window01(f, KEY.p10 - 2, KEY.p10 + 6, KEY.c2 + 2, KEY.c2 + 10);
  const askU = window01(f, KEY.c2 - 2, KEY.c2 + 6, KEY.c3 - 2, KEY.c3 + 4);
  const tilt = window01(f, KEY.lequel - 4, KEY.lequel + 2, KEY.c3 - 2, KEY.c3 + 6);
  const sure = window01(f, KEY.c3 - 2, KEY.c3 + 8, KEY.c4 - 6, KEY.c4 + 2);
  const windup = window01(f, KEY.monde - 6, KEY.choisit + 2, PRESS_IN - 2, PRESS_IN);
  const slap = pressLAt(f);
  const after = window01(f, PRESS_IN + 9, PRESS_IN + 16, DROP + 4, DROP + 10);
  const proud = window01(f, PRESS_IN + 1, PRESS_IN + 6, DROP + 2, DROP + 8);
  const startle = window01(f, DROP + 3, DROP + 8, LAND + 8, LAND + 18);
  const lookB = window01(f, DROP + 2, DROP + 8, KEY.c6 + 4, KEY.c6 + 14);
  const puzzled = window01(f, LAND + 8, LAND + 16, KEY.c6 - 4, KEY.c6 + 4);
  const chin = window01(f, KEY.c6 - 4, KEY.c6 + 6, KEY.medecins - 8, KEY.medecins - 2);
  const doctors = window01(f, KEY.medecins - 6, KEY.medecins + 2, KEY.prendre - 6, KEY.prendre - 1);
  const shrug = window01(f, KEY.prendre - 5, KEY.prendre + 3, KEY.c7 - 2, KEY.c7 + 6);
  const lookB2 = window01(f, KEY.c7 - 2, KEY.c7 + 8, KEY.cta - 4, KEY.cta + 4);
  const reach = window01(f, KEY.choisir - 4, TURN - 4, TURN + 1, TURN + 5);
  const pushK = window01(f, TURN - 3, TURN, TURN + 1, TURN + 5);
  const satisfied = window01(f, TURN + 6, TURN + 14, KEY.cta - 2, KEY.cta + 4);
  const wave = window01(f, KEY.cta, KEY.cta + 6, KEY.cta + 26, KEY.cta + 34);
  const ask2 = window01(f, KEY.cta + 26, KEY.cta + 36, 9000, 9001);
  const tilt2 = window01(f, TOSS - 18, TOSS - 10, TOSS + 4, TOSS + 12);
  // au début (et à la fin, pour la boucle) : il hésite, les yeux vont d'un bouton à l'autre
  const hes = Math.max(window01(f, -10, -5, KEY.p90 - 6, KEY.p90), window01(f, TOSS - 6, TOSS + 2, 9000, 9001));
  const dart = Math.sin(f * 0.22);

  let lHand = rest(-1);
  let rHand = rest(1);
  lHand = lHand.lerp(hover(-1, 0), hov);
  rHand = rHand.lerp(hover(1, Math.PI), hov);
  lHand = lHand.lerp(v(-0.245, 1.15, 0.36), nearL);
  rHand = rHand.lerp(v(0.32, 1.32, 0.18), recoil);
  lHand = lHand.lerp(v(-0.26, 1.47, 0.3), windup);
  lHand = lHand.lerp(v(-0.245, 1.115, 0.38), slap);
  lHand = lHand.lerp(v(-0.29, 1.0, 0.24), after);
  rHand = rHand.lerp(v(0.3, 1.24, 0.22), startle);
  lHand = lHand.lerp(v(-0.3, 1.26, 0.22), startle);
  rHand = rHand.lerp(v(0.1, 1.38, 0.3), chin); // la main sous le menton (plus haut, elle cachait la bouche)
  lHand = lHand.lerp(v(-0.33, 1.47, 0.24), doctors); // main ouverte levée : « même des médecins »
  lHand = lHand.lerp(v(-0.38, 1.03, 0.2), shrug);
  rHand = rHand.lerp(v(0.38, 1.03, 0.2), shrug);
  // il pousse le bord droit du cadre (repère monde → repère du héros tourné)
  lHand = lHand.lerp(toLocal([-0.47, 1.36, 0.14], HERO_AT, yaw), reach);
  lHand = lHand.lerp(toLocal([-0.44, 1.36, 0.0], HERO_AT, yaw), pushK);
  lHand = lHand.lerp(v(-0.37 - 0.06 * Math.sin(f * 0.5), 1.6, 0.14), wave);
  return {
    lHand,
    rHand,
    lOpen: Math.max(doctors, shrug, wave, 0.8 * reach, 0.6 * startle, 0.3 * hov),
    rOpen: Math.max(shrug, 0.6 * startle, 0.6 * recoil, 0.3 * hov),
    lean: 0.03 + 0.03 * hov + 0.03 * slap - 0.02 * startle,
    headPitch:
      0.06 + 0.22 * lookL + 0.2 * lookR - 0.04 * askU + 0.28 * sure * (1 - startle) - 0.16 * startle + 0.1 * puzzled * (1 - startle) + 0.12 * chin + 0.08 * shrug + 0.05 * ask2,
    headYaw:
      0.08 * dart * hes - 0.34 * lookL + 0.36 * lookR + 0.26 * askU - 0.22 * sure - 0.5 * lookB * (1 - chin * 0.4) + 0.32 * doctors - 0.45 * lookB2 * (1 - satisfied) + 0.06 * Math.sin(f * 0.05) * (hov + ask2),
    headRoll: 0.12 * tilt + 0.1 * shrug + 0.06 * chin - 0.05 * worry + 0.08 * proud + 0.1 * tilt2 + 0.04 * wave,
    gaze: [-0.4 * lookL + 0.45 * lookR + 0.25 * askU - 0.3 * lookB + 0.2 * doctors + 0.38 * dart * hes, -0.35 * lookL - 0.3 * lookR - 0.3 * sure + 0.15 * startle + 0.1 * chin - 0.22 * hes],
    blink: Math.max(blinkAt(f, 11) * (1 - startle), 0.45 * proud, 0.25 * shrug, 0.4 * satisfied),
    brows: 0.3 + 0.35 * hes + 0.5 * hov * (1 - sure) + 0.7 * worry + 0.5 * askU + 1.0 * startle + 0.6 * puzzled + 0.4 * chin + 0.7 * doctors + 0.6 * shrug + 0.5 * ask2 + 0.3 * tilt2,
    smile:
      0.25 - 0.3 * hes - 0.55 * worry + 0.15 * askU + 0.6 * sure + 0.5 * proud - 0.3 * startle - 0.35 * puzzled + 0.2 * doctors - 0.7 * shrug + 0.6 * satisfied + 0.55 * wave + 0.35 * ask2,
    mouthOpen: 0.32 * startle + 0.04 * shrug,
    breathe,
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

const LOOK_HERO: LookV2 = { skin: P.skin, hair: P.hair, hoodie: '#ffd166', pants: '#26305a', shoe: '#fbfaf7', accent: '#5ff2c8' };

export const Scene: React.FC = () => {
  const vf = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = warp(vf);
  const cyclo = useCyclo();
  const glowMat = useGlowMat();
  const plateL = usePlate('90 %', 'SURVIE', MINT, '#1a1248');
  const plateR = usePlate('10 %', 'MORTALITÉ', RED, '#ffffff');
  const headA = useHeader('90 % SURVIE', 'gold');
  const headB = useHeader('10 % MORTALITÉ', 'dark');

  const showBoard = boardVisible(vf) || (f >= DROP - 1 && f < LIFT + 20);
  const lost = showBoard ? lostAt(f) : 0;
  // lumières d'histoire : projecteur doré sur le panneau quand il arrive, rouge violacé sur la face « mortalité »
  const boardOn = showBoard ? lerp(f, [LAND - 6, LAND + 4], [0, 1]) * lerp(f, [LIFT, LIFT + 12], [1, 0]) : 0;
  const glowL = glowLAt(f);
  const glowR = glowRAt(f);
  const halo = col(P.halo, '#ffd27a', 0.18 * boardOn * (1 - lost)).lerp(new THREE.Color('#b04cff'), 0.3 * lost * boardOn);
  glowMat.uniforms.uColor.value.copy(halo);
  glowMat.uniforms.uOpacity.value = 0.8;
  const yaw = bodyYaw(f);
  const by = BOARD_Y + boardDrop(f);
  const bc: Vec3 = [BOARD_AT[0], BOARD_Y, BOARD_AT[2]];
  const id = shotAt(vf).id;
  // en gros plan, la lueur rouge du bouton sur son visage (un peu plus forte que dans les plans larges)
  const redFace = id === 'mortalite' ? 1.25 : 1;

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
      <spotLight position={[-2.6, 4.6, 3.2]} angle={0.62} penumbra={1} intensity={68} distance={14} decay={1.6} color={P.key} target-position={[-0.4, 1, 0.3]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.015} shadow-radius={8} />
      <rectAreaLight position={[1.8, 1.9, 2.8]} width={2.6} height={2.4} intensity={3.0} color={P.fill} onUpdate={(l) => l.lookAt(0, 1.2, 0)} />
      <spotLight position={[2.4, 2.8, -2.2]} angle={0.6} penumbra={1} intensity={28} distance={8} decay={1.6} color={P.rim} target-position={[0.6, 1.3, -0.5]} />
      <spotLight position={[-2.4, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={18} distance={8} decay={1.6} color={P.rim} target-position={[-0.6, 1.2, 0]} />
      <spotLight position={[0, 0.6, -1.4]} angle={0.75} penumbra={1} intensity={45} distance={10} decay={1.4} color={P.fill} target-position={[0, 2.4, -5.2]} />
      {/* projecteurs du panneau : doré (survie) puis rouge violacé (mortalité) — jamais sombre */}
      <spotLight position={[0.2, 3.9, 2.6]} angle={0.36} penumbra={0.9} intensity={30 * boardOn * (1 - lost)} distance={9} decay={1.5} color="#ffc66b" target-position={bc} />
      <spotLight position={[0.2, 3.9, 2.6]} angle={0.36} penumbra={0.9} intensity={30 * boardOn * lost} distance={9} decay={1.5} color="#ff5c8a" target-position={bc} />
      {/* lueurs des boutons (sur ses mains et son visage) */}
      {/* menthe : petite lampe juste devant le bouton (sa portée s'arrête avant le visage, qui virait au vert) ;
          rouge : devant lui à ~1,2 m, visage et buste éclairés pareil (collée au bouton, elle brûlait le buste) */}
      <pointLight position={[BTN_L[0], BTN_L[1] + 0.22, BTN_L[2] + 0.32]} color={MINT} intensity={0.7 * glowL} distance={0.75} decay={2} />
      <pointLight position={[BTN_R[0] + 0.3, 1.2, 1.55]} color={RED} intensity={3.0 * glowR * redFace} distance={3} decay={2} />
      {/* douce lumière de face */}
      <pointLight position={[HERO_AT[0] - 0.55, 1.8, HERO_AT[2] + 1.2]} color="#ffd2b0" intensity={1.6} distance={4} decay={2} />

      <Shadowed>
        {/* plans du panneau seul : il serait un bout de visage collé au bord droit → masqué */}
        {!['meme', 'cent', 'sortent', 'deux'].includes(id) ? (
          <group position={HERO_AT} rotation={[0, yaw, 0]}>
            <ClayV2 position={[0, 0, 0]} pose={poseHero(f)} look={LOOK_HERO} />
          </group>
        ) : null}
        <group position={CONSOLE_AT}>
          <Console pressL={pressLAt(f)} pressR={0} glowL={glowL} glowR={glowR} plateL={plateL} plateR={plateR} />
        </group>
        {showBoard ? (
          <group position={[BOARD_AT[0], by, BOARD_AT[2]]} rotation={[0, BOARD_ROT, 0]}>
            <IconBoard spin={spinAt(f)} lit={litAt(f)} lost={lost} appear={appearAt(f)} f={f} headerA={headA} headerB={headB} />
          </group>
        ) : null}
        <Floaters f={f} vf={vf} />
      </Shadowed>

      <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.45} far={2.2} resolution={1024} color="#000000" />
      <Effects eve={0.3} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
