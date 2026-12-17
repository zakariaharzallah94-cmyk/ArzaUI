import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, E, lerp, spr } from './lib';
import { Full, Reveal } from './ui';

export const ENTREES = [16, 38, 60, 82];
const YS = [700, 900, 1100, 1300];

const Icone: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const box = { width: 116, height: 116, viewBox: '-58 -58 116 116' };
  if (i === 0) {
    const s = 1 + 0.08 * Math.sin(t / 5);
    return (
      <svg {...box}>
        <circle r={40} fill="none" stroke={C.creme} strokeOpacity={0.5} strokeWidth={3} strokeDasharray="10 9" transform={`rotate(${t * 3})`} />
        <path d="M-12 -18 L20 0 L-12 18 Z" fill={C.creme} strokeLinejoin="round" stroke={C.creme} strokeWidth={6} transform={`scale(${s})`} />
      </svg>
    );
  }
  if (i === 1) {
    const b = Math.sin(t / 7);
    return (
      <svg {...box}>
        <path d={`M-4 -26 L${70 * b} ${-40 - 10 * Math.abs(b)} L${70 * b} ${-12 + 10 * Math.abs(b)} Z`} fill={C.lime} opacity={0.55} />
        <path d="M-12 -18 L12 -18 L18 38 L-18 38 Z" fill={C.creme} />
        <rect x={-14} y={-34} width={28} height={16} rx={4} fill={C.lime} />
        <rect x={-15} y={2} width={30} height={7} fill={C.orange} />
        <rect x={-17} y={20} width={34} height={7} fill={C.orange} />
      </svg>
    );
  }
  if (i === 2) {
    const l = lerp(t, 6, 26, 0, 1);
    return (
      <svg {...box}>
        <rect x={-38} y={-32} width={76} height={64} rx={9} fill={C.creme} />
        <rect x={-38} y={-32} width={76} height={15} rx={9} fill={C.noir} />
        {[-28, -19, -10].map((x) => (
          <circle key={x} cx={x} cy={-24.5} r={3} fill={C.creme} />
        ))}
        <rect x={-28} y={-8} width={56 * l} height={8} rx={4} fill={C.orange} />
        <rect x={-28} y={6} width={40 * l} height={6} rx={3} fill={C.noir} opacity={0.35} />
        <rect x={-28} y={17} width={48 * l} height={6} rx={3} fill={C.noir} opacity={0.35} />
      </svg>
    );
  }
  const ch = lerp(t, 8, 22, 0, 1);
  return (
    <svg {...box}>
      <rect x={-30} y={-40} width={60} height={80} rx={8} fill={C.noir} />
      {[-26, -14, -2].map((y, k) => (
        <rect key={y} x={-19} y={y} width={k === 0 ? 30 : 38} height={6} rx={3} fill={C.creme} opacity={0.6} />
      ))}
      <path d="M-14 20 L-4 30 L16 8" fill="none" stroke={C.lime} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ch} />
    </svg>
  );
};

const PROJETS = [
  { t: 'Vidéos 3D', s: 'ARZA · Remotion + Three.js', bg: C.bleu },
  { t: 'Jeu 3D', s: 'Phare : Nuit de tempête', bg: C.noir },
  { t: 'Site premium', s: 'Zymi · restaurant grec', bg: C.orange },
  { t: 'SaaS', s: 'Devis Express · artisans', bg: C.lime },
];

const Carte: React.FC<{ f: number; i: number }> = ({ f, i }) => {
  const at = ENTREES[i];
  const p = spr(f, at, { damping: 13, stiffness: 170, mass: 0.7 });
  const node = spr(f, at - 2, { damping: 8, stiffness: 260, mass: 0.5 });
  const rip = f - at + 2;
  const y = YS[i];
  const shine = lerp(f, 104 + i * 6, 124 + i * 6, -30, 130, E.inOut);
  const pr = PROJETS[i];
  return (
    <>
      <div style={{ position: 'absolute', left: 150 - 21, top: y - 21, width: 42, height: 42, borderRadius: 21, background: C.noir, transform: `scale(${node})` }}>
        <div style={{ position: 'absolute', inset: 13, borderRadius: 8, background: C.orange }} />
      </div>
      {rip > 0 && rip < 26 && (
        <div
          style={{
            position: 'absolute',
            left: 150 - (21 + rip * 2.6),
            top: y - (21 + rip * 2.6),
            width: 2 * (21 + rip * 2.6),
            height: 2 * (21 + rip * 2.6),
            borderRadius: '50%',
            border: `3px solid ${C.orange}`,
            opacity: 1 - rip / 26,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          left: 205,
          top: y - 84,
          width: 785,
          height: 168,
          borderRadius: 34,
          background: '#FFFFFF',
          boxShadow: '0 22px 50px rgba(13,13,18,0.10), 0 2px 6px rgba(13,13,18,0.06)',
          opacity: lerp(f, at, at + 6, 0, 1, E.lin),
          transform: `translateX(${(1 - p) * 140}px) rotate(${(1 - p) * -4}deg)`,
          transformOrigin: 'left center',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          gap: 30,
          padding: '0 26px',
        }}
      >
        <div style={{ width: 116, height: 116, borderRadius: 30, background: pr.bg, flex: 'none', transform: `scale(${spr(f, at + 3, { damping: 9, stiffness: 240, mass: 0.5 })})` }}>
          <Icone i={i} t={f - at} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 50, color: C.noir, lineHeight: 1.05 }}>{pr.t}</div>
          <div style={{ fontFamily: 'Outfit', fontWeight: 500, fontSize: 31, color: '#6b6b78', marginTop: 6 }}>{pr.s}</div>
        </div>
        <div style={{ fontFamily: 'DejaVu Sans Mono', fontSize: 24, color: '#b3b0a8', alignSelf: 'flex-start', marginTop: 28 }}>0{i + 1}</div>
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${shine}%`,
            width: 120,
            background: 'linear-gradient(90deg, transparent, rgba(255,240,220,0.9), transparent)',
            transform: 'skewX(-20deg)',
            mixBlendMode: 'multiply',
            opacity: 0.35,
          }}
        />
      </div>
    </>
  );
};

const Tuiles: React.FC<{ f: number }> = ({ f }) => (
  <Full>
    {Array.from({ length: 66 }).map((_, k) => {
      const c = k % 6;
      const r = Math.floor(k / 6);
      const t0 = 138 + (c + r) * 1.0;
      const p = lerp(f, t0, t0 + 12, 0, 1, E.out);
      if (p <= 0) return null;
      const w = 180;
      const h = 1920 / 11;
      return (
        <div key={k} style={{ position: 'absolute', left: c * w, top: r * h, width: w + 1, height: h + 1, perspective: 700 }}>
          <div style={{ width: '100%', height: '100%', background: C.noir, transform: `rotateY(${(1 - p) * -90}deg)`, transformOrigin: 'left center' }} />
        </div>
      );
    })}
  </Full>
);

export const S4Exp: React.FC = () => {
  const f = useCurrentFrame();
  const ligne = lerp(f, 2, 84, 0, 1, E.lin);
  return (
    <Full style={{ background: C.creme, overflow: 'hidden' }}>
      <Full style={{ backgroundImage: `radial-gradient(${C.noir}12 2px, transparent 2.5px)`, backgroundSize: '54px 54px', backgroundPosition: `0 ${f * 0.4}px` }} />
      <div style={{ position: 'absolute', top: 300, left: 90, fontFamily: 'Outfit', fontWeight: 700, fontSize: 30, letterSpacing: '0.3em', color: C.orange }}>
        <Reveal f={f} at={3}>
          PARCOURS
        </Reveal>
      </div>
      <div style={{ position: 'absolute', top: 352, left: 86, fontFamily: 'Anton', fontSize: 170, lineHeight: '190px', color: C.noir }}>
        <Reveal f={f} at={6} dur={16}>
          EXPÉRIENCE
        </Reveal>
      </div>
      <div style={{ position: 'absolute', left: 148, top: 620, width: 4, height: 760 * ligne, borderRadius: 2, background: C.noir, opacity: 0.85 }} />
      {PROJETS.map((_, i) => (
        <Carte key={i} f={f} i={i} />
      ))}
      <Tuiles f={f} />
    </Full>
  );
};
