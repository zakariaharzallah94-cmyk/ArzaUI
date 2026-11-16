import React from 'react';
import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import captions from '../captions.json';
import { TEXT_CYAN, lerp } from '../timeline';

const { fontFamily } = loadFont('normal', { weights: ['800'], subsets: ['latin', 'latin-ext'] });

/*
 * Textes à l'écran : Montserrat ExtraBold, MAJUSCULES, blanc avec les mots-clés
 * en cyan, contour noir. Apparition : fondu + léger slide-up de 0,2 s (6 frames).
 * Les instants viennent de src/captions.json (calés sur la voix par align-voix.py).
 */

type Card = { id: string; kind: string; after?: string | null; from: number; to: number; display: string };
const CARDS = captions.cards as Card[];

/** « TEXTE *MOT-CLÉ* TEXTE » -> morceaux blancs et cyan. */
const Rich: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split('*').map((part, i) => (
      <span key={i} style={{ color: i % 2 ? TEXT_CYAN : '#FFFFFF' }}>
        {part}
      </span>
    ))}
  </>
);

const base = (size: number): React.CSSProperties => ({
  fontFamily,
  fontWeight: 800,
  fontSize: size,
  color: '#FFFFFF',
  lineHeight: 1.12,
  letterSpacing: -0.5,
  textAlign: 'center',
  textTransform: 'uppercase',
  textWrap: 'balance',
  WebkitTextStroke: `${Math.max(Math.round(size / 9), 6)}px #000`,
  paintOrder: 'stroke fill',
  textShadow: '0 6px 26px rgba(0,0,0,0.9)',
});

/** Fondu + slide-up de 0,2 s. */
const useAppear = (duration: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 6 });
  const exit = lerp(frame, [duration - 5, duration], [1, 0], null);
  return { opacity: Math.min(enter, exit), transform: `translateY(${(1 - enter) * 26}px)` };
};

const sizeFor = (chars: number) => (chars <= 22 ? 92 : chars <= 46 ? 76 : chars <= 75 ? 64 : 56);
const plain = (t: string) => t.replace(/\*/g, '');

/* Texte du haut (~y 300). « after » : la phrase précédente reste affichée au-dessus. */
const TopCard: React.FC<{ card: Card; duration: number }> = ({ card, duration }) => {
  const style = useAppear(duration);
  const before = card.after ? CARDS.find((c) => c.id === card.after) : undefined;
  const size = sizeFor(plain(card.display).length + (before ? plain(before.display).length : 0));
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 230, paddingLeft: 56, paddingRight: 56 }}>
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

/* Les deux choix du CTA : gros, centrés. */
const ChoiceCard: React.FC<{ card: Card; duration: number; top: number }> = ({ card, duration, top }) => {
  const style = useAppear(duration);
  const [head, tail] = card.display.split('→').map((t) => t.trim());
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: top, paddingLeft: 50, paddingRight: 50 }}>
      <div style={{ ...style, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={base(118)}>
          <Rich text={head} />
        </div>
        <div style={{ ...base(60), marginTop: 2 }}>
          <span style={{ color: TEXT_CYAN }}>→ </span>
          {tail}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* L'annonce du bas. */
const BottomCard: React.FC<{ card: Card; duration: number }> = ({ card, duration }) => {
  const style = useAppear(duration);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 330, paddingLeft: 70, paddingRight: 70 }}>
      <div style={{ ...base(58), ...style }}>
        <Rich text={card.display} />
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
          {card.kind === 'top' ? <TopCard card={card} duration={duration} /> : null}
          {card.kind === 'choice1' ? <ChoiceCard card={card} duration={duration} top={190} /> : null}
          {card.kind === 'choice2' ? <ChoiceCard card={card} duration={duration} top={430} /> : null}
          {card.kind === 'bottom' ? <BottomCard card={card} duration={duration} /> : null}
        </Sequence>
      );
    })}
  </>
);
