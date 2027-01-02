import React from 'react';
import { G, V3, ease, mat, mix, win } from './lib';
import { HLook, HPose, HEAD_SCALE, extra } from './human';
import { KP, Draw, Phone, rr } from './props';
import { Kitchen, Room, Table, WindowView } from './sets';
import { ShopFront } from './shotsA';
import { LivingRoom, ROOM_LIGHT, SOFA_Z } from './shotsD';
import { BOSS, DAD, HOOK, KEVIN, KID, LEA, MUM2, TECH } from './cast';
import { Person, aim, camAB, face, head, punch, scene, yawTo } from './kit3';
import { Counter, ctrOf, tickBump } from './counter';
import { ShotTime, tw } from './timeline';
import type { Scene3D } from './World';

/*
 * « Temps d'écran » (13 plans, ~22 s) : imagine que ton temps d'écran s'affiche au-dessus de ta tête. Tout le monde voit
 * celui des autres (rendez-vous, entretien, dîner)… Kévin se moque de tout le monde ; le soir, Léa regarde au-dessus de
 * sa tête : le sien, il ne le voyait jamais (17 h 32). Fin : « Et toi… le tien, il affiche combien ? »
 *
 * Le compteur de Kévin n'est montré qu'au plan E12 : avant, les cadrages le laissent hors champ (vérifié avec
 * check-cams.ts : repère `_kctr` HORS-CHAMP), mais il est bien là (sa lueur rouge sur les cheveux en E10).
 */

/* ------------------------------------------------------------------ outils -- */

const NOM = 0.95 + 0.675 + 0.119 * HEAD_SCALE; // hauteur nominale d'un adulte (repère des mains)
const KEV: HLook = { ...KEVIN, jacket: undefined, tie: undefined, top: '#5fd3d0', bottom: '#2c3e6b' };
const LEA_H: HLook = { ...LEA, skirt: false, top: '#ff8fb1', bottom: '#3a3f6b', sleeves: 'long' };
const GRANNY: HLook = { skin: '#f3cdb0', hair: '#e9e6f0', style: 'bun', iris: '#4a6fa5', top: '#c9a7e8', bottom: '#5a4a6a', shoes: '#2a1d18', female: true, specs: '#8a6a4a' };
const DATE: HLook = { skin: '#d49a72', hair: '#1a1414', style: 'long', iris: '#3a2418', top: '#ffd166', bottom: '#3a3f6b', shoes: '#fbf8f2', female: true };
const DATE_M: HLook = { skin: '#f3cdb0', hair: '#a86a3a', style: 'short', iris: '#4a6fa5', top: '#7cc8ff', bottom: '#3a3f55', shoes: '#2a1d18' };
const POTE: HLook = { skin: '#b97a55', hair: '#1a1414', style: 'curly', iris: '#2a1d18', top: '#ff9b42', bottom: '#3a3f55', shoes: '#fbf8f2' };
const KS = 1.78;
const LS = 1.66;

/* Écran de téléphone : fil d'actualité qui défile (vidéos, cœurs), décalage `off` en pixels. */
const feed =
  (off: number, tint = '#ff6f91'): Draw =>
  (g, w, h) => {
    g.fillStyle = '#14121c';
    g.fillRect(0, 0, w, h);
    const ch = h * 0.62;
    for (let i = -1; i < 3; i++) {
      const y = i * (ch + 14) - (off % (ch + 14)) + 40;
      const k = Math.floor((off + 40) / (ch + 14)) + i + 7;
      const cols = ['#ff6f91', '#7cc8ff', '#ffd166', '#b79cff', '#7fe0c4'];
      const gr = g.createLinearGradient(0, y, w, y + ch);
      gr.addColorStop(0, cols[((k % 5) + 5) % 5]);
      gr.addColorStop(1, cols[(((k + 2) % 5) + 5) % 5]);
      rr(g, 16, y, w - 32, ch, 26);
      g.fillStyle = gr;
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath();
      g.arc(w - 60, y + ch - 70, 22, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = tint;
    g.fillRect(0, 0, w, 30);
  };

/* Pose « téléphone à deux mains devant la poitrine », tête penchée dessus. `drop` = descente du buste (assis). */
const hold = (drop = 0, look = 1): HPose => ({
  lHand: [-0.075, 1.19 - drop, 0.3],
  rHand: [0.075, 1.19 - drop, 0.3],
  lFist: 0.55,
  rFist: 0.55,
  pitch: 0.42 * look,
  gaze: [0, -0.45 * look],
});
const SIT = (seat: number): HPose => ({ sit: 1, seat });
const dropOf = (seat: number) => 0.95 - (seat + 0.07);

/* Téléphone tenu (frère du bras : même repère que le personnage), écran vers le visage. */
const HeldPhone: React.FC<{ at: V3; rotY: number; size: number; k: string; t: number; drop?: number; color?: string; tint?: string; speed?: number }> = ({
  at,
  rotY,
  size,
  k,
  t,
  drop = 0,
  color = '#1d1b26',
  tint,
  speed = 220,
}) => {
  const off = Math.floor(t * speed);
  const step = Math.floor(off / 24) * 24; // texture redessinée ~9 fois par seconde
  return (
    <group position={at} rotation={[0, rotY, 0]} scale={size / NOM}>
      <Phone h={0.15} draw={feed(step, tint)} k={`${k}-${step}`} color={color} position={[0, 1.24 - drop, 0.32]} rotation={[0.95, Math.PI, 0]} />
    </group>
  );
};

/* Point du monde → repère local d'un personnage (position `at`, orientation `rotY`, taille `size`). */
const toLocal = (at: V3, rotY: number, size: number, p: V3): V3 => {
  const dx = p[0] - at[0];
  const dz = p[2] - at[2];
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const k = NOM / size;
  return [(dx * c - dz * s) * k, (p[1] - at[1]) * k, (dx * s + dz * c) * k];
};
/* Repère local d'un personnage → monde (pour les repères de check-cams). */
const toWorld = (at: V3, rotY: number, size: number, p: V3): V3 => {
  const k = size / NOM;
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return [at[0] + (p[0] * c + p[2] * s) * k, at[1] + p[1] * k, at[2] + (-p[0] * s + p[2] * c) * k];
};
/* Main qui pointe vers un point du monde depuis l'épaule (bras tendu à `reach` m). side = -1 : lHand (côté -x du
 * modèle), +1 : rHand. */
const pointAt = (at: V3, rotY: number, size: number, target: V3, side: 1 | -1, reach = 0.55, drop = 0): V3 => {
  const sh: V3 = [side * 0.19, 1.42 - drop, 0.02];
  const tg = toLocal(at, rotY, size, target);
  const d: V3 = [tg[0] - sh[0], tg[1] - sh[1], tg[2] - sh[2]];
  const n = Math.hypot(d[0], d[1], d[2]) || 1;
  return [sh[0] + (d[0] / n) * reach, sh[1] + (d[1] / n) * reach, sh[2] + (d[2] / n) * reach];
};

/* Banc de rue en bois. */
const StreetBench: React.FC<{ position: V3; w?: number }> = ({ position, w = 1.5 }) => (
  <group position={position}>
    <mesh geometry={G.rbox} material={mat('#c58a52')} position={[0, 0.44, 0]} scale={[w, 0.06, 0.46]} />
    <mesh geometry={G.rbox} material={mat('#c58a52')} position={[0, 0.78, -0.22]} scale={[w, 0.3, 0.05]} />
    {[-1, 1].map((sx) => (
      <mesh key={sx} geometry={G.box} material={mat('#3a3647')} position={[sx * (w / 2 - 0.1), 0.22, 0]} scale={[0.06, 0.44, 0.4]} />
    ))}
  </group>
);

/* Passants : position de départ, sens de marche (±x), taille, graine, minutes au compteur, téléphone ou non. */
type Walker = { x: number; z: number; dir: 1 | -1; s: number; seed: number; min: number; phone: boolean; look?: HLook };
const walkerAt = (p: Walker, t: number): V3 => [p.x + p.dir * 0.42 * t, 0, p.z];
const WalkerFig: React.FC<{ p: Walker; t: number; cam: V3; k: string; up?: V3 | null; tick?: number }> = ({ p, t, cam, k, up = null, tick = 99 }) => {
  const at = walkerAt(p, t);
  const rotY = (p.dir * Math.PI) / 2;
  const look = p.look ?? extra(p.seed);
  const pose: HPose = { walk: t * 0.36 + p.seed * 0.37, smile: 0.3, ...(p.phone ? hold(0) : {}) };
  if (up && !p.phone) {
    pose.yaw = yawTo(at, rotY, up);
    pose.pitch = -0.3;
    pose.gaze = [0.2, 0.5];
    pose.brows = 0.5;
  }
  const h = head(p.s, look, at, rotY, pose);
  const min = p.min + (t > tick ? 1 : 0);
  return (
    <>
      <Person t={t} seed={p.seed} size={p.s} look={look} position={at} rotY={rotY} pose={pose} />
      {p.phone ? <HeldPhone at={at} rotY={rotY} size={p.s} k={`${k}${p.seed}`} t={t + p.seed} /> : null}
      <Counter min={min} at={ctrOf(h, p.s)} cam={cam} k={`${k}c${p.seed}`} bump={tickBump(t, tick, 99)} />
    </>
  );
};

const DAY = { center: [0, 0.8, 0] as V3, size: 3.2 };
const NIGHT = {
  ...ROOM_LIGHT,
  key: 0.75,
  hemi: 0.42,
  fill: 0.35,
  sky: '#9fa8ff',
  keyColor: '#ffcf9e',
};

/* -------------------------------------------- E1–E3 · la rue (le hook) -- */

const HERO_AT = (t: number): V3 => [0.0, 0, -0.55 + 0.4 * t];
const HERO_POSE = (t: number): HPose => ({ ...hold(0), walk: t * 0.34 + 0.2 });
const E1_BG: Walker[] = [
  { x: -0.95, z: -0.95, dir: 1, s: 1.7, seed: 21, min: 47, phone: false },
  { x: 1.05, z: -0.85, dir: -1, s: 1.74, seed: 22, min: 195, phone: true },
];

/* E1 · Un passant marche, les yeux sur son téléphone ; au-dessus de sa tête : 6 h 42, qui passe à 6 h 43. */
const E1 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const at = HERO_AT(t);
  const pose = HERO_POSE(t);
  const h = head(1.76, HOOK, at, 0, pose);
  const cam = aim(h, mix(3.35, 2.95, ease.out(st.u)), 0.2, 0.05, 36, 0.6);
  return scene({
    cam,
    focus: h,
    range: 0.8,
    bokeh: 3,
    bg: '#cfe0ff',
    light: DAY,
    marks: { tete: h, compteur: ctrOf(h), _bg1: ctrOf(head(1.7, extra(21), walkerAt(E1_BG[0], t))), _bg2: ctrOf(head(1.74, extra(22), walkerAt(E1_BG[1], t))) },
    node: (
      <group>
        <ShopFront />
        {E1_BG.map((p) => (
          <WalkerFig key={p.seed} p={p} t={t} cam={cam.pos} k="e1" />
        ))}
        <Person t={t} seed={7} size={1.76} look={HOOK} position={at} pose={pose} />
        <HeldPhone at={at} rotY={0} size={1.76} k="e1h" t={t} />
        <Counter min={402 + (t > 0.85 ? 1 : 0)} at={ctrOf(h)} cam={cam.pos} k="e1hero" bump={tickBump(t, 0.85, 99)} />
      </group>
    ),
  });
};

/* E2 · Contre-plongée : le compteur au-dessus de sa tête, qui passe à 6 h 44. */
const E2 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const T = 1.4 + t;
  const at = HERO_AT(T);
  const pose = HERO_POSE(T);
  const h = head(1.76, HOOK, at, 0, pose);
  const c = ctrOf(h);
  const mid: V3 = [h[0], h[1] + 0.29, h[2]];
  const cam = camAB(st.u, aim(mid, 2.15, -0.42, -0.36, 40, 0.51), aim(mid, 1.9, -0.36, -0.31, 40, 0.51));
  return scene({
    cam: punch(cam, t, 0.5, 0.05),
    focus: mid,
    range: 0.6,
    bokeh: 3,
    bg: '#cfe0ff',
    light: DAY,
    marks: { tete: h, compteur: c },
    node: (
      <group>
        <ShopFront />
        <Person t={T} seed={7} size={1.76} look={HOOK} position={at} pose={pose} />
        <HeldPhone at={at} rotY={0} size={1.76} k="e2h" t={T} />
        <Counter min={403 + (t > 0.5 ? 1 : 0)} at={c} cam={cam.pos} k="e2hero" bump={tickBump(t, 0.5, 99)} />
      </group>
    ),
  });
};

/* E3 · Plan large de la rue : des compteurs au-dessus de toutes les têtes (vert, orange, rouge). */
const E3_PEOPLE: Walker[] = [
  { x: -0.95, z: -1.3, dir: 1, s: 1.72, seed: 31, min: 47, phone: false },
  { x: 0.75, z: -1.0, dir: -1, s: 1.7, seed: 32, min: 518, phone: true },
  { x: -0.35, z: -0.25, dir: 1, s: 1.8, seed: 33, min: 195, phone: false },
  { x: 0.8, z: 0.45, dir: -1, s: 1.64, seed: 34, min: 702, phone: true },
  { x: -0.95, z: 0.75, dir: 1, s: 1.76, seed: 35, min: 12, phone: false },
  { x: 0.25, z: 1.35, dir: -1, s: 1.68, seed: 36, min: 365, phone: true },
  { x: -0.55, z: 2.05, dir: 1, s: 1.12, seed: 37, min: 284, phone: true, look: { ...extra(37), child: 1 } },
];
const E3 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const tgt: V3 = [0.05, 1.45, 0.1];
  const cam = camAB(st.u, aim(tgt, 6.4, 0.1, 0.13, 38, 0.5), aim(tgt, 5.9, 0.06, 0.12, 38, 0.5));
  /* deux passants lèvent les yeux vers le compteur rouge de leur voisin */
  const red = head(1.7, extra(32), walkerAt(E3_PEOPLE[1], t));
  const marks: Record<string, V3> = {};
  E3_PEOPLE.forEach((p) => {
    const look = p.look ?? extra(p.seed);
    marks[`c${p.seed}`] = ctrOf(head(p.s, look, walkerAt(p, t), (p.dir * Math.PI) / 2), p.s);
  });
  return scene({
    cam,
    focus: tgt,
    range: 2.6,
    bokeh: 2,
    bg: '#cfe0ff',
    light: { center: [0, 0.8, 0.3], size: 3.6 },
    marks,
    node: (
      <group>
        <ShopFront />
        {E3_PEOPLE.map((p, i) => (
          <WalkerFig key={p.seed} p={p} t={t} cam={cam.pos} k="e3" up={i === 0 || i === 2 ? ctrOf(red) : null} tick={0.35 + 0.17 * i} />
        ))}
      </group>
    ),
  });
};

/* ----------------------------------------------------- E4 · le rendez-vous -- */

const DATE_AT: V3 = [0, 0, -0.4];
const DATEM_AT: V3 = [0.05, 0, 0.62];
const E4 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const proud = ease.out(win(t, 0.1, 0.4));
  const pose: HPose = { ...SIT(0.46), smile: 0.7 + 0.4 * proud, brows: 0.3 * proud, yaw: 0.1, pitch: -0.05, lHand: [-0.17, 0.8, 0.36], rHand: [0.12, 0.82, 0.4], lFist: 0.4, rFist: 0.6 };
  const h = head(1.66, DATE, DATE_AT, 0, pose);
  const mPose: HPose = { ...SIT(0.46), pitch: mix(0.05, -0.28, ease.inOut(win(t, 0.55, 0.9))), gaze: [0, mix(0, 0.45, ease.inOut(win(t, 0.55, 0.9)))], lHand: [-0.17, 0.8, 0.36], rHand: [0.17, 0.8, 0.36] };
  const hm = head(1.76, DATE_M, DATEM_AT, Math.PI, mPose);
  const lis = tw(st, 'f1', 2);
  const cam = punch(camAB(st.u, aim(h, 3.15, -0.12, 0.07, 38, 0.6), aim(h, 2.9, -0.1, 0.06, 38, 0.6)), t, lis, 0.05);
  const c = ctrOf(h, 1.66);
  return scene({
    cam,
    focus: h,
    range: 0.5,
    bokeh: 4,
    bg: '#ffe3ef',
    light: { center: [0, 0.8, 0.1], size: 2.2 },
    marks: { elle: h, compteur: c, lui: hm, _sonCompteur: ctrOf(hm) },
    node: (
      <group>
        <ShopFront />
        <KP file="tableRound" size={0.8} position={[0.02, 0, 0.1]} />
        <KP file="chair" size={0.9} position={[DATE_AT[0], 0, DATE_AT[2] - 0.12]} />
        <KP file="chair" size={0.9} position={[DATEM_AT[0], 0, DATEM_AT[2] + 0.12]} rotY={Math.PI} />
        <KP file="cup-coffee" size={0.1} position={[-0.12, 0.74, 0.02]} />
        <KP file="cup-coffee" size={0.1} position={[0.16, 0.74, 0.22]} />
        <Person st={st} t={t} line="f1" seed={41} size={1.66} look={DATE} position={DATE_AT} pose={pose} />
        <Person t={t} seed={42} size={1.76} look={DATE_M} position={DATEM_AT} rotY={Math.PI} pose={mPose} />
        <Counter min={680 + (t > lis ? 1 : 0)} at={c} cam={cam.pos} k="e4f" bump={tickBump(t, lis, 99)} s={1.05} />
              </group>
    ),
  });
};

/* --------------------------------------------------- E5 · l'entretien d'embauche -- */

const BOSS_AT: V3 = [-0.42, 0, -0.42];
const CAND_AT: V3 = [0.36, 0, 0.32];
const E5 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const bRot = face(BOSS_AT, CAND_AT);
  const cRot = face(CAND_AT, BOSS_AT);
  const cPose: HPose = { ...SIT(0.46), smile: 0.9, brows: 0.2, lHand: [-0.15, 0.82, 0.34], rHand: [0.15, 0.82, 0.34] };
  const hc = head(1.74, TECH, CAND_AT, cRot, cPose);
  const c = ctrOf(hc, 1.74);
  const up = ease.inOut(win(t, 0.02, 0.22));
  const bPose: HPose = { ...SIT(0.5), yaw: yawTo(BOSS_AT, bRot, c) * 0.5 * up, pitch: -0.32 * up, gaze: [0.1, 0.55 * up], brows: 0.6 * up, worry: 0.3 * up, lHand: [-0.2, 0.84, 0.36], rHand: [0.2, 0.84, 0.36] };
  const hb = head(1.78, BOSS, BOSS_AT, bRot, bPose);
  const mid: V3 = [(hb[0] + hc[0]) / 2, (hb[1] + hc[1]) / 2 + 0.12, (hb[2] + hc[2]) / 2];
  const cam = camAB(st.u, aim(mid, 3.4, 0.42, 0.06, 38, 0.52), aim(mid, 3.15, 0.39, 0.05, 38, 0.52));
  return scene({
    cam,
    focus: mid,
    range: 1.0,
    bokeh: 3,
    bg: '#cfe8ff',
    light: { center: [0, 0.8, 0], size: 2.4 },
    marks: { patron: hb, candidat: hc, compteur: c, cPatron: ctrOf(hb, 1.78) },
    node: (
      <group>
        <Room w={6} d={5} h={3} floor="#e8d9ff" wall="#bfe3ff" side={-1} wall2="#cdeaff" />
        <WindowView w={1.5} h={1.3} position={[-0.6, 1.6, -2.45]} sky="#bfe8ff" />
        <KP file="desk" size={1.25} position={[-0.02, 0, -0.04]} rotY={bRot} />
        <KP file="pottedPlant" size={0.9} position={[-1.4, 0, -1.6]} />
        <KP file="chairDesk" size={1.0} position={[BOSS_AT[0] - 0.12 * Math.sin(bRot), 0, BOSS_AT[2] - 0.12 * Math.cos(bRot)]} rotY={bRot} />
        <KP file="chair" size={0.9} position={[CAND_AT[0] - 0.12 * Math.sin(cRot), 0, CAND_AT[2] - 0.12 * Math.cos(cRot)]} rotY={cRot} />
        <Person t={t} seed={51} size={1.74} look={TECH} position={CAND_AT} rotY={cRot} pose={cPose} />
        <Person st={st} t={t} line="b1" seed={52} size={1.78} look={BOSS} position={BOSS_AT} rotY={bRot} pose={bPose} />
        <Counter min={845} at={c} cam={cam.pos} k="e5c" s={1.05} />
        <Counter min={23} at={ctrOf(hb, 1.78)} cam={cam.pos} k="e5b" />
      </group>
    ),
  });
};

/* ------------------------------------------------------------ E6 · le dîner -- */

const GRAN_AT: V3 = [0, 0, -1.12];
const FAM: { look: HLook; size: number; at: V3; rotY: number; min: number; seed: number }[] = [
  { look: DAD, size: 1.78, at: [-0.5, 0, -1.04], rotY: 0.22, min: 450, seed: 61 },
  { look: MUM2, size: 1.66, at: [0.5, 0, -1.04], rotY: -0.22, min: 485, seed: 62 },
  { look: KID, size: 1.2, at: [-0.2, 0, 0.0], rotY: Math.PI + 0.3, min: 724, seed: 63 },
];
const E6 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const ask = ease.out(win(t, 0.3, 0.55));
  const gPose: HPose = { ...SIT(0.46), smile: mix(0.6, 0.15, ask), worry: 0.5 * ask, brows: 0.6 * ask, lHand: [-0.3, 0.95, 0.4], rHand: [0.3, 0.95, 0.4], lPalm: 1.1 * ask, rPalm: 1.1 * ask, lFist: 0, rFist: 0, yaw: 0.15 * Math.sin(t * 3) * ask };
  const hg = head(1.6, GRANNY, GRAN_AT, 0, gPose);
  const cam = camAB(st.u, aim(hg, 3.75, 0.1, 0.18, 42, 0.56), aim(hg, 3.5, 0.07, 0.17, 42, 0.56));
  const marks: Record<string, V3> = { mamie: hg, cMamie: ctrOf(hg, 1.6) };
  FAM.forEach((f, i) => {
    const d = dropOf(0.46) * (f.size / NOM);
    marks[`c${i}`] = ctrOf(head(f.size, f.look, f.at, f.rotY, { ...SIT(0.46), ...hold(d) }), f.size);
  });
  return scene({
    cam,
    focus: hg,
    range: 1.4,
    bokeh: 3,
    bg: '#ffd6e8',
    light: { center: [0, 0.8, -0.6], size: 2.6 },
    marks,
    node: (
      <group>
        <Kitchen />
        <Table w={1.35} d={0.95} h={0.75} position={[0, 0, -0.6]} cloth="#fbf8f2" />
        <KP file="pie" size={0.3} position={[0, 0.76, -0.6]} />
        <KP file="plate-dinner" size={0.24} position={[-0.42, 0.76, -0.6]} />
        <KP file="plate-dinner" size={0.24} position={[0.42, 0.76, -0.6]} />
        <KP file="plate-dinner" size={0.24} position={[0, 0.76, -0.95]} />
        <KP file="glass" size={0.12} position={[0.25, 0.76, -0.9]} />
        <KP file="chair" size={0.9} position={[GRAN_AT[0], 0, GRAN_AT[2] - 0.12]} />
        <Person st={st} t={t} line="g1" seed={60} size={1.6} look={GRANNY} position={GRAN_AT} pose={gPose} />
        <Counter min={0} at={ctrOf(hg, 1.6)} cam={cam.pos} k="e6g" s={0.85} />
        {FAM.map((f, i) => {
          const d = dropOf(0.46);
          const pose: HPose = { ...SIT(0.46), ...hold(d, 1.1) };
          const hh = head(f.size, f.look, f.at, f.rotY, pose);
          return (
            <React.Fragment key={i}>
              <KP file="chair" size={0.9} position={[f.at[0] - 0.12 * Math.sin(f.rotY), 0, f.at[2] - 0.12 * Math.cos(f.rotY)]} rotY={f.rotY} />
              <Person t={t} seed={f.seed} size={f.size} look={f.look} position={f.at} rotY={f.rotY} pose={pose} />
              <HeldPhone at={f.at} rotY={f.rotY} size={f.size} k={`e6p${i}`} t={t + i} drop={d} />
              <Counter min={f.min + Math.floor(t / 0.5)} at={ctrOf(hh, f.size)} cam={cam.pos} k={`e6c${i}`} bump={tickBump(t, 0.5, 0.5)} s={0.85} />
            </React.Fragment>
          );
        })}
      </group>
    ),
  });
};

/* ------------------------------------------- E7–E8 · Kévin se moque de son pote -- */

const POTE_AT: V3 = [0.3, 0, -0.5];
const KEV7_AT: V3 = [-0.85, 0, 0.08];
const POTE_POSE = (t: number, look: number): HPose => ({ ...SIT(0.47), ...hold(dropOf(0.47), 1 - look), pitch: mix(0.42, -0.1, look), gaze: [0, mix(-0.45, 0.1, look)], brows: 0.5 * look, worry: 0.6 * look, smile: mix(0.2, -0.1, look) });

/* E7 · Par-dessus l'épaule de Kévin (debout, de dos, flou) : il montre du doigt le compteur de son pote (9 h 12) en
 * riant ; le pote lève les yeux de son téléphone, vexé. */
const E7 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const ph = head(1.76, POTE, POTE_AT, 0, POTE_POSE(t, 0));
  const pc = ctrOf(ph);
  const kRot = face(KEV7_AT, [pc[0], 0, pc[2]]);
  const laugh = Math.abs(Math.sin(t * 11)) * ease.out(win(t, 0.2, 0.4));
  const kPose: HPose = { lHand: pointAt(KEV7_AT, kRot, KS, [pc[0], pc[1] - 0.2, pc[2]], -1, 0.62), lPoint: true, lFist: 0.9, rHand: [0.2, 0.98, 0.12], smile: 1.3, blink: 0.6, hop: 0.012 * laugh, pitch: -0.15 };
  const kh = head(KS, KEV, KEV7_AT, kRot, kPose);
  const look = ease.inOut(win(t, 0.9, 1.3));
  const tgt: V3 = [ph[0], ph[1] + 0.3, ph[2]];
  const back = face(POTE_AT, KEV7_AT);
  const cam = camAB(st.u, aim(tgt, 2.3, back + 0.36, 0.14, 36, 0.5), aim(tgt, 2.1, back + 0.38, 0.13, 36, 0.5));
  return scene({
    cam,
    focus: tgt,
    range: 0.6,
    bokeh: 4,
    bg: '#cfe0ff',
    light: DAY,
    marks: { pote: ph, compteur: pc, kevin: kh, main: toWorld(KEV7_AT, kRot, KS, kPose.lHand as V3), _kctr: ctrOf(kh, KS, KUP) },
    node: (
      <group>
        <ShopFront />
        <StreetBench position={[POTE_AT[0], 0, POTE_AT[2] - 0.1]} />
        <Person t={t} seed={71} size={1.76} look={POTE} position={POTE_AT} pose={POTE_POSE(t, look)} />
        <HeldPhone at={POTE_AT} rotY={0} size={1.76} k="e7p" t={t} drop={dropOf(0.47)} />
        <Counter min={552} at={pc} cam={cam.pos} k="e7c" s={1.05} />
        <Person t={t} seed={72} size={KS} look={KEV} position={KEV7_AT} rotY={kRot} pose={kPose} />
        <Counter min={1050} at={ctrOf(kh, KS, KUP)} cam={cam.pos} k="e7k" />
      </group>
    ),
  });
};

/* E8 · Gros plan de Kévin, mort de rire : « Neuf heures ? Mais t'es malade ! » */
const E8 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const ph = head(1.76, POTE, POTE_AT, 0, POTE_POSE(t, 1));
  const pc = ctrOf(ph);
  const kRot = face(KEV7_AT, [pc[0], 0, pc[2]]) - 0.55;
  const laugh = Math.abs(Math.sin(t * 10));
  const kPose: HPose = { lHand: [-0.075, 1.33, 0.33], rHand: [0.075, 1.33, 0.33], lFist: 0.6, rFist: 0.6, smile: 1.25, blink: t > 0.95 ? 0.6 : 0.15, hop: 0.012 * laugh, pitch: -0.12 + 0.05 * laugh, brows: 0.5 };
  const kh = head(KS, KEV, KEV7_AT, kRot, kPose);
  const cam = punch(aim(kh, 2.05, kRot - 0.1, 0.0, 32, 0.42), t, tw(st, 'k1', 0), 0.05);
  return scene({
    cam,
    focus: kh,
    range: 0.4,
    bokeh: 4,
    bg: '#cfe0ff',
    light: DAY,
    marks: { kevin: kh, crane: [kh[0], kh[1] + 0.15, kh[2]], _kctr: ctrOf(kh, KS, KUP) },
    node: (
      <group>
        <ShopFront />
        <StreetBench position={[POTE_AT[0], 0, POTE_AT[2] - 0.1]} />
        <Person t={t} seed={71} size={1.76} look={POTE} position={POTE_AT} pose={POTE_POSE(t, 1)} />
        <Counter min={552} at={pc} cam={cam.pos} k="e8c" s={1.05} />
        <group position={KEV7_AT} rotation={[0, kRot, 0]} scale={KS / NOM}>
          <Phone h={0.15} draw={feed(0, '#ff2b4a')} k="e8tel" color="#ff6f61" position={[0, 1.36, 0.36]} rotation={[0.1, Math.PI, 0]} />
        </group>
        <Person st={st} t={t} line="k1" seed={72} size={KS} look={KEV} position={KEV7_AT} rotY={kRot} pose={kPose} />
        <Counter min={1050} at={ctrOf(kh, KS, KUP)} cam={cam.pos} k="e8k" />
      </group>
    ),
  });
};

/* ------------------------------------------------- E9–E13 · le soir, le canapé -- */

const KEV_AT: V3 = [0.36, 0, SOFA_Z + 0.1];
const LEA_AT: V3 = [-0.42, 0, SOFA_Z + 0.1];
const SOFA = SIT(0.59);
const SOFA_DROP = dropOf(0.59);
const LEA_ROT = 0.55;
const KEV_ROT = -0.12;
/* Kévin sur le canapé : il scrolle (tête baissée) ; `up` = il lève les yeux (0–1) vers `lookAt`. */
const kevPose = (t: number, up = 0, lookAt?: V3): HPose => {
  const p: HPose = { ...SOFA, lean: -0.1, ...hold(SOFA_DROP, 1 - up) };
  if (lookAt && up > 0) {
    p.yaw = yawTo(KEV_AT, KEV_ROT, lookAt) * up;
    p.pitch = mix(0.42, 0.0, up);
    p.gaze = [0.25 * up, mix(-0.45, 0.05, up)];
  }
  p.smile = 0.35;
  return p;
};
const kevHead = (t: number, up = 0, lookAt?: V3) => head(KS, KEV, KEV_AT, KEV_ROT, kevPose(t, up, lookAt));
/* lueur rouge du compteur de Kévin (hors champ jusqu'à E12) */
const KUP = 0.66;
const kevGlow = (t: number, i = 0.9) => ({ at: ctrOf(kevHead(t), KS, KUP), color: '#ff2b4a', i, d: 1.4 });
const leaPose = (t: number, up: number, extraP: HPose = {}): HPose => ({
  ...SOFA,
  lean: -0.05,
  lHand: [-0.16, 0.95 - SOFA_DROP, 0.32],
  rHand: [0.12, 0.93 - SOFA_DROP, 0.36],
  lFist: 0.4,
  rFist: 0.4,
  pitch: mix(0.05, -0.5, up),
  gaze: [0.35 * up, mix(-0.05, 0.85, up)],
  brows: 0.25 + 0.5 * up,
  worry: 0.55 * up,
  smile: 0.15,
  ...extraP,
});
const Sofa: React.FC<{ t: number; kevUp?: number; kevLook?: V3; lea?: HPose; cam: V3; ctrK?: boolean; ctrPop?: number; ctrMin?: number; ctrBump?: number; lineK?: string; lineL?: string; st?: ShotTime; leaCtr?: boolean }> = ({
  t,
  kevUp = 0,
  kevLook,
  lea,
  cam,
  ctrK = true,
  ctrPop = 1,
  ctrMin = 1052,
  ctrBump = 0,
  lineK,
  lineL,
  st,
  leaCtr = false,
}) => {
  const kp = kevPose(t, kevUp, kevLook);
  const kh = head(KS, KEV, KEV_AT, KEV_ROT, kp);
  const lp = lea ?? leaPose(t, 0);
  const lh = head(LS, LEA_H, LEA_AT, LEA_ROT, lp);
  return (
    <group>
      <LivingRoom />
      <KP file="televisionModern" size={1.1} position={[0.2, 0.5, 1.6]} rotY={Math.PI} />
      <Person st={st} t={t} line={lineK} seed={81} size={KS} look={KEV} position={KEV_AT} rotY={KEV_ROT} pose={kp} />
      <HeldPhone at={KEV_AT} rotY={KEV_ROT} size={KS} k="sofaK" t={t} drop={SOFA_DROP} color="#ff6f61" speed={kevUp > 0.5 ? 0 : 260} />
      <Person st={st} t={t} line={lineL} seed={82} size={LS} look={LEA_H} position={LEA_AT} rotY={LEA_ROT} pose={lp} />
      {leaCtr ? <Counter min={34} at={ctrOf(lh, LS)} cam={cam} k="sofaL" /> : null}
      {ctrK ? <Counter min={ctrMin} at={ctrOf(kh, KS, KUP)} cam={cam} k="sofaKc" s={1.2} pop={ctrPop} bump={ctrBump} /> : null}
    </group>
  );
};

/* E9 · Le soir : Léa regarde au-dessus de la tête de Kévin (hors champ à droite), intriguée. */
const E9 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const up = ease.inOut(win(t, 0.5, 1.0));
  const kc = ctrOf(kevHead(t), KS, KUP);
  const lp = leaPose(t, up, { yaw: yawTo(LEA_AT, LEA_ROT, kc) * 0.7 * up });
  const lh = head(LS, LEA_H, LEA_AT, LEA_ROT, lp);
  const cam = camAB(st.u, aim(lh, 2.15, LEA_ROT - 0.75, 0.04, 34, 0.46), aim(lh, 1.95, LEA_ROT - 0.7, 0.03, 34, 0.46));
  return scene({
    cam,
    focus: lh,
    range: 0.45,
    bokeh: 4,
    bg: '#2a2f6b',
    light: { center: [0, 0.7, SOFA_Z + 0.3], size: 2.2, ...NIGHT, points: [...NIGHT.points, kevGlow(t, 0.6)] },
    marks: { lea: lh, crane: [lh[0], lh[1] + 0.15, lh[2]], _kctr: kc, kevin: kevHead(t) },
    node: <Sofa t={t} lea={lp} cam={cam.pos} />,
  });
};

/* E10 · Gros plan Kévin : il lève les yeux vers Léa : « Quoi ? » (lueur rouge sur ses cheveux). */
const E10 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const lh = head(LS, LEA_H, LEA_AT, LEA_ROT, leaPose(t, 1));
  const up = ease.out(win(t, 0, 0.12));
  const kh = kevHead(t, up, lh);
  const cam = aim(kh, 2.0, KEV_ROT - 0.3, 0.02, 32, 0.42);
  return scene({
    cam,
    focus: kh,
    range: 0.4,
    bokeh: 4,
    bg: '#2a2f6b',
    light: { center: [0, 0.7, SOFA_Z + 0.3], size: 2.2, ...NIGHT, points: [...NIGHT.points, kevGlow(t, 1.1)] },
    marks: { kevin: kh, crane: [kh[0], kh[1] + 0.15, kh[2]], _kctr: ctrOf(kh, KS, KUP) },
    node: <Sofa t={t} kevUp={up} kevLook={lh} lea={leaPose(t, 1)} cam={cam.pos} st={st} lineK="k2" />,
  });
};

/* E11 · Gros plan Léa : « Rien. » Elle détourne les yeux, petit sourire forcé. */
const E11 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const away = ease.inOut(win(t, 0.15, 0.45));
  const kc = ctrOf(kevHead(t), KS, KUP);
  const lp = leaPose(t, 1 - away, { yaw: mix(yawTo(LEA_AT, LEA_ROT, kc) * 0.7, -0.35, away), smile: mix(0.1, 0.55, away), gaze: [mix(0.35, -0.4, away), mix(0.6, -0.1, away)], brows: 0.5 });
  const lh = head(LS, LEA_H, LEA_AT, LEA_ROT, lp);
  const cam = aim(lh, 1.95, LEA_ROT - 0.55, 0.03, 32, 0.43);
  return scene({
    cam,
    focus: lh,
    range: 0.4,
    bokeh: 4,
    bg: '#2a2f6b',
    light: { center: [0, 0.7, SOFA_Z + 0.3], size: 2.2, ...NIGHT, points: [...NIGHT.points, kevGlow(t, 0.6)] },
    marks: { lea: lh, crane: [lh[0], lh[1] + 0.15, lh[2]], _kctr: kc },
    node: <Sofa t={t} kevUp={0} lea={lp} cam={cam.pos} st={st} lineL="l1" />,
  });
};

/* E12 · La révélation : la caméra monte du visage de Kévin (qui scrolle) jusqu'à son compteur : 17 h 32, qui file. */
const E12 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const kh = kevHead(t);
  const c = ctrOf(kh, KS, KUP);
  const mid: V3 = [kh[0], kh[1] + 0.38, kh[2]];
  const k = ease.inOut(win(t, 0.12, 1.25));
  const cam = camAB(k, aim(kh, 2.0, KEV_ROT + 0.05, 0.02, 32, 0.42), aim(mid, 2.45, KEV_ROT + 0.12, 0.2, 36, 0.5), (x) => x);
  const every = 0.16;
  const t0 = 1.0;
  const min = 1052 + (t > t0 ? Math.floor((t - t0) / every) + 1 : 0);
  return scene({
    cam: punch(cam, t, tw(st, 'n5', 8), 0.05),
    focus: [mix(kh[0], c[0], k), mix(kh[1], c[1] - 0.15, k), mix(kh[2], c[2], k)],
    range: mix(0.4, 0.9, k),
    bokeh: 3,
    bg: '#2a2f6b',
    light: { center: [0, 0.7, SOFA_Z + 0.3], size: 2.2, ...NIGHT, points: [...NIGHT.points, { at: c, color: '#ff2b4a', i: 1.3, d: 1.6 }] },
    marks: { kevin: kh, compteur: c },
    node: <Sofa t={t} cam={cam.pos} ctrMin={min} ctrBump={tickBump(t, t0, every)} />,
  });
};

/* E13 · Kévin lève la tête vers nous et nous montre du doigt : « Et toi… le tien, il affiche combien ? » */
const E13 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const look = ease.inOut(win(t, 0.05, 0.4));
  const cam0 = aim([KEV_AT[0], 1.35, KEV_AT[2]], 3.5, KEV_ROT + 0.08, 0.06, 36, 0.61);
  const kp0 = kevPose(t, look, cam0.pos);
  const kh = head(KS, KEV, KEV_AT, KEV_ROT, kp0);
  const kp: HPose = { ...kp0, brows: 0.7 * look, smile: 0.55, worry: 0.2 * look };
  const c = ctrOf(kh, KS, KUP);
  const cam = camAB(st.u, cam0, aim([KEV_AT[0], 1.35, KEV_AT[2]], 3.2, KEV_ROT + 0.06, 0.05, 36, 0.61));
  const every = 0.16;
  const min = 1060 + Math.floor(t / every);
  return scene({
    cam,
    focus: kh,
    range: 0.7,
    bokeh: 3,
    bg: '#2a2f6b',
    light: { center: [0, 0.7, SOFA_Z + 0.3], size: 2.2, ...NIGHT, points: [...NIGHT.points, { at: c, color: '#ff2b4a', i: 1.0, d: 1.6 }] },
    marks: { kevin: kh, compteur: c, lea: head(LS, LEA_H, LEA_AT, LEA_ROT, leaPose(t, 1)) },
    node: (
      <group>
        <LivingRoom />
        <Person t={t} seed={81} size={KS} look={KEV} position={KEV_AT} rotY={KEV_ROT} pose={kp} />
        <HeldPhone at={KEV_AT} rotY={KEV_ROT} size={KS} k="e13K" t={t} drop={SOFA_DROP} color="#ff6f61" speed={0} />
        <Person t={t} seed={82} size={LS} look={LEA_H} position={LEA_AT} rotY={LEA_ROT} pose={leaPose(t, 1, { yaw: 0.5, pitch: -0.3 })} />
        <Counter min={min} at={c} cam={cam.pos} k="e13Kc" s={1.2} bump={tickBump(t, 0, every)} />
      </group>
    ),
  });
};

export const SHOTS_E: Record<string, (st: ShotTime) => Scene3D> = { E1, E2, E3, E4, E5, E6, E7, E8, E9, E10, E11, E12, E13 };
