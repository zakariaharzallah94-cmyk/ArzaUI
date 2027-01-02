import React from 'react';
import { useCurrentFrame } from 'remotion';
import { measureText } from '@remotion/layout-utils';
import { C, E, lerp, spr } from './lib';
import { Full, Reveal } from './ui';

export const MOTS = ['DES FORMES', 'LE TEXTE', 'LA 3D', 'TES IDÉES'];
export const CHANGE = [0, 30, 52, 74];
const FS = 112;

const largeur = (m: string) =>
  measureText({ text: m, fontFamily: 'Outfit', fontWeight: '900', fontSize: FS, letterSpacing: '0.01em' }).width + 140;

const Mur: React.FC<{ f: number }> = ({ f }) => {
  const s = lerp(f, 0, 26, 1.22, 1);
  return (
    <div
      style={{
        position: 'absolute',
        left: -700,
        top: -500,
        width: 2480,
        height: 2920,
        transform: `rotate(-12deg) scale(${s})`,
        opacity: lerp(f, 0, 3, 0.55, 1, E.lin),
      }}
    >
      {Array.from({ length: 13 }).map((_, i) => {
        const dir = i % 2 ? 1 : -1;
        const plein = i % 2 === 0;
        return (
          <div
            key={i}
            style={{
              height: 225,
              whiteSpace: 'nowrap',
              fontFamily: 'Anton',
              fontSize: 210,
              lineHeight: '225px',
              transform: `translateX(${-900 + dir * (f * 6 + i * 37)}px)`,
              color: plein ? 'rgba(13,13,18,0.12)' : 'transparent',
              WebkitTextStroke: plein ? undefined : '2.5px rgba(13,13,18,0.2)',
            }}
          >
            {'MOTION + DESIGN + '.repeat(6)}
          </div>
        );
      })}
    </div>
  );
};

const Formes: React.FC<{ f: number }> = ({ f }) => {
  const items = [
    { x: 170, y: 560, k: 'rond', at: 8 },
    { x: 905, y: 610, k: 'carre', at: 30 },
    { x: 190, y: 1300, k: 'tri', at: 52 },
    { x: 890, y: 1240, k: 'plus', at: 74 },
  ];
  return (
    <>
      {items.map((it, i) => {
        const p = spr(f, it.at, { damping: 9, stiffness: 200, mass: 0.5 });
        const fl = Math.sin((f + i * 40) / 14) * 14;
        const rot = f * (i % 2 ? 1.4 : -1.2) + (1 - p) * 120;
        const fill = i % 2 ? C.noir : C.creme;
        const d = 120;
        return (
          <svg
            key={i}
            width={d}
            height={d}
            viewBox="-60 -60 120 120"
            style={{ position: 'absolute', left: it.x - d / 2, top: it.y - d / 2 + fl, transform: `rotate(${rot}deg) scale(${p})`, overflow: 'visible' }}
          >
            {it.k === 'rond' && <circle r={44} fill={fill} />}
            {it.k === 'carre' && <rect x={-40} y={-40} width={80} height={80} rx={12} fill={fill} />}
            {it.k === 'tri' && <path d="M0 -50 L46 34 L-46 34 Z" fill={fill} strokeLinejoin="round" />}
            {it.k === 'plus' && <path d="M-12 -46 H12 V-12 H46 V12 H12 V46 H-12 V12 H-46 V-12 H-12 Z" fill={fill} />}
          </svg>
        );
      })}
    </>
  );
};

const Fente: React.FC<{ f: number }> = ({ f }) => {
  const ws = MOTS.map(largeur);
  let w = ws[0];
  for (let k = 1; k < MOTS.length; k++) w += (ws[k] - ws[k - 1]) * spr(f, CHANGE[k], { damping: 14, stiffness: 220, mass: 0.6 });
  const ouvre = spr(f, 8, { damping: 13, stiffness: 200, mass: 0.6 });
  return (
    <div
      style={{
        position: 'absolute',
        left: 540 - (w * ouvre) / 2,
        top: 960,
        width: w * ouvre,
        height: 170,
        borderRadius: 85,
        background: C.noir,
        overflow: 'hidden',
        boxShadow: '0 30px 60px rgba(13,13,18,0.25)',
      }}
    >
      {MOTS.map((m, k) => {
        const inn = k === 0 ? spr(f, 10, { damping: 14, stiffness: 200 }) : spr(f, CHANGE[k], { damping: 14, stiffness: 240, mass: 0.6 });
        const outp = k < MOTS.length - 1 ? lerp(f, CHANGE[k + 1], CHANGE[k + 1] + 7, 0, 1, E.in) : 0;
        if (inn <= 0.001 || outp >= 1) return null;
        const y = (1 - inn) * 150 - outp * 150;
        const v = Math.abs(1 - inn) + outp;
        return (
          <div
            key={m}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'Outfit',
              fontWeight: 900,
              fontSize: FS,
              letterSpacing: '0.01em',
              color: k === MOTS.length - 1 ? C.lime : C.creme,
              transform: `translateY(${y}px) scaleY(${1 + Math.min(0.45, v * 0.6)})`,
              whiteSpace: 'nowrap',
            }}
          >
            {m}
          </div>
        );
      })}
    </div>
  );
};

const Stores: React.FC<{ f: number }> = ({ f }) => (
  <>
    {Array.from({ length: 10 }).map((_, i) => {
      const dir = i % 2 ? 1 : -1;
      const p = lerp(f, 100 + i * 1.3, 113 + i * 1.3, 0, 1, E.inOut);
      if (p <= 0) return null;
      return (
        <div
          key={i}
          style={{ position: 'absolute', left: 0, top: i * 192 - 1, width: 1080, height: 194, background: C.noir, transform: `translateX(${dir * (1 - p) * 1100}px)` }}
        />
      );
    })}
  </>
);

export const S2Type: React.FC = () => {
  const f = useCurrentFrame();
  const punch = 1 + 0.06 * Math.exp(-f / 6);
  const glisse = lerp(f, 100, 116, 0, -60, E.in);
  return (
    <Full style={{ background: C.orange, overflow: 'hidden' }}>
      <Mur f={f} />
      <Full style={{ transform: `scale(${punch}) translateX(${glisse}px)` }}>
        <Formes f={f} />
        <div
          style={{
            position: 'absolute',
            top: 770,
            width: '100%',
            textAlign: 'center',
            fontFamily: 'Outfit',
            fontWeight: 900,
            fontSize: 150,
            color: C.noir,
            letterSpacing: '-0.01em',
          }}
        >
          <Reveal f={f} at={2} dur={16}>
            J’ANIME
          </Reveal>
        </div>
        <Fente f={f} />
      </Full>
      <Stores f={f} />
    </Full>
  );
};
