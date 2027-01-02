import { Easing, interpolate } from 'remotion';

/*
 * « L'effet projecteur » — toutes les frames clés au même endroit.
 * 1080×1920, 30 fps, 720 frames (24 s).
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 720;

export const S1 = { from: 0, to: 120 }; //    0–4 s   le héros marche, le projecteur le suit
export const S2 = { from: 120, to: 300 }; //  4–10 s  la tache, la panique
export const S3 = { from: 300, to: 450 }; //  10–15 s il regarde autour de lui
export const S4 = { from: 450, to: 600 }; //  15–20 s dézoom brutal : chacun son projecteur
export const S5 = { from: 600, to: 720 }; //  20–24 s regard caméra, le projecteur s'éteint

export const KEY = {
  zoomTorso: 122, //   coupe + zoom sur le torse
  stain: 148, //       la tache rouge apparaît
  panic: 172, //       yeux écarquillés, sueur
  blinding: 200, //    le projecteur devient aveuglant
  dezoom: 452, //      dézoom brutal
  spotsOn: 482, //     les autres projecteurs s'allument un par un
  spotOff: 616, //     le projecteur du héros s'éteint
  breathe: 640, //     il respire
  gauge: 652, //       jauge ROAD TO 1000
};

/* Identité ARZA : rouge et noir. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const STAIN_RED = '#D61F2C';

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/** interpolate() toujours borné des deux côtés. */
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });

export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));

export type Vec3 = [number, number, number];

/* Le héros marche vers nous puis s'arrête au centre de la pièce. */
export const heroZ = (frame: number) => lerp(frame, [0, 112], [-4.2, 0], Easing.out(Easing.quad));
export const walking = (frame: number) => 1 - lerp(frame, [96, 116], [0, 1]);

/* Puissance du projecteur du héros : normal, aveuglant pendant la panique, éteint à la fin. */
export const heroSpot = (frame: number) =>
  (1 + 1.6 * window01(frame, KEY.blinding, KEY.blinding + 40, S3.from + 30, S3.to)) * (1 - lerp(frame, [KEY.spotOff, KEY.spotOff + 22], [0, 1]));

/* La foule : un anneau irrégulier autour du héros (graines fixes, aucune valeur aléatoire). */
export type Person = { x: number; z: number; rotY: number; color: string; phone: boolean; seed: number; on: number };
const COLORS = ['#c9b8a6', '#9fb3c8', '#c7a2a2', '#a9c2a0', '#b9a8c9', '#d0c49a', '#a7c3c4', '#c4a98f'];
export const CROWD: Person[] = [
  [-1.7, -0.9], [-2.5, 0.4], [-1.3, 1.5], [1.6, -1.1], [2.4, 0.3], [1.4, 1.6], [-0.6, -2.4], [0.9, -2.6],
  [-3.2, -1.9], [3.1, -1.8], [-2.8, 2.4], [2.9, 2.5], [0.1, 3.0], [-0.4, -4.3], [-3.9, 0.6], [3.8, 0.9],
].map(([x, z], i) => ({
  x,
  z,
  rotY: Math.atan2(-x, 3.5 - z) + (i % 3 - 1) * 0.5, // de travers : personne ne regarde le héros
  color: COLORS[i % COLORS.length],
  phone: i % 2 === 0,
  seed: i * 1.7,
  on: KEY.spotsOn + [0, 4, 7, 10, 12, 15, 17, 20, 22, 24, 27, 29, 31, 34, 36, 38][i],
}));

/* -------------------------------------------------------------------------- */
/*  Caméra                                                                     */
/* -------------------------------------------------------------------------- */

const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const cameraAt = (frame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const z = heroZ(frame);
  const head: Vec3 = [0, 1.55, z];
  // S1 : la caméra recule devant le héros qui marche, en légère plongée.
  if (frame < S2.from) {
    const t = lerp(frame, [0, S1.to], [0, 1]);
    return { pos: [0.35 - t * 0.2, 1.95 - t * 0.15, z + 4.3 - t * 0.7], target: [0, 1.32, z], focus: head, fov: 40 };
  }
  // S2 : coupe, zoom sur le torse (la tache), puis on remonte vers le visage paniqué.
  if (frame < S3.from) {
    const zoom = lerp(frame, [S2.from, S2.from + 16], [0, 1], Easing.out(Easing.cubic));
    const up = lerp(frame, [KEY.panic - 4, KEY.panic + 26], [0, 1]);
    const pos = mix3([0.1, 1.3, 2.4], [0.05, 1.28, 1.2], zoom);
    const target = mix3([0, 1.24, 0.1], [0, 1.78, 0], up);
    return { pos: [pos[0], pos[1] + up * 0.42, pos[2] + up * 0.75], target, focus: mix3([0, 1.24, 0.15], [0, 1.6, 0.15], up), fov: 38 };
  }
  // S3 : plan poitrine, légère orbite pendant qu'il regarde autour de lui.
  if (frame < S4.from) {
    const a = lerp(frame, [S3.from, S3.to], [-0.25, 0.25]);
    return { pos: [Math.sin(a) * 2.1, 1.72, Math.cos(a) * 2.1], target: [0, 1.78, 0], focus: [0, 1.6, 0.1], fov: 38 };
  }
  // S4 : dézoom brutal (interpolate + sortie exponentielle), puis légère dérive.
  if (frame < S5.from) {
    const t = lerp(frame, [KEY.dezoom, KEY.dezoom + 24], [0, 1], Easing.out(Easing.exp));
    const drift = lerp(frame, [KEY.dezoom + 24, S5.from], [0, 1], null);
    const pos = mix3([0, 1.72, 2.1], [0, 9.2, 10.8], t);
    return { pos: [pos[0] + drift * 0.4, pos[1] + drift * 0.3, pos[2] + drift * 0.5], target: mix3([0, 1.78, 0], [0, 0.6, -0.2], t), focus: [0, 1, 0], fov: 38 + t * 4 };
  }
  // S5 : le héros face caméra, plan rapproché, push-in lent.
  const t = lerp(frame, [S5.from, DURATION], [0, 1]);
  return { pos: [0, 1.62, 2.3 - t * 0.35], target: [0, 1.85, 0], focus: [0, 1.6, 0.1], fov: 38 };
};

export const dofAt = (frame: number) => {
  const wide = window01(frame, KEY.dezoom, KEY.dezoom + 20, S5.from - 1, S5.from);
  return { range: 0.9 + wide * 8, bokeh: 4.5 - wide * 3 };
};

/* -------------------------------------------------------------------------- */
/*  Version TikTok « dynamique » : la voix donne le tempo                       */
/* -------------------------------------------------------------------------- */

/*
 * src/voice.json (align-dyn.py) : durée réelle de la vidéo, sous-titres mot par
 * mot, coupes, coups de zoom, et la correspondance frame vidéo -> frame
 * d'animation. L'animation ci-dessus reste écrite sur son horloge 0–720 ;
 * warp() y projette chaque frame vidéo, sans temps mort.
 */
import voice from './voice.json';

export const VIDEO_DURATION: number = voice.duration;
export const CHUNKS: { from: number; to: number; text: string; kind: string; sentence: string }[] = voice.chunks;
export const SENTENCES = voice.sentences as Record<string, { from: number; to: number }>;
export const CUTS: number[] = voice.cuts;
export const PUNCHES: number[] = voice.punches;
const ANCHORS = voice.anchors as [number, number][];

const remap = (x: number, from: 0 | 1, to: 0 | 1): number => {
  if (x <= ANCHORS[0][from]) return ANCHORS[0][to];
  for (let i = 1; i < ANCHORS.length; i++) {
    if (x <= ANCHORS[i][from]) {
      const a = ANCHORS[i - 1];
      const b = ANCHORS[i];
      return a[to] + ((x - a[from]) / Math.max(b[from] - a[from], 1e-6)) * (b[to] - a[to]);
    }
  }
  return ANCHORS[ANCHORS.length - 1][to];
};
/** Frame vidéo -> frame d'animation. */
export const warp = (videoFrame: number): number => remap(videoFrame, 0, 1);
/** Frame d'animation -> frame vidéo. */
export const unwarp = (animFrame: number): number => Math.round(remap(animFrame, 1, 0));

/* Variantes de plan : à chaque coupe, un autre angle sur la même action. */
type Variant = { orbit?: number; dolly?: number; up?: number };
const VARIANTS: Variant[] = [{}, { dolly: 0.24 }, { orbit: 0.5, dolly: 0.05 }, { dolly: -0.16, up: 0.18 }, { orbit: -0.45, dolly: 0.14 }];

/** Caméra en temps vidéo : plan de base + angle de la coupe + coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const base = cameraAt(warp(videoFrame));
  let idx = 0;
  for (let i = 0; i < CUTS.length; i++) if (CUTS[i] <= videoFrame) idx = i;
  // Pendant le dézoom brutal, on garde le mouvement pur (pas de variante).
  // Plans « purs » : la tache qui apparaît (on doit la voir) et le dézoom brutal.
  const inDezoom =
    (videoFrame >= SENTENCES.c5.from && videoFrame < SENTENCES.c5.from + 22) || (videoFrame >= SENTENCES.c2.from && videoFrame < SENTENCES.c2.from + 26);
  const vr = inDezoom ? {} : VARIANTS[idx % VARIANTS.length];
  const [tx, ty, tz] = base.target;
  let dx = base.pos[0] - tx;
  let dz = base.pos[2] - tz;
  const a = vr.orbit ?? 0;
  [dx, dz] = [dx * Math.cos(a) + dz * Math.sin(a), -dx * Math.sin(a) + dz * Math.cos(a)];
  let pos: Vec3 = [tx + dx, base.pos[1] + (vr.up ?? 0), tz + dz];
  // Petit « snap » d'entrée de plan : la caméra arrive 4 % trop loin et se pose en 6 frames.
  const t = videoFrame - CUTS[idx];
  const snap = idx > 0 && !inDezoom ? 0.04 * Math.exp(-t / 2.5) : 0;
  let punch = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) punch += 0.08 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  const k = (vr.dolly ?? 0) - snap + punch;
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
