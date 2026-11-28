import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « L'effet Dunning-Kruger ».
 * Le décor est la courbe elle-même : une montagne d'argile dont la crête rouge (néon) dessine
 * confiance (hauteur) en fonction de la compétence (gauche -> droite) : le « mont Stupide »,
 * la vallée du doute, puis la pente de l'expertise.
 * Horloge d'animation 0–600 calée sur la voix (warp()).
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

export const A = { from: 0, to: 120 }; //   il trône au sommet, sûr de lui
export const B = { from: 120, to: 300 }; // la courbe se dessine ; il glisse et tombe dans la vallée ; l'expert doute
export const C = { from: 300, to: 450 }; // vue d'ensemble : le nom de l'effet, travelling le long de la courbe
export const D = { from: 450, to: 600 }; // regard caméra ; boutons + bannière

export const KEY = {
  draw: 120, //      la crête néon se dessine
  stupid: 134, //    « MONT STUPIDE »
  fall: 206, //      il glisse
  land: 244, //      il arrive dans la vallée
  valley: 256, //    « VALLÉE DU DOUTE » ; l'expert apparaît, doute
  expert: 262,
  axes: 304, //      axes CONFIANCE / COMPÉTENCE
  travel: 356,
  getUp: 452, //     il se relève et regarde la caméra
  buttons: 486,
  banner: 520,
};

export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const CYAN = '#29E6FF';

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });

export type Vec3 = [number, number, number];
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;

/* -------------------------------------------------------------------------- */
/*  La courbe (profil de la montagne)                                          */
/* -------------------------------------------------------------------------- */

/** Points de contrôle (x = compétence, y = confiance). */
export const CURVE_PTS: [number, number][] = [
  [-2.6, 0.2],
  [-2.25, 1.1],
  [-1.85, 2.75],
  [-1.55, 3.2],
  [-1.2, 2.85],
  [-0.65, 1.3],
  [-0.1, 0.55],
  [0.35, 0.5],
  [0.95, 0.85],
  [1.65, 1.55],
  [2.6, 2.25],
];
/** Profil échantillonné (Catmull-Rom), pour lire la hauteur à une abscisse donnée. */
export const PROFILE: [number, number][] = (() => {
  const out: [number, number][] = [];
  const P = CURVE_PTS;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(i - 1, 0)];
    const p1 = P[i];
    const p2 = P[i + 1];
    const p3 = P[Math.min(i + 2, P.length - 1)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(P[P.length - 1]);
  return out;
})();
export const heightAt = (x: number) => {
  for (let i = 1; i < PROFILE.length; i++) {
    const [x0, y0] = PROFILE[i - 1];
    const [x1, y1] = PROFILE[i];
    if (x <= x1) return y0 + ((x - x0) / Math.max(x1 - x0, 1e-6)) * (y1 - y0);
  }
  return PROFILE[PROFILE.length - 1][1];
};
export const slopeAt = (x: number) => Math.atan2(heightAt(x + 0.03) - heightAt(x - 0.03), 0.06);

export const PEAK_X = -1.55;
export const VALLEY_X = 0.15;
export const EXPERT_X = 1.9;

/** Le héros : au sommet, puis il glisse (ressort) jusqu'au fond de la vallée. */
export const heroX = (f: number) => mixN(PEAK_X + 0.05, VALLEY_X, Easing.in(Easing.quad)(Math.min(1, Math.max(0, (f - KEY.fall) / (KEY.land - KEY.fall)))));
export const sliding = (f: number) => window01(f, KEY.fall - 4, KEY.fall + 2, KEY.land, KEY.land + 6);
export const seated = (f: number) => springAt(f, KEY.land - 2, 10) * (1 - springAt(f, KEY.getUp, 26));

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation)                                        */
/* -------------------------------------------------------------------------- */

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const peakTop: Vec3 = [PEAK_X, heightAt(PEAK_X) + 1.4, 0];
  if (f < B.from) {
    // Hook : contre-plongée, il trône au sommet, la crête rouge sous ses pieds.
    const t = lerp(f, [0, A.to], [0, 1], null);
    return { pos: mix3([-0.35, 3.75, 5.4], [-0.5, 3.8, 4.8], t), target: [peakTop[0] + 0.1, peakTop[1] - 0.2, 0], focus: peakTop, fov: 44 };
  }
  if (f < KEY.fall - 6) {
    // La courbe se dessine : plan large, tout le relief.
    const s = springAt(f, B.from, 40);
    return { pos: mix3([-0.1, 2.9, 13.2], [-0.15, 2.8, 12.4], s), target: [-0.15, 2.1, 0], focus: [0, 2, 0], fov: 48 };
  }
  if (f < KEY.valley) {
    // Il glisse : la caméra le suit le long de la pente.
    const x = heroX(f);
    const y = heightAt(x);
    return { pos: [x + 1.0, y + 1.55, 3.6], target: [x + 0.2, y + 0.75, 0], focus: [x, y + 0.6, 0], fov: 44 };
  }
  if (f < C.from) {
    // Dans la vallée, au premier plan ; l'expert, plus haut, doute.
    const s = springAt(f, KEY.valley, 30);
    return { pos: mix3([0.3, 2.0, 5.6], [0.35, 1.95, 5.1], s), target: [0.95, 2.3, 0], focus: [0.9, 1.6, 0], fov: 46 };
  }
  if (f < KEY.travel) {
    // Vue d'ensemble : le nom de l'effet, les axes.
    const s = springAt(f, C.from, 40);
    return { pos: mix3([-0.1, 2.8, 13.4], [-0.15, 2.7, 12.6], s), target: [-0.1, 2.0, 0], focus: [0, 2, 0], fov: 48 };
  }
  if (f < D.from) {
    // Travelling le long de la crête, du sommet vers l'expertise.
    // Le sommet vide, le drapeau « EXPERT » renversé : la caméra tourne lentement autour.
    const az = lerp(f, [KEY.travel, D.from], [0.55, -0.25]);
    const c: Vec3 = [PEAK_X - 0.2, heightAt(PEAK_X) + 0.5, 0];
    return { pos: [c[0] + Math.sin(az) * 5.2, c[1] + 1.5, Math.cos(az) * 5.2], target: [c[0], heightAt(PEAK_X) + 0.25, 0], focus: [PEAK_X - 0.35, heightAt(PEAK_X) + 0.6, 0], fov: 44 };
  }
  // Il se relève et nous regarde : de face, de quoi lire boutons et bannière.
  const s = springAt(f, D.from, 30);
  const y = heightAt(VALLEY_X);
  return { pos: mix3([VALLEY_X + 0.6, y + 1.7, 3.9], [VALLEY_X, y + 1.6, 3.3], s), target: [VALLEY_X, y + 1.4, 0], focus: [VALLEY_X, y + 1.6, 0], fov: 44 };
};

export const dofAt = (f: number) => {
  const wide = window01(f, B.from, B.from + 6, KEY.fall - 8, KEY.fall - 6) + window01(f, C.from, C.from + 6, KEY.travel - 2, KEY.travel);
  return { range: 1.6 + wide * 6, bokeh: 2.8 - wide * 1.6 };
};

/* -------------------------------------------------------------------------- */
/*  Calage sur la voix                                                          */
/* -------------------------------------------------------------------------- */

export const VIDEO_DURATION: number = voice.duration;
export const CHUNKS: { from: number; to: number; text: string; kind: string; sentence: string }[] = voice.chunks;
export const SENTENCES = voice.sentences as Record<string, { from: number; to: number }>;
export const CUTS: number[] = voice.cuts;
export const PUNCHES: number[] = voice.punches;
const ANCHORS = voice.anchors as [number, number][];
export const CTA_FROM = SENTENCES.c7.from;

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
export const warp = (videoFrame: number): number => remap(videoFrame, 0, 1);
export const unwarp = (animFrame: number): number => Math.round(remap(animFrame, 1, 0));

type Variant = { orbit?: number; dolly?: number; up?: number };
const VARIANTS: Variant[] = [{}, { dolly: 0.14 }, { orbit: 0.3, dolly: 0.04 }, { dolly: -0.1, up: 0.1 }, { orbit: -0.3, dolly: 0.08 }];

export const cameraVideo = (videoFrame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const f = warp(videoFrame);
  const base = cameraAt(f);
  let idx = 0;
  for (let i = 0; i < CUTS.length; i++) if (CUTS[i] <= videoFrame) idx = i;
  // Plans « purs » : la glissade (caméra qui suit), les plans larges (lisibles) et la fin.
  const pure =
    (f >= KEY.fall - 6 && f < C.from) ||
    (f >= B.from && f < KEY.fall - 6) ||
    (f >= C.from && f < D.from) ||
    videoFrame >= Math.max(...CUTS.filter((c) => c <= CTA_FROM));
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
    if (d >= 0 && d < 16) punch += 0.06 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= CTA_FROM ? 0.15 : pure ? 0.3 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
