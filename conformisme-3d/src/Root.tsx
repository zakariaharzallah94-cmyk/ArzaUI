import React from 'react';
import { Composition } from 'remotion';
import { Conformisme } from './Conformisme';
import { FPS, HEIGHT, VIDEO_DURATION, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="Conformisme" component={Conformisme} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={VIDEO_DURATION} defaultProps={{ subscribers: 158 }} />
);
