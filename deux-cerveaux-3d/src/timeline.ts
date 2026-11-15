import { Easing, interpolate } from 'remotion';

/* Format TikTok : 1080x1920, 30 fps, 60 s. */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 60 * FPS; // 1800 frames

/* Les 5 parties (en frames). */
export const HOOK = { from: 0, duration: 240 }; //      0:00-0:08
export const SIT1 = { from: 240, duration: 510 }; //    0:08-0:25 · l'info choquante
export const SIT2 = { from: 750, duration: 450 }; //    0:25-0:40 · l'étude
export const SIT3 = { from: 1200, duration: 450 }; //   0:40-0:55 · le conflit
export const OUTRO = { from: 1650, duration: 150 }; //  0:55-1:00 · l'éveil + CTA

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

/* Mise en place des personnages (mètres). */
export const SOMN_X = -0.85;
export const HERO_X = 0.85;
export const HEAD_Y = 1.62;

/* Moments clés. */
export const KEY = {
  screenIn: 260, //        l'écran 3D apparaît
  newsIn: 290, //          la news s'affiche
  somnAngry: 330, //       le Somnambule s'énerve
  share: 470, //           ... et clique sur PARTAGER
  heroStop: 360, //        le Héros s'arrête, incline la tête
  heroScan: 430, //        loupe + lignes de code
  heroVerdict: 600, //     « source non vérifiée »
  screenOut: 735,
  propsIn: 760, //         livres + surligneur
  heroCloseBook: 860,
  heroWrite: 920,
  propsOut: 1185,
  angryIn: 1205, //        le troisième stickman arrive
  pointSomn: 1290,
  pointHero: 1390,
  somnShout: 1320,
  somnClose: 1450,
  heroInhale: 1400,
  gear: 1450,
  angryOut: 1630,
  ripBand: 1712, //        le Héros arrache son bandeau
};

type Vec3 = [number, number, number];
type CameraKey = { f: number; pos: Vec3; target: Vec3; focus: Vec3 };

const SOMN_HEAD: Vec3 = [SOMN_X, HEAD_Y, 0];
const HERO_HEAD: Vec3 = [HERO_X, HEAD_Y, 0];
const MIDDLE: Vec3 = [0, 1.55, 0];
const SCREEN: Vec3 = [0, 1.95, -0.45];
const ANGRY: Vec3 = [0, 1.55, -0.85];

/* Travellings lents et zooms doux, interpolés image par image. */
const CAMERA: CameraKey[] = [
  // Hook : la caméra recule et révèle les deux personnages
  { f: 0, pos: [0, 1.68, 4.6], target: [0, 1.62, 0], focus: MIDDLE },
  { f: 225, pos: [0, 2.05, 6.3], target: [0, 1.82, 0], focus: MIDDLE },
  // Situation 1 : l'écran entre les deux, puis chacun son tour
  { f: 300, pos: [0, 2.15, 6.0], target: [0, 1.9, -0.2], focus: SCREEN },
  { f: 430, pos: [-0.45, 2.05, 5.2], target: [-0.3, 1.85, -0.1], focus: SOMN_HEAD },
  { f: 520, pos: [-0.3, 2.05, 5.3], target: [-0.2, 1.86, -0.1], focus: SOMN_HEAD },
  { f: 600, pos: [0.3, 2.08, 5.9], target: [0.22, 1.9, -0.1], focus: HERO_HEAD },
  { f: 715, pos: [0.15, 2.1, 6.2], target: [0.1, 1.88, -0.1], focus: MIDDLE },
  // Situation 2 : plus bas, plus près des livres
  { f: 790, pos: [0, 1.95, 6.0], target: [0, 1.58, 0.2], focus: MIDDLE },
  { f: 880, pos: [-0.25, 1.9, 5.6], target: [-0.2, 1.56, 0.2], focus: SOMN_HEAD },
  { f: 1000, pos: [0.25, 1.9, 5.6], target: [0.2, 1.56, 0.2], focus: HERO_HEAD },
  { f: 1170, pos: [0.15, 1.95, 5.8], target: [0.1, 1.58, 0.2], focus: HERO_HEAD },
  // Situation 3 : plan large pour voir arriver le troisième
  { f: 1250, pos: [0, 2.1, 6.4], target: [0, 1.75, -0.4], focus: ANGRY },
  { f: 1390, pos: [-0.4, 2.0, 5.4], target: [-0.3, 1.75, -0.2], focus: SOMN_HEAD },
  { f: 1470, pos: [0.4, 2.0, 5.3], target: [0.3, 1.78, -0.2], focus: HERO_HEAD },
  { f: 1640, pos: [0.55, 1.95, 4.6], target: [0.45, 1.75, -0.1], focus: HERO_HEAD },
  // Conclusion : zoom sur le Héros
  { f: 1715, pos: [0.85, 1.78, 2.35], target: [0.85, 1.62, 0], focus: HERO_HEAD },
  { f: 1800, pos: [0.85, 1.76, 2.05], target: [0.85, 1.6, 0], focus: HERO_HEAD },
];

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const cameraAt = (frame: number): { pos: Vec3; target: Vec3; focus: Vec3 } => {
  const next = CAMERA.findIndex((k) => k.f > frame);
  if (next === -1) return CAMERA[CAMERA.length - 1];
  if (next === 0) return CAMERA[0];
  const a = CAMERA[next - 1];
  const b = CAMERA[next];
  const t = lerpClamp(frame, [a.f, b.f], [0, 1]);
  return { pos: lerp3(a.pos, b.pos, t), target: lerp3(a.target, b.target, t), focus: lerp3(a.focus, b.focus, t) };
};
