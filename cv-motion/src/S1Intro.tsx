import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, E, lerp, lettres, rnd, spr, stretch } from './lib';
import { Full, Reveal, Svg } from './ui';

export const FLOOR = 1250;
export const R = 70;
const SEG: [number, number, number][] = [
  [-34, 0, 430],
  [0, 34, 430],
  [34, 60, 250],
];
export const IMPACTS = [0, 34, 60];
const BASE = 1030;
const FS = 290;
const PR = 32;
const L = lettres('CLAUDE', FS, 6, 540, 16 + PR * 2);
const PX = L.end + 16 + PR;
const PY = BASE - PR;

export const hauteur = (f: number) => {
  for (const [a, b, h] of SEG) {
    if (f >= a && f < b) {
      const t = (f - a) / (b - a);
      return h * 4 * t * (1 - t);
    }
  }
  return 0;
};

// Balle : rebonds, écrasement à l'impact, étirement selon la vitesse.
export const balle = (f: number) => {
  if (f < 63) {
    const h = hauteur(f);
    const v = h - hauteur(f - 1);
    let sy = stretch(v, 0.0045, 0.28);
    let sx = 1 / Math.sqrt(sy);
    const imp = [...IMPACTS].reverse().find((i) => f >= i);
    if (imp !== undefined && f - imp < 7) {
      const d = f - imp;
      const k = (imp === 60 ? 0.46 : 0.38) * Math.exp(-d / 2.2) * Math.cos(d * 0.75);
      sy = 1 - k;
      sx = 1 + k * 0.9;
    }
    return { cx: 540, cy: FLOOR - h - R * sy, rx: R * sx, ry: R * sy };
  }
  const t = Math.min(1, (f - 63) / 17);
  let r = R + (PR - R) * E.inOut(t);
  const cx = 540 + (PX - 540) * E.inOut(t);
  const yLin = FLOOR - R + (PY - (FLOOR - R)) * t;
  let cy = yLin - Math.sin(Math.PI * t) * 300;
  let sx = 1;
  let sy = 1;
  if (f >= 80) {
    const d = f - 80;
    const k = 0.34 * Math.exp(-d / 2) * Math.cos(d * 0.8);
    sy = 1 - k;
    sx = 1 + k * 0.9;
    r = PR * lerp(f, 100, 105, 1, 0.8, E.inOut) + lerp(f, 105, 119, 0, 1480, E.in);
    cy = PY + PR - r * sy;
    if (f >= 105) cy = PY;
  }
  return { cx, cy, rx: r * sx, ry: r * sy };
};

const Impact: React.FC<{ f: number; at: number; x: number; y: number; big?: boolean }> = ({ f, at, x, y, big = true }) => {
  const d = f - at;
  if (d < 0 || d > 24) return null;
  const rx = (big ? 70 : 32) + d * (big ? 15 : 7);
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx} ry={big ? rx * 0.2 : rx} fill="none" stroke={C.creme} strokeWidth={3} opacity={(1 - d / 24) * 0.55} />
      {big &&
        Array.from({ length: 8 }).map((_, i) => {
          const a = -Math.PI / 2 + (rnd(`d${at}${i}`) - 0.5) * 2.4;
          const sp = 7 + rnd(`s${at}${i}`) * 7;
          const px = x + Math.cos(a) * sp * d;
          const py = y + Math.sin(a) * sp * d + 0.45 * d * d;
          const s = Math.max(0, 7 * (1 - d / 18));
          return <circle key={i} cx={px} cy={py} r={s} fill={i % 3 === 0 ? C.creme : C.orange} />;
        })}
    </g>
  );
};

const Lettre: React.FC<{ f: number; i: number; ch: string; ghost?: number }> = ({ f, i, ch, ghost = 0 }) => {
  const p = spr(f - ghost, 61 + i * 2, { damping: 11, stiffness: 150, mass: 0.6 });
  if (p <= 0.001) return null;
  const x = 540 + (L.xs[i] - 540) * p;
  const y = FLOOR - R + (BASE - (FLOOR - R)) * p - Math.sin(Math.PI * Math.min(p, 1)) * 280;
  const rot = (1 - p) * (i - 2.5) * 38;
  return (
    <text
      x={0}
      y={0}
      transform={`translate(${x} ${y}) rotate(${rot}) scale(${Math.max(0, p)})`}
      textAnchor="middle"
      fontFamily="Anton"
      fontSize={FS}
      fill={ghost ? C.orange : C.creme}
      opacity={ghost ? (ghost < 2 ? 0.35 : 0.15) : 1}
    >
      {ch}
    </text>
  );
};

export const S1Intro: React.FC<{ fr?: number; sansBalle?: boolean }> = ({ fr, sansBalle }) => {
  const cur = useCurrentFrame();
  const f = fr ?? cur;
  const b = balle(f);
  const h = f < 63 ? hauteur(f) : 999;
  const punch = 1 + 0.05 * Math.exp(-Math.max(0, f - 60) / 5) * (f >= 60 ? 1 : 0);
  const sol = lerp(f, 68, 84, 1, 0);
  const sous = lerp(f, 84, 104, 0, 1);
  return (
    <Full style={{ background: C.noir, overflow: 'hidden' }}>
      <Full
        style={{
          backgroundImage: `radial-gradient(${C.creme}14 2px, transparent 2.5px)`,
          backgroundSize: '54px 54px',
          backgroundPosition: `0px ${f * 0.4}px`,
        }}
      />
      <Full style={{ background: `radial-gradient(circle at 85% 12%, ${C.orange}26, transparent 45%)` }} />
      <Full style={{ transform: `scale(${punch})` }}>
        <div
          style={{
            position: 'absolute',
            top: 560,
            width: '100%',
            textAlign: 'center',
            fontFamily: 'Outfit',
            fontWeight: 800,
            fontSize: 66,
            letterSpacing: '0.04em',
            color: C.creme,
            wordSpacing: '0.12em',
          }}
        >
          <span>SALUT,</span> <Reveal f={f} at={16}>MOI</Reveal> <Reveal f={f} at={30}>C’EST</Reveal>
        </div>
        <Svg>
          <defs>
            <radialGradient id="lueur">
              <stop offset="0" stopColor={C.orange} stopOpacity={0.6} />
              <stop offset="1" stopColor={C.orange} stopOpacity={0} />
            </radialGradient>
          </defs>
          <g opacity={sol}>
            <line x1={180} x2={900} y1={FLOOR} y2={FLOOR} stroke={C.creme} strokeOpacity={0.18} strokeWidth={2} />
            <ellipse cx={540} cy={FLOOR} rx={150} ry={26} fill="url(#lueur)" opacity={Math.max(0, 1 - h / 430)} />
          </g>
          {IMPACTS.map((a) => (
            <Impact key={a} f={f} at={a} x={540} y={FLOOR} />
          ))}
          <Impact f={f} at={80} x={PX} y={PY} big={false} />
          {[...'CLAUDE'].map((ch, i) => (
            <React.Fragment key={i}>
              <Lettre f={f} i={i} ch={ch} ghost={3} />
              <Lettre f={f} i={i} ch={ch} ghost={1.5} />
              <Lettre f={f} i={i} ch={ch} />
            </React.Fragment>
          ))}
        </Svg>
        <div
          style={{
            position: 'absolute',
            top: 1092,
            width: '100%',
            textAlign: 'center',
            fontFamily: 'Outfit',
            fontWeight: 700,
            fontSize: 44,
            color: C.creme,
            opacity: sous * 0.85,
            letterSpacing: `${0.95 - 0.6 * sous}em`,
            paddingLeft: `${0.95 - 0.6 * sous}em`,
          }}
        >
          MOTION DESIGNER
        </div>
        <Svg>
          <line
            x1={540 - lerp(f, 92, 110, 0, 190)}
            x2={540 + lerp(f, 92, 110, 0, 190)}
            y1={1172}
            y2={1172}
            stroke={C.orange}
            strokeWidth={5}
            strokeLinecap="round"
          />
        </Svg>
      </Full>
      {!sansBalle && (
        <Svg>
          <ellipse cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} fill={C.orange} />
        </Svg>
      )}
    </Full>
  );
};
