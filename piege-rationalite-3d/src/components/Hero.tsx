import React from 'react';
import { CTA, HERO, HERO_CYAN, KEY, LEVER_GRIP, SETUP, TWIST, frozen, lerp, window01 } from '../timeline';
import { Pose, Stickman, v } from './Stickman';

/*
 * Le Héros : glow cyan, debout à côté du levier, face à nous (et donc face
 * aux deux voies où sont attachés les autres personnages).
 */

const REST_L = v(-0.2, 0.98, 0.05);
const REST_R = v(0.2, 0.98, 0.05);
const ROT_Y = -0.12; // légèrement tourné vers le levier

/** Point du monde -> repère local du Héros. */
const toLocal = (p: [number, number, number]) =>
  v(p[0] - HERO[0], p[1] - HERO[1], p[2] - HERO[2]).applyAxisAngle(v(0, 1, 0), -ROT_Y);

export const heroPose = (frame: number): Pose => {
  const breathe = Math.sin(frame * 0.08) * 0.006;
  // Stress : monte quand le train approche, maximal au twist.
  const stress = Math.max(lerp(frame, [KEY.headlightOn, SETUP.to], [0, 0.6]), lerp(frame, [TWIST.from, TWIST.from + 20], [0, 1])) * (1 - lerp(frame, [CTA.from + 60, CTA.from + 110], [0, 0.4]));
  // Mise en situation : il se retourne vers le train qui arrive, puis revient.
  const lookBack = window01(frame, KEY.headlightOn + 6, KEY.headlightOn + 24, KEY.greysLit - 14, KEY.greysLit);
  // Twist : le regard alterne gauche / droite (les 5 inconnus, puis la personne qui compte).
  const dart = window01(frame, TWIST.from + 4, TWIST.from + 14, CTA.from - 6, CTA.from + 6);
  const side = Math.sin((frame - TWIST.from) * 0.11) * dart;
  // Les mains se crispent devant le buste quand le stress monte.
  const clench = lerp(frame, [KEY.greysLit, TWIST.from + 20], [0, 1]) * (1 - lerp(frame, [CTA.from, KEY.reach + 10], [0, 1]));
  let lHand = REST_L.clone().lerp(v(-0.1, 1.18, 0.2), clench);
  let rHand = REST_R.clone().lerp(v(0.1, 1.2, 0.2), clench);
  // CTA : la main gauche se tend vers la poignée du levier… et s'arrête juste avant.
  const reach = lerp(frame, [KEY.reach, KEY.reach + 40], [0, 1]);
  const grip = toLocal(LEVER_GRIP);
  const hover = grip.clone().add(v(0.13, 0.03 + Math.sin(frame * 0.09) * 0.012, 0.02));
  lHand = lHand.lerp(hover, reach);
  rHand = rHand.lerp(v(0.18, 1.02, 0.1), reach);
  // Clignements (déterministes). Aucun pendant l'arrêt du temps : il fixe.
  const t = (frame + 17) % 78;
  const blink = t < 4 && frozen(frame) < 0.5 ? Math.sin((t / 4) * Math.PI) : 0;

  return {
    lHand: lHand.add(v(0, breathe, 0)),
    rHand: rHand.add(v(0, breathe, 0)),
    lean: 0.02 + 0.05 * stress + 0.06 * reach,
    headYaw: lookBack * 1.25 + side * 0.4 - reach * 0.45,
    headPitch: 0.03 + stress * 0.04 + reach * 0.12,
    headRoll: side * 0.04,
    gaze: side + lookBack * 0.6 - reach * 0.7,
    frown: stress,
    blink,
  };
};

export const Hero: React.FC<{ frame: number }> = ({ frame }) => {
  // Le glow respire doucement ; il se fige (et baisse un peu) pendant l'arrêt du temps.
  const glow = 0.95 + Math.sin(frame * 0.07) * 0.08 * (1 - frozen(frame));
  return <Stickman position={HERO} rotY={ROT_Y} pose={heroPose(frame)} color={HERO_CYAN} glow={glow} />;
};
