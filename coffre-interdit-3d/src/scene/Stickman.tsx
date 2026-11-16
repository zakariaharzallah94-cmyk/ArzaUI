import React from 'react';
import * as THREE from 'three';

/*
 * Stickman 3D générique.
 * Squelette simple (bassin, colonne, tête, 2 bras et 2 jambes) piloté par
 * cinématique inverse à 2 segments : on anime seulement les mains et les
 * pieds (en coordonnées locales du personnage), coudes et genoux se placent
 * tout seuls. Le personnage regarde vers +z.
 */

export type V = THREE.Vector3;
export const v = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);

const UP = v(0, 1, 0);
const HIP_Y = 0.95;
const SPINE = 0.42;
const HEAD_R = 0.17;
const ARM = [0.3, 0.28] as const;
const LEG = [0.49, 0.48] as const;

export type Look = 'somn' | 'hero' | 'angry' | 'tom';

export type Pose = {
  rotY?: number;
  lean?: number; //   inclinaison du buste vers l'avant (rad)
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  chest?: number; //  1 = normal, >1 = grande inspiration
  lHand: V;
  rHand: V;
  lFoot?: V;
  rFoot?: V;
  mouth?: number; //  0 fermée -> 1 grande ouverte (cri)
  glow?: number; //   intensité du halo (Héros)
  anger?: number; //  0..1 teinte de colère (personnage en colère)
  blink?: number; //  0 ouvert -> 1 fermé
  shake?: number; //  tremblement de colère
  eyeWide?: number; // 0..1 yeux écarquillés (panique)
  eyeGlow?: number; // 0..1 yeux qui brillent d'un bleu électrique
  fingerL?: number; // 0..1 index tendu (pointe du doigt)
  fingerR?: number;
};

/** Coude / genou d'un membre à 2 segments (racine S, extrémité T, direction de pliure pole). */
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

type Mat = { color: string; emissive: string; emissiveIntensity: number; roughness: number; metalness: number; toneMapped: boolean };

const materialFor = (look: Look, glow: number, anger: number): Mat => {
  if (look === 'hero') {
    return { color: '#eafcff', emissive: '#37e6ff', emissiveIntensity: glow, roughness: 0.3, metalness: 0, toneMapped: false };
  }
  if (look === 'tom') {
    return { color: '#ffe3cc', emissive: '#ff8a3d', emissiveIntensity: 0.18 + glow * 0.12, roughness: 0.35, metalness: 0, toneMapped: true };
  }
  if (look === 'angry') {
    return { color: '#7a231c', emissive: '#ff2d17', emissiveIntensity: 0.15 + anger * 0.55, roughness: 0.55, metalness: 0, toneMapped: true };
  }
  return { color: '#7b7b7b', emissive: '#000000', emissiveIntensity: 0, roughness: 0.92, metalness: 0, toneMapped: true };
};

const BodyMaterial: React.FC<{ m: Mat }> = ({ m }) => <meshStandardMaterial {...m} />;

const Bone: React.FC<{ a: V; b: V; r: number; m: Mat }> = ({ a, b, r, m }) => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q}>
      <capsuleGeometry args={[r, Math.max(len, 0.001), 6, 14]} />
      <BodyMaterial m={m} />
    </mesh>
  );
};

/** Bandeau noir satiné : lift = 0 sur les yeux, 1 remonté sur le front. */
export const Blindfold: React.FC<{ onForehead?: boolean; lift?: number; flutter: number }> = ({ onForehead, lift, flutter }) => {
  const l = lift ?? (onForehead ? 1 : 0);
  const mix = (a: number, b: number) => a + (b - a) * l;
  return (
    <group position={[0, mix(0.02, 0.085), 0]} rotation={[mix(0.05, -0.32), 0, 0]}>
      <mesh>
        <cylinderGeometry args={[mix(0.176, 0.158), mix(0.176, 0.165), 0.075, 48, 1, true]} />
        <meshPhysicalMaterial color="#0b0b0d" roughness={0.32} clearcoat={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Nœud + pans qui flottent derrière la tête */}
      <mesh position={[0, 0, mix(-0.18, -0.165)]}>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshPhysicalMaterial color="#0b0b0d" roughness={0.32} clearcoat={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.03, -0.07, mix(-0.19, -0.17) - 0.02]} rotation={[0.35 + Math.sin(flutter + s) * 0.12, 0, s * 0.25]}>
          <boxGeometry args={[0.035, 0.14, 0.006]} />
          <meshPhysicalMaterial color="#0b0b0d" roughness={0.32} clearcoat={0.6} />
        </mesh>
      ))}
    </group>
  );
};

export type StickmanProps = {
  look: Look;
  position: [number, number, number];
  pose: Pose;
  band?: 'eyes' | 'forehead' | null;
  /** Bandeau soulevé : 0 = sur les yeux, 1 = sur le front (remplace band si fourni). */
  bandLift?: number;
  frame: number;
  scale?: number;
};

export const Stickman: React.FC<StickmanProps> = ({ look, position, pose, band = null, bandLift, frame, scale = 1 }) => {
  const lift = bandLift ?? (band === 'forehead' ? 1 : band === 'eyes' ? 0 : -1);
  const eyesVisible = lift < 0 || lift > 0.45 || look !== 'somn';
  const wide = pose.eyeWide ?? 0;
  const glow = pose.glow ?? 1.4;
  const m = materialFor(look, glow, pose.anger ?? 0);
  const lean = pose.lean ?? 0;
  const chest = pose.chest ?? 1;
  const shake = pose.shake ?? 0;

  const hip = v(Math.sin(frame * 1.9) * 0.012 * shake, HIP_Y, 0);
  const spineDir = v(0, 1, 0).applyAxisAngle(v(1, 0, 0), lean);
  const neck = hip.clone().add(spineDir.clone().multiplyScalar(SPINE * chest));
  const shoulderC = hip.clone().add(spineDir.clone().multiplyScalar((SPINE - 0.05) * chest));
  const headC = neck.clone().add(spineDir.clone().multiplyScalar(0.05 + HEAD_R));
  const shoulderL = shoulderC.clone().add(v(-0.075 * chest, 0, 0));
  const shoulderR = shoulderC.clone().add(v(0.075 * chest, 0, 0));

  const armL = solveJoint(shoulderL, pose.lHand, v(-0.6, -0.2, -1), ARM[0], ARM[1]);
  const armR = solveJoint(shoulderR, pose.rHand, v(0.6, -0.2, -1), ARM[0], ARM[1]);
  const hipL = hip.clone().add(v(-0.075, 0, 0));
  const hipR = hip.clone().add(v(0.075, 0, 0));
  const legL = solveJoint(hipL, pose.lFoot ?? v(-0.13, 0.05, 0.02), v(0, 0, 1), LEG[0], LEG[1]);
  const legR = solveJoint(hipR, pose.rFoot ?? v(0.13, 0.05, 0.02), v(0, 0, 1), LEG[0], LEG[1]);

  const blink = pose.blink ?? 0;
  const mouth = pose.mouth ?? 0;
  const R = 0.042; // rayon des membres

  return (
    <group position={position} rotation={[0, pose.rotY ?? 0, 0]} scale={scale}>
      {/* Colonne */}
      <Bone a={hip} b={neck} r={R * 1.15} m={m} />
      {/* Bras */}
      <Bone a={shoulderL} b={armL.joint} r={R} m={m} />
      <Bone a={armL.joint} b={armL.end} r={R * 0.92} m={m} />
      <Bone a={shoulderR} b={armR.joint} r={R} m={m} />
      <Bone a={armR.joint} b={armR.end} r={R * 0.92} m={m} />
      {[armL.end, armR.end].map((h, i) => (
        <mesh key={i} position={h}>
          <sphereGeometry args={[0.052, 18, 18]} />
          <BodyMaterial m={m} />
        </mesh>
      ))}
      {/* Index tendu */}
      {[
        [armL, pose.fingerL ?? 0],
        [armR, pose.fingerR ?? 0],
      ].map(([arm, amt], i) => {
        const a = arm as { joint: V; end: V };
        const k = amt as number;
        if (k <= 0.01) return null;
        const dir = a.end.clone().sub(a.joint).normalize();
        return <Bone key={i} a={a.end} b={a.end.clone().add(dir.multiplyScalar(0.085 * k))} r={0.014} m={m} />;
      })}
      {/* Jambes */}
      <Bone a={hipL} b={legL.joint} r={R * 1.05} m={m} />
      <Bone a={legL.joint} b={legL.end} r={R} m={m} />
      <Bone a={hipR} b={legR.joint} r={R * 1.05} m={m} />
      <Bone a={legR.joint} b={legR.end} r={R} m={m} />
      {[legL.end, legR.end].map((f, i) => (
        <mesh key={i} position={[f.x, 0.035, f.z + 0.04]} scale={[1, 0.6, 1.6]}>
          <sphereGeometry args={[0.05, 16, 12]} />
          <BodyMaterial m={m} />
        </mesh>
      ))}

      {/* Tête */}
      <group position={headC} rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, pose.headRoll ?? 0]}>
        <mesh>
          <sphereGeometry args={[HEAD_R, 48, 48]} />
          <BodyMaterial m={m} />
        </mesh>

        {eyesVisible ? (
          /* Yeux */
          [-1, 1].map((s) => (
            <group key={s} position={[s * 0.062, 0.025, HEAD_R * 0.9]} rotation={[0, s * 0.35, 0]}>
              <mesh scale={[0.026 * (1 + wide * 0.45), 0.04 * (1 - blink * 0.9) * (1 + wide * 0.5), 0.015]}>
                <sphereGeometry args={[1, 16, 12]} />
                {(pose.eyeGlow ?? 0) > 0.01 ? (
                  <meshStandardMaterial color="#1e7bff" emissive="#0a5cff" emissiveIntensity={0.8 + (pose.eyeGlow ?? 0) * 1.2} toneMapped={false} />
                ) : (
                  <meshStandardMaterial color={look === 'hero' ? '#062029' : '#ffffff'} roughness={0.2} />
                )}
              </mesh>
              {look === 'somn' || look === 'tom' ? (
                <mesh position={[0, -0.004, 0.012]} scale={[0.012 * (1 - wide * 0.3), 0.015 * (1 - wide * 0.3), 0.008]}>
                  <sphereGeometry args={[1, 12, 10]} />
                  <meshStandardMaterial color="#0a0a0a" />
                </mesh>
              ) : null}
              {look === 'angry' ? (
                <>
                  <mesh position={[0, -0.008, 0.012]} scale={[0.014, 0.018, 0.008]}>
                    <sphereGeometry args={[1, 12, 10]} />
                    <meshStandardMaterial color="#120404" />
                  </mesh>
                  {/* Sourcils froncés */}
                  <mesh position={[0, 0.06, 0.012]} rotation={[0, 0, s * -0.55]}>
                    <capsuleGeometry args={[0.009, 0.05, 4, 8]} />
                    <meshStandardMaterial color="#120404" />
                  </mesh>
                </>
              ) : null}
            </group>
          ))
        ) : null}

        {/* Bouche : petit sourire (Héros) ou bouche qui s'ouvre (cri) */}
        {look === 'hero' && (pose.mouth ?? 0) < 0.1 ? (
          <mesh position={[0, -0.06, HEAD_R * 0.93]} rotation={[-0.2, 0, Math.PI]} scale={[1, 0.7, 1]}>
            <torusGeometry args={[0.03, 0.007, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#062029" />
          </mesh>
        ) : (
          <mesh position={[0, -0.075, HEAD_R * 0.9]} scale={[0.035 + mouth * 0.012, 0.006 + mouth * 0.04, 0.02]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#160606" />
          </mesh>
        )}

        {lift >= 0 ? <Blindfold lift={lift} flutter={frame * 0.15} /> : null}
      </group>
    </group>
  );
};

/** Passe un point du monde dans le repère local d'un personnage (position + rotation Y). */
export const toLocal = (world: V, pos: [number, number, number], rotY: number): V =>
  world.clone().sub(v(...pos)).applyAxisAngle(UP, -rotY);
