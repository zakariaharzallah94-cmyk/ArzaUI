import React from 'react';
import { Composition } from 'remotion';
import { Film } from './Film';
import { DUREE } from './contenu';

// `sous` = sous-images par image finale (60 i/s) : rendre.sh en fait la moyenne, c'est le flou de mouvement.
const meta = ({ props }: { props: { sous: number } }) => ({ fps: 60 * props.sous, durationInFrames: Math.round(DUREE * 60 * props.sous) });

export const Racine: React.FC = () => (
  <>
    <Composition id="Vertical" component={Film} width={1080} height={1920} fps={60} durationInFrames={1} defaultProps={{ sous: 1 }} calculateMetadata={meta} />
    <Composition id="Paysage" component={Film} width={1920} height={1080} fps={60} durationInFrames={1} defaultProps={{ sous: 1 }} calculateMetadata={meta} />
  </>
);
