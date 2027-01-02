import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import { Captions, RoadTo1000 } from './components/Captions';
import { Scene } from './Scene';
import { BG, BRAND_RED, CHUNKS, CUTS, KEY, PLAN_VIDEO, SENTENCES, VIDEO_DURATION, lerp, runPhase, running, unwarp, warp } from './timeline';

/*
 * « Coûts irrécupérables » — court-métrage 3D, 25 s.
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
/** Silence total (~0,5 s) entre « …la perte. » et le « ding ». */
const SILENCE = { from: S.c6.to, to: unwarp(KEY.ding) - 1 };
const ducked = (absFrame: number) => (absFrame >= SILENCE.from - 2 && absFrame < SILENCE.to ? 0 : 1);

/** Pas sur les marches : une frappe à chaque demi-foulée (frames vidéo), tant qu'il court. */
const STEPS: number[] = (() => {
  const out: number[] = [];
  let last = Math.floor(runPhase(warp(PLAN_VIDEO.p1)) / Math.PI);
  for (let vf = PLAN_VIDEO.p1; vf < SILENCE.from; vf++) {
    const k = Math.floor(runPhase(warp(vf)) / Math.PI);
    if (k !== last && running(warp(vf)) > 0.5) out.push(vf);
    last = k;
  }
  return out;
})();

/* -------------------------------------------------------------------------- */
/*  Intro : flash (1 frame), puis punch-in sur écran noir                        */
/* -------------------------------------------------------------------------- */

const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = CHUNKS.find((c) => c.kind === 'title');
  const punch = spring({ frame: frame - 1, fps, config: { damping: 200 }, durationInFrames: 6 });
  const push = 1 + 0.04 * (frame / 45);
  const parts = (title?.text ?? "ARRÊTE DE T'*ENTÊTER.*").split('*');
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
      {frame >= 1 ? (
        <div
          style={{
            fontFamily,
            fontWeight: 900,
            fontSize: 128,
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
      <AbsoluteFill style={{ backgroundColor: '#fff', opacity: lerp(frame, [0, 3], [0.6, 0]) }} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  La composition                                                              */
/* -------------------------------------------------------------------------- */

export const Composition: React.FC<FilmProps> = ({ subscribers }) => {
  const frame = useCurrentFrame();
  const { p1, p2, p3, p4 } = PLAN_VIDEO;
  const ding = unwarp(KEY.ding) - 1;
  const gaugeFrom = S.c9.from + 30; // ~1 s après le début de l'appel à l'action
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

          {/* Ambiance de tout le film (sauf la fin) : vent dans le parc, moteur de l'escalator — coupés pendant le silence */}
          <Sequence from={p1} durationInFrames={p4 + 40 - p1} name="Ambiance · parc et escalator">
            <Audio src={sfx('wind')} volume={(f) => 0.45 * ducked(f + p1) * lerp(f, [0, 10], [0, 1])} />
            <Audio src={sfx('hum')} volume={(f) => 0.55 * ducked(f + p1) * lerp(f + p1, [p4, p4 + 40], [1, 0.3])} />
          </Sequence>

          {/* PLANS 1-2 — IL S'ACHARNE : pas sur le métal à chaque foulée */}
          {STEPS.map((sf) => (
            <Sequence key={sf} from={sf} durationInFrames={10} name="Pas">
              <Audio src={sfx('step')} volume={sf < p2 ? 0.35 : 0.5} />
            </Sequence>
          ))}

          {/* PLAN 2 — LA PANIQUE : cœur qui s'accélère */}
          <Sequence from={p2} durationInFrames={SILENCE.from - p2} name="Plan 2 · la panique">
            <Audio src={sfx('heartbeat')} volume={(f) => 0.95 * lerp(f, [0, 20], [0.4, 1])} />
          </Sequence>

          {/* PLAN 3 — SILENCE, PUIS « DING » : la sortie s'allume, juste à côté */}
          <Sequence from={p3} durationInFrames={p4 - p3} name="Plan 3 · la sortie">
            <Sequence from={ding - p3} name="Ding">
              <Audio src={sfx('ding')} volume={0.8} />
            </Sequence>
            <Sequence from={ding - p3 + 2} name="Ambiance chaude">
              <Audio src={sfx('warm')} volume={0.45} />
              <Audio src={sfx('pad')} volume={0.75} />
            </Sequence>
          </Sequence>

          {/* PLAN 4 — LÂCHE PRISE : le ticket tombe, souffle relâché, il passe de l'autre côté */}
          <Sequence from={p4} name="Plan 4 · lâcher prise">
            <Sequence from={unwarp(KEY.drop) - p4} name="Le ticket tombe">
              <Audio src={sfx('paper')} volume={0.8} />
            </Sequence>
            <Sequence from={unwarp(KEY.drop) - p4 + 8} name="Soupir">
              <Audio src={sfx('breath')} volume={0.8} />
            </Sequence>
            <Sequence from={unwarp(KEY.walk) - p4} name="Pas vers la sortie">
              {[0, 9, 18, 27].map((d) => (
                <Sequence key={d} from={d} durationInFrames={10}>
                  <Audio src={sfx('step')} volume={0.25} />
                </Sequence>
              ))}
            </Sequence>
          </Sequence>

          {/* Sous-titres mot par mot, voix, souffle léger sur chaque coupe (sauf pendant le silence) */}
          <Captions />
          <Audio src={staticFile('voice.wav')} volume={1} />
          {CUTS.slice(1)
            .filter((c) => c !== p1 && (c < SILENCE.from - 4 || c > SILENCE.to + 4))
            .map((c) => (
              <Sequence key={c} from={c - 2} durationInFrames={30} name="Son · coupe">
                <Audio src={sfx('whoosh')} volume={0.05} />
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
