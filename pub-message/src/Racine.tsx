import React from 'react';
import { Composition } from 'remotion';
import { Film } from './Film';
import F from './film.json';

export const Racine: React.FC = () => <Composition id="Vertical" component={Film} width={1080} height={1920} fps={60} durationInFrames={F.duree} />;
