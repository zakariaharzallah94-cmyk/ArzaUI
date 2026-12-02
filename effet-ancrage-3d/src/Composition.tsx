import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { Scene } from './Scene';
import { CUTS, KEY, P, SENTENCES, VIDEO_DURATION, lerp } from './timeline';

/*
 * « L'effet d'ancrage » — studio premium (Indigo Pop), ~28 s.
 * Musique à vrais instruments (tools/make-music.py : tension → doux → doré au prix barré), baissée sous la voix ;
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

          {/* 1. L'ancre s'abat : impact lourd, cloche ; reflet sur « 1 299 » */}
          <At at={K.plant} name="k:impactBell_heavy_000" vol={0.55} />
          <At at={K.plant} name="k:impactPunch_medium_000" vol={0.5} />
          <At at={K.n1299} name="shimmer" vol={0.35} />
          {/* 2. Le t-shirt, la question, le minuteur */}
          <At at={K.tshirt} name="k:cloth1" vol={0.35} />
          <At at={K.combien} name="k:question_001" vol={0.4} />
          {[0, 1, 2].map((k) => (
            <At key={`t${k}`} at={K.reponds + k * 10} name={k % 2 ? 'k:tick_002' : 'k:tick_001'} vol={0.45} len={14} />
          ))}
          <At at={K.tete} name="scribble" vol={0.35} />
          {/* 3. « aucun rapport », la chaîne jaillit et se ferme sur l'étiquette, le prix grimpe */}
          <At at={K.aucun} name="k:pluck_001" vol={0.35} />
          <At at={K.cerveau} name="k:chips-collide-1" vol={0.45} />
          <At at={K.accroche} name="k:click_002" vol={0.6} len={14} />
          <At at={K.accroche + 2} name="lift" vol={0.4} />
          {[0, 1, 2, 3].map((k) => (
            <At key={`c${k}`} at={K.accroche + 2 + k * 4} name="k:tick_001" vol={0.35} len={10} />
          ))}
          {/* 4. Effet d'ancrage : la plaque brille ; il tire, la chaîne se bloque */}
          <At at={K.effet} name="k:jingles_STEEL00" vol={0.35} />
          <At at={K.eloignes} name="k:scratch_001" vol={0.4} />
          <At at={K.trop} name="k:impactSoft_medium_001" vol={0.55} />
          {/* 5. La roue de loterie : elle tourne, ralentit, s'arrête sur 65 */}
          <At at={K.tversky + 4} name="spin" vol={0.4} />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
            <At key={`w${k}`} at={K.tversky + 6 + Math.round(70 * (1 - Math.pow(1 - k / 8, 1.8)))} name="k:click_001" vol={0.28} len={8} />
          ))}
          <At at={K.roue + 2} name="k:confirmation_001" vol={0.45} />
          {/* 6. Le prix barré : la plaque se retourne, 79 € */}
          <At at={K.prix + 4} name="k:scratch_001" vol={0.45} />
          <At at={K.ancre - 4} name="whoosh" vol={0.35} />
          <At at={K.n79} name="k:pluck_002" vol={0.5} />
          <At at={K.n79 + 4} name="k:handleCoins" vol={0.45} />
          <At at={K.n79 + 12} name="stamp" vol={0.45} />
          <At at={K.donne} name="sparkle" vol={0.35} />
          {/* 7. Fin : boutons, abonnement */}
          <At at={cta + 16} name="k:pluck_001" vol={0.5} />
          <At at={cta + 22} name="k:pluck_002" vol={0.5} />
          <At at={press} name="k:click_001" vol={0.7} />
          <At at={press + 3} name="k:confirmation_004" vol={0.55} />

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
