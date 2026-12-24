import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { Plan, PLANS, T, TEXTES, VOTE, DUREE } from './contenu';

loadFont({ family: 'Anton', url: staticFile('fonts/Anton-400.ttf'), weight: '400' });
loadFont({ family: 'Outfit', url: staticFile('fonts/Outfit-800.ttf'), weight: '800' });
loadFont({ family: 'Outfit', url: staticFile('fonts/Outfit-900.ttf'), weight: '900' });

const JAUNE = '#FFC31F', VIOLET = '#5A1A8C', NUIT = '#170822', CREME = '#FFF9F0', ROUGE = '#E63A4C';
const NB: Record<string, number> = { bao: 40, bavette: 94, crepe: 34, enseigne: 104, escalope: 66, gratine: 110, korean: 73, magistral: 80, naan: 32, pan1: 33, pates: 36, porte: 81, rouge: 22, sesame: 20, smash: 62, steakpan: 38 };
const NM: Record<string, number> = { gratine: 46, bao: 36, smash: 38, magistral: 60, korean: 44, escalope: 56, bavette: 36 };
const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (t: number, a: number, b: number, x: number, y: number, e: (u: number) => number = (u) => u) => x + (y - x) * e(borne((t - a) / (b - a)));
const SORT = Easing.bezier(0.16, 1, 0.3, 1), REB = Easing.bezier(0.3, 1.55, 0.5, 1), ENTRE = Easing.bezier(0.7, 0, 0.84, 0);
const f3 = (n: number) => String(n).padStart(3, '0');
const image = (clip: string, i: number) => staticFile(`clips/${clip}/${f3(borne(Math.floor(i + 1e-6), 0, NB[clip] - 1))}.jpg`);
const plein: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1080, height: 1920 };

const Titre: React.FC<{ p: Plan; t: number; contour?: boolean }> = ({ p, t, contour }) => {
  const [h1, h2] = p.taille!, y1 = p.haut!, d = t - p.t;
  return <AbsoluteFill>{p.titre!.map((mot, l) => {
    const h = l ? h2 : h1, y = l ? y1 + h1 * 1.02 : y1;
    return <div key={l} style={{ position: 'absolute', left: 0, width: 1080, top: y, height: h * 1.05, display: 'flex', justifyContent: 'center', fontFamily: 'Anton', fontSize: h, lineHeight: `${h * 1.05}px`, whiteSpace: 'pre', letterSpacing: h * 0.006 }}>
      {[...mot].map((c, i) => {
        const a = (p.num === 1 ? 0.14 : 0.02) + l * 0.07 + i * 0.016, u = lerp(d, a, a + 0.34, 0, 1, REB);
        return <span key={i} style={{ display: 'inline-block', transform: `translateY(${(1 - u) * 300}px) scaleY(${1 + (1 - u) * 0.35})`, opacity: d < a ? 0 : 1, color: contour ? 'transparent' : l ? JAUNE : CREME, WebkitTextStroke: contour ? `4px ${l ? JAUNE : CREME}` : undefined, textShadow: contour ? undefined : '0 0 70px rgba(255,30,130,.55), 0 10px 26px rgba(20,0,20,.55)' }}>{c}</span>;
      })}
    </div>;
  })}</AbsoluteFill>;
};

const Vue: React.FC<{ p: Plan; fin: number; t: number }> = ({ p, fin, t }) => {
  const d = t - p.t, u = d / (fin - p.t), i = p.de + d * 24 * p.v, [z0, z1] = p.z ?? [1, 1], choc = p.t === 0 ? 0 : Math.exp(-d / 0.06);
  const z = lerp(u, 0, 1, z0, z1, SORT) + 0.13 * choc, dy = p.dy ?? 0, flou = 7 * Math.exp(-d / 0.035) * (p.t === 0 ? 0 : 1);
  const boite: React.CSSProperties = { ...plein, transform: `translateY(${dy}px) scale(${z})`, transformOrigin: `${p.o?.[0] ?? 50}% ${p.o?.[1] ?? 50}%`, filter: flou > 0.4 ? `blur(${flou}px) brightness(${1 + 0.35 * choc})` : undefined };
  const lent = p.v < 0.7, src = image(p.clip, i);
  return <AbsoluteFill style={{ background: '#1a0510', overflow: 'hidden' }}>
    <div style={boite}>
      {dy ? <Img src={src} style={{ ...plein, top: -1916, transform: 'scaleY(-1)', filter: 'blur(22px)' }} /> : null}
      <Img src={src} style={plein} />
      {lent ? <Img src={image(p.clip, i + 1)} style={{ ...plein, opacity: (i % 1 + 1) % 1 }} /> : null}
    </div>
    {p.titre ? <>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,0,18,.5), rgba(20,0,18,.18) 34%, transparent 46%)' }} />
      <Titre p={p} t={t} />
      <div style={{ ...boite, filter: `${boite.filter ?? ''} drop-shadow(0 -6px 14px rgba(10,0,10,.42))` }}><Img src={staticFile(`coupe/${p.clip}/${f3(borne(Math.floor(i + 1e-6) - p.mat!, 0, NM[p.clip] - 1))}.webp`)} style={plein} /></div>
      <Titre p={p} t={t} contour />
    </> : null}
  </AbsoluteFill>;
};

const Numero: React.FC<{ n: number; t: number; t0: number }> = ({ n, t, t0 }) => {
  const u = lerp(t, t0 + 0.12, t0 + 0.42, 0, 1, REB);
  return u <= 0 ? null : <div style={{ position: 'absolute', left: 66, top: 1130, width: 178, height: 178, borderRadius: 99, background: JAUNE, border: `10px solid ${CREME}`, boxShadow: '0 14px 34px rgba(0,0,0,.45)', transform: `scale(${u}) rotate(${-9 - (1 - u) * 60}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Anton', color: NUIT }}><span style={{ fontSize: 112, lineHeight: 1 }}>{n}</span><span style={{ fontSize: 48, lineHeight: 1, marginTop: 38, opacity: 0.75 }}>/7</span></div>;
};

const contourNoir: React.CSSProperties = { WebkitTextStroke: '15px #12040f', paintOrder: 'stroke fill', textShadow: '0 8px 20px rgba(0,0,0,.45)' };
const SousTitres: React.FC<{ t: number }> = ({ t }) => {
  const g = TEXTES.find((x) => t >= x.t && t < x.f); if (!g) return null;
  return <div style={{ position: 'absolute', left: 50, width: 940, top: 1352, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 26, rowGap: 0, fontFamily: 'Outfit', fontWeight: 900, fontSize: 92, lineHeight: '104px' }}>
    {g.mots.map(([m, a], i) => {
      const actif = t >= a && (i === g.mots.length - 1 || t < g.mots[i + 1][1]), fort = g.fort?.includes(i), u = lerp(t, a - 0.03, a + 0.13, 0, 1, REB);
      return <span key={i} style={{ ...contourNoir, display: 'inline-block', color: fort || actif ? JAUNE : CREME, opacity: t >= a - 0.03 ? 1 : 0, transform: `scale(${(0.72 + 0.28 * u) * (actif ? 1.05 : 1)}) translateY(${(1 - u) * 26}px)`, fontSize: m === '786' ? 190 : undefined, lineHeight: m === '786' ? '150px' : undefined }}>{m}</span>;
    })}
  </div>;
};

const Punaise: React.FC<{ s: number; c?: string }> = ({ s, c = VIOLET }) => <svg width={s} height={s * 1.25} viewBox="0 0 40 50"><path d="M20 1C9.5 1 1 9.300 1 19.700 1 33 20 49 20 49s19-16 19-29.300C39 9.300 30.500 1 20 1z" fill={c} /><circle cx="20" cy="19.500" r="7.500" fill={CREME} /></svg>;
const Lieu: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.ville || t > T.plats) return null;
  const u = lerp(t, T.ville, T.ville + 0.3, 0, 1, REB), p = lerp(t, T.ville + 0.06, T.ville + 0.42, -190, 0, Easing.bounce), v = lerp(t, T.pince - 0.02, T.pince + 0.28, 0, 1, REB);
  return <div style={{ position: 'absolute', left: 54, top: 1236, width: 920, transform: `scale(${u}) rotate(-1.5deg)`, transformOrigin: '20% 50%' }}>
    <div style={{ background: CREME, borderRadius: 44, padding: '30px 40px', display: 'flex', alignItems: 'center', gap: 32, boxShadow: '0 24px 60px rgba(0,0,0,.5)' }}>
      <div style={{ transform: `translateY(${p}px)`, height: 125 }}><Punaise s={100} /></div>
      <div style={{ fontFamily: 'Anton', color: NUIT, fontSize: 82, lineHeight: '96px', whiteSpace: 'nowrap' }}>ORMESSON-SUR-MARNE</div>
    </div>
    <div style={{ position: 'absolute', left: 168, top: 160, background: VIOLET, color: CREME, borderRadius: 26, padding: '14px 32px 18px', fontFamily: 'Outfit', fontWeight: 800, fontSize: 52, lineHeight: '58px', transform: `scale(${v}) rotate(1.5deg)`, transformOrigin: '0% 0%', boxShadow: '0 14px 30px rgba(0,0,0,.4)' }}>à Pince-Vent (94)</div>
  </div>;
};

const CASE = 135;
const Damier: React.FC<{ k: (diag: number) => number; glisse?: number }> = ({ k, glisse = 0 }) => <AbsoluteFill>{Array.from({ length: 8 * 15 }, (_, i) => {
  const c = i % 8, l = Math.floor(i / 8), s = k((c + (14 - l)) / 21);
  return s <= 0.003 ? null : <div key={i} style={{ position: 'absolute', left: c * CASE, top: l * CASE + glisse * 0, width: CASE + 1, height: CASE + 1, background: (c + l) % 2 ? ROUGE : '#FFF4EE', transform: `scale(${s})` }} />;
})}</AbsoluteFill>;

const Vote: React.FC<{ t: number }> = ({ t }) => {
  const a = T.vote - 0.2, z = T.adresse - 0.3; if (t < a || t > z + 0.42) return null;
  const k = (d: number) => t < z ? lerp(t, a + d * 0.24, a + d * 0.24 + 0.2, 0, 1, SORT) : lerp(t, z + d * 0.22, z + d * 0.22 + 0.18, 1, 0, ENTRE);
  const sort = lerp(t, z - 0.12, z + 0.1, 1, 0, ENTRE), D = 286, X = [[204, 520], [46, 362, 678], [204, 520]], pos = X.flatMap((r, l) => r.map((x) => [x, 556 + l * 268]));
  const b = lerp(t, a + 0.3, a + 0.62, 0, 1, REB) * sort, c = lerp(t, a + 1.0, a + 1.3, 0, 1, REB) * sort;
  return <AbsoluteFill><Damier k={k} />
    <div style={{ position: 'absolute', left: 40, top: 262, width: 930, height: 214, background: VIOLET, borderRadius: 30, transform: `rotate(-3deg) scale(${b})`, boxShadow: '0 20px 50px rgba(60,0,40,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Anton', fontSize: 118, color: CREME, whiteSpace: 'pre' }}>TU PRENDS <span style={{ color: JAUNE }}>LEQUEL ?</span></div>
    {VOTE.map(([clip, i], n) => {
      const q = a + 0.4 + n * 0.075, u = lerp(t, q, q + 0.32, 0, 1, REB) * sort, [x, y] = pos[n];
      return <div key={clip} style={{ position: 'absolute', left: x, top: y, width: D, height: D, transform: `scale(${u}) rotate(${(1 - u) * -25 + 2.2 * Math.sin(t * 5 + n * 1.7)}deg)` }}>
        <div style={{ width: D, height: D, borderRadius: D, border: `11px solid ${CREME}`, overflow: 'hidden', boxShadow: '0 16px 36px rgba(60,0,30,.45)', position: 'relative', boxSizing: 'border-box', background: NUIT }}><Img src={image(clip, i)} style={{ position: 'absolute', width: 420, left: [-70, -152, -52, -66, -76, -50, -92][n], top: [-250, -226, -236, -150, -200, -330, -212][n] }} /></div>
        <div style={{ position: 'absolute', left: -6, bottom: -4, width: 100, height: 100, borderRadius: 60, background: JAUNE, border: `7px solid ${CREME}`, boxSizing: 'border-box', fontFamily: 'Anton', fontSize: 60, lineHeight: '84px', textAlign: 'center', color: NUIT }}>{n + 1}</div>
      </div>;
    })}
    <div style={{ position: 'absolute', left: 96, top: 1418, width: 820, height: 116, borderRadius: 60, background: NUIT, color: CREME, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24, fontFamily: 'Outfit', fontWeight: 800, fontSize: 50, transform: `scale(${c})`, boxShadow: '0 16px 40px rgba(60,0,30,.45)' }}>
      <svg width="62" height="58" viewBox="0 0 62 58"><path d="M31 3C15 3 3 13 3 26c0 8 4.500 14.500 11.500 18.600L12 55l12.500-7.400c2 .3 4.200.4 6.500.4 16 0 28-9.500 28-22S47 3 31 3z" fill={JAUNE} /></svg>Ton numéro en commentaire</div>
  </AbsoluteFill>;
};

const Adresse: React.FC<{ t: number }> = ({ t }) => {
  const a = T.adresse; if (t < a) return null;
  const u = lerp(t, a + 0.08, a + 0.5, 0, 1, REB), v = lerp(t, a + 0.62, a + 0.94, 0, 1, REB), clic = lerp(t, a + 1.35, a + 1.5, 0, 1), e = 1 - 0.07 * Math.sin(clic * Math.PI), p = lerp(t, a + 0.2, a + 0.6, -240, 0, Easing.bounce);
  return <AbsoluteFill><AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 50%, rgba(15,2,25,.82) 76%)', opacity: lerp(t, a, a + 0.3, 0, 1) }} />
    <div style={{ position: 'absolute', left: 50, top: 1086, width: 910, transform: `translateY(${(1 - u) * 260}px) scale(${0.7 + 0.3 * u})`, opacity: borne(u * 3) }}>
      <div style={{ background: CREME, borderRadius: 48, padding: '38px 44px 42px', display: 'flex', alignItems: 'center', gap: 38, boxShadow: '0 30px 80px rgba(0,0,0,.55)' }}>
        <div style={{ transform: `translateY(${p}px)`, height: 190 }}><Punaise s={152} /></div>
        <div style={{ color: NUIT }}><div style={{ fontFamily: 'Anton', fontSize: 132, lineHeight: '140px', color: VIOLET }}>LE 786</div><div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 45, lineHeight: '55px', whiteSpace: 'nowrap' }}>Centre commercial Pince-Vent<br />Ormesson-sur-Marne (94)</div></div>
      </div>
    </div>
    <div style={{ position: 'absolute', left: 130, top: 1436, width: 750, height: 128, borderRadius: 66, background: JAUNE, color: NUIT, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, fontFamily: 'Outfit', fontWeight: 900, fontSize: 60, transform: `scale(${v * e})`, boxShadow: '0 20px 50px rgba(0,0,0,.45)' }}>
      <svg width="50" height="62" viewBox="0 0 50 62"><path d="M6 4h38v53L25 43 6 57z" fill={NUIT} fillOpacity={clic > 0.5 ? 1 : 0} stroke={NUIT} strokeWidth="7" strokeLinejoin="round" /></svg>Enregistre l’adresse</div>
  </AbsoluteFill>;
};

const Accroche: React.FC<{ t: number }> = ({ t }) => {
  if (t >= T.suivez) return null;
  const s = 1 + 0.05 * Math.exp(-t / 0.12) + 0.03 * Math.exp(-((t - 0.38) ** 2) / 0.002) + 0.03 * Math.exp(-((t - 0.74) ** 2) / 0.002);
  return <AbsoluteFill><AbsoluteFill style={{ background: 'radial-gradient(75% 40% at 50% 47%, rgba(15,0,12,.55), transparent)' }} />
    <div style={{ position: 'absolute', left: 0, width: 1050, top: 570, transform: `rotate(-4deg) scale(${s})`, textAlign: 'center', fontFamily: 'Anton', fontSize: 240, lineHeight: '268px', color: CREME, WebkitTextStroke: '26px #12040f', paintOrder: 'stroke fill' }}>T’ES DANS<br />LE <span style={{ color: JAUNE }}>94</span> ?</div></AbsoluteFill>;
};
const Bandeau: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.marche || t >= T.bienvenue) return null;
  const x = lerp(t, T.marche + 0.02, T.marche + 0.26, -1150, 0, SORT), y = lerp(t, T.marche + 0.1, T.marche + 0.34, 1150, 0, SORT);
  const b: React.CSSProperties = { position: 'absolute', fontFamily: 'Anton', fontSize: 176, lineHeight: '196px', padding: '10px 40px 16px', boxShadow: '0 18px 40px rgba(0,0,0,.45)' };
  return <AbsoluteFill style={{ transform: 'rotate(-4deg)' }}><div style={{ ...b, left: 90, top: 1090, background: VIOLET, color: CREME, transform: `translateX(${x}px)` }}>NOUVELLE</div><div style={{ ...b, left: 210, top: 1300, background: JAUNE, color: NUIT, transform: `translateX(${y}px)` }}>ADRESSE</div></AbsoluteFill>;
};
const Encore: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.encore || t >= T.gourmands) return null;
  return <AbsoluteFill style={{ background: 'radial-gradient(80% 36% at 50% 50%, rgba(15,0,12,.5), transparent)' }}><div style={{ position: 'absolute', left: 40, width: 960, top: 690, transform: 'rotate(-3deg)', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 50, fontFamily: 'Anton', fontSize: 250, lineHeight: '272px' }}>
    {([['ET', 17.86], ['C’EST', 18.22], ['PAS', 18.58], ['FINI', 18.94]] as [string, number][]).map(([m, a], i) => { const u = lerp(t, a, a + 0.2, 0, 1, REB); return <span key={m} style={{ display: 'inline-block', color: i === 3 ? JAUNE : CREME, WebkitTextStroke: '24px #12040f', paintOrder: 'stroke fill', opacity: t >= a ? 1 : 0, transform: `scale(${1.5 - 0.5 * u})` }}>{m}</span>; })}
  </div></AbsoluteFill>;
};

export const Film: React.FC = () => {
  const t = useCurrentFrame() / 60 + 1e-6, n = PLANS.reduce((a, p, i) => (p.t <= t ? i : a), 0), p = PLANS[n], fin = PLANS[n + 1]?.t ?? DUREE;
  const titre = [...PLANS].reverse().find((q) => q.num && q.t <= t), finTitre = titre ? (PLANS.find((q) => q.t > titre.t && (q.num || q.clip === 'naan' || q.t > T.vote))?.t ?? 99) : 0;
  const w = T.plats, balai = (d: number) => t < w ? lerp(t, w - 0.3 + d * 0.16, w - 0.12 + d * 0.12, 0, 1, SORT) : lerp(t, w + 0.02 + d * 0.14, w + 0.16 + d * 0.14, 1, 0, ENTRE);
  return <AbsoluteFill style={{ background: '#000' }}>
    <Audio src={staticFile('son.wav')} />
    {t > T.vote + 0.28 && t < T.adresse - 0.31 ? null : <Vue key={n} p={p} fin={fin} t={t} />}
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,0,10,.28), transparent 14%, transparent 66%, rgba(10,0,10,.42) 88%)' }} />
    <Accroche t={t} /><Bandeau t={t} /><Lieu t={t} />
    {titre && t < Math.min(finTitre, T.vote) ? <Numero key={titre.num} n={titre.num!} t={t} t0={titre.t} /> : null}
    <Encore t={t} /><SousTitres t={t} />
    {t > w - 0.32 && t < w + 0.36 ? <Damier k={balai} /> : null}
    <Vote t={t} /><Adresse t={t} />
  </AbsoluteFill>;
};
