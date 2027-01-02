import React from 'react';
import { Easing, interpolateColors, useCurrentFrame } from 'remotion';
import { C, E, lerp, rnd, spr, stretch } from './lib';
import { Full, Svg } from './ui';

const TITRES = ['EASING', 'MORPHING', '3D', 'PARTICULES'];
const LEGENDES = ['Le bon rythme, au bon moment.', 'Une forme devient une autre.', 'Profondeur et perspective.', 'Chaque point a sa trajectoire.'];
const T = [0, 60, 120, 180];

const mix = (a: string, b: string, t: number) => interpolateColors(Math.min(1, Math.max(0, t)), [0, 1], [a, b]);

const Roll: React.FC<{ f: number; items: string[]; h: number; style: React.CSSProperties; delay?: number }> = ({ f, items, h, style, delay = 0 }) => (
  <div style={{ position: 'relative', height: h, overflow: 'hidden', ...style }}>
    {items.map((it, k) => {
      const t0 = T[k] + delay + (k === 0 ? 2 : 3);
      const inn = lerp(f, t0, t0 + 13, 0, 1, E.out);
      const out = k < items.length - 1 ? lerp(f, T[k + 1] + delay, T[k + 1] + delay + 7, 0, 1, E.in) : 0;
      if (inn <= 0 || out >= 1) return null;
      return (
        <div key={k} style={{ position: 'absolute', left: 0, right: 0, transform: `translateY(${(1 - inn) * 105 - out * 105}%)` }}>
          {it}
        </div>
      );
    })}
  </div>
);

/* ---------- 01 EASING : éditeur de courbes ---------- */
const BX = 160, BY = 700, BW = 760, BH = 400;
const EZ = [0.3, 1.25, 0.55, 1] as const;
const ez = Easing.bezier(...EZ);
const pt = (t: number, v: number) => [BX + BW * t, BY + BH - BH * v];

const Easing01: React.FC<{ d: number }> = ({ d }) => {
  const [x0, y0] = pt(0, 0);
  const [x1, y1] = pt(EZ[0], EZ[1]);
  const [x2, y2] = pt(EZ[2], EZ[3]);
  const [x3, y3] = pt(1, 1);
  const trace = lerp(d, 2, 22, 0, 1, E.inOut);
  const poign = lerp(d, 8, 14, 0, 1);
  const t = lerp(d, 22, 52, 0, 1, E.lin);
  const v = ez(t);
  const [px, py] = pt(t, v);
  const vit = (ez(t) - ez(Math.max(0, t - 1 / 30))) * 680;
  const sx = stretch(vit, 0.009, 0.5);
  const grille = lerp(d, 0, 10, 0, 1);
  const pop = (a: number) => spr(d, a, { damping: 10, stiffness: 260, mass: 0.5 });
  return (
    <Svg>
      <g opacity={grille}>
        <rect x={BX} y={BY} width={BW} height={BH} fill="none" stroke={C.creme} strokeOpacity={0.16} strokeWidth={2} rx={6} />
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`v${i}`} x1={BX + (i + 1) * 76} x2={BX + (i + 1) * 76} y1={BY} y2={BY + BH} stroke={C.creme} strokeOpacity={0.06} strokeWidth={2} />
        ))}
        {Array.from({ length: 4 }).map((_, i) => (
          <line key={`h${i}`} x1={BX} x2={BX + BW} y1={BY + (i + 1) * 80} y2={BY + (i + 1) * 80} stroke={C.creme} strokeOpacity={0.06} strokeWidth={2} />
        ))}
        <text x={BX + BW} y={BY + BH + 40} textAnchor="end" fontFamily="Outfit" fontWeight={600} fontSize={24} fill={C.creme} opacity={0.4} letterSpacing="0.15em">
          TEMPS →
        </text>
        <text x={BX} y={BY - 16} fontFamily="Outfit" fontWeight={600} fontSize={24} fill={C.creme} opacity={0.4} letterSpacing="0.15em">
          VALEUR
        </text>
      </g>
      <g opacity={poign}>
        <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={C.lime} strokeWidth={3} />
        <line x1={x3} y1={y3} x2={x2} y2={y2} stroke={C.lime} strokeWidth={3} />
      </g>
      <circle cx={x1} cy={y1} r={13 * pop(10)} fill={C.noir} stroke={C.lime} strokeWidth={4} />
      <circle cx={x2} cy={y2} r={13 * pop(13)} fill={C.noir} stroke={C.lime} strokeWidth={4} />
      <path
        d={`M${x0} ${y0} C${x1} ${y1} ${x2} ${y2} ${x3} ${y3}`}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - trace}
        fill="none"
        stroke={C.orange}
        strokeWidth={7}
        strokeLinecap="round"
      />
      {[
        [x0, y0, 2],
        [x3, y3, 20],
      ].map(([x, y, a], i) => (
        <rect key={i} x={-13} y={-13} width={26} height={26} fill={C.creme} transform={`translate(${x} ${y}) rotate(45) scale(${pop(a)})`} />
      ))}
      {d >= 22 && (
        <g>
          <line x1={px} y1={py} x2={px} y2={BY + BH} stroke={C.creme} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="6 8" />
          <line x1={px} y1={py} x2={BX} y2={py} stroke={C.creme} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="6 8" />
          <circle cx={px} cy={py} r={30} fill={C.orange} opacity={0.25} />
          <circle cx={px} cy={py} r={15} fill={C.orange} stroke={C.creme} strokeWidth={4} />
        </g>
      )}
      {[
        { y: 1225, lab: 'LINÉAIRE', c: '#5d5d6b', x: 200 + 680 * t, s: 1, g: false },
        { y: 1335, lab: 'EASING', c: C.orange, x: 200 + 680 * v, s: sx, g: true },
      ].map((r, i) => {
        const p = pop(4 + i * 3);
        return (
          <g key={i}>
            <line x1={200} x2={880} y1={r.y} y2={r.y} stroke={C.creme} strokeOpacity={0.14} strokeWidth={4} strokeLinecap="round" />
            <text x={200} y={r.y - 46} fontFamily="Outfit" fontWeight={700} fontSize={26} letterSpacing="0.2em" fill={i ? C.orange : C.gris} opacity={grille}>
              {r.lab}
            </text>
            {r.g &&
              [3, 2, 1].map((k) => {
                const tt = Math.max(0, t - (k * 1.2) / 30);
                return <circle key={k} cx={200 + 680 * ez(tt)} cy={r.y} r={26} fill={C.orange} opacity={0.32 - k * 0.09} />;
              })}
            <ellipse cx={r.x} cy={r.y} rx={26 * r.s * p} ry={(26 / r.s) * p} fill={r.c} />
          </g>
        );
      })}
    </Svg>
  );
};

/* ---------- 02 MORPHING ---------- */
const N = 120;
const poly = (verts: [number, number][]) => {
  const segs = verts.map((v, i) => {
    const w = verts[(i + 1) % verts.length];
    return { a: v, b: w, l: Math.hypot(w[0] - v[0], w[1] - v[1]) };
  });
  const per = segs.reduce((s, g) => s + g.l, 0);
  const out: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    let d = (k / N) * per;
    for (const g of segs) {
      if (d <= g.l) {
        const u = d / g.l;
        out.push([g.a[0] + (g.b[0] - g.a[0]) * u, g.a[1] + (g.b[1] - g.a[1]) * u]);
        break;
      }
      d -= g.l;
    }
  }
  return out;
};
const RAD = 250;
const ang = (deg: number, r: number): [number, number] => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];
const SH = {
  rond: Array.from({ length: N }, (_, k) => ang(-90 + (360 * k) / N, RAD)),
  carre: poly([
    [0, -RAD * 0.84],
    [RAD * 0.84, -RAD * 0.84],
    [RAD * 0.84, RAD * 0.84],
    [-RAD * 0.84, RAD * 0.84],
    [-RAD * 0.84, -RAD * 0.84],
  ]),
  tri: poly([ang(-90, RAD * 1.18), ang(30, RAD * 1.18), ang(150, RAD * 1.18)].map(([x, y]) => [x, y + 30] as [number, number])),
  etoile: poly(Array.from({ length: 10 }, (_, i) => ang(-90 + i * 36, i % 2 ? RAD * 0.47 : RAD * 1.12))),
};
const morphT = [4, 19, 34];
const forme = (m: number) => {
  const p = morphT.map((a) => spr(m, a, { damping: 12, stiffness: 190, mass: 0.6 }));
  const rot = 90 * p[0] + 120 * p[1] + 72 * p[2];
  const r = (rot * Math.PI) / 180;
  const pts = SH.rond.map((c, k) => {
    const x = c[0] + (SH.carre[k][0] - c[0]) * p[0] + (SH.tri[k][0] - SH.carre[k][0]) * p[1] + (SH.etoile[k][0] - SH.tri[k][0]) * p[2];
    const y = c[1] + (SH.carre[k][1] - c[1]) * p[0] + (SH.tri[k][1] - SH.carre[k][1]) * p[1] + (SH.etoile[k][1] - SH.tri[k][1]) * p[2];
    return `${(540 + x * Math.cos(r) - y * Math.sin(r)).toFixed(1)},${(1010 + x * Math.sin(r) + y * Math.cos(r)).toFixed(1)}`;
  });
  const couleur = mix(mix(mix(C.orange, C.bleu, p[0]), C.lime, p[1]), C.orange, p[2]);
  return { pts: pts.join(' '), couleur, p };
};

const Morph02: React.FC<{ m: number }> = ({ m }) => {
  const entree = spr(m, 0, { damping: 11, stiffness: 220, mass: 0.6 });
  const fr = forme(m);
  const noms = ['CERCLE', 'CARRÉ', 'TRIANGLE', 'ÉTOILE'];
  const actif = fr.p.filter((x) => x > 0.5).length;
  return (
    <>
      <Svg>
        <g transform={`translate(540 1010) scale(${entree}) translate(-540 -1010)`}>
          {[9, 6, 3].map((k, i) => (
            <polygon key={k} points={forme(m - k).pts} fill="none" stroke={C.creme} strokeOpacity={0.1 + i * 0.1} strokeWidth={3} strokeLinejoin="round" />
          ))}
          <polygon points={fr.pts} fill={fr.couleur} strokeLinejoin="round" />
        </g>
      </Svg>
      <div
        style={{
          position: 'absolute',
          top: 1335,
          width: '100%',
          textAlign: 'center',
          fontFamily: 'Outfit',
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: '0.2em',
          opacity: entree,
        }}
      >
        {noms.map((n, i) => (
          <span key={n} style={{ color: i === actif ? C.orange : 'rgba(244,239,230,0.3)' }}>
            {n}
            {i < 3 ? <span style={{ color: 'rgba(244,239,230,0.3)' }}>{'  →  '}</span> : null}
          </span>
        ))}
      </div>
    </>
  );
};

/* ---------- 03 3D : cube ---------- */
type V3 = [number, number, number];
const rotX = (a: number, [x, y, z]: V3): V3 => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const rotY = (a: number, [x, y, z]: V3): V3 => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const LUM: V3 = (() => {
  const v: V3 = [-0.3, -0.6, 0.75];
  const n = Math.hypot(...v);
  return [v[0] / n, v[1] / n, v[2] / n];
})();
const S = 330;
const CY = 1010;

const Face: React.FC<{ tr: string; n: V3; rx: number; ry: number; children: React.ReactNode; bg: string }> = ({ tr, n, rx, ry, children, bg }) => {
  const m = rotX((rx * Math.PI) / 180, rotY((ry * Math.PI) / 180, n));
  const lum = 0.38 + 0.62 * Math.max(0, m[0] * LUM[0] + m[1] * LUM[1] + m[2] * LUM[2]);
  return (
    <div
      style={{
        position: 'absolute',
        width: S,
        height: S,
        transform: tr,
        backfaceVisibility: 'hidden',
        background: bg,
        overflow: 'hidden',
        boxShadow: 'inset 0 0 0 3px rgba(255,255,255,0.18)',
      }}
    >
      {children}
      <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: (1 - lum) * 0.85 }} />
    </div>
  );
};

const Cube03: React.FC<{ c: number }> = ({ c }) => {
  const k = { damping: 9, stiffness: 230, mass: 0.6 };
  const rx = -24 + 90 * spr(c, 21, k) - 90 * spr(c, 46, k);
  const ry = 38 + c * 0.5 + 90 * spr(c, 6, k) + 90 * spr(c, 34, k);
  const sc = spr(c, 0, { damping: 10, stiffness: 200, mass: 0.6 });
  const h = S / 2;
  const anneau = Array.from({ length: 16 }, (_, i) => {
    const a = (2 * Math.PI * i) / 16 + c * 0.05;
    const p = rotX((-24 * Math.PI) / 180, [Math.cos(a) * 330, 0, Math.sin(a) * 330]);
    const s = 1700 / (1700 - p[2]);
    return { x: 540 + p[0] * s, y: CY + p[1] * s, r: 9 * s * spr(c, 3 + i * 0.6), z: p[2], i };
  });
  const point = (z: 1 | -1) => (
    <Svg>
      {anneau
        .filter((p) => Math.sign(p.z) === z)
        .map((p) => (
          <circle key={p.i} cx={p.x} cy={p.y} r={Math.max(0, p.r)} fill={p.i % 2 ? C.lime : C.creme} opacity={z > 0 ? 1 : 0.5} />
        ))}
    </Svg>
  );
  return (
    <>
      <Svg>
        <defs>
          <radialGradient id="sol3d">
            <stop offset="0" stopColor={C.orange} stopOpacity={0.4} />
            <stop offset="1" stopColor={C.orange} stopOpacity={0} />
          </radialGradient>
        </defs>
        <ellipse cx={540} cy={CY + 330} rx={300 * sc} ry={46 * sc} fill="url(#sol3d)" />
      </Svg>
      {point(-1)}
      <div style={{ position: 'absolute', inset: 0, perspective: 1700, perspectiveOrigin: `540px ${CY}px` }}>
        <div
          style={{
            position: 'absolute',
            left: 540 - h,
            top: CY - h,
            width: S,
            height: S,
            transformStyle: 'preserve-3d',
            transform: `scale(${sc}) rotateX(${rx}deg) rotateY(${ry}deg)`,
          }}
        >
          <Face tr={`translateZ(${h}px)`} n={[0, 0, 1]} rx={rx} ry={ry} bg={C.orange}>
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: 'Anton', fontSize: 190, color: C.noir }}>3D</div>
          </Face>
          <Face tr={`rotateY(90deg) translateZ(${h}px)`} n={[1, 0, 0]} rx={rx} ry={ry} bg={C.bleu}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `linear-gradient(${C.creme}55 2px, transparent 2px), linear-gradient(90deg, ${C.creme}55 2px, transparent 2px)`,
                backgroundSize: '55px 55px',
              }}
            />
          </Face>
          <Face tr={`rotateX(90deg) translateZ(${h}px)`} n={[0, -1, 0]} rx={rx} ry={ry} bg={C.creme}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ position: 'absolute', inset: 40 + i * 45, border: `10px solid ${C.orange}`, borderRadius: 6 }} />
            ))}
          </Face>
          <Face tr={`rotateY(-90deg) translateZ(${h}px)`} n={[-1, 0, 0]} rx={rx} ry={ry} bg={C.lime}>
            <div style={{ position: 'absolute', left: S / 2 - 70, top: S / 2 - 70, width: 140, height: 140, borderRadius: 70, background: C.noir }} />
          </Face>
          <Face tr={`rotateY(180deg) translateZ(${h}px)`} n={[0, 0, -1]} rx={rx} ry={ry} bg={C.noir}>
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: 'Anton', fontSize: 210, color: C.creme }}>C</div>
          </Face>
          <Face tr={`rotateX(-90deg) translateZ(${h}px)`} n={[0, 1, 0]} rx={rx} ry={ry} bg={C.orange}>
            <div style={{ position: 'absolute', inset: 0, background: `repeating-linear-gradient(45deg, ${C.noir} 0 22px, transparent 22px 44px)` }} />
          </Face>
        </div>
      </div>
      {point(1)}
    </>
  );
};

/* ---------- 04 PARTICULES ---------- */
const GLY: Record<string, string[]> = {
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
};
const CELL = 34;
const CIBLES: [number, number][] = (() => {
  const out: [number, number][] = [];
  const x0 = 540 - (23 * CELL) / 2 + CELL / 2;
  const y0 = CY - (7 * CELL) / 2 + CELL / 2;
  [...'CODE'].forEach((ch, li) =>
    GLY[ch].forEach((row, r) =>
      [...row].forEach((v, c) => {
        if (v !== '#') return;
        const cx = x0 + (li * 6 + c) * CELL;
        const cy = y0 + r * CELL;
        for (const [dx, dy] of [
          [-8.5, -8.5],
          [8.5, -8.5],
          [-8.5, 8.5],
          [8.5, 8.5],
        ])
          out.push([cx + dx, cy + dy]);
      }),
    ),
  );
  return out;
})();

const Particules04: React.FC<{ q: number }> = ({ q }) => {
  const nb = CIBLES.length;
  const vague = lerp(q, 24, 44, 60, 1020, E.lin);
  return (
    <Svg>
      {CIBLES.map(([tx, ty], i) => {
        const th = rnd(`a${i}`) * Math.PI * 2 + q * 0.035 * (i % 2 ? 1 : -1);
        const rho = 110 + rnd(`r${i}`) * 300;
        const sx = 540 + Math.cos(th) * rho;
        const sy = CY + Math.sin(th) * rho * 1.3;
        const pr = spr(q, 3 + rnd(`t${i}`) * 13, { damping: 15, stiffness: 120, mass: 0.8 });
        const arc = Math.sin(Math.PI * Math.min(pr, 1)) * 70 * (i % 2 ? 1 : -1);
        let x = sx + (tx - sx) * pr + arc;
        let y = sy + (ty - sy) * pr - arc * 0.5;
        const ef = lerp(q, 43 + rnd(`c${i}`) * 4, 52 + rnd(`c${i}`) * 4, 0, 1, E.in);
        x += (540 - x) * ef;
        y += (600 + (i / nb) * 820 - y) * ef;
        const shimmer = 1 + 0.7 * Math.exp(-(((tx - vague) / 70) ** 2));
        const r = 7 * Math.min(1, lerp(q, 0, 6, 0.3, 1)) * shimmer * (1 - ef * 0.4);
        const c = i % 9 === 0 ? C.lime : i % 5 === 0 ? C.orange : C.creme;
        return <circle key={i} cx={x} cy={y} r={r} fill={c} />;
      })}
      <rect
        x={540 - lerp(q, 51, 59, 3, 540, E.in)}
        width={2 * lerp(q, 51, 59, 3, 540, E.in)}
        y={lerp(q, 51, 59, 600, 0, E.in)}
        height={lerp(q, 51, 59, 820, 1920, E.in)}
        fill={C.creme}
        opacity={q >= 50 ? 1 : 0}
      />
    </Svg>
  );
};

export const S3Skills: React.FC = () => {
  const f = useCurrentFrame();
  const k = Math.min(3, Math.floor(f / 60));
  const d = f - T[k];
  const snap = 1 + 0.045 * Math.exp(-d / 4);
  const tete = lerp(f, 222, 230, 1, 0, E.in);
  return (
    <Full style={{ background: C.noir, overflow: 'hidden' }}>
      <Full style={{ backgroundImage: `radial-gradient(${C.creme}10 2px, transparent 2.5px)`, backgroundSize: '54px 54px', backgroundPosition: `0 ${-f * 0.5}px` }} />
      <div style={{ opacity: tete }}>
        <div style={{ position: 'absolute', top: 300, left: 90, right: 90, display: 'flex', justifyContent: 'space-between', fontFamily: 'Outfit', fontSize: 30, color: C.creme }}>
          <span style={{ fontWeight: 700, letterSpacing: '0.3em', opacity: 0.55 }}>COMPÉTENCES</span>
          <span style={{ fontWeight: 800, display: 'flex' }}>
            <Roll f={f} items={['01', '02', '03', '04']} h={38} style={{ width: 40 }} />
            <span style={{ opacity: 0.45 }}>&nbsp;/ 04</span>
          </span>
        </div>
        <Roll f={f} items={TITRES} h={190} style={{ position: 'absolute', top: 352, left: 90, right: 90, fontFamily: 'Anton', fontSize: 170, lineHeight: '190px', color: C.creme }} />
        {T.map((t0, i) => (
          <div key={i} style={{ position: 'absolute', top: 572, left: 90 + i * 228, width: 216, height: 6, borderRadius: 3, background: 'rgba(244,239,230,0.14)', overflow: 'hidden' }}>
            <div style={{ width: `${lerp(f, t0, t0 + 60, 0, 100, E.lin)}%`, height: '100%', background: C.orange }} />
          </div>
        ))}
        <Roll
          f={f}
          items={LEGENDES}
          h={60}
          delay={4}
          style={{ position: 'absolute', top: 1450, left: 60, right: 60, textAlign: 'center', fontFamily: 'Outfit', fontWeight: 600, fontSize: 42, lineHeight: '60px', color: 'rgba(244,239,230,0.78)' }}
        />
      </div>
      <Full style={{ transform: `scale(${snap})`, transformOrigin: `540px ${CY}px` }}>
        {k === 0 && <Easing01 d={d} />}
        {k === 1 && <Morph02 m={d} />}
        {k === 2 && <Cube03 c={d} />}
      </Full>
      {k === 3 && <Particules04 q={d} />}
    </Full>
  );
};
