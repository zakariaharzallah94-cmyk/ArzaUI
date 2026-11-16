import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { BG, CROWD, KEY, Person, S3, S4, S5, cameraVideo, dofAt, heroSpot, heroZ, lerp, walking, warp, window01 } from './timeline';

/*
 * La scène 3D : une pièce plongée dans le noir, des personnages en pâte à
 * modeler, et des projecteurs (SpotLight à angle large + pénombre) avec
 * leur faisceau volumétrique.
 */

/* Place la caméra pour la frame courante, puis lance le rendu WebGL. Doit rester le premier enfant. */
const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    const { pos, target, fov } = cameraVideo(frame);
    camera.position.set(...pos);
    camera.lookAt(...target);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    advance(performance.now());
  }, [frame, camera, advance]);
  return null;
};

/* Le post-traitement s'installe de façon asynchrone : on l'attend avant la toute première image. */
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
  const { focus } = cameraVideo(frame);
  const { range, bokeh } = dofAt(warp(frame));
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <DepthOfField target={focus} worldFocusRange={range} bokehScale={bokeh} resolutionScale={0.5} />
      <Bloom intensity={0.9} luminanceThreshold={0.78} luminanceSmoothing={0.25} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.25} darkness={0.8} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Projecteur : vraie lumière + faisceau volumétrique + tache au sol           */
/* -------------------------------------------------------------------------- */

const useGradient = (stops: [number, string][], w = 4, h = 128, radial = false) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = radial ? 128 : w;
    c.height = radial ? 128 : h;
    const g = c.getContext('2d')!;
    const grad = radial ? g.createRadialGradient(64, 64, 0, 64, 64, 64) : g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => grad.addColorStop(o, col));
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    return new THREE.CanvasTexture(c);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

const SPOT_H = 6.2;

const Spotlight: React.FC<{ x: number; z: number; power: number; angle?: number; light?: boolean; tint?: string; haze?: number }> = ({ x, z, power, angle = 0.42, light = true, tint = '#fff6ea', haze = 1 }) => {
  const beam = useGradient([
    [0, '#000'],
    [0.08, '#fff'],
    [1, '#000'],
  ]);
  const pool = useGradient(
    [
      [0, '#fff'],
      [0.55, 'rgba(255,255,255,0.5)'],
      [1, 'rgba(255,255,255,0)'],
    ],
    0,
    0,
    true,
  );
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(x, 0.6, z);
  target.updateMatrixWorld();
  if (power <= 0.001) return null;
  const radius = Math.tan(angle) * SPOT_H;
  return (
    <group>
      {light ? (
        <>
          <primitive object={target} />
          <spotLight position={[x, SPOT_H, z + 0.3]} target={target} angle={angle} penumbra={0.85} intensity={power * 70} distance={14} decay={1.6} color={tint} />
        </>
      ) : null}
      {/* Faisceau volumétrique */}
      <mesh position={[x, SPOT_H / 2, z]}>
        <coneGeometry args={[radius, SPOT_H, 48, 1, true]} />
        <meshBasicMaterial color={tint} alphaMap={beam} transparent opacity={Math.min(0.09 * power, 0.22) * haze} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
      </mesh>
      {/* Tache de lumière au sol */}
      <mesh position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 0.95, 48]} />
        <meshBasicMaterial color={tint} map={pool} transparent opacity={Math.min(0.32 * power, 0.75) * haze} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Source lumineuse au plafond */}
      <mesh position={[x, SPOT_H, z]}>
        <sphereGeometry args={[0.12, 16, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le héros                                                                   */
/* -------------------------------------------------------------------------- */

const REST_L = v(-0.26, 0.82, 0.05);
const REST_R = v(0.26, 0.82, 0.05);

export const heroPose = (frame: number): ClayPose => {
  const walk = walking(frame);
  const ph = frame * 0.3;
  // Marche : jambes et bras qui se balancent, léger rebond.
  const step = Math.sin(ph) * walk;
  const lFoot = v(-0.11, 0.07 + Math.max(0, Math.sin(ph)) * 0.09 * walk, 0.02 + step * 0.2);
  const rFoot = v(0.11, 0.07 + Math.max(0, -Math.sin(ph)) * 0.09 * walk, 0.02 - step * 0.2);
  let lHand = REST_L.clone().add(v(0, 0, -step * 0.16));
  let rHand = REST_R.clone().add(v(0, 0, step * 0.16));

  // S2 : il voit la tache, la couvre de la main, panique.
  const notice = lerp(frame, [KEY.stain + 10, KEY.stain + 22], [0, 1]);
  const cover = window01(frame, KEY.panic - 6, KEY.panic + 8, KEY.spotOff - 30, KEY.spotOff);
  const panic = window01(frame, KEY.panic, KEY.panic + 12, S5.from, KEY.breathe);
  lHand = lHand.lerp(v(0.06, 1.24, 0.27), cover);
  rHand = rHand.lerp(v(0.3, 0.95, 0.12), cover * 0.6);
  const tremble = v(Math.sin(frame * 1.9) * 0.008, Math.sin(frame * 2.5) * 0.008, 0).multiplyScalar(panic);
  lHand.add(tremble);

  // S3–S4 : il regarde autour de lui, de plus en plus vite.
  const around = window01(frame, S3.from, S3.from + 10, S5.from - 6, S5.from + 4);
  const yaw = Math.sin((frame - S3.from) * 0.075 + (frame - S3.from) ** 2 * 0.00012) * 0.75 * around;
  // S5 : il regarde la caméra, respire, sourit enfin.
  const calm = lerp(frame, [KEY.spotOff, KEY.breathe + 10], [0, 1]);
  const breath = window01(frame, KEY.breathe, KEY.breathe + 22, KEY.breathe + 30, KEY.breathe + 55);

  const lookDown = notice * (1 - lerp(frame, [KEY.panic + 10, KEY.panic + 30], [0, 1]) * 0.6) * (1 - around);
  const blinkT = (frame + 9) % 84;
  return {
    lHand,
    rHand,
    lFoot,
    rFoot,
    lean: 0.04 * walk + 0.06 * panic - 0.03 * breath,
    headYaw: yaw + Math.sin(frame * 0.05) * 0.06 * walk,
    headPitch: 0.12 * walk + 0.42 * lookDown - 0.04 * breath,
    headRoll: Math.sin(frame * 0.04) * 0.04 * (1 - calm),
    gaze: [Math.sign(yaw) * Math.min(Math.abs(yaw) * 1.4, 1), -0.8 * lookDown],
    eyeWide: Math.max(panic, lerp(frame, [KEY.stain + 10, KEY.stain + 18], [0, 0.6]) * (1 - calm)),
    frown: Math.max(0.35 * (1 - calm), panic),
    mouthOpen: panic * 0.45 * (1 - around * 0.5),
    smile: -0.6 * (1 - calm) + 0.75 * calm,
    breathe: breath,
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) * (1 - panic) : 0,
  };
};

/* -------------------------------------------------------------------------- */
/*  La foule : chacun panique sous son propre projecteur                        */
/* -------------------------------------------------------------------------- */

const crowdPose = (p: Person, frame: number): ClayPose => {
  const fidget = Math.sin(frame * 0.09 + p.seed) * 0.03;
  const panic = lerp(frame, [p.on, p.on + 12], [0, 1]);
  return {
    lHand: p.phone ? v(-0.04, 1.08, 0.3) : v(-0.25 + fidget, 0.85, 0.06),
    rHand: p.phone ? v(0.05, 1.1 + fidget * 0.3, 0.32) : v(0.22, 0.98 + fidget, 0.16),
    lean: p.phone ? 0.12 : 0.08,
    headPitch: p.phone ? 0.5 : 0.62,
    headYaw: Math.sin(frame * 0.04 + p.seed) * 0.1,
    gaze: [Math.sin(frame * 0.07 + p.seed) * 0.4, -1],
    eyeWide: 0.4 * panic,
    frown: 0.4 + 0.6 * panic,
    mouthOpen: 0,
    smile: -0.8,
    blink: 0,
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 40, near: 0.05, far: 80, position: [0.35, 2.05, -0.8] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  // Toute l'animation suit l'horloge d'animation (warp), calée sur la voix.
  const frame = warp(useCurrentFrame());
  const z = heroZ(frame);
  const spot = heroSpot(frame);
  const stain = lerp(frame, [KEY.stain, KEY.stain + 26], [0, 1]);
  const pose = heroPose(frame);
  const sweat = window01(frame, KEY.panic + 4, KEY.panic + 16, S5.from, KEY.breathe);
  // La foule n'existe pour le spectateur qu'au dézoom : avant, elle est dans le noir complet, hors champ.
  const crowdVisible = frame >= S4.from && frame < S5.from;

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR}>
      <CameraRig />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 7, 26]} />

      <ambientLight intensity={0.06} color="#ffffff" />
      {/* Lumière de lune très faible : on devine les silhouettes au dézoom */}
      <directionalLight position={[-4, 8, 3]} intensity={0.22} color="#9aa8c4" />
      {/* S5 : une fois le projecteur éteint, un léger contre-jour rouge (identité ARZA) détache le héros du noir */}
      <pointLight position={[0, 1.8, -1.2]} color="#ff2b2b" intensity={lerp(frame, [KEY.spotOff, KEY.spotOff + 30], [0, 1.6])} distance={3} decay={2} />
      <pointLight position={[0.6, 1.6, 1.4]} color="#ffe2cf" intensity={lerp(frame, [KEY.spotOff + 6, KEY.spotOff + 36], [0, 0.35])} distance={3} decay={2} />

      {/* Lumière de face douce qui suit le héros : sans elle, son visage et son t-shirt restent noirs en gros plan */}
      <pointLight position={[0.3, 1.5, z + 1.5]} color="#fff1e4" intensity={0.9 * Math.min(spot, 1)} distance={3.2} decay={2} />

      {/* Sol */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#161618" roughness={0.9} />
      </mesh>

      {/* Le héros et son projecteur, qui le suit partout */}
      <ClayPerson position={[0, 0, z]} pose={pose} skin="#e9c6a5" shirt="#f4f2ee" pants="#25272d" stain={stain} />
      <Sweat frame={frame} amount={sweat} at={[0, 1.72, z]} rotY={pose.headYaw} />
      <Spotlight x={0} z={z} power={spot} angle={0.46 + 0.06 * window01(frame, KEY.blinding, KEY.blinding + 40, S3.from + 30, S3.to)} />

      {/* La foule : chacun son projecteur, chacun sa panique */}
      {crowdVisible
        ? CROWD.map((p, i) => {
            const on = lerp(frame, [p.on, p.on + 5], [0, 1]);
            return (
              <group key={i}>
                <ClayPerson position={[p.x, 0, p.z]} rotY={p.rotY} pose={crowdPose(p, frame)} skin={['#e9c6a5', '#c99c7a', '#8d5f45', '#f0d2b8'][i % 4]} shirt={p.color} phone={p.phone} phoneGlow={on} />
                {/* Projecteurs : vraies lumières pour les 8 premiers, faisceaux seuls pour les plus éloignés (rendu plus léger) */}
                <Spotlight x={p.x} z={p.z} power={on * 0.85} angle={0.34} light={i < 8} haze={0.45} />
                <Sweat frame={frame + i * 7} amount={on * (i % 3 === 0 ? 1 : 0.6)} at={[p.x, 1.6, p.z]} rotY={p.rotY} />
              </group>
            );
          })
        : null}

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};

