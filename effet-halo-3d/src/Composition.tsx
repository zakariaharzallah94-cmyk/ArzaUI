import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { Scene } from './Scene';
import { CUTS, KEY, P, SENTENCES, VIDEO_DURATION, lerp, unwarp } from './timeline';

/*
 * « L'effet de halo » — style « studio premium ».
 * Une <Sequence> par temps fort, chacune avec son effet sonore ; musique douce sous la voix (baissée quand il parle).
 * REMOTION_LAYER : rendu en deux couches sur une machine sans GPU (3d : la scène ; overlay : motion design 2D + audio).
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';

export type FilmProps = { subscribers: number };

const sfx = (name: string) => staticFile(`sfx/${name}.wav`);
const S = SENTENCES;
const speaking = (vf: number) => Object.values(S).some((s) => vf >= s.from - 3 && vf <= s.to + 3);

const At: React.FC<{ at: number; name: string; vol?: number; len?: number }> = ({ at, name, vol = 0.6, len = 60 }) => (
  <Sequence from={Math.max(at, 0)} durationInFrames={len} name={name}>
    <Audio src={sfx(name)} volume={vol} />
  </Sequence>
);

export const Composition: React.FC<FilmProps> = ({ subscribers }) => {
  const frame = useCurrentFrame();
  const press = VIDEO_DURATION - 40;
  const cta = S.c7.from;
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : P.bg }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          <Overlay subscribers={subscribers} />

          {/* Musique douce : baissée sous la voix, fondu de fin */}
          <Audio src={sfx('music')} volume={(f) => (speaking(f) ? 0.3 : 0.55) * lerp(f, [0, 6, VIDEO_DURATION - 20, VIDEO_DURATION - 2], [0, 1, 1, 0])} />
          <Audio src={staticFile('voice.wav')} volume={1} />

          {/* 1. Le hook : la carte « intelligent », la bulle vide */}
          <At at={unwarp(KEY.card1)} name="pop" vol={0.55} />
          <At at={unwarp(KEY.dots)} name="blip" vol={0.5} />
          {/* 2. Le sourire, l'auréole */}
          <At at={unwarp(KEY.smile + 2)} name="sparkle" vol={0.5} />
          <At at={unwarp(KEY.halo + 6)} name="shimmer" vol={0.7} />
          {/* 3. Les cartes, tout devient doré */}
          <At at={unwarp(KEY.card2)} name="pop" vol={0.5} />
          <At at={unwarp(KEY.card3)} name="pop" vol={0.5} />
          <At at={unwarp(KEY.gold) - 2} name="shimmer" vol={0.75} />
          {/* 4. Même réponse : coche dorée pour A, doute pour B */}
          <At at={unwarp(KEY.answerA)} name="blip" vol={0.5} />
          <At at={unwarp(KEY.checkA)} name="ding" vol={0.55} />
          <At at={unwarp(KEY.bPop)} name="pop" vol={0.5} />
          <At at={unwarp(KEY.answerB)} name="blip" vol={0.45} />
          <At at={unwarp(KEY.doubt)} name="uhoh" vol={0.6} />
          {/* 5. L'or déteint sur lui */}
          <At at={unwarp(KEY.aura)} name="shimmer" vol={0.45} />
          {/* 6. L'auréole s'envole ; même réponse, même note */}
          <At at={unwarp(KEY.lift)} name="lift" vol={0.6} />
          <At at={unwarp(KEY.equal)} name="blip" vol={0.45} />
          <At at={unwarp(KEY.equal) + 4} name="blip" vol={0.45} />
          {/* 7. Fin : boutons, abonnement */}
          <At at={cta + 16} name="pop" vol={0.45} />
          <At at={cta + 22} name="pop" vol={0.45} />
          <At at={press} name="click" vol={0.7} />
          <At at={press + 3} name="success" vol={0.6} />

          {/* Souffle très léger sur chaque coupe */}
          {CUTS.slice(1).map((c) => (
            <Sequence key={c} from={c - 3} durationInFrames={28} name="Son · coupe">
              <Audio src={sfx('whoosh')} volume={0.07} />
            </Sequence>
          ))}
        </>
      ) : null}
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: lerp(frame, [VIDEO_DURATION - 5, VIDEO_DURATION - 1], [0, 1]) }} />
    </AbsoluteFill>
  );
};
