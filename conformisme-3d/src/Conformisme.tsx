import React from 'react';
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Buttons } from './components/Buttons';
import { Captions, RoadTo1000 } from './components/Captions';
import { Scene } from './Scene';
import { BG, CUTS, SENTENCES, VIDEO_DURATION, lerp } from './timeline';

/*
 * « Le conformisme » : scène 3D + sous-titres mot par mot + jauge + audio.
 * REMOTION_LAYER permet de rendre en deux couches sur une machine sans GPU
 * (3d : la scène ; overlay : textes, jauge et audio sur fond transparent).
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';

export type ConformismeProps = { subscribers: number };

export const Conformisme: React.FC<ConformismeProps> = ({ subscribers }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : BG }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          <Buttons />
          <Captions />
          <Sequence from={SENTENCES.c8.from + 24} name="Jauge ROAD TO 1000">
            <RoadTo1000 subscribers={subscribers} pressAt={SENTENCES.c8.to - SENTENCES.c8.from - 10} />
          </Sequence>
          <Html5Audio src={staticFile('voice.wav')} volume={1} />
          <Html5Audio src={staticFile('sfx.wav')} volume={0.85} />
          {/* Un souffle très court sur chaque coupe */}
          {CUTS.slice(1).map((c) => (
            <Sequence key={c} from={c - 2} durationInFrames={30} name="Son · coupe">
              <Html5Audio src="https://remotion.media/whoosh.wav" volume={0.09} />
            </Sequence>
          ))}
        </>
      ) : null}
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: lerp(frame, [VIDEO_DURATION - 5, VIDEO_DURATION - 1], [0, 1]) }} />
    </AbsoluteFill>
  );
};
