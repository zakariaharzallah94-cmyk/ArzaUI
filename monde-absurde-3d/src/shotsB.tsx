import React from 'react';
import * as THREE from 'three';
import { G, V3, ease, hash, mat, mix, pastel, snap, win } from './lib';
import { HLook, extra } from './human';
import { SpeedLines } from './fx';
import { shrink } from './chars';
import { Chair, Floor, Kitchen, Room, Table, Wall, WindowView } from './sets';
import { Balloon, Car, Cat, Draw, HighChair, KP, Label, Lectern, Magnifier, Matchbox, Monitor, Pencil, Phone, Pigeon, Placard, Rack, Rail, Shoebox, Skateboard, Tweezers, rr } from './props';
import { ACCUSED, BABY, BOSS, DAD, HOST, JUDGE, LEA, MUM2, SELLER } from './cast';
import { Liar, Person, aim, camAB, face, head, punch, scene, shake } from './kit3';
import { ShotTime, tl, tle } from './timeline';
import type { Scene3D } from './World';
import { ShopFront, TexPlane } from './shotsA';

/*
 * Acte 3 (P14–P32) : « Alors les gens se sont adaptés. » Portes de toutes les tailles, boutique XS → XXXXXS, débat
 * de candidats minuscules, vendeur de voitures grand comme une fourmi, open space, tribunal, appli de rencontre,
 * pigeons de selle, voiture télécommandée, chat, boîte d'allumettes, cabinet d'avocats, bébé, anniversaire.
 */

/* ------------------------------------------------------------- outils -- */

/* Taille nominale (squelette) d'un personnage : pour passer de son repère local (mains, pieds) au monde. */
export const nominal = (look: HLook) => {
  const c = look.child ?? 0;
  return 0.95 * (1 - 0.45 * c) + (look.female ? 0.665 : 0.675) + 0.085 * c + 0.119 * 1.12 * (1 + 0.6 * c);
};
/* Point local (repère nominal) → monde. */
export const wp = (pos: V3, rotY: number, size: number, look: HLook, l: V3): V3 => {
  const k = size / nominal(look);
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return [pos[0] + k * (c * l[0] + s * l[2]), pos[1] + k * l[1], pos[2] + k * (-s * l[0] + c * l[2])];
};
/* Point du monde → repère local nominal (cible de main). */
export const lp = (pos: V3, rotY: number, size: number, look: HLook, w: V3): V3 => {
  const k = size / nominal(look);
  const dx = (w[0] - pos[0]) / k;
  const dz = (w[2] - pos[2]) / k;
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return [c * dx - s * dz, (w[1] - pos[1]) / k, s * dx + c * dz];
};
export const vlerp = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/* Bâton ou fil entre deux points (rênes, pouce, manche). */
export const UPV = new THREE.Vector3(0, 1, 0);
export const Stick: React.FC<{ a: V3; b: V3; r: number; color: string; caps?: boolean; rough?: number }> = ({ a, b, r, color, caps, rough }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = Math.max(1e-5, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UPV, d.clone().normalize());
  const m = mat(color, { rough });
  return (
    <group>
      <mesh geometry={G.cylLo} material={m} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} scale={[r, len, r]} />
      {caps ? <mesh geometry={G.sphereLo} material={m} position={a} scale={r} /> : null}
      {caps ? <mesh geometry={G.sphereLo} material={m} position={b} scale={r} /> : null}
    </group>
  );
};

/* Cœur dessiné (canvas). */
export const heart = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number) => {
  g.beginPath();
  g.moveTo(cx, cy + 0.55 * s);
  g.bezierCurveTo(cx - 1.1 * s, cy - 0.15 * s, cx - 0.5 * s, cy - 0.95 * s, cx, cy - 0.35 * s);
  g.bezierCurveTo(cx + 0.5 * s, cy - 0.95 * s, cx + 1.1 * s, cy - 0.15 * s, cx, cy + 0.55 * s);
  g.closePath();
  g.fill();
};

/* ------------------------------------------------- P14 · les portes -- */

/* De gauche à droite, de la plus petite à la plus grande : la grande porte passe sous les icônes TikTok, pas la petite. */
const DOORS = [
  { x: -0.66, w: 0.075, h: 0.15, c: '#b79cff', n: '12 quater' },
  { x: -0.45, w: 0.2, h: 0.44, c: '#ff8a8a', n: '12 ter' },
  { x: -0.04, w: 0.48, h: 1.05, c: '#ffd166', n: '12 bis' },
  { x: 0.72, w: 0.9, h: 2.05, c: '#5fd3d0', n: '12' },
];
const OPEN_DOOR = 1;
/* Façade à quatre portes de plus en plus petites (la plus petite fait 15 cm). `open` : la porte « ter » s'ouvre. */
const DoorWall: React.FC<{ open: number }> = ({ open }) => (
  <group>
    <Floor color="#efe4d6" size={30} />
    <mesh geometry={G.box} material={mat('#d9cbb8')} position={[0, 0.006, 1.2]} scale={[30, 0.012, 0.25]} />
    <Wall color="#9ad7ff" w={9} h={4} position={[0, 0, -1]} />
    <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, 0.05, -0.97]} scale={[9, 0.1, 0.04]} />
    {DOORS.map((d, i) => (
      <group key={i} position={[d.x, 0, -0.97]}>
        <mesh geometry={G.rbox} material={mat('#fbf8f2')} position={[0, (d.h + d.w * 0.08) / 2, 0]} scale={[d.w * 1.18, d.h + d.w * 0.08, 0.05]} />
        {i === OPEN_DOOR ? <mesh geometry={G.plane} material={mat('#3a2f55')} position={[0, d.h / 2, 0.027]} scale={[d.w * 0.98, d.h * 0.98, 1]} /> : null}
        <group position={[-d.w / 2, 0, 0.05]} rotation={[0, i === OPEN_DOOR ? -1.3 * open : 0, 0]}>
          <mesh geometry={G.rbox} material={mat(d.c)} position={[d.w / 2, d.h / 2, 0]} scale={[d.w, d.h, 0.035]} />
          <mesh geometry={G.sphereLo} material={mat('#ffd34d', { metal: 0.5, rough: 0.3 })} position={[d.w * 0.83, d.h * 0.47, 0.025]} scale={d.w * 0.055} />
        </group>
        <mesh geometry={G.rbox} material={mat('#ff94c4')} position={[0, d.h + d.w * 0.2, 0.08 + d.w * 0.1]} rotation={[0.45, 0, 0]} scale={[d.w * 1.45, d.w * 0.05, d.w * 0.42]} />
        <Label lines={[d.n]} w={d.w * 0.9} h={d.w * 0.26} position={[0, d.h + d.w * 0.48, 0.04]} bg="#fbf8f2" fg="#2450d8" res={256} />
        <mesh geometry={G.rbox} material={mat('#c58a52')} position={[0, 0.004, 0.06 + d.w * 0.3]} scale={[d.w * 0.95, 0.008, d.w * 0.42]} />
      </group>
    ))}
  </group>
);

/* P14 · « Alors les gens se sont adaptés. » (titre plein écran en 2D) : une porte pour chaque taille. */
const P14 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const open = ease.out(win(t, 0.0, 0.35));
  const cam = snap(camAB(st.u, aim([0.02, 0.9, -0.95], 4.6, -0.07, 0.03, 44, 0.46), aim([-0.06, 0.82, -0.95], 4.1, 0.07, 0.04, 44, 0.46)), t, 0.06);
  const kid: V3 = [-0.45, 0, -0.93 + 0.42 * win(t, 0.12, 1.1)];
  const midP: V3 = [-0.02, 0, 0.3 - 0.5 * t];
  return scene({
    cam,
    focus: [-0.2, 0.4, -0.8],
    range: 1.6,
    bokeh: 3,
    bg: '#9ad7ff',
    light: { center: [-0.1, 0.7, -0.6], size: 2.4 },
    marks: { porte15cm: [-0.66, 0.15, -0.95], porte44: [-0.45, 0.44, -0.95], porte105: [-0.04, 1.05, -0.95], porte205: [0.72, 2.05, -0.95], sol: [-0.8, 0, -0.95], mini: [-0.66, 0.13, -0.84], enfant: [kid[0], 0.4, kid[2]], moyen: [midP[0], 0.95, midP[2]] },
    node: (
      <group>
        <DoorWall open={open} />
        <Person t={t} seed={82} size={0.95} look={extra(82)} position={midP} rotY={Math.PI} pose={{ walk: t * 2.1 }} />
        <Person t={t} seed={83} size={0.4} look={extra(83)} position={kid} pose={{ walk: t * 2.6 + 0.3, smile: 0.8 }} />
        <Person t={t} seed={84} size={0.13} look={extra(84)} position={[-0.66, 0, -0.84]} rotY={0.25} pose={{ rHand: [0.28 + 0.05 * Math.sin(t * 14), 1.66, 0.1], rPalm: 1.2, rFist: 0, smile: 1 }} />
      </group>
    ),
  });
};

/* --------------------------------------------------- P15 · boutique -- */

const SIZES = [
  { size: 'XS', scale: 0.95, color: '#ff8a8a' },
  { size: 'XXS', scale: 0.62, color: '#7cc8ff' },
  { size: 'XXXXXS', scale: 0.08, color: '#ffd166' },
];
const RACK_XS = [-0.42, -0.06, 0.32];
const RACK_AT: V3 = [0, 0, -0.3];
const tagAt = (i: number): V3 => [RACK_XS[i], 1.33, RACK_AT[2] + 0.055];
const Boutique: React.FC = () => (
  <group>
    <Floor color="#f2dcc4" size={20} />
    <Wall color="#ffe1ec" w={7} h={3.2} position={[0, 0, -1.1]} />
    {[-1.3, -0.45, 0.45, 1.3].map((x, i) => (
      <group key={x} position={[x, 0, -0.95]}>
        {[1.05, 1.55].map((y, j) => (
          <group key={y}>
            <mesh geometry={G.rbox} material={mat('#fbf8f2')} position={[0, y, 0]} scale={[0.7, 0.035, 0.28]} />
            {[-0.2, 0.02, 0.22].map((dx, m) => (
              <mesh key={dx} geometry={G.rboxSoft} material={mat(pastel(i * 5 + j * 3 + m))} position={[dx, y + 0.06, 0]} scale={[0.18, 0.09, 0.2]} />
            ))}
          </group>
        ))}
      </group>
    ))}
  </group>
);

/* P15 · Le portant : XS, XXS, XXXS… XXXXXS (un t-shirt de 6 cm) ; un client minuscule, assis sur la barre, le montre. */
const P15 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const k = ease.inOut(win(t, 0.34, 0.95));
  const MS = 0.1;
  const ks = MS / nominal(extra(86));
  const mini: V3 = [0.39, 1.622 - ks * 0.46, RACK_AT[2]];
  const mh = head(MS, extra(86), mini, 0, { sit: 1, seat: 0.46 });
  const sA: V3 = [0.0, 1.3, -0.28];
  const sB: V3 = [0.34, 1.5, -0.28];
  const cam = snap(camAB(k, aim(sA, 4.2, -0.18, 0.05, 36, 0.46), aim(sB, 1.5, -0.12, 0.06, 34, 0.48), (x) => x), t, 0.07);
  const swing = Math.sin(t * 9);
  return scene({
    cam,
    focus: vlerp([0, 1.35, -0.28], sB, k),
    range: mix(0.9, 0.2, k),
    bokeh: 4,
    bg: '#ffe1ec',
    light: { center: [0.2, 1.3, -0.3], size: 1.6, key: 2 },
    marks: { tagXS: tagAt(0), tagXXS: tagAt(1), tagXXXXXS: tagAt(2), tagXXXXXS_D: [RACK_XS[2] + 0.155, 1.33, -0.245], mini: mh, chemise: [RACK_XS[2], 1.51, -0.3] },
    node: (
      <group>
        <Boutique />
        <Rack s={1} position={RACK_AT} items={SIZES} t={t} swing={1} xs={RACK_XS} />
        <Person
          t={t}
          seed={86}
          size={MS}
          look={extra(86)}
          position={mini}
          pose={{ sit: 1, seat: 0.46, lFoot: [-0.12, -0.05 + 0.06 * swing, 0.3], rFoot: [0.12, -0.05 - 0.06 * swing, 0.3], lHand: [-0.45, 0.75, 0.35], lPoint: true, rHand: [0.2, 0.55, 0.05], smile: 1, gaze: [-0.5, -0.5], yaw: -0.3, pitch: 0.25 }}
        />
      </group>
    ),
  });
};

/* ------------------------------------------------------ P16–P17 · débat -- */

const STAGE = 0.075;
const LH = 1.15;
const CANDS = [
  { x: -0.55, rot: 0.32, color: '#ff6f91', name: 'DURAND', look: extra(61, { jacket: '#3a3f6b', tie: '#ff3347', top: '#fbf8f2', skirt: false }) },
  { x: 0.55, rot: -0.32, color: '#5b6cff', name: 'LEROY', look: extra(66, { jacket: '#8a4a7a', tie: '#ffd166', top: '#fbf8f2', skirt: false }) },
];
/* micro de chaque pupitre (repère du pupitre) : boule géante juste au-dessus et devant la tête du candidat de 5 cm */
const MIC: V3[] = [
  [-0.035, 1.075, 0.0],
  [0.035, 1.075, 0.0],
];
const micAt = (i: number): V3 => {
  const c = CANDS[i];
  const [mx, my, mz] = MIC[i];
  return [c.x + (Math.cos(c.rot) * mx + Math.sin(c.rot) * mz) * LH, STAGE + my * LH, (-Math.sin(c.rot) * mx + Math.cos(c.rot) * mz) * LH];
};
const candAt = (i: number): V3 => {
  const c = CANDS[i];
  return [c.x - Math.sin(c.rot) * 0.023, STAGE + LH, -Math.cos(c.rot) * 0.023];
};
const DebateSet: React.FC = () => (
  <group>
    <Floor color="#26245a" size={20} />
    <mesh geometry={G.cyl} material={mat('#ffd166', { emissive: '#ffcf3a', ei: 0.5 })} position={[0, 0.025, -0.3]} scale={[2.05, 0.05, 2.05]} />
    <mesh geometry={G.cyl} material={mat('#3d3f86')} position={[0, 0.04, -0.3]} scale={[2.0, 0.07, 2.0]} />
    <Wall color="#2a2860" w={10} h={4} position={[0, 0, -1.8]} />
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={i} geometry={G.rbox} material={mat(pastel(i * 2), { emissive: pastel(i * 2), ei: 0.55 })} position={[-2 + i * 0.5, 1.5, -1.77]} scale={[0.07, 2.4, 0.03]} />
    ))}
    {/* bureau de la présentatrice */}
    <mesh geometry={G.rbox} material={mat('#fbf8f2')} position={[0, STAGE + 0.43, -0.9]} scale={[1.0, 0.86, 0.42]} />
    <mesh geometry={G.rbox} material={mat('#ff6f91')} position={[0, STAGE + 0.55, -0.685]} scale={[0.9, 0.18, 0.02]} />
    {CANDS.map((c, i) => (
      <Lectern key={i} h={LH} color={c.color} label={c.name} position={[c.x, STAGE, 0]} rotY={c.rot} mic={MIC[i]} />
    ))}
  </group>
);
/* Les deux candidats (5,5 cm) qui se disputent, debout sur leurs pupitres. */
const Candidates: React.FC<{ t: number }> = ({ t }) => (
  <>
    {CANDS.map((c, i) => {
      const ph = t * 7 + i * 2.1;
      return (
        <Person
          key={i}
          t={t}
          seed={61 + i}
          size={0.055}
          look={c.look}
          position={candAt(i)}
          rotY={c.rot}
          pose={{
            rHand: [0.32, 1.3 + 0.18 * Math.sin(ph), 0.22],
            rFist: 0.7,
            lHand: [-0.3, 1.05 + 0.1 * Math.sin(ph + 1.7), 0.25],
            lPoint: true,
            mouth: 0.18 * Math.max(0, Math.sin(t * 15 + i * 1.3)),
            brows: -0.4,
            yaw: i === 0 ? 0.45 : -0.45,
            hop: 0.03 * Math.max(0, Math.sin(ph * 1.3)),
          }}
        />
      );
    })}
  </>
);
const HOST_AT: V3 = [0, STAGE, -1.25];

/* P16 · « Les politiciens ? » Gros plan sur un candidat de 5 cm qui hurle sous un micro géant… puis la caméra recule :
 * de loin, le grand débat télévisé a l'air vide. */
const P16 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const hd = head(0.055, CANDS[0].look, candAt(0), CANDS[0].rot);
  const e = ease.inOut(win(t, 0.3, 0.97));
  const far: V3 = [0.1, 1.05, -0.4];
  const cam = snap(aim(vlerp(hd, far, e * e * e), Math.exp(mix(Math.log(0.6), Math.log(4.3), e)), mix(0.35, 0.02, e), mix(0.1, 0.08, e), mix(34, 40, e), mix(0.55, 0.54, e)), t, 0.07);
  return scene({
    cam,
    focus: vlerp(hd, [0, STAGE + LH, -0.2], e),
    range: Math.exp(mix(Math.log(0.03), Math.log(1.3), e)),
    bokeh: 3,
    marks: { candidat: hd, micro: micAt(0), presentatrice: head(1.66, HOST, HOST_AT), pupitreD: [CANDS[1].x, STAGE + LH, 0] },
    bg: '#2a2860',
    light: { center: [0, 1, -0.3], size: 2.4, key: 1.5, hemi: 0.6, points: CANDS.map((_, i) => ({ at: [candAt(i)[0], STAGE + LH + 0.45, 0.25] as V3, color: '#fff2c0', i: 0.35, d: 0.9 })) },
    node: (
      <group>
        <DebateSet />
        <Candidates t={t} />
        <Person t={t} seed={8} size={1.66} look={HOST} position={HOST_AT} pose={{ smile: 0.8, yaw: -0.3, gaze: [-0.3, -0.1], lHand: [-0.2, 0.95, 0.35], rHand: [0.2, 0.95, 0.35] }} />
      </group>
    ),
  });
};

/* P17 · « Plus personne les voit. » La présentatrice nous tend une loupe, tout sourire. */
const P17 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const hh = head(1.66, HOST, HOST_AT);
  const reach = ease.out(win(t, 0.08, 0.45));
  const rl: V3 = [mix(-0.24, -0.03, reach), mix(1.08, 1.31, reach), mix(0.28, 0.42, reach)];
  const hand = wp(HOST_AT, 0, 1.66, HOST, rl);
  const cards = wp(HOST_AT, 0, 1.66, HOST, [0.2, 1.0, 0.3]);
  const cam = snap(camAB(st.u, aim(hh, 1.6, 0.1, 0.03, 34, 0.46), aim(hh, 1.42, 0.05, 0.02, 34, 0.46)), t, 0.07);
  return scene({
    cam,
    focus: [hh[0], hh[1] - 0.05, hh[2] + 0.15],
    range: 0.5,
    bokeh: 4,
    bg: '#2a2860',
    light: { center: hh, size: 1.4, key: 1.7, points: [{ at: [0.3, hh[1] + 0.2, hh[2] + 1.2], color: '#ffd2b0', i: 0.5, d: 2.5 }] },
    marks: { tete: hh, crane: [hh[0], hh[1] + 0.15, hh[2]], loupe: [hand[0], hand[1] + 0.12, hand[2]] },
    node: (
      <group>
        <DebateSet />
        <Candidates t={t} />
        <Person t={t} seed={8} size={1.66} look={HOST} position={HOST_AT} pose={{ smile: 1.2, brows: 0.6, lHand: rl, lFist: 1, rHand: [0.2, 1.0, 0.3], rFist: 0.8, yaw: -0.05, pitch: -0.05 }} />
        <Magnifier s={0.13} position={[hand[0], hand[1] + 0.12, hand[2] + 0.02]} />
        <mesh geometry={G.rbox} material={mat('#fbf8f2')} position={[cards[0], cards[1] + 0.05, cards[2] + 0.02]} rotation={[0.2, 0, 0]} scale={[0.09, 0.13, 0.006]} />
      </group>
    ),
  });
};

/* ---------------------------------------------- P18 · le vendeur auto -- */

const CAR_L = 3.6;
const CAR_ROT = -0.3;
const CAR_AT: V3 = [0, 0.08, 0];
const carPt = (l: V3): V3 => {
  const c = Math.cos(CAR_ROT);
  const s = Math.sin(CAR_ROT);
  return [CAR_AT[0] + c * l[0] + s * l[2], CAR_AT[1] + l[1], CAR_AT[2] - s * l[0] + c * l[2]];
};
const Showroom: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Floor color="#eef0f8" size={30} />
    <Wall color="#cfe0ff" w={14} h={5} position={[0, 0, -3.4]} />
    <WindowView w={2.6} h={2.1} position={[-1.7, 1.7, -3.35]} sky="#bfe3ff" />
    <WindowView w={2.6} h={2.1} position={[1.7, 1.7, -3.35]} sky="#bfe3ff" />
    <mesh geometry={G.cyl} material={mat('#fbf8f2', { rough: 0.35 })} position={[0, 0.04, 0]} scale={[2.5, 0.08, 2.5]} />
    <Balloon s={1.4} color="#ff6f91" position={[1.7, 0.08, -1.0]} t={t} seed={1} />
    <Balloon s={1.25} color="#ffd166" position={[2.0, 0.08, -0.7]} t={t} seed={2} />
    <Balloon s={1.3} color="#7fe0c4" position={[-2.1, 0.08, -1.2]} t={t} seed={3} />
    <Car L={CAR_L} color="#5fd3d0" position={CAR_AT} rotY={CAR_ROT} shine={0.25} />
    {/* devant la vitre (épaisse de 3,6 cm), le long de sa normale (0, sin 0,35, cos 0,35) */}
    <group position={carPt([0, 0.355 * CAR_L + 0.03 * 0.343, 0.215 * CAR_L + 0.03 * 0.939])} rotation={[0, CAR_ROT, 0]}>
      <Label lines={['PROMO', '9 990 €']} w={0.9} h={0.42} rotation={[-0.35, 0, 0]} bg="#fbf8f2" fg="#ff3347" border="#ff3347" />
    </group>
  </group>
);

/* P18 · « Les vendeurs de voitures, n'en parlons pas. » Plan large de la voiture, puis la caméra fonce sur le capot :
 * le vendeur fait 2 cm, bras grands ouverts, puis pouce levé et clin d'œil. */
const P18 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const at = carPt([0, 0.285 * CAR_L, 0.36 * CAR_L]);
  const S = 0.022;
  const hd = head(S, SELLER, at);
  const e = ease.inOut(win(t, 0.14, 0.82));
  const dist = Math.exp(mix(Math.log(7.6), Math.log(0.3), e));
  /* fin du travelling face à la voiture : le pare-brise et ses essuie-glaces sont juste derrière le vendeur */
  const az = mix(-0.08, -0.33, e) + 0.12 * ease.inOut(win(t, 0.9, 1.73));
  const cam = snap(aim(hd, dist, az, mix(0.13, 0.18, e), mix(38, 26, e), mix(0.6, 0.64, e)), t, 0.06);
  const pitch = t < 1.05;
  return scene({
    cam: punch(cam, t, 0.82, 0.04),
    focus: hd,
    range: Math.exp(mix(Math.log(2.6), Math.log(0.02), e)),
    bokeh: 4,
    bg: '#cfe0ff',
    light: { center: vlerp([0, 0.8, 0.3], at, e), size: mix(2.8, 0.4, e), key: 1.8 },
    marks: { vendeur: hd, avantG: carPt([-0.23 * CAR_L, 0.1 * CAR_L, 0.5 * CAR_L]), avantD: carPt([0.23 * CAR_L, 0.1 * CAR_L, 0.5 * CAR_L]), toit: carPt([0, 0.435 * CAR_L, -0.06 * CAR_L]), promo: carPt([0, 0.36 * CAR_L, 0.22 * CAR_L]), essuie: carPt([0.075 * CAR_L, 0.307 * CAR_L, 0.231 * CAR_L]), essuieG: carPt([-0.075 * CAR_L, 0.307 * CAR_L, 0.231 * CAR_L]), pareBrise: carPt([0, 0.3 * CAR_L, 0.235 * CAR_L]), arriere: carPt([0, 0.2 * CAR_L, -0.5 * CAR_L]) },
    node: (
      <group>
        <Showroom t={t} />
        <Person
          t={t}
          seed={18}
          size={S}
          look={SELLER}
          position={at}
          rotY={0.08}
          pose={
            pitch
              ? { lHand: [-0.52, 1.38, 0.25], rHand: [0.52, 1.38, 0.25], lPalm: 1.3, rPalm: 1.3, lFist: 0, rFist: 0, smile: 1.2, mouth: 0.22 * Math.max(0, Math.sin(t * 13)), brows: 0.6 }
              : { rHand: [0.22, 1.27, 0.36], rThumb: true, rFist: 1, rPalm: 0, lHand: [-0.2, 0.95, 0.1], smile: 1.3, wink: win(t, 1.15, 1.25), brows: 0.4 }
          }
        />
        <Placard s={0.024} text={['PROMO']} color="#ffd166" position={[at[0] - 0.032, at[1], at[2] - 0.004]} rotation={[0, 0.08, 0]} />
      </group>
    ),
  });
};

/* -------------------------------------------- P19–P20 · open space -- */

const SHEET: Draw = (g, w, h) => {
  g.fillStyle = '#f4f6ff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5b6cff';
  g.fillRect(0, 0, w, h * 0.12);
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 4; c++) {
      g.fillStyle = (r + c) % 3 === 0 ? '#c9d0f0' : '#e3e7fa';
      g.fillRect(w * (0.06 + c * 0.23), h * (0.18 + r * 0.095), w * 0.2, h * 0.07);
    }
};
const Office: React.FC = () => (
  <group>
    <Room w={8} d={6} h={3} floor="#dfe7ff" wall="#cfdcff" side={0} />
    <WindowView w={1.6} h={1.3} position={[-1.6, 1.6, -2.95]} />
    <WindowView w={1.6} h={1.3} position={[1.8, 1.6, -2.95]} />
    <KP file="desk" size={1.4} position={[-1.4, 0, -2.2]} />
    <KP file="desk" size={1.4} position={[1.5, 0, -2.1]} />
    <KP file="pottedPlant" size={1.1} position={[-0.75, 0, -2.6]} />
    <KP file="pottedPlant" size={0.9} position={[2.4, 0, -2.5]} />
    <Label lines={['LUNDI']} w={0.62} h={0.26} position={[0.5, 1.3, -2.96]} bg="#ff6f91" fg="#fbf8f2" />
  </group>
);

/* P19 · Lundi matin, le patron, café à la main : « Ça va ? » */
const P19 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const pos: V3 = [0, 0, -0.3];
  const hb = head(1.75, BOSS, pos);
  const cup = wp(pos, 0, 1.75, BOSS, [0.2, 1.12, 0.3]);
  const cam = snap(camAB(st.u, aim(hb, 2.05, 0.18, -0.02, 34, 0.46), aim(hb, 1.85, 0.1, -0.02, 34, 0.46)), t, 0.07);
  return scene({
    cam,
    focus: hb,
    range: 0.45,
    bokeh: 4,
    bg: '#cfdcff',
    light: { center: hb, size: 1.6, points: [{ at: [0.2, hb[1] + 0.1, hb[2] + 1.2], color: '#ffd2b0', i: 0.4, d: 2.5 }] },
    marks: { tete: hb, crane: [hb[0], hb[1] + 0.15, hb[2]], main: wp(pos, 0, 1.75, BOSS, [-0.22, 1.48, 0.25]), tasse: cup },
    node: (
      <group>
        <Office />
        <Person st={st} t={t} line="b1" seed={19} size={1.75} look={BOSS} position={pos} pose={{ smile: 1.1, brows: 0.6, rHand: [0.2, 1.12, 0.3], rFist: 0.9, lHand: [-0.22, 1.48, 0.25 + 0.03 * Math.sin(t * 12)], lPalm: 1.2, lFist: 0, yaw: -0.05, pitch: -0.05 }} />
        <KP file="cup-coffee" size={0.11} position={[cup[0], cup[1] - 0.06, cup[2] + 0.02]} />
      </group>
    ),
  });
};

/* P20 · Contrechamp : l'équipe, face au patron. Les deux grands assis derrière la table (l'un sur des annuaires), les
 * deux petits debout dessus. Pouce levé : « Ça va ! » → pouf collectif, chacun rétrécit encore. */
const EMPS: { s: number; seed: number; at: V3; seatW: number }[] = [
  { s: 1.7, seed: 71, at: [-0.33, 0, -0.62], seatW: 0.475 },
  { s: 1.12, seed: 72, at: [0.31, 0, -0.62], seatW: 0.64 },
  { s: 0.45, seed: 73, at: [-0.03, 0.75, -0.02], seatW: 0 },
  { s: 0.17, seed: 74, at: [0.16, 0.75, 0.13], seatW: 0 },
];
const P20 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = tle(st, 'o1') + 0.03;
  const cam = snap(camAB(st.u, aim([0.04, 1.02, -0.3], 2.75, 0.07, 0.12, 40, 0.5), aim([0.04, 1.0, -0.3], 2.5, -0.04, 0.1, 40, 0.5)), t, 0.07);
  const marks: Record<string, V3> = {};
  const people = EMPS.map((e, i) => {
    const look = extra(e.seed);
    const ti = t0 + 0.04 * i;
    const s1 = e.s * 0.86;
    const sh = shrink(t, ti, e.s, s1);
    const k = sh.s / nominal(look);
    const seated = e.seatW > 0;
    const seat = seated ? e.seatW / k : 0;
    const foot = Math.max(0.075, seat - 0.55);
    marks[`tete${i}`] = head(sh.s, look, e.at, 0, seated ? { sit: 1, seat } : {});
    return (
      <Liar
        key={i}
        st={st}
        t={t}
        t0={ti}
        size={e.s}
        s1={s1}
        line="o1"
        seed={e.seed}
        look={look}
        position={e.at}
        puff={0.45}
        pose={{
          ...(seated ? { sit: 1, seat, lFoot: [-0.11, foot, 0.38] as V3, rFoot: [0.11, foot, 0.38] as V3, lHand: [-0.17, seat + 0.33, 0.36] as V3 } : {}),
          rHand: [0.22, (seated ? seat + 0.07 : 0.95) + 0.34, seated ? 0.4 : 0.3],
          rThumb: true,
          rFist: 1,
          rPalm: 0,
          smile: 1.25,
          brows: 0.4,
          worry: 0.3,
        }}
      />
    );
  });
  return scene({
    cam: shake(punch(cam, t, t0, 0.04), t, t0, 0.02),
    focus: [0, 1.0, -0.3],
    range: 0.8,
    bokeh: 3,
    bg: '#cfdcff',
    light: { center: [0, 0.9, -0.3], size: 1.8, points: [{ at: [0.1, 1.5, 1.0], color: '#ffd2b0', i: 0.3, d: 2.6 }] },
    marks: { ...marks, tableAvant: [0, 0.75, 0.35] },
    node: (
      <group>
        <Office />
        <Table w={1.3} d={0.7} h={0.75} position={[0, 0, 0]} color="#f4c99a" />
        <KP file="cup-coffee" size={0.1} position={[-0.42, 0.75, 0.12]} />
        <KP file="computerKeyboard" size={0.42} position={[0.42, 0.75, -0.05]} />
        <Monitor w={0.45} draw={SHEET} k="sheet" position={[-1.15, 0.75, -1.5]} rotY={0.3} />
        <Table w={1.2} d={0.6} h={0.75} position={[-1.15, 0, -1.55]} color="#f4c99a" />
        <Chair position={EMPS[0].at} color="#7fe0c4" />
        <Chair position={EMPS[1].at} color="#ffb38a" />
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={G.rbox} material={mat(pastel(i * 3 + 1))} position={[EMPS[1].at[0], 0.5 + 0.055 * i, EMPS[1].at[2]]} scale={[0.36, 0.05, 0.3]} />
        ))}
        {people}
      </group>
    ),
  });
};

/* ------------------------------------------------- P21–P22 · tribunal -- */

const Courtroom: React.FC = () => (
  <group>
    <Floor color="#c99a6a" size={20} />
    <Wall color="#e3b27a" w={8} h={3.4} position={[0, 0, -1.6]} />
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={i} geometry={G.rbox} material={mat('#c58a52')} position={[-2 + i * 0.5, 0.6, -1.57]} scale={[0.4, 1.1, 0.03]} />
    ))}
    <mesh geometry={G.rbox} material={mat('#a8693f')} position={[0, 1.2, -1.56]} scale={[8, 0.06, 0.05]} />
    <Label lines={['TRIBUNAL']} w={0.33} h={0.1} position={[0.075, 1.52, -1.55]} bg="#2a2440" fg="#ffd166" border="#ffd166" />
  </group>
);

/* P21 · Dans le box : « Je suis innocent. » (visage d'ange) → pouf : il ne fait plus que 7 cm entre les barreaux. */
const P21 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = tle(st, 'a1') - 0.18;
  const pos: V3 = [0.15, 0, -0.15];
  const S1 = 0.07;
  const big = head(1.72, ACCUSED, pos);
  const small = head(S1, ACCUSED, pos);
  /* la caméra suit la tête qui descend (comme au plan 2) : jamais d'image vide après le pouf */
  const down = ease.out(win(t, t0, t0 + 0.17));
  const hd = head(1.72 * Math.pow(S1 / 1.72, down), ACCUSED, pos);
  const cam = snap(aim(hd, Math.exp(mix(Math.log(1.95), Math.log(0.62), down)), mix(-0.2, 0.12, down), mix(0.03, 0.24, down), 34, mix(0.44, 0.5, down)), t, 0.07);
  const hands = t < t0 + 0.04;
  return scene({
    cam: punch(cam, t, t0, 0.05),
    focus: hd,
    range: mix(0.45, 0.12, down),
    bokeh: 4,
    bg: '#e3b27a',
    light: { center: [0.1, 0.8, -0.1], size: 1.6, points: [{ at: [0.3, 1.7, 1.1], color: '#ffd2b0', i: 0.35, d: 2.5 }] },
    marks: { tete: big, crane: [big[0], big[1] + 0.15, big[2]], mini: small, plaqueG: [-0.09, 1.52, -1.55], plaqueD: [0.24, 1.52, -1.55] },
    node: (
      <group>
        <Courtroom />
        <Rail w={1.1} h={1.0} position={[0, 0, 0.22]} />
        <Liar
          st={st}
          t={t}
          t0={t0}
          size={1.72}
          s1={S1}
          line="a1"
          seed={21}
          look={ACCUSED}
          position={pos}
          puff={0.38}
          pose={hands ? { lHand: [-0.2, 1.07, 0.378], rHand: [0.2, 1.07, 0.378], lFist: 0.6, rFist: 0.6, smile: 0.55, brows: 0.55, gaze: [0, 0.1] } : { smile: -0.4, worry: 0.8, brows: 0.7, pitch: -0.35, gaze: [0, 0.4] }}
        />
      </group>
    ),
  });
};

/* P22 · « Au tribunal, c'est rapide. » Le juge le saisit à la pince à épiler et le dépose dans un bocal « PRISON ». */
const JAR = new THREE.MeshStandardMaterial({ color: '#e6f4ff', transparent: true, opacity: 0.28, roughness: 0.12, depthWrite: false, side: THREE.DoubleSide });
const JAR_G = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true);
const JUDGE_AT: V3 = [0.12, 0.12, -0.52];
/* axe de la pince (du manche vers les pointes) ; ses branches s'ouvrent face à la caméra */
const TW_D = new THREE.Vector3(-0.95, -0.05, 0.05).normalize();
const TW_X = new THREE.Vector3(-TW_D.y, TW_D.x, 0).normalize();
const TW_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(TW_X, TW_D.clone().cross(TW_X), TW_D));
const P22 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const S = 0.06;
  const neckH = 0.82 * S;
  const acc0: V3 = [0.13, 1.06, 0.09];
  const jar: V3 = [0.22, 1.06, 0.0];
  const tA: V3 = [0.3, 1.18, 0.1];
  const tB: V3 = [acc0[0], acc0[1] + neckH, acc0[2]];
  const tC: V3 = [0.2, 1.235, 0.0];
  const tD: V3 = [jar[0], 1.235, jar[2]];
  let tip = vlerp(tA, tB, ease.inOut(win(t, 0.0, 0.45)));
  if (t > 0.6) tip = vlerp(tB, tC, ease.inOut(win(t, 0.6, 0.95)));
  if (t > 0.95) tip = vlerp(tC, tD, ease.inOut(win(t, 0.95, 1.15)));
  const away = ease.in(win(t, 1.35, 1.7));
  tip = [tip[0] + 0.3 * away, tip[1] + 0.05 * away, tip[2]];
  const open = t < 0.47 ? 0.7 : t < 1.2 ? mix(0.7, 0.12, ease.out(win(t, 0.47, 0.57))) : mix(0.12, 0.7, ease.out(win(t, 1.2, 1.3)));
  const held = t >= 0.55 && t < 1.22;
  let acc: V3 = acc0;
  if (held) acc = [tip[0], tip[1] - neckH, tip[2]];
  if (t >= 1.22) {
    const fall = Math.min(1, ((t - 1.22) / 0.2) ** 2);
    acc = [jar[0], mix(tD[1] - neckH, jar[1] + 0.006, fall), jar[2]];
  }
  /* longue pince tenue de la main droite, presque à l'horizontale, qui arrive et repart par la droite, sous le menton :
   * ni le bras ni la pince ne passent devant le visage du juge */
  /* pince de 12 cm (2 fois le prévenu) et action resserrée : la main du juge reste dans le cadre, hors des icônes */
  const TL = 0.12;
  const base: V3 = [tip[0] - TL * TW_D.x, tip[1] - TL * TW_D.y, tip[2] - TL * TW_D.z];
  const rl = lp(JUDGE_AT, 0, 1.7, JUDGE, base);
  /* couvercle : posé à plat à côté du bocal, il saute dessus (arc + petit écrasement à l'arrivée) */
  const lu = win(t, 1.42, 1.62);
  const lidRest: V3 = [jar[0] + 0.1, 1.066, jar[2] + 0.05];
  const lidOn: V3 = [jar[0], 1.06 + 0.11 + 0.006, jar[2]];
  const lid: V3 = [mix(lidRest[0], lidOn[0], lu), mix(lidRest[1], lidOn[1], lu) + 0.07 * Math.sin(Math.PI * lu), mix(lidRest[2], lidOn[2], lu)];
  const lsq = 1 + 0.35 * Math.sin(Math.PI * win(t, 1.62, 1.72)) * (t > 1.62 ? 1 : 0);
  const cam = snap(camAB(st.u, aim([0.2, 1.18, 0.0], 1.3, 0.18, 0.1, 36, 0.58), aim([0.21, 1.17, 0.0], 1.22, 0.1, 0.1, 36, 0.58)), t, 0.07);
  return scene({
    cam: shake(cam, t, 1.6, 0.006),
    focus: [0.16, 1.15, 0.0],
    range: 0.25,
    bokeh: 4,
    bg: '#e3b27a',
    light: { center: [0.15, 1.1, -0.1], size: 0.9, points: [{ at: [0.35, 1.6, 1.0], color: '#ffd2b0', i: 0.35, d: 2.5 }] },
    marks: { juge: head(1.7, JUDGE, JUDGE_AT, 0, { sit: 1, seat: 0.496, lean: 0.3, pitch: 0.3 }), main: base, accuse: [acc[0], acc[1] + S * 0.9, acc[2]], bocal: [jar[0], jar[1] + 0.11, jar[2]], etiquette: [jar[0], jar[1] + 0.075, jar[2] + 0.047] },
    node: (
      <group>
        <Courtroom />
        <mesh geometry={G.box} material={mat('#8c5530')} position={[0.12, 0.06, -0.6]} scale={[1.6, 0.12, 0.9]} />
        <mesh geometry={G.rbox} material={mat('#7a1f3a')} position={[0.12, 0.12 + 0.95, -0.85]} scale={[0.6, 1.2, 0.08]} />
        <Person
          t={t}
          seed={22}
          size={1.7}
          look={JUDGE}
          position={JUDGE_AT}
          pose={{ sit: 1, seat: 0.496, lean: 0.3, rHand: rl, rFist: 0.9, lHand: [-0.3, 0.99, 0.5], lPalm: 0, brows: -0.3, smile: 0.25, pitch: 0.3, gaze: [0.1, -0.4] }}
        />
        <group position={base} quaternion={TW_Q}>
          <Tweezers L={TL} open={open} />
        </group>
        {/* le bureau du juge */}
        <mesh geometry={G.rbox} material={mat('#a8693f')} position={[0.12, 0.5, 0]} scale={[1.5, 1.0, 0.7]} />
        <mesh geometry={G.rbox} material={mat('#c58a52')} position={[0.12, 1.03, 0.02]} scale={[1.56, 0.06, 0.8]} />
        <mesh geometry={G.cyl} material={mat('#7a4a2a')} position={[-0.25, 1.09, 0.1]} rotation={[0, 0, Math.PI / 2]} scale={[0.04, 0.14, 0.04]} />
        <mesh geometry={G.cylLo} material={mat('#a8693f')} position={[-0.25, 1.075, 0.2]} rotation={[Math.PI / 2, 0, 0]} scale={[0.014, 0.2, 0.014]} />
        {/* le bocal « PRISON » et son couvercle */}
        <group position={jar}>
          <mesh geometry={JAR_G} material={JAR} position={[0, 0.055, 0]} scale={[0.045, 0.11, 0.045]} userData={{ noShadow: true }} />
          <mesh geometry={G.cyl} material={mat('#dfefff', { rough: 0.2 })} position={[0, 0.003, 0]} scale={[0.046, 0.006, 0.046]} />
          <Label lines={['PRISON']} w={0.075} h={0.026} position={[0, 0.075, 0.047]} bg="#fbf8f2" fg="#191427" border="#191427" />
        </group>
        <mesh geometry={G.cyl} material={mat('#ffd166')} position={lid} scale={[0.05 * (1 + 0.3 * (lsq - 1)), 0.012 / lsq, 0.05 * (1 + 0.3 * (lsq - 1))]} />
        <Person
          t={t}
          seed={21}
          size={S}
          look={ACCUSED}
          position={acc}
          rotY={held ? 0.4 * Math.sin(t * 9) : 0}
          pose={
            held || t >= 1.22
              ? { lHand: [-0.3, 1.7, 0.1], rHand: [0.3, 1.7, 0.1], lFist: 0, rFist: 0, lFoot: [-0.12, 0.12 + 0.1 * Math.sin(t * 22), 0.08], rFoot: [0.12, 0.12 - 0.1 * Math.sin(t * 22), 0.08], shock: 1, brows: 0.8, mouth: 0.4 }
              : { worry: 0.7, brows: 0.6, pitch: -0.4, gaze: [0, 0.4] }
          }
        />
      </group>
    ),
  });
};

/* ------------------------------------------- P23–P24 · appli de rencontre -- */

type Prof = { name: string; size: string; kind: 0 | 1 | 2 };
const PROFS: Prof[] = [
  { name: 'THOMAS, 29', size: '1m80', kind: 0 },
  { name: 'MAX, 27', size: '4 cm', kind: 1 },
  { name: 'LÉO, 31', size: '1m92', kind: 2 },
];
const drawGuy = (g: CanvasRenderingContext2D, x: number, foot: number, H: number, shirt: string, skin: string, hair: string) => {
  const hr = H * 0.12;
  const hy = foot - H + hr;
  g.fillStyle = '#3a3f6b';
  rr(g, x - H * 0.1, foot - H * 0.46, H * 0.085, H * 0.46, H * 0.03);
  g.fill();
  rr(g, x + H * 0.015, foot - H * 0.46, H * 0.085, H * 0.46, H * 0.03);
  g.fill();
  g.fillStyle = shirt;
  rr(g, x - H * 0.14, foot - H * 0.8, H * 0.28, H * 0.4, H * 0.07);
  g.fill();
  rr(g, x - H * 0.2, foot - H * 0.78, H * 0.07, H * 0.3, H * 0.03);
  g.fill();
  rr(g, x + H * 0.13, foot - H * 0.78, H * 0.07, H * 0.3, H * 0.03);
  g.fill();
  g.fillStyle = skin;
  g.beginPath();
  g.arc(x, hy, hr, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = hair;
  g.beginPath();
  g.arc(x, hy - hr * 0.15, hr * 1.04, Math.PI * 1.02, Math.PI * 1.98);
  g.fill();
  g.fillStyle = '#191427';
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.arc(x + sx * hr * 0.35, hy + hr * 0.05, hr * 0.12, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#191427';
  g.lineWidth = Math.max(1.5, hr * 0.1);
  g.beginPath();
  g.arc(x, hy + hr * 0.25, hr * 0.38, 0.15 * Math.PI, 0.85 * Math.PI);
  g.stroke();
};
const photo = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, kind: number) => {
  g.fillStyle = kind === 1 ? '#ffe7a8' : kind === 0 ? '#bfe3ff' : '#d8ccff';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#f2dcc4';
  g.fillRect(x, y + h * 0.84, w, h * 0.16);
  if (kind === 1) {
    /* une tasse géante… et lui, à côté */
    const cx = x + w * 0.58;
    const base = y + h * 0.88;
    g.strokeStyle = '#fbf8f2';
    g.lineWidth = w * 0.06;
    g.beginPath();
    g.arc(cx + w * 0.24, base - h * 0.3, w * 0.11, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    g.fillStyle = '#fbf8f2';
    rr(g, cx - w * 0.24, base - h * 0.56, w * 0.48, h * 0.56, w * 0.07);
    g.fill();
    g.fillStyle = '#7a4a2a';
    g.fillRect(cx - w * 0.21, base - h * 0.54, w * 0.42, h * 0.045);
    g.fillStyle = '#ff8a8a';
    heart(g, cx, base - h * 0.28, w * 0.07);
    drawGuy(g, x + w * 0.18, base, h * 0.13, '#ff8a8a', '#e8b48f', '#3b2a20');
  } else {
    /* à côté d'une porte : il est grand */
    g.fillStyle = '#fbf8f2';
    rr(g, x + w * 0.58, y + h * 0.17, w * 0.3, h * 0.69, 8);
    g.fill();
    g.fillStyle = kind === 0 ? '#5fd3d0' : '#ffb38a';
    rr(g, x + w * 0.61, y + h * 0.2, w * 0.24, h * 0.64, 6);
    g.fill();
    drawGuy(g, x + w * 0.36, y + h * 0.88, h * 0.7, kind === 0 ? '#5b6cff' : '#ff6f91', kind === 0 ? '#d49a72' : '#f3cdb0', kind === 0 ? '#2a1d18' : '#e3c27a');
  }
};
const card = (g: CanvasRenderingContext2D, w: number, h: number, p: Prof, dx: number, stamp: number, yes: boolean, scale = 1) => {
  const cw = w * 0.88;
  const ch = h * 0.68;
  g.save();
  g.translate(w * 0.5 + dx, h * 0.47);
  g.rotate((dx / w) * 0.4);
  g.scale(scale, scale);
  g.fillStyle = 'rgba(25,20,39,0.16)';
  rr(g, -cw / 2 + 6, -ch / 2 + 10, cw, ch, 28);
  g.fill();
  g.fillStyle = '#ffffff';
  rr(g, -cw / 2, -ch / 2, cw, ch, 28);
  g.fill();
  g.save();
  rr(g, -cw / 2, -ch / 2, cw, ch * 0.7, 28);
  g.clip();
  photo(g, -cw / 2, -ch / 2, cw, ch * 0.7, p.kind);
  g.restore();
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#191427';
  g.font = `${Math.round(w * 0.085)}px "Lilita One"`;
  g.fillText(p.name, -cw / 2 + w * 0.05, -ch / 2 + ch * 0.78);
  g.fillStyle = '#ff3d7f';
  g.font = `${Math.round(w * 0.105)}px "Lilita One"`;
  g.fillText(`Taille : ${p.size}`, -cw / 2 + w * 0.05, -ch / 2 + ch * 0.91);
  if (stamp > 0) {
    g.save();
    g.globalAlpha = Math.min(1, stamp);
    g.translate(yes ? -cw * 0.17 : cw * 0.17, -ch * 0.3);
    g.rotate(yes ? -0.35 : 0.35);
    g.scale(1.2, 1.2);
    g.strokeStyle = yes ? '#22c55e' : '#ff3347';
    g.fillStyle = yes ? '#22c55e' : '#ff3347';
    g.lineWidth = 10;
    rr(g, -w * 0.2, -w * 0.09, w * 0.4, w * 0.18, 16);
    g.stroke();
    g.font = `${Math.round(w * 0.13)}px "Lilita One"`;
    g.textAlign = 'center';
    g.fillText(yes ? 'OUI' : 'NON', 0, w * 0.01);
    g.restore();
  }
  g.restore();
};
const appScreen = (top: Prof, under: Prof, dx: number, stamp: number, yes: boolean, underScale: number): Draw => (g, w, h) => {
  g.fillStyle = '#fff4f8';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ff3d7f';
  heart(g, w * 0.33, h * 0.058, w * 0.055);
  g.font = `${Math.round(w * 0.085)}px "Lilita One"`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('matchy', w * 0.4, h * 0.06);
  card(g, w, h, under, 0, 0, true, underScale);
  card(g, w, h, top, dx, stamp, yes);
  for (const [x, c] of [
    [0.3, '#ff3347'],
    [0.7, '#22c55e'],
  ] as [number, string][]) {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(w * x, h * 0.9, w * 0.085, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = c;
    g.fillStyle = c;
    g.lineWidth = 9;
    g.lineCap = 'round';
    if (x < 0.5) {
      g.beginPath();
      g.moveTo(w * x - w * 0.03, h * 0.9 - w * 0.03);
      g.lineTo(w * x + w * 0.03, h * 0.9 + w * 0.03);
      g.moveTo(w * x + w * 0.03, h * 0.9 - w * 0.03);
      g.lineTo(w * x - w * 0.03, h * 0.9 + w * 0.03);
      g.stroke();
    } else heart(g, w * x, h * 0.902, w * 0.045);
  }
};
/* Coordonnées (u, v) de l'écran → repère du téléphone (m). La vitre est à z = 0,005 m : à lift = 0, le bout du doigt
 * (boule de 8,6 mm, décalée de 6 mm le long du doigt) touche la vitre. */
const uvTip = (u: number, v: number, lift = 0): V3 => [(u - 0.5) * 0.072, (0.5 - v) * 0.1488, 0.0093 + lift];
const SKIN_H = '#e8b48f';
const SLEEVE = '#b79cff';
/* Main gauche (vue subjective) qui tient le téléphone : paume derrière, pouce sur la tranche gauche, doigts qui
 * entourent la tranche droite, poignet et manche qui sortent par le bas. */
const LeftHold: React.FC = () => {
  const sk = mat(SKIN_H, { rough: 0.55 });
  return (
    <group>
      <mesh geometry={G.rboxSoft} material={sk} position={[-0.004, -0.056, -0.021]} scale={[0.084, 0.1, 0.03]} />
      <mesh geometry={G.sphereLo} material={sk} position={[-0.041, -0.03, 0.0]} rotation={[0, 0, -0.15]} scale={[0.0095, 0.022, 0.0095]} />
      {[-0.074, -0.052, -0.03, -0.008].map((y) => (
        <mesh key={y} geometry={G.sphereLo} material={sk} position={[0.0405, y, -0.004]} scale={[0.0085, 0.0098, 0.0092]} />
      ))}
      <Stick a={[-0.008, -0.1, -0.024]} b={[-0.05, -0.3, 0.0]} r={0.026} color={SKIN_H} rough={0.55} />
      <Stick a={[-0.03, -0.19, -0.012]} b={[-0.08, -0.42, 0.05]} r={0.036} color={SLEEVE} />
    </group>
  );
};
/* Index droit qui touche l'écran : il arrive d'en bas à droite, presque à plat le long de la vitre, pour que le poing
 * reste sous le téléphone (et loin de la caméra) au lieu de couvrir l'écran. */
const FINGER_D = new THREE.Vector3(-0.45, 0.85, -0.3).normalize();
const FINGER_Q = new THREE.Quaternion().setFromUnitVectors(UPV, FINGER_D);
const RightIndex: React.FC<{ tip: V3 }> = ({ tip }) => {
  const sk = mat(SKIN_H, { rough: 0.55 });
  return (
    <group position={tip} quaternion={FINGER_Q}>
      <mesh geometry={G.cylLo} material={sk} position={[0, -0.04, 0]} scale={[0.0085, 0.068, 0.0085]} />
      <mesh geometry={G.sphereLo} material={sk} position={[0, -0.006, 0]} scale={0.0086} />
      <mesh geometry={G.sphereLo} material={mat('#f6d3bd', { rough: 0.35 })} position={[0, -0.011, 0.0062]} scale={[0.0058, 0.0075, 0.0028]} />
      <mesh geometry={G.rboxSoft} material={sk} position={[0.012, -0.1, 0.006]} scale={[0.062, 0.066, 0.04]} />
      {[-0.012, 0.007, 0.025].map((x) => (
        <mesh key={x} geometry={G.sphereLo} material={sk} position={[x + 0.004, -0.07, 0.02]} scale={[0.0105, 0.0115, 0.0115]} />
      ))}
      <mesh geometry={G.sphereLo} material={sk} position={[-0.025, -0.088, 0.016]} rotation={[0, 0, 0.5]} scale={[0.0095, 0.021, 0.0095]} />
      <mesh geometry={G.cylLo} material={sk} position={[0.014, -0.165, 0.0]} scale={[0.023, 0.08, 0.02]} />
      <mesh geometry={G.cylLo} material={mat(SLEEVE)} position={[0.016, -0.28, 0.0]} scale={[0.034, 0.16, 0.03]} />
    </group>
  );
};
const PH_AT: V3 = [0, 1.15, 0];
const PH_ROT: V3 = [-0.1, 0, 0];
const PhoneRoom: React.FC = () => (
  <group>
    <Room w={6} d={6} h={3} floor="#e8d9ff" wall="#ffd6e8" side={0} />
    <KP file="loungeSofa" size={2.1} position={[0.3, 0, -2.3]} />
    <KP file="sideTable" size={0.55} position={[-1.2, 0, -2.5]} />
    <KP file="lampRoundTable" size={0.5} position={[-1.2, 0.5, -2.5]} />
    <WindowView w={1.3} h={1.2} position={[1.6, 1.6, -2.95]} />
    <KP file="pottedPlant" size={1.0} position={[1.9, 0, -2.4]} />
  </group>
);
const AppShot = (st: ShotTime, draw: Draw, tip: V3, c0: V3, c1: V3, roll: [number, number]): Scene3D => {
  const t = st.t;
  const cam = snap(camAB(st.u, { pos: c0, target: [0, 1.146, 0], fov: 34, roll: roll[0] }, { pos: c1, target: [0, 1.144, 0], fov: 34, roll: roll[1] }), t, 0.05);
  return scene({
    cam,
    focus: PH_AT,
    range: 0.05,
    bokeh: 4,
    bg: '#ffd6e8',
    light: { center: PH_AT, size: 0.5, dir: [0.3, 1, 0.5], points: [{ at: [0.4, 1.6, 0.7], color: '#ffd2b0', i: 0.25, d: 2 }] },
    node: (
      <group>
        <PhoneRoom />
        <group position={PH_AT} rotation={PH_ROT}>
          <Phone h={0.16} draw={draw} k={`app${st.id}${st.f}`} />
          <LeftHold />
          <RightIndex tip={tip} />
        </group>
      </group>
    ),
  });
};
/* P23 · « Sur les applis, la taille… » THOMAS, 1m80 : à droite (OUI). Puis MAX, 4 cm. */
const P23 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const go = ease.in(win(t, 0.42, 0.72));
  const done = t >= 0.72;
  const draw = done ? appScreen(PROFS[1], PROFS[2], 0, 0, true, 0.94) : appScreen(PROFS[0], PROFS[1], 420 * 1.3 * go, win(t, 0.3, 0.45), true, mix(0.94, 1, win(t, 0.5, 0.72)));
  const a = ease.inOut(win(t, 0.05, 0.3));
  const back = ease.inOut(win(t, 0.75, 1.05));
  let uv: [number, number, number] = [mix(0.92, 0.6, a), mix(1.02, 0.42, a), 0.012 * (1 - a)];
  if (t > 0.42) uv = [mix(0.6, 1.08, ease.inOut(win(t, 0.42, 0.72))), mix(0.42, 0.4, win(t, 0.42, 0.72)), 0];
  if (t > 0.75) uv = [mix(1.08, 0.92, back), mix(0.4, 1.02, back), 0.012 * back];
  return AppShot(st, draw, uvTip(uv[0], uv[1], uv[2]), [0.035, 1.19, 0.44], [0.012, 1.175, 0.385], [0.05, 0]);
};
/* P24 · « …ça veut tout dire. » MAX, 4 cm : à gauche (NON). La carte suivante : LÉO, 1m92. */
const P24 = (st: ShotTime): Scene3D => {
  const t = st.t;
  /* Le doigt pousse la carte sur un court trajet (u 0,7 → 0,42), la lâche, et elle file seule hors de l'écran : le poing
   * ne passe jamais devant la carte ni devant « NON ». */
  const go = ease.in(win(t, 0.45, 0.7));
  const dx = -420 * 1.3 * go;
  const done = t >= 0.7;
  const draw = done ? appScreen(PROFS[2], PROFS[0], 0, 0, true, 0.94) : appScreen(PROFS[1], PROFS[2], dx, win(t, 0.28, 0.4), false, mix(0.94, 1, win(t, 0.5, 0.7)));
  const a = ease.inOut(win(t, 0.02, 0.28));
  const REL = 0.6;
  const uRel = 0.7 + (-420 * 1.3 * ease.in(win(REL, 0.45, 0.7))) / 420;
  const back = ease.inOut(win(t, REL, 0.85));
  let uv: [number, number, number] = [mix(0.92, 0.7, a), mix(1.02, 0.42, a), 0.012 * (1 - a)];
  if (t > 0.45) uv = [0.7 + dx / 420, 0.42, 0];
  if (t > REL) uv = [mix(uRel, 1.0, back), mix(0.42, 1.1, back), 0.016 * Math.min(1, back * 3)];
  return AppShot(st, draw, uvTip(uv[0], uv[1], uv[2]), [-0.006, 1.165, 0.33], [0.004, 1.16, 0.3], [-0.03, 0.02]);
};

/* ------------------------------------------------- P25 · à dos de pigeon -- */

/* Pigeon sellé et son cavalier (tout dans le repère du pigeon) ; rênes du cavalier au cou de l'oiseau. */
const PigeonRider: React.FC<{ L: number; position: V3; rotY: number; walk: number; t: number; seed: number; wave?: boolean; size: number; flap?: number }> = ({ L, position, rotY, walk, t, seed, wave, size, flap = -0.15 }) => {
  const look = extra(seed);
  const k = size / nominal(look);
  const lift = 0.02 * Math.abs(Math.sin(2 * Math.PI * walk)) * L;
  const seatY = 0.73 * L + lift;
  const seat = 0.46;
  const org: V3 = [0, seatY - k * seat, -0.03 * L];
  const W = (l: V3): V3 => [org[0] + k * l[0], org[1] + k * l[1], org[2] + k * l[2]];
  const hl: V3 = [-0.12, seat + 0.42, 0.32];
  const hr: V3 = wave ? [0.3, seat + 1.05 + 0.05 * Math.sin(t * 12), 0.1] : [0.12, seat + 0.42, 0.32];
  const neck = (sx: number): V3 => [sx * 0.1 * L, 0.7 * L + lift, (0.22 + 0.06 * Math.sin(4 * Math.PI * walk)) * L];
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Pigeon L={L} walk={walk} flap={flap} blink={win((t + seed * 0.37) % 2.5, 1.2, 1.3)} />
      <mesh geometry={G.rboxSoft} material={mat('#ff6f91')} position={[0, 0.715 * L + lift, -0.04 * L]} rotation={[-0.2, 0, 0]} scale={[0.34 * L, 0.05 * L, 0.3 * L]} />
      <Person
        t={t}
        seed={seed}
        size={size}
        look={look}
        position={org}
        pose={{ sit: 1, seat, lFoot: [-0.28, seat - 0.15, 0.3], rFoot: [0.28, seat - 0.15, 0.3], lHand: hl, rHand: hr, lFist: 0.8, rFist: wave ? 0 : 0.8, rPalm: wave ? 1.2 : 0, smile: 1.1, brows: 0.3 }}
      />
      <Stick a={W(hl)} b={neck(-1)} r={0.0012} color="#ff3347" />
      {wave ? null : <Stick a={W(hr)} b={neck(1)} r={0.0012} color="#ff3347" />}
    </group>
  );
};
const PG = [
  { x: 0.0, z: 0.42, rot: 0.1, seed: 91, wave: true, s: 0.155 },
  { x: 0.17, z: 0.1, rot: 0.04, seed: 92, wave: false, s: 0.145 },
  { x: -0.1, z: -0.22, rot: 0.16, seed: 93, wave: false, s: 0.15 },
];
const pgAt = (i: number, t: number): V3 => {
  const p = PG[i];
  const d = 0.28 * t * (0.95 + 0.08 * i);
  return [p.x + Math.sin(p.rot) * d, 0, p.z + Math.cos(p.rot) * d];
};
/* P25 · « Les menteurs ont dû trouver d'autres transports. » Une caravane de pigeons sellés, vue de trois-quarts. */
const P25 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const L = 0.3;
  const lead = pgAt(0, t);
  const sec = pgAt(1, t);
  /* plus près : les cavaliers (12–13 cm) doivent se lire ; cadré sur le meneur et le deuxième pigeon */
  const mid: V3 = [mix(lead[0], sec[0], 0.58), 0.25, mix(lead[2], sec[2], 0.58)];
  const cam = snap(aim(mid, mix(1.62, 1.5, st.u), mix(0.6, 0.48, st.u), 0.44, 36, 0.5), t, 0.07);
  const marks: Record<string, V3> = {};
  PG.forEach((p, i) => {
    const a = pgAt(i, t);
    marks[`cavalier${i}`] = [a[0], 0.73 * L * (1 - 0.04 * i) + p.s * 0.75, a[2] - 0.01];
  });
  return scene({
    cam,
    focus: [lead[0], 0.28, lead[2] - 0.2],
    range: 0.55,
    bokeh: 4,
    bg: '#cfe0ff',
    light: { center: [0, 0.2, 0.1], size: 1.4 },
    marks,
    node: (
      <group>
        <ShopFront />
        {PG.map((p, i) => (
          <PigeonRider key={i} L={L * (1 - 0.04 * i)} position={pgAt(i, t)} rotY={p.rot} walk={t * 2.3 + i * 0.31} t={t} seed={p.seed} wave={p.wave} size={p.s} />
        ))}
        <KP file="soda-can" size={0.12} position={[-0.32, 0, 0.62]} />
      </group>
    ),
  });
};

/* --------------------------------------- P26 · skate sur voiture télécommandée -- */

/* P26 · Un mini, debout sur un skate posé sur le toit d'une voiture télécommandée, file le long du trottoir. */
const P26 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const L = 0.36;
  const v = 1.45;
  const cx = 0.75 - v * t;
  const cz = 0.38;
  const roof = 0.435 * L;
  const deck = roof + 0.115 * 0.11;
  const cam = snap(aim([cx - 0.06, 0.18, cz], 1.0, -0.6, 0.13, 36, 0.54), t, 0.06);
  const wob = Math.sin(t * 6);
  return scene({
    cam,
    focus: [cx, 0.2, cz],
    range: 0.35,
    bokeh: 4,
    bg: '#cfe0ff',
    light: { center: [cx, 0.2, cz], size: 1.0 },
    marks: { mini: [cx, deck + 0.075, cz], voiture: [cx, 0.08, cz], canette: [-0.2, 0.12, 0.12] },
    node: (
      <group>
        <ShopFront />
        <Person t={t} seed={95} size={1.76} look={extra(95)} position={[-1.2 + 1.0 * t, 0, -0.55]} rotY={Math.PI / 2} pose={{ walk: t * 1.6 }} lite />
        <KP file="soda-can" size={0.12} position={[-0.2, 0, 0.12]} />
        <group position={[cx, 0, cz]} rotation={[0, -Math.PI / 2, 0]}>
          <Car L={L} color="#ff6f91" spin={(t * v) / (0.1 * L)} antenna />
          <Skateboard L={0.11} position={[0, roof, -0.02]} />
          <Person
            t={t}
            seed={96}
            size={0.075}
            look={extra(96)}
            position={[0, deck, -0.02]}
            rotY={Math.PI / 2}
            pose={{ drop: 0.1, lFoot: [-0.19, 0.075, 0.02], rFoot: [0.19, 0.075, -0.02], lHand: [-0.6, 1.15 + 0.06 * wob, 0.1], rHand: [0.6, 1.25 - 0.06 * wob, 0.05], lPalm: 1, rPalm: 1, lFist: 0, rFist: 0, smile: 1.3, brows: 0.5, side: 0.1 * wob, yaw: -0.3, gaze: [-0.2, 0.1] }}
          />
        </group>
        <SpeedLines t={t} at={[cx + 0.5, 0.07, cz]} len={0.3} dir={1} seed={4} />
      </group>
    ),
  });
};

/* ------------------------------------------- P27–P28 · le chat, les allumettes -- */

const LivingRoom: React.FC = () => (
  <group>
    <Room w={6} d={5} h={3} floor="#e9c9a3" wall="#ffe1ec" side={0} planks />
    <KP file="rugRound" size={1.6} position={[0.5, 0, -0.9]} />
    <KP file="loungeSofa" size={2.0} position={[0.3, 0, -1.9]} />
  </group>
);
const MINIS = [
  { a: 0.0, s: 0.062, seed: 101 },
  { a: 1.3, s: 0.055, seed: 102 },
  { a: 2.5, s: 0.066, seed: 103 },
  { a: 3.7, s: 0.05, seed: 104 },
  { a: 5.0, s: 0.058, seed: 105 },
];
/* P27 · Des minis discutent par terre ; derrière eux, le chat s'avance, pupilles dilatées : « Aaaah ! » */
const P27 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const scream = tl(st, 'p1');
  const run = win(t, scream, scream + 0.12);
  const catAt: V3 = [0.09, 0, -0.62 + 0.1 * t];
  const catHead: V3 = [catAt[0] - Math.sin(0.15) * 0.143, 0.58 * 0.42 - 0.12 * 0.85 * 0.42, catAt[2] + 0.143];
  const rack = ease.inOut(win(t, scream - 0.05, scream + 0.15));
  const cam = snap({ pos: [0.02 + 0.03 * st.u, 0.05, 0.37 - 0.04 * st.u], target: [0.03, 0.135, -0.25], fov: 40 }, t, 0.07);
  return scene({
    cam: shake(cam, t, scream, 0.003),
    focus: rack > 0.5 ? catHead : [0, 0.03, 0],
    range: mix(0.06, 0.2, rack),
    bokeh: 4,
    bg: '#ffe1ec',
    light: { center: [0.05, 0.1, -0.2], size: 0.8 },
    marks: { chat: catHead, oreilles: [catHead[0], catHead[1] + 0.09, catHead[2]], minis: [0, 0.06, 0.0] },
    node: (
      <group>
        <LivingRoom />
        <Matchbox L={0.2} position={[-0.22, 0, -0.1]} rotY={0.5} open={1} />
        <Cat L={0.42} position={catAt} rotY={-0.15} walk={t * 0.9} crouch={0.85} tail={t} pupil={mix(0.25, 1, win(t, scream - 0.15, scream))} mouth={0.7 * win(t, scream + 0.1, scream + 0.25)} />
        {MINIS.map((m, i) => {
          const p0: V3 = [0.055 * Math.cos(m.a), 0, 0.05 * Math.sin(m.a) - 0.01];
          const tr = Math.max(0, t - scream - 0.05);
          const dirx = (hash(m.seed) - 0.5) * 0.6;
          const p: V3 = [p0[0] + dirx * tr * 0.3, 0, p0[2] + 0.22 * tr];
          return (
            <Person
              key={i}
              st={st}
              t={t}
              line={run > 0 ? 'p1' : undefined}
              seed={m.seed}
              size={m.s}
              look={extra(m.seed)}
              position={p}
              rotY={run > 0.5 ? dirx * 0.5 : face(p0, [0, 0, 0])}
              pose={
                run > 0.5
                  ? { walk: t * 4 + i * 0.3, stride: 1.4, lHand: [-0.25, 1.75, 0.05], rHand: [0.25, 1.75, 0.05], lFist: 0, rFist: 0, lPalm: 1, rPalm: 1, shock: 1, brows: 0.8 }
                  : { mouth: 0.15 * Math.max(0, Math.sin(t * 11 + i)), smile: 0.7, rHand: i % 2 ? [0.25, 1.2 + 0.1 * Math.sin(t * 8 + i), 0.2] : undefined }
              }
            />
          );
        })}
      </group>
    ),
  });
};

/* P28 · Refuge dans la boîte d'allumettes : « Vite ! » Deux minis plongent dans le tiroir, qui se referme. */
const MB_L = 0.22;
const P28 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const open = 1 - ease.inOut(win(t, 0.68, 0.92));
  const off = 0.55 * open * MB_L;
  const S = 0.046;
  const FL = 0.013;
  const hop = (a: V3, b: V3, u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u) + 0.06 * Math.sin(Math.PI * u), mix(a[2], b[2], u)];
  const bRun = win(t, 0.0, 0.22);
  const bJump = ease.inOut(win(t, 0.22, 0.42));
  const bStart: V3 = [-0.12, 0, 0.3];
  const bEdge: V3 = [-0.06, 0, 0.255];
  const bIn: V3 = [0.025, FL, 0.075 + off];
  const b = t < 0.22 ? vlerp(bStart, bEdge, bRun) : t < 0.42 ? hop(bEdge, [bIn[0], bIn[1], 0.075 + 0.121], bJump) : bIn;
  const cJump = ease.inOut(win(t, 0.5, 0.66));
  const cStand: V3 = [0.035, 0, 0.275];
  const cIn: V3 = [-0.004, FL, 0.098 + off];
  const c = t < 0.5 ? cStand : t < 0.66 ? hop(cStand, [cIn[0], cIn[1], 0.098 + 0.121], cJump) : cIn;
  const duck = win(t, 0.6, 0.72);
  const inside = { drop: 0.45, lHand: [-0.2, 0.9, 0.15] as V3, rHand: [0.2, 0.9, 0.15] as V3, worry: 0.6, brows: 0.6 };
  /* Cadre : toute la boîte (étui + tiroir ouvert) et l'arrivée du coureur, vus de face un peu à droite. */
  const center: V3 = [-0.01, 0.03, 0.1];
  const cam = snap(camAB(st.u, aim(center, 0.7, 0.2, 0.5, 36, 0.5), aim([0.0, 0.03, 0.09], 0.62, 0.1, 0.54, 36, 0.5)), t, 0.07);
  return scene({
    cam,
    focus: [0.0, 0.03, 0.2],
    range: 0.1,
    bokeh: 4,
    bg: '#ffe1ec',
    light: { center, size: 0.5 },
    marks: { A: [-0.03, FL + S * 0.6, 0.055 + off], B: [b[0], b[1] + S * 0.9, b[2]], C: [c[0], c[1] + S * 0.9, c[2]], boite: [0, 0.058, 0], fondD: [0.07, 0.06, -0.11], fondG: [-0.07, 0.06, -0.11], tirD: [0.07, 0, 0.11 + off], tirG: [-0.07, 0, 0.11 + off] },
    node: (
      <group>
        <LivingRoom />
        <Matchbox L={MB_L} open={open} />
        <Person t={t} seed={107} size={S} look={extra(107)} position={[-0.03, FL, 0.055 + off]} pose={{ ...inside, drop: mix(0.3, 0.55, duck), pitch: -0.25, gaze: [0, 0.3] }} />
        <Person
          t={t}
          seed={108}
          size={S * 0.95}
          look={extra(108)}
          position={b}
          rotY={t < 0.22 ? face(bStart, bEdge) : face(bEdge, bIn)}
          pose={t < 0.22 ? { walk: t * 4.5, stride: 1.3, shock: 0.8, brows: 0.7 } : t < 0.42 ? { lHand: [-0.3, 1.6, 0.1], rHand: [0.3, 1.6, 0.1], lFoot: [-0.1, 0.35, -0.1], rFoot: [0.1, 0.3, 0.05], shock: 1 } : { ...inside, drop: mix(0.4, 0.55, duck) }}
        />
        <Person
          st={st}
          t={t}
          line="p2"
          seed={109}
          size={S * 1.05}
          look={extra(109)}
          position={c}
          rotY={t < 0.5 ? -0.35 : face(cStand, cIn)}
          pose={t < 0.5 ? { rHand: [0.25 + 0.12 * Math.sin(t * 16), 1.35, 0.2], rPalm: 1.1, rFist: 0, lHand: [-0.2, 0.95, 0.15], brows: 0.7, worry: 0.5 } : t < 0.66 ? { lHand: [-0.3, 1.6, 0.1], rHand: [0.3, 1.6, 0.1], lFoot: [-0.1, 0.35, -0.1], rFoot: [0.1, 0.3, 0.05] } : { ...inside, drop: 0.55 }}
        />
      </group>
    ),
  });
};

/* -------------------------------------------- P29 · cabinet d'avocats -- */

const LAWYER: HLook = { skin: '#e8b48f', hair: '#1a1414', style: 'short', iris: '#3a2418', top: '#fbf8f2', jacket: '#2a2735', tie: '#ff3347', bottom: '#2a2735', shoes: '#191427' };
/* P29 · « Entrez ! » L'avocat (5 cm) accueille une cliente à la porte de son cabinet : une boîte à chaussures. */
const P29 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const L = 0.36;
  const box: V3 = [0, 0, -0.05];
  const front = box[2] + 0.2751 * L;
  const law: V3 = [-0.038, 0, front + 0.012];
  const cl0: V3 = [0.13, 0, front + 0.16];
  const cl1: V3 = [0.012, 0, front + 0.03];
  const cw = ease.inOut(win(t, 0.0, 0.95));
  const cl: V3 = vlerp(cl0, cl1, cw);
  const k = ease.inOut(win(t, 0.05, 0.85));
  const doorF: V3 = [0, 0.04, front];
  const sign: V3 = [0, 0.5 * L, box[2] + 0.08 * L];
  const cam = snap(camAB(k, aim([0.01, 0.11, front], 1.0, 0.0, 0.1, 34, 0.5), aim([0.008, 0.088, front], 0.86, 0.1, 0.09, 34, 0.5), (x) => x), t, 0.07);
  const brief = wp(law, 0.25, 0.052, LAWYER, [-0.2, 0.75, 0.05]);
  return scene({
    cam,
    focus: vlerp([0, 0.1, front], doorF, k),
    range: mix(0.24, 0.13, k),
    marks: { crayonG: [-0.07, 0.004, front + 0.22 + 0.07 * Math.tan(0.32)], crayonD: [0.07, 0.004, front + 0.22 - 0.07 * Math.tan(0.32)], enseigne: sign, enseigneG: [-0.083, 0.5 * L, sign[2]], enseigneD: [0.083, 0.5 * L, sign[2]], avocat: [law[0], 0.048, law[2]], cliente: [cl[0], 0.044, cl[2]], porte: [0, 0.064, front] },
    bokeh: 4,
    bg: '#fbe8ff',
    light: { center: [0, 0.1, 0], size: 0.6 },
    node: (
      <group>
        <Floor color="#d9b48a" size={10} />
        <Wall color="#fbe8ff" w={4} h={2} position={[0, 0, -0.35]} />
        <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, 0.04, -0.33]} scale={[4, 0.08, 0.03]} />
        <Shoebox L={L} position={box} t={t} />
        {/* Repère d'échelle au premier plan : un crayon à papier couché devant la boîte. */}
        <Pencil position={[0.0, 0, front + 0.22]} rotY={0.32} />
        <Person st={st} t={t} line="p3" seed={29} size={0.052} look={LAWYER} position={law} rotY={0.25} pose={{ rHand: [0.42, 1.0, 0.2], rPalm: 1.3, rFist: 0, smile: 1.1, brows: 0.5, lHand: [-0.2, 0.75, 0.05], lFist: 1 }} />
        <mesh geometry={G.rbox} material={mat('#7a4a2a')} position={[brief[0], brief[1] - 0.005, brief[2]]} rotation={[0, 0.25, 0]} scale={[0.012, 0.009, 0.004]} />
        <Person t={t} seed={30} size={0.048} look={extra(30, { style: 'bob', female: true, skirt: true })} position={cl} rotY={face(cl0, cl1)} pose={cw < 1 ? { walk: t * 3, worry: 0.3 } : { worry: 0.3 }} />
      </group>
    ),
  });
};

/* -------------------------------------------------------- P30 · bébé -- */

const REC: Draw = (g, w, h) => {
  g.fillStyle = '#2a2735';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ff3347';
  g.beginPath();
  g.arc(w * 0.5, h * 0.88, w * 0.12, 0, Math.PI * 2);
  g.fill();
};
/* P30 · Premier mot du bébé, purée renversée : « Pas moi ! » (en montrant papa) → pouf. Les parents, effarés. */
const P30 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = tle(st, 'y1') + 0.03;
  /* bébé rehaussé (coussin) : tout le buste et le doigt tendu passent au-dessus de la tablette */
  const bpos: V3 = [0, 0.79, -0.02];
  const dad: V3 = [-0.42, 0, 0.12];
  const mum: V3 = [0.42, 0, 0.12];
  const DR = 0.75;
  const shock = win(t, t0 + 0.05, t0 + 0.22);
  const crouch = { drop: 0.32, lean: 0.3 };
  const ph = wp(mum, -DR, 1.66, MUM2, [0.12, 1.25 - 0.32, 0.4]);
  /* à hauteur du bébé, de près : son visage vers 45 %, les parents coupés sur les bords */
  const cam = snap(camAB(st.u, aim([0, 1.1, -0.02], 1.75, 0.04, 0.1, 40, 0.53), aim([0, 1.08, -0.02], 1.55, -0.04, 0.12, 40, 0.53)), t, 0.07);
  return scene({
    cam: shake(punch(cam, t, t0, 0.05), t, t0, 0.015),
    focus: [0, 1.15, -0.02],
    range: 0.6,
    bokeh: 4,
    bg: '#fff1d6',
    light: { center: [0, 0.9, 0], size: 1.6 },
    marks: { bebe: head(0.72, BABY, bpos, 0, { sit: 1, seat: 0 }), papa: head(1.78, DAD, dad, DR, crouch), maman: head(1.66, MUM2, mum, -DR, crouch), telephone: ph },
    node: (
      <group>
        <Kitchen wall="#fff1d6" floor="#ffe7c2" />
        <HighChair s={1} />
        <mesh geometry={G.rboxSoft} material={mat('#ffd166')} position={[0, 0.74, -0.03]} scale={[0.3, 0.1, 0.27]} />
        <mesh geometry={G.cyl} material={mat('#7cc8ff')} position={[0.12, 0.87, 0.2]} rotation={[0, 0, 1.2]} scale={[0.06, 0.05, 0.06]} />
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} geometry={G.sphereLo} material={mat('#ffb347', { rough: 0.4 })} position={[-0.1 + 0.07 * i, 0.845, 0.16 + 0.05 * hash(i)]} scale={[0.035, 0.008, 0.03]} />
        ))}
        <Liar
          st={st}
          t={t}
          t0={t0}
          size={0.72}
          s1={0.2}
          line="y1"
          seed={31}
          look={BABY}
          position={bpos}
          puff={0.35}
          pose={{ sit: 1, seat: 0, lFoot: [-0.09, -0.3, 0.22], rFoot: [0.09, -0.3, 0.22], lHand: t < t0 ? [-0.5, 0.75, 0.3] : [-0.15, 0.35, 0.3], lPoint: t < t0, rHand: [0.15, 0.35, 0.3], smile: 0.6, brows: 0.4 }}
        />
        <Person t={t} seed={32} size={1.78} look={DAD} position={dad} rotY={DR} pose={{ ...crouch, smile: mix(1.1, 0, shock), shock, mouth: 0.4 * shock, brows: 0.6, lHand: [-0.25, 1.0 - 0.32, 0.35], rHand: [0.25, 1.0 - 0.32, 0.35], lPalm: 1.2, rPalm: 1.2, lFist: 0, rFist: 0 }} />
        <Person
          t={t}
          seed={33}
          size={1.66}
          look={MUM2}
          position={mum}
          rotY={-DR}
          pose={{ ...crouch, smile: mix(1.1, 0, shock), shock, mouth: 0.4 * shock, brows: 0.6, rHand: [0.12, 1.25 - 0.32, 0.4], rFist: 0.6, lHand: shock > 0.5 ? [-0.1, 1.38 - 0.32, 0.12] : [-0.2, 0.9 - 0.32, 0.2] }}
        />
        <Phone h={0.13} draw={REC} k="rec" position={[ph[0], ph[1] + 0.05, ph[2]]} rotation={[0, -DR + Math.PI, 0]} />
      </group>
    ),
  });
};

/* -------------------------------------------------- P31–P32 · anniversaire -- */

const UGLY: Draw = (g, w, h) => {
  g.fillStyle = '#5fae5a';
  g.fillRect(0, 0, w, h);
  for (const y0 of [0.08, 0.86]) {
    g.fillStyle = '#fbf8f2';
    g.fillRect(0, h * y0, w, h * 0.06);
    g.fillStyle = '#ff3347';
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      g.moveTo((i / 12) * w, h * (y0 + 0.06));
      g.lineTo(((i + 0.5) / 12) * w, h * (y0 + 0.0));
      g.lineTo(((i + 1) / 12) * w, h * (y0 + 0.06));
      g.fill();
    }
  }
  /* un renne qui louche, nez en pompon */
  const cx = w * 0.5;
  const cy = h * 0.5;
  g.strokeStyle = '#8a5a2a';
  g.lineWidth = w * 0.035;
  g.lineCap = 'round';
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + sx * w * 0.1, cy - h * 0.12);
    g.lineTo(cx + sx * w * 0.2, cy - h * 0.3);
    g.lineTo(cx + sx * w * 0.3, cy - h * 0.33);
    g.moveTo(cx + sx * w * 0.17, cy - h * 0.25);
    g.lineTo(cx + sx * w * 0.12, cy - h * 0.34);
    g.stroke();
  }
  g.fillStyle = '#a8713f';
  g.beginPath();
  g.ellipse(cx, cy, w * 0.17, h * 0.17, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fbf8f2';
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.arc(cx + sx * w * 0.06, cy - h * 0.04, w * 0.045, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#191427';
  g.beginPath();
  g.arc(cx - w * 0.04, cy - h * 0.03, w * 0.02, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(cx + w * 0.04, cy - h * 0.03, w * 0.02, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ff3347';
  g.beginPath();
  g.arc(cx, cy + h * 0.07, w * 0.06, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffd166';
  heart(g, w * 0.18, h * 0.7, w * 0.06);
  heart(g, w * 0.82, h * 0.7, w * 0.06);
};
/* Pull moche tenu par les épaules (origine = mains, il pend dessous). */
const Sweater: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh geometry={G.rboxSoft} material={mat('#5fae5a')} position={[0, -0.24, 0]} scale={[0.44, 0.48, 0.05]} />
    {[-1, 1].map((sx) => (
      <mesh key={sx} geometry={G.rboxSoft} material={mat('#5fae5a')} position={[sx * 0.27, -0.2, 0]} rotation={[0, 0, sx * 0.35]} scale={[0.12, 0.42, 0.045]} />
    ))}
    <mesh geometry={G.torus} material={mat('#3f8a3c')} position={[0, -0.008, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.07, 0.07, 0.05]} />
    <group position={[0, -0.25, 0.026]}>
      <TexPlane w={0.4} h={0.44} draw={UGLY} k="ugly" glow={0.05} />
    </group>
  </group>
);
const BANNER: V3 = [0, 1.95, -2.95];
const Party: React.FC<{ t: number; banner?: boolean }> = ({ t, banner = false }) => (
  <group>
    <Room w={7} d={6} h={3} floor="#ffe7c2" wall="#ffd6e8" side={0} />
    {banner ? <Label lines={['JOYEUX', 'ANNIVERSAIRE']} w={1.05} h={0.46} position={BANNER} bg="#fbf8f2" fg="#ff3d7f" border="#ff3d7f" /> : null}
    {Array.from({ length: 14 }, (_, i) => (
      <mesh key={i} geometry={G.cone} material={mat(pastel(i))} position={[-2.6 + i * 0.4, 2.45 - 0.25 * Math.sin((i / 13) * Math.PI), -2.9]} rotation={[0, 0, Math.PI]} scale={[0.1, 0.18, 0.01]} />
    ))}
    <Balloon s={1.3} color="#ff6f91" position={[-0.85, 0.3, -1.6]} t={t} seed={1} />
    <Balloon s={1.2} color="#7cc8ff" position={[0.95, 0.35, -1.8]} t={t} seed={2} />
    <Balloon s={1.25} color="#ffd166" position={[1.25, 0.2, -1.5]} t={t} seed={3} />
  </group>
);

/* P31 · Anniversaire : Léa déballe un pull moche. « J'adore le cadeau ! » → pouf. */
const P31 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = tle(st, 'l2') - 0.12;
  const pos: V3 = [0, 0, -0.3];
  const sh = shrink(t, t0, 1.66, 1.56);
  const hl = head(1.66, LEA, pos);
  /* elle tient le pull contre elle, mains à hauteur de poitrine (coudes en bas), pas bras tendus en épouvantail */
  const hand = wp(pos, 0, sh.s, LEA, [0, 1.38 * sh.sq, 0.24 / Math.sqrt(sh.sq)]);
  const cam = snap(camAB(st.u, aim(hl, 2.55, 0.2, 0.03, 34, 0.4), aim(hl, 2.35, 0.12, 0.03, 34, 0.4)), t, 0.07);
  return scene({
    cam: punch(cam, t, t0, 0.05),
    focus: [hl[0], hl[1] - 0.3, hl[2] + 0.2],
    range: 0.6,
    bokeh: 4,
    bg: '#ffd6e8',
    light: { center: [0, 1.1, -0.2], size: 1.6, points: [{ at: [0.3, 1.6, 1.0], color: '#ffd2b0', i: 0.35, d: 2.5 }] },
    marks: { tete: hl, crane: [hl[0], hl[1] + 0.15, hl[2]], pull: [hand[0], hand[1] - 0.25, hand[2]], mainG: wp(pos, 0, sh.s, LEA, [-0.17, 1.38, 0.24]), mainD: wp(pos, 0, sh.s, LEA, [0.17, 1.38, 0.24]) },
    node: (
      <group>
        <Party t={t} />
        <Person t={t} seed={41} size={1.7} look={extra(41)} position={[-0.8, 0, -1.3]} rotY={0.4} pose={{ smile: 0.9, lHand: [-0.06, 1.25, 0.32], rHand: [0.06, 1.25 + 0.04 * Math.sin(t * 16), 0.32] }} />
        <Person t={t} seed={42} size={1.62} look={extra(42)} position={[0.85, 0, -1.4]} rotY={-0.4} pose={{ smile: 0.8 }} />
        <Liar st={st} t={t} t0={t0} size={1.66} s1={1.56} line="l2" seed={2} look={LEA} position={pos} puff={0.4} pose={{ smile: 1.25, brows: 0.6, worry: 0.3, lHand: [-0.17, 1.38, 0.24], rHand: [0.17, 1.38, 0.24], lFist: 0.7, rFist: 0.7 }} />
        <Sweater position={[hand[0], hand[1] + 0.02, hand[2] + 0.04]} />
      </group>
    ),
  });
};

/* P32 · Plan large de la table ronde : la moitié des invités sont sur la nappe, entre les verres et le gâteau ; derrière,
 * Léa (rétrécie de 10 cm) dans son pull vert, et un invité resté grand. Table ronde : en vertical, une table longue
 * débordait du cadre (invités assis hors champ). */
const RT: V3 = [0, 0, -0.35];
const RT_R = 0.52;
const T32 = 0.76;
const GUESTS: { at: V3; s: number; seed: number; rot: number }[] = [
  { at: [-0.22, T32, -0.06], s: 0.2, seed: 111, rot: 0.3 },
  { at: [0.24, T32, -0.16], s: 0.14, seed: 112, rot: -0.5 },
  { at: [-0.06, T32, -0.62], s: 0.1, seed: 113, rot: 0.2 },
  { at: [0.3, T32, -0.5], s: 0.17, seed: 114, rot: -0.3 },
  { at: [-0.33, T32, -0.45], s: 0.12, seed: 115, rot: 0.4 },
  { at: [0.06, T32, 0.03], s: 0.15, seed: 116, rot: 0 },
];
const LEA_END: V3 = [0.14, 0, -1.02];
const BIG32: V3 = [-0.4, 0, -1.0];
const RoundTable: React.FC = () => (
  <group position={RT}>
    <mesh geometry={G.cyl} material={mat('#fff1f6')} position={[0, T32 - 0.09, 0]} scale={[RT_R + 0.03, 0.18, RT_R + 0.03]} />
    <mesh geometry={G.cyl} material={mat('#ffd6e8')} position={[0, T32 - 0.18, 0]} scale={[RT_R + 0.035, 0.02, RT_R + 0.035]} />
    <mesh geometry={G.cylLo} material={mat('#c58a52')} position={[0, 0.3, 0]} scale={[0.06, 0.6, 0.06]} />
    <mesh geometry={G.cyl} material={mat('#c58a52')} position={[0, 0.02, 0]} scale={[0.3, 0.04, 0.3]} />
  </group>
);
const P32 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const T = T32;
  const cam = snap(camAB(st.u, { pos: [0.05, 1.8, 1.6], target: [0, 0.95, -0.5], fov: 44 }, { pos: [0.14, 1.74, 1.42], target: [0, 0.95, -0.5], fov: 44 }), t, 0.07);
  return scene({
    cam,
    focus: [0, 0.9, -0.4],
    range: 0.8,
    bokeh: 3,
    bg: '#ffd6e8',
    light: { center: [0, 0.8, -0.5], size: 1.8, points: [{ at: [0.3, 1.7, 0.6], color: '#ffd2b0', i: 0.3, d: 2.5 }] },
    marks: {
      lea: head(1.56, LEA, LEA_END, -0.1, { sit: 1, seat: 0.5 }),
      grand: head(1.72, extra(121), BIG32, 0.35, { sit: 1, seat: 0.49 }),
      gateau: [0, T + 0.24, -0.4],
      invite0: [GUESTS[0].at[0], T + 0.2, GUESTS[0].at[2]],
      invite5: [GUESTS[5].at[0], T + 0.15, GUESTS[5].at[2]],
      nappeAvant: [0, T, RT[2] + RT_R],
    },
    node: (
      <group>
        <Party t={t} />
        <RoundTable />
        <KP file="cake-birthday" size={0.3} position={[0, T, -0.4]} />
        {(
          [
            ['glass-wine', 0.2, -0.18, -0.25],
            ['glass-wine', 0.2, 0.17, -0.38],
            ['glass-wine', 0.2, -0.24, -0.66],
            ['glass', 0.12, 0.36, -0.3],
            ['plate-dinner', 0.22, -0.3, 0.02],
            ['plate-dinner', 0.22, 0.3, -0.02],
            ['cupcake', 0.08, 0.16, -0.68],
            ['cupcake', 0.08, -0.08, -0.12],
          ] as [string, number, number, number][]
        ).map(([f, s, x, z], i) => (
          <KP key={i} file={f} size={s} position={[x, T, z]} />
        ))}
        {GUESTS.map((g, i) => (
          <Person
            key={i}
            t={t}
            seed={g.seed}
            size={g.s}
            look={extra(g.seed)}
            position={g.at}
            rotY={g.rot}
            pose={i % 3 === 0 ? { rHand: [0.25, 1.6, 0.15], rFist: 0.6, smile: 1, hop: 0.04 * Math.max(0, Math.sin(t * 9 + i)) } : { mouth: 0.15 * Math.max(0, Math.sin(t * 10 + i)), smile: 0.8, yaw: 0.3 * Math.sin(t * 2 + i) }}
          />
        ))}
        <Chair position={BIG32} rotY={0.35} color="#7fe0c4" />
        <Person t={t} seed={121} size={1.72} look={extra(121)} position={BIG32} rotY={0.35} pose={{ sit: 1, seat: 0.49, smile: 0.9, lHand: [-0.15, 0.95, 0.4], rHand: [0.15, 0.95, 0.4], yaw: 0.2 * Math.sin(t * 1.5) }} />
        <Chair position={LEA_END} rotY={-0.1} color="#ff94c4" />
        <Person t={t} seed={2} size={1.56} look={{ ...LEA, top: '#5fae5a', sleeves: 'long' }} position={LEA_END} rotY={-0.1} pose={{ sit: 1, seat: 0.5, smile: 0.7, worry: 0.3, lHand: [-0.15, 0.95, 0.4], rHand: [0.15, 0.95, 0.4] }} />
      </group>
    ),
  });
};

export const SHOTS_B: Record<string, (s: ShotTime) => Scene3D> = {
  P14,
  P15,
  P16,
  P17,
  P18,
  P19,
  P20,
  P21,
  P22,
  P23,
  P24,
  P25,
  P26,
  P27,
  P28,
  P29,
  P30,
  P31,
  P32,
};
