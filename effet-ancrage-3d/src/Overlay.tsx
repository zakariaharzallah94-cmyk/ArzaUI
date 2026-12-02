import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Outfit';
import { LottieEmoji } from './kit';
import {
  CHUNKS,
  COUNTS,
  CTA_FROM,
  ENGINES,
  GEN_HEAD,
  HEIGHT,
  HERO_HEAD,
  HOLES,
  KEY,
  P,
  PLANE_BASE,
  SPOTS,
  TABLE_TOP,
  TOY_AT,
  VIDEO_DURATION,
  Vec3,
  WALD_HEAD,
  WIDTH,
  ZONES,
  cameraVideo,
  holeState,
  lerp,
  planeToWorld,
  popAt,
  project,
  shotAt,
  springAt,
  warp,
  window01,
} from './timeline';

const { fontFamily } = loadFont('normal', { weights: ['700', '800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Motion design 2D (studio premium, Nuit & Or) : sous-titres mot par mot (mot-clé sur pastille dorée), tampon « 1943 »,
 * étiquettes accrochées à la maquette (compteur d'impacts, zones, « 0 trou », « fragile »), emoji animés Noto,
 * le fil d'actu (la réussite, puis les milliers de cartes grises), et la fin : « Et toi ? », 2 boutons, bannière, jauge.
 */

const INK = '#1a1f3d';
const STROKE = 'rgba(8,12,34,0.6)';
const SHADOW = '0 10px 30px rgba(5,8,25,0.5)';
const GOLD = `linear-gradient(180deg, #ffe08a, ${P.accent})`;
export const BUTTONS: [string, string] = ['LES GAGNANTS 🏆', 'LES DISPARUS ✈️'];

/* -------------------------------------------------------------------------- */
/*  Ouverture : cercle doré qui s'ouvre sur la maquette                         */
/* -------------------------------------------------------------------------- */

const CircleReveal: React.FC = () => {
  const vf = useCurrentFrame();
  if (vf > 10) return null;
  const r = lerp(vf, [0, 9], [30, 120]);
  const c = project(PLANE_BASE, 0);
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

/** Tampon « 1943 » (encre rouge) qui s'abat sur la carte. */
const Stamp: React.FC<{ s: number; text: string }> = ({ s, text }) => (
  <div
    style={{
      padding: '6px 30px',
      borderRadius: 14,
      border: '8px solid #e0483a',
      color: '#e0483a',
      background: 'rgba(255,248,236,0.88)',
      fontFamily,
      fontWeight: 900,
      fontSize: 96,
      letterSpacing: 8,
      transform: `rotate(-10deg) scale(${2.2 - 1.2 * s})`,
      opacity: Math.min(s * 3, 1),
      boxShadow: '0 14px 32px rgba(5,8,25,0.4)',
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

const Attached: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  const els: React.ReactNode[] = [];
  const at = (p: Vec3) => planeToWorld(p, vf);

  // Hook : « aucun trou » sur le moteur.
  if (shot === 'engine') {
    els.push(
      <Anchored key="zero" at={at([ENGINES[2][0] + 0.1, 0.06, ENGINES[2][2] + 0.02])} vf={vf} base={1.4} w={330} align="left">
        <Chip color={P.accent} s={popAt(f, KEY.aucun, 12)}>✓ 0 TROU</Chip>
      </Anchored>,
    );
  }
  // 1943 : le tampon sur la carte.
  if (shot === 'room') {
    els.push(
      <Anchored key="stamp" at={[-0.38, TABLE_TOP, 0.12]} vf={vf} base={3.8} minS={0.9} w={420}>
        <Stamp s={popAt(f, KEY.y1943 + 2, 7)} text="1943" />
      </Anchored>,
    );
  }
  if (shot === 'wald') {
    els.push(
      <Anchored key="maths" at={[WALD_HEAD[0] + 0.05, WALD_HEAD[1] - 0.42, WALD_HEAD[2] + 0.2]} vf={vf} base={1.6} w={540}>
        <Chip color={P.accent3} s={popAt(f, KEY.maths + 2, 12)}>🎓 ABRAHAM WALD</Chip>
      </Anchored>,
    );
  }
  if (shot === 'general') {
    els.push(
      <Anchored key="army" at={[GEN_HEAD[0] - 0.05, GEN_HEAD[1] - 0.42, GEN_HEAD[2] + 0.2]} vf={vf} base={1.6} w={360}>
        <Chip color="#8f8a55" s={popAt(f, KEY.armee - 6, 12)}>🎖️ L'ARMÉE</Chip>
      </Anchored>,
    );
  }
  if (shot === 'raison') {
    els.push(
      <Anchored key="ok" at={[WALD_HEAD[0] - 0.32, WALD_HEAD[1] + 0.05, WALD_HEAD[2] + 0.1]} vf={vf} base={2.0} w={240} minS={0.9} maxS={1.1}>
        <Emoji code="2705" s={popAt(f, KEY.raison, 12)} size={230} />
      </Anchored>,
    );
  }
  // Les impacts : compteur qui monte pendant qu'ils criblent la maquette.
  if (shot === 'holes') {
    const n = HOLES.filter((h) => holeState(h, f).s > 0.5).length;
    els.push(
      <Anchored key="count" at={at([0.32, 0.22, -0.1])} vf={vf} base={1.4} w={420}>
        <Chip color="#ff5a4e" s={popAt(f, KEY.cribles - 4, 10)}>💥 IMPACTS : {n}</Chip>
      </Anchored>,
    );
  }
  // « On renforce là où ils sont touchés » : le blindage sur les ailes ; « non » ; les moteurs.
  if (shot === 'touches' || shot === 'renforce') {
    els.push(
      <Anchored key="armor" at={at([-0.36, 0.12, 0.03])} vf={vf} base={1.4} w={420}>
        <Chip color="#aeb7c9" s={popAt(f, KEY.renforce + 4, 12)}>🛡️ BLINDAGE</Chip>
      </Anchored>,
    );
  }
  if (shot === 'non') {
    els.push(
      <Anchored key="no" at={at([-0.36, 0.16, 0.03])} vf={vf} base={2.4} w={240} minS={0.9} maxS={1.1}>
        <Emoji code="274c" s={popAt(f, KEY.non, 10) * (1 - lerp(f, [KEY.renforcez + 8, KEY.renforcez + 14], [0, 1]))} size={230} />
      </Anchored>,
    );
  }
  if (shot === 'moteurs') {
    els.push(
      <Anchored key="yes" at={at([0.2, 0.16, 0.08])} vf={vf} base={1.1} w={510}>
        <Chip color={P.accent} s={popAt(f, KEY.moteurs6, 12)} dark>
          🛡️ BLINDAGE ICI
        </Chip>
      </Anchored>,
    );
  }
  if (shot === 'stare2') {
    els.push(
      <Anchored key="monocle" at={[GEN_HEAD[0] + 0.36, GEN_HEAD[1] + 0.12, GEN_HEAD[2] + 0.1]} vf={vf} base={1.0} w={200}>
        <Emoji code="1f9d0" s={popAt(f, KEY.regardent + 2, 12)} size={190} />
      </Anchored>,
    );
  }
  // Le terrain : 5 rentrés, 3 jamais rentrés.
  if (['never', 'counted'].includes(shot)) {
    els.push(
      <Anchored key="missing" at={[SPOTS[5][0], TABLE_TOP + 0.12, SPOTS[5][2]]} vf={vf} base={1.8} w={560}>
        <Chip color="#ff8a5c" s={popAt(f, KEY.jamais + 2, 12)} dark>
          ✗ 3 JAMAIS RENTRÉS
        </Chip>
      </Anchored>,
      <Anchored key="back" at={[SPOTS[1][0] - 0.05, TABLE_TOP + 0.12, SPOTS[1][2]]} vf={vf} base={1.8} w={380} dy={70}>
        <Chip color="#5ff2c8" s={popAt(f, KEY.jamais + 10, 12)}>
          ✓ 5 RENTRÉS
        </Chip>
      </Anchored>,
    );
  }
  if (shot === 'fragile') {
    els.push(
      <Anchored key="fragile" at={at([0.2, 0.14, 0.1])} vf={vf} base={1.1} w={380}>
        <Chip color="#ff5a4e" s={popAt(f, KEY.fragile, 12)} dark>
          ⚠️ FRAGILE ICI
        </Chip>
      </Anchored>,
    );
  }
  if (['touche', 'rentrer'].includes(shot)) {
    els.push(
      <Anchored key="survive" at={at([-0.3, 0.16, 0.0])} vf={vf} base={1.4} w={760}>
        <Chip color="#5ff2c8" s={popAt(f, KEY.touche9 + 4, 12)}>
          ✓ TOUCHÉ… MAIS RENTRÉ
        </Chip>
      </Anchored>,
    );
  }
  if (shot === 'biais') {
    els.push(
      <Anchored key="spark" at={[PLANE_BASE[0] + 0.22, PLANE_BASE[1] + 0.42, PLANE_BASE[2]]} vf={vf} base={1.6} w={200}>
        <Emoji code="2728" s={popAt(f, KEY.biais + 4, 12)} size={170} />
      </Anchored>,
    );
  }
  if (shot === 'question') {
    const ph = popAt(f, KEY.question + 2, 14);
    els.push(
      <Anchored key="polaroid" at={[TOY_AT[0] - 0.12, TOY_AT[1] + 0.12, TOY_AT[2] + 0.04]} vf={vf} base={1.2} w={320} minS={1.05} maxS={1.25}>
        <div style={{ padding: '16px 16px 52px', background: '#fbf6ea', borderRadius: 6, boxShadow: '0 22px 50px rgba(5,8,25,0.55)', transform: `rotate(-7deg) scale(${0.5 + 0.5 * ph})`, opacity: Math.min(ph * 2, 1), position: 'relative' }}>
          <Img src={staticFile('wald-1943.jpg')} style={{ width: 260, height: 295, display: 'block', filter: 'contrast(1.05)' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 10, textAlign: 'center', fontFamily, fontWeight: 800, fontSize: 30, color: '#3b2a18', letterSpacing: 1 }}>A. WALD · 1943</div>
        </div>
      </Anchored>,
    );
  }
  if (shot === 'ou' || shot === 'revenus') {
    els.push(
      <Anchored key="think" at={[HERO_HEAD[0] + 0.32, HERO_HEAD[1] + 0.12, HERO_HEAD[2] + 0.05]} vf={vf} base={1.0} w={200}>
        <Emoji code="1f914" s={popAt(f, KEY.ou + 2, 12)} size={170} />
      </Anchored>,
    );
  }
  void window01;
  return <AbsoluteFill>{els}</AbsoluteFill>;
};


/** Tableau de comptage (écran) : les impacts zone par zone ; les moteurs : zéro, en doré. */
const TALLY: { label: string; n: number; at: number; gold?: boolean }[] = [
  { label: 'AILES', n: COUNTS.ailes, at: KEY.ailes },
  { label: 'QUEUE', n: COUNTS.queue, at: KEY.queue },
  { label: 'FUSELAGE', n: COUNTS.fuselage, at: KEY.fuselage },
  { label: 'MOTEURS', n: COUNTS.moteurs, at: KEY.moteurs4, gold: true },
];
const Tally: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  if (!['count', 'tail', 'nothing', 'engines'].includes(shot)) return null;
  const s = popAt(f, KEY.compte, 12);
  return (
    <div style={{ position: 'absolute', left: 40, top: HEIGHT * 0.3, width: 400, padding: '22px 26px', borderRadius: 30, background: 'rgba(12,16,40,0.82)', border: '3px solid rgba(255,255,255,0.18)', boxShadow: '0 20px 44px rgba(5,8,25,0.5)', transform: `translateX(${(1 - s) * -60}px)`, opacity: Math.min(s * 2, 1), fontFamily, color: '#ffffff' }}>
      <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: 3, opacity: 0.7, marginBottom: 8 }}>IMPACTS COMPTÉS</div>
      {TALLY.map((r) => {
        const k = popAt(f, r.at, 10);
        if (k < 0.01) return null;
        return (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: 44, fontWeight: 900, opacity: Math.min(k * 2, 1), transform: `translateX(${(1 - k) * -30}px)` }}>
            <span style={{ color: r.gold ? P.accent : '#ffffff' }}>{r.label}</span>
            <span style={{ padding: '0 16px', borderRadius: 14, background: r.gold ? GOLD : '#ff5a4e', color: r.gold ? INK : '#ffffff' }}>{r.n}</span>
          </div>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le fil d'actu : la réussite qu'on voit partout, les milliers qu'on ne voit pas */
/* -------------------------------------------------------------------------- */

const Card: React.FC<{ text: string; badge: string; avatar: string; name: string; views: string; s: number; grey?: number; scale?: number; rot?: number; hl?: number }> = ({ text, badge, avatar, name, views, s, grey = 0, scale = 1, rot = 0, hl = 0 }) => {
  if (s < 0.01) return null;
  const g = grey;
  return (
    <div
      style={{
        width: 680,
        padding: '26px 30px',
        borderRadius: 34,
        background: g ? 'rgba(92,102,140,0.78)' : '#ffffff',
        border: g ? '5px dashed rgba(215,224,250,0.7)' : `5px solid ${P.accent}`,
        boxShadow: g ? 'none' : '0 26px 60px rgba(5,8,25,0.55)',
        transform: `scale(${scale * (0.5 + 0.5 * s)}) rotate(${rot}deg)`,
        opacity: Math.min(s * 2, 1),
        fontFamily,
        color: g ? 'rgba(225,230,250,0.75)' : INK,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 74, height: 74, borderRadius: 40, background: g ? 'rgba(160,170,200,0.5)' : GOLD, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44 }}>{avatar}</div>
        <div style={{ fontWeight: 800, fontSize: 34, opacity: 0.85 }}>{name}</div>
      </div>
      <div style={{ marginTop: 18, fontWeight: 900, fontSize: 46, lineHeight: 1.1 }}>
        {hl > 0 ? (
          <>
            {text.split('À\u00a016\u00a0ANS')[0]}
            <span style={{ background: `rgba(242,181,68,${0.75 * hl})`, borderRadius: 10, padding: '0 8px', whiteSpace: 'nowrap' }}>À 16 ANS</span>
            {text.split('À\u00a016\u00a0ANS')[1]}
          </>
        ) : (
          text
        )}
      </div>
      {badge ? (
        <div style={{ display: 'inline-block', marginTop: 16, padding: '8px 22px', borderRadius: 24, background: g ? 'rgba(160,170,200,0.35)' : GOLD, fontWeight: 900, fontSize: 44, color: g ? 'rgba(235,238,250,0.85)' : INK }}>{badge}</div>
      ) : null}
      <div style={{ marginTop: 16, fontWeight: 800, fontSize: 30, opacity: 0.7 }}>{views}</div>
    </div>
  );
};

const SUCCESS = [
  { text: "J'AI TOUT PLAQUÉ À\u00a019\u00a0ANS", badge: '→ 10 K€ / MOIS', avatar: '🤑', name: '@max.libre', views: '👁 8,1 M', x: 0.27, y: 0.29, rot: -8 },
  { text: 'PAS DE DIPLÔME', badge: '→ PROPRIO À 22 ANS', avatar: '🏠', name: '@sarah.invest', views: '👁 5,6 M', x: 0.73, y: 0.29, rot: 7 },
];
const GREY_LINES = ['→ GALÈRE', '→ 0 VUE', '→ RETOUR CHEZ SES PARENTS', '→ ON NE SAIT PAS', '→ PETITS BOULOTS', '→ ABANDONNÉ'];

const Feed: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  if (!['feed', 'seize', 'devenu', 'million', 'partout', 'milliers', 'lache', 'galerent', 'personne'].includes(shot)) return null;
  const close = ['seize'].includes(shot);
  const main = popAt(f, KEY.mec, 14) * (1 - lerp(f, [KEY.milliers - 2, KEY.milliers + 8], [0, 1]));
  const badge = f >= KEY.million - 2 ? '→ MILLIONNAIRE 💸' : '';
  const hl = lerp(f, [KEY.seize - 2, KEY.seize + 6], [0, 1]);
  const ghosts = lerp(f, [KEY.milliers - 4, KEY.milliers + 30], [0, 1]);
  const dim = lerp(f, [KEY.personne - 2, KEY.personne + 10], [0, 1.5]); // la grille s'efface : son visage reste lisible
  const els: React.ReactNode[] = [];
  // Les milliers d'autres : une grille de cartes grises, sans couleur, sans vues.
  if (ghosts > 0.001 && ['milliers', 'lache', 'personne'].includes(shot)) {
    const cols = 4;
    const head = project(HERO_HEAD, vf);
    const cam = cameraVideo(vf);
    const headR = (0.26 * (HEIGHT / 2)) / Math.tan((cam.fov * Math.PI) / 360) / Math.max(head.depth, 0.1);
    for (let k = 0; k < 20; k++) {
      const c = k % cols;
      const r = Math.floor(k / cols);
      // Centre réel de la carte (elle est réduite ×0,36 autour de son propre centre : ~245 × 120–150 px à l'écran).
      const cx = WIDTH / 2 + (c - 1.5) * 262;
      const cy = HEIGHT * 0.24 + 165 + r * 176; // 1re rangée à ~30 % (sous les sous-titres), dernière à ~73 %
      // Rien devant le visage : on saute toute carte dont le rectangle touche la tête (cheveux compris) + une marge.
      const dx = Math.max(Math.abs(cx - head.x) - 124, 0);
      const dy = Math.max(Math.abs(cy - head.y) - 78, 0);
      if (Math.hypot(dx, dy) < headR * 1.08 + 24) continue;
      const s = lerp(ghosts, [k / 25, k / 25 + 0.2], [0, 1]);
      els.push(
        <div key={`g${k}`} style={{ position: 'absolute', left: cx, top: cy, transform: 'translate(-50%, -50%)', opacity: 1 - 0.45 * dim }}>
          <Card text="J'AI LÂCHÉ L'ÉCOLE" badge={GREY_LINES[k % GREY_LINES.length]} avatar="🙂" name="@anonyme" views="👁 0" s={s} grey={1} scale={0.36} />
        </div>,
      );
    }
  }
  // Partout : d'autres réussites autour de lui.
  SUCCESS.forEach((c, i) => {
    const s = popAt(f, KEY.partout + i * 3, 12) * (1 - lerp(f, [KEY.milliers - 2, KEY.milliers + 8], [0, 1]));
    if (s < 0.01) return;
    els.push(
      <div key={`s${i}`} style={{ position: 'absolute', left: WIDTH * c.x, top: HEIGHT * c.y, transform: 'translate(-50%, -50%)' }}>
        <Card {...c} s={s} scale={0.56} />
      </div>,
    );
  });
  // La réussite qu'il regarde.
  if (main > 0.01) {
    els.push(
      <div key="main" style={{ position: 'absolute', left: WIDTH / 2 - (shot === 'partout' ? 0 : 0), top: HEIGHT * (close ? 0.74 : 0.66), transform: 'translate(-50%, -50%)' }}>
        <Card text={"J'AI QUITTÉ L'ÉCOLE À\u00a016\u00a0ANS"} badge={badge} avatar="😎" name="@lucas.success" views="❤️ 1,2 M   👁 12,4 M" s={main} scale={shot === 'partout' ? 0.62 : close ? 0.82 : 0.95} hl={hl} />
        {f >= KEY.million - 2 && shot !== 'partout' ? (
          <div style={{ position: 'absolute', right: -40, top: -70, opacity: Math.min(main * 2, 1) }}>
            <LottieEmoji code="1f4b8" size={170} />
          </div>
        ) : null}
      </div>,
    );
  }
  // Personne ne les filme.
  const nobody = popAt(f, KEY.personne + 2, 14);
  if (shot === 'personne' && nobody > 0.01) {
    els.push(
      <div key="cam" style={{ position: 'absolute', left: WIDTH / 2, top: HEIGHT * 0.69, transform: `translate(-50%, -50%) scale(${(0.5 + 0.5 * nobody) * 0.85})`, opacity: Math.min(nobody * 2, 1) }}>
        <div style={{ position: 'relative', width: 300, height: 300, borderRadius: 150, background: 'rgba(12,16,40,0.85)', border: '6px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 150, boxShadow: '0 24px 60px rgba(5,8,25,0.6)' }}>
          🎥
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <LottieEmoji code="274c" size={250} loop={false} />
          </div>
        </div>
      </div>,
    );
  }
  return <AbsoluteFill>{els}</AbsoluteFill>;
};

/* -------------------------------------------------------------------------- */
/*  Fin : boutons, bannière, jauge « verre »                                    */
/* -------------------------------------------------------------------------- */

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
    <Tally />
    <Feed />
    <Buttons />
    <Gauge subs={subscribers} />
    <Captions />
    <CircleReveal />
  </AbsoluteFill>
);
