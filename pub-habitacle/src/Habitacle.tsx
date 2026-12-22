import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Html5Audio as Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { E, lerp, spr } from './lib';
import { Reveal } from './ui';
import D from './habitacle.json';
import P from './plans.json';

// Pub « Habitacle » : plans 3D Cycles (scene3d/) + bulles de dialogue, étiquettes et carton final.
const L = D.lignes;
export const DUREE = D.duree;
const quand = (i: number, mot: string) => L[i].a + (L[i].b - L[i].a) * (L[i].texte.indexOf(mot) / L[i].texte.length);
const plan = (n: string) => P.plans.find((p) => p.nom === n)!;
const FIN = plan('STUDIO').a;
const K = { rouge: '#E5321F', encre: '#121216', blanc: '#FFFFFF' };
const POLICES: [string, string, string][] = [['Outfit', '400', 'Outfit-400.ttf'], ['Outfit', '700', 'Outfit-700.ttf'], ['Outfit', '800', 'Outfit-800.ttf'], ['Outfit', '900', 'Outfit-900.ttf']];
const PERSO = {
  A: { fond: K.blanc, txt: K.encre, gauche: true },
  B: { fond: K.rouge, txt: K.blanc, gauche: false },
};

const Bulle: React.FC<{ f: number; i: number }> = ({ f, i }) => {
  const l = L[i], p = PERSO[l.qui as 'A' | 'B'];
  const debut = l.a - 6, fin = Math.min(l.b + 26, L[i + 1].a - 8);
  if (f < debut || f > fin + 8) return null;
  const s = spr(f, debut, { damping: 14 }), q = lerp(f, fin, fin + 7, 0, 1, E.in);
  let pos = 0;
  return (
    <div style={{ position: 'absolute', top: 250, left: 60, right: 60, display: 'flex', justifyContent: p.gauche ? 'flex-start' : 'flex-end', opacity: Math.min(1, s) * (1 - q), transform: `translateY(${(1 - s) * 50 - q * 40}px) scale(${0.9 + 0.1 * s})`, transformOrigin: p.gauche ? 'left bottom' : 'right bottom' }}>
      <div style={{ maxWidth: 860, background: p.fond, color: p.txt, borderRadius: p.gauche ? '46px 46px 46px 10px' : '46px 46px 10px 46px', padding: '26px 42px 32px', fontFamily: 'Outfit', fontSize: 62, fontWeight: 800, lineHeight: 1.12, letterSpacing: -1, boxShadow: '0 30px 80px rgba(0,0,0,0.5)' }}>
        {l.texte.split(' ').map((m, k) => {
          const t = l.a + ((l.b - l.a) * pos) / l.texte.length - 2;
          pos += m.length + 1;
          return <span key={k} style={{ opacity: lerp(f, t, t + 5, 0.3, 1) }}>{m} </span>;
        })}
      </div>
    </div>
  );
};

// Étiquette reliée à un point de l'image : point qui pulse, trait qui se trace, pastille.
const Etiquette: React.FC<{ f: number; a: number; b: number; x: number; y: number; tx: number; ty: number; txt: string }> = ({ f, a, b, x, y, tx, ty, txt }) => {
  if (f < a || f > b) return null;
  const s = spr(f, a, { damping: 13 }), t = lerp(f, a + 3, a + 16, 0, 1, E.out), c = spr(f, a + 9, { damping: 13 }), q = lerp(f, b - 8, b, 1, 0, E.in), onde = ((f - a) % 50) / 50;
  return (
    <div style={{ opacity: q }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <circle cx={x} cy={y} r={14 + 40 * onde} fill="none" stroke="#fff" strokeWidth={4} opacity={(1 - onde) * 0.8} />
        <line x1={x} y1={y} x2={x + (tx - x) * t} y2={y + (ty - y) * t} stroke="#fff" strokeWidth={5} strokeLinecap="round" />
        <circle cx={x} cy={y} r={13 * s} fill="#fff" />
      </svg>
      <div style={{ position: 'absolute', left: tx, top: ty, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * c})`, opacity: Math.min(1, c), background: K.blanc, color: K.encre, fontFamily: 'Outfit', fontWeight: 800, fontSize: 46, padding: '14px 34px 18px', borderRadius: 50, whiteSpace: 'nowrap', boxShadow: '0 20px 50px rgba(0,0,0,0.45)' }}>{txt}</div>
    </div>
  );
};

const Carton: React.FC = () => {
  const f = useCurrentFrame(), titre = quand(11, 'un hab') - FIN - 6, lien = quand(11, 'Le lien') - FIN - 4;
  const cta = spr(f, lien, { damping: 11 }), pulse = 1 + 0.028 * Math.sin(Math.max(0, f - lien - 26) * 0.17);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,7,8,0.75) 0%, rgba(8,7,8,0) 38%, rgba(8,7,8,0) 62%, rgba(8,7,8,0.85) 100%)' }} />
      <div style={{ position: 'absolute', top: 268, left: 40, right: 40, textAlign: 'center', fontFamily: 'Outfit', fontWeight: 900, fontSize: 148, lineHeight: 0.98, letterSpacing: -6, color: K.blanc }}>
        <div><Reveal f={f} at={titre}>Un habitacle</Reveal></div>
        <div><Reveal f={f} at={titre + 10}><span style={{ color: '#FF5A45' }}>enfin rangé.</span></Reveal></div>
      </div>
      <div style={{ position: 'absolute', left: 190, top: 1370, width: 700, height: 140, borderRadius: 70, background: K.rouge, color: K.blanc, fontFamily: 'Outfit', fontWeight: 900, fontSize: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 80px rgba(229,50,31,0.45)', opacity: Math.min(1, cta), transform: `scale(${(0.6 + 0.4 * cta) * pulse})` }}>Lien en bio 👆</div>
    </AbsoluteFill>
  );
};

export const PubHabitacle: React.FC = () => {
  const f = useCurrentFrame();
  const [handle] = useState(() => delayRender('polices'));
  const [pret, setPret] = useState(false);
  useEffect(() => {
    Promise.all(POLICES.map(([fam, w, file]) => new FontFace(fam, `url(${staticFile(`fonts/${file}`)})`, { weight: w }).load().then((ff) => document.fonts.add(ff))))
      .then(() => document.fonts.ready)
      .then(() => setPret(true));
  }, []);
  useEffect(() => {
    if (pret) continueRender(handle);
  }, [pret, handle]);
  const b2 = plan('B2'), b4 = plan('B4');
  return (
    <AbsoluteFill style={{ background: '#08070a' }}>
      {pret && (
        <>
          {P.plans.map((p) => (
            <Sequence key={p.nom} from={p.a} durationInFrames={p.b - p.a} premountFor={0}>
              <OffthreadVideo muted src={staticFile(`nuit/${p.nom}.mp4`)} style={{ width: 1080, height: 1920 }} />
            </Sequence>
          ))}
          <Etiquette f={f} a={b2.a + 34} b={b2.b - 2} x={560} y={1010} tx={600} ty={1330} txt="Le trou est bouché" />
          <Etiquette f={f} a={quand(7, 'téléphone') + 34} b={b4.b - 4} x={690} y={1180} tx={760} ty={1420} txt="Téléphone" />
          <Etiquette f={f} a={quand(7, 'les mouchoirs') - 4} b={b4.b - 4} x={320} y={640} tx={330} ty={520} txt="Mouchoirs" />
          <Sequence from={FIN} durationInFrames={D.duree - FIN} premountFor={0}><Carton /></Sequence>
          {L.slice(0, 11).map((_, i) => <Bulle key={i} f={f} i={i} />)}
        </>
      )}
      <AbsoluteFill style={{ mixBlendMode: 'overlay', opacity: 0.12 }}><Img src={staticFile(`grain${Math.floor(f / 2) % 6}.png`)} style={{ width: 1080, height: 1920 }} /></AbsoluteFill>
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
