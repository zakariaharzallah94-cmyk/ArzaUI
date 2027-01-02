import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { Scene } from './Scene';
import { BAL_IN, BAL_LAND, CUTS, DROP, KEY, P, SENTENCES, TOSS, VIDEO_DURATION, lerp } from './timeline';

/*
 * « L'aversion à la perte » — studio premium (Indigo Pop), ~22 s.
 * Musique à vrais instruments (tools/make-music.py : tension → nuit (la perte pèse) → doux → doré), baissée sous la voix ;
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

export const Composition: React.FC<FilmProps> = ({ subscribers }) => {
  const frame = useCurrentFrame();
  const press = VIDEO_DURATION - 40;
  const cta = S.c7.from;
  const K = KEY;
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : P.bg }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          <Overlay subscribers={subscribers} />

          <Audio src={sfx('music')} volume={(f) => (speaking(f) ? 0.32 : 0.55) * lerp(f, [0, 6, VIDEO_DURATION - 20, VIDEO_DURATION - 2], [0, 1, 1, 0])} />
          <Audio src={staticFile('voice.wav')} volume={1} />

          {/* 1. La pièce tourne en l'air : PILE +15 €, elle se retourne : FACE −10 € */}
          <At at={0} name="spin" vol={0.3} len={40} />
          <At at={K.quinze} name="k:handleCoins" vol={0.35} />
          <At at={K.face - 3} name="k:card-slide-1" vol={0.45} />
          <At at={K.dix} name="k:pluck_002" vol={0.4} />
          {/* 2. « Tu joues ? » : les deux choix, tic-tac ; elle retombe en tournoyant, il la rattrape */}
          <At at={K.dix + 3} name="k:pluck_001" vol={0.4} />
          <At at={K.dix + 7} name="k:pluck_002" vol={0.4} />
          {[0, 1, 2].map((k) => (
            <At key={`t${k}`} at={K.joues - 4 + k * 8} name={k % 2 ? 'k:tick_002' : 'k:tick_001'} vol={0.4} len={12} />
          ))}
          <At at={K.joues - 2} name="spin" vol={0.3} len={30} />
          <At at={K.joues + 6} name="k:select_002" vol={0.4} />
          <At at={K.refusent - 4} name="k:chip-lay-1" vol={0.55} />
          <At at={K.gagnant - 6} name="pop" vol={0.4} />
          <At at={K.gagnant - 2} name="kaching" vol={0.3} />
          {/* 3. La balance : +10 € tombe à gauche, −10 € à droite, puis le poids « ×2 » s'abat */}
          {/* la balance géante tombe du plafond (révélation) */}
          <At at={BAL_IN - 2} name="whoosh" vol={0.32} />
          <At at={BAL_LAND} name="k:impactSoft_medium_001" vol={0.65} />
          <At at={BAL_LAND} name="k:impactBell_heavy_000" vol={0.22} />
          <At at={DROP.gain1} name="k:handleCoins2" vol={0.5} />
          <At at={DROP.loss} name="k:handleCoins" vol={0.5} />
          <At at={DROP.x2 - 6} name="whoosh" vol={0.3} />
          <At at={DROP.x2} name="k:impactPunch_medium_000" vol={0.6} />
          <At at={DROP.x2} name="k:impactBell_heavy_000" vol={0.45} />
          <At at={K.gain + 2} name="uhoh" vol={0.3} />
          {/* 4. Aversion à la perte : titre */}
          <At at={K.aversion + 12} name="k:jingles_STEEL00" vol={0.3} />
          <At at={K.aversion + 18} name="scribble" vol={0.3} />
          {/* 5. Kahneman & Tversky : polaroïd ; la 2e pièce +10 € rééquilibre */}
          <At at={K.kahneman - 2} name="k:bookFlip2" vol={0.4} />
          <At at={DROP.gain2} name="k:handleCoins2" vol={0.5} />
          <At at={DROP.gain2 + 4} name="k:confirmation_001" vol={0.4} />
          {/* 6. Il réfléchit ; le poids de la peur tremble puis s'envole, le gain l'emporte */}
          <At at={K.c6 + 4} name="k:question_001" vol={0.3} />
          <At at={K.mauvais} name="k:scratch_001" vol={0.3} />
          <At at={DROP.lift} name="lift" vol={0.45} />
          <At at={DROP.lift + 8} name="sparkle" vol={0.35} />
          <At at={DROP.lift + 10} name="k:jingles_PIZZI01" vol={0.35} />
          {/* 7. Fin : boutons, abonnement */}
          <At at={cta + 16} name="k:pluck_001" vol={0.5} />
          <At at={cta + 22} name="k:pluck_002" vol={0.5} />
          <At at={press} name="k:click_001" vol={0.7} />
          <At at={press + 3} name="k:confirmation_004" vol={0.55} />
          {/* il relance la pièce : boucle avec l'ouverture */}
          <At at={TOSS} name="spin" vol={0.3} len={26} />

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
