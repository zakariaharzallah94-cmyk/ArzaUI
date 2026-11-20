import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { random, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, Tag, WaitForEffects } from './common';
import { BG, BRAIN_UP, BRAND_RED, D, HEAD, KEY, ME_BLUE, MIRROR_X, Vec3, cameraVideo, dofAt, heroRotY, lerp, springAt, warp, window01 } from './timeline';

/*
 * La scène principale : le héros devant un miroir (son reflet, plus sympa que
 * lui, est un double placé derrière la vitre) ; puis son cerveau en hologramme
 * avec les deux étiquettes ; puis les boutons et la bannière.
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

const UI_AT: Vec3 = [0, 1.13, 0.55];

const Interface: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const ban = springAt(frame, KEY.banner, 18);
  const shine = ((frame - KEY.banner) * 0.025) % 1.6;
  return (
    <GatedHtml id="interface" position={UI_AT} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <ButtonCard n="1" text="OUI, JE SUIS HYPOCRITE" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="NON, JE SUIS PARFAIT" s={b2} accent="#ffffff" />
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
/*  Le miroir                                                                  */
/* -------------------------------------------------------------------------- */

const M_Y0 = 0.3;
const M_Y1 = 2.25;
const M_HALF = 0.55;

const Mirror: React.FC = () => {
  const wall = { color: '#121216', roughness: 0.9 } as const;
  const frameMat = { color: '#1c1c20', roughness: 0.25, metalness: 0.85 } as const;
  const h = M_Y1 - M_Y0;
  return (
    <group>
      {/* Mur percé du miroir */}
      <mesh position={[MIRROR_X + 0.06, (M_Y1 + 4) / 2, 0]}>
        <boxGeometry args={[0.1, 4 - M_Y1, 9]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      <mesh position={[MIRROR_X + 0.06, M_Y0 / 2, 0]}>
        <boxGeometry args={[0.1, M_Y0, 9]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[MIRROR_X + 0.06, (M_Y0 + M_Y1) / 2, sd * (M_HALF + 2.225)]}>
          <boxGeometry args={[0.1, h, 4.45]} />
          <meshStandardMaterial {...wall} />
        </mesh>
      ))}
      {/* Cadre métal noir, liseré rouge */}
      {[
        [0, M_Y1 + 0.04, 0, 0.08, 2 * M_HALF + 0.16],
        [0, M_Y0 - 0.04, 0, 0.08, 2 * M_HALF + 0.16],
      ].map(([, y, , hh, w], i) => (
        <mesh key={i} position={[MIRROR_X - 0.01, y, 0]}>
          <boxGeometry args={[0.08, hh, w]} />
          <meshStandardMaterial {...frameMat} />
        </mesh>
      ))}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[MIRROR_X - 0.01, (M_Y0 + M_Y1) / 2, sd * (M_HALF + 0.04)]}>
          <boxGeometry args={[0.08, h + 0.16, 0.08]} />
          <meshStandardMaterial {...frameMat} />
        </mesh>
      ))}
      <mesh position={[MIRROR_X - 0.052, (M_Y0 + M_Y1) / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2 * M_HALF + 0.02, h + 0.02]} />
        <meshBasicMaterial color={BRAND_RED} transparent opacity={0.0} />
      </mesh>
      {/* La vitre : à peine teintée */}
      <mesh position={[MIRROR_X, (M_Y0 + M_Y1) / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2 * M_HALF, h]} />
        <meshBasicMaterial color="#9fb6d8" transparent opacity={0.05} depthWrite={false} />
      </mesh>
      {/* Néon rouge fin autour du miroir : identité ARZA */}
      {[M_Y0 - 0.09, M_Y1 + 0.09].map((y) => (
        <mesh key={y} position={[MIRROR_X - 0.05, y, 0]}>
          <boxGeometry args={[0.012, 0.012, 2 * M_HALF + 0.24]} />
          <meshStandardMaterial color="#000" emissive={BRAND_RED} emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* Petites étincelles autour du reflet « trop parfait ». */
const Sparkles: React.FC<{ frame: number }> = ({ frame }) => {
  const on = springAt(frame, KEY.reflectSmile, 16) * (1 - lerp(frame, [KEY.split, KEY.split + 10], [0, 1]));
  if (on <= 0.01) return null;
  return (
    <group position={[2 * MIRROR_X + 0.05, 1.7, 0]}>
      {Array.from({ length: 9 }, (_, i) => {
        const a = random(`sp-a-${i}`) * Math.PI * 2;
        const tw = Math.max(0, Math.sin(frame * 0.25 + i * 1.9));
        return (
          <mesh key={i} position={[0, Math.sin(a) * 0.32, Math.cos(a) * 0.32]} rotation={[frame * 0.05, 0, Math.PI / 4]} scale={0.022 * tw * on}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#fff" emissive="#fff6d0" emissiveIntensity={3} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le cerveau : hémisphère « moi » en bleu, « les autres » en rouge             */
/* -------------------------------------------------------------------------- */

const Brain: React.FC<{ frame: number }> = ({ frame }) => {
  const on = springAt(frame, KEY.zoomBrain + 6, 18) * (1 - springAt(frame, KEY.lookCam, 14));
  const lobe = useMemo(() => new THREE.IcosahedronGeometry(0.2, 3), []);
  if (on <= 0.002) return null;
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;
  const me = springAt(frame, KEY.labelMe, 16);
  const others = springAt(frame, KEY.labelOthers, 16);
  const y = HEAD[1] + 0.12 + BRAIN_UP;
  return (
    <group>
      <mesh position={[0, HEAD[1] + 0.12 + BRAIN_UP / 2, 0]}>
        <cylinderGeometry args={[0.22, 0.08, BRAIN_UP, 24, 1, true]} />
        <meshBasicMaterial {...add} color="#ffffff" opacity={0.06 * on} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, y, 0]} scale={on} rotation={[0, Math.sin(frame * 0.03) * 0.25, 0]}>
        {[
          [-1, ME_BLUE, me],
          [1, BRAND_RED, others],
        ].map(([sd, color, lit]) => (
          <group key={sd as number} position={[(sd as number) * 0.09, 0, 0]}>
            <mesh geometry={lobe} scale={[0.85, 0.74, 1.12]}>
              <meshBasicMaterial {...add} color={color as string} wireframe opacity={0.55 + 0.35 * (lit as number)} />
            </mesh>
            <mesh scale={[0.13, 0.11, 0.17]}>
              <sphereGeometry args={[1, 24, 18]} />
              <meshBasicMaterial {...add} color={color as string} opacity={0.18 + 0.4 * (lit as number)} />
            </mesh>
          </group>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.004, 6, 64]} />
          <meshBasicMaterial {...add} color="#ffffff" opacity={0.35} />
        </mesh>
      </group>
      <pointLight position={[-0.15, y, 0.2]} color={ME_BLUE} intensity={1.6 * on * (0.4 + me)} distance={1.4} decay={2} />
      <pointLight position={[0.15, y, 0.2]} color={BRAND_RED} intensity={1.6 * on * (0.4 + others)} distance={1.4} decay={2} />
      <GatedHtml id="etiquettes" position={[0, y, 0]} visible={me > 0.001 && on > 0.01}>
        <div style={{ position: 'relative', width: 10, height: 10 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, transform: 'translate(-100%, -100%) translate(10px, -130px)' }}>
            <Tag text={'MOI ='} color={ME_BLUE} s={me} size={34} />
            <div style={{ height: 8 }} />
            <Tag text={'CIRCONSTANCES'} color={ME_BLUE} s={me} size={34} />
          </div>
          <div style={{ position: 'absolute', left: 0, top: 0, transform: 'translate(-10px, 120px)' }}>
            <Tag text={'LES AUTRES ='} color={BRAND_RED} s={others} size={34} />
            <div style={{ height: 8 }} />
            <Tag text={'PERSONNALITÉ'} color={BRAND_RED} s={others} size={34} />
          </div>
        </div>
      </GatedHtml>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le héros et son reflet                                                     */
/* -------------------------------------------------------------------------- */

const heroPose = (f: number): ClayPose => {
  const vain = 1 - springAt(f, KEY.split - 6, 14);
  const look = springAt(f, KEY.lookCam, 16);
  const blinkT = (f + 13) % 78;
  // Devant le miroir, il se recoiffe ; ensuite les bras le long du corps.
  const rHand = v(0.27, 0.86, 0.06).lerp(v(0.16, 1.98, 0.08), vain * (0.6 + 0.4 * Math.sin(f * 0.12) ** 2));
  return {
    lHand: v(-0.27, 0.86, 0.06),
    rHand,
    headYaw: 0.05 * Math.sin(f * 0.05) * (1 - look),
    headPitch: -0.04,
    headRoll: 0.06 * vain,
    gaze: [0, 0],
    eyeWide: 0.1 + 0.15 * look,
    frown: 0.55 * (1 - look) + 0.1,
    smile: -0.35 * vain + 0.3 * look,
    mouthOpen: 0,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.13),
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};

/** Le reflet : la même pose en miroir (gauche et droite inversées), mais l'air bien plus sympa. */
const reflectPose = (f: number): ClayPose => {
  const p = heroPose(f);
  const nice = springAt(f, 20, 30) * 0.5 + springAt(f, KEY.reflectSmile, 18) * 0.5;
  const flip = (h: THREE.Vector3) => v(-h.x, h.y, h.z);
  return {
    ...p,
    lHand: flip(p.rHand),
    rHand: flip(p.lHand),
    headYaw: -(p.headYaw ?? 0),
    headRoll: -(p.headRoll ?? 0),
    frown: 0,
    smile: 0.35 + 0.55 * nice,
    eyeWide: 0.15 + 0.25 * nice,
    gaze: [0, 0.1],
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 40, near: 0.05, far: 60, position: [-0.9, 1.85, -0.6] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const rot = heroRotY(frame);
  const reflectX = 2 * MIRROR_X;
  const wobble = 1 + 0.012 * Math.sin(frame * 0.2);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 4, 12]} />

      <ambientLight intensity={0.05} />
      <spotLight
        position={[-0.4, 4.2, 1.6]}
        angle={0.45}
        penumbra={0.95}
        intensity={20}
        distance={9}
        decay={1.6}
        color="#fff1e6"
        target-position={[0.2, 1.0, 0]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      {/* Rim light fort : contours lumineux du héros (froid) et liseré rouge */}
      <pointLight position={[-0.55, 1.95, -0.55]} color="#cfe0ff" intensity={4.5} distance={1.8} decay={2} />
      <pointLight position={[-0.45, 1.25, 0.6]} color={BRAND_RED} intensity={3.2} distance={1.6} decay={2} />
      <pointLight position={[0.35, 2.1, -0.7]} color="#cfe0ff" intensity={2.4 * springAt(frame, KEY.zoomBrain, 20)} distance={1.6} decay={2} />
      {/* Le reflet est mieux éclairé que lui : une lumière douce et chaude, rien que pour lui */}
      <pointLight position={[reflectX - 0.6, 1.9, 0.3]} color="#ffe2c4" intensity={2.4} distance={1.6} decay={2} />
      {/* Appliques murales au fond, pour le flou d'arrière-plan */}
      {[-1.6, 1.4].map((x) => (
        <mesh key={x} position={[x, 2.2, -3.2]}>
          <sphereGeometry args={[0.07, 16, 12]} />
          <meshStandardMaterial color="#000" emissive="#ffb066" emissiveIntensity={3} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 2, -3.4]}>
        <planeGeometry args={[12, 4]} />
        <meshStandardMaterial color="#141418" roughness={0.9} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#141416" roughness={0.6} metalness={0.15} />
      </mesh>

      <Mirror />
      <Shadowed>
        <ClayPerson position={[0, 0, 0]} rotY={rot} pose={heroPose(frame)} skin="#e9c6a5" shirt="#3a3d46" pants="#1c1d22" />
      </Shadowed>
      {/* Le reflet : position et orientation en miroir, un poil plus grand et plus lumineux */}
      <group position={[reflectX, 0, 0]} scale={[1.03 * wobble, 1.04, 1.03]}>
        <ClayPerson position={[0, 0, 0]} rotY={-rot} pose={reflectPose(frame)} skin="#f0d0b0" shirt="#4a4f5c" pants="#1c1d22" />
      </group>
      <Sparkles frame={frame} />
      <Brain frame={frame} />
      <Interface frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
