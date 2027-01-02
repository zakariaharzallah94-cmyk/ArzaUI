import React, { useLayoutEffect } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { AbsoluteFill, Html5Audio, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { Library } from './scene/Library';
import { Hero, Paper } from './scene/Hero';
import { ThoughtSphere } from './scene/ThoughtSphere';
import { CYAN, Caption, Captions, FilmLook, RoadTo1000, ThinkVsWrite, YELLOW } from './Overlays';
import { S1, S2, S3, S4, UNTANGLE, cameraAt } from './timeline';

/* -------------------------------------------------------------------------- */
/*  Caméra cinéma + mise au point (Depth of Field) pilotées par la frame        */
/* -------------------------------------------------------------------------- */

/*
 * Pilote de l'image : place la caméra selon la frame, PUIS lance un rendu.
 * Avec frameloop="never", Remotion ne fait qu'un rendu par image et les
 * callbacks useFrame classiques ne sont pas fiables ; le composer de
 * post-traitement a aussi besoin de ce passage, sinon l'image sort noire ou
 * avec la caméra de l'image précédente.
 */
const FrameDriver: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((state) => state.camera);
  const advance = useThree((state) => state.advance);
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
  const camera = useThree((state) => state.camera);
  const { focus } = cameraAt(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <DepthOfField target={focus} worldFocusRange={0.9} bokehScale={5} resolutionScale={0.5} />
      <Bloom intensity={1.4} luminanceThreshold={0.6} luminanceSmoothing={0.25} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};

/* Objet constant : un objet recréé à chaque image pousserait r3f à remplacer la caméra. */
const CAMERA_PROPS = { fov: 38, near: 0.05, far: 40, position: [1.15, 1.95, 4.6] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };

const Scene3D: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={CAMERA_PROPS}
      gl={GL_PROPS}
    >
      {/* Doit rester le premier enfant : il passe avant le rendu final de Remotion. */}
      <FrameDriver />
      <color attach="background" args={['#120c08']} />
      <fog attach="fog" args={['#120c08', 5.5, 12]} />

      {/* Reflets réalistes : environnement procédural (fenêtre chaude, contre-jour froid) */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#ffd2a1" position={[-3, 2.5, 2]} rotation={[0, Math.PI / 3, 0]} scale={[2.5, 1.6, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#8fb6ff" position={[3, 2.2, -2]} rotation={[0, -Math.PI / 1.5, 0]} scale={[1.5, 3, 1]} />
        <Lightformer form="circle" intensity={1.2} color="#ffffff" position={[0, 5, 1]} rotation={[Math.PI / 2, 0, 0]} scale={2} />
      </Environment>

      {/* Ambiance tamisée */}
      <ambientLight intensity={0.12} color="#ffd9b0" />
      <directionalLight position={[-2.5, 3.5, 3]} intensity={0.55} color="#ffcf9e" />
      <directionalLight position={[2.5, 3, -2.5]} intensity={1.1} color="#7fa6ff" />
      <spotLight position={[0, 4.2, 2.2]} angle={0.5} penumbra={1} intensity={6} distance={9} color="#ffe2bf" />

      <Library lampGlow={1} />
      <Paper />
      <Hero />
      <ThoughtSphere />
      <Effects />
    </ThreeCanvas>
  );
};

/* -------------------------------------------------------------------------- */
/*  Textes (frames relatives à chaque séquence)                                */
/* -------------------------------------------------------------------------- */

const TEXT_S1: Caption[] = [
  { from: 30, to: 140, parts: [{ t: 'Pourquoi tu' }] },
  { from: 140, to: 270, parts: [{ t: 'perds du' }, { t: 'temps', c: YELLOW }] },
  { from: 270, to: 440, parts: [{ t: 'en' }, { t: 'examen ?', c: YELLOW }] },
];

const TEXT_S2: Caption[] = [
  { from: 15, to: 85, parts: [{ t: 'Ton cerveau pense' }] },
  { from: 85, to: 155, parts: [{ t: 'en' }, { t: '0,1 s.', c: YELLOW }] },
  { from: 155, to: 215, parts: [{ t: 'Mais écrire' }] },
  { from: 215, to: 275, parts: [{ t: 'une phrase claire' }] },
  { from: 275, to: 340, parts: [{ t: 'prend' }, { t: '10 s.', c: '#ff6a45' }] },
  { from: 340, to: 395, parts: [{ t: "C'est l'illusion" }] },
  { from: 395, to: 448, parts: [{ t: 'de' }, { t: 'clarté.', c: YELLOW }] },
];

const TEXT_S3: Caption[] = [
  { from: 100, to: 180, parts: [{ t: 'La' }, { t: 'métacognition :', c: CYAN }] },
  { from: 180, to: 260, parts: [{ t: 'structure tes' }, { t: 'idées', c: CYAN }] },
  { from: 260, to: 350, parts: [{ t: 'avant', c: YELLOW }, { t: 'de faire' }] },
  { from: 350, to: 445, parts: [{ t: 'des phrases.' }] },
];

const TEXT_S4: Caption[] = [
  { from: 20, to: 100, parts: [{ t: 'Écris tes idées' }] },
  { from: 100, to: 180, parts: [{ t: 'brutes.', c: YELLOW }] },
  { from: 180, to: 270, parts: [{ t: 'Fais les' }, { t: 'liens logiques', c: CYAN }] },
  { from: 270, to: 450, parts: [{ t: 'à la fin.', c: YELLOW }] },
];

/* -------------------------------------------------------------------------- */
/*  Composition principale                                                     */
/* -------------------------------------------------------------------------- */

export type IllusionDeClarteProps = {
  /** Nombre d'abonnés affiché dans la jauge ROAD TO 1000 : à mettre à jour avant chaque rendu. */
  subscribers: number;
  /** Musique de fond facultative, ex. staticFile('piano.mp3'). */
  musicSrc: string | null;
};

const SFX = {
  whoosh: 'https://remotion.media/whoosh.wav',
  ding: 'https://remotion.media/ding.wav',
  click: 'https://remotion.media/switch.wav',
};

const GAUGE_AT = 240; // dans S4

export const IllusionDeClarte: React.FC<IllusionDeClarteProps> = ({ subscribers, musicSrc }) => (
  <AbsoluteFill style={{ backgroundColor: '#120c08' }}>
    <Scene3D />
    <FilmLook />

    {musicSrc ? <Html5Audio src={musicSrc} volume={0.3} /> : null}

    <Sequence from={S1.from} durationInFrames={S1.duration} name="1 · Le problème">
      <Captions captions={TEXT_S1} />
    </Sequence>

    <Sequence from={S2.from} durationInFrames={S2.duration} name="2 · L'illusion">
      <Html5Audio src={SFX.whoosh} volume={0.35} />
      <Captions captions={TEXT_S2} />
      <ThinkVsWrite thinkAt={85} writeFrom={155} writeTo={340} out={445} />
    </Sequence>

    <Sequence from={S3.from} durationInFrames={S3.duration} name="3 · La métacognition">
      <Html5Audio src={SFX.whoosh} volume={0.3} />
      <Sequence from={UNTANGLE.start - S3.from + 150} name="Son · fils alignés">
        <Html5Audio src={SFX.ding} volume={0.3} />
      </Sequence>
      <Captions captions={TEXT_S3} />
    </Sequence>

    <Sequence from={S4.from} durationInFrames={S4.duration} name="4 · Le hack">
      <Captions captions={TEXT_S4} />
      <Sequence from={GAUGE_AT} name="Jauge ROAD TO 1000 + CTA">
        <RoadTo1000 subscribers={subscribers} goal={1000} />
        <Sequence from={150} name="Son · abonnement">
          <Html5Audio src={SFX.click} trimBefore={3} volume={1.5} />
        </Sequence>
      </Sequence>
    </Sequence>
  </AbsoluteFill>
);
