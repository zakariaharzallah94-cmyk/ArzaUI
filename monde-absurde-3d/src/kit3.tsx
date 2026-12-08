import React from 'react';
import { Cam, V3, clamp, ease, mix, orbit, win } from './lib';
import { HLook, HPose, Human, HumanProps, headOf, headR } from './human';
import { Pouf } from './fx';
import { blinkAt, shrink, talk } from './chars';
import { LINES, ShotTime, tl, tle } from './timeline';
import type { Light, Scene3D } from './World';

/*
 * Outils communs des plans : personnage vivant (clignements, respiration, bouche calée sur sa réplique), menteur qui
 * rétrécit dans un « pouf », caméras qui cadrent une tête à la bonne hauteur (sous les sous-titres).
 */

/* Ouverture de la bouche pendant une réplique (plan `st`, temps t en secondes dans le plan). */
export const say = (st: ShotTime, t: number, id: string, rate = 9) => (LINES[id] ? talk(t, tl(st, id), tle(st, id), rate) : 0);

/* Personnage vivant : clignements, respiration ; `line` = sa réplique (bouche). */
export const Person: React.FC<HumanProps & { st?: ShotTime; t?: number; line?: string; seed?: number; rate?: number }> = ({ st, t = 0, line, seed = 1, rate = 9, pose = {}, ...rest }) => {
  const mouth = st && line ? say(st, t, line, rate) : 0;
  const p: HPose = {
    blink: Math.max(blinkAt(t, seed), pose.blink ?? 0),
    breathe: Math.sin(t * 2.4 + seed),
    ...pose,
    mouth: Math.max(mouth, pose.mouth ?? 0),
  };
  return <Human {...rest} pose={p} />;
};

/* Menteur : taille s0 → s1 au temps t0 (pouf + petite fumée), surpris juste après. */
export const Liar: React.FC<
  HumanProps & { st?: ShotTime; t: number; t0: number; s1: number; line?: string; seed?: number; puff?: number; rate?: number }
> = ({ st, t, t0, size, s1, line, seed = 1, puff = 1, rate, pose = {}, position = [0, 0, 0], ...rest }) => {
  const sh = shrink(t, t0, size, s1);
  const after = win(t, t0, t0 + 0.12) * (1 - win(t, t0 + 0.7, t0 + 1.1));
  const p: HPose = { ...pose, sq: sh.sq * (pose.sq ?? 1), shock: Math.max(pose.shock ?? 0, after), brows: (pose.brows ?? 0) + 0.6 * after };
  return (
    <>
      <Person {...rest} st={st} t={t} line={line} seed={seed} rate={rate} size={sh.s} pose={p} position={position} />
      {puff > 0 ? <Pouf t={t} t0={t0 - 0.02} at={position} size={size * puff} seed={seed} /> : null}
    </>
  );
};

/* Caméra : orbite autour d'un sujet (tête), le sujet placé à yFrac de la hauteur de l'image (0 = haut). */
export const aim = (subject: V3, dist: number, az: number, el: number, fov: number, yFrac = 0.44, roll = 0): Cam => {
  const pos = orbit(subject, dist, az, el);
  const h = 2 * dist * Math.tan((fov * Math.PI) / 360);
  const dy = (0.5 - yFrac) * h * Math.cos(el);
  return { pos, target: [subject[0], subject[1] - dy, subject[2]], fov, roll };
};

/* Interpolation de deux caméras (courbe au choix). */
export const camAB = (u: number, a: Cam, b: Cam, e: (x: number) => number = ease.inOut): Cam => {
  const k = e(clamp(u));
  return {
    pos: [mix(a.pos[0], b.pos[0], k), mix(a.pos[1], b.pos[1], k), mix(a.pos[2], b.pos[2], k)],
    target: [mix(a.target[0], b.target[0], k), mix(a.target[1], b.target[1], k), mix(a.target[2], b.target[2], k)],
    fov: mix(a.fov, b.fov, k),
    roll: mix(a.roll ?? 0, b.roll ?? 0, k),
  };
};

/* Coup de zoom bref (punch) sur un temps fort : la focale se resserre puis revient. */
export const punch = (c: Cam, t: number, t0: number, k = 0.06): Cam => {
  const x = t - t0;
  if (x < 0 || x > 0.5) return c;
  const a = x < 0.08 ? ease.out(x / 0.08) : 1 - ease.inOut((x - 0.08) / 0.42);
  return { ...c, fov: c.fov * (1 - k * a) };
};

/* Petite secousse (impact, pouf collectif). */
export const shake = (c: Cam, t: number, t0: number, amp: number): Cam => {
  const x = t - t0;
  if (x < 0 || x > 0.45) return c;
  const d = amp * Math.exp(-9 * x);
  const dx = d * Math.sin(x * 70);
  const dy = d * Math.cos(x * 53);
  return { ...c, pos: [c.pos[0] + dx, c.pos[1] + dy, c.pos[2]], target: [c.target[0] + dx * 0.5, c.target[1] + dy * 0.5, c.target[2]] };
};

/* Tête d'un personnage pour viser la caméra. */
export const head = (size: number, look: HLook, position: V3 = [0, 0, 0], rotY = 0, pose: HPose = {}) => headOf(size, look, position, rotY, pose);

/* Plan : raccourci pour construire la scène (lumière par défaut centrée sur le sujet). */
export const scene = (o: { cam: Cam; focus: V3; range: number; bg: string; node: React.ReactNode; light?: Partial<Light> & { center?: V3; size?: number }; fog?: [number, number]; bokeh?: number; marks?: Record<string, V3> }): Scene3D => ({
  cam: o.cam,
  focus: o.focus,
  range: o.range,
  bokeh: o.bokeh,
  bg: o.bg,
  fog: o.fog,
  light: { center: o.light?.center ?? o.focus, size: o.light?.size ?? 3, ...o.light } as Light,
  node: o.node,
  marks: o.marks,
});

/* Regard vers un point (yaw de la tête, en radians) depuis une position et une orientation de corps. */
export const yawTo = (from: V3, rotY: number, to: V3) => {
  const a = Math.atan2(to[0] - from[0], to[2] - from[2]);
  let d = a - rotY;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return clamp(d, -0.9, 0.9);
};

/* Orientation (rotY) pour regarder de `from` vers `to`. */
export const face = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);

/* Bouche d'un personnage debout (pour les très gros plans). */
export const mouthOf = (size: number, look: HLook, position: V3 = [0, 0, 0], rotY = 0, pose: HPose = {}): V3 => {
  const h = headOf(size, look, position, rotY, pose);
  const r = headR(size, look) / 0.112; // échelle de la tête
  const dz = 0.09 * r;
  return [h[0] + Math.sin(rotY) * dz, h[1] - 0.07 * r, h[2] + Math.cos(rotY) * dz];
};
