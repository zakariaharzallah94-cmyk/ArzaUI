import React from 'react';
import * as THREE from 'three';
import { G, V3, ease, handheld, hash, mat, mix, pop, snap, win } from './lib';
import { HEAD_SCALE, Human, extra, headR } from './human';
import { Pouf } from './fx';
import { shrink } from './chars';
import { Floor, Kitchen, Room, Street, Wall, WindowView } from './sets';
import { Draw, KP, Keyboard, Label, Monitor, Mouse, Phone, rr, useTex } from './props';
import { HOOK, KEVIN, KEVIN_PJ, KID, LEA, MOM, TECH } from './cast';
import { Liar, Person, aim, camAB, head, mouthOf, punch, scene, shake } from './kit3';
import { ShotTime, tl, tle } from './timeline';
import type { Scene3D } from './World';

/*
 * Actes 1 et 2 (P1–P13) : le hook (« Promis. » → pouf), la rue aux gens de toutes tailles, la cuisine de Léa et
 * Kévin, le lit, l'enfant aux miettes, la poche de la mère, les conditions d'utilisation, le clavier et la souris.
 */

/* ---------------------------------------------------------------- décors -- */

/* Trottoir devant une vitrine (P2) : mur pastel, vitrine, porte, jardinière, canette pour l'échelle. */
export const ShopFront: React.FC = () => (
  <group>
    <Floor color="#efe4d6" size={30} />
    <mesh geometry={G.box} material={mat('#d9cbb8')} position={[0, 0.006, 1.8]} scale={[30, 0.012, 0.25]} />
    <Wall color="#b79cff" w={9} h={4} position={[0, 0, -1.2]} />
    <WindowView w={1.6} h={1.5} position={[-1.3, 1.35, -1.12]} sky="#ffd6e8" frame="#fbf8f2" />
    <mesh geometry={G.rbox} material={mat('#5fd3d0')} position={[1.25, 1.05, -1.13]} scale={[0.95, 2.1, 0.08]} />
    <mesh geometry={G.sphereLo} material={mat('#ffd166')} position={[0.9, 1.05, -1.07]} scale={0.035} />
    <mesh geometry={G.rbox} material={mat('#ff8a8a')} position={[0, 2.55, -1.05]} scale={[3.6, 0.45, 0.12]} />
    <Label lines={['CAFÉ']} w={1.2} h={0.36} position={[0, 2.55, -0.98]} bg={null} fg="#fbf8f2" />
    <mesh geometry={G.rbox} material={mat('#7fe0c4')} position={[-2.6, 0.3, -0.85]} scale={[1.1, 0.6, 0.45]} />
    {[-3, -2.6, -2.2].map((x, i) => (
      <mesh key={x} geometry={G.sphere} material={mat(i % 2 ? '#8ed16f' : '#ff94c4')} position={[x, 0.72, -0.85]} scale={0.2} />
    ))}
  </group>
);

/* Mur avec toise (P6) : graduations de 1,50 m à 1,90 m, accrochée au mur. */
const Toise: React.FC<{ position: V3 }> = ({ position }) => {
  const draw: Draw = (g, w, h) => {
    g.fillStyle = '#fff6e0';
    rr(g, 0, 0, w, h, 18);
    g.fill();
    g.strokeStyle = '#ff6f91';
    g.lineWidth = 8;
    rr(g, 4, 4, w - 8, h - 8, 16);
    g.stroke();
    /* de 1,45 m (bas) à 1,95 m (haut) */
    for (let cm = 145; cm <= 195; cm++) {
      const y = h - ((cm - 145) / 50) * h;
      const big = cm % 10 === 0;
      const mid = cm % 5 === 0;
      g.fillStyle = '#191427';
      g.fillRect(0, y - (big ? 3 : 1.5), big ? w * 0.3 : mid ? w * 0.2 : w * 0.12, big ? 6 : 3);
      if (big) {
        /* chiffres en retrait du bord droit : le coulisseau du curseur ne les cache jamais */
        g.font = `${Math.round(w * 0.27)}px "Lilita One"`;
        g.textAlign = 'right';
        g.textBaseline = 'middle';
        g.fillText(`${Math.floor(cm / 100)},${String(cm % 100).padStart(2, '0')}`, w * 0.84, y);
      }
    }
  };
  return (
    <group position={position}>
      <TexPlane w={0.24} h={0.5} draw={draw} k="toiseP6" glow={0.12} />
    </group>
  );
};

/* Plan texturé mat (peu lumineux) : toise, affiches. */
export const TexPlane: React.FC<{ w: number; h: number; draw: Draw; k: string; glow?: number; res?: number }> = ({ w, h, draw, k, glow = 0, res = 512 }) => {
  const H = Math.round((res * h) / w);
  const tex = useTex(res, H, draw, k);
  const m = React.useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: glow }), [tex, glow]);
  return <mesh geometry={G.plane} material={m} scale={[w, h, 1]} userData={{ noShadow: true }} />;
};

/* Plat à gratin brûlé + fumée (P4–P5). La fumée : volutes grises translucides qui montent et s'élargissent. */
const SMOKE = new THREE.MeshStandardMaterial({ color: '#cfc8d8', roughness: 1, transparent: true, opacity: 0.42, depthWrite: false });
const Gratin: React.FC<{ position: V3; t: number; rotY?: number; s?: number }> = ({ position, t, rotY = 0, s = 1 }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={G.rbox} material={mat('#fbf8f2', { rough: 0.3 })} scale={[0.32, 0.07, 0.22]} />
    <mesh geometry={G.rboxSoft} material={mat('#3a2418', { rough: 0.95 })} position={[0, 0.03, 0]} scale={[0.28, 0.03, 0.18]} />
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={i} geometry={G.sphereLo} material={mat(i % 3 ? '#1c120c' : '#5a3a22', { rough: 1 })} position={[(hash(i) - 0.5) * 0.24, 0.045, (hash(i + 9) - 0.5) * 0.14]} scale={[0.028, 0.012, 0.022]} />
    ))}
    {Array.from({ length: 9 }, (_, i) => {
      const ph = (t * 0.75 + i / 9) % 1;
      const r = (0.016 + 0.05 * ph) * Math.sin(Math.PI * Math.min(1, ph * 1.15));
      return (
        <mesh
          key={`s${i}`}
          geometry={G.sphereLo}
          material={SMOKE}
          position={[(hash(i * 3) - 0.5) * 0.16 + 0.03 * Math.sin(ph * 7 + i), 0.06 + ph * 0.34, (hash(i * 5) - 0.5) * 0.1]}
          scale={[r, r * 1.25, r]}
          userData={{ noShadow: true }}
        />
      );
    })}
  </group>
);

/* Bureau (P10–P13) : plateau, pieds, écran, clavier, tapis de souris, souris, tasse. */
const DeskSet: React.FC<{ screen: Draw; k: string; mouseAt?: V3; mouseRot?: number; click?: number; press?: (c: string) => number }> = ({ screen, k, mouseAt = [0.36, 0.765, 0.18], mouseRot = 0, click = 0, press }) => (
  <group>
    <mesh geometry={G.rbox} material={mat('#f4c99a')} position={[0, 0.735, 0]} scale={[1.5, 0.05, 0.8]} />
    {[-0.68, 0.68].map((x) => (
      <mesh key={x} geometry={G.rbox} material={mat('#e2b07f')} position={[x, 0.36, 0]} scale={[0.06, 0.72, 0.7]} />
    ))}
    <Monitor w={0.62} draw={screen} k={k} position={[0, 0.76, -0.22]} />
    <Keyboard w={0.44} position={[-0.06, 0.76, 0.12]} press={press} />
    <mesh geometry={G.rboxSoft} material={mat('#7fe0c4')} position={[0.36, 0.762, 0.16]} scale={[0.24, 0.006, 0.2]} />
    <Mouse L={0.11} position={mouseAt} rotY={mouseRot} click={click} />
    <KP file="cup-coffee" size={0.1} position={[-0.52, 0.76, -0.05]} />
    <mesh geometry={G.rbox} material={mat('#ffd166')} position={[0.52, 0.775, -0.18]} scale={[0.16, 0.03, 0.22]} />
  </group>
);

/* Écran « conditions d'utilisation », pensé pour un cadre vertical : grosse case à cocher et libellé sur deux lignes
 * au centre, bouton dessous ; curseur animé (coordonnées en fractions de l'écran). */
const tosScreen = (cursor: [number, number], checked: number, scroll: number): Draw => (g, w, h) => {
  g.fillStyle = '#eef0ff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5b6cff';
  g.fillRect(0, 0, w, h * 0.13);
  g.fillStyle = '#ffffff';
  /* titre réduit pour tenir dans la partie visible de l'écran (le plan 10 ne montre que ~60 % de sa largeur) */
  let px = Math.round(h * 0.075);
  g.font = `${px}px "Lilita One"`;
  while (px > 10 && g.measureText("CONDITIONS D'UTILISATION").width > w * 0.44) {
    px -= 2;
    g.font = `${px}px "Lilita One"`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText("CONDITIONS D'UTILISATION", w * 0.5, h * 0.07);
  /* le texte interminable, qui défile */
  g.fillStyle = '#ffffff';
  rr(g, w * 0.2, h * 0.17, w * 0.6, h * 0.36, 14);
  g.fill();
  g.save();
  g.beginPath();
  g.rect(w * 0.2, h * 0.17, w * 0.6, h * 0.36);
  g.clip();
  for (let i = 0; i < 60; i++) {
    const y = h * 0.2 + i * h * 0.032 - scroll * h * 0.9;
    g.fillStyle = i % 7 === 0 ? '#8a8fb0' : '#c4c8de';
    g.fillRect(w * 0.23, y, w * (0.32 + 0.22 * hash(i)), h * 0.012);
  }
  g.restore();
  /* case à cocher + libellé sur deux lignes */
  const bs = h * 0.1;
  const bx = w * 0.27;
  const by = h * 0.6;
  g.fillStyle = '#ffffff';
  rr(g, bx, by, bs, bs, 10);
  g.fill();
  g.strokeStyle = '#191427';
  g.lineWidth = 7;
  g.stroke();
  if (checked > 0) {
    g.strokeStyle = '#22c55e';
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(bx + bs * 0.18, by + bs * 0.52);
    g.lineTo(bx + bs * 0.42, by + bs * 0.78);
    g.lineTo(bx + bs * (0.42 + 0.48 * checked), by + bs * (0.78 - 0.66 * checked));
    g.stroke();
  }
  g.fillStyle = '#191427';
  g.font = `600 ${Math.round(h * 0.058)}px "Fredoka"`;
  g.textAlign = 'left';
  g.fillText("J'ai lu les conditions", bx + bs * 1.3, by + bs * 0.24);
  g.fillText("d'utilisation", bx + bs * 1.3, by + bs * 0.84);
  g.fillStyle = checked > 0 ? '#22c55e' : '#b9bdd6';
  rr(g, w * 0.35, h * 0.82, w * 0.3, h * 0.1, 16);
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = `${Math.round(h * 0.055)}px "Lilita One"`;
  g.textAlign = 'center';
  g.fillText('ACCEPTER', w * 0.5, h * 0.872);
  /* curseur (flèche) */
  const [cx, cy] = [cursor[0] * w, cursor[1] * h];
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#191427';
  g.lineWidth = 4;
  g.lineJoin = 'miter';
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx, cy + h * 0.1);
  g.lineTo(cx + h * 0.025, cy + h * 0.075);
  g.lineTo(cx + h * 0.045, cy + h * 0.115);
  g.lineTo(cx + h * 0.06, cy + h * 0.108);
  g.lineTo(cx + h * 0.04, cy + h * 0.07);
  g.lineTo(cx + h * 0.075, cy + h * 0.07);
  g.closePath();
  g.fill();
  g.stroke();
};
const TOS_DONE = tosScreen([0.31, 0.66], 1, 0.3);

/* Lit (P7) : cadre, matelas, oreiller ; la couette est posée par le plan. */
const Bed: React.FC = () => (
  <group>
    <mesh geometry={G.rbox} material={mat('#f4c99a')} position={[0, 0.2, 0]} scale={[1.05, 0.3, 2.1]} />
    <mesh geometry={G.rbox} material={mat('#f4c99a')} position={[0, 0.55, -1.05]} scale={[1.08, 1.0, 0.08]} />
    <mesh geometry={G.rboxSoft} material={mat('#fbf8f2')} position={[0, 0.42, 0]} scale={[0.98, 0.16, 2.0]} />
    <mesh geometry={G.rboxSoft} material={mat('#fff6e0')} position={[0, 0.55, -0.78]} scale={[0.62, 0.14, 0.36]} />
  </group>
);

/* Réveil (P7) : « 9:47 ». */
const Clock: React.FC<{ position: V3; rotY?: number }> = ({ position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh geometry={G.rbox} material={mat('#ff6f91')} position={[0, 0.06, 0]} scale={[0.17, 0.12, 0.08]} />
    <Label lines={['9:47']} w={0.13} h={0.07} position={[0, 0.065, 0.041]} bg="#191427" fg="#ff5b4d" glow={0.9} />
  </group>
);

/* ----------------------------------------------------------------- plans -- */

/* P1 · Gros plan bouche : « Promis. » (le noir puis le flash sont dans la couche 2D). */
const P1 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const m = mouthOf(1.78, HOOK);
  const smile = mix(0.35, 0.95, ease.out(win(t, tle(st, 'k1'), tle(st, 'k1') + 0.25)));
  let cam = camAB(st.u, aim(m, 0.34, 0.12, 0.02, 30, 0.52), aim(m, 0.27, 0.04, 0.0, 30, 0.52), ease.out);
  cam = snap(cam, t, 0.1);
  return scene({
    cam,
    focus: m,
    range: 0.06,
    bokeh: 3,
    bg: '#ffd6e8',
    light: { center: m, size: 0.6, dir: [-0.5, 0.9, 1], key: 2.2, fill: 1.1 },
    node: (
      <group>
        <Wall color="#ffd6e8" w={6} h={4} position={[0, 0, -1.5]} />
        <Person st={st} t={t} line="k1" size={1.78} look={HOOK} pose={{ smile, yaw: 0.05, brows: 0.15 }} rate={11} />
      </group>
    ),
  });
};

/* P2 · Pouf : il rétrécit jusqu'à la taille d'une canette ; la caméra suit sa descente. */
const P2 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = 0.1;
  const S1 = 0.12;
  const k = ease.inOut(win(t, 0.12, 0.8));
  const hd = head(mix(1.78, S1, ease.out(win(t, t0, t0 + 0.3))), HOOK);
  const subject: V3 = [0, hd[1], 0.02];
  let cam = aim(subject, mix(1.15, 0.52, k), mix(0.12, 0.14, k), mix(0.05, 0.2, k), mix(34, 32, k), mix(0.44, 0.5, k));
  cam = handheld(cam, t, 0.004);
  const look = win(t, 0.75, 1.0);
  return scene({
    cam,
    focus: subject,
    range: mix(0.5, 0.08, k),
    bokeh: 4,
    bg: '#cfe0ff',
    light: { center: [0, 0.5, 0], size: 2.2 },
    node: (
      <group>
        <ShopFront />
        <Liar st={st} t={t} t0={t0} size={1.78} s1={S1} look={HOOK} puff={0.28} pose={{ smile: 0.5 * (1 - win(t, t0, t0 + 0.1)), yaw: 0.45 * look * Math.sin(t * 6), pitch: -0.25 * win(t, 0.5, 0.8), gaze: [0, 0.3 * win(t, 0.5, 0.8)] }} />
        <KP file="soda-can" size={0.12} position={[-0.066, 0, -0.035]} />
      </group>
    ),
  });
};

/* P3 · Devant le café : des gens de toutes les tailles passent ; à la terrasse, un monsieur grand comme une tasse.
 * Plan large sur la foule, puis la caméra plonge vers la table. */
export const P3_PEOPLE: { x: number; z: number; s: number; dir: number; seed: number }[] = [
  { x: -0.95, z: -0.55, s: 1.8, dir: 1, seed: 21 },
  { x: 0.85, z: -0.2, s: 1.62, dir: -1, seed: 22 },
  { x: -0.35, z: 0.2, s: 1.15, dir: 1, seed: 23 },
  { x: 0.55, z: 0.5, s: 0.72, dir: -1, seed: 24 },
  { x: -0.7, z: 0.78, s: 0.4, dir: 1, seed: 25 },
  { x: 0.18, z: 1.0, s: 0.22, dir: -1, seed: 26 },
];
export const TABLE: V3 = [0.42, 0, 1.75];
const P3 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const top = TABLE[1] + 0.74;
  const tiny: V3 = [TABLE[0] - 0.02, top, TABLE[2] + 0.05];
  const th = head(0.11, extra(31), tiny);
  const k = ease.inOut(st.u);
  const cam = snap(camAB(st.u, aim([0, 0.75, 0.1], 5.2, 0.12, 0.3, 38, 0.6), aim(th, 0.88, 0.28, 0.26, 34, 0.56)), t, 0.06);
  return scene({
    cam,
    focus: [mix(0, th[0], k), mix(0.8, th[1], k), mix(0.1, th[2], k)],
    range: mix(1.6, 0.35, k),
    bokeh: 4,
    bg: '#cfe0ff',
    light: { center: [0, 0.6, 0.5], size: 2.6 },
    node: (
      <group>
        <ShopFront />
        {P3_PEOPLE.map((p, i) => {
          const x = p.x + p.dir * t * 0.5 * Math.min(p.s, 1.1);
          const walk = t * 1.1 * Math.min(1.6, 1.1 / Math.max(p.s, 0.45)) + p.seed * 0.37;
          return <Person key={i} t={t} seed={p.seed} size={p.s} look={extra(p.seed)} position={[x, 0, p.z]} rotY={p.dir * (Math.PI / 2 - 0.45)} pose={{ walk, smile: 0.4 }} lite={p.s < 0.5} />;
        })}
        {/* terrasse : table ronde, deux tasses, un monsieur grand comme elles qui fait coucou */}
        <group position={TABLE}>
          <mesh geometry={G.cyl} material={mat('#fbf8f2')} position={[0, 0.725, 0]} scale={[0.34, 0.03, 0.34]} />
          <mesh geometry={G.cylLo} material={mat('#3a3647')} position={[0, 0.36, 0]} scale={[0.03, 0.72, 0.03]} />
          <mesh geometry={G.cylLo} material={mat('#3a3647')} position={[0, 0.01, 0]} scale={[0.2, 0.02, 0.2]} />
        </group>
        <KP file="cup-coffee" size={0.1} position={[TABLE[0] - 0.13, top, TABLE[2] + 0.02]} />
        <KP file="cup-coffee" size={0.1} position={[TABLE[0] + 0.11, top, TABLE[2] - 0.06]} />
        <Person t={t} seed={31} size={0.11} look={extra(31)} position={tiny} rotY={0.35} pose={{ rHand: [0.28 + 0.05 * Math.sin(t * 14), 1.66, 0.1], rPalm: 1.2, rFist: 0, smile: 0.9, brows: 0.3 }} />
      </group>
    ),
  });
};

/* P4 · Cuisine : Léa sert son gratin brûlé à Kévin : « Tadaa ! » */
const LEA_AT: V3 = [-0.32, 0, -1.15];
const KEV_AT: V3 = [0.34, 0, -1.3];
/* Dans le plan large, Kévin se rapproche de Léa (en vertical, à 0,66 m d'écart, son visage passait sous les icônes). */
const KEV4: V3 = [0.16, 0, -1.42];
const P4 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const hl = head(1.66, LEA, LEA_AT);
  const hk = head(1.78, KEVIN, KEV4);
  const mid: V3 = [(hl[0] + hk[0]) / 2, (hl[1] + hk[1]) / 2, (hl[2] + hk[2]) / 2];
  const lift = pop(t, 0.05, 0.3, ease.back);
  const cam = snap(camAB(st.u, aim(mid, 3.0, -0.12, 0.08, 40, 0.42), aim(mid, 2.7, -0.06, 0.06, 40, 0.42)), t, 0.08);
  const dish: V3 = [LEA_AT[0] + 0.24, 1.02 + 0.06 * lift, LEA_AT[2] + 0.28];
  return scene({
    cam,
    focus: mid,
    range: 0.9,
    bokeh: 4,
    bg: '#ffd6e8',
    light: { center: [0, 1, -1.2], size: 2.6 },
    marks: { lea: hl, kevin: hk, kevinCrane: [hk[0], hk[1] + 0.15, hk[2]] },
    node: (
      <group>
        <Kitchen />
        <Person st={st} t={t} line="l1" seed={2} size={1.66} look={LEA} position={LEA_AT} rotY={0.55} pose={{ smile: 1.1, brows: 0.5, lHand: [-0.1, 1.0 + 0.06 * lift, 0.36], rHand: [0.16, 1.0 + 0.06 * lift, 0.36], lFist: 0.5, rFist: 0.5, yaw: -0.25, gaze: [0.3, -0.1] }} />
        <Person t={t} seed={3} size={1.78} look={KEVIN} position={KEV4} rotY={-0.5} pose={{ smile: mix(0.6, 0.1, win(t, 0.4, 0.9)), worry: win(t, 0.5, 0.9) * 0.6, pitch: 0.15, gaze: [-0.2, -0.35] }} />
        <Gratin position={dish} t={t} rotY={0.55} />
      </group>
    ),
  });
};

/* P5 · Kévin goûte : grimace cachée (fourchette en bouche), puis grand sourire forcé quand Léa le regarde. */
const FORK = (
  <group rotation={[0.25, 0, -0.35]}>
    <mesh geometry={G.cylLo} material={mat('#d9dbe6', { metal: 0.5, rough: 0.3 })} position={[0, 0.08, 0]} scale={[0.006, 0.16, 0.004]} />
    <mesh geometry={G.box} material={mat('#d9dbe6', { metal: 0.5, rough: 0.3 })} position={[0, 0.17, 0]} scale={[0.024, 0.045, 0.004]} />
    <mesh geometry={G.sphereLo} material={mat('#3a2418', { rough: 1 })} position={[0, 0.19, 0.005]} scale={[0.015, 0.012, 0.01]} />
  </group>
);
const P5 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const hk = head(1.78, KEVIN, KEV_AT, -0.45);
  const grim = win(t, 0.06, 0.2) * (1 - win(t, 0.56, 0.68));
  const fake = win(t, 0.6, 0.74);
  const cam = snap(camAB(st.u, aim(hk, 1.2, -0.62, 0.02, 30, 0.52), aim(hk, 1.05, -0.5, 0.03, 30, 0.52)), t, 0.07);
  return scene({
    cam,
    focus: hk,
    range: 0.25,
    bokeh: 4,
    bg: '#ffd6e8',
    light: { center: hk, size: 1.4 },
    node: (
      <group>
        <Kitchen />
        <Person
          t={t}
          seed={3}
          size={1.78}
          look={KEVIN}
          position={KEV_AT}
          rotY={-0.45}
          pose={{
            smile: mix(mix(0.1, -1, grim), 1.25, fake),
            worry: 0.8 * grim,
            brows: -0.8 * grim + 0.5 * fake,
            blink: 0.55 * grim,
            mouth: 0.12 * grim,
            rHand: [0.16, 1.18, 0.3],
            rFist: 0.8,
            yaw: -0.3 * fake,
            gaze: [-0.5 * fake, 0],
          }}
          handR={FORK}
        />
        <Person t={t} seed={2} size={1.66} look={LEA} position={LEA_AT} rotY={0.55} pose={{ smile: 1, lHand: [-0.1, 1.0, 0.36], rHand: [0.16, 1.0, 0.36], lFist: 0.5, rFist: 0.5 }} />
        <Gratin position={[LEA_AT[0] + 0.24, 1.02, LEA_AT[2] + 0.28]} t={t} rotY={0.55} />
      </group>
    ),
  });
};

/* P6 · « J'adore. » (pouce levé) → pouf : il perd 10 cm, bien lisible sur la toise juste à côté de sa tête. */
const P6 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = tle(st, 'k2') + 0.04;
  /* dos au mur, toise juste à côté de sa tête ; le curseur rouge de la toise repose sur son crâne : poussé quand
   * la tête s'étire, il retombe en chute libre sur la tête rapetissée (1,78 → 1,68). */
  const at: V3 = [0, 0, -0.36];
  const hk = head(1.78, KEVIN, at);
  /* étirement d'anticipation réduit à 6 % (au lieu de 18 %) et écrasement / rebond du pouf à 45 % : le curseur
   * saute un peu puis retombe sur la tête, sans s'envoler dans les sous-titres */
  const sqFix = (tau: number) => {
    if (tau <= t0) {
      const e = ease.sine(win(tau, t0 - 0.08, t0));
      return (1 + 0.06 * e) / (1 + 0.18 * e);
    }
    const q = shrink(tau, t0, 1.78, 1.68).sq;
    return (1 + 0.45 * (q - 1)) / q;
  };
  const skull = (tau: number) => {
    const sh = shrink(tau, t0, 1.78, 1.68);
    const sq = sh.sq * sqFix(tau);
    return head(sh.s, KEVIN, at, 0, { sq })[1] + headR(sh.s, KEVIN) * sq + 0.012;
  };
  let barY = skull(t);
  for (let i = 1; i <= 60; i++) {
    const d = i / 120;
    barY = Math.max(barY, skull(t - d) - 4.9 * d * d);
  }
  const TX = -0.27;
  const cam = snap(camAB(st.u, aim([-0.06, hk[1], at[2]], 2.25, 0.1, 0.04, 34, 0.47), aim([-0.06, hk[1] - 0.04, at[2]], 2.0, 0.04, 0.03, 34, 0.47)), t, 0.07);
  return scene({
    cam: punch(cam, t, t0, 0.05),
    focus: hk,
    range: 0.6,
    bokeh: 4,
    bg: '#ffd6e8',
    light: { center: [0, 1.2, 0], size: 2 },
    marks: { kevin: hk, crane: [0, barY, hk[2]], barreG: [TX + 0.13, barY, -0.36], barreD: [0.07, barY, -0.36], toise190: [TX, 1.9, -0.452], toise150: [TX, 1.5, -0.452], pouce: [-0.13, 1.36, -0.02] },
    node: (
      <group>
        <Floor color="#fff1d6" size={20} />
        <Wall color="#ffd6e8" w={8} h={3.2} position={[0, 0, -0.5]} />
        <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, 0.05, -0.44]} scale={[8, 0.1, 0.03]} />
        <group position={[TX, 1.7, -0.452]}>
          <Toise position={[0, 0, 0]} />
        </group>
        {/* curseur de la toise : coulisseau sur le bord de la toise + planchette posée sur le crâne */}
        <mesh geometry={G.rbox} material={mat('#ff3347', { rough: 0.5 })} position={[TX + 0.125, barY + 0.012, -0.435]} scale={[0.03, 0.05, 0.04]} />
        <mesh geometry={G.rbox} material={mat('#ff3347', { rough: 0.5 })} position={[(TX + 0.13 + 0.07) / 2, barY + 0.009, -0.355]} scale={[0.07 - (TX + 0.13), 0.018, 0.16]} />
        <mesh geometry={G.rbox} material={mat('#7fe0c4')} position={[-1.2, 0.45, -0.2]} scale={[1.2, 0.9, 0.55]} />
        <WindowView w={0.8} h={0.7} position={[-1.3, 1.7, -0.44]} />
        <Liar st={st} t={t} t0={t0} size={1.78} s1={1.68} line="k2" seed={3} look={KEVIN} position={at} pose={{ sq: sqFix(t), smile: 1.1 * (1 - win(t, t0, t0 + 0.15)), lHand: [-0.13, 1.24, 0.34], lThumb: true, lFist: 1, lPalm: 0, brows: 0.3 }} puff={0.55} rate={10} />
      </group>
    ),
  });
};

/* P7 · Au lit à 9 h 47 : « J'suis en route ! » au téléphone → pouf sous la couette. Vue de dessus qui tourne
 * lentement ; la tête reste sur l'oreiller, c'est le corps qui raccourcit sous la couette. */
const BED: V3 = [0, 0, -1.2];
/* Écran du téléphone : appel en cours avec le patron, l'heure en grand (9:47 = il est en retard). */
const TEL: Draw = (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#3a2f8f');
  gr.addColorStop(1, '#16123a');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  /* l'heure et le nom en haut : les doigts tiennent le bas du téléphone */
  g.fillStyle = '#ffffff';
  g.font = `${Math.round(w * 0.32)}px "Lilita One"`;
  g.fillText('9:47', w / 2, h * 0.12);
  g.font = `${Math.round(w * 0.2)}px "Lilita One"`;
  g.fillText('PATRON', w / 2, h * 0.27);
  g.fillStyle = '#7ff0b8';
  g.font = `${Math.round(w * 0.1)}px "Lilita One"`;
  g.fillText('APPEL EN COURS', w / 2, h * 0.36);
  g.fillStyle = '#ffc21f';
  g.beginPath();
  g.arc(w / 2, h * 0.55, w * 0.15, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#16123a';
  g.font = `${Math.round(w * 0.18)}px "Lilita One"`;
  g.fillText('P', w / 2, h * 0.555);
  /* bouton rouge « raccrocher » et deux boutons gris */
  g.fillStyle = '#5a4fb0';
  for (const x of [0.2, 0.8]) {
    g.beginPath();
    g.arc(w * x, h * 0.84, w * 0.09, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#ff3b4f';
  g.beginPath();
  g.arc(w / 2, h * 0.84, w * 0.13, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#ffffff';
  g.lineWidth = w * 0.04;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(w / 2, h * 0.865, w * 0.07, Math.PI * 1.15, Math.PI * 1.85);
  g.stroke();
};
const P7 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = tle(st, 'k3') + 0.03;
  const sh = shrink(t, t0, 1.68, 1.58);
  const hy = head(sh.s, KEVIN_PJ, [0, 0, 0], 0, { sq: sh.sq })[1];
  const zHead = BED[2] - 0.7;
  const feet = zHead + hy;
  const kk = sh.s / 1.68;
  /* repère du corps couché (échelle du personnage, étirement du pouf compris) */
  const kb = headR(sh.s, KEVIN_PJ) / (0.112 * HEAD_SCALE);
  const xz = 1 / Math.sqrt(Math.max(sh.sq, 0.2));
  const phone: V3 = [0.04 * kb * xz, 1.36 * kb * sh.sq, 0.2 * kb * xz];
  const zc = zHead + 0.06;
  const D = mix(1.42, 1.26, ease.inOut(st.u));
  const cam = snap({ pos: [0.02, 0.66 + D, zc + 0.04], target: [0, 0.66, zc], fov: 42, roll: mix(-0.14, 0.1, st.u) }, t, 0.07);
  const d0 = zHead + 0.3;
  const d1 = feet + 0.12;
  return scene({
    cam: punch(cam, t, t0, 0.05),
    focus: [0, 0.68, zHead],
    range: 0.3,
    bokeh: 3,
    bg: '#bfe3ff',
    marks: { tete: [0, 0.68, zHead], tel: [phone[0], 0.66 + phone[2], feet - phone[1]], telHaut: [phone[0], 0.66 + phone[2], feet - phone[1] - 0.075], telBas: [phone[0], 0.66 + phone[2], feet - phone[1] + 0.075] },
    light: { center: [0, 0.6, zHead + 0.4], size: 1.4, dir: [0.5, 1, 0.5] },
    node: (
      <group>
        <Room w={6} d={5} h={3} floor="#e8d9ff" wall="#bfe3ff" side={-1} wall2="#cdeaff" />
        <group position={BED}>
          <Bed />
        </group>
        <group position={[0, 0.66, feet]} rotation={[-Math.PI / 2, 0, 0]}>
          <Liar
            st={st}
            t={t}
            t0={t0}
            size={1.68}
            s1={1.58}
            line="k3"
            seed={4}
            look={KEVIN_PJ}
            pose={{ rHand: [0.05, 1.295, 0.1], rFist: 0.75, smile: 0.7, gaze: [0.08, -0.35], brows: 0.3 }}
            puff={0.3}
          />
          {/* téléphone (7 × 15 cm, coque corail) tenu à plat au-dessus de la poitrine, écran tourné vers lui et
           * vers la caméra : lisible de dessus (de profil contre l'oreille, il ressemblait à un stylo) */}
          <Phone h={0.15} draw={TEL} k="telP7b" color="#ff6f61" position={phone} rotation={[-0.4, 0, 0.12]} />
        </group>
        {/* couette (des aisselles aux pieds) qui se dégonfle avec lui, revers blanc */}
        <mesh geometry={G.rboxSoft} material={mat('#ffb38a')} position={[0, 0.68, (d0 + d1) / 2]} scale={[1.0, 0.22 * kk, d1 - d0]} />
        <mesh geometry={G.rboxSoft} material={mat('#fbf8f2')} position={[0, 0.69 + 0.01 * kk, d0 + 0.05]} scale={[1.02, 0.2 * kk, 0.12]} />
      </group>
    ),
  });
};

/* P8 · L'enfant aux miettes de cookie : « C'est pas moi. » → pouf ; la caméra plonge vers lui, minuscule, à côté
 * d'un cookie tombé par terre. */
const JAR_GLASS = new THREE.MeshStandardMaterial({ color: '#e6f6ff', roughness: 0.12, transparent: true, opacity: 0.3, depthWrite: false });
const P8 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = tle(st, 'c1') + 0.04;
  const at: V3 = [0.1, 0, -1.6];
  const S1 = 0.1;
  const hc = head(1.12, KID, at);
  const tinyHead = head(S1, KID, at);
  const down = ease.inOut(win(t, t0 + 0.05, t0 + 0.3));
  /* vue d'adulte en plongée : on voit sa petite taille, le plan de travail et le bocal ouvert au-dessus de lui */
  const cam = snap(camAB(down, aim(hc, 1.7, 0.3, 0.3, 38, 0.47), aim(tinyHead, 0.72, 0.32, 0.3, 34, 0.52), (x) => x), t, 0.08);
  return scene({
    cam: punch(cam, t, t0, 0.05),
    focus: down > 0.5 ? tinyHead : hc,
    range: mix(0.5, 0.12, down),
    bokeh: 4,
    bg: '#ffd6e8',
    light: { center: at, size: 2 },
    marks: { enfant: hc, pieds: [at[0], 0.05, at[2]], bocal: [-0.5, 1.0, -2.4], cookieSol: [0.17, 0.02, -1.54], mini: tinyHead },
    node: (
      <group>
        <Kitchen />
        {/* bocal à cookies en verre, ouvert sur le plan de travail : cookies visibles dedans, étiquette, couvercle à côté */}
        <group position={[-0.5, 0.82, -2.4]}>
          <KP file="cookie-chocolate" size={0.1} position={[0, 0.0, 0]} />
          <KP file="cookie-chocolate" size={0.1} position={[0.025, 0.035, 0.01]} rotY={0.6} />
          <KP file="cookie-chocolate" size={0.1} position={[-0.02, 0.07, -0.01]} rotY={1.4} />
          <mesh geometry={G.cyl} material={JAR_GLASS} position={[0, 0.13, 0]} scale={[0.12, 0.26, 0.12]} />
          <Label lines={['COOKIES']} w={0.13} h={0.05} position={[0, 0.2, 0.118]} bg="#ff8a8a" fg="#fbf8f2" />
          <mesh geometry={G.cyl} material={mat('#ff8a8a')} position={[0.22, 0.02, 0.06]} rotation={[0, 0, 0.3]} scale={[0.125, 0.04, 0.125]} />
        </group>
        <KP file="cookie-chocolate" size={0.08} position={[0.17, 0, -1.54]} />
        <Liar st={st} t={t} t0={t0} size={1.12} s1={S1} line="c1" seed={5} look={KID} position={at} puff={0.3} pose={{ lHand: [-0.12, 0.62, -0.16], rHand: [0.12, 0.62, -0.16], smile: 0.55, brows: 0.6, gaze: [0.05, 0.45], pitch: -0.22, yaw: 0.12 }} />
      </group>
    ),
  });
};

/* P9 · La mère le cherche (« Lucas ? ») : il dépasse de la poche de son tablier, à la poitrine, et fait coucou. */
const P9 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const at: V3 = [0, 0, -1.6];
  const hm = head(1.66, MOM, at);
  const pocket: V3 = [0.075, 1.2, at[2] + 0.17];
  const subject: V3 = [0.04, (hm[1] + pocket[1]) / 2 + 0.02, at[2]];
  const cam = snap(camAB(st.u, aim(subject, 1.85, -0.25, 0.03, 34, 0.58), aim(subject, 1.65, -0.15, 0.03, 34, 0.58)), t, 0.08);
  const peek = ease.back(win(t, 0.3, 0.6));
  return scene({
    cam,
    focus: [pocket[0], pocket[1] + 0.05, pocket[2]],
    range: 0.45,
    bokeh: 4,
    bg: '#ffd6e8',
    light: { center: [0, 1.2, -1.4], size: 1.6 },
    node: (
      <group>
        <Kitchen />
        <Person st={st} t={t} line="m1" seed={6} size={1.66} look={MOM} position={at} pose={{ yaw: 0.55 * Math.sin(t * 4.2), lHand: [-0.2, 1.0, 0.02], lPalm: 0.4, lFist: 0.1, rHand: [0.32, 1.16, 0.26], rPalm: 1.3, rFist: 0, brows: 0.6, worry: 0.4, gaze: [0.4 * Math.sin(t * 4.2), 0] }} />
        {/* bavette du tablier et sa poche : le petit en dépasse (tête et épaules) */}
        <mesh geometry={G.rbox} material={mat('#ffd166')} position={[0, 1.1, at[2] + 0.135]} scale={[0.3, 0.32, 0.02]} />
        <Person t={t} seed={7} size={0.13} look={KID} position={[pocket[0], pocket[1] - 0.1 + 0.03 * peek, pocket[2] - 0.004]} pose={{ smile: 0.9, lHand: [-0.2, 0.9, 0.25], rHand: [0.24 + 0.05 * Math.sin(t * 15), 1.45, 0.12], rPalm: 1.2, rFist: 0, gaze: [0, 0.1], yaw: 0.2 * Math.sin(t * 3) }} />
        <mesh geometry={G.rbox} material={mat('#ffc23d')} position={[pocket[0], pocket[1] - 0.045, pocket[2] + 0.014]} scale={[0.14, 0.1, 0.035]} />
      </group>
    ),
  });
};

/* P10 · L'écran : la case « J'ai lu les conditions d'utilisation », le curseur, le clic. */
const P10 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const clickT = 0.68;
  const mv = ease.inOut(win(t, 0.05, clickT - 0.05));
  const cursor: [number, number] = [mix(0.72, 0.31, mv), mix(0.95, 0.66, mv)];
  const checked = ease.out(win(t, clickT, clickT + 0.12));
  const scr = tosScreen(cursor, checked, t * 0.4);
  /* caméra remontée de 8 cm : l'en-tête de l'écran passe sous la zone des sous-titres (≈ 25–33 % de la hauteur) */
  const T: V3 = [0, 1.06, -0.2];
  const cam = snap(camAB(st.u, { pos: [0.06, 1.18, 0.8], target: T, fov: 34 }, { pos: [0.03, 1.17, 0.7], target: [0, 1.055, -0.2], fov: 34 }), t, 0.06);
  return scene({
    cam: punch(cam, t, clickT, 0.05),
    focus: [0, 0.98, -0.2],
    range: 0.15,
    bokeh: 3,
    bg: '#2a2f6b',
    light: { center: [0, 0.9, -0.1], size: 1, key: 1.4, hemi: 0.7, points: [{ at: [0, 1.05, 0.2], color: '#cfe0ff', i: 0.8, d: 2 }] },
    node: (
      <group>
        <Room w={5} d={4} h={2.8} floor="#3b3f7a" wall="#4a4f9a" side={0} />
        <DeskSet screen={scr} k={`tos${st.f}`} />
      </group>
    ),
  });
};

/* P11 · Pouf énorme : le garçon de l'ordinateur devient grand comme une fourmi ; la chaise vide tourne. */
const P11 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const t0 = 0.14;
  const at: V3 = [-0.05, 0, 0.62];
  const sh = shrink(t, t0, 1.75, 0.016, 0.3);
  /* De profil (côté droit, un peu devant) : on le voit assis, puis le nuage qui l'avale et la chaise vide qui tourne.
   * (Vu de dos, le dossier cachait tout le « pouf ».) */
  const cam = snap(camAB(st.u, aim([-0.05, 0.92, 0.62], 2.0, 1.72, 0.08, 40, 0.5), aim([-0.05, 0.8, 0.62], 1.75, 1.5, 0.16, 40, 0.5)), t, 0.08);
  const spin = 3.2 * ease.out(win(t, t0, t0 + 0.9));
  return scene({
    cam: shake(cam, t, t0, 0.03),
    focus: [-0.05, 0.85, 0.62],
    range: 0.8,
    bokeh: 4,
    bg: '#2a2f6b',
    marks: { tete: [at[0], 1.25, at[2]], siege: [at[0], 0.48, at[2] + 0.05], dossier: [at[0], 1.1, at[2] + 0.27] },
    light: { center: [0, 0.8, 0.2], size: 1.8, key: 1.8, points: [{ at: [0, 1.05, 0.2], color: '#cfe0ff', i: 0.8, d: 2 }] },
    node: (
      <group>
        <Room w={5} d={4} h={2.8} floor="#3b3f7a" wall="#4a4f9a" side={0} />
        <DeskSet screen={TOS_DONE} k="tos-ok" />
        {/* chaise de bureau (elle tourne après le pouf) */}
        <group position={[at[0], 0, at[2] + 0.05]} rotation={[0, spin, 0]}>
          <mesh geometry={G.rboxSoft} material={mat('#ff6f91')} position={[0, 0.48, 0]} scale={[0.48, 0.08, 0.46]} />
          <mesh geometry={G.rboxSoft} material={mat('#ff6f91')} position={[0, 0.85, 0.22]} scale={[0.46, 0.62, 0.07]} />
          <mesh geometry={G.cylLo} material={mat('#3a3647')} position={[0, 0.24, 0]} scale={[0.035, 0.44, 0.035]} />
          <mesh geometry={G.cylLo} material={mat('#3a3647')} position={[0, 0.04, 0]} scale={[0.3, 0.04, 0.3]} />
        </group>
        {sh.s > 0.05 ? <Human size={sh.s} look={TECH} position={[at[0], 0, at[2]]} rotY={Math.PI} pose={{ sit: 1, seat: 0.5, lHand: [-0.2, 0.78, 0.45], rHand: [0.25, 0.78, 0.5], sq: sh.sq, shock: win(t, 0, t0) }} /> : null}
        <Pouf t={t} t0={t0} at={[at[0], 0.05, at[2]]} size={1.75} big n={16} dur={0.9} seed={11} />
      </group>
    ),
  });
};

/* P12 · Minuscule, debout sur une touche du clavier, perdu : « Allô ? » */
const KB: V3 = [-0.06, 0.76, 0.12];
const keyPos = (r: number, c: number, w = 0.44): V3 => {
  const k = 1 / 12.4;
  return [KB[0] + (-0.5 + (0.6 + c + r * 0.35 + 0.5) * k) * w, KB[1] + 0.0425 * w, KB[2] + (-0.5 * (4.6 / 12.4) + (r + 1 + 0.5) * k) * w];
};
const P12 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const p = keyPos(1, 4); /* touche G */
  const s = 0.016;
  const hd: V3 = [p[0], p[1] + s * 0.9, p[2]];
  const cam = snap(camAB(st.u, { pos: [p[0] + 0.03, p[1] + 0.03, p[2] + 0.075], target: [hd[0], hd[1] + 0.002, hd[2]], fov: 34 }, { pos: [p[0] + 0.012, p[1] + 0.02, p[2] + 0.06], target: [hd[0], hd[1] + 0.002, hd[2]], fov: 34 }), t, 0.07);
  const call = win(t, tl(st, 'k4') - 0.1, tl(st, 'k4')) * (1 - win(t, tle(st, 'k4') + 0.15, tle(st, 'k4') + 0.3));
  return scene({
    cam,
    focus: hd,
    range: 0.012,
    bokeh: 5,
    bg: '#2a2f6b',
    light: { center: p, size: 0.12, key: 1.6, points: [{ at: [p[0], p[1] + 0.25, p[2] - 0.2], color: '#cfe0ff', i: 0.25, d: 1 }] },
    node: (
      <group>
        <DeskSet screen={TOS_DONE} k="tos-ok" />
        <Person st={st} t={t} line="k4" seed={12} size={s} look={TECH} position={p} rotY={0.2 + 0.6 * Math.sin(t * 2.5)} pose={{ lHand: mix(0, 1, call) > 0.5 ? [-0.06, 1.52, 0.16] : undefined, rHand: call > 0.5 ? [0.06, 1.52, 0.16] : undefined, brows: 0.6, worry: 0.5, shock: 0.3, gaze: [0.3 * Math.sin(t * 3), 0.1] }} />
      </group>
    ),
  });
};

/* P13 · Sur le tapis de souris, dos à la souris qui arrive derrière lui, énorme (clic !) : elle le pousse, il
 * vole vers nous en tournant : « Aïe aïe ! » (caméra dans l'axe du mouvement, elle recule avec lui). */
const P13 = (st: ShotTime): Scene3D => {
  const t = st.t;
  const hit = tl(st, 'k5') - 0.04;
  const s = 0.016;
  const pad: V3 = [0.33, 0.766, 0.16];
  const me: V3 = [pad[0] - 0.03, pad[1], pad[2] + 0.03];
  const fly = win(t, hit, hit + 0.42);
  const flyPos: V3 = [me[0] - 0.05 * ease.out(fly), me[1] + 0.02 * Math.sin(Math.PI * fly) + 0.0012 * fly, me[2] + 0.006 * fly];
  const mouseX = mix(pad[0] + 0.16, me[0] + 0.059, ease.in(win(t, 0.0, hit))) - 0.028 * ease.out(win(t, hit, hit + 0.3));
  const back = 0.05 * ease.out(fly);
  const tx = mix(me[0] + 0.02, flyPos[0] + 0.004, ease.inOut(fly));
  const cam = snap({ pos: [tx - 0.125 - back * 0.3, me[1] + mix(0.026, 0.034, fly), me[2] + 0.028], target: [tx, me[1] + mix(0.011, 0.004, fly), me[2]], fov: 38 }, t, 0.06);
  return scene({
    cam: shake(cam, t, hit, 0.002),
    focus: [flyPos[0], me[1] + 0.008, me[2]],
    range: 0.035,
    bokeh: 4,
    bg: '#2a2f6b',
    light: { center: me, size: 0.25, key: 1.6, points: [{ at: [0, 1.05, 0.2], color: '#cfe0ff', i: 0.5, d: 2 }] },
    node: (
      <group>
        <DeskSet screen={TOS_DONE} k="tos-ok" mouseAt={[mouseX, 0.765, me[2]]} mouseRot={Math.PI / 2} click={win(t, hit - 0.06, hit - 0.02) * (1 - win(t, hit + 0.04, hit + 0.1))} />
        <group position={flyPos} rotation={[0, 0, (Math.PI / 2) * ease.out(fly)]}>
          <Person st={st} t={t} line="k5" seed={13} size={s} look={TECH} position={[0, 0, 0]} rotY={-Math.PI / 2 + 0.35} pose={{ shock: fly > 0 ? 1 : 0.2, lHand: fly > 0 ? [-0.35, 1.5, 0.1] : undefined, rHand: fly > 0 ? [0.35, 1.5, 0.1] : undefined, brows: 0.5, gaze: [0.2, 0.1], yaw: fly > 0 ? 0 : 0.3 * Math.sin(t * 3) }} />
        </group>
      </group>
    ),
  });
};

export const SHOTS_A: Record<string, (s: ShotTime) => Scene3D> = { P1, P2, P3, P4, P5, P6, P7, P8, P9, P10, P11, P12, P13 };
