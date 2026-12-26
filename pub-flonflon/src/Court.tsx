import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { Anneau, Barre, Bulles, Choix, Commande, Demande, film, Hero, Offre, Rouge, secousse, Site, SOMBRE, T } from './Film';
import { choc, E, G, k, Ligne, Plan, Pose, Rayons, ressort, Seq, Svg, vie } from './base';

/** version courte : accroche, le site défile dans un téléphone, les dix sites, l'offre ; son.py court lit ces nombres */
export const DUREE_C = 15.1;
export const TEL = 2.3;
export const COURT = [[0, 0], [0.5, 0.8], [2.3, 2.6], [5.6, 20.9], [8.3, 24], [10.9, 26.6], [12.4, 27.5], [13.75, 29.25], [15.1, 30.6]];
/** dans le téléphone (secondes après TEL) : départs des trois glissades, clic sur le goût, clic sur envoyer, message reçu */
export const G3 = [0.2, 1.05, 1.85], GOUT = 1.6, ENVOI = 2.42, RECU = 2.78;
const CREME = '#FFF6DE';
const sceneC = (v: number) => { const i = Math.max(1, COURT.findIndex((p) => v < p[0])), a = COURT[i - 1], b = COURT[i]; return a[1] + ((v - a[0]) * (b[1] - a[1])) / (b[0] - a[0]); };

const Page: React.FC<{ u: number }> = ({ u }) => {
  const def = G3.reduce((s, a) => s + k(u, a, a + 0.46, 0, 1920, E.inOut), 0), th = 2.6 + u * 0.25;
  return (
    <>
      <Plan s={{ transform: `translateY(${-def}px)` }}>
        {def < 1920 && <><Hero t={th} /><Seq nom="S1c" f={Math.floor(film(th) * 60 + 0.001)} /><Bulles t={th} devant /></>}
        {def > 0 && def < 3840 && <Plan s={{ top: 1920 }}><Rouge t={5.6} /><Seq nom="S1s" f={Math.min(350, 281 + Math.max(0, Math.floor((u - 0.2) * 60 + 0.001)))} /></Plan>}
        {def > 1920 && def < 5760 && <Plan s={{ top: 3840, overflow: 'hidden' }}><Choix t={T.C1 + Math.max(-0.45, u - GOUT)} /></Plan>}
        {def > 3840 && <Plan s={{ top: 5760 }}><Commande t={T.CLIC + u - ENVOI} /></Plan>}
      </Plan>
      <Barre t={16} c={def > 4900 ? '#3D0720' : def > 3000 ? (u > GOUT + 0.27 ? G.vert.e : G.sanguine.e) : def > 1000 ? G.sanguine.p : G.citron.e} n={def > 3840 ? 6 : 0} pos={def / 5760} />
    </>
  );
};
const Tel: React.FC<{ u: number }> = ({ u }) => {
  const z = k(u, 0, 0.6, 1, 0.48, E.inOut), o = (1 - z) / 0.52, r = choc(u, RECU + 0.02, 1, 24, 8), fin = COURT[3][0] - TEL, part = k(u, fin - 0.2, fin + 0.05, 0, 1, E.in);
  return (
    <>
      <Plan s={{ background: SOMBRE }} /><Svg><Rayons c="#25104A" x={540} y={1030} a={(20.9 + u - fin) * 5} /></Svg>
      <Ligne t="TON CLIENT" y={278} taille={170} w={90} c={CREME} f={(i, n, x) => vie(u, 0.3, fin - 0.2, i, x, 90, 0.022)} />
      {([['REGARDE.', 108, 0.55], ['CHOISIT.', 121, G3[1] + 0.12], ['T’ÉCRIT.', 128, G3[2] + 0.12]] as const).map(([m, w, a], j) => <Ligne key={m} t={m} y={424} taille={170} w={w} c="#FFC61A" f={(i, n, x) => vie(u, a + (j ? 0.1 : 0), j < 2 ? G3[j + 1] + 0.08 : fin - 0.16, i, x, w, 0.018)} />)}
      <Plan s={{ transform: `translate(0,${24 * o + 9 * r}px) scale(${z}) rotate(${0.5 * r}deg)` }}>
        <div style={{ position: 'absolute', left: -26 * o, top: -26 * o, width: 1080 + 52 * o, height: 1920 + 52 * o, borderRadius: 150 * o, background: '#0B0713', boxShadow: `0 0 0 ${7 * o}px #4A3478, 0 90px 160px rgba(0,0,0,.55)` }} />
        <Plan s={{ borderRadius: 126 * o, overflow: 'hidden' }}><Page u={u} /></Plan>
      </Plan>
      <Demande g="vert" txt="60 canettes pour un mariage" y={700 - 1500 * part} e={ressort(u, RECU, 0.52, 19)} />
      <Pose x={540} y={1500} o={k(u, 0.6, 0.8, 0, 0.92, E.lin) - k(u, fin - 0.2, fin - 0.05, 0, 0.92, E.lin)} s={{ font: '600 38px/44px Fam', color: CREME }}>Flonflon : marque inventée pour la démo</Pose>
    </>
  );
};
/** la page telle qu'elle est quand la roue la reprend (image de la première carte) */
export const Carte: React.FC = () => <Plan s={{ overflow: 'hidden' }}><Page u={COURT[3][0] - TEL} /></Plan>;
export const CarteAccueil: React.FC = () => <Plan s={{ overflow: 'hidden' }}><Hero t={1.45} /><Seq nom="S1c" f={69} /><Bulles t={1.45} devant /><Barre t={1.45} c={G.citron.e} n={6} pos={0} /></Plan>;

export const Court: React.FC<{ sous: number }> = () => {
  const { fps } = useVideoConfig(), v = useCurrentFrame() / fps, t = sceneC(v), fin = COURT[3][0];
  return (
    <AbsoluteFill style={{ background: SOMBRE, overflow: 'hidden', transform: secousse(v) }}>
      {v < TEL && <Site t={t} />}
      {v >= TEL && v < fin + 0.08 && <Tel u={v - TEL} />}
      {v >= fin && t < T.S5 + 0.05 && <Plan s={{ opacity: k(v, fin, fin + 0.07, 0, 1, E.lin) }}><Anneau t={t} premier="flonflon-fin" /></Plan>}
      {t >= T.S5 - 0.05 && <Plan s={{ opacity: k(t, T.S5 - 0.05, T.S5 + 0.04, 0, 1, E.lin) }}><Offre t={t} /></Plan>}
    </AbsoluteFill>
  );
};
