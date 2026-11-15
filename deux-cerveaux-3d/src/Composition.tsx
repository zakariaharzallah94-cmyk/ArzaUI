import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { AbsoluteFill, Html5Audio, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { Cast } from './scene/Cast';
import { Dust } from './scene/Fx3D';
import { CYAN, Caption, Captions, FilmLook, RED, RoadTo1000, YELLOW } from './Overlays';
import { HERO_X, KEY, OUTRO, SOMN_X, cameraAt } from './timeline';

/* -------------------------------------------------------------------------- */
/*  Caméra + post-traitement                                                   */
/* -------------------------------------------------------------------------- */

/*
 * La caméra est pilotée par la frame (travellings et zooms interpolés dans
 * timeline.ts). <CameraControls> de drei est fait pour l'interaction à la
 * souris et amortit ses mouvements en temps réel : en rendu Remotion, chaque
 * image doit être calculée sans dépendre de la précédente, donc on place la
 * caméra directement, puis on lance le rendu WebGL.
 */
const FrameDriver: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    const { pos, target } = cameraAt(frame);
    camera.position.set(...pos);
    camera.lookAt(...target);
    camera.updateMatrixWorld();
    advance(performance.now());
  }, [frame, camera, advance]);
  return null;
};

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus } = cameraAt(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <DepthOfField target={focus} worldFocusRange={1.3} bokehScale={4.5} resolutionScale={0.5} />
      {/* Seuls les matériaux très lumineux (le Héros, les symboles) dépassent le seuil */}
      <Bloom intensity={1.0} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};

/* Faisceau de projecteur visible dans le brouillard (cône dégradé, additif). */
const Beam: React.FC<{ x: number; z?: number; color: string; opacity: number }> = ({ x, z = 0.15, color, opacity }) => {
  const alpha = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 128;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#000');
    grad.addColorStop(0.15, '#fff');
    grad.addColorStop(1, '#000');
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh position={[x, 2.4, z]}>
      <coneGeometry args={[0.95, 4.8, 48, 1, true]} />
      <meshBasicMaterial
        color={color}
        alphaMap={alpha}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
        fog={false}
      />
    </mesh>
  );
};

/* Projecteur ciblé sur un personnage. */
const Spot: React.FC<{ x: number; z?: number; color: string; intensity: number }> = ({ x, z = 0, color, intensity }) => {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(x, 0.9, z);
    return o;
  }, [x, z]);
  return (
    <>
      <primitive object={target} />
      <spotLight position={[x, 4.8, z + 0.6]} target={target} angle={0.36} penumbra={0.75} intensity={intensity} distance={10} decay={1.4} color={color} />
    </>
  );
};

const CAMERA_PROPS = { fov: 36, near: 0.05, far: 40, position: [0, 1.68, 1.55] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };

const Scene3D: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS}>
      {/* Doit rester le premier enfant : il passe avant le rendu final de Remotion. */}
      <FrameDriver />
      <color attach="background" args={['#111111']} />
      <fog attach="fog" args={['#111111', 5.5, 13]} />

      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.2} color="#ffd9b0" position={[-3, 3, 3]} rotation={[0, Math.PI / 4, 0]} scale={[3, 2, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#9fe9ff" position={[3, 2.5, -2]} rotation={[0, -Math.PI / 1.5, 0]} scale={[2, 3, 1]} />
      </Environment>

      <ambientLight intensity={0.07} color="#ffffff" />
      <directionalLight position={[0, 3, -4]} intensity={0.7} color="#7fa6ff" />
      <Spot x={SOMN_X} color="#ffe2c2" intensity={14} />
      <Spot x={HERO_X} color="#e8fbff" intensity={14} />
      <Spot x={0} z={-0.35} color="#ffd2a8" intensity={6} />
      <Beam x={SOMN_X} color="#ffd9b0" opacity={0.06} />
      <Beam x={HERO_X} color="#bff4ff" opacity={0.07} />

      {/* Sol légèrement brillant : reflets des projecteurs et du Héros */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshPhysicalMaterial color="#0e0e0f" roughness={0.38} metalness={0.25} clearcoat={0.5} clearcoatRoughness={0.3} />
      </mesh>

      <Dust frame={frame} />
      <Cast />
      <Effects />
    </ThreeCanvas>
  );
};

/* -------------------------------------------------------------------------- */
/*  Textes (frames absolues)                                                   */
/* -------------------------------------------------------------------------- */

const TEXTS: Caption[] = [
  // Hook
  { from: 10, to: 72, parts: [{ t: 'La' }, { t: 'métacognition,', c: CYAN }] },
  { from: 72, to: 128, parts: [{ t: "ce n'est pas un" }, { t: 'mot compliqué.', c: YELLOW }] },
  { from: 128, to: 183, parts: [{ t: "C'est juste" }, { t: 'la différence', c: YELLOW }] },
  { from: 183, to: 238, parts: [{ t: 'entre ces' }, { t: 'deux cerveaux.', c: CYAN }] },
  // Situation 1
  { from: 300, to: 420, parts: [{ t: 'Le premier' }, { t: 'réagit.', c: RED }] },
  { from: 500, to: 590, parts: [{ t: 'Le second' }, { t: 'se demande :' }] },
  { from: 590, to: 740, parts: [{ t: '« Est-ce que' }, { t: "c'est vrai ? »", c: CYAN }] },
  // Situation 2
  { from: 790, to: 900, parts: [{ t: 'Le premier' }, { t: 'relit bêtement.', c: RED }] },
  { from: 925, to: 1010, parts: [{ t: 'Le second' }, { t: 'se teste', c: CYAN }] },
  { from: 1010, to: 1095, parts: [{ t: 'pour voir' }, { t: "ce qu'il a" }] },
  { from: 1095, to: 1195, parts: [{ t: 'vraiment' }, { t: 'retenu.', c: YELLOW }] },
  // Situation 3
  { from: 1300, to: 1420, parts: [{ t: 'Le premier défend' }, { t: 'son ego.', c: RED }] },
  { from: 1450, to: 1530, parts: [{ t: 'Le second' }, { t: 'doute', c: CYAN }] },
  { from: 1530, to: 1645, parts: [{ t: 'de sa propre' }, { t: 'réalité.', c: CYAN }] },
  // Conclusion
  { from: 1655, to: 1715, parts: [{ t: "C'est ça," }, { t: "l'éveil.", c: CYAN }] },
  { from: 1715, to: 1800, parts: [{ t: 'Abonne-toi pour' }, { t: 'enlever ta bâche.', c: YELLOW }] },
];

/* -------------------------------------------------------------------------- */
/*  Composition principale                                                     */
/* -------------------------------------------------------------------------- */

export type DeuxCerveauxProps = {
  /** Nombre d'abonnés affiché dans la jauge ROAD TO 1000. */
  subscribers: number;
  /** Musique de fond facultative, ex. staticFile('piano.mp3'). */
  musicSrc: string | null;
};

const SFX = {
  whoosh: 'https://remotion.media/whoosh.wav',
  ding: 'https://remotion.media/ding.wav',
  click: 'https://remotion.media/switch.wav',
};

const GAUGE_AT = OUTRO.from + 45;
const PRESS_AT = 95; // frame locale de la jauge où le bouton passe à « ABONNÉ »

const Sfx: React.FC<{ at: number; src: string; volume: number; trim?: number }> = ({ at, src, volume, trim }) => (
  <Sequence from={at} durationInFrames={90} name={`Son · ${src.split('/').pop()}`}>
    <Html5Audio src={src} volume={volume} trimBefore={trim} />
  </Sequence>
);

export const DeuxCerveaux: React.FC<DeuxCerveauxProps> = ({ subscribers, musicSrc }) => (
  <AbsoluteFill style={{ backgroundColor: '#111111' }}>
    <Scene3D />
    <FilmLook />

    {musicSrc ? <Html5Audio src={musicSrc} volume={0.25} /> : null}
    <Sfx at={235} src={SFX.whoosh} volume={0.3} />
    <Sfx at={KEY.share} src={SFX.click} volume={1.4} trim={3} />
    <Sfx at={KEY.heroVerdict + 25} src={SFX.ding} volume={0.3} />
    <Sfx at={745} src={SFX.whoosh} volume={0.25} />
    <Sfx at={1150} src={SFX.ding} volume={0.3} />
    <Sfx at={1195} src={SFX.whoosh} volume={0.25} />
    <Sfx at={KEY.ripBand} src={SFX.whoosh} volume={0.35} />
    <Sfx at={GAUGE_AT + PRESS_AT} src={SFX.click} volume={1.5} trim={3} />

    <Captions captions={TEXTS} />

    <Sequence from={GAUGE_AT} name="Jauge ROAD TO 1000 + CTA">
      <RoadTo1000 subscribers={subscribers} goal={1000} fillAt={[5, 40]} buttonAt={22} pressAt={PRESS_AT} />
    </Sequence>
  </AbsoluteFill>
);
