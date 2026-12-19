import React from 'react';
import { Composition } from 'remotion';
import { DUREE, FPS, H, Pub, Variante, W } from './Pub';
import variantes from './variantes.json';

export const RemotionRoot: React.FC = () => (
  <Composition id="PubOrganiseur" component={Pub} durationInFrames={DUREE} fps={FPS} width={W} height={H} defaultProps={variantes[0] as Variante} />
);
