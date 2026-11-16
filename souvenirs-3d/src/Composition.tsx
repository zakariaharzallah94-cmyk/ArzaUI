import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { AbsoluteFill, Html5Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Memories } from './scene/Memories';
import { Dust } from './scene/Fx3D';
import { CutFlash, FilmLook, RoadTo1000, WordCaptions } from './Overlays';
import { CHUNKS, CUTS, KEY, SECTION_STARTS, VOICE_PARTS, cameraAt, dofAt } from './timeline';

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

/*
 * Au tout premier rendu d'un onglet, le post-traitement (flou, bloom) s'installe
 * APRÈS le passage de FrameDriver : l'image sortirait sans effets. Ce composant,
 * placé en dernier, relance un rendu une fois que tout est en place.
 */
const LateFirstRender: React.FC = () => {
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    // Le composer finit de s'installer de façon asynchrone : on attend deux
    // rafraîchissements avant de relancer le rendu et de libérer l'image.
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

const FX = process.env.REMOTION_FX ?? 'all';

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus } = cameraAt(frame);
  // Le flou de profondeur de champ est interpolé : la foule s'efface derrière le Héros (S3).
  const { range, bokeh } = dofAt(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      {FX === 'bloom' ? <></> : <DepthOfField target={focus} worldFocusRange={range} bokehScale={bokeh} resolutionScale={0.5} />}
      {/* Seuls les matériaux très lumineux (le Héros, les symboles) dépassent le seuil */}
      {FX === 'dof' ? <></> : <Bloom intensity={0.45} luminanceThreshold={0.95} luminanceSmoothing={0.2} mipmapBlur />}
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

const CAMERA_PROPS = { fov: 36, near: 0.02, far: 40, position: [0.9, 1.75, 3.6] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
/*
 * Résolution interne de la 3D. Sans carte graphique (rendu logiciel), c'est elle
 * qui coûte le plus : REMOTION_DPR=0.55 divise le temps de rendu par ~3.
 * Sur une machine avec GPU, laisser 1.
 */
const DPR = Number(process.env.REMOTION_DPR ?? 1);

const Scene3D: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR}>
      {/* Doit rester le premier enfant : il passe avant le rendu final de Remotion. */}
      <FrameDriver />
      <color attach="background" args={['#0D0D0D']} />
      <fog attach="fog" args={['#0D0D0D', 4.5, 11]} />

      {/* Environnement lumineux : c'est lui que le verre des souvenirs réfléchit et réfracte */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.0} color="#ffd9b0" position={[-3, 3, 3]} rotation={[0, Math.PI / 4, 0]} scale={[3, 2, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#9fe9ff" position={[3, 2.5, -2]} rotation={[0, -Math.PI / 1.5, 0]} scale={[2, 3, 1]} />
        <Lightformer form="circle" intensity={1.2} color="#ffffff" position={[0, 5, 1]} rotation={[Math.PI / 2, 0, 0]} scale={2} />
        <Lightformer form="ring" intensity={1.2} color="#c45cff" position={[0, 1.5, -4]} scale={2.5} />
      </Environment>

      <ambientLight intensity={0.08} color="#ffffff" />
      <directionalLight position={[0, 3, -4]} intensity={0.8} color="#7fa6ff" />
      <directionalLight position={[2, 4, 4]} intensity={0.35} color="#ffe2c2" />
      <Spot x={0} z={0} color="#e8fbff" intensity={6} />
      <Beam x={0} z={0.1} color="#bff4ff" opacity={0.06} />

      {/* Sol légèrement brillant */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshPhysicalMaterial color="#0c0c0d" roughness={0.38} metalness={0.25} clearcoat={0.5} clearcoatRoughness={0.3} />
      </mesh>

      <Dust frame={frame} />
      <Memories />
      {process.env.REMOTION_FX === '0' ? null : <Effects />}
      <LateFirstRender />
    </ThreeCanvas>
  );
};

/* -------------------------------------------------------------------------- */
/*  Composition principale                                                     */
/* -------------------------------------------------------------------------- */

export type SouvenirsProps = {
  /** Nombre d'abonnés affiché dans la jauge ROAD TO 1000. */
  subscribers: number;
  /** Musique de fond facultative, ex. staticFile('musique.mp3'). */
  musicSrc: string | null;
};

const SFX = {
  whoosh: 'https://remotion.media/whoosh.wav',
  ding: 'https://remotion.media/ding.wav',
  click: 'https://remotion.media/switch.wav',
};

const GAUGE_PRESS = 70; // frame locale de la jauge où le bouton passe à « ABONNÉ »

const Sfx: React.FC<{ at: number; src: string; volume: number; trim?: number }> = ({ at, src, volume, trim }) => (
  <Sequence from={Math.max(at, 0)} durationInFrames={60} name={`Son · ${src.split('/').pop()}`}>
    <Html5Audio src={src} volume={volume} trimBefore={trim} />
  </Sequence>
);

/*
 * Rendu en deux couches (facultatif) : REMOTION_LAYER=3d ne rend que la scène,
 * REMOTION_LAYER=overlay ne rend que les textes, la jauge et le son sur fond
 * transparent. Sans variable, tout est rendu d'un coup.
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';
const SHOW_3D = LAYER !== 'overlay';
const SHOW_OVERLAY = LAYER !== '3d';

export const Souvenirs: React.FC<SouvenirsProps> = ({ subscribers, musicSrc }) => (
  <AbsoluteFill style={{ backgroundColor: SHOW_3D ? '#0D0D0D' : 'transparent' }}>
    {SHOW_3D ? (
      <>
        <Scene3D />
        <FilmLook />
        <CutFlash frames={[SECTION_STARTS[1], KEY.shatter]} />
      </>
    ) : null}
    {SHOW_OVERLAY ? <Overlay subscribers={subscribers} musicSrc={musicSrc} /> : null}
  </AbsoluteFill>
);

const Overlay: React.FC<SouvenirsProps> = ({ subscribers, musicSrc }) => (
  <AbsoluteFill>
    {musicSrc ? <Html5Audio src={musicSrc} volume={0.22} /> : null}
    {VOICE_PARTS.map((part) => (
      <Sequence key={part.file} from={part.from} name={`Voix · ${part.file}`}>
        <Html5Audio src={staticFile(part.file)} volume={1} />
      </Sequence>
    ))}

    {/* Coupe brutale, éclatement, apparition des souvenirs, CTA */}
    <Sfx at={SECTION_STARTS[1] - 2} src={SFX.whoosh} volume={0.3} />
    {CUTS.filter((c) => c > 0 && !SECTION_STARTS.includes(c)).map((at) => (
      <Sfx key={`cut${at}`} at={at - 2} src={SFX.whoosh} volume={0.07} />
    ))}
    <Sfx at={KEY.touch - 2} src={SFX.click} volume={0.6} trim={3} />
    <Sfx at={KEY.shatter - 1} src={SFX.whoosh} volume={0.4} />
    <Sfx at={KEY.reform - 4} src={SFX.ding} volume={0.25} />
    <Sfx at={KEY.orbsIn} src={SFX.ding} volume={0.18} />
    <Sfx at={SECTION_STARTS[3] - 2} src={SFX.whoosh} volume={0.22} />
    <Sfx at={KEY.gauge + GAUGE_PRESS} src={SFX.click} volume={1.2} trim={3} />

    <WordCaptions chunks={CHUNKS} />

    <Sequence from={KEY.gauge} name="Jauge ROAD TO 1000 + CTA">
      <RoadTo1000 subscribers={subscribers} goal={1000} fillAt={[4, 26]} buttonAt={12} pressAt={GAUGE_PRESS} />
    </Sequence>
  </AbsoluteFill>
);
