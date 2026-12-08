import data from './shots.json';

/*
 * « Monde absurde » : chaque mensonge te fait rétrécir. 56 plans fixés par le brief (durées en images à 30 i/s),
 * puis 15 images de noir. Toute l'animation est une fonction pure de l'image vidéo.
 */

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export type ShotInfo = { id: string; dur: number; label: string };
export const SHOTS: ShotInfo[] = data.shots;
export const START: number[] = [];
{
  let acc = 0;
  for (const s of SHOTS) {
    START.push(acc);
    acc += s.dur;
  }
}
export const END_OF_SHOTS = START[START.length - 1] + SHOTS[SHOTS.length - 1].dur;
export const VIDEO_DURATION = END_OF_SHOTS + data.tail;

/* Début (image vidéo) d'un plan, par son nom (« P12 »). */
export const startOf = (id: string) => START[SHOTS.findIndex((s) => s.id === id)];

export type ShotTime = { i: number; id: string; f: number; dur: number; t: number; u: number };

/* Plan en cours : f = image dans le plan, t = secondes dans le plan, u = 0 → 1 sur la durée du plan. */
export const shotAt = (vf: number): ShotTime => {
  const v = Math.min(Math.max(vf, 0), END_OF_SHOTS - 1);
  let i = SHOTS.length - 1;
  for (let k = 0; k < SHOTS.length; k++) {
    if (v < START[k] + SHOTS[k].dur) {
      i = k;
      break;
    }
  }
  const f = v - START[i];
  const dur = SHOTS[i].dur;
  return { i, id: SHOTS[i].id, f, dur, t: f / FPS, u: dur > 1 ? f / (dur - 1) : 0 };
};
