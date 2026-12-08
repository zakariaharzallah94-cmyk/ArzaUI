import data from './shots.json';
import voice from './voice.json';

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

/* -------------------------------------------------------------------------- */
/*  Voix (plan.py) : répliques, mots, groupes de sous-titres                    */
/* -------------------------------------------------------------------------- */

export type VWord = { w: string; key: boolean; from: number; to: number };
export type VLine = { id: string; who: string; shot: string; from: number; to: number; words: VWord[] };
export const LINES: Record<string, VLine> = Object.fromEntries((voice.lines as VLine[]).map((l) => [l.id, l]));
export type VChunk = { from: number; to: number; line: string; who: string; words: { w: string; key: boolean; at: number }[] };
export const CHUNKS: VChunk[] = voice.chunks as VChunk[];

/* Secondes, dans le plan `st`, du début / de la fin d'une réplique, ou du début de son k-ième mot. */
export const tl = (st: ShotTime, id: string) => (LINES[id].from - START[st.i]) / FPS;
export const tle = (st: ShotTime, id: string) => (LINES[id].to - START[st.i]) / FPS;
export const tw = (st: ShotTime, id: string, k: number) => (LINES[id].words[k].from - START[st.i]) / FPS;

/* Coupes (début de chaque plan) : un souffle très léger sur chacune. */
export const CUTS = START.slice();
