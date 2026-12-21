import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Html5Audio as Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { E, lerp, spr } from './lib';
import { Full, Svg } from './ui';
import { Carte, Cercle, Doigt, Grain, K, LIGNES, Onde, POLICES, PTS, S6 as Fin, Tel, TEXTE, euros, ombre } from './Pub';
import D from './dialogue.json';

// Pub « deux artisans » : dialogue à deux voix (dialogue.py) ; les scènes suivent les répliques de src/dialogue.json.
const L = D.lignes;
export const DUREE_ARTISANS = D.duree;
const S = [0, L[3].a - 4, L[5].a - 4, L[6].a - 4, L[7].a - 4, L[8].a - 4, L[10].a - 4, L[11].a - 4, D.duree];
const PERSO = {
  A: { nom: 'Marc, plombier', init: 'M', fond: K.blanc, txt: K.encre, av: '#E8590C', ini: K.blanc },
  B: { nom: 'Samir, électricien', init: 'S', fond: K.bleu, txt: K.blanc, av: K.blanc, ini: K.bleu },
};

const Bulle: React.FC<{ f: number; i: number }> = ({ f, i }) => {
  const l = L[i], p = PERSO[l.qui as 'A' | 'B'], gauche = l.qui === 'A';
  const debut = l.a - 6, fin = L[i + 1].a - 8;
  if (f < debut || f > fin + 8) return null;
  const s = spr(f, debut, { damping: 13 }), q = lerp(f, fin, fin + 7, 0, 1, E.in);
  const mots = l.texte.split(' '), dits = lerp(f, l.a, l.b, 0.6, mots.length, E.lin);
  return (
    <div style={{ position: 'absolute', top: 290, left: 56, right: 56, display: 'flex', flexDirection: gauche ? 'row' : 'row-reverse', alignItems: 'flex-end', gap: 20, opacity: s * (1 - q), transform: `translateY(${(1 - s) * 50 - q * 50}px) scale(${0.88 + 0.12 * s})`, transformOrigin: gauche ? 'left bottom' : 'right bottom' }}>
      <div style={{ flex: 'none', width: 96, height: 96, borderRadius: '50%', background: p.av, color: p.ini, fontFamily: 'Outfit', fontWeight: 900, fontSize: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: ombre }}>{p.init}</div>
      <div style={{ maxWidth: 820, background: p.fond, color: p.txt, border: gauche ? 'none' : '5px solid rgba(255,255,255,0.92)', borderRadius: gauche ? '44px 44px 44px 10px' : '44px 44px 10px 44px', padding: '24px 36px 30px', fontFamily: 'Outfit', boxShadow: ombre }}>
        <div style={{ fontSize: 28, fontWeight: 700, opacity: 0.6 }}>{p.nom}</div>
        <div style={{ fontSize: 60, fontWeight: 800, lineHeight: 1.12, letterSpacing: -1 }}>
          {mots.map((m, k) => <span key={k} style={{ opacity: k < dits ? 1 : 0.28 }}>{m} </span>)}
        </div>
      </div>
    </div>
  );
};

// 1. 22 h 47 : Marc, ses devis papier, et le client perdu.
const S1: React.FC<{ d: number; n: number; m: number }> = ({ d, n, m }) => {
  const f = useCurrentFrame();
  const notif = spr(f, n + 40, { damping: 14 }), perdu = spr(f, m - 4, { damping: 8 });
  const choc = f >= m - 4 ? Math.sin((f - m) * 2.3) * 14 * Math.max(0, 1 - (f - m + 4) / 16) : 0;
  return (
    <Full style={{ background: `radial-gradient(circle at 50% 78%, #303B5E 0%, ${K.encre} 62%)`, transform: `translate(${choc}px, 0) scale(${lerp(f, 0, d, 1, 1.06, E.lin)})` }}>
      {[0, 1, 2].map((i) => {
        const at = 14 + i * 13, s = spr(f, at, { damping: 15 }), y = 1520 - i * 40 - (1 - s) * 520;
        return (
          <div key={i} style={{ position: 'absolute', left: 274 + i * 14, top: y - 420, width: 500, height: 420, background: '#F7F8FC', borderRadius: 18, transform: `rotate(${[-4, 3, -1][i]}deg)`, boxShadow: '0 20px 40px rgba(0,0,0,0.35)', opacity: lerp(f, at, at + 6, 0, 1), padding: 40, boxSizing: 'border-box', fontFamily: 'Outfit' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 40, fontWeight: 900, color: K.encre }}>DEVIS</div>
              <div style={{ padding: '6px 16px', borderRadius: 12, background: '#FDE2D6', color: '#C2410C', fontSize: 26, fontWeight: 800 }}>À faire</div>
            </div>
            {[0, 1, 2, 3].map((k) => <div key={k} style={{ marginTop: 34, width: 420 - ((k * 61) % 140), height: 14, borderRadius: 7, background: '#E1E6F0' }} />)}
          </div>
        );
      })}
      <div style={{ position: 'absolute', top: 700, left: 0, right: 0, textAlign: 'center', fontFamily: 'Outfit', fontWeight: 800, fontSize: 64, color: '#7D8AA8', opacity: lerp(f, 0, 10, 0, 1) * (1 - notif) }}>🌙 22:{f > 150 ? 48 : 47}</div>
      <Carte style={{ left: 70, top: 700, width: 940, padding: '26px 32px', display: 'flex', gap: 24, alignItems: 'center', opacity: Math.min(1, notif), transform: `translateY(${(1 - notif) * -120}px)`, background: 'rgba(255,255,255,0.96)' }}>
        <div style={{ flex: 'none', width: 92, height: 92, borderRadius: 22, background: '#30C85E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52 }}>💬</div>
        <div>
          <div style={{ fontSize: 26, fontWeight: 700, color: K.gris }}>Messages · maintenant</div>
          <div style={{ fontSize: 36, fontWeight: 900 }}>M. Bernard</div>
          <div style={{ fontSize: 34, fontWeight: 600, lineHeight: 1.25 }}>Désolé, j'ai signé avec un autre artisan.</div>
        </div>
      </Carte>
      {perdu > 0 && (
        <div style={{ position: 'absolute', left: 150, top: 1130, width: 780, padding: '20px 0', textAlign: 'center', whiteSpace: 'nowrap', border: '10px solid #E03131', borderRadius: 26, color: '#E03131', background: 'rgba(255,255,255,0.92)', fontFamily: 'Outfit', fontWeight: 900, fontSize: 84, opacity: Math.min(1, perdu), transform: `rotate(-7deg) scale(${2.2 - 1.2 * perdu})` }}>CHANTIER PERDU</div>
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(224,49,49,0) 50%, rgba(224,49,49,0.45) 100%)', opacity: f >= m - 4 ? lerp(f, m - 4, m + 40, 1, 0.35) : 0 }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: lerp(f, d - 24, d, 1920, 0, E.inOut), height: 2000, background: K.ciel, borderRadius: '80px 80px 0 0' }} />
    </Full>
  );
};

// 2. Samir lui montre l'app ; « encore une arnaque ? »
const S2: React.FC<{ d: number; t: number }> = ({ t }) => {
  const f = useCurrentFrame();
  const tampon = spr(f, t + 4, { damping: 9 });
  return (
    <Full style={{ background: K.ciel }}>
      <Tel src="accueil.png" style={{ top: lerp(f, 0, 30, 1920, 690, E.out), transform: `rotate(${f > t ? Math.sin((f - t) * 0.9) * 2 * (1 - lerp(f, t, t + 30, 0, 1)) : 0}deg)` }} />
      {tampon > 0 && (
        <div style={{ position: 'absolute', left: 190, top: 1080, width: 700, padding: '18px 0', whiteSpace: 'nowrap', textAlign: 'center', border: '10px solid #D9480F', borderRadius: 26, color: '#D9480F', background: 'rgba(255,255,255,0.88)', fontFamily: 'Outfit', fontWeight: 900, fontSize: 92, letterSpacing: 2, opacity: Math.min(1, tampon), transform: `rotate(-9deg) scale(${2.2 - 1.2 * tampon})` }}>ARNAQUE ?</div>
      )}
    </Full>
  );
};

// 3. « Regarde. Je dicte le chantier… »
const S3: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const n = Math.floor(lerp(f, 6, d - 36, 0, TEXTE.length, E.lin));
  const ondes = [0, 1, 2, 3, 4, 5, 6].map((k) => 14 + 30 * Math.abs(Math.sin(f * 0.35 + k * 1.3)) * (f < d - 34 ? 1 : 0.2));
  const bouton = spr(f, d - 46, { damping: 13 });
  return (
    <Full style={{ background: K.ciel, transform: `scale(${lerp(f, 0, 12, 1.07, 1)})` }}>
      <Tel src="form.png" style={{ top: 690 }} />
      <Carte style={{ left: 70, top: 740, width: 940, padding: '36px 44px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: K.gris }}>L'intervention</div>
          <div style={{ padding: '14px 26px', borderRadius: 40, background: K.bleu, color: K.blanc, fontSize: 32, fontWeight: 800 }}>🎙 Dicter</div>
        </div>
        <div style={{ marginTop: 22, minHeight: 170, border: `3px solid ${K.bleu}`, borderRadius: 22, padding: '20px 26px', fontSize: 44, fontWeight: 700, lineHeight: 1.3 }}>{TEXTE.slice(0, n)}</div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center', height: 90, marginTop: 18 }}>
          {ondes.map((h, k) => <div key={k} style={{ width: 14, height: h, borderRadius: 7, background: K.bleu }} />)}
        </div>
      </Carte>
      <Onde f={f} at={2} x={862} y={808} />
      <div style={{ position: 'absolute', left: 200, top: 1290, width: 680, height: 120, borderRadius: 60, background: K.encre, color: K.blanc, fontFamily: 'Outfit', fontWeight: 800, fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: ombre, opacity: bouton, transform: `scale(${(0.8 + 0.2 * bouton) * (f >= d - 24 && f < d - 16 ? 0.94 : 1)})` }}>Chiffrer mon devis</div>
      <Doigt f={f} at={d - 24} x={540} y={1350} />
      <Cercle f={f} a={d - 22} b={d} x={540} y={1350} c={K.bleu} />
    </Full>
  );
};

// 4. « Il chiffre tout, et le PDF est prêt. »
const S4: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const total = lerp(f, 26, 70, 0, 657, E.inOut), fin = spr(f, 70, { damping: 9 }), pdf = spr(f, 76, { damping: 12 });
  return (
    <Full style={{ background: K.bleu }}>
      {LIGNES.map(([t, q, p], i) => {
        const s = spr(f, 4 + i * 7, { damping: 15 });
        return (
          <Carte key={i} style={{ left: 70 + (1 - s) * 900, top: 680 + i * 136, width: 940, height: 118, padding: '0 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: s, boxSizing: 'border-box' }}>
            <div>
              <div style={{ fontSize: 33, fontWeight: 800 }}>{t}</div>
              <div style={{ fontSize: 27, fontWeight: 700, color: K.gris }}>{q}</div>
            </div>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{p}</div>
          </Carte>
        );
      })}
      <Carte style={{ left: 70, top: 1100, width: 940, padding: '30px 44px', opacity: lerp(f, 22, 32, 0, 1), transform: `translateY(${lerp(f, 22, 38, 60, 0)}px)` }}>
        <div style={{ fontSize: 34, fontWeight: 700, color: K.gris }}>Total TTC</div>
        <div style={{ fontSize: 140, fontWeight: 900, color: K.bleu, letterSpacing: -4, lineHeight: 1.05, transform: `scale(${1 + 0.06 * fin * (1 - lerp(f, 78, 96, 0, 1))})`, transformOrigin: 'left center' }}>{euros(total)}</div>
      </Carte>
      <div style={{ position: 'absolute', left: 300, top: 1396, width: 480, height: 92, borderRadius: 46, background: K.encre, color: K.blanc, fontFamily: 'Outfit', fontWeight: 800, fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: pdf, transform: `scale(${0.7 + 0.3 * pdf})` }}>📄 Devis prêt en PDF</div>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * 320, height: 321, background: K.ciel, transform: `scaleX(${lerp(f, d - 22 + i * 2, d - 10 + i * 2, 0, 1, E.inOut)})`, transformOrigin: i % 2 ? 'right' : 'left' }} />
      ))}
    </Full>
  );
};

// 5. Signature au doigt.
const S5: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const trace = lerp(f, 6, 64, 0, 1, E.inOut), ok = spr(f, 84, { damping: 9 });
  const i = Math.min(60, Math.floor(trace * 60)), [px, py] = PTS[i].split(',').map(Number);
  const ligne = lerp(f, d - 22, d - 12, 0, 1, E.inOut), plein = lerp(f, d - 14, d, 0, 1, E.inOut);
  return (
    <Full style={{ background: K.ciel }}>
      <Carte style={{ left: 70, top: 680, width: 940, padding: '40px 46px' }}>
        <div style={{ fontSize: 48, fontWeight: 900 }}>Bon pour accord</div>
        <div style={{ fontSize: 32, fontWeight: 700, color: K.gris, marginTop: 4 }}>Total 657,00 € TTC · M. et Mme Martin</div>
        <div style={{ position: 'relative', marginTop: 30, height: 300, border: `4px dashed ${K.ligne}`, borderRadius: 26, background: '#FAFBFE' }}>
          <svg width={844} height={300} style={{ position: 'absolute', inset: 0 }}>
            <polyline points={PTS.join(' ')} fill="none" stroke={K.encre} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - trace} transform="translate(0,-20)" />
          </svg>
          {f > 4 && f < 70 && <div style={{ position: 'absolute', left: px - 40, top: py - 60, width: 80, height: 80, borderRadius: '50%', background: 'rgba(20,27,43,0.22)', border: '4px solid #fff' }} />}
        </div>
        <div style={{ marginTop: 30, height: 110, borderRadius: 24, background: K.vert, color: K.blanc, fontSize: 42, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${f >= 74 && f < 82 ? 0.95 : 1})` }}>Valider la signature</div>
      </Carte>
      <Doigt f={f} at={74} x={540} y={1246} />
      <Onde f={f} at={74} x={540} y={1246} c={K.vert} />
      <div style={{ position: 'absolute', left: 170, top: 1380, width: 740, height: 106, borderRadius: 53, background: '#E3F3EA', color: K.vert, fontFamily: 'Outfit', fontWeight: 800, fontSize: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: ok, transform: `scale(${0.6 + 0.4 * ok})` }}>✓ Signé par M. et Mme Martin</div>
      <Svg><rect x={540 - ligne * 540} y={960 - plein * 960} width={ligne * 1080} height={10 + plein * 1920} fill={K.encre} /></Svg>
    </Full>
  );
};

// 6. « Et s'il ne répond pas ? » → le robot de relance.
const S6: React.FC<{ d: number; t: number }> = ({ d, t }) => {
  const f = useCurrentFrame();
  const devis = spr(f, 2, { damping: 13 }), robot = spr(f, t - 4, { damping: 12 });
  const jours = 1 + Math.floor(lerp(f, 8, t - 6, 0, 2.99, E.lin));
  const actif = f >= t + 14, rythme = spr(f, t + 22, { damping: 13 });
  const avion = lerp(f, t + 44, t + 78, 0, 1, E.in), envoye = f >= t + 56;
  const bouton = (on: boolean) => (
    <div style={{ width: 120, height: 68, borderRadius: 34, background: on ? K.bleu : '#C9D1E3', position: 'relative', flex: 'none' }}>
      <div style={{ position: 'absolute', top: 6, left: on ? 58 : 6, width: 56, height: 56, borderRadius: 28, background: K.blanc }} />
    </div>
  );
  return (
    <Full style={{ background: K.encre }}>
      <Carte style={{ left: 60, top: 690, width: 960, height: 170, padding: '0 36px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxSizing: 'border-box', opacity: devis, transform: `scale(${0.85 + 0.15 * devis})` }}>
        <div>
          <div style={{ fontSize: 40, fontWeight: 900 }}>M. Haddad · 690,00 €</div>
          <div style={{ fontSize: 31, fontWeight: 700, color: envoye ? K.vert : '#C2410C' }}>{envoye ? '🤖 1 relance envoyée' : `⏳ Envoyé il y a ${jours} j · pas de réponse`}</div>
        </div>
      </Carte>
      <Carte style={{ left: 60, top: 900, width: 960, padding: '36px 36px', boxSizing: 'border-box', opacity: robot, transform: `translateY(${(1 - robot) * 140}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
          <div>
            <div style={{ fontSize: 46, fontWeight: 900 }}>🤖 Robot de relance</div>
            <div style={{ fontSize: 30, fontWeight: 700, color: K.gris, marginTop: 4 }}>Il renvoie le devis par e-mail</div>
          </div>
          {bouton(actif)}
        </div>
        <div style={{ marginTop: 26, height: 96 * rythme, overflow: 'hidden', opacity: rythme }}>
          <div style={{ height: 92, borderRadius: 22, border: `3px solid ${K.ligne}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 30px', fontSize: 36, fontWeight: 800 }}>
            <span>Tous les 3 jours</span><span style={{ color: K.gris }}>▾</span>
          </div>
        </div>
      </Carte>
      <Doigt f={f} at={t + 14} x={900} y={980} />
      <Onde f={f} at={t + 14} x={900} y={980} c="#8FA6FF" />
      {avion > 0 && avion < 1 && <div style={{ position: 'absolute', left: 520 + avion * 420, top: 1000 - avion * 520, fontSize: 96, transform: `rotate(${-20 + avion * 10}deg)` }}>✉️</div>}
      {[...Array(66)].map((_, k) => {
        const c = k % 6, r = Math.floor(k / 6), p = lerp(f, d - 24 + (c + r) * 0.8, d - 14 + (c + r) * 0.8, 0, 1, E.inOut);
        return p > 0 ? <div key={k} style={{ position: 'absolute', left: c * 180, top: r * 180, width: 181, height: 181, background: K.ciel, transform: `scale(${p}) rotate(${(1 - p) * 90}deg)` }} /> : null;
      })}
    </Full>
  );
};

// 7. « Tout ça dans une seule appli ? » : les fonctions s'empilent.
const FONCTIONS = ['🎙 Dictée', '⚡ Chiffrage auto', '🧾 Tes tarifs', '📄 PDF pro', '✍️ Signature', '🤖 Relances auto', '📊 Suivi des devis', '🧰 Tous les métiers'];
const S7: React.FC<{ d: number }> = ({ d }) => {
  const f = useCurrentFrame();
  const reflet = lerp(f, 58, 92, -400, 1500, E.inOut);
  const w = lerp(f, d - 22, d, 0, 2400, E.inOut), h = lerp(f, d - 22, d, 0, 2400, E.in);
  return (
    <Full style={{ background: K.ciel }}>
      {FONCTIONS.map((t, k) => {
        const s = spr(f, 4 + k * 6, { damping: 11 }), c = k % 2, r = Math.floor(k / 2);
        return (
          <Carte key={k} style={{ left: 60 + c * 490, top: 690 + r * 168, width: 470, height: 144, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 800, opacity: Math.min(1, s), transform: `scale(${0.5 + 0.5 * s})`, overflow: 'hidden' }}>
            {t}
            <div style={{ position: 'absolute', top: -40, bottom: -40, width: 90, left: reflet - c * 490 - r * 60, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(143,166,255,0.35), rgba(255,255,255,0))', transform: 'skewX(-18deg)' }} />
          </Carte>
        );
      })}
      {w > 0 && <div style={{ position: 'absolute', left: 540 - w / 2, top: 1080 - Math.max(h, 60) / 2, width: w, height: Math.max(h, 60), borderRadius: 1200, background: K.bleu }} />}
    </Full>
  );
};

export const PubArtisans: React.FC = () => {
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
  const f = useCurrentFrame();
  const scenes: React.ReactNode[] = [
    <S1 d={S[1]} n={L[2].a} m={L[2].b} />, <S2 d={S[2] - S[1]} t={L[4].a - S[1]} />, <S3 d={S[3] - S[2]} />, <S4 d={S[4] - S[3]} />,
    <S5 d={S[5] - S[4]} />, <S6 d={S[6] - S[5]} t={L[9].a - S[5]} />, <S7 d={S[7] - S[6]} />, <Fin />,
  ];
  return (
    <AbsoluteFill style={{ background: K.encre }}>
      {pret && scenes.map((sc, i) => (
        <Sequence key={i} from={S[i]} durationInFrames={S[i + 1] - S[i]} premountFor={0}>{sc}</Sequence>
      ))}
      {pret && L.slice(0, 11).map((_, i) => <Bulle key={i} f={f} i={i} />)}
      <Grain />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(0,0,0,0.22) 100%)', pointerEvents: 'none' }} />
      <Audio src={staticFile('mix-artisans.wav')} />
    </AbsoluteFill>
  );
};
