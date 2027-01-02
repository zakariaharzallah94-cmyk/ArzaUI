import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import { Captions, RoadTo1000 } from './components/Captions';
import { Scene } from './Scene';
import { BG, BRAND_RED, CHUNKS, CUTS, KEY, PLAN_VIDEO, PRESSES, SENTENCES, VIDEO_DURATION, lerp, unwarp } from './timeline';

/*
 * « Ton cerveau te ment » — court-métrage 3D, 25 s.
 * Une <Sequence> par plan du brief (intro, plans 1 à 4), chacune avec ses effets sonores ;
 * la scène 3D (un seul canvas, caméra par plan) et les sous-titres mot par mot sont globaux.
 * REMOTION_LAYER permet le rendu en deux couches sur une machine sans GPU
 * (3d : la scène ; overlay : textes, jauge et audio sur fond transparent).
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';
const { fontFamily } = loadFont('normal', { weights: ['900'], subsets: ['latin', 'latin-ext'] });

export type FilmProps = { subscribers: number };

const sfx = (name: string) => staticFile(`sfx/${name}.wav`);
const S = SENTENCES;
/** Silence total (0,5 s) juste avant la révélation. */
const SILENCE = { from: S.c6.to, to: S.c7.from };
const ducked = (absFrame: number) => (absFrame >= SILENCE.from - 2 && absFrame < SILENCE.to ? 0 : 1);

/* -------------------------------------------------------------------------- */
/*  Intro : flash (1 frame), puis punch-in sur écran noir                        */
/* -------------------------------------------------------------------------- */

const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = CHUNKS.find((c) => c.kind === 'title');
  const punch = spring({ frame: frame - 1, fps, config: { damping: 200 }, durationInFrames: 6 });
  const push = 1 + 0.04 * (frame / 45);
  const parts = (title?.text ?? 'TON CERVEAU TE *MENT.*').split('*');
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
      {frame >= 1 ? (
        <div
          style={{
            fontFamily,
            fontWeight: 900,
            fontSize: 132,
            lineHeight: 1.02,
            letterSpacing: -2,
            color: '#fff',
            textAlign: 'center',
            padding: '0 60px',
            transform: `scale(${(2.6 - 1.6 * punch) * push})`,
            opacity: Math.min(punch * 3, 1),
            textShadow: '0 0 40px rgba(255,255,255,0.15)',
          }}
        >
          {parts.map((p, i) => (
            <span key={i} style={{ color: i % 2 ? BRAND_RED : '#fff', textShadow: i % 2 ? `0 0 30px ${BRAND_RED}99` : undefined }}>
              {p}
            </span>
          ))}
        </div>
      ) : null}
      {/* Flash blanc d'une seule image */}
      <AbsoluteFill style={{ backgroundColor: '#fff', opacity: frame === 0 ? 0.92 : 0 }} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  La composition                                                              */
/* -------------------------------------------------------------------------- */

export const Composition: React.FC<FilmProps> = ({ subscribers }) => {
  const frame = useCurrentFrame();
  const p1 = PLAN_VIDEO.p1;
  const p2 = PLAN_VIDEO.p2;
  const p3 = PLAN_VIDEO.p3;
  const p4 = PLAN_VIDEO.p4;
  const gaugeFrom = S.c10.from; // après la chute du bouton (sinon la jauge la cache)
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : BG }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          {/* INTRO — LE FLASH : obturateur + basse sourde */}
          <Sequence from={0} durationInFrames={p1} name="Intro · le flash">
            <Intro />
            <Audio src={sfx('shutter')} volume={0.9} />
            <Audio src={sfx('subdrop')} volume={1} />
          </Sequence>

          {/* PLAN 1 — L'ILLUSION : pluie légère + ambiance de la pièce */}
          <Sequence from={p1} durationInFrames={p2 - p1} name="Plan 1 · l'illusion">
            <Audio src={sfx('rain')} volume={(f) => 0.5 * lerp(f, [0, 10], [0, 1])} />
            <Audio src={sfx('room')} volume={0.5} />
          </Sequence>

          {/* PLAN 2 — LA PANIQUE : cœur qui s'accélère, clic métallique à chaque pression */}
          <Sequence from={p2} durationInFrames={p3 - p2} name="Plan 2 · la panique">
            <Audio src={sfx('rain')} trimBefore={p2 - p1} volume={0.5} />
            <Audio src={sfx('room')} trimBefore={p2 - p1} volume={0.5} />
            <Audio src={sfx('heartbeat')} volume={0.95} />
            <Sequence from={unwarp(KEY.ui) - p2} name="Interface rouge">
              <Audio src={sfx('ui')} volume={0.35} />
            </Sequence>
          </Sequence>
          {PRESSES.map((pf) => (
            <Sequence key={pf} from={unwarp(pf) - 1} durationInFrames={12} name="Clic">
              <Audio src={sfx('click')} volume={0.85} />
            </Sequence>
          ))}

          {/* PLAN 3 — LA RÉVÉLATION : macro, silence total 0,5 s, whoosh du dézoom */}
          <Sequence from={p3} durationInFrames={p4 - p3} name="Plan 3 · la révélation">
            <Audio src={sfx('rain')} trimBefore={p3 - p1} volume={(f) => 0.35 * ducked(f + p3) * lerp(f + p3, [SILENCE.to, SILENCE.to + 12], [0.4, 1])} />
            <Audio src={sfx('room')} trimBefore={p3 - p1} volume={(f) => 0.5 * ducked(f + p3)} />
            <Sequence from={SILENCE.to - p3 - 3} name="Whoosh · dézoom">
              <Audio src={sfx('whoosh')} volume={1} />
            </Sequence>
          </Sequence>

          {/* PLAN 4 — L'ACCEPTATION : souffle relâché, le bouton tombe, nappe qui monte */}
          <Sequence from={p4} name="Plan 4 · l'acceptation">
            <Audio src={sfx('morning')} volume={0.5} />
            <Audio src={sfx('pad')} volume={0.8} />
            <Sequence from={unwarp(KEY.sigh) - p4} name="Soupir">
              <Audio src={sfx('breath')} volume={0.9} />
            </Sequence>
            <Sequence from={unwarp(KEY.drop) - p4 + 9} name="Le bouton tombe">
              <Audio src={sfx('drop')} volume={0.9} />
            </Sequence>
          </Sequence>

          {/* Sous-titres mot par mot, voix, souffle léger sur chaque coupe (sauf pendant le silence) */}
          <Captions />
          <Audio src={staticFile('voice.wav')} volume={1} />
          {CUTS.slice(1)
            .filter((c) => c !== p1 && (c < SILENCE.from - 4 || c > SILENCE.to + 4))
            .map((c) => (
              <Sequence key={c} from={c - 2} durationInFrames={30} name="Son · coupe">
                <Audio src="https://remotion.media/whoosh.wav" volume={0.06} />
              </Sequence>
            ))}
          <Sequence from={gaugeFrom} name="Jauge ROAD TO 1000">
            <RoadTo1000 subscribers={subscribers} pressAt={VIDEO_DURATION - 40 - gaugeFrom} />
          </Sequence>
        </>
      ) : (
        // Couche 3D seule : l'intro reste noire.
        <AbsoluteFill style={{ backgroundColor: '#000', opacity: frame < p1 ? 1 : 0 }} />
      )}
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: lerp(frame, [VIDEO_DURATION - 5, VIDEO_DURATION - 1], [0, 1]) }} />
    </AbsoluteFill>
  );
};
