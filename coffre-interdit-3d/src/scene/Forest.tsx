import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { random } from 'remotion';
import { KEY, lerpClamp, window01 } from '../timeline';

/*
 * La forêt sombre : troncs tordus, racines, plantes bioluminescentes bleues,
 * et les rochers qui s'envolent quand la gravité lâche (scène 3).
 */

const BIOLUM = '#2fd8ff';

/* Un tronc tordu : un tube qui suit une courbe irrégulière, de plus en plus fin. */
const Trunk: React.FC<{ x: number; z: number; seed: number }> = ({ x, z, seed }) => {
  const geo = useMemo(() => {
    const r = (k: string) => random(`trunk-${seed}-${k}`);
    const pts = Array.from({ length: 6 }, (_, i) => {
      const y = i * 1.4;
      return new THREE.Vector3((r(`x${i}`) - 0.5) * 0.7 * (i / 5), y, (r(`z${i}`) - 0.5) * 0.7 * (i / 5));
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    const base = 0.18 + r('w') * 0.16;
    const g = new THREE.TubeGeometry(curve, 24, base, 9, false);
    // Le tube s'affine vers le haut.
    const p = g.attributes.position as THREE.BufferAttribute;
    const c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const t = THREE.MathUtils.clamp(v.y / 7, 0, 1);
      curve.getPointAt(t, c);
      v.sub(c).multiplyScalar(1 - t * 0.65).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, [seed]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} position={[x, -0.1, z]}>
      <meshStandardMaterial color="#1a1411" roughness={0.95} />
    </mesh>
  );
};

/* Racines qui serpentent au sol depuis le pied d'un arbre. */
const Roots: React.FC<{ x: number; z: number; seed: number }> = ({ x, z, seed }) => {
  const geos = useMemo(
    () =>
      Array.from({ length: 4 }, (_, k) => {
        const r = (s: string) => random(`root-${seed}-${k}-${s}`);
        const a = (k / 4) * Math.PI * 2 + r('a');
        const len = 0.9 + r('l') * 1.2;
        const pts = Array.from({ length: 5 }, (_, i) => {
          const t = i / 4;
          return new THREE.Vector3(
            Math.cos(a) * len * t + (r(`j${i}`) - 0.5) * 0.25,
            0.12 * (1 - t) + Math.sin(t * 9 + k) * 0.03,
            Math.sin(a) * len * t + (r(`k${i}`) - 0.5) * 0.25,
          );
        });
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.05 + r('w') * 0.04, 6, false);
      }),
    [seed],
  );
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  return (
    <group position={[x, 0, z]}>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#1f1712" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
};

/* Arbres en cercle autour de la clairière (ouverture vers la caméra). */
const TREES = Array.from({ length: 16 }, (_, i) => {
  const a = -Math.PI * 0.85 + (i / 15) * Math.PI * 1.7 + (random(`ta${i}`) - 0.5) * 0.15;
  const r = 3.2 + random(`tr${i}`) * 3.2;
  return { x: Math.sin(a) * r, z: -Math.cos(a) * r * 0.9 + 0.4, seed: i };
}).filter((t) => !(Math.abs(t.x) < 1.9 && t.z < -1.2)); // place pour le monstre

/* Plantes bioluminescentes : tiges fines + chapeaux lumineux bleus. */
const PLANTS = Array.from({ length: 70 }, (_, i) => {
  const a = random(`pa${i}`) * Math.PI * 2;
  const r = 0.9 + Math.pow(random(`pr${i}`), 0.7) * 4.2;
  return {
    x: Math.sin(a) * r,
    z: Math.cos(a) * r * 0.85 + 0.3,
    h: 0.08 + random(`ph${i}`) * 0.28,
    s: 0.025 + random(`ps${i}`) * 0.035,
    tint: random(`pc${i}`) < 0.8 ? BIOLUM : '#7a5cff',
    seed: i,
  };
}).filter((p) => Math.hypot(p.x, p.z - 0.55) > 0.75); // pas sur le coffre

const Plants: React.FC<{ frame: number }> = ({ frame }) => (
  <group>
    {PLANTS.map((p) => {
      const pulse = 0.7 + 0.3 * Math.sin(frame * 0.06 + p.seed * 1.7);
      return (
        <group key={p.seed} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.h / 2, 0]}>
            <cylinderGeometry args={[0.006, 0.01, p.h, 5]} />
            <meshStandardMaterial color="#123a44" emissive={p.tint} emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[0, p.h, 0]} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[p.s, 12, 8]} />
            <meshStandardMaterial color={p.tint} emissive={p.tint} emissiveIntensity={1.6 * pulse} toneMapped={false} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/* Rochers qui s'élèvent quand la gravité lâche. */
const ROCKS = Array.from({ length: 30 }, (_, i) => {
  const a = random(`ra${i}`) * Math.PI * 2;
  const r = 1.3 + random(`rr${i}`) * 1.3;
  return {
    x: Math.sin(a) * r,
    z: Math.cos(a) * r * 0.85 + 0.3,
    size: 0.06 + random(`rs${i}`) * 0.2,
    rise: 0.6 + random(`ry${i}`) * 2.4,
    delay: random(`rd${i}`) * 30,
    spin: (random(`rsp${i}`) - 0.5) * 0.06,
    seed: i,
  };
}).filter((r) => r.z < 0.2 || Math.abs(r.x) > 1.5); // jamais devant l'objectif

const Rocks: React.FC<{ frame: number }> = ({ frame }) => (
  <group>
    {ROCKS.map((r) => {
      const t = lerpClamp(frame, [KEY.quake + r.delay, KEY.quake + r.delay + 70], [0, 1]);
      const bob = Math.sin(frame * 0.05 + r.seed) * 0.05 * t;
      return (
        <mesh
          key={r.seed}
          position={[r.x, r.size * 0.6 + r.rise * t + bob, r.z]}
          rotation={[frame * r.spin * t + r.seed, frame * r.spin * 0.7 * t, r.seed]}
          scale={r.size}
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#2b2622" roughness={0.9} flatShading />
        </mesh>
      );
    })}
  </group>
);

/* Sol : terre sombre et mousse. */
const Ground: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]}>
    <circleGeometry args={[30, 64]} />
    <meshStandardMaterial color="#0e1210" roughness={0.92} />
  </mesh>
);

export const Forest: React.FC<{ frame: number }> = ({ frame }) => {
  const quake = window01(frame, KEY.quake, KEY.quake + 6, KEY.freeze, KEY.freeze + 1);
  return (
    <group>
      <Ground />
      {TREES.map((t) => (
        <group key={t.seed}>
          <Trunk x={t.x} z={t.z} seed={t.seed} />
          <Roots x={t.x} z={t.z} seed={t.seed} />
        </group>
      ))}
      <Plants frame={frame} />
      <Rocks frame={frame} />
      {/* Lueur bleue diffuse des plantes */}
      <pointLight position={[-1.5, 0.4, 1.2]} color={BIOLUM} intensity={1.2 + quake * 0.5} distance={4} decay={2} />
      <pointLight position={[1.8, 0.4, -0.6]} color={BIOLUM} intensity={1.0} distance={4} decay={2} />
    </group>
  );
};
