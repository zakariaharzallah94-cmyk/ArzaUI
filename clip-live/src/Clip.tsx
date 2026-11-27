import React from 'react';
import { AbsoluteFill, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import clip from './clip.json';

/*
 * Clip de live, style des comptes de clips français (streamers) : son d'origine seul, blancs coupés,
 * quelques zooms doux sur la facecam pendant les réactions, sous-titres sobres par petites phrases
 * au centre (entre la facecam et le jeu), un titre discret au début. Pas de bruitages ajoutés.
 */
const { fontFamily } = loadFont('normal', { weights: ['800', '900'], subsets: ['latin', 'latin-ext'] });
const FONT = `${fontFamily}, "Noto Color Emoji", sans-serif`;
const YELLOW = '#FFE14D';
const FACE = { x: 540, y: 330 }; // centre de la facecam
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = (t: number) => t * t * (3 - 2 * t);

type Cap = { from: number; to: number; text: string };
type Zoom = { from: number; to: number };
const CAPS = clip.captions as Cap[];
const ZOOMS = clip.zooms as Zoom[];

/** Zoom doux sur la facecam pendant une réaction (entrée 6 images, sortie 8 images). */
const zoomAt = (f: number) => {
  let z = 0;
  for (const { from, to } of ZOOMS) {
    const a = interpolate(f, [from, from + 6], [0, 1], clamp);
    const b = interpolate(f, [to, to + 8], [1, 0], clamp);
    z = Math.max(z, ease(Math.min(a, b)));
  }
  return 1 + 0.13 * z;
};

const Rich: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split('*').map((p, i) => (
      <span key={i} style={{ color: i % 2 ? YELLOW : '#fff' }}>
        {p}
      </span>
    ))}
  </>
);

const Caption: React.FC<{ text: string; dur: number }> = ({ text, dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: f, fps, config: { damping: 200 }, durationInFrames: 4 });
  const out = interpolate(f, [dur - 2, dur], [1, 0], clamp);
  const len = text.replace(/\*/g, '').length;
  // Courtes phrases sur une ligne ; au-delà de 14 signes, deux lignes équilibrées.
  const size = len <= 14 ? 86 : 76;
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 712, paddingLeft: 50, paddingRight: 50 }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: size,
          lineHeight: 1.05,
          textAlign: 'center',
          textTransform: 'uppercase',
          maxWidth: 820,
          textWrap: 'balance',
          color: '#fff',
          WebkitTextStroke: '10px #000',
          paintOrder: 'stroke fill',
          textShadow: '0 4px 14px rgba(0,0,0,0.55)',
          transform: `scale(${1.08 - 0.08 * pop})`,
          opacity: pop * out,
        }}
      >
        <Rich text={text} />
      </div>
    </AbsoluteFill>
  );
};

/** Titre discret, en haut, les 2,5 premières secondes. */
const Title: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 3, 66, 75], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 64 }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 52,
          color: '#fff',
          WebkitTextStroke: '8px #000',
          paintOrder: 'stroke fill',
          textShadow: '0 4px 14px rgba(0,0,0,0.6)',
          opacity: o,
          textAlign: 'center',
        }}
      >
        Un jeu où il faut péter… 😭
      </div>
    </AbsoluteFill>
  );
};

export const Clip: React.FC = () => {
  const f = useCurrentFrame();
  const scale = zoomAt(f);
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: `${FACE.x}px ${FACE.y}px` }}>
        <OffthreadVideo src={staticFile('cut.mp4')} />
      </AbsoluteFill>
      <Sequence durationInFrames={76} name="Titre">
        <Title />
      </Sequence>
      {CAPS.map((c) => (
        <Sequence key={c.from} from={c.from} durationInFrames={Math.max(c.to - c.from, 8)} name={c.text}>
          <Caption text={c.text} dur={Math.max(c.to - c.from, 8)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
