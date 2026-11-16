import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, HueSaturation, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { Hero } from './components/Hero';
import { Lever } from './components/Lever';
import { Dust, GoldParticles } from './components/Particles';
import { Pose, Stickman, v } from './components/Stickman';
import { Tracks } from './components/Tracks';
import { Train } from './components/Train';
import { BG, CTA, GOLD, GOLDEN, GREY, GREYS, HERO, KEY, cameraAt, dofAt, frozen, lerp, saturationAt, window01, worldTime } from './timeline';

/*
 * La scène 3D : ThreeCanvas, caméra, lumières, post-traitement.
 * Tout est calculé à partir de useCurrentFrame() : aucune image ne dépend de
 * la précédente, le rendu est déterministe.
 */

/* Place la caméra pour la frame courante, puis lance le rendu WebGL. Doit rester le premier enfant. */
const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    const { pos, target, fov } = cameraAt(frame);
    camera.position.set(...pos);
    camera.lookAt(...target);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    advance(performance.now());
  }, [frame, camera, advance]);
  return null;
};

/* Le composer s'installe de façon asynchrone : on attend qu'il soit prêt avant de libérer la toute première image. */
const WaitForEffects: React.FC = () => {
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    const handle = delayRender('Installation du post-traitement');
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        advance(performance.now());
        continueRender(handle);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      continueRender(handle);
    };
  }, [advance]);
  return null;
};

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus } = cameraAt(frame);
  const { range, bokeh } = dofAt(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <DepthOfField target={focus} worldFocusRange={range} bokehScale={bokeh} resolutionScale={0.5} />
      <Bloom intensity={0.75} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
      <HueSaturation saturation={saturationAt(frame)} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.28} darkness={0.72} />
    </EffectComposer>
  );
};

/* Projecteur dirigé vers un point. */
const Spot: React.FC<{ from: [number, number, number]; to: [number, number, number]; color: string; intensity: number; angle?: number }> = ({ from, to, color, intensity, angle = 0.4 }) => {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...to);
    return o;
  }, [to[0], to[1], to[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <primitive object={target} />
      <spotLight position={from} target={target} angle={angle} penumbra={0.8} intensity={intensity} distance={14} decay={1.5} color={color} />
    </>
  );
};

/* Pose des personnages attachés : bras le long du corps, face à nous ; la peur leur fait tourner la tête. */
const tiedPose = (i: number, t: number, fear: number): Pose => ({
  lHand: v(-0.13, 1.0, 0.07),
  rHand: v(0.13, 1.0, 0.07),
  lFoot: v(-0.06, 0.05, 0.02),
  rFoot: v(0.06, 0.05, 0.02),
  headYaw: Math.sin(t * 0.02 + i * 1.9) * 0.12 * (1 - fear) + (i % 2 ? 0.45 : -0.4) * fear,
  headPitch: 0.04 - fear * 0.1,
  headRoll: Math.sin(t * 0.017 + i) * 0.03,
  frown: fear * 0.8,
});

const Cast: React.FC<{ frame: number }> = ({ frame }) => {
  const t = worldTime(frame);
  const lit = lerp(frame, [KEY.greysLit, KEY.greysLit + 18], [0, 1]);
  const fear = lerp(frame, [KEY.headlightOn + 30, KEY.timeStop], [0, 1]);
  // Le doré pulse quand la voix parle de lui, puis garde une respiration lente.
  const pulse = window01(frame, KEY.goldPulse, KEY.goldPulse + 10, KEY.goldPulse + 50, KEY.goldPulse + 75) * (0.5 + 0.5 * Math.sin((frame - KEY.goldPulse) * 0.42));
  const goldGlow = 0.85 + Math.sin(t * 0.06) * 0.08 + pulse * 0.9;
  return (
    <group>
      {/* Voie de gauche : 5 inconnus, gris mat */}
      {GREYS.map((p, i) => (
        <Stickman key={i} position={p} rotY={i % 2 ? 0.12 : -0.1} pose={tiedPose(i, t, fear)} color={GREY} glow={0.02 + lit * 0.1} tied />
      ))}
      <Spot from={[-2.8, 5.2, 2.4]} to={[GREYS[2][0], 1.0, GREYS[2][2]]} color="#cfd8e6" intensity={lit * 30} angle={0.5} />

      {/* Voie de droite : la personne qui compte, dorée */}
      <Stickman position={GOLDEN} rotY={-0.12} pose={tiedPose(7, t, fear)} color={GOLD} glow={goldGlow} tied />
      <pointLight position={[GOLDEN[0], 1.3, GOLDEN[2] - 0.5]} color={GOLD} intensity={1.4 + pulse * 3} distance={3.2} decay={2} />
      <GoldParticles frame={frame} boost={pulse} />
    </group>
  );
};

const CAMERA_PROPS = { fov: 38, near: 0.05, far: 140, position: [1.6, 1.66, -1.55] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
/* Résolution interne de la 3D (1 = pleine résolution). */
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  const stop = frozen(frame);
  // Le projecteur au-dessus du Héros : seul éclairage du hook, plus discret ensuite.
  const topLight = lerp(frame, [0, 12], [0.6, 1]) * (1 - 0.35 * lerp(frame, [90, 240], [0, 1])) + 0.35 * lerp(frame, [300, 320], [0, 1]) * (1 - lerp(frame, [CTA.from, CTA.from + 20], [0, 1]));
  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR}>
      <CameraRig />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 10, 70]} />

      {/* Reflets : sans environnement, les rails métalliques resteraient noirs */}
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={0.9} color="#8fb0ff" position={[-4, 6, -4]} rotation={[Math.PI / 3, 0.4, 0]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={0.35} color="#dfe9ff" position={[3, 4, 5]} rotation={[-Math.PI / 3, 0, 0]} scale={[4, 2, 1]} />
      </Environment>

      {/* Lumières : ambiante faible, lune froide, ponctuelles ciblées */}
      <ambientLight intensity={0.3} color="#b9c6dc" />
      <directionalLight position={[-6, 9, -4]} intensity={1.15 - stop * 0.2} color="#8fb0ff" />
      <Spot from={[HERO[0], 4.6, HERO[2] + 0.5]} to={[HERO[0], 1.2, HERO[2]]} color="#dff6ff" intensity={topLight * 22} angle={0.34} />
      <pointLight position={[HERO[0] + 0.1, 1.35, HERO[2] + 0.55]} color="#29E6FF" intensity={0.7} distance={2.6} decay={2} />

      <Tracks />
      <Train frame={frame} />
      <Lever frame={frame} />
      <Hero frame={frame} />
      <Cast frame={frame} />
      <Dust frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
