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
  N1_AT,
  N1_HEAD,
  N2_AT,
  N2_HEAD,
  P,
  SLOT,
  VIDEO_DURATION,
  Vec3,
  W,
  WIDTH,
  heroTicketWorld,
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
 * Motion design 2D (studio premium, Indigo Pop) : sous-titres mot par mot (mot-clé sur pastille), 😍 « ça te
 * ressemble ? », signes « = » entre les tickets identiques, polaroïd de Forer (1948), note « 4,3 / 5 » aux étoiles
 * qui se remplissent, titre « EFFET BARNUM » souligné à la main, bulles « C'EST MOI ! » au-dessus des trois têtes,
 * 🤔, et la fin : « Et toi ? », 2 boutons, bannière, jauge. Le texte du ticket est dans la texture 3D.
 */

const INK = '#1a1f3d';
const STROKE = 'rgba(8,12,34,0.6)';
const SHADOW = '0 10px 30px rgba(5,8,25,0.5)';
const GOLD = `linear-gradient(180deg, #ffe08a, ${P.accent})`;
export const BUTTONS: [string, string] = ['OUI, TROP 🔮', 'JAMAIS 🙅'];

/* -------------------------------------------------------------------------- */
/*  Ouverture : cercle qui s'ouvre sur le ticket qui jaillit                        */
/* -------------------------------------------------------------------------- */

const CircleReveal: React.FC = () => {
  const vf = useCurrentFrame();
  if (vf > 10) return null;
  const r = lerp(vf, [0, 9], [30, 120]);
  const c = project([SLOT[0], SLOT[1] + 0.1, SLOT[2]], 0);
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

const TITLE_AT = W('c4', 'effet');

const Captions: React.FC = () => {
  const vf = useCurrentFrame();
  const c = CHUNKS.find((k) => vf >= k.from && vf < k.to);
  if (!c) return null;
  // l'insert du ticket montre déjà ces mots (ils s'allument dans la 3D) ; le titre « EFFET BARNUM » remplace le sous-titre
  if (shotAt(vf).id === 'ticket' && c.sentence === 'c1') return null;
  if (c.text.includes('BARNUM') && warp(vf) >= TITLE_AT + 4) return null;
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

const toW = (at: Vec3, rot: number, p: Vec3): Vec3 => [at[0] + p[0] * Math.cos(rot) + p[2] * Math.sin(rot), at[1] + p[1], at[2] - p[0] * Math.sin(rot) + p[2] * Math.cos(rot)];
/** Centre du ticket d'un voisin (il le tient devant sa poitrine). */
const neighTicket = (k: 1 | 2): Vec3 => toW(k === 1 ? N1_AT : N2_AT, k === 1 ? 0.35 : -0.35, [0, 1.18, 0.36]);

/** Signe « = » blanc (contour sombre) entre deux tickets identiques. */
const Equals: React.FC<{ s: number }> = ({ s }) =>
  s > 0.01 ? (
    <div style={{ fontFamily, fontWeight: 900, fontSize: 130, color: '#ffffff', WebkitTextStroke: `10px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, transform: `scale(${0.4 + 0.6 * s})`, opacity: Math.min(s * 2, 1), lineHeight: 1 }}>=</div>
  ) : null;

const Star: React.FC<{ fill: number; size: number }> = ({ fill, size }) => (
  <div style={{ position: 'relative', width: size, height: size, fontSize: size * 0.95, lineHeight: `${size}px`, textAlign: 'center' }}>
    <div style={{ position: 'absolute', inset: 0, color: 'rgba(26,31,61,0.18)' }}>★</div>
    <div style={{ position: 'absolute', inset: 0, color: '#ffb81f', clipPath: `inset(0 ${(1 - Math.min(Math.max(fill, 0), 1)) * 100}% 0 0)` }}>★</div>
  </div>
);

const Attached: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  const els: React.ReactNode[] = [];
  if (setAt(vf) === 'cta') return null;

  // 1. 😍 « ça te ressemble ? » (sur son épaule, loin du visage)
  const love = window01(f, KEY.ressemble - 6, KEY.ressemble, KEY.normal - 4, KEY.normal);
  if (love > 0.01 && shot === 'resemble') {
    const h = project(HERO_HEAD, vf);
    const c = safe(h.x + (h.x < WIDTH / 2 ? 300 : -300), h.y + 120, 110);
    els.push(<At key="love" x={c.x} y={c.y}><Emoji code="1f60d" s={popAt(f, KEY.ressemble - 6, 14) * love} size={180} /></At>);
  }

  // 2. « = » entre les tickets identiques (les trois, puis lui et son voisin)
  const eqT = (a: Vec3, b: Vec3, key: string, s: number) => {
    const pa = project(a, vf);
    const pb = project(b, vf);
    const c = safe((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 70);
    els.push(<At key={key} x={c.x} y={c.y}><Equals s={s} /></At>);
  };
  if (shot === 'same') {
    const k = window01(f, KEY.meme - 6, KEY.meme, KEY.c3 - 3, KEY.c3);
    eqT(neighTicket(1), heroTicketWorld(f), 'eq1', popAt(f, KEY.meme - 6, 12) * k);
    eqT(heroTicketWorld(f), neighTicket(2), 'eq2', popAt(f, KEY.meme - 2, 12) * k);
  }
  if (shot === 'voisin') {
    const k = window01(f, KEY.voisin - 4, KEY.voisin + 2, KEY.cta - 3, KEY.cta);
    const n2 = toW(N2_AT, -0.35 - 0.75, [-0.12, 1.42, 0.42]);
    eqT(heroTicketWorld(f), n2, 'eqv', popAt(f, KEY.voisin - 4, 12) * k);
  }

  // 3. Polaroïd de Forer (1948), en haut à gauche, sous les sous-titres
  const pol = window01(f, KEY.forer - 4, KEY.forer + 4, KEY.etudiants - 6, KEY.etudiants);
  if (pol > 0.01 && shot === 'forer') {
    const s = popAt(f, KEY.forer - 4, 14);
    els.push(
      <div key="pol" style={{ position: 'absolute', left: 56, top: HEIGHT * 0.3, width: 320, padding: '16px 16px 18px', background: '#fffdf6', borderRadius: 8, boxShadow: '0 22px 44px rgba(5,8,25,0.5)', transform: `rotate(-5deg) scale(${0.6 + 0.4 * s})`, transformOrigin: 'left top', opacity: Math.min(pol * 2, 1), fontFamily, textAlign: 'center' }}>
        <div style={{ height: 150, borderRadius: 4, background: 'linear-gradient(160deg, #3c2f9e, #1d1660)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 92 }}>🎓</div>
        <div style={{ marginTop: 10, fontSize: 30, fontWeight: 900, color: INK, lineHeight: 1.1 }}>BERTRAM FORER</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#e0483a' }}>1948</div>
      </div>,
    );
  }

  // 4. La note des étudiants : les étoiles se remplissent jusqu'à 4,3 / 5
  const rate = window01(f, KEY.note - 4, KEY.note + 2, KEY.c4 - 3, KEY.c4);
  if (rate > 0.01 && (shot === 'students' || shot === 'rating')) {
    const s = popAt(f, KEY.note - 4, 14);
    const v = lerp(f, [KEY.note, KEY.plus + 20], [0, 4.26]);
    els.push(
      <div key="rate" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.3, display: 'flex', justifyContent: 'center', opacity: Math.min(rate * 2, 1) }}>
        <div style={{ padding: '18px 34px 20px', borderRadius: 34, background: 'rgba(255,255,255,0.95)', border: `5px solid ${P.accent}`, boxShadow: '0 18px 40px rgba(5,8,25,0.5)', fontFamily, textAlign: 'center', transform: `rotate(-2deg) scale(${0.55 + 0.45 * s})` }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#5a5f86', letterSpacing: 1 }}>« ÇA ME DÉCRIT »</div>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center', margin: '4px 0 2px' }}>
            {[0, 1, 2, 3, 4].map((k) => (
              <Star key={k} fill={v - k} size={86} />
            ))}
          </div>
          <div style={{ fontSize: 76, fontWeight: 900, color: INK, lineHeight: 1.02, letterSpacing: -1 }}>
            {v.toFixed(1).replace('.', ',')} <span style={{ fontSize: 46, opacity: 0.6 }}>/ 5</span>
          </div>
        </div>
      </div>,
    );
  }

  // 5. Titre « EFFET BARNUM » (zone 70 %), soulignement tracé à la main
  const title = window01(f, TITLE_AT - 1, TITLE_AT + 5, KEY.c5 - 6, KEY.c5);
  if (title > 0.01) {
    const rise = springAt(f, TITLE_AT - 1, 12);
    els.push(
      <div key="title" style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.7, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(title * 2, 1) }}>
        <div style={{ overflow: 'hidden', padding: '0 20px' }}>
          <div style={{ transform: `translateY(${(1 - rise) * 110}%)`, fontFamily, fontWeight: 900, fontSize: 100, color: '#ffffff', letterSpacing: -2, WebkitTextStroke: `9px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, whiteSpace: 'nowrap' }}>EFFET BARNUM</div>
        </div>
        <Drawn w={700} h={50} p={lerp(f, [TITLE_AT + 5, TITLE_AT + 17], [0, 1])} stroke={16} color={P.accent} d="M 20 30 C 220 10, 480 44, 680 18" />
      </div>,
    );
  }

  // 6. « C'EST MOI ! » au-dessus des trois têtes : la phrase colle à tout le monde
  if (shot === 'collent') {
    const k = window01(f, KEY.collent - 2, KEY.collent + 4, KEY.c6 - 3, KEY.c6);
    ([
      [N1_HEAD, 0],
      [HERO_HEAD, 4],
      [N2_HEAD, 8],
    ] as [Vec3, number][]).forEach(([h, d], i) => {
      const p = project([h[0], h[1] + 0.42, h[2]], vf);
      const c = safe(p.x, p.y, 150);
      els.push(
        <At key={`moi${i}`} x={c.x} y={c.y}>
          <Chip color={i === 1 ? P.accent2 : P.accent} s={popAt(f, KEY.collent - 2 + d, 12) * k} size={44}>C'EST MOI !</Chip>
        </At>,
      );
    });
  }

  // 7. 🤔 quand il se tapote la tempe (sur l'épaule, loin du visage)
  const hm = window01(f, KEY.demande - 2, KEY.demande + 4, KEY.voisin - 8, KEY.voisin - 4);
  if (hm > 0.01 && shot === 'tempe') {
    const h = project(HERO_HEAD, vf);
    const c = safe(h.x + (h.x < WIDTH / 2 ? 300 : -300), h.y + 160, 100);
    els.push(<At key="think" x={c.x} y={c.y}><Emoji code="1f914" s={popAt(f, KEY.demande - 2, 14) * hm} size={170} /></At>);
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
