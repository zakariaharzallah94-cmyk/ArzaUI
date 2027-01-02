import React from 'react';
import { Composition } from 'remotion';
import { DUREE, PubMotion } from './Pub';

export const RemotionRoot: React.FC = () => (
  <Composition id="PubMotion" component={PubMotion} durationInFrames={DUREE} fps={60} width={1080} height={1920} />
);
