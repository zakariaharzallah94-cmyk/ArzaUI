import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Outfit';
import { LottieEmoji } from './kit';
import {
  CHUNKS,
  CTA_FROM,
  DROP,
  HEIGHT,
  KEY,
  P,
  VIDEO_DURATION,
  WIDTH,
  coinAir,
  lerp,
  panAt,
  popAt,
  project,
  setAt,
  shotAt,
  springAt,
  warp,
  window01,
} from './timeline';

const { fontFamily } = loadFont('normal', { weights: ['700', '800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Motion design 2D (studio premium, Indigo Pop) : sous-titres mot par mot (mot-clé sur pastille), les deux choix
 * « je joue / je passe » (la plupart passent), le calcul « +2,50 € en moyenne », titre « AVERSION À LA PERTE » souligné
 * à la main, polaroïd Kahneman & Tversky, « gagner 20 € = perdre 10 € », emoji animés Noto, et la fin : « Et toi ? »,
 * 2 boutons, bannière, jauge. Les montants des pièces sont écrits dans les pièces 3D (ils tournent avec elles).
 */

const INK = '#1a1f3d';
const STROKE = 'rgba(8,12,34,0.6)';
const SHADOW = '0 10px 30px rgba(5,8,25,0.5)';
const GOLD = `linear-gradient(180deg, #ffe08a, ${P.accent})`;
export const BUTTONS: [string, string] = ['JE JOUE 🪙', 'JE PASSE ✋'];

/* -------------------------------------------------------------------------- */
/*  Ouverture : cercle qui s'ouvre sur la pièce qui tourne                        */
/* -------------------------------------------------------------------------- */

const CircleReveal: React.FC = () => {
  const vf = useCurrentFrame();
  if (vf > 10) return null;
  const r = lerp(vf, [0, 9], [30, 120]);
  const c = project(coinAir(0), 0);
  return <AbsoluteFill style={{ background: P.accent, WebkitMaskImage: `radial-gradient(circle at ${(c.x / WIDTH) * 100}% ${(c.y / HEIGHT) * 100}%, transparent ${r}%, black ${r + 0.4}%)` }} />;
};

/* -------------------------------------------------------------------------- */
/*  Sous-titres                                                                  */
/* -------------------------------------------------------------------------- */

type Chunk = (typeof CHUNKS)[number];

const Word: React.FC<{ w: string; key_: boolean; t: number; size: number }> = ({ w, key_, t, size }) => {
  const s = springAt(t + 1, 0, 6);
  const pill = key_ ? springAt(t + 1, 0, 5) : 0;
  const onPill = key_ && pill >= 0.97;
  return (
    <span
      style={{
        position: 'relative',
        isolation: 'isolate',
        display: 'inline-block',
        margin: '0 0.12em',
        opacity: Math.min(s * 2.5, 1),
        transform: `translateY(${(1 - s) * 28}px) scale(${0.82 + 0.18 * s})`,
        color: onPill ? INK : '#ffffff',
        WebkitTextStroke: onPill ? undefined : `${Math.round(size / 11)}px ${STROKE}`,
        paintOrder: 'stroke fill',
        textShadow: onPill ? 'none' : SHADOW,
      }}
    >
      {key_ ? (
        <span
          style={{
            position: 'absolute',
            left: '-0.16em',
            right: '-0.16em',
            top: '0.06em',
            bottom: '0.02em',
            borderRadius: '0.28em',
            background: GOLD,
            transform: `scaleX(${0.55 + 0.45 * pill}) rotate(-2deg)`,
            opacity: Math.min(pill * 3, 1),
            transformOrigin: 'left center',
            zIndex: -1,
            boxShadow: '0 12px 28px rgba(5,8,25,0.4)',
          }}
        />
      ) : null}
      {w}
    </span>
  );
};

const words = (text: string) => {
  const raw = text
    .replace(/👇/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({ w: w.replace(/\*/g, ''), key_: w.includes('*') }))
    .filter((x) => !/^[.,:;…!?]+$/.test(x.w));
  const out: { w: string; key_: boolean }[] = [];
  for (const x of raw) {
    const prev = out[out.length - 1];
    if (prev && prev.key_ && x.key_) prev.w += ' ' + x.w;
    else out.push({ ...x });
  }
  const last = out[out.length - 1];
  if (last) last.w = last.w.replace(/[.,:;…]+$/, '');
  return out;
};

const Caption: React.FC<{ c: Chunk; vf: number }> = ({ c, vf }) => {
  const ws = words(c.text);
  const longest = Math.max(...ws.map((x) => x.w.length));
  const size = Math.min(116, Math.floor(960 / (longest * 0.66)));
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 285, paddingLeft: 40, paddingRight: 40 }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: size, lineHeight: 1.08, letterSpacing: -1, textAlign: 'center', textTransform: 'uppercase', textWrap: 'balance' } as React.CSSProperties}>
        {ws.map((x, i) => (
          <Word key={i} w={x.w} key_={x.key_} t={vf - c.from - i * 2} size={size} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** « Et toi ? » : grand titre + question, mot-clé sur pastille, 👇 qui rebondit. */
const CtaCaption: React.FC<{ c: Chunk; vf: number }> = ({ c, vf }) => {
  const t = vf - c.from;
  const s1 = popAt(t, 0, 14);
  const s2 = springAt(t, 6, 10);
  const pill = springAt(t, 12, 10);
  const body = c.text.replace(/👇/g, '').replace(/^ET TOI\s*\?\s*/, '').trim();
  const m = body.match(/^(.*)\*([^*]+)\*\s*$/);
  let line = (m ? m[1] : body).replace(/\*/g, '').trim().replace(/,\s+/, ',\n');
  let kw = m ? m[2].trim() : '';
  const tail = line.match(/\s(OU|ET|DE|LE|LA|UN|UNE)$/);
  if (kw && tail) {
    line = line.slice(0, -tail[0].length);
    kw = `${tail[1]} ${kw}`;
  }
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 200, fontFamily, textAlign: 'center' }}>
      <div style={{ fontSize: 132, fontWeight: 900, color: '#fff', letterSpacing: -2, transform: `scale(${0.6 + 0.4 * s1})`, opacity: Math.min(s1 * 2, 1), WebkitTextStroke: `11px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW }}>ET TOI ?</div>
      <div style={{ marginTop: 6, fontSize: 62, fontWeight: 900, color: '#fff', opacity: s2, transform: `translateY(${(1 - s2) * 20}px)`, WebkitTextStroke: `6px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, padding: '0 60px', whiteSpace: 'pre-line' }}>{line}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10 }}>
        {kw ? (
          <div style={{ position: 'relative', isolation: 'isolate', fontSize: 58, fontWeight: 900, color: INK, padding: '2px 22px', opacity: Math.min(pill * 2, 1), whiteSpace: 'nowrap' }}>
            <span style={{ position: 'absolute', inset: 0, borderRadius: 18, background: GOLD, transform: `scaleX(${pill}) rotate(-1.5deg)`, transformOrigin: 'left center', zIndex: -1, boxShadow: '0 12px 28px rgba(5,8,25,0.4)' }} />
            {kw}
          </div>
        ) : null}
        <div style={{ fontSize: 62, opacity: pill, transform: `translateY(${Math.abs(Math.sin(t * 0.18)) * 10}px)` }}>👇</div>
      </div>
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const vf = useCurrentFrame();
  const c = CHUNKS.find((k) => vf >= k.from && vf < k.to);
  if (!c) return null;
  if (c.text.includes('AVERSION') && warp(vf) >= KEY.aversion + 12) return null;
  return c.kind === 'cta' ? <CtaCaption c={c} vf={vf} /> : <Caption c={c} vf={vf} />;
};

/* -------------------------------------------------------------------------- */
/*  Éléments accrochés au décor 3D                                               */
/* -------------------------------------------------------------------------- */

/** Pastille d'information (verre blanc, liseré coloré). */
const Chip: React.FC<{ children: React.ReactNode; color: string; s: number; size?: number; dark?: boolean }> = ({ children, color, s, size = 50, dark }) => {
  if (s < 0.01) return null;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 26px',
        borderRadius: 40,
        background: dark ? 'rgba(12,16,40,0.82)' : 'rgba(255,255,255,0.94)',
        border: `4px solid ${color}`,
        boxShadow: '0 14px 32px rgba(5,8,25,0.45)',
        transform: `scale(${0.6 + 0.4 * s})`,
        opacity: Math.min(s * 2, 1),
        fontFamily,
        fontWeight: 900,
        fontSize: size,
        color: dark ? '#ffffff' : INK,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </div>
  );
};

const Emoji: React.FC<{ code: string; s: number; size?: number }> = ({ code, s, size = 190 }) =>
  s > 0.01 ? (
    <div style={{ transform: `scale(${0.3 + 0.7 * s})`, opacity: Math.min(s * 2, 1) }}>
      <LottieEmoji code={code} size={size} />
    </div>
  ) : null;

/** Tracé à la main (SVG) : le trait se dessine de 0 à 1. */
const Drawn: React.FC<{ d: string; w: number; h: number; p: number; color?: string; stroke?: number }> = ({ d, w, h, p, color = '#ffd166', stroke = 16 }) => (
  <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible', filter: 'drop-shadow(0 8px 14px rgba(5,8,25,0.45))' }}>
    <path d={d} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(Math.max(p, 0), 1)} />
  </svg>
);

const At: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)' }}>{children}</div>
);
/** Garde un point dans la zone libre (sous les sous-titres, au-dessus de la légende TikTok). */
const safe = (x: number, y: number, half = 140) => ({ x: Math.min(Math.max(x, half + 36), WIDTH - half - 130), y: Math.min(Math.max(y, HEIGHT * 0.3), HEIGHT * 0.74) });

const GREEN = '#0c8a5e';
const RED = '#ff4d5e';

const Attached: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  const els: React.ReactNode[] = [];
  if (setAt(vf) === 'cta') return null;

  // 1. « TU JOUES ? » : les deux choix sous son visage ; « JE PASSE » s'allume (la plupart refusent)
  const ask = window01(f, KEY.dix + 3, KEY.dix + 9, KEY.refusent - 12, KEY.refusent - 6);
  if (ask > 0.01) {
    const pick = springAt(f, KEY.joues + 6, 8);
    els.push(
      <div key="ask" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.635, display: 'flex', justifyContent: 'center', gap: 24, opacity: Math.min(ask * 2, 1) }}>
        <div style={{ opacity: 1 - 0.6 * pick, transform: `scale(${1 - 0.1 * pick})` }}>
          <Chip color={P.accent2} s={popAt(f, KEY.dix + 3, 12)} size={46}>🪙 JE JOUE</Chip>
        </div>
        <div style={{ transform: `scale(${1 + 0.14 * pick})` }}>
          <Chip color={RED} s={popAt(f, KEY.dix + 7, 12)} size={46} dark={pick > 0.5}>✋ JE PASSE</Chip>
        </div>
      </div>,
    );
  }

  // 2. Le calcul : le pari est gagnant (+2,50 € en moyenne), à gauche de son visage
  const math = window01(f, KEY.gagnant - 6, KEY.gagnant, KEY.c3 - 4, KEY.c3);
  if (math > 0.01 && shot === 'math') {
    const s = popAt(f, KEY.gagnant - 6, 14);
    els.push(
      <div key="math" style={{ position: 'absolute', left: 64, top: HEIGHT * 0.5, padding: '16px 30px 18px', borderRadius: 30, background: 'rgba(255,255,255,0.95)', border: `5px solid ${P.accent2}`, boxShadow: '0 18px 40px rgba(5,8,25,0.5)', fontFamily, textAlign: 'center', transform: `rotate(-4deg) scale(${0.55 + 0.45 * s})`, transformOrigin: 'left center', opacity: Math.min(math * 2, 1) }}>
        <div style={{ fontSize: 30, fontWeight: 800, color: '#5a5f86', letterSpacing: 1 }}>EN MOYENNE</div>
        <div style={{ fontSize: 100, fontWeight: 900, color: GREEN, lineHeight: 1.02, letterSpacing: -2 }}>+2,50 €</div>
        <div style={{ fontSize: 38, fontWeight: 800, color: INK, opacity: 0.8 }}>½ × 15 € − ½ × 10 €</div>
      </div>,
    );
  }

  // 3. Titre « AVERSION À LA PERTE » (zone 70 %), soulignement tracé à la main
  const title = window01(f, KEY.aversion + 12, KEY.aversion + 18, KEY.kahneman - 6, KEY.kahneman);
  if (title > 0.01) {
    const rise = springAt(f, KEY.aversion + 12, 12);
    els.push(
      <div key="title" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.7, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(title * 2, 1) }}>
        <div style={{ overflow: 'hidden', padding: '0 20px' }}>
          <div style={{ transform: `translateY(${(1 - rise) * 110}%)`, fontFamily, fontWeight: 900, fontSize: 88, color: '#ffffff', letterSpacing: -2, WebkitTextStroke: `9px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, whiteSpace: 'nowrap' }}>AVERSION À LA PERTE</div>
        </div>
        <Drawn w={760} h={50} p={lerp(f, [KEY.aversion + 18, KEY.aversion + 30], [0, 1])} stroke={16} color={RED} d="M 20 30 C 220 10, 520 44, 740 18" />
      </div>,
    );
  }

  // 4. Polaroïd Kahneman & Tversky
  const pol = window01(f, KEY.kahneman - 2, KEY.kahneman + 8, KEY.risquer - 8, KEY.risquer - 2);
  if (pol > 0.01 && shot === 'polaroid') {
    const s = popAt(f, KEY.kahneman - 2, 14);
    const right = false;
    els.push(
      <div key="pol" style={{ position: 'absolute', left: right ? undefined : 56, right: right ? 150 : undefined, top: HEIGHT * (right ? 0.3 : 0.6), width: 330, padding: '16px 16px 18px', background: '#fffdf6', borderRadius: 8, boxShadow: '0 22px 44px rgba(5,8,25,0.5)', transform: `rotate(${right ? 4 : -5}deg) scale(${0.6 + 0.4 * s})`, transformOrigin: right ? 'right top' : 'left top', opacity: Math.min(pol * 2, 1), fontFamily, textAlign: 'center' }}>
        <div style={{ height: 150, borderRadius: 4, background: 'linear-gradient(160deg, #3c2f9e, #1d1660)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 92 }}>⚖️</div>
        <div style={{ marginTop: 10, fontSize: 30, fontWeight: 900, color: INK, lineHeight: 1.1 }}>KAHNEMAN &amp; TVERSKY</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#e0483a' }}>1979</div>
      </div>,
    );
  }

  // 5. « GAGNER 20 € = PERDRE 10 € » quand la 2e pièce rééquilibre la balance
  const eq = window01(f, KEY.vingt - 8, KEY.vingt - 2, KEY.c6 - 4, KEY.c6);
  if (eq > 0.01 && shot === 'level') {
    const s = popAt(f, KEY.vingt - 8, 14);
    const pill = (txt: string, c: string) => <div style={{ padding: '8px 22px', borderRadius: 40, background: c, color: '#ffffff', fontWeight: 900, fontSize: 50, whiteSpace: 'nowrap', boxShadow: '0 12px 26px rgba(5,8,25,0.4)' }}>{txt}</div>;
    els.push(
      <div key="eq" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.69, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, fontFamily, opacity: Math.min(eq * 2, 1), transform: `scale(${0.6 + 0.4 * s})` }}>
        {pill('GAGNER 20 €', GREEN)}
        <div style={{ fontSize: 76, fontWeight: 900, color: '#ffffff', WebkitTextStroke: `7px ${STROKE}`, paintOrder: 'stroke fill' }}>=</div>
        {pill('PERDRE 10 €', '#d81e3a')}
      </div>,
    );
  }

  // 6. 🤔 quand il réfléchit (sur l'épaule, loin du visage)
  const hm = window01(f, KEY.c6 + 4, KEY.c6 + 10, KEY.demande - 4, KEY.demande);
  if (hm > 0.01 && shot === 'think') {
    els.push(<At key="think" x={WIDTH * 0.77} y={HEIGHT * 0.69}><Emoji code="1f914" s={popAt(f, KEY.c6 + 4, 14) * hm} size={170} /></At>);
  }

  // 7. ✨ côté gains quand le poids de la peur s'envole
  const win = window01(f, DROP.lift + 8, DROP.lift + 14, KEY.cta - 6, KEY.cta);
  if (win > 0.01 && shot === 'lift') {
    const p = project(panAt(-1, f), vf);
    const c = safe(p.x - 40, p.y - 200, 100);
    els.push(<At key="spark" x={c.x} y={c.y}><Emoji code="2728" s={popAt(f, DROP.lift + 8, 14) * win} size={170} /></At>);
  }
  return <AbsoluteFill>{els}</AbsoluteFill>;
};

const Buttons: React.FC = () => {
  const vf = useCurrentFrame();
  const t = vf - CTA_FROM;
  if (t < 14) return null;
  const b1 = popAt(t, 16, 14);
  const b2 = popAt(t, 22, 14);
  const ban = springAt(t, 32, 14);
  const shine = ((t - 32) * 1.8) % 160;
  const btn = (n: string, label: string, s: number, primary: boolean) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 26px 16px 16px', borderRadius: 50, background: primary ? GOLD : '#ffffff', boxShadow: '0 16px 34px rgba(5,8,25,0.45)', transform: `scale(${0.4 + 0.6 * s})`, opacity: Math.min(s * 2, 1), fontFamily, fontWeight: 900, fontSize: 38, color: INK, whiteSpace: 'nowrap' }}>
      <div style={{ width: 60, height: 60, borderRadius: 32, background: INK, color: primary ? P.accent : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>{n}</div>
      {label}
    </div>
  );
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1135 }}>
      <div style={{ display: 'flex', gap: 20 }}>
        {btn('1', BUTTONS[0], b1, true)}
        {btn('2', BUTTONS[1], b2, false)}
      </div>
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          marginTop: 26,
          padding: '16px 30px',
          borderRadius: 20,
          background: 'linear-gradient(90deg, #e8487f, #ff7a3d)',
          boxShadow: '0 16px 40px rgba(5,8,25,0.5)',
          fontFamily,
          fontWeight: 900,
          fontSize: 36,
          color: '#ffffff',
          letterSpacing: 0.4,
          whiteSpace: 'nowrap',
          opacity: ban,
          transform: `translateY(${(1 - ban) * 24}px) scale(${0.85 + 0.15 * ban})`,
          textShadow: '0 3px 10px rgba(80,20,60,0.35)',
        }}
      >
        ABONNE-TOI POUR PIRATER TON CERVEAU 🧠
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${shine - 40}%`, width: '22%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent)', transform: 'skewX(-20deg)' }} />
      </div>
    </AbsoluteFill>
  );
};

const Gauge: React.FC<{ subs: number }> = ({ subs }) => {
  const vf = useCurrentFrame();
  const from = CTA_FROM + 30;
  const pressAt = VIDEO_DURATION - 40;
  const t = vf - from;
  if (t < 0) return null;
  const s = springAt(t, 0, 16);
  const fill = lerp(vf, [from + 8, from + 40], [0, subs / 1000]);
  const press = springAt(vf, pressAt, 8) * (1 - springAt(vf, pressAt + 6, 8));
  const done = vf >= pressAt + 5;
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 120, fontFamily }}>
      <div style={{ width: 860, padding: '26px 36px', borderRadius: 36, background: 'rgba(255,255,255,0.13)', border: '2px solid rgba(255,255,255,0.22)', boxShadow: '0 30px 60px rgba(5,8,25,0.5)', backdropFilter: 'blur(18px)', transform: `translateY(${(1 - s) * 80}px)`, opacity: s }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', color: '#ffffff' }}>
          <span style={{ fontSize: 36, fontWeight: 900, letterSpacing: 2 }}>
            ROAD TO <span style={{ color: P.accent }}>1000</span>
          </span>
          <span style={{ fontSize: 34, fontWeight: 800 }}>
            {Math.round(fill * 1000) + (done ? 1 : 0)}
            <span style={{ opacity: 0.6 }}> / 1000</span>
          </span>
        </div>
        <div style={{ marginTop: 16, height: 22, borderRadius: 11, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
          <div style={{ width: `${fill * 100}%`, height: '100%', borderRadius: 11, background: `linear-gradient(90deg, ${P.accent}, ${P.accent2})` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
          <div style={{ padding: '14px 46px', borderRadius: 40, background: done ? 'transparent' : GOLD, border: `3px solid ${P.accent}`, color: done ? '#ffffff' : INK, fontSize: 34, fontWeight: 900, letterSpacing: 1, transform: `scale(${1 - 0.1 * press})` }}>
            {done ? '✓ ABONNÉ' : "S'ABONNER"}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Overlay: React.FC<{ subscribers: number }> = ({ subscribers }) => (
  <AbsoluteFill>
    <Attached />
    <Buttons />
    <Gauge subs={subscribers} />
    <Captions />
    <CircleReveal />
  </AbsoluteFill>
);
