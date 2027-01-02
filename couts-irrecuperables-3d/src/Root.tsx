import React from 'react';
import { Composition } from 'remotion';
import { Composition as Film } from './Composition';
import { FPS, HEIGHT, VIDEO_DURATION, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="CoutsIrrecuperables" component={Film} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={VIDEO_DURATION} defaultProps={{ subscribers: 178 }} />
);
