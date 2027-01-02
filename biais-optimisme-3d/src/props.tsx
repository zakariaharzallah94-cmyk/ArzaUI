import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Accessoires de « L'aversion à la perte » : la pièce géante (faces écrites dans une texture 3D : le chiffre tourne
 * avec la pièce) et la balance à plateaux géante (fléau qui bascule, plateaux suspendus qui restent horizontaux).
 * Tout est modelé ici, finition « studio premium ».
 */

type V3 = [number, number, number];

export const Gold: React.FC<{ glow?: number }> = ({ glow = 0.12 }) => (
  <meshPhysicalMaterial color="#f2b544" emissive="#f2b544" emissiveIntensity={glow} metalness={0.85} roughness={0.22} clearcoat={1} clearcoatRoughness={0.06} />
);

/** Tige fine entre deux points (suspentes de la balance). */
export const Rod: React.FC<{ a: V3; b: V3; r?: number; glow?: number }> = ({ a, b, r = 0.008, glow }) => {
  const { pos, quat, len } = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    return {
      pos: A.clone().add(B).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
      len: d.length(),
    };
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]);
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[r, r, len, 10]} />
      <Gold glow={glow} />
    </mesh>
  );
};

/**
 * Pièce géante : axe = Z (la face « front » regarde +Z, « back » regarde −Z), rayon r, épaisseur h.
 * Les chiffres sont dans les textures : ils tournent avec la pièce (plus de texte 2D qui flotte).
 */
export const Coin: React.FC<{ r?: number; h?: number; front: THREE.Texture; back: THREE.Texture; glow?: number; light?: number; tint?: string }> = ({ r = 0.16, h = 0.03, front, back, glow = 0.12, light = 0.2, tint = '#ffffff' }) => (
  <group>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[r, r, h, 72, 1, true]} />
      <Gold glow={glow} />
    </mesh>
    <mesh position={[0, 0, h / 2]}>
      <circleGeometry args={[r, 72]} />
      <meshPhysicalMaterial map={front} color={tint} roughness={0.38} metalness={0.2} clearcoat={0.35} clearcoatRoughness={0.3} emissive="#ffffff" emissiveMap={front} emissiveIntensity={light} />
    </mesh>
    {/* dos tourné autour de X : après un retournement (rotation X de π) le texte est à l'endroit */}
    <mesh position={[0, 0, -h / 2]} rotation={[Math.PI, 0, 0]}>
      <circleGeometry args={[r, 72]} />
      <meshPhysicalMaterial map={back} color={tint} roughness={0.38} metalness={0.2} clearcoat={0.35} clearcoatRoughness={0.3} emissive="#ffffff" emissiveMap={back} emissiveIntensity={light} />
    </mesh>
    {[1, -1].map((s) => (
      <mesh key={s} position={[0, 0, (s * h) / 2]}>
        <torusGeometry args={[r * 0.95, h * 0.2, 10, 72]} />
        <Gold glow={glow} />
      </mesh>
    ))}
  </group>
);

/** Plateau : coupe dorée peu profonde, rebord à y = 0 (rayon rim), deux suspentes vers le crochet (0, hang, 0). */
export const Pan: React.FC<{ rim: number; hang: number; glow?: number; tint?: string; children?: React.ReactNode }> = ({ rim, hang, glow, tint, children }) => {
  const R = rim / Math.sin(Math.PI * 0.25);
  return (
    <group>
      <mesh position={[0, R * Math.cos(Math.PI * 0.25), 0]} castShadow receiveShadow>
        <sphereGeometry args={[R, 48, 12, 0, Math.PI * 2, Math.PI * 0.75, Math.PI * 0.25]} />
        <meshPhysicalMaterial color="#f2b544" emissive={tint ?? '#f2b544'} emissiveIntensity={glow ?? 0.12} metalness={0.85} roughness={0.22} clearcoat={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[rim, 0.014, 10, 64]} />
        <Gold glow={glow} />
      </mesh>
      <Rod a={[0, hang, 0]} b={[-rim * 0.98, 0, 0]} />
      <Rod a={[0, hang, 0]} b={[rim * 0.98, 0, 0]} />
      <mesh position={[0, hang, 0]}>
        <torusGeometry args={[0.03, 0.009, 8, 24]} />
        <Gold glow={glow} />
      </mesh>
      {children}
    </group>
  );
};

/**
 * Balance à plateaux géante (repère local : pied à l'origine, fléau le long de X).
 * tilt > 0 : le côté droit (+X, la perte) descend. Les plateaux restent horizontaux.
 */
export const Balance: React.FC<{ tilt: number; arm: number; pivotY: number; hang: number; rim: number; leftGlow?: number; rightGlow?: number; left?: React.ReactNode; right?: React.ReactNode }> = ({
  tilt,
  arm,
  pivotY,
  hang,
  rim,
  leftGlow = 0.12,
  rightGlow = 0.12,
  left,
  right,
}) => {
  const end = (s: 1 | -1): V3 => [s * arm * Math.cos(tilt), pivotY - s * arm * Math.sin(tilt), 0];
  const L = end(-1);
  const R = end(1);
  return (
    <group>
      {/* pied et colonne */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.36, 0.08, 48]} />
        <Gold />
      </mesh>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 0.1, 40]} />
        <Gold />
      </mesh>
      <mesh position={[0, pivotY / 2, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.045, pivotY, 24]} />
        <Gold />
      </mesh>
      {/* fléau qui pivote, pointe de l'aiguille vers le haut */}
      <group position={[0, pivotY, 0]} rotation={[0, 0, -tilt]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.026, arm * 2, 8, 20]} />
          <Gold />
        </mesh>
        <mesh position={[0, 0.17, 0]} castShadow>
          <coneGeometry args={[0.03, 0.3, 16]} />
          <Gold glow={0.2} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * arm, 0, 0]}>
            <sphereGeometry args={[0.042, 24, 16]} />
            <Gold />
          </mesh>
        ))}
      </group>
      <mesh position={[0, pivotY, 0.02]}>
        <sphereGeometry args={[0.06, 32, 20]} />
        <Gold glow={0.2} />
      </mesh>
      {/* plateaux suspendus */}
      <group position={[L[0], L[1] - hang, 0]}>
        <Pan rim={rim} hang={hang} glow={leftGlow} tint="#5ff2c8">
          {left}
        </Pan>
      </group>
      <group position={[R[0], R[1] - hang, 0]}>
        <Pan rim={rim} hang={hang} glow={rightGlow} tint="#ff4d5e">
          {right}
        </Pan>
      </group>
    </group>
  );
};
