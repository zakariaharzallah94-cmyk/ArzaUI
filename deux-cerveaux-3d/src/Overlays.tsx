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

/* Mots-clés en couleur : rouge = pilote automatique, cyan = métacognition, jaune = repères. */
const KEYWORDS: [string, RegExp][] = [
  [RED, /^(reagit|s'enerve|s'emballe|partage|choquante|betement|bloquee|ego|crie|t'accuse)$/],
  [CYAN, /^(metacognition|s'arrete|vrai|source|teste|retenu|grimpe|quatre-vingts|inspiration|doute|tort|l'eveil)$/],
  [YELLOW, /^(cerveaux|situations?|verdict|verifiee|dix|lequel|abonne-toi|bache)$/],
];
const colorOf = (word: string): string | undefined => KEYWORDS.find(([, re]) => re.test(plain(word)))?.[0];

const ChunkCard: React.FC<{ text: string; duration: number }> = ({ text, duration }) => {
  const frame = useCurrentFrame();
  // Entrée « pop » en 4 images : le texte claque sur le mot prononcé.
  const pop = lerpClamp(frame, [0, 4], [0, 1], EASE);
  const exit = lerpClamp(frame, [duration - 2, duration], [1, 0], null);
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 330, paddingLeft: 60, paddingRight: 60 }}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: 92,
          lineHeight: 1.06,
          letterSpacing: -1,
          textAlign: 'center',
          textTransform: 'uppercase',
          textWrap: 'balance',
          color: '#FFFFFF',
          WebkitTextStroke: '3px rgba(0,0,0,0.85)',
          paintOrder: 'stroke fill',
          textShadow: '0 6px 24px rgba(0,0,0,0.75), 0 2px 4px rgba(0,0,0,0.9)',
          opacity: Math.min(pop * 1.5, 1) * exit,
          transform: `scale(${1.22 - pop * 0.22}) rotate(${(1 - pop) * -1.5}deg)`,
        }}
      >
        {text.split(' ').map((w, i) => {
          const c = /^situation /i.test(text) ? YELLOW : colorOf(w);
          return (
            <span key={i} style={{ color: c ?? '#FFFFFF', textShadow: c ? `0 0 28px ${c}66, 0 6px 24px rgba(0,0,0,0.8)` : undefined }}>
              {w}{' '}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const WordCaptions: React.FC<{ chunks: Chunk[] }> = ({ chunks }) => (
  <>
    {chunks.map((c) => (
      <Sequence key={c.from} from={c.from} durationInFrames={Math.max(c.to - c.from, 1)} name={`Texte · ${c.text}`}>
        <ChunkCard text={c.text} duration={Math.max(c.to - c.from, 1)} />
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
