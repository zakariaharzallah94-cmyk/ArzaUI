import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { Scene } from './Scene';
import { CUTS, KEY, P, SENTENCES, VIDEO_DURATION, lerp, setAt, unwarp } from './timeline';

/*
 * « L'effet Zeigarnik » — style « studio premium ».
 * Une <Sequence> par temps fort, chacune avec son effet sonore ; musique douce sous la voix (baissée quand il parle,
 * plus feutrée la nuit). REMOTION_LAYER : rendu en deux couches sur une machine sans GPU (3d : la scène ;
 * overlay : motion design 2D + audio).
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
  const nightFrom = S.c4.from;
  const dawn = unwarp(KEY.release);
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : P.bg }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          <Overlay subscribers={subscribers} />

          {/* Musique douce : baissée sous la voix, feutrée la nuit (jusqu'à l'aube), fondu de fin */}
          <Audio
            src={sfx('music')}
            volume={(f) =>
              (speaking(f) ? 0.3 : 0.55) *
              (setAt(f) === 'bed' ? lerp(f, [nightFrom, nightFrom + 6, dawn, dawn + 30], [1, 0.55, 0.55, 1]) : 1) *
              lerp(f, [0, 6, VIDEO_DURATION - 20, VIDEO_DURATION - 2], [0, 1, 1, 0])
            }
          />
          <Audio src={staticFile('voice.wav')} volume={1} />

          {/* 1. Les commandes, une par une ; « sans rien noter » */}
          <At at={unwarp(KEY.list) + 1} name="pop" vol={0.5} />
          <At at={unwarp(KEY.croissant)} name="pop" vol={0.5} />
          <At at={unwarp(KEY.jus)} name="pop" vol={0.5} />
          <At at={unwarp(KEY.tap)} name="blip" vol={0.45} />
          {/* 2. Le client paie : tampon, les boucles se ferment (ding ding ding), pouf, tête vide */}
          <At at={unwarp(KEY.pay)} name="kaching" vol={0.55} />
          <At at={unwarp(KEY.close)} name="ding" vol={0.4} />
          <At at={unwarp(KEY.close + 4)} name="ding3" vol={0.3} />
          <At at={unwarp(KEY.close + 10)} name="stamp" vol={0.6} />
          <At at={unwarp(KEY.poof)} name="poof" vol={0.7} />
          <At at={unwarp(KEY.blank)} name="uhoh" vol={0.55} />
          {/* 3. L'effet : une boucle se ferme, l'autre reste ouverte */}
          <At at={unwarp(KEY.zeig) - 4} name="pop" vol={0.4} />
          <At at={unwarp(KEY.done)} name="ding2" vol={0.35} />
          <At at={unwarp(KEY.fini)} name="spin" vol={0.35} />
          {/* 4. La nuit : les tâches, l'horloge, ça tourne en boucle */}
          <At at={unwarp(KEY.task1)} name="pop" vol={0.45} />
          <At at={unwarp(KEY.task2)} name="pop" vol={0.45} />
          <At at={unwarp(KEY.task3)} name="pop" vol={0.45} />
          <At at={unwarp(KEY.loop)} name="spin" vol={0.55} />
          <At at={unwarp(KEY.loop) + 6} name="tick" vol={0.4} len={70} />
          {/* 5. Il note la prochaine étape */}
          <At at={unwarp(KEY.write)} name="scribble" vol={0.5} />
          <At at={unwarp(KEY.quoi) - 2} name="scribble" vol={0.45} />
          <At at={unwarp(KEY.quand) - 2} name="scribble" vol={0.45} />
          <At at={unwarp(KEY.quand + 12)} name="ding" vol={0.45} />
          {/* 6. C'est prévu : les boucles se posent, l'aube, il s'endort */}
          <At at={unwarp(KEY.release)} name="chime" vol={0.6} len={70} />
          <At at={unwarp(KEY.sleep)} name="sparkle" vol={0.4} />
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
