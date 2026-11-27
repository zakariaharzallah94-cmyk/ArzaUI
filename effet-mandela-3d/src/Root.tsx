import React from 'react';
import { Composition } from 'remotion';
import { Mandela } from './Mandela';
import { FPS, HEIGHT, VIDEO_DURATION, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="EffetMandela" component={Mandela} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={VIDEO_DURATION} defaultProps={{ subscribers: 178 }} />
);
