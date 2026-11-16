import React from 'react';
import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import captions from '../captions.json';
import { BRAND_RED, lerp } from '../timeline';

const { fontFamily } = loadFont('normal', { weights: ['800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Textes à l'écran, identité ARZA rouge et noir : MAJUSCULES blanches, mots-clés
 * en rouge, contour noir épais. Apparition : fondu + slide-up de 0,2 s.
 * Les instants viennent de src/captions.json (calés sur la voix par align-voix.py).
 */

type Card = { id: string; kind: string; after?: string | null; from: number; to: number; display: string };
const CARDS = captions.cards as Card[];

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
  lineHeight: 1.1,
  letterSpacing: -0.5,
  textAlign: 'center',
  textTransform: 'uppercase',
  textWrap: 'balance',
  WebkitTextStroke: `${Math.max(Math.round(size / 9), 6)}px #000`,
  paintOrder: 'stroke fill',
  textShadow: '0 6px 26px rgba(0,0,0,0.9)',
});

const useAppear = (duration: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 6 });
  const exit = lerp(frame, [duration - 5, duration], [1, 0], null);
  return { opacity: Math.min(enter, exit), transform: `translateY(${(1 - enter) * 26}px)` };
};

const plain = (t: string) => t.replace(/\*/g, '');
const sizeFor = (chars: number) => (chars <= 30 ? 90 : chars <= 50 ? 78 : chars <= 80 ? 66 : 58);

const TopCard: React.FC<{ card: Card; duration: number }> = ({ card, duration }) => {
  const style = useAppear(duration);
  const before = card.after ? CARDS.find((c) => c.id === card.after) : undefined;
  const size = sizeFor(plain(card.display).length + (before ? plain(before.display).length : 0));
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 240, paddingLeft: 56, paddingRight: 56 }}>
      {before ? (
        <div style={{ ...base(size), marginBottom: size * 0.3 }}>
          <Rich text={before.display} />
        </div>
      ) : null}
      <div style={{ ...base(size), ...style }}>
        <Rich text={card.display} />
      </div>
    </AbsoluteFill>
  );
};

/* Appel à l'action : gros, avec l'emoji qui rebondit vers les commentaires. */
const CtaCard: React.FC<{ card: Card; duration: number }> = ({ card, duration }) => {
  const frame = useCurrentFrame();
  const style = useAppear(duration);
  const [text, emoji] = [card.display.replace('👇', '').trim(), card.display.includes('👇') ? '👇' : ''];
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 230, paddingLeft: 50, paddingRight: 50 }}>
      <div style={{ ...style, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={base(80)}>
          <Rich text={text} />
        </div>
        {emoji ? <div style={{ fontSize: 96, marginTop: 6, transform: `translateY(${Math.abs(Math.sin(frame * 0.18)) * 18}px)` }}>{emoji}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

export const Captions: React.FC = () => (
  <>
    {CARDS.map((card) => {
      const duration = Math.max(card.to - card.from, 1);
      return (
        <Sequence key={card.id} from={card.from} durationInFrames={duration} name={`Texte · ${plain(card.display)}`}>
          {card.kind === 'top' ? <TopCard card={card} duration={duration} /> : <CtaCard card={card} duration={duration} />}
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
