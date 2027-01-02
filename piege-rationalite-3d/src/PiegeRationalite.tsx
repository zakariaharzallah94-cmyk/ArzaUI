import React from 'react';
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Captions } from './components/Captions';
import { Scene } from './Scene';
import { BG, DURATION, KEY } from './timeline';

/*
 * Assemblage : scène 3D + textes + audio.
 * REMOTION_LAYER permet de rendre en deux couches sur une machine sans GPU :
 *   3d      -> la scène seule
 *   overlay -> textes + audio sur fond transparent
 * Sans variable, tout est rendu d'un coup (cas normal).
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';

export const PiegeRationalite: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : BG }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          <Captions />
          {/* Voix off (20 s pile, calée par align-voix.py) + bande-son (make-audio.py) */}
          <Html5Audio src={staticFile('voice.wav')} volume={1} />
          <Html5Audio src={staticFile('sfx.wav')} volume={0.85} />
        </>
      ) : null}
      {/* Coupe au noir juste avant l'impact : on ne montre jamais de collision. */}
      {frame >= KEY.blackout ? (
        <Sequence from={KEY.blackout} durationInFrames={DURATION - KEY.blackout} name="Coupe au noir">
          <AbsoluteFill style={{ backgroundColor: '#000' }} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
