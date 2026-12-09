import React from 'react';
import * as THREE from 'three';
import { G, V3, clamp, ease, hash, mat, mix, pastel, snap, win } from './lib';
import { Gerard, HLook, extra } from './human';
import { Pouf } from './fx';
import { shrink } from './chars';
import { Floor, Street, Table, Wall } from './sets';
import { Calendar, Draw, EmptyClothes, KP, OnAir, PaperFish, Pigeon, StudioMic, rr } from './props';
import { RADIO } from './cast';
import { Liar, Person, aim, camAB, face, head, punch, say, scene, shake } from './kit3';
import { LINES, ShotTime, START, tl, tle, tw } from './timeline';
import type { Scene3D } from './World';
import { TexPlane } from './shotsA';
import { lp, vlerp, wp } from './shotsB';

/*
 * Actes 4 et 5, première partie (P33–P43) : le 1er avril (calendrier, poisson dans le dos, poufs en cascade, rues
 * vides, minis sous un pigeon, radio, micro seul), puis Gérard (panoramique filé, contre-plongée, les minis
 * s'écartent, portrait devant la toise).
 */

/* ------------------------------------------------------------- outils -- */

/* Gérard (2,15 m) : position de sa tête (son groupe la place à 2,035 m). */
export const GH = 2.035;
export const gHead = (pos: V3, scale = 1, bob = 0): V3 => [pos[0], pos[1] + (GH + bob) * scale, pos[2] + 0.02 * scale];

/* Un mini de la foule (figurant de petite taille, rendu allégé). */
export type MiniSpec = { at: V3; s: number; seed: number; rot: number };
/* Foule de minis répartis dans un disque (graine fixe), triés du fond vers l'avant. */
export const scatter = (n: number, seed: number, cx: number, cz: number, rx: number, rz: number, s0: number, s1: number, avoid?: (x: number, z: number) => boolean): MiniSpec[] => {
  const out: MiniSpec[] = [];
  let k = 0;
  while (out.length < n && k < n * 20) {
    const a = hash(k * 3.1 + seed) * Math.PI * 2;
    const r = Math.sqrt(hash(k * 7.7 + seed * 1.3));
    const x = cx + Math.cos(a) * r * rx;
    const z = cz + Math.sin(a) * r * rz;
    k++;
    if (avoid && avoid(x, z)) continue;
    const s = mix(s0, s1, hash(k * 5.3 + seed));
    if (out.some((o) => Math.hypot(o.at[0] - x, o.at[2] - z) < (o.s + s) * 0.32)) continue;
    out.push({ at: [x, 0, z], s, seed: Math.floor(hash(k * 2.1 + seed) * 900) + 100, rot: 0 });
  }
  return out.sort((a, b) => a.at[2] - b.at[2]);
};

/* Horloge murale (cadran, aiguilles). */
const WallClock: React.FC<{ position: V3; r: number }> = ({ position, r }) => (
  <group position={position}>
    <mesh geometry={G.cyl} material={mat('#ff6f91')} rotation={[Math.PI / 2, 0, 0]} scale={[r * 1.12, 0.03, r * 1.12]} />
    <mesh geometry={G.cyl} material={mat('#fbf8f2')} position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]} scale={[r, 0.012, r]} />
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} geometry={G.box} material={mat('#191427')} position={[Math.sin((i / 12) * Math.PI * 2) * r * 0.82, Math.cos((i / 12) * Math.PI * 2) * r * 0.82, 0.02]} rotation={[0, 0, -(i / 12) * Math.PI * 2]} scale={[r * 0.05, r * (i % 3 ? 0.1 : 0.18), 0.004]} />
    ))}
    <mesh geometry={G.box} material={mat('#191427')} position={[Math.sin(0.6) * r * 0.25, Math.cos(0.6) * r * 0.25, 0.024]} rotation={[0, 0, -0.6]} scale={[r * 0.07, r * 0.5, 0.004]} />
    <mesh geometry={G.box} material={mat('#191427')} position={[Math.sin(-1.4) * r * 0.36, Math.cos(-1.4) * r * 0.36, 0.026]} rotation={[0, 0, 1.4]} scale={[r * 0.05, r * 0.72, 0.004]} />
  </group>
);

/* ------------------------------------------------- P33 · le calendrier -- */

/* P33 · « Et puis il y a le jour… » Deux pages arrachées : 30 mars, 31 mars… 1er AVRIL (en rouge, petit poisson). */
const CAL: V3 = [0, 1.42, -0.52];
const CAL_PAGES = [
  ['30', 'MARS'],
  ['31', 'MARS'],
  ['1er AVRIL', 'AVRIL'],
];
const P33 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const flip = ease.inOut(win(t, 0.1, 0.36)) + ease.inOut(win(t, 0.5, 0.8));
  const sub: V3 = [CAL[0], CAL[1] + 0.02, CAL[2]];
  const cam = punch(snap(aim(sub, mix(1.45, 1.12, ease.inOut(st.u)), mix(0.16, 0.05, st.u), 0.04, 34, 0.56), t, 0.07), t, 0.8, 0.07);
  return scene({
    cam,
    focus: sub,
    range: 0.25,
    bokeh: 4,
    bg: '#ffd6e8',
    light: { center: CAL, size: 1.1, dir: [-0.5, 0.8, 0.9], points: [{ at: [0.2, 1.7, 0.6], color: '#ffd2b0', i: 0.3, d: 2 }] },
    marks: { texte: [CAL[0], CAL[1] - 0.015, CAL[2]], entete: [CAL[0], CAL[1] + 0.166, CAL[2]], horloge: [-0.42, 1.66, -0.55] },
    node: (
      <group>
        <Floor color="#fff1d6" size={10} />
        <Wall color="#ffd6e8" w={6} h={3} position={[0, 0, -0.6]} />
        <Calendar s={0.42} pages={CAL_PAGES} flip={flip} position={CAL} />
        <WallClock position={[-0.42, 1.66, -0.555]} r={0.1} />
        <mesh geometry={G.rbox} material={mat('#fbf8f2')} position={[0.36, 1.22, -0.552]} scale={[0.075, 0.115, 0.014]} />
        <mesh geometry={G.rbox} material={mat('#e8e2f2')} position={[0.36, 1.22, -0.543]} scale={[0.028, 0.048, 0.01]} />
      </group>
    ),
  });
};

/* ---------------------------------------- P34 · le poisson dans le dos -- */

const PRANK: HLook = { skin: '#b97a55', hair: '#1a1414', style: 'short', iris: '#2a1d18', top: '#7fe0c4', bottom: '#3a3f6b', shoes: '#fbf8f2', hat: 'cap', hatColor: '#ff6f91' };
const VICTIM: HLook = { skin: '#f3cdb0', hair: '#5a3a22', style: 'short', iris: '#3d5f8f', top: '#fbf8f2', tie: '#5b6cff', bottom: '#4a4560', shoes: '#2a1d18' };
const VIC_AT: V3 = [-0.2, 0, -0.42];
const PRK_AT: V3 = [0.3, 0, -0.2];
const PRK_ROT = -0.55;
const FISH_AT: V3 = [-0.2, 1.3, -0.293];
/* P34 · « …le jour le plus dangereux de l'année. » Il colle un poisson en papier dans le dos d'un collègue, pouffe de
 * rire… pouf (sur « dangereux ») : la caméra plonge avec lui. */
const P34 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = tw(st, 'n13', 9) - 0.03;
  const S0 = 1.75;
  const S1 = 0.085;
  const reach = ease.inOut(win(t, 0.0, 0.3));
  const press = Math.sin(Math.PI * win(t, 0.3, 0.42));
  const toMouth = ease.inOut(win(t, 0.45, 0.65));
  /* le poisson collé, il se tourne vers nous pour pouffer (complice) */
  const rot = mix(PRK_ROT, 0.0, toMouth);
  const rest = wp(PRK_AT, PRK_ROT, S0, PRANK, [-0.2, 1.12, 0.24]);
  const atFish: V3 = [FISH_AT[0] + 0.075, FISH_AT[1], FISH_AT[2] + 0.04 - 0.02 * press];
  const handW = vlerp(rest, atFish, reach);
  const lHand = toMouth > 0 ? vlerp(lp(PRK_AT, rot, S0, PRANK, atFish), [-0.03, 1.5, 0.13], toMouth) : lp(PRK_AT, PRK_ROT, S0, PRANK, handW);
  const fishHeld = t < 0.38;
  const fishPos: V3 = fishHeld ? [handW[0] - 0.075, handW[1], handW[2] - 0.035] : FISH_AT;
  const giggle = win(t, 0.5, 0.6);
  /* caméra : plan à deux, puis plonge avec lui (comme au tribunal) */
  const hB = head(S0, PRANK, PRK_AT, rot);
  const mid: V3 = [(hB[0] + FISH_AT[0]) / 2 + 0.03, (hB[1] + FISH_AT[1]) / 2 + 0.02, (hB[2] + FISH_AT[2]) / 2];
  const down = ease.out(win(t, t0, t0 + 0.17));
  const hd = head(S0 * Math.pow(S1 / S0, down), PRANK, PRK_AT, rot);
  const subj = vlerp(mid, hd, down);
  const cam = snap(aim(subj, Math.exp(mix(Math.log(2.3), Math.log(0.6), down)), mix(0.2 + 0.08 * st.u, 0.3, down), mix(0.05, 0.2, down), 38, 0.5), t, 0.07);
  return scene({
    cam: punch(cam, t, t0, 0.05),
    focus: subj,
    range: mix(0.6, 0.12, down),
    bokeh: 4,
    bg: '#cfe0ff',
    light: { center: [0, 0.9, -0.3], size: 1.6, points: [{ at: [0.6, 1.7, 0.9], color: '#ffd2b0', i: 0.3, d: 2.5 }] },
    marks: { farceur: hB, crane: [hB[0], hB[1] + 0.15, hB[2]], poisson: FISH_AT, victime: head(1.8, VICTIM, VIC_AT, Math.PI), mini: head(S1, PRANK, PRK_AT, rot) },
    node: (
      <group>
        <Floor color="#e8dcc8" size={12} />
        <Wall color="#cfe0ff" w={7} h={3} position={[0, 0, -0.95]} />
        {/* panneau d'affichage (il le lit) */}
        <mesh geometry={G.rbox} material={mat('#c58a52')} position={[-0.2, 1.55, -0.9]} scale={[0.9, 0.6, 0.03]} />
        {[
          [-0.45, 1.66, '#fff1a8', 0.1],
          [-0.18, 1.6, '#ffd6e8', -0.08],
          [0.08, 1.68, '#fbf8f2', 0.05],
          [-0.33, 1.42, '#bfe3ff', -0.1],
          [0.0, 1.43, '#d8ccff', 0.12],
        ].map(([x, y, c, r], i) => (
          <mesh key={i} geometry={G.box} material={mat(c as string)} position={[x as number, y as number, -0.88]} rotation={[0, 0, r as number]} scale={[0.17, 0.2, 0.004]} />
        ))}
        {/* fontaine à eau et plante */}
        <group position={[-1.0, 0, -0.75]}>
          <mesh geometry={G.rbox} material={mat('#fbf8f2')} position={[0, 0.5, 0]} scale={[0.32, 1.0, 0.3]} />
          <mesh geometry={G.cyl} material={WATER} position={[0, 1.2, 0]} scale={[0.13, 0.38, 0.13]} />
        </group>
        <KP file="pottedPlant" size={1.0} position={[1.05, 0, -0.7]} />
        <Person t={t} seed={34} size={1.8} look={VICTIM} position={VIC_AT} rotY={Math.PI} pose={{ yaw: 0.12 * Math.sin(t * 2), pitch: -0.08 }} />
        <PaperFish L={0.2} position={fishPos} rotation={[0.06, 0, fishHeld ? 0.35 : 0.18]} />
        <Liar
          st={st}
          t={t}
          t0={t0}
          size={S0}
          s1={S1}
          seed={35}
          look={PRANK}
          position={PRK_AT}
          rotY={rot}
          puff={0.15}
          pose={{
            lHand,
            lFist: toMouth > 0.5 ? 0.25 : 0.6,
            rHand: toMouth > 0 ? vlerp([0.24, 0.98, 0.12], [0.1, 1.08 + 0.02 * giggle * Math.sin(t * 30), 0.17], toMouth) : [0.24, 0.98, 0.12],
            rFist: 0.3,
            smile: mix(0.6, 1.3, giggle),
            blink: 0.55 * giggle,
            brows: 0.4,
            yaw: mix(-0.4, 0.0, toMouth),
            hop: 0.012 * giggle * Math.abs(Math.sin(t * 28)),
            gaze: [mix(-0.4, 0, toMouth), 0],
          }}
        />
      </group>
    ),
  });
};
const WATER = new THREE.MeshStandardMaterial({ color: '#7cc8ff', transparent: true, opacity: 0.6, roughness: 0.2 });

/* ---------------------------------------- P35 · les poufs en cascade -- */

/* Rue piétonne vue de haut : seize passants ; les poufs partent du fond et déferlent vers la caméra. */
const P35_X = [-0.8, 0.9, -0.1, 1.15, -1.25, 0.4, -0.7, 0.95, -1.05, 0.2, 0.75, -0.6, 0.45, -0.85, 0.05, 0.6];
const P35_PEOPLE: { x: number; z: number; rot: number; s: number; seed: number }[] = P35_X.map((x, i) => ({
  x,
  z: mix(-4.3, 1.9, i / 15) + 0.25 * (hash(i * 3.3) - 0.5),
  rot: [0, Math.PI, 0.3, Math.PI - 0.2, 0.1, -1.4, 1.6, Math.PI, 0.2, -1.6, Math.PI + 0.3, 1.5, 0.1, Math.PI, -0.2, 1.7][i],
  s: 1.55 + 0.3 * hash(i * 7.1 + 2),
  seed: 301 + i,
}));
const P35 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const cam = snap(camAB(st.u, aim([0, 0.4, -1.2], 10.5, 0.22, 0.5, 40, 0.57), aim([0, 0.4, -1.2], 9.8, 0.12, 0.47, 40, 0.57)), t, 0.06);
  const marks: Record<string, V3> = {};
  P35_PEOPLE.forEach((p, i) => (marks[`p${i}`] = [p.x, p.s, p.z]));
  return scene({
    cam: shake(cam, t, 0.7, 0.03),
    focus: [0, 0.5, -2.2],
    range: 6,
    bokeh: 2,
    bg: '#cfe0ff',
    light: { center: [0, 0, -2.2], size: 6 },
    marks,
    node: (
      <group>
        <Street len={34} road={4.6} walk={2.6} trees={false} seed={5} />
        {P35_PEOPLE.map((p, i) => {
          const t0 = 0.12 + 0.05 * i;
          const sp = 0.55 * Math.min(1, p.s);
          const dx = Math.sin(p.rot) * sp * t;
          const dz = Math.cos(p.rot) * sp * t;
          const s1 = 0.06 + 0.06 * hash(p.seed);
          return (
            <Liar
              key={i}
              t={t}
              t0={t0}
              size={p.s}
              s1={s1}
              seed={p.seed}
              look={extra(p.seed)}
              position={[p.x + dx, 0, p.z + dz]}
              rotY={p.rot}
              puff={0.6}
              lite
              pose={{ walk: t * 1.6 + p.seed * 0.13, smile: 0.3 }}
            />
          );
        })}
      </group>
    ),
  });
};

/* ---------------------------------------- P36 · les rues vides -- */

/* Rue vide au ras du sol : vêtements tombés partout ; quelques minis (4–7 cm) qui passent entre eux. */
const CLOTHES: { x: number; z: number; kind: number; rot: number }[] = [
  { x: -0.16, z: 0.95, kind: 0, rot: 0.4 },
  { x: 0.24, z: 0.1, kind: 1, rot: 0 },
  { x: -0.38, z: -0.9, kind: 2, rot: -0.5 },
  { x: 0.5, z: -1.9, kind: 3, rot: 0.9 },
  { x: -0.75, z: -2.9, kind: 1, rot: 0 },
  { x: 0.3, z: -3.9, kind: 0, rot: -0.8 },
  { x: 1.1, z: -4.9, kind: 2, rot: 0.3 },
  { x: -0.9, z: -5.9, kind: 3, rot: -0.2 },
  { x: 0.6, z: -7.2, kind: 1, rot: 0 },
];
const P36 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const pos: V3 = [mix(0.25, 0.2, st.u), 0.32, mix(3.2, 2.5, ease.inOut(st.u))];
  const cam = snap({ pos, target: [0.05, 0.55, -4], fov: 46, roll: 0.02 }, t, 0.06);
  /* un poisson d'avril emporté par le vent, qui traverse le plan */
  const fish: V3 = [0.42 - 0.75 * t, 0.07 + 0.11 * Math.abs(Math.sin(t * 4.2)), 1.5 - 0.15 * t];
  return scene({
    cam,
    focus: [0.1, 0.1, 0.6],
    range: 2.2,
    bokeh: 3,
    bg: '#cfe0ff',
    light: { center: [0, 0, -1.5], size: 4, dir: [-0.6, 0.8, 0.5] },
    marks: { pull: [-0.16, 0.05, 0.95], chapeau: [0.24, 0.12, 0.1], poisson: fish },
    node: (
      <group>
        <Street len={34} road={4.6} walk={2.6} seed={5} />
        {CLOTHES.map((c, i) => (
          <EmptyClothes key={i} s={c.kind === 1 ? 0.62 : 1} kind={c.kind} rotY={c.rot} position={[c.x, 0, c.z]} />
        ))}
        <PaperFish L={0.17} position={fish} rotation={[-0.9 + 0.5 * Math.sin(t * 7), 0.4 * Math.sin(t * 5), 0.3 + t * 2.5]} />
      </group>
    ),
  });
};

/* ---------------------------------------- P37 · sous un pigeon géant -- */

const P37_MINIS: { x: number; z: number; s: number; seed: number; up: boolean }[] = [
  { x: -0.07, z: 0.04, s: 0.075, seed: 371, up: true },
  { x: 0.03, z: 0.1, s: 0.07, seed: 372, up: false },
  { x: 0.09, z: -0.02, s: 0.08, seed: 373, up: false },
  { x: -0.1, z: -0.08, s: 0.065, seed: 374, up: false },
  { x: -0.01, z: -0.06, s: 0.085, seed: 375, up: true },
  { x: 0.08, z: -0.13, s: 0.06, seed: 376, up: false },
  { x: -0.04, z: 0.14, s: 0.07, seed: 377, up: false },
  { x: 0.1, z: 0.12, s: 0.065, seed: 378, up: true },
];
/* Coin de trottoir (au milieu du trottoir de droite de la rue). */
const OX: V3 = [3.6, 0.15, 3.0];
const off = (p: V3): V3 => [p[0] + OX[0], p[1] + OX[1], p[2] + OX[2]];
/* P37 · Sur le trottoir, une bande de minis détale sous le bec d'un pigeon (géant, pour eux). */
const P37 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const pg: V3 = [0.01, 0, mix(-0.42, -0.3, st.u)];
  const peck = Math.max(0, Math.sin(Math.PI * win(t, 0.45, 0.75)));
  const c0 = { pos: off([0.06, 0.07, 0.52]), target: off([0.0, 0.15, -0.25]), fov: 44, roll: 0.03 };
  const c1 = { pos: off([0.02, 0.065, 0.62]), target: off([0.0, 0.15, -0.25]), fov: 44, roll: -0.02 };
  const cam = snap(camAB(st.u, c0, c1), t, 0.06);
  return scene({
    cam: shake(cam, t, 0.55, 0.004),
    focus: off([0, 0.06, 0.08]),
    range: 0.35,
    bokeh: 3,
    bg: '#cfe0ff',
    light: { center: off([0, 0.1, -0.1]), size: 0.8, dir: [-0.5, 0.9, 0.6] },
    marks: { pigeon: off([pg[0], 0.3, pg[2] + 0.08]), mini: off([0, 0.08, 0.1]), canette: off([-0.11, 0.12, -0.2]) },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={7} />
        <group position={OX}>
          <KP file="soda-can" size={0.12} position={[-0.11, 0, -0.2]} rotY={0.6} />
          <Pigeon L={0.32} position={pg} walk={t * 1.6} peck={peck} flap={-0.12} blink={win(t % 1.3, 0.9, 1.0)} />
          {P37_MINIS.map((m, i) => {
            const z = m.z + 0.15 * t * (1 + 0.25 * hash(m.seed));
            const x = m.x + 0.02 * Math.sin(t * 3 + i);
            const ph = t * 4.6 + i * 0.37;
            return (
              <Person
                key={i}
                t={t}
                seed={m.seed}
                size={m.s}
                look={extra(m.seed)}
                position={[x, 0, z]}
                rotY={0.2 * Math.sin(i * 1.7)}
                lite
                pose={
                  m.up
                    ? { walk: ph, stride: 1.6, lean: 0.22, lHand: [-0.24, 1.78 + 0.08 * Math.sin(ph * 6.3), 0.08], rHand: [0.24, 1.78 - 0.08 * Math.sin(ph * 6.3), 0.08], lFist: 0, rFist: 0, shock: 1, mouth: 0.6, brows: 0.9 }
                    : { walk: ph, stride: 1.6, lean: 0.25, shock: 1, mouth: 0.5, brows: 0.8 }
                }
              />
            );
          })}
        </group>
      </group>
    ),
  });
};

/* ---------------------------------------- P38–P39 · la radio -- */

const RADIO_AT: V3 = [0.0, 0, -0.25];
const SEAT = 0.47;
const DESK_Y = 0.74;
/* micro sur pied, à gauche du présentateur, tourné vers sa bouche (visage dégagé) */
const MIC_S = 0.64;
const MIC_AT: V3 = [-0.3, DESK_Y, 0.08];
const MIC_ROT = 2.09;
const MIC_HEAD: V3 = [MIC_AT[0] + Math.sin(MIC_ROT) * 0.3 * MIC_S, DESK_Y + 0.55 * MIC_S, MIC_AT[2] + Math.cos(MIC_ROT) * 0.3 * MIC_S];
/* voyant à gauche du micro dans le plan 39 (à droite, la tête du micro le cachait à moitié) */
const ONAIR_AT: V3 = [0.06, 1.02, -1.0];
const RadioStudio: React.FC<{ on: number }> = ({ on }) => (
  <group>
    <Floor color="#3a3647" size={12} />
    <Wall color="#4a3f6b" w={6} h={3} position={[0, 0, -1.1]} />
    {/* panneaux acoustiques */}
    {Array.from({ length: 24 }, (_, i) => {
      const cx = -1.25 + (i % 6) * 0.5;
      const cy = 0.95 + Math.floor(i / 6) * 0.5;
      return <mesh key={i} geometry={G.rboxSoft} material={mat(i % 2 ? '#5b4f86' : '#544878', { rough: 1 })} position={[cx, cy, -1.04]} scale={[0.46, 0.46, 0.06]} />;
    })}
    <OnAir s={0.34} position={ONAIR_AT} on={on} />
    {/* table de mixage */}
    <Table w={1.3} d={0.7} h={DESK_Y} color="#2f2a3d" position={[0, 0, 0.15]} />
    <mesh geometry={G.rbox} material={mat('#26232f')} position={[0.28, DESK_Y + 0.03, 0.22]} rotation={[-0.25, 0, 0]} scale={[0.42, 0.05, 0.24]} />
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} geometry={G.rbox} material={mat(['#ff6f91', '#ffd166', '#7fe0c4'][i % 3], { emissive: ['#ff6f91', '#ffd166', '#7fe0c4'][i % 3], ei: 0.5 })} position={[0.12 + i * 0.065, DESK_Y + 0.065, 0.2 - (i % 2) * 0.04]} scale={[0.02, 0.012, 0.03]} />
    ))}
    <KP file="cup-coffee" size={0.1} position={[0.42, DESK_Y, -0.02]} />
    <KP file="chairDesk" size={0.95} position={[RADIO_AT[0], 0, RADIO_AT[2] - 0.05]} rotY={0} />
    <StudioMic s={MIC_S} position={MIC_AT} rotY={MIC_ROT} />
  </group>
);
/* P38 · « …de ne plus faire de blagues. » Le présentateur finit l'annonce, sourit, fait un clin d'œil… pouf. */
const P38 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const S0 = 1.76;
  const S1 = 0.07;
  const t0 = 0.62;
  const sh = shrink(t, t0, S0, S1);
  const small = sh.s < 0.6;
  const wink = Math.sin(Math.PI * win(t, 0.3, 0.52));
  const hd0 = head(S0, RADIO, RADIO_AT, 0, { sit: 1, seat: SEAT, lean: 0.12 });
  const chairTop: V3 = [RADIO_AT[0] + 0.02, DESK_Y + 0.002, -0.08];
  const hd1 = head(S1, RADIO, chairTop);
  const down = ease.out(win(t, t0, t0 + 0.2));
  const subj = vlerp(hd0, [hd1[0], hd1[1] + 0.1, hd1[2]], down);
  const cam = snap(aim(subj, Math.exp(mix(Math.log(1.55), Math.log(0.8), down)), mix(0.42, 0.35, down), mix(0.02, 0.32, down), 34, mix(0.46, 0.45, down)), t, 0.07);
  const mouth = t < tle(st, 'r1') ? say(st, t, 'r1') : 0;
  return scene({
    cam: punch(cam, t, t0, 0.05),
    focus: subj,
    range: mix(0.35, 0.18, down),
    bokeh: 4,
    bg: '#4a3f6b',
    light: { center: [0, 0.9, -0.2], size: 1.4, key: 2.2, hemi: 0.8, sky: '#d8ccff', ground: '#3a3647', points: [{ at: [0.5, 1.5, 0.7], color: '#ffd2b0', i: 0.45, d: 2.5 }, { at: [-0.6, 2.0, -0.8], color: '#ff6f91', i: 0.6, d: 2.5 }] },
    marks: { tete: hd0, crane: [hd0[0], hd0[1] + 0.15, hd0[2]], micro: MIC_HEAD, onair: ONAIR_AT, mini: hd1 },
    node: (
      <group>
        <RadioStudio on={1} />
        {small ? (
          <Person t={t} seed={38} size={sh.s} look={RADIO} position={chairTop} pose={{ shock: 1, brows: 0.8, lHand: [-0.25, 1.6, 0.1], rHand: [0.25, 1.6, 0.1], lFist: 0, rFist: 0, sq: sh.sq }} lite />
        ) : (
          <Person
            st={st}
            t={t}
            line="r1"
            seed={38}
            size={sh.s}
            look={RADIO}
            position={RADIO_AT}
            pose={{ sit: 1, seat: SEAT, lean: 0.12, sq: sh.sq, lHand: [-0.12, 0.84, 0.38], rHand: [0.18, 0.86, 0.38], lFist: 0.5, rFist: 0.5, smile: mix(0.3, 1.0, win(t, 0.2, 0.35)), wink, mouth, brows: 0.3 * wink, yaw: 0.12 }}
          />
        )}
        <Pouf t={t} t0={t0 - 0.02} at={[chairTop[0], DESK_Y + 0.25, chairTop[2] - 0.1]} size={0.45} seed={38} />
      </group>
    ),
  });
};
/* P39 · Le micro, seul. Silence. Le voyant ON AIR s'éteint ; tout petit, le présentateur sur la table lève les yeux. */
const P39 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const on = t < 0.45 ? 1 : 0;
  const cam = snap(camAB(st.u, aim(MIC_HEAD, 1.6, -0.4, 0.12, 30, 0.34), aim(MIC_HEAD, 1.42, -0.34, 0.1, 30, 0.33), (x) => x), t, 0.05);
  const tiny: V3 = [MIC_AT[0] + 0.14, DESK_Y + 0.004, MIC_AT[2] + 0.13];
  const toCam = face(tiny, cam.pos);
  const lookUp = ease.inOut(win(t, 0.15, 0.4)) * (1 - ease.inOut(win(t, 0.55, 0.75)));
  return scene({
    cam,
    focus: [tiny[0], DESK_Y + 0.15, tiny[2] - 0.05],
    range: 0.35,
    bokeh: 4,
    bg: '#4a3f6b',
    light: { center: [0, 0.9, -0.1], size: 1.2, key: 1.8, hemi: 0.7, sky: '#d8ccff', ground: '#3a3647', points: [{ at: [-0.6, 2.0, -0.8], color: '#ff6f91', i: 0.6 * on, d: 2.5 }, { at: [0.5, 1.4, 0.9], color: '#ffd2b0', i: 0.35, d: 2.5 }] },
    marks: { micro: MIC_HEAD, onair: ONAIR_AT, mini: head(0.07, RADIO, tiny, toCam) },
    node: (
      <group>
        <RadioStudio on={on} />
        <Person t={t} seed={38} size={0.07} look={RADIO} position={tiny} rotY={toCam} pose={{ pitch: mix(0.1, -0.55, lookUp), yaw: mix(0, -0.6, lookUp), gaze: [0, 0.4 * lookUp], worry: 0.7, lHand: [-0.2, 0.9, 0.05], rHand: [0.2, 0.9, 0.05] }} lite />
      </group>
    ),
  });
};

/* ---------------------------------------- P40 · panoramique filé -- */

/* Minis au pied de Gérard sur le trottoir (P40–P42). */
const SIDEWALK_MINIS = scatter(16, 41, 0, 0, 1.5, 1.4, 0.07, 0.16, (x, z) => Math.abs(x) < 0.35 && z > -0.6 && z < 1.4);
/* P40 · « Mais un homme, lui… » La caméra file d'un coup vers la droite : au bout de la rue, une haute silhouette. */
const P40 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gpos: V3 = [1.2, 0.15, mix(-5.6, -5.1, st.u)];
  const gh = gHead(gpos);
  const sw = ease.inOut(win(t, 0.3, 0.6));
  const from: V3 = [-6, 1.6, -2];
  const look = vlerp(from, [gh[0], gh[1] - 0.6, gh[2]], sw);
  const pos: V3 = [mix(0.6, 0.4, st.u), 1.15, mix(4.2, 3.2, ease.inOut(win(t, 0.6, 1.3)))];
  const cam = snap({ pos, target: look, fov: mix(44, 34, ease.inOut(win(t, 0.55, 1.3))), roll: 0.12 * Math.sin(Math.PI * sw) }, t, 0.05);
  return scene({
    cam,
    focus: gh,
    range: 3,
    bokeh: 3,
    bg: '#ffd9c2',
    light: { center: [1, 0, -4], size: 6, dir: [0.4, 0.5, -0.8], keyColor: '#ffd6a8', rim: 1.6, rimColor: '#ffd166' },
    marks: { gerard: gh },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={9} />
        <Gerard position={gpos} rotY={Math.PI - 0.1} pose={{ walk: t * 0.6 }} />
        {SIDEWALK_MINIS.slice(0, 8).map((m, i) => (
          <Person key={i} t={t} seed={m.seed} size={m.s} look={extra(m.seed)} position={[gpos[0] + m.at[0] * 0.8, 0.15, gpos[2] + m.at[2] * 0.6]} rotY={face(m.at, [0, 0, 0])} pose={{ pitch: -0.4 }} lite />
        ))}
      </group>
    ),
  });
};

/* ---------------------------------------- P41–P42 · Gérard parmi les minis -- */

/* Caméra posée en `pos` qui cadre `subject` à yFrac de la hauteur de l'image. */
export const aimFrom = (pos: V3, subject: V3, fov: number, yFrac: number) => {
  const dx = subject[0] - pos[0];
  const dy = subject[1] - pos[1];
  const dz = subject[2] - pos[2];
  const dist = Math.hypot(dx, dy, dz);
  const el = Math.atan2(dy, Math.hypot(dx, dz));
  const h = 2 * dist * Math.tan((fov * Math.PI) / 360);
  return { pos, target: [subject[0], subject[1] - (0.5 - yFrac) * h * Math.cos(el), subject[2]] as V3, fov };
};
/* Minis de P41 : premier rang tout près de la caméra (vus de dos), d'autres au pied de Gérard. */
const P41_CAM: V3 = [0.32, 0.09, 0.5];
const P41_MINIS: MiniSpec[] = [
  [0.55, -0.07, 0.11],
  [0.62, 0.09, 0.1],
  [0.72, -0.02, 0.13],
  [0.85, 0.13, 0.09],
  [0.95, -0.15, 0.12],
  [1.25, 0.05, 0.1],
  [1.55, -0.22, 0.11],
  [1.7, 0.28, 0.09],
  [1.95, -0.34, 0.12],
  [2.05, 0.36, 0.1],
  [2.3, -0.42, 0.13],
  [2.45, 0.3, 0.1],
].map(([d, l, s], i) => {
  const ax = -0.117;
  const az = -0.993;
  return { at: [P41_CAM[0] + ax * d - az * l, 0, P41_CAM[2] + az * d + ax * l] as V3, s, seed: 410 + i, rot: 0 };
});
/* P41 · « N'a jamais perdu un seul centimètre. » Au ras du sol, derrière les minis : la caméra remonte le long de Gérard
 * (chaussures, manteau, chapeau) jusqu'à son visage sur « centimètre ». */
const P41 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gz = mix(-2.0, -1.7, st.u);
  const gpos: V3 = [0.05, 0, gz];
  const gh = gHead(gpos, 1, 0.025 * Math.abs(Math.cos(t * 0.55 * Math.PI * 2)));
  const tc = tw(st, 'n15', 5);
  const up = ease.inOut(win(t, 0.3, tc - 0.05));
  const pos: V3 = [P41_CAM[0], P41_CAM[1], P41_CAM[2] - 0.08 * st.u];
  const lo = aimFrom(pos, [0.05, 0.3, gz], 50, 0.5);
  const hi = aimFrom(pos, gh, 46, 0.4);
  const cam = punch(snap({ pos, target: vlerp(lo.target, hi.target, up), fov: mix(50, 46, up) }, t, 0.06), t, tc, 0.06);
  return scene({
    cam,
    focus: vlerp([0.05, 0.4, gz], gh, up),
    range: 1.0,
    bokeh: 3,
    bg: '#cfe0ff',
    light: { center: [0, 1.0, -1.5], size: 3.4, dir: [-0.4, 0.9, 0.6], rim: 1.5 },
    marks: { gerard: gh, chapeau: [gh[0], 2.21, gh[2]], m0: [P41_MINIS[0].at[0], 0.11, P41_MINIS[0].at[2]], m11: [P41_MINIS[11].at[0], 0.1, P41_MINIS[11].at[2]] },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={9} z0={2} />
        <Gerard position={gpos} rotY={0} pose={{ walk: t * 0.55 }} />
        {P41_MINIS.map((m, i) => (
          <Person key={i} t={t} seed={m.seed} size={m.s} look={extra(m.seed)} position={m.at} rotY={face(m.at, gpos) + 0.15 * Math.sin(i * 2.3)} pose={{ pitch: -0.55, gaze: [0, 0.5], smile: 0.6, brows: 0.5, hop: 0.01 * Math.abs(Math.sin(t * 9 + i)) }} lite />
        ))}
      </group>
    ),
  });
};
/* Foule de P42 : une bande de minis en travers de son chemin. */
const P42_CROWD = [...scatter(26, 42, 0, 0.15, 0.85, 0.6, 0.09, 0.15), ...scatter(14, 43, 0, 0.2, 0.36, 0.55, 0.09, 0.14)];
/* Minis déjà écartés, de part et d'autre de son chemin : ils le regardent passer (vus de la grue, il est « au milieu »). */
const P42_SIDES = scatter(30, 44, 0, -0.9, 1.5, 1.0, 0.09, 0.15, (x, z) => Math.abs(x) < 0.45 || (Math.abs(x) < 0.95 && z > -0.5));
/* P42 · « Gérard. » Grue au-dessus de la foule : ses chaussures et le bas du manteau entrent dans le cadre, la foule
 * de minis s'ouvre devant lui. */
const P42 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gz = mix(-0.95, -0.5, st.u);
  const gpos: V3 = [0, 0, gz];
  const gh = gHead(gpos);
  /* Grue haute, de face : Gérard en entier (chapeau, lunettes, trench) et la foule qui s'ouvre devant lui.
   * (Plus bas, on ne voyait que le bas du manteau : une « cloche » beige.) */
  const cam = snap(camAB(st.u, aim([0, 1.05, gz], 6.0, 0.12, 0.62, 42, 0.57), aim([0, 1.05, gz], 5.5, 0.05, 0.6, 42, 0.57)), t, 0.06);
  return scene({
    cam,
    focus: [0, 1.0, gz + 0.2],
    range: 1.6,
    bokeh: 3,
    bg: '#cfe0ff',
    light: { center: [0, 0.9, gz + 0.4], size: 3.0, dir: [-0.4, 0.9, 0.6], rim: 1.3 },
    marks: { chapeau: [0, 2.21, gz], gerard: gh, pieds: [0, 0.05, gz], bande: [0, 0.12, 0.15], gauche: [-0.85, 0.12, 0.15], droite: [0.85, 0.12, 0.15] },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={9} z0={2} />
        <Gerard position={gpos} rotY={0} pose={{ walk: t * 0.55 }} />
        {P42_SIDES.map((m, i) => (
          <Person key={`s${i}`} t={t} seed={m.seed} size={m.s} look={extra(m.seed)} position={m.at} rotY={face(m.at, gpos)} pose={{ pitch: -0.5, gaze: [0, 0.4], smile: 0.6, brows: 0.4, hop: 0.012 * Math.abs(Math.sin(t * 8 + i)) }} lite />
        ))}
        {P42_CROWD.map((m, i) => {
          const ahead = m.at[2] - gz;
          const side = m.at[0] < 0 ? -1 : 1;
          const need = Math.max(0, 0.38 - Math.abs(m.at[0]));
          const k = ease.inOut(clamp((1.15 - ahead) / 0.6));
          const at: V3 = [m.at[0] + side * need * k, 0, m.at[2]];
          const moving = k > 0.02 && k < 0.98 && need > 0;
          return (
            <Person
              key={i}
              t={t}
              seed={m.seed}
              size={m.s}
              look={extra(m.seed)}
              position={at}
              rotY={moving ? side * Math.PI / 2 : face(at, [0, 0, gz])}
              pose={moving ? { walk: t * 4 + i, stride: 1.4, lean: 0.15, shock: 0.6, lHand: [-0.24, 1.7, 0.1], rHand: [0.24, 1.7, 0.1], lFist: 0, rFist: 0 } : { pitch: -0.5, gaze: [0, 0.4], smile: 0.6, brows: 0.4 }}
              lite
            />
          );
        })}
      </group>
    ),
  });
};

/* ---------------------------------------- P43 · « 0 mensonge. Jamais. » -- */

/* Toise murale de 1,50 m à 2,30 m : le chapeau de Gérard arrive à « 2,15 m » (sommet réel du chapeau : HAT_TOP). */
const HAT_TOP = 2.21;
const tallChart: Draw = (g, w, h) => {
  g.fillStyle = '#fff6e0';
  rr(g, 0, 0, w, h, 18);
  g.fill();
  g.strokeStyle = '#ff6f91';
  g.lineWidth = 8;
  rr(g, 4, 4, w - 8, h - 8, 16);
  g.stroke();
  for (let cm = 150; cm <= 230; cm++) {
    const y = h - ((cm - 150) / 80) * h;
    const big = cm % 10 === 0;
    const mid = cm % 5 === 0;
    g.fillStyle = '#191427';
    g.fillRect(0, y - (big ? 3 : 1.5), big ? w * 0.42 : mid ? w * 0.28 : w * 0.16, big ? 6 : 3);
    if (big) {
      g.font = `${Math.round(w * 0.26)}px "Lilita One"`;
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      g.fillText(`${Math.floor(cm / 100)},${String(cm % 100).padStart(2, '0')}`, w * 0.95, y);
    }
  }
};
/* P43 · « L'homme le plus honnête du monde. » Portrait de Gérard devant la toise (le titre 2D s'affiche par-dessus). */
const P43 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gpos: V3 = [0.12, 0, -0.35];
  const gh = gHead(gpos);
  const sub: V3 = [gh[0] - 0.2, gh[1], gh[2]];
  const cam = snap(camAB(st.u, aim(sub, 2.7, -0.1, -0.04, 38, 0.42), aim(sub, 2.35, -0.04, -0.04, 38, 0.42)), t, 0.06);
  return scene({
    cam,
    focus: gh,
    range: 0.8,
    bokeh: 3,
    bg: '#ffe7c2',
    light: { center: [0, 1.4, -0.4], size: 1.8, dir: [-0.5, 0.9, 0.8], rim: 1.4, rimColor: '#ffd166' },
    marks: { gerard: gh, chapeau: [gh[0], HAT_TOP, gh[2]], toise215: [-0.36, HAT_TOP, -0.68], toise160: [-0.36, HAT_TOP - 0.55, -0.68] },
    node: (
      <group>
        <Floor color="#ffe7c2" size={14} />
        <Wall color="#ffd6a8" w={8} h={4} position={[0, 0, -0.75]} />
        {/* la graduation « 2,15 » tombe pile au sommet du chapeau */}
        <group position={[-0.36, 1.9 + (HAT_TOP - 2.15), -0.7]}>
          <TexPlane w={0.24} h={0.8} draw={tallChart} k="toise2" glow={0.1} />
        </group>
        <mesh geometry={G.box} material={mat('#ff3347', { emissive: '#ff3347', ei: 0.3 })} position={[-0.19, HAT_TOP, -0.66]} scale={[0.52, 0.012, 0.01]} />
        <Gerard position={gpos} rotY={-0.1} pose={{ lHand: [-0.27, 1.0, 0.08], rHand: [0.27, 1.0, 0.08], blink: win(t % 1.6, 1.2, 1.3) }} />
      </group>
    ),
  });
};

export const SHOTS_C: Record<string, (s: ShotTime) => Scene3D> = { P33, P34, P35, P36, P37, P38, P39, P40, P41, P42, P43 };
