import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { Scene } from './Scene';
import { CUTS, KEY, P, SENTENCES, VIDEO_DURATION, lerp } from './timeline';

/*
 * « Le biais du survivant » — studio premium (Nuit & Or), 60 s.
 * Musique à vrais instruments (tools/make-music.py : tension → doré au dénouement → doux → feutré → doré),
 * baissée sous la voix ; un bruitage par temps fort (Kenney CC0 + synthèse). REMOTION_LAYER : rendu en deux couches.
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
  const cta = S.c15.from;
  const K = KEY;
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : P.bg }}>
      {LAYER !== 'overlay' ? <Scene /> : null}
      {LAYER !== '3d' ? (
        <>
          <Overlay subscribers={subscribers} />

          <Audio src={sfx('music')} volume={(f) => (speaking(f) ? 0.32 : 0.55) * lerp(f, [0, 6, VIDEO_DURATION - 20, VIDEO_DURATION - 2], [0, 1, 1, 0])} />
          <Audio src={staticFile('voice.wav')} volume={1} />

          {/* 1. Le hook : « blindez », le moteur doré sans aucun trou */}
          <At at={3} name="k:drop_002" vol={0.5} />
          <At at={K.aucun} name="k:glass_002" vol={0.45} />
          {/* 2. 1943 : le tampon, le dossier, « il a raison » */}
          <At at={K.y1943 + 2} name="k:impactSoft_medium_001" vol={0.6} />
          <At at={K.maths} name="k:bookFlip2" vol={0.4} />
          <At at={K.raison} name="k:confirmation_001" vol={0.45} />
          {/* 3. Les avions rentrent (pions posés sur la carte), les impacts criblent la maquette */}
          <At at={K.rentrent - 4} name="k:card-slide-1" vol={0.4} />
          {[0, 1, 2, 3, 4].map((k) => (
            <At key={`t${k}`} at={K.rentrent + 10 + k * 5} name="k:chip-lay-1" vol={0.3} len={20} />
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
            <At key={`h${k}`} at={K.cribles - 6 + k * 4} name={k % 2 ? 'k:pluck_002' : 'k:pluck_001'} vol={0.32} len={16} />
          ))}
          {/* 4. On compte : ailes, queue, fuselage… les moteurs : rien */}
          <At at={K.ailes} name="k:tick_001" vol={0.45} len={14} />
          <At at={K.queue} name="k:tick_002" vol={0.45} len={14} />
          <At at={K.fuselage} name="k:tick_001" vol={0.45} len={14} />
          <At at={K.moteurs4} name="k:glass_004" vol={0.4} />
          {/* 5. Le blindage sur les ailes */}
          {[0, 1, 2, 3].map((k) => (
            <At key={`p${k}`} at={K.renforce + k * 3} name="k:toggle_001" vol={0.32} len={16} />
          ))}
          {/* 6. Wald : « non », les plaques s'envolent vers les moteurs */}
          <At at={K.non} name="k:click_001" vol={0.55} len={14} />
          <At at={K.renforcez} name="spin" vol={0.4} />
          <At at={K.moteurs6} name="k:confirmation_002" vol={0.45} />
          {/* 7. « comme s'il était fou » */}
          <At at={K.regardent + 2} name="k:question_002" vol={0.45} />
          {/* 8. Les avions qui ne sont jamais rentrés */}
          <At at={K.touchesMot} name="shimmer" vol={0.3} />
          <At at={K.jamais} name="k:drop_001" vol={0.45} />
          {/* 9. Le retournement : fragile ; touché… et rentré quand même */}
          <At at={K.fragile} name="k:bong_001" vol={0.45} />
          <At at={K.touche9 + 2} name="k:jingles_PIZZI01" vol={0.4} />
          <At at={K.rentrer} name="lift" vol={0.4} />
          {/* 10. Le biais du survivant ; les fantômes s'effacent */}
          <At at={K.biais} name="k:jingles_STEEL00" vol={0.4} />
          <At at={K.biais + 4} name="sparkle" vol={0.35} />
          <At at={K.disparu - 4} name="chime" vol={0.25} len={70} />
          {/* 11–13. Aujourd'hui : le fil d'actu, la réussite, les milliers d'autres */}
          <At at={K.toi} name="k:switch_002" vol={0.4} />
          <At at={K.mec} name="k:pluck_002" vol={0.45} />
          <At at={K.seize} name="k:maximize_002" vol={0.35} />
          <At at={K.million} name="k:handleCoins" vol={0.45} />
          {[0, 1, 2].map((k) => (
            <At key={`s${k}`} at={K.partout + k * 3} name="k:pluck_001" vol={0.35} len={16} />
          ))}
          <At at={K.milliers} name="k:card-place-1" vol={0.4} />
          <At at={K.personne + 2} name="k:question_001" vol={0.4} />
          {/* 14. Il pose le téléphone ; la maquette ; « où sont ceux qui ne sont pas revenus ? » */}
          <At at={K.alors + 10} name="k:bookPlace1" vol={0.4} />
          <At at={K.question} name="k:glass_001" vol={0.4} />
          <At at={K.ou} name="shimmer" vol={0.3} />
          {/* 15. Fin : boutons, abonnement */}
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
      {/* Fin en boucle : on finit dans le doré d'où part l'ouverture en cercle */}
      <AbsoluteFill style={{ backgroundColor: P.accent, opacity: lerp(frame, [VIDEO_DURATION - 6, VIDEO_DURATION - 1], [0, 1]) }} />
    </AbsoluteFill>
  );
};
