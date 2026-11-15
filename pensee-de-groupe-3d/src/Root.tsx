import React from 'react';
import { Composition } from 'remotion';
import { PenseeDeGroupe } from './Composition';
import { DURATION, FPS, HEIGHT, WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="PenseeDeGroupe"
    component={PenseeDeGroupe}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={DURATION}
    defaultProps={{ subscribers: 135, musicSrc: null }}
  />
);
