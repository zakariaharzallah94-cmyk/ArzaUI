import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { C } from './lib';
import { S1Intro } from './S1Intro';
import { S2Type } from './S2Type';
import { S3Skills } from './S3Skills';
import { S4Exp } from './S4Exp';
import { S5Code } from './S5Code';
import { S6End } from './S6End';

const POLICES: [string, string, string][] = [
  ['Outfit', '400', 'Outfit-400.ttf'],
  ['Outfit', '700', 'Outfit-700.ttf'],
  ['Outfit', '800', 'Outfit-800.ttf'],
  ['Outfit', '900', 'Outfit-900.ttf'],
  ['Anton', '400', 'Anton-400.ttf'],
];

export const SCENES = [
  { from: 0, dur: 120, nom: 'INTRO', C: S1Intro },
  { from: 120, dur: 120, nom: 'MANIFESTE', C: S2Type },
  { from: 240, dur: 240, nom: 'COMPÉTENCES', C: S3Skills },
  { from: 480, dur: 180, nom: 'PARCOURS', C: S4Exp },
  { from: 660, dur: 120, nom: 'SIGNATURE', C: S5Code },
  { from: 780, dur: 120, nom: 'CONTACT', C: S6End },
];

// Couleur du HUD : claire sur fond sombre, sombre sur fond orange ou crème.
const CLAIR: [number, number][] = [
  [0, 112],
  [232, 476],
  [650, 788],
  [874, 900],
];

const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const clair = CLAIR.some(([a, b]) => f >= a && f < b);
  const c = clair ? C.creme : C.noir;
  const s = Math.floor(f / 60);
  const img = f % 60;
  const sc = SCENES.findIndex((x) => f >= x.from && f < x.from + x.dur);
  const coin = (st: React.CSSProperties) => <div style={{ position: 'absolute', width: 34, height: 34, ...st }} />;
  const b = `3px solid ${c}`;
  return (
    <AbsoluteFill style={{ color: c, fontFamily: 'Outfit', pointerEvents: 'none' }}>
      {coin({ left: 44, top: 44, borderLeft: b, borderTop: b })}
      {coin({ right: 44, top: 44, borderRight: b, borderTop: b })}
      {coin({ left: 44, bottom: 44, borderLeft: b, borderBottom: b })}
      {coin({ right: 44, bottom: 44, borderRight: b, borderBottom: b })}
      <div style={{ position: 'absolute', left: 96, top: 150, fontWeight: 700, fontSize: 26, letterSpacing: '0.28em' }}>
        CV <span style={{ opacity: 0.5 }}>/ MOTION</span>
      </div>
      <div style={{ position: 'absolute', right: 96, top: 150, fontFamily: 'DejaVu Sans Mono', fontSize: 26, display: 'flex', gap: 14, alignItems: 'center' }}>
        <span style={{ width: 12, height: 12, borderRadius: 6, background: C.orange, opacity: Math.floor(f / 30) % 2 ? 0.35 : 1 }} />
        00:{String(s).padStart(2, '0')}:{String(img).padStart(2, '0')}
      </div>
      <div style={{ position: 'absolute', left: 96, right: 96, bottom: 150, display: 'flex', alignItems: 'center', gap: 22, fontSize: 24, fontWeight: 700, letterSpacing: '0.22em' }}>
        <span>
          0{sc + 1} <span style={{ opacity: 0.5 }}>{SCENES[sc].nom}</span>
        </span>
        <div style={{ flex: 1, height: 3, background: clair ? 'rgba(244,239,230,0.2)' : 'rgba(13,13,18,0.18)', borderRadius: 2 }}>
          <div style={{ width: `${(f / 899) * 100}%`, height: '100%', background: c, borderRadius: 2 }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile(`grain${Math.floor(f / 2) % 6}.png`)})`,
        backgroundSize: '1080px 1920px',
        mixBlendMode: 'overlay',
        opacity: 0.16,
        pointerEvents: 'none',
      }}
    />
  );
};

export const CvMotion: React.FC = () => {
  const [handle] = useState(() => delayRender('polices'));
  const [pret, setPret] = useState(false);
  useEffect(() => {
    Promise.all(
      POLICES.map(([fam, w, file]) => new FontFace(fam, `url(${staticFile(`fonts/${file}`)})`, { weight: w }).load().then((ff) => document.fonts.add(ff))),
    )
      .then(() => document.fonts.ready)
      .then(() => setPret(true))
      .catch((e) => {
        console.error(e);
        setPret(true);
      });
  }, []);
  useEffect(() => {
    if (pret) continueRender(handle);
  }, [pret, handle]);
  return (
    <AbsoluteFill style={{ background: C.noir }}>
      {pret &&
        SCENES.map(({ from, dur, C: Scene }) => (
          <Sequence key={from} from={from} durationInFrames={dur} premountFor={0}>
            <Scene />
          </Sequence>
        ))}
      {pret && <Hud />}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.28))', pointerEvents: 'none' }} />
      <Grain />
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
