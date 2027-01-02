import React from 'react';
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Captions, RoadTo1000 } from './components/Captions';
import { Scene } from './Scene';
import { BG, CUTS, KEY, SENTENCES, VIDEO_DURATION, heroSpot, lerp, warp, window01 } from './timeline';

/*
 * « L'effet projecteur » : scène 3D + textes + jauge + audio.
 * REMOTION_LAYER permet de rendre en deux couches sur une machine sans GPU :
 *   3d      -> la scène seule ;  overlay -> textes, jauge et audio sur fond transparent.
 * Sans variable, tout est rendu d'un coup.
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';

export type EffetProjecteurProps = { subscribers: number };

/* Éblouissement doux pendant la panique : le projecteur devient aveuglant (sans flash brutal). */
const Glare: React.FC = () => {
  const frame = warp(useCurrentFrame());
  const glare = window01(frame, KEY.blinding, KEY.blinding + 45, 285, 305) * 0.32 * Math.min(heroSpot(frame), 1.5);
  return <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 30%, rgba(255,250,240,0.95), rgba(255,250,240,0) 70%)', opacity: glare, mixBlendMode: 'screen' }} />;
};

export const EffetProjecteur: React.FC<EffetProjecteurProps> = ({ subscribers }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : BG }}>
      {LAYER !== 'overlay' ? (
        <>
          <Scene />
          <Glare />
        </>
      ) : null}
      {LAYER !== '3d' ? (
        <>
          <Captions />
          <Sequence from={SENTENCES.c6.from + 20} name="Jauge ROAD TO 1000">
            <RoadTo1000 subscribers={subscribers} pressAt={SENTENCES.c6.to - SENTENCES.c6.from - 6} />
          </Sequence>
          {/* Un souffle très court sur chaque coupe : le rythme s'entend */}
          {CUTS.slice(1).map((c) => (
            <Sequence key={c} from={c - 2} durationInFrames={30} name="Son · coupe">
              <Html5Audio src="https://remotion.media/whoosh.wav" volume={0.09} />
            </Sequence>
          ))}
          <Html5Audio src={staticFile('voice.wav')} volume={1} />
          <Html5Audio src={staticFile('sfx.wav')} volume={0.85} />
        </>
      ) : null}
      {/* Fondu au noir des 6 dernières images */}
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: lerp(frame, [VIDEO_DURATION - 5, VIDEO_DURATION - 1], [0, 1]) }} />
    </AbsoluteFill>
  );
};
