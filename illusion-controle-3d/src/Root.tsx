import React from 'react';
import { Composition } from 'remotion';
import { Illusion } from './Illusion';
import { FPS, HEIGHT, VIDEO_DURATION, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="IllusionControle" component={Illusion} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={VIDEO_DURATION} defaultProps={{ subscribers: 158 }} />
);
