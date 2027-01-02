import React from 'react';
import { Composition } from 'remotion';
import { Film } from './Film';
import { DUREE, Suivant } from './Suivant';
import F from './film.json';

export const Racine: React.FC = () => <><Composition id="Vertical" component={Film} width={1080} height={1920} fps={60} durationInFrames={F.duree} /><Composition id="Suivant" component={Suivant} width={1080} height={1920} fps={60} durationInFrames={DUREE} /><Composition id="SuivantFlou" component={Suivant} width={1080} height={1920} fps={480} durationInFrames={DUREE * 8} /></>;
