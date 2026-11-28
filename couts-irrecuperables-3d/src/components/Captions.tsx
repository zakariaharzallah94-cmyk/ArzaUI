import React from 'react';
import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import { BRAND_RED, CHUNKS, lerp } from '../timeline';

const { fontFamily } = loadFont('normal', { weights: ['800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Textes à l'écran, identité ARZA rouge et noir : MAJUSCULES blanches, mots-clés
 * en rouge, contour noir épais. Apparition : fondu + slide-up de 0,2 s.
 * Les instants viennent de src/captions.json (calés sur la voix par align-voix.py).
 */

type Chunk = { from: number; to: number; text: string; kind: string; sentence: string };

const Rich: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split('*').map((part, i) => (
      <span key={i} style={{ color: i % 2 ? BRAND_RED : '#FFFFFF', textShadow: i % 2 ? `0 0 26px ${BRAND_RED}88, 0 6px 26px rgba(0,0,0,0.9)` : undefined }}>
        {part}
      </span>
    ))}
  </>
);

const base = (size: number): React.CSSProperties => ({
  fontFamily,
  fontWeight: 900,
  fontSize: size,
  color: '#FFFFFF',
  lineHeight: 1.04,
  letterSpacing: -1,
  textAlign: 'center',
  textTransform: 'uppercase',
  textWrap: 'balance',
  WebkitTextStroke: `${Math.max(Math.round(size / 9), 6)}px #000`,
  paintOrder: 'stroke fill',
  textShadow: '0 6px 26px rgba(0,0,0,0.9)',
});

const plain = (t: string) => t.replace(/\*/g, '');

/*
 * Sous-titres TikTok : 1 à 3 mots, gros, qui « claquent » pile sur le mot prononcé
 * (spring damping 200 très court : arrivée en zoom + légère rotation).
 */
const WordCard: React.FC<{ text: string; duration: number }> = ({ text, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 5 });
  const exit = lerp(frame, [duration - 2, duration], [1, 0], null);
  const longest = Math.max(...plain(text).split(' ').map((w) => w.length));
  const size = Math.min(118, Math.floor(960 / (longest * 0.74)));
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 300, paddingLeft: 50, paddingRight: 50 }}>
      <div style={{ ...base(size), opacity: Math.min(pop * 2, 1) * exit, transform: `scale(${1.4 - pop * 0.4}) rotate(${(1 - pop) * -3}deg)` }}>
        <Rich text={text} />
      </div>
    </AbsoluteFill>
  );
};

/* Appel à l'action : un bloc, l'emoji rebondit vers les commentaires. */
const CtaCard: React.FC<{ text: string; duration: number }> = ({ text, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 7 });
  const exit = lerp(frame, [duration - 3, duration], [1, 0], null);
  const body = text.replace('👇', '').trim();
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 230, paddingLeft: 50, paddingRight: 50 }}>
      <div style={{ opacity: Math.min(pop * 2, 1) * exit, transform: `scale(${1.25 - pop * 0.25})`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={base(82)}>
          <Rich text={body} />
        </div>
        {text.includes('👇') ? <div style={{ fontSize: 100, marginTop: 4, transform: `translateY(${Math.abs(Math.sin(frame * 0.2)) * 20}px)` }}>👇</div> : null}
      </div>
    </AbsoluteFill>
  );
};

export const Captions: React.FC = () => (
  <>
    {CHUNKS.filter((c: Chunk) => c.kind !== 'title').map((c: Chunk) => {
      const duration = Math.max(c.to - c.from, 1);
      return (
        <Sequence key={c.from} from={c.from} durationInFrames={duration} name={`Texte · ${plain(c.text)}`}>
          {c.kind === 'cta' ? <CtaCard text={c.text} duration={duration} /> : <WordCard text={c.text} duration={duration} />}
        </Sequence>
      );
    })}
  </>
);

/* -------------------------------------------------------------------------- */
/*  Jauge ROAD TO 1000, aux couleurs rouge et noir                              */
/* -------------------------------------------------------------------------- */

export const RoadTo1000: React.FC<{ subscribers: number; pressAt: number }> = ({ subscribers, pressAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const fill = lerp(frame, [6, 34], [0, Math.min(subscribers / 1000, 1)]);
  const count = Math.round(fill * 1000);
  const btn = spring({ frame: frame - 14, fps, config: { damping: 200 } });
  const pressed = frame >= pressAt;
  const press = lerp(frame, [pressAt - 4, pressAt, pressAt + 6], [1, 0.92, 1]);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 230 }}>
      <div
        style={{
          width: 900,
          padding: '26px 36px 30px',
          borderRadius: 34,
          background: 'rgba(8,8,8,0.82)',
          border: `2px solid ${BRAND_RED}66`,
          boxShadow: `0 30px 80px rgba(0,0,0,0.6), inset 0 0 60px ${BRAND_RED}14`,
          opacity: enter,
          transform: `translateY(${(1 - enter) * 60}px)`,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily, fontWeight: 900 }}>
          <div style={{ fontSize: 52, color: '#fff', letterSpacing: 1 }}>
            ROAD TO <span style={{ color: BRAND_RED }}>1000</span>
          </div>
          <div style={{ fontSize: 46, color: BRAND_RED, fontVariantNumeric: 'tabular-nums' }}>{count}/1000</div>
        </div>
        <div style={{ height: 30, borderRadius: 15, background: 'rgba(255,255,255,0.1)', marginTop: 20, overflow: 'hidden' }}>
          <div style={{ width: `${fill * 100}%`, height: '100%', borderRadius: 15, background: `linear-gradient(90deg, #8f0f12, ${BRAND_RED})`, boxShadow: `0 0 24px ${BRAND_RED}` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
          <div
            style={{
              fontFamily,
              fontWeight: 900,
              fontSize: 50,
              padding: '20px 56px',
              borderRadius: 999,
              color: pressed ? '#bdbdbd' : '#fff',
              background: pressed ? 'rgba(255,255,255,0.12)' : BRAND_RED,
              boxShadow: pressed ? 'none' : `0 0 40px ${BRAND_RED}88`,
              opacity: btn,
              transform: `scale(${btn * press})`,
            }}
          >
            {pressed ? '✓ ABONNÉ' : 'ABONNE-TOI'}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
