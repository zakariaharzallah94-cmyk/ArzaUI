import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Html5Audio as Audio, Img, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { C, E, lerp, spr } from './lib';
import { Full, Reveal, Svg } from './ui';

// Pub motion design de l'organiseur de console : 20 s, 60 i/s. Les instants suivent la voix (public/voix.wav).
const POLICES: [string, string, string][] = [
  ['Outfit', '700', 'Outfit-700.ttf'],
  ['Outfit', '800', 'Outfit-800.ttf'],
  ['Outfit', '900', 'Outfit-900.ttf'],
  ['Anton', '400', 'Anton-400.ttf'],
];
const ROUGE = '#E0312B';
const OR = '#E8B04A';
const chute = (f: number, a: number, d: number, y0: number, y1: number) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (f - a) / d)) ** 2;

const Titre: React.FC<{ f: number; at: number; out?: number; l1: string; l2?: string; cle?: string; y?: number; c?: string; taille?: number }> = ({
  f, at, out, l1, l2, cle, y = 300, c = C.noir, taille = 150,
}) => (
  <div style={{ position: 'absolute', top: y, left: 70, right: 70, fontFamily: 'Anton', fontSize: taille, lineHeight: 1.08, color: c, textAlign: 'center' }}>
    <div><Reveal f={f} at={at} out={out}>{l1}</Reveal></div>
    {l2 && (
      <div style={{ marginTop: 10 }}>
        <Reveal f={f} at={at + 5} out={out}>
          {l2}
          {cle && <span style={{ background: C.orange, color: C.noir, borderRadius: 22, padding: '0 0.18em', marginLeft: '0.22em' }}>{cle}</span>}
        </Reveal>
      </div>
    )}
  </div>
);

// Coupe du siège et de la console : le fameux trou entre les deux.
const SIEGE = { x: 90, w: 380, y: 980 };
const TROU = { x: 470, w: 110 };
const CONSOLE = { x: 580, w: 410, y: 1080 };
const SOL = 1560;
const Coupe: React.FC<{ f: number; legende?: number }> = ({ f, legende = 0 }) => (
  <Svg>
    <defs>
      <linearGradient id="trou" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2b2b33" />
        <stop offset="1" stopColor="#050507" />
      </linearGradient>
    </defs>
    <rect x={TROU.x - 10} y={SIEGE.y + 40} width={TROU.w + 20} height={SOL - SIEGE.y - 40} fill="url(#trou)" />
    <rect x={SIEGE.x} y={SIEGE.y} width={SIEGE.w} height={SOL - SIEGE.y} rx={46} fill="#1C1C24" />
    <rect x={SIEGE.x + 26} y={SIEGE.y + 26} width={SIEGE.w - 52} height={150} rx={30} fill="none" stroke="#3a3a46" strokeWidth={4} strokeDasharray="14 12" />
    <rect x={CONSOLE.x} y={CONSOLE.y} width={CONSOLE.w} height={SOL - CONSOLE.y} rx={34} fill="#2A2A35" />
    <rect x={CONSOLE.x + 60} y={CONSOLE.y + 40} width={130} height={60} rx={30} fill="#1C1C24" />
    <rect x={CONSOLE.x + 220} y={CONSOLE.y + 40} width={130} height={60} rx={30} fill="#1C1C24" />
    <rect x={60} y={SOL} width={960} height={10} rx={5} fill={C.noir} opacity={0.85} />
    <g opacity={legende} fontFamily="Outfit" fontWeight={800} fontSize={30} letterSpacing="0.22em" fill={C.gris} textAnchor="middle">
      <text x={SIEGE.x + SIEGE.w / 2} y={SOL + 70}>SIÈGE</text>
      <text x={CONSOLE.x + CONSOLE.w / 2} y={SOL + 70}>CONSOLE</text>
    </g>
  </Svg>
);
const clipTrou = (id: string, haut = SIEGE.y) => (
  <clipPath id={id}>
    <rect x={0} y={0} width={1080} height={haut} />
    <rect x={TROU.x} y={0} width={TROU.w} height={SOL} />
  </clipPath>
);

const Telephone: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x={-80} y={-13} width={160} height={26} rx={10} fill="#111" />
    <rect x={-72} y={-13} width={144} height={7} rx={3} fill={C.bleu} opacity={0.9} />
  </g>
);
const Piece: React.FC<{ x: number; y: number; r?: number; s?: number }> = ({ x, y, r = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s} 1)`}>
    <circle r={40} fill={OR} />
    <circle r={29} fill="none" stroke="#B9832A" strokeWidth={5} />
  </g>
);
const Cle: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`} fill="#C9CCD6">
    <circle cx={-50} r={30} />
    <circle cx={-50} r={12} fill={C.noir} />
    <rect x={-24} y={-9} width={110} height={18} rx={4} />
    <rect x={60} y={6} width={12} height={22} />
    <rect x={40} y={6} width={12} height={16} />
  </g>
);
const Carte: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x={-78} y={-50} width={156} height={100} rx={12} fill={C.bleu} />
    <rect x={-60} y={-28} width={34} height={26} rx={5} fill={OR} />
    <rect x={-60} y={18} width={110} height={10} rx={5} fill="#ffffff" opacity={0.6} />
  </g>
);

// 1. Le téléphone glisse du siège et tombe dans le trou.
const S1: React.FC = () => {
  const f = useCurrentFrame();
  const glisse = lerp(f, 18, 72, 0, 1, E.in);
  const bascule = lerp(f, 70, 86, 0, 1, E.in);
  const x = 200 + glisse * 255 + bascule * 70;
  const y = f < 86 ? SIEGE.y - 13 + bascule * 30 : chute(f, 86, 26, SIEGE.y + 17, SOL - 80);
  const r = bascule * 82;
  const choc = f >= 112 ? Math.exp(-(f - 112) / 5) * Math.sin((f - 112) * 1.9) * 14 : 0;
  const ouvre = lerp(f, 176, 200, 0, 1, E.inOut);
  return (
    <Full style={{ background: C.creme, transform: `translate(${choc}px, ${choc * 0.6}px)` }}>
      <Coupe f={f} legende={lerp(f, 10, 30, 0, 1)} />
      <Svg>
        <defs>{clipTrou('c1')}</defs>
        <g clipPath="url(#c1)" opacity={f > 100 ? lerp(f, 100, 112, 1, 0.35) : 1}>
          <Telephone x={x} y={y} r={r} />
        </g>
        <g opacity={lerp(f, 116, 126, 0, 1)}>
          <path d={`M 700 860 Q 600 880 ${TROU.x + TROU.w / 2 + 14} ${SIEGE.y + 70}`} fill="none" stroke={C.orange} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - lerp(f, 116, 134, 0, 1)} />
          <text x={720} y={850} fontFamily="Anton" fontSize={64} fill={C.orange}>LE TROU</text>
        </g>
        <rect x={TROU.x - (TROU.x) * ouvre} y={(SIEGE.y + 40) * (1 - ouvre)} width={TROU.w + (1080 - TROU.w) * ouvre} height={SOL + 360 * ouvre} fill={C.noir} opacity={ouvre > 0 ? 1 : 0} />
      </Svg>
      <Titre f={f} at={6} out={84} l1="TON TÉLÉPHONE" l2="GLISSE…" />
      <Titre f={f} at={94} out={172} l1="ET FINIT SOUS" l2="LE" cle="SIÈGE." />
    </Full>
  );
};

// 2. Tout y passe : clés, carte, pièces.
const S2: React.FC = () => {
  const f = useCurrentFrame();
  const fente = 1300;
  const objets = [
    { t: 10, x: 520, k: 'cle' },
    { t: 30, x: 560, k: 'carte' },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ t: 63 + i * 7, x: 500 + ((i * 37) % 90), k: 'piece' })),
  ];
  const ouvre = lerp(f, 178, 208, 0, 1, E.in);
  return (
    <Full style={{ background: C.noir }}>
      <Svg>
        <defs>
          <clipPath id="c2">
            <rect x={0} y={0} width={1080} height={fente} />
            <rect x={470} y={0} width={140} height={1800} />
          </clipPath>
          <linearGradient id="f2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#24242c" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
        </defs>
        <rect x={470} y={fente} width={140} height={420} fill="url(#f2)" />
        <rect x={120} y={fente - 8} width={350} height={16} rx={8} fill="#2A2A35" />
        <rect x={610} y={fente - 8} width={350} height={16} rx={8} fill="#2A2A35" />
        <g clipPath="url(#c2)">
          {objets.map((o, i) => {
            if (f < o.t) return null;
            const y = chute(f, o.t, 40, 640, fente + 330);
            const r = (f - o.t) * (i % 2 ? 7 : -6);
            const op = y > fente ? lerp(y, fente, fente + 300, 1, 0.1) : 1;
            return (
              <g key={i} opacity={op}>
                {o.k === 'cle' ? <Cle x={o.x} y={y} r={r} /> : o.k === 'carte' ? <Carte x={o.x} y={y} r={r} /> : <Piece x={o.x} y={y} r={r} s={Math.cos((f - o.t) / 4)} />}
              </g>
            );
          })}
        </g>
        <circle cx={540} cy={fente + 40} r={ouvre * 1500} fill={C.orange} />
      </Svg>
      <Titre f={f} at={0} out={56} l1="EN PLEINE" l2="ROUTE !" c={C.creme} />
      <Titre f={f} at={62} out={170} l1="SANS PARLER" l2="DES" cle="PIÈCES." c={C.creme} />
    </Full>
  );
};

// 3. La solution : le vrai produit tombe sur fond orange.
const S3: React.FC = () => {
  const f = useCurrentFrame();
  const p = spr(f, 6, { damping: 11, stiffness: 140 });
  const balaye = lerp(f, 30, 62, -40, 140, E.inOut);
  const mots = 'LA SOLUTION ?'.split(' ');
  return (
    <Full style={{ background: C.orange }}>
      <div style={{ position: 'absolute', top: 330, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 34, fontFamily: 'Anton', fontSize: 180, color: C.noir }}>
        {mots.map((m, i) => {
          const s = spr(f, 2 + i * 6, { damping: 10 });
          return <span key={i} style={{ display: 'inline-block', transform: `translateY(${(1 - s) * 80}px) scale(${0.4 + 0.6 * s})`, opacity: Math.min(1, s * 3) }}>{m}</span>;
        })}
      </div>
      <div style={{ position: 'absolute', left: 190, top: 1470, width: 700, height: 70, borderRadius: '50%', background: 'rgba(0,0,0,0.35)', filter: 'blur(24px)', transform: `scale(${0.3 + 0.7 * p})` }} />
      <div style={{ position: 'absolute', left: 60, top: 760, width: 960, transform: `translateY(${(1 - p) * -900}px) rotate(${(1 - p) * -10}deg)` }}>
        <Img src={staticFile('produit.png')} style={{ width: 960, display: 'block' }} />
        <div style={{
          position: 'absolute', inset: 0, WebkitMaskImage: `url(${staticFile('produit.png')})`, WebkitMaskSize: '100% 100%',
          background: `linear-gradient(105deg, transparent ${balaye - 18}%, rgba(255,255,255,0.55) ${balaye}%, transparent ${balaye + 18}%)`,
        }} />
      </div>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const w = lerp(f, 76 + (i % 2) * 4, 92, 0, 1, E.inOut);
        return <div key={i} style={{ position: 'absolute', top: i * 320, height: 322, width: `${w * 100}%`, [i % 2 ? 'right' : 'left']: 0, background: C.creme }} />;
      })}
    </Full>
  );
};

// 4. La poche bouche le trou ; ce qui tombe atterrit dedans.
const S4: React.FC = () => {
  const f = useCurrentFrame();
  const p = spr(f, 4, { damping: 13, stiffness: 150 });
  const dy = (1 - p) * -760;
  const bord = 1010;
  const atterrit = (t: number, d: number) => (f < t + d ? chute(f, t, d, 520, bord) : bord - Math.exp(-(f - t - d) / 4) * Math.abs(Math.sin((f - t - d) / 2.2)) * 40);
  const ligne = lerp(f, 204, 216, 0, 1, E.inOut);
  const plein = lerp(f, 214, 226, 0, 1, E.in);
  return (
    <Full style={{ background: C.creme }}>
      <Coupe f={f} legende={1} />
      <Svg>
        <defs>{clipTrou('c4', 2000)}</defs>
        <g transform={`translate(0 ${dy})`}>
          <rect x={CONSOLE.x - 30} y={CONSOLE.y - 130} width={CONSOLE.w + 30} height={140} rx={30} fill="#111" />
          <rect x={CONSOLE.x - 30} y={CONSOLE.y - 22} width={CONSOLE.w + 30} height={12} fill={ROUGE} />
          <path d={`M ${TROU.x + 2} ${CONSOLE.y - 110} h ${TROU.w - 4} v 470 q 0 30 -30 30 h ${-(TROU.w - 64)} q -30 0 -30 -30 z`} fill="#111" stroke={ROUGE} strokeWidth={8} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M ${TROU.x + 10} ${CONSOLE.y - 40 + i * 70} l 45 35 l 45 -35`} fill="none" stroke="#2c2c34" strokeWidth={4} />
          ))}
        </g>
        {f >= 100 && <Piece x={526} y={atterrit(100, 34)} r={(Math.min(f, 134) - 100) * 8} s={f < 134 ? Math.cos((f - 100) / 4) : 1} />}
        {f >= 146 && <Telephone x={530} y={atterrit(146, 32) - 40} r={f < 178 ? 90 + (f - 146) * 3 : 90} />}
        <rect x={540 - ligne * 540} y={960 - plein * 960} width={ligne * 1080} height={14 + plein * 1920} fill={C.noir} />
      </Svg>
      <Titre f={f} at={6} out={98} l1="IL BOUCHE" l2="LE" cle="TROU." />
      <Titre f={f} at={106} out={198} l1="TOUT CE QUI TOMBE" l2="FINIT DANS LA" cle="POCHE." taille={100} />
    </Full>
  );
};

// 5. Les 4 rangements du vrai produit.
const POINTS = [
  { at: 5, px: 491, py: 1042, lx: 300, ly: 1580, t: 'TÉLÉPHONE' },
  { at: 42, px: 579, py: 926, lx: 300, ly: 660, t: '2 GOBELETS' },
  { at: 72, px: 834, py: 816, lx: 800, ly: 660, t: 'MOUCHOIRS' },
  { at: 106, px: 765, py: 1268, lx: 790, ly: 1580, t: 'POCHE' },
];
const S5: React.FC = () => {
  const f = useCurrentFrame();
  const z = lerp(f, 0, 204, 1, 1.05, E.lin);
  const pastille = lerp(f, 180, 204, 0, 1, E.in);
  return (
    <Full style={{ background: C.noir }}>
      <div style={{ position: 'absolute', left: 50, top: 700, width: 980, transform: `scale(${z})`, opacity: lerp(f, 0, 8, 0, 1) }}>
        <Img src={staticFile('produit.png')} style={{ width: 980, display: 'block' }} />
      </div>
      <Svg>
        {POINTS.map((p, i) => {
          const tr = lerp(f, p.at, p.at + 14, 0, 1, E.out);
          const onde = ((f - p.at) % 40) / 40;
          return f < p.at ? null : (
            <g key={i}>
              <line x1={p.px} y1={p.py} x2={p.px + (p.lx - p.px) * tr} y2={p.py + (p.ly - p.py) * tr} stroke={C.creme} strokeWidth={4} />
              <circle cx={p.px} cy={p.py} r={14 * spr(f, p.at)} fill={C.orange} stroke={C.creme} strokeWidth={5} />
              <circle cx={p.px} cy={p.py} r={14 + onde * 40} fill="none" stroke={C.orange} strokeWidth={4} opacity={1 - onde} />
            </g>
          );
        })}
      </Svg>
      {POINTS.map((p, i) => {
        const s = spr(f, p.at + 10, { damping: 11 });
        return (
          <div key={i} style={{ position: 'absolute', left: p.lx, top: p.ly, transform: `translate(-50%, -50%) scale(${s})`, whiteSpace: 'nowrap', fontFamily: 'Outfit', fontWeight: 900, fontSize: 44, color: C.noir, background: C.creme, borderRadius: 999, padding: '14px 34px 16px', display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ width: 16, height: 16, borderRadius: 8, background: C.orange }} />
            {p.t}
          </div>
        );
      })}
      <Titre f={f} at={4} out={100} l1="4 EN 1" c={C.creme} taille={190} y={330} />
      <Titre f={f} at={110} l1="TOUT À PORTÉE" l2="DE" cle="MAIN." c={C.creme} taille={124} y={300} />
      <div style={{ position: 'absolute', left: 540 - pastille * 1400, top: 1750 - pastille * 1400, width: pastille * 2800, height: pastille * 2800, borderRadius: '50%', background: C.lime }} />
    </Full>
  );
};

// 6. Fin : trois mots, le produit, l'appel à l'action.
const S6: React.FC = () => {
  const f = useCurrentFrame();
  const flotte = Math.sin(f / 22) * 10;
  const cta = spr(f, 98, { damping: 10 });
  const pulse = 1 + 0.03 * Math.sin(f / 7);
  const reflet = ((f * 2.2) % 220) - 60;
  return (
    <Full style={{ background: C.lime }}>
      <div style={{ position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center', fontFamily: 'Anton', fontSize: 190, lineHeight: 1.04, color: C.noir }}>
        <div><Reveal f={f} at={5}>RANGÉ.</Reveal></div>
        <div><Reveal f={f} at={38}>PROPRE.</Reveal></div>
        <div style={{ marginTop: 34 }}><Reveal f={f} at={71}><span style={{ background: C.noir, color: C.lime, borderRadius: 26, padding: '0 0.16em' }}>ENFIN.</span></Reveal></div>
      </div>
      <div style={{ position: 'absolute', left: 160, top: 980 + flotte, width: 760, opacity: lerp(f, 20, 34, 0, 1), transform: `scale(${0.9 + 0.1 * spr(f, 20)})` }}>
        <Img src={staticFile('produit.png')} style={{ width: 760, display: 'block' }} />
      </div>
      <div style={{ position: 'absolute', top: 1600, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <div style={{ position: 'relative', overflow: 'hidden', transform: `scale(${cta * pulse})`, fontFamily: 'Outfit', fontWeight: 900, fontSize: 52, color: C.lime, background: C.noir, borderRadius: 999, padding: '26px 54px 30px' }}>
          COMMANDE-LE 👉 LIEN EN BIO
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${reflet}%`, width: '20%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)', transform: 'skewX(-20deg)' }} />
        </div>
      </div>
    </Full>
  );
};

export const SCENES = [
  { from: 0, dur: 200, C: S1 },
  { from: 200, dur: 210, C: S2 },
  { from: 410, dur: 94, C: S3 },
  { from: 504, dur: 228, C: S4 },
  { from: 732, dur: 204, C: S5 },
  { from: 936, dur: 264, C: S6 },
];
export const DUREE = 1200;

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundImage: `url(${staticFile(`grain${Math.floor(f / 2) % 6}.png`)})`, backgroundSize: '1080px 1920px', mixBlendMode: 'overlay', opacity: 0.14, pointerEvents: 'none' }} />
  );
};

export const PubMotion: React.FC = () => {
  const [handle] = useState(() => delayRender('polices'));
  const [pret, setPret] = useState(false);
  useEffect(() => {
    Promise.all(POLICES.map(([fam, w, file]) => new FontFace(fam, `url(${staticFile(`fonts/${file}`)})`, { weight: w }).load().then((ff) => document.fonts.add(ff))))
      .then(() => document.fonts.ready)
      .then(() => setPret(true))
      .catch(() => setPret(true));
  }, []);
  useEffect(() => {
    if (pret) continueRender(handle);
  }, [pret, handle]);
  return (
    <AbsoluteFill style={{ background: C.noir }}>
      {pret && SCENES.map(({ from, dur, C: Scene }) => (
        <Sequence key={from} from={from} durationInFrames={dur} premountFor={0}>
          <Scene />
        </Sequence>
      ))}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.22))', pointerEvents: 'none' }} />
      <Grain />
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
