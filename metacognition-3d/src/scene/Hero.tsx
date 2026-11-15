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

const SKIN = '#0d0d0f';
const SWEATER = '#e0a526';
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
      <Limb a={shoulder} b={elbow} r={0.07} color={SWEATER} />
      <Limb a={elbow} b={hand} r={0.06} color={SWEATER} />
      <mesh position={hand}>
        <sphereGeometry args={[0.062, 24, 24]} />
        <meshStandardMaterial color={SKIN} roughness={0.55} />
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

const Eye: React.FC<{ x: number; open: number; look: [number, number] }> = ({ x, open, look }) => (
  <group position={[x, 0.05, 0.255]}>
    <mesh scale={[0.072, 0.1 * open, 0.04]}>
      <sphereGeometry args={[1, 32, 24]} />
      <meshPhysicalMaterial color="#ffffff" roughness={0.25} clearcoat={1} />
    </mesh>
    <mesh position={[look[0], look[1] * open, 0.032]} scale={[1, open, 1]}>
      <sphereGeometry args={[0.032, 20, 16]} />
      <meshStandardMaterial color="#050505" roughness={0.3} />
    </mesh>
  </group>
);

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
      {/* Col */}
      <mesh position={[0, 1.31 + lift, 0.0]}>
        <torusGeometry args={[0.1, 0.03, 12, 32]} />
        <meshStandardMaterial color="#c58d1a" roughness={0.85} />
      </mesh>

      {/* Tête */}
      <group position={[0, 1.6 + lift, 0.03]} rotation={[pitch, yaw, 0]}>
        <mesh>
          <sphereGeometry args={[0.3, 48, 48]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.6} clearcoat={0.25} clearcoatRoughness={0.6} />
        </mesh>
        <Eye x={-0.105} open={open} look={look} />
        <Eye x={0.105} open={open} look={look} />
        {/* Petite bouche : soucieuse (arc vers le bas), puis sereine (sourire) */}
        <mesh position={[0, -0.12, 0.262]} rotation={[0, 0, frame < 990 ? 0 : Math.PI]} scale={[1, 0.6, 1]}>
          <torusGeometry args={[0.035, 0.008, 8, 24, Math.PI]} />
          <meshStandardMaterial color="#e9e4da" roughness={0.6} />
        </mesh>
      </group>

      <Arm shoulder={shoulderL} target={leftHand} pole={v(-0.6, -0.4, -0.5)} />
      <Arm shoulder={shoulderR} target={rightHand} pole={v(0.6, -0.4, -0.5)} pen />
    </group>
  );
};

