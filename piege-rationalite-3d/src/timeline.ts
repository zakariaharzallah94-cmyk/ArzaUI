import { Easing, interpolate } from 'remotion';

/*
 * « Le Piège de la Rationalité » — toutes les frames clés au même endroit.
 * 1080×1920, 30 fps, 600 frames (20 s).
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 600;

/* Les 4 parties. */
export const HOOK = { from: 0, to: 90 }; //      0–3 s   plan serré sur le Héros
export const SETUP = { from: 90, to: 300 }; //   3–10 s  travelling arrière : levier, aiguillage, 5 gris, 1 doré
export const TWIST = { from: 300, to: 450 }; //  10–15 s zoom visage, le temps s'arrête
export const CTA = { from: 450, to: 600 }; //    15–20 s le temps reprend, le levier pulse

export const KEY = {
  headlightOn: 150, //   le phare s'allume au loin (+ sifflet)
  greysLit: 205, //      « GAUCHE : 5 INCONNUS. » : les gris s'éclairent
  goldPulse: 245, //     « DROITE : 1 PERSONNE… » : le doré pulse
  timeStop: 330, //      le temps s'arrête
  timeResume: 450, //    le temps reprend
  reach: 462, //         le Héros tend la main vers le levier
  blackout: 597, //      coupe au noir juste avant l'impact
};

/* Couleurs de la DA ARZA. */
export const BG = '#0D0D0D';
export const HERO_CYAN = '#29E6FF';
export const GREY = '#8A8F99';
export const GOLD = '#FFC850';
export const TEXT_CYAN = '#5FF0FF';
export const LEVER_RED = '#FF2D2D';

/* Courbe unique pour tous les mouvements. */
export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/** interpolate() toujours borné des deux côtés. */
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });

/** 0 → 1 → 0 : un élément qui apparaît puis disparaît. */
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));

/* -------------------------------------------------------------------------- */
/*  Le temps du monde                                                          */
/* -------------------------------------------------------------------------- */

/*
 * Horloge du monde (train, particules, poussières) : elle avance normalement,
 * ralentit et S'ARRÊTE à 330, reste figée jusqu'à 450, puis repart lentement.
 * La caméra et le Héros, eux, restent sur la frame réelle.
 */
export const worldTime = (frame: number): number => {
  const before = lerp(frame, [0, KEY.timeStop - 10, KEY.timeStop], [0, KEY.timeStop - 10, KEY.timeStop - 5], null);
  const after = lerp(frame, [KEY.timeResume, KEY.timeResume + 30, DURATION], [0, 6, 6 + (DURATION - KEY.timeResume - 30) * 0.55], null);
  return frame < KEY.timeResume ? before : before + after;
};

/** 1 pendant l'arrêt du temps (avec transitions douces), 0 sinon. */
export const frozen = (frame: number): number => window01(frame, KEY.timeStop - 6, KEY.timeStop + 6, KEY.timeResume - 4, KEY.timeResume + 14);

/* -------------------------------------------------------------------------- */
/*  Mise en place (mètres). La caméra regarde vers −z : le train vient du fond.  */
/* -------------------------------------------------------------------------- */

export type Vec3 = [number, number, number];

export const SWITCH_Z = -4; //            l'aiguillage
export const BRANCH_X = 1.15; //          écartement des deux voies
export const HERO: Vec3 = [1.6, 0, -3.3];
export const HERO_HEAD: Vec3 = [1.6, 1.62, -3.3];
export const LEVER: Vec3 = [0.98, 0, -3.55];
export const LEVER_SCALE = 1.15;
export const LEVER_GRIP: Vec3 = [1.17, 1.31, -3.46];
export const GREYS: Vec3[] = [0, 1, 2, 3, 4].map((i) => [-BRANCH_X + (i % 2 ? 0.2 : -0.2), 0, -0.9 + i * 0.6] as Vec3);
export const GOLDEN: Vec3 = [BRANCH_X, 0, 0.3];

/** Position du train sur l'axe central (z), en fonction de l'horloge du monde. */
export const trainZ = (frame: number): number => {
  const t = worldTime(frame);
  // Loin dans le brouillard jusqu'à 150, puis il approche ; après la reprise il continue vers l'aiguillage.
  return lerp(t, [0, KEY.headlightOn, KEY.timeStop - 5, KEY.timeStop + 85], [-84, -72, -26, -9.5], null);
};

/* -------------------------------------------------------------------------- */
/*  Caméra                                                                     */
/* -------------------------------------------------------------------------- */

const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const cameraAt = (frame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const head: Vec3 = [HERO_HEAD[0], HERO_HEAD[1] - 0.04, HERO_HEAD[2]];
  // 1) HOOK : plan serré de face, push-in lent.
  if (frame < HOOK.to) {
    const t = lerp(frame, [0, HOOK.to], [0, 1]);
    return { pos: mix3([1.6, 1.66, -1.55], [1.6, 1.63, -1.95], t), target: head, focus: HERO_HEAD, fov: 38 };
  }
  // 2) MISE EN SITUATION : travelling arrière + grue, on découvre toute la scène.
  if (frame < SETUP.to) {
    const t = lerp(frame, [SETUP.from, SETUP.from + 150], [0, 1]);
    const drift = lerp(frame, [SETUP.from + 150, SETUP.to], [0, 1], null);
    const pos = mix3([1.6, 1.63, -1.95], [0.1, 7.6, 13.2], t);
    const target = mix3(head, [0, 1.0, -13.4], t);
    return { pos: [pos[0], pos[1] + drift * 0.2, pos[2] + drift * 0.35], target, focus: mix3(HERO_HEAD, [0, 1, -1.5], t), fov: 38 + t * 2 };
  }
  // 3) LE TWIST : zoom lent sur le visage ; le phare du train reste flou derrière lui.
  if (frame < TWIST.to) {
    const t = lerp(frame, [TWIST.from, TWIST.to], [0, 1]);
    return { pos: mix3([1.92, 1.68, -1.75], [1.84, 1.65, -2.3], t), target: head, focus: HERO_HEAD, fov: 38 };
  }
  // 4) CTA : le Héros, la main tendue vers le levier, le train qui repart derrière.
  const t = lerp(frame, [CTA.from, DURATION], [0, 1]);
  // Contre-plongée : la poignée rouge au premier plan, le phare du train qui grossit derrière.
  return { pos: mix3([1.22, 0.98, -0.25], [1.26, 0.95, -0.7], t), target: [1.3, 1.52, -3.4], focus: [1.3, 1.3, -3.4], fov: 40 };
};

/** Profondeur de champ : très forte pendant l'arrêt du temps (tout est flou sauf le Héros). */
export const dofAt = (frame: number): { range: number; bokeh: number } => {
  const wide = window01(frame, SETUP.from + 40, SETUP.from + 150, SETUP.to - 1, SETUP.to);
  const f = frozen(frame);
  return { range: 0.9 + wide * 6 - f * 0.6, bokeh: 4 - wide * 2.5 + f * 5 };
};

/** Désaturation légère pendant l'arrêt du temps (0 = normal, valeur négative = désaturé). */
export const saturationAt = (frame: number): number => -0.55 * frozen(frame);
