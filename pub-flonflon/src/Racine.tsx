import React from 'react';
import { Composition } from 'remotion';
import { Carte, CarteAccueil, Court, DUREE_C } from './Court';
import { DUREE, Film } from './Film';

const meta = (d: number) => ({ props }: { props: { sous: number } }) => ({ fps: 60 * props.sous, durationInFrames: Math.round(d * 60 * props.sous) });

export const Racine: React.FC = () => (
  <>
    <Composition id="Vertical" component={Film} width={1080} height={1920} fps={60} durationInFrames={1} defaultProps={{ sous: 1 }} calculateMetadata={meta(DUREE)} />
    <Composition id="Court" component={Court} width={1080} height={1920} fps={60} durationInFrames={1} defaultProps={{ sous: 1 }} calculateMetadata={meta(DUREE_C)} />
    <Composition id="Carte" component={Carte} width={1080} height={1920} fps={60} durationInFrames={1} />
    <Composition id="CarteAccueil" component={CarteAccueil} width={1080} height={1920} fps={60} durationInFrames={1} />
  </>
);
