import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';

/*
 * Accessoires de « L'effet d'ancrage » : l'ancre dorée (et sa chaîne), le portant avec UN t-shirt sur cintre et son
 * étiquette de prix, la caisse enregistreuse. Tout est modelé ici (pas de modèle externe), finition « studio premium ».
 */

type V3 = [number, number, number];

export const Gold: React.FC<{ glow?: number }> = ({ glow = 0.12 }) => (
  <meshPhysicalMaterial color="#f2b544" emissive="#f2b544" emissiveIntensity={glow} metalness={0.85} roughness={0.22} clearcoat={1} clearcoatRoughness={0.06} />
);

/** Ancre marine dorée (hauteur ≈ 0,92 m, anneau en haut à y = 0). */
export const Anchor: React.FC<{ glow?: number }> = ({ glow }) => (
  <group>
    {/* anneau */}
    <mesh position={[0, 0, 0]} castShadow>
      <torusGeometry args={[0.075, 0.017, 16, 40]} />
      <Gold glow={glow} />
    </mesh>
    {/* jas (barre transversale) */}
    <mesh position={[0, -0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <capsuleGeometry args={[0.019, 0.34, 8, 16]} />
      <Gold glow={glow} />
    </mesh>
    {/* verge */}
    <mesh position={[0, -0.47, 0]} castShadow>
      <cylinderGeometry args={[0.032, 0.038, 0.72, 24]} />
      <Gold glow={glow} />
    </mesh>
    {/* bras en arc (diamant + deux bras qui remontent) */}
    <mesh position={[0, -0.6, 0]} rotation={[0, 0, Math.PI]} castShadow>
      <torusGeometry args={[0.27, 0.032, 16, 48, Math.PI]} />
      <Gold glow={glow} />
    </mesh>
    {/* pattes (pointes) au bout des bras */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.27, -0.56, 0]} rotation={[0, 0, -s * 0.55]} castShadow>
        <coneGeometry args={[0.07, 0.17, 3]} />
        <Gold glow={glow} />
      </mesh>
    ))}
    <mesh position={[0, -0.87, 0]} castShadow>
      <sphereGeometry args={[0.045, 24, 16]} />
      <Gold glow={glow} />
    </mesh>
  </group>
);

/** Chaîne dorée de a vers b (maillons alternés), avec un léger ventre vers le bas. */
export const Chain: React.FC<{ a: V3; b: V3; sag?: number; link?: number; glow?: number }> = ({ a, b, sag = 0.12, link = 0.07, glow }) => {
  const links = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const n = Math.max(2, Math.round(len / (link * 0.78)));
    const out: { p: THREE.Vector3; q: THREE.Quaternion }[] = [];
    const pt = (t: number) => A.clone().lerp(B, t).add(new THREE.Vector3(0, -sag * Math.sin(Math.PI * t), 0));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const p = pt(t);
      const d = pt(Math.min(t + 0.01, 1)).sub(pt(Math.max(t - 0.01, 0))).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d);
      if (i % 2) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
      out.push({ p, q });
    }
    return out;
  }, [a[0], a[1], a[2], b[0], b[1], b[2], sag, link]);
  return (
    <>
      {links.map((l, i) => (
        <mesh key={i} position={l.p} quaternion={l.q} scale={[1.45, 1, 1]} castShadow>
          <torusGeometry args={[link * 0.36, link * 0.1, 10, 24]} />
          <Gold glow={glow} />
        </mesh>
      ))}
    </>
  );
};

/** Silhouette de t-shirt (extrudée, bords arrondis), largeur ≈ 0,56 m, encolure en haut à y = 0. */
const useTeeGeometry = () =>
  useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.07, 0);
    s.quadraticCurveTo(0, -0.07, 0.07, 0); // encolure
    s.lineTo(0.17, -0.015);
    s.lineTo(0.29, -0.09); // épaule -> manche
    s.lineTo(0.25, -0.2);
    s.lineTo(0.18, -0.16);
    s.lineTo(0.18, -0.62); // flanc
    s.quadraticCurveTo(0, -0.64, -0.18, -0.62);
    s.lineTo(-0.18, -0.16);
    s.lineTo(-0.25, -0.2);
    s.lineTo(-0.29, -0.09);
    s.lineTo(-0.17, -0.015);
    s.lineTo(-0.07, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4, curveSegments: 16 });
    g.translate(0, 0, -0.015);
    return g;
  }, []);

/** Portant chromé avec un seul t-shirt sur cintre et une étiquette qui pend (le prix est écrit en 2D). */
export const Rack: React.FC<{ tee: string; tagSwing?: number; tagGlow?: number }> = ({ tee, tagSwing = 0, tagGlow = 0 }) => {
  const g = useTeeGeometry();
  return (
    <group>
      {[-0.55, 0.55].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 1.6, 16]} />
            <meshPhysicalMaterial color="#dfe4f2" metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh position={[x, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.025, 24]} />
            <meshPhysicalMaterial color="#c9cfe0" metalness={0.9} roughness={0.25} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.6, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 1.12, 16]} />
        <meshPhysicalMaterial color="#dfe4f2" metalness={0.9} roughness={0.18} />
      </mesh>
      {/* cintre */}
      <mesh position={[0, 1.555, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.035, 0.006, 8, 24, Math.PI * 1.4]} />
        <meshPhysicalMaterial color="#e8d7b8" metalness={0.3} roughness={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.12, 1.47, 0]} rotation={[0, 0, s * 1.08]}>
          <capsuleGeometry args={[0.012, 0.26, 6, 12]} />
          <meshPhysicalMaterial color="#e8d7b8" roughness={0.45} />
        </mesh>
      ))}
      {/* le t-shirt */}
      <mesh geometry={g} position={[0, 1.5, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={tee} roughness={0.75} sheen={0.8} sheenRoughness={0.5} sheenColor="#ffffff" />
      </mesh>
      {/* étiquette (carte crème au bout d'un fil, sous la manche droite) */}
      <group position={[0.27, 1.32, 0.05]} rotation={[0, 0, 0.12 + tagSwing]}>
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.0025, 0.0025, 0.1, 6]} />
          <meshStandardMaterial color="#3a3a3a" />
        </mesh>
        <RoundedBox args={[0.13, 0.17, 0.006]} radius={0.012} smoothness={3} position={[0, -0.18, 0]} castShadow>
          <meshPhysicalMaterial color="#fff6e0" emissive="#f2b544" emissiveIntensity={tagGlow} roughness={0.6} />
        </RoundedBox>
      </group>
    </group>
  );
};

/** Caisse enregistreuse rétro (le chiffre de l'écran est en 2D). */
export const Register: React.FC<{ accent: string }> = ({ accent }) => (
  <group>
    <RoundedBox args={[0.5, 0.2, 0.42]} radius={0.04} smoothness={4} position={[0, 0.1, 0]} castShadow>
      <meshPhysicalMaterial color={accent} roughness={0.35} clearcoat={0.8} />
    </RoundedBox>
    <RoundedBox args={[0.46, 0.12, 0.26]} radius={0.03} smoothness={4} position={[0, 0.24, 0.04]} rotation={[-0.35, 0, 0]} castShadow>
      <meshPhysicalMaterial color="#f4ead8" roughness={0.5} />
    </RoundedBox>
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} position={[-0.15 + (i % 4) * 0.1, 0.3 - Math.floor(i / 4) * 0.02, 0.1 - Math.floor(i / 4) * 0.055]} rotation={[-0.35, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.02, 16]} />
        <meshPhysicalMaterial color="#26305a" roughness={0.4} clearcoat={1} />
      </mesh>
    ))}
    <RoundedBox args={[0.3, 0.16, 0.04]} radius={0.02} smoothness={3} position={[0, 0.42, -0.12]} castShadow>
      <meshPhysicalMaterial color="#1a1f3d" roughness={0.3} clearcoat={1} />
    </RoundedBox>
    <mesh position={[0, 0.42, -0.098]}>
      <planeGeometry args={[0.26, 0.11]} />
      <meshStandardMaterial color="#0b3b2c" emissive="#36e0a0" emissiveIntensity={0.25} />
    </mesh>
  </group>
);
