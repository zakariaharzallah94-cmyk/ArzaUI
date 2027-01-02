import { Easing, interpolate } from 'remotion';

/* Format TikTok : 1080x1920, 30 fps, 60 s. */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 60 * FPS; // 1800 frames

/* Les 4 séquences (en frames). */
export const S1 = { from: 0, duration: 450 }; //  0-15 s · Le problème
export const S2 = { from: 450, duration: 450 }; // 15-30 s · L'illusion
export const S3 = { from: 900, duration: 450 }; // 30-45 s · La solution
export const S4 = { from: 1350, duration: 450 }; // 45-60 s · Le hack

/* Moments clés de l'animation. */
export const INHALE = { start: 915, peak: 975, end: 1035 }; // grande inspiration
export const REACH = { start: 985, end: 1060, release: 1250, rest: 1310 }; // main vers la sphère
export const UNTANGLE = { start: 1060, stagger: 5, duration: 70 }; // les fils se dénouent
export const WRITE = { start: 1400, lineFrames: 52, lines: 6 }; // le Héros écrit

/** Interpolation bornée des deux côtés (extrapolateRight: 'clamp' imposé). */
export const lerpClamp = (
  frame: number,
  input: number[],
  output: number[],
  easing?: (t: number) => number,
): number =>
  interpolate(frame, input, output, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });

export const EASE = Easing.inOut(Easing.cubic);

type Vec3 = [number, number, number];
type CameraKey = { f: number; pos: Vec3; target: Vec3; focus: Vec3 };

/*
 * Mouvements de caméra continus sur les 60 s. Entre deux clés, la position,
 * la cible et le point de mise au point (Depth of Field) sont interpolés.
 */
const HERO_HEAD: Vec3 = [0, 1.6, 0.05];
const SPHERE: Vec3 = [0, 2.45, 0.1];
const PAPER: Vec3 = [0, 1.0, 0.5];

export const SPHERE_CENTER = SPHERE;

const CAMERA: CameraKey[] = [
  // S1 : plan large du bureau, lent push-in
  { f: 0, pos: [1.15, 1.95, 4.6], target: [0, 1.72, 0.25], focus: HERO_HEAD },
  { f: 430, pos: [0.85, 1.9, 3.85], target: [0, 1.78, 0.25], focus: HERO_HEAD },
  // S2 : zoom rapide sur la sphère chaotique
  { f: 485, pos: [0.42, 2.52, 2.05], target: [0, 2.42, 0.1], focus: SPHERE },
  { f: 880, pos: [0.16, 2.48, 1.7], target: [0, 2.44, 0.1], focus: SPHERE },
  // S3 : on recule pour voir le Héros tendre la main
  { f: 950, pos: [-0.8, 2.1, 4.3], target: [0, 2.0, 0.25], focus: SPHERE },
  { f: 1330, pos: [-0.5, 2.15, 3.85], target: [0, 2.08, 0.25], focus: SPHERE },
  // S4 : plan calme sur le bureau, les phrases cyan flottent au-dessus
  { f: 1405, pos: [0.8, 2.15, 4.0], target: [0, 1.98, 0.35], focus: PAPER },
  { f: 1580, pos: [0.65, 2.18, 3.8], target: [0, 1.99, 0.35], focus: PAPER },
  // Recul final : le Héros remonte au centre, la jauge prend le bas de l'écran
  { f: 1800, pos: [0.5, 1.98, 4.4], target: [0, 1.62, 0.35], focus: HERO_HEAD },
];

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const cameraAt = (frame: number): { pos: Vec3; target: Vec3; focus: Vec3 } => {
  const next = CAMERA.findIndex((k) => k.f > frame);
  if (next === -1) {
    const last = CAMERA[CAMERA.length - 1];
    return { pos: last.pos, target: last.target, focus: last.focus };
  }
  if (next === 0) return CAMERA[0];
  const a = CAMERA[next - 1];
  const b = CAMERA[next];
  const t = lerpClamp(frame, [a.f, b.f], [0, 1], EASE);
  return {
    pos: lerp3(a.pos, b.pos, t),
    target: lerp3(a.target, b.target, t),
    focus: lerp3(a.focus, b.focus, t),
  };
};
