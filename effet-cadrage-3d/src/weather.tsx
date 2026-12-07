import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';

/*
 * Accessoires du « biais d'optimisme » : le nuage de pluie en pâte à modeler (avec son badge « 90 % » écrit dans une
 * texture), la pluie (gouttes instanciées + ronds d'éclaboussure, 100 % calculés depuis la frame), les parapluies
 * (toile à quartiers, baleines, manche en J) et la flaque.
 */

type V3 = [number, number, number];

const hash = (n: number) => {
  let x = (Math.floor(n) | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};

/* Pâte satinée (comme ClayV2). */
export const Clay: React.FC<{ color: string; rough?: number; glow?: number; emissive?: string }> = ({ color, rough = 0.62, glow = 0, emissive }) => (
  <meshPhysicalMaterial color={color} roughness={rough} metalness={0} sheen={0.6} sheenRoughness={0.45} sheenColor="#ffffff" emissive={emissive ?? color} emissiveIntensity={glow} />
);

/* -------------------------------------------------------------------------- */
/*  Le nuage                                                                    */
/* -------------------------------------------------------------------------- */

/** Boules du nuage : [x, y, z, rayon] (largeur ~1,25 m, dessous aplati). */
const PUFFS: [number, number, number, number][] = [
  [0, 0.02, 0, 0.3],
  [-0.3, -0.05, 0.02, 0.23],
  [0.31, -0.04, 0, 0.25],
  [-0.14, 0.17, -0.04, 0.22],
  [0.17, 0.18, -0.05, 0.23],
  [-0.53, -0.1, 0, 0.15],
  [0.56, -0.09, 0.02, 0.16],
  [0.02, -0.09, 0.1, 0.22],
  [0.0, 0.06, -0.16, 0.26],
];

/** Badge du nuage : un parapluie barré de gouttes et le pourcentage (canvas, Outfit 900). */
const drawBadge = (ctx: CanvasRenderingContext2D, label: string, hot: number) => {
  const W = 512;
  const H = 256;
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#e9e4ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // gouttes
  ctx.fillStyle = hot > 0.5 ? '#2fb7ff' : '#3a8dff';
  const drop = (x: number, y: number, s: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.bezierCurveTo(x + s * 0.75, y - s * 0.1, x + s * 0.6, y + s * 0.65, x, y + s * 0.65);
    ctx.bezierCurveTo(x - s * 0.6, y + s * 0.65, x - s * 0.75, y - s * 0.1, x, y - s);
    ctx.fill();
  };
  drop(88, 96, 46);
  drop(58, 178, 30);
  drop(122, 186, 34);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1a1248';
  ctx.font = `900 150px Outfit, Inter, sans-serif`;
  ctx.fillText(label, 330, 136);
};

export const useBadge = (label: string) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    drawBadge(c.getContext('2d')!, label, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [label]);

/**
 * Nuage : origine au centre, face (yeux, badge) vers +z. dark (0–1) : il se charge (plus sombre, plus gros) ;
 * mood : −1 boude … 1 rigole (sourcils / bouche) ; blink.
 */
export const Cloud: React.FC<{ badge: THREE.Texture; dark: number; f: number; mood?: number; blink?: number; badgeIn?: number }> = ({ badge, dark, f, mood = 0, blink = 0, badgeIn = 1 }) => {
  const c = new THREE.Color('#d9d3f2').lerp(new THREE.Color('#8f86b8'), dark);
  const hex = `#${c.getHexString()}`;
  const wob = (k: number) => 1 + 0.025 * Math.sin(f * 0.11 + k * 1.9);
  const open = 1 - 0.9 * blink;
  return (
    <group scale={[1, 0.86, 1]}>
      {PUFFS.map(([x, y, z, r], k) => (
        <mesh key={k} position={[x, y, z]} scale={wob(k)} castShadow>
          <sphereGeometry args={[r, 40, 28]} />
          <Clay color={hex} rough={0.7} />
        </mesh>
      ))}
      {/* yeux (petits ovales noirs, reflet blanc) et sourcils */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.1, 0.06, 0.29]}>
          <mesh scale={[0.028, 0.038 * open, 0.016]}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshStandardMaterial color="#1a1230" roughness={0.3} />
          </mesh>
          <mesh position={[-0.008, 0.012 * open, 0.014]}>
            <sphereGeometry args={[0.007, 10, 8]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.06, 0.004]} rotation={[0, 0, s * (0.35 * -mood + 0.1)]}>
            <capsuleGeometry args={[0.007, 0.034, 4, 8]} />
            <meshStandardMaterial color="#3b3166" roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* bouche : arc (sourire si mood > 0) */}
      <mesh position={[0, -0.02, 0.305]} rotation={[0, 0, mood >= 0 ? Math.PI : 0]} scale={[1, 0.5 + 0.5 * Math.abs(mood), 1]}>
        <torusGeometry args={[0.03, 0.007, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#3b2050" roughness={0.6} />
      </mesh>
      {/* badge « 90 % » posé devant, sous la bouche (texte dans la texture : il tourne avec le nuage) */}
      <group position={[0, -0.25, 0.37]} rotation={[-0.12, 0, 0]} scale={Math.max(badgeIn, 0.001)}>
        <RoundedBox args={[0.46, 0.23, 0.04]} radius={0.04} smoothness={4}>
          <meshStandardMaterial color="#ffd84d" roughness={0.45} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0215]}>
          <planeGeometry args={[0.4, 0.2]} />
          <meshStandardMaterial map={badge} color="#cdc8e4" roughness={0.6} emissive="#ffffff" emissiveMap={badge} emissiveIntensity={0.03} />
        </mesh>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  La pluie                                                                     */
/* -------------------------------------------------------------------------- */

/** Surface qui arrête les gouttes : renvoie la hauteur d'impact au point (x, z) (sol = 0). */
export type Catcher = (x: number, z: number) => number;

const DROP_LEN = 0.13;
const SPEED = 0.21; // m par image (~6 m/s) : des traits nets sans flou de mouvement

/**
 * Pluie sous le nuage : n gouttes réparties dans un disque de rayon r centré sous (cx, cz), qui tombent de top
 * jusqu'à la surface rendue par catcher ; chaque impact laisse un rond d'éclaboussure qui s'élargit et s'efface.
 * intensity (0–1) : part des gouttes actives. Instancié (deux draw calls), recalculé à chaque image.
 */
export const Rain: React.FC<{ f: number; cx: number; cz: number; top: number; r: number; n?: number; intensity: number; catcher: Catcher; seed?: number; cam?: [number, number, number] }> = ({ f, cx, cz, top, r, n = 260, intensity, catcher, seed = 1, cam }) => {
  const { drops, rings } = useMemo(() => {
    const dg = new THREE.CylinderGeometry(0.005, 0.005, DROP_LEN, 5, 1);
    const dm = new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.5, depthWrite: false });
    const d = new THREE.InstancedMesh(dg, dm, n);
    d.frustumCulled = false;
    const rg = new THREE.TorusGeometry(1, 0.12, 4, 20);
    rg.rotateX(Math.PI / 2);
    const rm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const g = new THREE.InstancedMesh(rg, rm, n);
    g.frustumCulled = false;
    g.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    return { drops: d, rings: g };
  }, [n]);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const colr = new THREE.Color();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const on = hash(i * 31 + seed * 7) < intensity;
    if (!on) {
      drops.setMatrixAt(i, hidden);
      rings.setMatrixAt(i, hidden);
      rings.setColorAt(i, colr.setRGB(0, 0, 0));
      continue;
    }
    const a = hash(i * 13 + seed) * Math.PI * 2;
    const rr = r * Math.sqrt(hash(i * 17 + seed * 3));
    const x = cx + Math.cos(a) * rr;
    const z = cz + Math.sin(a) * rr * 0.8;
    const bottom = catcher(x, z);
    const H = Math.max(top - bottom, 0.2);
    const cycle = (f * SPEED + hash(i * 19 + seed * 5) * H) % H; // distance parcourue depuis le haut
    const y = top - cycle;
    // la goutte ne dépasse jamais sous la surface qui l'arrête (sinon elle traverse le parapluie)
    const len = Math.min(DROP_LEN, y - bottom);
    p.set(x, y - len / 2, z);
    // plus fines quand elles sont près de la caméra (en gros plan, des barres blanches traversaient le visage)
    const wk = cam ? Math.min(Math.max(Math.hypot(x - cam[0], y - cam[1], z - cam[2]) / 5, 0.35), 1) : 1;
    s.set(wk, Math.max(len, 0) / DROP_LEN, wk);
    drops.setMatrixAt(i, len > 0.01 ? m.compose(p, q, s) : hidden);
    // rond d'éclaboussure : né au dernier impact (il y a cycle / SPEED images), s'élargit et s'efface en 7 images
    const age = cycle / SPEED;
    const k = age < 7 ? age / 7 : 1;
    const fade = age < 7 ? (1 - k) * 0.55 : 0;
    p.set(x, bottom + 0.004, z);
    const rad = 0.018 + 0.07 * k;
    s.set(rad, rad, rad);
    // ronds seulement au sol (sur une tête ou un parapluie bombé, des disques plats font un « casque de verre »)
    rings.setMatrixAt(i, fade > 0 && bottom < 0.03 ? m.compose(p, q, s) : hidden);
    rings.setColorAt(i, colr.setRGB(0.75 * fade, 0.88 * fade, fade));
  }
  drops.instanceMatrix.needsUpdate = true;
  rings.instanceMatrix.needsUpdate = true;
  if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
  return (
    <>
      <primitive object={drops} />
      <primitive object={rings} />
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le parapluie                                                                 */
/* -------------------------------------------------------------------------- */

/** Toile à 8 quartiers de deux couleurs (texture qui fait le tour du cône). */
export const useCanopyTex = (a: string, b: string) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = k % 2 ? b : a;
      ctx.fillRect((k * 512) / 8, 0, 512 / 8 + 1, 64);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [a, b]);

/** Hauteur de la toile au-dessus de la poignée (manche) et géométrie selon l'ouverture. */
export const SHAFT = 0.86;
export const canopyShape = (open: number) => ({ radius: 0.07 + 0.5 * open, height: 0.5 - 0.27 * open });
/** Hauteur de la toile à la distance d du manche (pour arrêter les gouttes), par rapport à la poignée ; null = hors toile. */
export const canopyAt = (open: number, d: number): number | null => {
  if (open < 0.6) return null;
  const { radius, height } = canopyShape(open);
  if (d > radius) return null;
  return SHAFT + 0.06 - height * (d / radius) + height;
};

/**
 * Parapluie : origine = la poignée (dans la main), le manche monte selon +y. open (0–1) : fermé (long cône serré)
 * → ouvert. tex : toile à quartiers.
 */
export const Umbrella: React.FC<{ open: number; tex: THREE.Texture; shaftColor?: string }> = ({ open, tex, shaftColor = '#2a2140' }) => {
  const { radius, height } = canopyShape(open);
  const topY = SHAFT + 0.06 + height;
  return (
    <group>
      {/* poignée en J (dessous) et manche */}
      <mesh position={[0.045, -0.02, 0]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.045, 0.014, 10, 24, Math.PI]} />
        <meshStandardMaterial color="#6b3f22" roughness={0.45} />
      </mesh>
      <mesh position={[0, SHAFT / 2, 0]}>
        <cylinderGeometry args={[0.011, 0.011, SHAFT + 0.04, 10]} />
        <meshStandardMaterial color={shaftColor} roughness={0.35} metalness={0.4} />
      </mesh>
      {/* toile : cône ouvert, deux faces */}
      <mesh position={[0, topY - height / 2, 0]} castShadow>
        <coneGeometry args={[radius, height, 8, 1, true]} />
        <meshStandardMaterial map={tex} roughness={0.55} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.06} />
      </mesh>
      {/* baleines (bords des quartiers) */}
      {open > 0.3
        ? Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            const len = Math.hypot(radius, height);
            const tilt = Math.atan2(radius, height);
            return (
              <group key={k} position={[0, topY, 0]} rotation={[0, -a, 0]}>
                <mesh position={[Math.sin(tilt) * len * 0.5, -Math.cos(tilt) * len * 0.5, 0]} rotation={[0, 0, tilt]}>
                  <cylinderGeometry args={[0.005, 0.005, len, 5]} />
                  <meshStandardMaterial color="#2a2140" roughness={0.4} />
                </mesh>
                <mesh position={[Math.sin(tilt) * len, -Math.cos(tilt) * len, 0]}>
                  <sphereGeometry args={[0.011, 8, 6]} />
                  <meshStandardMaterial color="#2a2140" roughness={0.4} />
                </mesh>
              </group>
            );
          })
        : null}
      {/* embout */}
      <mesh position={[0, topY + 0.035, 0]}>
        <cylinderGeometry args={[0.006, 0.012, 0.07, 8]} />
        <meshStandardMaterial color={shaftColor} roughness={0.35} metalness={0.4} />
      </mesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  La flaque                                                                    */
/* -------------------------------------------------------------------------- */

/** Flaque sous le héros trempé : disque sombre bleuté, un peu brillant (pas de vernis : NaN + bloom, 04/12). */
export const Puddle: React.FC<{ at: V3; size: number }> = ({ at, size }) =>
  size > 0.01 ? (
    <mesh position={[at[0], 0.003, at[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[size, size * 0.8, 1]} receiveShadow>
      <circleGeometry args={[0.5, 40]} />
      <meshStandardMaterial color="#3c3a8f" roughness={0.18} metalness={0.2} transparent opacity={0.75} />
    </mesh>
  ) : null;

export { hash as wHash };
