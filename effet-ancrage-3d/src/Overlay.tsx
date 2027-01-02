import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Outfit';
import { LottieEmoji } from './kit';
import {
  CHUNKS,
  CTA_FROM,
  HEIGHT,
  HERO_HEAD,
  KEY,
  P,
  PLATE_AT,
  TAG_MID,
  TEE_CENTER,
  WHEEL_AT,
  VIDEO_DURATION,
  Vec3,
  WHEEL_CENTER,
  WHEEL_R,
  WIDTH,
  cameraVideo,
  lerp,
  popAt,
  project,
  setAt,
  shotAt,
  springAt,
  tagPos,
  tagPrice,
  warp,
  wheelStopped,
  window01,
} from './timeline';

const { fontFamily } = loadFont('normal', { weights: ['700', '800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Motion design 2D (studio premium, Indigo Pop) : sous-titres mot par mot (mot-clé sur pastille), le prix écrit sur
 * l'étiquette (« ? € », « 25 € » au feutre, compteur qui grimpe, 199 € barré), « TON PRIX ? » + minuteur, « ≠ » tracé
 * à la main, titre « EFFET D'ANCRAGE », étiquette fantôme 25 €, polaroïd Tversky & Kahneman, cercle autour du 65,
 * pastille 79 € et tampon −60 %, emoji animés Noto, et la fin : « Et toi ? », 2 boutons, bannière, jauge.
 */

const INK = '#1a1f3d';
const STROKE = 'rgba(8,12,34,0.6)';
const SHADOW = '0 10px 30px rgba(5,8,25,0.5)';
const GOLD = `linear-gradient(180deg, #ffe08a, ${P.accent})`;
export const BUTTONS: [string, string] = ['MOINS DE 50 € 👕', 'PLUS DE 50 € ⚓'];

/* -------------------------------------------------------------------------- */
/*  Ouverture : cercle qui s'ouvre sur la plaque « 1 299 »                       */
/* -------------------------------------------------------------------------- */

const CircleReveal: React.FC = () => {
  const vf = useCurrentFrame();
  if (vf > 10) return null;
  const r = lerp(vf, [0, 9], [30, 120]);
  const c = project(PLATE_AT, 0);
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
      <div style={{ fontFamily, fontWeight: 900, fontSize: size, lineHeight: 1.08, letterSpacing: -1, textAlign: 'center', textTransform: 'uppercase' }}>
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
  const line = (m ? m[1] : body).replace(/\*/g, '').trim().replace(/,\s+/, ',\n');
  const kw = m ? m[2].trim() : '';
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 200, fontFamily, textAlign: 'center' }}>
      <div style={{ fontSize: 132, fontWeight: 900, color: '#fff', letterSpacing: -2, transform: `scale(${0.6 + 0.4 * s1})`, opacity: Math.min(s1 * 2, 1), WebkitTextStroke: `11px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW }}>ET TOI ?</div>
      <div style={{ marginTop: 6, fontSize: 46, fontWeight: 800, color: '#fff', opacity: s2, transform: `translateY(${(1 - s2) * 20}px)`, WebkitTextStroke: `6px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, padding: '0 60px', whiteSpace: 'pre-line' }}>{line}</div>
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
  return c.kind === 'cta' ? <CtaCaption c={c} vf={vf} /> : <Caption c={c} vf={vf} />;
};

/* -------------------------------------------------------------------------- */
/*  Éléments accrochés au décor 3D                                               */
/* -------------------------------------------------------------------------- */

/**
 * Place un élément sur un point 3D projeté ; échelle selon la distance. align « left » : le bord gauche est sur le point.
 * Jamais coupé par les bords (36 px ; 130 px à droite entre 45 et 85 % de la hauteur : icônes TikTok).
 */
const Anchored: React.FC<{ at: Vec3; vf: number; base?: number; w?: number; minS?: number; maxS?: number; children: React.ReactNode; dx?: number; dy?: number; align?: 'center' | 'left' }> = ({
  at,
  vf,
  base = 2.4,
  w = 0,
  minS = 0.7,
  maxS = 1.3,
  children,
  dx = 0,
  dy = 0,
  align = 'center',
}) => {
  const p = project(at, vf);
  if (!p.visible) return null;
  const s = Math.min(Math.max(base / p.depth, minS), maxS);
  let x = p.x + dx * s;
  const yy = p.y / HEIGHT;
  const right = yy > 0.45 && yy < 0.85 ? 130 : 36;
  if (align === 'left') {
    if (w) x = Math.min(Math.max(x, 36), WIDTH - right - w * s);
  } else if (w) {
    const half = (w * s) / 2;
    x = Math.min(Math.max(x, half + 36), WIDTH - right - half);
  }
  // Jamais dans la zone des sous-titres (haut) ni sous les 80 % (légende TikTok).
  const y = Math.min(Math.max(p.y + dy * s, HEIGHT * 0.3), HEIGHT * 0.72);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `${align === 'left' ? 'translate(0, -50%)' : 'translate(-50%, -50%)'} scale(${s})`, transformOrigin: align === 'left' ? 'left center' : 'center' }}>
      {children}
    </div>
  );
};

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

/** Tampon (encre rouge) qui s'abat. */
const Stamp: React.FC<{ s: number; text: string; size?: number }> = ({ s, text, size = 96 }) => (
  <div
    style={{
      padding: '6px 30px',
      borderRadius: 14,
      border: '8px solid #e0483a',
      color: '#e0483a',
      background: 'rgba(255,248,236,0.9)',
      fontFamily,
      fontWeight: 900,
      fontSize: size,
      letterSpacing: 4,
      transform: `rotate(-10deg) scale(${2.2 - 1.2 * s})`,
      opacity: Math.min(s * 3, 1),
      boxShadow: '0 14px 32px rgba(5,8,25,0.4)',
      whiteSpace: 'nowrap',
    }}
  >
    {text}
  </div>
);

const Emoji: React.FC<{ code: string; s: number; size?: number }> = ({ code, s, size = 190 }) =>
  s > 0.01 ? (
    <div style={{ transform: `scale(${0.3 + 0.7 * s})`, opacity: Math.min(s * 2, 1) }}>
      <LottieEmoji code={code} size={size} />
    </div>
  ) : null;

/** Pixels par mètre au point p (pour écrire « sur » un objet 3D à la bonne taille). */
const pxPerM = (p: Vec3, vf: number) => {
  const { fov } = cameraVideo(vf);
  const q = project(p, vf);
  return { q, k: HEIGHT / (2 * Math.max(q.depth, 0.05) * Math.tan((fov * Math.PI) / 360)) };
};

/** Le prix écrit sur l'étiquette (il suit l'étiquette 3D). */
const TagPrice: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  if (setAt(vf) === 'cta') return null;
  const { text, hand, strike } = tagPrice(f);
  if (!text) return null;
  const tag = tagPos(f);
  const { q, k } = pxPerM([tag[0], tag[1] - 0.015, tag[2]], vf);
  if (!q.visible || k < 260) return null; // trop petit pour être lu : on n'écrit rien
  const size = 0.068 * k;
  const pop = hand ? popAt(f, KEY.tete, 10) : 1;
  return (
    <div style={{ position: 'absolute', left: q.x, top: q.y, transform: `translate(-50%, -50%) rotate(${hand ? -6 : 0}deg) scale(${0.6 + 0.4 * pop})`, fontFamily, fontWeight: hand ? 800 : 900, fontStyle: hand ? 'italic' : 'normal', fontSize: size, color: hand ? '#2457d6' : INK, whiteSpace: 'nowrap', letterSpacing: -1 }}>
      {text}
      {strike > 0 ? (
        <div style={{ position: 'absolute', left: '-8%', top: '52%', width: `${116 * strike}%`, height: size * 0.13, borderRadius: size, background: '#ff3b4e', transform: 'rotate(-9deg)', transformOrigin: 'left center' }} />
      ) : null}
    </div>
  );
};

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

const Attached: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  const els: React.ReactNode[] = [];
  const tag = tagPos(f);
  const head = project(HERO_HEAD, vf);
  // ✨ à l'impact, près de la plaque
  const spark = window01(f, 3, 7, 26, 34);
  if (spark > 0.01) {
    const p = project(PLATE_AT, vf);
    const c = safe(p.x + 170, p.y - 60, 90);
    els.push(<At key="spark" x={c.x} y={c.y}><Emoji code="2728" s={spark} size={170} /></At>);
  }
  // 🤔 / 🤯 / 😍 près de la tête, du côté opposé à l'ancre
  const emo: [string, number][] = [
    ['1f914', window01(f, KEY.combien - 2, KEY.combien + 6, KEY.tete + 6, KEY.tete + 14)],
    ['1f92f', window01(f, KEY.accroche + 2, KEY.accroche + 8, KEY.effet - 6, KEY.effet)],
    ['1f60d', window01(f, KEY.donne - 2, KEY.donne + 6, KEY.cta - 6, KEY.cta)],
  ];
  for (const [code, s] of emo) {
    const inFrame = head.visible && head.x > 150 && head.x < WIDTH - 150 && head.y > HEIGHT * 0.28 && head.y < HEIGHT * 0.7;
    if (s > 0.01 && inFrame && ['think', 'yank', 'happy', 'tag', 'seventy'].includes(shot)) {
      const hk = pxPerM(HERO_HEAD, vf).k;
      const c = safe(head.x - Math.max(230, 0.3 * hk), head.y - Math.max(40, 0.12 * hk), 100);
      els.push(<At key={code} x={c.x} y={c.y}><Emoji code={code} s={s} size={180} /></At>);
    }
  }
  // « TON PRIX ? » + minuteur autour de l'étiquette
  const timer = window01(f, KEY.reponds + 20, KEY.reponds + 26, KEY.tete + 10, KEY.tete + 16);
  if (timer > 0.01 && shot === 'tag') {
    const { q, k } = pxPerM(tag, vf);
    const r = 0.18 * k;
    const fill = lerp(f, [KEY.reponds + 22, KEY.reponds + 46], [0, 1], null);
    els.push(
      <At key="timer" x={q.x} y={q.y}>
        <svg width={r * 2 + 40} height={r * 2 + 40} style={{ opacity: timer, overflow: 'visible' }}>
          <circle cx={r + 20} cy={r + 20} r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={14} />
          <circle cx={r + 20} cy={r + 20} r={r} fill="none" stroke="#ffd166" strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - fill} transform={`rotate(-90 ${r + 20} ${r + 20})`} />
        </svg>
      </At>,
    );
    const c = safe(q.x, q.y - r - 70, 200);
    els.push(<At key="tonprix" x={c.x} y={c.y}><Chip color="#ffd166" s={popAt(f, KEY.reponds + 22, 12)} size={52}>TON PRIX ?</Chip></At>);
  }
  // « ≠ » tracé entre la plaque et le t-shirt
  if (shot === 'side') {
    const a = project(PLATE_AT, vf);
    const b = project(TEE_CENTER, vf);
    const c = safe((a.x + b.x) / 2, (a.y + b.y) / 2, 110);
    const p = lerp(f, [KEY.chiffre3, KEY.chiffre3 + 14], [0, 1]);
    els.push(<At key="neq" x={c.x} y={c.y}><Drawn w={200} h={200} p={p} stroke={20} d="M 30 80 L 170 80 M 30 130 L 170 130 M 140 30 L 60 180" /></At>);
  }
  // titre « EFFET D'ANCRAGE » (zone 60–70 %), soulignement tracé
  const title = window01(f, KEY.effet + 22, KEY.effet + 30, KEY.eloignes - 25, KEY.eloignes - 17);
  if (title > 0.01) {
    const rise = springAt(f, KEY.effet + 22, 12);
    els.push(
      <div key="title" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.71, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(title * 2, 1) }}>
        <div style={{ overflow: 'hidden', padding: '0 20px' }}>
          <div style={{ transform: `translateY(${(1 - rise) * 110}%)`, fontFamily, fontWeight: 900, fontSize: 104, color: '#ffffff', letterSpacing: -2, WebkitTextStroke: `9px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW }}>EFFET D'ANCRAGE</div>
        </div>
        <Drawn w={700} h={50} p={lerp(f, [KEY.effet + 28, KEY.effet + 42], [0, 1])} stroke={16} d="M 20 30 C 200 10, 480 44, 680 18" />
      </div>,
    );
  }
  // étiquette fantôme « 25 € » (pointillés) là où il pensait, flèche jusqu'au prix bloqué
  const ghost = window01(f, KEY.eloignes - 12, KEY.eloignes - 6, KEY.trop - 3, KEY.trop - 1);
  if (ghost > 0.01 && shot === 'tug') {
    const g = project([TAG_MID[0], 0.9, TAG_MID[2]], vf);
    const t2 = project(tag, vf);
    els.push(
      <div key="ghost" style={{ position: 'absolute', left: g.x, top: g.y, transform: 'translate(-50%, -50%)', opacity: ghost, padding: '14px 22px', borderRadius: 18, border: '6px dashed rgba(255,255,255,0.85)', fontFamily, fontWeight: 800, fontStyle: 'italic', fontSize: 58, color: '#ffffff', textShadow: SHADOW }}>25 €</div>,
    );
    const x1 = g.x + 10;
    const y1 = g.y - 60;
    const x2 = t2.x - 10;
    const y2 = t2.y + 80;
    els.push(
      <svg key="arrow" width={WIDTH} height={HEIGHT} style={{ position: 'absolute', left: 0, top: 0, opacity: ghost, overflow: 'visible' }}>
        <path d={`M ${x1} ${y1} L ${x2} ${y2}`} stroke="#ffd166" strokeWidth={12} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - lerp(f, [KEY.eloignes - 6, KEY.eloignes + 6], [0, 1])} />
      </svg>,
    );
  }
  // polaroïd Tversky & Kahneman (1974)
  const pol = window01(f, KEY.montre - 4, KEY.montre + 8, KEY.prix - 6, KEY.prix);
  if (pol > 0.01 && ['wheelClose', 'wheelStop'].includes(shot)) {
    const s = popAt(f, KEY.montre - 4, 14);
    els.push(
      <div key="pol" style={{ position: 'absolute', left: 56, top: HEIGHT * 0.6, width: 330, padding: '16px 16px 18px', background: '#fffdf6', borderRadius: 8, boxShadow: '0 22px 44px rgba(5,8,25,0.5)', transform: `rotate(-5deg) scale(${0.6 + 0.4 * s})`, transformOrigin: 'left top', opacity: Math.min(pol * 2, 1), fontFamily, textAlign: 'center' }}>
        <div style={{ height: 150, borderRadius: 4, background: 'linear-gradient(160deg, #3c2f9e, #1d1660)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 88 }}>🎡</div>
        <div style={{ marginTop: 10, fontSize: 30, fontWeight: 900, color: INK, lineHeight: 1.1 }}>TVERSKY &amp; KAHNEMAN</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#e0483a' }}>1974</div>
      </div>,
    );
  }
  // cercle tracé autour du 65
  if (wheelStopped(f) && shot === 'wheelStop') {
    const p = project([WHEEL_AT[0] + 0.065 * Math.sin(0.35), WHEEL_CENTER[1] + WHEEL_R * 0.78, WHEEL_AT[2] + 0.065 * Math.cos(0.35)], vf);
    els.push(<At key="c65" x={p.x} y={p.y}><Drawn w={230} h={170} p={lerp(f, [KEY.roue + 2, KEY.roue + 14], [0, 1])} stroke={12} color="#ff3b4e" d="M 115 12 C 210 10, 226 150, 110 158 C 10 160, 4 30, 120 18" /></At>);
  }
  // 79 € sur une pastille + tampon −60 %
  const s79 = popAt(f, KEY.n79 - 2, 14) * (f < KEY.cta ? 1 : 0);
  if (s79 > 0.01 && ['seventy', 'seventy2', 'happy'].includes(shot)) {
    const { q, k } = pxPerM(tag, vf);
    const c = shot !== 'happy' ? safe(q.x + 0.05 * k, q.y + 0.24 * k, 220) : { x: WIDTH * 0.7, y: HEIGHT * 0.72 };
    els.push(
      <At key="p79" x={c.x} y={c.y}>
        <div style={{ padding: '10px 40px', borderRadius: 60, background: '#ffd166', border: '5px solid #ffffff', boxShadow: '0 18px 36px rgba(5,8,25,0.5)', fontFamily, fontWeight: 900, fontSize: shot === 'happy' ? 96 : 130, color: INK, whiteSpace: 'nowrap', transform: `rotate(-8deg) scale(${0.5 + 0.5 * s79})`, opacity: Math.min(s79 * 2, 1) }}>79 €</div>
      </At>,
    );
    const st = popAt(f, KEY.n79 + 12, 10);
    if (st > 0.01 && shot !== 'happy') {
      const c2 = safe(q.x - 0.2 * k, q.y - 0.2 * k, 150);
      els.push(<At key="m60" x={c2.x} y={c2.y}><Stamp s={st} text="−60 %" size={70} /></At>);
    }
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
    <TagPrice />
    <Buttons />
    <Gauge subs={subscribers} />
    <Captions />
    <CircleReveal />
  </AbsoluteFill>
);
