import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { DUREE, ENCRE, IVOIRE, JAUNE, NOIR, SEQ, T } from './contenu';

const W = 1080, H = 1920;
type F = (x: number) => number;
const E = { out: Easing.bezier(0.16, 1, 0.3, 1), inOut: Easing.bezier(0.76, 0, 0.24, 1), in: Easing.bezier(0.6, 0, 0.9, 0.3), lin: ((x) => x) as F };
const k = (t: number, a: number, b: number, x: number, y: number, e: F = E.out) => interpolate(t, [a, b], [x, y], { easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const plein: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: W, height: H };
const n4 = (n: number) => String(n).padStart(4, '0');

/* image du film 3D à l'instant f, fondue entre les deux images calculées voisines */
const Vue: React.FC<{ d: string; f: number; a?: number; z?: number; s?: React.CSSProperties; mini?: boolean }> = ({ d, f, a = 0, z = 230, s, mini }) => {
  const g = Math.max(a, Math.min(z, f)), i = Math.floor(g / 2) * 2, j = Math.min(z, i + 2), u = (g - i) / 2, m = mini ? 'm' : '';
  return <div style={{ ...plein, ...s }}><Img src={`${SEQ}/${d}/${m}${n4(i)}.jpg`} style={plein} />{u > 0.02 && j > i && <Img src={`${SEQ}/${d}/${m}${n4(j)}.jpg`} style={{ ...plein, opacity: u }} />}</div>;
};
const Coulee: React.FC<{ t: number; s?: React.CSSProperties; mini?: boolean }> = ({ t, s, mini }) => {
  const g = (((t * 12) % 24) + 24) % 24, i = Math.floor(g), u = g - i, q = (n: number) => `${SEQ}/choco/${mini ? 'm' : ''}b${String(n % 24).padStart(2, '0')}.jpg`;
  return <div style={{ ...plein, ...s }}><Img src={q(i)} style={plein} /><Img src={q(i + 1)} style={{ ...plein, opacity: u }} /></div>;
};
const Page: React.FC<{ q: string; f: number; max: number; s?: React.CSSProperties }> = ({ q, f, max, s }) => <Img src={`${SEQ}/seq/${q}/${n4(Math.max(0, Math.min(max, Math.floor(f + 1e-6))))}.jpg`} style={{ ...plein, ...s }} />;

const Mots: React.FC<{ texte: string; t: number; a: number; b?: number; taille: number; y: number; coul: string; f: string; ls?: string; ombre?: string }> = ({ texte, t, a, b = 1e9, taille, y, coul, f, ls = '-.012em', ombre }) => t < a || t > b + 0.35 ? null : (
  <div style={{ position: 'absolute', left: 0, width: W, top: y, textAlign: 'center', fontFamily: f, fontSize: taille, lineHeight: 1.12, letterSpacing: ls, color: coul, whiteSpace: 'nowrap', textShadow: ombre, ...(f === 'Archivo' ? { fontWeight: 900, fontStretch: '125%', letterSpacing: '-.035em' } : {}) }}>
    {texte.split(' ').map((m, i) => { const p = k(t, a + i * 0.06, a + 0.5 + i * 0.06, 0, 1), q = k(t, b, b + 0.24, 0, 1, E.in); return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', padding: '.14em .06em .2em', margin: '-.14em -.06em -.2em' }}><span style={{ display: 'inline-block', whiteSpace: 'pre', transform: `translateY(${(1 - p) * 118 - q * 118}%)` }}>{m + (i < texte.split(' ').length - 1 ? '\u00a0' : '')}</span></span>; })}
  </div>
);

/* téléphone : `z` = 0 plein écran, 1 posé au milieu */
const TW = 0.64, TY = 1034;
const Telephone: React.FC<{ z: number; ry?: number; rx?: number; dy?: number; x?: number; clair?: boolean; children: React.ReactNode }> = ({ z, ry = 0, rx = 0, dy = 0, x = 1, clair, children }) => {
  const e = (1 + (TW - 1) * z) * x, r = 118 * z, b = 17 * z;
  return <div style={{ ...plein, perspective: 2600 }}><div style={{ ...plein, transformOrigin: '50% 50%', transform: `translateY(${(TY - H / 2) * z + dy}px) scale(${e}) rotateY(${ry * z}deg) rotateX(${rx * z}deg)` }}>
    {z > 0.02 && <div style={{ position: 'absolute', inset: -b - 9 * z, borderRadius: r + b + 9 * z, background: clair ? 'linear-gradient(115deg,#f4f1ec,#8d8b88 22%,#e9e6e0 48%,#75736f 78%,#d8d5cf)' : 'linear-gradient(115deg,#e2b27c,#5b3315 22%,#c98b52 48%,#42230d 78%,#a56d3a)', boxShadow: `0 ${90 * z}px ${150 * z}px rgba(${clair ? '40,36,30,.42' : '0,0,0,.65'})` }} />}
    {z > 0.02 && <div style={{ position: 'absolute', inset: -b, borderRadius: r + b, background: '#050505' }} />}
    <div style={{ ...plein, overflow: 'hidden', borderRadius: r }}>{children}</div>
  </div></div>;
};
const Doigt: React.FC<{ t: number; P: [number, number, number][]; clics?: number[]; a: number; b: number; clair?: boolean }> = ({ t, P, clics = [], a, b, clair }) => {
  if (t < a || t > b + 0.25) return null;
  let x = P[0][1], y = P[0][2];
  for (let i = 1; i < P.length; i++) if (t >= P[i - 1][0]) { x = k(t, P[i - 1][0], P[i][0], P[i - 1][1], P[i][1], E.inOut); y = k(t, P[i - 1][0], P[i][0], P[i - 1][2], P[i][2], E.inOut); }
  const o = k(t, a, a + 0.2, 0, 1) * k(t, b, b + 0.2, 1, 0, E.lin), p = clics.reduce((m, c) => Math.max(m, k(t, c - 0.08, c, 0, 1) * (1 - k(t, c + 0.04, c + 0.26, 0, 1))), 0), c0 = clair ? '20,26,41' : '251,243,228';
  return <div style={{ position: 'absolute', left: x, top: y, opacity: o }}>
    {clics.map((c) => { const r = k(t, c, c + 0.45, 0, 1); return r > 0 && r < 1 ? <div key={c} style={{ position: 'absolute', left: -90, top: -90, width: 180, height: 180, borderRadius: '50%', border: `${7 * (1 - r)}px solid rgb(${c0})`, transform: `scale(${0.35 + r * 0.9})`, opacity: 1 - r }} /> : null; })}
    <div style={{ position: 'absolute', left: -39, top: -39, width: 78, height: 78, borderRadius: '50%', background: `rgba(${c0},${clair ? 0.3 : 0.5})`, border: `4px solid rgba(${c0},.95)`, transform: `scale(${1 - p * 0.3})`, boxShadow: '0 12px 34px rgba(0,0,0,.35)' }} />
  </div>;
};

const Choco: React.FC<{ t: number }> = ({ t }) => {
  if (t > T.tourbillon + 0.5) return null;
  const z = k(t, T.tel, T.tel + 0.6, 0, 1, E.inOut) * (1 - k(t, T.plein - 0.3, T.plein + 0.3, 0, 1, E.inOut)), ry = k(t, T.tel, T.plein, -13, 9, E.inOut), fp = (t - T.defile) * 60 + 38;
  const z2 = k(t, T.boite - 0.12, T.boite + 0.42, 0, 1, E.inOut) * (1 - k(t, T.tourbillon - 0.42, T.tourbillon, 0, 1, E.in)), f2 = k(t, T.plein - 0.3, T.boite + 0.1, 181, 230, E.lin), fb = (t - T.boite - 0.1) * 60;
  const page = k(t, T.tel + 0.1, T.tel + 0.42, 0, 1, E.lin), boule = k(t, T.plein + 0.02, T.plein + 0.3, 0, 1, E.lin), fondu = k(t, T.boite + 0.08, T.boite + 0.4, 0, 1, E.inOut);
  return <div style={plein}>
    <div style={{ ...plein, background: '#120603' }} />
    {z > 0.02 && <><Coulee t={t} mini s={{ transform: 'scale(1.25)', opacity: 0.8 * (1 - k(t, 3.2, 4.2, 0, 0.6)) }} /></>}
    {z2 > 0.02 && <Vue d="choco" f={140} mini s={{ transform: 'scale(1.3)', opacity: 0.55 }} />}
    <Mots texte="On fait défiler," t={t} a={T.tel + 0.34} b={T.plein - 0.42} taille={88} y={138} coul={IVOIRE} f="Rozha" />
    <Mots texte="le chocolat fond." t={t} a={T.tel + 0.5} b={T.plein - 0.38} taille={88} y={232} coul={IVOIRE} f="Rozha" />
    <Mots texte="On remplit sa boîte," t={t} a={T.boite + 0.3} b={T.tourbillon - 0.5} taille={86} y={138} coul={IVOIRE} f="Rozha" />
    <Mots texte="on commande." t={t} a={T.boite + 0.46} b={T.tourbillon - 0.46} taille={86} y={230} coul={IVOIRE} f="Rozha" />
    {t < T.plein + 0.35 && <Telephone z={z} ry={ry} rx={4}>
      {t < T.tel + 0.5 && <Coulee t={t} s={{ transform: `scale(${1 + 0.05 * (1 - k(t, 0, T.tel + 0.4, 0, 1, E.inOut))})` }} />}
      {page > 0 && <Page q="choco1" f={fp} max={151} s={{ opacity: page }} />}
      {boule > 0 && <Vue d="choco" f={f2} s={{ opacity: boule }} />}
      <Doigt t={t} a={T.defile + 0.05} b={T.plein - 0.5} P={[[T.defile, 760, 1420], [T.defile + 0.4, 760, 760], [T.defile + 0.6, 760, 1420], [T.defile + 0.9, 760, 800], [T.defile + 1.07, 760, 1420], [T.defile + 1.42, 760, 700]]} />
    </Telephone>}
    {t >= T.plein + 0.35 && <Telephone z={z2} ry={k(t, T.boite, T.tourbillon, 11, -8, E.inOut)} rx={3}>
      {fondu < 1 && <Vue d="choco" f={f2} />}
      {fondu > 0 && <div style={{ ...plein, transform: `translateY(${(1 - fondu) * H}px)` }}><Page q="choco2" f={fb} max={149} /></div>}
    </Telephone>}
    <Mots texte="Devine le prix" t={t} a={-1} b={T.tel - 0.12} taille={138} y={1190} coul={IVOIRE} f="Rozha" />
    <Mots texte="de ce site." t={t} a={-1} b={T.tel - 0.08} taille={138} y={1330} coul={IVOIRE} f="Rozha" />
    <Mots texte="Tout est modelé en 3D." t={t} a={T.plein + 0.5} b={T.boite - 0.16} taille={82} y={1390} coul={IVOIRE} f="Rozha" />
  </div>;
};

/* le tourbillon de chocolat devient le guilloché du cadran */
const CX = 540, CY = 930, L0 = 2200;
const Tourne: React.FC<{ t: number }> = ({ t }) => {
  const a = T.tourbillon - 0.12, m = T.montre;
  if (t < a || t > T.rubis + 0.3) return null;
  const o = k(t, a, a + 0.2, 0, 1, E.lin), f = k(t, a, m + 0.1, 60, 89, E.lin), r = k(t, a, m + 0.05, 0, 78, E.in), e = k(t, a, m + 0.05, 1.25, 2.5, E.in), v = k(t, m - 0.1, m + 0.08, 0, 1, E.lin);
  const q = k(t, m - 0.1, m + 0.75, 0, 1), er = -92 * (1 - q), es = 0.92 + 1.5 * (1 - q) ** 1.5 + k(t, m + 0.75, T.rubis - 0.35, 0, 0.04, E.lin), pl = k(t, T.rubis - 0.38, T.rubis + 0.12, 0, 1, E.in), s = es * (1 + pl * 5);
  const bx = CX, by = CY + 0.182 * L0 * es * 1.0; // rubis du balancier sur la photo de face
  return <div style={{ ...plein, opacity: t < m ? o : 1 }}>
    {v < 1 && <Vue d="choco" f={f} a={60} z={90} s={{ transformOrigin: '50% 48%', transform: `rotate(${r}deg) scale(${e})` }} />}
    {v > 0 && <div style={{ ...plein, opacity: v * (1 - k(t, T.rubis + 0.02, T.rubis + 0.14, 0, 1, E.lin)), background: '#d9d0c6', overflow: 'hidden' }}>
      <Img src={`${SEQ}/loupe.webp`} style={{ position: 'absolute', left: CX - L0 / 2, top: CY - L0 / 2, width: L0, height: L0, transformOrigin: '50% 50%', transform: `translate(0px,${-(by - H / 2) * pl}px) scale(${s}) rotate(${er}deg)`, ...(pl > 0 ? { transformOrigin: `50% ${50 + 18.2}%`, transform: `translate(0px,${(by - (CY + 0.182 * L0)) - (by - H / 2) * pl}px) scale(${s})` } : {}) }} />
    </div>}
    {t > m + 0.24 && t < T.rubis && <div style={{ position: 'absolute', left: 190, width: 700, top: 236, height: 176, background: '#e7e3db', boxShadow: '0 26px 60px rgba(60,28,14,.35)', clipPath: `inset(${k(t, T.rubis - 0.4, T.rubis - 0.16, 0, 100, E.in)}% 0 ${k(t, m + 0.24, m + 0.62, 100, 0, E.inOut)}% 0)` }} />}
    <Mots texte="Et celui-là ?" t={t} a={m + 0.42} b={T.rubis - 0.44} taille={112} y={258} coul={ENCRE} f="Federo" ls="0" />
  </div>;
};
const Montre: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.rubis - 0.02 || t > T.prix + 0.7) return null;
  const c = T.rouage, z = k(t, T.choix - 0.1, T.choix + 0.5, 0, 1, E.inOut), fp = (t - T.choix - 0.1) * 60, fondu = k(t, T.choix + 0.05, T.choix + 0.42, 0, 1, E.inOut), CL = T.choix + 0.1, G = CL + 1.72, g = k(t, G, G + 0.8, 0, 1, E.inOut);
  return <div style={plein}><div style={{ ...plein, background: 'radial-gradient(120% 80% at 50% 45%,#e7e3db,#c9c3b8)' }} />
    <Mots texte="On choisit son cadran," t={t} a={T.choix + 0.32} b={T.choix + 1.78} taille={82} y={146} coul={ENCRE} f="Federo" ls="0" />
    <Mots texte="on change d’avis." t={t} a={T.choix + 0.48} b={T.choix + 1.82} taille={82} y={240} coul={ENCRE} f="Federo" ls="0" />
    <Telephone z={z} ry={k(t, T.choix, G, -11, 6, E.inOut) * (1 - g)} rx={3 * (1 - g)} x={1 + 1.12 * g + k(t, G + 0.7, T.prix + 0.6, 0, 0.1, E.lin)} dy={-160 * g} clair>
      {fondu < 1 && (t < c ? <Vue d="tierce" f={k(t, T.rubis - 0.02, c, 80, 102, E.lin)} a={0} z={102} s={{ transform: `scale(${k(t, T.rubis, c, 1, 1.12, E.lin)})` }} /> : <Vue d="tierce" f={104 + 126 * Easing.bezier(0.3, 0.12, 0.35, 1)(Math.min(1, (t - c) / 2.35))} a={104} />)}
      {fondu > 0 && <div style={{ ...plein, transform: `translateY(${(1 - fondu) * H}px)` }}><Page q="tierce1" f={fp} max={239} /></div>}
      <Doigt t={t} clair a={CL + 0.25} b={CL + 1.62} clics={[26, 54, 82].map((f) => CL + f / 60)} P={[[CL, 800, 1880], [CL + 0.4, 130, 1596], [CL + 0.56, 130, 1596], [CL + 0.86, 130, 1822], [CL + 1.04, 130, 1822], [CL + 1.33, 130, 1369]]} />
    </Telephone>
    <Mots texte="On grave ses initiales." t={t} a={T.choix + 2.5} taille={88} y={250} coul={ENCRE} f="Federo" ls="0" />
    <Mots texte="Chaque pièce est dessinée." t={t} a={c + 1.35} b={T.choix - 0.16} taille={80} y={1400} coul={ENCRE} f="Federo" ls="0" />
  </div>;
};

/* une aiguille balaie l'écran ; derrière elle, le prix */
const Rouleau: React.FC<{ t: number; a: number; c: string; i: number }> = ({ t, a, c, i }) => {
  const h = 250, tours = 14 + i * 5, d = 0.62 + i * 0.13, p = k(t, a, a + d, 0, 1, Easing.bezier(0.2, 0.7, 0.2, 1)), y = p * tours, v = Array.from({ length: tours + 1 }, (_, j) => String((Number(c) + (tours - j) * 7) % 10));
  return <span style={{ display: 'inline-block', height: h, width: 152, overflow: 'hidden', verticalAlign: 'top' }}><span style={{ display: 'block', transform: `translateY(${-y * h}px)` }}>{v.map((x, j) => <span key={j} style={{ display: Math.abs(j - y) < 1.6 ? 'block' : 'block', height: h, lineHeight: `${h}px`, textAlign: 'center' }}>{x}</span>)}</span></span>;
};
const Fin: React.FC<{ t: number }> = ({ t }) => {
  const a = T.prix; if (t < a) return null;
  const g = k(t, a, a + 0.62, 0, 360, E.inOut), b = T.chiffre, c = T.marque, q = k(t, c + 0.1, c + 0.55, 0, 1), bt = k(t, c + 0.42, c + 0.8, 0, 1), o = k(t, b, b + 0.16, 0, 1, E.lin) * k(t, c - 0.1, c + 0.08, 1, 0, E.lin), s = k(t, b + 1.02, b + 1.1, 1, 1.05, E.lin) - k(t, b + 1.1, b + 1.4, 0, 0.05);
  const mask = g < 360 ? { WebkitMaskImage: `conic-gradient(from 0deg at 50% 50%,#000 ${g}deg,transparent ${g + 0.25}deg)`, maskImage: `conic-gradient(from 0deg at 50% 50%,#000 ${g}deg,transparent ${g + 0.25}deg)` } : {};
  const u = k(t, T.boucle, T.fin - 0.12, 0, 1, E.in), bord = Array.from({ length: 28 }, (_, i) => { const x = i / 27, y = u * 2500 - 260 + 230 * Math.exp(-(((x - 0.5) / 0.09) ** 2)) + 120 * Math.sin(x * 9 + 1) * Math.exp(-(((x - 0.2) / 0.2) ** 2)) + 90 * Math.sin(x * 13) * (x > 0.6 ? 1 : 0.2); return `${x * W},${y}`; }).join(' ');
  return <div style={plein}><div style={{ ...plein, background: JAUNE, ...mask }}>
    <Mots texte="Alors," t={t} a={a + 0.4} b={b - 0.12} taille={150} y={760} coul={NOIR} f="Archivo" />
    <Mots texte="combien ?" t={t} a={a + 0.5} b={b - 0.09} taille={150} y={920} coul={NOIR} f="Archivo" />
    {t > b && t < c + 0.2 && <div style={{ ...plein, opacity: o }}>
      <div style={{ position: 'absolute', left: 0, width: W, top: 700, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 900, fontStretch: '125%', fontSize: 236, letterSpacing: '-.05em', color: NOIR, whiteSpace: 'nowrap', transform: `scale(${s})` }}><Rouleau t={t} a={b} c="1" i={0} /><span style={{ display: 'inline-block', width: 34 }} />{['0', '0', '0'].map((x, i) => <Rouleau key={i} t={t} a={b} c={x} i={i + 1} />)}<span style={{ display: 'inline-block', height: 250, lineHeight: '250px', verticalAlign: 'top', marginLeft: 34 }}>€</span></div>
    </div>}
    <Mots texte="tout compris." t={t} a={b + 1.06} b={c - 0.14} taille={112} y={986} coul={NOIR} f="Archivo" />
    <div style={{ position: 'absolute', left: 0, width: W, top: 1150, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 600, fontSize: 46, lineHeight: 1.28, color: NOIR, opacity: k(t, b + 1.35, b + 1.6, 0, 1) * k(t, c - 0.12, c + 0.06, 1, 0, E.lin), transform: `translateY(${(1 - k(t, b + 1.35, b + 1.75, 0, 1)) * 50}px)` }}>Pages, textes, images,<br />nom de domaine et hébergement<br />la première année.</div>
    {t > c && <><div style={{ position: 'absolute', left: 0, width: W, top: 560, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 900, fontStretch: '125%', letterSpacing: '-.035em', fontSize: 128, color: NOIR, opacity: q, transform: `translateY(${(1 - q) * 110}px)` }}>ARZA Studio</div>
      <div style={{ position: 'absolute', left: 0, width: W, top: 726, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 600, fontSize: 52, lineHeight: 1.18, color: NOIR, opacity: k(t, c + 0.2, c + 0.55, 0, 1), transform: `translateY(${(1 - k(t, c + 0.2, c + 0.65, 0, 1)) * 80}px)` }}>Un site qui ressemble<br />à ton métier.</div>
      <div style={{ position: 'absolute', left: W / 2 - 230, top: 936, width: 460, height: 124, borderRadius: 99, background: NOIR, color: '#fff', display: 'grid', placeItems: 'center', fontFamily: 'Archivo', fontWeight: 700, fontSize: 48, transform: `scale(${bt})` }}>Écris-nous</div>
      {([['choco1', 6, -1], ['tierce1', 12, 1]] as [string, number, number][]).map(([q, f, d], i) => { const m = k(t, c + 0.3 + i * 0.1, c + 1.15 + i * 0.1, 0, 1); return <div key={q} style={{ position: 'absolute', left: W / 2 + d * 232 - 205, top: 1268 + (i ? 54 : 0) + (1 - m) * 760, width: 410, height: 729, transform: `rotate(${d * (3 + 9 * (1 - m))}deg)`, borderRadius: 50, border: '9px solid #0b0b0b', overflow: 'hidden', boxShadow: '0 40px 80px rgba(90,66,0,.42)' }}><Img src={`${SEQ}/seq/${q}/${n4(f)}.jpg`} style={{ width: '100%', display: 'block' }} /></div>; })}
      <div style={{ position: 'absolute', left: 0, width: W, top: 1096, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 500, fontSize: 27, color: NOIR, opacity: k(t, c + 0.55, c + 0.85, 0, 0.8) }}>Sites de démonstration, marques inventées.</div></>}
  </div>
    {g < 360 && <div style={{ ...plein, transform: `rotate(${g}deg)` }}><div style={{ position: 'absolute', left: W / 2 - 26, top: H / 2 - 1150, width: 52, height: 1260, background: 'linear-gradient(90deg,#0f2f9e 0 50%,#2f5fe0 50%)', clipPath: 'polygon(50% 0,100% 70%,62% 100%,38% 100%,0 70%)' }} /></div>}
    {g < 360 && <div style={{ position: 'absolute', left: W / 2 - 34, top: H / 2 - 34, width: 68, height: 68, borderRadius: '50%', background: 'radial-gradient(circle at 38% 32%,#6f95ff,#0d2a92 70%)' }} />}
    {u > 0 && <><svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}><defs><linearGradient id="ch" x1="0" x2="1"><stop offset="0" stopColor="#1c0903" /><stop offset=".42" stopColor="#4a2110" /><stop offset=".5" stopColor="#7a3f1f" /><stop offset=".58" stopColor="#3a180a" /><stop offset="1" stopColor="#160602" /></linearGradient></defs><polygon points={`0,-300 ${bord} ${W},-300`} fill="url(#ch)" stroke="#7a3f1f" strokeWidth={5} strokeLinejoin="round" /></svg>
      <Coulee t={t - T.fin} s={{ opacity: k(t, T.fin - 0.2, T.fin - 0.02, 0, 1, E.lin), transform: 'scale(1.05)' }} />
      <div style={{ opacity: k(t, T.fin - 0.16, T.fin - 0.02, 0, 1, E.lin) }}><Mots texte="Devine le prix" t={t} a={-1} taille={138} y={1190} coul={IVOIRE} f="Rozha" /><Mots texte="de ce site." t={t} a={-1} taille={138} y={1330} coul={IVOIRE} f="Rozha" /></div></>}
  </div>;
};

export const Film: React.FC<{ sous: number }> = () => {
  const { fps } = useVideoConfig(), t = useCurrentFrame() / fps;
  return <AbsoluteFill style={{ background: '#120603', overflow: 'hidden' }}>
    <style>{`@font-face{font-family:Archivo;src:url(${staticFile('polices/Archivo.woff2')}) format('woff2');font-weight:100 900;font-stretch:62% 125%;font-display:block}@font-face{font-family:Rozha;src:url(${staticFile('polices/RozhaOne.ttf')});font-display:block}@font-face{font-family:Federo;src:url(${staticFile('polices/Federo.ttf')});font-display:block}`}</style>
    <Choco t={t} /><Montre t={t} /><Tourne t={t} /><Fin t={t} />
  </AbsoluteFill>;
};
export { DUREE };
