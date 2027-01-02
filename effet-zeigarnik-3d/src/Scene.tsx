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
import {
  A_CAFE,
  A_CTA,
  B_CAFE,
  BED_LIE,
  BED_SIT,
  SIT_LEAN,
  HEIGHT,
  KEY,
  P,
  RINGS,
  SENTENCES,
  TABLE,
  Vec3,
  cameraVideo,
  dawnAt,
  hash,
  lerp,
  nightAt,
  popAt,
  project,
  ringState,
  setAt,
  shotAt,
  springAt,
  warp,
  window01,
} from './timeline';

RectAreaLightUniformsLib.init();

/*
 * « L'effet Zeigarnik » — studio premium (Indigo Pop).
 * 1. Le café : un serveur retient les commandes sans rien noter (anneaux ouverts au-dessus de sa tête) ; le client
 *    paie, les anneaux se ferment et éclatent : il a tout oublié.
 * 2. La nuit : couché, ses tâches pas finies tournent en boucle au-dessus de lui (anneaux ouverts qui tournent
 *    comme des chargements qui ne finissent jamais).
 * 3. Il écrit la prochaine étape : les anneaux se posent, l'aube arrive, il s'endort.
 * Fin : debout dans le studio, « Et toi ? ».
 */

const col = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(Math.max(t, 0), 1));
const hex = (a: string, b: string, t: number) => `#${col(a, b, t).getHexString()}`;
/** Mélange jour -> nuit -> aube (n : nuit 0..1, d : aube 0..1, qui l'emporte sur la nuit). */
const tri = (day: string, night: string, dawn: string, n: number, d: number) => hex(hex(day, night, n), dawn, d);

/* -------------------------------------------------------------------------- */
/*  Post-traitement                                                             */
/* -------------------------------------------------------------------------- */

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus, range } = cameraVideo(frame);
  const n = nightAt(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.5} distanceFalloff={0.8} intensity={1.6} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range ?? 1.5} bokehScale={2.4} resolutionScale={0.5} />
      <Bloom intensity={0.45 + 0.35 * n} luminanceThreshold={0.82 - 0.2 * n} luminanceSmoothing={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
      <Vignette offset={0.3} darkness={0.45 + 0.15 * n} />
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

const Glossy: React.FC<{ color: string; glow?: number }> = ({ color, glow = 0.2 }) => (
  <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} metalness={0.05} />
);
/** Pâte satinée pour les décors (même famille que les personnages). */
const Clay: React.FC<{ color: string; rough?: number }> = ({ color, rough = 0.6 }) => (
  <meshPhysicalMaterial color={color} roughness={rough} metalness={0} sheen={0.6} sheenRoughness={0.4} sheenColor="#ffffff" clearcoat={0.1} clearcoatRoughness={0.5} />
);

/** Formes « motion design » qui flottent derrière les personnages (plus discrètes la nuit). */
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
  // Une forme qui passerait dans la zone des sous-titres (haut de l'image) se fait toute petite.
  const pop = (k: number) => {
    const p = project(FLOAT_AT[k], vf);
    const clear = lerp(p.y / HEIGHT, [0.22, 0.3], [0, 1], null);
    return popAt(f, 2 + k * 4, 18) * clear * (1 - 0.6 * dim);
  };
  return (
    <>
      <mesh position={[-1.7, 1.95 + bob(0), -1.6]} rotation={[0.9, f * 0.01, 0.4]} scale={pop(0)}>
        <capsuleGeometry args={[0.1, 0.24, 16, 32]} />
        <Glossy color={P.accent2} />
      </mesh>
      <mesh position={[1.45, 2.15 + bob(1), -1.2]} rotation={[0.3, 0.4, 0.9 + f * 0.006]} scale={pop(1)}>
        <capsuleGeometry args={[0.09, 0.26, 16, 32]} />
        <Glossy color={P.accent} />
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
/*  Les anneaux : une tâche pas finie = une boucle ouverte qui tourne           */
/* -------------------------------------------------------------------------- */

/**
 * Anneau ouvert (comme un chargement qui ne finit jamais) : arc de 0,72 tour qui tourne sur lui-même ;
 * close 0 -> 1 le referme (tour complet) ; burst le fait éclater. Toujours tourné vers la caméra.
 */
const OpenRing: React.FC<{ at: Vec3; color: string; r: number; close: number; burst: number; s: number; spin: number; cam: Vec3; glow: number; tex: THREE.Texture; ghost?: number }> = ({ at, color, r, close, burst, s, spin, cam, glow, tex, ghost }) => {
  const arc = Math.PI * 2 * (0.72 + 0.28 * close);
  const tube = r * 0.16;
  const q = useMemo(() => new THREE.Quaternion(), []);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...cam), new THREE.Vector3(...at), new THREE.Vector3(0, 1, 0));
  q.setFromRotationMatrix(m);
  const scale = s * (1 + 0.35 * burst) * (1 - burst);
  if (scale < 0.005) return null;
  const end: Vec3 = [Math.cos(arc) * r, Math.sin(arc) * r, 0];
  if (ghost !== undefined) {
    return (
      <group position={at} quaternion={q} scale={scale}>
        <mesh rotation={[0, 0, spin]}>
          <torusGeometry args={[r, tube, 12, 64, arc]} />
          <meshBasicMaterial color={color} transparent opacity={ghost} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    );
  }
  return (
    <group position={at} quaternion={q} scale={scale}>
      <group rotation={[0, 0, spin]}>
        <mesh>
          <torusGeometry args={[r, tube, 20, 96, arc]} />
          <Glossy color={color} glow={glow} />
        </mesh>
        {/* Bouts arrondis */}
        <mesh position={[r, 0, 0]}>
          <sphereGeometry args={[tube, 20, 14]} />
          <Glossy color={color} glow={glow} />
        </mesh>
        <mesh position={end}>
          <sphereGeometry args={[tube, 20, 14]} />
          <Glossy color={color} glow={glow} />
        </mesh>
      </group>
      <sprite scale={[r * 4.2, r * 4.2, 1]}>
        <spriteMaterial map={tex} color={color} transparent opacity={(0.18 + 0.5 * close * (1 - burst)) * Math.min(glow * 1.6, 1)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
    </group>
  );
};

/** Éclat de paillettes quand les anneaux éclatent (« pouf »). */
const Burst: React.FC<{ at: Vec3; t: number; color: string; tex: THREE.Texture; seed: number }> = ({ at, t, color, tex, seed }) => {
  if (t <= 0 || t >= 1) return null;
  return (
    <>
      {Array.from({ length: 10 }, (_, i) => {
        const a = hash(seed * 31 + i) * Math.PI * 2;
        const e = hash(seed * 31 + i + 11) * 0.8 - 0.4;
        const d = (0.12 + 0.3 * hash(seed * 31 + i + 7)) * Math.sqrt(t);
        return (
          <sprite key={i} position={[at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d + e * 0.1 * t, at[2] + e * 0.15]} scale={[0.07 * (1 - t), 0.07 * (1 - t), 1]}>
            <spriteMaterial map={tex} color={color} transparent opacity={1 - t} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** Lune et étoiles peintes sur le fond arrondi (la nuit). */
const STARS: Vec3[] = [
  [-0.4, 1.9, -4.95],
  [0.9, 2.15, -5.0],
  [1.6, 1.55, -4.75],
  [-1.9, 1.75, -4.85],
  [0.35, 1.45, -4.7],
  [-0.95, 2.3, -5.05],
];
const NightSky: React.FC<{ fade: number; tex: THREE.Texture; f: number }> = ({ fade, tex, f }) => (
  <>
    <mesh position={[-1.15, 1.6, -4.7]}>
      <circleGeometry args={[0.26, 48]} />
      <meshBasicMaterial color="#eef2ff" transparent opacity={fade} toneMapped={false} />
    </mesh>
    <sprite position={[-1.15, 1.6, -4.68]} scale={[1.6, 1.6, 1]}>
      <spriteMaterial map={tex} color="#c9d6ff" transparent opacity={0.55 * fade} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
    {STARS.map((p, i) => (
      <sprite key={i} position={p} scale={[0.12, 0.12, 1]}>
        <spriteMaterial map={tex} color="#ffffff" transparent opacity={fade * (0.55 + 0.45 * Math.sin(f * 0.15 + i * 1.7))} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
    ))}
  </>
);

/* -------------------------------------------------------------------------- */
/*  Décors : le café, la chambre                                                */
/* -------------------------------------------------------------------------- */

/** Mange-debout de bistrot : plateau rond, pied fin, socle ; une tasse dessus. */
const BistroTable: React.FC = () => (
  <group position={TABLE}>
    <mesh position={[0, 1.02, 0]}>
      <cylinderGeometry args={[0.27, 0.27, 0.035, 48]} />
      <Clay color="#f4efe6" rough={0.35} />
    </mesh>
    <mesh position={[0, 1.0, 0]}>
      <torusGeometry args={[0.27, 0.012, 10, 64]} />
      <meshStandardMaterial color="#c9a04a" metalness={0.8} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.5, 0]}>
      <cylinderGeometry args={[0.03, 0.03, 1.0, 20]} />
      <meshStandardMaterial color="#2a2448" metalness={0.5} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.02, 0]}>
      <cylinderGeometry args={[0.2, 0.22, 0.04, 40]} />
      <meshStandardMaterial color="#2a2448" metalness={0.5} roughness={0.35} />
    </mesh>
    <Cup at={[0.08, 1.04, 0.06]} />
  </group>
);

const Cup: React.FC<{ at: Vec3 }> = ({ at }) => (
  <group position={at}>
    <mesh position={[0, 0.006, 0]}>
      <cylinderGeometry args={[0.06, 0.055, 0.012, 32]} />
      <Clay color="#ffffff" rough={0.3} />
    </mesh>
    <mesh position={[0, 0.042, 0]}>
      <cylinderGeometry args={[0.038, 0.03, 0.06, 32]} />
      <Clay color="#ffffff" rough={0.3} />
    </mesh>
    <mesh position={[0, 0.071, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.034, 24]} />
      <meshStandardMaterial color="#5a3216" roughness={0.4} />
    </mesh>
    <mesh position={[0.042, 0.045, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.014, 0.005, 8, 16]} />
      <Clay color="#ffffff" rough={0.3} />
    </mesh>
  </group>
);

/** Le lit (nuit) : sommier, tête de lit, matelas, oreillers, couette épaisse avec un revers de drap. */
const Bed: React.FC<{ n: number; lying: boolean }> = ({ n, lying }) => (
  <group>
    <RoundedBox args={[1.16, 0.34, 2.2]} radius={0.06} smoothness={4} position={[0, 0.2, -0.02]}>
      <Clay color={hex('#f1e6d8', '#8f86c8', n * 0.3)} rough={0.7} />
    </RoundedBox>
    <RoundedBox args={[1.2, 0.95, 0.12]} radius={0.05} smoothness={4} position={[0, 0.52, -1.15]}>
      <Clay color="#ff9cc6" rough={0.55} />
    </RoundedBox>
    <RoundedBox args={[1.06, 0.2, 2.06]} radius={0.08} smoothness={4} position={[0, 0.46, -0.02]}>
      <Clay color="#fbf8f3" rough={0.8} />
    </RoundedBox>
    {lying ? (
      <>
        <RoundedBox args={[0.7, 0.13, 0.36]} radius={0.06} smoothness={4} position={[0, 0.6, -0.8]}>
          <Clay color="#ffffff" rough={0.85} />
        </RoundedBox>
        <RoundedBox args={[1.12, 0.46, 1.5]} radius={0.18} smoothness={5} position={[0, 0.72, 0.38]}>
          <Clay color="#6a5cff" rough={0.75} />
        </RoundedBox>
        <RoundedBox args={[1.13, 0.1, 0.16]} radius={0.045} smoothness={4} position={[0, 0.93, -0.32]}>
          <Clay color="#fbf8f3" rough={0.8} />
        </RoundedBox>
      </>
    ) : (
      <>
        {/* Deux oreillers debout contre la tête de lit, derrière son dos */}
        <RoundedBox args={[0.78, 0.5, 0.16]} radius={0.07} smoothness={4} position={[0, 0.82, -1.0]} rotation={[-0.22, 0, 0]}>
          <Clay color="#ff9a8a" rough={0.85} />
        </RoundedBox>
        <RoundedBox args={[0.6, 0.4, 0.15]} radius={0.06} smoothness={4} position={[0.05, 0.78, -0.88]} rotation={[-0.3, 0, 0.05]}>
          <Clay color="#6ff0cf" rough={0.85} />
        </RoundedBox>
        {/* Table de chevet + petite lampe allumée */}
        <RoundedBox args={[0.42, 0.5, 0.38]} radius={0.04} smoothness={3} position={[0.86, 0.25, -0.85]}>
          <Clay color="#f1e6d8" rough={0.6} />
        </RoundedBox>
        <mesh position={[0.86, 0.6, -0.88]}>
          <cylinderGeometry args={[0.07, 0.09, 0.2, 24]} />
          <Clay color="#ff9cc6" rough={0.4} />
        </mesh>
        <mesh position={[0.86, 0.82, -0.88]}>
          <cylinderGeometry args={[0.1, 0.16, 0.2, 32, 1, true]} />
          <meshStandardMaterial color="#ffe2b0" emissive="#ffc879" emissiveIntensity={1.1} roughness={0.7} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        {/* Couette sur les jambes */}
        <RoundedBox args={[1.12, 0.36, 1.62]} radius={0.16} smoothness={5} position={[0, 0.7, 0.26]}>
          <Clay color="#6a5cff" rough={0.75} />
        </RoundedBox>
        <RoundedBox args={[1.13, 0.1, 0.16]} radius={0.045} smoothness={4} position={[0, 0.86, -0.5]}>
          <Clay color="#fbf8f3" rough={0.8} />
        </RoundedBox>
      </>
    )}
  </group>
);

/* Accessoires du serveur, posés dans le repère du personnage (mêmes position et rotation que lui). */
const WaiterKit: React.FC<{ tray: V3; trayOn: number }> = ({ tray, trayOn }) => (
  <>
    {/* Nœud papillon */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.034, 1.385, 0.166]} rotation={[0, 0, s * (Math.PI / 2)]}>
        <coneGeometry args={[0.03, 0.06, 20]} />
        <Clay color="#1d1830" rough={0.4} />
      </mesh>
    ))}
    <mesh position={[0, 1.385, 0.172]}>
      <sphereGeometry args={[0.016, 14, 10]} />
      <Clay color="#1d1830" rough={0.4} />
    </mesh>
    {/* Long tablier blanc + ceinture */}
    <mesh position={[0, 0.6, 0.012]}>
      <cylinderGeometry args={[0.235, 0.29, 0.62, 40, 1, true, -1.15, 2.3]} />
      <meshPhysicalMaterial color="#fbf8f3" roughness={0.75} sheen={0.6} sheenColor="#ffffff" side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.92, 0.0]}>
      <cylinderGeometry args={[0.232, 0.232, 0.04, 40, 1, true, -1.3, 2.6]} />
      <meshStandardMaterial color="#1d1830" roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
    {/* Plateau (main gauche levée) avec une tasse */}
    {trayOn > 0.01 ? (
      <group position={[tray[0], tray[1] + 0.07, tray[2]]} scale={trayOn}>
        <mesh>
          <cylinderGeometry args={[0.19, 0.19, 0.012, 48]} />
          <meshStandardMaterial color="#d9dde6" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.19, 0.009, 10, 64]} />
          <meshStandardMaterial color="#d9dde6" metalness={0.85} roughness={0.25} />
        </mesh>
        <Cup at={[0.04, 0.006, 0.02]} />
      </group>
    ) : null}
  </>
);
type V3 = [number, number, number];

/** Carte bancaire tendue par le client. */
const PayCard: React.FC<{ at: V3; s: number }> = ({ at, s }) =>
  s > 0.01 ? (
    <group position={at} rotation={[0.3, 0.5, 0.2]} scale={s}>
      <RoundedBox args={[0.14, 0.09, 0.008]} radius={0.004} smoothness={2}>
        <meshPhysicalMaterial color={P.accent3} roughness={0.25} clearcoat={1} />
      </RoundedBox>
      <mesh position={[-0.035, 0.012, 0.0045]}>
        <planeGeometry args={[0.03, 0.024]} />
        <meshStandardMaterial color="#f2c94c" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  ) : null;

/** Bloc-notes jaune + stylo, tenus au-dessus de lui quand il écrit (repère du personnage couché). */
const Notepad: React.FC<{ pad: V3; pen: V3; s: number; f: number }> = ({ pad, pen, s, f }) =>
  s > 0.01 ? (
    <group scale={s}>
      <group position={[pad[0], pad[1] + 0.06, pad[2] + 0.05]} rotation={[-0.5, 0, 0.12]}>
        <RoundedBox args={[0.17, 0.17, 0.012]} radius={0.004} smoothness={2}>
          <Clay color="#ffe066" rough={0.7} />
        </RoundedBox>
      </group>
      <group position={[pen[0], pen[1] + 0.05, pen[2] + 0.06]} rotation={[0.6, 0, -0.6 + 0.08 * Math.sin(f * 1.3)]}>
        <mesh>
          <capsuleGeometry args={[0.009, 0.12, 6, 12]} />
          <Clay color={P.accent3} rough={0.35} />
        </mesh>
      </group>
    </group>
  ) : null;

/* -------------------------------------------------------------------------- */
/*  Poses                                                                       */
/* -------------------------------------------------------------------------- */

const blinkAt = (f: number, seed: number) => {
  const t = (Math.floor(f) + seed) % 72;
  return t < 4 ? Math.sin((t / 4) * Math.PI) : 0;
};

/** Le serveur : plateau levé (main gauche), se tape la tempe (« sans rien noter »), puis tête vide. */
const poseWaiter = (f: number): { pose: PoseV2; tray: V3 } => {
  const tap = window01(f, KEY.tap - 6, KEY.tap, KEY.tap + 22, KEY.tap + 32);
  const take = window01(f, KEY.pay + 2, KEY.pay + 10, KEY.poof - 4, KEY.poof + 6);
  const blank = springAt(f, KEY.blank - 2, 8);
  const proud = 1 - springAt(f, KEY.close, 10);
  const chin = window01(f, KEY.proud - 4, KEY.proud + 4, KEY.tap - 8, KEY.tap - 2);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  const tray = v(-0.3, 1.34 + 0.008 * breathe + 0.05 * chin, 0.1);
  let rHand = v(0.24, 0.9, 0.12);
  rHand = rHand.lerp(v(0.27, 1.72, 0.08), tap); // l'index sur la tempe
  rHand = rHand.lerp(v(0.34, 1.12, 0.3), take); // il prend la carte
  const look = window01(f, KEY.pay - 4, KEY.pay + 4, KEY.close + 4, KEY.close + 12);
  const up = window01(f, 4, 10, KEY.tap - 8, KEY.tap - 2) * 0.6 + window01(f, KEY.close - 2, KEY.close + 4, KEY.poof + 6, KEY.poof + 14);
  return {
    tray: [tray.x, tray.y, tray.z],
    pose: {
      lHand: tray,
      rHand,
      lean: 0.02,
      headPitch: 0.03 - 0.28 * up + 0.05 * blank - 0.12 * chin,
      headYaw: 0.1 + 0.35 * look - 0.15 * blank,
      headRoll: 0.08 * tap - 0.1 * blank,
      gaze: [0.1 + 0.5 * look, 0.05 + 0.8 * up],
      blink: blinkAt(f, 9) * (1 - up) * (1 - blank),
      brows: 0.2 + 0.35 * tap + 0.9 * blank,
      smile: 0.75 * proud * (1 - blank) - 0.05 * blank,
      mouthOpen: 0.35 * window01(f, KEY.poof, KEY.poof + 4, KEY.blank - 2, KEY.blank + 2) + 0.28 * blank,
      breathe,
    },
  };
};

/** Le client : sourit, tend sa carte. */
const poseClient = (f: number): { pose: PoseV2; card: V3; cardOn: number } => {
  const pay = window01(f, KEY.pay - 6, KEY.pay + 2, KEY.poof - 4, KEY.poof + 4);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1 + 1.3);
  let lHand = v(-0.24, 1.04, 0.24); // main posée sur la table
  lHand = lHand.lerp(v(-0.46, 1.28, 0.36), pay);
  const rHand = v(0.26, 0.88 + 0.01 * breathe, 0.08);
  return {
    card: [lHand.x - 0.03, lHand.y + 0.05, lHand.z + 0.02],
    cardOn: pay,
    pose: { lHand, rHand, lean: 0.04, headPitch: 0.05, headYaw: -0.3, headRoll: 0.03, gaze: [-0.45, 0.02], blink: blinkAt(f, 31), brows: 0.15, smile: 0.55, mouthOpen: 0, breathe },
  };
};

/** Assis dans son lit, la nuit : yeux grands ouverts vers les boucles ; il écrit la prochaine étape ; soulagé. */
const poseSit = (f: number): { pose: PoseV2; pad: V3; pen: V3; padOn: number } => {
  const write = window01(f, KEY.astuce + 2, KEY.write - 2, KEY.quand + 20, KEY.quand + 30);
  const worry = window01(f, KEY.night, KEY.night + 8, KEY.write - 8, KEY.write);
  const relief = springAt(f, KEY.release, 14);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.08);
  const follow = Math.sin(orbitPhase(f));
  let lHand = v(-0.2, 1.1, 0.34);
  let rHand = v(0.2, 1.08, 0.34);
  lHand = lHand.lerp(v(-0.08, 1.2, 0.36), write);
  rHand = rHand.lerp(v(0.1 + 0.015 * Math.sin(f * 1.3), 1.17, 0.4), write);
  // Pendant « en boucle » : les mains sur la tête.
  const head = window01(f, KEY.loop + 2, KEY.loop + 10, KEY.astuce - 6, KEY.astuce + 2);
  lHand = lHand.lerp(v(-0.25, 1.72, 0.06), head);
  rHand = rHand.lerp(v(0.25, 1.72, 0.06), head);
  return {
    pad: [lHand.x, lHand.y, lHand.z],
    pen: [rHand.x, rHand.y, rHand.z],
    padOn: write,
    pose: {
      lHand,
      rHand,
      lFoot: v(-0.13, 0.9, 0.76),
      rFoot: v(0.13, 0.9, 0.78),
      lean: SIT_LEAN,
      headPitch: 0.05 + 0.32 * write - 0.12 * worry,
      headYaw: 0.25 * follow * worry * (1 - write),
      headRoll: 0.04 * Math.sin(f * 0.05),
      gaze: [0.6 * follow * worry, 0.35 * worry - 0.7 * write],
      blink: blinkAt(f, 17) * (1 - worry) * (1 - write),
      brows: 0.6 * worry + 0.2 * relief,
      smile: -0.15 * worry + 0.55 * relief,
      mouthOpen: 0.25 * head,
      breathe,
    },
  };
};
/** Couché : il dort, apaisé. */
const poseLie = (f: number): PoseV2 => ({
  lHand: v(-0.16, 1.06, 0.3),
  rHand: v(0.16, 1.02, 0.3),
  lean: 0,
  headPitch: -0.05,
  headYaw: 0,
  headRoll: 0.06,
  gaze: [0, 0],
  blink: 1,
  brows: 0.15,
  smile: 0.75,
  mouthOpen: 0,
  breathe: 0.5 + 0.5 * Math.sin(f * 0.07),
});
/** Angle de l'orbite (pour que son regard suive les boucles). */
const orbitPhase = (f: number) => f * 0.05 + Math.max(0, f - KEY.loop) * 0.06;

/** Fin : debout, détendu, il salue de la main droite. */
const poseCta = (f: number): PoseV2 => {
  const wave = window01(f, KEY.cta + 4, KEY.cta + 10, KEY.cta + 58, KEY.cta + 68);
  const point = window01(f, KEY.cta + 64, KEY.cta + 74, 2000, 2001);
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

const LOOK_A: LookV2 = { skin: P.skin, hair: P.hair, hoodie: '#f4efe6', pants: '#2c2a63', shoe: '#fbfaf7', accent: P.accent };
const LOOK_WAITER: LookV2 = { skin: P.skin, hair: P.hair, hoodie: '#fbfaf7', pants: '#1d1830', shoe: '#1d1830', accent: '#1d1830' };
const LOOK_B: LookV2 = { skin: '#eebd98', hair: '#7a3b22', hoodie: '#5fd9b9', pants: '#2c2a63', shoe: '#fbfaf7', accent: '#ff7ab6' };

export const Scene: React.FC = () => {
  const vf = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = warp(vf);
  const set = setAt(vf);
  const cyclo = useCyclo();
  const glowMat = useGlowMat();
  const dot = useDot();
  const n = nightAt(vf);
  const d = dawnAt(vf);
  const cam = cameraVideo(vf).pos;
  glowMat.uniforms.uColor.value.copy(col(hex(P.halo, '#3d3ab8', n), '#ffb98f', d));
  glowMat.uniforms.uOpacity.value = 0.6 - 0.15 * n + 0.15 * d;

  const waiter = poseWaiter(f);
  const client = poseClient(f);
  const sit = poseSit(f);
  const lying = set === 'bed' && shotAt(vf).id === 'sleep';
  const rings = RINGS.filter((r) => r.set === set).map((r) => ({ r, st: ringState(r, f, vf) }));
  const ringGlow = 0.35 + 0.75 * n * (1 - d);

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 200, position: [-0.15, 1.56, 2.65] }} gl={{ antialias: true }} dpr={1} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[tri(P.bg, '#141137', P.bg, n, d)]} />
      <fog attach="fog" args={[tri(P.bgTop, '#0d0b26', P.bgTop, n, d), 9, 26]} />
      <mesh geometry={cyclo} material={glowMat} renderOrder={1} />
      <mesh geometry={cyclo} receiveShadow>
        <meshStandardMaterial color={tri(P.bg, '#1d1850', P.bg, n, d)} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Éclairage de photo produit (la nuit : clair de lune bleuté ; à l'aube : lumière chaude rasante) */}
      <hemisphereLight args={[tri(P.bgTop, '#2a2a7a', P.bgTop, n, d), tri(P.bg, '#0c0a24', P.bg, n, d), 0.55 - 0.25 * n * (1 - d)]} />
      <spotLight
        position={[-2.6, 4.6, 3.2]}
        angle={0.6}
        penumbra={1}
        intensity={62 - 40 * n * (1 - d)}
        distance={14}
        decay={1.6}
        color={tri(P.key, '#a9bcff', '#ffe4c4', n, d)}
        target-position={[0, 1, 0]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={8}
      />
      <rectAreaLight position={[1.8, 1.9, 2.8]} width={2.6} height={2.4} intensity={2.3 - 1.1 * n * (1 - d)} color={tri(P.fill, '#4a5fd6', P.fill, n, d)} onUpdate={(l) => l.lookAt(0, 1.2, 0)} />
      <spotLight position={[2.2, 2.6, -2.4]} angle={0.6} penumbra={1} intensity={(30 - 3 * n) * (lying ? 0.15 : 1)} distance={8} decay={1.6} color={tri(P.rim, '#7f9dff', P.rim, n, d)} target-position={[0, 1.3, 0]} />
      <spotLight position={[-2.4, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={(16 + 8 * n * (1 - d)) * (lying ? 0.2 : 1)} distance={8} decay={1.6} color={tri(P.rim, '#6f7dff', P.rim, n, d)} target-position={[-0.5, 1.2, 0]} />
      <spotLight position={[0, 0.6, -1.4]} angle={0.75} penumbra={1} intensity={40 - 22 * n * (1 - d)} distance={10} decay={1.4} color={tri(P.fill, '#2f35a8', P.fill, n, d)} target-position={[0, 2.4, -5.2]} />
      {/* Lumière douce sur le visage couché (lune, puis aube) — à plus d'1 m pour ne pas brûler la peau */}
      {set === 'bed' ? <pointLight position={lying ? [0.15, 2.05, -0.5] : [0.1, 1.75, 0.55]} color={lying ? '#ffdcc0' : '#ffd2b0'} intensity={lying ? 1.7 : 1.3} distance={3} decay={2} /> : null}
      {set === 'bed' && !lying ? <pointLight position={[0.82, 0.86, -0.82]} color="#ffb86b" intensity={0.9 * (1 - 0.6 * d)} distance={2.4} decay={2} /> : null}

      <Shadowed>
        {set === 'cafe' ? (
          <>
            <group position={A_CAFE} rotation={[0, 0.2, 0]}>
              <ClayV2 position={[0, 0, 0]} pose={waiter.pose} look={LOOK_WAITER} />
              <WaiterKit tray={waiter.tray} trayOn={1} />
            </group>
            {vf < SENTENCES.c3.from ? (
              <group position={B_CAFE} rotation={[0, -0.32, 0]}>
                <ClayV2 position={[0, 0, 0]} pose={client.pose} look={LOOK_B} />
                <PayCard at={client.card} s={client.cardOn} />
              </group>
            ) : null}
            <BistroTable />
          </>
        ) : null}
        {set === 'bed' ? (
          <>
            <Bed n={n} lying={lying} />
            {lying ? (
              <group position={BED_LIE} rotation={[-Math.PI / 2, 0, 0]}>
                <ClayV2 position={[0, 0, 0]} pose={poseLie(f)} look={LOOK_A} />
              </group>
            ) : (
              <group position={BED_SIT}>
                <ClayV2 position={[0, 0, 0]} pose={sit.pose} look={LOOK_A} />
                <Notepad pad={sit.pad} pen={sit.pen} s={['write', 'writeClose', 'quoi'].includes(shotAt(vf).id) ? 0 : sit.padOn} f={f} />
              </group>
            )}
          </>
        ) : null}
        {set === 'cta' ? <ClayV2 position={A_CTA} rotY={0} pose={poseCta(f)} look={LOOK_A} /> : null}
        <Floaters f={f} vf={vf} dim={n * (1 - d)} />
      </Shadowed>

      {rings.map(({ r, st }, i) => (
        <React.Fragment key={r.id}>
          <OpenRing at={st.at} color={r.color} r={r.size} close={st.close} burst={st.burst} s={st.s} spin={st.spin} cam={cam} glow={ringGlow + 0.6 * st.close} tex={dot} />
          {r.orbit !== undefined && st.trail > 0.02
            ? [1, 2].map((k) => {
                const g = ringState(r, f - k * 2.2, vf);
                return <OpenRing key={k} at={g.at} color={r.color} r={r.size * (1 - 0.08 * k)} close={0} burst={0} s={g.s} spin={g.spin} cam={cam} glow={ringGlow} tex={dot} ghost={st.trail * (k === 1 ? 0.3 : 0.15)} />;
              })
            : null}
          <Burst at={st.at} t={st.burst} color={r.color} tex={dot} seed={i + 1} />
          {n > 0.3 ? <pointLight position={st.at} color={r.color} intensity={0.18 * st.s * n} distance={1.4} decay={2} /> : null}
        </React.Fragment>
      ))}
      {n > 0 && d < 0.99 ? <NightSky fade={1 - d} tex={dot} f={f} /> : null}
      <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.5 - 0.2 * n} far={2.2} resolution={1024} color="#000000" />
      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
