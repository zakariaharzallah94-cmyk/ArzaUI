import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Outfit';
import { ClayV2, PoseV2, v } from './components/ClayV2';
import { CameraRig, Shadowed, WaitForEffects } from './common';
import { Palette } from './theme';

RectAreaLightUniformsLib.init();
const { fontFamily } = loadFont('normal', { weights: ['500', '800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Essai de style « studio premium » (6 s) : studio à fond arrondi (cyclo), éclairage doux de photo produit,
 * personnage v2, formes 3D qui flottent, et motion design 2D (titre cinétique, sous-titres à pastille, jauge).
 */

const FPS = 30;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const lerp = (f: number, i: number[], o: number[]) => interpolate(f, i, o, { ...clamp, easing: ease });
const springAt = (f: number, at: number, d = 18) => spring({ frame: f - at, fps: FPS, config: { damping: 200 }, durationInFrames: d });
type Vec3 = [number, number, number];

/* -------------------------------------------------------------------------- */
/*  Studio 3D                                                                    */
/* -------------------------------------------------------------------------- */

/** Cyclo : sol qui remonte en mur par un quart de cercle (pas d'horizon, comme en studio photo). */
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

const Effects: React.FC<{ focus: Vec3 }> = ({ focus }) => {
  const camera = useThree((s) => s.camera);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.5} distanceFalloff={0.8} intensity={1.6} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={2.2} bokehScale={2.2} resolutionScale={0.5} />
      <Bloom intensity={0.35} luminanceThreshold={0.85} luminanceSmoothing={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
      <Vignette offset={0.3} darkness={0.45} />
    </EffectComposer>
  );
};

/** Halo doux « peint » sur le cyclo (dégradé radial en coordonnées monde, qui suit la courbe du fond). */
const HALO_VERT = /* glsl */ `
varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const HALO_FRAG = /* glsl */ `
uniform vec3 uColor; uniform vec3 uCenter; uniform float uRadius; uniform float uOpacity;
varying vec3 vW;
void main() {
  float d = distance(vW * vec3(1.0, 0.8, 1.0), uCenter * vec3(1.0, 0.8, 1.0));
  float a = uOpacity * pow(1.0 - smoothstep(0.0, uRadius, d), 1.6);
  gl_FragColor = vec4(uColor, a);
}`;
const useHalo = (color: string) =>
  useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: HALO_VERT,
        fragmentShader: HALO_FRAG,
        uniforms: { uColor: { value: new THREE.Color(color) }, uCenter: { value: new THREE.Vector3(0, 2.3, -5.2) }, uRadius: { value: 5.2 }, uOpacity: { value: 0.6 } },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide,
      }),
    [color],
  );

/** Formes « motion design » en 3D : brillantes, qui flottent lentement autour du personnage. */
const Floaters: React.FC<{ f: number; p: Palette }> = ({ f, p }) => {
  const bob = (k: number) => 0.06 * Math.sin(f * 0.05 + k * 1.7);
  const pop = (k: number) => springAt(f, 8 + k * 5, 20);
  const Glossy: React.FC<{ color: string }> = ({ color }) => <meshPhysicalMaterial color={color} roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} metalness={0.05} />;
  return (
    <>
      <mesh position={[-0.85, 2.15 + bob(0), -0.9]} rotation={[0.9, f * 0.01, 0.4]} scale={pop(0)}>
        <torusGeometry args={[0.22, 0.075, 32, 64]} />
        <Glossy color={p.accent2} />
      </mesh>
      <mesh position={[0.88, 1.95 + bob(1), -0.6]} rotation={[0.3, 0.4, 0.9 + f * 0.006]} scale={pop(1)}>
        <capsuleGeometry args={[0.09, 0.26, 16, 32]} />
        <Glossy color={p.accent} />
      </mesh>
      <mesh position={[0.72, 0.7 + bob(2), 0.5]} scale={pop(2)}>
        <sphereGeometry args={[0.11, 32, 24]} />
        <Glossy color={p.accent3} />
      </mesh>
      <mesh position={[-0.7, 0.85 + bob(3), 0.35]} scale={pop(3)}>
        <sphereGeometry args={[0.065, 32, 24]} />
        <Glossy color={p.accent} />
      </mesh>
      <mesh position={[-1.1, 1.3 + bob(4), -1.6]} rotation={[0.2, 0.5 + f * 0.008, 0.2]} scale={pop(4)}>
        <boxGeometry args={[0.22, 0.22, 0.22]} />
        <Glossy color={p.accent3} />
      </mesh>
    </>
  );
};

const pose = (f: number): PoseV2 => {
  const think = springAt(f, 20, 22) * (1 - springAt(f, 96, 16));
  const idea = springAt(f, 100, 16);
  const blinkT = (Math.floor(f) + 9) % 64;
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  const rChin = v(0.04, 1.47, 0.24);
  const rRest = v(0.26, 0.86, 0.05);
  const rUp = v(0.3, 1.62, 0.12);
  const rHand = rRest.clone().lerp(rChin, think).lerp(rUp, idea);
  return {
    lHand: v(-0.27, 0.86 + 0.01 * breathe, 0.04),
    rHand,
    lean: 0.02 + 0.03 * think,
    headPitch: 0.05 + 0.06 * think - 0.08 * idea,
    headYaw: 0.18 * think - 0.1 * idea,
    headRoll: 0.1 * think,
    gaze: [0.5 * think, 0.4 * think + 0.2 * idea],
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
    brows: -0.3 * think + 0.9 * idea,
    smile: 0.25 - 0.3 * think + 0.75 * idea,
    mouthOpen: 0.4 * Math.max(0, idea - 0.4) * (1 - springAt(f, 128, 12)),
    breathe,
  };
};

const camAt = (f: number) => {
  const az = interpolate(f, [0, 180], [-0.38, 0.22], clamp);
  const r = interpolate(f, [0, 180], [5.0, 4.55], clamp);
  const target: Vec3 = [0, 1.42, 0];
  return { pos: [Math.sin(az) * r, 1.55, Math.cos(az) * r] as Vec3, target, fov: 36 };
};

const Studio3D: React.FC<{ p: Palette }> = ({ p }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cyclo = useCyclo();
  const halo = useHalo(p.halo);
  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 36, near: 0.05, far: 200, position: [0, 1.5, 3.5] }} gl={{ antialias: true }} dpr={1} shadows>
      <CameraRig cam={camAt} />
      <color attach="background" args={[p.bg]} />
      <fog attach="fog" args={[p.bgTop, 9, 26]} />
      <mesh geometry={cyclo} material={halo} renderOrder={1} />
      <mesh geometry={cyclo} receiveShadow>
        <meshStandardMaterial color={p.bg} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      {/* Éclairage de photo produit : softbox chaude (ombres douces), grand panneau de face, contre-jour coloré */}
      <hemisphereLight args={[p.bgTop, p.bg, 0.55]} />
      <spotLight
        position={[-2.6, 4.6, 3.2]}
        angle={0.55}
        penumbra={1}
        intensity={60}
        distance={14}
        decay={1.6}
        color={p.key}
        target-position={[0, 1, 0]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={8}
      />
      <rectAreaLight position={[1.8, 1.9, 2.6]} width={2.4} height={2.4} intensity={2.2} color={p.fill} onUpdate={(l) => l.lookAt(0, 1.1, 0)} />
      <spotLight position={[2.0, 2.6, -2.4]} angle={0.6} penumbra={1} intensity={30} distance={8} decay={1.6} color={p.rim} target-position={[0, 1.3, 0]} />
      <spotLight position={[-2.2, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={14} distance={8} decay={1.6} color={p.rim} target-position={[0, 1.2, 0]} />
      {/* Lumière de fond : halo doux sur le mur derrière le personnage (profondeur, dégradé) */}
      <spotLight position={[0, 0.6, -1.2]} angle={0.75} penumbra={1} intensity={45} distance={10} decay={1.4} color={p.fill} target-position={[0, 2.4, -5.2]} />
      <Shadowed>
        <ClayV2 position={[0, 0, 0]} rotY={0.12} pose={pose(f)} look={{ skin: p.skin, hair: p.hair, hoodie: p.hoodie, pants: p.pants, shoe: p.shoe, accent: p.accent }} />
        <Floaters f={f} p={p} />
      </Shadowed>
      <ContactShadows position={[0, 0.002, 0]} scale={5} blur={2.6} opacity={0.5} far={2.2} resolution={1024} color="#000000" />
      <Effects focus={[0, 1.55, 0]} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};

/* -------------------------------------------------------------------------- */
/*  Motion design 2D                                                            */
/* -------------------------------------------------------------------------- */

/** Ouverture : écran de la couleur d'accent qui s'ouvre en cercle. */
const CircleReveal: React.FC<{ p: Palette }> = ({ p }) => {
  const f = useCurrentFrame();
  const r = lerp(f, [1, 16], [0, 140]);
  if (f > 17) return null;
  return <AbsoluteFill style={{ background: p.accent, WebkitMaskImage: `radial-gradient(circle at 50% 42%, transparent ${r}%, black ${r + 0.5}%)` }} />;
};

/** Ligne de texte qui monte derrière un masque (révélation typographique). */
const MaskLine: React.FC<{ at: number; children: React.ReactNode; size: number; color: string; out?: number }> = ({ at, children, size, color, out = 999 }) => {
  const f = useCurrentFrame();
  const s = springAt(f, at, 16);
  const o = springAt(f, out, 12);
  return (
    <div style={{ overflow: 'hidden', lineHeight: 1.02, paddingBottom: 6 }}>
      <div style={{ transform: `translateY(${(1 - s) * 110 - o * 110}%)`, fontSize: size, color, fontWeight: 900, letterSpacing: -2 }}>{children}</div>
    </div>
  );
};

const Title: React.FC<{ p: Palette }> = ({ p }) => {
  const f = useCurrentFrame();
  const out = 78;
  const line = lerp(f, [26, 44], [0, 1]) * (1 - lerp(f, [out, out + 10], [0, 1]));
  const tag = springAt(f, 4, 14) * (1 - springAt(f, out, 12));
  return (
    <AbsoluteFill style={{ fontFamily, alignItems: 'center', paddingTop: 250 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, opacity: tag, transform: `translateY(${(1 - tag) * 20}px)`, fontSize: 30, fontWeight: 800, letterSpacing: 6, color: p.ink }}>
        <span style={{ width: 46, height: 4, borderRadius: 2, background: p.accent }} />
        ARZA · MÉTACOGNITION
        <span style={{ width: 46, height: 4, borderRadius: 2, background: p.accent }} />
      </div>
      <div style={{ marginTop: 18, textAlign: 'center', textShadow: `0 10px 30px ${p.inkShadow}` }}>
        <MaskLine at={8} size={132} color={p.ink} out={out}>
          TON CERVEAU
        </MaskLine>
        <MaskLine at={14} size={132} color={p.accent} out={out + 3}>
          TE MENT.
        </MaskLine>
      </div>
      {/* Soulignement tracé à la main */}
      <svg width={520} height={40} viewBox="0 0 520 40" style={{ marginTop: -6 }}>
        <path d="M10 26 C 120 8, 260 34, 510 14" stroke={p.accent} strokeWidth={10} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
      </svg>
    </AbsoluteFill>
  );
};

/** Sous-titres v2 : mots qui montent un par un, mot-clé posé sur une pastille qui s'étire. */
const WORDS: { t: string; at: number; key?: boolean }[] = [
  { t: 'ET', at: 92 },
  { t: 'TU', at: 97 },
  { t: 'NE', at: 102 },
  { t: 'LE', at: 106 },
  { t: 'VOIS', at: 110 },
  { t: 'MÊME', at: 118 },
  { t: 'PAS.', at: 124, key: true },
];
const Captions: React.FC<{ p: Palette }> = ({ p }) => {
  const f = useCurrentFrame();
  if (f < 90 || f > 172) return null;
  const out = springAt(f, 160, 10);
  return (
    <AbsoluteFill style={{ fontFamily, alignItems: 'center', paddingTop: 300, opacity: 1 - out }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 22px', maxWidth: 900, fontSize: 104, fontWeight: 900, letterSpacing: -1.5 }}>
        {WORDS.map((w) => {
          const s = springAt(f, w.at, 10);
          const pill = w.key ? springAt(f, w.at + 2, 12) : 0;
          return (
            <span key={w.t} style={{ position: 'relative', isolation: 'isolate', display: 'inline-block', opacity: Math.min(s * 2, 1), transform: `translateY(${(1 - s) * 40}px) scale(${0.85 + 0.15 * s})`, color: w.key && pill > 0.5 ? p.bg : p.ink, textShadow: w.key ? 'none' : `0 8px 24px ${p.inkShadow}` }}>
              {w.key ? (
                <span style={{ position: 'absolute', left: -18, right: -18, top: 6, bottom: 4, borderRadius: 26, background: p.accent, transform: `scaleX(${pill}) rotate(-2deg)`, transformOrigin: 'left center', zIndex: -1, boxShadow: `0 14px 30px ${p.inkShadow}` }} />
              ) : null}
              {w.t}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Jauge v2 : carte « verre », barre en dégradé, compteur, bouton qui se valide. */
const Gauge: React.FC<{ p: Palette; subs: number }> = ({ p, subs }) => {
  const f = useCurrentFrame();
  const s = springAt(f, 132, 16);
  if (f < 130) return null;
  const fill = lerp(f, [140, 166], [0, subs / 1000]);
  const press = springAt(f, 164, 8);
  const done = f >= 168;
  const dark = p.ink === '#ffffff' || p.ink.startsWith('#fb');
  return (
    <AbsoluteFill style={{ fontFamily, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 170 }}>
      <div
        style={{
          width: 820,
          padding: '30px 38px',
          borderRadius: 36,
          background: dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.55)',
          border: `2px solid ${dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.8)'}`,
          boxShadow: `0 30px 60px ${p.inkShadow}`,
          backdropFilter: 'blur(18px)',
          transform: `translateY(${(1 - s) * 80}px)`,
          opacity: s,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', color: p.ink }}>
          <span style={{ fontSize: 34, fontWeight: 900, letterSpacing: 2 }}>
            ROAD TO <span style={{ color: p.accent }}>1000</span>
          </span>
          <span style={{ fontSize: 34, fontWeight: 800, opacity: 0.85 }}>
            {Math.round(fill * 1000)}
            <span style={{ opacity: 0.55 }}> / 1000</span>
          </span>
        </div>
        <div style={{ marginTop: 18, height: 22, borderRadius: 11, background: dark ? 'rgba(255,255,255,0.14)' : 'rgba(29,26,43,0.10)', overflow: 'hidden' }}>
          <div style={{ width: `${fill * 100}%`, height: '100%', borderRadius: 11, background: `linear-gradient(90deg, ${p.accent}, ${p.accent2})` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
          <div
            style={{
              padding: '16px 46px',
              borderRadius: 40,
              background: done ? 'transparent' : p.accent,
              border: `3px solid ${p.accent}`,
              color: done ? p.ink : p.bg,
              fontSize: 34,
              fontWeight: 900,
              letterSpacing: 1,
              transform: `scale(${1 - 0.08 * press * (1 - springAt(f, 168, 8))})`,
            }}
          >
            {done ? '✓ ABONNÉ' : "S'ABONNER"}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const StyleTest: React.FC<{ p: Palette }> = ({ p }) => (
  <AbsoluteFill style={{ background: p.bg }}>
    <Studio3D p={p} />
    <Title p={p} />
    <Captions p={p} />
    <Gauge p={p} subs={178} />
    <CircleReveal p={p} />
  </AbsoluteFill>
);
