import React from 'react';
import { AbsoluteFill } from 'remotion';
import { World } from './World';

/* « Monde absurde » : couche 3D + couche 2D (sous-titres, bulles) + audio. REMOTION_LAYER : rendu en deux couches. */
const LAYER = process.env.REMOTION_LAYER ?? 'all';

export const Composition: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: LAYER === 'overlay' ? 'transparent' : '#000' }}>{LAYER !== 'overlay' ? <World /> : null}</AbsoluteFill>
);
