import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, Tag, WaitForEffects } from './common';
import {
  BG,
  BRAND_RED,
  C,
  CYAN,
  D,
  EXPERT_X,
  KEY,
  PEAK_X,
  PROFILE,
  VALLEY_X,
  Vec3,
  cameraVideo,
  dofAt,
  heightAt,
  heroX,
  lerp,
  seated,
  slopeAt,
  sliding,
  springAt,
  warp,
  window01,
} from './timeline';

/*
 * La courbe de Dunning-Kruger en montagne d'argile : crête néon rouge, « MONT STUPIDE »,
 * « VALLÉE DU DOUTE », pente de l'expertise. Le héros trône au sommet, glisse, tombe dans la vallée ;
 * l'expert, plus haut, doute.
 */

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus } = cameraVideo(frame);
  const { range, bokeh } = dofAt(warp(frame));
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.5} distanceFalloff={0.7} intensity={2.2} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range} bokehScale={bokeh} resolutionScale={0.5} />
      <Bloom intensity={1.1} luminanceThreshold={0.68} luminanceSmoothing={0.25} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette offset={0.22} darkness={0.85} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Boutons et bannière                                                         */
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
      fontSize: 44,
      letterSpacing: -0.5,
      whiteSpace: 'nowrap',
    }}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 82, height: 82, borderRadius: 22, background: accent, color: '#0D0D0D', fontSize: 56 }}>{n}</span>
    {text}
  </div>
);

const Interface: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const ban = springAt(frame, KEY.banner, 18);
  const shine = ((frame - KEY.banner) * 0.025) % 1.6;
  const at: Vec3 = [VALLEY_X, heightAt(VALLEY_X) + 1.2, 0.55];
  return (
    <GatedHtml id="interface" position={at} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <ButtonCard n="1" text="JE ME SUIS CRU EXPERT" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="JE DOUTE DE TOUT" s={b2} accent="#ffffff" />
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
/*  La montagne-courbe, sa crête néon, le sol quadrillé, les axes               */
/* -------------------------------------------------------------------------- */

const DEPTH = 1.3;

const Mountain: React.FC<{ frame: number }> = ({ frame }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(PROFILE[0][0], -0.25);
    PROFILE.forEach(([x, y]) => s.lineTo(x, y));
    s.lineTo(PROFILE[PROFILE.length - 1][0], -0.25);
    s.lineTo(PROFILE[0][0], -0.25);
    const g = new THREE.ExtrudeGeometry(s, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 4 });
    g.translate(0, 0, -DEPTH / 2);
    return g;
  }, []);
  const crest = useMemo(() => {
    const pts = PROFILE.map(([x, y]) => new THREE.Vector3(x, y + 0.055, DEPTH / 2 + 0.06));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.035, 10, false);
  }, []);
  // La crête se dessine de gauche à droite (au début elle n'existe que sous ses pieds).
  const p = Math.max(0.22, lerp(frame, [KEY.draw, KEY.draw + 50], [0.22, 1]));
  const count = crest.index ? crest.index.count : 0;
  crest.setDrawRange(0, Math.floor((count * p) / 6) * 6);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial color="#23242c" roughness={0.6} sheen={0.5} sheenColor="#ffffff" clearcoat={0.08} />
      </mesh>
      <mesh geometry={crest}>
        <meshBasicMaterial color={new THREE.Color(BRAND_RED).multiplyScalar(1.35)} toneMapped={false} />
      </mesh>
    </group>
  );
};

const useGridTexture = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0f0f12';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i <= 512; i += 32) {
      ctx.strokeStyle = i % 128 === 0 ? 'rgba(255,43,43,0.35)' : 'rgba(255,255,255,0.07)';
      ctx.lineWidth = i % 128 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(8, 8);
    t.anisotropy = 8;
    return t;
  }, []);

const Floor: React.FC = () => {
  const grid = useGridTexture();
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={grid} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 4, -6]}>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial map={grid} roughness={0.9} color="#7a7a80" />
      </mesh>
    </>
  );
};

const Arrow: React.FC<{ from: Vec3; to: Vec3; s: number }> = ({ from, to, s }) => {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const d = b.clone().sub(a);
  const len = d.length() * s;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const end = a.clone().add(d.clone().normalize().multiplyScalar(len));
  if (s <= 0.01) return null;
  const mat = <meshBasicMaterial color={new THREE.Color(1.6, 1.6, 1.7)} toneMapped={false} />;
  return (
    <group>
      <mesh position={a.clone().add(end).multiplyScalar(0.5)} quaternion={q}>
        <cylinderGeometry args={[0.018, 0.018, len, 8]} />
        {mat}
      </mesh>
      <mesh position={end} quaternion={q}>
        <coneGeometry args={[0.07, 0.18, 16]} />
        {mat}
      </mesh>
    </group>
  );
};

const Axes: React.FC<{ frame: number }> = ({ frame }) => {
  const s = springAt(frame, KEY.axes, 20) * (1 - springAt(frame, KEY.travel + 10, 14));
  const vis = s > 0.02 && frame < KEY.travel + 20;
  return (
    <group>
      <Arrow from={[-2.95, -0.15, DEPTH / 2 + 0.3]} to={[-2.95, 4.3, DEPTH / 2 + 0.3]} s={s} />
      <Arrow from={[-2.95, -0.15, DEPTH / 2 + 0.3]} to={[3.0, -0.15, DEPTH / 2 + 0.3]} s={s} />
      <GatedHtml id="axe-y" position={[-2.2, 4.45, DEPTH / 2 + 0.3]} visible={vis}>
        <Tag text="CONFIANCE" color="#2b2b33" s={s} size={34} />
      </GatedHtml>
      <GatedHtml id="axe-x" position={[1.3, -0.6, DEPTH / 2 + 0.3]} visible={vis}>
        <Tag text="COMPÉTENCE" color="#2b2b33" s={s} size={34} />
      </GatedHtml>
    </group>
  );
};

/** Étiquettes de la courbe. */
const Labels: React.FC<{ frame: number }> = ({ frame }) => {
  const stupid = springAt(frame, KEY.stupid, 14) * (1 - springAt(frame, D.from - 10, 10));
  const doubt = springAt(frame, KEY.valley + 4, 14) * (1 - springAt(frame, D.from - 10, 10));
  const pro = springAt(frame, C.from + 6, 14) * (1 - springAt(frame, D.from - 10, 10));
  return (
    <>
      <GatedHtml id="mont" position={[PEAK_X + 1.05, heightAt(PEAK_X) + 1.0, 0]} visible={stupid > 0.02 && (frame < KEY.fall - 6 || (frame >= C.from && frame < KEY.travel))}>
        <Tag text="MONT STUPIDE" color={BRAND_RED} s={stupid} size={44} />
      </GatedHtml>
      <GatedHtml id="vallee" position={[VALLEY_X + 0.1, heightAt(VALLEY_X) - 0.55, DEPTH / 2 + 0.2]} visible={doubt > 0.02 && frame < KEY.travel}>
        <Tag text="VALLÉE DU DOUTE" color="#3a3f52" s={doubt} size={40} />
      </GatedHtml>
      <GatedHtml id="expertise" position={[EXPERT_X - 0.45, heightAt(EXPERT_X) + 2.4, 0]} visible={pro > 0.02 && frame < KEY.travel}>
        <Tag text="LA VRAIE EXPERTISE" color="#0b8fa6" s={pro} size={38} />
      </GatedHtml>
    </>
  );
};

/** Drapeau « EXPERT » planté au sommet. */
const useFlagTexture = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 300;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = BRAND_RED;
    ctx.fillRect(0, 0, 512, 300);
    ctx.fillStyle = '#fff';
    ctx.font = '900 112px Inter, "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXPERT', 256, 156);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

const Flag: React.FC<{ frame: number }> = ({ frame }) => {
  const tex = useFlagTexture();
  const geo = useMemo(() => new THREE.PlaneGeometry(0.62, 0.36, 16, 6), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3] + 0.31;
    pos.setZ(i, 0.05 * x * Math.sin(frame * 0.22 - x * 9));
  }
  pos.needsUpdate = true;
  const x = PEAK_X - 0.42;
  const y = heightAt(x);
  // Le drapeau penche quand il tombe.
  const tilt = 0.5 * springAt(frame, KEY.fall + 4, 14);
  return (
    <group position={[x, y, 0.1]} rotation={[0, 0, tilt]}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 1.6, 10]} />
        <meshStandardMaterial color="#c9ccd2" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh geometry={geo} position={[0.33, 1.38, 0]} castShadow>
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.7} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
};

/** Étoiles qui tournent autour de sa tête quand il atterrit, sonné. */
const Dizzy: React.FC<{ frame: number; head: Vec3 }> = ({ frame, head }) => {
  const a = window01(frame, KEY.land, KEY.land + 4, KEY.land + 40, KEY.land + 52);
  if (a <= 0.01) return null;
  return (
    <group position={[head[0], head[1] + 0.3, head[2]]}>
      {[0, 1, 2, 3].map((i) => {
        const t = frame * 0.2 + (i * Math.PI) / 2;
        return (
          <mesh key={i} position={[Math.cos(t) * 0.3, 0.03 * Math.sin(t * 2), Math.sin(t) * 0.3]} scale={0.045 * a} rotation={[0, t, 0]}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={new THREE.Color(2.2, 1.8, 0.4)} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Personnages                                                                */
/* -------------------------------------------------------------------------- */

const heroPose = (f: number): ClayPose => {
  const proud = 1 - springAt(f, KEY.fall - 6, 8);
  const sl = sliding(f);
  const st = seated(f);
  const up = springAt(f, KEY.getUp, 26);
  const look = springAt(f, KEY.getUp + 10, 16);
  const dazed = window01(f, KEY.land, KEY.land + 4, KEY.valley + 30, KEY.valley + 50);
  const worry = window01(f, KEY.valley, KEY.valley + 10, KEY.getUp, KEY.getUp + 20);
  const blinkT = (f + 9) % 74;
  // Mains sur les hanches (fier) ; bras en l'air (il glisse) ; posées au sol (assis) ; le long du corps.
  let lHand = v(-0.27, 0.86, 0.06);
  let rHand = v(0.27, 0.86, 0.06);
  lHand = lHand.lerp(v(-0.3, 0.98, -0.02), proud);
  rHand = rHand.lerp(v(0.3, 0.98, -0.02), proud);
  lHand = lHand.lerp(v(-0.25, 1.55, 0.05), sl);
  rHand = rHand.lerp(v(0.25, 1.6, 0.05), sl);
  lHand = lHand.lerp(v(-0.32, 0.12, 0.0), st * (1 - sl));
  rHand = rHand.lerp(v(0.32, 0.12, 0.0), st * (1 - sl));
  const sit = Math.max(sl, st);
  return {
    lHand,
    rHand,
    lFoot: v(-0.12, 0.07, 0.02).lerp(v(-0.14, 0.07, 0.62), sit),
    rFoot: v(0.12, 0.07, 0.02).lerp(v(0.14, 0.07, 0.62), sit),
    lean: -0.08 * proud - 0.35 * sl + 0.05 * st,
    headPitch: -0.16 * proud + 0.1 * worry - 0.05 * look,
    headYaw: 0.1 * Math.sin(f * 0.07) * proud,
    headRoll: 0.18 * Math.sin(f * 0.3) * dazed,
    gaze: [0.5 * worry * (1 - up), 0.4 * worry],
    eyeWide: 0.9 * sl + 0.3 * worry + 0.1 * look,
    frown: 0.55 * worry + 0.3 * sl,
    smile: 0.75 * proud - 0.3 * sl - 0.25 * worry + 0.45 * look,
    mouthOpen: 0.6 * sl,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.13),
    // Fier : paupières mi-closes, l'air supérieur.
    blink: Math.max(blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0, 0.38 * proud, 0.5 * dazed),
  };
};

const expertPose = (f: number): ClayPose => {
  const think = springAt(f, KEY.expert, 16);
  const blinkT = (f + 37) % 80;
  return {
    lHand: v(-0.27, 0.86, 0.06).lerp(v(-0.08, 1.02, 0.24), think),
    rHand: v(0.27, 0.86, 0.06).lerp(v(0.06, 1.48, 0.22), think),
    lean: 0.04,
    headPitch: 0.06,
    headYaw: -0.15,
    headRoll: 0.16 * think,
    gaze: [-0.3, 0.2],
    eyeWide: 0.1,
    frown: 0.45 * think,
    smile: -0.05,
    mouthOpen: 0,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.11),
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 44, near: 0.05, far: 80, position: [-0.6, 3.35, 3.6] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const x = heroX(frame);
  const y = heightAt(x);
  const sl = sliding(frame);
  const st = seated(frame);
  const up = springAt(frame, KEY.getUp, 26);
  // Il glisse de profil (regarde vers la vallée), penché le long de la pente ; puis assis face à nous ; debout à la fin.
  const turn = springAt(frame, KEY.fall - 6, 6) * (1 - springAt(frame, KEY.land + 6, 14));
  const rotY = 0.15 * (1 - turn) + (Math.PI / 2) * turn;
  const roll = slopeAt(x) * sl;
  const hip = 0.9 - 0.6 * Math.max(sl, st);
  const head: Vec3 = [x, y + hip + 0.8, 0];
  const expertOn = springAt(frame, KEY.valley - 10, 12);
  const ex = EXPERT_X;
  const ey = heightAt(ex);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 9, 24]} />

      <ambientLight intensity={0.06} />
      <spotLight
        position={[0.5, 9, 5]}
        angle={0.5}
        penumbra={0.6}
        intensity={70}
        distance={20}
        decay={1.6}
        color="#eef1ff"
        target-position={[0, 1.2, 0]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={3}
      />
      {/* Lumière douce de face (pas de source à moins d'1 m du visage) */}
      <spotLight position={[0.5, 3.5, 7]} angle={0.55} penumbra={1} intensity={10} distance={14} decay={1.6} color="#ffe5d0" target-position={[0, 1.8, 0]} />
      {/* Rim light cyan du héros, derrière lui */}
      <pointLight position={[x - 0.7, y + 2.0, -1.1]} color={CYAN} intensity={4} distance={2.4} decay={2} />
      <pointLight position={[x + 0.8, y + 1.2, -1.0]} color={CYAN} intensity={3} distance={2.2} decay={2} />
      {/* Lueur rouge de la crête */}
      {[PEAK_X, VALLEY_X, 1.6].map((px) => (
        <pointLight key={px} position={[px, heightAt(px) + 0.25, 1.2]} color={BRAND_RED} intensity={1.6} distance={2.2} decay={2} />
      ))}
      {/* Rim light de l'expert */}
      <pointLight position={[ex + 0.7, ey + 2.0, -1.1]} color={CYAN} intensity={3 * expertOn} distance={2.4} decay={2} />

      <Floor />
      <Shadowed>
        <Mountain frame={frame} />
        <Flag frame={frame} />
        <group position={[x, y + (st > 0.01 || sl > 0.01 ? -0.02 : 0), 0]} rotation={[0, 0, roll]}>
          <ClayPerson position={[0, 0, 0]} rotY={rotY * (1 - up) + 0 * up} pose={heroPose(frame)} skin="#edc7a2" shirt="#e8322f" pants="#1f2335" hipY={hip} />
        </group>
        {expertOn > 0.01 ? (
          <group position={[ex, ey - 0.6 * (1 - expertOn), 0]} scale={[1, expertOn, 1]}>
            <ClayPerson position={[0, 0, 0]} rotY={-0.35} pose={expertPose(frame)} skin="#a8764f" shirt="#e9e9ec" pants="#2b2a33" />
          </group>
        ) : null}
      </Shadowed>
      <Dizzy frame={frame} head={head} />
      <GatedHtml id="doute" position={[ex - 0.42, ey + 1.75, 0.1]} visible={springAt(frame, KEY.expert + 6, 12) > 0.02 && frame >= KEY.valley && frame < C.from}>
        <Tag text="?" color="#0b8fa6" s={springAt(frame, KEY.expert + 6, 12)} size={84} />
      </GatedHtml>
      <Axes frame={frame} />
      <Labels frame={frame} />
      <Interface frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
