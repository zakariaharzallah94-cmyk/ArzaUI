import React from 'react';
import { Composition } from 'remotion';
import { IllusionDeClarte } from './Composition';
import { DURATION, FPS, HEIGHT, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="IllusionDeClarte"
    component={IllusionDeClarte}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={DURATION}
    defaultProps={{ subscribers: 640, musicSrc: null }}
  />
);
