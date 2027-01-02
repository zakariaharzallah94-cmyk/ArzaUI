import { Easing, interpolate, interpolateColors, random, spring } from 'remotion';

export const W = 1080;
export const H = 1920;
export const FPS = 60;

export const C = {
  noir: '#0D0D12',
  carte: '#17171F',
  creme: '#F4EFE6',
  orange: '#FF5B2E',
  bleu: '#3D5AFE',
  lime: '#D4FF3A',
  gris: '#8A8A99',
};

export const E = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.76, 0, 0.24, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  back: Easing.bezier(0.34, 1.56, 0.64, 1),
  lin: (t: number) => t,
};

export const lerp = (f: number, a: number, b: number, x: number, y: number, ease: (t: number) => number = E.out) =>
  interpolate(f, [a, b], [x, y], { easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

export const col = (f: number, a: number, b: number, x: string, y: string) =>
  interpolateColors(Math.min(Math.max(f, a), b), [a, b], [x, y]);

type Cfg = { damping?: number; stiffness?: number; mass?: number };
export const spr = (f: number, start: number, cfg: Cfg = {}) =>
  f < start ? 0 : spring({ frame: f - start, fps: FPS, config: { damping: 12, stiffness: 170, mass: 0.7, ...cfg } });

export const rnd = (k: string | number) => random(`cv-${k}`);

// Avances réelles d'Anton (em) pour poser les lettres une à une.
export const ANTON: Record<string, number> = { C: 0.474, L: 0.397, A: 0.485, U: 0.474, D: 0.493, E: 0.412 };

export const lettres = (mot: string, size: number, track: number, cx: number, extra = 0) => {
  const ws = [...mot].map((ch) => (ANTON[ch] ?? 0.48) * size);
  const total = ws.reduce((s, w) => s + w, 0) + track * (ws.length - 1) + extra;
  let x = cx - total / 2;
  return {
    xs: ws.map((w) => {
      const c = x + w / 2;
      x += w + track;
      return c;
    }),
    end: x - track,
  };
};

// Échelle d'écrasement / étirement d'un objet selon sa vitesse (px/image).
export const stretch = (v: number, k = 0.004, max = 0.3) => 1 + Math.min(max, Math.abs(v) * k);
