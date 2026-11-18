import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { continueRender, delayRender, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { BG, BRAND_RED, D, GREEN, KEY, Vec3, cameraVideo, dofAt, greenOpacity, lerp, redState, springAt, warp, window01 } from './timeline';

/*
 * La scène 3D : le héros entouré de 10 compliments (sphères vertes) ; une seule
 * critique (sphère rouge, sombre et hérissée) arrive, grossit et l'écrase.
 */

const BUTTONS_AT: Vec3 = [0, 0.64, 0.85];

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
/*  Boutons d'interface 3D : <Html> de drei                                     */
/* -------------------------------------------------------------------------- */

/*
 * <Html> monte son contenu dans une racine React séparée, de façon asynchrone :
 * sans précaution, Remotion pourrait photographier l'image avant que les
 * boutons soient affichés (ou avec ceux de l'image précédente). On bloque donc
 * chaque image (delayRender) jusqu'à ce que le contenu de <Html> ait été
 * réellement monté pour CETTE frame.
 */
const ButtonCard: React.FC<{ n: string; text: string; s: number; accent: string }> = ({ n, text, s, accent }) => (
  <div
    style={{
      transform: `scale(${0.6 + s * 0.4}) translateY(${(1 - s) * 40}px)`,
      opacity: s,
      display: 'flex',
      alignItems: 'center',
      gap: 22,
      width: 900,
      padding: '20px 28px',
      borderRadius: 30,
      background: 'rgba(10,10,10,0.85)',
      border: `3px solid ${accent}`,
      boxShadow: `0 20px 60px rgba(0,0,0,0.7), 0 0 34px ${accent}55`,
      fontFamily: 'Montserrat, Arial, sans-serif',
      fontWeight: 900,
      color: '#fff',
      fontSize: 45,
      letterSpacing: -0.5,
      whiteSpace: 'nowrap',
    }}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 86, height: 86, borderRadius: 22, background: accent, color: '#0D0D0D', fontSize: 58 }}>{n}</span>
    {text}
  </div>
);

const Buttons: React.FC<{ frame: number }> = ({ frame }) => {
  const advance = useThree((st) => st.advance);
  const video = useCurrentFrame();
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const visible = b1 > 0.001;
  const handle = useRef<number | null>(null);
  // <Html> n'est monté qu'une fois la scène stabilisée (après le premier cycle
  // Suspense du canvas), sinon drei recrée sa racine React et le contenu se perd.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let n = 0;
    let raf = 0;
    const tick = () => {
      if (++n >= 12) setReady(true);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  // Une attente par image tant que les boutons sont à l'écran.
  useLayoutEffect(() => {
    if (!visible) return;
    const h = delayRender(`Boutons <Html> · frame ${video}`, { timeoutInMilliseconds: 60000 });
    handle.current = h;
    return () => {
      if (handle.current === h) {
        continueRender(h);
        handle.current = null;
      }
    };
  }, [video, visible]);
  // Le contenu de <Html> est monté dans une racine React séparée (et remonté de façon
  // asynchrone) : on attend qu'il soit réellement dans la page pour CETTE frame.
  useLayoutEffect(() => {
    if (!visible) return;
    let raf = 0;
    let tries = 0;
    const check = () => {
      const el = document.querySelector(`[data-btns="${video}"]`);
      if (el && el.isConnected && el.getBoundingClientRect().width > 0) {
        advance(performance.now()); // replace le <Html> avec la caméra de cette frame
        raf = requestAnimationFrame(() => {
          if (handle.current !== null) {
            continueRender(handle.current);
            handle.current = null;
          }
        });
        return;
      }
      if (++tries < 1800) raf = requestAnimationFrame(check);
    };
    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, [video, visible, advance]);
  if (!visible || !ready) return null;
  return (
    <Html position={BUTTONS_AT} center zIndexRange={[10, 0]}>
      <div data-btns={video} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <ButtonCard n="1" text="OUI, JE RUMINE ENCORE" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="NON, J'AI APPRIS À LÂCHER" s={b2} accent="#ffffff" />
      </div>
    </Html>
  );
};

/* -------------------------------------------------------------------------- */
/*  Les compliments : 10 petites sphères vertes lumineuses                      */
/* -------------------------------------------------------------------------- */

const COMPLIMENTS = Array.from({ length: 10 }, (_, i) => ({
  phase: (i / 10) * Math.PI * 2 + random(`g-phase-${i}`) * 0.3,
  radius: 0.72 + random(`g-r-${i}`) * 0.3,
  y: 0.55 + ((i * 3) % 10) * 0.14 + random(`g-y-${i}`) * 0.08,
  size: 0.045 + random(`g-s-${i}`) * 0.02,
  speed: 0.011 + random(`g-v-${i}`) * 0.006,
  seed: i,
}));

const Compliments: React.FC<{ frame: number }> = ({ frame }) => {
  const opacity = greenOpacity(frame);
  if (opacity <= 0.005) return null;
  const drift = lerp(frame, [KEY.fadeFrom, KEY.crush + 20], [0, 1]);
  return (
    <group>
      {COMPLIMENTS.map((g) => {
        // Elles sont déjà là à la frame 0 (le hook est en cours) : apparitions décalées avant le début.
        const inS = springAt(frame, -26 + g.seed * 3, 16);
        const pulse = window01(frame, KEY.pulse + g.seed, KEY.pulse + g.seed + 4, KEY.pulse + g.seed + 6, KEY.pulse + g.seed + 16);
        const a = g.phase + frame * g.speed;
        const r = g.radius + drift * 0.45;
        const y = g.y + Math.sin(frame * 0.06 + g.seed * 1.3) * 0.05 - drift * 0.15;
        const scale = g.size * inS * (1 + pulse * 0.45) * (0.55 + 0.45 * opacity);
        return (
          <mesh key={g.seed} position={[Math.sin(a) * r, y, Math.cos(a) * r * 0.85]} scale={scale}>
            <sphereGeometry args={[1, 24, 18]} />
            <meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={1.3 + pulse * 1.6} toneMapped={false} transparent opacity={opacity} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  La critique : sphère rouge très sombre, hérissée de pointes                 */
/* -------------------------------------------------------------------------- */

/* Directions des pointes : répartition régulière (spirale de Fibonacci), sans hasard. */
const SPIKES = Array.from({ length: 46 }, (_, i) => {
  const y = 1 - ((i + 0.5) / 46) * 2;
  const rr = Math.sqrt(1 - y * y);
  const th = i * Math.PI * (3 - Math.sqrt(5));
  const dir = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr);
  return { dir, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), len: 0.32 + random(`spike-${i}`) * 0.16 };
});

const Critique: React.FC<{ frame: number }> = ({ frame }) => {
  const { pos, r, on } = redState(frame);
  const coreGeo = useMemo(() => {
    // Surface bosselée (déplacement déterministe) : une matière qui « bout ».
    const g = new THREE.IcosahedronGeometry(1, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(p, i).normalize();
      const d = 1 + 0.035 * Math.sin(n.x * 9 + n.y * 4) * Math.sin(n.z * 8 - n.y * 6) + 0.02 * Math.sin(n.y * 17 + n.x * 3);
      p.setXYZ(i, n.x * d, n.y * d, n.z * d);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  if (on <= 0.002) return null;
  const beat = 1 + 0.025 * Math.sin(frame * 0.35) * Math.min(1, r * 2);
  const glow = 0.6 + 0.4 * Math.sin(frame * 0.35 + 1);
  return (
    <group position={pos} scale={r * beat} rotation={[frame * 0.004, frame * 0.012, 0]}>
      <mesh geometry={coreGeo}>
        <meshPhysicalMaterial color="#120203" roughness={0.28} metalness={0.55} clearcoat={1} clearcoatRoughness={0.15} emissive="#5a0006" emissiveIntensity={0.35 * glow} />
      </mesh>
      {SPIKES.map((sp, i) => (
        <mesh key={i} position={sp.dir.clone().multiplyScalar(0.92 + sp.len / 2)} quaternion={sp.q}>
          <coneGeometry args={[0.085, sp.len, 10]} />
          <meshPhysicalMaterial color="#0d0102" roughness={0.3} metalness={0.6} clearcoat={1} emissive="#8a000a" emissiveIntensity={0.45 * glow} />
        </mesh>
      ))}
      {/* Halo rouge (contour lumineux) */}
      <mesh scale={1.22}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshBasicMaterial color={BRAND_RED} transparent opacity={0.3 * glow * on} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Elle éclaire le héros d'un rouge menaçant */}
      <pointLight color={BRAND_RED} intensity={(1.5 + 5 * r) * on * glow} distance={4 + r * 3} decay={2} position={[0, -1.25, 0.2]} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le héros                                                                   */
/* -------------------------------------------------------------------------- */

/** Le héros plie sous le poids de la critique. */
const heroHip = (f: number) => 0.9 - 0.3 * springAt(f, KEY.crush, 14) - 0.04 * springAt(f, KEY.heavier, 12);
const heroLean = (f: number) => 0.28 * springAt(f, KEY.crush, 14) - 0.08 * springAt(f, KEY.protect, 20);

const heroPose = (f: number): ClayPose => {
  const red = redState(f);
  const hip = heroHip(f);
  const lean = heroLean(f);
  const happy = 1 - lerp(f, [KEY.redIn, KEY.redIn + 16], [0, 1]);
  const pride = window01(f, KEY.pulse - 4, KEY.pulse + 4, KEY.redIn, KEY.redIn + 8);
  const stare = window01(f, KEY.redIn + 2, KEY.stare, KEY.crush - 6, KEY.crush + 4);
  const crushed = springAt(f, KEY.crush, 14);
  const protect = springAt(f, KEY.protect, 18);
  const fear = lerp(f, [KEY.redIn, KEY.grow + 40], [0, 1]);
  // Regard vers la sphère rouge (repère local : le héros regarde +z).
  const headY = hip + 0.8 * Math.cos(lean);
  const dx = red.pos[0];
  const dy = red.pos[1] - headY;
  const dz = Math.max(red.pos[2] + 0.4, 0.3);
  const yaw = Math.atan2(dx, dz) * 0.8 * stare;
  const pitchUp = -Math.atan2(dy, Math.hypot(dx, dz)) * 0.75 * stare;
  // Mains : le long du corps ; sur les genoux quand il plie ; croisées au-dessus de la tête pour se protéger.
  let lHand = v(-0.27, hip - 0.06, 0.06);
  let rHand = v(0.27, hip - 0.06, 0.06);
  const knees = v(0, hip - 0.12, 0.34);
  lHand = lHand.lerp(knees.clone().add(v(-0.13, 0, 0)), crushed * (1 - protect));
  rHand = rHand.lerp(knees.clone().add(v(0.13, 0, 0)), crushed * (1 - protect));
  // Avant-bras croisés devant et au-dessus du visage, comme un bouclier.
  lHand = lHand.lerp(v(0.1, headY + 0.16, 0.46), protect);
  rHand = rHand.lerp(v(-0.1, headY + 0.2, 0.5), protect);
  const tremble = Math.sin(f * 1.9) * 0.008 * Math.max(fear * crushed, protect);
  lHand.add(v(tremble, tremble, 0));
  rHand.add(v(-tremble, tremble, 0));
  const blinkT = (f + 17) % 76;
  return {
    lHand,
    rHand,
    lFoot: v(-0.13 - 0.07 * crushed, 0.07, 0.04 + 0.12 * crushed),
    rFoot: v(0.13 + 0.07 * crushed, 0.07, 0.04 + 0.12 * crushed),
    lean,
    headYaw: yaw + Math.sin(f * 0.045) * 0.05 * happy,
    headPitch: pitchUp + 0.22 * crushed * (1 - stare) + 0.12 * protect - 0.08 * pride,
    headRoll: Math.sin(f * 0.05) * 0.04 * happy,
    gaze: [Math.max(-1, Math.min(1, yaw * 1.4)), Math.max(-1, Math.min(1, -pitchUp * 2.2)) - 0.4 * crushed * (1 - stare)],
    eyeWide: Math.max(0.55 * stare, 0.2 * fear) * (1 - 0.5 * protect),
    frown: Math.max(fear * 0.9, 0.05),
    smile: 0.55 * happy + 0.35 * pride - 0.6 * fear,
    mouthOpen: 0.35 * window01(f, KEY.crush - 2, KEY.crush + 4, KEY.crush + 20, KEY.crush + 34),
    breathe: Math.sin(f * 0.11) * 0.5 + 0.5,
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0.35 * crushed * (1 - protect),
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 40, near: 0.05, far: 60, position: [0, 1.5, 3.5] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const red = redState(frame);
  // Contour du héros : vert tant que les compliments l'entourent, rouge quand la critique prend le dessus.
  const redness = lerp(frame, [KEY.redIn, KEY.grow + 20], [0, 1]);
  const rim = new THREE.Color(GREEN).lerp(new THREE.Color(BRAND_RED), redness);
  const greens = greenOpacity(frame);
  const sweat = window01(frame, KEY.grow + 20, KEY.crush, D.from + 30, D.from + 60);
  const hip = heroHip(frame);
  const lean = heroLean(frame);
  const headY = hip + 0.8 * Math.cos(lean);
  const keyLight = 1 - 0.45 * lerp(frame, [KEY.grow, KEY.crush], [0, 1]);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR}>
      <CameraRig />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 5, 13]} />

      <ambientLight intensity={0.05} />
      {/* Projecteur zénithal, chaud : il est seul dans la lumière ; la critique lui vole sa lumière */}
      <spotLight position={[0.3, 4.6, 1.2]} angle={0.45} penumbra={0.9} intensity={24 * keyLight} distance={9} decay={1.6} color="#fff1e4" target-position={[0, 0.9, 0]} />
      {/* Rim light derrière lui */}
      <pointLight position={[0.38, headY + 0.05, -0.45]} color={rim} intensity={3.4} distance={1.3} decay={2} />
      <pointLight position={[-0.4, headY - 0.4, -0.42]} color={rim} intensity={2.6} distance={1.2} decay={2} />
      {/* La lumière verte des compliments, qui s'éteint avec eux */}
      <pointLight position={[0.9, 1.0, 0.5]} color={GREEN} intensity={0.9 * greens} distance={1.8} decay={2} />
      {/* Lumière de face douce quand il se protège : on doit le voir sous la critique */}
      <spotLight position={[0, 1.6, 4]} angle={0.35} penumbra={1} intensity={6 * lerp(frame, [D.from, D.from + 20], [0, 1])} distance={7} decay={1.5} color="#ffe9e4" target-position={[0, 0.9, 0]} />

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#121214" roughness={0.55} metalness={0.2} />
      </mesh>
      {/* Ombre de la critique au sol : elle s'étend quand elle grossit */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[red.pos[0], 0.004, red.pos[2]]} scale={0.2 + red.r * 1.3}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.55 * red.on} depthWrite={false} />
      </mesh>

      <ClayPerson position={[0, 0, 0]} pose={heroPose(frame)} skin="#e9c6a5" shirt="#eef2f3" pants="#23252b" hipY={hip} />
      <Sweat frame={frame} amount={sweat} at={[0, headY, Math.sin(lean) * 0.8]} />
      <Compliments frame={frame} />
      <Critique frame={frame} />
      <Buttons frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
