import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayV2, LookV2, PoseV2, v } from './components/ClayV2';
import { CameraRig, Shadowed, WaitForEffects } from './common';
import {
  A_POS,
  B_POS,
  GOLD,
  KEY,
  P,
  Vec3,
  auraGold,
  bScale,
  HEIGHT,
  cameraVideo,
  haloIn,
  haloLift,
  hash,
  lerp,
  popAt,
  project,
  springAt,
  studioGold,
  warp,
  window01,
} from './timeline';

RectAreaLightUniformsLib.init();

/*
 * Studio « premium » (palette Indigo Pop) : fond arrondi indigo avec un halo peint derrière les personnages,
 * softbox chaude, panneau de face, contre-jours menthe, ombres de contact, formes brillantes qui flottent.
 * Au mot « doré », tout le studio passe à l'or ; pendant « l'effet de halo », l'or déteint sur A seul.
 */

const col = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(Math.max(t, 0), 1));
const hex = (a: string, b: string, t: number) => `#${col(a, b, t).getHexString()}`;

/* -------------------------------------------------------------------------- */
/*  Post-traitement                                                             */
/* -------------------------------------------------------------------------- */

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus, range } = cameraVideo(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.5} distanceFalloff={0.8} intensity={1.6} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range ?? 1.5} bokehScale={2.4} resolutionScale={0.5} />
      <Bloom intensity={0.45} luminanceThreshold={0.82} luminanceSmoothing={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
      <Vignette offset={0.3} darkness={0.45} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le studio                                                                    */
/* -------------------------------------------------------------------------- */

/** Cyclo : sol qui remonte en mur par un quart de cercle (pas d'horizon). */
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

/** Halo de fond peint sur le cyclo (dégradé radial en coordonnées monde). */
const GLOW_VERT = /* glsl */ `
varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor; uniform vec3 uCenter; uniform float uRadius; uniform float uOpacity;
varying vec3 vW;
void main() {
  float d = distance(vW * vec3(1.0, 0.8, 1.0), uCenter * vec3(1.0, 0.8, 1.0));
  float a = uOpacity * pow(1.0 - smoothstep(0.0, uRadius, d), 1.6);
  gl_FragColor = vec4(uColor, a);
}`;
const useGlowMat = () =>
  useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GLOW_VERT,
        fragmentShader: GLOW_FRAG,
        uniforms: { uColor: { value: new THREE.Color(P.halo) }, uCenter: { value: new THREE.Vector3(0, 2.3, -5.2) }, uRadius: { value: 5.4 }, uOpacity: { value: 0.6 } },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide,
      }),
    [],
  );

const useDot = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

const Glossy: React.FC<{ color: string }> = ({ color }) => <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.2} roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} metalness={0.05} />;

/** Formes « motion design » qui flottent derrière les personnages. */
const FLOAT_AT: Vec3[] = [
  [-1.7, 1.95, -1.6],
  [1.45, 2.15, -1.2],
  [1.35, 0.75, -0.6],
  [-1.3, 0.85, -0.4],
  [-1.75, 1.45, -2.0],
  [1.9, 1.5, -2.2],
];
const Floaters: React.FC<{ f: number; vf: number; gold: number }> = ({ f, vf, gold }) => {
  const bob = (k: number) => 0.07 * Math.sin(f * 0.045 + k * 1.7);
  // Une forme qui passerait dans la zone des sous-titres (haut de l'image) se fait toute petite.
  const pop = (k: number) => {
    const p = project(FLOAT_AT[k], vf);
    const clear = lerp(p.y / HEIGHT, [0.22, 0.3], [0, 1], null);
    return popAt(f, 2 + k * 4, 18) * clear;
  };
  const c = (base: string) => hex(base, GOLD, gold * 0.85);
  return (
    <>
      <mesh position={[-1.7, 1.95 + bob(0), -1.6]} rotation={[0.9, f * 0.01, 0.4]} scale={pop(0)}>
        <torusGeometry args={[0.22, 0.075, 32, 64]} />
        <Glossy color={c(P.accent2)} />
      </mesh>
      <mesh position={[1.45, 2.15 + bob(1), -1.2]} rotation={[0.3, 0.4, 0.9 + f * 0.006]} scale={pop(1)}>
        <capsuleGeometry args={[0.09, 0.26, 16, 32]} />
        <Glossy color={c(P.accent)} />
      </mesh>
      <mesh position={[1.35, 0.75 + bob(2), -0.6]} scale={pop(2)}>
        <sphereGeometry args={[0.12, 32, 24]} />
        <Glossy color={c(P.accent3)} />
      </mesh>
      <mesh position={[-1.3, 0.85 + bob(3), -0.4]} scale={pop(3)}>
        <sphereGeometry args={[0.07, 32, 24]} />
        <Glossy color={c(P.accent)} />
      </mesh>
      <mesh position={[-1.75, 1.45 + bob(4), -2.0]} rotation={[0.2, 0.5 + f * 0.008, 0.2]} scale={pop(4)}>
        <boxGeometry args={[0.22, 0.22, 0.22]} />
        <Glossy color={c(P.accent3)} />
      </mesh>
      <mesh position={[1.9, 1.5 + bob(5), -2.2]} rotation={[0.6, f * 0.012, 0]} scale={pop(5)}>
        <torusGeometry args={[0.15, 0.055, 24, 48]} />
        <Glossy color={c(P.accent)} />
      </mesh>
    </>
  );
};

/** Paillettes dorées qui montent autour de A (moments dorés) et qui s'échappent quand l'auréole s'envole. */
const GoldDust: React.FC<{ f: number; amount: number; tex: THREE.Texture }> = ({ f, amount, tex }) => {
  const N = 140;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return g;
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < N; i++) {
    const a = hash(i * 7 + 1) * Math.PI * 2;
    const r = 0.25 + hash(i * 7 + 2) * 0.55;
    const speed = 0.006 + hash(i * 7 + 3) * 0.01;
    const y = (hash(i * 7 + 4) * 2.3 + f * speed) % 2.3;
    pos.setXYZ(i, A_POS[0] + Math.cos(a + f * 0.01) * r, 0.15 + y, A_POS[2] + Math.sin(a + f * 0.01) * r * 0.7);
  }
  pos.needsUpdate = true;
  if (amount <= 0.01) return null;
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={0.035} sizeAttenuation color={new THREE.Color(2.2, 1.7, 0.6)} transparent opacity={0.85 * amount} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* -------------------------------------------------------------------------- */
/*  L'auréole                                                                   */
/* -------------------------------------------------------------------------- */

const Halo: React.FC<{ f: number; head: Vec3; tex: THREE.Texture }> = ({ f, head, tex }) => {
  const inn = haloIn(f);
  const lift = haloLift(f);
  if (inn < 0.01 || lift > 0.995) return null;
  const y = head[1] + 0.31 + (1 - inn) * 0.9 + lift * 1.3;
  const s = (0.6 + 0.4 * inn) * (1 - 0.5 * lift);
  const fade = 1 - lift;
  // Petit rebond quand elle se pose, puis une lente rotation.
  const settle = window01(f, KEY.halo + 10, KEY.halo + 14, KEY.halo + 16, KEY.halo + 24);
  return (
    <group position={[head[0], y - 0.03 * settle, head[2] - 0.02]} rotation={[Math.PI / 2 - 0.28, 0, 0.05 * Math.sin(f * 0.05)]} scale={s}>
      <mesh rotation={[0, 0, f * 0.02]}>
        <torusGeometry args={[0.17, 0.024, 24, 96]} />
        <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.35 * fade} roughness={0.25} metalness={0.4} toneMapped={false} transparent opacity={fade} />
      </mesh>
      <sprite scale={[0.9, 0.9, 1]}>
        <spriteMaterial map={tex} color="#ffd84d" transparent opacity={0.45 * fade} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <pointLight color="#ffd27a" intensity={0.55 * fade} distance={1.3} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Les personnages                                                             */
/* -------------------------------------------------------------------------- */

const blinkAt = (f: number, seed: number) => {
  const t = (Math.floor(f) + seed) % 72;
  return t < 4 ? Math.sin((t / 4) * Math.PI) : 0;
};

/** A : sûr de lui, grand sourire ; mains sur les hanches ; regarde son auréole ; puis lâche son assurance. */
const poseA = (f: number): PoseV2 => {
  const hips = springAt(f, KEY.pose - 4, 14) * (1 - springAt(f, KEY.answerA - 4, 10));
  const present = springAt(f, KEY.answerA - 2, 10) * (1 - springAt(f, KEY.aura - 6, 12));
  const hips2 = springAt(f, KEY.aura - 6, 12) * (1 - springAt(f, KEY.lift + 4, 12));
  const shrug = springAt(f, KEY.equal, 12) * (1 - springAt(f, KEY.cta + 6, 12));
  const wave = window01(f, KEY.cta + 4, KEY.cta + 10, KEY.cta + 52, KEY.cta + 62);
  const lookUp = window01(f, KEY.halo + 4, KEY.halo + 10, KEY.halo + 28, KEY.halo + 40) + window01(f, KEY.lift, KEY.lift + 6, KEY.lift + 34, KEY.lift + 44);
  const surprised = window01(f, KEY.lift, KEY.lift + 6, KEY.lift + 30, KEY.lift + 42);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  let rHand = v(0.21, 0.93, 0.15); // main droite dans la poche du sweat
  const hipL = v(-0.23, 0.93, -0.04);
  const hipR = v(0.23, 0.93, -0.04);
  const h = Math.max(hips, hips2);
  lHand = lHand.lerp(hipL, h);
  rHand = rHand.lerp(hipR, h);
  rHand = rHand.lerp(v(0.26, 1.42, 0.22), present); // il présente sa réponse
  lHand = lHand.lerp(v(-0.32, 1.05, 0.22), shrug);
  rHand = rHand.lerp(v(0.32, 1.05, 0.22), shrug);
  lHand = lHand.lerp(v(-0.28 - 0.06 * Math.sin(f * 0.5), 1.58, 0.12), wave);
  const smile = lerp(f, [0, KEY.smile - 4, KEY.smile + 6], [0.55, 0.55, 1]) * (1 - 0.6 * surprised) * (1 - 0.35 * shrug);
  return {
    lHand,
    rHand,
    lean: 0.02 - 0.04 * h,
    headPitch: 0.02 - 0.06 * h - 0.3 * Math.min(lookUp, 1),
    headYaw: 0.12 * (1 - h) - 0.05 * Math.sin(f * 0.04),
    headRoll: 0.06 * (1 - h) + 0.1 * shrug,
    gaze: [0.15, 0.1 + 0.85 * Math.min(lookUp, 1)],
    blink: blinkAt(f, 9) * (1 - Math.min(lookUp, 1)),
    brows: 0.25 + 0.4 * window01(f, KEY.dots - 2, KEY.dots + 4, KEY.dots + 20, KEY.dots + 30) + 0.8 * surprised + 0.4 * shrug,
    smile: Math.max(smile, 0.35),
    mouthOpen: 0.45 * surprised,
    breathe,
  };
};

/** B : même allure, sans le sourire ; il répond pareil, puis on doute de lui (il se gratte la tête). */
const poseB = (f: number): PoseV2 => {
  const answer = springAt(f, KEY.answerB - 2, 10) * (1 - springAt(f, KEY.doubt - 2, 10));
  const scratch = springAt(f, KEY.doubt, 10) * (1 - springAt(f, KEY.aura, 12));
  const shrug = springAt(f, KEY.equal + 3, 12) * (1 - springAt(f, KEY.cta + 6, 12));
  const wave = window01(f, KEY.cta + 10, KEY.cta + 16, KEY.cta + 56, KEY.cta + 66);
  const lookA = window01(f, KEY.aura, KEY.aura + 10, KEY.lift + 20, KEY.lift + 32);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1 + 1.3);
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  let rHand = v(0.25, 0.88, 0.1);
  rHand = rHand.lerp(v(0.26, 1.42, 0.22), answer);
  lHand = lHand.lerp(v(-0.32, 1.05, 0.22), shrug);
  rHand = rHand.lerp(v(0.32, 1.05, 0.22), shrug);
  rHand = rHand.lerp(v(0.28 + 0.06 * Math.sin(f * 0.5), 1.58, 0.12), wave);
  const doubt = springAt(f, KEY.doubt, 10) * (1 - springAt(f, KEY.equal, 14));
  void scratch;
  return {
    lHand,
    rHand,
    lean: 0.05 - 0.03 * shrug,
    headPitch: 0.08 - 0.04 * shrug,
    headYaw: -0.1 - 0.45 * lookA,
    headRoll: -0.03 + 0.08 * shrug,
    gaze: [-0.15 - 0.6 * lookA, 0.05],
    blink: blinkAt(f, 31),
    brows: 0.05 + 0.4 * shrug,
    smile: -0.06 * doubt + 0.65 * springAt(f, KEY.equal, 14),
    mouthOpen: 0,
    breathe,
  };
};

const headOf = (pos: [number, number, number], lean: number): Vec3 => [pos[0], 0.84 + 0.8 * Math.cos(lean), pos[2] + 0.8 * Math.sin(lean)];

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

export const Scene: React.FC = () => {
  const vf = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = warp(vf);
  const cyclo = useCyclo();
  const glowMat = useGlowMat();
  const dot = useDot();
  const gold = studioGold(f);
  const aura = auraGold(f);
  glowMat.uniforms.uColor.value.copy(col(P.halo, '#ffc93a', gold));
  glowMat.uniforms.uOpacity.value = 0.6 + 0.25 * gold;
  const pa = poseA(f);
  const pb = poseB(f);
  const headA = headOf(A_POS, pa.lean ?? 0);
  // L'or « déteint » sur A : sweat, puis pantalon, puis baskets.
  const lookA: LookV2 = {
    skin: P.skin,
    hair: P.hair,
    hoodie: hex('#f4efe6', '#ffd23f', auraGold(f, 0)),
    pants: hex('#2c2a63', '#c8961e', auraGold(f, 14)),
    shoe: hex('#fbfaf7', '#ffe07a', auraGold(f, 28)),
    accent: P.accent,
  };
  const lookB: LookV2 = { skin: '#eebd98', hair: '#7a3b22', hoodie: '#5fd9b9', pants: '#2c2a63', shoe: '#fbfaf7', accent: '#ff7ab6' };
  const sB = bScale(f);
  const keyColor = hex(P.key, '#ffd98a', Math.max(gold, aura * 0.5));
  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 200, position: [-0.15, 1.56, 2.65] }} gl={{ antialias: true }} dpr={1} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[hex(P.bg, '#c98a12', gold * 0.6)]} />
      <fog attach="fog" args={[hex(P.bgTop, '#8a5a0e', gold * 0.6), 9, 26]} />
      <mesh geometry={cyclo} material={glowMat} renderOrder={1} />
      <mesh geometry={cyclo} receiveShadow>
        <meshStandardMaterial color={hex(P.bg, '#e0a21c', gold * 0.55)} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Éclairage de photo produit */}
      <hemisphereLight args={[hex(P.bgTop, '#ffd58a', gold), hex(P.bg, '#b07a10', gold), 0.55]} />
      <spotLight
        position={[-2.6, 4.6, 3.2]}
        angle={0.6}
        penumbra={1}
        intensity={62 * (1 - 0.25 * gold)}
        distance={14}
        decay={1.6}
        color={keyColor}
        target-position={[0, 1, 0]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={8}
      />
      <rectAreaLight position={[1.8, 1.9, 2.8]} width={2.6} height={2.4} intensity={2.3} color={P.fill} onUpdate={(l) => l.lookAt(0, 1.2, 0)} />
      <spotLight position={[2.2, 2.6, -2.4]} angle={0.6} penumbra={1} intensity={30} distance={8} decay={1.6} color={hex(P.rim, GOLD, gold)} target-position={[0, 1.3, 0]} />
      <spotLight position={[-2.4, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={16} distance={8} decay={1.6} color={hex(P.rim, GOLD, Math.max(gold, aura))} target-position={[-0.5, 1.2, 0]} />
      <spotLight position={[0, 0.6, -1.4]} angle={0.75} penumbra={1} intensity={40} distance={10} decay={1.4} color={hex(P.fill, '#ffcc4a', gold)} target-position={[0, 2.4, -5.2]} />
      {/* Contre-jour doré derrière A quand l'or déteint sur lui */}
      <pointLight position={[A_POS[0] - 0.2, 1.9, -0.7]} color="#ffcf4a" intensity={2.4 * aura} distance={2.4} decay={2} />

      <Shadowed>
        <ClayV2 position={A_POS} rotY={0.16} pose={pa} look={lookA} />
        {sB > 0.001 ? (
          <group position={B_POS} scale={[sB, sB, sB]}>
            <ClayV2 position={[0, 0, 0]} rotY={-0.16} pose={pb} look={lookB} />
          </group>
        ) : null}
        <Floaters f={f} vf={vf} gold={gold} />
      </Shadowed>
      <Halo f={f} head={headA} tex={dot} />
      <GoldDust f={f} amount={Math.max(gold, aura, window01(f, KEY.lift, KEY.lift + 4, KEY.lift + 30, KEY.lift + 46))} tex={dot} />
      <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.5} far={2.2} resolution={1024} color="#000000" />
      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
