import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, interpolateColors, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ACCROCHE, BOUTON, COUL, COULOIR, DUREE, FLOTTANTES, HEROS, MARQUE, MUR, ONGLETS, PARAGRAPHE, PHRASES, RONDS, TITRE, Tuile } from './contenu';

const E = { out: Easing.bezier(0.16, 1, 0.3, 1), inOut: Easing.bezier(0.76, 0, 0.24, 1), in: Easing.bezier(0.6, 0, 0.9, 0.3), lin: (x: number) => x };
const k = (t: number, a: number, b: number, x: number, y: number, e: (x: number) => number = E.out) => interpolate(t, [a, b], [x, y], { easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const cles = (t: number, ts: number[], vs: number[]) => interpolate(t, ts, vs, { easing: E.inOut, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const ressort = (t: number, a: number, z = 0.62, w = 22) => {
  if (t <= a) return 0;
  const d = t - a, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * d) * (Math.cos(wd * d) + ((z * w) / wd) * Math.sin(wd * d));
};
const POLICE = 'Inter, sans-serif';
let ctx: CanvasRenderingContext2D | null = null;
const largeur = (s: string, taille: number, poids = 700, inter = -0.02) => {
  ctx ??= document.createElement('canvas').getContext('2d')!;
  ctx.font = `${poids} ${taille}px ${POLICE}`;
  return ctx.measureText(s).width + s.length * taille * inter;
};
const src = (n: string) => staticFile(`images/${n}.webp`);

const Pose: React.FC<React.PropsWithChildren<{ x?: number; y?: number; t?: string; o?: number; s?: React.CSSProperties; ancre?: string }>> = ({ x = 0, y = 0, t = '', o = 1, s, ancre = '-50%,-50%', children }) =>
  o <= 0.002 ? null : <div style={{ position: 'absolute', left: 0, top: 0, whiteSpace: 'nowrap', opacity: o, transform: `translate(${x}px,${y}px) translate(${ancre}) ${t}`, ...s }}>{children}</div>;

const Icone: React.FC<{ taille: number; rond?: number }> = ({ taille, rond = 0.24 }) => (
  <div style={{ width: taille, height: taille, borderRadius: taille * rond, background: `linear-gradient(150deg, #FFA27A, ${COUL.accent} 45%, ${COUL.accent2})`, boxShadow: `0 0 ${taille * 0.5}px rgba(${COUL.halo},.65), inset 0 2px 0 rgba(255,255,255,.45)` }}>
    <svg viewBox="0 0 100 100" width={taille} height={taille}>
      <path d="M24 75 50 25 76 75" fill="none" stroke="#fff" strokeWidth={13} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={50} cy={70} r={7} fill="#fff" />
    </svg>
  </div>
);

const Halos: React.FC<{ t: number; W: number; H: number }> = ({ t, W, H }) => {
  const T = [0, 0.75, 2.2, 3.4, 6.6, 7.4, 10.8, 11, DUREE], R = Math.max(W, H) * 0.62;
  const op = cles(t, [0, 0.7, 2.2, 3.4, 6.6, 7.4, 10.82, 10.9, 10.98, DUREE], [0.95, 0.85, 0.5, 0.45, 0.75, 0.6, 0.65, 0, 0, 0.95]);
  const g = [
    [cles(t, T, [0, 0.4, 0.36, 0, 0, 0.42, 0.4, 0, 0]), cles(t, T, [0, -0.32, -0.36, 0.55, 0.46, 0.12, 0.2, 0, 0])],
    [cles(t, T, [0, -0.4, -0.3, 0, 0, -0.16, -0.36, 0, 0]), cles(t, T, [0, 0.32, 0.5, 0.55, 0.46, 0.52, 0.48, 0, 0])],
  ];
  const r = R * cles(t, [0, 0.7, 10.9, 11, DUREE], [0.62, 1, 1, 0.62, 0.62]);
  return <>{g.map(([x, y], i) => <Pose key={i} x={x * W + Math.sin(t * 0.9 + i * 2) * 24 * (t > 0.7 && t < 10.8 ? 1 : 0)} y={y * H} o={op}><div style={{ width: r, height: r, borderRadius: '50%', background: `radial-gradient(circle, rgba(${COUL.halo},.62), rgba(${COUL.halo},.3) 32%, rgba(${COUL.halo},.08) 56%, transparent 70%)` }} /></Pose>)}</>;
};

const Carte: React.FC<{ d: Tuile; c: number; rond?: number }> = ({ d, c, rond = 0.12 }) => <Img src={src(d.img)} style={{ width: c, height: c, borderRadius: c * rond, display: 'block', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.2), 0 24px 60px rgba(0,0,0,.45)' }} />;

// 1. L'icône tombe, écrit l'accroche, s'entoure d'une pilule qui se referme en rond.
const Ouverture: React.FC<{ t: number; H: number; c: number }> = ({ t, H, c }) => {
  const I = 132, taille = 62, tw = largeur(ACCROCHE, taille), G = I + 30 + tw, chute = t > 10.9;
  const pw = k(t, 0.66, 0.93, G + 76, c + 10, E.inOut), ph = k(t, 0.7, 0.93, I + 44, c + 10, E.inOut);
  const ix = t < 0.6 ? k(t, 0.05, 0.42, 0, -(G / 2 - I / 2)) : -Math.max(0, pw / 2 - 38 - I / 2);
  const y = chute ? k(t, 10.98, DUREE, -H * 0.62, 0, E.out) : 0, vit = chute ? k(t, 10.98, DUREE, 1.4, 0) : -0.13 * Math.sin(38 * t) * Math.exp(-11 * t);
  const img = k(t, 0.83, 0.92, 0, 1, E.lin);
  return (
    <>
      <Pose o={k(t, 0.44, 0.6, 0, 1) * (chute ? 0 : 1) * k(t, 1, 1.15, 1, 0)} s={{ width: pw, height: ph, borderRadius: 999, border: '3px solid rgba(255,214,196,.8)', background: 'rgba(255,255,255,.05)', boxShadow: `0 0 44px rgba(${COUL.halo},.9), inset 0 0 30px rgba(${COUL.halo},.35)` }} />
      {!chute && t < 0.92 ? (
        <div style={{ position: 'absolute', left: ix + I / 2 + 12, top: -60, height: 120, width: Math.max(0, (t < 0.6 ? ix + G - I / 2 : pw / 2 - 38) - ix - I / 2 - 12), overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: 0, top: 0, lineHeight: '118px', fontSize: taille, fontWeight: 700, letterSpacing: '-.02em', whiteSpace: 'pre', color: '#fff' }}>
            {[...ACCROCHE].map((l, i) => { const p = k(t, 0.1 + i * 0.016, 0.24 + i * 0.016, 0, 1); return <span key={i} style={{ display: 'inline-block', opacity: p, transform: `translate(${(1 - p) * 22}px,${(1 - p) * -10}px) rotate(${(1 - p) * 10}deg)` }}>{l}</span>; })}
          </div>
        </div>
      ) : null}
      <Pose x={chute ? 0 : ix} y={y} o={chute ? 1 : 1 - img} t={`rotate(${chute ? 0 : k(t, 0.68, 0.92, 0, -80, E.inOut)}deg) scale(${1 - vit * 0.35},${1 + vit})`}><Icone taille={I} rond={chute ? 0.24 : k(t, 0.68, 0.84, 0.24, 0.5)} /></Pose>
    </>
  );
};

// 2. Le rond devient une rangée, le mot du titre se change lettre par lettre.
const Rangee: React.FC<{ t: number; P: boolean; c: number }> = ({ t, P, c }) => {
  const sp = P ? 200 : 290;
  return <>{RONDS.map((d, i) => {
    const o = i - 2, a = 0.9 + 0.085 * Math.abs(o), p = o ? ressort(t, a, 0.72, 20) : 1, x = Math.sign(o) * (Math.abs(o) - 1 + p) * sp;
    const s = 1.6 + Math.abs(o) * 0.03, eff = k(t, s, s + 0.22, 0, 100, E.inOut), l = k(t, a + 0.08, a + 0.3, 0, 1) * k(t, 1.74, 1.9, 1, 0);
    return (
      <React.Fragment key={i}>
        <Pose x={x} y={k(t, 1.5, 1.85, 0, 26, E.in)} o={o ? Math.min(1, p * 1.6) : k(t, 0.83, 0.92, 0, 1, E.lin)} t={`scale(${0.5 + 0.5 * p})`} s={{ clipPath: `inset(${eff}% -10% -10% -10%)` }}>
          <Img src={src(d.img)} style={{ width: c, height: c, borderRadius: '50%', display: 'block', border: '3px solid rgba(255,235,226,.85)' }} />
        </Pose>
        <Pose x={x} y={c / 2 + 44 + (1 - l) * 18} o={l} s={{ textAlign: 'center', fontSize: P ? 29 : 32, fontWeight: 700, color: '#fff', lineHeight: 1.35 }}>{d.nom}<div style={{ fontSize: P ? 24 : 25, fontWeight: 500, color: 'rgba(255,255,255,.6)' }}>{d.type}</div></Pose>
      </React.Fragment>
    );
  })}</>;
};

const Titre: React.FC<{ t: number; P: boolean; gx: number }> = ({ t, P, gx }) => {
  const mot = (m: string, entre: boolean) => [...m].map((l, i) => {
    const a = 1.56 + i * 0.032, p = entre ? k(t, a, a + 0.22, 0, 1) : 1 - k(t, a, a + 0.14, 0, 1, E.lin);
    return <span key={i} style={{ display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * (entre ? 60 : -46)}px)`, color: entre ? interpolateColors(t, [a, a + 0.4], [COUL.accent, '#ffffff']) : '#fff' }}>{l}</span>;
  });
  const e = (d: number) => { const p = k(t, d, d + 0.3, 0, 1); return { display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 40}px)` }; };
  return (
    <Pose x={gx} y={k(t, 1.55, 2, P ? -330 : -290, P ? -610 : -230, E.inOut)} ancre="0,-50%" s={{ fontSize: P ? 118 : 112, fontWeight: 800, letterSpacing: '-.035em', color: '#fff', whiteSpace: 'pre' }}>
      <span style={{ ...e(0.95), whiteSpace: 'pre' }}>{TITRE.debut}</span><span style={{ ...e(1.03), position: 'relative' }}>{t < 1.9 ? <span style={{ position: 'absolute', left: 0 }}>{mot(TITRE.mot1, false)}</span> : null}{mot(TITRE.mot2, true)}</span>
    </Pose>
  );
};

// 3. Texte, bouton, cartes qui flottent puis se rangent au clic.
const Page: React.FC<{ t: number; P: boolean; gx: number }> = ({ t, P, gx }) => {
  const taille = P ? 46 : 38, y0 = P ? -480 : -110, lh = taille * 1.42, clic = 2.8, yb = y0 + lh * 3 + 40;
  const pos = P ? [[-270, 130, 250], [250, 40, 230], [-60, 470, 220], [310, 500, 270]] : [[330, -270, 230], [730, -170, 200], [420, 200, 200], [770, 290, 240]];
  let n = 0;
  return (
    <>
      {PARAGRAPHE.map((l, i) => <Pose key={i} x={gx + 4} y={y0 + i * lh} ancre="0,-50%" s={{ fontSize: taille, fontWeight: 500, color: 'rgba(255,255,255,.82)', whiteSpace: 'pre' }}>
        {l.split(' ').map((m, j) => { const p = k(t, 1.86 + n * 0.04, 2.1 + n++ * 0.04, 0, 1); return <span key={j} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: p, transform: `translateX(${(1 - p) * 26}px)` }}>{m} </span>; })}
      </Pose>)}
      <Pose x={gx + 150} y={yb} o={k(t, clic, clic + 0.35, 0.8, 0, E.lin) * (t > clic ? 1 : 0)} s={{ width: k(t, clic, clic + 0.4, 60, 560), height: k(t, clic, clic + 0.4, 60, 560), borderRadius: '50%', border: `10px solid rgba(${COUL.halo},.8)` }} />
      <Pose x={gx} y={yb} ancre="0,-50%" o={k(t, 2.1, 2.35, 0, 1)} t={`scale(${k(t, 2.1, 2.4, 0.86, 1) - 0.07 * Math.sin(Math.PI * k(t, clic - 0.12, clic + 0.14, 0, 1, E.lin))})`} s={{ display: 'flex', alignItems: 'center', gap: 18, padding: P ? '24px 40px' : '20px 34px', borderRadius: 999, fontSize: P ? 38 : 32, fontWeight: 650, color: '#fff', background: 'rgba(255,255,255,.16)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,.2)' }}>
        <svg width={30} height={30} viewBox="0 0 30 30"><path d="M7 4v22l19-11z" fill={COUL.accent} stroke={COUL.accent} strokeWidth={3} strokeLinejoin="round" /></svg>{BOUTON}
      </Pose>
      {FLOTTANTES.map((d, i) => {
        const [x, y, c] = pos[i], a = 1.93 + i * 0.07, p = ressort(t, a, 0.7, 13), r = k(t, clic + 0.03 + i * 0.025, clic + 0.3 + i * 0.025, 0, 1, E.inOut), der = Math.sin(t * 1.6 + i * 1.9), cf = P ? 170 : 168;
        const cx = P ? -W2(P) + 84 + cf / 2 : 300, cy = (P ? 60 : -290) + i * (P ? 205 : 195), l = k(t, clic + 0.14 + i * 0.03, clic + 0.36 + i * 0.03, 0, 1);
        const rx = (i % 2 ? -1 : 1) * 16 * (1 - r);
        return (
          <React.Fragment key={i}>
            <Pose x={x + (cx - x) * r + der * 10 * (1 - r)} y={y + (cy - y) * r + (1 - p) * 160 + Math.cos(t * 1.3 + i) * 12 * (1 - r)} o={Math.min(1, p * 1.5)} t={`perspective(900px) rotateY(${rx + der * 4 * (1 - r)}deg) rotateZ(${rx * -0.35}deg) scale(${(0.6 + 0.4 * p) * (1 + (cf / c - 1) * r)})`}><Carte d={d} c={c} /></Pose>
            <Pose x={cx + cf / 2 + 34 + (1 - l) * 240} y={cy} o={l} ancre="0,-50%" s={{ fontSize: P ? 50 : 42, fontWeight: 700, color: '#fff', lineHeight: 1.3 }}>{d.nom}<div style={{ fontSize: P ? 34 : 29, fontWeight: 500, color: 'rgba(255,255,255,.6)' }}>{d.type}</div></Pose>
          </React.Fragment>
        );
      })}
    </>
  );
};
const W2 = (P: boolean) => (P ? 540 : 960);

// 4. Le mur 3D : plongée, arrêt sur une carte, puis couloir de cartes sous le mur devenu plafond.
const Mur: React.FC<{ t: number; P: boolean }> = ({ t, P }) => {
  const persp = P ? 1700 : 1500, C = 430, cols = P ? 9 : 13, rangs = 11, hz = 520, dist = (persp * 460) / (P ? 800 : 600), T0 = 4.82, sol = 1500;
  const cy = k(t, 3.08, 4.2, -6600, 0, Easing.bezier(0.12, 0.7, 0.18, 1)) + k(t, T0, 5.45, 0, sol, E.inOut);
  const cz = hz + dist + k(t, 3.08, 4.3, 1500, 0, E.out) - k(t, 4.2, T0, 0, 50, E.lin) - k(t, T0 + 0.08, 6.62, 0, 5200, Easing.bezier(0.45, 0, 0.6, 1));
  const rx = k(t, 3.08, 4.2, -26, 0, E.out) + cles(t, [T0, 5.15, 5.6], [0, 11, 0]), rz = k(t, 3.08, 4.25, 9, 0, E.out) + cles(t, [T0, 5.3, 6.6], [0, -5, 3]);
  const cx = cles(t, [T0, 5.5, 6.1, 6.6], [0, 60, -70, 0]), plafond = k(t, T0, 5.5, 0, 84, E.inOut), fin = k(t, 6.42, 6.7, 1, 0, E.lin);
  const T3 = (x: number, y: number, z: number, r = '') => ({ position: 'absolute' as const, left: 0, top: 0, transform: `translate3d(${x}px,${y}px,${z}px) translate(-50%,-50%) ${r}` });
  const proches = COULOIR.slice(0, 9).map((d, i) => ({ d, x: (i % 2 ? 1 : -1) * ((P ? 330 : 620) + random(`x${i}`) * 260), y: -4300 + i * 480, z: 620 + random(`z${i}`) * 700, r: (i % 2 ? -1 : 1) * 14 }));
  const couloir = [...COULOIR, ...COULOIR.slice(2, 10)].map((d, i) => ({ d, x: (i % 2 ? 1 : -1) * ((P ? 290 : 430) + random(`c${i}`) * (P ? 170 : 380)), y: sol + (random(`d${i}`) - 0.4) * (P ? 560 : 260), z: 350 - i * 345, r: (i % 2 ? -1 : 1) * (10 + random(`r${i}`) * 14) }));
  const libre = (q: (typeof couloir)[0], i: number, c: number, vis: number) => {
    const prof = cz - q.z;
    if (prof < 130 || vis <= 0) return null;
    const o = vis * k(prof, 130, 330, 0, 1, E.lin) * k(prof, 1700, 4300, 1, 0, E.lin);
    return o <= 0.01 ? null : <div key={i} style={{ ...T3(q.x, q.y, q.z, `rotateY(${q.r}deg)`), opacity: o }}><Carte d={q.d} c={c} /><div style={{ fontSize: 34, fontWeight: 700, color: '#fff', marginTop: 18, lineHeight: 1.25 }}>{q.d.nom}<div style={{ fontSize: 25, fontWeight: 500, color: 'rgba(255,255,255,.6)' }}>{q.d.type}</div></div></div>;
  };
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: fin, perspective: persp, transformStyle: 'flat' }}>
      <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `translateZ(${persp}px) rotateZ(${rz}deg) rotateX(${rx}deg) translate3d(${-cx}px,${-cy}px,${-cz}px)` }}>
        <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transformOrigin: '0 760px', transform: `rotateX(${plafond}deg)` }}>
          {Array.from({ length: cols * rangs }, (_, i) => {
            const c = i % cols, r = Math.floor(i / cols), x = (c - (cols - 1) / 2) * C, y = 645 - r * C + (c % 2 ? 0 : -C / 2);
            return <div key={i} style={{ ...T3(x, y, 0), opacity: 0.34 + 0.2 * random(`m${i}`) }}><Img src={src(MUR[(c * 5 + r * 8 + (c % 3)) % MUR.length])} style={{ width: C - 36, height: C - 36, borderRadius: 44, display: 'block' }} /></div>;
          })}
        </div>
        {proches.map((q, i) => libre(q, i, 420, k(t, 4.5, 4.9, 1, 0, E.lin)))}
        {t < 5.5 ? <div style={{ ...T3(0, 0, hz) }}>
          <div style={{ position: 'absolute', inset: -70, borderRadius: 120, background: `radial-gradient(closest-side, rgba(${COUL.halo},.85), transparent)`, opacity: k(t, 3.9, 4.3, 0, 1) }} />
          <div style={{ position: 'relative' }}><Carte d={HEROS} c={460} rond={0.1} /></div>
          <div style={{ position: 'absolute', left: 4, top: 484, fontSize: 38, fontWeight: 700, color: '#fff', lineHeight: 1.3, whiteSpace: 'nowrap', opacity: k(t, 3.95, 4.25, 0, 1) }}>{HEROS.nom}<div style={{ fontSize: 25, fontWeight: 500, color: 'rgba(255,255,255,.7)' }}>{HEROS.type}</div></div>
        </div> : null}
        {couloir.map((q, i) => libre(q, i + 50, 400, k(t, 4.95, 5.3, 0, 1, E.lin)))}
      </div>
    </div>
  );
};

// 5. Une bille monte, devient des onglets, l'onglet choisi reste seul et explose en cadre.
const Onglets: React.FC<{ t: number; W: number; H: number; P: boolean }> = ({ t, W, H, P }) => {
  const f = P ? 52 : 44, h = P ? 116 : 98, gap = 22, L = ONGLETS.map((s) => largeur(s, f, 650, -0.01) + h * 0.95);
  const w = [k(t, 6.8, 7, h, L[0]) * k(t, 7.42, 7.6, 1, 0, E.inOut), k(t, 6.88, 7.08, 0, L[1]) * k(t, 7.56, 7.74, 1, 0, E.inOut), k(t, 6.98, 7.18, 0, L[2])];
  const v = w.map((x) => Math.min(1, x / h)), total = w.reduce((a, b) => a + b, 0) + gap * (v[0] * v[1] + Math.max(v[0], v[1]) * v[2]);
  const x: number[] = []; let c = -total / 2;
  w.forEach((q, i) => { x[i] = c + q / 2; c += q + (i === 0 ? gap * v[0] * v[1] : gap * Math.max(v[0], v[1]) * v[2]); });
  const s1 = k(t, 6.94, 7.12, 0, 1, E.inOut), s2 = k(t, 7.24, 7.44, 0, 1, E.inOut), mix = (q: number[]) => (q[0] + (q[1] - q[0]) * s1) * (1 - s2) + q[2] * s2;
  const y = k(t, 6.5, 6.84, H * 0.5, 0), et = k(t, 6.5, 6.84, 0.8, 0), B = 7.86, b = k(t, B, B + 0.3, 0, 1, Easing.bezier(0.3, 0.1, 0.4, 1)), op = k(t, B + 0.02, B + 0.11, 1, 0, E.lin), ech = 1 - 0.1 * Math.sin(Math.PI * k(t, B - 0.16, B, 0, 1, E.lin)) + k(t, B, B + 0.12, 0, 0.5);
  return (
    <>
      <div style={{ position: 'absolute', opacity: op, transform: `translateY(${y}px) scale(${ech * (1 - et * 0.2)},${ech * (1 + et * 0.7)})` }}>
        {w.map((q, i) => <Pose key={i} x={x[i]} o={v[i]} s={{ width: q, height: h, borderRadius: 999, background: 'rgba(255,255,255,.07)', boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.4)' }} />)}
        <Pose x={mix(x)} s={{ width: mix(w), height: h, borderRadius: 999, background: `linear-gradient(180deg, #FF9468, ${COUL.accent} 60%, ${COUL.accent2})`, boxShadow: `0 0 60px rgba(${COUL.halo},.8)` }} />
        {ONGLETS.map((s, i) => <Pose key={i} x={x[i]} o={k(w[i] / L[i], 0.6, 1, 0, 1, E.lin)} s={{ fontSize: f, fontWeight: 650, letterSpacing: '-.01em', color: '#fff' }}>{s}</Pose>)}
      </div>
      {b > 0 && b < 1 ? <Pose o={k(t, B + 0.16, B + 0.3, 1, 0.5, E.lin)} s={{ boxSizing: 'border-box', width: L[2] + (W * 1.45 - L[2]) * b, height: h + (H * 1.3 - h) * b, borderRadius: k(b, 0, 1, h / 2, 150, E.lin), border: `${k(b, 0, 0.5, h / 2, 130, E.lin)}px solid ${COUL.accent}`, filter: 'blur(16px)' }} /> : null}
    </>
  );
};

// 6. Deux phrases : la première s'écrase en trait, la seconde sort du trait.
const Phrases: React.FC<{ t: number; H: number }> = ({ t, H }) => {
  const s = { fontSize: 138, fontWeight: 800, letterSpacing: '-.04em', color: '#fff' }, c = 8.62, e = k(t, c, c + 0.17, 0, 1, E.in), o = k(t, c + 0.12, c + 0.42, 0, 1), f = k(t, 9.74, 9.92, 0, 1, E.in);
  return (
    <>
      {t < c + 0.17 ? <Pose x={e * 150} o={k(t, 7.93, 8.08, 0, 1)} t={`scale(${k(t, 7.93, 8.3, 1.4, 1) * k(t, 8.1, 8.8, 1, 0.95, E.lin)}) scaleX(${1 - 0.97 * e})`} s={s}>{PHRASES[0]}</Pose> : null}
      {t > c + 0.12 ? <Pose x={(1 - o) * 150} y={-f * H * 0.5} o={1 - k(t, 9.84, 9.92, 0, 1, E.lin)} t={`scale(${k(t, 8.8, 9.75, 1, 0.95, E.lin)}) scale(${0.03 + 0.97 * o},${1 + f})`} s={s}>
        {[...PHRASES[1]].map((l, i) => <span key={i} style={{ opacity: k(t, c + 0.12 + i * 0.012, c + 0.26 + i * 0.012, 0, 1) }}>{l}</span>)}
      </Pose> : null}
    </>
  );
};

// 7. L'icône remonte et découvre le nom en glissant.
const Signature: React.FC<{ t: number; H: number }> = ({ t, H }) => {
  const I = 164, f = 132, esp = 0.2, L = [...MARQUE].map((l) => largeur(l, f, 700, 0) + f * esp), ww = L.reduce((a, b) => a + b, 0) - f * esp, G = I + 52 + ww;
  const y = (1 - ressort(t, 9.8, 0.68, 17)) * H * 0.6, x = k(t, 10.08, 10.5, 0, -(G / 2 - I / 2), E.inOut), g = -G / 2 + I + 52;
  return (
    <div style={{ position: 'absolute', transform: `scale(${k(t, 10.4, 10.9, 1, 1.035, E.lin)})` }}>
      <div style={{ position: 'absolute', left: x + I / 2 + 8, top: -120, width: 1200, height: 240, overflow: 'hidden' }}>
        {[...MARQUE].map((l, i) => { const a = 10.1 + (MARQUE.length - 1 - i) * 0.055, p = k(t, a, a + 0.24, 0, 1); return <span key={i} style={{ position: 'absolute', left: g - x - I / 2 - 8 + L.slice(0, i).reduce((q, r) => q + r, 0) + (1 - p) * 40, top: 0, lineHeight: '240px', fontSize: f, fontWeight: 700, color: '#fff', opacity: p }}>{l}</span>; })}
      </div>
      <Pose x={x} y={y}><Icone taille={I} /></Pose>
    </div>
  );
};

export const Film: React.FC<{ sous: number }> = () => {
  const { width: W, height: H, fps } = useVideoConfig(), t = useCurrentFrame() / fps, P = H > W, c = P ? 172 : 196, gx = -W / 2 + (P ? 84 : 170);
  const fouet = k(t, 3.0, 3.34, 0, -H * 1.75, E.in);
  return (
    <AbsoluteFill style={{ background: COUL.fond, fontFamily: POLICE, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: W / 2, top: H / 2 }}>
        <Halos t={t} W={W} H={H} />
        {t > 3.08 && t < 6.72 ? <div style={{ position: 'absolute', transform: `translateY(${Math.max(0, H * 1.3 + fouet)}px)` }}><Mur t={t} P={P} /></div> : null}
        {t > 0.82 && t < 2.1 ? <Rangee t={t} P={P} c={c} /> : null}
        {t < 1.16 || t > 10.97 ? <Ouverture t={t} H={H} c={c} /> : null}
        {t > 0.94 && t < 3.36 ? <div style={{ position: 'absolute', transform: `translateY(${fouet}px)` }}><Titre t={t} P={P} gx={gx} />{t > 1.8 ? <Page t={t} P={P} gx={gx} /> : null}</div> : null}
        {t > 6.5 && t < 8.18 ? <Onglets t={t} W={W} H={H} P={P} /> : null}
        {t > 7.92 && t < 9.94 ? <Phrases t={t} H={H} /> : null}
        {t > 9.8 && t < 10.86 ? <Signature t={t} H={H} /> : null}
      </div>
    </AbsoluteFill>
  );
};
