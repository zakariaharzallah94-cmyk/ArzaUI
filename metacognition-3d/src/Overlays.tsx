import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import { EASE, lerpClamp } from './timeline';

const { fontFamily } = loadFont('normal', { weights: ['700', '900'], subsets: ['latin', 'latin-ext'] });

export const YELLOW = '#F5C542';
export const CYAN = '#19E6FF';

/* -------------------------------------------------------------------------- */
/*  Sous-titres de la série : MAJUSCULES grasses, en haut (~20 %), mot-clé en couleur */
/* -------------------------------------------------------------------------- */

type Part = { t: string; c?: string };
export type Caption = { from: number; to: number; parts: Part[] };

const CaptionCard: React.FC<{ parts: Part[]; duration: number }> = ({ parts, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 12 });
  const exit = lerpClamp(frame, [duration - 6, duration], [1, 0]);
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 330, paddingLeft: 70, paddingRight: 70 }}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: 86,
          lineHeight: 1.08,
          letterSpacing: -1,
          textAlign: 'center',
          textTransform: 'uppercase',
          color: '#FFFFFF',
          WebkitTextStroke: '3px rgba(0,0,0,0.85)',
          paintOrder: 'stroke fill',
          textShadow: '0 6px 24px rgba(0,0,0,0.75), 0 2px 4px rgba(0,0,0,0.9)',
          opacity: Math.min(enter, exit),
          transform: `translateY(${(1 - enter) * 28}px) scale(${0.94 + enter * 0.06})`,
          filter: `blur(${(1 - enter) * 6}px)`,
        }}
      >
        {parts.map((p, i) => (
          <span key={i} style={{ color: p.c ?? '#FFFFFF', textShadow: p.c ? `0 0 28px ${p.c}66, 0 6px 24px rgba(0,0,0,0.8)` : undefined }}>
            {p.t}
            {i < parts.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const Captions: React.FC<{ captions: Caption[] }> = ({ captions }) => (
  <>
    {captions.map((c) => (
      <Sequence key={c.from} from={c.from} durationInFrames={c.to - c.from} name={`Texte · ${c.parts.map((p) => p.t).join(' ')}`}>
        <CaptionCard parts={c.parts} duration={c.to - c.from} />
      </Sequence>
    ))}
  </>
);

/* -------------------------------------------------------------------------- */
/*  S2 : 0,1 s (penser) contre 10 s (écrire)                                     */
/* -------------------------------------------------------------------------- */

const Chip: React.FC<{ label: string; value: string; color: string; fill: number; enter: number }> = ({
  label,
  value,
  color,
  fill,
  enter,
}) => (
  <div
    style={{
      width: 430,
      padding: '26px 30px',
      borderRadius: 28,
      background: 'rgba(14,10,8,0.55)',
      border: `2px solid ${color}55`,
      boxShadow: `0 20px 60px rgba(0,0,0,0.5), inset 0 0 40px ${color}14`,
      backdropFilter: 'blur(14px)',
      opacity: enter,
      transform: `translateY(${(1 - enter) * 40}px)`,
    }}
  >
    <div style={{ fontFamily, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: '#cfc6bb' }}>{label}</div>
    <div style={{ fontFamily, fontWeight: 900, fontSize: 92, color, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums' }}>
      {value}
    </div>
    <div style={{ height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.12)', marginTop: 10 }}>
      <div style={{ width: `${fill * 100}%`, height: '100%', borderRadius: 5, background: color, boxShadow: `0 0 18px ${color}` }} />
    </div>
  </div>
);

export const ThinkVsWrite: React.FC<{ thinkAt: number; writeFrom: number; writeTo: number; out: number }> = ({
  thinkAt,
  writeFrom,
  writeTo,
  out,
}) => {
  const frame = useCurrentFrame();
  const fade = lerpClamp(frame, [out - 12, out], [1, 0]);
  const think = lerpClamp(frame, [thinkAt, thinkAt + 3], [0, 1]);
  const writeEnter = lerpClamp(frame, [writeFrom - 15, writeFrom], [0, 1], EASE);
  const write = lerpClamp(frame, [writeFrom, writeTo], [0, 1]);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 420, gap: 26, opacity: fade }}>
      <Chip label="TON CERVEAU PENSE" value="0,1 s" color={YELLOW} fill={think} enter={lerpClamp(frame, [thinkAt - 12, thinkAt], [0, 1], EASE)} />
      <Chip
        label="ÉCRIRE UNE PHRASE CLAIRE"
        value={`${(write * 10).toFixed(1).replace('.', ',')} s`}
        color="#ff5a36"
        fill={write}
        enter={writeEnter}
      />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  S4 : jauge ROAD TO 1000 + CTA d'abonnement                                 */
/* -------------------------------------------------------------------------- */

export const RoadTo1000: React.FC<{ subscribers: number; goal: number }> = ({ subscribers, goal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const fill = lerpClamp(frame, [10, 70], [0, Math.min(subscribers / goal, 1)], EASE);
  const count = Math.round(fill * goal);
  const btn = spring({ frame: frame - 60, fps, config: { damping: 200 } });
  const pressed = frame >= 150 ? 1 : 0;
  const press = lerpClamp(frame, [146, 150, 156], [1, 0.92, 1]);
  const pulse = 1 + Math.sin(frame * 0.2) * 0.025 * (1 - pressed);

  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 240 }}>
      <div
        style={{
          width: 900,
          padding: '26px 36px 30px',
          borderRadius: 36,
          background: 'rgba(12,9,7,0.6)',
          border: '2px solid rgba(25,230,255,0.35)',
          boxShadow: '0 30px 80px rgba(0,0,0,0.55), inset 0 0 60px rgba(25,230,255,0.08)',
          backdropFilter: 'blur(16px)',
          opacity: enter,
          transform: `translateY(${(1 - enter) * 60}px)`,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div style={{ fontFamily, fontWeight: 900, fontSize: 52, color: '#fff', letterSpacing: 1 }}>
            ROAD TO <span style={{ color: CYAN }}>{goal}</span>
          </div>
          <div style={{ fontFamily, fontWeight: 900, fontSize: 46, color: CYAN, fontVariantNumeric: 'tabular-nums' }}>
            {count}/{goal}
          </div>
        </div>
        <div style={{ height: 30, borderRadius: 15, background: 'rgba(255,255,255,0.1)', marginTop: 20, overflow: 'hidden' }}>
          <div
            style={{
              width: `${fill * 100}%`,
              height: '100%',
              borderRadius: 15,
              background: `linear-gradient(90deg, #0aa3c2, ${CYAN})`,
              boxShadow: `0 0 24px ${CYAN}`,
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
          <div
            style={{
              fontFamily,
              fontWeight: 900,
              fontSize: 50,
              padding: '22px 56px',
              borderRadius: 999,
              color: pressed ? '#cfc6bb' : '#0b0b0b',
              background: pressed ? 'rgba(255,255,255,0.14)' : YELLOW,
              boxShadow: pressed ? 'none' : `0 0 40px ${YELLOW}88`,
              opacity: btn,
              transform: `scale(${btn * pulse * press})`,
            }}
          >
            {pressed ? '✓ ABONNÉ' : 'ABONNE-TOI'}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* Vignette cinéma + léger grain (déterministe, piloté par la frame). */
export const FilmLook: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.6) 100%)' }} />
      <AbsoluteFill
        style={{
          opacity: 0.07,
          mixBlendMode: 'overlay',
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
          backgroundPosition: `${(frame * 37) % 240}px ${(frame * 53) % 240}px`,
        }}
      />
    </AbsoluteFill>
  );
};
