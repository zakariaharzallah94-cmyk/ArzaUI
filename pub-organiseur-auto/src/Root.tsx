import React from 'react';
import { Composition } from 'remotion';
import { DUREE, FPS, H, Pub, W } from './Pub';

export const RemotionRoot: React.FC = () => (
  <Composition id="PubOrganiseur" component={Pub} durationInFrames={DUREE} fps={FPS} width={W} height={H} />
);
