import React from 'react';
import { Easing, Img, interpolate, staticFile } from 'remotion';
import { loadFont } from '@remotion/fonts';
import SEQ from './seq.json';

loadFont({ family: 'Any', url: staticFile('Anybody.ttf'), weight: '100 900', stretch: '50% 150%' });
loadFont({ family: 'Ram', url: staticFile('RammettoOne-Regular.ttf') });
loadFont({ family: 'Fam', url: staticFile('FamiljenGrotesk.ttf'), weight: '400 700' });

export const E = {
  out: Easing.bezier(0.16, 1, 0.3, 1), inOut: Easing.bezier(0.65, 0, 0.35, 1), in: Easing.bezier(0.6, 0, 0.9, 0.3), lin: (x: number) => x,
  cube: (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
};
export type Eas = (x: number) => number;
export const k = (t: number, a: number, b: number, x: number, y: number, e: Eas = E.out) => interpolate(t, [a, b], [x, y], { easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
/** ressort de 0 à 1 à partir de a (z = amortissement, w = vitesse) */
export const ressort = (t: number, a: number, z = 0.45, w = 17) => {
  if (t <= a) return 0;
  const d = t - a, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * d) * (Math.cos(wd * d) + ((z * w) / wd) * Math.sin(wd * d));
};
/** secousse amortie qui part de 0 et y revient */
export const choc = (t: number, a: number, amp = 1, w = 26, c = 7) => (t <= a ? 0 : amp * Math.exp(-c * (t - a)) * Math.sin(w * (t - a)));

export type Gout = 'citron' | 'sanguine' | 'vert' | 'arza';
export const G: Record<Gout, { f: string; r: string; e: string; p: string; a: string; ec: string; ch: string; nom: string }> = {
  citron: { f: '#FFC61A', r: '#FFD03F', e: '#25104A', p: '#FFF6DE', a: '#FF4A2E', ec: '#FFB400', ch: '#FFE45C', nom: 'citron' },
  sanguine: { f: '#FF4427', r: '#FF583A', e: '#3D0720', p: '#FFE9DC', a: '#FFC61A', ec: '#FF7A1A', ch: '#D81E3A', nom: 'orange sanguine' },
  vert: { f: '#12A150', r: '#27AE61', e: '#04291A', p: '#EDFBD9', a: '#FFC61A', ec: '#3FAE2A', ch: '#C6EE5A', nom: 'citron vert' },
  arza: { f: '#17131F', r: '#221C2E', e: '#FFC61A', p: '#FFF6DE', a: '#FF4A2E', ec: '#FFB400', ch: '#FFE45C', nom: '' },
};

const M = SEQ as unknown as Record<string, number[]>;
/** image 3D la plus proche dans une suite rendue par Blender */
export const Seq: React.FC<{ nom: string; f: number; s?: React.CSSProperties }> = ({ nom, f, s }) => {
  const L = M[nom];
  if (!L?.length) return null;
  let a = 0, b = L.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (L[m] <= f) a = m; else b = m - 1; }
  const n = a + 1 < L.length && Math.abs(L[a + 1] - f) < Math.abs(L[a] - f) ? L[a + 1] : L[a];
  return <Img src={`http://127.0.0.1:8127/${M.dossier}/${nom}/${String(n).padStart(4, '0')}.webp`} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, ...s }} />;
};

export const Plan: React.FC<React.PropsWithChildren<{ s?: React.CSSProperties }>> = ({ s, children }) => <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, ...s }}>{children}</div>;
export const Pose: React.FC<React.PropsWithChildren<{ x?: number; y?: number; t?: string; o?: number; s?: React.CSSProperties; ancre?: string }>> = ({ x = 0, y = 0, t = '', o = 1, s, ancre = '-50%,-50%', children }) =>
  o <= 0.002 ? null : <div style={{ position: 'absolute', left: 0, top: 0, whiteSpace: 'nowrap', opacity: o, transform: `translate(${x}px,${y}px) translate(${ancre}) ${t}`, ...s }}>{children}</div>;

const P = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
/** rondelle d'agrume dessinée, la même que sur l'étiquette */
export const Tranche: React.FC<{ g: Gout; R: number }> = ({ g, R }) => {
  const c = G[g];
  return (
    <>
      <circle r={R} fill={c.ec} />
      <circle r={R * 0.93} fill={c.p} />
      {Array.from({ length: 10 }, (_, i) => {
        const a0 = (i / 10) * 6.2832 + 0.045, a1 = ((i + 1) / 10) * 6.2832 - 0.045, m = (a0 + a1) / 2, r1 = R * 0.86;
        return (
          <React.Fragment key={i}>
            <path d={`M${P(R * 0.12, m)} L${P(r1 * 0.93, a0)} Q${P(r1 * 1.02, a0 + 0.03)} ${P(r1, a0 + 0.12)} Q${P(r1 * 1.03, m)} ${P(r1, a1 - 0.12)} Q${P(r1 * 1.02, a1 - 0.03)} ${P(r1 * 0.93, a1)}Z`} fill={c.ch} />
            <path d={`M${P(R * 0.4, m)} L${P(R * 0.7, m)}`} stroke={c.p} strokeWidth={R * 0.022} strokeLinecap="round" opacity={0.75} />
          </React.Fragment>
        );
      })}
    </>
  );
};
export const Rayons: React.FC<{ c: string; x: number; y: number; a?: number; n?: number; R?: number; ky?: number }> = ({ c, x, y, a = 0, n = 28, R = 2600, ky = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(1 ${ky}) rotate(${a})`}>
    <path fill={c} d={Array.from({ length: n }, (_, i) => `M0 0L${P(R, (i / n) * 6.2832)}L${P(R, ((i + 0.5) / n) * 6.2832)}Z`).join('')} />
  </g>
);
export const Svg: React.FC<React.PropsWithChildren<{ s?: React.CSSProperties }>> = ({ s, children }) => <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', ...s }}>{children}</svg>;

export type Lettre = { w?: number; y?: number; sx?: number; sy?: number; r?: number; o?: number; x?: number };
/** ligne de titre élastique : chaque lettre a sa largeur, sa hauteur et son rebond */
export const Ligne: React.FC<{ t: string; x?: number; y: number; taille: number; w: number; c: string; f: (i: number, n: number, u: number) => Lettre; police?: 'Any' | 'Ram'; esp?: number; bas?: boolean }> = ({ t, x = 540, y, taille, w, c, f, police = 'Any', esp = 0, bas = true }) => {
  const L = [...t], n = L.length;
  return (
    <div style={{ position: 'absolute', left: x - 1000, top: y - taille * 0.5, width: 2000, height: taille, display: 'flex', justifyContent: 'center', alignItems: 'stretch', font: police === 'Ram' ? `400 ${taille}px/${taille}px Ram` : `900 ${taille}px/${taille}px Any`, color: c, letterSpacing: esp, whiteSpace: 'pre' }}>
      {L.map((l, i) => {
        const e = f(i, n, n > 1 ? i / (n - 1) : 0.5);
        return (
          <span key={i} style={{ display: 'inline-block', transformOrigin: bas ? '50% 86%' : '50% 12%', opacity: e.o ?? 1, fontVariationSettings: police === 'Any' ? `'wght' 900, 'wdth' ${Math.max(50, Math.min(150, e.w ?? w)).toFixed(1)}` : undefined, transform: `translate(${e.x ?? 0}px,${e.y ?? 0}px) rotate(${e.r ?? 0}deg) scale(${e.sx ?? 1},${e.sy ?? 1})` }}>
            {l}
          </span>
        );
      })}
    </div>
  );
};
/** apparition : la lettre pousse depuis sa ligne de base et dépasse un peu ; sortie : elle s'écrase vers le haut */
export const vie = (t: number, a: number, b: number, i: number, u: number, w: number, d = 0.03, onde = 34): Lettre => {
  const e = ressort(t, a + i * d, 0.5, 19), s = k(t, b + i * d * 0.6, b + i * d * 0.6 + 0.17, 0, 1, E.in);
  const v = Math.max(0, 1 - Math.abs((t - a) * 2.1 - u * 1.1 - 0.25) * 3.4);
  return { sy: Math.max(0, e) * (1 - s), sx: 0.8 + 0.2 * Math.min(1, e) - s * 0.2, y: -s * 90, w: w + onde * v, o: e <= 0 || s >= 1 ? 0 : 1 };
};
