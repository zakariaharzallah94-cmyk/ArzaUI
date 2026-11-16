import { Easing, interpolate } from 'remotion';
import anim from './anim.json';
import voice from './voice.json';

/*
 * « Le coffre interdit ».
 * src/anim.json fixe le découpage : durée, scènes, instant de chaque phrase
 * (les actions et les coupes en découlent). src/voice.json, produit par
 * align-voix.py, cale la vraie voix sur ce découpage : pistes audio et
 * sous-titres mot par mot.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION: number = anim.duration;

type Sentence = { from: number; to: number; text: string };
export const V = anim.sentences as Record<string, Sentence>;
const ANIM_CHUNKS: { from: number; to: number; text: string; sentence: string }[] = anim.chunks;
export const CHUNKS: { from: number; to: number; text: string; sentence: string }[] = voice.chunks;
export const VOICE_PARTS: { file: string; from: number; frames: number }[] = voice.parts;
/* Les 4 scènes : la découverte, le pouvoir, le chaos, le choix. */
export const SCENES: { from: number; to: number }[] = anim.sections;

/** Frame où commence le groupe de mots contenant « needle » dans la phrase « id ». */
export const wordAt = (id: string, needle: string): number => {
  const c = ANIM_CHUNKS.find((x) => x.sentence === id && x.text.toLowerCase().includes(needle.toLowerCase()));
  return c ? c.from : V[id].from;
};

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/** interpolate() borné des deux côtés. */
export const lerpClamp = (
  frame: number,
  input: number[],
  output: number[],
  easing: ((t: number) => number) | null = EASE,
): number =>
  interpolate(frame, input, output, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easing ?? undefined,
  });

/** 0 -> 1 -> 0 : un élément qui apparaît puis disparaît. */
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerpClamp(frame, [a, b], [0, 1]), lerpClamp(frame, [c, d], [1, 0]));

/* -------------------------------------------------------------------------- */
/*  Mise en place                                                              */
/* -------------------------------------------------------------------------- */

type Vec3 = [number, number, number];

export const CHEST: Vec3 = [0, 0, 0.55];
export const LEO: Vec3 = [0.3, 0, -0.3];
export const TOM: Vec3 = [-0.3, 0, -0.3];
export const MONSTER: Vec3 = [0, 0, -3.3]; // derrière les deux potes : il les surplombe
export const PORTAL_A: Vec3 = [-0.45, 1.45, 1.55]; // bleu, à gauche
export const PORTAL_B: Vec3 = [1.15, 1.45, 1.55]; //  rouge, à droite

/* Moments clés (frames vidéo), calés sur les mots de la voix. */
export const KEY = {
  chestOpen: wordAt('b1', 'dedans'),
  eyes: wordAt('b1', 'cheat'),
  levitate: V.b2.from,
  quake: V.c1.from,
  monster: V.c2.from,
  tomPanic: V.c3.from,
  leoCalm: wordAt('c3', 'mais'),
  analyse: V.c4.from,
  freeze: V.d1.from,
  choiceA: V.d2.from,
  choiceB: V.d3.from,
  comment: V.d4.from,
  gauge: V.d4.from,
};

/** Après le gel de l'image (scène 4), le monde s'arrête : seule la caméra et les portails bougent. */
export const worldFrame = (frame: number): number => Math.min(frame, KEY.freeze + 12);

/** Hauteur de lévitation de Léo et de Tom. */
export const leoLift = (f: number) => lerpClamp(f, [KEY.levitate, KEY.levitate + 50], [0, 0.32]) + Math.sin(f * 0.05) * 0.03 * lerpClamp(f, [KEY.levitate, KEY.levitate + 20], [0, 1]);
export const tomLift = (f: number) => lerpClamp(f, [KEY.quake + 10, KEY.quake + 50], [0, 0.45]) + Math.sin(f * 0.07 + 1) * 0.04 * lerpClamp(f, [KEY.quake, KEY.quake + 20], [0, 1]);

/* -------------------------------------------------------------------------- */
/*  Caméra                                                                     */
/* -------------------------------------------------------------------------- */

type Shot = {
  at: number;
  pos: Vec3;
  target: Vec3;
  focus: Vec3;
  from?: Vec3;
  move?: number;
  ease?: (t: number) => number;
  orbit?: { radius: number; y: number; a0: number; a1: number };
  push?: number;
};

const head = (p: Vec3, lift = 0): Vec3 => [p[0], 1.62 + lift, p[2]];
const CHEST_TOP: Vec3 = [CHEST[0], 0.55, CHEST[2]];
const MONSTER_HEAD: Vec3 = [MONSTER[0], 3.0, MONSTER[2]];

export const shotsFor = (): Shot[] => {
  const L = 0.32; // lévitation de Léo (scènes 2 à 4)
  const T = 0.45; // lévitation de Tom (scène 3)
  return [
    // Scène 1 · plongée ultra rapide dans la forêt, le coffre, les visages
    { at: 0, from: [0.2, 9.5, 10], pos: [0, 1.25, 2.7], move: 42, ease: Easing.out(Easing.exp), target: [0, 0.9, 0], focus: CHEST_TOP },
    { at: wordAt('a1', 'coffre'), pos: [0.55, 0.62, 1.55], target: [0, 0.5, 0.5], focus: CHEST_TOP, push: 0.06 },
    { at: wordAt('a1', 'fond'), from: [0, 1.62, 2.5], pos: [0, 1.6, 2.05], move: 40, target: [0, 1.52, -0.3], focus: head(LEO) },
    // Scène 2 · le coffre explose, les cerveaux traversent Léo, il lévite
    { at: KEY.chestOpen, pos: [0, 1.15, 2.3], target: [0, 0.85, 0.3], focus: CHEST_TOP },
    { at: KEY.chestOpen + 30, pos: [0.85, 1.55, 0.95], target: head(LEO), focus: head(LEO), push: 0.05 },
    { at: KEY.eyes, from: [0.31, 1.66, 0.75], pos: [0.3, 1.65, 0.5], move: 20, target: head(LEO), focus: head(LEO) },
    { at: KEY.levitate, from: [0.95, 0.55, 1.7], pos: [0.85, 0.75, 1.5], move: 60, target: [LEO[0], 2.0, LEO[2]], focus: head(LEO, L) },
    { at: wordAt('b2', 'observer'), pos: [0, 0, 0], target: head(LEO, L), focus: head(LEO, L), orbit: { radius: 1.25, y: 2.0, a0: 0.9, a1: -0.4 } },
    { at: wordAt('b2', 'joueur'), from: [0, 1.7, 2.6], pos: [0, 1.85, 3.3], move: 50, target: [0, 1.5, -0.3], focus: head(LEO, L) },
    // Scène 3 · la gravité lâche, le monstre surgit, panique contre analyse
    { at: KEY.quake, from: [-0.9, 1.45, 3.4], pos: [-0.7, 1.6, 3.0], move: 40, target: [0, 1.55, -0.5], focus: head(TOM, T) },
    { at: KEY.monster, from: [0, 0.55, 4.4], pos: [0, 0.7, 3.8], move: 50, target: [0, 2.2, -3.3], focus: MONSTER_HEAD },
    { at: KEY.tomPanic, from: [-0.3, 2.06, 0.75], pos: [-0.3, 2.07, 0.58], move: 35, target: head(TOM, T), focus: head(TOM, T) },
    { at: KEY.leoCalm, from: [0.3, 1.94, 0.8], pos: [0.3, 1.95, 0.62], move: 40, target: head(LEO, L), focus: head(LEO, L) },
    { at: KEY.analyse, from: [0.3, 1.85, 3.3], pos: [0.25, 1.9, 2.9], move: 40, target: [0, 2.15, -1.5], focus: [0.3, 1.95, -0.3] },
    { at: wordAt('c4', 'contrôle'), from: [0.6, 1.1, 1.6], pos: [0.55, 1.2, 1.35], move: 50, target: [0.15, 2.5, -2.5], focus: head(LEO, L) },
    // Scène 4 · arrêt sur image : poing d'ombre, Léo de dos, deux portails
    { at: KEY.freeze, from: [0.75, 2.35, -2.75], pos: [0.72, 2.3, -2.45], move: 70, target: [0.35, 1.55, 1.8], focus: head(LEO, L) },
    { at: KEY.choiceA, from: [0.3, 2.15, -2.2], pos: [0.15, 2.05, -1.9], move: 60, target: PORTAL_A, focus: PORTAL_A },
    { at: KEY.choiceB, from: [0.5, 2.15, -2.2], pos: [0.65, 2.05, -1.9], move: 60, target: PORTAL_B, focus: PORTAL_B },
    { at: KEY.comment, from: [0.75, 2.4, -2.9], pos: [0.72, 2.32, -2.5], move: 90, target: [0.35, 1.55, 1.8], focus: head(LEO, L) },
  ];
};

const SHOTS = shotsFor().sort((a, b) => a.at - b.at);
export const CUTS = SHOTS.map((s) => s.at);

const PUNCHES = [KEY.chestOpen, KEY.monster + 20, KEY.freeze];

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const cameraAt = (frame: number): { pos: Vec3; target: Vec3; focus: Vec3 } => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k].at <= frame) i = k;
  const shot = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].at : DURATION;
  const t = frame - shot.at;
  let pos: Vec3 = shot.pos;
  if (shot.orbit) {
    const o = shot.orbit;
    const a = lerpClamp(frame, [shot.at, end], [o.a0, o.a1], null);
    pos = [shot.target[0] + Math.sin(a) * o.radius, o.y, shot.target[2] + Math.cos(a) * o.radius];
  } else if (shot.from && shot.move) {
    // Zooms, plongées et travellings : interpolate sur la position de la caméra.
    pos = lerp3(shot.from, shot.pos, lerpClamp(t, [0, shot.move], [0, 1], shot.ease ?? Easing.out(Easing.cubic)));
  }
  const push = (shot.push ?? 0.025) * (t / FPS);
  let punch = 0;
  for (const p of PUNCHES) {
    const d = frame - p;
    if (d >= 0 && d < 18) punch += 0.1 * Math.exp(-d / 4);
  }
  pos = lerp3(pos, shot.target, push + punch);
  // Tremblements : explosion du coffre, puis séisme pendant toute la scène 3.
  const quake = window01(frame, KEY.quake, KEY.quake + 4, KEY.freeze - 6, KEY.freeze);
  const boom = window01(frame, KEY.chestOpen, KEY.chestOpen + 2, KEY.chestOpen + 6, KEY.chestOpen + 20);
  const shake = 0.004 + 0.022 * quake + 0.03 * boom;
  return {
    pos: [pos[0] + Math.sin(frame * 1.7) * shake, pos[1] + Math.sin(frame * 2.3 + 1) * shake, pos[2] + Math.sin(frame * 1.1) * shake * 0.5],
    target: shot.target,
    focus: shot.focus,
  };
};

export const dofAt = (frame: number): { range: number; bokeh: number } => ({
  range: frame >= KEY.freeze ? 1.0 : 1.3,
  bokeh: frame >= KEY.freeze ? 6 : 4,
});
