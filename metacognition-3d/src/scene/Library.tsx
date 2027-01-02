import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { random } from 'remotion';

/*
 * Décor : bibliothèque minimaliste dans un bureau d'étude, ambiance tamisée.
 * Tout est en primitives : murs, étagères, livres (instanciés), bureau, lampe.
 */

const BOOK_COLORS = ['#6b2b25', '#22324a', '#4d5530', '#b08a3e', '#d8cdb4', '#4a3426', '#7a5a3a', '#2f2a2a'];

const Books: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);

  const books = useMemo(() => {
    const out: Array<{ x: number; y: number; z: number; w: number; h: number; d: number; tilt: number; color: string }> = [];
    const rows = [0.42, 0.86, 1.3, 1.74, 2.18, 2.62, 3.06];
    rows.forEach((shelfY, r) => {
      let x = -1.55;
      let i = 0;
      while (x < 1.55) {
        const seed = `book-${r}-${i}`;
        const w = 0.03 + random(`${seed}-w`) * 0.05;
        const h = 0.22 + random(`${seed}-h`) * 0.14;
        // Quelques trous et livres penchés, pour un rangement crédible.
        if (random(`${seed}-gap`) < 0.07) {
          x += 0.12 + random(`${seed}-g`) * 0.2;
          i++;
          continue;
        }
        const tilt = random(`${seed}-t`) < 0.06 ? 0.22 : 0;
        out.push({
          x: x + w / 2,
          y: shelfY + h / 2 + 0.02,
          z: -1.9 + random(`${seed}-z`) * 0.04,
          w,
          h,
          d: 0.2 + random(`${seed}-d`) * 0.06,
          tilt,
          color: BOOK_COLORS[Math.floor(random(`${seed}-c`) * BOOK_COLORS.length)],
        });
        x += w + 0.004;
        i++;
      }
    });
    return out;
  }, []);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    books.forEach((b, i) => {
      q.setFromEuler(new THREE.Euler(0, 0, b.tilt));
      m.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.w, b.h, b.d));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(b.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [books]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, books.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.75} metalness={0} />
    </instancedMesh>
  );
};

const Shelves: React.FC = () => {
  const wood = '#3a2a1e';
  const rows = [0.4, 0.84, 1.28, 1.72, 2.16, 2.6, 3.04, 3.48];
  return (
    <group>
      {rows.map((y) => (
        <mesh key={y} position={[0, y, -1.88]}>
          <boxGeometry args={[3.3, 0.035, 0.34]} />
          <meshStandardMaterial color={wood} roughness={0.6} />
        </mesh>
      ))}
      {[-1.62, -0.55, 0.55, 1.62].map((x) => (
        <mesh key={x} position={[x, 1.8, -1.88]}>
          <boxGeometry args={[0.05, 3.6, 0.34]} />
          <meshStandardMaterial color={wood} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 1.8, -2.06]}>
        <boxGeometry args={[3.3, 3.6, 0.02]} />
        <meshStandardMaterial color="#22180f" roughness={0.9} />
      </mesh>
    </group>
  );
};

const Desk: React.FC = () => {
  const top = '#5b3b24';
  return (
    <group>
      {/* Plateau verni : reflets doux de la lampe */}
      <mesh position={[0, 0.93, 0.5]}>
        <boxGeometry args={[1.9, 0.05, 0.8]} />
        <meshPhysicalMaterial color={top} roughness={0.32} clearcoat={0.6} clearcoatRoughness={0.25} />
      </mesh>
      {/* Panneau avant (cache les jambes) */}
      <mesh position={[0, 0.58, 0.88]}>
        <boxGeometry args={[1.86, 0.66, 0.03]} />
        <meshStandardMaterial color="#4a2f1c" roughness={0.55} />
      </mesh>
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 0.46, 0.5]}>
          <boxGeometry args={[0.05, 0.9, 0.76]} />
          <meshStandardMaterial color="#4a2f1c" roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
};

export const DeskLamp: React.FC<{ glow: number }> = ({ glow }) => (
  <group position={[0.62, 0.955, 0.38]}>
    <mesh position={[0, 0.01, 0]}>
      <cylinderGeometry args={[0.09, 0.1, 0.02, 32]} />
      <meshStandardMaterial color="#1c1c1c" metalness={0.8} roughness={0.25} />
    </mesh>
    <mesh position={[-0.04, 0.24, 0]} rotation={[0, 0, 0.18]}>
      <cylinderGeometry args={[0.012, 0.012, 0.48, 12]} />
      <meshStandardMaterial color="#1c1c1c" metalness={0.8} roughness={0.25} />
    </mesh>
    <group position={[-0.14, 0.47, 0.05]} rotation={[0.35, 0, 0.75]}>
      <mesh>
        <coneGeometry args={[0.11, 0.17, 32, 1, true]} />
        <meshStandardMaterial color="#b58a4a" metalness={0.9} roughness={0.2} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.05, 0]}>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshStandardMaterial color="#fff2d6" emissive="#ffcf8a" emissiveIntensity={4 * glow} toneMapped={false} />
      </mesh>
    </group>
    <pointLight position={[-0.2, 0.36, 0.1]} color="#ffb067" intensity={2.2 * glow} distance={5} decay={2} />
  </group>
);

const DeskProps: React.FC = () => (
  <group>
    {/* Pile de livres */}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[-0.62, 0.975 + i * 0.045, 0.45]} rotation={[0, 0.25 - i * 0.18, 0]}>
        <boxGeometry args={[0.28, 0.04, 0.2]} />
        <meshStandardMaterial color={['#6b2b25', '#22324a', '#b08a3e'][i]} roughness={0.7} />
      </mesh>
    ))}
    {/* Tasse en céramique émaillée (reflets) */}
    <mesh position={[-0.6, 1.17, 0.47]}>
      <cylinderGeometry args={[0.045, 0.04, 0.1, 32]} />
      <meshPhysicalMaterial color="#e9e4da" roughness={0.12} clearcoat={1} />
    </mesh>
  </group>
);

const Chair: React.FC = () => (
  <group position={[0, 0, -0.3]}>
    <mesh position={[0, 0.55, 0.18]}>
      <boxGeometry args={[0.55, 0.06, 0.5]} />
      <meshPhysicalMaterial color="#2b1a12" roughness={0.45} clearcoat={0.4} />
    </mesh>
    <mesh position={[0, 0.98, -0.04]} rotation={[-0.08, 0, 0]}>
      <boxGeometry args={[0.56, 0.78, 0.06]} />
      <meshPhysicalMaterial color="#2b1a12" roughness={0.45} clearcoat={0.4} />
    </mesh>
  </group>
);

export const Library: React.FC<{ lampGlow: number }> = ({ lampGlow }) => (
  <group>
    {/* Sol en parquet sombre, légèrement réfléchissant */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[14, 14]} />
      <meshStandardMaterial color="#20150e" roughness={0.42} metalness={0.05} />
    </mesh>
    <mesh position={[0, 3, -2.1]}>
      <planeGeometry args={[14, 8]} />
      <meshStandardMaterial color="#1a120c" roughness={0.95} />
    </mesh>
    <Shelves />
    <Books />
    <Chair />
    <Desk />
    <DeskProps />
    <DeskLamp glow={lampGlow} />
  </group>
);
