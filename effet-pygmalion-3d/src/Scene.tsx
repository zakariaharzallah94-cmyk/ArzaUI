import React from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, Tag, WaitForEffects } from './common';
import {
  BG,
  BRAND_RED,
  CYAN,
  D,
  GOLD,
  KEY,
  Vec3,
  bars,
  cameraVideo,
  capableState,
  curled,
  dofAt,
  friendPos,
  lerp,
  nulState,
  scar,
  springAt,
  vivid,
  warp,
  window01,
} from './timeline';

/*
 * La scène 3D : le héros, l'étiquette « NUL » qui s'enfonce dans son dos, sa
 * motivation qui s'effondre ; puis un ami la remplace par « CAPABLE ».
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

const UI_AT: Vec3 = [0, 1.2, 0.55];

const Interface: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const ban = springAt(frame, KEY.banner, 18);
  const shine = ((frame - KEY.banner) * 0.025) % 1.6;
  return (
    <GatedHtml id="interface" position={UI_AT} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <ButtonCard n="1" text="ON M'A RABAISSÉ" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="ON M'A ENCOURAGÉ" s={b2} accent="#ffffff" />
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
/*  Étiquettes et motivation (<Html> de drei)                                   */
/* -------------------------------------------------------------------------- */

const GoldTag: React.FC<{ s: number }> = ({ s }) => (
  <div
    style={{
      opacity: s,
      transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * 8}deg)`,
      padding: '16px 34px',
      borderRadius: 18,
      background: 'linear-gradient(135deg, #ffe38a 0%, #ffc23d 45%, #e09a12 100%)',
      color: '#2a1700',
      fontFamily: 'Montserrat, Arial, sans-serif',
      fontWeight: 900,
      fontSize: 62,
      letterSpacing: 2,
      border: '3px solid #fff3c4',
      boxShadow: `0 0 50px ${GOLD}cc, 0 0 110px ${GOLD}66, 0 14px 30px rgba(0,0,0,0.6)`,
      whiteSpace: 'nowrap',
    }}
  >
    CAPABLE
  </div>
);

const Labels: React.FC<{ frame: number }> = ({ frame }) => {
  const nul = nulState(frame);
  const cap = capableState(frame);
  return (
    <>
      <GatedHtml id="nul" position={nul.pos} visible={nul.s > 0.01}>
        <Tag text="NUL" color={BRAND_RED} s={nul.s} size={62} />
      </GatedHtml>
      <GatedHtml id="capable" position={cap.pos} visible={cap.s > 0.01}>
        <GoldTag s={cap.s} />
      </GatedHtml>
    </>
  );
};

const Motivation: React.FC<{ frame: number }> = ({ frame }) => {
  const levels = bars(frame);
  const show = springAt(frame, -20, 12);
  return (
    <GatedHtml id="motivation" position={[-0.38, 1.72, 0.1]} visible>
      <div style={{ opacity: show, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, fontFamily: 'Montserrat, Arial, sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, padding: '8px 12px', borderRadius: 16, background: 'rgba(10,10,10,0.55)', border: '2px solid rgba(255,255,255,0.18)' }}>
          {levels.map((l, i) => {
            const c = l > 0.55 ? CYAN : l > 0.25 ? '#ffb020' : BRAND_RED;
            return (
              <div key={i} style={{ width: 22, height: 104, borderRadius: 8, background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                <div style={{ width: '100%', height: `${Math.max(0, Math.min(1, l)) * (0.75 + 0.25 * (i / 2)) * 100}%`, background: c, boxShadow: `0 0 16px ${c}`, borderRadius: 8 }} />
              </div>
            );
          })}
        </div>
        <div style={{ color: '#fff', fontWeight: 900, fontSize: 22, letterSpacing: 2, textShadow: '0 2px 6px #000' }}>MOTIVATION</div>
      </div>
    </GatedHtml>
  );
};

/* -------------------------------------------------------------------------- */
/*  Personnages                                                                */
/* -------------------------------------------------------------------------- */

const heroHip = (f: number) => 0.9 - 0.28 * curled(f);
const heroLean = (f: number) => 0.45 * curled(f) - 0.05 * springAt(f, KEY.rise + 30, 30);

const heroPose = (f: number): ClayPose => {
  const c = curled(f);
  const hip = heroHip(f);
  const wince = window01(f, KEY.sink - 2, KEY.sink + 4, KEY.sink + 16, KEY.sink + 30);
  const proud = springAt(f, KEY.rise + 20, 40);
  const look = springAt(f, KEY.lookCam, 16);
  const toFriend = window01(f, KEY.capableIn, KEY.capableIn + 10, KEY.lookCam - 6, KEY.lookCam + 6);
  const upAtNul = 1 - lerp(f, [KEY.drop, KEY.drop + 30], [0, 1]);
  const blinkT = (f + 15) % 76;
  return {
    // Bras le long du corps ; recroquevillé, il s'entoure de ses bras.
    lHand: v(-0.27, hip - 0.05, 0.06).lerp(v(0.12, hip + 0.32, 0.26), c),
    rHand: v(0.27, hip - 0.05, 0.06).lerp(v(-0.12, hip + 0.36, 0.28), c),
    lFoot: v(-0.11 - 0.03 * c, 0.07, 0.02 + 0.1 * c),
    rFoot: v(0.11 + 0.03 * c, 0.07, 0.02 + 0.1 * c),
    lean: heroLean(f),
    headPitch: 0.42 * c - 0.18 * upAtNul * (1 - c) - 0.04 * proud,
    headYaw: 0.5 * toFriend + 0.04 * Math.sin(f * 0.05) * (1 - look),
    headRoll: 0,
    gaze: [0.8 * toFriend, 0.6 * upAtNul - 0.5 * c],
    eyeWide: 0.25 * upAtNul + 0.25 * proud * (1 - look * 0.4),
    frown: 0.3 + 0.55 * c * (1 - proud),
    smile: -0.15 - 0.5 * c + 0.75 * proud,
    mouthOpen: 0.35 * wince,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.13),
    blink: Math.max(blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0, 0.35 * c * (1 - proud), 0.9 * wince),
  };
};

/** Point du monde -> repère local d'un personnage. */
const toLocal = (p: Vec3, at: Vec3, rotY: number) => v(p[0] - at[0], p[1] - at[1], p[2] - at[2]).applyAxisAngle(v(0, 1, 0), -rotY);

const friendRot = (f: number) => {
  const p = friendPos(f);
  const walk = 1 - springAt(f, KEY.friendIn + 20, 16);
  return walk * -Math.PI / 2 + (1 - walk) * Math.atan2(-p[0], -0.1 - p[2]);
};

const friendPose = (f: number): ClayPose => {
  const at = friendPos(f);
  const rot = friendRot(f);
  const moving = 1 - springAt(f, KEY.friendIn + 24, 12);
  const ph = f * 0.42;
  const sw = Math.sin(ph) * moving;
  const reach = window01(f, KEY.remove - 10, KEY.remove - 2, KEY.remove + 4, KEY.remove + 12);
  const place = window01(f, KEY.capableIn - 4, KEY.capableIn + 4, KEY.capableIn + 26, KEY.capableIn + 36);
  const shoulder = springAt(f, KEY.capableIn + 34, 16) * (1 - springAt(f, KEY.lookCam + 10, 16));
  let rHand = v(0.26, 0.86, 0.05 - 0.18 * sw);
  rHand = rHand.lerp(toLocal([0.05, 1.32, -0.34], at, rot), reach);
  rHand = rHand.lerp(toLocal([0.25, 1.9, 0.0], at, rot), place);
  rHand = rHand.lerp(toLocal([0.2, 1.5, -0.05], at, rot), shoulder);
  const blinkT = (f + 31) % 70;
  return {
    lHand: v(-0.26, 0.86, 0.05 + 0.18 * sw),
    rHand,
    lFoot: v(-0.11, 0.07 + 0.1 * Math.max(0, sw), 0.2 * sw),
    rFoot: v(0.11, 0.07 + 0.1 * Math.max(0, -sw), -0.2 * sw),
    lean: 0.05,
    headPitch: 0.08,
    headYaw: 0,
    gaze: [0, -0.2],
    eyeWide: 0.15,
    frown: 0,
    smile: 0.65,
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};

/** La marque rouge laissée dans son dos par « NUL ». */
const Scar: React.FC<{ frame: number }> = ({ frame }) => {
  const a = scar(frame);
  if (a <= 0.01) return null;
  const hip = heroHip(frame);
  const lean = heroLean(frame);
  return (
    <group position={[0, hip + 0.3 * Math.cos(lean), 0.3 * Math.sin(lean)]} rotation={[lean, 0, 0]}>
      <mesh position={[0, 0.04, -0.168]} rotation={[0, Math.PI, 0]} scale={[a, a, 1]}>
        <planeGeometry args={[0.2, 0.09]} />
        <meshStandardMaterial color="#000" emissive={BRAND_RED} emissiveIntensity={2.4} toneMapped={false} transparent opacity={0.9} />
      </mesh>
      <pointLight position={[0, 0.04, -0.3]} color={BRAND_RED} intensity={2 * a} distance={1} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 40, near: 0.05, far: 60, position: [0.25, 1.45, 3.4] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

const VIVID = { shirt: new THREE.Color('#ff3a3a'), skin: new THREE.Color('#edc7a2'), pants: new THREE.Color('#1f2335') };
const DULL = { shirt: new THREE.Color('#6a6b70'), skin: new THREE.Color('#b3aea9'), pants: new THREE.Color('#333336') };

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  // Transition de couleur fluide (interpolate) : terne <-> éclatant.
  const vv = Math.max(0, Math.min(1, vivid(frame)));
  const col = (k: keyof typeof VIVID) => DULL[k].clone().lerp(VIVID[k], vv).getStyle();
  const warm = springAt(frame, KEY.warm, 36);
  const fp = friendPos(frame);
  const sweat = window01(frame, KEY.curl + 20, KEY.curl + 40, KEY.rise, KEY.rise + 20);
  const hip = heroHip(frame);
  // Caméra derrière lui : le contre-jour cyan lui arriverait en pleine face, on l'atténue.
  const backView = window01(frame, 124, 150, KEY.barsDown - 10, KEY.barsDown + 14);
  const rim = (0.35 + 0.65 * vv) * (1 - 0.75 * backView);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 5, 13]} />

      <ambientLight intensity={0.04} />
      {/* Projecteur zénithal : ombres marquées */}
      <spotLight
        position={[0.5, 4.8, 1.4]}
        angle={0.4}
        penumbra={0.45}
        intensity={(14 + 10 * vv) * (1 - 0.35 * warm)}
        distance={9}
        decay={1.6}
        color="#f4f6ff"
        target-position={[0, 0.9, 0]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={2}
      />
      {/* Rim light cyan du héros : il pâlit quand il se sent nul */}
      <pointLight position={[0.62, 1.75, -0.32]} color={CYAN} intensity={3.6 * rim} distance={1.5} decay={2} />
      <pointLight position={[-0.62, 1.3, -0.3]} color={CYAN} intensity={3 * rim} distance={1.4} decay={2} />
      {/* Lumière chaude quand on croit en lui */}
      <spotLight position={[1.4, 3.6, 2.4]} angle={0.42} penumbra={0.8} intensity={26 * warm} distance={9} decay={1.6} color="#ffb85c" target-position={[0, 1.2, 0]} castShadow />
      <pointLight position={[0, 2.25, 0.4]} color={GOLD} intensity={2.2 * springAt(frame, KEY.capableIn + 10, 20)} distance={1.6} decay={2} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#151518" roughness={0.55} metalness={0.15} />
      </mesh>

      <Shadowed>
        <ClayPerson position={[0, 0, 0]} pose={heroPose(frame)} skin={col('skin')} shirt={col('shirt')} pants={col('pants')} hipY={hip} />
        {frame >= KEY.friendIn - 2 ? <ClayPerson position={fp} rotY={friendRot(frame)} pose={friendPose(frame)} skin="#a8764f" shirt="#f2b632" pants="#2b2a33" /> : null}
      </Shadowed>
      <Sweat frame={frame} amount={sweat} at={[0, hip + 0.78, 0.2]} />
      <Scar frame={frame} />
      <Labels frame={frame} />
      <Motivation frame={frame} />
      <Interface frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
