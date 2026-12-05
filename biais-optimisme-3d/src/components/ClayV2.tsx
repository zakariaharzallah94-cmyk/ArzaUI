import React from 'react';
import * as THREE from 'three';

/*
 * Personnage « studio premium » (v2) : même principe que Clay.tsx (formes rondes, bras et jambes en
 * cinématique inverse), mais plus soigné : cheveux, oreilles, nez, joues, yeux avec reflet,
 * paupières, sweat à capuche avec cordons et poche, mains avec pouce, baskets.
 * Repère local : le personnage regarde +z.
 */

export type V = THREE.Vector3;
export const v = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

export type PoseV2 = {
  lHand: V;
  rHand: V;
  lFoot?: V;
  rFoot?: V;
  lean?: number;
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  gaze?: [number, number];
  blink?: number;
  /** Sourcils : −1 froncés … 1 levés. */
  brows?: number;
  /** −1 moue … 1 sourire. */
  smile?: number;
  mouthOpen?: number;
  breathe?: number;
  /** Mains ouvertes (0 = poing arrondi, 1 = paume ouverte, doigts tendus). */
  lOpen?: number;
  rOpen?: number;
  /** Main qui serre un manche (0–1) : quatre doigts repliés devant la paume (05/12 : plus de « boules » en gros plan). */
  lGrip?: number;
  rGrip?: number;
};

export type LookV2 = { skin: string; hair: string; hoodie: string; pants: string; shoe: string; accent: string };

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

/* Matière « pâte premium » : mate et douce, léger reflet satiné sur les contours. */
const Mat: React.FC<{ color: string; rough?: number; coat?: number }> = ({ color, rough = 0.58, coat = 0.08 }) => (
  <meshPhysicalMaterial color={color} roughness={rough} metalness={0} sheen={0.7} sheenRoughness={0.4} sheenColor="#ffffff" clearcoat={coat} clearcoatRoughness={0.5} />
);

const Limb: React.FC<{ a: V; b: V; r: number; color: string }> = ({ a, b, r, color }) => {
  const dir = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q}>
      <capsuleGeometry args={[r, Math.max(dir.length(), 0.001), 12, 24]} />
      <Mat color={color} />
    </mesh>
  );
};

/**
 * Main : paume ronde + pouce, orientée dans le prolongement de l'avant-bras. open (0–1) : la paume s'aplatit et
 * quatre doigts sortent en éventail, le pouce s'écarte (geste « stop », main sur le cœur, salut).
 */
const FINGERS = [-1.5, -0.5, 0.5, 1.5];
const Hand: React.FC<{ at: V; from: V; side: number; color: string; open?: number; grip?: number }> = ({ at, from, side, color, open = 0, grip = 0 }) => {
  const dir = at.clone().sub(from).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  const o = Math.min(Math.max(open, 0), 1);
  return (
    <group position={at} quaternion={q}>
      <mesh position={[0, 0.03 + 0.006 * o, 0]} scale={[1 + 0.08 * o, 1.15 - 0.1 * o, 0.8 - 0.3 * o]}>
        <sphereGeometry args={[0.058, 24, 18]} />
        <Mat color={color} />
      </mesh>
      <mesh position={[side * (0.045 + 0.016 * o), 0.02 + 0.012 * o, 0.025 - 0.012 * o]} rotation={[0.3 - 0.2 * o, 0, side * (0.7 + 0.45 * o)]}>
        <capsuleGeometry args={[0.019, 0.04 + 0.012 * o, 6, 12]} />
        <Mat color={color} />
      </mesh>
      {o > 0.02
        ? FINGERS.map((k) => {
            const len = (0.052 - 0.007 * Math.abs(k)) * o;
            return (
              <group key={k} position={[k * 0.021, 0.085, 0]} rotation={[0, 0, -k * 0.1 * o]}>
                <mesh position={[0, len / 2, 0]}>
                  <capsuleGeometry args={[0.0135, len, 6, 12]} />
                  <Mat color={color} />
                </mesh>
              </group>
            );
          })
        : null}
      {/* doigts repliés autour d'un manche : quatre arcs qui sortent du haut de la paume et passent devant */}
      {grip > 0.02 && o < 0.5
        ? FINGERS.map((k) => (
            <mesh key={`g${k}`} position={[k * 0.021, 0.058, 0.018]} rotation={[0, Math.PI / 2, Math.PI / 2]} scale={Math.min(grip * 1.2, 1)}>
              <torusGeometry args={[0.027 - 0.002 * Math.abs(k), 0.0135, 8, 16, Math.PI]} />
              <Mat color={color} />
            </mesh>
          ))
        : null}
    </group>
  );
};

const HIP_Y = 0.84;
const ARM = [0.25, 0.24] as const;
const LEG = [0.4, 0.39] as const;

/** head / torso : accessoires dans le repère de la tête (casquette, lunettes, moustache) ou du buste (médailles, nœud). */
export const ClayV2: React.FC<{ position: [number, number, number]; rotY?: number; pose: PoseV2; look: LookV2; head?: React.ReactNode; torso?: React.ReactNode; noHair?: boolean }> = ({ position, rotY = 0, pose, look, head, torso, noHair }) => {
  const lean = pose.lean ?? 0;
  const breathe = pose.breathe ?? 0;
  const hip = v(0, HIP_Y, 0);
  const spine = v(0, 1, 0).applyAxisAngle(v(1, 0, 0), lean);
  const chest = hip.clone().add(spine.clone().multiplyScalar(0.34));
  const neck = hip.clone().add(spine.clone().multiplyScalar(0.52));
  const headC = hip.clone().add(spine.clone().multiplyScalar(0.8));
  const shoulderL = chest.clone().add(v(-0.2, 0.07, 0));
  const shoulderR = chest.clone().add(v(0.2, 0.07, 0));
  const armL = solveJoint(shoulderL, pose.lHand, v(-0.5, -0.3, -1), ARM[0], ARM[1]);
  const armR = solveJoint(shoulderR, pose.rHand, v(0.5, -0.3, -1), ARM[0], ARM[1]);
  const hipL = hip.clone().add(v(-0.1, 0, 0));
  const hipR = hip.clone().add(v(0.1, 0, 0));
  const legL = solveJoint(hipL, pose.lFoot ?? v(-0.11, 0.08, 0.02), v(0, 0, 1), LEG[0], LEG[1]);
  const legR = solveJoint(hipR, pose.rFoot ?? v(0.11, 0.08, 0.02), v(0, 0, 1), LEG[0], LEG[1]);

  const open = 1 - (pose.blink ?? 0) * 0.92;
  const [gx, gy] = pose.gaze ?? [0, 0];
  const brows = pose.brows ?? 0;
  const smile = pose.smile ?? 0.2;
  const mouthOpen = pose.mouthOpen ?? 0;
  const cuffL = armL.end.clone().lerp(armL.joint, 0.22);
  const cuffR = armR.end.clone().lerp(armR.joint, 0.22);

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Jambes + baskets */}
      <Limb a={hipL} b={legL.joint} r={0.082} color={look.pants} />
      <Limb a={legL.joint} b={legL.end} r={0.076} color={look.pants} />
      <Limb a={hipR} b={legR.joint} r={0.082} color={look.pants} />
      <Limb a={legR.joint} b={legR.end} r={0.076} color={look.pants} />
      {[legL.end, legR.end].map((f, i) => (
        <group key={i} position={[f.x, f.y - 0.04, f.z + 0.05]}>
          <mesh scale={[1, 0.62, 1.55]}>
            <sphereGeometry args={[0.085, 24, 16]} />
            <Mat color={look.shoe} rough={0.45} />
          </mesh>
          <mesh position={[0, -0.03, 0]} scale={[1.06, 0.25, 1.6]}>
            <sphereGeometry args={[0.085, 24, 12]} />
            <Mat color="#d9d4cc" rough={0.6} />
          </mesh>
          <mesh position={[(i === 0 ? -1 : 1) * 0.06, 0.005, 0.0]} rotation={[0, 0, (i === 0 ? 1 : -1) * 0.25]} scale={[0.3, 0.5, 1.3]}>
            <sphereGeometry args={[0.06, 16, 10]} />
            <Mat color={look.accent} rough={0.5} />
          </mesh>
        </group>
      ))}

      {/* Buste : sweat à capuche, poche, cordons */}
      <group position={hip.clone().add(spine.clone().multiplyScalar(0.28))} rotation={[lean, 0, 0]} scale={[1 + breathe * 0.05, 1, 1 + breathe * 0.08]}>
        <mesh scale={[1, 1, 0.8]}>
          <capsuleGeometry args={[0.205, 0.3, 12, 28]} />
          <Mat color={look.hoodie} />
        </mesh>
        {torso}
        {/* Petit écusson rond (couleur d'accent) sur la poitrine */}
        <mesh position={[-0.1, 0.06, 0.162]} rotation={[0, -0.45, 0]} scale={[1, 1, 0.3]}>
          <sphereGeometry args={[0.03, 20, 14]} />
          <Mat color={look.accent} rough={0.4} coat={0.4} />
        </mesh>
        {/* Capuche repliée dans le dos */}
        <mesh position={[0, 0.25, -0.09]} rotation={[1.25, 0, 0]}>
          <torusGeometry args={[0.12, 0.055, 14, 28]} />
          <Mat color={look.hoodie} rough={0.66} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.05, 0.13, 0.168]} rotation={[0.08, 0, 0]}>
              <capsuleGeometry args={[0.008, 0.11, 4, 8]} />
              <Mat color="#fbfaf7" />
            </mesh>
            <mesh position={[s * 0.05, 0.06, 0.172]}>
              <sphereGeometry args={[0.014, 10, 8]} />
              <Mat color={look.accent} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Bras (manches), poignets, mains */}
      <Limb a={shoulderL} b={armL.joint} r={0.07} color={look.hoodie} />
      <Limb a={armL.joint} b={cuffL} r={0.064} color={look.hoodie} />
      <Limb a={shoulderR} b={armR.joint} r={0.07} color={look.hoodie} />
      <Limb a={armR.joint} b={cuffR} r={0.064} color={look.hoodie} />
      <Limb a={cuffL} b={armL.end} r={0.04} color={look.skin} />
      <Limb a={cuffR} b={armR.end} r={0.04} color={look.skin} />
      <Hand at={armL.end} from={armL.joint} side={1} color={look.skin} open={pose.lOpen} grip={pose.lGrip} />
      <Hand at={armR.end} from={armR.joint} side={-1} color={look.skin} open={pose.rOpen} grip={pose.rGrip} />

      {/* Cou + tête */}
      <Limb a={neck.clone().add(v(0, -0.05, 0))} b={headC.clone().add(v(0, -0.14, 0))} r={0.065} color={look.skin} />
      <group position={headC} rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, pose.headRoll ?? 0]}>
        <mesh scale={[1, 0.97, 0.95]}>
          <sphereGeometry args={[0.24, 64, 48]} />
          <Mat color={look.skin} />
        </mesh>
        {/* Oreilles */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.232, -0.005, -0.01]} scale={[0.45, 1, 0.75]}>
            <sphereGeometry args={[0.058, 20, 14]} />
            <Mat color={look.skin} />
          </mesh>
        ))}
        {/* Cheveux : calotte inclinée vers l'arrière + mèches devant */}
        <mesh rotation={[-0.42, 0, 0]} scale={[1.05, 1.0, 1.02]} visible={!noHair}>
          <sphereGeometry args={[0.247, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.43]} />
          <Mat color={look.hair} rough={0.5} coat={0.2} />
        </mesh>
        {[
          [-0.1, 0.175, 0.12, 0.5],
          [0.0, 0.19, 0.13, 0.2],
          [0.1, 0.17, 0.12, -0.3],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[0.9, 0, r]} scale={[1.2, 0.55, 0.8]} visible={!noHair}>
            <sphereGeometry args={[0.075, 20, 14]} />
            <Mat color={look.hair} rough={0.5} coat={0.2} />
          </mesh>
        ))}
        {/* Yeux : blanc, iris, pupille, reflet ; paupière (le blanc s'écrase quand il cligne) */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.083, 0.03, 0.2]} rotation={[0, s * 0.32, 0]}>
            <mesh scale={[0.043, 0.052 * open, 0.022]}>
              <sphereGeometry args={[1, 24, 18]} />
              <meshPhysicalMaterial color="#ffffff" roughness={0.15} clearcoat={1} clearcoatRoughness={0.1} />
            </mesh>
            <group position={[gx * 0.013, gy * 0.014, 0.019]} scale={[1, open, 1]}>
              <mesh scale={[0.026, 0.03, 0.008]}>
                <sphereGeometry args={[1, 20, 14]} />
                <meshStandardMaterial color="#2b1a12" roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, 0.004]} scale={[0.014, 0.017, 0.006]}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial color="#050407" roughness={0.2} />
              </mesh>
              <mesh position={[-0.009, 0.011, 0.009]}>
                <sphereGeometry args={[0.0065, 10, 8]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
            </group>
            {/* Sourcil */}
            <mesh position={[0, 0.072 + brows * 0.012, 0.01]} rotation={[0, 0, s * (-brows * 0.25 + 0.08)]}>
              <capsuleGeometry args={[0.0095, 0.042, 4, 10]} />
              <Mat color={look.hair} />
            </mesh>
          </group>
        ))}
        {/* Nez + joues */}
        <mesh position={[0, -0.03, 0.232]} scale={[1, 0.85, 0.8]}>
          <sphereGeometry args={[0.032, 18, 14]} />
          <Mat color={look.skin} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.13, -0.065, 0.19]} rotation={[0, s * 0.6, 0]}>
            <circleGeometry args={[0.034, 24]} />
            <meshBasicMaterial color="#ff8d8d" transparent opacity={0.32} depthWrite={false} />
          </mesh>
        ))}
        {/* Bouche */}
        {mouthOpen > 0.05 ? (
          <mesh position={[0, -0.1, 0.214]} scale={[0.032, 0.012 + mouthOpen * 0.03, 0.014]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#5a2222" roughness={0.6} />
          </mesh>
        ) : (
          <mesh position={[0, -0.092 - smile * 0.006, 0.215]} rotation={[0.15, 0, smile >= 0 ? Math.PI : 0]} scale={[1, Math.abs(smile) < 0.15 ? 0.1 + 3 * Math.abs(smile) : 0.5 + Math.abs(smile) * 0.4, 1]}>
            <torusGeometry args={[0.03, 0.0085, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#5a2222" roughness={0.6} />
          </mesh>
        )}
        {head}
      </group>
    </group>
  );
};
