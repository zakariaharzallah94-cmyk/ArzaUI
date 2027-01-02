import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, WaitForEffects } from './common';
import {
  BG,
  BRAND_RED,
  CYAN,
  HERO_X,
  KEY,
  SYMBOLS,
  Vec3,
  aura,
  brainGlow,
  cameraVideo,
  dofAt,
  friendLean,
  friendPos,
  friendRot,
  heroRot,
  lerp,
  questionState,
  springAt,
  symbolState,
  talking,
  warp,
  window01,
} from './timeline';

/*
 * La scène 3D : deux personnages face à face. Le cerveau du héros brille,
 * aveuglant ; il explique, et des équations sortent de sa bouche vers son ami,
 * qui recule, perdu. Une aura blanche l'isole : la malédiction du savoir.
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
      <Bloom intensity={1.15} luminanceThreshold={0.72} luminanceSmoothing={0.25} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette offset={0.22} darkness={0.85} />
    </EffectComposer>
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

const UI_AT: Vec3 = [0.02, 1.12, 0.7];

const Interface: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const ban = springAt(frame, KEY.banner, 18);
  const shine = ((frame - KEY.banner) * 0.025) % 1.6;
  return (
    <GatedHtml id="interface" position={UI_AT} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <ButtonCard n="1" text="UN PROF M'A PERDU" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="JE FAIS ÇA À MES POTES" s={b2} accent="#ffffff" />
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
/*  Les cerveaux                                                               */
/* -------------------------------------------------------------------------- */

/** Un hémisphère avec ses circonvolutions (relief et ombrage des sillons par sommet, déterministe). */
const useHemisphere = () =>
  useMemo(() => {
    const g = new THREE.SphereGeometry(1, 112, 80);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      const n = Math.sin(9 * p.x + 3 * Math.sin(7 * p.y)) * Math.sin(8.5 * p.z + 2.5 * Math.sin(7 * p.x + 2)) + 0.45 * Math.sin(12 * p.y + 2 * Math.sin(5 * p.z));
      const r = 1 + 0.075 * n;
      p.multiplyScalar(r);
      if (p.x < 0) p.x *= 0.45; // face interne aplatie : le sillon entre les deux hémisphères
      pos.setXYZ(i, p.x, p.y, p.z);
      const c = 0.28 + 0.72 * THREE.MathUtils.smoothstep(n, -1.1, 1.1);
      colors.set([c, c, c], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

const WHITE = new THREE.Color('#ffffff');
const CYAN_C = new THREE.Color(CYAN);

/** Cerveau du héros : cyan, aveuglant (couleur > 1, sans tone mapping : le bloom l'embrase). */
const HeroBrain: React.FC<{ frame: number }> = ({ frame }) => {
  const geo = useHemisphere();
  const glow = brainGlow(frame);
  const a = aura(frame);
  const color = CYAN_C.clone().lerp(WHITE, 0.6 * a).multiplyScalar(glow * 0.5);
  return (
    <group position={[0, 0.165, -0.01]} scale={[0.17, 0.13, 0.2]}>
      {[-1, 1].map((sd) => (
        <mesh key={sd} geometry={geo} position={[sd * 0.5, 0, 0]} scale={[sd * 0.62, 1, 1]}>
          <meshBasicMaterial vertexColors color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** Cerveau de l'ami : rose, mat, qui pulse faiblement. */
const FriendBrain: React.FC<{ frame: number }> = ({ frame }) => {
  const geo = useHemisphere();
  const pulse = 0.12 + 0.12 * (0.5 + 0.5 * Math.sin(frame * 0.12));
  return (
    <group position={[0, 0.165, -0.01]} scale={[0.17, 0.13, 0.2]}>
      {[-1, 1].map((sd) => (
        <mesh key={sd} geometry={geo} position={[sd * 0.5, 0, 0]} scale={[sd * 0.62, 1, 1]}>
          <meshPhysicalMaterial vertexColors color="#f0a3b4" roughness={0.5} sheen={0.5} sheenColor="#ffffff" emissive="#ff6f8f" emissiveIntensity={pulse} />
        </mesh>
      ))}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Symboles et points d'interrogation (textures dessinées, déterministes)     */
/* -------------------------------------------------------------------------- */

const useTextTexture = (text: string, fill: string, glow: string) =>
  useMemo(() => {
    const H = 160;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d')!;
    const font = `900 ${H * 0.62}px Inter, "DejaVu Sans", sans-serif`;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width + H * 0.6);
    c.width = w;
    c.height = H;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = glow;
    ctx.shadowBlur = H * 0.16;
    ctx.lineJoin = 'round';
    ctx.lineWidth = H * 0.06;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(text, w / 2, H / 2);
    ctx.fillStyle = fill;
    ctx.fillText(text, w / 2, H / 2);
    ctx.shadowBlur = 0;
    ctx.fillText(text, w / 2, H / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { tex, aspect: w / H };
  }, [text, fill, glow]);

const Floating: React.FC<{ text: string; pos: Vec3; s: number; height: number; fill: string; glow: string; spin?: number; boost?: number }> = ({ text, pos, s, height, fill, glow, spin = 0, boost = 1.15 }) => {
  const { tex, aspect } = useTextTexture(text, fill, glow);
  return (
    <sprite position={pos} scale={[height * aspect * s, height * s, 1]} visible={s > 0.01}>
      <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} rotation={spin} color={new THREE.Color(boost, boost, boost)} />
    </sprite>
  );
};

const Symbols: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {SYMBOLS.map((t, i) => {
      const st = symbolState(frame, i);
      const word = t.length > 6;
      return <Floating key={t} text={t} pos={st.pos} s={st.s} spin={st.spin} height={word ? 0.09 : 0.13} fill={i % 3 === 0 ? '#bff7ff' : '#ffffff'} glow={CYAN} />;
    })}
    {[0, 1, 2].map((k) => {
      const q = questionState(frame, k);
      return <Floating key={`q${k}`} text="?" pos={q.pos} s={q.s} spin={(k - 1) * -0.25} height={k === 1 ? 0.26 : 0.19} fill={BRAND_RED} glow={BRAND_RED} boost={1.05} />;
    })}
  </>
);

/* -------------------------------------------------------------------------- */
/*  L'aura blanche qui l'isole (sphère « fresnel », additive)                  */
/* -------------------------------------------------------------------------- */

const AURA_VERT = /* glsl */ `
varying vec3 vN; varying vec3 vV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const AURA_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAmt; uniform float uFill;
varying vec3 vN; varying vec3 vV;
void main() {
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
  float a = (f * 1.6 + uFill) * uAmt;
  gl_FragColor = vec4(uColor * a, a);
}`;

const Aura: React.FC<{ frame: number }> = ({ frame }) => {
  const a = aura(frame);
  const mats = useMemo(
    () =>
      [0, 1].map(
        () =>
          new THREE.ShaderMaterial({
            vertexShader: AURA_VERT,
            fragmentShader: AURA_FRAG,
            uniforms: { uColor: { value: new THREE.Color('#ffffff') }, uAmt: { value: 0 }, uFill: { value: 0.05 } },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
      ),
    [],
  );
  if (a <= 0.002) return null;
  const breath = 1 + 0.02 * Math.sin(frame * 0.2);
  mats[0].uniforms.uAmt.value = 0.6 * a;
  mats[0].uniforms.uFill.value = 0.1;
  mats[1].uniforms.uAmt.value = 0.4 * a;
  mats[1].uniforms.uFill.value = 0.18;
  return (
    <group position={[HERO_X, 1.12, 0]}>
      <mesh material={mats[0]} scale={[0.62 * a * breath, 1.05 * a * breath, 0.62 * a * breath]}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      <mesh material={mats[1]} scale={[0.5 * a * breath, 0.92 * a * breath, 0.5 * a * breath]}>
        <sphereGeometry args={[1, 48, 36]} />
      </mesh>
      {/* Halo au sol */}
      <mesh position={[0, -1.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7 * a, 48]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.07 * a} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Poses                                                                      */
/* -------------------------------------------------------------------------- */

const heroPose = (f: number): ClayPose => {
  const talk = talking(f);
  const a = aura(f);
  const r = springAt(f, KEY.realize, 18);
  const look = springAt(f, KEY.realize + 20, 18);
  const blinkT = (f + 15) % 76;
  const mouth = talk * (0.22 + 0.62 * Math.abs(Math.sin(f * 0.55)) * (0.65 + 0.35 * Math.sin(f * 0.13)));
  // Mains : le long du corps ; il gesticule en expliquant ; mains levées dans l'aura ; bras qui retombent.
  let lHand = v(-0.27, 0.85, 0.06);
  let rHand = v(0.27, 0.85, 0.06);
  lHand = lHand.lerp(v(-0.2, 1.12 + 0.07 * Math.sin(f * 0.29 + 1), 0.32 + 0.04 * Math.sin(f * 0.21)), talk * (1 - a));
  rHand = rHand.lerp(v(0.18 + 0.06 * Math.sin(f * 0.3), 1.24 + 0.09 * Math.sin(f * 0.37), 0.34), talk * (1 - a));
  lHand = lHand.lerp(v(-0.36, 1.32, 0.18), a);
  rHand = rHand.lerp(v(0.36, 1.34, 0.18), a);
  lHand = lHand.lerp(v(-0.24, 0.8, 0.05), r);
  rHand = rHand.lerp(v(0.24, 0.8, 0.05), r);
  const oh = window01(f, KEY.realize, KEY.realize + 6, KEY.realize + 24, KEY.realize + 36);
  return {
    lHand,
    rHand,
    lean: 0.04 * talk * (1 - a) - 0.05 * a + 0.06 * r * (1 - look * 0.6),
    headPitch: -0.07 - 0.12 * a * (1 - r) + 0.16 * r * (1 - look),
    headYaw: 0.05 * Math.sin(f * 0.09) * talk * (1 - a),
    headRoll: 0,
    gaze: [0, -0.1 * r * (1 - look)],
    eyeWide: 0.08 + 0.6 * r,
    frown: 0.05 + 0.6 * r * (1 - 0.4 * look),
    smile: (0.42 + 0.15 * a) * (1 - r) - 0.25 * r,
    mouthOpen: Math.max(mouth * (1 - r), 0.3 * oh),
    breathe: 0.5 + 0.5 * Math.sin(f * 0.13),
    // Paupières mi-closes, sûr de lui ; yeux fermés dans l'aura.
    blink: Math.max(blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0, 0.3 * (1 - r) * (1 - a), 0.92 * a * (1 - r)),
  };
};

const friendPose = (f: number): ClayPose => {
  const lost = springAt(f, KEY.confused, 14) * (1 - springAt(f, KEY.vanish + 10, 20));
  const guard = springAt(f, KEY.recoil1, 12) * (1 - springAt(f, KEY.recoil2 + 4, 14));
  const head = springAt(f, KEY.recoil2, 14) * (1 - springAt(f, KEY.wide, 20));
  const shrug = springAt(f, KEY.wide, 20) * (1 - springAt(f, KEY.vanish + 8, 20));
  const blinkT = (f + 31) % 70;
  let lHand = v(-0.26, 0.86, 0.05);
  let rHand = v(0.26, 0.86, 0.05);
  // Mains levées pour se protéger, puis sur la tête (submergé), puis haussement d'épaules.
  lHand = lHand.lerp(v(-0.14, 1.36, 0.32), guard);
  rHand = rHand.lerp(v(0.14, 1.4, 0.3), guard);
  lHand = lHand.lerp(v(-0.24, 1.74, 0.06), head);
  rHand = rHand.lerp(v(0.24, 1.74, 0.06), head);
  lHand = lHand.lerp(v(-0.4, 1.02, 0.18), shrug);
  rHand = rHand.lerp(v(0.4, 1.02, 0.18), shrug);
  return {
    lHand,
    rHand,
    lean: friendLean(f),
    headPitch: 0.04 - 0.08 * guard,
    headYaw: 0.25 * Math.sin(f * 0.07) * shrug,
    headRoll: 0.22 * shrug + 0.06 * Math.sin(f * 0.11) * head,
    gaze: [0.4 * Math.sin(f * 0.09) * shrug, 0.25 * lost],
    eyeWide: 0.15 + 0.75 * lost,
    frown: 0.75 * lost,
    smile: 0.25 * (1 - lost) - 0.45 * lost,
    mouthOpen: 0.35 * window01(f, KEY.recoil1 - 2, KEY.recoil1 + 4, KEY.recoil2 + 10, KEY.recoil2 + 20) * (0.7 + 0.3 * Math.sin(f * 0.4)),
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 44, near: 0.05, far: 60, position: [0, 1.5, 3.8] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const glow = brainGlow(frame);
  const a = aura(frame);
  const fp = friendPos(frame);
  const r = springAt(frame, KEY.realize, 18);
  const sweat = window01(frame, KEY.recoil2, KEY.recoil2 + 14, KEY.vanish, KEY.vanish + 14);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 5, 13]} />

      <ambientLight intensity={0.04} />
      {/* Projecteur zénithal : ombres marquées ; il baisse quand l'aura isole le héros */}
      <spotLight
        position={[0.1, 4.8, 1.5]}
        angle={0.45}
        penumbra={0.5}
        intensity={20 * (1 - 0.55 * a)}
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
      {/* Rim light cyan du héros (derrière lui) */}
      <pointLight position={[HERO_X - 0.55, 1.8, -0.35]} color={CYAN} intensity={3.6} distance={1.6} decay={2} />
      <pointLight position={[HERO_X - 0.5, 1.25, 0.35]} color={CYAN} intensity={2.6} distance={1.4} decay={2} />
      {/* Contre-jour rouge discret sur l'ami */}
      <pointLight position={[fp[0] + 0.55, 1.7, -0.35]} color={BRAND_RED} intensity={2.2 * (1 - 0.5 * a)} distance={1.5} decay={2} />
      {/* La lumière du cerveau : elle éclaire le visage de l'ami */}
      <pointLight position={[HERO_X + 0.05, 1.95, 0.05]} color={CYAN_C.clone().lerp(WHITE, 0.5 * a)} intensity={0.75 * glow} distance={2.4} decay={2} />
      {/* Le savoir : lumière blanche aveuglante dans l'aura */}
      <pointLight position={[HERO_X + 0.35, 1.7, 0.6]} color="#ffffff" intensity={7 * a} distance={2.2} decay={2} />
      {/* Fin : une douce lumière de face pour lire les visages */}
      <spotLight position={[0, 2.6, 3.2]} angle={0.5} penumbra={0.9} intensity={6 * r} distance={7} decay={1.6} color="#ffe9d6" target-position={[0, 1.4, 0]} />

      {/* Fond : mur sombre et quelques lumières lointaines (bokeh) */}
      <mesh position={[0, 2, -3.4]}>
        <planeGeometry args={[14, 5]} />
        <meshStandardMaterial color="#121216" roughness={0.9} />
      </mesh>
      {[
        [-2.2, 2.4, -3.2, '#ffb066'],
        [1.9, 2.1, -3.2, CYAN],
        [3.1, 2.9, -3.2, '#ffb066'],
      ].map(([x, y, z, c]) => (
        <mesh key={`${x}`} position={[x as number, y as number, z as number]}>
          <sphereGeometry args={[0.06, 16, 12]} />
          <meshStandardMaterial color="#000" emissive={c as string} emissiveIntensity={2.6 * (1 - 0.6 * a)} toneMapped={false} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#151518" roughness={0.55} metalness={0.15} />
      </mesh>

      <Shadowed>
        <ClayPerson position={[HERO_X, 0, 0]} rotY={heroRot(frame)} pose={heroPose(frame)} skin="#edc7a2" shirt="#e8322f" pants="#1f2335" headExtra={<HeroBrain frame={frame} />} />
        <ClayPerson position={fp} rotY={friendRot(frame)} pose={friendPose(frame)} skin="#a8764f" shirt="#4a4f5c" pants="#2b2a33" headExtra={<FriendBrain frame={frame} />} />
      </Shadowed>
      <Sweat frame={frame} amount={sweat} at={[fp[0], 1.78, fp[2]]} rotY={friendRot(frame)} />
      <Aura frame={frame} />
      <Symbols frame={frame} />
      <Interface frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
