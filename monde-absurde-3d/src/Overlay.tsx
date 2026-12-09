import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import { CHUNKS, END_OF_SHOTS, FPS, LINES, VChunk, startOf } from './timeline';

const { fontFamily } = loadFont('normal', { weights: ['800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Couche 2D de « Monde absurde » : sous-titres mot par mot (1 à 3 mots, MAJUSCULES, contour noir, mot-clé en jaune),
 * ouverture noir → éclair, titre du plan 14 (« Alors les gens se sont adaptés. », mot à mot sur la voix),
 * tampons du plan 43 (« 0 MENSONGE. » / « JAMAIS. ») et fondu au noir de la fin (le brief finit sur du noir).
 */

const KEY = '#FFE033';
const STROKE = '#0b0b14';
const SHADOW = '0 8px 28px rgba(10,8,30,0.55)';

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const pop = (f: number, dur = 5) => (f < 0 ? 0 : spring({ frame: f, fps: FPS, config: { damping: 200 }, durationInFrames: dur }));

/* -------------------------------------------------------------------------- */
/*  Groupes de sous-titres                                                      */
/* -------------------------------------------------------------------------- */

/* Découpage revu à la main (nombre de mots par groupe) : jamais un petit mot seul en fin de groupe
 * (« … DU » / « MONDE »), le mot-clé avec ses voisins naturels. Les autres répliques gardent les groupes de plan.py. */
const SPLIT: Record<string, number[]> = {
  n6: [3, 2, 2], // ET LE PLUS / GROS MENSONGE / DU MONDE…
  n8: [2, 2, 2], // LES POLITICIENS ? / PLUS PERSONNE / LES VOIT.
  n11: [3, 2, 2, 2], // SUR LES APPLIS, / LA TAILLE, / ÇA VEUT / TOUT DIRE.
  n12: [2, 3, 2], // LES MENTEURS / ONT DÛ TROUVER / D'AUTRES TRANSPORTS.
  n13: [2, 3, 2, 2, 1, 2], // ET PUIS / IL Y A / LE JOUR / LE PLUS / DANGEREUX / DE L'ANNÉE.
  r1: [2, 1, 3, 3], // « LES AUTORITÉS / DEMANDENT / DE NE PLUS / FAIRE DE BLAGUES. »
  n18: [1, 3], // GÉRARD / A JAMAIS MENTI…
};

type Cap = { from: number; to: number; line: string; words: { w: string; key: boolean; at: number }[]; chained?: boolean };

const CAPS: Cap[] = (() => {
  const ids = (CHUNKS as VChunk[]).map((c) => c.line).filter((id, i, a) => a.indexOf(id) === i);
  const lineFrom = ids.map((id) => LINES[id].from);
  const out: Cap[] = [];
  ids.forEach((id, li) => {
    const split = SPLIT[id];
    if (!split) {
      (CHUNKS as VChunk[]).filter((c) => c.line === id).forEach((c) => out.push({ from: c.from, to: c.to, line: id, words: c.words }));
      return;
    }
    const ws = LINES[id].words;
    if (split.reduce((a, b) => a + b, 0) !== ws.length) throw new Error(`SPLIT ${id} : ${ws.length} mots`);
    const nextLine = li + 1 < ids.length ? lineFrom[li + 1] : END_OF_SHOTS;
    let k = 0;
    split.forEach((n, gi) => {
      const g = ws.slice(k, k + n);
      k += n;
      const from = g[0].from - 1;
      const to = gi + 1 < split.length ? ws[k].from - 1 : Math.min(g[g.length - 1].to + 9, nextLine - 2);
      out.push({ from, to: Math.max(to, from + 10), line: id, words: g.map((w) => ({ w: w.w, key: w.key, at: w.from - from })) });
    });
  });
  out.sort((a, b) => a.from - b.from);
  for (let i = 0; i + 1 < out.length; i++) {
    out[i].to = Math.min(out[i].to, out[i + 1].from);
    /* Groupe suivant collé : on remplace sans fondu (sinon une image à demi transparente entre deux groupes). */
    out[i].chained = out[i + 1].from - out[i].to <= 1;
  }
  return out;
})();

const clean = (w: string) => w.replace(/[.,:;]+(?=\s*»?$)/, '').replace(/\s+/g, ' ');

const Word: React.FC<{ w: string; isKey: boolean; t: number; size: number }> = ({ w, isKey, t, size }) => {
  const s = pop(t + 1);
  return (
    <span
      style={{
        display: 'inline-block',
        margin: '0 0.13em',
        opacity: clamp01(s * 2.5),
        transform: `translateY(${(1 - s) * 24}px) scale(${1.32 - 0.32 * s})`,
        color: isKey ? KEY : '#ffffff',
        WebkitTextStroke: `${Math.max(Math.round(size / 8.5), 7)}px ${STROKE}`,
        paintOrder: 'stroke fill',
        textShadow: SHADOW,
        whiteSpace: 'nowrap',
      }}
    >
      {w}
    </span>
  );
};

const Caption: React.FC<{ c: Cap; vf: number }> = ({ c, vf }) => {
  const ws = c.words.map((x) => ({ ...x, w: clean(x.w) }));
  const longest = Math.max(...ws.map((x) => x.w.length));
  const total = ws.map((x) => x.w).join(' ').length;
  const oneLine = total <= 15 ? Math.max(84, Math.floor(980 / (total * 0.74))) : 999;
  const size = Math.min(118, Math.floor(980 / (longest * 0.76)), oneLine);
  const out = c.chained ? 1 : clamp01((c.to - vf) / 2);
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 282, paddingLeft: 44, paddingRight: 44 }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: size, lineHeight: 1.06, letterSpacing: -1, textAlign: 'center', textTransform: 'uppercase', textWrap: 'balance', opacity: out } as React.CSSProperties}>
        {ws.map((x, i) => (
          <Word key={i} w={x.w} isKey={x.key} t={vf - c.from - x.at} size={size} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* Le titre du plan 14 reprend la réplique n7 : pas de sous-titre en double. */
const HIDE = new Set(['n7']);

const Captions: React.FC<{ vf: number }> = ({ vf }) => {
  const c = CAPS.find((k) => vf >= k.from && vf < k.to);
  if (!c || HIDE.has(c.line)) return null;
  return <Caption c={c} vf={vf} />;
};

/* -------------------------------------------------------------------------- */
/*  Ouverture : noir, puis un éclair doux qui découvre la bouche (« Promis. »)   */
/* -------------------------------------------------------------------------- */

const Opening: React.FC<{ vf: number }> = ({ vf }) => {
  if (vf > 8) return null;
  const black = vf < 2 ? 1 : 0;
  const flash = interpolate(vf, [2, 3, 8], [0.85, 0.6, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <>
      <AbsoluteFill style={{ background: '#000', opacity: black }} />
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #fff6e8 45%, #ffe9f2 100%)', opacity: black ? 0 : flash }} />
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Plan 14 : « ALORS LES GENS / SE SONT ADAPTÉS. », mot à mot sur la voix        */
/* -------------------------------------------------------------------------- */

const TitleP14: React.FC<{ vf: number }> = ({ vf }) => {
  const a = startOf('P14');
  const end = startOf('P15') + 8;
  if (vf < a || vf >= end + 6) return null;
  const ws = LINES.n7.words;
  const enter = pop(vf - a, 7);
  const exit = clamp01((end + 6 - vf) / 6);
  const card = (
    <div
      style={{
        padding: '30px 46px 36px',
        borderRadius: 40,
        background: 'linear-gradient(160deg, rgba(92,62,190,0.92), rgba(60,40,140,0.92))',
        boxShadow: '0 26px 60px rgba(30,15,80,0.45)',
        transform: `scale(${(0.86 + 0.14 * enter) * (0.9 + 0.1 * exit)}) rotate(-2deg)`,
        opacity: clamp01(enter * 2) * exit,
        textAlign: 'center',
        fontFamily,
        fontWeight: 900,
        fontSize: 104,
        lineHeight: 1.05,
        letterSpacing: -1,
        textTransform: 'uppercase',
      }}
    >
      {[ws.slice(0, 3), ws.slice(3)].map((line, li) => (
        <div key={li} style={{ whiteSpace: 'nowrap' }}>
          {line.map((w, i) => {
            const s = pop(vf - w.from + 1);
            return (
              <span key={i} style={{ display: 'inline-block', margin: '0 0.12em', color: w.key ? KEY : '#fff', opacity: clamp01(s * 2.5), transform: `translateY(${(1 - s) * 26}px) scale(${1.3 - 0.3 * s})`, textShadow: '0 6px 18px rgba(20,10,60,0.5)' }}>
                {clean(w.w)}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
  return <AbsoluteFill style={{ alignItems: 'center', paddingTop: 300 }}>{card}</AbsoluteFill>;
};

/* -------------------------------------------------------------------------- */
/*  Plan 43 : tampons « 0 MENSONGE. » puis « JAMAIS. » sur le trench              */
/* -------------------------------------------------------------------------- */

export const STAMP_AT = [startOf('P43') + 2, startOf('P43') + 19];

const Stamp: React.FC<{ text: string; t: number; rot: number; size: number }> = ({ text, t, rot, size }) => {
  if (t < 0) return null;
  const s = pop(t, 6);
  const sc = interpolate(s, [0, 1], [1.9, 1]);
  return (
    <div
      style={{
        display: 'inline-block',
        padding: '8px 30px 12px',
        border: `10px solid #e8283a`,
        borderRadius: 22,
        background: 'rgba(255,248,236,0.9)',
        color: '#e8283a',
        fontFamily,
        fontWeight: 900,
        fontSize: size,
        letterSpacing: 1,
        textTransform: 'uppercase',
        transform: `rotate(${rot}deg) scale(${sc})`,
        opacity: clamp01(s * 3),
        boxShadow: '0 18px 40px rgba(60,20,20,0.35)',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

const StampsP43: React.FC<{ vf: number }> = ({ vf }) => {
  const a = startOf('P43');
  if (vf < a || vf >= startOf('P44')) return null;
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-start', paddingTop: 1130 }}>
      <Stamp text="0 MENSONGE." t={vf - STAMP_AT[0]} rot={-6} size={96} />
      <div style={{ height: 34 }} />
      <Stamp text="JAMAIS." t={vf - STAMP_AT[1]} rot={4} size={120} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  Fin : fondu au noir (clin d'œil, puis noir)                                  */
/* -------------------------------------------------------------------------- */

export const FADE_FROM = startOf('P56') + 33;

const FadeOut: React.FC<{ vf: number }> = ({ vf }) => {
  if (vf < FADE_FROM) return null;
  return <AbsoluteFill style={{ background: '#000', opacity: interpolate(vf, [FADE_FROM, END_OF_SHOTS], [0, 1], { extrapolateRight: 'clamp' }) }} />;
};

export const Overlay: React.FC = () => {
  const vf = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Opening vf={vf} />
      <TitleP14 vf={vf} />
      <StampsP43 vf={vf} />
      <Captions vf={vf} />
      <FadeOut vf={vf} />
    </AbsoluteFill>
  );
};
