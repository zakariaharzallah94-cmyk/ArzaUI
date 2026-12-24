import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Html5Audio as Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { E, lerp, spr } from './lib';
import { Reveal } from './ui';
import { Grain, K as K0, POLICES, euros, ombre } from './Pub';

// Couleurs du site depuis le 22/12 : vert sapin et jaune chantier.
const K = { ...K0, encre: '#12211c', bleu: '#0f4c3a', nuit: '#0a3226', jaune: '#ffc53d' };


// Modèle « deux artisans au téléphone » : plans 3D réalistes, puis téléphone 3D avec les vrais écrans, puis carton. Une histoire = un jeu de réglages.

export type Perso = { nom: string; init: string; fond: string; txt: string; av: string; ini: string };
type Ligne = { qui: string; texte: string; a: number; b: number };
export type Reglages = {
  D: { duree: number; lignes: Ligne[] };
  P: { tel: number; fin3d: number; carton: number; allume?: number; plans: { nom: string; a: number; b: number }[] };
  perso: Record<'A' | 'B', Perso>;
  ecrans: string; // captures de l'app (capture-plombier.cjs)
  plans: string; // vidéos 3D + fond.jpg
  son: string;
  fondLum?: number; // luminosité du décor flou derrière le téléphone
  total: number;
  rangs: number[][]; // lignes du tableau dans document.png (px)
  haut: number; // hauteur de document.png (px)
  signature: number; // haut de la zone signée dans document.png (px)
  dySigne?: number; // décalage de l'écran de signature par rapport à la pub du 21/12 (px de l'app)
  cadrage?: 'bas'; // téléphone filmé autrement : il entre par la gauche et se voit d'en bas
  coupeCarton?: boolean; // le carton vert arrive en coupe franche, sans passer par le noir
  envoi?: [string, string]; // nom du devis et heure dans le message envoyé (cadrage « bas »)
  vedette?: number; // ligne du devis entourée pendant la réplique 7
};

export const Logo: React.FC<{ t: number; inv?: boolean }> = ({ t, inv }) => (
  <svg width={t} height={t} viewBox="0 0 28 28">
    <rect x="1" y="1" width="26" height="26" rx="7.5" fill={inv ? K.jaune : K.bleu} />
    <path d="M14 1v9" stroke={inv ? K.nuit : '#fff'} strokeWidth="1.8" />
    <path d="M10.6 9.4h6.8l1.8 4.2L14 23.4l-5.2-9.8z" fill={inv ? K.bleu : K.jaune} />
    <path d="M14 9.4h3.4l1.8 4.2L14 23.4z" fill={inv ? K.nuit : '#e09f12'} />
  </svg>
);


export const creerPub = (c: Reglages): React.FC => {
const { D, P } = c, DS = c.dySigne ?? 0;
const L = D.lignes;
const quand = (i: number, mot: string) => L[i].a + (L[i].b - L[i].a) * (L[i].texte.indexOf(mot) / L[i].texte.length);
const T0 = P.tel, T1 = P.fin3d, FIN = P.carton;
const img = (n: string) => staticFile(`${c.ecrans}/${n}.png`);


const Bulle: React.FC<{ f: number; i: number }> = ({ f, i }) => {
  const l = L[i], p = c.perso[l.qui as 'A' | 'B'], gauche = l.qui === 'A';
  const debut = l.a - 6, fin = Math.min(l.b + 34, L[i + 1].a - 8);
  if (f < debut || f > fin + 8) return null;
  const s = spr(f, debut, { damping: 14 }), q = lerp(f, fin, fin + 7, 0, 1, E.in);
  let pos = 0;
  return (
    <div style={{ position: 'absolute', top: 250, left: 56, right: 56, display: 'flex', flexDirection: gauche ? 'row' : 'row-reverse', alignItems: 'flex-end', gap: 20, opacity: Math.min(1, s) * (1 - q), transform: `translateY(${(1 - s) * 50 - q * 40}px) scale(${0.9 + 0.1 * s})`, transformOrigin: gauche ? 'left bottom' : 'right bottom' }}>
      <div style={{ flex: 'none', width: 92, height: 92, borderRadius: '50%', background: p.av, color: p.ini, fontFamily: 'Outfit', fontWeight: 900, fontSize: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: ombre }}>{p.init}</div>
      <div style={{ maxWidth: 820, background: p.fond, color: p.txt, borderRadius: gauche ? '44px 44px 44px 10px' : '44px 44px 10px 44px', padding: '22px 36px 28px', fontFamily: 'Outfit', boxShadow: `0 30px 80px rgba(0,0,0,0.45)${gauche ? '' : ', 0 0 0 4px rgba(255,255,255,0.85)'}` }}>
        <div style={{ fontSize: 28, fontWeight: 700, opacity: 0.62 }}>{p.nom}</div>
        <div style={{ fontSize: 57, fontWeight: 800, lineHeight: 1.12, letterSpacing: -1 }}>
          {l.texte.replace(/ ([?!])/g, '\u00a0$1').split(' ').map((m, k) => {
            const t = l.a + ((l.b - l.a) * pos) / l.texte.length - 2;
            pos += m.length + 1;
            return <span key={k} style={{ opacity: lerp(f, t, t + 5, 0.28, 1) }}>{m} </span>;
          })}
        </div>
      </div>
    </div>
  );
};

// Clés d'animation : [image, valeurs…], interpolées en douceur.
const cles = (f: number, k: number[][]) => {
  let i = 0;
  while (i < k.length - 2 && f >= k[i + 1][0]) i++;
  const u = lerp(f, k[i][0], k[i + 1][0], 0, 1, E.inOut);
  return k[i].slice(1).map((v, j) => v + (k[i + 1][j + 1] - v) * u);
};

const W = 620, H = Math.round((W * 2532) / 1170), BZ = 17, Q = W / 390; // Q : 1 px de l'app = Q px
// Téléphone en 3D : tranche en métal (couches empilées), écran réel, reflet qui glisse avec l'angle.
const Tel3D: React.FC<{ cam: number[]; ecran: React.ReactNode; dessus?: React.ReactNode }> = ({ cam: [x, y, s, fx, fy, rx, ry, rz], ecran, dessus }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: `translate3d(${x}px, ${y}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale3d(${s}, ${s}, ${s}) translate(${-fx * Q - BZ}px, ${-fy * Q - BZ}px)` }}>
    <div style={{ position: 'absolute', left: 30, top: 60, width: W, height: H, borderRadius: 90, background: 'rgba(0,0,0,0.6)', filter: 'blur(60px)', transform: 'translateZ(-160px)' }} />
    {Array.from({ length: 14 }, (_, i) => (
      <div key={i} style={{ position: 'absolute', width: W + BZ * 2, height: H + BZ * 2, borderRadius: 92, transform: `translateZ(${-34 + i * 2.5}px)`, background: i === 0 || i === 13 ? '#0A0C12' : `linear-gradient(105deg, #C98B52 0%, #5B5F6B 22%, #2B2F3A 55%, #46618F 88%, #7FA2E0 100%)` }} />
    ))}
    <div style={{ position: 'absolute', width: W + BZ * 2, height: H + BZ * 2, borderRadius: 92, background: '#05070B', boxShadow: 'inset 0 0 0 3px rgba(255,255,255,0.10)' }} />
    <div style={{ position: 'absolute', left: BZ, top: BZ, width: W, height: H, borderRadius: 74, overflow: 'hidden', background: '#fff' }}>
      {ecran}
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${112 + ry}deg, rgba(255,255,255,0) ${28 + ry * 1.4}%, rgba(255,255,255,0.13) ${37 + ry * 1.4}%, rgba(255,255,255,0.03) ${47 + ry * 1.4}%, rgba(255,255,255,0) ${49 + ry * 1.4}%)` }} />
    </div>
    <div style={{ position: 'absolute', left: BZ, top: BZ, width: W, height: H, transformStyle: 'preserve-3d' }}>{dessus}</div>
  </div>
);

// Morceau de l'écran réel qui se détache du téléphone.
const Leve: React.FC<{ src: string; x: number; y: number; w: number; h: number; z: number; dy?: number; r?: number }> = ({ src, x, y, w, h, z, dy = 0, r = 26 }) => (
  <div style={{ position: 'absolute', left: x * Q, top: y * Q, width: w * Q, height: h * Q, borderRadius: r, overflow: 'hidden', transform: `translateZ(${z}px)`, boxShadow: `0 ${z * 0.5}px ${z}px rgba(10,50,38,${Math.min(0.35, z / 200)})`, background: '#fff' }}>
    <Img src={img(src)} style={{ position: 'absolute', left: -x * Q, top: -(y + dy) * Q, width: W }} />
  </div>
);

const Doigt: React.FC<{ f: number; at: number; x: number; y: number }> = ({ f, at, x, y }) => {
  const v = lerp(f, at - 18, at - 4, 0, 1) * (1 - lerp(f, at + 14, at + 26, 0, 1)), o = lerp(f, at, at + 30, 0, 1);
  return (
    <>
      <div style={{ position: 'absolute', left: x * Q - 36, top: y * Q - 36 + (1 - v) * 90, width: 72, height: 72, borderRadius: '50%', background: 'rgba(20,27,43,0.32)', border: '4px solid #fff', boxShadow: '0 10px 30px rgba(0,0,0,0.35)', opacity: v, transform: `translateZ(74px) scale(${f >= at && f < at + 8 ? 0.8 : 1})` }} />
      {o > 0 && o < 1 && <div style={{ position: 'absolute', left: x * Q - 110 * o, top: y * Q - 110 * o, width: 220 * o, height: 220 * o, borderRadius: '50%', border: `7px solid ${K.bleu}`, opacity: 1 - o, transform: 'translateZ(70px)' }} />}
    </>
  );
};

// Le devis réel (document.png, 1839 × 3345) : les lignes s'écrivent, puis la signature.
const DW = 900, DQ = DW / 1839, DH = c.haut * DQ;
const Papier: React.FC<{ f: number; lignes: number; total: number; signe: number; tampon: number }> = ({ f, lignes, total, signe, tampon }) => (
  <div style={{ position: 'absolute', width: DW, height: DH, borderRadius: 14, overflow: 'hidden', background: '#fff', boxShadow: '0 60px 120px rgba(0,0,0,0.55), 0 10px 30px rgba(0,0,0,0.35)' }}>
    <Img src={img('document')} style={{ position: 'absolute', width: DW }} />
    {c.rangs.map(([a, b], i) => {
      const at = lignes + i * 9, p = lerp(f, at, at + 12, 0, 1, E.out);
      return (
        <React.Fragment key={i}>
          <div style={{ position: 'absolute', left: 60 + p * (DW - 120), right: 0, top: a * DQ, height: (b - a) * DQ, background: '#fff' }} />
          <div style={{ position: 'absolute', left: 56, width: DW - 112, top: a * DQ, height: (b - a) * DQ, background: K.bleu, opacity: lerp(f, at, at + 3, 0, 0.16) * (1 - lerp(f, at + 10, at + 26, 0, 1)) }} />
        </React.Fragment>
      );
    })}
    {f < total && <div style={{ position: 'absolute', left: 400, right: 0, top: (c.rangs[c.rangs.length - 1][1] + 40) * DQ, height: 380 * DQ, background: '#fff' }} />}
    {f < signe && <div style={{ position: 'absolute', left: 968 * DQ, width: 730 * DQ, top: c.signature * DQ, height: 300 * DQ, background: '#fff' }} />}
    {f >= tampon && (
      <div style={{ position: 'absolute', left: 90, top: 1190, padding: '14px 40px', border: `9px solid ${K.vert}`, borderRadius: 22, color: K.vert, background: 'rgba(255,255,255,0.9)', fontFamily: 'Outfit', fontWeight: 900, fontSize: 84, letterSpacing: 2, opacity: lerp(f, tampon, tampon + 4, 0, 1), transform: `rotate(-9deg) scale(${2 - spr(f, tampon, { damping: 11 })})` }}>SIGNÉ</div>
    )}
  </div>
);

const SIGN = Array.from({ length: 61 }, (_, i) => {
  const t = i / 60;
  return [20 + 350 * (0.15 + 0.7 * t), 390 + DS + 192 * (0.55 - 0.28 * Math.sin(t * 10) * (1 - t * 0.7))];
});

const Telephone: React.FC = () => {
  const f = useCurrentFrame() + T0;
  const ouvre = quand(5, 'Aplomb') - 6, dicte = L[6].a - 8, chiffre = L[6].b + 44, calcul = chiffre + 5, doc = calcul + 34;
  const retour = quand(8, 'ton client') - 14, signer = quand(8, 'signe') - 4, valide = L[8].b + 8, sort = valide + 14;
  // cam : x, y, échelle, point visé (px de l'app), rotations
  const cam = cles(f, c.cadrage === 'bas' ? [
    [T0 - 16, -420, 1180, 0.94, 195, 422, 12, 78, -9],
    [T0 + 34, 540, 1240, 0.98, 195, 422, 8, 20, -2],
    [quand(5, 'Tu lui dis'), 540, 1250, 1, 195, 422, 6, 13, -1],
    [dicte - 6, 525, 1130, 1.38, 205, 235, 30, -10, 3],
    [L[6].b + 8, 535, 1120, 1.36, 190, 250, 24, 11, -3],
    [chiffre - 2, 540, 1120, 1.3, 195, 404, 10, -14, 2],
    [doc, 540, 1180, 1.02, 195, 430, 16, -8, 1],
    [doc + 34, 540, 2040, 0.84, 195, 400, 60, 0, 0],
    [retour, 540, 2080, 0.84, 195, 400, 60, 0, 0],
    [retour + 34, 540, 1230, 1, 195, 486, 30, 9, -3],
    [valide, 540, 1230, 1.1, 195, 500, 15, -9, 1],
    [sort + 6, 540, 1240, 1.04, 195, 486, 12, -4, 0],
    [sort + 38, 540, 2700, 0.8, 195, 400, 55, 0, 0],
  ] : [
    [T0, 540, 2500, 1, 195, 422, 62, -28, 8],
    [T0 + 44, 540, 1240, 0.98, 195, 422, 14, -20, 3],
    [quand(5, 'Tu lui dis'), 540, 1250, 1, 195, 422, 9, -13, 2],
    [dicte - 6, 560, 1070, 1.36, 225, 215, 12, 13, -1],
    [L[6].b + 8, 540, 1070, 1.44, 195, 265, 9, -9, 1],
    [chiffre - 2, 540, 1120, 1.28, 195, 404, 14, 12, -2],
    [doc, 540, 1180, 1.02, 195, 430, 18, 10, -1],
    [doc + 34, 540, 1960, 0.86, 195, 400, 48, 0, 0],
    [retour, 540, 2050, 0.86, 195, 400, 48, 0, 0],
    [retour + 34, 540, 1240, 1, 195, 486, 10, -12, 2],
    [valide, 540, 1230, 1.07, 195, 500, 7, 8, -1],
    [sort + 6, 540, 1240, 1.04, 195, 486, 12, 4, 0],
    [sort + 38, 540, 2700, 0.8, 195, 400, 55, 0, 0],
  ]);
  const n = L[6].b - L[6].a, dit = Math.max(0, Math.min(5, Math.floor(lerp(f, L[6].a + n * 0.2, L[6].b - n * 0.06, 0, 5.99, E.lin))));
  const defile = lerp(f, L[6].b + 10, L[6].b + 36, 0, 399, E.inOut);
  const ecoute = f >= dicte && f < L[6].b + 6;
    const pas = lerp(f, signer, valide - 14, 0, 60, E.inOut), [px, py] = SIGN[Math.round(pas)];
  const zoneA = spr(f, dicte + 4, { damping: 16 }) * (1 - lerp(f, L[6].b + 2, L[6].b + 14, 0, 1));
  const zoneS = lerp(f, retour + 26, retour + 44, 0, 1) * (1 - lerp(f, valide + 4, valide + 14, 0, 1));
  const splash = lerp(f, ouvre, ouvre + 14, 0, 1, E.out);
  const plein: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: W };
  let ecran: React.ReactNode;
  if (f < ouvre + 50) {
    ecran = (
      <>
        {f < ouvre + 16 ? <Img src={img('verrou')} style={plein} /> : <Img src={img('vide')} style={plein} />}
        {splash > 0 && f < ouvre + 50 && (
          <div style={{ position: 'absolute', left: W / 2 - (W / 2) * splash, top: H / 2 - (H / 2) * splash, width: W * splash, height: H * splash, borderRadius: lerp(f, ouvre, ouvre + 14, 120, 0), background: K.bleu, overflow: 'hidden', opacity: 1 - lerp(f, ouvre + 38, ouvre + 48, 0, 1), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30 }}>
            <Logo t={210} inv />
            <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 104, letterSpacing: -3, color: '#fff' }}>Aplomb</div>
          </div>
        )}
      </>
    );
  } else if (f < dicte) ecran = <Img src={img('vide')} style={plein} />;
  else if (ecoute) ecran = <Img src={img(`ecoute${dit}`)} style={plein} />;
  else if (f < calcul)
    ecran = (
      <>
        <Img src={img('rempli-long')} style={{ ...plein, top: -defile * Q }} />
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: 65 * Q, overflow: 'hidden' }}><Img src={img('vide')} style={plein} /></div>
        <div style={{ position: 'absolute', left: 0, bottom: 0, width: W, height: 50 * Q, overflow: 'hidden' }}><Img src={img('vide')} style={{ position: 'absolute', left: 0, bottom: 0, width: W }} /></div>
      </>
    );
  else if (f < retour) ecran = <Img src={img('calcul')} style={{ ...plein, opacity: 0.86 + 0.14 * Math.cos((f - calcul) * 0.35) }} />;
  else ecran = <Img src={img(pas > 0 ? 'sign10' : 'sign0')} style={plein} />;

  const montre = f >= doc && f < retour + 30, montre2 = f >= sort;
  const pose1 = cles(f, c.cadrage === 'bas' ? [[doc, 1900, 0.42, 66, 0], [doc + 34, 440, 1, 15, 10], [L[7].b, 415, 1.03, 10, 5], [quand(8, 'Avec') + 30, 385, 1.08, 8, -5], [quand(8, 'Tu l') + 4, 375, 1.08, 8, -4], [quand(8, 'Tu l') + 40, -1750, 0.5, -48, 0], [retour + 60, -1800, 0.5, -48, 0]] : [[doc, 1900, 0.42, 58, 0], [doc + 34, 440, 1, 13, -9], [L[7].b, 415, 1.03, 10, -4], [quand(8, 'Avec') + 30, 385, 1.08, 8, 5], [retour, 375, 1.08, 8, 5], [retour + 26, -1700, 1, 0, 20]]);
  const pose2 = cles(f, [[sort, 1900, 0.5, 55, 0], [sort + 34, 130, 0.96, 10, -7], [T1, 90, 1, 7, -2]]);
  const [dy, ds, drx, dry] = montre2 ? pose2 : pose1;
  const bas = c.cadrage === 'bas', envoi = bas ? quand(8, 'Tu l') + 6 : retour, message = bas ? spr(f, envoi + 14, { damping: 13 }) * (1 - lerp(f, retour + 6, retour + 20, 0, 1, E.in)) : 0;
  const compte = lerp(f, L[7].a, L[7].a + 40, 0, c.total, E.out), tot = spr(f, L[7].a - 4, { damping: 13 }) * (1 - lerp(f, envoi - 6, envoi + 8, 0, 1));
  const vedette = c.vedette === undefined ? 0 : lerp(f, L[7].b - 34, L[7].b - 22, 0, 1, E.out) * (1 - lerp(f, L[8].a - 2, L[8].a + 8, 0, 1));
  const prix = f >= L[8].a && f < envoi + 6 ? lerp(f, L[8].a, L[8].a + 10, 0, 1) * (1 - lerp(f, envoi - 6, envoi + 4, 0, 1)) : 0;
  return (
    <AbsoluteFill style={{ background: '#05070d', perspective: 2100, perspectiveOrigin: '540px 900px', overflow: 'hidden' }}>
      <Img src={staticFile(`${c.plans}/fond.jpg`)} style={{ position: 'absolute', left: -60, top: -60, width: 1200, transform: `scale(${lerp(f, T0, T1, 1, 1.09, E.lin)}) translateX(${lerp(f, T0, T1, 14, -14, E.lin)}px)`, filter: `brightness(${c.fondLum ?? 0.72}) saturate(1.1)` }} />
      <Tel3D
        cam={cam}
        ecran={ecran}
        dessus={
          <>
            {ecoute && [0, 1, 2].map((k) => {
              const u = ((f - dicte) / 44 + k / 3) % 1;
              return <div key={k} style={{ position: 'absolute', left: 135 * Q - 260 * u, top: 200 * Q - 130 * u, width: 520 * u, height: 260 * u, borderRadius: 200, border: '5px solid #E03131', opacity: (1 - u) * 0.6 * zoneA, transform: 'translateZ(24px)' }} />;
            })}
            {ecoute && zoneA > 0.02 && <Leve src={`ecoute${dit}`} x={12} y={174} w={366} h={190} z={66 * zoneA} />}
            {f >= chiffre - 8 && f < calcul && <Leve src="rempli-long" x={16} y={394} w={358} h={56} dy={399} z={36 * lerp(f, chiffre - 8, chiffre - 1, 0, 1) * (f >= chiffre ? 0.4 : 1)} />}
            {f >= retour + 26 && zoneS > 0.02 && <Leve src="sign0" x={14} y={384 + DS} w={362} h={204} z={60 * zoneS} />}
            {f >= retour + 26 && zoneS > 0.02 && pas > 0 && (
              <svg width={W} height={H} viewBox="0 0 390 844" style={{ position: 'absolute', left: 0, top: 0, transform: `translateZ(${61 * zoneS}px)` }}>
                <polyline points={SIGN.slice(0, Math.round(pas) + 1).map((q) => q.join(',')).join(' ')} fill="none" stroke={K.encre} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            <Doigt f={f} at={dicte} x={324} y={171} />
            <Doigt f={f} at={chiffre} x={195} y={422} />
            {f >= signer - 10 && f < valide - 12 && <div style={{ position: 'absolute', left: px * Q - 34, top: py * Q - 34, width: 68, height: 68, borderRadius: '50%', background: 'rgba(20,27,43,0.30)', border: '4px solid #fff', transform: 'translateZ(80px)' }} />}
            <Doigt f={f} at={valide} x={195} y={626 + DS} />
          </>
        }
      />
      {(montre || montre2) && (
        <div style={{ position: 'absolute', left: 90, top: 0, width: DW, height: DH, transformOrigin: '50% 500px', transform: `translateY(${dy}px) rotateX(${drx}deg) rotateY(${dry}deg) scale(${ds})` }}>
          <Papier f={f} lignes={montre2 ? 0 : doc + 16} total={montre2 ? 0 : L[7].a} signe={montre2 ? 0 : 1e6} tampon={sort + 24} />
          {vedette > 0 && <div style={{ position: 'absolute', left: 48, width: DW - 96, top: (c.rangs[c.vedette ?? 0][0] - 6) * DQ, height: (c.rangs[c.vedette ?? 0][1] - c.rangs[c.vedette ?? 0][0] + 12) * DQ, border: `6px solid ${K.vert}`, borderRadius: 18, background: 'rgba(26,155,91,0.10)', opacity: vedette, transform: `scale(${1.12 - 0.12 * vedette})` }} />}
          {prix > 0 && <div style={{ position: 'absolute', left: 604, top: (c.rangs[0][0] - 5) * DQ, width: 256, height: (c.rangs[c.rangs.length - 1][1] - c.rangs[0][0] + 10) * DQ, border: `7px solid ${K.bleu}`, borderRadius: 22, background: 'rgba(15,76,58,0.08)', opacity: prix, transform: `scale(${1.25 - 0.25 * prix})` }} />}
        </div>
      )}
      {f >= L[7].a - 4 && tot > 0.01 && (
        <div style={{ position: 'absolute', left: 110, top: 1290, width: 860, boxSizing: 'border-box', background: K.bleu, color: K.jaune, borderRadius: 40, padding: '26px 48px 30px', fontFamily: 'Outfit', boxShadow: '0 40px 90px rgba(0,0,0,0.5)', opacity: Math.min(1, tot), transform: `translateY(${(1 - tot) * 120}px) rotateX(${8 - 8 * tot}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 40, fontWeight: 700, color: '#fff', lineHeight: 1.15 }}>Total<br />TTC</div>
          <div style={{ fontSize: 124, fontWeight: 900, letterSpacing: -4, lineHeight: 1 }}>{euros(compte)}</div>
        </div>
      )}
      {message > 0.01 && (
        <div style={{ position: 'absolute', left: 170, top: 860, width: 800, boxSizing: 'border-box', background: K.bleu, borderRadius: '56px 56px 14px 56px', padding: '40px 44px 34px', fontFamily: 'Outfit', color: '#fff', boxShadow: '0 40px 90px rgba(0,0,0,0.5)', opacity: Math.min(1, message), transform: `translateY(${(1 - message) * 260}px) rotateX(${(1 - message) * 40}deg) scale(${0.8 + 0.2 * message})`, transformOrigin: 'right bottom' }}>
          <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.15 }}>Bonjour, voici votre devis !</div>
          <div style={{ marginTop: 28, background: '#fff', borderRadius: 30, padding: '26px 30px', display: 'flex', alignItems: 'center', gap: 28, color: K.encre }}>
            <div style={{ width: 96, height: 116, borderRadius: 16, background: '#e4f0ea', color: K.bleu, fontWeight: 900, fontSize: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>PDF</div>
            <div><div style={{ fontSize: 46, fontWeight: 900 }}>{c.envoi?.[0] ?? 'Devis salon'}</div><div style={{ fontSize: 36, fontWeight: 700, color: '#586660' }}>{euros(c.total)}</div></div>
          </div>
          <div style={{ marginTop: 20, textAlign: 'right', fontSize: 34, fontWeight: 700, opacity: 0.8 }}>{c.envoi?.[1] ?? '12:37'} ✓✓</div>
        </div>
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 60%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.5) 100%)' }} />
    </AbsoluteFill>
  );
};

const Carton: React.FC = () => {
  const f = useCurrentFrame(), a = L[11].a - FIN;
  const logo = spr(f, 2, { damping: 12 }), tel = lerp(f, 6, 50, 1, 0, E.out), jours = quand(11, 'Quatorze') - FIN - 8, carte = spr(f, quand(11, 'sans') - FIN - 4, { damping: 11 });
  const cta = spr(f, L[11].b - FIN - 6, { damping: 10 }), pulse = 1 + 0.03 * Math.sin(Math.max(0, f - (L[11].b - FIN) - 20) * 0.2);
  const rot = Math.sin(f * 0.02) * 4;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 36%, #1c7256 0%, #0f4c3a 48%, #062019 100%)', perspective: 2100, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 235, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28, fontFamily: 'Outfit', fontWeight: 900, fontSize: 128, color: '#fff', letterSpacing: -4, opacity: Math.min(1, logo), transform: `translateY(${lerp(f, jours - 12, jours + 8, 220, 0, E.inOut)}px) scale(${(0.7 + 0.3 * logo) * lerp(f, jours - 12, jours + 8, 1.25, 0.82, E.inOut)})` }}>
        <Logo t={138} inv />Aplomb
      </div>
      <div style={{ position: 'absolute', top: 410, left: 40, right: 40, textAlign: 'center', fontFamily: 'Outfit', fontWeight: 900, fontSize: 142, lineHeight: 0.98, letterSpacing: -5, color: '#fff' }}>
        <div><Reveal f={f} at={jours}>14 jours</Reveal></div>
        <div><Reveal f={f} at={jours + 7}><span style={{ color: K.jaune }}>gratuits</span></Reveal></div>
      </div>
      <div style={{ position: 'absolute', left: 230, top: 730, width: 620, height: 104, borderRadius: 52, background: '#fff', color: K.bleu, fontFamily: 'Outfit', fontWeight: 800, fontSize: 46, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, carte), transform: `scale(${0.6 + 0.4 * carte})` }}>sans carte bancaire</div>
      <div style={{ position: 'absolute', left: 60, top: 900, width: DW, height: DH, transformOrigin: '50% 30%', transform: `translate(${-90}px, ${tel * 1300}px) rotateX(16deg) rotateY(${16 + rot}deg) rotateZ(-7deg) scale(0.66)` }}>
        <Papier f={f + 1000} lignes={0} total={0} signe={0} tampon={0} />
      </div>
      <Tel3D cam={[715, 1500 + tel * 1500, 0.86, 195, 422, 12, -20 + rot, 5]} ecran={<Img src={img('ecoute5')} style={{ position: 'absolute', left: 0, top: 0, width: W }} />} />
      <div style={{ position: 'absolute', left: 130, top: 1370, width: 820, height: 136, borderRadius: 68, background: K.jaune, color: K.encre, fontFamily: 'Outfit', fontWeight: 900, fontSize: 45, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 70px rgba(0,0,0,0.5)', opacity: Math.min(1, cta), transform: `scale(${(0.6 + 0.4 * cta) * pulse})` }}>Essaie gratuitement, lien en bio</div>
      <div style={{ position: 'absolute', left: 240, top: 1530, width: 600, textAlign: 'center', fontFamily: 'Outfit', fontWeight: 800, fontSize: 42, color: '#fff', background: 'rgba(6,32,25,0.88)', borderRadius: 30, padding: '10px 0 14px', opacity: Math.min(1, cta) }}>aplombdevis.vercel.app</div>
      {!c.coupeCarton && <AbsoluteFill style={{ background: '#05070d', opacity: lerp(f, 0, Math.min(12, a), 1, 0) }} />}
    </AbsoluteFill>
  );
};

const Pub: React.FC = () => {
  const f = useCurrentFrame();
  const [handle] = useState(() => delayRender('polices'));
  const [pret, setPret] = useState(false);
  useEffect(() => {
    Promise.all(POLICES.map(([fam, w, file]) => new FontFace(fam, `url(${staticFile(`fonts/${file}`)})`, { weight: w }).load().then((ff) => document.fonts.add(ff))))
      .then(() => document.fonts.ready)
      .then(() => setPret(true));
  }, []);
  useEffect(() => {
    if (pret) continueRender(handle);
  }, [pret, handle]);
  const al = P.allume ?? -99, secousse = f >= al && f < al + 26 ? Math.sin(f * 2.4) * 3 * (1 - (f - al) / 26) : 0;
  return (
    <AbsoluteFill style={{ background: '#05070d' }}>
      {pret && (
        <>
          {P.plans.map((p) => (
            <Sequence key={p.nom} from={p.a} durationInFrames={p.b - p.a} premountFor={0}>
              <AbsoluteFill style={{ transform: `translate(${secousse}px, 0) scale(1.012)` }}>
                <OffthreadVideo muted src={staticFile(`${c.plans}/${p.nom}.mp4`)} style={{ width: 1080, height: 1920 }} />
              </AbsoluteFill>
            </Sequence>
          ))}
          <Sequence from={T0} durationInFrames={T1 - T0} premountFor={0}><Telephone /></Sequence>
          <Sequence from={FIN} durationInFrames={D.duree - FIN} premountFor={0}><Carton /></Sequence>
          {L.slice(0, 11).map((_, i) => <Bulle key={i} f={f} i={i} />)}
        </>
      )}
      <Grain />
      <Audio src={staticFile(c.son)} />
    </AbsoluteFill>
  );
};
return Pub;
};
