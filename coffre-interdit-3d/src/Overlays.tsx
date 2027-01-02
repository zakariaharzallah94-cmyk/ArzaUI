import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import { EASE, lerpClamp } from './timeline';

const { fontFamily } = loadFont('normal', { weights: ['700', '900'], subsets: ['latin', 'latin-ext'] });

export const YELLOW = '#F5C542';
export const CYAN = '#19E6FF';
export const RED = '#FF4D4D';

/* -------------------------------------------------------------------------- */
/*  Sous-titres : 2 à 4 mots à la fois, calés mot par mot sur la voix            */
/* -------------------------------------------------------------------------- */

export type Chunk = { from: number; to: number; text: string };

const plain = (w: string) =>
  w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9'-]/g, '');

/* Mots-clés en couleur : or = le coffre, cyan = la métacognition / Léo, rouge = la peur. */
const KEYWORDS: [string, RegExp][] = [
  [YELLOW, /^(coffre|interdit|cheat|code|ultime|choix|a|b|18)$/],
  [CYAN, /^(metacognition|observer|pensees|leo|calme|glace|exterieur|vision)$/],
  [RED, /^(monstre|terreur|paralyse|peur|panique|gravite)$/],
];
const colorOf = (word: string): string | undefined => KEYWORDS.find(([, re]) => re.test(plain(word)))?.[0];

/*
 * Texte « pop brutal » : spring({ damping: 200 }) très court, le groupe de mots
 * arrive gros et légèrement tourné, puis se pose.
 */
const ChunkCard: React.FC<{ text: string; duration: number; top: number; maxSize: number }> = ({ text, duration, top, maxSize }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 5 });
  const exit = lerpClamp(frame, [duration - 2, duration], [1, 0], null);
  const longest = Math.max(...text.split(' ').map((w) => w.length));
  const fontSize = Math.min(maxSize, Math.floor(960 / (longest * 0.74)));
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: top, paddingLeft: 50, paddingRight: 50 }}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize,
          lineHeight: 1.02,
          letterSpacing: -1.5,
          textAlign: 'center',
          textTransform: 'uppercase',
          textWrap: 'balance',
          color: '#FFFFFF',
          WebkitTextStroke: '4px rgba(0,0,0,0.9)',
          paintOrder: 'stroke fill',
          textShadow: '0 8px 28px rgba(0,0,0,0.8), 0 2px 4px rgba(0,0,0,0.95)',
          opacity: Math.min(pop * 2, 1) * exit,
          transform: `scale(${1.45 - pop * 0.45}) rotate(${(1 - pop) * -3}deg)`,
        }}
      >
        {text.split(' ').map((w, i) => {
          const c = colorOf(w);
          return (
            <span key={i} style={{ color: c ?? '#FFFFFF', textShadow: c ? `0 0 30px ${c}77, 0 8px 28px rgba(0,0,0,0.85)` : undefined }}>
              {w}{' '}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const WordCaptions: React.FC<{ chunks: Chunk[]; top?: number; maxSize?: number }> = ({ chunks, top = 320, maxSize = 104 }) => (
  <>
    {chunks.map((c) => (
      <Sequence key={c.from} from={c.from} durationInFrames={Math.max(c.to - c.from, 1)} name={`Texte · ${c.text}`}>
        <ChunkCard text={c.text} duration={Math.max(c.to - c.from, 1)} top={top} maxSize={maxSize} />
      </Sequence>
    ))}
  </>
);

/* Flash blanc très bref à chaque changement de situation. */
export const CutFlash: React.FC<{ frames: number[] }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const opacity = frames.reduce((acc, at) => Math.max(acc, frame >= at && frame < at + 7 ? 0.38 * (1 - (frame - at) / 7) : 0), 0);
  return <AbsoluteFill style={{ backgroundColor: '#ffffff', opacity, pointerEvents: 'none' }} />;
};

/* -------------------------------------------------------------------------- */
/*  Jauge ROAD TO 1000 + CTA d'abonnement                                      */
/* -------------------------------------------------------------------------- */

/* Jauge courte : remplissage, puis bouton, puis clic « ABONNÉ » (frames locales). */
export const RoadTo1000: React.FC<{ subscribers: number; goal: number; fillAt?: [number, number]; buttonAt?: number; pressAt?: number }> = ({
  subscribers,
  goal,
  fillAt = [5, 40],
  buttonAt = 22,
  pressAt = 80,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const fill = lerpClamp(frame, fillAt, [0, Math.min(subscribers / goal, 1)], EASE);
  const count = Math.round(fill * goal);
  const btn = spring({ frame: frame - buttonAt, fps, config: { damping: 200 } });
  const pressed = frame >= pressAt ? 1 : 0;
  const press = lerpClamp(frame, [pressAt - 4, pressAt, pressAt + 6], [1, 0.92, 1]);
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

/* -------------------------------------------------------------------------- */
/*  Titres de montage (les textes à l'écran du brief)                           */
/* -------------------------------------------------------------------------- */

export type TitlePart = { t: string; c?: string; badge?: boolean };

/** Gros titre : apparition en zoom rapide (spring), contour noir. */
export const TitleCard: React.FC<{ parts: TitlePart[][]; duration: number; top: number; size: number; zoom?: boolean; shake?: boolean }> = ({
  parts,
  duration,
  top,
  size,
  zoom,
  shake,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 200 }, durationInFrames: zoom ? 9 : 6 });
  const exit = lerpClamp(frame, [duration - 5, duration], [1, 0], null);
  const startScale = zoom ? 2.6 : 1.35;
  const jitter = shake ? Math.sin(frame * 1.9) * 3 : 0;
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: top, paddingLeft: 40, paddingRight: 40 }}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: size,
          lineHeight: 1.0,
          letterSpacing: -1,
          textAlign: 'center',
          textTransform: 'uppercase',
          color: '#FFFFFF',
          WebkitTextStroke: `${Math.round(size / 18)}px #000`,
          paintOrder: 'stroke fill',
          textShadow: '0 10px 34px rgba(0,0,0,0.85)',
          opacity: Math.min(pop * 1.8, 1) * exit,
          filter: zoom ? `blur(${(1 - pop) * 8}px)` : undefined,
          transform: `translateX(${jitter}px) scale(${startScale - pop * (startScale - 1)})`,
        }}
      >
        {parts.map((line, i) => (
          <div key={i}>
            {line.map((p, k) =>
              p.badge ? (
                <span
                  key={k}
                  style={{
                    display: 'inline-block',
                    margin: '0 18px',
                    padding: '4px 18px',
                    fontSize: size * 0.55,
                    verticalAlign: 'middle',
                    borderRadius: 14,
                    color: '#fff',
                    WebkitTextStroke: '0px',
                    background: 'linear-gradient(135deg, #ff3b3b, #19e6ff)',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.6)',
                  }}
                >
                  {p.t}
                </span>
              ) : (
                <span key={k} style={{ color: p.c ?? '#fff', textShadow: p.c ? `0 0 36px ${p.c}aa, 0 10px 34px rgba(0,0,0,0.85)` : undefined }}>
                  {p.t}
                  {k < line.length - 1 ? ' ' : ''}
                </span>
              ),
            )}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
