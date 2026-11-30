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

/** Kenney (CC0) : vrais bruitages, dans public/sfx-k (bibliothèque partagée : assets/sfx-kenney). */
const kenney = (name: string) => staticFile(`sfx-k/${name}.wav`);
const At: React.FC<{ at: number; name: string; vol?: number; len?: number }> = ({ at, name, vol = 0.6, len = 60 }) => (
  <Sequence from={Math.max(at, 0)} durationInFrames={len} name={name}>
    <Audio src={name.startsWith('k:') ? kenney(name.slice(2)) : sfx(name)} volume={vol} />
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
          <At at={unwarp(KEY.list) + 1} name="k:pluck_001" vol={0.55} />
          <At at={unwarp(KEY.croissant)} name="k:pluck_002" vol={0.55} />
          <At at={unwarp(KEY.jus)} name="k:drop_003" vol={0.55} />
          <At at={unwarp(KEY.tap)} name="k:toggle_001" vol={0.5} />
          {/* 2. Le client paie (pièces), les boucles se ferment (tintements), tampon, pouf, tête vide */}
          <At at={unwarp(KEY.pay)} name="k:handleCoins" vol={0.5} />
          <At at={unwarp(KEY.close)} name="k:glass_002" vol={0.45} />
          <At at={unwarp(KEY.close) + 3} name="k:glass_001" vol={0.4} />
          <At at={unwarp(KEY.close + 4)} name="k:impactPunch_medium_000" vol={0.55} />
          <At at={unwarp(KEY.poof)} name="poof" vol={0.7} />
          <At at={unwarp(KEY.blank)} name="k:question_002" vol={0.5} />
          {/* 3. L'effet : une boucle se ferme, l'autre reste ouverte */}
          <At at={unwarp(KEY.zeig) - 4} name="k:drop_001" vol={0.45} />
          <At at={unwarp(KEY.done)} name="k:glass_004" vol={0.4} />
          <At at={unwarp(KEY.fini)} name="spin" vol={0.35} />
          {/* 4. La nuit : la couette, les tâches, l'horloge, ça tourne en boucle */}
          <At at={nightFrom + 2} name="k:cloth1" vol={0.35} />
          <At at={unwarp(KEY.task1)} name="k:drop_002" vol={0.5} />
          <At at={unwarp(KEY.task2)} name="k:drop_003" vol={0.5} />
          <At at={unwarp(KEY.task3)} name="k:drop_004" vol={0.5} />
          <At at={unwarp(KEY.loop)} name="spin" vol={0.55} />
          {[0, 1, 2, 3, 4].map((i) => (
            <At key={i} at={unwarp(KEY.loop) + 6 + i * 13} name={i % 2 ? 'k:tick_002' : 'k:tick_001'} vol={0.45} len={12} />
          ))}
          {/* 5. Il note la prochaine étape (papier, stylo) */}
          <At at={unwarp(KEY.write)} name="k:bookFlip2" vol={0.45} />
          <At at={unwarp(KEY.write) + 4} name="scribble" vol={0.45} />
          <At at={unwarp(KEY.quoi) - 2} name="scribble" vol={0.45} />
          <At at={unwarp(KEY.quand) - 2} name="scribble" vol={0.45} />
          <At at={unwarp(KEY.quand + 12)} name="k:confirmation_001" vol={0.5} />
          {/* 6. C'est prévu : les boucles se ferment, le jour se lève, il s'endort */}
          <At at={unwarp(KEY.release)} name="k:jingles_PIZZI01" vol={0.45} />
          <At at={unwarp(KEY.release) + 2} name="chime" vol={0.3} len={70} />
          <At at={unwarp(KEY.sleep)} name="sparkle" vol={0.4} />
          {/* 7. Fin : boutons, abonnement */}
          <At at={cta + 16} name="k:pluck_001" vol={0.5} />
          <At at={cta + 22} name="k:pluck_002" vol={0.5} />
          <At at={press} name="k:click_001" vol={0.7} />
          <At at={press + 3} name="k:confirmation_004" vol={0.55} />

          {/* Souffle très léger sur chaque coupe */}
          {CUTS.slice(1).map((c) => (
            <Sequence key={c} from={c - 3} durationInFrames={28} name="Son · coupe">
              <Audio src={sfx('whoosh')} volume={0.07} />
            </Sequence>
          ))}
        </>
      ) : null}
      {/* Fin en boucle : on finit dans le jaune d'où part l'ouverture en cercle (TikTok rejoue la vidéo sans couture) */}
      <AbsoluteFill style={{ backgroundColor: P.accent, opacity: lerp(frame, [VIDEO_DURATION - 6, VIDEO_DURATION - 1], [0, 1]) }} />
    </AbsoluteFill>
  );
};
