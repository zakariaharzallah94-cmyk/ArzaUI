import React from 'react';
import { Composition } from 'remotion';
import { CoffreInterdit } from './Composition';
import { DURATION, FPS, HEIGHT, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="CoffreInterdit"
    component={CoffreInterdit}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={DURATION}
    defaultProps={{ subscribers: 157, musicSrc: null }}
  />
);
