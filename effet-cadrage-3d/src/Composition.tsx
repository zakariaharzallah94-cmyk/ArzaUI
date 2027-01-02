import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { Scene } from './Scene';
import { CUTS, DROP, KEY, LAND, LIFT, P, PRESS, SENTENCES, SPIN, TURN, VIDEO_DURATION, W, lerp } from './timeline';

/*
 * « L'effet de cadrage » — studio premium (Indigo Pop), ~22,5 s.
 * Musique à vrais instruments (tools/make-music.py : tension (le choix) → nuit (le panneau tombe, le cadre pivote)
 * → doré (il retourne la phrase, la fin)), baissée sous la voix ; un bruitage par temps fort (Kenney CC0 + synthèse).
 * REMOTION_LAYER : rendu en deux couches.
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
  const cta = S.c8.from;
  const K = KEY;
  const title = W('c6', "l'effet");
  const pressIn = PRESS + 1;
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : P.bg }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          <Overlay subscribers={subscribers} />

          <Audio src={sfx('music')} volume={(f) => (speaking(f) ? 0.3 : 0.5) * lerp(f, [0, 6, VIDEO_DURATION - 20, VIDEO_DURATION - 2], [0, 1, 1, 0])} />
          <Audio src={staticFile('voice.wav')} volume={1} />

          {/* 1. Le choix : lueur menthe sur « 90 % », alerte rouge sur « 10 % … mortalité », « lequel ? » */}
          <At at={0} name="k:tick_001" vol={0.35} len={20} />
          <At at={K.p90 - 1} name="blip" vol={0.3} />
          <At at={K.survie1 - 1} name="blip" vol={0.22} />
          <At at={K.p10 - 1} name="k:switch_002" vol={0.35} />
          <At at={K.mortalite} name="uhoh" vol={0.25} />
          <At at={K.lequel - 2} name="k:question_002" vol={0.35} />
          {/* 2. Il tape sur « SURVIE » */}
          <At at={K.choisit - 4} name="whoosh" vol={0.18} />
          <At at={pressIn} name="k:click_001" vol={0.75} />
          <At at={pressIn + 1} name="k:confirmation_001" vol={0.4} />
          <At at={pressIn + 2} name="sparkle" vol={0.3} />
          {/* 3. « Sauf que… » : le panneau tombe des cintres et s'arrête au bout de son câble ; ❓ */}
          <At at={DROP - 2} name="whoosh" vol={0.45} />
          <At at={LAND} name="k:impactSoft_medium_001" vol={0.6} />
          <At at={LAND + 1} name="k:bong_001" vol={0.3} />
          <At at={LAND + 6} name="k:question_001" vol={0.3} />
          {/* 4. 100 patients (rangée par rangée), les 90 s'allument, le cadre pivote : les 10 passent au rouge */}
          <At at={K.cent - 6} name="k:chips-collide-1" vol={0.4} />
          <At at={K.cent} name="k:chip-lay-1" vol={0.3} />
          <At at={K.n90 - 4} name="shimmer" vol={0.35} />
          <At at={K.n90 - 2} name="k:confirmation_002" vol={0.25} />
          <At at={SPIN} name="spin" vol={0.5} />
          <At at={SPIN + 8} name="k:switch_002" vol={0.3} />
          {/* 5. « Effet de cadrage » : titre ; polaroïd ; 😬 */}
          <At at={title - 1} name="k:jingles_STEEL00" vol={0.3} />
          <At at={title + 5} name="scribble" vol={0.3} />
          <At at={K.medecins - 8} name="k:card-slide-1" vol={0.45} />
          <At at={K.medecins - 6} name="pop" vol={0.25} />
          <At at={K.prendre - 2} name="pop" vol={0.3} />
          {/* 6. « Retourne la phrase » : il pousse le cadre, qui fait un tour et demi et retombe sur l'or */}
          <At at={TURN - 6} name="scribble" vol={0.25} />
          <At at={TURN - 3} name="whoosh" vol={0.35} />
          <At at={TURN} name="spin" vol={0.55} />
          <At at={TURN + 16} name="k:confirmation_001" vol={0.35} />
          {/* 7. Fin : le panneau remonte, boutons, abonnement */}
          <At at={LIFT} name="lift" vol={0.3} />
          <At at={cta + 16} name="k:pluck_001" vol={0.5} />
          <At at={cta + 22} name="k:pluck_002" vol={0.5} />
          <At at={cta + 34} name="blip" vol={0.2} />
          <At at={cta + 44} name="blip" vol={0.16} />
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
