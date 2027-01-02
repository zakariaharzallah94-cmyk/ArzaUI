import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { AbsoluteFill, Html5Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Forest } from './scene/Forest';
import { Story } from './scene/Story';
import { Dust } from './scene/Fx3D';
import { CutFlash, FilmLook, RoadTo1000, TitleCard, WordCaptions, YELLOW, CYAN, RED } from './Overlays';
import { CHUNKS, CUTS, DURATION, KEY, VOICE_PARTS, cameraAt, dofAt, worldFrame } from './timeline';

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

const CAMERA_PROPS = { fov: 38, near: 0.02, far: 60, position: [0.2, 9.5, 10] as [number, number, number] };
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
  const wf = worldFrame(frame);
  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR}>
      {/* Doit rester le premier enfant : il passe avant le rendu final de Remotion. */}
      <FrameDriver />
      <color attach="background" args={['#05070a']} />
      <fog attach="fog" args={['#05070a', 3.5, 12]} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={0.5} color="#6fb8ff" position={[0, 5, -3]} rotation={[Math.PI / 3, 0, 0]} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={0.4} color="#ffcf8a" position={[0, 1, 4]} scale={[3, 1, 1]} />
      </Environment>

      {/* Clair de lune bleuté + contre-jour (rim light) qui détache les silhouettes */}
      <ambientLight intensity={0.05} color="#9fc4ff" />
      <directionalLight position={[-2, 6, 2]} intensity={0.35} color="#8fb6ff" />
      <directionalLight position={[0, 3, -5]} intensity={1.3} color="#7fd8ff" />
      <Spot x={0} z={0.1} color="#bcd8ff" intensity={4} />
      <Beam x={0} z={0.1} color="#9fd8ff" opacity={0.045} />

      <Dust frame={wf} />
      <Forest frame={wf} />
      <Story />
      {process.env.REMOTION_FX === '0' ? null : <Effects />}
      <LateFirstRender />
    </ThreeCanvas>
  );
};

/* -------------------------------------------------------------------------- */
/*  Composition principale                                                     */
/* -------------------------------------------------------------------------- */

export type CoffreInterditProps = {
  /** Nombre d'abonnés affiché dans la jauge ROAD TO 1000. */
  subscribers: number;
  /** Musique de fond (ex. staticFile('musique.mp3')) : sur TikTok, une musique « Cinematic Suspense ». */
  musicSrc: string | null;
};

const Sfx: React.FC<{ at: number; file: string; volume: number }> = ({ at, file, volume }) => (
  <Sequence from={Math.max(at, 0)} durationInFrames={200} name={`Son · ${file}`}>
    <Html5Audio src={staticFile(`sfx/${file}`)} volume={volume} />
  </Sequence>
);

/* Les textes à l'écran du brief. */
const TITLES: { from: number; to: number; top: number; size: number; zoom?: boolean; shake?: boolean; parts: { t: string; c?: string; badge?: boolean }[][] }[] = [
  { from: 4, to: 92, top: 300, size: 118, parts: [[{ t: 'LE COFFRE' }], [{ t: 'INTERDIT', c: YELLOW }]] },
  { from: KEY.eyes - 4, to: KEY.eyes + 92, top: 300, size: 96, zoom: true, parts: [[{ t: 'LE POUVOIR DE LA' }], [{ t: 'MÉTACOGNITION', c: CYAN }]] },
  { from: KEY.tomPanic, to: KEY.tomPanic + 95, top: 300, size: 100, shake: true, parts: [[{ t: 'PANIQUE', c: RED }], [{ t: 'VS', badge: true }], [{ t: 'ANALYSE', c: CYAN }]] },
  { from: KEY.freeze + 4, to: DURATION, top: 280, size: 140, parts: [[{ t: 'CHOIX' }], [{ t: 'A', c: '#2f9bff' }, { t: 'ou' }, { t: 'B', c: '#ff2f45' }, { t: '?' }]] },
];

const GAUGE_PRESS = 46;

/*
 * Rendu en deux couches (facultatif) : REMOTION_LAYER=3d ne rend que la scène,
 * REMOTION_LAYER=overlay ne rend que les textes, la jauge et le son sur fond
 * transparent. Sans variable, tout est rendu d'un coup.
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';

export const CoffreInterdit: React.FC<CoffreInterditProps> = ({ subscribers, musicSrc }) => (
  <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : '#05070a' }}>
    {LAYER !== 'overlay' ? (
      <>
        <Scene3D />
        <FilmLook />
        <CutFlash frames={[KEY.chestOpen, KEY.monster + 18, KEY.freeze]} />
      </>
    ) : null}
    {LAYER !== '3d' ? <Overlay subscribers={subscribers} musicSrc={musicSrc} /> : null}
  </AbsoluteFill>
);

const Overlay: React.FC<CoffreInterditProps> = ({ subscribers, musicSrc }) => (
  <AbsoluteFill>
    {musicSrc ? <Html5Audio src={musicSrc} volume={0.25} /> : null}
    {VOICE_PARTS.map((part) => (
      <Sequence key={part.file} from={part.from} name={`Voix · ${part.file}`}>
        <Html5Audio src={staticFile(part.file)} volume={1} />
      </Sequence>
    ))}

    {/* Bruitages du brief */}
    <Sfx at={0} file="boom.wav" volume={0.9} />
    <Sfx at={KEY.chestOpen - 2} file="magie.wav" volume={0.55} />
    <Sfx at={KEY.chestOpen - 1} file="boom.wav" volume={0.45} />
    <Sfx at={KEY.quake} file="seisme.wav" volume={0.35} />
    <Sfx at={KEY.monster + 4} file="grondement.wav" volume={0.8} />
    <Sfx at={KEY.tomPanic + 4} file="cri.wav" volume={0.3} />
    <Sfx at={KEY.freeze} file="tictac.wav" volume={0.55} />
    {CUTS.filter((c) => c > 0).map((at) => (
      <Sequence key={at} from={at - 2} durationInFrames={40} name="Son · coupe">
        <Html5Audio src="https://remotion.media/whoosh.wav" volume={0.06} />
      </Sequence>
    ))}
    <Sequence from={KEY.gauge + GAUGE_PRESS} durationInFrames={40} name="Son · abonnement">
      <Html5Audio src="https://remotion.media/switch.wav" volume={1.2} trimBefore={3} />
    </Sequence>

    {TITLES.map((t) => (
      <Sequence key={t.from} from={t.from} durationInFrames={t.to - t.from} name={`Titre · ${t.parts.flat().map((p) => p.t).join(' ')}`}>
        <TitleCard parts={t.parts} duration={t.to - t.from} top={t.top} size={t.size} zoom={t.zoom} shake={t.shake} />
      </Sequence>
    ))}

    {/* Sous-titres de la voix : plus petits, sous les titres */}
    <WordCaptions chunks={CHUNKS} top={1180} maxSize={64} />

    <Sequence from={KEY.gauge} name="Jauge ROAD TO 1000 + CTA">
      <RoadTo1000 subscribers={subscribers} goal={1000} fillAt={[4, 26]} buttonAt={12} pressAt={GAUGE_PRESS} />
    </Sequence>
  </AbsoluteFill>
);
