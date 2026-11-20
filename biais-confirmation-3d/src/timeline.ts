import { Easing, interpolate, random, spring } from 'remotion';
import voice from './voice.json';

/*
 * « Le biais de confirmation ».
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   il serre sa sphère rouge (son opinion) contre lui
export const B = { from: 120, to: 300 }; // les faits : il repousse les bleus, garde les rouges
export const C = { from: 300, to: 450 }; // zoom sur sa tête, l'aura rouge l'envahit
export const D = { from: 450, to: 600 }; // regard caméra, la sphère éclate, boutons + bannière

export const KEY = {
  bubblesIn: 122, // les bulles apparaissent
  zoomHead: 302, //  zoom sur la tête
  aura: 316, //      l'aura rouge monte
  lookCam: 452, //   il regarde la caméra
  burst: 464, //     la sphère éclate en particules
  buttons: 478, //   les boutons
  banner: 520, //    la bannière « ABONNE-TOI »
};
/* Les poussées : [frame, main (-1 gauche, 1 droite), direction (angle autour de lui)]. */
export const PUSHES: [number, -1 | 1, number][] = [
  [186, 1, 1.25],
  [222, -1, -1.3],
  [246, 1, 0.55],
  [268, -1, -0.6],
  [288, 1, 2.3],
];

/* Identité ARZA : rouge et noir. Les faits qui le contredisent en bleu. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const FACT_BLUE = '#3E9BFF';

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
/** Ressort amorti (damping 200) qui démarre à « at ». */
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });

export type Vec3 = [number, number, number];
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* -------------------------------------------------------------------------- */
/*  La sphère (son opinion) et les bulles (les faits)                           */
/* -------------------------------------------------------------------------- */

export const SPHERE_AT: Vec3 = [0, 1.2, 0.27];
export const SPHERE_R = 0.15;
/** La poussée k : 0 au repos, 1 bras tendu (aller-retour au ressort damping 200). */
export const pushAmount = (f: number, k: number) => {
  const [at] = PUSHES[k];
  return springAt(f, at - 4, 7) * (1 - springAt(f, at + 6, 12));
};

export type Bubble = { blue: boolean; angle: number; r: number; y: number; size: number; seed: number; push: number };
export const BUBBLES: Bubble[] = Array.from({ length: 42 }, (_, i) => {
  const blue = i % 7 !== 0 && i % 7 !== 3 && i % 7 !== 5; // 24 bleues, 18 rouges
  const angle = random(`b-a-${i}`) * Math.PI * 2;
  // Chaque bulle bleue est chassée par la poussée dont la direction est la plus proche.
  let push = 0;
  let best = 9;
  PUSHES.forEach(([, , dir], k) => {
    const d = Math.abs(Math.atan2(Math.sin(angle - dir), Math.cos(angle - dir)));
    if (d < best) {
      best = d;
      push = k;
    }
  });
  return {
    blue,
    angle,
    r: 0.62 + random(`b-r-${i}`) * 0.95,
    y: 0.35 + random(`b-y-${i}`) * 1.9,
    size: 0.045 + random(`b-s-${i}`) * 0.05,
    seed: i,
    push,
  };
});

/** Position d'une bulle : elle orbite doucement ; les bleues sont chassées au loin, les rouges se rapprochent. */
export const bubbleState = (b: Bubble, f: number): { pos: Vec3; scale: number; glow: number } => {
  const appear = springAt(f, KEY.bubblesIn + (b.seed % 12) * 1.5, 16);
  let a = b.angle + f * (0.004 + (b.seed % 5) * 0.0012);
  let r = b.r;
  let y = b.y + Math.sin(f * 0.05 + b.seed) * 0.05;
  let glow = 0.6;
  if (b.blue) {
    const at = PUSHES[b.push][0];
    const out = springAt(f, at - 1 + (b.seed % 4), 22);
    r += out * (3.2 + (b.seed % 5) * 0.5);
    y += out * (0.4 + (b.seed % 3) * 0.3);
    a += out * 0.25 * PUSHES[b.push][1];
    glow = 0.6 - 0.25 * out;
  } else {
    // Les rouges se rapprochent et brillent comme sa sphère.
    const near = springAt(f, 214 + (b.seed % 6) * 3, 40);
    r = r * (1 - 0.35 * near);
    y = y + (1.25 - y) * 0.25 * near;
    glow = 0.6 + 0.9 * near;
  }
  // Elles disparaissent quand la sphère éclate (les rouges avec elle, les bleues restent au loin).
  const pop = b.blue ? 0 : springAt(f, KEY.burst, 10);
  let pos: Vec3 = [Math.sin(a) * r, y, Math.cos(a) * r * 0.9];
  if (b.blue) {
    // Pendant le zoom, les bleues dérivent derrière lui : floues, à l'arrière-plan.
    const back = springAt(f, KEY.zoomHead - 10, 60);
    const wall: Vec3 = [(random(`b-wx-${b.seed}`) - 0.5) * 3.2, 0.9 + random(`b-wy-${b.seed}`) * 2.0, -2.2 - random(`b-wz-${b.seed}`) * 1.8];
    pos = mix3(pos, wall, back);
  }
  return { pos, scale: b.size * appear * (1 - pop) * (b.blue ? 1 + 0.6 * springAt(f, KEY.zoomHead - 10, 60) : 1), glow };
};

/** Éclatement de la sphère : 0 avant, monte à 1. */
export const burstAt = (f: number) => lerp(f, [KEY.burst, KEY.burst + 34], [0, 1], Easing.out(Easing.cubic));

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation) — mouvements au ressort damping 200    */
/* -------------------------------------------------------------------------- */

export const FACE: Vec3 = [0, 1.66, 0.14];

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  if (f < B.from) {
    // Hook : contre-plongée rapprochée, il serre sa sphère ; push-in lent.
    const t = lerp(f, [0, A.to], [0, 1], null);
    return { pos: mix3([0.32, 1.12, 2.15], [0.18, 1.2, 1.7], t), target: [0, 1.32, 0.1], focus: [0, 1.4, 0.2], fov: 40 };
  }
  if (f < C.from) {
    // Les faits : on recule (ressort) pour voir les bulles tout autour, légère orbite pendant les poussées.
    const s = springAt(f, KEY.bubblesIn, 28);
    const t = lerp(f, [KEY.bubblesIn + 28, C.from], [0, 1], null);
    const a = 0.22 - 0.4 * t;
    const wide: Vec3 = [Math.sin(a) * 4.3, 1.55, Math.cos(a) * 4.3];
    return { pos: mix3([0.18, 1.2, 1.7], wide, s), target: mix3([0, 1.32, 0.1], [0, 1.25, 0], s), focus: [0, 1.4, 0.2], fov: 42 };
  }
  if (f < D.from) {
    // Zoom sur sa tête : l'aura rouge l'envahit, les bulles bleues floues au fond.
    const s = springAt(f, KEY.zoomHead, 24);
    const t = lerp(f, [KEY.zoomHead + 24, D.from], [0, 1], null);
    const wide: Vec3 = [Math.sin(-0.18) * 4.3, 1.55, Math.cos(-0.18) * 4.3];
    return { pos: mix3(wide, [0.36 - 0.14 * t, 1.62, 1.75 - 0.3 * t], s), target: mix3([0, 1.25, 0], [0, 1.62, 0.05], s), focus: FACE, fov: 38 };
  }
  // Regard caméra : plan poitrine, assez large pour les boutons et la bannière.
  const s = springAt(f, KEY.lookCam, 24);
  return { pos: mix3([0.22, 1.62, 1.45], [0, 1.48, 3.0], s), target: mix3([0, 1.62, 0.05], [0, 1.12, 0], s), focus: FACE, fov: mixN(38, 42, s) };
};
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;

export const dofAt = (f: number) => {
  const close = window01(f, KEY.zoomHead, KEY.zoomHead + 20, D.from, D.from + 20);
  return { range: 1.6 - close * 0.9, bokeh: 3.2 + close * 2.5 };
};

/* -------------------------------------------------------------------------- */
/*  Version TikTok « dynamique » : la voix donne le tempo                       */
/* -------------------------------------------------------------------------- */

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

type Variant = { orbit?: number; dolly?: number; up?: number };
const VARIANTS: Variant[] = [{}, { dolly: 0.16 }, { orbit: 0.42, dolly: 0.04 }, { dolly: -0.14, up: 0.14 }, { orbit: -0.4, dolly: 0.08 }];

/** Caméra en temps vidéo : plan de base + nouvel angle à chaque coupe + coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const base = cameraAt(warp(videoFrame));
  let idx = 0;
  for (let i = 0; i < CUTS.length; i++) if (CUTS[i] <= videoFrame) idx = i;
  // Plans « purs » : l'arrivée des bulles (plan large), le zoom sur la tête,
  // et la fin (la sphère éclate, les boutons) : on doit tout voir et tout lire.
  const bubbles = unwarp(KEY.bubblesIn);
  const zoom = unwarp(KEY.zoomHead);
  const pure =
    (videoFrame >= bubbles - 2 && videoFrame < bubbles + 26) ||
    (videoFrame >= zoom - 2 && videoFrame < zoom + 24) ||
    videoFrame >= SENTENCES.c7.from;
  const vr = pure ? {} : VARIANTS[idx % VARIANTS.length];
  const [tx, ty, tz] = base.target;
  let dx = base.pos[0] - tx;
  let dz = base.pos[2] - tz;
  const a = vr.orbit ?? 0;
  [dx, dz] = [dx * Math.cos(a) + dz * Math.sin(a), -dx * Math.sin(a) + dz * Math.cos(a)];
  let pos: Vec3 = [tx + dx, base.pos[1] + (vr.up ?? 0), tz + dz];
  const t = videoFrame - CUTS[idx];
  const snap = idx > 0 && !pure ? 0.04 * Math.exp(-t / 2.5) : 0;
  let punch = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) punch += 0.07 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= SENTENCES.c7.from ? 0.15 : pure ? 0.3 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
