import { Lottie, type LottieAnimationData } from '@remotion/lottie';
import { LightLeak } from '@remotion/light-leaks';
import { noise2D } from '@remotion/noise';
import { evolvePath } from '@remotion/paths';
import { Circle as RoughCircle, Highlight, Underline } from '@remotion/rough-notation';
import { Starburst } from '@remotion/starburst';
import React, { useEffect, useState } from 'react';
import { cancelRender, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion';

/*
 * Boîte à effets 2D prête à l'emploi (installée le 01/12, testée par `npm run kit` → out/kit-*.png).
 * Tout est piloté par la frame (déterministe). Composition de démonstration : src/kit-demo.tsx.
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** 0 → 1 entre deux frames (bornée). */
export const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);

/**
 * Emoji animé Google Noto (Lottie). Licence CC BY 4.0 : mettre « Emoji animés : Google Noto, CC BY 4.0 » dans la
 * description. Copier d'abord assets/lottie-noto/<code>.json dans public/lottie/ (ex. 1f9e0 = 🧠, 1f92f = 🤯).
 */
export const LottieEmoji: React.FC<{ code: string; size?: number; speed?: number; loop?: boolean }> = ({
  code,
  size = 180,
  speed = 1,
  loop = true,
}) => {
  const [handle] = useState(() => delayRender(`Lottie ${code}`));
  const [data, setData] = useState<LottieAnimationData | null>(null);
  useEffect(() => {
    fetch(staticFile(`lottie/${code}.json`))
      .then((r) => r.json())
      .then((json) => {
        setData(json);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [code, handle]);
  if (!data) return null;
  return <Lottie animationData={data} loop={loop} playbackRate={speed} style={{ width: size, height: size }} />;
};

/** Surlignage tracé à la main derrière un mot (marqueur), qui se dessine de `from` à `to`. */
export const Surligne: React.FC<{ children: React.ReactNode; from: number; to: number; color?: string }> = ({
  children,
  from,
  to,
  color = 'rgba(255, 216, 77, 0.75)',
}) => {
  const f = useCurrentFrame();
  return (
    <Highlight color={color} progress={ramp(f, from, to)} iterations={1} padding={{ top: 4, bottom: 4, left: 10, right: 10 }}>
      {children}
    </Highlight>
  );
};

/** Soulignement « au feutre » sous un mot. */
export const Souligne: React.FC<{ children: React.ReactNode; from: number; to: number; color?: string; width?: number }> = ({
  children,
  from,
  to,
  color = '#ffd84d',
  width = 8,
}) => {
  const f = useCurrentFrame();
  return (
    <Underline color={color} strokeWidth={width} progress={ramp(f, from, to)} iterations={2} padding={{ top: 6 }}>
      {children}
    </Underline>
  );
};

/** Cercle dessiné à la main autour d'un mot ou d'un chiffre. */
export const Entoure: React.FC<{ children: React.ReactNode; from: number; to: number; color?: string }> = ({
  children,
  from,
  to,
  color = '#ff6b8a',
}) => {
  const f = useCurrentFrame();
  return (
    <RoughCircle color={color} strokeWidth={7} progress={ramp(f, from, to)} iterations={2} padding={{ top: 14, bottom: 14, left: 22, right: 22 }}>
      {children}
    </RoughCircle>
  );
};

/** Flèche tracée à la main (chemin SVG qui se dessine), du point `a` au point `b` (pixels de l'écran). */
export const FlecheDessinee: React.FC<{
  a: [number, number];
  b: [number, number];
  from: number;
  to: number;
  color?: string;
  bend?: number;
}> = ({ a, b, from, to, color = '#ffffff', bend = 0.25 }) => {
  const f = useCurrentFrame();
  const [x1, y1] = a;
  const [x2, y2] = b;
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
  const my = (y1 + y2) / 2 + (x2 - x1) * bend;
  const d = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
  const body = evolvePath(ramp(f, from, to), d);
  // Pointe : deux traits orientés selon la fin de la courbe, qui apparaissent quand le corps est tracé.
  const ang = Math.atan2(y2 - my, x2 - mx);
  const head = ramp(f, to - 3, to + 4);
  const tip = (s: number) => `M ${x2} ${y2} L ${x2 - 46 * Math.cos(ang + s)} ${y2 - 46 * Math.sin(ang + s)}`;
  return (
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
      <path d={d} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round" {...body} />
      {[0.5, -0.5].map((s) => (
        <path key={s} d={tip(s)} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round" {...evolvePath(head, tip(s))} />
      ))}
    </svg>
  );
};

/** Rayons qui tournent lentement derrière un élément (moment « révélation »). */
export const Rayons: React.FC<{ colors?: string[]; rays?: number; speed?: number }> = ({
  colors = ['#4b37d6', '#5a48e8'],
  rays = 14,
  speed = 0.25,
}) => {
  const f = useCurrentFrame();
  return <Starburst rays={rays} colors={colors} rotation={f * speed} />;
};

/** Flash de lumière chaude (light leak) : à poser dans une <Sequence> ou avec from/durationInFrames (≈ 20–40 images). */
export const FlashLumiere: React.FC<{ from: number; duration?: number; seed?: number; hueShift?: number }> = ({
  from,
  duration = 30,
  seed = 3,
  hueShift = 0,
}) => <LightLeak from={from} durationInFrames={duration} seed={seed} hueShift={hueShift} />;

/** Léger flottement organique (bruit de Perlin déterministe), en pixels. */
export const flotte = (f: number, seed: string, amp = 10, speed = 0.02) => ({
  x: noise2D(seed + 'x', f * speed, 0) * amp,
  y: noise2D(seed + 'y', 0, f * speed) * amp,
});
