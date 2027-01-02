import React from 'react';
import { AbsoluteFill, Img, interpolateColors, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { choc, E, G, Gout, k, Lettre, Ligne, Plan, Pose, Rayons, ressort, Seq, Svg, Tranche, vie } from './base';

export const DUREE = 30.6;
/** les moments du film, en secondes ; son.py lit les mêmes */
export const T = {
  POP: 0.8, L2: 1.5, DEFILE: 2.75, ROUGE: 4.15, FIGE: 4.95, REPREND: 6.75, MACRO: 7.05, S2: 9.6, PAGE: 11.05, S3: 11.3, C1: 12.25, C2: 13.1, SAUT: 13.92,
  S4: 14.22, FERME: 15.44, BOITE: 16.07, CLIC: 17.05, ZOOM: 17.95, REMONTE: 18.6, ANNEAU: 20.9, SERRE: 23.4, S5: 24, ARZA: 25.25, PANNEAU: 25.5, BIO: 27.65, RETOUR: 29.25,
};
/** rythme du montage : temps du film -> temps de la scène (ouverture, arrêt sur image et plongée resserrés, liste de l'offre tenue plus longtemps) ; mêmes nombres dans film3d.py, son.py lit ceux-ci */
export const RYTHME = [[0, 0], [0.5, 0.8], [4.65, 4.95], [5.85, 6.75], [7, 7.9], [8.1, 9.6], [25.1, 26.6], [27.5, 27.5], [40, 40]];
const passe = (v: number, de: number, vers: number) => { const i = Math.max(1, RYTHME.findIndex((p) => v < p[de])), [a, b] = [RYTHME[i - 1], RYTHME[i]]; return a[vers] + ((v - a[de]) * (b[vers] - a[vers])) / (b[de] - a[de]); };
const scene = (t: number) => passe(t, 0, 1);
export const film = (t: number) => passe(t, 1, 0);
const CHUTES = [0.24, 0.47, 0.67, 0.84, 0.98, 1.1].map((a) => T.S4 + a);
/** vrai dans la version de 15 s : autre accroche, pages sans titre (il est au-dessus du téléphone), autre appel à l'action */
export const Version = React.createContext(false);
export const SOMBRE = '#1C0B38';
const alea = (s: string, a: number, b: number) => a + (b - a) * random(s);
/** le temps qui s'arrête entre FIGE et REPREND */
const gele = (t: number) => (t < T.FIGE ? t : t < T.REPREND ? T.FIGE : t - (T.REPREND - T.FIGE));
const angleHero = (t: number) => ((t / DUREE) * 360 * 3) / 28 + (360 / 28) * 2 * k(t, 0.1, 2.2, 0, 1, E.inOut);

/* ---------- 1. accueil jaune ---------- */
const TitreHero: React.FC<{ t: number }> = ({ t }) => {
  const court = React.useContext(Version);
  const f = (ligne: number, w: number) => (i: number, n: number, u: number): Lettre => {
    const entree = t < 0 ? vie(t, -0.85 + ligne * 0.08, 99, i, u, w) : {};
    const s = court ? 0 : k(t, T.L2 + i * 0.012, T.L2 + i * 0.012 + 0.16, 0, 1, E.in), p = k(t, 0, T.POP, 0, 1, E.in) * (t < T.POP ? 1 : 0);
    const d = t - T.POP - Math.abs(u - 0.5) * 0.14 - (1 - ligne) * 0.05, saut = d > 0 && d < 0.4 ? Math.sin((Math.PI * d) / 0.4) : 0;
    const ecr = d > 0.4 ? choc(d, 0.4, 0.22, 24, 9) : 0;
    return {
      w: Math.min(w + 10, entree.w ?? w) - p * 10 + (d > 0 ? 12 * Math.exp(-5 * d) * Math.sin(Math.min(d * 9, 9)) : 0), x: p * 3 * Math.sin(t * 95 + i * 2),
      y: (entree.y ?? 0) - 74 * saut * (0.75 + 0.5 * random(`h${ligne}${i}`)) + p * 3 * Math.sin(t * 110 + i * 1.7) - s * 60, r: saut * alea(`r${ligne}${i}`, -13, 13),
      sy: (entree.sy ?? 1) * (1 - 0.07 * p) * (1 - ecr) * (1 - s), sx: (entree.sx ?? 1) * (1 + ecr * 0.6), o: s >= 1 ? 0 : entree.o ?? 1,
    };
  };
  const c = G.citron.e;
  if (court) return <><Ligne t="TON SITE" y={304} taille={230} w={78} c={c} f={f(0, 78)} /><Ligne t="FAIT ÇA ?" y={482} taille={230} w={74} c={G.citron.a} f={f(1, 74)} /></>;
  return (
    <>
      {t < T.L2 + 0.35 && <><Ligne t="NE SCROLLE" y={318} taille={250} w={62} c={c} f={f(0, 62)} /><Ligne t="PAS." y={508} taille={250} w={150} c={G.citron.a} f={f(1, 146)} /></>}
      {t > T.L2 && ['CE SITE', 'LE FAIT', 'POUR TOI.'].map((l, j) => <Ligne key={l} t={l} y={284 + j * 128} taille={168} w={[142, 146, 110][j]} c={j === 2 ? G.citron.a : c} f={(i, n, u) => vie(t, T.L2 + 0.13 + j * 0.09, 9, i, u, [142, 146, 110][j], 0.022)} />)}
    </>
  );
};
export const Bulles: React.FC<{ t: number; devant?: boolean }> = ({ t, devant }) => (
  <Svg>
    {t > T.POP && t < 4.2 && Array.from({ length: devant ? 14 : 46 }, (_, i) => {
      const n = `${devant ? 'd' : 'b'}${i}`, d = t - T.POP - alea(n + 'a', 0, devant ? 0.5 : 1.5), R = alea(n + 'r', 6, devant ? 26 : 21), v = alea(n + 'v', 420, 900);
      if (d < 0) return null;
      const x = 575 + alea(n + 'x', -60, 60) + alea(n + 'd', -330, 330) * (1 - Math.exp(-2.2 * d)) + 14 * Math.sin(d * 7 + i), y = 660 - v * d + 40 * d * d, g = Math.min(1, d * 7);
      return <g key={i} transform={`translate(${x} ${y}) scale(${g})`}><circle r={R} fill="#FFF6DE" opacity={0.42} /><circle r={R} fill="none" stroke="#FFF6DE" strokeWidth={3} opacity={0.95} /><circle cx={-R * 0.35} cy={-R * 0.35} r={R * 0.2} fill="#fff" /></g>;
    })}
    {!devant && t > T.POP && t < T.POP + 0.45 && Array.from({ length: 22 }, (_, i) => {
      const a = -Math.PI / 2 + alea(`g${i}`, -1.15, 1.15), d = (t - T.POP) / 0.45, L = alea(`l${i}`, 220, 470), r1 = L * E.out(d), r0 = L * E.out(Math.max(0, d - 0.28) / 0.72);
      return <line key={i} x1={575 + Math.cos(a) * r0} y1={655 + Math.sin(a) * r0} x2={575 + Math.cos(a) * r1} y2={655 + Math.sin(a) * r1} stroke="#FFF6DE" strokeWidth={alea(`e${i}`, 5, 13) * (1 - d)} strokeLinecap="round" />;
    })}
  </Svg>
);
const FondCitron: React.FC<{ t: number }> = ({ t }) => <><Plan s={{ background: G.citron.f }} /><Svg><Rayons c={G.citron.r} x={540} y={1130} a={angleHero(t)} /></Svg></>;
export const Hero: React.FC<{ t: number; def?: number }> = ({ t, def = 0 }) => (
  <Plan s={{ overflow: 'hidden' }}>
    <FondCitron t={t} />
    <Plan s={{ transform: `translateY(${-def}px)` }}><Bulles t={t} /><TitreHero t={t} /></Plan>
  </Plan>
);

/* ---------- 2. l'auvent passe, la canette change de goût ---------- */
const bord = (y: number, ry: number, bas: boolean) => {
  let s = `M0 ${y.toFixed(1)}`;
  for (let i = 0; i < 10; i++) s += `a54 ${ry.toFixed(1)} 0 0 0 108 0`;
  return s + (bas ? 'V2200H0Z' : 'V-400H0Z');
};
export const Rouge: React.FC<{ t: number; y?: number; ry?: number }> = ({ t, y = -400, ry = 54 }) => {
  const g = gele(t);
  return (
    <Plan s={{ clipPath: `path('${bord(y, ry, true)}')`, background: G.sanguine.f }}>
      <Svg><Rayons c={G.sanguine.r} x={540} y={k(t, T.MACRO, T.MACRO + 0.8, 1040, 1378, E.inOut)} a={g * 5} /></Svg>
      <Svg><path d={bord(y + 26, ry, false)} fill="#3D0720" opacity={0.22} /></Svg>
    </Plan>
  );
};
/** le titre tombe, puis se fige en plein rebond avec tout le reste */
const TitreFige: React.FC<{ t: number }> = ({ t }) => {
  const z = k(t, T.MACRO - 0.12, T.MACRO + 0.45, 1, 4.2, E.in), g = gele(t), suite = Math.max(0, t - T.REPREND);
  const chute = (i: number, n: number, u: number): Lettre => {
    const a = T.ROUGE + 0.28 + i * 0.03, e = k(t, a, T.FIGE, 0, 1, (x) => x * x), p = 1 - Math.min(1, ressort(suite, 0, 0.35, 20)) + (suite > 0 ? 0 : 0);
    return { y: (1 - e) * -700 + e * p * alea(`s${i}`, -34, 20), r: (1 - e) * alea(`q${i}`, -90, 90) + e * p * alea(`q${i}`, -9, 9), w: 104, sy: 1 + (suite > 0 ? choc(suite, 0.03 + u * 0.05, 0.25, 26, 9) : 0), o: t > a ? 1 : 0 };
  };
  void g;
  return (
    <Plan s={{ transform: `scale(${z})`, transformOrigin: '540px 1040px' }}>
      <Ligne t="TON CLIENT" y={300} taille={170} w={88} c={G.sanguine.p} f={(i, n, u) => vie(gele(t), T.ROUGE - 0.05, 99, i, u, 88, 0.022)} />
      <Ligne t="S'ARRÊTE." y={446} taille={170} w={104} c={G.sanguine.p} f={chute} />
    </Plan>
  );
};
const Auvent: React.FC<{ y: number; ry: number }> = ({ y, ry }) => (
  <Svg>{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${i * 108} ${y - 150}h109V${y}a54.5 ${ry} 0 0 1 -109 0Z`} fill={i % 2 ? '#FFF6DE' : '#FF4A2E'} />)}<rect y={y - 160} width={1080} height={26} fill="#25104A" /></Svg>
);

/* ---------- 3. l'étiquette à plat devient la page ---------- */
const TitreRam: React.FC<{ t: number; c: string; cible: number; mot: string; a: number; b?: number; taille: number; y?: number }> = ({ t, c, cible, mot, a, b = 99, taille, y = 318 }) => (
  <Ligne police="Ram" t={mot} x={cible} y={y} taille={taille} w={100} c={c} f={(i, n, u) => vie(t, a, b, i, u, 100, 0.028)} />
);
const Curseur: React.FC<{ x: number; y: number; clic: number }> = ({ x, y, clic }) => (
  <Svg><g transform={`translate(${x} ${y}) scale(${1.25 * (1 - 0.2 * clic)}) rotate(${-8 * clic})`}>
    <path d="M6 10 6 100 28 80 44 116 64 107 48 72 78 70Z" fill="#1C0B38" opacity={0.25} transform="translate(8 12)" />
    <path d="M0 0 0 92 22 72 38 108 58 99 42 64 72 62Z" fill="#fff" stroke="#1C0B38" strokeWidth={8} strokeLinejoin="round" />
  </g></Svg>
);
const PASTILLES: [Gout, number][] = [['sanguine', 330], ['vert', 540], ['citron', 750]];
const appui = (t: number, a: number) => (t < a - 0.07 ? 0 : t < a ? (t - a + 0.07) / 0.07 : Math.max(0, 1 - (t - a) / 0.12));
const PageGout: React.FC<{ t: number; g: Gout }> = ({ t, g }) => {
  const c = G[g], m = k(t, 11.1, 11.62, 0, 1, E.inOut), roule = k(t, 11.1, 11.68, 0, 1, E.inOut), choisi = t < T.C1 + 0.02 ? 'sanguine' : t < T.C2 + 0.02 ? 'vert' : 'citron';
  const s = 1.3157, r = 1.3654, lab = (u: number) => 540 + (u - 512) * s, vy = (v: number) => -1.2 + v * r, haut = k(t, T.PAGE, T.PAGE + 0.45, 0, -330, E.in), bas = k(t, T.PAGE, T.PAGE + 0.42, 0, 330, E.in);
  const court = React.useContext(Version), def = k(t, T.SAUT, T.SAUT + 0.5, 0, 1920, E.inOut), tm = 160, lIl = 0.797 * tm, lMot = 4.769 * tm, x0 = 540 - (lIl + lMot) / 2;
  return (
    <Plan s={{ background: c.f, overflow: 'hidden' }}>
      <Svg><Rayons c={t < 11.4 && g === 'sanguine' ? interpolateColors(t, [11, 11.4], ['#FF6B4A', c.r]) : c.r} x={540} y={k(m, 0, 1, 1378, 860, E.lin)} a={k(t, T.PAGE, 14.4, 0, 22, E.lin)} ky={k(m, 0, 1, r / s, 1, E.lin)} /></Svg>
      <Plan s={{ transform: `translateY(${-def}px)` }}>
        <Svg>
          {PASTILLES.map(([p, x], i) => {
            const e = p === 'sanguine' ? k(t, 11.6, 11.7, 0, 1) : ressort(t, 11.5 + i * 0.07, 0.42, 18), on = p === choisi, q = ressort(t, p === 'vert' ? T.C1 : p === 'citron' ? T.C2 : 11.6, 0.4, 20);
            const z = e * (1 - 0.22 * (p === 'vert' ? appui(t, T.C1) : p === 'citron' ? appui(t, T.C2) : 0)) * (on ? 1 + 0.2 * q : 1);
            return z > 0 && <g key={p} transform={`translate(${x} 1396) scale(${z})`}><circle r={84} fill={on ? c.p : c.e} opacity={on ? 1 : 0.16} /><g transform={`rotate(${on ? 200 * q : 0})`}><Tranche g={p} R={65} /></g></g>;
          })}
        </Svg>
        {roule < 1 && g === 'sanguine' && <Svg><g transform={`translate(${k(roule, 0, 1, 540, 330, E.lin)} ${k(roule, 0, 1, vy(1075), 1396, E.lin) + 0}) scale(${k(roule, 0, 1, s, 0.197, E.lin)} ${k(roule, 0, 1, r, 0.197, E.lin)}) rotate(${-360 * roule})`}><Tranche g="sanguine" R={330} /></g></Svg>}
        {g === 'sanguine' && t < 11.6 && (
          <Svg s={{ fontFamily: 'Ram' }}>
            <g transform={`translate(0 ${haut})`}><rect width={1080} y={-400} height={400 + vy(152)} fill={c.e} />{Array.from({ length: 14 }, (_, i) => { const x = lab(64 + i * 64), w = 64 * s; return <path key={i} d={`M${x} ${vy(150)}h${w + 1}v${40 * r}a${w / 2} ${32 * r} 0 0 1 ${-w - 1} 0Z`} fill={(i + 1) % 2 ? c.p : c.a} />; })}</g>
            <g transform={`translate(0 ${bas})`}><rect width={1080} y={vy(1206)} height={600} fill={c.e} /><text x={540} y={0} transform={`translate(0 ${vy(1278)}) scale(1 ${r / s})`} textAnchor="middle" fill={c.p} fontSize={50 * s} letterSpacing={4 * s} style={{ fontFamily: 'Any', fontVariationSettings: "'wght' 850,'wdth' 115" }}>ORANGE SANGUINE</text></g>
          </Svg>
        )}
        {!court && (() => {
          const z = k(m, 0, 1, 330 * s, tm, E.lin), xIl = k(m, 0, 1, 540, x0 + lIl / 2, E.lin), yB = k(m, 0, 1, vy(600), 318 + tm * 0.36, E.lin), ky = k(m, 0, 1, r / s, 1, E.lin), l2 = [...'regarde.'];
          let x = 540 - (5.427 * 132 * s) / 2;
          const av: Record<string, number> = { r: 0.52, e: 0.735, g: 0.831, a: 0.843, d: 0.872, '.': 0.371 };
          return (
            <Svg s={{ fontFamily: 'Ram' }}>
              <g fill={c.e} stroke={c.f} strokeWidth={34 * s} strokeLinejoin="round" style={{ paintOrder: 'stroke' }}>
                {t < 11.6 && l2.map((l, i) => { const w = av[l] * 132 * s, cx = x + w / 2; x += w; const q = k(t, 11.02 + i * 0.022, 11.24 + i * 0.022, 0, 1, E.in); return q < 1 && <text key={i} textAnchor="middle" fontSize={132 * s} transform={`translate(${cx} ${vy(758) + q * 60}) scale(1 ${(r / s) * (1 - q)})`}>{l}</text>; })}
                <text textAnchor="middle" fontSize={100} strokeWidth={(34 * s * 100) / z} transform={`translate(${xIl} ${yB}) scale(${z / 100} ${(z / 100) * ky})`}>il</text>
              </g>
            </Svg>
          );
        })()}
        {!court && <TitreRam t={t} c={c.e} cible={x0 + lIl + lMot / 2} mot=" choisit." a={11.36} taille={tm} />}
      </Plan>
    </Plan>
  );
};
export const Choix: React.FC<{ t: number; seul?: boolean }> = ({ t, seul }) => {
  const c1 = k(t, T.C1, T.C1 + 0.5, 0, 2150, E.inOut), c2 = k(t, T.C2, T.C2 + 0.5, 0, 2150, E.inOut);
  const z = t < 12.6 ? k(t, T.S3 + 0.15, T.S3 + 0.75, 1, 0.74, E.inOut) : k(t, T.SAUT - 0.12, T.SAUT + 0.16, 0.74, 1, E.inOut), cy = 810 + ((1 - z) / 0.26) * 50;
  const pos = [k(t, 11.75, 12.2, 1010, 566, E.inOut) + k(t, 12.55, 13.05, 0, 210, E.inOut) + k(t, 13.4, 13.9, 0, 420, E.in), k(t, 11.75, 12.2, 1900, 1416, E.inOut) - 60 * Math.sin(Math.PI * k(t, 12.55, 13.05, 0, 1, E.inOut)) + k(t, 13.4, 13.9, 0, 520, E.in)];
  return (
    <Plan>
      {c1 < 2150 && <PageGout t={t} g="sanguine" />}
      {c1 > 0 && c2 < 2150 && <Plan s={{ clipPath: `circle(${c1}px at 540px 1396px)` }}><PageGout t={t} g="vert" /></Plan>}
      {c2 > 0 && <Plan s={{ clipPath: `circle(${c2}px at 750px 1396px)` }}><PageGout t={t} g="citron" /></Plan>}
      {t < 14.41 && t >= T.S3 && <Plan s={{ transformOrigin: '540px 810px', transform: `translateY(${cy - 810}px) scale(${z})` }}><Seq nom="S3" f={Math.floor((t - T.S3) * 60 + 0.001)} /></Plan>}
      {t > 11.75 && t < 13.95 && !seul && <Curseur x={pos[0]} y={pos[1]} clic={Math.max(appui(t, T.C1), appui(t, T.C2))} />}
    </Plan>
  );
};

/* ---------- 4. la caisse, puis le bouton ---------- */
const CREME = '#FFF6DE', ENCRE = '#3D0720';
/** le client écrit pour de vrai, puis la bulle part dans le bouton */
const MOTS = 'Bonjour ! 60 canettes pour mon mariage ?';
const Message: React.FC<{ t: number }> = ({ t }) => {
  const e = ressort(t, T.BOITE + 0.28, 0.6, 20), s = k(t, T.CLIC + 0.02, T.CLIC + 0.2, 0, 1, E.in), n = Math.round(k(t, T.BOITE + 0.36, T.CLIC - 0.12, 0, MOTS.length, E.lin));
  return e > 0 && s < 1 ? (
    <Pose x={540} y={620 + 330 * s} o={Math.min(1, e * 4)} t={`scale(${(0.6 + 0.4 * e) * (1 - 0.75 * s)},${(0.6 + 0.4 * e) * (1 - 0.95 * s)})`}>
      <div style={{ width: 880, height: 270, borderRadius: 48, background: '#fff', boxSizing: 'border-box', padding: '46px 54px', whiteSpace: 'normal', font: '600 62px/88px Fam', color: ENCRE, boxShadow: '0 24px 60px rgba(92,44,8,.22)' }}>{MOTS.slice(0, n)}<span style={{ display: 'inline-block', width: 6, height: 62, marginLeft: 6, verticalAlign: '-10px', background: '#FF4427' }} /></div>
    </Pose>
  ) : null;
};
const mousse = (y: number, t: number) => Array.from({ length: 13 }, (_, i) => ({ x: i * 92 - 10, y: y + 14 * Math.sin(t * 5 + i * 1.9), r: alea(`m${i}`, 62, 104) }));
export const Commande: React.FC<{ t: number; y?: number }> = ({ t, y = 0 }) => {
  const court = React.useContext(Version), tm = 160, q = ressort(t, T.BOITE + 0.06, 0.5, 15), h = 1030 + (236 - 1030) * q, w0 = 694 + (880 - 694) * q, cer = ressort(t, T.CLIC + 0.1, 0.55, 20), ap = appui(t, T.CLIC);
  const w = w0 + (250 - w0) * cer, hh = h + (250 - h) * cer, cy = 960 + 20 * Math.min(1, q), vert = k(t, T.CLIC + 0.08, T.CLIC + 0.22, 0, 1, E.lin), coche = k(t, T.CLIC + 0.2, T.CLIC + 0.48, 0, 1, E.inOut);
  const n = CHUTES.filter((a) => t >= a).length, der = CHUTES.reduce((b, a) => (t >= a ? a : b), 0), pe = ressort(t, T.S4 + 0.06, 0.5, 18), po = k(t, 15.6, 15.9, 0, 1, E.in);
  const cur = [k(t, 16.45, 17, 1120, 740, E.inOut) + k(t, 17.3, 17.7, 0, 480, E.in), k(t, 16.45, 17, 1500, 1020, E.inOut) + k(t, 17.3, 17.7, 0, 420, E.in)];
  return (
    <>
      <Svg>
        <g fill={CREME}>{mousse(y, t).map((b, i) => <circle key={i} cx={b.x} cy={b.y} r={b.r} />)}<rect y={y} width={1080} height={2300} /></g>
        {y > 0 && mousse(y - 120, t + 3).map((b, i) => <circle key={i} cx={b.x + 40} cy={b.y + 20} r={b.r * 0.3} fill="none" stroke={CREME} strokeWidth={5} opacity={0.8} />)}
      </Svg>
      <Plan s={{ transform: `translateY(${y}px)` }}>
        <Svg s={{ overflow: 'hidden' }}><Rayons c="#FFEFC4" x={540} y={960} a={t * 4} /></Svg>
        {t < T.BOITE + 0.1 && <><div style={{ position: 'absolute', left: 205, top: 460, width: 700, height: 1080, borderRadius: 30, background: 'rgba(92,44,8,.42)', filter: 'blur(46px)' }} /><Seq nom="S4" f={Math.max(0, Math.floor((t - T.S4) * 60 + 0.001))} /></>}
        {t >= T.BOITE && (
          <>
            <Pose x={540} y={cy + 26} o={0.3}><div style={{ width: w, height: hh, borderRadius: Math.min(hh / 2, 6 + 200 * Math.min(1, q)), background: vert > 0.5 ? '#0B5A2D' : '#7A1606', filter: 'blur(26px)' }} /></Pose>
            {cer > 0 && cer !== 1 && [0, 0.09].map((d) => { const u = k(t, T.CLIC + 0.1 + d, T.CLIC + 0.75 + d, 0, 1); return <Pose key={d} x={540} y={cy} o={1 - u}><div style={{ width: 200 + 700 * u, height: 200 + 700 * u, borderRadius: '50%', border: `${26 * (1 - u)}px solid ${d ? '#FFC61A' : '#12A150'}`, boxSizing: 'border-box' }} /></Pose>; })}
            <Pose x={540} y={cy} t={`scale(${(1 - 0.09 * ap) * (1 + choc(t, T.CLIC + 0.5, 0.05, 20, 6))})`}>
              <div style={{ position: 'relative', width: w, height: hh, borderRadius: Math.min(hh / 2, 4 + 200 * Math.min(1, q)), background: interpolateColors(vert, [0, 1], ['#FF4427', '#12A150']), overflow: 'hidden' }}>
                <svg width={894} height={1030} viewBox="-447 -515 894 1030" style={{ position: 'absolute', left: w / 2 - 447, top: hh / 2 - 515, opacity: 1 - vert }}><Rayons c={interpolateColors(Math.min(1, q), [0, 1], ['#FF6B4A', '#FF5638'])} x={0} y={0} n={30} R={900} /></svg>
                <div style={{ position: 'absolute', left: w / 2 - 400, width: 800, top: hh / 2 - 47, textAlign: 'center', font: '400 88px/88px Ram', color: CREME, letterSpacing: -1, transform: `scale(${(1 + 0.02 * q) * (1 - Math.min(1, cer * 1.6))})` }}>envoyer</div>
                {coche > 0 && <svg width={250} height={250} viewBox="0 0 200 200" style={{ position: 'absolute', left: w / 2 - 125, top: hh / 2 - 125 }}><path d="M56 104 88 136 146 70" fill="none" stroke={CREME} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - coche} /></svg>}
              </div>
            </Pose>
            {t > T.CLIC + 0.12 && t < 19 && <Svg>{Array.from({ length: 34 }, (_, i) => {
              const d = t - T.CLIC - 0.12, a = alea(`ca${i}`, 0, 6.283), v = alea(`cv${i}`, 700, 1750), r = 1 - Math.exp(-3.1 * d), x = 540 + (Math.cos(a) * v * r) / 2.4, yy = cy + (Math.sin(a) * v * r) / 2.1 + 900 * d * d, z = Math.min(1, d * 12) * alea(`cz${i}`, 0.55, 1.25), g = (['citron', 'sanguine', 'vert'] as Gout[])[i % 3];
              return <g key={i} transform={`translate(${x} ${yy}) rotate(${alea(`cr${i}`, -500, 500) * d}) scale(${z} ${z * Math.cos(d * alea(`cw${i}`, 4, 12))})`}>{i % 2 ? <Tranche g={g} R={32} /> : <path d="M-22 -26h44v26a22 22 0 0 1 -44 0Z" fill={G[g].f} />}</g>;
            })}</Svg>}
          </>
        )}
        {!court && <Message t={t} />}
        {!court && <>
        <TitreRam t={t} c={ENCRE} cible={540 - 2.587 * tm + 0.399 * tm} mot="il" a={15.78} taille={tm} />
        <TitreRam t={t} c={ENCRE} cible={540 + 2.587 * tm - 2.063 * tm} mot="t’écrit." a={15.86} taille={tm} />
        </>}
      </Plan>
      {t > T.S4 && po < 1 && (
        <Pose x={k(po, 0, 1, 540, 930, E.lin)} y={k(po, 0, 1, 300, 165, E.lin)} t={`scale(${pe * (1 + choc(t, der, 0.16, 22, 9)) * (1 - 0.68 * po)}) rotate(${choc(t, der, 5, 20, 8)}deg)`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 34, height: 168, padding: '0 28px 0 60px', borderRadius: 84, background: ENCRE, color: CREME, font: '400 74px/160px Ram', boxShadow: '0 26px 60px rgba(61,7,32,.35)' }}>ma demande<span style={{ width: 118, height: 118, borderRadius: 59, background: '#FFC61A', color: ENCRE, font: '400 78px/112px Ram', textAlign: 'center' }}>{n}</span></div>
        </Pose>
      )}
      {t > 16.45 && t < 17.75 && <Curseur x={cur[0]} y={cur[1]} clic={ap} />}
    </>
  );
};

/* ---------- barre du site ---------- */
export const Barre: React.FC<{ t: number; c: string; arza?: boolean; n: number; pos: number; dy?: number }> = ({ t, c, arza, n, pos, dy = 0 }) => (
  <>
    <div style={{ position: 'absolute', left: 60, right: 60, top: 130, height: 60, transform: `translateY(${dy}px)`, display: 'flex', alignItems: 'center', color: c, font: '700 33px/60px Fam' }}>
      <span style={{ font: arza ? '900 36px/60px Any' : '400 41px/52px Ram', flex: 1 }}>{arza ? 'ARZA STUDIO' : 'flonflon'}</span>
      {arza && <span>Sites pour artisans et commerces</span>}
      {!arza && <><span style={{ marginRight: 38 }}>Parfums</span><span>Ma demande</span><span style={{ display: n < 0 ? 'none' : undefined, marginLeft: 12, minWidth: 46, height: 46, borderRadius: 23, border: `4px solid ${c}`, boxSizing: 'border-box', font: '700 27px/38px Fam', textAlign: 'center', transform: `scale(${1 + choc(t, 15.9, 0.4, 20, 7)})` }}>{n}</span></>}
    </div>
    {!arza && <><div style={{ position: 'absolute', right: 9, top: 14, width: 11, height: 1892, borderRadius: 6, background: c, opacity: 0.14 }} />
    <div style={{ position: 'absolute', right: 9, top: 14 + pos * (1892 - 360), width: 11, height: 360, borderRadius: 6, background: c, opacity: 0.75 }} /></>}
  </>
);

/** le site plein écran, de 0 à 18,6 s */
export const Site: React.FC<{ t: number }> = ({ t }) => {
  const s = k(t, T.DEFILE, T.ROUGE, 0, 1, E.inOut), v = s > 0 && s < 1 ? Math.sin(Math.PI * k(t, T.DEFILE, T.ROUGE, 0, 1, E.lin)) : 0, y = 2090 - 2200 * s, ry = 54 + 74 * v * v;
  const yc = t < T.SAUT ? 2300 : k(t, T.SAUT, T.SAUT + 0.52, 2090, 0, E.inOut), dec = k(t, 4.2, 4.9, 0, 66, E.inOut) - k(t, T.MACRO, T.MACRO + 0.7, 0, 66, E.inOut);
  const f1 = Math.floor(film(t) * 60 + 0.001);
  const nav = t < T.DEFILE + 0.7 ? G.citron.e : t < T.PAGE + 0.36 ? G.sanguine.p : t < T.C1 + 0.3 ? G.sanguine.e : t < T.C2 + 0.27 ? G.vert.e : t < T.SAUT + 0.45 ? G.citron.e : ENCRE;
  const pos = k(t, T.DEFILE, T.ROUGE, 0, 0.3, E.inOut) + k(t, T.PAGE, T.PAGE + 0.6, 0, 0.3, E.inOut) + k(t, T.SAUT, T.SAUT + 0.5, 0, 0.4, E.inOut);
  return (
    <Plan s={{ overflow: 'hidden' }}>
      {t < 4.2 && <Hero t={t} def={s * 1700} />}
      {t >= T.DEFILE && t < 11.12 && <Rouge t={t} y={t < 4.2 ? y : -400} ry={ry} />}
      {t >= T.DEFILE && t < 4.2 && <Auvent y={y} ry={ry} />}
      {t < 4.2 && <Plan s={t < T.DEFILE ? {} : { clipPath: `path('${bord(y, ry, false)}')` }}><Seq nom="S1c" f={Math.min(234, f1)} /><Plan s={{ transform: `translateY(${-s * 1700}px)` }}><Bulles t={t} devant /></Plan></Plan>}
      {t >= T.DEFILE && t < T.S2 && <Plan s={{ clipPath: t < 4.2 ? `path('${bord(y, ry, true)}')` : undefined }}><Seq nom="S1s" f={f1} s={{ transform: `translateY(${dec}px)` }} /></Plan>}
      {t > T.ROUGE - 0.2 && t < T.MACRO + 0.62 && <TitreFige t={t} />}
      {t >= 10.98 && t < T.SAUT + 0.55 && <Choix t={t} />}
      {t >= T.S2 && t < 11.12 && <Plan s={{ opacity: k(t, 11, 11.1, 1, 0, E.lin) }}><Seq nom="S2" f={Math.floor((t - T.S2) * 60 + 0.001)} /></Plan>}
      {t >= T.SAUT && <Commande t={t} y={yc} />}
      <Barre t={t} c={nav} n={t > 15.88 ? 6 : 0} pos={pos} dy={-130 * (Math.sin(Math.PI * k(t, T.POP + 0.02, T.POP + 0.5, 0, 1, E.lin)) ** 0.5 + k(t, T.DEFILE + 0.1, T.DEFILE + 0.4, 0, 2, E.inOut) - k(t, T.ROUGE - 0.12, T.ROUGE + 0.25, 0, 2, E.inOut) + k(t, T.SAUT, T.SAUT + 0.2, 0, 2, E.inOut) - k(t, T.SAUT + 0.42, T.SAUT + 0.75, 0, 2, E.inOut))} />
    </Plan>
  );
};

/* ---------- 5. tout tient dans un téléphone ---------- */
export const Demande: React.FC<{ g: Gout; txt: string; y: number; e: number; z?: number; x?: number }> = ({ g, txt, y, e, z = 1, x = 540 }) => (
  <Pose x={x} y={y} o={Math.min(1, e * 4)} t={`scale(${(0.55 + 0.45 * e) * z})`}>
    <div style={{ width: 800, height: 140, borderRadius: 40, background: '#FFFDF6', display: 'flex', alignItems: 'center', padding: '0 34px 0 24px', boxSizing: 'border-box', gap: 24, boxShadow: '0 24px 60px rgba(0,0,0,.38)', color: '#1C0B38' }}>
      <svg width={96} height={96} viewBox="-50 -50 100 100"><rect x={-50} y={-50} width={100} height={100} rx={26} fill={G[g].f} /><Tranche g={g} R={36} /></svg>
      <div style={{ flex: 1 }}><div style={{ font: '700 41px/48px Fam' }}>Nouvelle demande</div><div style={{ font: '500 33px/42px Fam', opacity: 0.72 }}>{txt}</div></div><div style={{ alignSelf: 'flex-start', marginTop: 28, font: '500 27px/36px Fam', opacity: 0.5 }}>à l’instant</div>
    </div>
  </Pose>
);
const Telephone: React.FC<{ t: number }> = ({ t }) => {
  const u = k(t, T.ZOOM, T.ZOOM + 0.72, 0, 1, E.inOut), z = 1 - 0.52 * u, def = k(t, T.REMONTE, T.REMONTE + 0.95, 5760, 0, E.cube), cy = 960 + 24 * u + choc(t, 19.62, 9, 24, 8) + choc(t, 19.97, 9, 24, 8) + choc(t, 20.32, 9, 24, 8), th = Math.max(0, t - 19.45);
  const part = k(t, T.ANNEAU - 0.2, T.ANNEAU + 0.05, 0, 1, E.in);
  return (
    <>
      <Plan s={{ background: SOMBRE }} /><Svg><Rayons c="#25104A" x={540} y={1030} a={t * 5} /></Svg>
      <Ligne t="TOUT ÇA ?" y={278} taille={170} w={100} c={CREME} f={(i, n, x) => vie(t, 18.25, 20.72, i, x, 100, 0.024)} />
      <Ligne t="UN SEUL SITE." y={420} taille={170} w={75} c="#FFC61A" f={(i, n, x) => vie(t, 18.95, 20.76, i, x, 74, 0.024)} />
      <Plan s={{ transform: `translate(0,${cy - 960}px) scale(${z}) rotate(${choc(t, 19.62, 0.5, 22, 7)}deg)` }}>
        <div style={{ position: 'absolute', left: -26 * u, top: -26 * u, width: 1080 + 52 * u, height: 1920 + 52 * u, borderRadius: 150 * u, background: '#0B0713', boxShadow: `0 0 0 ${7 * u}px #4A3478, 0 90px 160px rgba(0,0,0,.55)` }} />
        <Plan s={{ borderRadius: 126 * u, overflow: 'hidden' }}>
          {t < T.REMONTE + 0.02 ? <Site t={t} /> : (
            <Plan s={{ transform: `translateY(${-def}px)` }}>
              <Hero t={th} /><Seq nom="S1c" f={Math.floor(film(th) * 60 + 0.001)} /><Bulles t={th} devant />
              {def > 0 && def < 3800 && <Plan s={{ top: 1920 }}><Rouge t={5.6} /><Seq nom="S1s" f={305} s={{ transform: 'translateY(66px)' }} /><TitreFige t={5.6} /></Plan>}
              {def > 1900 && <Plan s={{ top: 3840 }}><Choix t={12.9} seul /></Plan>}
              {def > 3800 && <Plan s={{ top: 5760 }}><Commande t={18.7} /></Plan>}
            </Plan>
          )}
          {t >= T.REMONTE + 0.02 && <Barre t={t} c={def > 4900 ? ENCRE : def > 3000 ? G.vert.e : def > 1000 ? G.sanguine.p : G.citron.e} n={6} pos={def / 5760} />}
        </Plan>
      </Plan>
      {[['sanguine', '24 canettes pour un café', 19.6], ['vert', '60 canettes pour un mariage', 19.95], ['citron', '6 canettes pour goûter', 20.3]].map(([g, txt, a], i) => {
        const e = ressort(t, a as number, 0.52, 19), pousse = [19.95, 20.3].slice(i).reduce((s, b) => s + ressort(t, b, 0.7, 17), 0);
        return <Demande key={i} g={g as Gout} txt={txt as string} y={690 - 70 * (1 - e) + pousse * 158 - 1500 * part} e={e} />;
      })}
      <Pose x={540} y={1494} o={k(t, 18.9, 19.1, 0, 0.92, E.lin) - k(t, 20.75, 20.9, 0, 0.92, E.lin)} s={{ font: '600 38px/44px Fam', color: CREME }}>Flonflon : marque inventée pour la démo</Pose>
    </>
  );
};

/* ---------- 6. les dix vrais sites tournent et deviennent la canette ---------- */
const SITES = ['flonflon', 'restaurant', 'altana', 'cape', 'chocolatier', 'lunettes', 'lagrive', 'piscine', 'horloger', 'lormeau', 'vauquelot'];
/** la roue s'arrête cinq fois, deux sites nets à chaque arrêt, puis s'emballe et devient la canette (même angle et même vitesse que la 3D à T.S5) */
const CRAN = 0.41, PAS = 720 / 11;
const roue = (t: number) => {
  let a = 0;
  for (let j = 0; j < 5; j++) { const d = T.ANNEAU + 0.45 + j * CRAN; a += k(t, d, d + 0.2, 0, j ? PAS : PAS * 0.75, E.inOut) + k(t, d + 0.2, d + CRAN + 0.2, 0, 0.5, E.lin); }
  return a + 956 * (Math.max(0, t - T.SERRE) / (T.S5 - T.SERRE)) ** 2.1;
};
export const Anneau: React.FC<{ t: number; premier?: string; depart?: number[] }> = ({ t, premier = 'flonflon', depart = [1.296, 984] }) => {
  const ev = k(t, T.ANNEAU, T.ANNEAU + 0.75, 0, 1, E.inOut), se = k(t, T.SERRE, T.S5 + 0.02, 0, 1, E.inOut), n = SITES.length, R = 760 + (243 - 760) * se, sx = 1 + (0.345 - 1) * se, sy = 1 + (1.3 - 1) * se;
  const phi = roue(t), aOuv = (2 * Math.PI * ev) / n, avance = Math.max(0, 206 * Math.sin(aOuv) - 760 * (1 - Math.cos(aOuv))) / Math.cos(aOuv) + 6 * (1 - ev ** 4), z = depart[0] + (1.32 - depart[0]) * ev - 0.32 * se, cy = depart[1] + (950 - depart[1]) * ev + 205 * se, inc = -7 * ev * (1 - se);
  return (
    <>
      <Plan s={{ background: SOMBRE }} /><Svg><Rayons c="#25104A" x={540} y={1030} a={t * 5} /></Svg>
      <Plan s={{ clipPath: `circle(${k(t, 23.72, 24.2, 0, 2100, E.inOut)}px at 540px 1155px)` }}><FondCitron t={t} /></Plan>
      <Ligne t="ET LE TIEN ?" y={284} taille={180} w={82} c={CREME} f={(i, m, u) => vie(t, 21.3, 23.5, i, u, 81, 0.026)} />
      <Ligne t="ON TE LE CRÉE." y={430} taille={180} w={66} c="#FFC61A" f={(i, m, u) => vie(t, 22.0, 23.56, i, u, 65, 0.026)} />
      <div style={{ position: 'absolute', left: 540, top: cy, width: 0, height: 0, perspective: 1900, transformStyle: 'flat' }}>
        <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `scale(${z}) translateZ(${-R}px) rotateX(${inc}deg)` }}>
          {SITES.map((s, i) => {
            const b = i <= n / 2 ? i : i - n, a = (b * 360 * ev) / n - phi, p = (Math.cos((a * Math.PI) / 180) + 1) / 2;
            return (
              <div key={s} style={{ position: 'absolute', left: -200, top: -355, width: 400, height: 710, transform: `rotateY(${a}deg) translateZ(${R - avance * Math.abs(b) * 1.35}px) scale(${sx},${sy})`, borderRadius: 34 * (1 - se), overflow: 'hidden', background: '#0B0713', boxShadow: `0 0 0 ${9 * (1 - se)}px #0B0713, 0 0 0 ${12 * (1 - se)}px #4A3478`, filter: `brightness(${(0.32 + 0.68 * p).toFixed(3)})` }}>
                <Img src={staticFile(`sites/${i ? s : premier}.webp`)} style={{ width: 400, height: 711, display: 'block' }} />
              </div>
            );
          })}
        </div>
      </div>
      <Pose x={540} y={158} o={k(t, 21.6, 21.8, 0, 0.92, E.lin) - k(t, 23.35, 23.5, 0, 0.92, E.lin)} s={{ font: '600 38px/44px Fam', color: CREME }}>Dix sites de démonstration signés ARZA Studio</Pose>
    </>
  );
};

/* ---------- 7. la canette ARZA, puis retour à l'accueil ---------- */
const LIGNES: [string, string][] = [['Pages', '5'], ['Fiches produits', '10'], ['Images', 'incluses'], ['Domaine', '1re année'], ['Hébergement', '1re année']];
export const Offre: React.FC<{ t: number }> = ({ t }) => {
  const e = ressort(t, T.PANNEAU, 0.62, 13), s = k(t, T.BIO - 0.12, T.BIO + 0.25, 0, 1, E.in), court = React.useContext(Version), cote = k(t, T.PANNEAU - 0.12, T.PANNEAU + 0.42, 0, 1, E.inOut) - k(t, T.BIO, T.BIO + 0.5, 0, 1, E.inOut), arza = t < 29.5;
  return (
    <>
      <FondCitron t={t} />
      <Ligne t="TOUT EST" y={294} taille={200} w={93} c={G.citron.e} f={(i, n, u) => vie(t, T.ARZA - 0.15, T.BIO - 0.1, i, u, 92, 0.026, 16)} />
      <Ligne t="DEDANS." y={452} taille={200} w={101} c={G.citron.a} f={(i, n, u) => vie(t, T.ARZA, T.BIO - 0.06, i, u, 100, 0.026, 16)} />
      {court ? <>
        <Ligne t="ÉCRIS « SITE »" y={284} taille={180} w={66} c={G.citron.e} f={(i, n, u) => vie(t, T.BIO + 0.05, T.RETOUR - 0.1, i, u, 65, 0.018, 12)} />
        <Ligne t="EN COMMENTAIRE." y={414} taille={150} w={66} c={G.citron.a} f={(i, n, u) => vie(t, T.BIO + 0.15, T.RETOUR - 0.08, i, u, 65, 0.016, 5)} />
      </> : <>
      <Ligne t="LE LIEN EST" y={290} taille={180} w={88} c={G.citron.e} f={(i, n, u) => vie(t, T.BIO + 0.08, T.RETOUR + 0.12, i, u, 87, 0.022)} />
      <Ligne t="DANS LA BIO." y={442} taille={180} w={75} c={G.citron.a} f={(i, n, u) => { const v = vie(t, T.BIO + 0.2, T.RETOUR + 0.16, i, u, 74, 0.022), b = i > 7 ? choc(t, 28.35, 0.16, 18, 5) : 0; return { ...v, sy: (v.sy ?? 1) * (1 + b) }; }} />
      </>}
      {t > 29.6 && <TitreHero t={t - DUREE} />}
      <Seq nom="S5" f={Math.max(0, Math.floor((film(t) - film(T.S5)) * 60 + 0.001))} s={{ transformOrigin: '50% 58%', transform: `translateX(${-280 * cote}px) scale(${1 - 0.15 * cote})` }} />
      {e > 0 && s < 1 && (
        <div style={{ position: 'absolute', left: 476, top: 690, width: 484, transformOrigin: '0% 30%', transform: `translate(${(1 - e) * 620 + s * 700}px,${s * 60}px) rotate(${2.2 + (1 - e) * 20 + s * 14}deg)`, background: CREME, color: '#1C0B38', border: '7px solid #1C0B38', boxSizing: 'border-box', padding: '20px 24px 18px', boxShadow: '0 30px 60px rgba(90,50,0,.3)' }}>
          <div style={{ font: '900 63px/64px Any', fontVariationSettings: "'wght' 900,'wdth' 78" }}>INGRÉDIENTS</div>
          <div style={{ height: 15, background: '#1C0B38', margin: '10px 0 4px' }} />
          {LIGNES.map(([a, b], i) => { const q = k(t, T.PANNEAU + 0.28 + i * 0.13, T.PANNEAU + 0.6 + i * 0.13, 0, 1); return <div key={a} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #1C0B38', font: '700 42px/68px Fam', opacity: Math.min(1, q * 3), transform: `translateX(${(1 - q) * 60}px)` }}><span>{a}</span><span style={{ fontWeight: 500, fontSize: 37, whiteSpace: 'nowrap' }}>{b[1] === 'r' ? <>1<sup style={{ fontSize: '0.62em', lineHeight: 0 }}>re</sup> année</> : b}</span></div>; })}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 12, font: '700 42px/72px Fam', opacity: k(t, T.PANNEAU + 1, T.PANNEAU + 1.1, 0, 1), transform: `scale(${1 + 0.35 * (1 - k(t, T.PANNEAU + 1, T.PANNEAU + 1.2, 0, 1))})` }}>Total<span style={{ font: '900 72px/72px Any', fontVariationSettings: "'wght' 900,'wdth' 84", color: '#E2331A' }}>1 000 €</span></div>
        </div>
      )}
      <Barre t={t} c={G.citron.e} arza={arza} n={0} pos={k(t, T.S5, T.S5 + 0.5, 1, 0.94) - k(t, T.RETOUR, T.RETOUR + 0.9, 0, 0.94, E.inOut)} />
    </>
  );
};

/** on toque à l'écran : deux petits chocs, calés sur les sons */
/** l'écran répond aux deux coups : un point, puis une onde */
export const Onde: React.FC<{ v: number }> = ({ v }) => (
  <Svg>{[0.02, 0.25].map((d) => { const u = k(v, d, d + 0.34, 0, 1); return u > 0 && u < 1 ? <g key={d} fill="none" stroke="#FFFDF6"><circle cx={610} cy={1130} r={52 + 300 * u} strokeWidth={26 * (1 - u)} opacity={1 - u * 0.6} /><circle cx={610} cy={1130} r={64 * (1 - u * 0.4)} fill="#FFFDF6" stroke="none" opacity={0.75 * (1 - u)} /></g> : null; })}</Svg>
);
export const secousse = (v: number) => { const toc = v < 0.5 ? choc(v, 0.02, 0.05, 30, 16) + choc(v, 0.25, 0.075, 30, 14) : 0; const pousse = 0.09 * k(v, 0, 0.5, 0, 1, E.in) * (v < 0.5 ? 1 : Math.exp(-9 * (v - 0.5)) * Math.cos(16 * (v - 0.5)) ** 2); return `scale(${1 + 1.6 * Math.abs(toc) + pousse}) rotate(${toc * 10}deg)`; };

export const Film: React.FC<{ sous: number }> = ({ sous }) => {
  const { fps } = useVideoConfig(), t = scene(useCurrentFrame() / fps), o5 = k(t, T.S5 - 0.05, T.S5 + 0.04, 0, 1, E.lin);
  void sous;
  const v = useCurrentFrame() / fps;
  return (
    <AbsoluteFill style={{ background: SOMBRE, overflow: 'hidden', transform: secousse(v) }}>
      {t < T.ZOOM && <Site t={t} />}
      {t >= T.ZOOM && t < T.ANNEAU + 0.08 && <Telephone t={t} />}
      {t >= T.ANNEAU && t < T.S5 + 0.05 && <Plan s={{ opacity: k(t, T.ANNEAU, T.ANNEAU + 0.07, 0, 1, E.lin) }}><Anneau t={t} /></Plan>}
      {t >= T.S5 - 0.05 && <Plan s={{ opacity: o5 }}><Offre t={t} /></Plan>}
      <Onde v={v} />
    </AbsoluteFill>
  );
};
