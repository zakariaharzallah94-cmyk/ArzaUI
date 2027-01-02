import React from 'react';
import { CTA, LEVER, LEVER_RED, LEVER_SCALE, lerp } from '../timeline';

/*
 * Le levier d'aiguillage : socle massif en fonte, manche en acier, poignée
 * rouge. Pendant le CTA, la poignée « respire » en rouge (emissive).
 */

const CastIron: React.FC = () => <meshStandardMaterial color="#1c1e22" roughness={0.55} metalness={0.75} />;

/** Intensité de la pulsation rouge (0 hors CTA). Sert aussi au son. */
export const leverPulse = (frame: number): number => {
  const on = lerp(frame, [CTA.from + 4, CTA.from + 30], [0, 1]);
  return on * (0.55 + 0.45 * Math.sin((frame - CTA.from) * ((Math.PI * 2) / 34) - Math.PI / 2));
};

export const Lever: React.FC<{ frame: number }> = ({ frame }) => {
  const pulse = leverPulse(frame);
  return (
    <group position={LEVER} scale={LEVER_SCALE}>
      {/* Socle */}
      <mesh position={[0, 0.09, 0]}>
        <boxGeometry args={[0.62, 0.18, 0.5]} />
        <CastIron />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.3, 0.3, 0.26]} />
        <CastIron />
      </mesh>
      {[
        [-0.24, 0.18],
        [0.24, 0.18],
        [-0.24, -0.18],
        [0.24, -0.18],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.19, z]}>
          <cylinderGeometry args={[0.03, 0.03, 0.03, 6]} />
          <meshStandardMaterial color="#3a3d44" metalness={0.9} roughness={0.3} />
        </mesh>
      ))}
      {/* Axe */}
      <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.34, 14]} />
        <meshStandardMaterial color="#4a4e57" metalness={0.9} roughness={0.25} />
      </mesh>
      {/* Manche incliné + poignée rouge */}
      <group position={[0, 0.42, 0]} rotation={[0.1, 0, -0.22]}>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.028, 0.034, 0.68, 12]} />
          <meshStandardMaterial color="#7d848f" metalness={0.95} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.74, 0]}>
          <cylinderGeometry args={[0.052, 0.052, 0.2, 16]} />
          <meshStandardMaterial color={LEVER_RED} emissive={LEVER_RED} emissiveIntensity={0.35 + pulse * 2.6} roughness={0.4} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <sphereGeometry args={[0.052, 16, 12]} />
          <meshStandardMaterial color={LEVER_RED} emissive={LEVER_RED} emissiveIntensity={0.35 + pulse * 2.6} roughness={0.4} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.78, 0.05]} color={LEVER_RED} intensity={0.25 + pulse * 2.2} distance={2.4} decay={2} />
      </group>
    </group>
  );
};
