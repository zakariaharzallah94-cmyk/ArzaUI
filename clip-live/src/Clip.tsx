import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import clip from './clip.json';

/*
 * Clip de live, style TikTok français : blancs coupés, petit zoom continu, « snap » à chaque coupe,
 * coups de zoom sur la facecam et secousses sur les temps forts, sous-titres mot à mot au milieu
 * (entre la facecam et le jeu), emojis, effets sonores (boom, pet, whoosh, pop).
 */
const { fontFamily } = loadFont('normal', { weights: ['900'], subsets: ['latin', 'latin-ext'] });
const FONT = `${fontFamily}, "Noto Color Emoji", sans-serif`;
const YELLOW = '#FFE600';
const FACE = { x: 540, y: 330 }; // centre de la facecam
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

type Cap = { from: number; to: number; text: string };
type Hit = { at: number; kind: string; sfx: string };
const CAPS = clip.captions as Cap[];
const HITS = clip.hits as Hit[];
const CUTS = clip.cuts as number[];

/** Image : zoom lent par plan, snap à chaque coupe, coups de zoom et secousses. */
const useCamera = (f: number) => {
  let start = 0;
  for (const c of CUTS) if (c <= f) start = c;
  const t = f - start;
  let scale = 1.03 + 0.0025 * t; // le plan avance doucement
  scale += 0.06 * Math.exp(-t / 3) * (start > 0 ? 1 : 0); // snap d'entrée de plan
  let dx = 0;
  let dy = 0;
  for (const h of HITS) {
    const d = f - h.at;
    if (d < 0 || d > 22) continue;
    const env = Math.min(d / 2, 1) * Math.exp(-Math.max(d - 2, 0) / 6);
    if (h.kind === 'zoom' || h.kind === 'laugh') scale += (h.kind === 'zoom' ? 0.22 : 0.14) * env;
    if (h.kind === 'shake' || h.kind === 'laugh') {
      const a = (h.kind === 'shake' ? 26 : 12) * Math.exp(-d / 6);
      dx += a * Math.sin(d * 2.7);
      dy += a * 0.7 * Math.cos(d * 3.3);
    }
  }
  return { scale, dx, dy };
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
  const pop = spring({ frame: f, fps, config: { damping: 200 }, durationInFrames: 5 });
  const out = interpolate(f, [dur - 2, dur], [1, 0], clamp);
  // Taille adaptée à la longueur : jamais coupé par le bord.
  const len = text.replace(/\*/g, '').length;
  const size = Math.min(120, Math.floor(1180 / Math.max(len, 1)));
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-start', paddingTop: 700, paddingLeft: 40, paddingRight: 40 }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: size,
          lineHeight: 1.02,
          whiteSpace: 'nowrap',
          letterSpacing: -1,
          textAlign: 'center',
          textTransform: 'uppercase',
          color: '#fff',
          WebkitTextStroke: '16px #000',
          paintOrder: 'stroke fill',
          textShadow: '0 8px 0 #000, 0 10px 30px rgba(0,0,0,0.6)',
          transform: `scale(${1.35 - 0.35 * pop}) rotate(${(1 - pop) * -4}deg)`,
          opacity: Math.min(pop * 2, 1) * out,
        }}
      >
        <Rich text={text} />
      </div>
    </AbsoluteFill>
  );
};

/** Titre accrocheur (2,5 premières secondes). */
const Title: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 200 }, durationInFrames: 6 });
  const out = interpolate(f, [68, 76], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 70 }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 60,
          color: '#000',
          background: '#fff',
          padding: '14px 30px',
          borderRadius: 18,
          boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
          transform: `scale(${0.6 + 0.4 * s}) rotate(${-2 + 2 * s}deg)`,
          opacity: s * out,
          textAlign: 'center',
        }}
      >
        UN JEU OÙ IL FAUT <span style={{ color: '#E0001B' }}>PÉTER</span> 💀
      </div>
    </AbsoluteFill>
  );
};

/** Gros emoji qui surgit à côté de la facecam sur les temps forts. */
const Sticker: React.FC<{ emoji: string; side: number }> = ({ emoji, side }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12, stiffness: 180 }, durationInFrames: 10 });
  const out = interpolate(f, [22, 28], [1, 0], clamp);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: side > 0 ? 830 : 790, top: side > 0 ? 250 : 420, fontSize: 170, fontFamily: FONT, transform: `scale(${s}) rotate(${side * (12 - 12 * s)}deg)`, opacity: out }}>{emoji}</div>
    </AbsoluteFill>
  );
};

export const Clip: React.FC = () => {
  const f = useCurrentFrame();
  const { scale, dx, dy } = useCamera(f);
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${scale})`, transformOrigin: `${FACE.x}px ${FACE.y}px` }}>
        <OffthreadVideo src={staticFile('cut.mp4')} />
      </AbsoluteFill>
      <Sequence durationInFrames={78} name="Titre">
        <Title />
      </Sequence>
      {CAPS.map((c) => (
        <Sequence key={c.from} from={c.from} durationInFrames={Math.max(c.to - c.from, 6)} name={c.text}>
          <Caption text={c.text} dur={Math.max(c.to - c.from, 6)} />
          <Audio src={staticFile('sfx/pop.wav')} volume={0.18} />
        </Sequence>
      ))}
      {HITS.map((h, i) => (
        <Sequence key={h.at} from={h.at - 1} name={`Temps fort ${h.sfx}`}>
          <Audio src={staticFile(`sfx/${h.sfx}.wav`)} volume={h.sfx === 'fart' ? 0.7 : 0.55} />
          {h.kind !== 'laugh' ? <Sticker emoji={['💨', '😭', '💀', '😭', '💀'][i] ?? '😭'} side={i % 2 ? -1 : 1} /> : null}
        </Sequence>
      ))}
      {CUTS.map((c) => (
        <Sequence key={c} from={c - 3} durationInFrames={15} name="Whoosh">
          <Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
