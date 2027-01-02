import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Easing, random, useCurrentFrame } from 'remotion';
import { Pose, Stickman, v } from './Stickman';
import { FaceCamera, SyncText } from './Fx3D';
import {
  CHEST,
  KEY,
  LEO,
  MONSTER,
  PORTAL_A,
  PORTAL_B,
  TOM,
  cameraAt,
  lerpClamp,
  leoLift,
  tomLift,
  window01,
  worldFrame,
} from '../timeline';

const GOLD = '#ffb43a';
const CYAN = '#2fd8ff';
const RED = '#ff2a1f';

const Glow: React.FC<{ color: string; intensity?: number; opacity?: number }> = ({ color, intensity = 2.2, opacity = 1 }) => (
  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} toneMapped={false} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
);

/* -------------------------------------------------------------------------- */
/*  Le coffre de pierre                                                        */
/* -------------------------------------------------------------------------- */

const Stone: React.FC = () => <meshStandardMaterial color="#5d5a55" roughness={0.88} metalness={0.05} />;

const Chest: React.FC<{ f: number }> = ({ f }) => {
  const open = lerpClamp(f, [KEY.chestOpen, KEY.chestOpen + 14], [0, 1], Easing.out(Easing.cubic));
  const pulse = 0.65 + 0.35 * Math.sin(f * 0.18);
  const glow = (1 - open) * (1.6 + pulse * 1.6) + window01(f, KEY.chestOpen - 4, KEY.chestOpen, KEY.chestOpen + 4, KEY.chestOpen + 30) * 6;
  // Le couvercle est éjecté et tourbillonne
  const lidT = lerpClamp(f, [KEY.chestOpen, KEY.chestOpen + 40], [0, 1], null);
  return (
    <group position={CHEST}>
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[0.72, 0.4, 0.46]} />
        <Stone />
      </mesh>
      {/* Bandes gravées */}
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}>
          <boxGeometry args={[0.05, 0.41, 0.47]} />
          <meshStandardMaterial color="#47443f" roughness={0.9} />
        </mesh>
      ))}
      {/* Rune dorée sur la face avant */}
      <mesh position={[0, 0.22, 0.236]}>
        <torusGeometry args={[0.06, 0.008, 8, 32]} />
        <Glow color={GOLD} intensity={1.2 + glow * 0.4} />
      </mesh>
      {/* Joint lumineux sous le couvercle */}
      <mesh position={[0, 0.405, 0]}>
        <boxGeometry args={[0.7, 0.012, 0.44]} />
        <Glow color={GOLD} intensity={1.5 + glow} />
      </mesh>
      {/* Couvercle */}
      <group position={[0, 0.41 + lidT * 2.4 - lidT * lidT * 1.6, -0.23 - lidT * 1.2]} rotation={[-open * 1.2 - lidT * 4, lidT * 2, 0]}>
        <mesh position={[0, 0.06, 0.23]}>
          <boxGeometry args={[0.76, 0.12, 0.5]} />
          <Stone />
        </mesh>
      </group>
      <pointLight position={[0, 0.7, 0.15]} color={GOLD} intensity={glow * 1.4} distance={4} decay={1.8} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Explosion : particules dorées (THREE.Points) + cerveaux holographiques       */
/* -------------------------------------------------------------------------- */

const N = 1600;
const BURST = (() => {
  const dir = new Float32Array(N * 3);
  const speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = random(`g-u-${i}`) * 2 - 1;
    const th = random(`g-t-${i}`) * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    // Vers le haut et vers Léo, surtout
    dir.set([Math.cos(th) * r * 0.8 + 0.25, Math.abs(u) * 1.2 + 0.2, Math.sin(th) * r * 0.8 - 0.35], i * 3);
    speed[i] = 0.6 + random(`g-s-${i}`) * 2.2;
  }
  return { dir, speed };
})();

const useDot = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

const GoldBurst: React.FC<{ f: number }> = ({ f }) => {
  const tex = useDot();
  const t = (f - KEY.chestOpen) / 30; // secondes depuis l'explosion
  const visible = t >= 0 && t < 4;
  const geometry = useMemo(() => {
    const pos = new Float32Array(N * 3);
    const tt = Math.max(t, 0);
    for (let i = 0; i < N; i++) {
      const s = BURST.speed[i];
      const k = i * 3;
      // Éjection freinée + légère retombée : les particules restent en suspension
      const d = (s * (1 - Math.exp(-tt * 2.2))) / 2.2;
      pos[k] = BURST.dir[k] * d;
      pos[k + 1] = BURST.dir[k + 1] * d - 0.05 * tt * tt + 0.45;
      pos[k + 2] = BURST.dir[k + 2] * d;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [t]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  if (!visible) return null;
  return (
    <points geometry={geometry} position={CHEST}>
      <pointsMaterial map={tex} color={GOLD} size={0.035} sizeAttenuation transparent opacity={lerpClamp(t, [2.5, 4], [1, 0])} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* Cerveau holographique : deux hémisphères bosselés en fil de fer cyan. */
const useBrainGeometry = () =>
  useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const p = g.attributes.position as THREE.BufferAttribute;
    const d = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      d.fromBufferAttribute(p, i).normalize();
      const folds = 1 + 0.08 * Math.sin(d.x * 11) * Math.sin(d.y * 9) + 0.06 * Math.sin(d.z * 13 + d.y * 4);
      p.setXYZ(i, d.x * folds * 0.55, d.y * folds * 0.8, d.z * folds * 1.05);
    }
    g.computeVertexNormals();
    return g;
  }, []);

const Brains: React.FC<{ f: number }> = ({ f }) => {
  const geo = useBrainGeometry();
  const target = v(LEO[0], 1.55, LEO[2]);
  return (
    <group>
      {Array.from({ length: 6 }, (_, i) => {
        const start = KEY.chestOpen + 4 + i * 5;
        const t = lerpClamp(f, [start, start + 34], [0, 1], null);
        if (t <= 0 || t >= 1) return null;
        // Du coffre vers Léo, puis à travers lui et au-delà
        const from = v(CHEST[0] + (random(`bx${i}`) - 0.5) * 0.3, 0.6, CHEST[2]);
        const through = target.clone().add(v((random(`by${i}`) - 0.5) * 0.2, (random(`bz${i}`) - 0.5) * 0.25, 0));
        const beyond = through.clone().add(through.clone().sub(from).normalize().multiplyScalar(1.6));
        const p = t < 0.6 ? from.clone().lerp(through, t / 0.6) : through.clone().lerp(beyond, (t - 0.6) / 0.4);
        p.y += Math.sin(t * Math.PI) * 0.35;
        const s = 0.07 + Math.sin(t * Math.PI) * 0.05;
        return (
          <group key={i} position={p} rotation={[f * 0.08 + i, f * 0.11, 0]} scale={s}>
            <mesh geometry={geo}>
              <meshBasicMaterial color={CYAN} wireframe transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
            <mesh geometry={geo} scale={0.92}>
              <meshBasicMaterial color="#9ff0ff" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Engrenages lumineux autour de la tête de Léo                               */
/* -------------------------------------------------------------------------- */

const Gear: React.FC<{ r: number; teeth: number; angle: number; color: string }> = ({ r, teeth, angle, color }) => (
  <group rotation={[0, 0, angle]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r, r, 0.02, 32]} />
      <meshPhysicalMaterial color="#e8fbff" emissive={color} emissiveIntensity={1.3} toneMapped={false} metalness={0.6} roughness={0.25} />
    </mesh>
    <mesh position={[0, 0, 0.011]}>
      <circleGeometry args={[r * 0.4, 20]} />
      <meshStandardMaterial color="#071a20" />
    </mesh>
    {Array.from({ length: teeth }, (_, i) => {
      const a = (i / teeth) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * (r + 0.012), Math.sin(a) * (r + 0.012), 0]} rotation={[0, 0, a]}>
          <boxGeometry args={[0.026, 0.02, 0.02]} />
          <meshPhysicalMaterial color="#e8fbff" emissive={color} emissiveIntensity={1.3} toneMapped={false} metalness={0.6} roughness={0.25} />
        </mesh>
      );
    })}
  </group>
);

const HeadGears: React.FC<{ f: number; at: THREE.Vector3; amount: number }> = ({ f, at, amount }) => {
  if (amount <= 0.01) return null;
  return (
    <group position={at} scale={amount}>
      {[0, 1, 2].map((k) => {
        const a = f * 0.03 + (k * Math.PI * 2) / 3;
        return (
          <group key={k} position={[Math.cos(a) * 0.36, 0.08 + Math.sin(f * 0.05 + k) * 0.05, Math.sin(a) * 0.36]} rotation={[0, -a + Math.PI / 2, 0]}>
            <Gear r={0.07 + k * 0.015} teeth={8 + k * 2} angle={f * (k % 2 ? -0.08 : 0.07)} color={k === 1 ? '#ffd27a' : CYAN} />
          </group>
        );
      })}
    </group>
  );
};

/* Halo coloré autour d'un personnage (bleu = calme, rouge = panique). */
const Aura: React.FC<{ at: THREE.Vector3; color: string; amount: number; f: number }> = ({ at, color, amount, f }) => {
  if (amount <= 0.01) return null;
  return (
    <group position={at}>
      <mesh scale={[0.55, 1.05, 0.55].map((s) => s * (1 + 0.04 * Math.sin(f * 0.3))) as [number, number, number]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.12 * amount} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} />
      </mesh>
      <pointLight color={color} intensity={1.4 * amount} distance={2.2} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le monstre d'ombre                                                         */
/* -------------------------------------------------------------------------- */

const SHADOW = '#060608';

/* Dégradé radial pour le contre-jour du monstre. */
const useHalo = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);

const Blob: React.FC<{ p: [number, number, number]; s: [number, number, number]; f: number; seed: number }> = ({ p, s, f, seed }) => (
  <mesh position={[p[0] + Math.sin(f * 0.07 + seed) * 0.03, p[1] + Math.sin(f * 0.05 + seed) * 0.04, p[2]]} scale={s}>
    <sphereGeometry args={[1, 20, 14]} />
    <meshStandardMaterial color={SHADOW} roughness={1} />
  </mesh>
);

const Monster: React.FC<{ f: number; wf: number }> = ({ f, wf }) => {
  const halo = useHalo();
  const rise = lerpClamp(f, [KEY.monster - 6, KEY.monster + 26], [0, 1], Easing.out(Easing.cubic));
  if (rise <= 0) return null;
  const breathe = 1 + Math.sin(wf * 0.09) * 0.03;
  const eyes = lerpClamp(f, [KEY.monster + 2, KEY.monster + 8], [0, 1]);
  const scan = window01(f, KEY.analyse + 6, KEY.analyse + 16, KEY.freeze - 4, KEY.freeze);
  return (
    <group position={[MONSTER[0], -3.4 * (1 - rise), MONSTER[2]]} scale={[breathe, breathe, breathe]}>
      {/* Corps de fumée : un amas de sphères noires */}
      <Blob p={[0, 1.0, 0]} s={[0.95, 1.2, 0.7]} f={wf} seed={1} />
      <Blob p={[0, 2.0, 0.05]} s={[1.15, 0.85, 0.75]} f={wf} seed={2} />
      <Blob p={[-0.95, 2.25, 0]} s={[0.45, 0.4, 0.4]} f={wf} seed={3} />
      <Blob p={[0.95, 2.25, 0]} s={[0.45, 0.4, 0.4]} f={wf} seed={4} />
      <Blob p={[0, 2.95, 0.15]} s={[0.55, 0.5, 0.5]} f={wf} seed={5} />
      {/* Bras gauche qui pend, griffes */}
      <Blob p={[-1.25, 1.55, 0.1]} s={[0.22, 0.75, 0.22]} f={wf} seed={6} />
      <Blob p={[-1.3, 0.75, 0.15]} s={[0.26, 0.26, 0.26]} f={wf} seed={7} />
      {/* Yeux rouges */}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 3.0, 0.6]} scale={[0.09, 0.05 * eyes + 0.002, 0.04]}>
          <sphereGeometry args={[1, 16, 10]} />
          <Glow color={RED} intensity={5} />
        </mesh>
      ))}
      <pointLight position={[0, 3.0, 1.2]} color={RED} intensity={2.5 * eyes} distance={6} decay={1.6} />
      {/* Contre-jour : halo rouge-violet derrière le monstre pour détacher sa silhouette */}
      <mesh position={[0, 2.2, -1.6]}>
        <planeGeometry args={[7, 6]} />
        <meshBasicMaterial map={halo} color="#ff2a55" transparent opacity={0.75 * rise} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
      <pointLight position={[0, 3.2, -1.4]} color="#ff3a6a" intensity={6 * rise} distance={5} decay={1.4} />
      {/* Léo l'analyse : une cage de lignes cyan, comme un puzzle */}
      {scan > 0 ? (
        <group position={[0, 2.2, 0.1]} scale={[1.9 * scan, 2.0, 1.2]}>
          <mesh>
            <icosahedronGeometry args={[1, 1]} />
            <meshBasicMaterial color={CYAN} wireframe transparent opacity={0.55 * scan} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh position={[0, Math.sin(f * 0.12) * 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.2, 1.05, 48]} />
            <meshBasicMaterial color={CYAN} transparent opacity={0.22 * scan} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

/* Le poing d'ombre, figé à quelques centimètres de l'objectif (scène 4). */
const Fist: React.FC<{ f: number }> = ({ f }) => {
  const reach = lerpClamp(f, [KEY.freeze - 8, KEY.freeze + 10], [0, 1], Easing.in(Easing.cubic));
  if (reach <= 0) return null;
  // Le poing vise la caméra du premier plan de la scène 4, il s'arrête juste devant.
  // Le monstre est derrière la caméra : le bras arrive par le haut du cadre.
  const cam = v(...cameraAt(KEY.freeze + 20).pos);
  const stop = cam.clone().add(v(0.07, 0.11, 0.48));
  const elbow = cam.clone().add(v(0.4, 1.1, 0.5));
  const shoulder = elbow.clone().add(v(0.3, 0.9, -2.2));
  const fist = elbow.clone().add(v(0, -0.2, 0.1)).lerp(stop, reach);
  return (
    <group>
      <ArmTube a={shoulder} b={elbow} c={fist} />
      <group position={fist}>
        <Blob p={[0, 0, 0]} s={[0.17, 0.15, 0.15]} f={f} seed={8} />
        {[-0.08, -0.025, 0.03, 0.085].map((x, i) => (
          <Blob key={i} p={[x, 0.07, -0.12]} s={[0.04, 0.045, 0.05]} f={f} seed={9 + i} />
        ))}
      </group>
    </group>
  );
};

const ArmTube: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3 }> = ({ a, b, c }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c), 24, 0.11, 10, false), [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={SHADOW} roughness={1} />
    </mesh>
  );
};

/* -------------------------------------------------------------------------- */
/*  Les deux portails du choix                                                 */
/* -------------------------------------------------------------------------- */

const useSwirl = (color: string) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = 3;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      for (let t = 0; t < 1; t += 0.01) {
        const a = t * Math.PI * 3 + (k * Math.PI) / 3;
        const r = t * 120;
        g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
      }
      g.stroke();
    }
    return new THREE.CanvasTexture(c);
  }, [color]);

const Portal: React.FC<{ at: [number, number, number]; color: string; label: string; f: number; appear: number; highlight: number }> = ({ at, color, label, f, appear, highlight }) => {
  const swirl = useSwirl(color);
  if (appear <= 0.01) return null;
  const s = appear * (1 + highlight * 0.08 + Math.sin(f * 0.2) * 0.015);
  return (
    <group position={at} rotation={[0, Math.PI, 0]}>
      <group scale={[s * 0.55, s * 0.95, s * 0.55]}>
        <mesh>
          <torusGeometry args={[1, 0.05, 16, 64]} />
          <Glow color={color} intensity={3 + highlight * 2} />
        </mesh>
        <mesh rotation={[0, 0, -f * 0.06]}>
          <circleGeometry args={[0.97, 64]} />
          <meshBasicMaterial map={swirl} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      <pointLight color={color} intensity={3 * appear} distance={3.5} decay={1.6} />
      <group position={[0, 1.18 * appear, 0]}>
        <SyncText fontSize={0.34} color={color} outlineWidth={0.012} outlineColor="#000000" fillOpacity={appear}>
          {label}
        </SyncText>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Poses de Léo et de Tom                                                     */
/* -------------------------------------------------------------------------- */

const REST_L = v(-0.22, 0.98, 0.06);
const REST_R = v(0.22, 0.98, 0.06);
const CROSS_R = v(-0.1, 1.22, 0.17);
const CROSS_L = v(0.1, 1.26, 0.15);

const stunned = (f: number) => window01(f, 30, 45, KEY.chestOpen + 30, KEY.chestOpen + 50);

const leoPose = (f: number, wf: number): Pose => {
  const st = stunned(f);
  const hit = window01(f, KEY.chestOpen + 10, KEY.chestOpen + 16, KEY.chestOpen + 30, KEY.chestOpen + 45);
  const focus = lerpClamp(f, [KEY.eyes, KEY.eyes + 12], [0, 1]);
  const lev = lerpClamp(f, [KEY.levitate, KEY.levitate + 30], [0, 1]);
  const cross = lerpClamp(f, [KEY.leoCalm, KEY.leoCalm + 14], [0, 1]);
  const portal = window01(f, KEY.freeze + 4, KEY.freeze + 20, 99999, 100000);
  // Mains : surprise -> bras ouverts en lévitation -> bras croisés -> main tendue vers les portails
  let rHand = REST_R.clone().lerp(v(0.2, 1.3, 0.2), st);
  let lHand = REST_L.clone().lerp(v(-0.2, 1.3, 0.2), st);
  rHand = rHand.lerp(v(0.42, 1.08, 0.12), lev);
  lHand = lHand.lerp(v(-0.42, 1.08, 0.12), lev);
  rHand = rHand.lerp(CROSS_R, cross * (1 - portal));
  lHand = lHand.lerp(CROSS_L, cross * (1 - portal));
  rHand = rHand.lerp(v(0.3, 1.25, 0.3), portal);
  lHand = lHand.lerp(v(-0.3, 1.25, 0.3), portal);
  const ff = wf;
  return {
    lHand,
    rHand,
    lFoot: v(-0.11, 0.05 + lev * 0.08, -0.02 - lev * 0.05),
    rFoot: v(0.11, 0.05 + lev * 0.04, 0.03),
    lean: -0.12 * hit,
    headPitch: -0.05 * st + 0.12 * hit - 0.08 * lev * (1 - cross) + Math.sin(ff * 0.04) * 0.02,
    headYaw: Math.sin(ff * 0.03) * 0.05 * (1 - cross),
    headRoll: 0.08 * cross,
    eyeWide: st,
    eyeGlow: focus,
    mouth: st * 0.5,
    chest: 1 + Math.sin(ff * 0.09) * 0.01,
    glow: 0.7 + focus * 0.4,
    shake: hit,
  };
};

const tomPose = (f: number, wf: number): Pose => {
  const st = stunned(f);
  const panic = lerpClamp(f, [KEY.quake + 4, KEY.quake + 14], [0, 1]);
  const ff = wf;
  const flail = Math.sin(ff * 0.6);
  let rHand = REST_R.clone().lerp(v(0.18, 1.3, 0.2), st);
  let lHand = REST_L.clone().lerp(v(-0.18, 1.3, 0.2), st);
  // Panique : bras qui battent l'air, mains vers la tête
  rHand = rHand.lerp(v(0.32 + flail * 0.06, 1.55 + flail * 0.1, 0.18), panic);
  lHand = lHand.lerp(v(-0.32 - flail * 0.06, 1.55 - flail * 0.1, 0.18), panic);
  return {
    lHand,
    rHand,
    lFoot: v(-0.13 - panic * 0.1, 0.05 + panic * Math.max(0, flail) * 0.1, 0.02 + panic * 0.12),
    rFoot: v(0.13 + panic * 0.1, 0.05 + panic * Math.max(0, -flail) * 0.1, 0.02 - panic * 0.05),
    lean: -0.15 * panic,
    headPitch: -0.05 * st - 0.2 * panic,
    headYaw: Math.sin(ff * 0.08) * 0.1 * panic,
    eyeWide: Math.max(st, panic),
    mouth: Math.max(st * 0.5, panic * (0.7 + 0.3 * Math.abs(Math.sin(ff * 0.4)))),
    shake: panic * 1.2,
    glow: 0.5 + panic,
  };
};

/* -------------------------------------------------------------------------- */
/*  L'histoire                                                                 */
/* -------------------------------------------------------------------------- */

export const Story: React.FC = () => {
  const f = useCurrentFrame();
  const wf = worldFrame(f); // le monde se fige à l'arrêt sur image

  const leoY = leoLift(wf);
  const tomY = tomLift(wf);
  const leoHead = v(LEO[0], 1.62 + leoY, LEO[2]);
  const tomCenter = v(TOM[0], 1.0 + tomY, TOM[2]);
  const gears = window01(f, KEY.levitate + 10, KEY.levitate + 30, KEY.quake - 10, KEY.quake + 5);
  const portals = lerpClamp(f, [KEY.freeze + 6, KEY.freeze + 22], [0, 1], Easing.out(Easing.back(1.4)));
  const tomAura = lerpClamp(f, [KEY.quake + 8, KEY.quake + 20], [0, 1]);
  const leoAura = Math.max(lerpClamp(f, [KEY.eyes, KEY.eyes + 15], [0, 0.6]), lerpClamp(f, [KEY.leoCalm, KEY.leoCalm + 15], [0, 1]) * 1);

  return (
    <group>
      {/* Le coffre disparaît après l'explosion (la scène 4 se passe plus loin) */}
      <Chest f={f} />
      <GoldBurst f={f} />
      <Brains f={f} />

      <Stickman look="hero" position={[LEO[0], leoY, LEO[2]]} pose={leoPose(f, wf)} frame={wf} />
      {/* Scène 4 : Tom, paralysé, a dérivé hors du cadre ; Léo est seul face au choix */}
      <Stickman look="tom" position={[f >= KEY.freeze ? -1.9 : TOM[0], tomY, TOM[2]]} pose={tomPose(f, wf)} frame={wf} />

      <HeadGears f={wf} at={leoHead} amount={gears} />
      <Aura at={v(LEO[0], 1.0 + leoY, LEO[2])} color={CYAN} amount={leoAura} f={wf} />
      <Aura at={tomCenter} color={RED} amount={f >= KEY.freeze ? 0 : tomAura} f={wf} />

      <Monster f={f} wf={wf} />
      <Fist f={f} />

      <Portal at={PORTAL_A} color="#2f9bff" label="A" f={f} appear={portals} highlight={window01(f, KEY.choiceA, KEY.choiceA + 8, KEY.choiceB, KEY.choiceB + 6)} />
      <Portal at={PORTAL_B} color="#ff2f45" label="B" f={f} appear={portals} highlight={window01(f, KEY.choiceB, KEY.choiceB + 8, KEY.comment, KEY.comment + 6)} />

      {/* Étiquettes d'analyse au-dessus de Léo pendant la scène 3 */}
      <FaceCamera frame={f} position={[LEO[0] + 0.05, 2.25 + leoY, LEO[2]]} scale={window01(f, KEY.analyse + 10, KEY.analyse + 20, KEY.freeze - 4, KEY.freeze)}>
        <SyncText fontSize={0.06} color={CYAN} letterSpacing={0.06}>
          ANALYSE EN COURS
        </SyncText>
      </FaceCamera>
    </group>
  );
};
