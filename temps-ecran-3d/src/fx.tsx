import React, { useMemo } from 'react';
import * as THREE from 'three';
import { G, V3, clamp, ease, hash, mat, pastel, win } from './lib';

/*
 * Effets : « pouf » (petit nuage de fumée opaque qui gonfle puis se dégonfle + étincelles), confettis, éclats.
 * Tout est une fonction du temps (secondes dans le plan). Les bouffées sont opaques : elles « s'éteignent » en
 * rétrécissant (pas de transparence à trier, rendu plus rapide).
 */

const PUFF_A = '#fbf8f2';
const PUFF_B = '#e9e0ff';

/* Pouf : `at` = position (pied du personnage), `size` = taille du personnage avant le pouf (m). */
export const Pouf: React.FC<{ t: number; t0: number; at: V3; size: number; n?: number; dur?: number; seed?: number; big?: boolean }> = ({ t, t0, at, size, n = 10, dur = 0.6, seed = 1, big = false }) => {
  const k = (t - t0) / dur;
  if (k < 0 || k > 1) return null;
  const s = size * (big ? 1.5 : 1);
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const h = hash(i * 7.3 + seed * 13.1);
    const a = (i / n) * Math.PI * 2 + h * 0.6;
    const out = ease.out(clamp(k * 1.4));
    const r = s * (0.08 + (0.3 + 0.14 * h) * out);
    const y = s * (0.18 + 0.5 * h + 0.2 * out * (h - 0.3));
    const grow = ease.back(win(k, 0, 0.22 + 0.1 * h));
    const fade = 1 - ease.inOut(win(k, 0.35 + 0.2 * h, 1));
    const sc = s * (0.075 + 0.055 * h) * grow * fade;
    if (sc <= 0.0001) continue;
    /* une bouffée = trois boules qui se chevauchent : silhouette de nuage de dessin animé, pas de « boule de neige » */
    const m = mat(i % 3 === 0 ? PUFF_B : PUFF_A, { rough: 0.9 });
    const b = hash(i * 2.9 + seed);
    puffs.push(
      <group key={i} position={[at[0] + r * Math.cos(a), at[1] + y, at[2] + r * Math.sin(a)]} scale={sc}>
        <mesh geometry={G.sphereLo} material={m} />
        <mesh geometry={G.sphereLo} material={m} position={[0.62 * Math.cos(a + 1.6 + b), 0.38 + 0.2 * b, 0.62 * Math.sin(a + 1.6 + b)]} scale={0.68} />
        <mesh geometry={G.sphereLo} material={m} position={[0.6 * Math.cos(a - 1.7 - b), -0.18, 0.6 * Math.sin(a - 1.7 - b)]} scale={0.55} />
      </group>,
    );
  }
  /* Bouffée centrale (éclate en premier) */
  const c = s * 0.2 * ease.out(win(k, 0, 0.14)) * (1 - ease.inOut(win(k, 0.1, 0.36)));
  /* Étincelles (petites étoiles jaunes qui partent en tournant) */
  const stars = [];
  for (let i = 0; i < 6; i++) {
    const h = hash(i * 3.7 + seed * 5.9 + 2);
    const a = (i / 6) * Math.PI * 2 + 0.4 + h;
    const d = s * (0.3 + 0.55 * ease.out(win(k, 0.05, 0.8)));
    const sc = s * 0.05 * ease.back(win(k, 0.05, 0.2)) * (1 - win(k, 0.55, 0.95));
    if (sc <= 0.0001) continue;
    stars.push(
      <group key={`s${i}`} position={[at[0] + d * Math.cos(a), at[1] + s * (0.45 + 0.5 * h) + d * 0.3, at[2] + d * Math.sin(a) * 0.6]} rotation={[0, 0, k * 6 + i]} scale={sc}>
        <mesh geometry={G.box} material={mat('#ffd34d', { emissive: '#ffcf3a', ei: 0.8 })} scale={[1, 0.22, 0.22]} />
        <mesh geometry={G.box} material={mat('#ffd34d', { emissive: '#ffcf3a', ei: 0.8 })} scale={[0.22, 1, 0.22]} />
      </group>,
    );
  }
  return (
    <group>
      {c > 0.0001 ? <mesh geometry={G.sphereLo} material={mat(PUFF_A, { rough: 0.9, emissive: '#ffffff', ei: 0.25 })} position={[at[0], at[1] + s * 0.45, at[2]]} scale={c} /> : null}
      {puffs}
      {stars}
    </group>
  );
};

/* Confettis : une pluie de petits rectangles qui virevoltent (InstancedMesh, matrices calculées pendant le rendu). */
export const Confetti: React.FC<{ t: number; t0?: number; center: V3; w: number; h: number; depth?: number; n?: number; size?: number; seed?: number; fall?: number }> = ({
  t,
  t0 = 0,
  center,
  w,
  h,
  depth = 1,
  n = 140,
  size = 0.03,
  seed = 3,
  fall = 0.9,
}) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(G.box, new THREE.MeshStandardMaterial({ roughness: 0.5 }), n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) m.setColorAt(i, c.set(pastel(Math.floor(hash(i * 3.1 + seed) * 12))).multiplyScalar(1.05));
    m.castShadow = false;
    m.frustumCulled = false;
    return m;
  }, [n, seed]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const tt = Math.max(t - t0, 0);
  for (let i = 0; i < n; i++) {
    const hx = hash(i * 1.37 + seed);
    const hz = hash(i * 2.11 + seed + 1);
    const hy = hash(i * 0.73 + seed + 2);
    const sp = 0.5 + 0.6 * hash(i * 5.3 + seed);
    const y = center[1] + h / 2 - ((hy * h + tt * fall * h * sp * 0.45) % h);
    const sway = 0.06 * h * Math.sin(tt * 3 * sp + i);
    o.position.set(center[0] + (hx - 0.5) * w + sway, y, center[2] + (hz - 0.5) * depth);
    o.rotation.set(tt * 5 * sp + i, tt * 3.3 + i * 0.7, tt * 4.1 * sp);
    const appear = t0 > 0 ? ease.back(win(t, t0, t0 + 0.2)) : 1;
    o.scale.set(size * appear, size * 0.6 * appear, size * 0.05);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/* Lignes de vitesse (traits blancs qui filent) pour les entrées rapides. */
export const SpeedLines: React.FC<{ t: number; at: V3; len: number; n?: number; dir?: 1 | -1; seed?: number }> = ({ t, at, len, n = 7, dir = 1, seed = 1 }) => (
  <group position={at}>
    {Array.from({ length: n }, (_, i) => {
      const h = hash(i * 9.1 + seed);
      const x = ((t * 6 * (0.7 + h) + h * 3) % 2) - 1;
      return <mesh key={i} geometry={G.box} material={mat('#ffffff', { emissive: '#ffffff', ei: 0.6 })} position={[dir * x * len, (h - 0.5) * len * 0.6, (hash(i + seed * 3) - 0.5) * len * 0.3]} scale={[len * 0.35, len * 0.008, len * 0.008]} />;
    })}
  </group>
);
