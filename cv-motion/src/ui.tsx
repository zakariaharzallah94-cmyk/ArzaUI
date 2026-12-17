import React from 'react';
import { E, lerp } from './lib';

// Texte qui monte derrière un masque (le masque laisse de la place aux accents).
export const Reveal: React.FC<{
  f: number;
  at: number;
  dur?: number;
  out?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ f, at, dur = 14, out, children, style }) => {
  const p = lerp(f, at, at + dur, 0, 1, E.out);
  const q = out === undefined ? 0 : lerp(f, out, out + 10, 0, 1, E.in);
  return (
    <span style={{ display: 'inline-block', overflow: 'hidden', padding: '0.18em 0.04em', margin: '-0.18em -0.04em', verticalAlign: 'top', ...style }}>
      <span style={{ display: 'inline-block', transform: `translateY(${(1 - p) * 115 - q * 115}%) rotate(${(1 - p) * 6}deg)`, transformOrigin: 'left bottom' }}>
        {children}
      </span>
    </span>
  );
};

export const Full: React.FC<{ children?: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: 'absolute', inset: 0, ...style }}>{children}</div>
);

export const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, overflow: 'visible', ...style }}>
    {children}
  </svg>
);
