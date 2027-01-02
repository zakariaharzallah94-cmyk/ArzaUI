import React from 'react';
import { Img, staticFile } from 'remotion';
import F from './film.json';

export const P = F.ppm, L = F.ecran[0] * P, H = F.ecran[1] * P; // écran du téléphone en px
export const T = F.T;
export const lerp = (t: number, a: number, b: number, x = 0, y = 1, e = (u: number) => u) => x + (y - x) * e(Math.min(1, Math.max(0, (t - a) / (b - a))));
export const out = (u: number) => 1 - (1 - u) ** 4, dedans = (u: number) => u ** 3, inOut = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
const UI = 'Inter, sans-serif', px = (x: number) => (F.ecran[0] / 2 + x) * P, py = (y: number) => (F.ecran[1] / 2 - y) * P;
const RANGS = ['azertyuiop', 'qsdfghjklm', "wxcvbn'"], YR = [-29.6, -40.2, -50.8, -61.2];
const base = (c: string) => ({ à: 'a', ç: 'c', é: 'e', ê: 'e' })[c] ?? c.toLowerCase();

export const Toit: React.FC<{ c?: string; s: number }> = ({ c = '#fff', s }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M3 12 12 4.5 21 12M6 10v9h12v-9M15.5 7.4V4.6h2.4v4.8" /></svg>;
const Coche = () => <svg width={30} height={20} viewBox="0 0 30 20" fill="none" stroke="#7fd4ff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="m2 11 5 6L18 4M13 16l1 1L26 4" /></svg>;

/** Clavier : la touche enfoncée blanchit, sa lettre sort au-dessus du doigt. */
const Clavier: React.FC<{ t: number }> = ({ t }) => {
  const k = [...F.frappe1, ...F.frappe2].find(([a]) => t > (a as number) - 0.03 && t < (a as number) + 0.085)?.[1] as string | undefined, app = k ? base(k) : '';
  const eff = t > T.eff && t < T.vide, W = (F.ecran[0] - 2) / 10, h = 86, gap = 8;
  const touche = (x: number, y: number, w: number, c: React.ReactNode, sombre = false, on = false, id = '') => <div key={id || String(c)} style={{ position: 'absolute', left: px(x) - w / 2, top: py(y) - h / 2, width: w, height: h, borderRadius: 12, background: on ? '#8b90a0' : sombre ? '#2c2f3a' : '#474b59', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: `400 40px ${UI}`, boxShadow: '0 2px 0 rgba(0,0,0,.45)' }}>{c}</div>;
  return <div style={{ position: 'absolute', left: 0, right: 0, top: py(-23.2), bottom: 0, background: '#191b22' }}><div style={{ position: 'absolute', left: 0, top: -py(-23.2), width: L, height: H }}>
    {RANGS.flatMap((r, j) => [...r].map((c, i) => touche(-F.ecran[0] / 2 + 1 + (i + 0.5) * W + (j === 2 ? W * 1.5 : 0), YR[j], W * P - gap, c, false, app === c)))}
    {touche(-F.ecran[0] / 2 + 1 + W * 0.7, YR[2], W * 1.35 * P - gap, <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinejoin="round"><path d="M12 4 4 12h4.4v7h7.2v-7H20z" /></svg>, true, false, 'maj')}
    {touche(F.ecran[0] / 2 - 1 - W * 0.7, YR[2], W * 1.35 * P - gap, <svg width={42} height={42} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M8 5h12v14H8l-5.5-7zM11.5 9.5l5 5m0-5-5 5" /></svg>, true, eff, 'eff')}
    {touche(-F.ecran[0] / 2 + 1 + W, YR[3], W * 2 * P - gap, <span style={{ fontSize: 28 }}>123</span>, true, false, 'chi')}{touche(0.6, YR[3], W * 5 * P - gap, <span style={{ fontSize: 28 }}>espace</span>, false, app === ' ', 'esp')}{touche(W * 3.15, YR[3], W * 1.1 * P - gap, '.', false, app === '.', 'pt')}{touche(F.ecran[0] / 2 - 1 - W * 0.65, YR[3], W * 1.3 * P - gap, <span style={{ fontSize: 30 }}>↵</span>, true, false, 'ret')}
    {app && app !== ' ' && app !== '.' && RANGS.flatMap((r, j) => [...r].map((c, i) => c === app && <div key={c} style={{ position: 'absolute', left: px(-F.ecran[0] / 2 + 1 + (i + 0.5) * W + (j === 2 ? W * 1.5 : 0)) - 54, top: py(YR[j]) - 178, width: 108, height: 128, borderRadius: 22, background: '#6b7080', color: '#fff', font: `400 70px/124px ${UI}`, textAlign: 'center', boxShadow: '0 8px 20px rgba(0,0,0,.4)' }}>{k}</div>))}
  </div></div>;
};

export const Barre: React.FC<{ c?: string }> = ({ c = '#fff' }) => <div style={{ position: 'absolute', left: 54, right: 50, top: 28, height: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: c, font: `600 31px ${UI}` }}><span>21:14</span><svg width={104} height={28} viewBox="0 0 104 28" fill={c}><rect x="0" y="16" width="6" height="10" rx="2" /><rect x="9" y="11" width="6" height="15" rx="2" /><rect x="18" y="6" width="6" height="20" rx="2" /><rect x="27" y="1" width="6" height="25" rx="2" opacity=".35" /><rect x="50" y="3" width="44" height="22" rx="7" fill="none" stroke={c} strokeWidth="2.4" opacity=".6" /><rect x="54" y="7" width="25" height="14" rx="4" /><rect x="97" y="10" width="3.6" height="8" rx="1.6" opacity=".6" /></svg></div>;

/** Le texte dans le champ, à l'instant t : tapé, effacé d'un appui long, retapé tout seul, envoyé. */
const PLEIN = F.avant + F.frappe1.map((k) => k[1]).join('');
export const champ = (t: number) => {
  if (t >= T.fin) return F.frappe2.filter(([a]) => t >= (a as number)).map((k) => k[1]).join('');
  if (t >= T.envoi + 0.04) return '';
  if (t >= T.rembob) return PLEIN.slice(0, Math.round(PLEIN.length * lerp(t, T.rembob + 0.25, T.rembob + 1.15, 0, 1, inOut)));
  if (t >= T.eff) { const u = lerp(t, T.eff + 0.12, T.vide); return PLEIN.slice(0, Math.round(PLEIN.length * (1 - u ** 1.7))); }
  return F.avant + F.frappe1.filter(([a]) => t >= (a as number)).map((k) => k[1]).join('');
};
const VIG = ['altana', 'restaurant', 'lagrive', 'cape', 'piscine', 'horloger', 'vauquelot', 'chocolatier', 'lunettes', 'lormeau'];
const Fl = () => <svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>;
const Rond: React.FC<{ arza?: boolean; s: number }> = ({ arza, s }) => <div style={{ width: s, height: s, borderRadius: s, background: arza ? '#ffd61f' : 'linear-gradient(160deg,#7f8ba3,#55607a)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#101010', font: `800 ${s * 0.56}px Archivo`, letterSpacing: '-.04em' }}>{arza ? 'A' : <Toit s={s * 0.6} />}</div>;

export const Bulle: React.FC<{ children: React.ReactNode; moi?: boolean; style?: React.CSSProperties }> = ({ children, moi = true, style }) => <div style={{ width: 'fit-content', maxWidth: 540, padding: '20px 30px 22px', borderRadius: 40, [moi ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 12, background: moi ? '#1f7aed' : '#2f323e', color: '#fff', font: `500 38px/1.27 ${UI}`, letterSpacing: '-.01em', textWrap: 'pretty', ...style } as React.CSSProperties}>{children}</div>;

export const Conversation: React.FC<{ t: number }> = ({ t }) => {
  const fin = t >= T.fin, s = champ(t), curseur = s !== champ(t - 0.25) || t % 1.06 < 0.55, app = (a: number) => t > a - 0.02 && t < a + 0.16, env = lerp(t, T.envoi, T.envoi + 0.42, 0, 1, out), envoye = t >= T.envoi && !fin, bio = lerp(t, F.bio, F.bio + 0.35, 0, 1, out), rep = lerp(t, T.envoi + 1.5, T.envoi + 1.85, 0, 1, out), pts = t > T.envoi + 0.85 && t < T.envoi + 1.55;
  return <div style={{ position: 'absolute', inset: 0, background: '#0d0f14', color: '#fff', fontFamily: UI }}>
    <Barre />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 84, height: 122, borderBottom: '2px solid #21242e', display: 'flex', alignItems: 'center', gap: 22, paddingLeft: 26 }}><svg width={26} height={44} viewBox="0 0 13 22" fill="none" stroke="#5aa2ff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="M11 2 2 11l9 9" /></svg><Rond s={78} arza={fin} /><div><div style={{ font: `650 36px/1.15 ${fin ? 'Archivo' : UI}`, letterSpacing: '-.015em' }}>{fin ? 'ARZA Studio' : 'Couvreur'}</div><div style={{ font: `400 26px/1.3 ${UI}`, color: '#9298a8' }}>{fin ? 'crée ton site' : envoye ? 'en ligne' : 'nouveau message'}</div></div></div>
    {!fin && !envoye && <div style={{ position: 'absolute', left: 28, right: 28, top: py(7.5) - 56, height: 112, borderRadius: 30, background: app(T.lien1) || app(T.lien2) ? '#343948' : '#1c1f28', display: 'flex', alignItems: 'center', gap: 22, padding: '0 28px', transform: `scale(${app(T.lien1) || app(T.lien2) ? 0.97 : 1})` }}><Toit s={48} c="#9ec4ff" /><span style={{ font: `550 34px ${UI}`, flex: 1 }}>Voir son site</span><svg width={20} height={34} viewBox="0 0 10 17" fill="none" stroke="#8d93a5" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="m1.5 1.5 7 7-7 7" /></svg></div>}
    {envoye && <>
      <div style={{ position: 'absolute', right: 26, top: 400, transform: `translateY(${(1 - env) * 440}px) scale(${0.96 + 0.04 * env})`, transformOrigin: '100% 100%' }}><Bulle>{PLEIN}</Bulle><div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, alignItems: 'center', font: `450 25px ${UI}`, color: '#9298a8', marginTop: 10, opacity: lerp(t, T.envoi + 0.4, T.envoi + 0.6) }}>envoyé <Coche /></div></div>
      {pts && <div style={{ position: 'absolute', left: 26, top: 655 }}><Bulle moi={false} style={{ display: 'flex', gap: 12, padding: '30px 34px' }}>{[0, 1, 2].map((i) => <i key={i} style={{ width: 16, height: 16, borderRadius: 9, background: '#a3a8b8', opacity: 0.35 + 0.65 * Math.max(0, Math.sin(t * 9 - i * 0.9)) }} />)}</Bulle></div>}
      {rep > 0 && <div style={{ position: 'absolute', left: 26, top: 655, transform: `translateY(${(1 - rep) * 30}px)`, opacity: rep }}><Bulle moi={false}>Bonjour ! Demain 9 h, ça vous va ?</Bulle></div>}
    </>}
    {fin && <div style={{ position: 'absolute', left: 0, right: 0, top: 230, height: 232, overflow: 'hidden', opacity: lerp(t, T.fin + 0.75, T.fin + 1.0) }}><div style={{ position: 'absolute', display: 'flex', gap: 14, left: 26, transform: `translateX(${lerp(t, T.fin + 0.75, F.duree / 60 - 1.0, 420, -1080, (u) => (1 - (1 - u) ** 2.2))}px)` }}>{VIG.map((s) => <Img key={s} src={staticFile(`v/${s}.jpg`)} style={{ width: 162, height: 232, objectFit: 'cover', borderRadius: 22 }} />)}</div><div style={{ position: 'absolute', left: 26, bottom: 12, padding: '5px 16px 7px', borderRadius: 12, background: 'rgba(13,15,20,.92)', font: `600 29px ${UI}` }}>exemples de sites</div></div>}
    {fin && <div style={{ position: 'absolute', left: 26, top: 804, transform: `translateY(${(1 - bio) * 30}px)`, opacity: bio }}><Bulle moi={false} style={{ font: '700 42px/1.2 Archivo', letterSpacing: '-.02em', padding: '20px 30px 23px' }}>Le lien est dans la bio.</Bulle></div>}
    {fin && <div style={{ position: 'absolute', left: 26, top: 482, transform: `translateY(${lerp(t, T.fin + 0.15, T.fin + 0.6, 40, 0, out)}px)`, opacity: lerp(t, T.fin + 0.15, T.fin + 0.35) }}><Bulle moi={false} style={{ maxWidth: 660, width: 610, background: '#ffd61f', color: '#101010', font: '800 100px/.92 Archivo', letterSpacing: '-.05em', padding: '28px 34px 28px' }}>1 000 €<div style={{ font: '700 41px/1.12 Archivo', letterSpacing: '-.025em', marginTop: 12 }}>tout compris : site, images, nom de domaine et hébergement la 1<sup style={{ fontSize: '.62em', lineHeight: 0 }}>re</sup> année.</div></Bulle></div>}
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: H - py(-23.2), padding: '16px 24px 18px 24px', display: 'flex', alignItems: 'flex-end', gap: 16, borderTop: '2px solid #21242e', background: '#0d0f14' }}>
      <div style={{ flex: 1, minHeight: 72, boxSizing: 'border-box', borderRadius: 36, border: '2.5px solid #363a48', padding: '10px 26px 12px 28px', font: `450 40px/1.24 ${UI}`, letterSpacing: '-.012em', whiteSpace: 'pre-wrap' }}>{s}<span style={{ display: 'inline-block', width: 4, height: 44, margin: '0 -4px -9px 2px', borderRadius: 2, background: '#5aa2ff', opacity: curseur && !envoye ? 1 : 0 }} />{!s && <span style={{ color: '#6d7282' }}> Message</span>}</div>
      <div style={{ width: 72, height: 72, borderRadius: 40, background: s ? '#1f7aed' : '#2a2d38', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${app(T.envoi) ? 0.88 : 1})` }}><Fl /></div>
    </div>
    <Clavier t={t} />
  </div>;
};

/** Le vieux site : page d'ordinateur réduite, qui charge mal et n'est pas à jour. Entreprise inventée, aucun nom. */
export const VieuxSite: React.FC<{ t: number; defile?: number; titre?: string }> = ({ t, defile, titre = 'Bienvenue sur notre site !!!' }) => {
  const u = t - T.site1, y = defile ?? F.glisses.slice(0, 2).reduce((s, g) => s + lerp(t, g[0], g[0] + 1.0, 0, 390, out), 0), charge = lerp(u, 0.35, 1.5), W = 760, k = L / W, sf = 'Verdana, "DejaVu Sans", sans-serif';
  const vide = (w: number, h: number) => <div style={{ width: w, height: h, border: '2px solid #aaa', background: '#fff', font: `17px ${sf}`, color: '#333', padding: 8, boxSizing: 'border-box' }}><span style={{ display: 'inline-block', width: 26, height: 26, border: '2px solid #888', color: '#c00', font: `700 19px/24px ${sf}`, textAlign: 'center', marginRight: 8 }}>×</span>photo_chantier_0{w % 7}.jpg</div>;
  return <div style={{ position: 'absolute', inset: 0, background: '#e9e6d8', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 0, top: 176, width: W, transformOrigin: '0 0', transform: `scale(${k}) translateY(${-y}px)`, fontFamily: sf, color: '#222' }}>
      <div style={{ height: 170, background: 'linear-gradient(#5d8fd6,#123b82 48%,#0a2a63 52%,#2f66b8)', borderBottom: '8px ridge #d7b93a', textAlign: 'center', paddingTop: 30, boxSizing: 'border-box' }}><div style={{ font: 'italic 700 58px "Times New Roman", Tinos, "Liberation Serif", serif', color: '#ffe94a', textShadow: '4px 4px 0 #7a1010' }}>{titre}</div></div>
      <div style={{ display: 'flex', background: '#c9c4ad', borderBottom: '2px solid #8d8870', font: `700 21px ${sf}` }}>{['Accueil', 'Photos', 'Tarifs 2014', 'Livre d’or', 'Liens'].map((m) => <span key={m} style={{ flex: 1, padding: '14px 0', textAlign: 'center', color: '#0000cc', textDecoration: 'underline', borderRight: '2px solid #8d8870' }}>{m}</span>)}</div>
      <div style={{ display: 'flex', gap: 22, padding: 24 }}>
        <div style={{ width: 440 }}><div style={{ width: 440, height: 330, background: '#d0ccbb', border: '3px outset #ddd', overflow: 'hidden', position: 'relative' }}><Img src={staticFile('vieux-toit.jpg')} style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 330, objectFit: 'cover', imageRendering: 'pixelated', clipPath: `inset(0 0 ${100 - Math.floor(charge * 11) / 16 * 100}% 0)` }} /></div>
          <p style={{ font: `20px/1.5 ${sf}`, marginTop: 22 }}>Notre entreprise vous propose ses services de couverture, zinguerie, démoussage, etc. N’hésitez pas à nous contacter pour plus de renseignements.</p></div>
        <div style={{ flex: 1 }}><div style={{ background: 'repeating-linear-gradient(-45deg,#ffd000 0 26px,#111 26px 52px)', padding: 13, marginBottom: 24 }}><div style={{ background: '#fff', textAlign: 'center', font: `700 25px/1.25 ${sf}`, padding: '14px 4px', color: '#c00', opacity: u % 0.9 < 0.5 ? 1 : 0.15 }}>SITE EN<br />CONSTRUCTION</div></div>{vide(242, 186)}</div>
      </div>
      <div style={{ display: 'flex', gap: 20, padding: '0 24px' }}>{vide(222, 170)}{vide(223, 170)}{vide(224, 170)}</div>
      <div style={{ textAlign: 'center', padding: '40px 0', font: `20px/1.9 ${sf}` }}><b style={{ background: '#fff59a', fontSize: 33, padding: '8px 16px' }}>Dernière mise à jour : 14/03/2014</b><br />Vous êtes le visiteur n° <span style={{ background: '#111', color: '#3cff4e', font: '700 26px monospace', padding: '2px 8px', letterSpacing: 4 }}>000412</span></div>
      <div style={{ display: 'flex', gap: 20, padding: '10px 24px 40px' }}>{vide(342, 230)}{vide(343, 230)}</div><div style={{ textAlign: 'center', font: `19px/1.8 ${sf}`, color: '#555' }}>Site optimisé pour Internet Explorer 8, écran 1024 × 768<br />© 2014, tous droits réservés</div><div style={{ height: 900 }} />
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 176, background: '#f3f3f5', borderBottom: '2px solid #d3d3d8' }}><Barre c="#111" /><div style={{ position: 'absolute', left: 26, right: 26, top: 90, height: 64, borderRadius: 18, background: '#e2e3e8', font: `450 29px/64px ${UI}`, color: '#555', textAlign: 'center' }}>non sécurisé</div><div style={{ position: 'absolute', left: 0, bottom: -3, height: 5, width: `${lerp(u, 0, 2.6, 8, 78, out)}%`, background: '#1f7aed' }} /></div>
  </div>;
};
