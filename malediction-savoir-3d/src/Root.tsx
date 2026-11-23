import React from 'react';
import { Composition } from 'remotion';
import { Malediction } from './Malediction';
import { FPS, HEIGHT, VIDEO_DURATION, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="MaledictionSavoir" component={Malediction} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={VIDEO_DURATION} defaultProps={{ subscribers: 158 }} />
);
