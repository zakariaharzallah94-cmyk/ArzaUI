import React, { useEffect, useLayoutEffect, useState, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import {
  B,
  BG,
  BRAND_RED,
  D,
  GROUP,
  GROUP_GREY,
  HERO,
  HERO_CYAN,
  KEY,
  LINE_A,
  Member,
  SCREEN,
  SCREEN_ROT,
  cameraVideo,
  dofAt,
  lerp,
  springAt,
  submission,
  warp,
  window01,
} from './timeline';

/*
 * La scène 3D : l'expérience d'Asch. Un héros assis seul, le groupe dans
 * l'ombre derrière lui, un écran avec une ligne modèle et trois lignes A, B, C.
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
/*  L'écran du test : ligne modèle + lignes A, B, C (dessinées sur un canvas)   */
/* -------------------------------------------------------------------------- */

const SCREEN_W = 2.1;
const SCREEN_H = 1.4;

const drawScreen = (ctx: CanvasRenderingContext2D, f: number) => {
  const W = 1024;
  const H = 684;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.beginPath();
  ctx.moveTo(W * 0.36, 60);
  ctx.lineTo(W * 0.36, H - 60);
  ctx.stroke();
  ctx.font = '900 44px Montserrat, Arial';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9aa0aa';
  ctx.fillText('MODÈLE', W * 0.18, 110);
  // Ligne modèle (verticale), qui « pousse » quand elle apparaît.
  const m = lerp(f, [KEY.modelLine, KEY.modelLine + 10], [0, 1]);
  const MODEL = 360;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(W * 0.18 - 14, H - 90 - MODEL * m, 28, MODEL * m);
  // Trois lignes : A trop courte, B identique au modèle, C trop longue.
  const lens = [250, MODEL, 470];
  const names = ['A', 'B', 'C'];
  const pointed = lerp(f, [KEY.groupPoints, KEY.groupPoints + 10], [0, 1]);
  const truth = window01(f, KEY.lines + 18, KEY.lines + 28, KEY.groupPoints, KEY.groupPoints + 10);
  lens.forEach((len, i) => {
    const t = lerp(f, [KEY.lines + i * 4, KEY.lines + i * 4 + 10], [0, 1]);
    const x = W * (0.5 + i * 0.17);
    const isA = i === 0;
    const isB = i === 1;
    ctx.fillStyle = isA && pointed > 0 ? `rgba(255,${Math.round(255 - pointed * 212)},${Math.round(255 - pointed * 212)},1)` : '#ffffff';
    if (isA && pointed > 0) {
      ctx.shadowColor = '#ff2b2b';
      ctx.shadowBlur = 40 * pointed;
    }
    ctx.fillRect(x - 14, H - 90 - len * t, 28, len * t);
    ctx.shadowBlur = 0;
    ctx.fillStyle = isB ? `rgba(41,230,255,${0.35 + truth * 0.65})` : '#cfd3da';
    ctx.font = '900 76px Montserrat, Arial';
    ctx.fillText(names[i], x, H - 24);
    // « = » discret entre le modèle et B : c'est évident.
    if (isB && truth > 0) {
      ctx.fillStyle = `rgba(41,230,255,${truth})`;
      ctx.font = '900 54px Montserrat, Arial';
      ctx.fillText('= MODÈLE', x, 110);
    }
  });
};

const Screen: React.FC<{ frame: number }> = ({ frame }) => {
  const canvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 684;
    return c;
  }, []);
  const texture = useMemo(() => new THREE.CanvasTexture(canvas), [canvas]);
  drawScreen(canvas.getContext('2d')!, frame);
  texture.needsUpdate = true;
  const appear = springAt(frame, KEY.screenIn, 18);
  if (appear <= 0.001) return null;
  return (
    <group position={SCREEN} rotation={[0, SCREEN_ROT, 0]} scale={[appear, appear, 1]}>
      <mesh position={[0, 0, -0.03]}>
        <boxGeometry args={[SCREEN_W + 0.08, SCREEN_H + 0.08, 0.05]} />
        <meshStandardMaterial color="#141519" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0, 0.6]} color="#cfe0ff" intensity={0.5 * appear} distance={1.6} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Décor                                                                      */
/* -------------------------------------------------------------------------- */

const Chair: React.FC = () => (
  <group position={[HERO[0], 0, HERO[2] - 0.05]}>
    <mesh position={[0, 0.48, 0]}>
      <boxGeometry args={[0.5, 0.06, 0.46]} />
      <meshStandardMaterial color="#1e1f24" roughness={0.6} metalness={0.3} />
    </mesh>
    <mesh position={[0, 0.82, -0.21]}>
      <boxGeometry args={[0.5, 0.6, 0.05]} />
      <meshStandardMaterial color="#1e1f24" roughness={0.6} metalness={0.3} />
    </mesh>
    {[
      [-0.22, -0.2],
      [0.22, -0.2],
      [-0.22, 0.2],
      [0.22, 0.2],
    ].map(([x, z]) => (
      <mesh key={`${x}${z}`} position={[x, 0.23, z]}>
        <cylinderGeometry args={[0.018, 0.018, 0.46, 8]} />
        <meshStandardMaterial color="#3a3c42" metalness={0.8} roughness={0.3} />
      </mesh>
    ))}
  </group>
);

/* Lumière grise sur le groupe pendant le test : on voit tous les bras tendus vers la A. */
const GroupLight: React.FC<{ frame: number }> = ({ frame }) => {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(-0.2, 1.0, -1.8);
    return o;
  }, []);
  const on = window01(frame, KEY.groupPoints - 10, KEY.groupPoints + 6, D.from - 10, D.from + 20) * 0.75 + 0.25 * lerp(frame, [B.from, B.from + 30], [0, 1]);
  return (
    <>
      <primitive object={target} />
      <spotLight position={[-0.6, 4.2, 1.2]} target={target} angle={0.62} penumbra={1} intensity={12 * on} distance={9} decay={1.5} color="#b9bec8" />
    </>
  );
};

/* Aura rouge (peur du rejet) qui envahit le héros. */
const Aura: React.FC<{ amount: number; frame: number }> = ({ amount, frame }) => {
  if (amount <= 0.01) return null;
  return (
    <group position={[HERO[0], 0.95, HERO[2]]}>
      <mesh scale={[0.62 + amount * 0.1, 0.95 + amount * 0.1, 0.62 + amount * 0.1].map((s) => s * (1 + 0.035 * Math.sin(frame * 0.35))) as [number, number, number]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshBasicMaterial color={BRAND_RED} transparent opacity={0.16 * amount} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} />
      </mesh>
      <pointLight color={BRAND_RED} intensity={2.2 * amount} distance={2.4} decay={2} />
    </group>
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
      width: 820,
      padding: '20px 28px',
      borderRadius: 30,
      background: 'rgba(10,10,10,0.85)',
      border: `3px solid ${accent}`,
      boxShadow: `0 20px 60px rgba(0,0,0,0.7), 0 0 34px ${accent}55`,
      fontFamily: 'Montserrat, Arial, sans-serif',
      fontWeight: 900,
      color: '#fff',
      fontSize: 50,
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
    <Html position={[0, 1.08, 0.75]} center zIndexRange={[10, 0]}>
      <div data-btns={video} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <ButtonCard n="1" text="OUI, J'AURAIS CÉDÉ" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="NON, J'AURAIS RÉSISTÉ" s={b2} accent="#ffffff" />
      </div>
    </Html>
  );
};

/* -------------------------------------------------------------------------- */
/*  Poses                                                                      */
/* -------------------------------------------------------------------------- */

const HIP = 0.55;
/** Point du monde -> repère local d'un personnage. */
const toLocal = (p: [number, number, number], at: [number, number, number], rotY: number) =>
  v(p[0] - at[0], p[1] - at[1], p[2] - at[2]).applyAxisAngle(v(0, 1, 0), -rotY);

/* Le héros, assis. Rotation : vers l'écran pendant le test, face caméra à la fin. */
export const heroRotY = (f: number) => lerp(f, [B.from + 10, B.from + 40], [0, 0.55]) * (1 - lerp(f, [KEY.lookCam, KEY.lookCam + 18], [0, 1]));

export const heroPose = (f: number): ClayPose => {
  const rot = heroRotY(f);
  const hands = window01(f, KEY.lookHands - 6, KEY.lookHands + 6, KEY.lookGroup - 4, KEY.lookGroup + 6);
  const lookGroup = window01(f, KEY.lookGroup - 2, KEY.lookGroup + 8, KEY.heroPoints, KEY.heroPoints + 10);
  const points = window01(f, KEY.heroPoints, KEY.heroPoints + 12, KEY.lookCam, KEY.lookCam + 14);
  const fear = lerp(f, [KEY.groupPoints + 20, C_FROM], [0, 0.7]) + lerp(f, [C_FROM, KEY.aura], [0, 0.3]);
  const calm = lerp(f, [KEY.lookCam, KEY.lookCam + 20], [0, 1]);
  // Mains sur les genoux ; il les regarde ; puis il pointe la ligne A, à contrecœur.
  let lHand = v(-0.17, 0.62, 0.36);
  let rHand = v(0.17, 0.62, 0.36);
  lHand = lHand.lerp(v(-0.08, 0.72, 0.38), hands);
  rHand = rHand.lerp(v(0.08, 0.72, 0.38), hands);
  const aim = toLocal(LINE_A, HERO, rot).sub(v(0.21, 0.96, 0)).normalize().multiplyScalar(0.5).add(v(0.21, 0.96, 0));
  rHand = rHand.lerp(aim, points);
  const tremble = Math.sin(f * 1.7) * 0.01 * Math.max(fear, points);
  rHand.add(v(tremble, tremble, 0));
  // Regard : écran -> mains -> groupe derrière lui -> caméra.
  const yaw = 0.35 * window01(f, B.from + 20, B.from + 40, C_FROM, C_FROM + 10) - 0.9 * lookGroup + Math.sin(f * 0.05) * 0.04;
  const blinkT = (f + 13) % 80;
  return {
    lHand,
    rHand,
    lFoot: v(-0.13, 0.07, 0.42),
    rFoot: v(0.13, 0.07, 0.42),
    lean: 0.04 + 0.12 * hands - 0.03 * calm,
    headYaw: yaw * (1 - calm),
    headPitch: 0.5 * hands - 0.06 * window01(f, B.from + 20, B.from + 40, C_FROM, C_FROM + 10) + 0.04 * calm,
    headRoll: 0.06 * lookGroup,
    gaze: [Math.max(-1, Math.min(1, (yaw * 1.6))), -0.9 * hands],
    eyeWide: Math.max(fear * 0.8, 0.25 * lookGroup) * (1 - calm * 0.6),
    frown: Math.max(fear, 0.2),
    smile: -0.5 * fear * (1 - calm),
    mouthOpen: 0,
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};
const C_FROM = 300;

const groupPose = (m: Member, f: number): ClayPose => {
  const point = lerp(f, [KEY.groupPoints + (m.seed % 4) * 2, KEY.groupPoints + 10 + (m.seed % 4) * 2], [0, 1]);
  const at: [number, number, number] = [m.x, 0, m.z];
  const shoulder = v(0.21, 1.34, 0);
  const aim = toLocal(LINE_A, at, m.rotY).sub(shoulder).normalize().multiplyScalar(0.52).add(shoulder);
  const rHand = v(0.26, 0.82, 0.05).lerp(aim.add(v(0, Math.sin(f * 0.6 + m.seed) * 0.015, 0)), point);
  // Ils se tournent un instant vers le héros quand il hésite : la pression du groupe.
  const stare = window01(f, KEY.lookGroup - 6, KEY.lookGroup + 6, KEY.heroPoints + 6, KEY.heroPoints + 18);
  return {
    lHand: v(-0.26, 0.82, 0.05).lerp(v(-0.12, 1.0, 0.18), point * 0.5),
    rHand,
    headYaw: Math.sin(f * 0.04 + m.seed) * 0.06 + stare * (-0.5 - m.x * 0.15),
    headPitch: -0.05,
    gaze: [stare * -0.6, 0],
    frown: 0.3 + 0.3 * stare,
    smile: 0,
    blink: 0,
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 40, near: 0.05, far: 60, position: [-0.35, 1.45, 3.0] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const red = submission(frame);
  const rim = new THREE.Color(HERO_CYAN).lerp(new THREE.Color(BRAND_RED), red);
  const aura = lerp(frame, [KEY.aura, KEY.turnRed + 20], [0, 1]) * (1 - lerp(frame, [D.from + 10, D.from + 40], [0, 0.55]));
  const sweat = window01(frame, 300, 315, D.from, D.from + 20);
  const shirt = new THREE.Color('#e9f8fb').lerp(new THREE.Color('#f6e3e3'), red).getStyle();
  const heroRot = heroRotY(frame);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR}>
      <CameraRig />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 4.5, 11]} />

      <ambientLight intensity={0.05} color="#ffffff" />
      {/* Projecteur zénithal sur le héros : il est seul dans la lumière */}
      <spotLight position={[0, 4.4, 0.6]} angle={0.42} penumbra={0.9} intensity={26} distance={8} decay={1.6} color="#fff4e8" target-position={[0, 0.8, 0]} />
      {/* Contour (rim light) du héros : cyan tant qu'il doute, rouge quand il cède */}
      <pointLight position={[0.32, 1.55, -0.42]} color={rim} intensity={3.2} distance={1.15} decay={2} />
      <pointLight position={[-0.34, 1.2, -0.4]} color={rim} intensity={2.4} distance={1.0} decay={2} />
      {/* Contour gris terne du groupe, venu du fond : on devine des silhouettes */}
      <directionalLight position={[0, 3, -6]} intensity={0.55} color={GROUP_GREY} />
      {/* Quand le groupe pointe la mauvaise ligne, une lumière grise froide le sort de l'ombre */}
      <GroupLight frame={frame} />

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#141416" roughness={0.9} />
      </mesh>

      <Chair />
      <group rotation={[0, heroRot, 0]}>
        <ClayPerson position={[0, 0, 0.02]} pose={heroPose(frame)} skin="#e9c6a5" shirt={shirt} pants="#23252b" hipY={HIP} />
      </group>
      <Sweat frame={frame} amount={sweat} at={[0, 1.2, 0.02]} rotY={heroRot} />
      <Aura amount={aura} frame={frame} />

      {GROUP.map((m, i) => (
        <ClayPerson key={i} position={[m.x, 0, m.z]} rotY={m.rotY} pose={groupPose(m, frame)} skin={m.skin} shirt={m.shirt} pants="#1d1e22" />
      ))}

      <Screen frame={frame} />
      <Buttons frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
