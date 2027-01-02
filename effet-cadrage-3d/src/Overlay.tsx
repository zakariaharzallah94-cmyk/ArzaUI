import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Outfit';
import { LottieEmoji } from './kit';
import {
  BTN_L,
  CHUNKS,
  CTA_FROM,
  HEIGHT,
  HERO_HEAD,
  KEY,
  LAND,
  P,
  PRESS,
  TURN,
  VIDEO_DURATION,
  Vec3,
  W,
  WIDTH,
  boardWorld,
  lerp,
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
 * Motion design 2D (studio premium, Indigo Pop) : sous-titres mot par mot (mot-clé sur pastille), éclat menthe quand
 * il tape sur « SURVIE », ❓ quand le panneau tombe, titre « EFFET DE CADRAGE » souligné à la main, polaroïd
 * McNeil et al. (NEJM 1982, 424 médecins), 😬 « s'y font prendre », flèche tracée qui retourne le cadre, et la fin :
 * « Et toi ? », 2 boutons, bannière, jauge. Les étiquettes « 90 % SURVIE » / « 10 % MORTALITÉ » sont dans la 3D.
 */

const INK = '#1a1f3d';
const STROKE = 'rgba(8,12,34,0.6)';
const SHADOW = '0 10px 30px rgba(5,8,25,0.5)';
const GOLD = `linear-gradient(180deg, #ffe08a, ${P.accent})`;
export const BUTTONS: [string, string] = ['💚 SURVIE', "🤓 C'EST PAREIL"];

/* -------------------------------------------------------------------------- */
/*  Ouverture : cercle qui s'ouvre entre son visage et les deux boutons              */
/* -------------------------------------------------------------------------- */

const CircleReveal: React.FC = () => {
  const vf = useCurrentFrame();
  if (vf > 10) return null;
  const r = lerp(vf, [0, 9], [45, 120]);
  const c = project([0, 1.36, 0.5], 0);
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
  const total = ws.map((x) => x.w).join(' ').length;
  const oneLine = total <= 16 ? Math.max(88, Math.floor(960 / (total * 0.68))) : 999;
  const size = Math.min(116, Math.floor(960 / (longest * 0.66)), oneLine);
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

const TITLE_AT = W('c6', "l'effet");

const Captions: React.FC = () => {
  const vf = useCurrentFrame();
  const c = CHUNKS.find((k) => vf >= k.from && vf < k.to);
  if (!c) return null;
  // le titre « EFFET DE CADRAGE » remplace le sous-titre
  if (c.text.includes('CADRAGE') && c.sentence === 'c6' && warp(vf) >= TITLE_AT - 1) return null;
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

/** Bulle de pensée (verre blanc, petites bulles qui vont vers la tête : côté droit si side = 1). */
const Thought: React.FC<{ s: number; side: number; children: React.ReactNode; w?: number }> = ({ s, side, children, w = 330 }) =>
  s > 0.01 ? (
    <div style={{ position: 'relative', transform: `scale(${0.5 + 0.5 * s})`, opacity: Math.min(s * 2, 1) }}>
      <div style={{ width: w, padding: '18px 22px', borderRadius: 60, background: 'rgba(255,255,255,0.96)', border: `5px solid ${P.accent}`, boxShadow: '0 18px 40px rgba(5,8,25,0.5)', fontFamily, textAlign: 'center', color: INK }}>{children}</div>
      {[0, 1].map((k) => (
        <div key={k} style={{ position: 'absolute', [side > 0 ? 'right' : 'left']: -28 - k * 30, bottom: -18 - k * 26, width: 34 - k * 12, height: 34 - k * 12, borderRadius: 40, background: 'rgba(255,255,255,0.96)', border: `4px solid ${P.accent}` }} />
      ))}
    </div>
  ) : null;

/** Rayon projeté de la tête (pour poser un emoji ou une bulle à côté, jamais dessus). */
const headR = (vf: number) => {
  const h = project(HERO_HEAD, vf);
  return { h, r: Math.abs(project([HERO_HEAD[0], HERO_HEAD[1] + 0.25, HERO_HEAD[2]], vf).y - h.y) };
};

/** Emoji animé qui démarre à l'image « from » (un LottieEmoji seul joue depuis l'image 0 de la composition). */
const LateEmoji: React.FC<{ code: string; from: number; s: number; size: number }> = ({ code, from, s, size }) =>
  s > 0.01 ? (
    <div style={{ transform: `scale(${0.3 + 0.7 * s})`, opacity: Math.min(s * 2, 1), width: size, height: size }}>
      <Sequence from={from} layout="none">
        <LottieEmoji code={code} size={size} />
      </Sequence>
    </div>
  ) : null;

const PRESS_IN = PRESS + 1;

const Attached: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  const els: React.ReactNode[] = [];
  if (setAt(vf) === 'cta') return null;

  // 1. Éclat menthe quand la main tape sur « SURVIE » (rayons qui partent du bouton)
  const burst = lerp(f, [PRESS_IN, PRESS_IN + 12], [0, 1], null);
  if (shot === 'presse' && burst > 0 && burst < 1) {
    const b = project([BTN_L[0], BTN_L[1] + 0.07, BTN_L[2]], vf);
    const r0 = 70 + 150 * burst;
    const len = 70 * Math.sin(Math.PI * burst);
    els.push(
      <svg key="burst" width={WIDTH} height={HEIGHT} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        {Array.from({ length: 10 }, (_, k) => {
          const a = (k / 10) * Math.PI * 2 + 0.3;
          return (
            <line key={k} x1={b.x + Math.cos(a) * r0} y1={b.y + Math.sin(a) * r0} x2={b.x + Math.cos(a) * (r0 + len)} y2={b.y + Math.sin(a) * (r0 + len)} stroke={k % 2 ? '#ffffff' : '#5ff2c8'} strokeWidth={14} strokeLinecap="round" opacity={1 - burst * 0.6} />
          );
        })}
      </svg>,
    );
  }

  // 2. ❓ à côté de sa tête (côté panneau : à droite, il passerait sous les icônes TikTok)
  const qm = window01(f, LAND + 6, LAND + 12, KEY.c5 - 6, KEY.c5 - 2);
  if (qm > 0.01 && shot === 'chute') {
    const { h, r } = headR(vf);
    const c = safe(h.x - r - 60, h.y - 1.1 * r, 80);
    const k = popAt(f, LAND + 6, 14) * qm;
    // un grand « ? » dessiné (l'emoji animé ❓ démarrait en petite virgule rouge illisible)
    els.push(
      <At key="qm" x={c.x} y={c.y}>
        <div style={{ fontFamily, fontWeight: 900, fontSize: 210, lineHeight: 1, color: P.accent, WebkitTextStroke: `12px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, transform: `rotate(${-12 + 6 * Math.sin(f * 0.2)}deg) scale(${0.3 + 0.7 * k})`, opacity: Math.min(k * 2, 1) }}>?</div>
      </At>,
    );
  }

  // 2 bis. « C'est exactement la même » : l'égalité écrite au milieu du panneau encore vide
  const eq = window01(f, KEY.meme - 9, KEY.meme - 4, KEY.c5 - 4, KEY.c5);
  if (eq > 0.01 && shot === 'meme') {
    const c = project(boardWorld([0, 0.02, 0], f), vf);
    const s1 = popAt(f, KEY.meme - 9, 14);
    const s2 = popAt(f, KEY.meme - 4, 14);
    const s3 = popAt(f, KEY.meme + 1, 14);
    const pill = (txt: string, bg: string, ink: string, k: number) => (
      <div style={{ padding: '8px 26px', borderRadius: 22, background: bg, color: ink, fontSize: 62, fontWeight: 900, letterSpacing: -1, whiteSpace: 'nowrap', transform: `scale(${0.5 + 0.5 * k})`, opacity: Math.min(k * 2, 1), boxShadow: '0 14px 30px rgba(5,8,25,0.45)' }}>{txt}</div>
    );
    els.push(
      <At key="eq" x={c.x} y={c.y}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontFamily, opacity: Math.min(eq * 2, 1) }}>
          {pill('90 % SURVIE', '#5ff2c8', INK, s1)}
          <div style={{ fontSize: 110, fontWeight: 900, color: P.accent, lineHeight: 0.9, transform: `scale(${0.4 + 0.6 * s3})`, opacity: Math.min(s3 * 2, 1), WebkitTextStroke: `8px ${STROKE}`, paintOrder: 'stroke fill' }}>=</div>
          {pill('10 % MORTALITÉ', '#ff4d6d', '#ffffff', s2)}
        </div>
      </At>,
    );
  }

  // 3. Titre « EFFET DE CADRAGE » (en haut), soulignement tracé à la main
  const title = window01(f, TITLE_AT - 1, TITLE_AT + 5, KEY.medecins - 20, KEY.medecins - 14);
  if (title > 0.01) {
    const rise = springAt(f, TITLE_AT - 1, 12);
    els.push(
      <div key="title" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.13, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(title * 2, 1) }}>
        <div style={{ overflow: 'hidden', padding: '4px 26px', borderRadius: 26, background: 'rgba(26,18,72,0.6)' }}>
          <div style={{ transform: `translateY(${(1 - rise) * 110}%)`, fontFamily, fontWeight: 900, fontSize: 96, color: '#ffffff', letterSpacing: -2, WebkitTextStroke: `9px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, whiteSpace: 'nowrap' }}>EFFET DE <span style={{ color: P.accent }}>CADRAGE</span></div>
        </div>
        <Drawn w={860} h={50} p={lerp(f, [TITLE_AT + 5, TITLE_AT + 17], [0, 1])} stroke={16} color={P.accent} d="M 20 30 C 280 10, 580 44, 840 18" />
      </div>,
    );
  }

  // 4. Polaroïd : McNeil et al., NEJM 1982 (424 médecins parmi les participants), à droite de lui
  const pol = window01(f, KEY.medecins - 8, KEY.medecins, KEY.prendre - 8, KEY.prendre - 3);
  if (pol > 0.01 && shot === 'medecins') {
    const s = popAt(f, KEY.medecins - 8, 14);
    els.push(
      <div key="pol" style={{ position: 'absolute', left: 755, top: HEIGHT * 0.6, width: 330, padding: '15px 15px 17px', background: '#fffdf6', borderRadius: 8, boxShadow: '0 22px 44px rgba(5,8,25,0.5)', transform: `translate(-50%, -50%) rotate(4deg) scale(${0.6 + 0.4 * s})`, opacity: Math.min(pol * 2, 1), fontFamily, textAlign: 'center' }}>
        <div style={{ height: 140, borderRadius: 4, background: 'linear-gradient(160deg, #3c2f9e, #1d1660)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 88 }}>🩺</div>
        <div style={{ marginTop: 10, fontSize: 42, fontWeight: 900, color: INK, lineHeight: 1.05, letterSpacing: -1 }}>424 MÉDECINS</div>
        <div style={{ fontSize: 29, fontWeight: 800, color: '#e0483a', lineHeight: 1.2 }}>McNEIL et al. · 1982</div>
      </div>,
    );
  }

  // 5. 😬 « s'y font prendre » (à côté de la tête, jamais dessus ; à gauche : à droite, il passerait sous les icônes)
  const gr = window01(f, KEY.prendre - 2, KEY.prendre + 4, KEY.c7 - 4, KEY.c7);
  if (gr > 0.01 && (shot === 'prendre' || shot === 'medecins')) {
    const { h, r } = headR(vf);
    const c = safe(h.x - r - 120, h.y - 0.25 * r, 80);
    els.push(<At key="gr" x={c.x} y={c.y}><LateEmoji code="1f62c" from={KEY.prendre - 2} s={popAt(f, KEY.prendre - 2, 14) * gr} size={160} /></At>);
  }

  // 6. Flèche de rotation tracée à la main sous le cartel : « retourne la phrase »
  const arr = window01(f, TURN - 8, TURN - 2, KEY.cta - 6, KEY.cta - 1);
  if (arr > 0.01 && shot === 'retourne') {
    const c = project(boardWorld([0, -0.85, 0], f), vf);
    const p = lerp(f, [TURN - 8, TURN + 6], [0, 1]);
    els.push(
      <div key="arr" style={{ position: 'absolute', left: c.x - 190, top: c.y - 30, opacity: Math.min(arr * 2, 1) }}>
        <Drawn w={380} h={120} p={p} stroke={14} color={P.accent} d="M 360 24 C 330 112, 50 112, 20 30 M 20 30 L 8 86 M 20 30 L 70 58" />
      </div>,
    );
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
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1010 }}>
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
    <CircleReveal />
    <Captions />
  </AbsoluteFill>
);
