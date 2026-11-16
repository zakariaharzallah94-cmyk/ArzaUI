import React from 'react';
import { Composition } from 'remotion';
import { Souvenirs } from './Composition';
import { DURATION, FPS, HEIGHT, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Souvenirs"
    component={Souvenirs}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={DURATION}
    defaultProps={{ subscribers: 158, musicSrc: null }}
  />
);
