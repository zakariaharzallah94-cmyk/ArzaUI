import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { EASE, INHALE, REACH, S1, S4, WRITE, lerpClamp } from '../timeline';

/*
 * Le Héros de la série (sans bandeau) : tête ronde noire mate, grands yeux
 * ovales blancs, pull de couleur franche, mains en ronds noirs.
 * Les bras sont pilotés par une cinématique inverse à 2 segments : on anime
 * seulement la position des mains, le coude se place tout seul.
 */

type V = THREE.Vector3;
const v = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);

const SKIN = '#17171c';
const SWEATER = '#f2b134';
const SWEATER_DARK = '#d8952a';
const UPPER = 0.32;
const LOWER = 0.31;
const UP = v(0, 1, 0);

/** Coude d'un bras à 2 segments (épaule S, main T, direction de pliure pole). */
const solveElbow = (S: V, T: V, pole: V): { elbow: V; hand: V } => {
  const toT = T.clone().sub(S);
  const d = THREE.MathUtils.clamp(toT.length(), 0.05, UPPER + LOWER - 0.002);
  const dir = toT.normalize();
  const hand = S.clone().add(dir.clone().multiplyScalar(d));
  const a = (UPPER * UPPER - LOWER * LOWER + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(UPPER * UPPER - a * a, 0));
  const p = S.clone().add(dir.clone().multiplyScalar(a));
  const bend = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  return { elbow: p.add(bend.multiplyScalar(h)), hand };
};

/** Segment cylindrique arrondi entre deux points. */
const Limb: React.FC<{ a: V; b: V; r: number; color: string }> = ({ a, b, r, color }) => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q}>
      <capsuleGeometry args={[r, Math.max(len, 0.001), 6, 16]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
};

const Arm: React.FC<{ shoulder: V; target: V; pole: V; pen?: boolean }> = ({
  shoulder,
  target,
  pole,
  pen,
}) => {
  const { elbow, hand } = solveElbow(shoulder, target, pole);
  const forearm = hand.clone().sub(elbow).normalize();
  const penQ = new THREE.Quaternion().setFromUnitVectors(UP, v(forearm.x * 0.4, -0.75, forearm.z * 0.4 + 0.5).normalize());
  return (
    <group>
      <Limb a={shoulder} b={elbow} r={0.058} color={SWEATER} />
      <Limb a={elbow} b={hand} r={0.052} color={SWEATER} />
      {/* Poignet côtelé */}
      <mesh position={hand.clone().lerp(elbow, 0.16)} quaternion={new THREE.Quaternion().setFromUnitVectors(v(0, 0, 1), forearm)}>
        <torusGeometry args={[0.05, 0.016, 10, 24]} />
        <meshStandardMaterial color={SWEATER_DARK} roughness={0.9} />
      </mesh>
      <mesh position={hand} scale={[1, 0.92, 1]}>
        <sphereGeometry args={[0.056, 24, 24]} />
        <meshPhysicalMaterial color={SKIN} roughness={0.45} sheen={1} sheenColor="#6d6d82" sheenRoughness={0.5} />
      </mesh>
      {pen ? (
        <mesh position={hand.clone().add(v(0, -0.035, 0.03))} quaternion={penQ}>
          <cylinderGeometry args={[0.008, 0.006, 0.16, 12]} />
          <meshPhysicalMaterial color="#d9dde3" metalness={0.9} roughness={0.15} />
        </mesh>
      ) : null}
    </group>
  );
};

/** Œil : grand ovale blanc brillant, pupille sombre et deux reflets de lumière. */
const Eye: React.FC<{ x: number; open: number; look: [number, number] }> = ({ x, open, look }) => (
  <group position={[x, 0.0, 0.248]} rotation={[0, x * 1.2, 0]}>
    <mesh scale={[0.082, 0.112 * open, 0.045]}>
      <sphereGeometry args={[1, 32, 24]} />
      <meshPhysicalMaterial color="#ffffff" roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} />
    </mesh>
    <group position={[look[0], look[1] * open, 0.03]} scale={[1, open, 1]}>
      <mesh scale={[1, 1.12, 0.6]}>
        <sphereGeometry args={[0.047, 24, 20]} />
        <meshPhysicalMaterial color="#1b120d" roughness={0.15} clearcoat={1} />
      </mesh>
      {/* Reflets : c'est ce qui rend le regard vivant */}
      <mesh position={[0.018, 0.024, 0.03]}>
        <sphereGeometry args={[0.014, 12, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh position={[-0.014, -0.018, 0.028]}>
        <sphereGeometry args={[0.007, 10, 10]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  </group>
);

/** Sourcil doux (gris anthracite, lisible sur la tête noire). */
const Brow: React.FC<{ x: number; worry: number }> = ({ x, worry }) => {
  const side = Math.sign(x);
  return (
    <mesh
      position={[x, 0.145 + worry * 0.012, 0.25]}
      rotation={[0.35, x * 1.1, side * (0.12 + worry * 0.28)]}
    >
      <capsuleGeometry args={[0.012, 0.075, 6, 12]} />
      <meshStandardMaterial color="#55556a" roughness={0.6} />
    </mesh>
  );
};

/** Le brouillon : une feuille, puis les lignes d'écriture qui apparaissent (S4). */
export const Paper: React.FC = () => {
  const frame = useCurrentFrame();
  const lines = Array.from({ length: WRITE.lines }, (_, i) => {
    const start = WRITE.start + i * WRITE.lineFrames;
    return lerpClamp(frame, [start, start + WRITE.lineFrames - 8], [0, 1]);
  });
  return (
    <group position={[0.02, 0.957, 0.52]} rotation={[-Math.PI / 2, 0, -0.06]}>
      <mesh>
        <planeGeometry args={[0.34, 0.44]} />
        <meshStandardMaterial color="#efe9dc" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* Gribouillis déjà présents : la pensée brute de S1 */}
      {[0.16, 0.12].map((y, i) => (
        <mesh key={y} position={[-0.05 + i * 0.02, y, 0.001]}>
          <planeGeometry args={[0.18 - i * 0.05, 0.006]} />
          <meshBasicMaterial color="#9a8f80" />
        </mesh>
      ))}
      {lines.map((p, i) =>
        p > 0 ? (
          <mesh key={i} position={[-0.13 + (0.26 * p) / 2, 0.06 - i * 0.045, 0.001]}>
            <planeGeometry args={[0.26 * p, 0.007]} />
            <meshBasicMaterial color="#1d2a3a" />
          </mesh>
        ) : null,
      )}
    </group>
  );
};

/** Position de la main droite qui écrit, synchronisée avec les lignes du brouillon. */
const writingHand = (frame: number): V => {
  const local = frame - WRITE.start;
  const line = THREE.MathUtils.clamp(Math.floor(local / WRITE.lineFrames), 0, WRITE.lines - 1);
  const p = lerpClamp(local - line * WRITE.lineFrames, [0, WRITE.lineFrames - 8], [0, 1]);
  const wiggle = Math.sin(frame * 1.7) * 0.004;
  // Repère de la feuille → monde (feuille tournée de -0.06 rad, couchée sur le bureau).
  const lx = -0.13 + 0.26 * p;
  const ly = 0.06 - line * 0.045;
  return v(0.02 + lx + 0.04, 1.02 + wiggle + (p > 0.97 ? 0.02 : 0), 0.52 - ly + 0.04);
};

export const Hero: React.FC = () => {
  const frame = useCurrentFrame();

  /* Respiration + grande inspiration (S3). */
  const breath = Math.sin((frame / 30) * Math.PI * 0.5) * 0.012;
  const inhale =
    lerpClamp(frame, [INHALE.start, INHALE.peak], [0, 1], EASE) -
    lerpClamp(frame, [INHALE.peak + 10, INHALE.end], [0, 1], EASE);
  const chest = 1 + breath + inhale * 0.07;
  const lift = inhale * 0.045;

  /* Regard : vers la feuille (S1, S4), vers la sphère (S3). */
  const anxious = frame < S1.from + S1.duration ? Math.sin(frame * 0.35) * 0.015 * lerpClamp(frame, [120, 300], [0, 1]) : 0;
  const pitch =
    0.42 +
    anxious +
    lerpClamp(frame, [920, 975], [0, -0.85], EASE) +
    lerpClamp(frame, [REACH.rest, REACH.rest + 40], [0, 0.55], EASE) +
    lerpClamp(frame, [S4.from, S4.from + 45], [0, 0.35], EASE);
  const yaw = lerpClamp(frame, [S1.from + 200, S1.from + 260], [0, -0.12], EASE) - lerpClamp(frame, [400, 450], [0, -0.12], EASE);

  const worry = 1 - lerpClamp(frame, [930, 1000], [0, 1], EASE);

  /* Clignements toutes les ~3,5 s (plus rapprochés quand il stresse). */
  const blinkPeriod = frame < 450 ? 70 : 105;
  const b = frame % blinkPeriod;
  const open = b < 4 ? Math.abs(b - 2) / 2 : 1;
  const look: [number, number] = [0, pitch > 0.2 ? -0.03 : 0.03];

  /* Main gauche : sur le bureau, puis sur la tempe (stress), puis tient la feuille. */
  const leftDesk = v(-0.24, 1.0, 0.46);
  const leftTemple = v(-0.27, 1.62, 0.12);
  const temple =
    lerpClamp(frame, [190, 230], [0, 1], EASE) - lerpClamp(frame, [400, 445], [0, 1], EASE);
  const leftHand = leftDesk.clone().lerp(leftTemple, temple);

  /* Main droite : stylo qui tapote (S1), tend la main vers la sphère (S3), écrit (S4). */
  const tap = frame < 450 ? Math.max(0, Math.sin(frame * 0.9)) * 0.03 * lerpClamp(frame, [60, 120], [0, 1]) : 0;
  const rightDesk = v(0.22, 1.0 + tap, 0.5);
  const reachPose = v(0.4 + Math.sin(frame * 0.05) * 0.01, 2.12, 0.34); // côté de la sphère, pas devant le visage
  const reach =
    lerpClamp(frame, [REACH.start, REACH.end], [0, 1], EASE) -
    lerpClamp(frame, [REACH.release, REACH.rest], [0, 1], EASE);
  const write = lerpClamp(frame, [WRITE.start - 30, WRITE.start], [0, 1], EASE);
  const rightHand = rightDesk.clone().lerp(reachPose, reach).lerp(writingHand(Math.max(frame, WRITE.start)), write);

  const shoulderY = 1.17 + lift;
  const shoulderL = v(-0.23, shoulderY, 0.02);
  const shoulderR = v(0.23, shoulderY, 0.02);

  const torso = useMemo(() => new THREE.CapsuleGeometry(0.2, 0.4, 8, 24), []);

  return (
    <group>
      {/* Torse (pull) */}
      <mesh geometry={torso} position={[0, 0.92 + lift * 0.5, 0]} scale={[chest, 1, chest * 0.85]}>
        <meshStandardMaterial color={SWEATER} roughness={0.85} />
      </mesh>
      {/* Col + capuche repliée dans le dos */}
      <mesh position={[0, 1.3 + lift, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.13, 0.038, 12, 32]} />
        <meshStandardMaterial color={SWEATER_DARK} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.25 + lift, -0.15]} rotation={[0.5, 0, 0]} scale={[1.1, 0.75, 0.55]}>
        <sphereGeometry args={[0.18, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={SWEATER_DARK} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* Cordons */}
      {[-0.05, 0.05].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.17 + lift, 0.175]}>
            <cylinderGeometry args={[0.007, 0.007, 0.14, 8]} />
            <meshStandardMaterial color="#f7f1e6" roughness={0.7} />
          </mesh>
          <mesh position={[x, 1.095 + lift, 0.18]}>
            <sphereGeometry args={[0.012, 10, 10]} />
            <meshStandardMaterial color="#f7f1e6" roughness={0.7} />
          </mesh>
        </group>
      ))}
      {/* Poche kangourou */}
      <mesh position={[0, 0.82 + lift * 0.5, 0.168]} rotation={[-0.12, 0, 0]}>
        <boxGeometry args={[0.24, 0.1, 0.012]} />
        <meshStandardMaterial color={SWEATER_DARK} roughness={0.9} />
      </mesh>

      {/* Tête */}
      <group position={[0, 1.6 + lift, 0.03]} rotation={[pitch, yaw, 0]}>
        {/* Tête noire veloutée : le reflet doux sur les bords lui donne du volume */}
        <mesh scale={[1.04, 0.97, 1]}>
          <sphereGeometry args={[0.3, 64, 64]} />
          <meshPhysicalMaterial
            color={SKIN}
            roughness={0.42}
            sheen={1}
            sheenColor="#7a7a92"
            sheenRoughness={0.45}
            clearcoat={0.35}
            clearcoatRoughness={0.35}
          />
        </mesh>
        <Eye x={-0.1} open={open} look={look} />
        <Eye x={0.1} open={open} look={look} />
        <Brow x={-0.105} worry={worry} />
        <Brow x={0.105} worry={worry} />
        {/* Joues roses */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.165, -0.085, 0.228]} rotation={[0, side * 0.62, 0]}>
            <circleGeometry args={[0.038, 24]} />
            <meshBasicMaterial color="#ff8fa8" transparent opacity={0.55} toneMapped={false} />
          </mesh>
        ))}
        {/* Bouche : petite moue soucieuse, puis vrai sourire */}
        <mesh
          position={[0, frame < 990 ? -0.125 : -0.105, 0.272]}
          rotation={[-0.25, 0, frame < 990 ? 0 : Math.PI]}
          scale={frame < 990 ? [0.7, 0.45, 1] : [1, 0.75, 1]}
        >
          <torusGeometry args={[0.045, 0.011, 10, 28, Math.PI]} />
          <meshStandardMaterial color="#f3ead8" roughness={0.5} />
        </mesh>
      </group>

      <Arm shoulder={shoulderL} target={leftHand} pole={v(-0.6, -0.4, -0.5)} />
      <Arm shoulder={shoulderR} target={rightHand} pole={v(0.6, -0.4, -0.5)} pen />
    </group>
  );
};

