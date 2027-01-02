import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { Scene } from './Scene';
import { CUTS, HOP_C, KEY, NEIGH_IN, OFFER, OPEN, P, PUSH, REPOP, SENTENCES, TOSS, VIDEO_DURATION, W, lerp, rainIntensity } from './timeline';

/*
 * « Le biais d'optimisme » — studio premium (Indigo Pop), ~22 s.
 * Musique à vrais instruments (tools/make-music.py : doux (le nuage chez le voisin) → tension (il repousse le
 * parapluie) → nuit (l'averse, les futurs mariés) → doré (le parapluie s'ouvre, la fin)), baissée sous la voix ;
 * pluie d'ambiance dont le volume suit l'intensité de l'averse, crépitement sur les parapluies ouverts,
 * un bruitage par temps fort (Kenney CC0 + synthèse). REMOTION_LAYER : rendu en deux couches.
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';

export type FilmProps = { subscribers: number };

const sfx = (name: string) => staticFile(`sfx/${name}.wav`);
const S = SENTENCES;
const speaking = (vf: number) => Object.values(S).some((s) => vf >= s.from - 3 && vf <= s.to + 3);
const kenney = (name: string) => staticFile(`sfx-k/${name}.wav`);
const At: React.FC<{ at: number; name: string; vol?: number; len?: number }> = ({ at, name, vol = 0.6, len = 60 }) => (
  <Sequence from={Math.max(Math.round(at), 0)} durationInFrames={len} name={name}>
    <Audio src={name.startsWith('k:') ? kenney(name.slice(2)) : sfx(name)} volume={vol} />
  </Sequence>
);
/** Son en boucle sur [from, to], avec fondu d'entrée et de sortie. */
const Loop: React.FC<{ from: number; to: number; name: string; vol: number }> = ({ from, to, name, vol }) => (
  <Sequence from={Math.max(Math.round(from), 0)} durationInFrames={Math.max(Math.round(to - from), 1)} name={name}>
    <Audio src={sfx(name)} loop volume={(f) => vol * lerp(f, [0, 8, to - from - 10, to - from], [0, 1, 1, 0])} />
  </Sequence>
);

export const Composition: React.FC<FilmProps> = ({ subscribers }) => {
  const frame = useCurrentFrame();
  const press = VIDEO_DURATION - 40;
  const cta = S.c7.from;
  const K = KEY;
  const title = W('c4', 'biais');
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : P.bg }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          <Overlay subscribers={subscribers} />

          <Audio src={sfx('music')} volume={(f) => (speaking(f) ? 0.3 : 0.5) * lerp(f, [0, 6, VIDEO_DURATION - 20, VIDEO_DURATION - 2], [0, 1, 1, 0])} />
          <Audio src={staticFile('voice.wav')} volume={1} />
          {/* pluie d'ambiance : suit l'averse (forte quand il est trempé, plus douce ensuite) */}
          <Audio src={sfx('rain')} loop volume={(f) => (0.05 + 0.3 * rainIntensity(f)) * lerp(f, [0, 3], [0.6, 1])} />
          {/* crépitement sur les parapluies : chez le voisin au début, puis sur le sien */}
          <Loop from={0} to={HOP_C + 6} name="pitter" vol={0.3} />
          <Loop from={OPEN} to={cta + 12} name="pitter" vol={0.36} />

          {/* 1. « 90 % de pluie » : la pluie tombe chez le voisin ; on lui tend un parapluie, il le repousse */}
          <At at={0} name="k:drop_001" vol={0.45} len={20} />
          <At at={K.pluie - 2} name="k:drop_002" vol={0.35} len={20} />
          <At at={K.toi1} name="pop" vol={0.35} />
          <At at={OFFER} name="k:pluck_001" vol={0.4} />
          <At at={K.dis - 2} name="scribble" vol={0.25} len={30} />
          <At at={K.dis + 4} name="k:pluck_002" vol={0.4} />
          <At at={PUSH} name="whoosh" vol={0.3} />
          <At at={PUSH + 2} name="k:toggle_001" vol={0.3} />
          {/* les voisins surgissent, ouvrent leurs parapluies */}
          <At at={NEIGH_IN} name="k:pluck_001" vol={0.45} />
          <At at={NEIGH_IN + 3} name="k:pluck_002" vol={0.45} />
          <At at={NEIGH_IN + 6} name="k:cloth1" vol={0.5} />
          <At at={NEIGH_IN + 11} name="k:cloth2" vol={0.5} />
          {/* 2. Le nuage saute au-dessus de lui : l'averse ; 🫠 */}
          <At at={HOP_C} name="whoosh" vol={0.3} />
          <At at={HOP_C + 8} name="uhoh" vol={0.3} />
          <At at={K.seul - 2} name="splash" vol={0.55} />
          <At at={K.trempe} name="k:drop_003" vol={0.4} len={20} />
          <At at={K.toi2 - 6} name="k:pluck_002" vol={0.3} />
          {/* 3. Futurs mariés : polaroïd, carte « 1 sur 2 » 💔, tampon « EUX : 0 % » */}
          <At at={K.maries - 6} name="pop" vol={0.35} />
          <At at={K.maries - 4} name="k:bookFlip2" vol={0.35} />
          <At at={K.couple - 6} name="k:card-slide-1" vol={0.45} />
          <At at={K.divorce - 4} name="k:bong_001" vol={0.3} />
          <At at={K.zero - 3} name="k:impactPunch_medium_000" vol={0.55} />
          {/* 4. Biais d'optimisme : titre */}
          <At at={title - 1} name="k:jingles_STEEL00" vol={0.3} />
          <At at={title + 5} name="scribble" vol={0.3} />
          {/* 5. Bulle du cerveau : le soleil grossit, le nuage « 90 % » rétrécit */}
          <At at={K.c5 + 2} name="pop" vol={0.35} />
          <At at={K.bonnes - 2} name="sparkle" vol={0.35} />
          <At at={K.minimise} name="poof" vol={0.3} />
          {/* 6. Le parapluie revient, il l'ouvre : le soleil revient */}
          <At at={REPOP} name="pop" vol={0.45} />
          <At at={REPOP + 2} name="shimmer" vol={0.25} />
          <At at={OPEN} name="k:cloth1" vol={0.6} />
          <At at={OPEN + 6} name="k:confirmation_001" vol={0.3} />
          {/* 7. Fin : boutons, abonnement ; la pluie revient (boucle avec l'ouverture) */}
          <At at={cta + 16} name="k:pluck_001" vol={0.5} />
          <At at={cta + 22} name="k:pluck_002" vol={0.5} />
          <At at={press} name="k:click_001" vol={0.7} />
          <At at={press + 3} name="k:confirmation_004" vol={0.55} />
          <At at={TOSS} name="k:drop_001" vol={0.4} len={20} />
          <At at={TOSS + 8} name="k:drop_004" vol={0.35} len={20} />

          {/* Souffle très léger sur chaque coupe */}
          {CUTS.slice(1).map((c) => (
            <Sequence key={c} from={c - 3} durationInFrames={28} name="Son · coupe">
              <Audio src={sfx('whoosh')} volume={0.06} />
            </Sequence>
          ))}
        </>
      ) : null}
      {/* Fin en boucle : on finit dans le jaune d'où part l'ouverture en cercle */}
      <AbsoluteFill style={{ backgroundColor: P.accent, opacity: lerp(frame, [VIDEO_DURATION - 6, VIDEO_DURATION - 1], [0, 1]) }} />
    </AbsoluteFill>
  );
};
