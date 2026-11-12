import React from 'react';
import { Composition } from 'remotion';
import { DURATION, FPS, FausseMemoire, HEIGHT, WIDTH } from './Composition';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="FausseMemoire"
    component={FausseMemoire}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={DURATION}
    defaultProps={{ musicSrc: null }}
  />
);
