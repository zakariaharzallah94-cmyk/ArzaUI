import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { Clay } from './weather';

/*
 * Accessoires de « L'effet de cadrage » :
 *  - le pupitre à deux gros boutons (plaques « 90 % SURVIE » / « 10 % MORTALITÉ » écrites dans des textures) ;
 *  - le panneau tournant : une grille de 100 patients en relief (les « icon arrays » des médecins) dans un cadre qui
 *    pivote AUTOUR d'elle — face dorée « 90 % SURVIE », face noire « 10 % MORTALITÉ ». La grille ne bouge pas :
 *    seul le cadre change (et ce qu'il met en lumière : les 90 qui s'en sortent, ou les 10 qui n'y survivent pas).
 */

export const MINT = '#5ff2c8';
export const RED = '#ff4d6d';
const INK = '#1a1248';

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const useCanvasTex = (w: number, h: number, key: string, draw: (ctx: CanvasRenderingContext2D) => void) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d')!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

/** Texte centré qui tient dans maxW (la taille baisse si besoin). */
const fitText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, maxW: number) => {
  let s = size;
  ctx.font = `900 ${s}px Outfit, Inter, sans-serif`;
  while (ctx.measureText(text).width > maxW && s > 20) {
    s -= 4;
    ctx.font = `900 ${s}px Outfit, Inter, sans-serif`;
  }
  ctx.fillText(text, x, y);
};

/* -------------------------------------------------------------------------- */
/*  Plaques des boutons                                                         */
/* -------------------------------------------------------------------------- */

/** Plaque d'un bouton : gros pourcentage en haut, mot sur un bandeau de la couleur du bouton. */
export const usePlate = (big: string, word: string, color: string, wordInk: string) =>
  useCanvasTex(512, 336, `${big}|${word}`, (ctx) => {
    const W = 512;
    const H = 336;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#f4f1ff';
    roundRect(ctx, 0, 0, W, H, 40);
    ctx.fill();
    ctx.save();
    roundRect(ctx, 0, 0, W, H, 40);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(0, H - 118, W, 118);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    fitText(ctx, big, W / 2, 112, 178, W - 50);
    ctx.fillStyle = wordInk;
    fitText(ctx, word, W / 2, H - 56, 84, W - 44);
  });

/** Bandeau du cadre (une face) : fond doré « 90 % SURVIE » ou fond noir « 10 % MORTALITÉ ». */
export const useHeader = (text: string, kind: 'gold' | 'dark') =>
  useCanvasTex(1024, 224, `${text}|${kind}`, (ctx) => {
    const W = 1024;
    const H = 224;
    ctx.clearRect(0, 0, W, H);
    if (kind === 'gold') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#ffe7a0');
      g.addColorStop(1, '#f2b544');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = '#16111f';
    }
    roundRect(ctx, 0, 0, W, H, 34);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = kind === 'gold' ? '#c98a1c' : RED;
    roundRect(ctx, 12, 12, W - 24, H - 24, 26);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = kind === 'gold' ? INK : RED;
    fitText(ctx, text, W / 2, H / 2 + 6, 150, W - 90);
  });

/* -------------------------------------------------------------------------- */
/*  Le pupitre                                                                   */
/* -------------------------------------------------------------------------- */

export const CONSOLE = { w: 1.04, h: 0.98, d: 0.3, bx: 0.245 };

const ButtonMat: React.FC<{ color: string; glow: number }> = ({ color, glow }) => (
  // vernis rugueux (≥ 0,12) : un vernis très lisse près d'une lampe donne des pixels NaN (images noires, 04/12)
  <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.3} clearcoat={0.6} clearcoatRoughness={0.22} metalness={0} />
);

/**
 * Pupitre : origine au sol, face avant (plaques) vers +z, boutons sur le dessus à x = ±0,245.
 * press (0–1) enfonce un bouton ; glow (0–1) l'allume.
 */
export const Console: React.FC<{ pressL: number; pressR: number; glowL: number; glowR: number; plateL: THREE.Texture; plateR: THREE.Texture; dimR?: number }> = ({ pressL, pressR, glowL, glowR, plateL, plateR, dimR = 0 }) => {
  const { w, h, d, bx } = CONSOLE;
  const btn = (x: number, color: string, press: number, glow: number) => (
    <group position={[x, h, 0.0]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.122, 0.13, 0.04, 40]} />
        <Clay color={INK} rough={0.5} />
      </mesh>
      <mesh position={[0, 0.042 - 0.022 * press, 0]} scale={[1, 0.55 - 0.22 * press, 1]}>
        <sphereGeometry args={[0.1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <ButtonMat color={color} glow={0.22 + 0.65 * glow} />
      </mesh>
    </group>
  );
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.05} smoothness={4} position={[0, h / 2, 0]}>
        <Clay color="#eeeaff" rough={0.55} />
      </RoundedBox>
      {/* dessus sombre où les boutons brillent */}
      <RoundedBox args={[w - 0.05, 0.03, d - 0.05]} radius={0.012} smoothness={3} position={[0, h + 0.003, 0]}>
        <Clay color="#2a1f8a" rough={0.5} />
      </RoundedBox>
      {/* liseré lumineux en bas, aux couleurs des deux réponses */}
      <mesh position={[-w / 4, 0.06, d / 2 + 0.002]}>
        <boxGeometry args={[w / 2 - 0.08, 0.025, 0.004]} />
        <meshBasicMaterial color={MINT} toneMapped={false} />
      </mesh>
      <mesh position={[w / 4, 0.06, d / 2 + 0.002]}>
        <boxGeometry args={[w / 2 - 0.08, 0.025, 0.004]} />
        <meshBasicMaterial color={RED} toneMapped={false} />
      </mesh>
      {btn(-bx, MINT, pressL, glowL)}
      {btn(bx, RED, pressR, glowR)}
      {/* plaques : 4 mm devant la face avant (plan sur plan = invisible) */}
      {([[-bx, plateL, 0], [bx, plateR, dimR]] as const).map(([x, t, dim], i) => (
        <mesh key={i} position={[x, h - 0.17, d / 2 + 0.004]}>
          <planeGeometry args={[0.44, 0.289]} />
          {/* albédo un peu assombri + émissif faible : sinon la lumière de face délave les chiffres */}
          <meshStandardMaterial map={t} color={new THREE.Color('#dedbe9').lerp(new THREE.Color('#77738f'), dim)} roughness={0.75} metalness={0} emissive="#ffffff" emissiveMap={t} emissiveIntensity={0.08 * (1 - dim)} />
        </mesh>
      ))}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le panneau tournant : 100 patients dans un cadre                               */
/* -------------------------------------------------------------------------- */

export const BOARD = { w: 1.02, h: 1.08, bar: 0.08, depth: 0.075, panelW: 0.84, panelH: 0.9, headerH: 0.21 };
const COLS = 10;
const ROWS = 10;
const DX = 0.072;
const DY = 0.078;
const ICON_Z = 0.016;

const C_NEUTRAL = new THREE.Color('#cfc9f2');
const C_SURV = new THREE.Color(MINT);
const C_SURV_DIM = new THREE.Color('#3c8f88');
const C_LOST_DIM = new THREE.Color('#5f5a92');
const C_LOST = new THREE.Color(RED);

/** Les 10 « perdus » : la dernière rangée (groupés, comme sur les vrais pictogrammes de risque). */
export const isLost = (i: number) => Math.floor(i / COLS) === ROWS - 1;

const FrameGold: React.FC = () => (
  <meshPhysicalMaterial color="#f2b544" emissive="#f2b544" emissiveIntensity={0.1} metalness={0.8} roughness={0.3} clearcoat={0.5} clearcoatRoughness={0.2} />
);
const FrameDark: React.FC = () => <meshPhysicalMaterial color="#17121f" roughness={0.45} metalness={0.2} clearcoat={0.4} clearcoatRoughness={0.25} />;

/** Une barre du cadre = moitié avant dorée + moitié arrière noire (le cadre tourne : on voit l'une ou l'autre). */
const Bar: React.FC<{ x: number; y: number; bw: number; bh: number; half: number }> = ({ x, y, bw, bh, half }) => (
  <group position={[x, y, 0]}>
    <RoundedBox args={[bw, bh, half]} radius={0.012} smoothness={3} position={[0, 0, half / 2]}>
      <FrameGold />
    </RoundedBox>
    <RoundedBox args={[bw, bh, half]} radius={0.012} smoothness={3} position={[0, 0, -half / 2]}>
      <FrameDark />
    </RoundedBox>
  </group>
);

/**
 * Panneau suspendu à un câble (il tombe du plafond) : origine au centre de la grille. spin = angle du cadre autour du
 * câble (0 : face dorée vers +z, π : face noire). lit (0–1) : les 90 s'allument en menthe (vague de haut en bas) ;
 * lost (0–1) : les 10 de la dernière rangée passent au rouge et les 90 s'atténuent. Le bandeau (cartel) est SOUS le
 * cadre : il reste loin des sous-titres.
 */
export const IconBoard: React.FC<{ spin: number; lit: number; lost: number; appear: number; f: number; headerA: THREE.Texture; headerB: THREE.Texture }> = ({ spin, lit, lost, appear, f, headerA, headerB }) => {
  const { heads, bodies } = useMemo(() => {
    const n = COLS * ROWS;
    const hg = new THREE.SphereGeometry(0.0175, 20, 14);
    const bg = new THREE.SphereGeometry(0.027, 22, 14);
    const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ffffff') });
    const h = new THREE.InstancedMesh(hg, mat, n);
    const b = new THREE.InstancedMesh(bg, mat, n);
    h.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    b.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    h.castShadow = true;
    b.castShadow = true;
    h.frustumCulled = false;
    b.frustumCulled = false;
    return { heads: h, bodies: b };
  }, []);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < COLS * ROWS; i++) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const x = (col - (COLS - 1) / 2) * DX;
    const y = ((ROWS - 1) / 2 - row) * DY;
    const lostOne = isLost(i);
    // vague : les rangées du haut d'abord
    const wave = (k: number) => Math.min(Math.max(k * 1.6 - (row / (ROWS - 1)) * 0.6, 0), 1);
    const a = wave(lit);
    const b2 = wave(lost);
    if (lostOne) c.copy(C_NEUTRAL).lerp(C_LOST_DIM, a).lerp(C_LOST, b2);
    else c.copy(C_NEUTRAL).lerp(C_SURV, a).lerp(C_SURV_DIM, b2);
    // petit « pop » au moment où l'icône change de couleur, et respiration des 10 rouges
    // apparition rangée par rangée (« sur 100 patients »), avec un léger dépassement
    const ap = wave(appear);
    const grow = ap >= 1 ? 1 : Math.sin((ap * Math.PI) / 2) * (1 + 0.3 * Math.sin(ap * Math.PI));
    const pop = (1 + 0.25 * Math.sin(Math.PI * Math.min(Math.max((lostOne ? b2 : a) * 1.0, 0), 1)) + (lostOne ? 0.06 * b2 * Math.sin(f * 0.25) : 0)) * Math.max(grow, 0.0001);
    p.set(x, y + 0.016, ICON_Z + 0.006);
    s.set(pop, pop, 0.75 * pop);
    heads.setMatrixAt(i, m.compose(p, q, s));
    heads.setColorAt(i, c);
    p.set(x, y - 0.022, ICON_Z - 0.004);
    s.set(1.05 * pop, 0.72 * pop, 0.5 * pop);
    bodies.setMatrixAt(i, m.compose(p, q, s));
    bodies.setColorAt(i, c);
  }
  heads.instanceMatrix.needsUpdate = true;
  bodies.instanceMatrix.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;

  const { w, h, bar, depth, panelW, panelH, headerH } = BOARD;
  const half = depth / 2;
  const headerY = -h / 2 - headerH / 2 - 0.012;
  return (
    <group>
      {/* câble (axe du cadre) qui monte hors champ */}
      <mesh position={[0, panelH / 2 + 2.5, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 5, 8]} />
        <meshStandardMaterial color="#d9d4f5" roughness={0.4} metalness={0.6} />
      </mesh>
      {/* le tableau : panneau sombre + 100 pictogrammes */}
      <RoundedBox args={[panelW, panelH, 0.024]} radius={0.02} smoothness={3} position={[0, 0, 0]}>
        <Clay color="#231a66" rough={0.6} />
      </RoundedBox>
      <primitive object={bodies} />
      <primitive object={heads} />
      {/* le cadre (et son bandeau) tourne autour du tableau */}
      <group rotation={[0, spin, 0]}>
        <Bar x={0} y={h / 2 - bar / 2} bw={w} bh={bar} half={half} />
        <Bar x={0} y={-h / 2 + bar / 2} bw={w} bh={bar} half={half} />
        <Bar x={-w / 2 + bar / 2} y={0} bw={bar} bh={h - 2 * bar + 0.002} half={half} />
        <Bar x={w / 2 - bar / 2} y={0} bw={bar} bh={h - 2 * bar + 0.002} half={half} />
        <group position={[0, headerY, 0]}>
          <Bar x={0} y={0} bw={w - 0.06} bh={headerH} half={half} />
          <mesh position={[0, 0, half + 0.003]}>
            <planeGeometry args={[w - 0.1, headerH - 0.035]} />
            <meshStandardMaterial map={headerA} color="#e6e2ee" roughness={0.6} metalness={0} emissive="#ffffff" emissiveMap={headerA} emissiveIntensity={0.1} />
          </mesh>
          <mesh position={[0, 0, -half - 0.003]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[w - 0.1, headerH - 0.035]} />
            <meshStandardMaterial map={headerB} color="#ffffff" roughness={0.6} metalness={0} emissive="#ffffff" emissiveMap={headerB} emissiveIntensity={0.22} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
