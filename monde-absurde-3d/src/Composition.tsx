import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, staticFile, useCurrentFrame } from 'remotion';
import { Overlay } from './Overlay';
import { World } from './World';
import { END_OF_SHOTS } from './timeline';

/*
 * « Monde absurde » : couche 3D (World) + couche 2D (Overlay : sous-titres, titres, noir de fin) + bande-son
 * (public/mix.wav, fabriquée par son.py : voix, bruitages, musique, -14 LUFS).
 * REMOTION_LAYER : rendu en deux couches (3d, overlay) sur une machine sans GPU ; « all » par défaut.
 */
const LAYER = process.env.REMOTION_LAYER ?? 'all';

export const Composition: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : '#000' }}>
      {/* après le dernier plan, l'écran est noir : inutile de calculer la 3D */}
      {LAYER !== 'overlay' && frame < END_OF_SHOTS ? <World /> : null}
      {LAYER !== '3d' ? (
        <>
          <Overlay />
          <Audio src={staticFile('mix.wav')} volume={1} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
