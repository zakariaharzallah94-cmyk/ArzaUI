import React from 'react';
import { Composition } from 'remotion';
import { PiegeRationalite } from './PiegeRationalite';
import { DURATION, FPS, HEIGHT, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="PiegeRationalite" component={PiegeRationalite} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={DURATION} />
);
