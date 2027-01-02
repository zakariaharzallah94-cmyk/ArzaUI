import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { continueRender, delayRender, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, v } from './components/Clay';
import {
  BG,
  BRAIN_UP,
  BRAND_RED,
  CHOSEN,
  HERO_POS,
  HOLO,
  KEY,
  THINKER,
  Vec3,
  WITNESSES,
  Witness,
  cameraVideo,
  dofAt,
  lerp,
  springAt,
  thinkerHead,
  warp,
  window01,
  witnessPos,
  witnessRot,
} from './timeline';

/*
 * La scène 3D : une rue sombre, la nuit. Un homme au sol dans un cercle de
 * lumière ; dix témoins immobiles autour de lui ; au-dessus de l'un d'eux,
 * son cerveau en hologramme cyan et ses pensées.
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

/* Les pensées du témoin : des bulles qui flottent autour de l'hologramme. */
const THOUGHTS = [
  { text: "QUELQU'UN D'AUTRE VA LE FAIRE", main: true, at: 0, dx: 0, dy: 0 },
  { text: 'Il y a déjà du monde…', main: false, at: 10, dx: -150, dy: -150 },
  { text: 'Pas mon problème', main: false, at: 18, dx: 170, dy: -120 },
  { text: "J'vais avoir l'air bête", main: false, at: 26, dx: -40, dy: 130 },
];

const Thoughts: React.FC<{ frame: number }> = ({ frame }) => {
  const head = thinkerHead(frame);
  const out = 1 - lerp(frame, [KEY.hand - 18, KEY.hand], [0, 1]);
  const visible = frame >= KEY.thoughts && out > 0.01;
  return (
    <GatedHtml id="pensees" position={[head[0], head[1] + BRAIN_UP + 0.05, head[2]]} visible={visible}>
      <div style={{ position: 'relative', width: 10, height: 10 }}>
        {THOUGHTS.map((t) => {
          const s = springAt(frame, KEY.thoughts + t.at, 16) * out;
          const float = Math.sin((frame + t.at * 7) * 0.07) * 8 - (frame - KEY.thoughts - t.at) * 0.35;
          return (
            <div
              key={t.text}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate(-50%, -50%) translate(${t.dx}px, ${t.dy + float}px) scale(${0.5 + 0.5 * s})`,
                opacity: s,
                whiteSpace: 'nowrap',
                fontFamily: 'Montserrat, Arial, sans-serif',
                fontWeight: t.main ? 900 : 700,
                fontSize: t.main ? 44 : 30,
                color: t.main ? '#ffffff' : 'rgba(210,250,255,0.9)',
                padding: t.main ? '16px 26px' : '10px 18px',
                borderRadius: 999,
                background: t.main ? 'rgba(6,30,38,0.82)' : 'rgba(6,30,38,0.6)',
                border: `${t.main ? 3 : 2}px solid ${HOLO}`,
                boxShadow: `0 0 ${t.main ? 34 : 18}px ${HOLO}88`,
                letterSpacing: t.main ? -0.5 : 0,
              }}
            >
              {t.main ? '« ' + t.text + ' »' : t.text}
            </div>
          );
        })}
      </div>
    </GatedHtml>
  );
};

const ButtonCard: React.FC<{ n: string; text: string; s: number; accent: string }> = ({ n, text, s, accent }) => (
  <div
    style={{
      transform: `scale(${0.6 + s * 0.4}) translateY(${(1 - s) * 40}px)`,
      opacity: s,
      display: 'flex',
      alignItems: 'center',
      gap: 22,
      width: 760,
      padding: '20px 28px',
      borderRadius: 30,
      background: 'rgba(10,10,10,0.85)',
      border: `3px solid ${accent}`,
      boxShadow: `0 20px 60px rgba(0,0,0,0.7), 0 0 34px ${accent}55`,
      fontFamily: 'Montserrat, Arial, sans-serif',
      fontWeight: 900,
      color: '#fff',
      fontSize: 52,
      letterSpacing: -0.5,
      whiteSpace: 'nowrap',
    }}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 86, height: 86, borderRadius: 22, background: accent, color: '#0D0D0D', fontSize: 58 }}>{n}</span>
    {text}
  </div>
);

const BUTTONS_AT: Vec3 = [0, 0.4, 0.6];

const Buttons: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  return (
    <GatedHtml id="boutons" position={BUTTONS_AT} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <ButtonCard n="1" text="J'INTERVIENS" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="JE GÈLE" s={b2} accent="#ffffff" />
      </div>
    </GatedHtml>
  );
};

/* -------------------------------------------------------------------------- */
/*  La rue                                                                     */
/* -------------------------------------------------------------------------- */

const WINDOWS = Array.from({ length: 22 }, (_, i) => ({
  x: -7 + (i % 11) * 1.4 + random(`wx-${i}`) * 0.3,
  y: 1.6 + Math.floor(i / 11) * 1.7 + random(`wy-${i}`) * 0.3,
  on: random(`won-${i}`) > 0.55,
  warm: random(`wc-${i}`) > 0.4,
}));

const Street: React.FC = () => (
  <group>
    {/* Asphalte légèrement mouillé */}
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color="#1a1b20" roughness={0.55} metalness={0.12} />
    </mesh>
    {/* Marquage au sol : bord de voie en pointillés */}
    {Array.from({ length: 14 }, (_, i) => (
      <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-9 + i * 1.4, 0.003, 2.9]}>
        <planeGeometry args={[0.8, 0.09]} />
        <meshStandardMaterial color="#8c8c84" roughness={0.8} />
      </mesh>
    ))}
    {/* Trottoir et façades, au fond, dans le brouillard */}
    <mesh position={[0, 0.07, -4.6]}>
      <boxGeometry args={[30, 0.14, 1.6]} />
      <meshStandardMaterial color="#1a1b1f" roughness={0.9} />
    </mesh>
    <mesh position={[0, 3, -6.2]}>
      <boxGeometry args={[30, 6, 0.6]} />
      <meshStandardMaterial color="#141519" roughness={0.95} />
    </mesh>
    {WINDOWS.filter((w) => w.on).map((w, i) => (
      <mesh key={i} position={[w.x, w.y, -5.88]}>
        <planeGeometry args={[0.4, 0.6]} />
        <meshStandardMaterial color="#000" emissive={w.warm ? '#ffb46b' : '#9fc4ff'} emissiveIntensity={0.12} />
      </mesh>
    ))}
    {/* Lampadaires */}
    {[-3.4, 3.6].map((x) => (
      <group key={x} position={[x, 0, -4.3]}>
        <mesh position={[0, 2.1, 0]}>
          <cylinderGeometry args={[0.05, 0.07, 4.2, 10]} />
          <meshStandardMaterial color="#202227" roughness={0.6} metalness={0.4} />
        </mesh>
        <mesh position={[0, 4.15, 0.25]}>
          <boxGeometry args={[0.32, 0.1, 0.6]} />
          <meshStandardMaterial color="#202227" />
        </mesh>
        <mesh position={[0, 4.09, 0.35]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.24, 0.4]} />
          <meshStandardMaterial color="#000" emissive="#ffc27a" emissiveIntensity={3} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <spotLight position={[0, 4.0, 0.35]} angle={0.7} penumbra={0.8} intensity={9} distance={8} decay={1.5} color="#ffb870" target-position={[x * 0.2, 0, 1]} />
      </group>
    ))}
  </group>
);

/* -------------------------------------------------------------------------- */
/*  L'hologramme du cerveau                                                    */
/* -------------------------------------------------------------------------- */

const Hologram: React.FC<{ frame: number }> = ({ frame }) => {
  const on = springAt(frame, KEY.brainOn, 18) * (1 - lerp(frame, [KEY.hand - 10, KEY.hand + 10], [0, 1]));
  const lobe = useMemo(() => new THREE.IcosahedronGeometry(0.2, 2), []);
  if (on <= 0.002) return null;
  const head = thinkerHead(frame);
  const flick = 0.85 + 0.15 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37);
  const holo = { color: HOLO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;
  const scan = ((frame * 0.02) % 1) * 0.5 - 0.25;
  return (
    <group position={[head[0], head[1] + 0.12, head[2]]}>
      {/* Faisceau qui relie la tête au cerveau */}
      <mesh position={[0, BRAIN_UP / 2, 0]}>
        <cylinderGeometry args={[0.23, 0.08, BRAIN_UP, 24, 1, true]} />
        <meshBasicMaterial {...holo} opacity={0.1 * on} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, BRAIN_UP, 0]} scale={on} rotation={[0, frame * 0.02, 0]}>
        {/* Deux hémisphères en fil de fer */}
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={lobe} position={[s * 0.085, 0, 0]} scale={[0.85, 0.72, 1.12]}>
            <meshBasicMaterial {...holo} wireframe opacity={0.75 * flick} />
          </mesh>
        ))}
        <mesh scale={[0.3, 0.24, 0.36]}>
          <sphereGeometry args={[0.5, 20, 16]} />
          <meshBasicMaterial {...holo} opacity={0.35 * flick} />
        </mesh>
        {/* Synapses qui clignotent */}
        {Array.from({ length: 14 }, (_, i) => {
          const a = random(`sy-${i}`) * Math.PI * 2;
          const b = (random(`sz-${i}`) - 0.5) * 2.2;
          const blink = Math.max(0, Math.sin(frame * 0.3 + i * 1.7));
          return (
            <mesh key={i} position={[Math.cos(a) * 0.16 * Math.cos(b), Math.sin(b) * 0.12, Math.sin(a) * 0.2 * Math.cos(b)]}>
              <sphereGeometry args={[0.012, 8, 6]} />
              <meshBasicMaterial {...holo} color="#e8fdff" opacity={blink} />
            </mesh>
          );
        })}
        {/* Anneaux et ligne de balayage */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.34, 0.004, 6, 64]} />
          <meshBasicMaterial {...holo} opacity={0.6} />
        </mesh>
        <mesh rotation={[Math.PI / 2 + 0.5, frame * 0.03, 0]}>
          <torusGeometry args={[0.4, 0.003, 6, 64]} />
          <meshBasicMaterial {...holo} opacity={0.35} />
        </mesh>
        <mesh position={[0, scan, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.006, 6, 48]} />
          <meshBasicMaterial {...holo} opacity={0.5} />
        </mesh>
      </group>
      <pointLight position={[0, BRAIN_UP, 0.1]} color={HOLO} intensity={2.2 * on} distance={1.6} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Les personnages                                                            */
/* -------------------------------------------------------------------------- */

/** Point du monde -> repère local du héros (allongé sur le dos, tête vers −z). */
const heroLocal = (p: Vec3) => v(p[0] - HERO_POS[0], -(p[2] - HERO_POS[2]), p[1] - HERO_POS[1]);

const heroPose = (f: number): ClayPose => {
  const wake = lerp(f, [60, 140], [0, 1]);
  const hand = springAt(f, KEY.hand, 18) * (1 - springAt(f, KEY.point, 14));
  const point = springAt(f, KEY.point, 14);
  const chosen = witnessPos(WITNESSES[CHOSEN], f);
  const shoulder = v(0.21, 1.34, 0);
  const aim = heroLocal([chosen[0], 1.1, chosen[2]]).sub(shoulder).normalize().multiplyScalar(0.52).add(shoulder);
  let rHand = v(0.3, 0.74, 0.04);
  rHand = rHand.lerp(v(0.3, 1.32, 0.46), hand).lerp(aim, point);
  const tremble = Math.sin(f * 1.6) * 0.012 * hand;
  rHand.add(v(tremble, 0, tremble));
  const lookAround = Math.sin(f * 0.035) * 0.5 * wake * (1 - point);
  // Regarde le témoin qu'il désigne.
  const toChosen = Math.atan2(chosen[0] - HERO_POS[0], -(chosen[2] - (HERO_POS[2] - 1.65))) * 0.5;
  const blinkT = (f + 9) % 70;
  return {
    lHand: v(-0.62, 1.18, 0.02 + 0.03 * Math.sin(f * 0.05)),
    rHand,
    lFoot: v(-0.2, 0.07, 0.0),
    rFoot: v(0.24, 0.32, 0.3),
    headYaw: lookAround + toChosen * point + 0.25 * hand,
    headPitch: -0.1,
    headRoll: 0.4 * (1 - wake) + 0.12,
    gaze: [Math.max(-1, Math.min(1, (lookAround + toChosen * point) * 1.4)), 0],
    eyeWide: 0.45 * hand + 0.3 * point,
    frown: 0.55,
    smile: -0.35,
    mouthOpen: 0.18 * (1 - wake) + 0.3 * hand,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.16),
    blink: Math.max(0.55 * (1 - wake) + 0.15, blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0) * (1 - 0.8 * hand),
  };
};

const witnessPose = (w: Witness, f: number, isChosen: boolean): ClayPose => {
  const recoil = window01(f, KEY.recoil - 2, KEY.recoil + 6, KEY.recoil + 30, KEY.recoil + 60);
  const calls = isChosen ? springAt(f, KEY.calls, 16) : 0;
  const blinkT = (f + w.seed * 23) % (64 + w.seed * 3);
  const blink = blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0;
  if (w.phone) {
    // Tête baissée sur le téléphone… sauf celle qu'il désigne : elle appelle les secours.
    return {
      lHand: v(-0.06, 1.06, 0.27).lerp(v(-0.24, 0.84, 0.05), calls),
      rHand: v(0.08, 1.1, 0.29).lerp(v(0.17, 1.62, 0.08), calls),
      headPitch: 0.45 * (1 - calls) - 0.04 * recoil,
      headYaw: 0.25 * calls,
      lean: -0.06 * recoil,
      gaze: [0, -0.9 * (1 - calls)],
      eyeWide: 0.35 * recoil + 0.4 * calls,
      frown: 0.15 + 0.3 * calls,
      smile: 0,
      blink: blink * (1 - calls),
      breathe: 0.5 + 0.5 * Math.sin(f * 0.1 + w.seed),
    };
  }
  // Les autres regardent ailleurs, les mains dans les poches.
  return {
    lHand: v(-0.2, 0.86, 0.0),
    rHand: v(0.2, 0.86, 0.0),
    headYaw: (w.turn > 0 ? 0.25 : -0.25) - 0.2 * recoil * Math.sign(w.turn),
    headPitch: -0.03,
    lean: -0.07 * recoil,
    gaze: [w.turn > 0 ? 0.4 : -0.4, 0],
    eyeWide: 0.4 * recoil,
    frown: 0.1,
    smile: 0,
    blink,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.1 + w.seed),
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 40, near: 0.05, far: 60, position: [0, 4.4, 0.2] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const calls = springAt(frame, KEY.calls, 16);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR}>
      <CameraRig />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={['#121317', 5, 15]} />

      <ambientLight intensity={0.06} color="#c9d4ff" />
      <hemisphereLight args={['#6f7fa3', '#14110f', 0.55]} />
      {/* SpotLight zénithal sur l'homme au sol : un cercle de lumière froide au milieu de la rue */}
      <spotLight position={[0.3, 6.2, 0.5]} angle={0.3} penumbra={0.55} intensity={40} distance={11} decay={1.6} color="#e4ecff" target-position={[0, 0, 0.05]} />
      {/* Second spot plus doux, en biais, pour modeler son visage */}
      <spotLight position={[-2.2, 3.2, -2.6]} angle={0.28} penumbra={0.9} intensity={14} distance={7} decay={1.6} color="#ffd9c4" target-position={[0, 0.2, -0.7]} />
      {/* Contre-jour bleuté : la foule en silhouettes */}
      <directionalLight position={[0, 4, -8]} intensity={0.7} color="#7d8fb3" />
      <directionalLight position={[3, 3, 6]} intensity={0.18} color="#9aa8c7" />

      <Street />

      {/* Ombre de contact sous le corps : il est bien couché sur l'asphalte */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0.0]} scale={[0.42, 1.05, 1]}>
        <circleGeometry args={[1, 40]} />
        <meshBasicMaterial color="#000" transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <group position={HERO_POS} rotation={[-Math.PI / 2, 0, 0]}>
        <ClayPerson position={[0, 0, 0]} pose={heroPose(frame)} skin="#e9c6a5" shirt="#c8312f" pants="#23252b" />
      </group>

      {WITNESSES.map((w, i) => {
        const isChosen = i === CHOSEN;
        const rot = witnessRot(w);
        const face = Math.atan2(-Math.sin(w.angle), -Math.cos(w.angle));
        return (
          <ClayPerson
            key={i}
            position={witnessPos(w, frame)}
            rotY={isChosen ? rot + (face - rot) * calls : rot}
            pose={witnessPose(w, frame, isChosen)}
            skin={w.skin}
            shirt={w.shirt}
            pants="#1d1e22"
            phone={w.phone}
            phoneGlow={0.8}
          />
        );
      })}

      <Hologram frame={frame} />
      <Thoughts frame={frame} />
      <Buttons frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
