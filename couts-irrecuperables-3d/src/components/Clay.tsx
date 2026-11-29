import React, { useMemo } from 'react';
import * as THREE from 'three';
import { random } from 'remotion';

/*
 * Personnage 3D lisse « pâte à modeler » : formes rondes et épaisses,
 * matière mate. Bras et jambes en cinématique inverse à 2 segments : on donne
 * la position des mains et des pieds (repère local, le personnage regarde +z).
 */

export type V = THREE.Vector3;
export const v = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

export type ClayPose = {
  lHand: V;
  rHand: V;
  lFoot?: V;
  rFoot?: V;
  lean?: number;
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  /** Regard (pupilles) : x −1…1 (gauche/droite), y −1…1 (bas/haut). */
  gaze?: [number, number];
  eyeWide?: number; //   0…1
  frown?: number; //     0…1 sourcils inquiets
  smile?: number; //     −1 (bouche crispée) … 1 (sourire)
  mouthOpen?: number; // 0…1
  breathe?: number; //   gonflement du buste
  blink?: number;
};

export type ClayProps = {
  position: [number, number, number];
  rotY?: number;
  pose: ClayPose;
  skin: string;
  shirt: string;
  pants?: string;
  /** Tache rouge sur le t-shirt : 0 = rien, 1 = taille finale. */
  stain?: number;
  /** Téléphone tenu dans la main droite, écran allumé. */
  phone?: boolean;
  /** Lueur de l'écran du téléphone (0…1). */
  phoneGlow?: number;
  /** Hauteur du bassin (0,9 debout, ~0,55 assis). */
  hipY?: number;
  /** Matière plus lisse (reflets de contour plus marqués). */
  sheen?: boolean;
  /** Objet attaché à la tête (suit ses rotations), ex. le cerveau. */
  headExtra?: React.ReactNode;
};

const solveJoint = (S: V, T: V, pole: V, l1: number, l2: number): { joint: V; end: V } => {
  const toT = T.clone().sub(S);
  const d = THREE.MathUtils.clamp(toT.length(), 0.05, l1 + l2 - 0.002);
  const dir = toT.normalize();
  const end = S.clone().add(dir.clone().multiplyScalar(d));
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
  const p = S.clone().add(dir.clone().multiplyScalar(a));
  const bend = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (bend.lengthSq() < 1e-6) bend.set(0, 0, 1);
  return { joint: p.add(bend.normalize().multiplyScalar(h)), end };
};

/* Pâte à modeler « haut de gamme » : mate, avec un léger reflet satiné (sheen) sur les contours. */
const Clay: React.FC<{ color: string }> = ({ color }) => (
  <meshPhysicalMaterial color={color} roughness={0.62} metalness={0} sheen={0.55} sheenRoughness={0.45} sheenColor="#ffffff" clearcoat={0.06} clearcoatRoughness={0.6} />
);

/** Segment arrondi (capsule) entre deux points. */
const Limb: React.FC<{ a: V; b: V; r: number; color: string }> = ({ a, b, r, color }) => {
  const dir = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q}>
      <capsuleGeometry args={[r, Math.max(dir.length(), 0.001), 10, 20]} />
      <Clay color={color} />
    </mesh>
  );
};

/** Tache irrégulière (forme fixe, tirée d'une graine). */
const useStainShape = () =>
  useMemo(() => {
    const shape = new THREE.Shape();
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 1 + (random(`stain-${i % n}`) - 0.5) * 0.55;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * 0.85;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    return new THREE.ShapeGeometry(shape);
  }, []);

const HIP_Y = 0.9;
const ARM = [0.27, 0.26] as const;
const LEG = [0.43, 0.42] as const;

export const ClayPerson: React.FC<ClayProps> = ({ position, rotY = 0, pose, skin, shirt, pants = '#2a2c33', stain = 0, phone, phoneGlow = 1, hipY = HIP_Y, sheen, headExtra }) => {
  void sheen;
  const stainGeo = useStainShape();
  const lean = pose.lean ?? 0;
  const breathe = pose.breathe ?? 0;
  const hip = v(0, hipY, 0);
  const spine = v(0, 1, 0).applyAxisAngle(v(1, 0, 0), lean);
  const chest = hip.clone().add(spine.clone().multiplyScalar(0.36));
  const neck = hip.clone().add(spine.clone().multiplyScalar(0.55));
  const headC = hip.clone().add(spine.clone().multiplyScalar(0.8));
  const shoulderL = chest.clone().add(v(-0.21, 0.08, 0));
  const shoulderR = chest.clone().add(v(0.21, 0.08, 0));
  const armL = solveJoint(shoulderL, pose.lHand, v(-0.5, -0.3, -1), ARM[0], ARM[1]);
  const armR = solveJoint(shoulderR, pose.rHand, v(0.5, -0.3, -1), ARM[0], ARM[1]);
  const hipL = hip.clone().add(v(-0.1, 0, 0));
  const hipR = hip.clone().add(v(0.1, 0, 0));
  const legL = solveJoint(hipL, pose.lFoot ?? v(-0.11, 0.07, 0.02), v(0, 0, 1), LEG[0], LEG[1]);
  const legR = solveJoint(hipR, pose.rFoot ?? v(0.11, 0.07, 0.02), v(0, 0, 1), LEG[0], LEG[1]);

  const wide = pose.eyeWide ?? 0;
  const open = 1 - (pose.blink ?? 0) * 0.9;
  const [gx, gy] = pose.gaze ?? [0, 0];
  const frown = pose.frown ?? 0;
  const smile = pose.smile ?? 0;
  const mouthOpen = pose.mouthOpen ?? 0;
  const phoneAt = armR.end.clone().add(armR.end.clone().sub(armR.joint).normalize().multiplyScalar(0.07));

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Jambes + chaussures */}
      <Limb a={hipL} b={legL.joint} r={0.085} color={pants} />
      <Limb a={legL.joint} b={legL.end} r={0.078} color={pants} />
      <Limb a={hipR} b={legR.joint} r={0.085} color={pants} />
      <Limb a={legR.joint} b={legR.end} r={0.078} color={pants} />
      {[legL.end, legR.end].map((f, i) => (
        <mesh key={i} position={[f.x, f.y - 0.015, f.z + 0.05]} scale={[1, 0.6, 1.5]}>
          <sphereGeometry args={[0.09, 20, 14]} />
          <Clay color="#1a1b1f" />
        </mesh>
      ))}

      {/* Buste : t-shirt (capsule épaisse) */}
      <group position={hip.clone().add(spine.clone().multiplyScalar(0.3))} rotation={[lean, 0, 0]} scale={[1 + breathe * 0.06, 1, 1 + breathe * 0.1]}>
        <mesh scale={[1, 1, 0.78]}>
          <capsuleGeometry args={[0.21, 0.34, 10, 24]} />
          <Clay color={shirt} />
        </mesh>
        {/* La tache, posée sur le devant du t-shirt */}
        {stain > 0.001 ? (
          <mesh geometry={stainGeo} position={[0.05, 0.07, 0.166]} rotation={[-0.08, 0.12, 0.4]} scale={0.042 * stain}>
            <meshStandardMaterial color="#c4161f" roughness={0.55} />
          </mesh>
        ) : null}
      </group>

      {/* Bras + mains */}
      <Limb a={shoulderL} b={armL.joint} r={0.068} color={shirt} />
      <Limb a={armL.joint} b={armL.end} r={0.062} color={skin} />
      <Limb a={shoulderR} b={armR.joint} r={0.068} color={shirt} />
      <Limb a={armR.joint} b={armR.end} r={0.062} color={skin} />
      {[armL.end, armR.end].map((h, i) => (
        <mesh key={i} position={h}>
          <sphereGeometry args={[0.072, 20, 16]} />
          <Clay color={skin} />
        </mesh>
      ))}
      {phone ? (
        <group position={phoneAt} rotation={[-0.9, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.085, 0.16, 0.014]} />
            <meshStandardMaterial color="#121317" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.0075]}>
            <planeGeometry args={[0.072, 0.142]} />
            <meshStandardMaterial color="#cfe4ff" emissive="#9fc8ff" emissiveIntensity={1.4 * phoneGlow} toneMapped={false} />
          </mesh>
        </group>
      ) : null}

      {/* Cou + tête */}
      <Limb a={neck.clone().add(v(0, -0.06, 0))} b={headC.clone().add(v(0, -0.12, 0))} r={0.07} color={skin} />
      <group position={headC} rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, pose.headRoll ?? 0]}>
        <mesh scale={[1, 0.95, 0.95]}>
          <sphereGeometry args={[0.21, 64, 48]} />
          <Clay color={skin} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.075, 0.03, 0.18]} rotation={[0, s * 0.3, 0]}>
            <mesh scale={[0.042 * (1 + wide * 0.35), 0.05 * open * (1 + wide * 0.4), 0.02]}>
              <sphereGeometry args={[1, 18, 14]} />
              <meshStandardMaterial color="#ffffff" roughness={0.35} />
            </mesh>
            <mesh position={[gx * 0.015, gy * 0.016, 0.017]} scale={[0.02 * (1 - wide * 0.25), 0.024 * open * (1 - wide * 0.2), 0.01]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color="#111114" roughness={0.3} />
            </mesh>
            {/* Sourcil */}
            <mesh position={[0, 0.07 + frown * 0.012 + wide * 0.012, 0.012]} rotation={[0, 0, s * (frown * 0.45 - 0.05)]}>
              <capsuleGeometry args={[0.011, 0.045, 4, 8]} />
              <Clay color="#3a2b25" />
            </mesh>
          </group>
        ))}
        {headExtra}
        {/* Bouche : crispée, ouverte ou souriante */}
        {mouthOpen > 0.05 ? (
          <mesh position={[0, -0.085, 0.188]} scale={[0.035, 0.012 + mouthOpen * 0.03, 0.015]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#3b1515" roughness={0.6} />
          </mesh>
        ) : (
          <mesh position={[0, -0.075 - smile * 0.008, 0.19]} rotation={[0, 0, smile >= 0 ? Math.PI : 0]} scale={[1, 0.45 + Math.abs(smile) * 0.4, 1]}>
            <torusGeometry args={[0.032, 0.009, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#3b1515" roughness={0.6} />
          </mesh>
        )}
      </group>
    </group>
  );
};

/* Gouttes de sueur qui perlent et tombent, en boucle (positions relatives à la tête). */
export const Sweat: React.FC<{ frame: number; amount: number; at: [number, number, number]; rotY?: number }> = ({ frame, amount, at, rotY = 0 }) => {
  if (amount <= 0.01) return null;
  return (
    <group position={at} rotation={[0, rotY, 0]}>
      {[0, 1, 2].map((i) => {
        const period = 30;
        const t = ((frame + i * 10) % period) / period;
        const side = i % 2 === 0 ? 1 : -1;
        const s = Math.min(t * 5, 1) * (1 - Math.max(t - 0.75, 0) * 4) * amount;
        return (
          <group key={i} position={[side * (0.2 + i * 0.012), 0.07 - t * t * 0.32, 0.09]} scale={s}>
            <mesh>
              <sphereGeometry args={[0.024, 16, 12]} />
              <meshPhysicalMaterial color="#d6f3ff" roughness={0} clearcoat={1} transmission={0.4} thickness={0.1} />
            </mesh>
            <mesh position={[0, 0.028, 0]}>
              <coneGeometry args={[0.0225, 0.038, 16]} />
              <meshPhysicalMaterial color="#d6f3ff" roughness={0} clearcoat={1} transmission={0.4} thickness={0.1} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
