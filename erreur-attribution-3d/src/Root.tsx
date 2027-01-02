import React from 'react';
import { Composition } from 'remotion';
import { Attribution } from './Attribution';
import { FPS, HEIGHT, VIDEO_DURATION, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="ErreurAttribution" component={Attribution} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={VIDEO_DURATION} defaultProps={{ subscribers: 158 }} />
);
