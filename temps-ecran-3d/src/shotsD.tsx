import React from 'react';
import * as THREE from 'three';
import { G, V3, clamp, ease, hash, mat, mix, win } from './lib';
import { Fedora, Gerard, HLook, HPose, KEVIN, TrenchFall, extra } from './human';
import { Confetti } from './fx';
import { Floor, Room, Street, Wall } from './sets';
import { Draw, HandMic, KP, Label, Lectern, Pedestal, Pigeon, Placard, ShutterWindow, rr, useTex } from './props';
import { ACCUSED, BABY, BOSS, DAD, HOOK, HOST, JOURNO, JUDGE, KID, MOM, MUM2, RADIO, SELLER, TECH } from './cast';
import { Person, aim, camAB, face, head, punch, say, scene, shake } from './kit3';
import { ShotTime, tl, tw } from './timeline';
import type { Scene3D } from './World';
import { TexPlane } from './shotsA';
import { Stick, lp, vlerp, wp } from './shotsB';
import { GH, MiniSpec, aimFrom, gHead, scatter } from './shotsC';
import { headR, HEAD_SCALE } from './human';
import { snap } from './lib';

/*
 * Actes 5 et 6 (P44–P56) : Gérard élu (foule, écharpe, statue), l'interview (« Vous avez déjà menti ? » « Jamais. »),
 * puis il rentre seul… et la révélation : sous le trench, Kévin debout sur une pile de quarante minis.
 */

/* ------------------------------------------------------------- outils -- */

/* Mini de foule qui scande : sautille et ouvre la bouche sur les « GÉRARD ! ». */
const chant = (st: ShotTime, t: number, id: string, i: number): HPose => {
  const m = say(st, t, id, 5);
  return { hop: 0.06 * Math.abs(Math.sin(t * 7.5 + i * 0.9)), mouth: Math.max(m, 0.15), smile: 0.9, brows: 0.5, pitch: -0.25, gaze: [0, 0.3] };
};
/* Pancarte tenue à bout de bras au-dessus de la tête (repère du personnage, unités « humain de 1,75 m »). */
const PLACARD_TXT = [['GÉRARD', 'PRÉSIDENT'], ['GÉRARD !'], ['GÉRARD', '2026'], ['VIVE', 'GÉRARD']];

/* Kévin dans le trench : 1,45 m, chapeau et lunettes de Gérard ; il tient debout au sommet de la pile. */
const KEVIN_G: HLook = { ...KEVIN, shades: 1, hat: 'fedora', hatColor: '#5e4a36' };
const KEVIN_S = 1.45;
const KEVIN_FEET = GH - head(KEVIN_S, KEVIN_G)[1];

/* Salon (P52–P56) : canapé contre le mur du fond, lampadaire, tapis ; soirée, lumière chaude. */
export const SOFA_Z = -1.55;
const SEAT_Y = 0.47;
const GPOS: V3 = [0, 0, -0.45];
const LAMP: V3 = [1.25, 1.62, -1.62];
export const LivingRoom: React.FC = () => (
  <group>
    <Room w={5.2} d={4} h={2.8} floor="#b9875a" wall="#9ad7c8" side={-1} wall2="#8ccbbd" planks />
    <KP file="loungeSofa" size={2.0} position={[0, 0, SOFA_Z]} />
    {/* trois coussins de dossier bombés (sans eux, dossier et assise plats se lisaient comme des gradins) */}
    {[-0.54, 0, 0.54].map((x, i) => (
      <mesh key={`cous${i}`} geometry={G.rboxSoft} material={mat('#f7b3a6', { rough: 0.85 })} position={[x, 0.69, SOFA_Z - 0.18]} rotation={[-0.12, 0, 0.02 * (i - 1)]} scale={[0.5, 0.38, 0.13]} />
    ))}
    <KP file="rugRound" size={2.3} position={[0, 0, -0.5]} recolor={{}} />
    <KP file="lampRoundFloor" size={1.75} position={[LAMP[0], 0, LAMP[2]]} />
    <KP file="sideTable" size={0.62} position={[-1.35, 0, -1.72]} />
    <KP file="pottedPlant" size={0.95} position={[-2.05, 0, -1.6]} />
    <KP file="coatRackStanding" size={1.8} position={[1.95, 0, -1.25]} />
    {/* fenêtre de nuit (le portrait de Gérard au mur collait à sa tête en P52 : retiré) */}
    <group position={[-2.555, 1.55, -0.4]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={G.box} material={mat('#fbf8f2')} scale={[1.0, 1.2, 0.06]} />
      <mesh geometry={G.plane} material={mat('#2a2f6b', { emissive: '#3a3f86', ei: 0.4 })} position={[0, 0, 0.032]} scale={[0.88, 1.08, 1]} />
      <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, 0, 0.04]} scale={[0.03, 1.08, 0.02]} />
    </group>
  </group>
);
/* Le cadre du salon : un portrait… de Gérard (chapeau, lunettes). */
const framePic: Draw = (g, w, h) => {
  g.fillStyle = '#c9a04a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff1d6';
  g.fillRect(w * 0.06, h * 0.08, w * 0.88, h * 0.84);
  g.fillStyle = '#d9c09a';
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.98, w * 0.3, h * 0.32, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = '#e8b48f';
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.5, w * 0.1, h * 0.17, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#191427';
  g.fillRect(w * 0.41, h * 0.45, w * 0.18, h * 0.06);
  g.fillStyle = '#5e4a36';
  g.fillRect(w * 0.32, h * 0.33, w * 0.36, h * 0.04);
  g.fillRect(w * 0.41, h * 0.16, w * 0.18, h * 0.18);
};
export const ROOM_LIGHT = {
  key: 1.5,
  keyColor: '#ffd6a8',
  hemi: 0.75,
  sky: '#ffd9b0',
  ground: '#6b4a3a',
  fill: 0.6,
  rim: 1.1,
  rimColor: '#9fb0ff',
  dir: [0.5, 0.9, 0.7] as V3,
  points: [{ at: [LAMP[0] - 0.3, LAMP[1] - 0.1, LAMP[2] + 0.45] as V3, color: '#ffd9b0', i: 0.5, d: 3.0 }],
};

/* Pile de minis sous le trench : 4 étages (12, 10, 9, 8) debout sur les épaules les uns des autres. */
const PILE_LOOKS: HLook[] = [HOOK, TECH, KID, MOM, BOSS, JUDGE, ACCUSED, HOST, SELLER, RADIO, DAD, MUM2, JOURNO, BABY];
type PileMini = { at: V3; s: number; look: HLook; seed: number; level: number };
const PILE: PileMini[] = (() => {
  const out: PileMini[] = [];
  const levels: [number, number, number, number][] = [
    [4, 3, 0.105, 0.085],
    [5, 2, 0.085, 0.09],
    [3, 3, 0.09, 0.075],
    [4, 2, 0.075, 0.07],
  ];
  let n = 0;
  levels.forEach(([nx, nz, dx, dz], L) => {
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) {
        const s = 0.2 + 0.02 * hash(n * 3.7);
        const look = n < PILE_LOOKS.length ? PILE_LOOKS[n] : extra(500 + n);
        out.push({ at: [(i - (nx - 1) / 2) * dx, L * 0.172, (k - (nz - 1) / 2) * dz], s, look, seed: 600 + n, level: L });
        n++;
      }
  });
  return out;
})();
const strain = (t: number, i: number): HPose => ({
  lHand: [-0.13, 1.86, 0.02],
  rHand: [0.13, 1.86, 0.02],
  lFist: 0.3,
  rFist: 0.3,
  worry: 0.8,
  brows: -0.2,
  smile: -0.4,
  blink: 0.35,
  drop: 0.02 + 0.01 * Math.sin(t * 9 + i),
  breathe: Math.sin(t * 6 + i),
});

/* ------------------------------------------------- P44 · la foule scande -- */

/* P44 · « GÉRARD ! GÉRARD ! » Juste au-dessus des têtes : la foule de minis scande face caméra, pancartes levées ;
 * un pigeon qui picore au milieu d'eux donne l'échelle (il est aussi grand qu'eux). */
const P44_CAM: V3 = [0.95, 0.3, 1.1];
const P44_CROWD: MiniSpec[] = (() => {
  const out: MiniSpec[] = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    /* distance à la caméra croissante, largeur limitée à ce que voit l'objectif (fov 50 en vertical → ±0,26 × d) */
    const d = 0.85 + 3.4 * Math.pow((i + 0.5 * hash(i * 7.1)) / n, 1.2);
    const half = d * 0.22;
    let x = (hash(i * 3.9 + 1) * 2 - 1) * half;
    /* place libre pour le pigeon */
    if (Math.abs(d - 2.3) < 0.4 && x > -0.12 && x < 0.4) x -= 0.5;
    /* premiers rangs : pas trop à droite (leurs pancartes passaient sous les icônes TikTok) */
    if (d < 1.9) x = Math.min(x, -half * 0.12);
    out.push({ at: [P44_CAM[0] + x, 0, P44_CAM[2] - d], s: 0.13 + 0.07 * hash(i * 1.7), seed: 440 + i, rot: 0 });
  }
  return out.sort((a, b) => a.at[2] - b.at[2]);
})();
const PIGEON_44: V3 = [P44_CAM[0] + 0.12, 0, P44_CAM[2] - 2.3];
const P44 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const c0 = { pos: P44_CAM, target: [P44_CAM[0] - 0.05, 0.16, -1.6] as V3, fov: 50, roll: -0.03 };
  const c1 = { pos: [P44_CAM[0] + 0.02, P44_CAM[1] + 0.01, P44_CAM[2] - 0.22] as V3, target: [P44_CAM[0] - 0.03, 0.17, -1.6] as V3, fov: 50, roll: 0.02 };
  const cam = snap(camAB(st.u, c0, c1), t, 0.07);
  const near = P44_CROWD[P44_CROWD.length - 1];
  return scene({
    cam: punch(cam, t, tw(st, 'ch', 1), 0.05),
    focus: [P44_CAM[0], 0.15, P44_CAM[2] - 1.5],
    range: 1.3,
    bokeh: 3,
    bg: '#ffd9c2',
    light: { center: [P44_CAM[0], 0.3, -0.4], size: 3, dir: [0.4, 0.8, 0.9], rim: 1.4, rimColor: '#ffd166' },
    marks: { m0: [near.at[0], near.s * 0.9, near.at[2]], loin: [P44_CROWD[0].at[0], 0.2, P44_CROWD[0].at[2]], pigeon: [PIGEON_44[0], 0.15, PIGEON_44[2]] },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={11} z0={3} />
        <Pigeon L={0.34} position={PIGEON_44} rotY={-Math.PI / 2 + 0.35} peck={0.6 * Math.max(0, Math.sin(t * 6))} walk={t * 0.6} blink={win(t % 0.9, 0.8, 0.9)} />
        {P44_CROWD.map((m, i) => (
          <Person
            key={i}
            t={t}
            seed={m.seed}
            size={m.s}
            look={extra(m.seed)}
            position={m.at}
            rotY={face(m.at, P44_CAM) + 0.3 * (hash(i * 1.3) - 0.5)}
            pose={{
              ...chant(st, t, 'ch', i),
              rHand: i % 3 === 0 ? [0.16, 1.98, 0.06] : [0.24, 1.75 + 0.12 * Math.abs(Math.sin(t * 7.5 + i)), 0.1],
              rFist: 0.8,
              lHand: i % 3 ? [-0.22, 1.72 + 0.12 * Math.abs(Math.sin(t * 7.5 + i + 1.5)), 0.1] : undefined,
              lFist: 0.7,
            }}
            handR={i % 3 === 0 ? <Placard s={1.5} text={PLACARD_TXT[(i / 3) % 4]} position={[0, 0.02, 0]} /> : undefined}
            lite
          />
        ))}
      </group>
    ),
  });
};

/* ------------------------------------------------- P45 · élu -- */

/* P45 · Élu : écharpe tricolore, pupitre, il salue ; pluie de confettis. */
const P45 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gpos: V3 = [0, 0.35, -0.6];
  const gh = gHead(gpos);
  const cam = snap(camAB(st.u, aim(gh, 3.3, 0.3, -0.12, 40, 0.42), aim(gh, 2.95, 0.18, -0.1, 40, 0.42)), t, 0.07);
  const wave = Math.sin(t * 11);
  return scene({
    cam,
    focus: gh,
    range: 1.2,
    bokeh: 3,
    bg: '#ffd9c2',
    light: { center: [0, 1.4, -0.6], size: 2.4, dir: [0.4, 0.8, 0.8], rim: 1.5, rimColor: '#ffd166', points: [{ at: [0.6, 3.0, 1.2], color: '#ffd2b0', i: 0.5, d: 4 }] },
    marks: { gerard: gh, chapeau: [gh[0], gpos[1] + 2.21, gh[2]], ecran: [0, 2.9, -1.6] },
    node: (
      <group>
        <Floor color="#f1e9dc" size={30} />
        <mesh geometry={G.rbox} material={mat('#5b6cff')} position={[0, 0.175, -0.6]} scale={[4.2, 0.35, 2.2]} />
        <mesh geometry={G.box} material={mat('#ffd166')} position={[0, 0.36, -0.6]} scale={[4.3, 0.02, 2.3]} />
        <Wall color="#ff8fab" w={9} h={4.5} position={[0, 0, -1.75]} />
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} geometry={G.cone} material={mat(['#ffd166', '#7fe0c4', '#5b6cff'][i % 3])} position={[-3.2 + i * 0.8, 3.6, -1.68]} rotation={[0, 0, Math.PI]} scale={[0.16, 0.3, 0.02]} />
        ))}
        <Lectern h={1.12} color="#5b6cff" label="GÉRARD" position={[0, 0.36, -0.15]} />
        <Gerard position={gpos} rotY={0} sash pose={{ rHand: [0.42 + 0.05 * wave, 2.12, 0.12], lHand: [-0.24, 1.25, 0.35], smile: 0.1, yaw: 0.1 * Math.sin(t * 2) }} />
        <Confetti t={t} center={[0, 2.4, -0.3]} w={3.6} h={3.2} depth={2.2} n={170} size={0.05} seed={45} fall={0.8} />
        {/* verre d'eau et micro sur le pupitre (objets du quotidien → échelle) */}
        <KP file="glass" size={0.13} position={[0.3, 0.36 + 1.075, -0.08]} />
      </group>
    ),
  });
};

/* ------------------------------------------------- P46 · la statue -- */

/* P46 · Une statue géante de Gérard (pierre) ; un pigeon sur le chapeau ; tout petits, des minis au pied du socle. */
const STATUE_K = 2.4;
const PED_H = 1.2;
const P46 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const top: V3 = [0, PED_H + GH * STATUE_K, 0.05];
  const up = ease.inOut(win(t, 0.0, 0.6));
  const pos: V3 = [1.6, 0.45, 6.6];
  const lo = aimFrom(pos, [0, 1.0, 0.4], 42, 0.62);
  const hi = aimFrom(pos, top, 30, 0.45);
  const cam = snap({ pos, target: vlerp(lo.target, hi.target, up), fov: mix(42, 30, ease.inOut(win(t, 0.3, 1.0))) }, t, 0.06);
  const base = scatter(16, 46, 0, 1.4, 1.6, 0.8, 0.15, 0.2);
  return scene({
    cam,
    focus: vlerp([0, 1.0, 0.6], top, up),
    range: 4,
    bokeh: 2,
    bg: '#bfe3ff',
    light: { center: [0, 3, 0], size: 4.5, dir: [-0.5, 0.85, 0.6], rim: 1.3 },
    marks: { tete: top, chapeau: [0, PED_H + 2.21 * STATUE_K, 0.05], plaque: [0, PED_H * 0.55, 0.7] },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={13} z0={6} />
        <Pedestal w={1.3} h={PED_H} position={[0, 0, 0]} text="GÉRARD" />
        <Gerard position={[0, PED_H + 0.08, 0]} rotY={0.15} scale={STATUE_K} stone="#cfc8bd" pose={{ rHand: [0.3, 1.25, 0.3], lHand: [-0.28, 1.02, 0.05] }} />
        <Pigeon L={0.42} position={[0.05, PED_H + 0.08 + 2.2 * STATUE_K, 0.02]} rotY={0.8} peck={Math.max(0, Math.sin(t * 5))} blink={win(t % 1.1, 0.9, 1.0)} />
        {base.map((m, i) => (
          <Person key={i} t={t} seed={m.seed} size={m.s} look={extra(m.seed)} position={m.at} rotY={face(m.at, [0, 0, 0]) + 0.3 * (hash(i) - 0.5)} pose={{ pitch: -0.55, gaze: [0, 0.5], smile: 0.7, rHand: i % 3 === 0 ? [0.2, 1.8, 0.1] : undefined, rPoint: i % 3 === 0 }} lite />
        ))}
      </group>
    ),
  });
};

/* ------------------------------------------------- P47 · l'interview -- */

/* Escabeau (h = hauteur de la marche du haut). */
const StepLadder: React.FC<{ h: number; position: V3; rotY?: number }> = ({ h, position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {[-1, 1].map((sx) => (
      <React.Fragment key={sx}>
        <Stick a={[sx * 0.2, 0, 0.26]} b={[sx * 0.17, h, 0.03]} r={0.018} color="#c9c3dc" />
        <Stick a={[sx * 0.2, 0, -0.3]} b={[sx * 0.17, h - 0.03, -0.04]} r={0.016} color="#c9c3dc" />
      </React.Fragment>
    ))}
    {[1, 2, 3, 4, 5].map((k) => {
      const y = (h * k) / 6;
      const z = 0.26 - (0.23 * y) / h;
      return <mesh key={k} geometry={G.rbox} material={mat('#ffd166')} position={[0, y, z]} scale={[0.36, 0.025, 0.09]} />;
    })}
    <mesh geometry={G.rbox} material={mat('#ff6f91')} position={[0, h + 0.015, 0.0]} scale={[0.4, 0.03, 0.2]} />
  </group>
);
/* P47 · « Vous avez déjà menti ? » Contrechamp par-dessus l'épaule de Gérard (bord du chapeau et col flous, à droite) :
 * une journaliste de 25 cm, perchée sur un escabeau, lève les yeux et tend son micro vers lui. */
const LADDER_H = 1.48;
const JR_AT: V3 = [-0.12, LADDER_H + 0.03, -0.72];
const JR_S = 0.26;
const P47_G: V3 = [0.08, 0, -0.18];
const P47 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gRot = face(P47_G, JR_AT);
  const jrRot = face(JR_AT, P47_G);
  const jh = head(JR_S, JOURNO, JR_AT, jrRot);
  const gh = gHead(P47_G);
  /* contre-plongée derrière la journaliste : elle de dos, micro tendu (bas de l'image), Gérard qui la toise (en haut).
   * (Par-dessus l'épaule de Gérard, on ne voyait de lui qu'un pavé beige.) */
  const fw: V3 = [Math.sin(gRot), 0, Math.cos(gRot)];
  const rt: V3 = [Math.cos(gRot), 0, -Math.sin(gRot)];
  const p0: V3 = [-0.36, 1.7, -1.68];
  const p1: V3 = [-0.31, 1.72, -1.55];
  const c0 = aimFrom(p0, gh, 40, 0.43);
  const c1 = aimFrom(p1, gh, 40, 0.43);
  const cam = snap(camAB(st.u, c0, c1), t, 0.07);
  const reach = ease.out(win(t, 0.0, 0.25));
  return scene({
    cam: punch(cam, t, tw(st, 'j1', 3), 0.05),
    focus: vlerp(jh, gh, 0.5),
    range: 0.6,
    bokeh: 4,
    bg: '#cfe0ff',
    light: { center: [JR_AT[0], 1.7, JR_AT[2]], size: 1.6, dir: [0.4, 0.85, 0.7], rim: 1.3, points: [{ at: [JR_AT[0] + 0.5, 2.0, JR_AT[2] + 0.6], color: '#ffd2b0', i: 0.35, d: 2.0 }] },
    marks: { journaliste: jh, gerard: gh, chapeau: [gh[0], 2.21, gh[2]], pieds: [JR_AT[0], JR_AT[1], JR_AT[2]], _epaule: [P47_G[0] + 0.26 * rt[0] + 0 * fw[0], 1.8, P47_G[2] + 0.26 * rt[2]] },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={15} z0={3} />
        <StepLadder h={LADDER_H} position={[JR_AT[0], 0, JR_AT[2]]} rotY={jrRot} />
        <Person
          st={st}
          t={t}
          line="j1"
          seed={47}
          size={JR_S}
          look={JOURNO}
          position={JR_AT}
          rotY={jrRot}
          pose={{ rHand: vlerp([0.2, 1.1, 0.15], [0.18, 2.0, 0.42], reach), rFist: 0.8, lHand: [-0.2, 1.0, 0.1], pitch: -0.5, gaze: [0, 0.35], brows: 0.6, smile: 0.3 }}
          handR={<HandMic L={0.95} position={[0, 0, 0]} />}
        />
        <Gerard position={P47_G} rotY={gRot} pose={{ pitch: 0.35, lHand: [-0.27, 1.0, 0.08], rHand: [0.27, 1.0, 0.08] }} />
      </group>
    ),
  });
};

/* ------------------------------------------------- P48 · « Jamais. » -- */

/* P48 · « Jamais. » Gros plan : il répond… et il ne se passe rien (pas de pouf). La caméra attend, attend. */
const P48 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gpos: V3 = [0.08, 0, -0.18];
  const gh = gHead(gpos);
  const cam = snap(camAB(st.u, aim(gh, 2.05, 0.08, -0.05, 30, 0.5), aim(gh, 1.85, 0.04, -0.05, 30, 0.5), (x) => x), t, 0.06);
  const mouth = say(st, t, 'g1', 4);
  return scene({
    cam,
    focus: gh,
    range: 0.35,
    bokeh: 4,
    bg: '#cfe0ff',
    light: { center: [0, 1.8, -0.2], size: 1.6, dir: [-0.4, 0.85, 0.8], rim: 1.5, rimColor: '#ffd166', points: [{ at: [0.3, 2.2, 1.1], color: '#ffd2b0', i: 0.5, d: 2.5 }] },
    marks: { gerard: gh, chapeau: [gh[0], 2.21, gh[2]] },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={15} z0={3} />
        <Gerard position={gpos} rotY={0.02} pose={{ mouth, pitch: 0.06, smile: t > 0.75 ? 0.15 : -0.05, lHand: [-0.27, 1.0, 0.08], rHand: [0.27, 1.0, 0.08] }} />
      </group>
    ),
  });
};

/* ------------------------------------------------- P49 · délire -- */

/* P49 · « GÉRARD ! GÉRARD ! » Plongée : la foule de minis saute autour de lui, confettis. */
const P49_CROWD: MiniSpec[] = [
  ...scatter(46, 49, 0, 0, 1.6, 1.4, 0.13, 0.2, (x, z) => Math.hypot(x, z) < 0.8),
  /* premier cercle, au pied de Gérard */
  ...Array.from({ length: 20 }, (_, k): MiniSpec => {
    const a = (k / 20) * Math.PI * 2 + 0.2 * hash(k * 5.3);
    const r = 0.48 + 0.24 * hash(k * 2.9);
    return { at: [r * Math.sin(a), 0, r * Math.cos(a)], s: 0.14 + 0.06 * hash(k * 1.1), seed: 4900 + k, rot: 0 };
  }),
];
const P49 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gpos: V3 = [0, 0, 0];
  const gh = gHead(gpos);
  const cam = snap(shake(camAB(st.u, aim(gh, 3.9, 0.35, 0.6, 46, 0.36), aim(gh, 3.6, 0.2, 0.58, 46, 0.36)), t, tw(st, 'ch2', 1), 0.03), t, 0.07);
  return scene({
    cam: punch(cam, t, tl(st, 'ch2'), 0.05),
    focus: [0, 0.8, 0],
    range: 2.4,
    bokeh: 2,
    bg: '#ffd9c2',
    light: { center: [0, 0.5, 0], size: 3, dir: [0.4, 0.85, 0.6], rim: 1.3, rimColor: '#ffd166' },
    marks: { gerard: gh, chapeau: [0, 2.21, 0.02] },
    node: (
      <group>
        <Street len={40} road={4.6} walk={2.6} seed={11} z0={4} />
        <Gerard position={gpos} rotY={0.3} pose={{ rHand: [0.42 + 0.05 * Math.sin(t * 10), 2.1, 0.1], smile: 0.1 }} sash />
        <Confetti t={t} center={[0, 1.6, 0]} w={4.2} h={3.0} depth={3.4} n={200} size={0.05} seed={49} />
        {P49_CROWD.map((m, i) => (
          <Person
            key={i}
            t={t}
            seed={m.seed}
            size={m.s}
            look={extra(m.seed)}
            position={m.at}
            rotY={face(m.at, gpos) + 0.3 * (hash(i) - 0.5)}
            pose={{ ...chant(st, t, 'ch2', i), hop: 0.45 * Math.abs(Math.sin(t * 7 + i * 1.3)), lHand: [-0.24, 1.9, 0.05], rHand: [0.24, 1.9, 0.05], lFist: i % 2 ? 0 : 0.8, rFist: i % 2 ? 0 : 0.8 }}
            handR={i % 4 === 0 ? <Placard s={0.9} text={PLACARD_TXT[i % 4]} rotation={[0, Math.PI, 0]} /> : undefined}
            lite
          />
        ))}
      </group>
    ),
  });
};

/* ------------------------------------------------- P50–P51 · la nuit -- */

const NIGHT = {
  key: 0.85,
  keyColor: '#a9b8ff',
  hemi: 0.62,
  sky: '#5a62b8',
  ground: '#2a2f66',
  fill: 0.45,
  rim: 0.9,
  rimColor: '#9fb0ff',
  dir: [-0.5, 0.8, 0.5] as V3,
};
/* Façade de la maison : porte (gond à gauche), fenêtre allumée, lampe au-dessus de la porte, marches. */
const DOOR_X = 0.45;
const DOOR_W = 1.0;
const DOOR_H = 2.45;
const HOUSE_Z = -0.6;
const WIN_X = -0.85;
const Facade: React.FC<{ open: number; win?: boolean }> = ({ open, win: lit = true }) => (
  <group>
    <Floor color="#2c2f5c" size={40} />
    <mesh geometry={G.box} material={mat('#3a3f6b')} position={[0, 0.06, 2.2]} scale={[20, 0.12, 1.6]} />
    {/* mur percé d'une porte */}
    <mesh geometry={G.box} material={mat('#8e94dc', { rough: 0.9 })} position={[(DOOR_X - DOOR_W / 2 - 4) / 2, 1.75, HOUSE_Z]} scale={[DOOR_X - DOOR_W / 2 + 4, 3.5, 0.2]} />
    <mesh geometry={G.box} material={mat('#8e94dc', { rough: 0.9 })} position={[(DOOR_X + DOOR_W / 2 + 4) / 2, 1.75, HOUSE_Z]} scale={[4 - DOOR_X - DOOR_W / 2, 3.5, 0.2]} />
    <mesh geometry={G.box} material={mat('#8e94dc', { rough: 0.9 })} position={[DOOR_X, (DOOR_H + 3.5) / 2, HOUSE_Z]} scale={[DOOR_W, 3.5 - DOOR_H, 0.2]} />
    <mesh geometry={G.box} material={mat('#5b5fa8')} position={[0, 3.55, HOUSE_Z + 0.05]} scale={[8.2, 0.12, 0.35]} />
    {/* encadrement, couloir éclairé derrière */}
    <mesh geometry={G.box} material={mat('#fbf8f2')} position={[DOOR_X - DOOR_W / 2 - 0.04, DOOR_H / 2, HOUSE_Z + 0.11]} scale={[0.08, DOOR_H, 0.06]} />
    <mesh geometry={G.box} material={mat('#fbf8f2')} position={[DOOR_X + DOOR_W / 2 + 0.04, DOOR_H / 2, HOUSE_Z + 0.11]} scale={[0.08, DOOR_H, 0.06]} />
    <mesh geometry={G.box} material={mat('#fbf8f2')} position={[DOOR_X, DOOR_H + 0.04, HOUSE_Z + 0.11]} scale={[DOOR_W + 0.16, 0.08, 0.06]} />
    <mesh geometry={G.plane} material={mat('#ffcf8a', { emissive: '#ffb45e', ei: 0.85 })} position={[DOOR_X, DOOR_H / 2, HOUSE_Z - 0.9]} scale={[DOOR_W + 0.6, DOOR_H + 0.4, 1]} />
    <mesh geometry={G.box} material={mat('#e0a46a')} position={[DOOR_X, 0.0, HOUSE_Z - 0.5]} scale={[DOOR_W, 0.01, 0.8]} />
    {/* porte */}
    <group position={[DOOR_X - DOOR_W / 2, 0, HOUSE_Z + 0.06]} rotation={[0, -1.55 * open, 0]}>
      <mesh geometry={G.rbox} material={mat('#ff6f91')} position={[DOOR_W / 2, DOOR_H / 2, 0]} scale={[DOOR_W - 0.02, DOOR_H - 0.02, 0.06]} />
      <mesh geometry={G.sphereLo} material={mat('#ffd166', { metal: 0.4, rough: 0.35 })} position={[DOOR_W - 0.12, 1.05, 0.05]} scale={0.035} />
      {[0.6, 1.65].map((y) => (
        <mesh key={y} geometry={G.rbox} material={mat('#ff8fab')} position={[DOOR_W / 2, y, 0.035]} scale={[DOOR_W * 0.7, 0.75, 0.02]} />
      ))}
    </group>
    {/* lampe au-dessus de la porte */}
    <mesh geometry={G.sphere} material={mat('#fff4cf', { emissive: '#ffd98a', ei: 1.4 })} position={[DOOR_X, DOOR_H + 0.35, HOUSE_Z + 0.2]} scale={[0.1, 0.13, 0.1]} />
    {/* marches */}
    <mesh geometry={G.rbox} material={mat('#9a9fd6')} position={[DOOR_X, 0.06, HOUSE_Z + 0.35]} scale={[1.5, 0.12, 0.5]} />
    {/* fenêtre allumée */}
    <group position={[WIN_X, 1.7, HOUSE_Z + 0.08]}>
      <ShutterWindow w={1.05} h={1.25} shut={0} glow={lit ? 0.9 : 0.1} color="#7fe0c4" />
    </group>
    <mesh geometry={G.rbox} material={mat('#5fa8d3')} position={[WIN_X, 0.98, HOUSE_Z + 0.2]} scale={[1.2, 0.16, 0.24]} />
    {[-0.4, -0.1, 0.2, 0.4].map((dx, i) => WIN_X + dx).map((x, i) => (
      <mesh key={x} geometry={G.sphereLo} material={mat(['#ff6f91', '#ffd166', '#ff8fab', '#7fe0c4'][i])} position={[x, 1.12, HOUSE_Z + 0.22]} scale={0.07} />
    ))}
  </group>
);
/* P50 · Le soir. Il rentre seul : il entre, la porte se referme derrière lui. */
const P50 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const walkIn = ease.inOut(win(t, 0.0, 0.55));
  const gpos: V3 = [DOOR_X, 0, mix(HOUSE_Z + 0.55, HOUSE_Z - 0.75, walkIn)];
  const open = 1 - ease.inOut(win(t, 0.55, 0.9));
  const sub: V3 = [-0.12, 1.5, HOUSE_Z];
  const cam = snap(camAB(st.u, aim(sub, 6.2, -0.22, 0.12, 40, 0.42), aim(sub, 5.7, -0.16, 0.1, 40, 0.42)), t, 0.06);
  return scene({
    cam,
    focus: [DOOR_X, 1.4, HOUSE_Z],
    range: 2,
    bokeh: 2,
    bg: '#262b5e',
    fog: [9, 30],
    light: { center: [0, 1.4, HOUSE_Z], size: 4, ...NIGHT, points: [{ at: [DOOR_X, DOOR_H + 0.25, HOUSE_Z + 0.85], color: '#ffc46b', i: 0.7, d: 3.5 }, { at: [DOOR_X, 1.5, HOUSE_Z - 0.6], color: '#ffb45e', i: 1.2 * open, d: 2.5 }] },
    marks: { porte: [DOOR_X, 2.0, HOUSE_Z], fenetre: [WIN_X, 1.7, HOUSE_Z], gerard: gHead(gpos) },
    node: (
      <group>
        <Facade open={open} />
        <Gerard position={gpos} rotY={Math.PI} pose={{ walk: t * 0.6 }} />
        {/* lampadaire et lune */}
        <group position={[-3.0, 0, 1.6]}>
          <mesh geometry={G.cylLo} material={mat('#26232f')} position={[0, 1.7, 0]} scale={[0.05, 3.4, 0.05]} />
          <mesh geometry={G.sphere} material={mat('#fff4cf', { emissive: '#ffd98a', ei: 1.4 })} position={[0, 3.45, 0]} scale={[0.16, 0.2, 0.16]} />
        </group>
        <mesh geometry={G.sphere} material={mat('#fff6d0', { emissive: '#fff1b0', ei: 1.0 })} position={[3.2, 6.6, -6]} scale={0.6} />
      </group>
    ),
  });
};
/* Silhouette (chapeau, épaules) dessinée en ombre chinoise derrière la fenêtre. */
const silhouette: Draw = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(26,21,48,0.92)';
  g.beginPath();
  g.ellipse(w * 0.5, h * 1.02, w * 0.42, h * 0.42, 0, Math.PI, 0);
  g.fill();
  g.fillRect(w * 0.43, h * 0.5, w * 0.14, h * 0.15);
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.42, w * 0.12, h * 0.15, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(w * 0.26, h * 0.28, w * 0.48, h * 0.035);
  rr(g, w * 0.38, h * 0.12, w * 0.24, h * 0.18, 12);
  g.fill();
};
const Shadow: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const tex = useTex(256, Math.round((256 * h) / w), silhouette, 'silhouette');
  const m = React.useMemo(() => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }), [tex]);
  return <mesh geometry={G.plane} material={m} scale={[w, h, 1]} userData={{ noShadow: true }} />;
};
/* P51 · Vu de la rue : sa silhouette derrière la fenêtre, et les volets se ferment. */
const P51 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const shut = ease.inOut(win(t, 0.25, 0.75));
  const W: V3 = [WIN_X, 1.7, HOUSE_Z + 0.08];
  const cam = snap(camAB(st.u, aim(W, 4.6, 0.12, 0.02, 36, 0.49), aim(W, 4.2, 0.06, 0.02, 36, 0.49)), t, 0.06);
  return scene({
    cam,
    focus: W,
    range: 0.8,
    bokeh: 3,
    bg: '#262b5e',
    fog: [9, 30],
    light: { center: W, size: 2, ...NIGHT, points: [{ at: [DOOR_X, DOOR_H + 0.25, HOUSE_Z + 0.85], color: '#ffc46b', i: 0.7, d: 3.5 }, { at: [W[0], W[1], W[2] + 0.5], color: '#ffc46b', i: 0.6 * (1 - shut), d: 1.6 }] },
    marks: { fenetre: W, haut: [W[0], W[1] + 0.7, W[2]], bas: [W[0], W[1] - 0.75, W[2]] },
    node: (
      <group>
        <Facade open={0} />
        <group position={[W[0], W[1] - 0.05, W[2] + 0.036]}>
          <Shadow w={0.7} h={0.9} />
        </group>
        <group position={W}>
          <ShutterWindow w={1.05} h={1.25} shut={shut} glow={0.9} color="#7fe0c4" />
        </group>
      </group>
    ),
  });
};

/* ------------------------------------------------- P52 · il déboutonne -- */

/* P52 · Dans le salon, il défait les boutons du trench… « Pfiou… » (les épaules tombent). */
const P52 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const gh = gHead(GPOS);
  const u = ease.inOut(win(t, 0.0, 0.9));
  const relief = win(t, tl(st, 'p4') - 0.05, tl(st, 'p4') + 0.15);
  const cam = snap(camAB(st.u, aim(gh, 3.6, -0.2, -0.02, 38, 0.42), aim(gh, 3.3, -0.12, -0.02, 38, 0.42)), t, 0.06);
  return scene({
    cam,
    focus: [0, 1.5, GPOS[2]],
    range: 0.8,
    bokeh: 3,
    bg: '#9ad7c8',
    light: { center: [0, 1.0, -0.9], size: 2.6, ...ROOM_LIGHT },
    marks: { gerard: gh, chapeau: [0, 2.21, GPOS[2]], boutons: [0, 1.25, GPOS[2] + 0.2] },
    node: (
      <group>
        <LivingRoom />
        <Gerard
          position={GPOS}
          rotY={0}
          pose={{
            lHand: [-0.05, 1.5 - 0.3 * u + 0.02 * Math.sin(t * 14), 0.22],
            rHand: [0.06, 1.42 - 0.3 * u - 0.02 * Math.sin(t * 14), 0.22],
            sq: 1 - 0.02 * relief,
            pitch: 0.12 * relief,
            mouth: say(st, t, 'p4', 3) * 0.6,
            smile: 0.15 * relief,
          }}
        />
      </group>
    ),
  });
};

/* ------------------------------------------------- P53 · le trench tombe -- */

/* P53 · « Gérard a jamais menti… » Le trench tombe : dessous, Kévin debout sur une pile de quarante minis. */
const P53 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const fall = Math.pow(win(t, 0.0, 0.32), 2);
  const gh = gHead(GPOS);
  const tilt = ease.inOut(win(t, 0.3, 1.0));
  const c0 = aim(gh, 3.2, -0.12, -0.02, 38, 0.44);
  const c1 = aim([0, 0.55, GPOS[2]], 2.4, 0.1, 0.05, 40, 0.5);
  const cam = punch(shake(snap(camAB(tilt, c0, c1, (x) => x), t, 0.06), t, 0.3, 0.012), t, tw(st, 'n18', 2), 0.05);
  const kpos: V3 = [GPOS[0], KEVIN_FEET, GPOS[2]];
  const tada = ease.out(win(t, 0.3, 0.5));
  return scene({
    cam,
    focus: vlerp([0, 1.6, GPOS[2]], [0, 0.55, GPOS[2]], tilt),
    range: 0.8,
    bokeh: 3,
    bg: '#9ad7c8',
    light: { center: [0, 1.0, -0.9], size: 2.6, ...ROOM_LIGHT },
    marks: { kevin: head(KEVIN_S, KEVIN_G, kpos), pile: [0, 0.4, GPOS[2]], bas: [0, 0.02, GPOS[2] + 0.15] },
    node: (
      <group>
        <LivingRoom />
        <TrenchFall position={GPOS} fall={fall} />
        {/* bras de Kévin cachés dans le trench, puis « ta-da » quand il est tombé */}
        <Person
          t={t}
          seed={53}
          size={KEVIN_S}
          look={KEVIN_G}
          position={kpos}
          pose={{ lHand: vlerp([-0.15, 1.1, 0.0], [-0.34, 1.3, 0.16], tada), rHand: vlerp([0.15, 1.1, 0.0], [0.34, 1.3, 0.16], tada), lFist: 0.4 * (1 - tada), rFist: 0.4 * (1 - tada), lPalm: 0.5 * tada, rPalm: -0.5 * tada, smile: 0.2 + 0.6 * tada, pitch: 0.2 }}
        />
        {PILE.map((m, i) => (
          <Person key={i} t={t} seed={m.seed} size={m.s} look={m.look} position={[GPOS[0] + m.at[0], m.at[1], GPOS[2] + m.at[2]]} pose={strain(t, i)} lite />
        ))}
      </group>
    ),
  });
};

/* ------------------------------------------------- P54 · tout le monde au canapé -- */

/* Points d'arrivée : 4 sur le haut du dossier (deux juste derrière Kévin), 16 sur l'assise de part et d'autre de lui,
 * le reste debout sur le tapis, en arc devant le canapé (entre le canapé et le trench tombé). */
const BACK_Y = 0.94;
const BACK_Z = SOFA_Z - 0.31;
const LANDING: V3[] = (() => {
  const out: V3[] = [];
  [-0.7, -0.22, 0.22, 0.7].forEach((x) => out.push([x, BACK_Y, BACK_Z]));
  for (let k = 0; k < 16; k++) {
    const side = k % 2 ? 1 : -1;
    const j = Math.floor(k / 2);
    out.push([side * (0.32 + 0.12 * (j % 4) + 0.03 * hash(k * 1.3)), SEAT_Y, SOFA_Z + (j < 4 ? -0.07 : 0.11) + 0.03 * (hash(k * 2.1) - 0.5)]);
  }
  const rest = 39 - out.length;
  for (let k = 0; k < rest; k++) out.push([mix(-0.95, 0.95, (k + 0.5) / rest), 0, -1.0 + 0.06 * Math.sin(k * 2.3)]);
  return out;
})();
/* la pile est rangée par étage (0 en bas) : les minis du haut vont au dossier, ceux du bas restent au sol */
const landing = (i: number): V3 => LANDING[(PILE.length - 1 - i) % LANDING.length];
const KEVIN_SEAT: V3 = [0, 0, SOFA_Z + 0.1];
const KEVIN_SIT: HPose = { sit: 1, seat: 0.59, lean: -0.1 };
/* P54 · « Ouais ! » La pile s'écroule dans le canapé ; Kévin atterrit assis au milieu ; tope-là. */
const P54 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const yeah = tl(st, 'p5');
  const sub: V3 = [0, 0.82, SOFA_Z + 0.2];
  const cam = punch(snap(camAB(st.u, aim(sub, 3.0, 0.18, 0.2, 42, 0.5), aim(sub, 2.75, 0.1, 0.18, 42, 0.5)), t, 0.07), t, yeah, 0.06);
  const kf = ease.inOut(win(t, 0.0, 0.3));
  const kStart: V3 = [GPOS[0], KEVIN_FEET, GPOS[2]];
  const kArc = 0.35 * Math.sin(Math.PI * kf);
  const kpos: V3 = [mix(kStart[0], KEVIN_SEAT[0], kf), mix(kStart[1], 0, kf) + kArc * (1 - kf), mix(kStart[2], KEVIN_SEAT[2], kf)];
  const cheer = ease.out(win(t, yeah - 0.05, yeah + 0.15));
  return scene({
    cam: shake(cam, t, 0.3, 0.02),
    focus: [0, 0.8, SOFA_Z + 0.15],
    range: 1.0,
    bokeh: 3,
    bg: '#9ad7c8',
    light: { center: [0, 0.6, -1.2], size: 2.6, ...ROOM_LIGHT },
    marks: { kevin: head(KEVIN_S, KEVIN_G, KEVIN_SEAT, 0, KEVIN_SIT), canape: [0, SEAT_Y, SOFA_Z] },
    node: (
      <group>
        <LivingRoom />
        <TrenchFall position={GPOS} fall={1} />
        <Person
          t={t}
          seed={53}
          size={KEVIN_S}
          look={KEVIN_G}
          position={kpos}
          pose={{
            sit: kf,
            seat: 0.59,
            lean: -0.1 * kf,
            lHand: vlerp(vlerp([-0.3, 1.0, 0.2], [-0.22, 0.79, 0.24], kf), [-0.32, 1.84, 0.15], cheer),
            rHand: vlerp(vlerp([0.3, 1.0, 0.2], [0.22, 0.79, 0.24], kf), [0.32, 1.84, 0.15], cheer),
            lFist: 0.8 * cheer,
            rFist: 0.8 * cheer,
            smile: mix(0.3, 1.3, cheer),
            mouth: say(st, t, 'p5', 4) * 0.8,
            brows: 0.5 * cheer,
          }}
        />
        {PILE.map((m, i) => {
          const t0 = 0.02 * (i % 6) + 0.01 * m.level;
          const k = ease.inOut(win(t, t0, t0 + 0.3));
          const S: V3 = [GPOS[0] + m.at[0], m.at[1], GPOS[2] + m.at[2]];
          const E = landing(i);
          const arc = (0.25 + 0.15 * hash(i) + (E[1] > 0.8 ? 0.25 : 0)) * Math.sin(Math.PI * k);
          const p: V3 = [mix(S[0], E[0], k), mix(S[1], E[1], k) + arc, mix(S[2], E[2], k)];
          const landed = k >= 1;
          /* tope-là : deux voisins lèvent la main l'un vers l'autre */
          const side = i % 2 ? -1 : 1;
          const hi5 = landed ? cheer : 0;
          const pose: HPose = landed
            ? {
                sit: E[1] > 0.1 ? 1 : 0,
                seat: 0,
                smile: 1.1,
                brows: 0.5,
                mouth: say(st, t, 'p5', 4) * 0.7,
                [side > 0 ? 'rHand' : 'lHand']: [side * 0.2, mix(1.0, 1.85, hi5), 0.15],
                [side > 0 ? 'rFist' : 'lFist']: 0,
                hop: E[1] > 0.1 ? 0 : 0.04 * Math.abs(Math.sin(t * 9 + i)),
              }
            : { shock: 1, mouth: 0.6, lHand: [-0.25, 1.75, 0.1], rHand: [0.25, 1.75, 0.1], lFist: 0, rFist: 0 };
          return <Person key={i} t={t} seed={m.seed} size={m.s} look={m.look} position={p} rotY={landed ? side * 0.6 : 0.3 * Math.sin(t * 12 + i)} pose={pose} lite />;
        })}
      </group>
    ),
  });
};

/* ------------------------------------------------- P55–P56 · c'est Kévin -- */

/* Le chapeau (repère de la tête de Kévin assis) : même transformation que celui dessiné sur la tête
 * (tête = torse penché de `lean` × tête penchée de pitch − 0,6·lean), pour qu'il ne saute pas quand il la quitte. */
const HS = (KEVIN_S / 1.758) * HEAD_SCALE;
const SIT_LEAN = -0.1 - 0.08;
const HAT_PITCH = 0.4 * SIT_LEAN;
/* Kévin assis : repères « nominaux » (tête au centre [0 ; 1,324 ; −0,109], épaules ≈ 1,16). */
const K_REST_L: V3 = [-0.22, 0.79, 0.24];
const K_REST_R: V3 = [0.22, 0.79, 0.24];
/* Les minis du canapé : en gros plan, seulement les deux assis sur le dossier juste derrière lui (flous). */
const SofaMinis: React.FC<{ t: number; near?: boolean }> = ({ t, near = false }) => (
  <>
    {PILE.map((m, i) => {
      const E = landing(i);
      if (near ? !(E[1] > 0.8 && Math.abs(E[0]) < 0.3) : E[1] > 0.1 && E[1] < 0.8 && Math.abs(E[0]) < 0.28) return null;
      const side = i % 2 ? -1 : 1;
      return (
        <Person
          key={i}
          t={t}
          seed={m.seed}
          size={m.s}
          look={m.look}
          position={E}
          rotY={face(E, [0, 0, SOFA_Z + 0.6]) * 0.6}
          pose={{ sit: E[1] > 0.1 ? 1 : 0, seat: 0, smile: 0.8, brows: 0.3, pitch: -0.2, gaze: [0, 0.2], [side > 0 ? 'rHand' : 'lHand']: [side * 0.2, 1.0 + 0.1 * Math.sin(t * 3 + i), 0.15] }}
          lite
        />
      );
    })}
  </>
);
/* P55 · « Parce que Gérard… existe pas. » Kévin enlève le chapeau : c'est lui. */
const P55 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const hd = head(KEVIN_S, KEVIN_G, KEVIN_SEAT, 0, KEVIN_SIT);
  const grab = ease.inOut(win(t, 0.0, 0.22));
  const lift = ease.inOut(win(t, 0.22, 0.45));
  const lower = ease.inOut(win(t, 0.5, 0.85));
  const hBrim: V3 = [0.2, 1.4, -0.13];
  const hUp: V3 = [0.23, 1.5, -0.1];
  const hChest: V3 = [0.4, 0.86, 0.16];
  const rHand = lower > 0 ? vlerp(hUp, hChest, lower) : lift > 0 ? vlerp(hBrim, hUp, lift) : vlerp(K_REST_R, hBrim, grab);
  /* le chapeau suit le déplacement de la main depuis la prise du bord */
  const d = wp([0, 0, 0], 0, KEVIN_S, KEVIN_G, [rHand[0] - hBrim[0], rHand[1] - hBrim[1], rHand[2] - hBrim[2]]);
  const moved = lift > 0 || lower > 0;
  const hatPos: V3 = moved ? [hd[0] + d[0], hd[1] + d[1], hd[2] + d[2]] : hd;
  const hatRot: V3 = [HAT_PITCH + 0.35 * lower, 0, -0.12 * lift * (1 - lower) - 0.9 * lower];
  const look: HLook = lift > 0.3 ? { ...KEVIN, shades: 1 } : { ...KEVIN, style: 'short', shades: 1 };
  const tE = tw(st, 'n19', 3);
  const tP = tw(st, 'n19', 4);
  const cam = punch(punch(snap(camAB(st.u, aim(hd, 2.25, 0.16, 0.02, 32, 0.5), aim(hd, 2.0, 0.1, 0.02, 32, 0.5)), t, 0.06), t, tE, 0.05), t, tP, 0.06);
  return scene({
    cam,
    focus: hd,
    range: 0.45,
    bokeh: 4,
    bg: '#9ad7c8',
    light: { center: [0, 0.9, -1.3], size: 1.8, ...ROOM_LIGHT, points: [...ROOM_LIGHT.points, { at: [0.2, 1.2, -0.3], color: '#ffd2b0', i: 0.45, d: 2.2 }] },
    marks: { kevin: hd, crane: [hd[0], hd[1] + 0.15, hd[2]], chapeau: [hatPos[0], hatPos[1] + 0.16, hatPos[2]] },
    node: (
      <group>
        <LivingRoom />
        <Person
          t={t}
          seed={53}
          size={KEVIN_S}
          look={look}
          position={KEVIN_SEAT}
          pose={{ ...KEVIN_SIT, rHand, rFist: 0.55, lHand: K_REST_L, smile: mix(0.45, 1.2, lift), brows: 0.4 * lift, pitch: 0, yaw: 0, gaze: [0, 0] }}
        />
        <group position={hatPos} rotation={hatRot} scale={HS}>
          <Fedora color="#5e4a36" />
        </group>
        <SofaMinis t={t} near />
      </group>
    ),
  });
};
/* P56 · Clin d'œil : il descend ses lunettes sur le bout du nez, sourit… noir (fondu dans l'habillage 2D). */
const P56 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const hd = head(KEVIN_S, KEVIN_G, KEVIN_SEAT, 0, KEVIN_SIT);
  const push = ease.inOut(win(t, 0.1, 0.3));
  const slide = ease.inOut(win(t, 0.3, 0.38));
  const back = ease.inOut(win(t, 0.5, 0.75));
  const finger: V3 = [0.025, 1.27 - 0.035 * slide, 0.07];
  const rHand: V3 = back > 0 ? vlerp(finger, K_REST_R, back) : vlerp(K_REST_R, finger, push);
  const lowered = slide > 0.5;
  const wink = Math.sin(Math.PI * win(t, 0.62, 1.05));
  const look: HLook = { ...KEVIN, shades: lowered ? 2 : 1 };
  const cam = snap(camAB(st.u, aim(hd, 1.95, 0.06, 0.02, 30, 0.48), aim(hd, 1.7, 0.03, 0.02, 30, 0.48), (x) => x), t, 0.05);
  return scene({
    cam,
    focus: hd,
    range: 0.3,
    bokeh: 4,
    bg: '#9ad7c8',
    light: { center: [0, 0.9, -1.3], size: 1.8, ...ROOM_LIGHT, points: [...ROOM_LIGHT.points, { at: [0.2, 1.2, -0.3], color: '#ffd2b0', i: 0.45, d: 2.2 }] },
    marks: { kevin: hd, crane: [hd[0], hd[1] + 0.15, hd[2]] },
    node: (
      <group>
        <LivingRoom />
        <Person
          t={t}
          seed={53}
          size={KEVIN_S}
          look={look}
          position={KEVIN_SEAT}
          pose={{ ...KEVIN_SIT, rHand, rPoint: push > 0.4 && back < 0.6, rFist: 0.6, lHand: K_REST_L, wink, smile: mix(0.9, 1.4, wink), brows: 0.3 + 0.4 * wink, gaze: [0, lowered ? 0.12 : 0] }}
        />
        <SofaMinis t={t} near />
      </group>
    ),
  });
};

export const SHOTS_D: Record<string, (s: ShotTime) => Scene3D> = { P44, P45, P46, P47, P48, P49, P50, P51, P52, P53, P54, P55, P56 };

/* évite l'avertissement « importé mais inutilisé » de certains éditeurs */
void clamp;
void lp;
void headR;
void THREE;
