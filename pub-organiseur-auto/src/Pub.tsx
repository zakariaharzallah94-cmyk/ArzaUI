import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Easing, Html5Audio as Audio, Img, Sequence, continueRender, delayRender, interpolate, spring,
  staticFile, useCurrentFrame,
} from 'remotion';
import { noise2D } from '@remotion/noise';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const DUREE = 570;

let ROUGE = '#E0312B';
const TITRE = 'MB';
const TEXTE = 'TTS';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const doux = (f: number, dur = 7) => (f < 0 ? 0 : spring({ frame: f, fps: FPS, config: { damping: 200 }, durationInFrames: dur }));
const pop = (f: number) => (f < 0 ? 0 : spring({ frame: f, fps: FPS, config: { damping: 11, stiffness: 190, mass: 0.6 } }));

type Mot = { t: string; k?: boolean };
const L = (s: string): Mot[] => s.split(' ').map((t) => (t.startsWith('*') ? { t: t.replace(/\*/g, ''), k: true } : { t }));

// Photo plein cadre : coup de zoom à l'entrée, poussée lente, tremblé caméra à l'épaule pour la galère.
const Photo: React.FC<{
  src: string; dur: number; z: [number, number]; o?: [number, number]; triste?: boolean; tremble?: number; lum?: number; children?: React.ReactNode;
}> = ({ src, dur, z, o = [50, 50], triste, tremble = 0, lum = 1, children }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, dur], z, clamp) * (1 + 0.07 * (1 - doux(f)));
  const tx = tremble * noise2D(`x${src}`, f * 0.08, 0);
  const ty = tremble * noise2D(`y${src}`, 0, f * 0.08);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${s})`, transformOrigin: `${o[0]}% ${o[1]}%` }}>
        <Img
          src={staticFile(src)}
          style={{ width: W, height: H, filter: triste ? `saturate(0.76) contrast(1.04) brightness(${1.08 * lum})` : `saturate(1.12) contrast(1.04) brightness(${1.04 * lum})` }}
        />
        {children}
      </AbsoluteFill>
      <Voiles />
    </AbsoluteFill>
  );
};

const Voiles: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.36) 100%)' }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.2) 26%, rgba(0,0,0,0) 40%)' }} />
  </>
);

// Gros titre mot par mot, mot-clé sur une pastille rouge (rappel du passepoil du produit).
const Titre: React.FC<{ lignes: Mot[][]; y?: number; taille?: number; pas?: number; sombre?: boolean; debut?: number }> = ({
  lignes, y = 330, taille = 96, pas = 3, sombre, debut = 2,
}) => {
  const f = useCurrentFrame();
  let i = 0;
  const n = Math.max(...lignes.map((l) => l.map((m) => m.t).join(' ').length));
  return (
    <div style={{ position: 'absolute', top: y, left: 48, right: 48, fontFamily: TITRE, fontSize: Math.min(taille, Math.floor(1640 / n)), lineHeight: 1.1, color: 'white' }}>
      {lignes.map((l, li) => (
        <div key={li} style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 0.25em', marginTop: li ? 12 : 0 }}>
          {l.map((m, mi) => {
            const p = pop(f - debut - pas * i++);
            const base: React.CSSProperties = {
              display: 'inline-block', transform: `translateY(${(1 - p) * 36}px) scale(${0.45 + 0.55 * p})`, opacity: Math.min(1, p * 2.5),
            };
            return m.k ? (
              <span key={mi} style={{ ...base, background: ROUGE, borderRadius: 20, padding: '0.02em 0.24em 0.06em', boxShadow: '0 12px 30px rgba(0,0,0,0.35)' }}>
                {m.t}
              </span>
            ) : (
              <span
                key={mi}
                style={{
                  ...base, color: sombre ? '#111' : '#fff', WebkitTextStroke: sombre ? '0px' : '15px #000', paintOrder: 'stroke fill',
                  textShadow: sombre ? 'none' : '0 8px 26px rgba(0,0,0,0.45)',
                }}
              >
                {m.t}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const Badge: React.FC<{ avec?: boolean; debut?: number }> = ({ avec, debut = 1 }) => {
  const p = pop(useCurrentFrame() - debut);
  return (
    <div style={{ position: 'absolute', top: 228, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          transform: `scale(${p})`, fontFamily: TEXTE, fontSize: 40, letterSpacing: 3, padding: '10px 28px 12px', borderRadius: 999,
          color: avec ? '#111' : '#fff', background: avec ? '#fff' : 'rgba(18,18,18,0.85)', border: `4px solid ${avec ? '#fff' : ROUGE}`,
          boxShadow: '0 10px 26px rgba(0,0,0,0.35)',
        }}
      >
        {avec ? '✅ AVEC' : '❌ SANS'}
      </div>
    </div>
  );
};

const Cercle: React.FC<{ x: number; y: number; r: number; at: number }> = ({ x, y, r, at }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 9], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      <ellipse cx={x} cy={y} rx={r * 1.12} ry={r} fill="none" stroke={ROUGE} strokeWidth={11} strokeLinecap="round" pathLength={1}
        strokeDasharray="1" strokeDashoffset={1 - p} transform={`rotate(-100 ${x} ${y})`} style={{ filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.6))' }} />
    </svg>
  );
};

const Fleche: React.FC<{ d: number[]; at: number; dur?: number; c?: string }> = ({ d: [x0, y0, cx, cy, x1, y1], at, dur = 12, c = '#fff' }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const a = Math.atan2(y1 - cy, x1 - cx);
  const pt = (da: number) => `${x1 - 40 * Math.cos(a - da)},${y1 - 40 * Math.sin(a - da)}`;
  const tete = interpolate(f, [at + dur - 3, at + dur + 2], [0, 1], clamp);
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.7))' }}>
      <path d={`M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`} fill="none" stroke={c} strokeWidth={11} strokeLinecap="round" pathLength={1}
        strokeDasharray="1" strokeDashoffset={1 - p} />
      <polyline points={`${pt(0.55)} ${x1},${y1} ${pt(-0.55)}`} fill="none" stroke={c} strokeWidth={11} strokeLinecap="round"
        strokeLinejoin="round" opacity={tete} />
    </svg>
  );
};

const Etiquette: React.FC<{ x: number; y: number; t: string; at: number; o?: number }> = ({ x, y, t, at, o = 1 }) => {
  const p = pop(useCurrentFrame() - at);
  const w = t.length * 23 + 64;
  const cx = Math.min(Math.max(x, 50 + w / 2), 885 - w / 2);
  return (
    <div
      style={{
        position: 'absolute', left: cx, top: y, transform: `translateX(-50%) scale(${p})`, opacity: o, whiteSpace: 'nowrap',
        fontFamily: TEXTE, fontSize: 40, color: '#111', background: '#fff', padding: '12px 30px 14px', borderRadius: 999,
        boxShadow: '0 12px 30px rgba(0,0,0,0.45)', borderBottom: `6px solid ${ROUGE}`,
      }}
    >
      {t}
    </div>
  );
};

// Révélation : fond studio blanc qui s'ouvre en cercle, le produit arrive en rebond.
const Revelation: React.FC<{ titre: string; sous: string }> = ({ titre, sous }) => {
  const f = useCurrentFrame();
  const r = interpolate(f, [0, 10], [0, 125], { ...clamp, easing: Easing.out(Easing.cubic) });
  const p = pop(f - 5);
  const flotte = Math.sin(f / 9) * 7;
  return (
    <AbsoluteFill style={{ clipPath: `circle(${r}% at 50% 58%)`, background: 'radial-gradient(circle at 50% 56%, #ffffff 0%, #f2f1ef 52%, #d6d3ce 100%)' }}>
      <div style={{ position: 'absolute', left: 190, top: 1470, width: 700, height: 70, borderRadius: '50%', background: 'rgba(0,0,0,0.28)', filter: 'blur(26px)', transform: `scale(${0.5 + 0.5 * p})` }} />
      <Img
        src={staticFile('produit.jpg')}
        style={{ position: 'absolute', left: 70, top: 770, width: 940, mixBlendMode: 'multiply', transform: `translateY(${flotte}px) scale(${0.55 + 0.45 * p}) rotate(${(1 - p) * -9}deg)` }}
      />
      <Sequence from={4} layout="none">
        <Titre lignes={[L(titre)]} y={380} taille={104} sombre />
      </Sequence>
      <Sequence from={16} layout="none">
        <SousTitre t={sous} />
      </Sequence>
    </AbsoluteFill>
  );
};

const SousTitre: React.FC<{ t: string }> = ({ t }) => {
  const p = doux(useCurrentFrame(), 10);
  return (
    <div style={{ position: 'absolute', top: 540, left: 0, right: 0, textAlign: 'center', fontFamily: TEXTE, fontSize: 46, color: '#3a3a3a', opacity: p, transform: `translateY(${(1 - p) * 20}px)`, letterSpacing: 1 }}>
      {t}
    </div>
  );
};

// Visite guidée des 4 détails : la caméra glisse d'un détail à l'autre, une étiquette sous chacun.
const DETAILS = [
  { x: 506, y: 907, t: 'SUPPORT TÉLÉPHONE' },
  { x: 675, y: 893, t: 'DOUBLE PORTE-GOBELET' },
  { x: 823, y: 837, t: 'BOÎTE À MOUCHOIRS' },
  { x: 717, y: 1202, t: 'POCHE LATÉRALE' },
];
const DEBUTS = [8, 30, 52, 74];

const Visite: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 8, 24, 30, 46, 52, 68, 74], [0, 1, 1, 2, 2, 3, 3, 4], clamp);
  const pts = [{ x: 540, y: 1000 }, ...DETAILS];
  const i = Math.min(Math.floor(k), 3);
  const u = Easing.inOut(Easing.cubic)(k - i);
  const fx = pts[i].x + (pts[i + 1].x - pts[i].x) * u;
  const fy = pts[i].y + (pts[i + 1].y - pts[i].y) * u;
  const z = interpolate(k, [0, 1], [1.02, 1.34], clamp) * (1 + 0.06 * (1 - doux(f)));
  const tx = Math.min(0, Math.max(W - W * z, 540 - fx * z));
  const ty = Math.min(0, Math.max(H - H * z, 1000 - fy * z));
  const actif = Math.round(k);
  const net = 1 - Math.min(1, Math.abs(k - actif) * 5);
  const d = actif >= 1 ? DETAILS[actif - 1] : null;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${z})`, transformOrigin: '0 0' }}>
        <Img src={staticFile('s3.jpg')} style={{ width: W, height: H, filter: 'saturate(1.12) contrast(1.04) brightness(1.03)' }} />
      </AbsoluteFill>
      <Voiles />
      {d && (
        <>
          <Point x={d.x * z + tx} y={d.y * z + ty} at={DEBUTS[actif - 1]} o={net} />
          <Etiquette x={d.x * z + tx} y={d.y * z + ty + 70} t={d.t} at={DEBUTS[actif - 1]} o={net} />
        </>
      )}
    </AbsoluteFill>
  );
};

const Point: React.FC<{ x: number; y: number; at: number; o: number }> = ({ x, y, at, o }) => {
  const f = useCurrentFrame();
  const p = pop(f - at);
  const onde = ((f - at) % 20) / 20;
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: o }}>
      <div style={{ position: 'absolute', left: -60, top: -60, width: 120, height: 120, borderRadius: '50%', border: '5px solid #fff', transform: `scale(${0.4 + onde})`, opacity: 1 - onde }} />
      <div style={{ position: 'absolute', left: -15, top: -15, width: 30, height: 30, borderRadius: '50%', background: '#fff', border: `6px solid ${ROUGE}`, transform: `scale(${p})` }} />
    </div>
  );
};

const AppelAction: React.FC<{ t: string }> = ({ t }) => {
  const f = useCurrentFrame();
  const p = pop(f);
  const pulse = 1 + 0.035 * Math.sin(f / 4.5);
  const reflet = interpolate((f + 10) % 45, [0, 18], [-40, 140], clamp);
  return (
    <div style={{ position: 'absolute', top: 760, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          position: 'relative', overflow: 'hidden', transform: `scale(${p * pulse})`, fontFamily: TITRE, fontSize: 56, color: '#fff',
          background: ROUGE, padding: '22px 46px 26px', borderRadius: 999, boxShadow: '0 16px 40px rgba(224,49,43,0.45), 0 10px 26px rgba(0,0,0,0.5)',
        }}
      >
        {t}
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${reflet}%`, width: '22%', background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))', transform: 'skewX(-20deg)' }} />
      </div>
    </div>
  );
};

const Polices: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [h] = useState(() => delayRender('polices'));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    Promise.all([
      new FontFace(TITRE, `url(${staticFile('fonts/Montserrat-Black.otf')})`).load(),
      new FontFace(TEXTE, `url(${staticFile('fonts/TikTokSans-700.ttf')})`).load(),
    ]).then((fs) => {
      fs.forEach((x) => document.fonts.add(x));
      setOk(true);
      continueRender(h);
    });
  }, [h]);
  return ok ? <>{children}</> : null;
};

const Plan: React.FC<{ a: number; b: number; children: React.ReactNode }> = ({ a, b, children }) => (
  <Sequence from={a} durationInFrames={b - a}>
    {children}
  </Sequence>
);

// Une variante = les textes et l'ordre des 4 plans « sans » ; le montage et le son restent identiques (src/variantes.json).
export type Variante = {
  nom: string; probleme: { img: string; texte: string[] }[]; solution: string; sous: string; poche: string[]; etiquette: string;
  tombe: string[]; portee: string[]; fin: string[]; cta: string; accent?: string; voix?: string[]; audio?: string;
};
const REGLAGE: Record<string, { o: [number, number]; tremble: number; lum: number }> = {
  'p1.jpg': { o: [50, 44], tremble: 5, lum: 1.15 }, 'p2.jpg': { o: [45, 55], tremble: 6, lum: 1.2 },
  'p3.jpg': { o: [58, 45], tremble: 7, lum: 1.12 }, 'p4.jpg': { o: [42, 52], tremble: 4, lum: 1.5 },
};
const CRENEAUX: { a: number; b: number; z: [number, number] }[] = [
  { a: 0, b: 48, z: [1.1, 1.24] }, { a: 48, b: 96, z: [1.06, 1.15] }, { a: 96, b: 150, z: [1.04, 1.13] }, { a: 150, b: 214, z: [1.05, 1.26] },
];

export const Pub: React.FC<Variante> = (v) => {
  ROUGE = v.accent ?? '#E0312B';
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Polices>
        {v.probleme.slice(0, 4).map((p, k) => {
          const { a, b, z } = CRENEAUX[k];
          const r = REGLAGE[p.img] ?? { o: [50, 50], tremble: 5, lum: 1.15 };
          return (
            <Plan key={k} a={a} b={b}>
              <Photo src={p.img} dur={b - a} z={z} o={r.o} triste tremble={r.tremble} lum={r.lum}>
                {p.img === 'p1.jpg' && <Cercle x={541} y={843} r={62} at={6} />}
              </Photo>
              <Titre lignes={p.texte.map(L)} {...(k === 0 ? { debut: -9, pas: 2 } : {})} />
            </Plan>
          );
        })}
        <Plan a={0} b={204}>
          <Badge debut={-12} />
        </Plan>
        <Plan a={204} b={264}>
          <Revelation titre={v.solution} sous={v.sous} />
        </Plan>
        <Plan a={258} b={306}>
          <Photo src="s1.jpg" dur={48} z={[1.03, 1.1]} o={[40, 58]}>
            <Fleche d={[250, 1330, 250, 1150, 440, 1110]} at={8} />
          </Photo>
          <Titre lignes={v.poche.map(L)} />
          <Etiquette x={300} y={1400} t={v.etiquette} at={14} />
        </Plan>
        <Plan a={306} b={363}>
          <Photo src="s2.jpg" dur={57} z={[1.04, 1.12]} o={[38, 56]}>
            <Fleche d={[355, 1015, 250, 1090, 400, 1150]} at={8} dur={10} />
          </Photo>
          <Titre lignes={v.tombe.map(L)} pas={4} taille={86} />
        </Plan>
        <Plan a={363} b={456}>
          <Visite />
          <Titre lignes={v.portee.map(L)} />
        </Plan>
        <Plan a={456} b={DUREE}>
          <Photo src="s4.jpg" dur={DUREE - 456} z={[1.02, 1.1]} o={[40, 70]} lum={1.3} />
          <Titre lignes={v.fin.map(L)} pas={7} y={300} />
          <Sequence from={40} layout="none">
            <AppelAction t={v.cta} />
          </Sequence>
        </Plan>
        <Plan a={204} b={DUREE}>
          <Badge avec />
        </Plan>
      </Polices>
      <Audio src={staticFile(v.audio ?? 'mix.wav')} />
    </AbsoluteFill>
  );
};
