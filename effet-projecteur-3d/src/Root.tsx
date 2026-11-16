import React from 'react';
import { Composition } from 'remotion';
import { EffetProjecteur } from './EffetProjecteur';
import { DURATION, FPS, HEIGHT, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="EffetProjecteur"
    component={EffetProjecteur}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={DURATION}
    defaultProps={{ subscribers: 158 }}
  />
);
