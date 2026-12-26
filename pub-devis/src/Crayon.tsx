import React from 'react';
import { AbsoluteFill, Html5Audio as Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion';
import D from './crayon.json';
import G from './crayon-gestes.json';
import P from './plans-crayon.json';
import R from './crayon-reperes.json';
import { Logo } from './Histoire';
import { E, lerp } from './lib';

// « Le prix rayé » (25/12) : un artisan baisse son prix tout seul au crayon, puis la cliente écrit. Plans 3D : scene3d/crayon.py ; son : make-audio-crayon.py.
export const DUREE_CRAYON = D.duree;
const L = D.lignes, s = (i: number) => L[i].a, z = (i: number) => L[i].b, V = '#0a3226', J = '#ffc53d';
const app = (n: string) => staticFile(`carreleur/${n}.png`);

/** Texte dans une étiquette verte ; *mot* = jaune. */
const Etiquette: React.FC<{ f: number; a: number; b: number; t: string; y: number; taille?: number; hook?: boolean }> = ({ f, a, b, t, y, taille = 62, hook }) => {
  if (f < a || f > b + 8) return null;
  const e = hook && a <= 0 ? 1 : lerp(f, a, a + 14, 0, 1), q = lerp(f, b, b + 8, 0, 1, E.in);
  return <div style={{ position: 'absolute', left: 0, right: 0, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, e * 1.6) * (1 - q), transform: `translateY(${(1 - e) * 34 - q * 18}px)` }}>{t.split('\n').map((li, i) => <div key={i} style={{ background: hook ? J : V, color: hook ? V : '#fff', font: `800 ${taille}px/1.12 Outfit`, letterSpacing: -taille * 0.022, padding: `${taille * 0.1}px ${taille * 0.36}px ${taille * 0.2}px`, marginTop: i ? -taille * 0.05 : 0, borderRadius: 12, whiteSpace: 'nowrap' }}>{li.split('*').map((m, j) => <span key={j} style={j % 2 ? { color: hook ? '#b3261e' : J } : undefined}>{m}</span>)}</div>)}</div>;
};

/** « −200 € » au crayon rouge à côté du prix rayé, accroché à la feuille. */
const Perte: React.FC<{ f: number; k: number }> = ({ f, k }) => {
  const at = Math.round(G.ecrit[k + 1][1] * 60) + 4; if (f < at || f >= P.app) return null;
  const n = Math.min(R.prix.length - 1, f / 2), i = Math.floor(n), u = n - i, p = (c: number) => { const q = R.prix[i][k * 2 + 1], w = R.prix[Math.min(i + 1, R.prix.length - 1)][k * 2 + 1]; return q[c] * (1 - u) + w[c] * u; }, e = lerp(f, at, at + 16, 0, 1);
  const vit = Math.abs(R.prix[Math.min(i + 1, R.prix.length - 1)][3][1] - R.prix[i][3][1]), vis = 1 - Math.min(1, Math.max(0, (vit - 25) / 45));
  const pt = i < 500 ? 1 : 0.72, g = R.prix[i][k * 2], d = R.prix[i][k * 2 + 1], ech = Math.hypot(d[0] - g[0], d[1] - g[1]) / 545, ang = (Math.atan2(d[1] - g[1], d[0] - g[0]) * 180) / Math.PI;
  return <div style={{ position: 'absolute', right: 1080 - g[0] + 6 * ech, top: p(1) - 46 * ech * pt - (d[1] - g[1]), font: `400 ${86 * ech * pt}px/1 Crayon`, color: '#c8322a', whiteSpace: 'nowrap', transform: `rotate(${ang - 5}deg)`, transformOrigin: '100% 50%', clipPath: `inset(-20% ${100 - e * 100}% -20% 0)`, mixBlendMode: 'multiply', opacity: vis }}>−200 €</div>;
};

// ---------- L'appli sur le vrai téléphone ----------
const W = 390, H = 839; // écran de l'app en px (390 × 844, bas rogné pour les proportions de l'écran 3D)
const homographie = (c: number[][]) => { // carré W × H → 4 coins (px) : matrix3d
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = c, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, q = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / q, h = (dx1 * dy3 - dx3 * dy1) / q;
  return `matrix3d(${[(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + h * x3) / H, (y3 - y0 + h * y3) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
};
const RANGS = [[1058, 1122], [1163, 1227], [1268, 1332], [1375, 1437], [1478, 1542]], DW = 900, DQ = DW / 1839;
const Appli: React.FC = () => {
  const f = useCurrentFrame() + P.app, dic = s(9), touche = dic - 12, fini = z(9) + 8, calc = fini + 10, doc = s(10) - 26, cinq = [0, 0.29, 0.42, 0.62, 0.82, 0.98].map((u) => dic + u * (z(9) - dic));
  const n = cinq.filter((c) => f >= c).length - 1, ecran = f < touche ? 'vide' : `ecoute${Math.max(0, n)}`, appui = f >= touche && f < touche + 9, o = lerp(f, touche, touche + 30, 0, 1);
  const zoom = 1.0 + 0.12 * lerp(f, P.app, dic, 0, 1, E.inOut) + 0.05 * lerp(f, dic, fini, 0, 1, E.lin), monte = lerp(f, doc, doc + 34, 0, 1), tot = s(10) + 70, verif = s(10) + Math.round((z(10) - s(10)) * 0.62), vers = lerp(f, tot - 6, tot + 34, 0, 1, E.inOut), rond = lerp(f, tot + 18, tot + 42, 0, 1, E.inOut);
  return <AbsoluteFill style={{ background: '#8d857b', overflow: 'hidden' }}>
    <AbsoluteFill style={{ transform: `scale(${zoom}) translateY(${60 * lerp(f, P.app, dic, 0, 1, E.inOut)}px)`, transformOrigin: '540px 620px', filter: `blur(${monte * 7}px) brightness(${1 - monte * 0.28})` }}>
      <Img src={staticFile('crayon/telephone.jpg')} style={{ width: 1080, height: 1920 }} />
      <div style={{ position: 'absolute', left: 0, top: 0, padding: 3, transformOrigin: '0 0', transform: `${homographie(R.coins)} translate(-3px, -3px)` }}><div style={{ position: 'relative', width: W, height: H, borderRadius: 47, overflow: 'hidden', background: '#fff' }}>
        <Img src={app(ecran)} style={{ width: W }} />
        {appui && <div style={{ position: 'absolute', left: 273, top: 149, width: 101, height: 44, borderRadius: 22, background: 'rgba(15,76,58,.28)' }} />}
        {o > 0 && o < 1 && <div style={{ position: 'absolute', left: 324 - 80 * o, top: 171 - 80 * o, width: 160 * o, height: 160 * o, borderRadius: 90, border: '4px solid #0f4c3a', opacity: 1 - o }} />}
        {f >= calc - 10 && f < doc + 40 && <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,.72)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ width: 62, height: 62, borderRadius: 40, border: '7px solid #d9e8e1', borderTopColor: '#0f4c3a', transform: `rotate(${f * 9}deg)` }} /></div>}
      </div></div>
      <Img src={staticFile('crayon/telephone.jpg')} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, mixBlendMode: 'screen', opacity: 0.55, clipPath: `polygon(${R.coins.map((c) => c.map((v) => `${v}px`).join(' ')).join(',')})` }} />
    </AbsoluteFill>
    {f >= doc && <div style={{ position: 'absolute', left: 90, top: 215 + (1 - monte) * 900 - vers * 250, width: DW, height: 1420, transformOrigin: '450px 830px', transform: `perspective(1800px) rotateX(${(1 - monte) * 38}deg) rotateZ(${-1.2 + monte * 0.4}deg) scale(${0.42 + 0.58 * monte + 0.15 * vers})`, opacity: lerp(f, doc, doc + 6, 0, 1), borderRadius: 8, overflow: 'hidden', background: '#fff', boxShadow: '0 60px 110px rgba(20,14,8,.45), 0 8px 24px rgba(20,14,8,.25)' }}>
      <Img src={app('document')} style={{ width: DW, display: 'block' }} />
      {RANGS.map(([a, b], i) => { const at = doc + 26 + i * 8, p = lerp(f, at, at + 14, 0, 1); return <div key={i} style={{ position: 'absolute', left: 60 + p * (DW - 100), right: 0, top: a * DQ, height: (b - a) * DQ, background: '#fff' }} />; })}
      <div style={{ position: 'absolute', left: 400, right: 0, top: 1600 * DQ, height: 440 * DQ, background: '#fff', opacity: f < doc + 74 ? 1 : 0 }} /><div style={{ position: 'absolute', left: 100 * DQ, width: 480 * DQ, top: 300 * DQ, height: 162 * DQ, background: '#fff' }} /><div style={{ position: 'absolute', left: 950 * DQ, width: 800 * DQ, top: 2262 * DQ, height: 580 * DQ, background: '#fff' }} />
      <svg width={DW} height={1420} style={{ position: 'absolute', left: 0, top: 0 }}><path d="M662 912c-10-24 52-36 108-34s98 16 92 34-70 27-128 24-94-20-78-40 82-26 150-18" fill="none" stroke="#e0a512" strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - rond} style={{ opacity: rond > 0 ? 1 : 0 }} /></svg>
    </div>}
    <Etiquette f={f} a={s(8) - 4} b={s(9) - 26} t={'Avec Aplomb, tu dis\njuste *le chantier.*'} y={1290} taille={66} />
    <Etiquette f={f} a={dic} b={fini + 4} t={'« Dépose de l’ancien carrelage,\nragréage, 18 m² en 60 × 60,\net les plinthes. »'} y={1240} taille={54} />
    <Etiquette f={f} a={s(10) - 4} b={verif - 10} t={'Il estime chaque ligne\n*au prix du marché.*'} y={1290} taille={66} />
    <Etiquette f={f} a={verif} b={P.prix - 6} t={'Tu vérifies, *tu envoies.*'} y={1330} taille={66} />
  </AbsoluteFill>;
};

/** Fin : un seul prix, sans rature ; la cliente dit oui ; la marque se pose dans le blanc de la feuille. */
const Fin: React.FC = () => {
  const f = useCurrentFrame() + P.prix, m = lerp(f, z(11) + 8, z(11) + 30, 0, 1) * (1 - lerp(f, P.carton + 200, P.carton + 214, 0, 1, E.in)), c = (d: number) => lerp(f, P.carton - 14 + d, P.carton + 10 + d, 0, 1);
  return <AbsoluteFill style={{ background: '#d8d2c8' }}>
    <AbsoluteFill style={{ transform: `scale(${1 + 0.06 * lerp(f, P.carton - 20, D.duree, 0, 1, E.inOut)})`, transformOrigin: '430px 900px' }}><OffthreadVideo muted src={staticFile('crayon/V2.mp4')} style={{ width: 1080, height: 1920 }} /></AbsoluteFill>
    <Etiquette f={f} a={s(11) + Math.round((z(11) - s(11)) * 0.45)} b={z(11) + 40} t={'« Et là, je touche *plus à rien.* »'} y={1230} taille={62} />
    {m > 0 && <div style={{ position: 'absolute', left: 60, right: 60, top: 150, transform: `translateY(${(m - 1) * 340}px)`, background: 'rgba(250,250,248,.97)', borderRadius: 44, padding: '30px 38px 34px', display: 'flex', gap: 28, alignItems: 'center', boxShadow: '0 30px 70px rgba(30,20,10,.35)' }}><div style={{ width: 96, height: 96, borderRadius: 60, background: '#f0c48a', color: '#fff', font: '700 50px/96px Outfit', textAlign: 'center' }}>P</div><div style={{ fontFamily: 'Outfit', color: '#16211d' }}><div style={{ fontSize: 34, fontWeight: 700 }}>Mme Perrin</div><div style={{ fontSize: 46, fontWeight: 400, lineHeight: 1.18 }}>Devis reçu. Parfait, on y va !</div></div></div>}
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1120, display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: 'Outfit', color: V }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 26, opacity: c(0), transform: `translateY(${(1 - c(0)) * 40}px)` }}><Logo t={112} /><span style={{ fontSize: 132, fontWeight: 800, letterSpacing: -6, lineHeight: 1 }}>Aplomb</span></div>
      <div style={{ opacity: c(12), transform: `translateY(${(1 - c(12)) * 40}px)`, marginTop: 26, display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#fff', fontSize: 62, fontWeight: 800, letterSpacing: -1.4, lineHeight: 1.12 }}>{['14 jours gratuits,', 'sans carte bancaire'].map((x, i) => <span key={x} style={{ background: V, color: i ? '#fff' : J, borderRadius: 12, padding: '6px 24px 13px', marginTop: i ? -3 : 0 }}>{x}</span>)}</div>
      <div style={{ opacity: c(24), marginTop: 18, fontSize: 44, fontWeight: 700 }}>aplombdevis.vercel.app</div>
    </div>
  </AbsoluteFill>;
};

export const PubCrayon: React.FC = () => {
  const f = useCurrentFrame(), n600 = lerp(f, s(7) + 48, s(7) + 66, 0, 1) * (f < P.app ? 1 : 0);
  return <AbsoluteFill style={{ background: '#d8d2c8' }}>
    <style>{`@font-face{font-family:Crayon;src:url(${staticFile('fonts/Crayon.ttf')})}${[400, 700, 800, 900].map((w) => `@font-face{font-family:Outfit;font-weight:${w};src:url(${staticFile(`fonts/Outfit-${w}.ttf`)})}`).join('')}`}</style>
    {f < P.app && <><OffthreadVideo muted src={staticFile('crayon/V1.mp4')} style={{ width: 1080, height: 1920 }} />{[0, 1, 2].map((k) => <Perte key={k} f={f} k={k} />)}</>}
    <Etiquette f={f} a={-20} b={186} t={'Regarde-le perdre *600 €*\navec un crayon.'} y={186} taille={78} hook />
    <Etiquette f={f} a={s(1)} b={z(1) + 22} t={'« Elle va trouver ça *cher.* »'} y={1395} />
    <Etiquette f={f} a={s(3)} b={z(3) + 22} t={'« Et si elle a déjà\nun *autre devis* ? »'} y={1310} />
    <Etiquette f={f} a={s(5) + 62} b={z(5) + 24} t={'« Comme ça, *c’est sûr.* »'} y={1395} />
    <Etiquette f={f} a={s(6)} b={z(6) + 16} t={'« *2 000 €* ? Mais quel idiot… »'} y={176} taille={56} />
    <Etiquette f={f} a={s(7) - 2} b={P.app - 1} t={'Elle n’avait encore *rien dit.*\nT’as négocié tout seul.'} y={186} taille={66} />
    {n600 > 0 && <div style={{ position: 'absolute', left: 330, top: 1238, font: '400 184px/1 Crayon', color: '#c8322a', mixBlendMode: 'multiply', transform: 'rotate(-4deg)', clipPath: `inset(-20% ${100 - n600 * 100}% -20% 0)` }}>−600 €</div>}
    <Sequence from={P.app} durationInFrames={P.prix - P.app}><Appli /></Sequence>
    <Sequence from={P.prix}><Fin /></Sequence>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 48%, transparent 62%, rgba(40,24,8,.22))' }} />
    <Audio src={staticFile('mix-crayon.wav')} />
  </AbsoluteFill>;
};
