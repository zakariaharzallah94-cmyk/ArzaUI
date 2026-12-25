import { DUREE_CRAYON, PubCrayon } from './Crayon';
import { PubReveillon, DUREE_REVEILLON } from './Reveillon';
import React from 'react';
import { Composition } from 'remotion';
import { DUREE, PubDevis } from './Pub';
import { DUREE_CAMION, PubCamion } from './Camion';
import { DUREE_PEINTRE, PubPeintre } from './Peintre';
import { DUREE_SOIREE, PubSoiree } from './Soiree';
import { DUREE_ARTISANS, PubArtisans } from './Artisans';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="PubCrayon" component={PubCrayon} durationInFrames={DUREE_CRAYON} fps={60} width={1080} height={1920} />
    <Composition id="PubDevis" component={PubDevis} durationInFrames={DUREE} fps={60} width={1080} height={1920} />
    <Composition id="PubArtisans" component={PubArtisans} durationInFrames={DUREE_ARTISANS} fps={60} width={1080} height={1920} />
    <Composition id="PubSoiree" component={PubSoiree} durationInFrames={DUREE_SOIREE} fps={60} width={1080} height={1920} />
    <Composition id="PubCamion" component={PubCamion} durationInFrames={DUREE_CAMION} fps={60} width={1080} height={1920} />
    <Composition id="PubReveillon" component={PubReveillon} durationInFrames={DUREE_REVEILLON} fps={60} width={1080} height={1920} />
    <Composition id="PubPeintre" component={PubPeintre} durationInFrames={DUREE_PEINTRE} fps={60} width={1080} height={1920} />
  </>
);
