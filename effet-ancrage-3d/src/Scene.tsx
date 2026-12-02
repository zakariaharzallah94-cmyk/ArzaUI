import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { ContactShadows, RoundedBox } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayV2, LookV2, PoseV2, v } from './components/ClayV2';
import { CameraRig, Shadowed, WaitForEffects } from './common';
import { KenneyProp } from './kit-3d';
import { Anchor, Chain, Rack } from './props';
import {
  A_CTA,
  ANCHOR_AT,
  ANCHOR_SCALE,
  ANCHOR_TOP,
  HEIGHT,
  HERO_AT,
  KEY,
  P,
  PLATE_AT,
  RACK_AT,
  RING_AT,
  Vec3,
  WHEEL_AT,
  WHEEL_CENTER,
  WHEEL_R,
  anchorDrop,
  cameraVideo,
  chainReach,
  heroRot,
  impact,
  lerp,
  plateFlip,
  popAt,
  project,
  rackShake,
  setAt,
  tagHooked,
  tagPos,
  teeSwing,
  warp,
  wheelAngle,
  window01,
} from './timeline';

RectAreaLightUniformsLib.init();

/*
 * « L'effet d'ancrage » — studio premium (Indigo Pop).
 * Le studio : le héros (sweat menthe), un portant avec UN t-shirt rose, une ancre dorée géante plantée derrière
 * (plaque « 1 299 » qui se retourne en « 199 € » barré), sa chaîne qui saisit l'étiquette, la roue de loterie.
 */

const col = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(Math.max(t, 0), 1));
const hex = (a: string, b: string, t: number) => `#${col(a, b, t).getHexString()}`;
type V3 = [number, number, number];

/* -------------------------------------------------------------------------- */
/*  Post-traitement                                                             */
/* -------------------------------------------------------------------------- */

const Effects: React.FC<{ eve: number }> = ({ eve }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus, range } = cameraVideo(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.5} distanceFalloff={0.8} intensity={1.5} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range ?? 1.5} bokehScale={2.4} resolutionScale={0.5} />
      <Bloom intensity={0.55 + 0.25 * eve} luminanceThreshold={0.78 - 0.1 * eve} luminanceSmoothing={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
      <Vignette offset={0.32} darkness={0.4} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le studio                                                                    */
/* -------------------------------------------------------------------------- */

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
        uniforms: { uColor: { value: new THREE.Color(P.halo) }, uCenter: { value: new THREE.Vector3(0, 2.3, -5.2) }, uRadius: { value: 5.6 }, uOpacity: { value: 0.75 } },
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

const Glossy: React.FC<{ color: string; glow?: number }> = ({ color, glow = 0.2 }) => (
  <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} metalness={0.05} />
);
/** Pâte satinée pour les décors (même famille que les personnages). */
const Clay: React.FC<{ color: string; rough?: number; emissive?: string; glow?: number }> = ({ color, rough = 0.6, emissive, glow = 0 }) => (
  <meshPhysicalMaterial color={color} roughness={rough} metalness={0} sheen={0.6} sheenRoughness={0.4} sheenColor="#ffffff" clearcoat={0.1} clearcoatRoughness={0.5} emissive={emissive ?? '#000000'} emissiveIntensity={glow} />
);

/** Formes « motion design » qui flottent derrière les personnages. */
const FLOAT_AT: Vec3[] = [
  [-1.7, 1.95, -1.6],
  [1.45, 2.15, -1.2],
  [1.35, 0.75, -0.6],
  [-1.3, 0.85, -0.4],
  [-1.75, 1.45, -2.0],
  [1.9, 1.5, -2.2],
];
const Floaters: React.FC<{ f: number; vf: number; dim: number }> = ({ f, vf, dim }) => {
  const bob = (k: number) => 0.07 * Math.sin(f * 0.045 + k * 1.7);
  const pop = (k: number) => {
    const p = project(FLOAT_AT[k], vf);
    const clear = lerp(p.y / HEIGHT, [0.22, 0.3], [0, 1], null);
    return popAt(f, 2 + k * 4, 18) * clear * (1 - 0.6 * dim);
  };
  return (
    <>
      <mesh position={[-1.7, 1.95 + bob(0), -1.6]} rotation={[0.9, f * 0.01, 0.4]} scale={pop(0)}>
        <capsuleGeometry args={[0.1, 0.24, 16, 32]} />
        <Glossy color={P.accent} />
      </mesh>
      <mesh position={[1.45, 2.15 + bob(1), -1.2]} rotation={[0.3, 0.4, 0.9 + f * 0.006]} scale={pop(1)}>
        <capsuleGeometry args={[0.09, 0.26, 16, 32]} />
        <Glossy color={P.accent2} />
      </mesh>
      <mesh position={[1.35, 0.75 + bob(2), -0.6]} scale={pop(2)}>
        <sphereGeometry args={[0.12, 32, 24]} />
        <Glossy color={P.accent3} />
      </mesh>
      <mesh position={[-1.3, 0.85 + bob(3), -0.4]} scale={pop(3)}>
        <sphereGeometry args={[0.07, 32, 24]} />
        <Glossy color={P.accent} />
      </mesh>
      <mesh position={[-1.75, 1.45 + bob(4), -2.0]} rotation={[0.2, 0.5 + f * 0.008, 0.2]} scale={pop(4)}>
        <boxGeometry args={[0.22, 0.22, 0.22]} />
        <Glossy color={P.accent3} />
      </mesh>
      <mesh position={[1.9, 1.5 + bob(5), -2.2]} rotation={[0.6, f * 0.012, 0.3]} scale={pop(5)}>
        <boxGeometry args={[0.2, 0.2, 0.2]} />
        <Glossy color={P.accent} />
      </mesh>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Textures dessinées : la plaque de l'ancre, la roue de loterie                */
/* -------------------------------------------------------------------------- */

const usePlateTex = (back: boolean) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 400;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 400);
    g.addColorStop(0, '#fff3c4');
    g.addColorStop(1, '#f2c45a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 400);
    ctx.strokeStyle = '#a8741c';
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, 996, 372);
    ctx.fillStyle = '#2a1f8a';
    ctx.font = '900 250px Outfit, Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(back ? '199 €' : '1 299', 512, 214);
    if (back) {
      ctx.strokeStyle = '#ff3b4e';
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(150, 250);
      ctx.lineTo(880, 168);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [back]);

const WHEEL_COLS = ['#5ff2c8', '#ffd166', '#ff7ab6', '#8f7dff'];
const useWheelTex = () =>
  useMemo(() => {
    const N = 1024;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d')!;
    const R = N / 2;
    for (let k = 0; k < 20; k++) {
      // case k centrée sur l'angle k·18° (0° = en haut, sens horaire)
      const a0 = ((k - 0.5) * 18 - 90) * (Math.PI / 180);
      const a1 = ((k + 0.5) * 18 - 90) * (Math.PI / 180);
      ctx.beginPath();
      ctx.moveTo(R, R);
      ctx.arc(R, R, R - 8, a0, a1);
      ctx.closePath();
      ctx.fillStyle = WHEEL_COLS[k % 4];
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.save();
      ctx.translate(R, R);
      ctx.rotate((k * 18) * (Math.PI / 180));
      ctx.fillStyle = '#1a1f3d';
      ctx.font = '900 64px Outfit, Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(k * 5), 0, -R * 0.78);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(R, R, R * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

/* -------------------------------------------------------------------------- */
/*  Décor                                                                       */
/* -------------------------------------------------------------------------- */

/** L'ancre géante plantée, avec la plaque qui se retourne et une courte chaîne pendante avant de jaillir. */
const GiantAnchor: React.FC<{ f: number; front: THREE.Texture; back: THREE.Texture }> = ({ f, front, back }) => {
  const drop = anchorDrop(f);
  const flip = plateFlip(f);
  const glow = 0.1 + 0.35 * window01(f, KEY.effet - 4, KEY.effet + 6, KEY.eloignes - 6, KEY.eloignes + 4) + 0.3 * window01(f, KEY.n1299 - 2, KEY.n1299 + 4, KEY.n1299 + 16, KEY.n1299 + 26);
  return (
    <group position={[ANCHOR_AT[0], ANCHOR_TOP + drop, ANCHOR_AT[2]]} rotation={[0, -0.18, 0.04]}>
      <group scale={ANCHOR_SCALE}>
        <Anchor glow={glow} />
      </group>
      {/* plaque sur le jas : face « 1 299 », dos « 199 € » barré */}
      <group position={[0, -0.14 * ANCHOR_SCALE, 0.07]} rotation={[flip, 0, 0]}>
        <mesh position={[0, 0, 0.006]}>
          <planeGeometry args={[0.62, 0.24]} />
          <meshPhysicalMaterial map={front} roughness={0.35} metalness={0.2} clearcoat={1} emissive="#ffffff" emissiveMap={front} emissiveIntensity={0.18} />
        </mesh>
        <mesh position={[0, 0, -0.006]} rotation={[Math.PI, 0, 0]}>
          <planeGeometry args={[0.62, 0.24]} />
          <meshPhysicalMaterial map={back} roughness={0.35} metalness={0.2} clearcoat={1} emissive="#ffffff" emissiveMap={back} emissiveIntensity={0.18} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.64, 0.26, 0.008]} />
          <meshPhysicalMaterial color="#c9952f" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
};

/** Poussière de l'impact : anneau qui s'étale au pied de l'ancre. */
const Dust: React.FC<{ f: number; dot: THREE.Texture }> = ({ f, dot }) => {
  const k = impact(f);
  if (k < 0.02) return null;
  const s = 0.4 + 2.2 * (1 - k);
  return (
    <>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <sprite key={i} position={[ANCHOR_AT[0] + Math.cos(a) * s * 0.55, 0.12 + 0.1 * (1 - k), ANCHOR_AT[2] + Math.sin(a) * s * 0.4]} scale={[0.5 * s, 0.32 * s, 1]}>
            <spriteMaterial map={dot} color="#d9d2ff" opacity={0.5 * k} transparent depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** L'étiquette de prix (carte crème, œillet doré) : le prix est écrit en 2D par-dessus. */
const PriceTag: React.FC<{ at: Vec3; tilt: number; glow: number }> = ({ at, tilt, glow }) => (
  <group position={at} rotation={[0, -0.2, tilt]}>
    <RoundedBox args={[0.2, 0.27, 0.008]} radius={0.018} smoothness={3} castShadow>
      <meshPhysicalMaterial color="#fff6e0" emissive="#ffd166" emissiveIntensity={glow} roughness={0.6} />
    </RoundedBox>
    <mesh position={[0, 0.105, 0.006]}>
      <torusGeometry args={[0.014, 0.0045, 10, 24]} />
      <meshPhysicalMaterial color="#f2b544" metalness={0.85} roughness={0.25} />
    </mesh>
  </group>
);

/** La roue de loterie sur pied, avec sa flèche dorée en haut. */
const Wheel: React.FC<{ f: number; tex: THREE.Texture }> = ({ f, tex }) => {
  const a = wheelAngle(f);
  const tick = Math.abs(Math.sin(a * 10)) < 0.2 ? 0.06 : 0;
  return (
    <group position={WHEEL_AT} rotation={[0, 0.35, 0]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, 1.1, 16]} />
        <meshPhysicalMaterial color="#e9e4ff" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.22, 0.24, 0.04, 32]} />
        <meshPhysicalMaterial color="#e9e4ff" metalness={0.6} roughness={0.3} />
      </mesh>
      <group position={[0, WHEEL_CENTER[1], 0.04]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[WHEEL_R + 0.025, WHEEL_R + 0.025, 0.05, 64]} />
          <meshPhysicalMaterial color="#f2b544" metalness={0.8} roughness={0.25} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0, 0.027]} rotation={[0, 0, -a]}>
          <circleGeometry args={[WHEEL_R, 64]} />
          <meshPhysicalMaterial map={tex} roughness={0.4} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <sphereGeometry args={[0.04, 24, 16]} />
          <meshPhysicalMaterial color="#f2b544" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* la flèche (en haut, pointe vers le bas) */}
        <mesh position={[0, WHEEL_R + 0.06, 0.05]} rotation={[0, 0, Math.PI + tick]}>
          <coneGeometry args={[0.045, 0.11, 3]} />
          <meshPhysicalMaterial color="#ff3b4e" roughness={0.3} clearcoat={1} />
        </mesh>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Poses                                                                       */
/* -------------------------------------------------------------------------- */

const blinkAt = (f: number, seed: number) => {
  const t = (Math.floor(f) + seed) % 72;
  return t < 4 ? Math.sin((t / 4) * Math.PI) : 0;
};
const toLocal = (p: Vec3, at: Vec3, rot: number) => {
  const dx = p[0] - at[0];
  const dz = p[2] - at[2];
  const c = Math.cos(-rot);
  const s = Math.sin(-rot);
  return v(dx * c + dz * s, p[1] - at[1], -dx * s + dz * c);
};
/** Main tendue vers un point (le bras se tend dans sa direction). */
const reach = (target: Vec3, at: Vec3, rot: number, side: 1 | -1, amount = 0.92) => {
  const shoulder = v(side * 0.2, 1.42, 0);
  const t = toLocal(target, at, rot);
  const dir = t.clone().sub(shoulder).normalize();
  return shoulder.clone().add(dir.multiplyScalar(0.49 * amount));
};

/** Le héros : sursaute (l'ancre), réfléchit (main au menton), hausse les épaules, tend le bras vers l'étiquette qui
 * s'envole, tire de tout son poids, dépité ; lance la roue ; ravi (79 €). */
const poseHero = (f: number): PoseV2 => {
  const rot = heroRot(f);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  const startle = window01(f, KEY.plant, KEY.plant + 3, KEY.tshirt - 10, KEY.tshirt);
  const think = window01(f, KEY.combien - 8, KEY.combien + 2, KEY.chiffre3 - 6, KEY.chiffre3);
  const shrug = window01(f, KEY.aucun - 4, KEY.aucun + 4, KEY.cerveau - 4, KEY.cerveau + 2);
  const grab = window01(f, KEY.accroche - 2, KEY.accroche + 6, KEY.effet - 6, KEY.effet);
  const lookUp = window01(f, KEY.accroche, KEY.accroche + 8, KEY.eloignes - 8, KEY.eloignes - 2);
  const tug = window01(f, KEY.eloignes - 6, KEY.eloignes, KEY.trop + 6, KEY.trop + 12);
  const sad = window01(f, KEY.trop + 2, KEY.trop + 8, KEY.tversky - 6, KEY.tversky);
  const flick = window01(f, KEY.tversky - 2, KEY.tversky + 4, KEY.tversky + 12, KEY.tversky + 18);
  const watch = window01(f, KEY.tversky + 4, KEY.tversky + 12, KEY.prix - 8, KEY.prix);
  const happy = window01(f, KEY.n79 - 4, KEY.n79 + 6, 99999, 100000);
  const tag = tagPos(f);
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  let rHand = v(0.27, 0.86, 0.06);
  rHand = rHand.lerp(v(0.06, 1.5, 0.2), think);
  lHand = lHand.lerp(v(-0.44, 1.05, 0.16), shrug);
  rHand = rHand.lerp(v(0.44, 1.05, 0.16), shrug);
  rHand = rHand.lerp(reach(tag, HERO_AT, rot, 1, 0.98), grab);
  lHand = lHand.lerp(reach(tag, HERO_AT, rot, 1, 0.8).add(v(-0.05, -0.08, 0)), tug);
  rHand = rHand.lerp(reach(tag, HERO_AT, rot, 1, 0.92), tug);
  rHand = rHand.lerp(reach(WHEEL_CENTER, HERO_AT, rot, 1, 0.95), flick);
  lHand = lHand.lerp(v(-0.07, 1.16, 0.26), happy);
  rHand = rHand.lerp(v(0.07, 1.16, 0.26), happy);
  // regard : vers l'ancre (à sa gauche, +x) puis l'étiquette ; vers la roue pendant c5
  const toAnchor = Math.max(startle, lookUp, tug);
  return {
    lHand,
    rHand,
    lean: 0.02 - 0.14 * tug + 0.05 * sad,
    headPitch: -0.28 * startle - 0.22 * lookUp - 0.12 * tug + 0.18 * sad - 0.12 * think + 0.06 * watch,
    headYaw: -0.45 * toAnchor - 0.15 * think,
    headRoll: 0.08 * think + 0.1 * shrug + 0.08 * happy,
    gaze: [-0.35 * toAnchor, 0.45 * (startle + lookUp) + 0.4 * think - 0.2 * watch],
    blink: blinkAt(f, 11) * (1 - startle),
    brows: 0.9 * startle + 0.35 * think + 0.5 * shrug + 0.7 * grab - 0.35 * tug + 0.65 * sad + 0.4 * happy,
    smile: 0.15 * think + 0.25 * shrug - 0.45 * sad - 0.2 * tug + 0.9 * happy,
    mouthOpen: 0.4 * startle + 0.35 * grab + 0.12 * tug,
    breathe,
  };
};

/** Fin : debout, il salue puis montre les boutons. */
const poseCta = (f: number): PoseV2 => {
  const wave = window01(f, KEY.cta + 4, KEY.cta + 10, KEY.cta + 50, KEY.cta + 60);
  const point = window01(f, KEY.cta + 56, KEY.cta + 66, 9000, 9001);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  let rHand = v(0.27, 0.86, 0.06);
  rHand = rHand.lerp(v(0.3 + 0.06 * Math.sin(f * 0.5), 1.58, 0.12), wave);
  rHand = rHand.lerp(v(0.18, 1.2, 0.42), point);
  lHand = lHand.lerp(v(-0.24, 0.93, -0.04), point);
  return { lHand, rHand, lean: 0.02, headPitch: 0.04, headYaw: 0.05 * Math.sin(f * 0.04), headRoll: 0.04, gaze: [0, 0.05], blink: blinkAt(f, 5), brows: 0.3, smile: 0.85, mouthOpen: 0, breathe };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

const LOOK_HERO: LookV2 = { skin: P.skin, hair: P.hair, hoodie: '#5ff2c8', pants: '#26305a', shoe: '#fbfaf7', accent: '#ffd166' };

export const Scene: React.FC = () => {
  const vf = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = warp(vf);
  const set = setAt(vf);
  const cyclo = useCyclo();
  const glowMat = useGlowMat();
  const dot = useDot();
  const front = usePlateTex(false);
  const back = usePlateTex(true);
  const wheelTex = useWheelTex();
  glowMat.uniforms.uColor.value.copy(new THREE.Color(P.halo));
  glowMat.uniforms.uOpacity.value = 0.8;
  const tag = tagPos(f);
  const reachK = chainReach(f);
  const tagTop: Vec3 = [tag[0], tag[1] + 0.12, tag[2]];
  const chainEnd: Vec3 = tagHooked(f) ? tagTop : [RING_AT[0] + (tagTop[0] - RING_AT[0]) * reachK, RING_AT[1] + (tagTop[1] - RING_AT[1]) * reachK - 0.4 * (1 - reachK), RING_AT[2] + (tagTop[2] - RING_AT[2]) * reachK];
  const ringNow: Vec3 = [RING_AT[0], RING_AT[1] + anchorDrop(f), RING_AT[2]];
  const taut = tagHooked(f) ? 0.03 : 0.18;
  const tagGlow = 0.25 * window01(f, KEY.reponds - 2, KEY.reponds + 4, KEY.tete + 8, KEY.tete + 14);
  const cta = set === 'cta';

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 200, position: [0, 1.5, 3] }} gl={{ antialias: true }} dpr={1} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[P.bg]} />
      <fog attach="fog" args={[P.bgTop, 9, 26]} />
      <mesh geometry={cyclo} material={glowMat} renderOrder={1} />
      <mesh geometry={cyclo} receiveShadow>
        <meshStandardMaterial color={P.bg} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Éclairage de photo produit : softbox chaude, grand panneau de face, contre-jours */}
      <hemisphereLight args={['#8a7cff', '#1d1660', 0.8]} />
      <spotLight position={[-2.6, 4.6, 3.2]} angle={0.6} penumbra={1} intensity={70} distance={14} decay={1.6} color={P.key} target-position={[0, 1, 0]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.015} shadow-radius={8} />
      <rectAreaLight position={[1.8, 1.9, 2.8]} width={2.6} height={2.4} intensity={3.0} color={P.fill} onUpdate={(l) => l.lookAt(0, 1.2, 0)} />
      <spotLight position={[2.4, 2.8, -2.2]} angle={0.6} penumbra={1} intensity={30} distance={8} decay={1.6} color={P.rim} target-position={[0.6, 1.3, -0.5]} />
      <spotLight position={[-2.4, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={20} distance={8} decay={1.6} color={P.rim} target-position={[-0.6, 1.2, 0]} />
      <spotLight position={[0, 0.6, -1.4]} angle={0.75} penumbra={1} intensity={45} distance={10} decay={1.4} color={P.fill} target-position={[0, 2.4, -5.2]} />
      {/* reflet qui balaie l'or de l'ancre */}
      <pointLight position={[ANCHOR_AT[0] - 0.9 + 1.8 * lerp(f, [KEY.n1299 - 4, KEY.n1299 + 18], [0, 1]), 2.1, ANCHOR_AT[2] + 1.0]} color="#fff4d6" intensity={2.2} distance={3} decay={2} />
      {/* douce lumière de face (réduite à la fin : le visage restait pâle) */}
      <pointLight position={cta ? [0, 1.85, 1.0] : [HERO_AT[0] + 0.25, 1.85, HERO_AT[2] + 0.75]} color="#ffd2b0" intensity={cta ? 1.3 : 2.0} distance={4} decay={2} />

      <Shadowed>
        {!cta ? (
          <>
            <KenneyProp file="rugRounded.glb" size={1.9} position={[RACK_AT[0], 0, RACK_AT[2] + 0.1]} recolor={{ carpet: '#6b5cff', carpetDarker: '#4b37d6' }} />
            <group position={RACK_AT} rotation={[0, -0.12, rackShake(f)]}>
              <group rotation={[0, 0, 0]}>
                <Rack tee="#ff7ab6" tagSwing={teeSwing(f)} />
              </group>
            </group>
            <Wheel f={f} tex={wheelTex} />
          </>
        ) : null}
        <GiantAnchor f={f} front={front} back={back} />
        {f >= KEY.cerveau - 1 && !cta ? <Chain a={ringNow} b={chainEnd} sag={taut} link={0.075} glow={0.12} /> : null}
        {f < KEY.cerveau - 1 ? <Chain a={[ringNow[0], ringNow[1], ringNow[2] - 0.06]} b={[ringNow[0] + 0.32, ringNow[1] - 0.3, ringNow[2] - 0.16]} sag={0.08} link={0.075} /> : null}
        {!cta ? <PriceTag at={tag} tilt={teeSwing(f) * 0.6 + (tagHooked(f) ? 0.05 * Math.sin(f * 0.3) * Math.exp(-(f - KEY.accroche) / 20) : 0)} glow={tagGlow} /> : null}
        {!cta ? (
          <group position={HERO_AT} rotation={[0, heroRot(f), 0]}>
            <ClayV2 position={[0, 0, 0]} pose={poseHero(f)} look={LOOK_HERO} />
          </group>
        ) : (
          <ClayV2 position={A_CTA} rotY={0} pose={poseCta(f)} look={LOOK_HERO} />
        )}
        <Floaters f={f} vf={vf} dim={0} />
      </Shadowed>
      <Dust f={f} dot={dot} />

      <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.45} far={2.2} resolution={1024} color="#000000" />
      <Effects eve={0.3} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
