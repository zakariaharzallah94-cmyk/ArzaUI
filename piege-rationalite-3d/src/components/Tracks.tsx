import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { BRANCH_X, SWITCH_Z } from '../timeline';

/*
 * Les voies : une ligne droite qui arrive du fond, un aiguillage, puis deux
 * voies qui s'écartent vers nous. Rails métalliques, traverses en bois sombre.
 */

const GAUGE = 0.42; // demi-écartement des rails
const p = (x: number, z: number) => new THREE.Vector3(x, 0, z);

const MAIN = new THREE.CatmullRomCurve3([p(0, -95), p(0, -50), p(0, -20), p(0, SWITCH_Z)]);
const branch = (s: number) =>
  new THREE.CatmullRomCurve3([p(0, SWITCH_Z), p(s * 0.14, SWITCH_Z + 1.0), p(s * 0.55, SWITCH_Z + 1.9), p(s * 0.98, SWITCH_Z + 2.7), p(s * BRANCH_X, SWITCH_Z + 3.5), p(s * BRANCH_X, 6), p(s * BRANCH_X, 18)]);
export const LEFT = branch(-1);
export const RIGHT = branch(1);

/** Un rail : tube qui suit la courbe, décalé latéralement. */
const railGeometry = (curve: THREE.Curve<THREE.Vector3>, offset: number, segments: number) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pos = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const side = new THREE.Vector3(tan.z, 0, -tan.x).normalize();
    pts.push(pos.add(side.multiplyScalar(offset)).setY(0.115));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segments * 2, 0.032, 6, false);
};

const Line: React.FC<{ curve: THREE.Curve<THREE.Vector3>; segments: number; spacing: number }> = ({ curve, segments, spacing }) => {
  const rails = useMemo(() => [railGeometry(curve, GAUGE, segments), railGeometry(curve, -GAUGE, segments)], [curve, segments]);
  useEffect(() => () => rails.forEach((g) => g.dispose()), [rails]);
  const sleepers = useMemo(() => {
    const n = Math.floor(curve.getLength() / spacing);
    return Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      const pos = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      return { pos, rot: Math.atan2(tan.x, tan.z) };
    });
  }, [curve, spacing]);
  return (
    <group>
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#aeb8c4" metalness={0.85} roughness={0.3} envMapIntensity={1.4} />
        </mesh>
      ))}
      {sleepers.map((s, i) => (
        <mesh key={i} position={[s.pos.x, 0.045, s.pos.z]} rotation={[0, s.rot, 0]}>
          <boxGeometry args={[1.25, 0.08, 0.19]} />
          <meshStandardMaterial color="#3a2a1d" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
};

export const Tracks: React.FC = () => (
  <group>
    {/* Sol : ballast sombre */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -30]}>
      <planeGeometry args={[140, 160]} />
      <meshStandardMaterial color="#1b1e23" roughness={0.97} />
    </mesh>
    <Line curve={MAIN} segments={40} spacing={0.62} />
    <Line curve={LEFT} segments={60} spacing={0.62} />
    <Line curve={RIGHT} segments={60} spacing={0.62} />
  </group>
);
