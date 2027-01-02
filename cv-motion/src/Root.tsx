import React from 'react';
import { Composition } from 'remotion';
import { CvMotion } from './CvMotion';

export const RemotionRoot: React.FC = () => (
  <Composition id="CvMotion" component={CvMotion} durationInFrames={900} fps={60} width={1080} height={1920} />
);
