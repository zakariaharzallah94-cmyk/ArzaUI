import { Easing, interpolate, random, spring } from 'remotion';
import voice from './voice.json';

/*
 * « L'illusion de contrôle ».
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   tempête d'objets ; il tire sur les fils, épuisé
export const B = { from: 120, to: 300 }; // gros plans sur les mains ; plus il tire, plus il s'emmêle
export const C = { from: 300, to: 450 }; // il lâche un fil, l'objet tombe ; il souffle ; hologramme du cerveau
export const D = { from: 450, to: 600 }; // il s'assoit, calme ; les objets flottent ; boutons + bannière

export const KEY = {
  tangle: 212, //   il s'emmêle (contre-plongée)
  release: 306, //  il lâche un fil
  land: 326, //     l'objet touche le sol
  gone: 340, //     il a disparu
  exhale: 316, //   il souffle
  holo: 362, //     hologramme du cerveau
  holoCam: 389, //  la caméra monte sur l'hologramme (sur une coupe)
  letGo: 452, //    il lâche tous les fils
  sit: 462, //      il s'assoit
  buttons: 486, //  les boutons
  banner: 520, //   la bannière
};

/* Identité ARZA : rouge et noir ; rim light cyan pour le héros. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const CYAN = '#29E6FF';

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
/** Ressort amorti (damping 200) qui démarre à « at ». */
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });

export type Vec3 = [number, number, number];
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale3 = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const norm3 = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/* -------------------------------------------------------------------------- */
/*  Tempête : « temps » de la tempête (rapide, puis lent et calme)              */
/* -------------------------------------------------------------------------- */

/** Temps intégré de la tempête : vitesse 1 au début, 1,5 quand il s'emmêle, 0,25 une fois calme (continu). */
export const stormTime = (f: number) => {
  const a = Math.min(f, 212);
  const b = Math.max(0, Math.min(f, 306) - 212) * 1.5;
  const c = Math.max(0, Math.min(f, 452) - 306) * 0.6;
  const d = Math.max(0, f - 452) * 0.25;
  return a + b + c + d;
};
/** Agitation : 1 dans la tempête, ~0,2 quand il lâche prise. */
export const chaos = (f: number) => mixN(lerp(f, [0, 212, 260], [0.8, 1, 1.35]), 0.6, springAt(f, KEY.release, 30)) * (1 - 0.72 * springAt(f, KEY.letGo, 40));

/** Bruit lisse (somme de sinus à phases aléatoires) : mouvement brownien fluide et déterministe. */
export const smooth = (seed: string, t: number) => {
  let v = 0;
  for (let o = 0; o < 3; o++) {
    const fr = 0.015 + random(`${seed}-f${o}`) * 0.05 * (o + 1);
    v += Math.sin(t * fr + random(`${seed}-p${o}`) * 6.283) / (o + 1);
  }
  return v / 1.83;
};

/* -------------------------------------------------------------------------- */
/*  Le héros et ses mains                                                       */
/* -------------------------------------------------------------------------- */

/** Il pivote un peu en tirant ; immobile une fois assis. */
export const heroRot = (f: number) => 0.14 * Math.sin(f * 0.06) * (1 - springAt(f, KEY.letGo, 30));
/** Hauteur du bassin : debout 0,9 ; assis par terre 0,3 (ressort lent). */
export const heroHip = (f: number) => mixN(0.9, 0.3, springAt(f, KEY.sit, 40));

/** Les objets, chacun attaché (fil) à une main. */
export const OBJECTS: { kind: 'phone' | 'book' | 'note'; hand: 0 | 1; color: string }[] = [
  { kind: 'phone', hand: 1, color: '#7fd8ff' },
  { kind: 'book', hand: 0, color: '#e8322f' },
  { kind: 'note', hand: 1, color: '#ffffff' },
  { kind: 'book', hand: 1, color: '#f2b632' },
  { kind: 'phone', hand: 0, color: '#ff6b6b' },
  { kind: 'note', hand: 0, color: CYAN },
  { kind: 'book', hand: 0, color: '#3d7bff' },
  { kind: 'phone', hand: 1, color: '#9be7a0' },
  { kind: 'note', hand: 1, color: '#ffffff' },
  { kind: 'book', hand: 1, color: '#e8e8e8' },
  { kind: 'phone', hand: 0, color: '#ffd36b' },
  { kind: 'note', hand: 0, color: BRAND_RED },
];
/** Le fil d'un objet apparaît à cette frame (4 au début, puis de plus en plus : il s'emmêle). */
export const threadFrom = (k: number) => [0, 0, 0, 0, 30, 70, 130, 150, 180, 214, 236, 258][k];
/** Fils encore tenus : le n° 0 est lâché ; tous lâchés à la fin. */
export const threadOn = (f: number, k: number) => {
  const born = lerp(f, [threadFrom(k), threadFrom(k) + 6], [0, 1]);
  const cut = k === 0 ? 1 - lerp(f, [KEY.release, KEY.release + 4], [0, 1]) : 1 - lerp(f, [KEY.letGo + 2 * (k % 5), KEY.letGo + 10 + 2 * (k % 5)], [0, 1]);
  return born * cut;
};

/** Les coups secs : chaque main tire, en alternance, sur un de ses fils. */
type Yank = { at: number; hand: 0 | 1; obj: number };
export const YANKS: Yank[] = (() => {
  const out: Yank[] = [];
  let f = 4;
  let n = 0;
  while (f < 300) {
    const hand = (n % 2) as 0 | 1;
    const mine = OBJECTS.map((o, k) => ({ o, k })).filter(({ o, k }) => o.hand === hand && threadFrom(k) <= f && !(k === 0 && f > KEY.release - 10));
    const pick = mine[Math.floor(random(`yank-${n}`) * mine.length)]?.k ?? hand;
    out.push({ at: f, hand, obj: pick });
    f += f < 120 ? 11 : f < 212 ? 9 : 7; // de plus en plus frénétique
    n++;
  }
  return out;
})();
/** Impulsion d'un coup sec (ressort damping 200) : tire, puis relâche. */
const pulse = (f: number, at: number) => springAt(f, at, 6) * (1 - springAt(f, at + 6, 12));

const SHOULDER: [Vec3, Vec3] = [
  [-0.21, 1.34, 0],
  [0.21, 1.34, 0],
];
const rotY = (p: Vec3, a: number): Vec3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];

/** Position d'une main (repère local du héros) pendant qu'il tire : vers l'objet, puis ramenée vers lui. */
export const handLocal = (f: number, hand: 0 | 1): Vec3 => {
  let last: Yank | undefined;
  for (const y of YANKS) if (y.hand === hand && y.at <= f) last = y;
  const sh = SHOULDER[hand];
  const objK = last?.obj ?? hand;
  const o = rotY(objectPos(f, objK, true), -heroRot(f));
  const dir = norm3([o[0] - sh[0], o[1] - sh[1], o[2] - sh[2]]);
  const reach = add3(sh, scale3(dir, 0.46));
  const chest: Vec3 = [sh[0] * 0.7, 1.12, 0.3];
  const p = last ? pulse(f, last.at) : 0;
  return mix3(reach, chest, 0.25 + 0.6 * p);
};
/** Position monde d'une main (le héros est à l'origine). */
export const handWorld = (f: number, hand: 0 | 1): Vec3 => rotY(handLocal(f, hand), heroRot(f));

/* -------------------------------------------------------------------------- */
/*  Les objets                                                                  */
/* -------------------------------------------------------------------------- */

/** Position d'un objet : orbite agitée + mouvement brownien + secousses des fils (ressorts). */
export const objectPos = (f: number, k: number, noYank = false): Vec3 => {
  const r = (s: string) => random(`obj-${k}-${s}`);
  const t = stormTime(f);
  const sit = springAt(f, KEY.sit, 40);
  const ch = chaos(f);
  const R = mixN(0.85 + r('R') * 0.5, 0.9 + r('R') * 0.45, sit);
  // L'objet n° 0 (celui qu'il lâchera) reste devant lui, à droite, pour qu'on le voie tomber.
  const ang = k === 0 ? 0.75 + 0.25 * Math.sin(t * 0.03) : r('a') * 6.283 + (r('d') > 0.5 ? 1 : -1) * (0.012 + r('w') * 0.012) * t;
  const h = k === 0 ? 1.55 : mixN(0.85 + r('h') * 1.35, 0.55 + r('h') * 1.35, sit);
  let p: Vec3 = [Math.sin(ang) * R, h, Math.cos(ang) * R * 0.85 - 0.05];
  p = add3(p, scale3([smooth(`ox${k}`, t * 1.6), smooth(`oy${k}`, t * 1.6), smooth(`oz${k}`, t * 1.6)], 0.16 * ch + 0.05));
  if (!noYank && f < KEY.letGo + 20) {
    // Chaque coup sec le tire vers les mains, puis il résiste et repart plus loin.
    const toHero = norm3([-p[0], 1.25 - p[1], -p[2]]);
    let d = 0;
    for (const y of YANKS) if (y.obj === k && y.at <= f && f - y.at < 60) d += 0.24 * pulse(f, y.at) - 0.12 * springAt(f, y.at + 6, 10) * (1 - springAt(f, y.at + 16, 18));
    p = add3(p, scale3(toHero, d));
  }
  return p;
};

/** L'objet lâché : il tombe, touche le sol et disparaît. */
export const fallen = (f: number): { pos: Vec3; s: number } | null => {
  if (f < KEY.release) return null;
  const p0 = objectPos(KEY.release, 0, true);
  const t = (f - KEY.release) / FPS;
  const y = Math.max(0.06, p0[1] - 4.9 * t * t);
  return { pos: [p0[0] + 0.15 * t, y, p0[2] + 0.1 * t], s: 1 - lerp(f, [KEY.land + 4, KEY.gone], [0, 1]) };
};

/** Rotation (culbutes) d'un objet. */
export const objectSpin = (f: number, k: number): Vec3 => {
  const t = stormTime(f);
  return [smooth(`rx${k}`, t * 2) * 1.6 + t * 0.02 * (k % 2 ? 1 : -1), smooth(`ry${k}`, t * 2) * 2 + t * 0.015, smooth(`rz${k}`, t * 2) * 1.2];
};

/** Hologramme du cerveau. */
export const holo = (f: number) => springAt(f, KEY.holo, 18) * (1 - springAt(f, KEY.sit + 10, 20));

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation), au ressort damping 200                */
/* -------------------------------------------------------------------------- */

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  if (f < B.from) {
    // Hook : de face, la tempête tourne autour de lui ; la caméra tourne doucement.
    const az = lerp(f, [0, A.to], [-0.28, 0.12], null);
    const r = lerp(f, [0, A.to], [3.7, 3.3], null);
    return { pos: [Math.sin(az) * r, 1.45, Math.cos(az) * r], target: [0, 1.42, 0], focus: [0, 1.5, 0.2], fov: 44 };
  }
  if (f < KEY.tangle) {
    // Gros plan sur les mains qui tirent les fils.
    const s = springAt(f, B.from, 30);
    const hw = mix3(handWorld(f, 0), handWorld(f, 1), 0.5);
    return { pos: mix3([1.25, 1.1, 1.45], [1.0, 1.12, 1.15], s), target: [hw[0] * 0.5, 1.28, 0.2], focus: [hw[0], hw[1], hw[2]], fov: 46 };
  }
  if (f < C.from) {
    // Contre-plongée : les fils s'emmêlent tout autour de lui.
    const s = springAt(f, KEY.tangle, 30);
    return { pos: mix3([-1.1, 0.75, 2.2], [-0.8, 0.7, 1.85], s), target: [0, 1.55, 0], focus: [0, 1.5, 0.2], fov: 50 };
  }
  if (f < KEY.holoCam) {
    // Il lâche un fil : plan moyen, l'objet tombe.
    const s = springAt(f, C.from, 30);
    return { pos: mix3([0.4, 1.45, 3.1], [0.3, 1.42, 2.75], s), target: [0.12, 1.32, 0], focus: [0, 1.5, 0.2], fov: 46 };
  }
  if (f < KEY.letGo) {
    // Hologramme du cerveau au-dessus de sa tête.
    const s = springAt(f, KEY.holoCam, 40);
    return { pos: mix3([0.1, 1.95, 2.4], [0.05, 2.0, 1.8], s), target: [0, 1.98, 0], focus: [0, 2.2, 0], fov: 44 };
  }
  // La caméra recule ; il s'assoit, calme, les objets flottent autour de lui.
  const s = springAt(f, KEY.letGo, 50);
  return { pos: mix3([0.05, 2.0, 1.8], [0, 1.15, 4.3], s), target: mix3([0, 1.98, 0], [0, 0.6, 0], s), focus: [0, 0.9, 0.2], fov: 44 };
};

export const dofAt = (f: number) => {
  const close = window01(f, B.from, B.from + 10, KEY.tangle - 1, KEY.tangle);
  return { range: 1.6 - close * 0.7, bokeh: 2.6 + close * 1.2 };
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
const VARIANTS: Variant[] = [{}, { dolly: 0.16 }, { orbit: 0.38, dolly: 0.04 }, { dolly: -0.12, up: 0.12 }, { orbit: -0.36, dolly: 0.08 }];

/** Caméra en temps vidéo : plan de base + nouvel angle à chaque coupe + coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const base = cameraAt(warp(videoFrame));
  let idx = 0;
  for (let i = 0; i < CUTS.length; i++) if (CUTS[i] <= videoFrame) idx = i;
  // Plans « purs » : l'objet qui tombe, et la fin (la caméra recule ; boutons et bannière à lire).
  const pure = (videoFrame >= unwarp(KEY.release) - 4 && videoFrame < unwarp(KEY.gone)) || videoFrame >= Math.max(...CUTS.filter((c) => c <= SENTENCES.c7.from));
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
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= SENTENCES.c7.from ? 0.15 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
