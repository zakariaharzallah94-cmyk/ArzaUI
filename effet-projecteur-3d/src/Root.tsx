import React from 'react';
import { Composition } from 'remotion';
import { EffetProjecteur } from './EffetProjecteur';
import { FPS, HEIGHT, VIDEO_DURATION, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="EffetProjecteur"
    component={EffetProjecteur}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={VIDEO_DURATION}
    defaultProps={{ subscribers: 158 }}
  />
);
