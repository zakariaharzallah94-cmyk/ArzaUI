import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Outfit';
import { A_CAFE, CHUNKS, CTA_FROM, HEIGHT, KEY, P, PAD_AT, RINGS, VIDEO_DURATION, Vec3, WIDTH, lerp, popAt, project, ringState, setAt, shotAt, springAt, warp, window01 } from './timeline';

const { fontFamily } = loadFont('normal', { weights: ['700', '800', '900'], subsets: ['latin', 'latin-ext'] });

/*
 * Motion design 2D du style « studio premium » : sous-titres mot par mot (mot-clé sur une pastille jaune),
 * étiquettes accrochées aux anneaux (projection 3D -> écran), tampon « PAYÉ », bulle « ??? », horloge de nuit,
 * post-it écrit à la main, « Zzz », puis fin avec « Et toi ? », 2 boutons, bannière et jauge « verre ».
 */

const INK = '#1e1650';
const STROKE = 'rgba(26,16,80,0.55)';
const SHADOW = '0 10px 30px rgba(20,10,70,0.45)';
export const BUTTONS: [string, string] = ['JE NOTE TOUT', 'TOUT EN TÊTE 🤯'];

/* -------------------------------------------------------------------------- */
/*  Ouverture : cercle jaune qui s'ouvre autour du visage                       */
/* -------------------------------------------------------------------------- */

const CircleReveal: React.FC = () => {
  const vf = useCurrentFrame();
  if (vf > 10) return null;
  const r = lerp(vf, [0, 9], [30, 120]);
  const c = project([A_CAFE[0], 1.64, 0.02], 0);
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

/** « Et toi ? » : grand titre + question, mot-clé sur pastille, 👇 qui rebondit (textes tirés du script). */
const CtaCaption: React.FC<{ c: Chunk; vf: number }> = ({ c, vf }) => {
  const t = vf - c.from;
  const s1 = popAt(t, 0, 14);
  const s2 = springAt(t, 6, 10);
  const pill = springAt(t, 12, 10);
  const body = c.text.replace(/👇/g, '').replace(/^ET TOI\s*\?\s*/, '').trim();
  // Dernier mot-clé *…* = pastille ; le reste de la question au-dessus, sans astérisques.
  const m = body.match(/^(.*)\*([^*]+)\*\s*$/);
  const line = (m ? m[1] : body).replace(/\*/g, '').trim();
  const kw = m ? m[2].trim() : '';
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 230, fontFamily, textAlign: 'center' }}>
      <div style={{ fontSize: 132, fontWeight: 900, color: '#fff', letterSpacing: -2, transform: `scale(${0.6 + 0.4 * s1})`, opacity: Math.min(s1 * 2, 1), WebkitTextStroke: `11px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW }}>ET TOI ?</div>
      <div style={{ marginTop: 6, fontSize: 52, fontWeight: 800, color: '#fff', opacity: s2, transform: `translateY(${(1 - s2) * 20}px)`, WebkitTextStroke: `6px ${STROKE}`, paintOrder: 'stroke fill', textShadow: SHADOW, padding: '0 60px' }}>{line}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10 }}>
        {kw ? (
          <div style={{ position: 'relative', isolation: 'isolate', fontSize: 62, fontWeight: 900, color: INK, padding: '2px 22px', opacity: Math.min(pill * 2, 1) }}>
            <span style={{ position: 'absolute', inset: 0, borderRadius: 18, background: `linear-gradient(180deg, #ffe37a, ${P.accent})`, transform: `scaleX(${pill}) rotate(-1.5deg)`, transformOrigin: 'left center', zIndex: -1, boxShadow: '0 12px 28px rgba(20,10,70,0.35)' }} />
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
 * Place un élément sur un point 3D projeté ; échelle selon la distance. align « left » : le bord gauche de
 * l'élément est sur le point (étiquette à droite d'un anneau). Jamais coupé par le bord (36 px de marge).
 */
const Anchored: React.FC<{ at: Vec3; vf: number; base?: number; w?: number; minS?: number; maxS?: number; children: React.ReactNode; dx?: number; dy?: number; align?: 'center' | 'left' }> = ({
  at,
  vf,
  base = 2.4,
  w = 0,
  minS = 0.7,
  maxS = 1.45,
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
  const right = yy > 0.45 && yy < 0.85 ? 130 : 36; // icônes TikTok (j'aime, commentaires) à droite
  if (align === 'left') {
    if (w) x = Math.min(Math.max(x, 36), WIDTH - right - w * s);
  } else if (w) {
    const half = (w * s) / 2;
    x = Math.min(Math.max(x, half + 36), WIDTH - right - half);
  }
  return (
    <div style={{ position: 'absolute', left: x, top: p.y + dy * s, transform: `${align === 'left' ? 'translate(0, -50%)' : 'translate(-50%, -50%)'} scale(${s})`, transformOrigin: align === 'left' ? 'left center' : 'center' }}>
      {children}
    </div>
  );
};

const Check: React.FC<{ bg: string; fg: string; size?: number }> = ({ bg, fg, size = 46 }) => (
  <div style={{ width: size, height: size, borderRadius: size, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px rgba(20,10,70,0.25)', flex: 'none' }}>
    <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24">
      <path d="M4 12.5 L10 18 L20 6" stroke={fg} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  </div>
);

/** Étiquette d'un anneau : verre blanc ; une coche apparaît quand la boucle se ferme. */
const RingLabel: React.FC<{ label: string; color: string; s: number; done: number; out: number; size?: number; dim?: number; strike?: boolean }> = ({ label, color, s, done, out, size = 56, dim = 0, strike = true }) => {
  if (s < 0.01 || out > 0.99) return null;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: `10px 24px 10px ${done > 0.05 ? 12 : 22}px`,
        borderRadius: 40,
        background: `rgba(255,255,255,${0.92 - 0.25 * dim})`,
        border: `3px solid ${color}`,
        boxShadow: '0 14px 32px rgba(20,10,70,0.4)',
        transform: `translateX(${(1 - s) * -30}px) scale(${(0.7 + 0.3 * s) * (1 - 0.4 * out)})`,
        transformOrigin: 'left center',
        opacity: Math.min(s * 2, 1) * (1 - out),
        fontFamily,
        fontWeight: 900,
        fontSize: size,
        color: INK,
        whiteSpace: 'nowrap',
        textDecoration: strike && done > 0.6 ? 'line-through' : 'none',
        textDecorationThickness: 5,
      }}
    >
      {done > 0.05 ? <div style={{ transform: `scale(${done})` }}><Check bg={P.accent2} fg={INK} size={size * 0.95} /></div> : null}
      {label}
    </div>
  );
};

/** Tampon « PAYÉ » qui s'abat sur la liste. */
const Stamp: React.FC<{ s: number }> = ({ s }) => (
  <div
    style={{
      padding: '8px 26px',
      borderRadius: 16,
      border: '7px solid #20c997',
      color: '#20c997',
      background: 'rgba(255,255,255,0.9)',
      fontFamily,
      fontWeight: 900,
      fontSize: 68,
      letterSpacing: 4,
      transform: `rotate(-12deg) scale(${2.2 - 1.2 * s})`,
      opacity: Math.min(s * 3, 1),
      boxShadow: '0 14px 32px rgba(20,10,70,0.35)',
    }}
  >
    PAYÉ
  </div>
);

/** Bulle de pensée vide : « ??? ». */
const Thought: React.FC<{ s: number; f: number }> = ({ s, f }) => (
  <div style={{ position: 'relative', transform: `scale(${0.4 + 0.6 * s})`, opacity: Math.min(s * 2, 1), transformOrigin: 'left bottom' }}>
    <div style={{ padding: '14px 36px', borderRadius: 50, background: '#ffffff', boxShadow: '0 18px 40px rgba(20,10,70,0.35)', fontFamily, fontWeight: 900, fontSize: 84, color: INK, letterSpacing: 6, whiteSpace: 'nowrap' }}>
      {['?', '?', '?'].map((q, i) => (
        <span key={i} style={{ display: 'inline-block', transform: `translateY(${-10 * Math.max(0, Math.sin((f - i * 5) * 0.22))}px)` }}>
          {q}
        </span>
      ))}
    </div>
    <div style={{ position: 'absolute', left: 6, bottom: -26, width: 30, height: 30, borderRadius: 15, background: '#fff' }} />
    <div style={{ position: 'absolute', left: -14, bottom: -48, width: 16, height: 16, borderRadius: 8, background: '#fff' }} />
  </div>
);

/** Horloge de la nuit. */
const Clock: React.FC<{ s: number; f: number }> = ({ s, f }) => {
  const min = f > KEY.loop + 34 ? '08' : '07';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 28px', borderRadius: 40, background: 'rgba(14,12,40,0.72)', border: '2px solid rgba(160,180,255,0.45)', boxShadow: '0 0 30px rgba(120,140,255,0.35)', transform: `scale(${0.5 + 0.5 * s})`, opacity: Math.min(s * 2, 1), fontFamily, fontWeight: 800, fontSize: 64, color: '#cfd8ff', letterSpacing: 3 }}>
      <span style={{ fontSize: 50 }}>🌙</span>
      03<span style={{ opacity: Math.floor(f / 15) % 2 ? 0.25 : 1 }}>:</span>
      {min}
    </div>
  );
};

/** Post-it écrit à la main, lettre par lettre (« quoi », puis « quand », sur la voix) ; coche quand c'est prévu. */
const STICKY: { label: string; text: string; at: number }[] = [
  { label: 'QUOI', text: 'OUVRIR LE DOSSIER', at: KEY.quoi - 4 },
  { label: 'QUAND', text: 'DEMAIN, 9H', at: KEY.quand - 3 },
];
const Sticky: React.FC<{ s: number; f: number }> = ({ s, f }) => {
  const check = popAt(f, KEY.quand + 12, 14);
  return (
    <div style={{ position: 'relative', width: 640, padding: '30px 40px 38px', background: 'linear-gradient(170deg, #fff3a0, #ffe066 60%, #ffd23f)', boxShadow: '0 24px 50px rgba(10,6,40,0.5)', transform: `rotate(-4deg) scale(${0.5 + 0.5 * s})`, opacity: Math.min(s * 2, 1), borderRadius: 6, fontFamily, color: INK }}>
      <div style={{ position: 'absolute', top: -16, left: 190, width: 140, height: 34, background: 'rgba(255,255,255,0.55)', transform: 'rotate(3deg)' }} />
      <div style={{ fontSize: 36, fontWeight: 900, letterSpacing: 2, marginBottom: 14 }}>PROCHAINE ÉTAPE ✍️</div>
      {STICKY.map((l) => {
        const n = Math.floor(lerp(f, [l.at, l.at + 14], [0, l.text.length], null));
        const lab = lerp(f, [l.at - 2, l.at + 2], [0, 1]);
        return (
          <div key={l.label} style={{ marginTop: 6, opacity: lab }}>
            <div style={{ fontSize: 40, fontWeight: 800, opacity: 0.85, letterSpacing: 2 }}>{l.label}</div>
            <div style={{ fontSize: 52, fontWeight: 900, lineHeight: 1.05, minHeight: 56, whiteSpace: 'nowrap' }}>{l.text.slice(0, n)}</div>
          </div>
        );
      })}
      {check > 0.01 ? (
        <div style={{ position: 'absolute', right: -26, bottom: -26, transform: `scale(${check})` }}>
          <Check bg={P.accent2} fg={INK} size={96} />
        </div>
      ) : null}
    </div>
  );
};

const Zzz: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ position: 'relative', width: 200, height: 160, fontFamily, fontWeight: 900, color: '#ffffff', textShadow: SHADOW, WebkitTextStroke: `5px ${STROKE}`, paintOrder: 'stroke fill' }}>
    {[0, 1, 2].map((i) => {
      const t = f - KEY.sleep - 4 - i * 7;
      const a = lerp(t, [0, 6], [0, 1]);
      return (
        <div key={i} style={{ position: 'absolute', left: i * 52, top: 110 - i * 50 - Math.sin(f * 0.08 + i) * 6, fontSize: 56 + i * 16, opacity: a }}>
          Z
        </div>
      );
    })}
  </div>
);

const Attached: React.FC = () => {
  const vf = useCurrentFrame();
  const f = warp(vf);
  const set = setAt(vf);
  const shot = shotAt(vf).id;
  const els: React.ReactNode[] = [];

  // Étiquettes des anneaux (commandes, « fini / pas fini », tâches de la nuit).
  for (const r of RINGS) {
    if (r.set !== set) continue;
    const st = ringState(r, f, vf);
    const isOrder = r.id.startsWith('o');
    const isTask = r.id.startsWith('t');
    const isZeig = r.id === 'fini' || r.id === 'pasfini';
    const showLabel = (isOrder && ['hook', 'list', 'proud', 'tap', 'pay', 'poof'].includes(shot)) || (isZeig && ['zeig', 'zeigOpen', 'zeigClose'].includes(shot)) || (isTask && ['nightTask1', 'nightTask2', 'nightTask3'].includes(shot) && st.go < 0.05);
    if (!showLabel) continue;
    const out = isOrder || r.id === 'fini' ? st.burst : 0;
    const label = r.id === 'pasfini' ? 'PAS FINI…' : r.label;
    const above = r.id === 'pasfini' && shot === 'zeigClose';
    const size = isTask ? 50 : 56;
    const tight = ['tap', 'nightTask1', 'nightTask2', 'nightTask3', 'zeigClose'].includes(shot);
    els.push(
      <Anchored
        key={r.id}
        at={above ? [st.at[0], st.at[1] + r.size * 2.1, st.at[2]] : [st.at[0] + r.size * 2.3, st.at[1], st.at[2]]}
        vf={vf}
        base={2.5}
        minS={shot === 'pay' ? 0.6 : 0.8}
        maxS={tight ? 1.0 : 1.15}
        w={label.length * 0.62 * size + 56 + (st.close > 0.05 ? size + 12 : 0)}
        align={above ? 'center' : 'left'}
      >
        <RingLabel label={label} color={r.color} s={r.id === 'fini' ? st.s * st.close : st.s} done={r.id === 'pasfini' ? 0 : st.close} out={out} size={size} strike={isOrder} />
      </Anchored>,
    );
  }

  // Tampon « PAYÉ » sur la liste.
  const stamp = popAt(f, KEY.close + 4, 6) * (1 - lerp(f, [KEY.poof, KEY.poof + 6], [0, 1]));
  if (['pay', 'poof'].includes(shot) && stamp > 0.01) {
    els.push(
      <Anchored key="stamp" at={[A_CAFE[0] + 0.66, 1.8, 0.2]} vf={vf} base={3.6} minS={0.9} w={300}>
        <Stamp s={stamp} />
      </Anchored>,
    );
  }
  // Tête vide.
  const blank = popAt(f, KEY.blank, 14);
  if (shot === 'blank' && blank > 0.01) {
    els.push(
      <Anchored key="thought" at={[A_CAFE[0] + 0.36, 1.8, 0.1]} vf={vf} base={1.9} w={280}>
        <Thought s={blank} f={f} />
      </Anchored>,
    );
  }
  // L'horloge de la nuit.
  const clock = popAt(f, KEY.loop - 4, 14);
  if (shot === 'loop' && clock > 0.01) {
    els.push(
      <div key="clock" style={{ position: 'absolute', left: WIDTH / 2, top: HEIGHT * 0.305, transform: 'translate(-50%, -50%)' }}>
        <Clock s={clock} f={f} />
      </div>,
    );
  }
  // Le post-it.
  const sticky = popAt(f, KEY.write, 16);
  if (['write', 'writeClose', 'quoi'].includes(shot) && sticky > 0.01) {
    els.push(
      <div key="sticky" style={{ position: 'absolute', left: WIDTH / 2, top: HEIGHT * 0.705, transform: 'translate(-50%, -50%)' }}>
        <Sticky s={sticky} f={f} />
      </div>,
    );
  }
  void PAD_AT;
  // Il dort.
  if (shot === 'sleep' && f > KEY.sleep) {
    els.push(
      <Anchored key="zzz" at={[0.2, 1.0, -1.0]} vf={vf} base={2.8}>
        <Zzz f={f} />
      </Anchored>,
    );
  }
  void window01;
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
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 28px 16px 16px', borderRadius: 50, background: primary ? `linear-gradient(180deg, #ffe37a, ${P.accent})` : '#ffffff', boxShadow: '0 16px 34px rgba(20,10,70,0.4)', transform: `scale(${0.4 + 0.6 * s})`, opacity: Math.min(s * 2, 1), fontFamily, fontWeight: 900, fontSize: 40, color: INK, whiteSpace: 'nowrap' }}>
      <div style={{ width: 62, height: 62, borderRadius: 32, background: INK, color: primary ? P.accent : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38 }}>{n}</div>
      {label}
    </div>
  );
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1135 }}>
      <div style={{ display: 'flex', gap: 22 }}>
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
