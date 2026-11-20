import React from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { random, useCurrentFrame } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { Cam, CameraRig, GatedHtml, Shadowed, Tag, WaitForEffects } from './common';
import { BG, BRAND_RED, KEY, ME_BLUE, PUNCHES, Vec3, lerp, mix3, springAt, warp, window01 } from './timeline';

/*
 * L'écran partagé : deux petites scènes 3D, chacune dans son propre canvas
 * (540×1920). À gauche, lui, coincé dans les bouchons : « c'est pas ma faute ».
 * À droite, son pote en retard, qu'il pointe du doigt : « il est mal organisé ».
 */

export const PANEL_W = 540;
const PANEL_H = 1920;
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

/** Petit coup de zoom sur les mots-clés, comme dans le plan principal. */
const punchK = (videoFrame: number) => {
  let k = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) k += 0.06 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  return k;
};
const withPunch = (videoFrame: number, pos: Vec3, target: Vec3): Vec3 => mix3(pos, target, punchK(videoFrame));

const PanelEffects: React.FC<{ focus: Vec3; range: number; bokeh: number }> = ({ focus, range, bokeh }) => {
  const camera = useThree((s) => s.camera);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <DepthOfField target={focus} worldFocusRange={range} bokehScale={bokeh} resolutionScale={0.5} />
      <Bloom intensity={1.0} luminanceThreshold={0.7} luminanceSmoothing={0.25} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette offset={0.2} darkness={0.85} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Petites voitures en pâte à modeler                                          */
/* -------------------------------------------------------------------------- */

const ClayMat: React.FC<{ color: string }> = ({ color }) => (
  <meshPhysicalMaterial color={color} roughness={0.5} sheen={0.5} sheenRoughness={0.4} sheenColor="#ffffff" clearcoat={0.35} clearcoatRoughness={0.4} />
);

const Car: React.FC<{ position: Vec3; color: string; cabin?: boolean; lights?: number }> = ({ position, color, cabin = true, lights = 1 }) => (
  <group position={position}>
    <RoundedBox args={[1.7, 0.55, 3.4]} radius={0.22} smoothness={4} position={[0, 0.62, 0]}>
      <ClayMat color={color} />
    </RoundedBox>
    {cabin ? (
      <RoundedBox args={[1.48, 0.55, 1.7]} radius={0.22} smoothness={4} position={[0, 1.1, -0.25]}>
        <meshPhysicalMaterial color="#0d0f14" roughness={0.1} clearcoat={1} transparent opacity={0.55} />
      </RoundedBox>
    ) : null}
    {[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[sx * 0.82, 0.34, sz * 1.12]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.33, 0.33, 0.26, 24]} />
          <meshStandardMaterial color="#111114" roughness={0.8} />
        </mesh>
      )),
    )}
    {/* Phares (avant) */}
    {[-1, 1].map((sx) => (
      <mesh key={sx} position={[sx * 0.56, 0.7, 1.71]}>
        <sphereGeometry args={[0.15, 16, 12]} />
        <meshStandardMaterial color="#fff" emissive="#fff3d6" emissiveIntensity={6 * lights} toneMapped={false} />
      </mesh>
    ))}
  </group>
);

/* -------------------------------------------------------------------------- */
/*  Panneau gauche : lui, dans les bouchons                                    */
/* -------------------------------------------------------------------------- */

const JAM: { x: number; z: number; color: string }[] = [
  [0, -4.6], [0, -9.4], [0, -14.2], [0, -19], [-2.3, -2.2], [-2.3, -7.1], [-2.3, -11.8], [-2.3, -16.6], [2.3, -1.4], [2.3, -6.3], [2.3, -11.2], [2.3, -16.1],
].map(([x, z], i) => ({ x, z, color: ['#8a2a2a', '#3a4a6a', '#5a5a60', '#6a5530', '#2f5a4a', '#4a3a5a'][i % 6] }));

const leftCam = (videoFrame: number): Cam & { focus: Vec3 } => {
  const f = warp(videoFrame);
  const t = lerp(f, [KEY.split, KEY.splitOut], [0, 1], null);
  const s = springAt(f, KEY.eyeRoll - 4, 20);
  const pos = mix3([0.4, 2.45, 3.1], [0.3, 2.3, 2.6], 0.4 * t + 0.6 * s);
  const target: Vec3 = [0.02, 1.3, 0.0];
  return { pos: withPunch(videoFrame, pos, target), target, fov: 52, focus: [0, 1.38, 0.05] };
};

const driverPose = (f: number): ClayPose => {
  const roll = window01(f, KEY.eyeRoll, KEY.eyeRoll + 8, KEY.tagLeft + 10, KEY.tagLeft + 24);
  const shrug = springAt(f, KEY.tagLeft, 12) * (1 - springAt(f, KEY.splitOut - 20, 14));
  const tap = Math.max(0, Math.sin(f * 0.6)) * 0.02 * (1 - shrug);
  const wheelL = v(-0.18, 1.06, 0.42 + tap);
  const wheelR = v(0.18, 1.06, 0.42);
  return {
    lHand: wheelL.lerp(v(-0.32, 1.2, 0.38), shrug),
    rHand: wheelR.lerp(v(0.32, 1.2, 0.38), shrug),
    lFoot: v(-0.13, 0.42, 0.62),
    rFoot: v(0.13, 0.42, 0.62),
    lean: -0.08,
    // Il lève les yeux au ciel, l'air innocent, puis hausse les épaules.
    headPitch: -0.22 * roll + 0.04,
    headYaw: 0.15 * roll + 0.05 * Math.sin(f * 0.07),
    headRoll: 0.12 * shrug,
    gaze: [0.3 * roll, 1 * roll],
    eyeWide: 0.15 + 0.2 * shrug,
    frown: 0,
    smile: 0.15 + 0.3 * shrug,
    mouthOpen: 0.18 * roll,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.12),
    blink: 0,
  };
};

export const LeftPanel: React.FC = () => {
  const video = useCurrentFrame();
  const f = warp(video);
  const cam = leftCam(video);
  const tag = springAt(f, KEY.tagLeft, 16);
  return (
    <ThreeCanvas width={PANEL_W} height={PANEL_H} camera={{ fov: 52, near: 0.05, far: 80, position: [0.4, 1.7, 2.9] }} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={leftCam} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 6, 26]} />
      <ambientLight intensity={0.08} />
      <hemisphereLight args={['#5b6c94', '#120e0c', 0.35]} />
      {/* Lumière du tableau de bord + rim light rouge (feux stop des voitures autour) */}
      <spotLight position={[0.2, 2.6, 2.2]} angle={0.5} penumbra={0.9} intensity={14} distance={6} decay={1.6} color="#fff0e2" target-position={[0, 1.2, 0]} castShadow />
      <pointLight position={[-0.5, 1.7, -0.9]} color="#cfe0ff" intensity={3.2} distance={1.8} decay={2} />
      <pointLight position={[0.6, 1.4, -0.8]} color={BRAND_RED} intensity={3} distance={1.8} decay={2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 80]} />
        <meshStandardMaterial color="#17181c" roughness={0.45} metalness={0.2} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => (
        <group key={i}>
          {[-1.15, 1.15].map((x) => (
            <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.004, 2 - i * 2.4]}>
              <planeGeometry args={[0.1, 1.2]} />
              <meshStandardMaterial color="#9a9a90" roughness={0.8} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Sa voiture (sans toit vitré devant lui : on le voit) */}
      <Shadowed>
        <Car position={[0, 0, 0]} color={BRAND_RED} cabin={false} />
        <mesh position={[0, 1.08, 0.5]} rotation={[-1.1, 0, 0]}>
          <torusGeometry args={[0.2, 0.025, 10, 32]} />
          <meshStandardMaterial color="#141418" roughness={0.5} />
        </mesh>
        <group position={[0, -0.02, -0.1]}>
          <ClayPerson position={[0, 0, 0]} pose={driverPose(f)} skin="#e9c6a5" shirt="#3a3d46" pants="#1c1d22" hipY={0.62} />
        </group>
      </Shadowed>
      {/* Le bouchon : des voitures arrêtées à perte de vue, phares allumés */}
      {JAM.map((c, i) => (
        <Car key={i} position={[c.x, 0, c.z]} color={c.color} lights={0.7 + 0.3 * random(`l-${i}`)} />
      ))}
      <GatedHtml id="tag-gauche" position={[0, 1.95, -0.1]} visible={tag > 0.001}>
        <Tag text="C'EST LES BOUCHONS !" color={ME_BLUE} s={tag} size={36} />
      </GatedHtml>
      <PanelEffects focus={cam.focus} range={1.6} bokeh={4} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};

/* -------------------------------------------------------------------------- */
/*  Panneau droit : son pote en retard                                         */
/* -------------------------------------------------------------------------- */

const friendZ = (f: number) => lerp(f, [KEY.friendIn, KEY.point + 6], [-7.5, -2.4], null);
const running = (f: number) => 1 - lerp(f, [KEY.point - 2, KEY.point + 8], [0, 1]);

const rightCam = (videoFrame: number): Cam & { focus: Vec3 } => {
  const f = warp(videoFrame);
  const z = friendZ(f);
  const s = springAt(f, KEY.point, 18);
  const target: Vec3 = [0.02, 1.15, mix3([0, 0, -4.2], [0, 0, z], 0.6)[2]];
  const pos = mix3([0.12, 2.3, 2.75], [0.1, 2.25, 2.35], s);
  return { pos: withPunch(videoFrame, pos, target), target, fov: 50, focus: [0, 1.3, z] };
};

const friendPose = (f: number): ClayPose => {
  const run = running(f);
  const ph = f * 0.5;
  const sw = Math.sin(ph) * run;
  const watch = window01(f, KEY.friendIn + 14, KEY.friendIn + 20, KEY.friendIn + 30, KEY.friendIn + 36);
  const panting = 1 - run;
  return {
    lHand: v(-0.26, 0.9 + 0.05 * sw, 0.2 * sw).lerp(v(-0.04, 1.32, 0.3), watch).lerp(v(-0.14, 0.62, 0.32), panting),
    rHand: v(0.26, 0.9 - 0.05 * sw, -0.2 * sw).lerp(v(0.14, 0.62, 0.32), panting),
    lFoot: v(-0.11, 0.07 + 0.14 * Math.max(0, sw), 0.24 * sw),
    rFoot: v(0.11, 0.07 + 0.14 * Math.max(0, -sw), -0.24 * sw),
    lean: 0.12 * run + 0.3 * panting,
    headPitch: 0.35 * watch - 0.15 * panting,
    headYaw: 0,
    gaze: [0, -0.8 * watch],
    eyeWide: 0.35,
    frown: 0.6,
    smile: -0.3,
    mouthOpen: 0.25 + 0.15 * Math.abs(Math.sin(f * 0.4)) * panting,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.5),
    blink: 0,
  };
};

const pointerPose = (f: number, friend: Vec3): ClayPose => {
  const p = springAt(f, KEY.point, 10);
  // Repère local du héros (il tourne le dos à la caméra, rotY = π) : le pote est devant lui (+z local).
  const shoulder = v(0.21, 1.34, 0);
  const local = v(-(friend[0] - -0.05), 1.45, -(friend[2] - 1.2));
  const aim = local.sub(shoulder).normalize().multiplyScalar(0.52).add(shoulder);
  return {
    lHand: v(-0.27, 0.86, 0.06),
    rHand: v(0.27, 0.86, 0.06).lerp(aim, p),
    headPitch: -0.05,
    frown: 0.7,
    smile: -0.2,
    blink: 0,
  };
};

const CLOCK_AT: Vec3 = [1.0, 0, -5.4];

export const RightPanel: React.FC = () => {
  const video = useCurrentFrame();
  const f = warp(video);
  const cam = rightCam(video);
  const z = friendZ(f);
  const bob = 0.035 * Math.abs(Math.sin(f * 0.5)) * running(f);
  const friend: Vec3 = [0.05, 0, z];
  const tag = springAt(f, KEY.tagRight, 16);
  return (
    <ThreeCanvas width={PANEL_W} height={PANEL_H} camera={{ fov: 50, near: 0.05, far: 60, position: [0.5, 1.8, 2.6] }} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={rightCam} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 6, 18]} />
      <ambientLight intensity={0.08} />
      <hemisphereLight args={['#5b6c94', '#120e0c', 0.3]} />
      <spotLight position={[0.4, 4.4, -1.6]} angle={0.62} penumbra={0.9} intensity={34} distance={11} decay={1.5} color="#fff0e2" target-position={[0, 0.9, -3.5]} castShadow />
      <pointLight position={[0.3, 2.2, z + 1.2]} color="#ffe6cc" intensity={5} distance={3} decay={2} />
      {/* Rim light du pote : il arrive dans le contre-jour */}
      <pointLight position={[0.6, 2.0, z - 0.9]} color="#cfe0ff" intensity={4} distance={2} decay={2} />
      <pointLight position={[-0.6, 1.4, z - 0.8]} color={BRAND_RED} intensity={3} distance={2} decay={2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#1a1b1f" roughness={0.6} metalness={0.1} />
      </mesh>
      {/* Mur de la rue avec quelques fenêtres chaudes */}
      <mesh position={[-1.7, 2.5, -6]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[20, 5]} />
        <meshStandardMaterial color="#141418" roughness={0.9} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-1.68, 2.2 + (i % 2) * 1.3, -3 - i * 1.8]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.6, 0.8]} />
          <meshStandardMaterial color="#000" emissive="#ffb46b" emissiveIntensity={random(`w-${i}`) > 0.4 ? 0.5 : 0.1} />
        </mesh>
      ))}
      {/* Horloge de rue : il est très en retard */}
      <group position={CLOCK_AT}>
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 2.8, 12]} />
          <meshStandardMaterial color="#202227" metalness={0.5} roughness={0.5} />
        </mesh>
        <group position={[0, 3.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.32, 0.32, 0.08, 40]} />
            <meshStandardMaterial color="#202227" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.01, 40]} />
            <meshStandardMaterial color="#f4efe4" emissive="#fff3d6" emissiveIntensity={0.5} />
          </mesh>
          {[
            [0.2, (-2 * Math.PI * 47) / 60, 0.012],
            [0.14, (-2 * Math.PI * (9.78 % 12)) / 12, 0.018],
          ].map(([len, ang, w], i) => (
            <mesh key={i} position={[(Math.sin(-ang) * len) / 2, 0.055, (-Math.cos(-ang) * len) / 2]} rotation={[0, ang, 0]}>
              <boxGeometry args={[w, 0.008, len]} />
              <meshStandardMaterial color={i === 0 ? BRAND_RED : '#111'} />
            </mesh>
          ))}
        </group>
      </group>
      <Shadowed>
        <group position={[friend[0], bob, friend[2]]}>
          <ClayPerson position={[0, 0, 0]} pose={friendPose(f)} skin="#c99c7a" shirt="#2f5a8a" pants="#1d1e22" />
        </group>
        {/* Lui, au premier plan, de dos : il pointe son pote du doigt */}
        <ClayPerson position={[-0.05, 0, 1.2]} rotY={Math.PI} pose={pointerPose(f, friend)} skin="#e9c6a5" shirt="#3a3d46" pants="#1c1d22" />
      </Shadowed>
      <Sweat frame={f} amount={1 - running(f) * 0.4} at={[friend[0], 1.62 + bob, friend[2]]} />
      <GatedHtml id="tag-droite" position={[friend[0], 2.12, friend[2]]} visible={tag > 0.001}>
        <Tag text="IL EST MAL ORGANISÉ" color={BRAND_RED} s={tag} size={36} />
      </GatedHtml>
      <PanelEffects focus={cam.focus} range={1.8} bokeh={3} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
