import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Outfit';
import { LottieEmoji } from './kit';
import {
  CHUNKS,
  CLOUD_HOOK,
  CTA_FROM,
  HEIGHT,
  HERO_HEAD,
  KEY,
  P,
  PUSH,
  VIDEO_DURATION,
  Vec3,
  W,
  WIDTH,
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
 * Motion design 2D (studio premium, Indigo Pop) : sous-titres mot par mot (mot-clé sur pastille), bulle de pensée
 * « 90 % » barré → « MOI : 0 % » 😎, 🫠 quand il est trempé, polaroïd Baker & Emery (1993), carte « 1 couple sur 2 »
 * + tampon « EUX : 0 % », titre « BIAIS D'OPTIMISME » souligné à la main, bulle du cerveau (le soleil grossit, le
 * nuage « 90 % » rétrécit), et la fin : « Et toi ? », 2 boutons, bannière, jauge. Le « 90 % » du nuage est dans la 3D.
 */

const INK = '#1a1f3d';
const STROKE = 'rgba(8,12,34,0.6)';
const SHADOW = '0 10px 30px rgba(5,8,25,0.5)';
const GOLD = `linear-gradient(180deg, #ffe08a, ${P.accent})`;
export const BUTTONS: [string, string] = ['☂️ TOUJOURS', '😎 JAMAIS'];

/* -------------------------------------------------------------------------- */
/*  Ouverture : cercle qui s'ouvre entre son visage et le nuage « 90 % »             */
/* -------------------------------------------------------------------------- */

const CircleReveal: React.FC = () => {
  const vf = useCurrentFrame();
  if (vf > 10) return null;
  const r = lerp(vf, [0, 9], [45, 120]);
  const c = project([(HERO_HEAD[0] + CLOUD_HOOK[0]) / 2, (HERO_HEAD[1] + CLOUD_HOOK[1] - 0.17) / 2, (HERO_HEAD[2] + CLOUD_HOOK[2]) / 2], 0);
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

const TITLE_AT = W('c4', 'biais');

const Captions: React.FC = () => {
  const vf = useCurrentFrame();
  const c = CHUNKS.find((k) => vf >= k.from && vf < k.to);
  if (!c) return null;
  // le titre « BIAIS D'OPTIMISME » remplace le sous-titre
  if (c.text.includes('OPTIMISME') && c.sentence === 'c4' && warp(vf) >= TITLE_AT - 1) return null;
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

const Attached: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  const els: React.ReactNode[] = [];
  if (setAt(vf) === 'cta') return null;

  // 1. Bulle de pensée (« tu te dis : ») : « 🌧️ 90 % » barré → « MOI : 0 % » 😎, lisible jusqu'à la coupe
  const th = window01(f, KEY.toi1 - 3, KEY.toi1 + 3, PUSH - 8, PUSH - 3);
  if (th > 0.01 && shot === 'shrug') {
    const { h, r } = headR(vf);
    const c = safe(h.x - r - 215, h.y - 0.8 * r, 220);
    const strike = lerp(f, [KEY.toi1 + 3, KEY.toi1 + 9], [0, 1]);
    const zero = popAt(f, KEY.toi1 + 7, 14);
    els.push(
      <At key="th" x={c.x} y={c.y}>
        <Thought s={popAt(f, KEY.toi1 - 3, 14) * th} side={1} w={380}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 62, fontWeight: 900, color: '#8a8fb0', lineHeight: 1.05, whiteSpace: 'nowrap' }}>
            <LottieEmoji code="1f327" size={72} />
            <span>90 %</span>
            <div style={{ position: 'absolute', left: 14, top: 4 }}>
              <Drawn w={280} h={70} p={strike} stroke={12} color="#ff4d6d" d="M 10 50 C 90 40, 170 28, 270 16" />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4, opacity: Math.min(zero * 2, 1), transform: `scale(${0.6 + 0.4 * zero})`, whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: 62, fontWeight: 900, letterSpacing: -1 }}>MOI : 0 %</span>
            <span style={{ fontSize: 62, lineHeight: 1 }}>😎</span>
          </div>
        </Thought>
      </At>,
    );
  }

  // 2. 🫠 « c'est toi » (à côté de la tête, jamais dessus)
  const melt = window01(f, KEY.trempe, KEY.trempe + 6, KEY.c3 - 3, KEY.c3);
  if (melt > 0.01 && shot === 'toi') {
    const { h, r } = headR(vf);
    const c = safe(h.x - r - 110, h.y - 0.2 * r, 80); // à gauche : à droite, il passerait sous les icônes TikTok
    els.push(<At key="melt" x={c.x} y={c.y}><Emoji code="1fae0" s={popAt(f, KEY.trempe + 1, 14) * melt} size={150} /></At>);
  }

  // 3. Polaroïd : Baker & Emery (1993), futurs mariés, en bas à gauche (plus haut, il cachait le visage du voisin)
  const pol = window01(f, KEY.maries - 6, KEY.maries + 2, KEY.couple - 6, KEY.couple);
  if (pol > 0.01 && shot === 'maries') {
    const s = popAt(f, KEY.maries - 6, 14);
    els.push(
      <div key="pol" style={{ position: 'absolute', left: 50, top: HEIGHT * 0.61, width: 320, padding: '16px 16px 18px', background: '#fffdf6', borderRadius: 8, boxShadow: '0 22px 44px rgba(5,8,25,0.5)', transform: `rotate(-5deg) scale(${0.95 * (0.6 + 0.4 * s)})`, transformOrigin: 'left top', opacity: Math.min(pol * 2, 1), fontFamily, textAlign: 'center' }}>
        <div style={{ height: 150, borderRadius: 4, background: 'linear-gradient(160deg, #3c2f9e, #1d1660)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 92 }}>💍</div>
        <div style={{ marginTop: 10, fontSize: 30, fontWeight: 900, color: INK, lineHeight: 1.1 }}>BAKER & EMERY</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#e0483a' }}>1993</div>
      </div>,
    );
  }

  // 4. Carte « 1 couple sur 2 » 💔 puis tampon « EUX : 0 % » (réponse médiane)
  const card = window01(f, KEY.couple - 6, KEY.couple, KEY.c4 - 3, KEY.c4);
  if (card > 0.01 && (shot === 'divorce' || shot === 'zero')) {
    const s = popAt(f, KEY.couple - 6, 14);
    const half = lerp(f, [KEY.divorce - 4, KEY.divorce + 6], [0, 1]);
    const stamp = f >= KEY.zero - 3 ? 1.36 - 0.56 * springAt(f, KEY.zero - 3, 6) : 0;
    els.push(
      <div key="card" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.275, display: 'flex', justifyContent: 'center', opacity: Math.min(card * 2, 1) }}>
        <div style={{ position: 'relative', padding: '18px 40px 22px', borderRadius: 34, background: 'rgba(255,255,255,0.95)', border: `5px solid ${P.accent}`, boxShadow: '0 18px 40px rgba(5,8,25,0.5)', fontFamily, textAlign: 'center', transform: `rotate(-2deg) scale(${0.9 * (0.55 + 0.45 * s)})`, transformOrigin: 'center top' }}>
          <div style={{ fontSize: 40, fontWeight: 800, color: INK, letterSpacing: 1 }}>« LES COUPLES »</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 2 }}>
            <span style={{ fontSize: 84, fontWeight: 900, color: INK, letterSpacing: -2, lineHeight: 1.02 }}>1 SUR 2</span>
            <span style={{ fontSize: 70, opacity: half, transform: `scale(${0.5 + 0.5 * half})`, display: 'inline-block' }}>💔</span>
          </div>
          <div style={{ fontSize: 40, fontWeight: 800, color: INK, marginTop: 2 }}>DIVORCENT</div>
          {stamp > 0 ? (
            <div style={{ position: 'absolute', left: '-6%', top: '84%', transform: `translate(-50%, -50%) rotate(-5deg) scale(${stamp})`, padding: '8px 28px 10px', border: '7px solid #ff4d6d', borderRadius: 18, background: 'rgba(255,240,244,0.95)', color: '#e0204a', whiteSpace: 'nowrap', boxShadow: '0 12px 28px rgba(5,8,25,0.4)' }}>
              <div style={{ fontSize: 62, fontWeight: 900, letterSpacing: -1, lineHeight: 1 }}>EUX : 0 %</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#b0405a' }}>(réponse médiane)</div>
            </div>
          ) : null}
        </div>
      </div>,
    );
  }

  // 5. Titre « BIAIS D'OPTIMISME » (en haut), soulignement tracé à la main
  const title = window01(f, TITLE_AT - 1, TITLE_AT + 5, KEY.c5 - 6, KEY.c5);
  if (title > 0.01) {
    const rise = springAt(f, TITLE_AT - 1, 12);
    els.push(
      <div key="title" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.12, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(title * 2, 1) }}>
        <div style={{ overflow: 'hidden', padding: '4px 26px', borderRadius: 26, background: 'rgba(26,18,72,0.6)' }}>
          <div style={{ transform: `translateY(${(1 - rise) * 110}%)`, fontFamily, fontWeight: 900, fontSize: 94, color: '#ffffff', letterSpacing: -2, WebkitTextStroke: `9px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, whiteSpace: 'nowrap' }}>BIAIS D'OPTIMISME</div>
        </div>
        <Drawn w={860} h={50} p={lerp(f, [TITLE_AT + 5, TITLE_AT + 17], [0, 1])} stroke={16} color={P.accent} d="M 20 30 C 280 10, 580 44, 840 18" />
      </div>,
    );
  }

  // 6. Bulle du cerveau (à gauche de la tête) : le soleil (bonne nouvelle) grossit, le nuage « 90 % » (mauvaise) rétrécit
  const br = window01(f, KEY.c5 + 2, KEY.c5 + 8, KEY.mauvaises - 4, KEY.mauvaises + 2);
  if (br > 0.01 && (shot === 'cerveau' || shot === 'minimise')) {
    const { h, r } = headR(vf);
    const c = safe(h.x - r - 205, h.y - 1.0 * r, 200); // assez haut pour que les petits ronds tombent sur les cheveux, pas sur l'œil
    const sunS = 1 + 0.4 * springAt(f, KEY.bonnes - 2, 10);
    const cloudS = 1 - 0.78 * springAt(f, KEY.minimise, 10);
    els.push(
      <At key="brain" x={c.x} y={c.y}>
        <Thought s={popAt(f, KEY.c5 + 2, 14) * br} side={1} w={340}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, height: 150, whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: 96, lineHeight: 1, display: 'inline-block', transform: `scale(${sunS}) rotate(${f * 1.5}deg)` }}>☀️</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 40, fontWeight: 900, color: '#8a8fb0', transform: `scale(${cloudS})`, transformOrigin: 'left center' }}>
              <LottieEmoji code="1f327" size={58} />
              90 %
            </span>
          </div>
        </Thought>
      </At>,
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
    <CircleReveal />
    <Captions />
  </AbsoluteFill>
);
