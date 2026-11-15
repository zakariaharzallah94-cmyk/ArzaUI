import { Easing, interpolate } from 'remotion';
import voice from './voice.json';

/*
 * Version « dynamique » : c'est la voix off qui donne le rythme.
 * src/voice.json est produit par align-voix.py (instant de chaque phrase et de
 * chaque groupe de mots, en frames). La durée de la vidéo, les coupes de
 * caméra, les sous-titres et l'animation en découlent.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION: number = voice.duration;

type Sentence = { from: number; to: number; text: string };
export const V = voice.sentences as Record<string, Sentence>;
export const CHUNKS: { from: number; to: number; text: string; sentence: string }[] = voice.chunks;
export const VOICE_PARTS: { file: string; from: number; frames: number }[] = voice.parts;
export const SECTION_STARTS: number[] = voice.sections.map((x) => x.from);

/** Frame où commence le groupe de mots contenant « needle » dans la phrase « id ». */
export const wordAt = (id: string, needle: string): number => {
  const c = CHUNKS.find((x) => x.sentence === id && x.text.toLowerCase().includes(needle.toLowerCase()));
  return c ? c.from : V[id].from;
};

/* Courbe imposée par la DA : mouvements doux, sans à-coups. */
export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/** interpolate() borné des deux côtés, avec la courbe de la DA par défaut. */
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
/*  Horloge d'animation                                                        */
/* -------------------------------------------------------------------------- */

/*
 * L'animation des personnages est écrite sur sa propre horloge (les numéros de
 * frames de KEY et de Cast.tsx). warp() fait correspondre chaque frame de la
 * vidéo à cette horloge : chaque geste tombe sur le mot qui le raconte, et les
 * temps morts sont compressés.
 * Chaque ligne : [frame vidéo, frame d'animation].
 */
const ANCHORS: [number, number][] = [
  [0, 0],
  [V.hook3.to, 236],
  // Situation 1
  [V.s1a.from, 258], //                    l'écran apparaît (260)
  [wordAt('s1a', 'info'), 288], //         la news tombe (290)
  [V.s1b.from, 322], //                    « Le premier réagit » : colère (330)
  [V.s1c.from, 345],
  [wordAt('s1c', 'partage'), 455], //      clic sur PARTAGER (470)
  [V.s1c.to, 492],
  [V.s1d.from, 498], //                    « Le second s'arrête » (500)
  [V.s1e.from, 526], //                    loupe + code (530)
  [V.s1f.from, 560],
  [wordAt('s1f', 'verdict'), 598], //      verdict (600), tampon (625)
  [V.s1f.to, 655],
  [V.s1g.from, 662], //                    la colère du Héros retombe
  [V.s1g.to, 720],
  // Situation 2
  [V.s2a.from, 758], //                    pupitres + livres (760)
  [V.s2b.from, 790],
  [V.s2c.from, 805], //                    surlignage (805-850)
  [V.s2c.to - 2, 848],
  [V.s2d.from + 2, 852], //                le Héros ferme le livre (858)
  [V.s2e.from, 905], //                    il écrit de mémoire (920)
  [V.s2f.from, 995], //                    c'est dur (1000-1065)
  [wordAt('s2f', 'mais'), 1075], //        la jauge grimpe (1075-1150)
  [V.s2f.to, 1152],
  // Situation 3
  [V.s3a.from, 1203], //                   le troisième arrive (1205-1290)
  [V.s3b.from, 1292],
  [V.s3c.from, 1322], //                   il crie (1325-1450)
  [wordAt('s3c', 'ferme'), 1448], //       il se ferme (1450-1500)
  [V.s3c.to, 1492],
  [V.s3d.from, 1500], //                   grande inspiration (1505)
  [V.s3e.from, 1555], //                   engrenage (1560)
  [V.s3f.from, 1588], //                   « et si j'avais tort ? »
  [V.s3f.to, 1640],
  // Conclusion
  [V.o1.from, 1668],
  [wordAt('o1', 'veil'), 1706], //         il arrache le bandeau (1712)
  [V.o1.to, 1724],
  [DURATION, 1800],
];

/* On ne garde que les ancres strictement croissantes des deux côtés. */
const CLEAN = ANCHORS.reduce<[number, number][]>((acc, a) => {
  const last = acc[acc.length - 1];
  if (!last || (a[0] > last[0] && a[1] > last[1])) acc.push(a);
  return acc;
}, []);

const remap = (x: number, from: 0 | 1, to: 0 | 1): number => {
  if (x <= CLEAN[0][from]) return CLEAN[0][to];
  for (let i = 1; i < CLEAN.length; i++) {
    if (x <= CLEAN[i][from]) {
      const a = CLEAN[i - 1];
      const b = CLEAN[i];
      return a[to] + ((x - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
    }
  }
  return CLEAN[CLEAN.length - 1][to];
};

/** Frame vidéo -> frame d'animation. */
export const warp = (videoFrame: number): number => remap(videoFrame, 0, 1);
/** Frame d'animation -> frame vidéo (pour placer sons et coups de zoom). */
export const unwarp = (animFrame: number): number => Math.round(remap(animFrame, 1, 0));

/* Mise en place des personnages (mètres). */
export const SOMN_X = -0.85;
export const HERO_X = 0.85;
export const HEAD_Y = 1.62;

/* Moments clés, sur l'horloge d'animation. */
export const KEY = {
  screenIn: 260, //        l'écran 3D apparaît
  newsIn: 290, //          la news s'affiche
  somnAngry: 330, //       le Somnambule s'énerve
  share: 470, //           ... et clique sur PARTAGER
  heroStop: 500, //        le Héros s'arrête, incline la tête
  heroScan: 530, //        loupe + lignes de code
  heroVerdict: 600, //     « source non vérifiée »
  screenOut: 735,
  propsIn: 760, //         livres + surligneur
  heroCloseBook: 860,
  heroWrite: 920,
  propsOut: 1185,
  angryIn: 1205, //        le troisième stickman arrive
  somnShout: 1320,
  somnClose: 1450,
  heroInhale: 1505,
  gear: 1560,
  angryOut: 1630,
  ripBand: 1712, //        le Héros arrache son bandeau
};

type Vec3 = [number, number, number];

const SOMN_HEAD: Vec3 = [SOMN_X, HEAD_Y, 0];
const HERO_HEAD: Vec3 = [HERO_X, HEAD_Y, 0];
const MIDDLE: Vec3 = [0, 1.55, 0];
const SCREEN: Vec3 = [0, 1.95, -0.3];
const SOMN_DESK: Vec3 = [SOMN_X, 0.95, 0.42];
const HERO_DESK: Vec3 = [HERO_X, 0.95, 0.42];

/* -------------------------------------------------------------------------- */
/*  Caméra : un plan toutes les ~2 s, coupes franches calées sur la voix        */
/* -------------------------------------------------------------------------- */

/*
 * Chaque plan démarre par une coupe franche, puis avance lentement vers son
 * sujet (push-in). « from » + « move » donnent un vrai travelling (le recul du
 * hook). Tout se calcule à partir de la frame : rien ne dépend de l'image
 * précédente.
 */
type Shot = { at: number; pos: Vec3; target: Vec3; focus: Vec3; push?: number; from?: Vec3; move?: number };

const SHOT_LIST: Shot[] = [
  // Hook : la caméra recule vite et révèle les deux personnages
  { at: 0, from: [0, 1.66, 2.4], pos: [0, 2.0, 5.9], target: [0, 1.75, 0], focus: MIDDLE, move: 50 },
  { at: V.hook2.from, pos: [SOMN_X, 1.74, 2.9], target: [SOMN_X, 1.74, 0], focus: SOMN_HEAD },
  { at: wordAt('hook2', 'cerveaux'), pos: [HERO_X, 1.74, 2.9], target: [HERO_X, 1.74, 0], focus: HERO_HEAD },
  { at: V.hook3.from, pos: [0, 2.0, 5.6], target: [0, 1.75, 0], focus: MIDDLE },
  // Situation 1 : l'info choquante
  { at: V.s1a.from, pos: [0, 2.0, 3.1], target: [0, 1.95, -0.3], focus: SCREEN, push: 0.04 },
  { at: V.s1b.from, pos: [-0.75, 1.95, 3.4], target: [-0.7, 1.9, 0], focus: SOMN_HEAD },
  { at: wordAt('s1c', 'partage') - 6, pos: [-0.45, 1.8, 3.9], target: [-0.4, 1.7, -0.15], focus: SOMN_HEAD },
  { at: V.s1d.from, pos: [0.75, 2.02, 3.4], target: [0.7, 2.02, 0], focus: HERO_HEAD },
  { at: V.s1f.from, pos: [0.3, 1.95, 4.3], target: [0.27, 1.9, -0.15], focus: SCREEN },
  { at: V.s1g.from, pos: [HERO_X, 1.98, 2.9], target: [HERO_X, 1.98, 0], focus: HERO_HEAD },
  // Situation 2 : l'étude
  { at: V.s2a.from, pos: [0, 1.95, 6.0], target: [0, 1.58, 0.2], focus: MIDDLE, push: 0.04 },
  { at: V.s2b.from, pos: [SOMN_X, 1.9, 3.5], target: [SOMN_X, 1.72, 0.2], focus: SOMN_HEAD },
  { at: V.s2c.from, pos: [SOMN_X, 1.75, 1.4], target: [SOMN_X, 0.9, 0.42], focus: SOMN_DESK },
  { at: wordAt('s2c', 'mémoire'), pos: [SOMN_X, 1.95, 3.2], target: [SOMN_X, 1.78, 0.2], focus: SOMN_HEAD },
  { at: V.s2d.from, pos: [HERO_X, 1.9, 3.5], target: [HERO_X, 1.72, 0.2], focus: HERO_HEAD },
  { at: V.s2e.from, pos: [HERO_X + 0.75, 1.7, 2.5], target: [HERO_X, 1.42, 0.3], focus: HERO_DESK },
  { at: V.s2f.from, pos: [HERO_X, 1.86, 2.3], target: [HERO_X, 1.82, 0.1], focus: HERO_HEAD },
  { at: wordAt('s2f', 'mais'), pos: [HERO_X, 1.95, 3.2], target: [HERO_X, 1.78, 0.2], focus: HERO_HEAD },
  // Situation 3 : le conflit
  { at: V.s3a.from, pos: [0, 2.05, 6.2], target: [0, 1.72, -0.4], focus: MIDDLE, push: 0.05 },
  { at: V.s3b.from, pos: [-0.45, 1.9, 4.2], target: [-0.42, 1.75, -0.2], focus: SOMN_HEAD },
  { at: V.s3c.from, pos: [SOMN_X, 1.95, 2.9], target: [-0.8, 1.9, 0], focus: SOMN_HEAD },
  { at: V.s3d.from, pos: [0.45, 1.9, 4.2], target: [0.42, 1.75, -0.2], focus: HERO_HEAD },
  { at: V.s3e.from, pos: [HERO_X, 2.0, 3.4], target: [HERO_X, 1.95, 0], focus: HERO_HEAD },
  { at: V.s3f.from, pos: [HERO_X, 2.0, 3.0], target: [HERO_X, 1.96, 0], focus: HERO_HEAD },
  // Conclusion
  { at: V.o1.from, pos: [HERO_X, 1.74, 2.4], target: [HERO_X, 1.64, 0], focus: HERO_HEAD, push: 0.05 },
  { at: V.o2.from, pos: [0, 1.9, 6.6], target: [0, 1.5, 0], focus: MIDDLE },
  { at: V.o3.from, pos: [HERO_X, 1.78, 2.5], target: [HERO_X, 1.62, 0], focus: HERO_HEAD, push: 0.03 },
];
const SHOTS = [...SHOT_LIST].sort((a, b) => a.at - b.at);

/** Frames (vidéo) des coupes : pour les sons et les flashs. */
export const CUTS: number[] = SHOTS.map((s) => s.at);

/* Coups de zoom brefs sur les temps forts. */
export const PUNCHES: number[] = [
  unwarp(KEY.share + 2), //         clic sur PARTAGER
  unwarp(KEY.heroVerdict + 28), //  tampon « NON VÉRIFIÉ »
  unwarp(1150), //                  la jauge atteint 80 %
  unwarp(KEY.ripBand + 2), //       le bandeau arraché
];

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const cameraAt = (frame: number): { pos: Vec3; target: Vec3; focus: Vec3 } => {
  let shot = SHOTS[0];
  for (const s of SHOTS) if (s.at <= frame) shot = s;
  const t = frame - shot.at;

  let pos = shot.pos;
  if (shot.from && shot.move) {
    pos = lerp3(shot.from, shot.pos, lerpClamp(t, [0, shot.move], [0, 1], Easing.out(Easing.cubic)));
  }
  // Push-in lent pendant tout le plan + petit zoom d'attaque juste après la coupe.
  const push = (shot.push ?? 0.03) * (t / FPS);
  const attack = shot.from ? 0 : 0.035 * (1 - lerpClamp(t, [0, 7], [0, 1], Easing.out(Easing.cubic)));
  let punch = 0;
  for (const p of PUNCHES) {
    const d = frame - p;
    if (d >= 0 && d < 24) punch += 0.09 * Math.exp(-d / 5);
  }
  pos = lerp3(pos, shot.target, push - attack + punch);
  // Très léger flottement, façon caméra à l'épaule.
  const sway: Vec3 = [Math.sin(frame * 0.05) * 0.012, Math.sin(frame * 0.037 + 1) * 0.008, 0];
  return {
    pos: [pos[0] + sway[0], pos[1] + sway[1], pos[2]],
    target: shot.target,
    focus: shot.focus,
  };
};
