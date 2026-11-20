import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { continueRender, delayRender, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import {
  BG,
  BRAND_RED,
  BUBBLES,
  D,
  FACT_BLUE,
  KEY,
  PUSHES,
  SPHERE_AT,
  SPHERE_R,
  Vec3,
  bubbleState,
  burstAt,
  cameraVideo,
  dofAt,
  lerp,
  pushAmount,
  springAt,
  warp,
  window01,
} from './timeline';

/*
 * La scène 3D : le héros serre sa sphère rouge (son opinion). Autour de lui,
 * des dizaines de faits : il chasse les bleus (ceux qui le contredisent) et
 * garde les rouges, qui brillent comme sa sphère.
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

/*
 * Post-traitement « cinéma » : ombrage des recoins (N8AO), profondeur de champ,
 * halo doux, tonalité filmique, contours lissés (SMAA) et vignette. Le grain de
 * film est ajouté à l'assemblage (ffmpeg, graine fixe : reste déterministe).
 */
const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus } = cameraVideo(frame);
  const { range, bokeh } = dofAt(warp(frame));
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.45} distanceFalloff={0.6} intensity={2.2} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range} bokehScale={bokeh} resolutionScale={0.5} />
      <Bloom intensity={1.0} luminanceThreshold={0.72} luminanceSmoothing={0.25} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette offset={0.22} darkness={0.85} />
    </EffectComposer>
  );
};

/* Ombres : tous les maillages d'un groupe projettent et reçoivent des ombres douces. */
const Shadowed: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  });
  return <group ref={ref}>{children}</group>;
};

/* -------------------------------------------------------------------------- */
/*  <Html> de drei, rendu de façon déterministe                                 */
/* -------------------------------------------------------------------------- */

/*
 * <Html> monte son contenu dans une racine React séparée, de façon asynchrone,
 * et la recrée après le premier cycle de chargement du canvas : sans précaution,
 * Remotion photographierait l'image sans le contenu. Donc :
 *  1. on ne monte <Html> qu'une fois la scène stabilisée (quelques images) ;
 *  2. pour chaque frame où il est visible, on bloque l'image (delayRender)
 *     jusqu'à ce que son contenu soit dans la page POUR CETTE frame, puis on
 *     relance un rendu WebGL (qui replace le <Html> avec la caméra de la frame).
 */
const GatedHtml: React.FC<{ id: string; position: Vec3; visible: boolean; children: React.ReactNode }> = ({ id, position, visible, children }) => {
  const advance = useThree((st) => st.advance);
  const video = useCurrentFrame();
  const handle = useRef<number | null>(null);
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
  useLayoutEffect(() => {
    if (!visible) return;
    const h = delayRender(`<Html> ${id} · frame ${video}`, { timeoutInMilliseconds: 60000 });
    handle.current = h;
    return () => {
      if (handle.current === h) {
        continueRender(h);
        handle.current = null;
      }
    };
  }, [video, visible, id]);
  useLayoutEffect(() => {
    if (!visible) return;
    let raf = 0;
    let tries = 0;
    const check = () => {
      const el = document.querySelector(`[data-html="${id}-${video}"]`);
      if (el && el.isConnected && el.getBoundingClientRect().width > 0) {
        advance(performance.now());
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
  }, [video, visible, advance, id]);
  if (!visible || !ready) return null;
  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <div data-html={`${id}-${video}`}>{children}</div>
    </Html>
  );
};

/* -------------------------------------------------------------------------- */
/*  Boutons et bannière (<Html> de drei)                                        */
/* -------------------------------------------------------------------------- */

const ButtonCard: React.FC<{ n: string; text: string; s: number; accent: string }> = ({ n, text, s, accent }) => (
  <div
    style={{
      transform: `scale(${0.6 + s * 0.4}) translateY(${(1 - s) * 40}px)`,
      opacity: s,
      display: 'flex',
      alignItems: 'center',
      gap: 22,
      width: 900,
      padding: '18px 28px',
      borderRadius: 30,
      background: 'rgba(10,10,10,0.86)',
      border: `3px solid ${accent}`,
      boxShadow: `0 20px 60px rgba(0,0,0,0.7), 0 0 34px ${accent}55`,
      fontFamily: 'Montserrat, Arial, sans-serif',
      fontWeight: 900,
      color: '#fff',
      fontSize: 46,
      letterSpacing: -0.5,
      whiteSpace: 'nowrap',
    }}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 82, height: 82, borderRadius: 22, background: accent, color: '#0D0D0D', fontSize: 56 }}>{n}</span>
    {text}
  </div>
);

const UI_AT: Vec3 = [0, 1.13, 0.55];

const Interface: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const ban = springAt(frame, KEY.banner, 18);
  const shine = ((frame - KEY.banner) * 0.025) % 1.6;
  return (
    <GatedHtml id="interface" position={UI_AT} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <ButtonCard n="1" text="OUI, J'AI DÉJÀ FAIT ÇA" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="NON, JE SUIS OBJECTIF" s={b2} accent="#ffffff" />
        {/* Bannière d'abonnement, avec un reflet qui la traverse */}
        <div
          style={{
            marginTop: 14,
            opacity: ban,
            transform: `scale(${0.7 + 0.3 * ban}) translateY(${(1 - ban) * 30}px)`,
            position: 'relative',
            overflow: 'hidden',
            padding: '16px 28px',
            borderRadius: 18,
            background: `linear-gradient(90deg, #b3121b, ${BRAND_RED})`,
            boxShadow: `0 0 40px ${BRAND_RED}88, 0 14px 40px rgba(0,0,0,0.6)`,
            fontFamily: 'Montserrat, Arial, sans-serif',
            fontWeight: 900,
            fontSize: 34,
            color: '#fff',
            letterSpacing: 0.5,
            whiteSpace: 'nowrap',
          }}
        >
          ABONNE-TOI POUR PIRATER TON CERVEAU 🧠
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${(shine - 0.3) * 100}%`, width: '22%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)', transform: 'skewX(-20deg)' }} />
        </div>
      </div>
    </GatedHtml>
  );
};

/* -------------------------------------------------------------------------- */
/*  La sphère, les bulles, l'aura                                               */
/* -------------------------------------------------------------------------- */

const SHARDS = Array.from({ length: 70 }, (_, i) => {
  const y = 1 - ((i + 0.5) / 70) * 2;
  const rr = Math.sqrt(1 - y * y);
  const th = i * Math.PI * (3 - Math.sqrt(5));
  return { dir: new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr), speed: 0.8 + random(`sh-${i}`) * 1.1, size: 0.012 + random(`ss-${i}`) * 0.018 };
});

/** La sphère rouge (son opinion) : il la serre, elle pulse ; à la fin elle éclate en particules. */
const Opinion: React.FC<{ frame: number }> = ({ frame }) => {
  const burst = burstAt(frame);
  const squeeze = 1 + 0.06 * Math.sin(frame * 0.32) * (1 - lerp(frame, [D.from, D.from + 10], [0, 1]));
  const charge = 1 + 0.35 * window01(frame, KEY.burst - 10, KEY.burst - 2, KEY.burst, KEY.burst + 2);
  const whole = burst < 0.02;
  return (
    <group position={SPHERE_AT}>
      {whole ? (
        <>
          <mesh scale={[SPHERE_R * squeeze * charge * 1.04, SPHERE_R * squeeze * charge * 0.94, SPHERE_R * squeeze * charge]}>
            <sphereGeometry args={[1, 48, 36]} />
            <meshStandardMaterial color="#ff3b3b" emissive={BRAND_RED} emissiveIntensity={1.25 * charge} toneMapped={false} />
          </mesh>
          <mesh scale={SPHERE_R * 1.32 * squeeze}>
            <sphereGeometry args={[1, 32, 24]} />
            <meshBasicMaterial color={BRAND_RED} transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </>
      ) : (
        SHARDS.map((sh, i) => {
          const d = burst * sh.speed * 1.1;
          const fade = 1 - lerp(burst, [0.5, 1], [0, 1]);
          return (
            <mesh key={i} position={[sh.dir.x * d, sh.dir.y * d - burst * burst * 0.35, sh.dir.z * d]} scale={sh.size * fade}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#ff5a5a" emissive={BRAND_RED} emissiveIntensity={2.6} toneMapped={false} />
            </mesh>
          );
        })
      )}
      <pointLight color={BRAND_RED} intensity={(1.5 + 5 * window01(frame, KEY.burst - 2, KEY.burst + 2, KEY.burst + 6, KEY.burst + 26)) * (1 - 0.7 * burst)} distance={2.4} decay={2} />
    </group>
  );
};

const Facts: React.FC<{ frame: number }> = ({ frame }) => (
  <group>
    {BUBBLES.map((b) => {
      const { pos, scale, glow } = bubbleState(b, frame);
      if (scale <= 0.002) return null;
      const color = b.blue ? FACT_BLUE : BRAND_RED;
      return (
        <group key={b.seed} position={pos} scale={scale}>
          <mesh>
            <sphereGeometry args={[1, 28, 20]} />
            <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.15} clearcoat={1} transparent opacity={0.82} toneMapped={false} />
          </mesh>
          {/* Reflet : une bulle, pas une bille */}
          <mesh position={[-0.35, 0.4, 0.75]} scale={0.22}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.7} toneMapped={false} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/** Aura rouge qui l'envahit (zoom sur sa tête). */
const Aura: React.FC<{ frame: number }> = ({ frame }) => {
  const a = 0.7 * springAt(frame, KEY.aura, 50) * (1 - 0.85 * springAt(frame, KEY.burst, 20));
  if (a <= 0.01) return null;
  return (
    <group position={[0, 1.45, 0]}>
      {[0.55, 0.75, 1.0].map((r, i) => (
        <mesh key={i} scale={r * (1 + 0.04 * Math.sin(frame * 0.2 + i))}>
          <sphereGeometry args={[1, 40, 30]} />
          <meshBasicMaterial color={BRAND_RED} transparent opacity={a * (0.16 - i * 0.04)} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      <pointLight color={BRAND_RED} intensity={2.2 * a} distance={2.2} decay={2} position={[0, 0.4, 0.6]} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le héros                                                                   */
/* -------------------------------------------------------------------------- */

const heroPose = (f: number): ClayPose => {
  // Il serre la sphère contre sa poitrine ; pour chaque poussée, une main part repousser les bulles.
  const hugL = v(-0.15, 1.17, 0.3);
  const hugR = v(0.15, 1.17, 0.3);
  let lHand = hugL.clone();
  let rHand = hugR.clone();
  PUSHES.forEach(([, side, dir], k) => {
    const p = pushAmount(f, k);
    const target = v(Math.sin(dir) * 0.55, 1.32, Math.max(Math.cos(dir), -0.2) * 0.42 + 0.1);
    if (side > 0) rHand = rHand.lerp(target, p);
    else lHand = lHand.lerp(target, p);
  });
  const squeeze = Math.sin(f * 0.32) * 0.012;
  lHand.add(v(squeeze, 0, 0));
  rHand.add(v(-squeeze, 0, 0));
  // Bras qui retombent après l'éclatement.
  const burst = springAt(f, KEY.burst, 16);
  lHand.lerp(v(-0.27, 0.86, 0.08), burst);
  rHand.lerp(v(0.27, 0.86, 0.08), burst);
  const pushing = PUSHES.reduce((m, _, k) => Math.max(m, pushAmount(f, k)), 0);
  const lookDir = PUSHES.reduce((acc, [, , dir], k) => acc + Math.sin(dir) * 0.6 * pushAmount(f, k), 0);
  const look = springAt(f, KEY.lookCam, 16);
  const stubborn = lerp(f, [150, 300], [0, 1]);
  const blinkT = (f + 11) % 74;
  return {
    lHand,
    rHand,
    lean: 0.05 - 0.05 * pushing,
    headYaw: (lookDir + Math.sin(f * 0.04) * 0.05) * (1 - look),
    headPitch: 0.18 * (1 - lerp(f, [100, 130], [0, 1])) * (1 - look) - 0.03,
    headRoll: 0.04 * Math.sin(f * 0.05) * (1 - look),
    // Regard : sur sa sphère au début, sur les bulles qu'il chasse, puis droit dans la caméra.
    gaze: [Math.max(-1, Math.min(1, lookDir * 1.5)) * (1 - look), -0.7 * (1 - lerp(f, [100, 130], [0, 1])) * (1 - look)],
    eyeWide: 0.15 + 0.35 * window01(f, KEY.burst - 2, KEY.burst + 4, KEY.burst + 20, KEY.burst + 40),
    frown: 0.35 + 0.45 * stubborn * (1 - look * 0.5),
    smile: 0.25 * (1 - stubborn) - 0.4 * stubborn * (1 - look) - 0.3 * pushing + 0.12 * look,
    mouthOpen: 0.3 * pushing + 0.25 * window01(f, KEY.burst - 2, KEY.burst + 3, KEY.burst + 14, KEY.burst + 26),
    breathe: 0.5 + 0.5 * Math.sin(f * 0.13),
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 40, near: 0.05, far: 60, position: [0.3, 1.15, 2.1] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const redness = lerp(frame, [200, 340], [0, 1]);
  const rimColor = new THREE.Color('#bcd6ff').lerp(new THREE.Color(BRAND_RED), redness);
  const sweat = window01(frame, KEY.zoomHead + 30, KEY.zoomHead + 60, D.from, D.from + 20);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 4, 12]} />

      <ambientLight intensity={0.05} />
      {/* Projecteur zénithal doux : ombres portées douces au sol */}
      <spotLight
        position={[0.6, 4.6, 1.6]}
        angle={0.42}
        penumbra={0.95}
        intensity={22}
        distance={9}
        decay={1.6}
        color="#fff1e6"
        target-position={[0, 0.9, 0]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      {/* Rim light : froid au début, il vire au rouge quand il s'enferme dans son opinion */}
      <pointLight position={[0.42, 1.75, -0.5]} color={rimColor} intensity={3.6} distance={1.5} decay={2} />
      <pointLight position={[-0.44, 1.3, -0.48]} color={rimColor} intensity={2.8} distance={1.4} decay={2} />
      {/* Les faits bleus éclairent un peu la scène tant qu'ils sont proches */}
      <pointLight position={[-1.2, 1.6, 0.8]} color={FACT_BLUE} intensity={1.4 * window01(frame, KEY.bubblesIn, KEY.bubblesIn + 20, 200, 290)} distance={3} decay={2} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#141416" roughness={0.6} metalness={0.15} />
      </mesh>

      <Shadowed>
        <ClayPerson position={[0, 0, 0]} pose={heroPose(frame)} skin="#e9c6a5" shirt="#2b2d33" pants="#1c1d22" />
      </Shadowed>
      <Sweat frame={frame} amount={sweat} at={[0, 1.7, 0.05]} />
      <Opinion frame={frame} />
      <Facts frame={frame} />
      <Aura frame={frame} />
      <Interface frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
