import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Html5Audio as Audio, Img, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { E, lerp, spr } from './lib';
import { Full, Reveal, Svg } from './ui';

// Pub motion design de Devis Express : 25 s, 60 i/s, vraies captures de l'app (public/shots, capture.cjs).
// Les instants suivent la voix (public/voix.wav) : 3, 137, 341, 449, 677, 917, 1169, 1349.
export const POLICES: [string, string, string][] = [
  ['Outfit', '400', 'Outfit-400.ttf'],
  ['Outfit', '700', 'Outfit-700.ttf'],
  ['Outfit', '800', 'Outfit-800.ttf'],
  ['Outfit', '900', 'Outfit-900.ttf'],
];
export const K = { encre: '#141B2B', bleu: '#2446C4', ciel: '#EEF2FC', blanc: '#FFFFFF', vert: '#178A50', gris: '#6B7385', ligne: '#DCE2EF' };
export const ombre = '0 40px 90px rgba(20,34,90,0.22), 0 8px 24px rgba(20,34,90,0.10)';

const Titre: React.FC<{ f: number; at: number; out?: number; l1: string; l2?: string; cle?: string; c?: string; cc?: string; y?: number; taille?: number }> = ({
  f, at, out, l1, l2, cle, c = K.encre, cc = K.bleu, y = 250, taille = 112,
}) => (
  <div style={{ position: 'absolute', top: y, left: 60, right: 60, fontFamily: 'Outfit', fontWeight: 900, fontSize: taille, lineHeight: 1.02, letterSpacing: -3, color: c, textAlign: 'center' }}>
    <div><Reveal f={f} at={at} out={out}>{l1}</Reveal></div>
    {(l2 || cle) && (
      <div><Reveal f={f} at={at + 6} out={out}>{l2}{l2 && cle ? ' ' : ''}{cle && <span style={{ color: cc }}>{cle}</span>}</Reveal></div>
    )}
  </div>
);

export const TEL_W = 560, TEL_H = Math.round((TEL_W * 2532) / 1170);
export const Tel: React.FC<{ src: string; scroll?: number; style?: React.CSSProperties }> = ({ src, scroll = 0, style }) => (
  <div style={{ position: 'absolute', left: (1080 - TEL_W - 36) / 2, width: TEL_W + 36, height: TEL_H + 36, borderRadius: 86, background: '#0B0F1A', padding: 18, boxShadow: ombre, ...style }}>
    <div style={{ width: TEL_W, height: TEL_H, borderRadius: 68, overflow: 'hidden', position: 'relative', background: '#fff' }}>
      <Img src={staticFile(`shots/${src}`)} style={{ position: 'absolute', left: 0, top: -scroll, width: TEL_W }} />
      <div style={{ position: 'absolute', top: 16, left: TEL_W / 2 - 62, width: 124, height: 36, borderRadius: 20, background: '#0B0F1A' }} />
    </div>
  </div>
);

export const Carte: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: 'absolute', background: K.blanc, borderRadius: 34, boxShadow: ombre, fontFamily: 'Outfit', color: K.encre, ...style }}>{children}</div>
);

export const Onde: React.FC<{ f: number; at: number; x: number; y: number; c?: string }> = ({ f, at, x, y, c = K.bleu }) => {
  if (f < at) return null;
  const p = lerp(f, at, at + 28, 0, 1);
  return <div style={{ position: 'absolute', left: x - 90 * p, top: y - 90 * p, width: 180 * p, height: 180 * p, borderRadius: '50%', border: `6px solid ${c}`, opacity: 1 - p }} />;
};

export const Doigt: React.FC<{ f: number; at: number; x: number; y: number }> = ({ f, at, x, y }) => {
  const v = lerp(f, at - 22, at - 4, 0, 1) * (1 - lerp(f, at + 18, at + 30, 0, 1));
  const appui = f >= at && f < at + 8 ? 0.82 : 1;
  return <div style={{ position: 'absolute', left: x - 34, top: y - 34 + (1 - v) * 120, width: 68, height: 68, borderRadius: '50%', background: 'rgba(20,27,43,0.28)', border: '4px solid rgba(255,255,255,0.9)', opacity: v, transform: `scale(${appui})` }} />;
};

export const Cercle: React.FC<{ f: number; a: number; b: number; x: number; y: number; c: string }> = ({ f, a, b, x, y, c }) => {
  const r = lerp(f, a, b, 0, 2300, E.inOut);
  return r > 0 ? <Svg><circle cx={x} cy={y} r={r} fill={c} /></Svg> : null;
};

// 1. Le soir, les devis s'empilent.
const S1: React.FC = () => {
  const f = useCurrentFrame();
  const min = 47 + (f > 60 ? 1 : 0);
  return (
    <Full style={{ background: K.encre }}>
      <div style={{ position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', fontFamily: 'Outfit', fontWeight: 800, fontSize: 64, color: '#7D8AA8', opacity: lerp(f, 0, 10, 0, 1) }}>
        🌙 22:{min}
      </div>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const at = 18 + i * 12, s = spr(f, at, { damping: 15 });
        const y = 1500 - i * 34 - (1 - s) * 520;
        return (
          <div key={i} style={{ position: 'absolute', left: 290 + ((i * 37) % 5) * 8 - 16, top: y - 420, width: 500, height: 420, background: '#F7F8FC', borderRadius: 18, transform: `rotate(${((i * 53) % 9) - 4}deg)`, boxShadow: '0 20px 40px rgba(0,0,0,0.35)', opacity: lerp(f, at, at + 6, 0, 1), padding: 40, boxSizing: 'border-box' }}>
            <div style={{ width: 180, height: 22, borderRadius: 11, background: '#C9D1E3' }} />
            {[0, 1, 2, 3, 4].map((k) => <div key={k} style={{ marginTop: 28, width: 420 - ((k * 61) % 140), height: 14, borderRadius: 7, background: '#E1E6F0' }} />)}
          </div>
        );
      })}
      <Titre f={f} at={2} l1="Encore un devis" l2="à faire" cle="ce soir ?" c={K.blanc} cc="#8FA6FF" y={360} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: lerp(f, 108, 132, 1920, 0, E.inOut), height: 2000, background: K.ciel, borderRadius: '80px 80px 0 0' }} />
    </Full>
  );
};

// 2. Tu décris le chantier, ou tu le dictes.
export const TEXTE = 'Remplacement du rétroviseur gauche et peinture de la portière';
const S2: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.floor(lerp(f, 40, 190, 0, TEXTE.length, E.lin));
  const carte = spr(f, 26, { damping: 14 });
  const dicte = spr(f, 209, { damping: 10 });
  const ondes = f >= 212 ? [0, 1, 2, 3, 4, 5, 6].map((k) => 14 + 30 * Math.abs(Math.sin(f * 0.35 + k * 1.3))) : [];
  const bouton = spr(f, 250, { damping: 13 });
  return (
    <Full style={{ background: K.ciel }}>
      <Tel src="form.png" style={{ top: lerp(f, 0, 30, 1920, 600, E.out) }} />
      <Titre f={f} at={6} out={200} l1="Tu décris" cle="le chantier." />
      <Titre f={f} at={209} l1="Ou alors," cle="tu dictes." />
      <Carte style={{ left: 70, top: 760, width: 940, padding: '40px 44px', transform: `scale(${0.85 + 0.15 * carte})`, opacity: carte }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: K.gris }}>L'intervention, avec tes mots</div>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 26px', borderRadius: 40, background: f >= 209 ? K.bleu : '#E4EAFB', color: f >= 209 ? K.blanc : K.bleu, fontSize: 32, fontWeight: 800, transform: `scale(${1 + 0.18 * dicte * (1 - lerp(f, 220, 236, 0, 1))})` }}>
            🎙 Dicter
          </div>
        </div>
        <div style={{ marginTop: 26, minHeight: 170, border: `3px solid ${f < 200 ? K.bleu : K.ligne}`, borderRadius: 22, padding: '22px 26px', fontSize: 44, fontWeight: 700, lineHeight: 1.3 }}>
          {TEXTE.slice(0, n)}
          {f < 200 && Math.floor(f / 15) % 2 === 0 && <span style={{ color: K.bleu }}>|</span>}
        </div>
        {ondes.length > 0 && (
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center', height: 90, marginTop: 22 }}>
            {ondes.map((h, k) => <div key={k} style={{ width: 14, height: h * lerp(f, 212, 226, 0, 1), borderRadius: 7, background: K.bleu }} />)}
          </div>
        )}
      </Carte>
      <Onde f={f} at={209} x={862} y={812} />
      <div style={{ position: 'absolute', left: 200, top: 1250, width: 680, height: 120, borderRadius: 60, background: K.bleu, color: K.blanc, fontFamily: 'Outfit', fontWeight: 800, fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 24px 50px rgba(36,70,196,0.4)', opacity: bouton, transform: `scale(${(0.8 + 0.2 * bouton) * (f >= 292 && f < 300 ? 0.94 : 1)})` }}>
        Chiffrer mon devis
      </div>
      <Doigt f={f} at={292} x={540} y={1310} />
      <Cercle f={f} a={294} b={317} x={540} y={1310} c={K.bleu} />
    </Full>
  );
};

// 3. Il chiffre tout : lignes du devis puis total qui défile.
export const LIGNES = [['Pièces : rétroviseur gauche et peinture', '1 u', '290,00 €'], ['Ingrédients et consommables', '1 forfait', '65,00 €'], ["Main-d'œuvre atelier", '3,5 h', '192,50 €']];
export const euros = (v: number) => v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' €';
const S3: React.FC = () => {
  const f = useCurrentFrame();
  const total = lerp(f, 72, 128, 0, 657, E.inOut);
  const fin = spr(f, 128, { damping: 9 });
  const pdf = spr(f, 146, { damping: 12 });
  const stores = [0, 1, 2, 3, 4, 5].map((i) => lerp(f, 198 + i * 3, 214 + i * 3, 0, 1, E.inOut));
  return (
    <Full style={{ background: K.bleu }}>
      <Titre f={f} at={4} l1="Et il chiffre" cle="tout." c={K.blanc} cc="#BFD0FF" />
      {LIGNES.map(([t, q, p], i) => {
        const s = spr(f, 18 + i * 14, { damping: 15 });
        return (
          <Carte key={i} style={{ left: 70 + (1 - s) * 900, top: 560 + i * 150, width: 940, height: 124, padding: '0 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: s, boxSizing: 'border-box' }}>
            <div>
              <div style={{ fontSize: 34, fontWeight: 800 }}>{t}</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: K.gris }}>{q}</div>
            </div>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{p}</div>
          </Carte>
        );
      })}
      <Carte style={{ left: 70, top: 1040, width: 940, padding: '34px 44px', opacity: lerp(f, 62, 74, 0, 1), transform: `translateY(${lerp(f, 62, 80, 60, 0)}px)` }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: K.gris }}>Total TTC</div>
        <div style={{ fontSize: 150, fontWeight: 900, color: K.bleu, letterSpacing: -4, lineHeight: 1.05, transform: `scale(${1 + 0.06 * fin * (1 - lerp(f, 136, 156, 0, 1))})`, transformOrigin: 'left center' }}>{euros(total)}</div>
      </Carte>
      <div style={{ position: 'absolute', left: 300, top: 1380, width: 480, height: 96, borderRadius: 48, background: K.encre, color: K.blanc, fontFamily: 'Outfit', fontWeight: 800, fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: pdf, transform: `scale(${0.7 + 0.3 * pdf})` }}>
        📄 Devis prêt en PDF
      </div>
      {stores.map((p, i) => (
        <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * 320, height: 321, background: K.ciel, transform: `scaleX(${p})`, transformOrigin: i % 2 ? 'right' : 'left' }} />
      ))}
    </Full>
  );
};

// 4. Signature au doigt.
export const PTS = Array.from({ length: 61 }, (_, i) => {
  const t = i / 60;
  return `${(110 + 600 * t).toFixed(1)},${(170 - 95 * Math.sin(t * 10) * (1 - t * 0.7)).toFixed(1)}`;
});
const S4: React.FC = () => {
  const f = useCurrentFrame();
  const carte = spr(f, 4, { damping: 14 });
  const trace = lerp(f, 30, 112, 0, 1, E.inOut);
  const ok = spr(f, 162, { damping: 9 });
  const i = Math.min(60, Math.floor(trace * 60)), [px, py] = PTS[i].split(',').map(Number);
  const ligne = lerp(f, 212, 226, 0, 1, E.inOut), plein = lerp(f, 222, 240, 0, 1, E.inOut);
  return (
    <Full style={{ background: K.ciel }}>
      <Titre f={f} at={4} l1="Le client signe" cle="au doigt." />
      <Carte style={{ left: 70, top: 600, width: 940, padding: '44px 46px', opacity: carte, transform: `translateY(${(1 - carte) * 120}px)` }}>
        <div style={{ fontSize: 48, fontWeight: 900 }}>Bon pour accord</div>
        <div style={{ fontSize: 32, fontWeight: 700, color: K.gris, marginTop: 6 }}>Total 657,00 € TTC · M. et Mme Martin</div>
        <div style={{ position: 'relative', marginTop: 34, height: 340, border: `4px dashed ${K.ligne}`, borderRadius: 26, background: '#FAFBFE' }}>
          <svg width={844} height={340} style={{ position: 'absolute', inset: 0 }}>
            <polyline points={PTS.join(' ')} fill="none" stroke={K.encre} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - trace} />
          </svg>
          {f > 26 && f < 124 && <div style={{ position: 'absolute', left: px - 40, top: py - 40, width: 80, height: 80, borderRadius: '50%', background: 'rgba(20,27,43,0.22)', border: '4px solid #fff' }} />}
        </div>
        <div style={{ marginTop: 34, height: 116, borderRadius: 24, background: K.vert, color: K.blanc, fontSize: 42, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${f >= 140 && f < 148 ? 0.95 : 1})` }}>
          Valider la signature
        </div>
      </Carte>
      <Doigt f={f} at={140} x={540} y={1240} />
      <Onde f={f} at={140} x={540} y={1240} c={K.vert} />
      <div style={{ position: 'absolute', left: 170, top: 1360, width: 740, height: 110, borderRadius: 55, background: '#E3F3EA', color: K.vert, fontFamily: 'Outfit', fontWeight: 800, fontSize: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: ok, transform: `scale(${0.6 + 0.4 * ok})` }}>
        ✓ Signé par M. et Mme Martin
      </div>
      <Svg><rect x={540 - ligne * 540} y={960 - plein * 960} width={ligne * 1080} height={10 + plein * 1920} fill={K.encre} /></Svg>
    </Full>
  );
};

// 5. Suivi des devis et relance en un clic.
const S5: React.FC = () => {
  const f = useCurrentFrame();
  const carte = spr(f, 40, { damping: 13 });
  const relance = f >= 150;
  const avion = lerp(f, 152, 190, 0, 1, E.in);
  return (
    <Full style={{ background: K.encre }}>
      <Tel src="mes-devis.png" style={{ top: lerp(f, 0, 30, 1920, 560, E.out) }} />
      <Titre f={f} at={4} out={62} l1="Tous tes" cle="devis," c={K.blanc} cc="#8FA6FF" />
      <Titre f={f} at={70} l1="tu relances" cle="en 1 clic." c={K.blanc} cc="#8FA6FF" />
      <Carte style={{ left: 60, top: 1010, width: 960, height: 170, padding: '0 34px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxSizing: 'border-box', opacity: carte, transform: `scale(${0.85 + 0.15 * carte})` }}>
        <div>
          <div style={{ fontSize: 38, fontWeight: 900 }}>M. Haddad · 690,00 €</div>
          <div style={{ fontSize: 30, fontWeight: 700, color: relance ? K.vert : '#C2410C' }}>{relance ? 'Relancé aujourd’hui' : 'En attente de réponse'}</div>
        </div>
        <div style={{ position: 'relative', padding: '22px 34px', borderRadius: 40, background: relance ? '#E3F3EA' : K.bleu, color: relance ? K.vert : K.blanc, fontSize: 36, fontWeight: 800, transform: `scale(${f >= 150 && f < 158 ? 0.92 : 1})` }}>
          {relance ? '✓ Relancé' : 'Relancer'}
        </div>
      </Carte>
      <Doigt f={f} at={150} x={880} y={1095} />
      <Onde f={f} at={150} x={880} y={1095} c="#8FA6FF" />
      {avion > 0 && avion < 1 && <div style={{ position: 'absolute', left: 880 + avion * 300, top: 1060 - avion * 700, fontSize: 90, transform: `rotate(${-20 + avion * 10}deg)` }}>✉️</div>}
      <Cercle f={f} a={226} b={252} x={880} y={1095} c={K.bleu} />
    </Full>
  );
};

// 6. Fin : essai gratuit, puis le site.
export const S6: React.FC = () => {
  const f = useCurrentFrame();
  const logo = spr(f, 4, { damping: 11 });
  const tel = lerp(f, 172, 206, 1920, 700, E.out);
  const haut = lerp(f, 166, 186, 0, 1, E.inOut);
  const cta = spr(f, 214, { damping: 10 });
  const pulse = 1 + 0.035 * Math.sin(Math.max(0, f - 240) * 0.2);
  return (
    <Full style={{ background: K.bleu }}>
      <div style={{ position: 'absolute', top: 250 - haut * 40, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22, fontFamily: 'Outfit', fontWeight: 900, fontSize: 76, color: K.blanc, letterSpacing: -2, opacity: logo, transform: `scale(${0.7 + 0.3 * logo})` }}>
        <div style={{ width: 78, height: 78, borderRadius: 18, background: K.blanc, color: K.bleu, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 58 }}>✓</div>
        Devis Express
      </div>
      <div style={{ opacity: 1 - haut, transform: `translateY(${-haut * 80}px)` }}>
        <Titre f={f} at={12} l1="14 jours" l2="gratuits" c={K.blanc} y={560} taille={180} />
        <div style={{ position: 'absolute', left: 230, top: 1010, width: 620, height: 110, borderRadius: 55, background: K.blanc, color: K.bleu, fontFamily: 'Outfit', fontWeight: 800, fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: spr(f, 50), transform: `scale(${0.6 + 0.4 * spr(f, 50, { damping: 10 })})` }}>
          sans carte bancaire
        </div>
      </div>
      <div style={{ opacity: haut }}>
        <Titre f={f} at={180} l1="Ton devis en" cle="2 minutes." c={K.blanc} cc="#BFD0FF" y={380} taille={104} />
      </div>
      <Tel src="accueil.png" style={{ top: tel }} />
      <div style={{ position: 'absolute', left: 150, top: 1330, width: 780, height: 130, borderRadius: 65, background: K.encre, color: K.blanc, fontFamily: 'Outfit', fontWeight: 900, fontSize: 46, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 60px rgba(0,0,0,0.35)', opacity: cta, transform: `scale(${(0.6 + 0.4 * cta) * pulse})` }}>
        Essaie gratuitement 👉 lien en bio
      </div>
    </Full>
  );
};

export const DUREE = 1500;
const SCENES = [
  { from: 0, dur: 132, C: S1 },
  { from: 132, dur: 317, C: S2 },
  { from: 449, dur: 228, C: S3 },
  { from: 677, dur: 240, C: S4 },
  { from: 917, dur: 252, C: S5 },
  { from: 1169, dur: 331, C: S6 },
];

export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundImage: `url(${staticFile(`grain${Math.floor(f / 2) % 6}.png`)})`, backgroundSize: '1080px 1920px', mixBlendMode: 'overlay', opacity: 0.1, pointerEvents: 'none' }} />;
};

export const PubDevis: React.FC = () => {
  const [handle] = useState(() => delayRender('polices'));
  const [pret, setPret] = useState(false);
  useEffect(() => {
    Promise.all(POLICES.map(([fam, w, file]) => new FontFace(fam, `url(${staticFile(`fonts/${file}`)})`, { weight: w }).load().then((ff) => document.fonts.add(ff))))
      .then(() => document.fonts.ready)
      .then(() => setPret(true))
      .catch(() => setPret(true));
  }, []);
  useEffect(() => {
    if (pret) continueRender(handle);
  }, [pret, handle]);
  return (
    <AbsoluteFill style={{ background: K.encre }}>
      {pret && SCENES.map(({ from, dur, C: Scene }) => (
        <Sequence key={from} from={from} durationInFrames={dur} premountFor={0}>
          <Scene />
        </Sequence>
      ))}
      <Grain />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(0,0,0,0.22) 100%)', pointerEvents: 'none' }} />
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
