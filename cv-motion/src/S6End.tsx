import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, E, lerp, lettres, spr } from './lib';
import { Full, Svg } from './ui';
import { FLOOR, R, S1Intro } from './S1Intro';

const FS = 300;
const BASE = 880;
const L = lettres('CLAUDE', FS, 8, 540);
const PILLS = [['Typo cinétique', 'Morphing', '3D'], ['Particules', 'Sound design']];
export const APEX = 103;

export const S6End: React.FC = () => {
  const f = useCurrentFrame();
  const sort = lerp(f, 76, 90, 0, 1, E.in);
  const shrink = lerp(f, 82, APEX, 0, 1, E.inOut);
  const r = 1500 + (R - 1500) * shrink;
  const cy = 960 + (FLOOR - 430 - R - 960) * shrink;
  const track = lerp(f, 4, 40, 0.7, 0.3);
  let k = 0;
  return (
    <Full style={{ background: C.orange, overflow: 'hidden' }}>
      {f >= 82 && (
        <>
          <S1Intro fr={f - 120} sansBalle={f < APEX} />
          {f < APEX && (
            <Svg>
              <circle cx={540} cy={cy} r={r} fill={C.orange} />
            </Svg>
          )}
        </>
      )}
      <Full style={{ opacity: 1 - sort, transform: `scale(${1 - 0.12 * sort})`, transformOrigin: '540px 960px' }}>
        <Svg>
          {[...'CLAUDE'].map((ch, i) => {
            const p = spr(f, -2 + i * 1.6, { damping: 10, stiffness: 200, mass: 0.6 });
            const y = BASE - (1 - p) * 520;
            return (
              <text
                key={i}
                transform={`translate(${L.xs[i]} ${y}) rotate(${(1 - p) * (i % 2 ? 14 : -14)})`}
                textAnchor="middle"
                fontFamily="Anton"
                fontSize={FS}
                fill={C.noir}
                opacity={p > 0.01 ? 1 : 0}
              >
                {ch}
              </text>
            );
          })}
          <line x1={540 - lerp(f, 16, 32, 0, 160)} x2={540 + lerp(f, 16, 32, 0, 160)} y1={1012} y2={1012} stroke={C.noir} strokeWidth={5} strokeLinecap="round" />
        </Svg>
        <div
          style={{
            position: 'absolute',
            top: 912,
            width: '100%',
            textAlign: 'center',
            fontFamily: 'Outfit',
            fontWeight: 800,
            fontSize: 50,
            color: C.noir,
            letterSpacing: `${track}em`,
            paddingLeft: `${track}em`,
            opacity: lerp(f, 8, 18, 0, 1, E.lin),
          }}
        >
          MOTION DESIGNER
        </div>
        <div style={{ position: 'absolute', top: 1060, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          {PILLS.map((row, ri) => (
            <div key={ri} style={{ display: 'flex', gap: 16 }}>
              {row.map((t) => {
                const p = spr(f, 20 + k++ * 3, { damping: 9, stiffness: 260, mass: 0.5 });
                return (
                  <div
                    key={t}
                    style={{
                      border: `3.5px solid ${C.noir}`,
                      borderRadius: 60,
                      padding: '14px 30px',
                      fontFamily: 'Outfit',
                      fontWeight: 700,
                      fontSize: 36,
                      color: C.noir,
                      transform: `scale(${p})`,
                    }}
                  >
                    {t}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', top: 1290, width: '100%', display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              background: C.noir,
              color: C.creme,
              borderRadius: 60,
              padding: '22px 40px',
              fontFamily: 'Outfit',
              fontWeight: 800,
              fontSize: 36,
              letterSpacing: '0.14em',
              transform: `scale(${spr(f, 40, { damping: 11, stiffness: 220, mass: 0.6 })})`,
            }}
          >
            <div style={{ position: 'relative', width: 20, height: 20 }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: 10, background: C.lime }} />
              <div
                style={{
                  position: 'absolute',
                  inset: -((f - 40) % 30) * 0.6,
                  borderRadius: '50%',
                  border: `2px solid ${C.lime}`,
                  opacity: f > 40 ? 1 - ((f - 40) % 30) / 30 : 0,
                }}
              />
            </div>
            DISPONIBLE MAINTENANT
          </div>
        </div>
      </Full>
    </Full>
  );
};
