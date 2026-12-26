import React from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import F from './film.json';
import V from './voix.json';
import { DISPO, MAINS } from './mains';
import { Barre, Bulle, Conversation, H, L, P, T, VieuxSite, inOut, lerp, out } from './Ecran';

const police = new FontFace('Archivo', `url(${staticFile('polices/Archivo.woff2')})`, { weight: '100 900', stretch: '62% 125%' });
if (typeof document !== 'undefined') police.load().then((f) => document.fonts.add(f));
const X0 = 540 - L / 2, Y0 = F.cy - H / 2, SEQ = 'http://127.0.0.1:8126/seq/';
const seq = (nom: string, f: number, max: number) => `${SEQ}${nom}/${String(Math.max(0, Math.min(max, Math.round(f)))).padStart(4, '0')}.jpg`;
const l = (i: number) => V.lignes[i].a / 60, z = (i: number) => V.lignes[i].b / 60;

/** Phrases à l'écran : mêmes mots que la voix ; *mot* = surligné en jaune. */
const PHRASES: { a: number; b: number; y: number; t: string; s?: number; boite?: boolean }[] = [
  { a: -1, b: l(1) - 0.35, y: 690, t: 'Ce client\nallait *t’écrire.*', s: 112 },
  { a: l(1) - 0.05, b: T.lien1 - 0.06, y: 690, t: 'Mais avant d’envoyer,\nil est allé voir\n*ton site.*', s: 71 },
  { a: l(2) - 0.05, b: T.retour1, y: 1192, t: 'Ton site…\nde *2014.*', s: 86, boite: true },
  { a: l(3) - 0.05, b: l(4) - 0.35, y: 690, t: 'Il a tout *effacé.*', s: 92 },
  { a: l(4) - 0.05, b: T.rembob + 0.02, y: 690, t: 'Et toi, tu ne sauras\njamais qu’il a *existé.*', s: 76 },
  { a: T.rembob + 0.12, b: T.lien2 - 0.06, y: 690, t: 'Même client, même fuite.\n*Un autre site.*', s: 72 },
  { a: F.plus - 0.05, b: F.plus + 1.85, y: 640, t: 'Cette fois, il voit\nton *travail.*', s: 84, boite: true },
];
const Phrase: React.FC<{ t: number; p: (typeof PHRASES)[0] }> = ({ t, p }) => {
  if (t < p.a || t > p.b + 0.22) return null;
  const v = lerp(t, p.b, p.b + 0.2);
  return <div style={{ position: 'absolute', left: 0, right: 0, top: p.y, textAlign: 'center', opacity: 1 - v, transform: `translateY(${-v * 24}px)`, font: `780 ${p.s}px/1.04 Archivo`, letterSpacing: '-.04em', color: '#fff' }}>{p.t.split('\n').map((li, i) => {
    const e = p.a < 0 ? 1 : lerp(t, p.a + i * 0.09, p.a + i * 0.09 + 0.38, 0, 1, out), m = li.split('*');
    return <div key={i} style={{ overflow: 'hidden', padding: '4px 0 10px', margin: '-4px 0 -8px' }}><div style={{ transform: `translateY(${(1 - e) * 115}%)`, display: 'inline-block', ...(p.boite ? { background: '#101010', padding: '2px 26px 10px' } : { textShadow: '0 4px 26px rgba(0,0,0,.65)' }) }}>{m.map((x, j) => <span key={j} style={j % 2 ? { color: '#101010', padding: '0 .14em .04em', margin: '0 -.06em', background: 'linear-gradient(#ffd61f,#ffd61f) 0 50%/' + (p.a < 0 ? 100 : lerp(t, p.a + 0.35, p.a + 0.75, 0, 100, inOut)) + '% 86% no-repeat', textShadow: 'none', ...(p.a >= 0 && lerp(t, p.a + 0.35, p.a + 0.75) < 0.6 ? { color: '#fff' } : {}) } : undefined}>{x}</span>)}</div></div>;
  })}</div>;
};

export const GOUTTES = [0.45, 1.35, 2.75, 4.35, 5.95, 7.5, 9.0, 10.6, 12.0, T.goutte2]; // dans la casserole, avant le bon site
const CX = 588, CYE = 174;
const Fond: React.FC<{ t: number }> = ({ t }) => <AbsoluteFill><Img src={staticFile('fond.jpg')} style={{ width: 1080, height: 1920 }} />
  {GOUTTES.map((g) => {
    if (t < g - 0.3 || t > g + 1.1) return null;
    const c = lerp(t, g - 0.3, g, 0, 1, (x) => x * x), u = t - g;
    return <React.Fragment key={g}>
      {u < 0 && <div style={{ position: 'absolute', left: CX - 8, top: -120 + (CYE + 66) * c, width: 16, height: 54, borderRadius: '50% 50% 50% 50% / 72% 72% 28% 28%', background: 'linear-gradient(90deg, rgba(110,145,180,.5), rgba(222,238,248,.8) 45%, rgba(130,164,198,.55))', filter: 'blur(4px)' }} />}
      {u >= 0 && [0, 0.17, 0.34].map((d) => { const q = lerp(u, d, d + 0.75, 0, 1, out), o = 1 - lerp(u, d + 0.15, d + 0.75); return u > d && <div key={d} style={{ position: 'absolute', left: CX - 104 * q, top: CYE - 74 * q, width: 208 * q, height: 148 * q, borderRadius: '50%', border: `${6 - 3 * q}px solid rgba(206,230,244,${0.62 * o})`, boxShadow: `inset 0 0 7px 5px rgba(22,58,92,${0.34 * o}), 0 0 7px 4px rgba(22,58,92,${0.28 * o})`, boxSizing: 'border-box', filter: 'blur(3px)' }} />; })}
      {u >= 0 && u < 0.36 && [[-1, 0.7, 6], [-0.42, 1.25, 9], [0.12, 0.8, 5], [0.55, 1.1, 8], [1.15, 0.55, 5]].map(([a, h, r0]) => { const p = u / 0.36, r = r0 * (1 - 0.5 * p); return <div key={a} style={{ position: 'absolute', left: CX + a * 84 * p - r, top: CYE - h * 260 * p * (1 - p) - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: 'rgba(214,234,246,.75)', filter: 'blur(2.5px)' }} />; })}
    </React.Fragment>;
  })}</AbsoluteFill>;

/** Quatre autres métiers : les sites montent comme des messages, chacun reçoit le sien. */
type Cles = [number, number][]; // [secondes après l'arrivée, image] : un seul titre net à la fois, on passe vite entre deux
const SITES: [string, string, number, Cles][] = [
  ['restaurant', 'Une table pour quatre, ce soir ?', 1170, [[-0.17, 4], [0.05, 17], [0.4, 40], [1.6, 79]]],
  ['altana', 'Il vous reste une chambre face aux Drus ?', 975, [[-0.17, 28], [0.02, 34], [0.36, 74], [1.6, 89]]],
  ['lagrive', 'Vous pouvez reprendre ma portière lundi ?', 1170, [[-0.17, 224], [1.6, 330]]],
  ['piscine', 'On voudrait se baigner en mai. C’est jouable ?', 735, [[-0.17, 20], [0.55, 34], [1.0, 54], [1.6, 58]]],
];
const image = (c: Cles, u: number) => { const k = Math.max(1, c.findIndex(([x]) => x > u) < 0 ? c.length - 1 : c.findIndex(([x]) => x > u)), [a, p] = c[k - 1], [b, q] = c[k]; return lerp(u, a, b, p, q); };
export const PAS = (T.fin - T.montage) / 4;
const Montage: React.FC<{ t: number }> = ({ t }) => <>{SITES.map(([nom, msg, haut, c], i) => {
  const a = T.montage + i * PAS, e = i ? lerp(t, a - 0.16, a + 0.22, 1, 0, inOut) : 0, s = i < 3 ? lerp(t, a + PAS - 0.16, a + PAS + 0.22, 0, 1, inOut) : 0, m = lerp(t, a + 0.42, a + 0.74, 0, 1, out);
  if (t < a - 0.17 || t > a + PAS + 0.23) return null;
  return <div key={nom} style={{ position: 'absolute', inset: 0, transform: `translateY(${(e - s) * 1960}px)` }}><div style={{ position: 'absolute', inset: 0, borderRadius: 90 * Math.max(Math.min(1, e * 8), Math.min(1, s * 8)), overflow: 'hidden' }}><Img src={seq(nom, image(c, t - a), 999)} style={{ width: 1080, height: 1920 }} /></div>
    <div style={{ position: 'absolute', right: 176, top: haut, transform: `translateY(${(1 - m) * 260}px) scale(${0.9 + 0.1 * m})`, transformOrigin: '100% 100%', opacity: Math.min(1, m * 3), filter: 'drop-shadow(0 18px 40px rgba(0,0,0,.4))' }}><Bulle style={{ fontSize: 56, lineHeight: 1.18, maxWidth: 730, padding: '30px 44px 34px', borderRadius: 58, borderBottomRightRadius: 16 }}>{msg}</Bulle></div></div>;
})}</>;

/** Le site du couvreur : on tient chaque titre lisible, on passe vite entre deux. [début, fin, image, image] */
const TOIT = [[T.site2 + 0.1, T.site2 + 0.75, 0, 22], [T.site2 + 0.78, T.site2 + 1.1, 22, 82], [T.site2 + 1.1, T.site2 + 2.55, 82, 120], [T.site2 + 2.55, T.site2 + 2.95, 120, 163], [T.site2 + 2.95, T.retour2, 163, 190]];
export const Film: React.FC = () => {
  const fr = useCurrentFrame(), t = fr / 60, dodo = lerp(t, T.vide + 0.5, T.vide + 1.3, 0, 1, inOut) * (1 - lerp(t, T.rembob, T.rembob + 0.25)), DIVE = T.site2 + 0.78;
  const g1 = lerp(t, T.lien1 + 0.12, T.site1 + 0.2, 0, 1, out) * (1 - lerp(t, T.retour1, T.retour1 + 0.34, 0, 1, out)), g2 = lerp(t, T.lien2 + 0.12, T.site2 + 0.2, 0, 1, out) * (1 - lerp(t, T.retour2, T.retour2 + 0.3, 0, 1, out));
  const plonge = lerp(t, DIVE, DIVE + 0.75, 0, 1, inOut) * (1 - lerp(t, T.retour2 - 0.5, T.retour2 + 0.1, 0, 1, inOut)), zoomFin = lerp(t, T.envoi + 0.5, T.montage + 0.2, 0, 1, inOut) * (t < T.montage + 0.3 ? 1 : 0);
  // caméra : lente avancée vers le champ de texte, retour au départ à la fin (boucle)
  const av = lerp(t, 0, T.lien1, 0, 1) * (1 - lerp(t, T.site1, T.site1 + 0.8, 0, 1, inOut)) + lerp(t, T.eff - 0.2, T.vide, 0, 1, inOut) * (1 - lerp(t, T.rembob, T.rembob + 1, 0, 1, inOut)) * 1.3 + 0.7 * lerp(t, T.retour2, T.envoi + 1.2, 0, 1, inOut) * (t < T.fin - 0.3 ? 1 : 0);
  const zoom = (1 + 0.055 * av + 0.045 * lerp(t, T.vide + 0.4, T.rembob) * (1 - lerp(t, T.rembob, T.rembob + 0.7, 0, 1, inOut))) * (1 + (1080 / L - 1) * plonge), OY = 1180, cy = OY * (1 - plonge) + plonge * 1150, bouge = (a: number, p: number) => a * Math.sin(t * 0.9 + p) * (1 - plonge) * Math.min(1, t * 1.2, (F.duree / 60 - t) * 1.2);
  const vib = t > T.eff && t < T.vide ? 0.9 * Math.sin(t * 150) : 0, tr = `translate(${bouge(3.2, 0) + vib}px,${bouge(4, 1.6) - plonge * (1150 - 960)}px) rotate(${bouge(0.16, 0.7)}deg) scale(${zoom})`;
  const img = F.table[Math.floor(fr / 2)] ?? -1, blanc = g1 > 0.5 ? 1.22 : 1, lum = (1 - 0.62 * dodo) * blanc, rendu = () => <Conversation t={t} />, dernier = F.table.slice(0, Math.floor(fr / 2) + 1).filter((x) => x >= 0).pop() ?? 0, main0 = img >= 0 ? img : dernier, main = DISPO ? DISPO.reduce((a, b) => (Math.abs(b - main0) < Math.abs(a - main0) ? b : a)) : main0;
  const lf = TOIT.reduce((v, [a, b, c, d]) => (t >= a ? lerp(t, a, b, c, d, inOut) : v), 0), site = <div style={{ position: 'absolute', inset: 0, background: '#1b2833' }}><div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300, background: '#f4f8fb' }} /><Barre c="#1b2833" /><Img src={seq('lormeau', lf, 190)} style={{ position: 'absolute', left: 0, top: (H - (L * 16) / 9) / 2 * plonge + 84 * (1 - plonge), width: L, height: (L * 16) / 9 }} /></div>;
  const plein = plonge > 0.995, montage = t >= T.montage + 0.23 && t < T.fin - 0.01, finU = lerp(t, T.fin - 0.02, T.fin + 0.42, 0, 1, inOut);
  return <AbsoluteFill style={{ background: '#0d0f14', overflow: 'hidden' }}>
    {!plein && !montage && <><AbsoluteFill style={{ transform: `translate(${bouge(-5, 0.4)}px,${bouge(-5, 2)}px) scale(${1.04 + 0.03 * av + 0.25 * plonge})`, filter: `brightness(${1 - 0.3 * dodo})` }}><Fond t={t} /></AbsoluteFill></>}
    {!montage && <AbsoluteFill style={{ transform: tr, transformOrigin: `540px ${cy}px` }}>
      <div style={{ position: 'absolute', left: X0 - 1, top: Y0 - 1, width: L + 2, height: H + 2, borderRadius: 10.2 * P * (1 - plonge), overflow: 'hidden', background: '#0d0f14' }}>
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-(g1 + g2) * 180}px)`, filter: `brightness(${(1 - 0.72 * dodo) * (1 - 0.4 * Math.min(1, g1 + g2))})` }}>{rendu()}</div>
        {g1 > 0 && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - g1) * L}px)`, boxShadow: '-30px 0 60px rgba(0,0,0,.5)' }}><VieuxSite t={t} /></div>}
        {g2 > 0 && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - g2) * L}px)`, boxShadow: '-30px 0 60px rgba(0,0,0,.5)' }}>{site}</div>}
      </div>
      {!plein && plonge > 0 && <Img src={`${SEQ}cadre.webp`} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920 }} />}
      {!plein && plonge > 0 && <Img src={`${SEQ}mains-seules-${t < DIVE + 1 ? 'a' : 'b'}.webp`} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, filter: `brightness(${lum})`, transform: `translateY(${plonge ** 1.4 * 1500}px) scale(${1 + 0.2 * plonge})`, transformOrigin: '540px 1500px' }} />}
      {plonge === 0 && <Img src={`${SEQ}${MAINS}/${String(main).padStart(4, '0')}.webp`} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, filter: `brightness(${lum})` }} />}
    </AbsoluteFill>}
    {t >= T.montage - 0.3 && t < T.fin + 0.45 && <AbsoluteFill style={{ transform: `translateY(${(lerp(t, T.montage - 0.2, T.montage + 0.22, 1, 0, inOut) - finU) * 1960}px)` }}><Montage t={t} /></AbsoluteFill>}
    {t < T.fin && PHRASES.map((p, i) => <Phrase key={i} t={t} p={p} />)}
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, transparent 60%, rgba(0,0,0,.34))' }} />
    {process.env.SON !== '0' && <Audio src={staticFile('son.wav')} />}
  </AbsoluteFill>;
};
