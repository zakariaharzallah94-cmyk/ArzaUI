import React from 'react';
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Captions, RoadTo1000 } from './components/Captions';
import { Scene } from './Scene';
import { BG, DURATION, KEY, heroSpot, lerp, window01 } from './timeline';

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
  const frame = useCurrentFrame();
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
          <Sequence from={KEY.gauge} name="Jauge ROAD TO 1000">
            <RoadTo1000 subscribers={subscribers} pressAt={44} />
          </Sequence>
          <Html5Audio src={staticFile('voice.wav')} volume={1} />
          <Html5Audio src={staticFile('sfx.wav')} volume={0.85} />
        </>
      ) : null}
      {/* Fondu au noir des 6 dernières images */}
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: lerp(frame, [DURATION - 6, DURATION - 1], [0, 1]) }} />
    </AbsoluteFill>
  );
};
