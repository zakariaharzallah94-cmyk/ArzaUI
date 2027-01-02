import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, interpolateColors, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { DUREE, JAUNE, Monde, MONDES, NOIR, SEQ, T } from './contenu';

const W = 1080, H = 1920, CY = 1096, ZP = 0.735;
type F = (x: number) => number;
type S = React.CSSProperties;
const E = { out: Easing.bezier(0.16, 1, 0.3, 1), inOut: Easing.bezier(0.76, 0, 0.24, 1), in: Easing.bezier(0.6, 0, 0.9, 0.3), lin: ((x) => x) as F };
const k = (t: number, a: number, b: number, x: number, y: number, e: F = E.out) => interpolate(t, [a, b], [x, y], { easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const plein: S = { position: 'absolute', left: 0, top: 0, width: W, height: H };
const n4 = (n: number) => String(n).padStart(4, '0');
const TT = T as Record<string, number>;
const dep = (m: Monde) => TT['a_' + m.id], rep = (m: Monde) => TT['r_' + m.id], tel = (m: Monde) => TT['t_' + m.id];
const finDe = (i: number) => (i < MONDES.length - 1 ? dep(MONDES[i + 1]) : T.a_mur);

/* film 3D : temps du film -> image, lissé entre les points */
const temps = (P: [number, number][], t: number) => {
  if (t <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (t <= P[i][0]) {
    const [a, x] = P[i - 1], [b, y] = P[i], v = (j: number) => (j <= 0 || j >= P.length - 1 ? 0 : (P[j + 1][1] - P[j - 1][1]) / (P[j + 1][0] - P[j - 1][0]));
    const h = b - a, u = (t - a) / h, m0 = i === 1 ? (y - x) / h : v(i - 1), m1 = v(i), s = (y - x) / h;
    const l = (m: number) => (s === 0 ? 0 : Math.sign(s) * Math.min(Math.abs(m), 3 * Math.abs(s))), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * l(m0) + (3 * u2 - 2 * u3) * y + (u3 - u2) * h * l(m1);
  }
  return P[P.length - 1][1];
};
const Vue: React.FC<{ m: { id: string; lux?: boolean }; f: number; s?: S }> = ({ m, f, s }) => {
  const pas = m.lux ? 2 : 1, x = m.lux ? Math.max(0, Math.min(230, f)) / 2 : Math.max(0, Math.min(213, f / 0.75)), i = Math.floor(x), u = x - i;
  const q = (j: number) => (m.lux ? `${SEQ}/luxe/${m.id}/${n4(Math.min(230, j * pas))}.jpg` : `${SEQ}/pub/${m.id}/${n4(Math.min(213, j))}.jpg`);
  return <div style={{ ...plein, ...s }}><Img src={q(i)} style={plein} />{u > 0.03 && <Img src={q(i + 1)} style={{ ...plein, opacity: u }} />}</div>;
};
/* film d'un monde, flou de mouvement déjà calculé par flou.py : une image par image de la vidéo */
const Net: React.FC<{ id: string; t: number; s?: S }> = ({ id, t, s }) => <div style={{ ...plein, ...s }}><Img src={`${SEQ}/pub/flou/${id}/${n4(Math.max(0, Math.floor(t * 60 + 1e-4)))}.jpg`} style={plein} /></div>;
const Page: React.FC<{ q: string; f: number; s?: S }> = ({ q, f, s }) => <Img src={`${SEQ}/seq/${q}/${n4(Math.max(0, Math.min(99, Math.floor(f + 1e-6))))}.jpg`} style={{ ...plein, ...s }} />;

/* glissement rapide : chaque sous-image est floutée de l'écart qui la sépare de la suivante, sinon les lignes de texte se répètent en rayures */
const useGlisse = (d: (t: number) => number, t: number, axe: 'x' | 'y' = 'y') => {
  const h = 0.5 / useVideoConfig().fps, v = Math.round(Math.abs(d(t + h) - d(t - h)) * 5.5) / 10, id = `gl${axe}${Math.round(v * 10)}`;
  return v < 0.6 ? { filtre: '', def: null } : { filtre: `url(#${id})`, def: <svg width="0" height="0" style={{ position: 'absolute' }}><filter id={id} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation={axe === 'x' ? `${v} 0` : `0 ${v}`} /></filter></svg> };
};
const Glisse: React.FC<{ d: (t: number) => number; t: number; axe?: 'x' | 'y'; s?: S; children: React.ReactNode }> = ({ d, t, axe = 'y', s, children }) => { const g = useGlisse(d, t, axe); return <>{g.def}<div style={{ ...plein, ...s, transform: `translate${axe.toUpperCase()}(${d(t)}px)`, filter: g.filtre || undefined }}>{children}</div></>; };

/* mots qui montent de derrière une ligne */
const Mots: React.FC<{ texte: string; t: number; a: number; b?: number; y: number; corps: number; coul: string; pol?: string; gauche?: number; s?: S; vite?: number }> = ({ texte, t, a, b = 1e9, y, corps, coul, pol = 'Archivo', gauche, s, vite = 1 }) => t < a || t > b + 0.3 ? null : (
  <div style={{ position: 'absolute', left: gauche ?? 0, width: gauche ? undefined : W, top: y, textAlign: gauche ? 'left' : 'center', fontFamily: pol, fontSize: corps, lineHeight: 1.06, color: coul, whiteSpace: 'nowrap', ...(pol === 'Archivo' ? { fontWeight: 850, fontStretch: '112%', letterSpacing: '-.05em' } : { letterSpacing: '-.015em' }), ...s }}>
    {texte.split(' ').map((mot, i, L) => { const p = k(t, a + i * 0.05 * vite, a + (0.42 + i * 0.05) * vite, 0, 1), q = k(t, b, b + 0.2, 0, 1, E.in); return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', padding: '.16em .08em .24em', margin: '-.16em -.08em -.24em' }}><span style={{ display: 'inline-block', whiteSpace: 'pre', transform: `translateY(${(1 - p) * 124 - q * 124}%)` }}>{mot + (i < L.length - 1 ? '\u00a0' : '')}</span></span>; })}
  </div>
);

const Telephone: React.FC<{ z: number; ry?: number; rx?: number; cy?: number; ech?: number; children: React.ReactNode }> = ({ z, ry = 0, rx = 0, cy = CY, ech = 1, children }) => {
  const e = (1 + (ZP - 1) * z) * ech, r = 112 * z, b = 15 * z;
  return <div style={{ ...plein, perspective: 2600 }}><div style={{ ...plein, transformOrigin: '50% 50%', transform: `translateY(${(cy - H / 2) * z}px) scale(${e}) rotateY(${ry * z}deg) rotateX(${rx * z}deg)` }}>
    {z > 0.02 && <div style={{ position: 'absolute', inset: -b - 7 * z, borderRadius: r + b + 7 * z, background: 'linear-gradient(115deg,#5d5f63,#1d1e20 24%,#6f7276 50%,#17181a 78%,#55575b)', boxShadow: `0 ${80 * z}px ${130 * z}px rgba(0,0,0,.42)` }} />}
    {z > 0.02 && <div style={{ position: 'absolute', inset: -b, borderRadius: r + b, background: '#050505' }} />}
    <div style={{ ...plein, overflow: 'hidden', borderRadius: r }}>{children}</div>
  </div></div>;
};
/* doigt : points en images de la page filmée */
const Doigt: React.FC<{ f: number; P: Monde['d'] }> = ({ f, P }) => {
  if (!P.length) return null;
  let x = P[0][1], y = P[0][2];
  for (let i = 1; i < P.length; i++) if (f >= P[i - 1][0]) { const c = P[i - 1][3] ? 5 : 0; x = k(f, P[i - 1][0] + c, P[i][0], P[i - 1][1], P[i][1], E.inOut); y = k(f, P[i - 1][0] + c, P[i][0], P[i - 1][2], P[i][2], E.inOut); }
  const C = P.filter((p) => p[3]).map((p) => p[0]), o = k(f, -6, 4, 0, 1), p = C.reduce((m, c) => Math.max(m, k(f, c - 5, c, 0, 1) * (1 - k(f, c + 2, c + 14, 0, 1))), 0);
  return <div style={{ position: 'absolute', left: x, top: y, opacity: o }}>
    {C.map((c) => { const r = k(f, c, c + 24, 0, 1); return r > 0 && r < 1 ? <div key={c} style={{ position: 'absolute', left: -110, top: -110, width: 220, height: 220, borderRadius: '50%', border: `${9 * (1 - r)}px solid #fff`, boxShadow: '0 0 0 2px rgba(0,0,0,.18)', transform: `scale(${0.3 + r * 0.9})`, opacity: 1 - r }} /> : null; })}
    <div style={{ position: 'absolute', left: -48, top: -48, width: 96, height: 96, borderRadius: '50%', background: 'rgba(255,255,255,.62)', border: '5px solid #fff', transform: `scale(${1 - p * 0.28})`, boxShadow: '0 14px 40px rgba(0,0,0,.45)' }} />
  </div>;
};

const Compteur: React.FC<{ i: number; c: string; o?: number; fond: number }> = ({ i, c, o = 1, fond }) => <div style={{ position: 'absolute', left: 40, top: 162, padding: '14px 24px 16px', borderRadius: 18, background: `rgba(14,14,16,${0.62 * fond})`, opacity: o, fontFamily: 'Archivo', fontWeight: 750, fontSize: 46, letterSpacing: '-.02em', color: c, fontVariantNumeric: 'tabular-nums' }}>{i + 1}<span style={{ opacity: 0.72 }}>/10</span></div>;

const Accroche: React.FC<{ t: number; a: number; b?: number; vite?: number }> = ({ t, a, b, vite }) => <>{['Devine', 'le métier.'].map((l, i) => <Mots key={l} texte={l} t={t} a={a + i * 0.04} b={b} y={930 + i * 196} corps={212} coul="#fff" vite={vite} s={{ textShadow: '0 6px 60px rgba(60,0,35,.55)' }} />)}</>;

const OMB = '0 4px 46px rgba(0,0,0,.42)', clair = (c: string) => c.startsWith('#f');

/* un monde : gros plan mystère, réponse, puis le site dans le téléphone */
const Un: React.FC<{ m: Monde; i: number; t: number }> = ({ m, i, t }) => {
  const a = dep(m), r = rep(m), p = tel(m), fin = finDe(i), z = k(t, p, p + 0.42, 0, 1, E.inOut), gl = k(t, p + 0.04, p + 0.5, 0, 1, E.inOut), f = Math.min(m.id === 'lunettes' ? (T.a_trattoria - AV[2] - p - 0.36) * 60 : 1e9, (t - p - 0.36) * 60);
  const ry = k(t, p, fin + 0.3, m.ry, -m.ry * 0.55, E.lin), noirci = m.id === 'cape' && t > 1.8, cr = noirci ? interpolateColors(t, [1.8, 1.94], ['#ffffff', '#2a0f1e']) : m.enr ?? m.enc, ombre = clair(m.enc) ? OMB : undefined;
  const pop = k(t, r, r + 0.34, 1.14, 1), pousse = 1 + 0.045 * k(t, a, p, 0, 1, E.lin);
  return <div style={{ ...plein, background: m.fond, overflow: 'hidden' }}>
    <Mots texte={m.s} t={t} a={p + 0.2} y={262} corps={88} coul={m.txt} />
    <Telephone z={z} ry={ry} rx={2.5}>
      {/* la page est déjà en place : c'est le film qui se lève comme un store, le texte ne file jamais */}
      {gl > 0 && <Page q={m.id} f={f} />}
      {gl < 1 && <Glisse t={t} d={(x) => -k(x, p + 0.04, p + 0.5, 0, 1, E.inOut) * H} s={{ overflow: 'hidden', boxShadow: gl > 0 ? '0 30px 80px rgba(0,0,0,.45)' : undefined }}><Net id={m.id} t={t} s={{ transform: `scale(${pousse})` }} /></Glisse>}
      {gl > 0.6 && <Doigt f={f} P={m.d} />}
    </Telephone>
    {m.id === 'choco' && t > r && gl < 0.5 && <div style={{ ...plein, height: 520, background: 'linear-gradient(#0a0301 82%,rgba(10,3,1,0))', opacity: k(t, r + 0.04, r + 0.2, 0, 1, E.lin) * (1 - gl * 2) }} />}
    {gl < 0.5 && <div style={{ ...plein, transform: `translateY(${-gl * 900}px)`, opacity: 1 - gl * 1.8 }}>
      {i ? <Mots texte={m.q} t={t} a={a + 0.08} b={r - 0.22} y={m.yq ?? 300} corps={128} coul={m.enc} s={{ textShadow: ombre }} /> : <Accroche t={t} a={-1} b={r - 0.2} />}
      {t >= r && <div style={{ ...plein, transform: `scale(${pop})`, transformOrigin: `50% ${m.corps * 0.55 + 290}px` }}><div style={{ position: 'absolute', left: 0, width: W, top: 290, textAlign: 'center', fontFamily: m.pol, fontSize: m.corps, lineHeight: 1.05, color: cr, letterSpacing: '-.015em', whiteSpace: 'nowrap', textShadow: m.id === 'piscine' ? '0 0 50px rgba(255,255,255,.95),0 0 16px rgba(255,255,255,.75)' : !noirci && clair(cr) ? OMB : undefined }}>{m.r}</div></div>}
    </div>}
    <Compteur i={i} c={z > 0.5 ? m.txt : '#fff'} fond={1 - z} o={i === 8 && t > fin - AV[9] ? 0 : i ? 1 : k(t, r, r + 0.2, 0, 1)} />
  </div>;
};

/* point de la page vers l'écran, quand le téléphone est posé (sans inclinaison) */
const ecran = (x: number, y: number) => [W / 2 + (x - W / 2) * ZP, CY + (y - H / 2) * ZP];

/* passages d'un monde au suivant : [avance sur le début, durée, masque du monde qui arrive] */
const Passage: React.FC<{ i: number; t: number; children: React.ReactNode }> = ({ i, t, children }) => {
  const m = MONDES[i], a = dep(m), D = AV[i], u = (t - (a - D)) / (2 * D);
  if (i === 0) return <>{children}</>;
  if (u <= 0) return null;
  if (u >= 1) return <>{children}</>;
  const e = E.inOut(u);
  if (i === 1) return <div style={{ ...plein, opacity: k(u, 0.42, 0.62, 0, 1, E.lin), transform: `scale(${k(u, 0.35, 1, 1.9, 1)})` }}>{children}</div>;
  if (i === 2) { const [x, y] = VERRE, R = 215 * ZP + (1780 - 205 * ZP) * E.in(u); return <><div style={{ ...plein, clipPath: `circle(${R}px at ${x}px ${y}px)` }}><div style={{ ...plein, transformOrigin: `${x}px ${y}px`, transform: `scale(${k(u, 0, 1, 0.55, 1)})` }}>{children}</div></div><div style={{ position: 'absolute', left: x - R, top: y - R, width: 2 * R, height: 2 * R, borderRadius: '50%', border: `${16 + 40 * u}px solid #c8741d`, boxSizing: 'border-box', boxShadow: 'inset 0 0 40px rgba(0,0,0,.35)' }} /></>; }
  if (i === 3) return <Glisse t={t} d={(x) => (1 - E.inOut(Math.min(1, Math.max(0, (x - (a - D)) / (2 * D))))) * H}>{children}</Glisse>;
  if (i === 4) { const y = -600 + (H + 1560) * k(u, 0, 1, 0, 1, E.inOut), h = 940; return <>{y > h && <div style={{ ...plein, clipPath: `inset(0px 0px ${Math.max(0, H - (y - h + 330))}px 0px)` }}>{children}</div>}<div style={plein}><div style={{ position: 'absolute', left: 0, top: y - h, width: W, height: h + 70, background: 'linear-gradient(rgba(29,12,6,0),#1d0c06 34%)' }} /><Glisse t={t} d={(x) => -600 + (H + 1560) * k((x - (a - D)) / (2 * D), 0, 1, 0, 1, E.inOut)}><Img src={`${SEQ}/luxe/coulure.webp`} style={{ position: 'absolute', left: -120, top: 0, width: 1320, height: 560 }} /></Glisse></div></>; }
  if (i === 5) { const L = 1240, x = W + 60 - (W + L + 120) * k(u, 0, 1, 0, 1, E.inOut), d = x + L; return <>{d < W && <div style={{ ...plein, clipPath: `inset(0px 0px 0px ${Math.max(0, d - 40)}px)` }}>{children}</div>}<Glisse t={t} axe="x" d={(z) => W + 60 - (W + L + 120) * k((z - (a - D)) / (2 * D), 0, 1, 0, 1, E.inOut)}><div style={{ position: 'absolute', left: 0, top: -20, width: L, height: H + 40, background: 'linear-gradient(90deg,#3a1a0e,#24100a 8%,#2c140b 60%,#1a0a05)', boxShadow: '0 0 90px rgba(0,0,0,.7)', borderRadius: 26 }}><div style={{ position: 'absolute', inset: 74, border: '9px solid #d9a441', borderRadius: 14 }} /><div style={{ position: 'absolute', inset: 104, border: '3px solid #d9a441', borderRadius: 8 }} /><div style={{ position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', fontFamily: 'Rozha', fontSize: 210, color: '#e2b257' }}>Vesprée</div></div></Glisse></>; }
  if (i === 6) { const [x, y] = ecran(540, 560), g = 360 * e; return <><div style={{ ...plein, WebkitMaskImage: `conic-gradient(from 0deg at ${x}px ${y}px, #000 ${g}deg, transparent ${g + 0.4}deg)`, maskImage: `conic-gradient(from 0deg at ${x}px ${y}px, #000 ${g}deg, transparent ${g + 0.4}deg)` }}>{children}</div><div style={{ position: 'absolute', left: x - 9, top: y - 1900, width: 18, height: 2020, borderRadius: 9, background: 'linear-gradient(90deg,#0d1f86,#3f63ff 45%,#0a1866)', transformOrigin: '50% 1900px', transform: `rotate(${g}deg)`, boxShadow: '0 0 30px rgba(0,0,0,.4)' }} /></>; }
  if (i === 7) { const N = 8, C = 4, h = H / N; return <>{u > 0.62 && <div style={plein}>{children}</div>}{Array.from({ length: N * (C + 1) }, (_, q) => { const l = Math.floor(q / (C + 1)), c = q % (C + 1), d = (N - 1 - l) * 0.045 + random('ard' + q) * 0.05, p = k(u, d, d + 0.2, 0, 1, E.in), s = 0.62 + l * 0.02 + random('s' + q) * 0.06, w = k(u, s, s + 0.2, 0, 1, E.in), b = 34 + random('b' + q) * 22; return p <= 0 || w >= 1 ? null : <div key={q} style={{ position: 'absolute', left: (c - (l % 2 ? 0.5 : 0)) * (W / C) + 2, top: l * h - 26, width: W / C - 4, height: h + 60, background: `linear-gradient(180deg,rgb(${b},${b + 9},${b + 20}),rgb(${b + 16},${b + 25},${b + 38}))`, boxShadow: '0 10px 18px rgba(0,0,0,.55)', zIndex: 20 - l, transform: `translateY(${-(1 - p) * 700 + w * 1500}px) rotate(${(1 - p) * (random('r' + q) - 0.5) * 60 + w * (random('w' + q) - 0.5) * 80}deg)` }} />; })}</>; }
  if (i === 8) {
    const n = 300, li = (x: number, g: number) => Array.from({ length: n + 1 }, (_, j) => { const v = j / n; return [x - v * 560 + Math.sin(v * 9 + g) * 46 + Math.sin(v * 23 + g * 2) * 20 + Math.sin(v * 61 + g) * 7 + (random(g + 'g' + j) - 0.5) * 26 * random(g + 'h' + (j >> 3)), v * H] as const; });
    const x1 = -80 + (W + 860) * k(u, 0, 0.8, 0, 1, E.inOut), x2 = -80 + (W + 860) * k(u, 0.2, 1, 0, 1, E.inOut), A = li(x1, 1), B2 = li(x2, 5);
    return <><svg width={W} height={H} style={plein}><polygon points={`-900,0 ${A.map((q) => q.map((z) => z.toFixed(1)).join(',')).join(' ')} -900,${H}`} fill="#f6b900" />{Array.from({ length: 620 }, (_, j) => { const q = A[Math.floor(random('py' + j) * n)], d = random('pd' + j) ** 2.6 * 330; return <circle key={j} cx={q[0] + d} cy={q[1] + (random('pz' + j) - 0.5) * 30} r={1.2 + (1 - d / 330) ** 2 * 7 * random('pr' + j)} fill="#f6b900" opacity={1 - d / 420} />; })}</svg><div style={{ ...plein, clipPath: `polygon(0px 0px, ${B2.map((q) => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(', ')}, 0px ${H}px)` }}>{children}</div></>;
  }
  if (i === 9) { const [x0, y0] = ecran(54, ARCHE[0]), [x1, y1] = ecran(1026, ARCHE[1]), q = E.inOut(u), l = x0 * (1 - q), r = x1 + (W - x1) * q, h = y0 * (1 - q), b = y1 + (H - y1) * q, R = ((r - l) / 2) * 0.75 * (1 - q ** 3); return <div style={{ ...plein, clipPath: `path('M${l} ${b}V${h + R}A${(r - l) / 2} ${R} 0 0 1 ${r} ${h + R}V${b}Z')`, opacity: k(u, 0, 0.12, 0, 1, E.lin) }}><div style={{ ...plein, transform: `scale(${k(u, 0, 1, 1.35, 1)})` }}>{children}</div></div>; }
  return <>{children}</>;
};
/* demi-durée de chaque passage (s) et bord haut / bas de l'arche sur la page de l'hôtel */
const AV = [0, 0.32, 0.26, 0.2, 0.34, 0.24, 0.3, 0.36, 0.34, 0.3], ARCHE = [2, 849], VERRE = [412, 985];

const Mur: React.FC<{ t: number }> = ({ t }) => {
  const a = T.a_mur, g = useGlisse((x) => (1 - k(x, a + 0.15, a + 1, 0, 1)) * 340, t); if (t < a - 0.35 || t > T.a_fin + 0.6) return null;
  const v = k(t, a - 0.35, a + 0.35, 0, 1, E.inOut), y = H * 1.12 * (1 - v) - 60, pts = Array.from({ length: 28 }, (_, i) => `${(i / 27) * W},${y + Math.sin(i * 0.55 + t * 7) * 34 * (1 - v * 0.6) + Math.sin(i * 0.21 - t * 5) * 26}`), poly = pts.map((p) => p.split(',').map((n) => `${n}px`).join(' ')).join(', ');
  const q = 0.45 * k(t, a + 0.35, a + 0.75, 0, 1, E.inOut) + 0.55 * k(t, T.prix - 0.15, T.prix + 0.35, 0, 1, E.inOut), s = k(t, a + 0.15, a + 1, 0, 1);
  return <div style={{ ...plein, clipPath: v < 1 ? `polygon(${poly}, ${W}px ${H + 20}px, 0px ${H + 20}px)` : undefined, background: '#0b5561' }}>
    <Vue m={{ id: 'piscine' }} f={k(t, a - 0.35, T.a_fin + 0.6, 108, 126, E.lin)} s={{ transform: 'scale(1.06)' }} />
    <div style={{ ...plein, background: `rgba(4,34,41,${0.25 + 0.5 * q})` }} />
    {g.def}<div style={{ ...plein, perspective: 1900 }}><div style={{ position: 'absolute', left: -260, top: -420, width: 1600, height: 2800, transform: `translateY(${(1 - s) * 340}px) rotateX(18deg) rotateZ(-9deg) scale(${1.02 + 0.06 * k(t, a, T.a_fin, 0, 1, E.lin)})`, filter: `${g.filtre} ${q > 0.01 ? `brightness(${1 - 0.55 * q})` : ''}`.trim() || undefined }}>
      {[0, 1, 2, 3].map((c) => <div key={c} style={{ position: 'absolute', left: c * 402, top: (c % 2 ? -1 : 1) * (t - a) * 90 + (c % 2 ? 120 : -260) }}>{[0, 1, 2, 3].map((l) => { const m = MONDES[(c * 3 + l + (c === 3 ? 1 : 0)) % 10]; return <div key={l} style={{ position: 'absolute', top: l * 716, width: 372, height: 686, borderRadius: 46, overflow: 'hidden', border: '9px solid #0a0a0a', boxShadow: '0 40px 70px rgba(0,20,26,.5)' }}><Img src={`${SEQ}/pub/mini/${m.id}-${l % 2}.jpg`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>; })}</div>)}
    </div></div>
    <Mots texte="10 métiers." t={t} a={a + 0.5} b={T.prix - 0.3} y={720} corps={138} coul="#fff" s={{ textShadow: '0 6px 60px rgba(0,20,26,.9)' }} />
    <Mots texte="10 sites." t={t} a={a + 0.72} b={T.prix - 0.26} y={866} corps={138} coul={JAUNE} s={{ textShadow: '0 6px 60px rgba(0,20,26,.9)' }} />
    <Mots texte="Un site comme ça :" t={t} a={T.prix} b={T.a_fin - 0.1} y={660} corps={92} coul="#fff" />
    <Mots texte="1 000 €" t={t} a={T.prix + 0.32} b={T.a_fin - 0.06} y={778} corps={222} coul={JAUNE} />
    <Mots texte="tout compris." t={t} a={T.prix + 0.62} b={T.a_fin - 0.1} y={1040} corps={92} coul="#fff" />
  </div>;
};

const PV = 0.36;
const VERBES: [string, string][] = [['cuisinent', 'trattoria'], ['réparent', 'lagrive'], ['accueillent', 'altana'], ['cousent', 'cape'], ['creusent', 'piscine']];
const Fin: React.FC<{ t: number }> = ({ t }) => {
  const a = T.a_fin; if (t < a - 0.3) return null;
  const v = k(t, a - 0.3, a + 0.3, 0, 1, E.inOut), n = Math.min(4, Math.floor(Math.max(0, t - a - 0.3) / PV)), vide = t >= T.vide, o = k(t, T.boucle, T.fin - 0.02, 0, 1, E.inOut);
  const x = 80, y = 660, l = 440, h = 250, s = k(t, a + 0.1, a + 0.55, 0, 1), curseur = Math.floor((t - T.vide) * 2.2) % 2 === 0, bat = vide ? 0 : k(Math.max(0, t - a - 0.3) % PV, 0, 0.16, 0.95, 1);
  return <div style={{ ...plein, clipPath: v < 1 ? `circle(${v * 1150}px at 540px 960px)` : undefined, background: '#fff', overflow: 'hidden' }}>
    <Mots texte="On fait des sites" t={t} a={a + 0.05} y={330} corps={112} coul={NOIR} gauche={80} />
    <Mots texte="pour ceux qui" t={t} a={a + 0.15} y={462} corps={112} coul={NOIR} gauche={80} />
    {!vide && <div style={{ position: 'absolute', left: x, top: y, width: l, height: h, borderRadius: 40, overflow: 'hidden', transform: `scale(${s * bat})` }}><Img src={`${SEQ}/pub/mini/${VERBES[n][1]}-r.jpg`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>}
    {!vide && s > 0.5 && <div style={{ position: 'absolute', left: 80, top: 940, fontFamily: 'Archivo', fontWeight: 850, fontStretch: '112%', letterSpacing: '-.05em', fontSize: 150, lineHeight: 1, color: NOIR }}><span style={{ background: `linear-gradient(${JAUNE},${JAUNE}) 0 92%/100% .3em no-repeat` }}>{VERBES[n][0]}.</span></div>}
    {vide && <>
      <div style={{ position: 'absolute', left: 80, top: 940, width: 920, height: 150, borderBottom: `14px solid ${JAUNE}` }}>{curseur && <div style={{ position: 'absolute', left: 6, top: 4, width: 13, height: 134, background: NOIR }} />}</div>
      <Mots texte="Et toi ?" t={t} a={T.vide + 0.12} b={T.boucle} y={1150} corps={150} coul={NOIR} gauche={80} />
      <Mots texte="Dis ton métier" t={t} a={T.vide + 0.5} b={T.boucle} y={1330} corps={78} coul={NOIR} gauche={84} s={{ letterSpacing: '-.035em', fontWeight: 700 }} />
      <Mots texte="en commentaire." t={t} a={T.vide + 0.62} b={T.boucle} y={1420} corps={78} coul={NOIR} gauche={84} s={{ letterSpacing: '-.035em', fontWeight: 700 }} />
      <div style={{ position: 'absolute', left: 84, top: 190, fontFamily: 'Archivo', fontWeight: 900, fontStretch: '125%', letterSpacing: '-.05em', fontSize: 54, color: NOIR }}>ARZA Studio</div>
      <div style={{ position: 'absolute', left: x * (1 - o), top: y * (1 - o), width: l + (W - l) * o, height: h + (H - h) * o, borderRadius: 40 * (1 - o), overflow: 'hidden', background: '#ececec', boxShadow: o ? undefined : 'inset 0 0 0 5px #cfcfcf' }}>
        {o > 0 && <div style={{ position: 'absolute', left: (l + (W - l) * o - W) / 2, top: (h + (H - h) * o - H) / 2, width: W, height: H }}><Vue m={MONDES[0]} f={17} s={{ opacity: k(o, 0, 0.25, 0, 1, E.lin) }} /></div>}
        {o < 0.02 && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: 'Archivo', fontWeight: 850, fontSize: 170, color: '#b4b4b4' }}>?</div>}
      </div>
      {o > 0.55 && <Accroche t={t} a={T.boucle + 0.24} vite={0.4} />}
    </>}
  </div>;
};

const POL: [string, string, string?][] = [['Archivo', 'Archivo.woff2', 'font-weight:100 900;font-stretch:62% 125%'], ['Rozha', 'RozhaOne.ttf'], ['Federo', 'Federo.ttf'], ['Josefin', 'Josefin.woff2'], ['Hepta', 'Hepta.woff2'], ['Caprasimo', 'Caprasimo.woff2'], ['Besley', 'Besley.woff2'], ['Sofia', 'Sofia.woff2'], ['Saira', 'Saira.woff2'], ['Tenor', 'Tenor.woff2'], ['Philosopher', 'Philosopher.woff2']];
export const Film: React.FC<{ sous: number }> = () => {
  const { fps } = useVideoConfig(), t = useCurrentFrame() / fps;
  return <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
    <style>{POL.map(([n, f, s]) => `@font-face{font-family:${n};src:url(${staticFile('polices/' + f)});font-display:block;${s || ''}}`).join('')}</style>
    {MONDES.map((m, i) => { const av = AV[i], ap = i < 9 ? AV[i + 1] : 0.4, f = finDe(i); if (t < dep(m) - av || t > f + ap) return null; const u = (t - (f - ap)) / (2 * ap), st: S = i === 0 && u > 0 ? { transformOrigin: '540px 900px', transform: `scale(${k(u, 0, 0.8, 1, 7, E.in)})` } : {}; const v = i > 0 && t < dep(m) + av; /* opacité .999 : sinon le navigateur découpe des trous carrés dans ce qui est derrière */ return <div key={m.id} style={{ ...plein, opacity: v ? 0.999 : 1 }}><Passage i={i} t={t}>{i === 2 && u > 0 ? <Glisse t={t} d={(x) => -H * E.inOut(Math.min(1, Math.max(0, (x - (f - ap)) / (2 * ap))))}><Un m={m} i={i} t={t} /></Glisse> : <div style={{ ...plein, ...st }}><Un m={m} i={i} t={t} /></div>}</Passage></div>; })}
    <Mur t={t} /><Fin t={t} />
  </AbsoluteFill>;
};
export { DUREE };
