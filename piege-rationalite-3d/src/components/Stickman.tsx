import React from 'react';
import * as THREE from 'three';

/*
 * Stickman 3D de la série ARZA : membres en cylindres, tête sphérique noire
 * mate avec un contour lumineux, deux yeux blancs.
 * Bras et jambes sont pilotés par cinématique inverse à 2 segments : on donne
 * la position des mains et des pieds (repère local, le personnage regarde +z),
 * coudes et genoux se placent tout seuls.
 */

export type V = THREE.Vector3;
export const v = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);

const UP = v(0, 1, 0);
const HIP_Y = 0.95;
const SPINE = 0.42;
export const HEAD_R = 0.17;
const ARM = [0.3, 0.28] as const;
const LEG = [0.49, 0.48] as const;

export type Pose = {
  lHand: V;
  rHand: V;
  lFoot?: V;
  rFoot?: V;
  lean?: number; //      buste vers l'avant (rad)
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  /** Regard : décalage horizontal des yeux, −1 (gauche) … +1 (droite). */
  gaze?: number;
  /** 0 = détendu, 1 = sourcils froncés (stress). */
  frown?: number;
  /** 0 = yeux ouverts, 1 = fermés. */
  blink?: number;
};

export type StickmanProps = {
  position: [number, number, number];
  rotY?: number;
  pose: Pose;
  /** Couleur du corps et du contour de la tête. */
  color: string;
  /** Intensité lumineuse du corps (0 = mat). */
  glow: number;
  /** Cordes autour du buste (personnages attachés sur les rails). */
  tied?: boolean;
};

/** Articulation d'un membre à 2 segments (racine S, extrémité T, direction de pliure pole). */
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

const Body: React.FC<{ color: string; glow: number }> = ({ color, glow }) => (
  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={glow > 0.05 ? 0.4 : 0.9} metalness={0} toneMapped={glow < 0.9} />
);

/** Un os : cylindre entre deux points, extrémités arrondies par des sphères. */
const Bone: React.FC<{ a: V; b: V; r: number; color: string; glow: number }> = ({ a, b, r, color, glow }) => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  return (
    <group>
      <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q}>
        <cylinderGeometry args={[r, r, Math.max(len, 0.001), 14]} />
        <Body color={color} glow={glow} />
      </mesh>
      <mesh position={b}>
        <sphereGeometry args={[r, 14, 10]} />
        <Body color={color} glow={glow} />
      </mesh>
    </group>
  );
};

export const Stickman: React.FC<StickmanProps> = ({ position, rotY = 0, pose, color, glow, tied }) => {
  const lean = pose.lean ?? 0;
  const hip = v(0, HIP_Y, 0);
  const spineDir = v(0, 1, 0).applyAxisAngle(v(1, 0, 0), lean);
  const neck = hip.clone().add(spineDir.clone().multiplyScalar(SPINE));
  const shoulderC = hip.clone().add(spineDir.clone().multiplyScalar(SPINE - 0.05));
  const headC = neck.clone().add(spineDir.clone().multiplyScalar(0.05 + HEAD_R));
  const shoulderL = shoulderC.clone().add(v(-0.08, 0, 0));
  const shoulderR = shoulderC.clone().add(v(0.08, 0, 0));
  const armL = solveJoint(shoulderL, pose.lHand, v(-0.6, -0.2, -1), ARM[0], ARM[1]);
  const armR = solveJoint(shoulderR, pose.rHand, v(0.6, -0.2, -1), ARM[0], ARM[1]);
  const hipL = hip.clone().add(v(-0.075, 0, 0));
  const hipR = hip.clone().add(v(0.075, 0, 0));
  const legL = solveJoint(hipL, pose.lFoot ?? v(-0.12, 0.05, 0.02), v(0, 0, 1), LEG[0], LEG[1]);
  const legR = solveJoint(hipR, pose.rFoot ?? v(0.12, 0.05, 0.02), v(0, 0, 1), LEG[0], LEG[1]);

  const R = 0.04;
  const gaze = pose.gaze ?? 0;
  const frown = pose.frown ?? 0;
  const open = 1 - (pose.blink ?? 0) * 0.92;

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Colonne, bras, jambes */}
      <Bone a={hip} b={neck} r={R * 1.15} color={color} glow={glow} />
      <Bone a={shoulderL} b={armL.joint} r={R} color={color} glow={glow} />
      <Bone a={armL.joint} b={armL.end} r={R * 0.95} color={color} glow={glow} />
      <Bone a={shoulderR} b={armR.joint} r={R} color={color} glow={glow} />
      <Bone a={armR.joint} b={armR.end} r={R * 0.95} color={color} glow={glow} />
      <Bone a={hipL} b={legL.joint} r={R * 1.05} color={color} glow={glow} />
      <Bone a={legL.joint} b={legL.end} r={R} color={color} glow={glow} />
      <Bone a={hipR} b={legR.joint} r={R * 1.05} color={color} glow={glow} />
      <Bone a={legR.joint} b={legR.end} r={R} color={color} glow={glow} />
      {/* Mains */}
      {[armL.end, armR.end].map((h, i) => (
        <mesh key={i} position={h}>
          <sphereGeometry args={[0.05, 16, 12]} />
          <Body color={color} glow={glow} />
        </mesh>
      ))}

      {/* Cordes : le personnage est attaché */}
      {tied
        ? [1.02, 1.12, 1.22].map((y) => (
            <mesh key={y} position={[0, y, 0.01]} rotation={[Math.PI / 2 + 0.08, 0, 0]}>
              <torusGeometry args={[0.135, 0.014, 8, 28]} />
              <meshStandardMaterial color="#5a4630" roughness={0.95} />
            </mesh>
          ))
        : null}

      {/* Tête : noire mate, contour lumineux, deux yeux blancs */}
      <group position={headC} rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, pose.headRoll ?? 0]}>
        <mesh>
          <sphereGeometry args={[HEAD_R, 48, 36]} />
          <meshStandardMaterial color="#060607" roughness={0.95} metalness={0} />
        </mesh>
        {/* Contour : coque légèrement plus grande, vue de l'intérieur */}
        <mesh scale={1.075}>
          <sphereGeometry args={[HEAD_R, 48, 36]} />
          <meshBasicMaterial color={color} side={THREE.BackSide} toneMapped={false} transparent opacity={0.35 + Math.min(glow, 1.5) * 0.43} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.062 + gaze * 0.022, 0.02, HEAD_R * 0.9]} rotation={[0, s * 0.33 + gaze * 0.2, 0]}>
            <mesh scale={[0.026, 0.04 * open, 0.014]}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.55} roughness={0.3} />
            </mesh>
            {/* Sourcil : remonte et s'incline quand le personnage est stressé */}
            {frown > 0.01 ? (
              <mesh position={[0, 0.058 - frown * 0.008, 0.008]} rotation={[0, 0, s * (-0.15 - frown * 0.5)]}>
                <boxGeometry args={[0.052, 0.011, 0.01]} />
                <meshBasicMaterial color={color} toneMapped={false} transparent opacity={frown} />
              </mesh>
            ) : null}
          </group>
        ))}
      </group>
    </group>
  );
};
