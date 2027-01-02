import React from 'react';
import { Composition } from 'remotion';
import { Film } from './Film';
import { DUREE } from './contenu';

export const Racine: React.FC = () => <Composition id="Vertical" component={Film} width={1080} height={1920} fps={60} durationInFrames={Math.round(DUREE * 60)} />;
