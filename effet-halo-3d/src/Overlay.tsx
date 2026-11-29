import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Outfit';
import { A_POS, B_POS, CHUNKS, CTA_FROM, GOLD, HEIGHT, KEY, P, VIDEO_DURATION, Vec3, WIDTH, lerp, popAt, project, shotAt, springAt, warp, window01 } from './timeline';

const { fontFamily } = loadFont('normal', { weights: ['700', '800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Motion design 2D du style « studio premium » : sous-titres mot par mot (mot-clé sur une pastille jaune),
 * cartes de qualités, bulles et badges qui suivent les personnages (projection 3D -> écran), fin avec
 * « Et toi ? », 2 boutons, bannière et jauge « verre ».
 */

const INK = '#1e1650';
const STROKE = 'rgba(26,16,80,0.55)';
const SHADOW = '0 10px 30px rgba(20,10,70,0.45)';

/* -------------------------------------------------------------------------- */
/*  Ouverture : cercle jaune qui s'ouvre autour du visage                       */
/* -------------------------------------------------------------------------- */

const CircleReveal: React.FC = () => {
  const vf = useCurrentFrame();
  if (vf > 10) return null;
  const r = lerp(vf, [0, 9], [30, 120]);
  const c = project([A_POS[0], 1.64, 0.02], 0);
  const cx = (c.x / WIDTH) * 100;
  const cy = (c.y / HEIGHT) * 100;
  return <AbsoluteFill style={{ background: P.accent, WebkitMaskImage: `radial-gradient(circle at ${cx}% ${cy}%, transparent ${r}%, black ${r + 0.4}%)` }} />;
};

/* -------------------------------------------------------------------------- */
/*  Sous-titres                                                                  */
/* -------------------------------------------------------------------------- */

type Chunk = (typeof CHUNKS)[number];

const Word: React.FC<{ w: string; key_: boolean; t: number; size: number }> = ({ w, key_, t, size }) => {
  const s = springAt(t, 0, 6);
  const pill = key_ ? springAt(t, 0, 5) : 0;
  const onPill = key_ && pill >= 0.6;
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
            background: `linear-gradient(180deg, #ffe37a, ${P.accent})`,
            transform: `scaleX(${0.55 + 0.45 * pill}) rotate(-2deg)`,
            opacity: Math.min(pill * 3, 1),
            transformOrigin: 'left center',
            zIndex: -1,
            boxShadow: '0 12px 28px rgba(20,10,70,0.35)',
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
    .filter((x) => !/^[.,:;…]+$/.test(x.w));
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
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 230, fontFamily, textAlign: 'center' }}>
      <div style={{ fontSize: 132, fontWeight: 900, color: '#fff', letterSpacing: -2, transform: `scale(${0.6 + 0.4 * s1})`, opacity: Math.min(s1 * 2, 1), WebkitTextStroke: `11px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW }}>ET TOI ?</div>
      <div style={{ marginTop: 6, fontSize: 52, fontWeight: 800, color: '#fff', opacity: s2, transform: `translateY(${(1 - s2) * 20}px)`, WebkitTextStroke: `6px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, padding: '0 60px' }}>
        TU T'ES DÉJÀ FAIT AVOIR PAR UNE
      </div>
      <div style={{ position: 'relative', isolation: 'isolate', marginTop: 10, fontSize: 62, fontWeight: 900, color: INK, padding: '2px 22px', opacity: Math.min(pill * 2, 1) }}>
        <span style={{ position: 'absolute', inset: 0, borderRadius: 18, background: `linear-gradient(180deg, #ffe37a, ${P.accent})`, transform: `scaleX(${pill}) rotate(-1.5deg)`, transformOrigin: 'left center', zIndex: -1, boxShadow: '0 12px 28px rgba(20,10,70,0.35)' }} />
        PREMIÈRE IMPRESSION ?
      </div>
      <div style={{ fontSize: 70, marginTop: 4, opacity: pill, transform: `translateY(${Math.abs(Math.sin(t * 0.18)) * 12}px)` }}>👇</div>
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
/*  Éléments accrochés aux personnages                                          */
/* -------------------------------------------------------------------------- */

/** Place un élément centré sur un point 3D projeté ; échelle selon la distance. */
const Anchored: React.FC<{ at: Vec3; vf: number; base?: number; w?: number; minS?: number; children: React.ReactNode; dx?: number; dy?: number }> = ({ at, vf, base = 2.4, w = 0, minS = 0.7, children, dx = 0, dy = 0 }) => {
  const p = project(at, vf);
  if (!p.visible) return null;
  const s = Math.min(Math.max(base / p.depth, minS), 1.45);
  // Jamais coupé par le bord : on garde l'élément (largeur w à l'échelle 1) à 36 px des bords.
  const half = (w * s) / 2 + 36;
  const x = w ? Math.min(Math.max(p.x + dx, half), WIDTH - half) : p.x + dx;
  return (
    <div style={{ position: 'absolute', left: x, top: p.y + dy, transform: `translate(-50%, -50%) scale(${s})`, transformOrigin: 'center' }}>{children}</div>
  );
};

const Check: React.FC<{ bg: string; fg: string; size?: number }> = ({ bg, fg, size = 46 }) => (
  <div style={{ width: size, height: size, borderRadius: size, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px rgba(20,10,70,0.25)' }}>
    <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24">
      <path d="M4 12.5 L10 18 L20 6" stroke={fg} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  </div>
);

/** Carte de qualité : verre blanc, puis dorée ; reflet qui passe. */
const QualityCard: React.FC<{ label: string; at: number; goldAt: number; outAt: number; f: number }> = ({ label, at, goldAt, outAt, f }) => {
  const s = popAt(f, at, 16);
  const out = springAt(f, outAt, 10);
  const g = lerp(f, [goldAt, goldAt + 8], [0, 1]);
  const shine = lerp(f, [goldAt + 2, goldAt + 18], [-60, 160]);
  const pulse = 1 + (at === KEY.card1 ? 0.1 * window01(f, 205, 209, 212, 220) : 0);
  if (s < 0.01 || out > 0.99) return null;
  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '16px 28px 16px 18px',
        borderRadius: 28,
        background: g > 0 ? `linear-gradient(135deg, rgba(255,240,170,${0.9 * g + 0.1}), rgba(255,196,40,${g}))` : 'rgba(255,255,255,0.9)',
        border: '3px solid rgba(255,255,255,0.95)',
        boxShadow: `0 18px 40px rgba(20,10,70,0.45), 0 0 0 2px rgba(30,22,80,${0.35 * g}), 0 0 ${40 * g}px rgba(255,210,70,${0.6 * g})`,
        transform: `scale(${(0.6 + 0.4 * s) * (1 - out * 0.4) * pulse}) rotate(${(1 - s) * -6}deg)`,
        opacity: Math.min(s * 2, 1) * (1 - out),
        fontFamily,
        fontWeight: 900,
        fontSize: 54,
        letterSpacing: 0.5,
        color: INK,
        whiteSpace: 'nowrap',
      }}
    >
      <Check bg={g > 0.5 ? '#ffffff' : P.accent} fg={INK} size={66} />
      {label}
      <div style={{ position: 'absolute', top: -20, bottom: -20, left: `${shine}%`, width: '30%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.75), transparent)', transform: 'skewX(-20deg)' }} />
    </div>
  );
};

/** Bulle de dialogue (queue vers le personnage). */
const Bubble: React.FC<{ children: React.ReactNode; s: number; tail: 'left' | 'right'; badge?: React.ReactNode }> = ({ children, s, tail, badge }) => (
  <div style={{ position: 'relative', transform: `scale(${0.5 + 0.5 * s})`, opacity: Math.min(s * 2, 1), transformOrigin: tail === 'left' ? 'left bottom' : 'right bottom' }}>
    <div style={{ padding: '22px 38px', borderRadius: 38, background: '#ffffff', boxShadow: '0 18px 40px rgba(20,10,70,0.35)', fontFamily, fontWeight: 900, fontSize: 62, color: INK, whiteSpace: 'nowrap' }}>{children}</div>
    <div style={{ position: 'absolute', bottom: -16, [tail]: 34, width: 0, height: 0, borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderTop: '22px solid #ffffff' }} />
    {badge ? <div style={{ position: 'absolute', top: -44, right: -44 }}>{badge}</div> : null}
  </div>
);

const Dots: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ display: 'flex', gap: 14, padding: '8px 6px' }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ width: 34, height: 34, borderRadius: 17, background: INK, opacity: 0.75, transform: `translateY(${-8 * Math.max(0, Math.sin((f - i * 4) * 0.25))}px)` }} />
    ))}
  </div>
);

/** Badge rond : coche dorée, ou point d'interrogation qui vacille. */
const Badge: React.FC<{ kind: 'gold' | 'doubt' | 'mint'; s: number; f: number }> = ({ kind, s, f }) => {
  const bg = kind === 'gold' ? `linear-gradient(135deg, #fff1a8, ${GOLD} 55%, #e8a400)` : kind === 'mint' ? `linear-gradient(135deg, #b8ffe9, ${P.accent2})` : 'linear-gradient(135deg, #ffffff, #ff7ab6)';
  const wobble = kind === 'doubt' ? 10 * Math.sin(f * 0.35) * Math.exp(-Math.max(0, f - KEY.doubt) / 40) : 0;
  return (
    <div style={{ width: kind === 'doubt' ? 110 : 78, height: kind === 'doubt' ? 110 : 78, borderRadius: 60, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s}) rotate(${wobble}deg)`, boxShadow: `0 10px 26px rgba(20,10,70,0.4)${kind === 'gold' ? ', 0 0 30px rgba(255,210,70,0.8)' : ''}`, fontFamily, fontWeight: 900, fontSize: kind === 'doubt' ? 78 : 52, color: INK }}>
      {kind === 'doubt' ? '?' : (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <path d="M4 12.5 L10 18 L20 6" stroke={INK} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      )}
    </div>
  );
};

/** Éclat (étoile à 4 branches) sur le sourire. */
const Sparkle: React.FC<{ s: number; rot: number; size: number }> = ({ s, rot, size }) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100" style={{ transform: `scale(${s}) rotate(${rot}deg)`, filter: 'drop-shadow(0 0 12px rgba(255,236,150,0.95))' }}>
    <path d="M0 -50 C 6 -10, 10 -6, 50 0 C 10 6, 6 10, 0 50 C -6 10, -10 6, -50 0 C -10 -6, -6 -10, 0 -50 Z" fill="#fffbe6" />
  </svg>
);

const Attached: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const shot = shotAt(vf).id;
  const cardsShot = ['hookA', 'cardA', 'cards1', 'cards3', 'golden'].includes(shot);
  const cards = [
    { label: 'INTELLIGENT', at: KEY.card1, pos: [A_POS[0] + 0.48, 1.92, 0.15] as Vec3, goldAt: KEY.gold },
    { label: 'HONNÊTE', at: KEY.card2, pos: [A_POS[0] + 0.52, 1.64, 0.15] as Vec3, goldAt: KEY.gold + 4 },
    { label: 'COMPÉTENT', at: KEY.card3, pos: [A_POS[0] + 0.48, 1.36, 0.15] as Vec3, goldAt: KEY.gold + 8 },
  ];
  const dots = popAt(f, KEY.dots, 14) * (1 - springAt(f, KEY.smile - 4, 8));
  const spark = window01(f, KEY.smile + 2, KEY.smile + 8, KEY.smile + 20, KEY.smile + 28);
  const bubbleA = popAt(f, KEY.answerA, 14);
  const bubbleB = popAt(f, KEY.answerB, 14);
  const checkA = popAt(f, KEY.checkA, 14);
  const doubt = popAt(f, KEY.doubt, 14);
  const pillA = popAt(f, KEY.equal, 14);
  const pillB = popAt(f, KEY.equal + 4, 14);
  return (
    <AbsoluteFill>
      {cardsShot
        ? cards.map((c) => (
            <Anchored key={c.label} at={c.pos} vf={vf} base={2.2} minS={1} w={c.label.length * 33 + 140}>
              <QualityCard label={c.label} at={c.at} goldAt={c.goldAt} outAt={KEY.cardsOut + (c.at === KEY.card1 ? 0 : c.at === KEY.card2 ? 2 : 4)} f={f} />
            </Anchored>
          ))
        : null}
      {shot === 'silent' && dots > 0.01 ? (
        <Anchored at={[A_POS[0] + 0.32, 1.9, 0.2]} vf={vf} base={2.4} w={220}>
          <Bubble s={dots} tail="left">
            <Dots f={f} />
          </Bubble>
        </Anchored>
      ) : null}
      {shot === 'smile' && spark > 0.01 ? (
        <>
          <Anchored at={[A_POS[0] + 0.13, 1.53, 0.26]} vf={vf} base={1.2}>
            <Sparkle s={spark} rot={f * 3} size={90} />
          </Anchored>
          <Anchored at={[A_POS[0] + 0.14, 1.49, 0.24]} vf={vf} base={1.2}>
            <Sparkle s={spark * 0.6} rot={-f * 4} size={60} />
          </Anchored>
        </>
      ) : null}
      {shot === 'answerA' && bubbleA > 0.01 ? (
        <Anchored at={[A_POS[0] + 0.42, 1.8, 0.2]} vf={vf} base={2.55} w={440}>
          <Bubble s={bubbleA} tail="left" badge={checkA > 0.01 ? <Badge kind="gold" s={checkA} f={f} /> : undefined}>
            2 + 2 = 4
          </Bubble>
        </Anchored>
      ) : null}
      {shot === 'answerB' && bubbleB > 0.01 ? (
        <Anchored at={[B_POS[0] + 0.4, 1.8, 0.3]} vf={vf} base={2.55} w={440}>
          <Bubble s={bubbleB} tail="left">
            2 + 2 = 4
          </Bubble>
        </Anchored>
      ) : null}
      {shot === 'doubtB' && doubt > 0.01 ? (
        <Anchored at={[B_POS[0] + 0.32, 1.86, 0.15]} vf={vf} base={2.0} w={200}>
          <Badge kind="doubt" s={doubt * 1.8} f={f} />
        </Anchored>
      ) : null}
      {shot === 'equal' && pillA > 0.01 ? (
        <>
          {[
            { pos: [A_POS[0] + 0.06, 1.18, 0.36] as Vec3, s: pillA },
            { pos: [B_POS[0] - 0.06, 1.18, 0.42] as Vec3, s: pillB },
          ].map((p, i) => (
            <Anchored key={i} at={p.pos} vf={vf} base={3.6} w={400}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 24px 12px 14px', borderRadius: 44, background: 'rgba(255,255,255,0.94)', boxShadow: '0 16px 36px rgba(20,10,70,0.35)', transform: `scale(${0.4 + 0.6 * p.s})`, opacity: Math.min(p.s * 2, 1), fontFamily, fontWeight: 900, fontSize: 54, color: INK, whiteSpace: 'nowrap' }}>
                <Check bg={P.accent2} fg={INK} size={56} />2 + 2 = 4
              </div>
            </Anchored>
          ))}
        </>
      ) : null}
    </AbsoluteFill>
  );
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
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 28px 16px 16px', borderRadius: 50, background: primary ? `linear-gradient(180deg, #ffe37a, ${P.accent})` : '#ffffff', boxShadow: '0 16px 34px rgba(20,10,70,0.4)', transform: `scale(${0.4 + 0.6 * s})`, opacity: Math.min(s * 2, 1), fontFamily, fontWeight: 900, fontSize: 40, color: INK, whiteSpace: 'nowrap' }}>
      <div style={{ width: 62, height: 62, borderRadius: 32, background: INK, color: primary ? P.accent : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38 }}>{n}</div>
      {label}
    </div>
  );
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1135 }}>
      <div style={{ display: 'flex', gap: 22 }}>
        {btn('1', 'OUI, TROP SOUVENT', b1, true)}
        {btn('2', 'JAMAIS 😇', b2, false)}
      </div>
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          marginTop: 26,
          padding: '16px 30px',
          borderRadius: 20,
          background: 'linear-gradient(90deg, #e8487f, #ff7a3d)',
          boxShadow: '0 16px 40px rgba(20,10,70,0.45)',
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
  const from = CTA_FROM + 30; // ~1 s après « Et toi ? »
  const pressAt = VIDEO_DURATION - 40;
  const t = vf - from;
  if (t < 0) return null;
  const s = springAt(t, 0, 16);
  const fill = lerp(vf, [from + 8, from + 40], [0, subs / 1000]);
  const press = springAt(vf, pressAt, 8) * (1 - springAt(vf, pressAt + 6, 8));
  const done = vf >= pressAt + 5;
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 120, fontFamily }}>
      <div style={{ width: 860, padding: '26px 36px', borderRadius: 36, background: 'rgba(255,255,255,0.13)', border: '2px solid rgba(255,255,255,0.22)', boxShadow: '0 30px 60px rgba(20,10,70,0.45)', backdropFilter: 'blur(18px)', transform: `translateY(${(1 - s) * 80}px)`, opacity: s }}>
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
          <div style={{ padding: '14px 46px', borderRadius: 40, background: done ? 'transparent' : `linear-gradient(180deg, #ffe37a, ${P.accent})`, border: `3px solid ${P.accent}`, color: done ? '#ffffff' : INK, fontSize: 34, fontWeight: 900, letterSpacing: 1, transform: `scale(${1 - 0.1 * press})` }}>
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
