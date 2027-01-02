import React from 'react';
import { Composition } from 'remotion';
import { Confirmation } from './Confirmation';
import { FPS, HEIGHT, VIDEO_DURATION, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="BiaisConfirmation" component={Confirmation} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={VIDEO_DURATION} defaultProps={{ subscribers: 158 }} />
);
