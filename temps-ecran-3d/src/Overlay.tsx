import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import { CHUNKS, END_OF_SHOTS, FPS, LINES, VChunk } from './timeline';

// Rendu par couches (3d, overlay) : Montserrat installée sur la machine, rien à télécharger. Le navigateur
// « headless shell », seul à rendre sans images en mosaïque, ne fait pas confiance au proxy HTTPS de la machine.
const { fontFamily } = ['3d', 'overlay'].includes(process.env.REMOTION_LAYER ?? '')
  ? { fontFamily: 'Montserrat' }
  : loadFont('normal', { weights: ['800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Couche 2D de « Temps d'écran » : sous-titres mot par mot (1 à 3 mots, MAJUSCULES, contour noir, mot-clé en jaune),
 * léger éclair d'ouverture, pastille « TOI » du spectateur sur « combien ? » (chiffres qui défilent) et fondu au noir.
 */

const KEY = '#FFE033';
const STROKE = '#0b0b14';
const SHADOW = '0 8px 28px rgba(10,8,30,0.55)';

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const pop = (f: number, dur = 5) => (f < 0 ? 0 : spring({ frame: f, fps: FPS, config: { damping: 200 }, durationInFrames: dur }));

/* -------------------------------------------------------------------------- */
/*  Groupes de sous-titres                                                      */
/* -------------------------------------------------------------------------- */

const SPLIT: Record<string, number[]> = {};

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

const HIDE = new Set<string>([]);

const Captions: React.FC<{ vf: number }> = ({ vf }) => {
  const c = CAPS.find((k) => vf >= k.from && vf < k.to);
  if (!c || HIDE.has(c.line)) return null;
  return <Caption c={c} vf={vf} />;
};

/* -------------------------------------------------------------------------- */
/*  Ouverture : un éclair très doux sur la bouche (« Promis. »), sans image noire : */
/*  la 1re image sert de couverture TikTok et doit déjà montrer le visage.          */
/* -------------------------------------------------------------------------- */

const Opening: React.FC<{ vf: number }> = ({ vf }) => {
  if (vf > 6) return null;
  const flash = interpolate(vf, [0, 5], [0.28, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #fff6e8 45%, #ffe9f2 100%)', opacity: flash }} />;
};

/* -------------------------------------------------------------------------- */
/*  Fin (E13) : « Et toi… le tien, il affiche combien ? » → la pastille du        */
/*  spectateur : « TOI », chiffres qui défilent comme une machine à sous.          */
/* -------------------------------------------------------------------------- */
const ViewerCounter: React.FC<{ vf: number }> = ({ vf }) => {
  const a = LINES.n6.words[LINES.n6.words.length - 1].from - 2; // sur « COMBIEN »
  if (vf < a) return null;
  const s = pop(vf - a, 7);
  const roll = (k: number) => {
    const x = Math.sin((Math.floor(vf / 2) + 1) * (12.9898 + k * 7.13)) * 43758.5453;
    return Math.floor((x - Math.floor(x)) * 10);
  };
  const glow = 0.5 + 0.5 * Math.sin(vf * 0.5);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-start', paddingTop: 1150 }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * s})`, opacity: clamp01(s * 2), display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div
          style={{
            fontFamily,
            fontWeight: 900,
            fontSize: 54,
            letterSpacing: 4,
            color: '#fff',
            background: '#191427',
            padding: '6px 26px 8px',
            borderRadius: 999,
            marginBottom: -14,
            zIndex: 2,
            boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
          }}
        >
          TOI
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 26,
            padding: '26px 54px 30px 40px',
            borderRadius: 999,
            border: '9px solid #fff',
            background: 'linear-gradient(180deg, #ff5b73 0%, #f2304f 55%, #d81f42 100%)',
            boxShadow: `0 0 ${40 + 40 * glow}px rgba(255,43,74,${0.45 + 0.3 * glow}), 0 24px 50px rgba(20,5,20,0.5)`,
            fontFamily,
            fontWeight: 900,
            fontSize: 132,
            color: '#fff',
            lineHeight: 1,
          }}
        >
          <div style={{ width: 58, height: 104, border: '11px solid #fff', borderRadius: 16, position: 'relative', boxSizing: 'border-box' }}>
            <div style={{ position: 'absolute', left: '50%', bottom: 7, width: 12, height: 12, marginLeft: -6, borderRadius: 6, background: '#fff' }} />
          </div>
          <span style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
            {roll(1)}
            {roll(2)} h {roll(3) % 6}
            {roll(4)}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
/* -------------------------------------------------------------------------- */
/*  Fin : fondu au noir (clin d'œil, puis noir)                                  */
/* -------------------------------------------------------------------------- */

export const FADE_FROM = END_OF_SHOTS - 12;

const FadeOut: React.FC<{ vf: number }> = ({ vf }) => {
  if (vf < FADE_FROM) return null;
  return <AbsoluteFill style={{ background: '#000', opacity: interpolate(vf, [FADE_FROM, END_OF_SHOTS], [0, 1], { extrapolateRight: 'clamp' }) }} />;
};

export const Overlay: React.FC = () => {
  const vf = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Opening vf={vf} />
      <ViewerCounter vf={vf} />
      <Captions vf={vf} />
      <FadeOut vf={vf} />
    </AbsoluteFill>
  );
};
