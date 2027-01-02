import React from 'react';
import { Composition } from 'remotion';
import { StyleTest } from './Studio';
import { PALETTES } from './theme';

/* Trois essais de style, même scène : crème & corail, nuit & or, indigo pop. */
export const RemotionRoot: React.FC = () => (
  <>
    {Object.entries(PALETTES).map(([id, p]) => (
      <Composition key={id} id={`Style-${id}`} component={StyleTest} width={1080} height={1920} fps={30} durationInFrames={180} defaultProps={{ p }} />
    ))}
  </>
);
