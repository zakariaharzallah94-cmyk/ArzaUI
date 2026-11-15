import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { random, useCurrentFrame } from 'remotion';
import { EASE, S2, SPHERE_CENTER, UNTANGLE, lerpClamp } from '../timeline';

/*
 * La sphère de « pensée brute ».
 * Chaque fil est une TubeGeometry dont les points sont interpolés, image par
 * image, entre une trajectoire chaotique (qui tourbillonne dans la sphère) et
 * un segment parfaitement droit. Les segments forment 6 lignes de « phrases »
 * lumineuses cyan, comme un paragraphe structuré.
 */

const POINTS = 56;
const RADIUS = 0.4;
const CYAN = new THREE.Color('#19e6ff');
const WARM = ['#ff5a36', '#ffb347', '#ff3d77', '#f2e6d8', '#ff7a2f'].map((c) => new THREE.Color(c));

/* Mise en page des phrases : 6 lignes, 2 à 4 « mots » par ligne, alignées à gauche. */
const ROWS: number[][] = [
  [0.28, 0.16, 0.22],
  [0.18, 0.3, 0.14, 0.1],
  [0.34, 0.24],
  [0.12, 0.22, 0.2, 0.16],
  [0.26, 0.3],
  [0.2, 0.14, 0.18],
];
const LINE_TOP = 2.82;
const LINE_GAP = 0.12;
const LEFT = -0.46;
const WORD_GAP = 0.045;

type Thread = {
  /** Paramètres du chaos (fréquences et phases d'une courbe de Lissajous 3D). */
  freq: [number, number, number];
  phase: [number, number, number];
  amp: number;
  offset: THREE.Vector3;
  spin: number;
  /** Segment final, droit. */
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: THREE.Color;
  order: number;
};

const buildThreads = (): Thread[] => {
  const threads: Thread[] = [];
  let order = 0;
  ROWS.forEach((words, r) => {
    let x = LEFT;
    const y = LINE_TOP - r * LINE_GAP;
    words.forEach((len, w) => {
      const seed = `thread-${r}-${w}`;
      const rnd = (k: string) => random(`${seed}-${k}`);
      threads.push({
        freq: [2 + Math.floor(rnd('fx') * 4), 2 + Math.floor(rnd('fy') * 4), 1 + Math.floor(rnd('fz') * 4)],
        phase: [rnd('px') * Math.PI * 2, rnd('py') * Math.PI * 2, rnd('pz') * Math.PI * 2],
        amp: 0.22 + rnd('a') * 0.12,
        offset: new THREE.Vector3((rnd('ox') - 0.5) * 0.14, (rnd('oy') - 0.5) * 0.14, (rnd('oz') - 0.5) * 0.14),
        spin: (rnd('s') < 0.5 ? -1 : 1) * (0.6 + rnd('sv') * 0.8),
        start: new THREE.Vector3(x, y, 0.1),
        end: new THREE.Vector3(x + len, y, 0.1),
        color: WARM[Math.floor(rnd('c') * WARM.length)],
        order: order++,
      });
      x += len + WORD_GAP;
    });
  });
  return threads;
};

/** Point i d'un fil chaotique au temps « time ». */
const chaosPoint = (t: Thread, i: number, time: number, intensity: number): THREE.Vector3 => {
  const u = (i / (POINTS - 1)) * Math.PI * 2;
  const p = new THREE.Vector3(
    Math.sin(t.freq[0] * u + t.phase[0] + time * 0.9 * intensity),
    Math.sin(t.freq[1] * u + t.phase[1] + time * 0.7 * intensity),
    Math.sin(t.freq[2] * u + t.phase[2] + time * 1.1 * intensity),
  )
    .multiplyScalar(t.amp)
    .add(t.offset);
  // Tourbillon autour de l'axe vertical + léger roulis.
  p.applyAxisAngle(new THREE.Vector3(0, 1, 0), time * t.spin * intensity);
  p.applyAxisAngle(new THREE.Vector3(1, 0, 0), Math.sin(time * 0.6) * 0.35 * intensity);
  if (p.length() > RADIUS) p.setLength(RADIUS);
  return p.add(new THREE.Vector3(...SPHERE_CENTER));
};

const ThreadTube: React.FC<{ thread: Thread; frame: number }> = ({ thread, frame }) => {
  const begin = UNTANGLE.start + thread.order * UNTANGLE.stagger;
  const progress = lerpClamp(frame, [begin, begin + UNTANGLE.duration], [0, 1], EASE);

  // Le chaos s'emballe pendant « l'illusion » (S2), puis se calme quand on structure.
  const intensity =
    1 + lerpClamp(frame, [S2.from, S2.from + 300], [0, 1.6]) - lerpClamp(frame, [S2.from + 420, UNTANGLE.start], [0, 1.6]);
  const time = frame / 30;

  const geometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < POINTS; i++) {
      const chaos = chaosPoint(thread, i, time, intensity);
      const straight = thread.start.clone().lerp(thread.end, i / (POINTS - 1));
      // Petite vague résiduelle qui s'éteint : le fil « se tend ».
      straight.y += Math.sin(i * 0.5 + time * 3) * 0.01 * (1 - progress);
      pts.push(chaos.lerp(straight, progress));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, POINTS * 2, 0.008 + progress * 0.006, 10, false);
  }, [thread, time, intensity, progress]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const color = thread.color.clone().lerp(CYAN, progress);
  const settledPulse = progress >= 1 ? 0.25 * Math.sin(frame * 0.12 + thread.order) : 0;

  return (
    <mesh geometry={geometry}>
      <meshPhysicalMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.55 + progress * 2.2 + settledPulse}
        metalness={0.3}
        roughness={0.15}
        clearcoat={1}
        toneMapped={progress < 0.5}
      />
    </mesh>
  );
};

export const ThoughtSphere: React.FC = () => {
  const frame = useCurrentFrame();
  const threads = useMemo(buildThreads, []);

  const solve = lerpClamp(frame, [UNTANGLE.start, UNTANGLE.start + 120], [0, 1], EASE);
  const appear = lerpClamp(frame, [0, 40], [0, 1], EASE);
  const wobble = 1 + Math.sin(frame * 0.21) * 0.015 * (1 - solve);
  const glowColor = new THREE.Color('#ff7a3d').lerp(CYAN, solve);

  return (
    <group scale={appear}>
      {/* Coque de verre : reflets réalistes de l'environnement, s'efface quand la pensée se structure */}
      <mesh position={SPHERE_CENTER} scale={wobble * (1 + solve * 0.25)}>
        <sphereGeometry args={[RADIUS + 0.04, 64, 64]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.16 * (1 - solve)}
          roughness={0.04}
          metalness={0.1}
          clearcoat={1}
          envMapIntensity={2.5}
          depthWrite={false}
        />
      </mesh>
      <pointLight position={SPHERE_CENTER} color={glowColor} intensity={0.9 + solve * 1.4} distance={2.5} decay={2} />
      {threads.map((t) => (
        <ThreadTube key={t.order} thread={t} frame={frame} />
      ))}
    </group>
  );
};
