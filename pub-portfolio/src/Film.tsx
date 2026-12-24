import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { DUREE, JAUNE, MONDES, NOIR, SEQ, T } from './contenu';

const W = 1080, H = 1920;
type F = (x: number) => number;
const E = { out: Easing.bezier(0.16, 1, 0.3, 1), inOut: Easing.bezier(0.76, 0, 0.24, 1), in: Easing.bezier(0.6, 0, 0.9, 0.3), lin: ((x) => x) as F };
const k = (t: number, a: number, b: number, x: number, y: number, e: F = E.out) => interpolate(t, [a, b], [x, y], { easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const ressort = (t: number, a: number, z = 0.5, w = 24) => { if (t <= a) return 0; const d = t - a, wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * d) * (Math.cos(wd * d) + ((z * w) / wd) * Math.sin(wd * d)); };
const plein: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: W, height: H };
const titre: React.CSSProperties = { fontFamily: 'Archivo', fontWeight: 900, fontStretch: '125%', letterSpacing: '-.035em', lineHeight: 0.98, whiteSpace: 'nowrap' };

const Site: React.FC<{ seq: string; f: number; max: number; s?: React.CSSProperties }> = ({ seq, f, max, s }) =>
  <Img src={`${SEQ}/${seq}/${String(Math.max(0, Math.min(max, Math.floor(f + 1e-6)))).padStart(4, '0')}.jpg`} style={{ ...plein, ...s }} />;
const page = (seq: string, t: number, a: number, max: number, s?: React.CSSProperties) => <Site seq={`seq/${seq}`} f={(t - a) * 60} max={max} s={s} />;

const Mots: React.FC<{ texte: string; t: number; a: number; b?: number; taille: number; y: number; coul: string; pas?: number }> = ({ texte, t, a, b = 1e9, taille, y, coul, pas = 0.022 }) => t < a || t > b + 0.4 ? null : (
  <div style={{ ...titre, position: 'absolute', left: 0, width: W, top: y, textAlign: 'center', fontSize: taille, color: coul }}>
    {[...texte].map((l, i) => { const p = k(t, a + i * pas, a + 0.34 + i * pas, 0, 1), q = k(t, b + i * 0.008, b + 0.22 + i * 0.008, 0, 1, E.in); return <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: Math.min(1, p * 1.6) * (1 - q), transform: `translate(0,${(1 - p) * taille * 0.7 - q * taille * 0.8}px) rotate(${(1 - p) * 9}deg)` }}>{l}</span>; })}
  </div>
);

/* le point jaune : cible sur la planète, puis doigt sur les sites */
const Doigt: React.FC<{ t: number; x: number; y: number; a: number; b: number; clics: number[]; vers?: F }> = ({ t, x, y, a, b, clics, vers }) => {
  if (t < a || t > b + 0.2) return null;
  const p = k(t, a, a + 0.3, 0, 1), o = k(t, b, b + 0.18, 1, 0, E.lin), app = clics.reduce((m, c) => Math.max(m, k(t, c - 0.09, c, 0, 1, E.out) * (1 - k(t, c + 0.05, c + 0.3, 0, 1))), 0);
  return <div style={{ position: 'absolute', left: x + (vers ? vers(t) : 0) + (1 - p) * 210, top: y + (1 - p) * 260, opacity: Math.min(1, p * 2) * o }}>
    {clics.map((c) => { const r = k(t, c, c + 0.42, 0, 1); return r > 0 && r < 1 ? <div key={c} style={{ position: 'absolute', left: -110, top: -110, width: 220, height: 220, borderRadius: '50%', border: `${10 * (1 - r)}px solid ${JAUNE}`, transform: `scale(${0.4 + r * 0.9})`, opacity: 1 - r }} /> : null; })}
    <div style={{ position: 'absolute', left: -46, top: -46, width: 92, height: 92, borderRadius: '50%', background: JAUNE, transform: `scale(${1 - app * 0.28})`, boxShadow: `0 ${18 - app * 12}px ${40 - app * 24}px rgba(0,0,0,.38)` }} />
  </div>;
};

/* 1. la Terre, puis l'assiette qui tombe sur la place ronde de Lucques */
const Terre: React.FC<{ t: number }> = ({ t }) => {
  const g = k(t, T.plat - 0.5, T.plat + 0.35, 1, 1.12, E.in), sortie = k(t, 3.0, 3.75, 0, 1, E.in), pin = ressort(t, 1.35, 0.45, 20) * (1 - k(t, 5.7, 6.2, 0, 1, E.inOut)), tour = ((t - 1.6) % 1.15) / 1.15;
  return <AbsoluteFill style={{ background: '#000' }}>
    <Site seq="brut/terre" f={t * 60} max={401} s={{ transform: `scale(${g})` }} />
    <div style={{ ...plein, transform: `translate(0,${-sortie * 900}px) scale(${1 + sortie * 2.2})`, opacity: 1 - sortie }}>
      <Mots texte="Chaque métier" t={t} a={0.25} taille={106} y={262} coul="#fff" /><Mots texte="est un monde." t={t} a={0.62} taille={106} y={370} coul="#fff" />
    </div>
    {pin > 0.01 && <div style={{ position: 'absolute', left: W / 2, top: H / 2 }}>
      {t > 1.6 && <div style={{ position: 'absolute', left: -90, top: -90, width: 180, height: 180, borderRadius: '50%', border: `${6 * (1 - tour)}px solid ${JAUNE}`, opacity: (1 - tour) * pin, transform: `scale(${0.2 + tour})` }} />}
      <div style={{ position: 'absolute', left: -19, top: -19, width: 38, height: 38, borderRadius: '50%', background: JAUNE, transform: `scale(${pin})`, boxShadow: '0 0 0 7px rgba(16,16,16,.55)' }} />
    </div>}
  </AbsoluteFill>;
};
const PX = 540, PY = 1328;
const Chute: React.FC<{ t: number }> = ({ t }) => {
  const a = T.plat - 0.56; if (t < a || t >= T.plat) return null;
  const p = k(t, a, T.plat, 0, 1, Easing.bezier(0.45, 0.02, 0.85, 0.55)), s = 4.6 - 3.6 * p, D = 1023;
  return <>
    <div style={{ position: 'absolute', left: PX - 420 + (1 - p) * 160, top: PY - 400 + (1 - p) * 260, width: 840, height: 840, borderRadius: '50%', background: `radial-gradient(circle,rgba(0,0,0,${0.62 * p}) 40%,transparent 70%)` }} />
    <Img src={staticFile('img/pomodoro.webp')} style={{ position: 'absolute', left: PX - D / 2, top: PY - D / 2, width: D, height: D, transform: `translate(${(1 - p) * -240}px,${(1 - p) * -3400}px) scale(${s}) rotate(${(1 - p) * -70}deg)` }} />
  </>;
};

/* 2. restaurant : une vague rouge part de l'assiette ; à la fin l'assiette devient le soleil des Dolomites */
const Resto: React.FC<{ t: number }> = ({ t }) => {
  const a = T.plat; if (t < a || t > T.envol) return null;
  const r = k(t, a, a + 0.55, 384, 2100, E.inOut), c = 1 + 0.035 * Math.exp(-9 * (t - a)) * Math.cos(26 * (t - a));
  return <>
    <div style={{ ...plein, background: '#fdeac0', clipPath: `circle(${k(t, a, a + 0.45, 388, 2150, E.inOut)}px at ${PX}px ${PY}px)` }} />
    <div style={{ ...plein, clipPath: `circle(${r}px at ${PX}px ${PY}px)` }}>{page('resto', t < T.tourResto ? t : Math.max(T.tourResto, t - T.envol + 10.08), a, 214, { transform: `scale(${c})`, transformOrigin: `${PX}px ${PY}px` })}</div>
    <Doigt t={t} x={623} y={1803} a={a + 0.22} b={a + 2.75} clics={[a + 0.6, a + 1.467, a + 2.333]} />
  </>;
};
const CIMES = [[0, 0.62], [0.09, 0.4], [0.2, 0.86], [0.27, 0.7], [0.4, 0.16], [0.47, 0.3], [0.56, 0.02], [0.7, 0.55], [0.78, 0.38], [0.9, 0.74], [1, 0.5]];
const crete = (h: number) => 'polygon(' + Array.from({ length: 65 }, (_, i) => { const x = i / 64; return `${x * W}px ${Math.max(0, interpolate(x, CIMES.map((c) => c[0]), CIMES.map((c) => c[1])) + (random('c' + i) - 0.5) * 0.07) * h}px`; }).join(',') + `,${W}px ${H * 1.3}px,0px ${H * 1.3}px)`;
const SX = 327, SY = 474;
const Envol: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.envol || t > T.hotel + 0.03) return null;
  const f = T.hotel, a = T.envol, l = k(t, a, a + 0.2, 0, 1, E.out), p = k(t, a + 0.12, f, 0, 1, E.inOut), D = 1023, s = (1 + 0.1 * l) * (1 - p) + 0.146 * p, x = PX + (SX - PX) * p, y = PY - 60 * l * (1 - p) + (SY - PY) * p - Math.sin(p * Math.PI) * 120, feu = k(t, f - 0.3, f - 0.06, 0, 1, E.lin), h = k(t, a + 0.12, a + 0.5, 0, 560, E.out), dy = k(t, a + 0.14, f - 0.02, 0, H + 60, E.inOut);
  return <>
    <div style={{ ...plein, height: H * 1.3, transform: `translateY(${dy}px)`, clipPath: crete(h) }}><Site seq="seq/restovide" f={0} max={0} /></div>
    <div style={{ position: 'absolute', left: x - 300, top: y - 300, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,246,220,.85),rgba(255,240,205,.25) 40%,transparent 70%)', opacity: feu }} />
    <Img src={staticFile('img/boscaiola.webp')} style={{ position: 'absolute', left: x - D / 2, top: y - D / 2, width: D, height: D, transform: `scale(${s}) rotate(${p * 200}deg)`, filter: `drop-shadow(0 ${40 * l * (1 - p)}px ${50 * l * (1 - p)}px rgba(0,0,0,.4))` }} />
    <div style={{ position: 'absolute', left: x - 370 * s, top: y - 370 * s, width: 740 * s, height: 740 * s, borderRadius: '50%', background: '#fffdf3', opacity: feu }} />
  </>;
};

/* 3. hôtel : une journée, puis on entre par la fenêtre allumée. 4. toiture : on ressort par la lucarne */
const FX = 562, FY = 1324, LX = 639, LY = 1398;
const Hotel: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.envol || t > T.tourHotel) return null;
  const z = Math.exp(k(t, T.zoomHotel, T.tourHotel, 0, Math.log(26), Easing.bezier(0.55, 0, 0.75, 0.6))), v = k(t, T.zoomHotel + 0.12, T.tourHotel - 0.06, 0, 1, E.in);
  return <><div style={{ ...plein, transformOrigin: `${FX}px ${FY}px`, transform: `translate(${(W / 2 - FX) * v}px,${(H / 2 - FY) * v}px) scale(${z})` }}>{page('hotel', t, T.hotel, 329)}</div>
    <div style={{ ...plein, background: `radial-gradient(circle at 50% 50%,#ffe3a6 ${v * 60}%,#ffb547 ${20 + v * 90}%)`, opacity: k(t, T.zoomHotel + 0.2, T.tourHotel - 0.02, 0, 1, E.in) }} /></>;
};
const Toit: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.toit || t > T.tourToit) return null;
  const z = Math.exp(k(t, T.toit, T.toit + 0.85, Math.log(22), 0, E.out)), p = k(t, T.toit, T.toit + 0.85, 1, 0, E.out);
  return <AbsoluteFill style={{ background: '#000' }}><div style={{ ...plein, transformOrigin: `${LX}px ${LY}px`, transform: `translate(${(W / 2 - LX) * p}px,${(H / 2 - LY) * p}px) scale(${z})` }}>{page('toit', t, T.toit + 0.1, 559)}</div>
    <div style={{ ...plein, background: '#ffd68c', opacity: k(t, T.toit, T.toit + 0.3, 1, 0, E.out) }} /></AbsoluteFill>;
};

/* la visite : on fait défiler les vraies pages, trois ou quatre arrêts d'une demi-seconde par site. Bandes fixes : bandes.cjs ; pages filmées en sous-images : filme.cjs */
const cles = (u: number, K: [number, number, F?][]) => { for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return k(u, K[i - 1][0], K[i][0], K[i - 1][1], K[i][1], K[i][2] || E.inOut); return K[K.length - 1][1]; };
const Bande: React.FC<{ n: string; y: number; h?: number }> = ({ n, y, h = 2160 }) => y > H || y < -h ? null : <Img src={`${SEQ}/bandes/${n}`} style={{ position: 'absolute', left: 0, top: 0, width: W, height: h, transform: `translateY(${y}px)` }} />;
const fin12 = (f: number, max: number, vite: [number, number][]) => { const g = Math.max(0, Math.min(max, f)), n = Math.floor(g + 1e-6); return String(vite.some(([a, b]) => n >= a && n < b) ? Math.floor(g * 12 + 1e-6) : n * 12).padStart(5, '0'); };
const TourResto: React.FC<{ t: number }> = ({ t }) => {
  const u = (t - T.tourResto) * 60; if (u < 0 || t >= T.envol - 0.03) return null;
  const p = cles(u, [[0, 0], [17, 1990], [44, 2070, E.lin], [61, 4090], [88, 4160, E.lin], [105, 6228], [132, 6290, E.lin], [150, 8400]]), heros = `${SEQ}/seq/resto/0186.jpg`;
  return <AbsoluteFill style={{ background: '#205138', overflow: 'hidden' }}>
    {[-p, 8400 - p].map((y) => y > -H && y < H ? <Img key={y} src={heros} style={{ ...plein, transform: `translateY(${y}px)` }} /> : null)}
    {['matin', 'carte', 'salle'].map((n, i) => <Bande key={n} n={n + '.jpg'} y={H + i * 2160 - p} />)}
    <Bande n="tete.png" h={192} y={Math.min(Math.max(0, H + 60 - p), 8400 - 192 - p)} />
  </AbsoluteFill>;
};
const VX = 789, VY = 792;
const TourHotel: React.FC<{ t: number }> = ({ t }) => {
  const u = (t - T.tourHotel) * 60; if (u < 0 || t > T.toit) return null;
  const s = k(u, 0, 34, 1.7, 1, E.out), q = Easing.bezier(0.55, 0, 0.75, 0.6)(Math.max(0, Math.min(1, (u - 134) / 34))), z = Math.exp(q * Math.log(13)), v = k(u, 140, 166, 0, 1, E.in);
  return <AbsoluteFill style={{ background: '#ffd68c' }}><div style={{ ...plein, transformOrigin: q > 0 ? `${VX}px ${VY}px` : '540px 760px', transform: q > 0 ? `translate(${(W / 2 - VX) * v}px,${(H / 2 - VY) * v}px) scale(${z})` : `scale(${s})` }}><Img src={`${SEQ}/seq/journee/${fin12(u, 171, [[27, 44], [65, 84], [105, 121]])}.jpg`} style={plein} /></div>
    <div style={{ ...plein, background: 'radial-gradient(circle at 50% 50%,#ffe3a6 60%,#ffb547 110%)', opacity: k(u, 0, 20, 1, 0, E.out) }} />
    <div style={{ ...plein, background: `radial-gradient(circle at 50% 50%,#ffe3a6 ${v * 60}%,#ffb547 ${20 + v * 90}%)`, opacity: k(u, 146, 167, 0, 1, E.in) }} /></AbsoluteFill>;
};
const AX = 540, AY = 707;
const TourToit: React.FC<{ t: number }> = ({ t }) => {
  const u = (t - T.tourToit) * 60; if (u < 0 || t > T.auto) return null;
  const p = cles(u, [[0, 0], [18, 1920], [84, 1920, E.lin], [101, 3920], [125, 3990, E.lin], [142, 5444], [156, 5474, E.lin]]), q = k(t, T.zoomToit, T.auto, 0, 1, Easing.bezier(0.6, 0, 0.8, 0.5));
  return <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}><div style={{ ...plein, transformOrigin: `${AX}px ${AY}px`, transform: `translate(0,${(H / 2 - AY) * q}px) scale(${Math.exp(q * Math.log(14))})` }}>
    {p < H && page('toit', t, T.toit + 0.1, 559, { transform: `translateY(${-p}px)` })}
    {p > 0 && p < 2 * H && <Img src={`${SEQ}/seq/carte/${fin12(u - 18, 83, [[16, 43]])}.jpg`} style={{ ...plein, transform: `translateY(${H - p}px)` }} />}
    <Bande n="fuite.jpg" y={2 * H - p} /><Bande n="mat.jpg" y={2 * H + 1509 - p} /></div>
    <Doigt t={t} x={672} y={1480} a={T.tourToit + 0.2} b={T.tourToit + 0.56} clics={[T.tourToit + 26 / 60]} />
    <div style={{ ...plein, background: '#000', opacity: k(t, T.zoomToit + 0.22, T.auto - 0.02, 0, 1, E.in) }} /></AbsoluteFill>;
};

/* 5. carrosserie, puis la peinture lilas qui déborde de la voiture et remplit l'écran : menuisier */
const Auto: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.auto || t > T.bois + 0.4) return null;
  const d = k(t, T.teinte - 0.22, T.teinte + 0.2, 0, 1, E.inOut);
  return <AbsoluteFill style={{ background: '#070708' }}>
    {d < 1 && page('auto', t, T.auto, 329, { transform: `translateY(${-d * H}px)` })}
    {d > 0 && page('teinte', t, T.teinte, 169, { transform: `translateY(${(1 - d) * H}px)` })}
  </AbsoluteFill>;
};
const front = (x: number, g: string, amp: number) => {
  const n = 17, P = Array.from({ length: n }, (_, i) => { const y = ((i - 1 + (random(g + 'y' + i) - 0.5) * 0.62) / (n - 3)) * H, doigt = i % 2 ? 0.1 + 1.3 * random(g + i) ** 2 : -0.2 - 0.5 * random(g + i); return [x + doigt * amp + Math.sin(i * 0.7 + g.length) * amp * 0.5 - (y / H) * 260 + 130, y]; });
  let d = `M-900 ${P[0][1]}L${P[0][0]} ${P[0][1]}`;
  for (let i = 1; i < n; i++) { const [a, b] = P[i - 1], [c, e] = P[i], m = (e - b) * 0.52; d += `C${a} ${b + m} ${c} ${e - m} ${c} ${e}`; }
  return `path('${d}L-900 ${P[n - 1][1]}Z')`;
};
const Flot: React.FC<{ t: number }> = ({ t }) => t < T.flot || t > T.flot + 0.95 ? null : <>
  <div style={{ ...plein, background: '#8f78cf', clipPath: front(k(t, T.flot, T.flot + 0.6, -420, W + 420, E.inOut), 'a', 150) }} />
  <div style={{ ...plein, background: '#c9bdea', clipPath: front(k(t, T.flot + 0.05, T.flot + 0.66, -420, W + 420, E.inOut), 'bb', 130) }} />
</>;

/* 6. la bibliothèque : ses étagères deviennent les cinq mondes */
const BX = 540, BY = 948, ZB = 4.1;
const Bois: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.flot || t > T.jaune + 0.5) return null;
  const p = k(t, T.plonge, T.plonge + 0.72, 0, 1, E.inOut), z = Math.exp(p * Math.log(ZB)), dehors = t < T.plonge + 0.72;
  const clip = t < T.flot + 0.95 ? front(k(t, T.flot + 0.22, T.flot + 0.88, -420, W + 420, E.inOut), 'ccc', 120) : undefined;
  return <div style={{ ...plein, clipPath: clip }}><div style={{ ...plein, transformOrigin: `${BX}px ${BY}px`, transform: `translateY(${(H / 2 - BY) * p}px) scale(${z})` }}>
    {dehors && page('bois', t, T.bois, 199)}
    <Casiers t={t} />
  </div></div>;
};
const HB = H / 6, EP = 22;
const Casiers: React.FC<{ t: number }> = ({ t }) => t < T.casiers ? null : (
  <div style={{ position: 'absolute', left: BX - W * 1.18 / ZB, top: BY - H / 2 / ZB, width: W * 2.36, height: H, transform: `scale(${1 / ZB})`, transformOrigin: '0 0' }}>
    {[0, 1, 2, 3, 4, 5].map((r) => { const o = k(t, T.casiers + r * 0.055, T.casiers + 0.3 + r * 0.055, 0, 1, E.out); return o <= 0 ? null : <div key={r} style={{ position: 'absolute', left: 0, top: r * HB, width: W * 2.36, height: HB, clipPath: `inset(0 ${(1 - o) * (r % 2 ? 100 : 0)}% 0 ${(1 - o) * (r % 2 ? 0 : 100)}%)`, backgroundImage: `url(${staticFile('img/noyer.webp')})`, backgroundSize: '1024px 1024px', backgroundPosition: `${r * 170}px ${r * 230}px` }}>
      {[0, 1, 2].map((c) => { const x = [EP, W * 0.68 + EP / 2, W * 1.68 + EP / 2][c], l = [W * 0.68 - EP * 1.5, W - EP, W * 0.68 - EP * 1.5][c]; return <div key={c} style={{ position: 'absolute', left: x, top: EP / 2, width: l, height: HB - EP, overflow: 'hidden', background: '#24160e', boxShadow: '0 0 0 1px rgba(0,0,0,.35)' }}>
        {r < 5 ? <Monde t={t} i={c === 1 ? r : (r + (c ? 2 : 3)) % 5} l={l} texte={c === 1} r={r} /> : <Vide t={t} milieu={c === 1} />}
        <div style={{ position: 'absolute', inset: 0, boxShadow: 'inset 0 26px 34px -12px rgba(0,0,0,.62), inset 0 0 22px rgba(0,0,0,.35)' }} />
      </div>; })}
    </div>; })}
  </div>
);
const Monde: React.FC<{ t: number; i: number; l: number; texte: boolean; r: number }> = ({ t, i, l, texte, r }) => {
  const m = MONDES[i], u = (t - T.casiers) * 60, f = m.de + Math.min(m.n, u * 0.75), g = k(t, T.plonge, T.jaune + 0.4, 1.12, 1, E.out), a = T.plonge + 0.38 + r * 0.07;
  return <>
    <Img src={`${SEQ}/seq/${m.seq}/${String(Math.floor(f)).padStart(4, '0')}.jpg`} style={{ position: 'absolute', left: (l - W) / 2, top: (HB - EP) / 2 - m.y, width: W, height: H, transform: `scale(${g})`, transformOrigin: `50% ${m.y}px` }} />
    {texte && <><div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg,rgba(0,0,0,.62),rgba(0,0,0,.28) 48%,transparent 74%)', opacity: k(t, a, a + 0.3, 0, 1) }} />
      <div style={{ ...titre, position: 'absolute', left: 52, bottom: 38, fontSize: 82, color: '#fff', overflow: 'hidden', padding: '12px 8px 8px 0' }}><div style={{ transform: `translateY(${k(t, a, a + 0.42, 115, 0)}%)` }}>{m.nom}</div></div></>}
  </>;
};
const Vide: React.FC<{ t: number; milieu: boolean }> = ({ t, milieu }) => {
  const a = T.lampe, on = t < a ? 0 : t < a + 0.05 ? 0.7 : t < a + 0.1 ? 0.15 : 1;
  return <div style={{ position: 'absolute', inset: 0, background: milieu && on ? JAUNE : 'linear-gradient(#1a0f09,#352216)', opacity: milieu && on ? Math.max(0.35, on) : 1 }} />;
};

/* 7. la case vide s'allume, devient tout l'écran, puis se referme en point jaune sur la Terre */
const Fin: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.lampe + 0.1) return null;
  const a = T.jaune, p = k(t, a, a + 0.42, 0, 1, E.inOut), y0 = 5 * HB + EP / 2, r = k(t, T.ferme, T.ferme + 0.5, 1210, 20, E.inOut), fin = t > T.ferme;
  const clip = fin ? `circle(${r}px at ${W / 2}px ${H / 2}px)` : `inset(${y0 * (1 - p)}px ${(EP / 2) * (1 - p)}px ${(EP / 2) * (1 - p)}px ${(EP / 2) * (1 - p)}px)`;
  const ty = k(t, a, a + 0.42, y0 + (HB - EP) / 2, H / 2, E.inOut), ts = k(t, a, a + 0.42, 1, 1.26, E.inOut), b = T.prix, c = T.marque, q = k(t, c + 0.16, c + 0.58, 0, 1), bouton = k(t, c + 0.35, c + 0.7, 0, 1), app = k(t, T.ferme - 0.3, T.ferme - 0.18, 0, 1) * (1 - k(t, T.ferme - 0.16, T.ferme, 0, 1)), vite = 1 - k(t, T.ferme - 0.02, T.ferme + 0.2, 0, 1, E.in);
  return <div style={{ ...plein, clipPath: clip }}><div style={{ ...plein, background: JAUNE }} />
    {t < b + 0.5 && <div style={{ position: 'absolute', left: 0, width: W, top: ty - 60, height: 120, transform: `scale(${ts})` }}><Mots texte="Et le vôtre ?" t={t} a={T.lampe + 0.12} b={b - 0.08} taille={104} y={8} coul={NOIR} pas={0.018} /></div>}
    {t > b && t < c + 0.4 && <><Mots texte="1 000 €" t={t} a={b + 0.14} b={c - 0.12} taille={232} y={770} coul={NOIR} pas={0.03} /><Mots texte="tout compris." t={t} a={b + 0.38} b={c - 0.1} taille={108} y={1016} coul={NOIR} pas={0.016} />
      <div style={{ position: 'absolute', left: 0, width: W, top: 1168, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 600, fontSize: 46, lineHeight: 1.28, color: NOIR, transform: `translateY(${(1 - k(t, b + 0.72, b + 1.12, 0, 1)) * 70 - k(t, c - 0.08, c + 0.14, 0, 1, E.in) * 90}px)`, opacity: k(t, b + 0.72, b + 1.0, 0, 1) * k(t, c - 0.08, c + 0.12, 1, 0, E.lin) }}>Pages, textes, images,<br />nom de domaine et hébergement<br />la première année.</div></>}
    {t > c && <div style={{ ...plein, opacity: vite }}>
      <div style={{ ...titre, position: 'absolute', left: 0, width: W, top: 690, textAlign: 'center', fontSize: 128, color: NOIR, transform: `translateY(${(1 - q) * 120}px)`, opacity: q }}>ARZA Studio</div>
      <div style={{ position: 'absolute', left: 0, width: W, top: 856, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 600, fontSize: 52, lineHeight: 1.18, color: NOIR, transform: `translateY(${(1 - k(t, c + 0.18, c + 0.6, 0, 1)) * 90}px)`, opacity: k(t, c + 0.18, c + 0.5, 0, 1) }}>Un site qui ressemble<br />à votre métier.</div>
      <div style={{ position: 'absolute', left: W / 2 - 230, top: 1066, width: 460, height: 124, borderRadius: 99, background: NOIR, color: '#fff', display: 'grid', placeItems: 'center', fontFamily: 'Archivo', fontWeight: 700, fontSize: 48, transform: `scale(${bouton * (1 - app * 0.07)})` }}>Écrivez-nous</div>
      <div style={{ position: 'absolute', left: 0, width: W, top: 1560, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 500, fontSize: 30, color: NOIR, opacity: k(t, c + 0.5, c + 0.8, 0, 0.72) }}>Sites de démonstration, entreprises inventées.</div>
    </div>}
  </div>;
};

export const Film: React.FC<{ sous: number }> = () => {
  const { fps } = useVideoConfig(), t = useCurrentFrame() / fps;
  return <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
    <style>{`@font-face{font-family:Archivo;src:url(${staticFile('polices/Archivo.woff2')}) format('woff2');font-weight:100 900;font-stretch:62% 125%;font-display:block}`}</style>
    {t < T.plat + 0.6 && <Terre t={t} />}{t > T.ferme - 0.02 && <Terre t={0} />}
    <Chute t={t} /><Resto t={t} /><TourResto t={t} /><Hotel t={t} /><Envol t={t} /><TourHotel t={t} /><Toit t={t} /><TourToit t={t} /><Auto t={t} /><Flot t={t} /><Bois t={t} /><Fin t={t} />
    <Doigt t={t} x={540} y={1382} a={T.bois + 1.25} b={T.bois + 2.0} clics={[T.bois + 98 / 60]} />
    {t < 0.35 && <div style={{ position: 'absolute', left: W / 2 - 20, top: H / 2 - 20, width: 40, height: 40, borderRadius: '50%', background: JAUNE, transform: `scale(${1 - k(t, 0.05, 0.3, 0, 1, E.in)})` }} />}
  </AbsoluteFill>;
};
export { DUREE };
