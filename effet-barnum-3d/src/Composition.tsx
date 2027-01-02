import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { Scene } from './Scene';
import { CATCH_T, CUTS, KEY, NEIGH_IN, P, POP_T, RAIN_FROM, SENTENCES, TOSS, VIDEO_DURATION, W, lerp } from './timeline';

/*
 * « L'effet Barnum » — studio premium (Indigo Pop), ~22 s.
 * Musique à vrais instruments (tools/make-music.py : doré (le portrait « rien que pour toi ») → tension (tout le monde
 * a le même) → doux (l'explication) → doré (la fin)), baissée sous la voix ;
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

          {/* 1. La machine fait jaillir le ticket (grille-pain), il l'attrape ; les mots s'allument */}
          <At at={0} name="k:switch_002" vol={0.4} len={20} />
          <At at={POP_T - 1} name="pop" vol={0.5} />
          <At at={POP_T} name="whoosh" vol={0.2} />
          <At at={CATCH_T} name="k:card-slide-1" vol={0.5} />
          <At at={K.parfait} name="sparkle" vol={0.35} />
          <At at={K.veux - 2} name="scribble" vol={0.18} len={40} />
          <At at={K.toi + 2} name="shimmer" vol={0.3} />
          {/* 2. « Ça te ressemble ? » 😍 ; « Normal » : la machine crache des dizaines de tickets ; les voisins surgissent */}
          <At at={K.ressemble - 6} name="k:pluck_001" vol={0.35} />
          <At at={K.normal - 4} name="k:scratch_001" vol={0.35} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <At key={`r${k}`} at={RAIN_FROM + k * 4} name={k % 2 ? 'k:card-slide-1' : 'k:card-place-1'} vol={0.32} len={20} />
          ))}
          <At at={RAIN_FROM + 2} name="k:bookFlip2" vol={0.4} />
          <At at={NEIGH_IN} name="k:pluck_001" vol={0.45} />
          <At at={NEIGH_IN + 3} name="k:pluck_002" vol={0.45} />
          <At at={K.meme - 6} name="ding" vol={0.3} />
          <At at={K.meme - 2} name="ding2" vol={0.3} />
          {/* 3. Forer (1948) : polaroïd, puis les étoiles de la note */}
          <At at={K.forer - 10} name="pop" vol={0.35} />
          <At at={K.forer - 4} name="k:bookFlip2" vol={0.4} />
          {[0, 1, 2, 3, 4].map((k) => (
            <At key={`s${k}`} at={K.note + 2 + k * 6} name="k:select_002" vol={0.3} len={16} />
          ))}
          <At at={K.plus + 18} name="k:confirmation_001" vol={0.35} />
          {/* 4. Effet Barnum : titre */}
          <At at={W('c4', 'effet') - 1} name="k:jingles_STEEL00" vol={0.3} />
          <At at={W('c4', 'effet') + 5} name="scribble" vol={0.3} />
          {/* 5. Le texte ondule (« vagues ») ; « C'EST MOI ! » ×3 */}
          <At at={K.vagues - 6} name="k:maximize_002" vol={0.3} />
          {[0, 4, 8].map((d) => (
            <At key={`m${d}`} at={K.collent - 2 + d} name="k:pluck_002" vol={0.35} len={20} />
          ))}
          {/* 6. Paume levée ; il se tapote la tempe 🤔 ; même ticket que son voisin */}
          <At at={K.c6} name="k:toggle_001" vol={0.4} />
          <At at={K.demande - 2} name="k:question_001" vol={0.3} />
          <At at={K.voisin - 4} name="ding3" vol={0.3} />
          <At at={K.voisin + 4} name="k:jingles_PIZZI01" vol={0.32} />
          {/* 7. Fin : boutons, abonnement */}
          <At at={cta + 16} name="k:pluck_001" vol={0.5} />
          <At at={cta + 22} name="k:pluck_002" vol={0.5} />
          <At at={press} name="k:click_001" vol={0.7} />
          <At at={press + 3} name="k:confirmation_004" vol={0.55} />
          {/* la machine refait jaillir un ticket : boucle avec l'ouverture */}
          <At at={TOSS} name="k:switch_002" vol={0.35} len={20} />
          <At at={TOSS + 6} name="pop" vol={0.4} />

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
