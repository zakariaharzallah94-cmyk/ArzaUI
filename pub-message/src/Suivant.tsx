import React from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import F from './film.json';
import S from './suivant.json';
import { Barre, H, L, VieuxSite, inOut, lerp, out } from './Ecran';

/** Pub « Suivant » (26/12) : la même cliente sur le vieux site, puis sur le nouveau. Un événement par seconde environ, voix, aucun souffle. */
const police = new FontFace('Archivo', `url(${staticFile('polices/Archivo.woff2')})`, { weight: '100 900', stretch: '62% 125%' });
if (typeof document !== 'undefined') police.load().then((f) => document.fonts.add(f));
export const X = S.T, V = S.v, DUREE = Math.round(X.fin * 60);
const SEQ = 'http://127.0.0.1:8126/seq/', X0 = 540 - L / 2, Y0 = F.cy - H / 2, JAUNE = '#ffd61f', NOIR = '#101010', ROUGE = '#f0321e';
const seq = (nom: string, f: number, max: number) => `${SEQ}${nom}/${String(Math.max(0, Math.min(max, Math.round(f)))).padStart(4, '0')}.jpg`;
const choc = (t: number, a: number) => (t < a ? 0 : 1 + 0.55 * Math.exp(-(t - a) * 22) - 0.05 * Math.exp(-(t - a) * 9) * Math.sin((t - a) * 34));
const coup = (t: number, a: number, f = 16) => (t < a ? 0 : Math.exp(-(t - a) * 9) * Math.sin((t - a) * 60) * f);
const TXT = (s: number, w = 900, l = 88): React.CSSProperties => ({ font: `${w} ${s}px/.96 Archivo`, fontStretch: `${l}%`, letterSpacing: '-.03em' });

/** Mains 3D déjà calculées : on rejoue les gestes de « Le message effacé » (glissés à 7,17 et 7,89 s, appui à 20,92 s). */
const geste = (t: number) => {
  if (t >= X.tap - 0.5) return 20.917 + t - X.tap;
  if (t >= X.part - 0.45) { const r = t - X.part; return r < 0.2 ? 7.1667 + r : Math.min(7.8867 + r, 8.95); }
  return t < X.sw1 + 0.42 ? 7.1667 + t - X.sw1 : Math.min(Math.max(7.5867, 7.8867 + t - X.sw2), 8.95);
};
const pose = (t: number) => { let i = Math.min(F.table.length - 1, Math.floor(geste(t) * 30)); while (F.table[i] < 0) i--; return F.table[i]; };

const Bulle: React.FC<{ t: number; a: number; b: number; y: number; s?: number; r?: number; fond?: string; c?: string; children: React.ReactNode }> = ({ t, a, b, y, s = 88, r = -2, fond = '#fff', c = NOIR, children }) => {
  if (t < a || t > b + 0.1) return null;
  const e = choc(t, a), q = lerp(t, b, b + 0.1);
  return <div style={{ position: 'absolute', left: 70, right: 150, top: y, display: 'flex', justifyContent: 'center', transform: `rotate(${r}deg) scale(${e * (1 - 0.3 * q)})`, opacity: 1 - q }}><div style={{ position: 'relative', background: fond, color: c, padding: '26px 44px 34px', borderRadius: 48, borderBottomLeftRadius: 10, ...TXT(s, 850, 92), textAlign: 'center', boxShadow: '0 22px 50px rgba(0,0,0,.38)', whiteSpace: 'nowrap' }}>{children}</div></div>;
};

/** Le compte à rebours : « elle quitte ton site dans 3,0 s ». Il repart sur le nouveau site, et cette fois elle écrit avant la fin. */
const Bandeau: React.FC<{ t: number }> = ({ t }) => {
  const part = t >= X.choc1 && t < X.rembob, neuf = t >= X.rembob, reste = V.c4.a + 0.2, ecrit = t >= reste, p = lerp(t, X.tap + 0.1, X.tap + 0.62, 0, 1, inOut);
  if (t > X.envoi + 0.3) return null;
  const n = t < X.rembob ? Math.max(0, 3 - t) : t < X.tap ? lerp(t, X.rembob, X.rembob + 0.4, 0, 3) : 3 - (t - X.tap);
  const [l1, l2] = part ? ['Ta cliente est', 'partie.'] : ecrit ? ['Cette fois,', 'elle reste.'] : neuf ? ['Et sur ton', 'nouveau site ?'] : ['Ta cliente quitte', 'ton site dans'], c = part ? ROUGE : ecrit ? '#12b04a' : JAUNE;
  const tape = part ? coup(t, X.choc1, 2.2) : ecrit ? coup(t, reste, 2) : 0;
  return <div style={{ position: 'absolute', left: 56, width: 968, top: 236, height: 206, transformOrigin: '0 0', transform: `translate(${4 * p}px, ${-84 * p}px) scale(${(1 - 0.33 * p) * (ecrit ? 0.94 + 0.06 * choc(t, reste) : 1)}) rotate(${tape}deg)`, display: 'flex', borderRadius: 26, overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,.45)' }}>
    <div style={{ flex: 1, background: NOIR, color: '#fff', padding: '22px 0 0 36px', ...TXT(84, 850, 80), whiteSpace: 'nowrap' }}>{l1}<br /><span style={{ color: part ? '#ff6a57' : neuf ? JAUNE : '#fff' }}>{l2}</span></div>
    <div style={{ width: 320, background: c, color: part || ecrit ? '#fff' : NOIR, display: 'flex', alignItems: 'center', justifyContent: 'center', ...TXT(150, 900, 80), fontVariantNumeric: 'tabular-nums' }}>{ecrit ? <svg width={150} height={150} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5 9.5 18 20 6.5" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - lerp(t, reste, reste + 0.22)} /></svg> : <>{n.toFixed(1).replace('.', ',')}<span style={{ fontSize: 66, margin: '52px 0 0 8px' }}>s</span></>}</div>
  </div>;
};

const Pastille: React.FC<{ y: number; on: boolean; fond: string; bord: string; titre: string; sous: string; ico: string; e?: number }> = ({ y, on, fond, bord, titre, sous, ico, e = 1 }) => <div style={{ position: 'absolute', left: 24, right: 24, top: y, height: 190, borderRadius: 34, background: fond, border: `6px solid ${on ? bord : 'transparent'}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 24, padding: '0 26px', transform: `scale(${e})`, boxShadow: '0 4px 16px rgba(20,30,50,.10)' }}>
  <div style={{ width: 104, height: 104, borderRadius: 26, background: ico, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width={66} height={66} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M3 12 12 4.5 21 12M6 10v9h12v-9" /></svg></div>
  <div><div style={{ ...TXT(52, 800, 90), color: NOIR }}>{titre}</div><div style={{ font: '500 32px/1.3 Inter, sans-serif', color: '#667', marginTop: 6 }}>{sous}</div></div></div>;

/** Elle ouvre le concurrent et lui envoie SON message : c'est ça, la cliente perdue. */
const Concurrent: React.FC<{ t: number }> = ({ t }) => {
  const a = X.part + 0.46, o = t < X.rembob ? lerp(t, a, a + 0.24, 0, 1, inOut) : lerp(t, X.rembob, X.rembob + 0.16, 1, 0, inOut); if (o <= 0) return null;
  const m = a + 0.1, e = X.choc2 - 0.14;
  return <div style={{ position: 'absolute', left: 24 * (1 - o), top: 810 * (1 - o), width: L - 48 * (1 - o), height: 190 + (H - 190) * o, borderRadius: 34 + 66 * o, background: '#dbe8ff', overflow: 'hidden' }}>
    <div style={{ opacity: lerp(o, 0.5, 1) }}><Barre c="#111" /><div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 570, background: 'linear-gradient(#2f6fe0,#3b82f6)' }} /><Barre c="#fff" /><div style={{ position: 'absolute', left: 60, top: 250, opacity: t < X.choc1 ? 1 : 0, ...TXT(84, 850, 86), color: '#fff' }}>Un concurrent</div>
      {t > m && <div style={{ position: 'absolute', right: 36, top: 604, transformOrigin: '100% 100%', transform: `scale(${choc(t, m)})`, background: '#1f7aed', color: '#fff', font: '600 50px/1.22 Inter, sans-serif', letterSpacing: '-.02em', padding: '28px 38px 32px', borderRadius: 50, borderBottomRightRadius: 12, whiteSpace: 'nowrap' }}>Bonjour, ça goutte<br />chez moi. Vous<br />pouvez passer ?</div>}
      {t > e && <div style={{ position: 'absolute', right: 40, top: 868, ...TXT(48, 850, 90), background: NOIR, color: '#fff', padding: '6px 22px 12px', transform: `scale(${choc(t, e)})` }}>Envoyé au concurrent ✓</div>}
    </div></div>;
};

/** Sa recherche : ton site, puis les concurrents juste en dessous. */
const Resultats: React.FC<{ t: number }> = ({ t }) => {
  const neuf = t >= X.neuf, chez = t > X.part + 0.42 && t < X.rembob + 0.1, app = t > X.tap - 0.04 && t < X.tap + 0.14;
  return <div style={{ position: 'absolute', inset: 0, background: '#eef0f4' }}><Barre c="#111" />
    <div style={{ position: 'absolute', left: 24, right: 24, top: 96, height: 92, borderRadius: 46, background: '#fff', font: '500 37px/92px Inter, sans-serif', color: '#222', paddingLeft: 40, boxShadow: '0 4px 16px rgba(20,30,50,.12)' }}>couvreur près de chez moi</div>
    <svg style={{ position: 'absolute', left: 0, top: 212 }} width={L} height={372} viewBox="0 0 711 372"><rect width="711" height="372" fill="#dfe8dc" /><path d="M0 250 180 214 330 260 711 170M120 0l70 214 40 158M470 0l-60 232 60 140M0 96l470 30 241-66" stroke="#fff" strokeWidth="22" fill="none" /><path d="M560 372C540 300 620 260 711 268V372z" fill="#a9d3ec" />{[[210, 150, neuf ? '#e0a800' : '#7d8596'], [440, 200, '#3b82f6'], [590, 110, '#3b82f6']].map(([x, y, c]) => <g key={x} transform={`translate(${x} ${y})`}><path d="M0 0C-34-40-30-84 0-84S34-40 0 0z" fill={c as string} /><circle cy="-54" r="11" fill="#fff" /></g>)}</svg>
    <Pastille y={604} on={neuf} bord={NOIR} fond={neuf ? JAUNE : '#fff'} ico={neuf ? NOIR : '#9aa1ae'} titre={neuf ? 'Ton nouveau site' : 'Ton site'} sous={neuf ? 'couvreur, à côté' : 'couvreur, déjà vu'} e={(neuf ? 0.96 + 0.04 * choc(t, X.neuf) : 1) * (app ? 0.95 : 1)} />
    <Pastille y={810} on={chez} bord="#3b82f6" fond={chez ? '#dbe8ff' : '#fff'} ico="#3b82f6" titre="Un concurrent" sous="couvreur, à 3 km" e={chez ? 0.97 + 0.03 * choc(t, X.part + 0.42) : 1} />
    <Pastille y={1016} on={false} bord="" fond="#fff" ico="#3b82f6" titre="Un autre" sous="couvreur, à 5 km" />
    <Concurrent t={t} />
  </div>;
};

const Choc: React.FC<{ t: number; a: number; b: number; y: number; s: number; fond: string; c: string; r: number; children: React.ReactNode }> = ({ t, a, b, y, s, fond, c, r, children }) => t < a || t > b ? null : <div style={{ position: 'absolute', left: 0, right: 110, top: y, textAlign: 'center', transform: `rotate(${r}deg) scale(${choc(t, a)})` }}><span style={{ display: 'inline-block', background: fond, color: c, padding: '14px 40px 24px', ...TXT(s, 900, 84), boxShadow: '0 24px 60px rgba(0,0,0,.4)', whiteSpace: 'nowrap' }}>{children}</span></div>;

const TOIT = [[0.1, 0.5, 0, 22], [0.5, 1.05, 22, 118], [1.05, 1.32, 118, 132], [1.32, 1.95, 132, 204], [1.95, 3, 204, 230]];
const METIERS: [string, string, number, [number, number], string][] = [['Resto', 'restaurant', 79, [30, 62], '#d4361f'], ['Garage', 'lagrive', 419, [224, 300], '#101010'], ['Boutique', 'dix/cape', 99, [22, 60], '#b10a63']];
const VIG = ['altana', 'restaurant', 'lagrive', 'cape', 'piscine', 'horloger', 'vauquelot', 'chocolatier', 'lunettes', 'lormeau'];

const Etiq: React.FC<{ t: number; a: number; fond: string; c?: string; s?: number; children: React.ReactNode }> = ({ t, a, fond, c = '#fff', s = 196, children }) => <div style={{ position: 'absolute', left: 60, top: 1130, transform: `scale(${choc(t, a)}) rotate(-3deg)`, transformOrigin: '20% 60%' }}><span style={{ display: 'inline-block', background: fond, color: c, padding: '10px 44px 30px', ...TXT(s, 900, 80), border: '8px solid #fff', boxShadow: '0 26px 60px rgba(0,0,0,.4)' }}>{children}</span></div>;

const Metiers: React.FC<{ t: number }> = ({ t }) => <>{METIERS.map(([mot, nom, max, [p, q], fond], i) => {
  const a = X.mots[i], z = X.mots[i + 1]; if (t < a - 0.12 || t > z + 0.04) return null;
  const e = lerp(t, a - 0.12, a + 0.05, 1, 0, out), h = i % 2 ? 0 : 1, sens = i % 4 < 2 ? 1 : -1;
  return <AbsoluteFill key={mot} style={{ transform: `translate(${(1 - h) * sens * e * 1080}px, ${h * sens * e * 1920}px)`, overflow: 'hidden' }}><Img src={seq(nom, lerp(t, a, z, p, q), max)} style={{ width: 1080, height: 1920, transform: `scale(${1.03 + 0.09 * lerp(t, a - 0.1, z)})` }} /><Etiq t={t} a={a} fond={fond}>{mot}</Etiq></AbsoluteFill>;
})}{t > X.mots[3] - 0.12 && <AbsoluteFill style={{ overflow: 'hidden', background: '#14151a', transform: `translateX(${lerp(t, X.mots[3] - 0.12, X.mots[3] + 0.05, -1080, 0, out)}px)`, perspective: 1500 }}>
  <div style={{ position: 'absolute', left: -190, top: -420, display: 'flex', gap: 26, transformStyle: 'preserve-3d', transform: `rotateX(24deg) rotateZ(-9deg) scale(${1.16 - 0.1 * lerp(t, X.mots[3], X.prix)})` }}>{[0, 1, 2, 3].map((c) => <div key={c} style={{ display: 'flex', flexDirection: 'column', gap: 26, transform: `translateY(${(c % 2 ? -1 : 1) * lerp(t, X.mots[3] - 0.15, X.prix + 0.1, -260, 200, out) - (c % 2 ? 60 : 200)}px)` }}>{[0, 1, 2, 3, 4, 5].map((l) => <Img key={l} src={staticFile(`v/${VIG[(c * 3 + l) % 10]}.jpg`)} style={{ width: 350, height: 500, objectFit: 'cover', borderRadius: 34 }} />)}</div>)}</div><Etiq t={t} a={X.mots[3]} fond={JAUNE} c={NOIR}>pareil.</Etiq></AbsoluteFill>}
  {t > X.envoi + 0.3 && <div style={{ position: 'absolute', left: 60, top: 124, height: 138, display: 'flex', borderRadius: 24, overflow: 'hidden', transformOrigin: '0 50%', transform: `scale(${choc(t, X.envoi + 0.3)})`, boxShadow: '0 20px 50px rgba(0,0,0,.45)', whiteSpace: 'nowrap' }}><span style={{ background: NOIR, color: '#fff', padding: '25px 34px 0 32px', ...TXT(80, 850, 80) }}>Et ça coûte combien</span><span style={{ background: JAUNE, color: NOIR, width: 150, paddingTop: 8, textAlign: 'center', ...TXT(130, 900, 84) }}><i style={{ display: 'inline-block', fontStyle: 'normal', transform: `rotate(${13 * Math.sin(t * 17)}deg) scale(${1 + 0.1 * Math.sin(t * 23)})` }}>?</i></span></div>}
  {t > X.mots[0] && <div style={{ position: 'absolute', left: 60, top: 1016, transformOrigin: '0 100%', transform: `rotate(-3deg) scale(${choc(t, X.mots[0])})` }}><span style={{ background: '#fff', color: NOIR, padding: '8px 28px 16px', ...TXT(76, 850, 84), whiteSpace: 'nowrap', display: 'inline-block' }}>Ton métier aussi :</span></div>}
  {t > X.mots[0] - 0.12 && <div style={{ position: 'absolute', left: 64, top: 1436, ...TXT(46, 700, 90), color: '#fff', background: 'rgba(12,12,14,.82)', padding: '6px 18px 11px', borderRadius: 12 }}>sites de démonstration</div>}</>;

const Offre: React.FC<{ t: number }> = ({ t }) => {
  const e = lerp(t, X.prix - 0.1, X.prix + 0.06, 1, 0, out), f = lerp(t, X.fin - 0.27, X.fin - 0.035, 0, 1, (u) => u * u), m = lerp(t, X.ecris - 0.16, X.ecris + 0.1, 0, 1, inOut), n = Math.max(0, Math.min(4, Math.floor((t - X.site) / 0.07) + 1)), env = X.site + 0.36, o = t < env + 0.6 ? lerp(t, env, env + 0.45) : lerp(t, env + 0.75, env + 1.2), bat = coup(t, X.prix, 14);
  if (t < X.prix - 0.12) return null;
  return <AbsoluteFill style={{ background: JAUNE, overflow: 'hidden', transform: `translateY(${e * 1920 - f * 2000}px) scale(${1 + 0.035 * lerp(t, X.ecris, X.fin)})`, transformOrigin: '30% 48%', color: NOIR }}>
    <div style={{ position: 'absolute', left: 60, top: 186, ...TXT(108, 900, 96), whiteSpace: 'nowrap' }}>ARZA Studio<div style={{ ...TXT(56, 750, 88), letterSpacing: '-.02em', marginTop: 8 }}>pour les artisans et commerçants</div></div>
    <div style={{ position: 'absolute', left: 60, top: 392, transform: `translate(${bat}px, ${bat * 0.4}px) scale(${1 - 0.57 * m})`, transformOrigin: '0 0', whiteSpace: 'nowrap' }}>
      <div style={{ ...TXT(120, 850, 84), marginBottom: 8 }}>Ton site :</div><div style={{ ...TXT(326, 900, 76), transform: `scale(${choc(t, X.prix)})` }}>1 000 €</div>
      <div style={{ marginTop: 22, transformOrigin: '0 50%', transform: `scale(${choc(t, X.compris)}) rotate(-2deg)` }}><span style={{ display: 'inline-block', background: NOIR, color: '#fff', padding: '10px 44px 26px', ...TXT(146, 900, 80) }}>tout compris</span></div></div>
    <div style={{ position: 'absolute', left: 60 - 1100 * m, top: 1052, ...TXT(98, 800, 82), lineHeight: 1.08, whiteSpace: 'nowrap' }}>{['5 pages, les images,', '10 fiches produits,', '1 an d’hébergement.'].map((x, i) => <div key={x} style={{ opacity: lerp(t, X.prix + 0.08 + i * 0.05, X.prix + 0.12 + i * 0.05), transform: `translateX(${lerp(t, X.prix + 0.08 + i * 0.05, X.prix + 0.28 + i * 0.05, 120, 0, out)}px)` }}>{x}</div>)}</div>
    <div style={{ position: 'absolute', left: 60, top: 706, transformOrigin: '0 60%', transform: `scale(${choc(t, X.ecris)})`, ...TXT(200, 900, 80), whiteSpace: 'nowrap' }}>Écris-moi<div style={{ ...TXT(104, 850, 84), marginTop: 6 }}>en message :</div></div>
    <div style={{ position: 'absolute', left: 60, width: 846, top: 1034 + (1 - m) * 1100, height: 210, borderRadius: 105, background: '#fff', boxShadow: '0 26px 60px rgba(120,80,0,.35)', display: 'flex', alignItems: 'center', padding: '0 22px 0 66px', boxSizing: 'border-box', transform: `scale(${1 + 0.03 * coup(t, env, 1)})` }}><span style={{ flex: 1, ...TXT(150, 900, 92), letterSpacing: '.01em' }}>{'SITE'.slice(0, n)}<i style={{ display: 'inline-block', width: 9, height: 128, marginLeft: 10, verticalAlign: '-16px', background: '#1f7aed', opacity: t % 0.7 < 0.4 || n < 4 ? 1 : 0 }} /></span>
      <div style={{ position: 'relative', width: 166, height: 166, borderRadius: 90, background: n ? '#1f7aed' : '#c9ced8', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${t > env ? 0.84 + 0.16 * choc(t, env + 0.04) : 1})` }}>{o > 0 && o < 1 && <i style={{ position: 'absolute', inset: -10, borderRadius: '50%', border: `${14 * (1 - o)}px solid #1f7aed`, transform: `scale(${1 + 1.1 * o})`, opacity: 1 - o }} />}<svg width={88} height={88} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.9} strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg></div></div>
    {t > X.avant && <div style={{ position: 'absolute', left: 60, top: 1292, transformOrigin: '0 50%', transform: `rotate(-2deg) scale(${0.7 + 0.3 * choc(t, X.avant)})` }}><span style={{ display: 'inline-block', background: NOIR, color: '#fff', padding: '14px 32px 26px', ...TXT(77, 850, 80), whiteSpace: 'nowrap' }}>avant la <span style={{ color: JAUNE }}>prochaine</span> cliente.</span></div>}
    <div style={{ position: 'absolute', left: 0, top: 1410, display: 'flex', gap: 20, transform: `translate(${lerp(t, X.prix, X.fin, 60, -900)}px, ${m * 620}px)` }}>{[...VIG, ...VIG].map((s, i) => <Img key={i} src={staticFile(`v/${s}.jpg`)} style={{ width: 250, height: 358, objectFit: 'cover', borderRadius: 30 }} />)}</div>
  </AbsoluteFill>;
};

export const Suivant: React.FC = () => {
  const fr = useCurrentFrame(), { fps } = useVideoConfig(), t = fr / fps, boucle = t > X.fin - 0.3, u = boucle ? 0 : t;
  const pg = lerp(u, X.tap + 0.1, X.tap + 0.66, 0, 1, inOut), zoom0 = 1.2 + 0.13 * lerp(u, V.c2.a - 0.02, V.c2.a + 0.12, 0, 1, out) * (1 - lerp(u, X.part, X.part + 0.3, 0, 1, inOut)) + 0.02 * lerp(u, 0, X.part) + 0.05 * lerp(u, X.rembob, X.tap) + 0.06 * lerp(u, X.choc1, X.rembob) * (u < X.rembob ? 1 : 0), zoom = zoom0 * (1 - pg) + (1080 / L) * pg;
  const cy = 1180 * (1 - pg) + 1150 * pg, sec = coup(u, X.part + 0.12, 7) + coup(u, X.choc1, 12) + coup(u, X.choc2, 16) + coup(u, V.c2.a, 7), tr = `translate(${sec}px,${sec * 0.6 - pg * 190}px) rotate(${(0.25 * Math.sin(u * 1.7) + sec * 0.03) * (1 - pg)}deg) scale(${zoom})`;
  const g = lerp(u, X.part, X.part + 0.34, 0, 1, (x) => x * x), pos = lerp(u, X.sw1 + 0.1, X.sw1 + 0.78, 0, 300, inOut) + lerp(u, X.sw2 + 0.03, X.sw2 + 0.6, 0, 365, out), plein = pg > 0.995;
  const lf = TOIT.reduce((v, [a, b, c, d]) => (u - X.tap >= a ? lerp(u - X.tap, a, b, c, d) : v), 0), gl = lerp(u, X.tap + 0.08, X.tap + 0.34, 0, 1, out), im = `${SEQ}mains/${String(pose(u)).padStart(4, '0')}.webp`, noir = 1;
  const env = lerp(u, X.envoi, X.envoi + 0.22, 0, 1, out);
  return <AbsoluteFill style={{ background: '#0d0f14', overflow: 'hidden' }}>
    {(u < X.mots[0] + 0.06 || boucle) && <>
      {!plein && <Img src={staticFile('fond.jpg')} style={{ position: 'absolute', width: 1080, height: 1920, transform: `scale(${1.12 + 0.3 * pg})`, filter: `brightness(${noir})` }} />}
      <AbsoluteFill style={{ transform: tr, transformOrigin: `540px ${cy}px` }}>
        <div style={{ position: 'absolute', left: X0 - 1, top: Y0 - 1, width: L + 2, height: H + 2, borderRadius: 10.2 * 10.3 * (1 - pg), overflow: 'hidden', background: '#0d0f14' }}>
          <div style={{ position: 'absolute', inset: 0, filter: `brightness(${noir})` }}><Resultats t={u} /></div>
          {g < 1 && <div style={{ position: 'absolute', inset: 0, borderRadius: 100 * Math.min(1, g * 5), overflow: 'hidden', transform: `translateY(${-g * 1500}px) rotate(${-g * 9}deg) scale(${1 - 0.3 * Math.min(1, g * 2)})`, boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}><VieuxSite t={7.17 + u} defile={pos} titre="Notre site 2014 !!!" /></div>}
          {gl > 0 && <div style={{ position: 'absolute', inset: 0, background: '#1b2833', transform: `translateX(${(1 - gl) * L}px)` }}><div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300, background: '#f4f8fb' }} /><Barre c="#1b2833" /><div style={{ position: 'absolute', left: 0, top: 0, width: L, height: ((H - (L * 16) / 9) / 2 + 67) * pg, overflow: 'hidden' }}><Img src={seq('lormeau', lf, 230)} style={{ width: L, height: (L * 16) / 9, transformOrigin: '0 0', transform: 'scaleY(160)' }} /></div><Img src={seq('lormeau', lf, 230)} style={{ position: 'absolute', left: 0, top: ((H - (L * 16) / 9) / 2 + 66) * pg + 84 * (1 - pg), width: L, height: (L * 16) / 9 }} /></div>}
        </div>
        {!plein && pg > 0 && <><Img src={`${SEQ}cadre.webp`} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920 }} /><Img src={`${SEQ}mains-seules-a.webp`} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, transform: `translateY(${pg ** 1.4 * 1500}px) scale(${1 + 0.2 * pg})`, transformOrigin: '540px 1500px' }} /></>}
        {pg === 0 && <Img src={im} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, filter: `brightness(${noir})` }} />}
      </AbsoluteFill>
      <Bandeau t={u} />
      <Bulle t={u} a={0.12} b={V.c2.a - 0.1} y={1190} s={96}>C’est quoi, ce site ?</Bulle>
      {u > V.c2.a + 0.06 && u < X.part + 0.05 && <svg style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - lerp(u, X.part - 0.05, X.part + 0.05) }} width={1080} height={1920}><path transform="translate(545 752) scale(1.24 .92) translate(-565 -812)" d="M250 800C330 716 860 700 902 796 936 880 640 902 420 892 230 882 150 830 262 768 330 732 470 722 600 722" fill="none" stroke={ROUGE} strokeWidth={15} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - lerp(u, V.c2.a + 0.08, V.c2.a + 0.42, 0, 1, inOut)} /></svg>}
      <Bulle t={u} a={V.c2.a} b={V.c3.a - 0.1} y={1000} s={196} r={3} fond={JAUNE}>2014 ?!</Bulle>
      <Bulle t={u} a={V.c3.a} b={X.part + 0.3} y={1000} s={108}>Non. Suivant !</Bulle>
      {u > X.choc2 && u < X.choc2 + 0.5 && <AbsoluteFill style={{ background: ROUGE, opacity: 0.55 * (1 - lerp(u, X.choc2, X.choc2 + 0.45)) }} />}
      <Choc t={u} a={X.choc1} b={X.rembob} y={520} s={152} fond={NOIR} c="#fff" r={-2}>3 secondes.</Choc>
      <Choc t={u} a={X.choc2} b={X.rembob} y={698} s={122} fond={ROUGE} c="#fff" r={2}>Cliente perdue.</Choc>
      <Choc t={u} a={X.rembob} b={X.tap + 0.1} y={520} s={128} fond={NOIR} c="#fff" r={-2}>Même cliente.</Choc>
      <Choc t={u} a={X.neuf} b={X.tap + 0.1} y={680} s={128} fond={JAUNE} c={NOIR} r={2}>Nouveau site.</Choc>
      <Choc t={u} a={X.envoi - 0.2} b={X.mots[0] + 0.1} y={650} s={150} fond="#12b04a" c="#fff" r={-2}>Elle t’écrit.</Choc>
      {u > X.tap + 0.75 && u < X.mots[0] - 0.12 && !boucle && <div style={{ position: 'absolute', left: 64, top: u > V.c5.a - 0.05 ? 1436 : 1310, ...TXT(44, 700, 90), color: '#fff', background: 'rgba(12,12,14,.82)', padding: '6px 18px 11px', borderRadius: 12 }}>site de démonstration</div>}
      <Bulle t={u} a={V.c4.a} b={V.c5.a - 0.15} y={690} s={86} r={-3}>Ah ouais, c’est propre !</Bulle>
      {u > V.c5.a - 0.05 && !boucle && <div style={{ position: 'absolute', left: 130, right: 150, top: 900, transform: `scale(${choc(u, V.c5.a - 0.05)})`, transformOrigin: '100% 100%' }}><div style={{ marginLeft: 'auto', width: 'fit-content', background: '#1f7aed', color: '#fff', font: '600 72px/1.2 Inter, sans-serif', letterSpacing: '-.02em', padding: '40px 56px 46px', borderRadius: 72, borderBottomRightRadius: 18, boxShadow: '0 30px 70px rgba(0,0,0,.45)' }}>Bonjour, ça goutte<br />chez moi. Vous<br />pouvez passer ?</div><div style={{ textAlign: 'right', marginTop: 20, opacity: env }}><span style={{ display: 'inline-block', background: NOIR, color: JAUNE, padding: '8px 30px 16px', ...TXT(66, 850, 90), transform: `scale(${choc(u, X.envoi)})` }}>Envoyé à toi ✓</span></div></div>}
    </>}
    {t > X.envoi && t < X.prix + 0.08 && <Metiers t={t} />}
    <Offre t={t} />
    {process.env.SON !== '0' && <Audio src={staticFile('son-suivant.wav')} />}
  </AbsoluteFill>;
};
