import React from 'react';
import {
  AbsoluteFill,
  Html5Audio,
  Sequence,
  interpolate,
  interpolateColors,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/Anton';

/* -------------------------------------------------------------------------- */
/*  Format : TikTok vertical, 1080x1920, 30 fps, 15 s                          */
/* -------------------------------------------------------------------------- */

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 15 * FPS; // 450 frames

const { fontFamily } = loadFont();

const BLACK = '#0A0A0A';
const WHITE = '#FFFFFF';
const RED = '#FF0000';
const YELLOW = '#FFE600';

/** Toutes les interpolations sont bornées des deux côtés. */
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Bibliothèque de sons libres de Remotion. Remplace par staticFile('...') pour tes propres sons. */
const SFX = {
  boom: 'https://remotion.media/vine-boom.wav',
  whoosh: 'https://remotion.media/whoosh.wav',
  whip: 'https://remotion.media/whip.wav',
  pop: 'https://remotion.media/switch.wav',
  error: 'https://remotion.media/windows-xp-error.wav',
};

/** Timeline en frames (30 fps). */
const T = {
  hook: { from: 0, duration: 60 }, // 0:00 → 0:02
  list: { from: 60, duration: 90 }, // 0:02 → 0:05
  trap: { from: 150, duration: 90 }, // 0:05 → 0:08
  reveal: { from: 240, duration: 90 }, // 0:08 → 0:11
  explain: { from: 330, duration: 90 }, // 0:11 → 0:14
  cta: { from: 420, duration: 30 }, // 0:14 → 0:15
};

/** Zone sûre TikTok : on évite le haut, les boutons à droite et la légende en bas. */
const SAFE: React.CSSProperties = {
  paddingTop: 200,
  paddingBottom: 340,
  paddingLeft: 60,
  paddingRight: 140,
};

/** Spring « fluide » imposé par le brief : damping 200, aucun rebond. */
const useSmooth = (delay = 0): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 200 } });
};

/** Pop kinétique : scale 0.8 → 1.0 en 0,2 s (6 frames). */
const usePop = (delay = 0, from = 0.8): { scale: number; opacity: number } => {
  const frame = useCurrentFrame();
  return {
    scale: interpolate(frame - delay, [0, 6], [from, 1], CLAMP),
    opacity: interpolate(frame - delay, [0, 2], [0, 1], CLAMP),
  };
};

/* -------------------------------------------------------------------------- */
/*  Le petit bonhomme (line-art)                                               */
/* -------------------------------------------------------------------------- */

type Expression = 'neutral' | 'confused' | 'shock' | 'happy';

type BonhommeProps = {
  size?: number;
  color?: string;
  /** Inclinaison de la tête en degrés (hochement). */
  nod?: number;
  /** Angle des bras à l'épaule : 0 = le long du corps, 90 = à l'horizontale, 180 = en l'air. */
  armL?: number;
  armR?: number;
  /** Pliure du coude en degrés. */
  bendL?: number;
  bendR?: number;
  expression?: Expression;
};

const Arm: React.FC<{ side: 'left' | 'right'; angle: number; bend: number }> = ({
  side,
  angle,
  bend,
}) => {
  const s = side === 'left' ? 1 : -1;
  return (
    <g transform={`rotate(${s * angle} 200 230)`}>
      <line x1={200} y1={230} x2={200} y2={305} />
      <g transform={`rotate(${s * bend} 200 305)`}>
        <line x1={200} y1={305} x2={200} y2={380} />
      </g>
    </g>
  );
};

const Bonhomme: React.FC<BonhommeProps> = ({
  size = 500,
  color = WHITE,
  nod = 0,
  armL = 18,
  armR = 18,
  bendL = 0,
  bendR = 0,
  expression = 'neutral',
}) => (
  <svg
    width={size}
    height={size * 1.5}
    viewBox="0 0 400 600"
    fill="none"
    stroke={color}
    strokeWidth={14}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ overflow: 'visible' }}
  >
    {/* Jambes + tronc */}
    <line x1={200} y1={380} x2={145} y2={560} />
    <line x1={200} y1={380} x2={255} y2={560} />
    <line x1={200} y1={190} x2={200} y2={380} />
    <Arm side="left" angle={armL} bend={bendL} />
    <Arm side="right" angle={armR} bend={bendR} />

    {/* Tête */}
    <g transform={`rotate(${nod} 200 190)`}>
      <circle cx={200} cy={120} r={70} />
      {expression === 'shock' ? (
        <>
          <path d="M163 96 L187 120 M187 96 L163 120" strokeWidth={10} />
          <path d="M213 96 L237 120 M237 96 L213 120" strokeWidth={10} />
          <circle cx={200} cy={156} r={12} strokeWidth={10} />
        </>
      ) : (
        <>
          <circle cx={175} cy={108} r={9} fill={color} stroke="none" />
          <circle cx={225} cy={108} r={9} fill={color} stroke="none" />
          {expression === 'neutral' ? <path d="M180 152 L220 152" strokeWidth={10} /> : null}
          {expression === 'happy' ? (
            <path d="M172 144 Q200 172 228 144" strokeWidth={10} />
          ) : null}
          {expression === 'confused' ? (
            <>
              <path d="M180 156 L220 146" strokeWidth={10} />
              <path d="M208 82 L242 72" strokeWidth={10} />
            </>
          ) : null}
        </>
      )}
    </g>
  </svg>
);

/* -------------------------------------------------------------------------- */
/*  Le cerveau (line-art)                                                      */
/* -------------------------------------------------------------------------- */

const Brain: React.FC<{ size?: number; color?: string; strokeWidth?: number }> = ({
  size = 600,
  color = RED,
  strokeWidth = 8,
}) => (
  <svg
    width={size}
    height={size * 0.8}
    viewBox="0 0 200 160"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ overflow: 'visible' }}
  >
    <path d="M60 130 C30 130 15 108 25 88 C8 72 18 42 42 40 C48 18 80 10 98 26 C112 8 148 12 156 36 C182 38 192 68 176 86 C188 108 170 132 144 128 C130 142 104 140 98 128 C88 140 68 140 60 130 Z" />
    <path d="M98 26 C92 50 104 72 98 128" />
    <path d="M42 40 C58 48 62 62 52 74" />
    <path d="M25 88 C44 84 58 92 62 108" />
    <path d="M156 36 C142 46 138 60 148 72" />
    <path d="M176 86 C158 84 144 92 140 108" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/*  Typo                                                                       */
/* -------------------------------------------------------------------------- */

const Title: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ children, size = 130, color = WHITE, style }) => (
  <div
    style={{
      fontFamily,
      fontSize: size,
      lineHeight: 1.02,
      color,
      textAlign: 'center',
      textTransform: 'uppercase',
      letterSpacing: 1,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Mot surligné façon bandeau. En inline-block pour ne pas mordre sur la ligne du dessus. */
const Mark: React.FC<{ children: React.ReactNode; bg: string; color: string }> = ({
  children,
  bg,
  color,
}) => (
  <span
    style={{
      display: 'inline-block',
      backgroundColor: bg,
      color,
      padding: '10px 28px 2px',
      marginTop: 16,
      lineHeight: 1.05,
    }}
  >
    {children}
  </span>
);

/* -------------------------------------------------------------------------- */
/*  SÉQUENCE 1 — Hook « Snap-Cut » : 3 micro-plans en 2 s                       */
/* -------------------------------------------------------------------------- */

/** Plan 1 (0 → 0,6 s) : flash + bonhomme perplexe + « ? » géant. */
const HookFace: React.FC = () => {
  const frame = useCurrentFrame();
  const flash = interpolate(frame, [0, 4], [1, 0], CLAMP);
  const questionScale = interpolate(frame, [0, 5], [2.4, 1], CLAMP);
  const questionRotate = interpolate(frame, [0, 5], [-25, 12], CLAMP);
  const title = usePop(1);

  return (
    <AbsoluteFill style={{ backgroundColor: BLACK }}>
      <Html5Audio src={SFX.boom} volume={0.9} />
      <AbsoluteFill style={{ ...SAFE, alignItems: 'center' }}>
        <Title
          size={170}
          style={{ transform: `scale(${title.scale})`, opacity: title.opacity }}
        >
          Test de
          <br />
          <Mark bg={YELLOW} color={BLACK}>
            mémoire.
          </Mark>
        </Title>
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 150, top: 760 }}>
        <Bonhomme size={560} expression="confused" armL={18} armR={150} bendR={-100} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 590,
          top: 560,
          fontFamily,
          fontSize: 620,
          lineHeight: 1,
          color: YELLOW,
          transform: `scale(${questionScale}) rotate(${questionRotate}deg)`,
        }}
      >
        ?
      </div>
      <AbsoluteFill style={{ backgroundColor: WHITE, opacity: flash }} />
    </AbsoluteFill>
  );
};

/** Plan 2 (0,6 → 1,2 s) : zoom punch sur un cerveau qui clignote en rouge. */
const HookBrain: React.FC = () => {
  const frame = useCurrentFrame();
  const punch = interpolate(frame, [0, 5, 18], [0.3, 1.12, 1.26], CLAMP);
  const blinkOn = Math.floor(frame / 3) % 2 === 0;
  const title = usePop(2);

  return (
    <AbsoluteFill style={{ backgroundColor: blinkOn ? WHITE : '#FFD6D6' }}>
      <Html5Audio src={SFX.boom} volume={0.9} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ transform: `translateY(-140px) scale(${punch})` }}>
          <Brain size={780} color={blinkOn ? RED : BLACK} strokeWidth={9} />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ ...SAFE, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Title
          size={150}
          color={BLACK}
          style={{ transform: `scale(${title.scale})`, opacity: title.opacity }}
        >
          Retiens ces
          <br />
          <Mark bg={RED} color={WHITE}>
            5 mots.
          </Mark>
        </Title>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Plan 3 (1,2 → 2 s) : retour sur le bonhomme, il hoche la tête. */
const HookNod: React.FC = () => {
  const frame = useCurrentFrame();
  const nod = interpolate(frame, [0, 5, 10, 15, 20, 24], [0, 20, 0, 20, 0, 0], CLAMP);
  const bob = interpolate(frame, [0, 5, 10, 15, 20, 24], [0, 14, 0, 14, 0, 0], CLAMP);
  const zoom = interpolate(frame, [0, 4], [1.25, 1], CLAMP);

  return (
    <AbsoluteFill style={{ backgroundColor: YELLOW }}>
      <Html5Audio src={SFX.boom} volume={0.9} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ transform: `translateY(${bob - 60}px) scale(${zoom})` }}>
          <Bonhomme size={760} color={BLACK} expression="happy" nod={nod} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Hook: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={18} name="Plan 1 · Visage + ?">
      <HookFace />
    </Sequence>
    <Sequence from={18} durationInFrames={18} name="Plan 2 · Cerveau">
      <HookBrain />
    </Sequence>
    <Sequence from={36} durationInFrames={24} name="Plan 3 · Hochement">
      <HookNod />
    </Sequence>
  </AbsoluteFill>
);

/* -------------------------------------------------------------------------- */
/*  SÉQUENCE 2 — La liste kinétique : 1 mot toutes les 0,5 s                    */
/* -------------------------------------------------------------------------- */

const WORDS = ['LIT', 'RÊVE', 'OREILLER', 'NUIT', 'SILENCE'];
const WORD_FRAMES = 15;

const Word: React.FC<{ word: string; index: number }> = ({ word, index }) => {
  const { scale, opacity } = usePop(0);
  // Taille ajustée à la longueur du mot pour remplir la largeur sans déborder.
  const fontSize = Math.min(420, 1750 / word.length);

  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      {/* Le fichier commence par ~0,1 s de silence : on le rogne pour que le clic tombe pile sur le mot. */}
      <Html5Audio src={SFX.pop} trimBefore={3} volume={2.5} />
      <div
        style={{
          fontFamily,
          fontSize,
          lineHeight: 1,
          color: index % 2 === 0 ? WHITE : YELLOW,
          transform: `scale(${scale})`,
          opacity,
        }}
      >
        {word}
      </div>
    </AbsoluteFill>
  );
};

const WordList: React.FC = () => {
  const frame = useCurrentFrame();
  const current = Math.min(WORDS.length - 1, Math.floor(frame / WORD_FRAMES));

  return (
    <AbsoluteFill style={{ backgroundColor: BLACK }}>
      {WORDS.map((word, i) => (
        <Sequence
          key={word}
          from={i * WORD_FRAMES}
          // Le dernier mot reste à l'écran jusqu'à la coupe au noir.
          durationInFrames={i === WORDS.length - 1 ? WORD_FRAMES * 2 : WORD_FRAMES}
          name={`Mot · ${word}`}
        >
          <Word word={word} index={i} />
        </Sequence>
      ))}

      {/* Compteur 1/5 → 5/5 */}
      <AbsoluteFill style={{ ...SAFE, alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 18 }}>
          {WORDS.map((word, i) => (
            <div
              key={word}
              style={{
                width: 110,
                height: 16,
                backgroundColor: i <= current ? WHITE : '#333333',
              }}
            />
          ))}
        </div>
        <div style={{ fontFamily, fontSize: 70, color: '#8A8A8A', marginTop: 24 }}>
          {current + 1}/{WORDS.length}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  SÉQUENCE 3 — Le piège : noir (0,3 s) → flash rouge (0,2 s) → question glitch */
/* -------------------------------------------------------------------------- */

const TRAP_BLACK = 9; // 0,3 s de noir, silence total
const TRAP_FLASH = 6; // 0,2 s de rouge

const TrapQuestion: React.FC<{ color?: string }> = ({ color }) => (
  <Title size={118} color={color ?? WHITE}>
    Est-ce que le mot
    <div style={{ fontSize: 196, color: color ?? YELLOW, margin: '26px 0' }}>
      ‘Sommeil’
    </div>
    était dans
    <br />
    la liste ?
  </Title>
);

const GlitchQuestion: React.FC = () => {
  const frame = useCurrentFrame();

  // Rafale de glitch à l'apparition, puis une réplique plus courte.
  const intro = interpolate(frame, [0, 14], [1, 0], CLAMP);
  const aftershock = interpolate(frame, [38, 40, 45], [0, 0.55, 0], CLAMP);
  const intensity = Math.max(intro, aftershock);

  const dx = (random(`glitch-x-${frame}`) - 0.5) * 2 * 46 * intensity;
  const dy = (random(`glitch-y-${frame}`) - 0.5) * 2 * 14 * intensity;
  const skew = (random(`glitch-skew-${frame}`) - 0.5) * 2 * 10 * intensity;
  const sliceTop = random(`glitch-slice-${frame}`) * 75;
  const sliceHeight = 8 + random(`glitch-height-${frame}`) * 16;
  // Scintillement sur les toutes premières frames.
  const flicker = frame < 6 && random(`glitch-flicker-${frame}`) < 0.3 ? 0 : 1;
  const ghost = interpolate(intensity, [0, 0.05], [0, 0.9], CLAMP);

  const layer: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <AbsoluteFill style={{ ...SAFE, opacity: flicker }}>
      <div style={{ position: 'relative', flex: 1, transform: `skewX(${skew}deg)` }}>
        <div
          style={{
            ...layer,
            transform: `translate(${-dx}px, ${dy}px)`,
            opacity: ghost,
            mixBlendMode: 'screen',
          }}
        >
          <TrapQuestion color="#00FFFF" />
        </div>
        <div
          style={{
            ...layer,
            transform: `translate(${dx}px, ${-dy}px)`,
            opacity: ghost,
            mixBlendMode: 'screen',
          }}
        >
          <TrapQuestion color={RED} />
        </div>
        <div style={layer}>
          <TrapQuestion />
        </div>
        {/* Une tranche horizontale décalée, typique d'un glitch vidéo */}
        <div
          style={{
            ...layer,
            backgroundColor: BLACK,
            clipPath: `inset(${sliceTop}% 0 ${100 - sliceTop - sliceHeight}% 0)`,
            transform: `translateX(${dx * 3}px)`,
            opacity: ghost,
          }}
        >
          <TrapQuestion />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Trap: React.FC = () => {
  const frame = useCurrentFrame();
  const redOpacity = interpolate(
    frame,
    [TRAP_BLACK, TRAP_BLACK + TRAP_FLASH - 1, TRAP_BLACK + TRAP_FLASH],
    [1, 1, 0],
    CLAMP,
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <Sequence from={TRAP_BLACK + TRAP_FLASH} name="Question (glitch)">
        <Html5Audio src={SFX.whip} volume={0.8} />
        <GlitchQuestion />
      </Sequence>
      {frame >= TRAP_BLACK ? (
        <AbsoluteFill style={{ backgroundColor: RED, opacity: redOpacity }} />
      ) : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  SÉQUENCE 4 — Le reveal : « SOMMEIL » barré d'un coup sec, le bonhomme tombe  */
/* -------------------------------------------------------------------------- */

const STRIKE_AT = 18;
const STRIKE_END = 22;

const Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const word = usePop(0);
  const strike = interpolate(frame, [STRIKE_AT, STRIKE_END], [0, 100], CLAMP);
  const shake = interpolate(
    frame,
    [STRIKE_END, STRIKE_END + 2, STRIKE_END + 4, STRIKE_END + 6],
    [0, -22, 14, 0],
    CLAMP,
  );
  // Chute à la renverse : rotation autour des pieds, pilotée par un spring.
  const fall = useSmooth(STRIKE_END);
  const fallAngle = interpolate(fall, [0, 1], [0, -90], CLAMP);
  const verdict = usePop(STRIKE_END + 8, 1.7);

  return (
    <AbsoluteFill style={{ backgroundColor: BLACK }}>
      <Sequence from={STRIKE_AT} name="Son · erreur">
        <Html5Audio src={SFX.error} volume={0.9} />
      </Sequence>

      <AbsoluteFill
        style={{ ...SAFE, alignItems: 'center', transform: `translateX(${shake}px)` }}
      >
        <div
          style={{
            position: 'relative',
            marginTop: 40,
            transform: `scale(${word.scale})`,
            opacity: word.opacity,
          }}
        >
          <Title size={236}>Sommeil</Title>
          <div
            style={{
              position: 'absolute',
              left: '-5%',
              top: '46%',
              height: 34,
              width: `${strike * 1.1}%`,
              backgroundColor: RED,
              transform: 'rotate(-4deg)',
              transformOrigin: 'left center',
            }}
          />
        </div>

        <Title
          size={140}
          style={{
            marginTop: 80,
            transform: `scale(${verdict.scale})`,
            opacity: verdict.opacity,
          }}
        >
          <span style={{ color: RED }}>Non.</span>
          <br />
          Il n’y était pas.
        </Title>
      </AbsoluteFill>

      <div
        style={{
          position: 'absolute',
          left: 520,
          top: 1010,
          transform: `rotate(${fallAngle}deg)`,
          transformOrigin: '50% 93%',
        }}
      >
        <Bonhomme
          size={400}
          expression={frame >= STRIKE_AT ? 'shock' : 'neutral'}
          armL={interpolate(fall, [0, 1], [18, 130], CLAMP)}
          armR={interpolate(fall, [0, 1], [18, 130], CLAMP)}
        />
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  SÉQUENCE 5 — L'explication : il se relève, montre son cerveau, la jauge baisse */
/* -------------------------------------------------------------------------- */

const MemoryGauge: React.FC<{ percent: number }> = ({ percent }) => (
  <div style={{ width: 760 }}>
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontFamily,
        fontSize: 60,
        color: WHITE,
        marginBottom: 10,
      }}
    >
      <span>MÉMOIRE</span>
      <span>{Math.round(percent)} %</span>
    </div>
    <div style={{ height: 64, border: `8px solid ${WHITE}`, padding: 8 }}>
      <div
        style={{
          height: '100%',
          width: `${percent}%`,
          backgroundColor: interpolateColors(percent, [50, 100], [RED, '#00E676']),
        }}
      />
    </div>
  </div>
);

const Explain: React.FC = () => {
  const frame = useCurrentFrame();
  // Il se relève : on repart de la position couchée de la séquence précédente.
  const rise = useSmooth(0);
  const angle = interpolate(rise, [0, 1], [-90, 0], CLAMP);
  // Puis il montre sa tête du doigt.
  const point = useSmooth(16);
  const armR = interpolate(point, [0, 1], [18, 115], CLAMP);
  const bendR = interpolate(point, [0, 1], [0, 50], CLAMP);
  const brain = usePop(22, 0.4);
  const line1 = usePop(4);
  const gauge = interpolate(frame, [30, 60], [100, 50], CLAMP);
  const punchline = usePop(46, 1.5);

  return (
    <AbsoluteFill style={{ backgroundColor: BLACK }}>
      <Html5Audio src={SFX.whoosh} volume={0.8} />

      <AbsoluteFill style={{ ...SAFE, alignItems: 'center' }}>
        <Title
          size={96}
          style={{ transform: `scale(${line1.scale})`, opacity: line1.opacity }}
        >
          Ton cerveau a <span style={{ color: YELLOW }}>inventé</span>
          <br />
          ce souvenir.
        </Title>
      </AbsoluteFill>

      <div
        style={{
          position: 'absolute',
          left: 320,
          top: 640,
          transform: `rotate(${angle}deg)`,
          transformOrigin: '50% 93%',
        }}
      >
        <Bonhomme size={370} expression="happy" armR={armR} bendR={bendR} />
        {/* Son cerveau, mis en évidence au-dessus de la tête */}
        <div
          style={{
            position: 'absolute',
            left: 100,
            top: -150,
            transform: `scale(${brain.scale})`,
            opacity: brain.opacity,
          }}
        >
          <Brain size={170} color={YELLOW} strokeWidth={10} />
        </div>
      </div>

      <AbsoluteFill
        style={{ ...SAFE, alignItems: 'center', justifyContent: 'flex-end', gap: 44 }}
      >
        <MemoryGauge percent={gauge} />
        <Title
          size={104}
          color={BLACK}
          style={{
            backgroundColor: YELLOW,
            maxWidth: 820,
            padding: '14px 30px',
            transform: `scale(${punchline.scale}) rotate(-2deg)`,
            opacity: punchline.opacity,
          }}
        >
          C’est la fausse mémoire.
        </Title>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  SÉQUENCE 6 — CTA : il pointe vers les commentaires                          */
/* -------------------------------------------------------------------------- */

const CallToAction: React.FC = () => {
  const frame = useCurrentFrame();
  const title = usePop(0);
  // Flèche et bras qui « pompent » vers le bas, 3 fois par seconde.
  const pump = interpolate(frame % 10, [0, 5, 10], [0, 1, 0], CLAMP);

  return (
    <AbsoluteFill style={{ backgroundColor: YELLOW }}>
      <Html5Audio src={SFX.boom} volume={0.9} />
      <AbsoluteFill style={{ ...SAFE, alignItems: 'center' }}>
        <Title
          size={150}
          color={BLACK}
          style={{ transform: `scale(${title.scale})`, opacity: title.opacity }}
        >
          Tu as répondu
          <br />
          <Mark bg={BLACK} color={YELLOW}>
            oui ?
          </Mark>
        </Title>
        <Title size={92} color={BLACK} style={{ marginTop: 40, opacity: title.opacity }}>
          Avoue en commentaire 👇
        </Title>
      </AbsoluteFill>

      <div style={{ position: 'absolute', left: 230, top: 820 }}>
        <Bonhomme
          size={440}
          color={BLACK}
          expression="happy"
          armL={18}
          armR={interpolate(pump, [0, 1], [62, 44], CLAMP)}
        />
      </div>

      {/* Grosse flèche vers la zone de commentaires */}
      <svg
        width={220}
        height={300}
        viewBox="0 0 220 300"
        style={{
          position: 'absolute',
          left: 700,
          top: 1180,
          transform: `translateY(${pump * 46}px)`,
        }}
      >
        <path
          d="M110 16 L110 268 M26 184 L110 276 L194 184"
          fill="none"
          stroke={BLACK}
          strokeWidth={34}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  Composition principale                                                     */
/* -------------------------------------------------------------------------- */

export type FausseMemoireProps = {
  /**
   * Beat de fond, facultatif. Exemple : staticFile('beat.mp3').
   * Il est coupé pendant le noir du piège et après le son d'erreur,
   * puis reprend à l'explication (0:11).
   */
  musicSrc: string | null;
};

const SILENCES: Array<[number, number]> = [
  [T.trap.from, T.trap.from + TRAP_BLACK],
  [T.reveal.from + STRIKE_AT, T.explain.from],
];

export const FausseMemoire: React.FC<FausseMemoireProps> = ({ musicSrc }) => (
  <AbsoluteFill style={{ backgroundColor: BLACK }}>
    {musicSrc ? (
      <Html5Audio
        src={musicSrc}
        volume={(f) => (SILENCES.some(([start, end]) => f >= start && f < end) ? 0 : 0.35)}
      />
    ) : null}

    <Sequence from={T.hook.from} durationInFrames={T.hook.duration} name="1 · Hook Snap-Cut">
      <Hook />
    </Sequence>
    <Sequence from={T.list.from} durationInFrames={T.list.duration} name="2 · Liste kinétique">
      <WordList />
    </Sequence>
    <Sequence from={T.trap.from} durationInFrames={T.trap.duration} name="3 · Le piège">
      <Trap />
    </Sequence>
    <Sequence from={T.reveal.from} durationInFrames={T.reveal.duration} name="4 · Le reveal">
      <Reveal />
    </Sequence>
    <Sequence
      from={T.explain.from}
      durationInFrames={T.explain.duration}
      name="5 · L'explication"
    >
      <Explain />
    </Sequence>
    <Sequence from={T.cta.from} durationInFrames={T.cta.duration} name="6 · CTA">
      <CallToAction />
    </Sequence>
  </AbsoluteFill>
);
