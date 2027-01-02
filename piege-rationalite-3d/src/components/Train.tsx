import React, { useMemo } from 'react';
import * as THREE from 'three';
import { KEY, lerp, trainZ, worldTime } from '../timeline';

/*
 * Train stylisé low-poly (locomotive), avec un phare blanc puissant.
 * Il arrive du fond sur l'axe central ; sa position vient de trainZ(frame),
 * qui suit l'horloge du monde (il se fige pendant l'arrêt du temps).
 */

const Iron: React.FC<{ color?: string }> = ({ color = '#16181c' }) => <meshStandardMaterial color={color} roughness={0.6} metalness={0.5} flatShading />;

export const Train: React.FC<{ frame: number }> = ({ frame }) => {
  const z = trainZ(frame);
  const t = worldTime(frame);
  const on = lerp(frame, [KEY.headlightOn, KEY.headlightOn + 14], [0, 1]);
  const wheel = -t * 0.35;
  // Faisceau du phare : cône dégradé, additif.
  const beam = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 128;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(1, '#000');
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  }, []);

  return (
    <group position={[0, 0, z]}>
      {/* Châssis + chaudière + cabine + cheminée */}
      <mesh position={[0, 0.62, -1.6]}>
        <boxGeometry args={[1.25, 0.34, 4.6]} />
        <Iron />
      </mesh>
      <mesh position={[0, 1.45, -0.9]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 3.0, 8]} />
        <Iron color="#1b1e23" />
      </mesh>
      <mesh position={[0, 1.75, -3.0]}>
        <boxGeometry args={[1.35, 1.9, 1.5]} />
        <Iron color="#14161a" />
      </mesh>
      <mesh position={[0, 2.78, -3.0]}>
        <boxGeometry args={[1.55, 0.14, 1.8]} />
        <Iron />
      </mesh>
      <mesh position={[0, 2.35, 0.1]}>
        <cylinderGeometry args={[0.2, 0.15, 0.7, 7]} />
        <Iron />
      </mesh>
      {/* Chasse-pierres */}
      <mesh position={[0, 0.38, 0.95]} rotation={[0.6, 0, 0]}>
        <boxGeometry args={[1.25, 0.08, 0.75]} />
        <Iron color="#22252b" />
      </mesh>
      {/* Roues */}
      {[-0.4, -1.5, -2.6, -3.5].map((wz) =>
        [-1, 1].map((s) => (
          <mesh key={`${wz}${s}`} position={[s * 0.52, 0.42, wz]} rotation={[wheel, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.42, 0.42, 0.1, 10]} />
            <Iron color="#0f1013" />
          </mesh>
        )),
      )}
      {/* Fenêtres de cabine (faible lueur chaude) */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.3, 2.1, -2.24]}>
          <planeGeometry args={[0.36, 0.42]} />
          <meshStandardMaterial color="#ffcf8a" emissive="#ffb45a" emissiveIntensity={0.5 * on} />
        </mesh>
      ))}

      {/* Phare */}
      <mesh position={[0, 1.5, 0.63]}>
        <cylinderGeometry args={[0.3, 0.3, 0.12, 12]} />
        <Iron color="#2a2d33" />
      </mesh>
      <mesh position={[0, 1.5, 0.7]}>
        <sphereGeometry args={[0.3, 16, 12]} />
        <meshStandardMaterial color="#ffffff" emissive="#f4f8ff" emissiveIntensity={on * 6} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 1.25, 9.2]} rotation={[-Math.PI / 2 - 0.03, 0, 0]}>
        <coneGeometry args={[2.6, 17, 24, 1, true]} />
        <meshBasicMaterial color="#dfe9ff" alphaMap={beam} transparent opacity={0.11 * on} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
      </mesh>
      <pointLight position={[0, 1.5, 2.2]} color="#eaf1ff" intensity={on * 60} distance={34} decay={1.7} />
    </group>
  );
};
