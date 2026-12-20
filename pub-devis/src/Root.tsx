import React from 'react';
import { Composition } from 'remotion';
import { DUREE, PubDevis } from './Pub';

export const RemotionRoot: React.FC = () => (
  <Composition id="PubDevis" component={PubDevis} durationInFrames={DUREE} fps={60} width={1080} height={1920} />
);
