import React from 'react';
import { Composition } from 'remotion';
import { DUREE, PubHabitacle } from './Habitacle';

export const RemotionRoot: React.FC = () => <Composition id="PubHabitacle" component={PubHabitacle} durationInFrames={DUREE} fps={60} width={1080} height={1920} />;
