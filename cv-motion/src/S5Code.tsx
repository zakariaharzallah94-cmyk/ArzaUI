import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, E, lerp, spr } from './lib';
import { Full } from './ui';

type Tok = [string, string];
const K = C.orange;
const F = '#9AA8FF';
const N = C.lime;
const P = 'rgba(244,239,230,0.75)';
export const CODE: Tok[][] = [
  [['const', K], [' s = ', P], ['spring', F], ['({ frame, fps });', P]],
  [['const', K], [' x = ', P], ['interpolate', F], ['(s, [', P], ['0', N], [', ', P], ['1', N], ['], [', P], ['0', N], [', ', P], ['540', N], [']);', P]],
  [['return', K], [' <', P], ['Balle', N], [' x={x} />;', P]],
];
export const FRAPPE = [36, 88];
const total = CODE.reduce((s, l) => s + l.reduce((a, t) => a + t[0].length, 0), 0);

const Chiffre: React.FC<{ v: number }> = ({ v }) => (
  <span style={{ display: 'inline-block', width: '0.5em', textAlign: 'center' }}>{v}</span>
);

export const S5Code: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(lerp(f, 2, 34, 0, 100, E.out));
  const ch = String(n).split('').map(Number);
  const pop = f < 1 ? 0.35 : spr(f, -1, { damping: 11, stiffness: 200, mass: 0.6 });
  const pill = spr(f, 18, { damping: 12, stiffness: 210, mass: 0.6 });
  const typed = Math.floor(lerp(f, FRAPPE[0], FRAPPE[1], 0, total, E.lin));
  const grow = lerp(f, 100, 117, 0, 1, E.in);
  const pw = 520 + (1080 - 520) * grow;
  const ph = 190 + (1920 - 190) * grow;
  const py = 905 + (960 - 905) * grow;
  const mots = 'Chaque image de cette vidéo est écrite en code.'.split(' ');
  let reste = typed;
  return (
    <Full style={{ background: C.noir, overflow: 'hidden' }}>
      <Full style={{ background: `radial-gradient(circle at 50% 38%, ${C.orange}22, transparent 55%)` }} />
      <div
        style={{
          position: 'absolute',
          top: 420,
          width: '100%',
          textAlign: 'center',
          fontFamily: 'Anton',
          fontSize: 340,
          lineHeight: '360px',
          color: C.creme,
          transform: `scale(${0.6 + 0.4 * pop})`,
          opacity: 1,
        }}
      >
        {ch.map((v, i) => (
          <Chiffre key={`${ch.length}-${i}`} v={v} />
        ))}
        <span style={{ color: C.orange, fontSize: 200, marginLeft: 18 }}>%</span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 540 - (pw * pill) / 2,
          top: py - (ph * pill) / 2,
          width: pw * pill,
          height: ph * pill,
          borderRadius: 95 * (1 - grow),
          background: C.orange,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
        }}
      >
        <span style={{ fontFamily: 'Anton', fontSize: 150, color: C.noir, letterSpacing: '0.04em', transform: `scale(${1 + grow * 2})`, opacity: 1 - grow }}>CODE</span>
      </div>
      <div
        style={{
          position: 'absolute',
          top: 1035,
          left: 110,
          right: 110,
          textAlign: 'center',
          fontFamily: 'Outfit',
          fontWeight: 600,
          fontSize: 46,
          lineHeight: 1.25,
          color: 'rgba(244,239,230,0.8)',
          opacity: 1 - grow,
        }}
      >
        {mots.map((m, i) => {
          const p = lerp(f, 26 + i * 1.6, 38 + i * 1.6, 0, 1, E.out);
          return (
            <span key={i} style={{ display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 30}px)`, marginRight: '0.28em' }}>
              {m}
            </span>
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 70,
          right: 70,
          top: 1210,
          height: 270,
          borderRadius: 30,
          background: C.carte,
          border: '1.5px solid rgba(244,239,230,0.09)',
          boxShadow: '0 40px 80px rgba(0,0,0,0.45)',
          transform: `translateY(${(1 - spr(f, 28, { damping: 14, stiffness: 160 })) * 120}px)`,
          opacity: lerp(f, 28, 36, 0, 1, E.lin) * (1 - grow),
          overflow: 'hidden',
        }}
      >
        <div style={{ height: 54, display: 'flex', alignItems: 'center', gap: 12, padding: '0 26px', borderBottom: '1.5px solid rgba(244,239,230,0.07)' }}>
          {[C.orange, C.lime, C.bleu].map((c) => (
            <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />
          ))}
          <div style={{ flex: 1, textAlign: 'center', fontFamily: 'Outfit', fontWeight: 600, fontSize: 24, color: C.gris, marginRight: 70 }}>CvMotion.tsx</div>
        </div>
        <div style={{ padding: '22px 30px', fontFamily: 'DejaVu Sans Mono', fontSize: 28, lineHeight: '56px', whiteSpace: 'pre' }}>
          {CODE.map((ligne, li) => {
            const vis: React.ReactNode[] = [];
            let curseur: boolean;
            for (const [txt, c] of ligne) {
              if (reste <= 0) break;
              const part = txt.slice(0, reste);
              reste -= part.length;
              vis.push(
                <span key={vis.length} style={{ color: c }}>
                  {part}
                </span>,
              );
            }
            const avant = CODE.slice(0, li).reduce((s, l) => s + l.reduce((a, t) => a + t[0].length, 0), 0);
            const long = ligne.reduce((a, t) => a + t[0].length, 0);
            curseur = typed >= avant && (typed < avant + long || li === CODE.length - 1) && typed > 0;
            return (
              <div key={li} style={{ height: 56 }}>
                <span style={{ color: 'rgba(244,239,230,0.25)', marginRight: 26 }}>{li + 1}</span>
                {vis}
                {curseur && Math.floor(f / 14) % 2 === 0 ? <span style={{ background: C.orange, color: C.orange }}>▌</span> : null}
              </div>
            );
          })}
        </div>
      </div>
    </Full>
  );
};
