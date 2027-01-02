import React from 'react';
import { G, V3, hash, mat, pastel } from './lib';
import { Building, Cloud, KP, LampPost, Tree, useTex } from './props';
import * as THREE from 'three';

/*
 * Décors : sol, murs, pièces, rue. Couleurs pastel saturées, matières mates. Les décors sont posés autour de
 * l'origine ; chaque plan place sa caméra dedans (shots*.tsx).
 */

export const Floor: React.FC<{ color: string; size?: number; y?: number; position?: V3 }> = ({ color, size = 80, y = 0, position }) => (
  <mesh geometry={G.plane} material={mat(color, { rough: 0.9 })} rotation={[-Math.PI / 2, 0, 0]} position={position ?? [0, y, 0]} scale={size} receiveShadow />
);

export const Wall: React.FC<{ color: string; w: number; h: number; position: V3; rotY?: number }> = ({ color, w, h, position, rotY = 0 }) => (
  <mesh geometry={G.box} material={mat(color, { rough: 0.92 })} position={[position[0], position[1] + h / 2, position[2]]} rotation={[0, rotY, 0]} scale={[w, h, 0.08]} />
);

/* Fenêtre avec ciel (émissif) et petits nuages peints. */
export const WindowView: React.FC<{ w: number; h: number; position: V3; rotY?: number; sky?: string; night?: boolean; frame?: string }> = ({ w, h, position, rotY = 0, sky = '#9fd8ff', night = false, frame = '#fbf8f2' }) => {
  const tex = useTex(
    256,
    Math.round((256 * h) / w),
    (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, night ? '#2a2f6b' : sky);
      gr.addColorStop(1, night ? '#7a5cc9' : '#e6f6ff');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      if (!night) {
        g.fillStyle = 'rgba(255,255,255,0.95)';
        for (const [x, y, r] of [
          [0.3, 0.3, 0.12],
          [0.42, 0.27, 0.1],
          [0.75, 0.55, 0.09],
        ]) {
          g.beginPath();
          g.arc(W * x, H * y, W * r, 0, Math.PI * 2);
          g.fill();
        }
      } else {
        g.fillStyle = '#fff6d0';
        for (let i = 0; i < 14; i++) g.fillRect(W * hash(i * 3.1), H * hash(i * 1.7) * 0.6, 3, 3);
        g.beginPath();
        g.arc(W * 0.72, H * 0.25, W * 0.08, 0, Math.PI * 2);
        g.fill();
      }
    },
    `${sky}${night}`,
  );
  const m = React.useMemo(() => new THREE.MeshStandardMaterial({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.75 }), [tex]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={G.box} material={mat(frame)} position={[0, 0, 0]} scale={[w + 0.12, h + 0.12, 0.1]} />
      <mesh geometry={G.plane} material={m} position={[0, 0, 0.051]} scale={[w, h, 1]} userData={{ noShadow: true }} />
      <mesh geometry={G.box} material={mat(frame)} position={[0, 0, 0.06]} scale={[0.04, h, 0.03]} />
      <mesh geometry={G.box} material={mat(frame)} position={[0, 0, 0.06]} scale={[w, 0.04, 0.03]} />
      <mesh geometry={G.box} material={mat(frame)} position={[0, -h / 2 - 0.07, 0.08]} scale={[w + 0.24, 0.05, 0.18]} />
    </group>
  );
};

/* Pièce : sol + mur du fond (+ mur latéral gauche ou droit) + plinthes. */
export const Room: React.FC<{ w: number; d: number; h: number; floor: string; wall: string; side?: -1 | 0 | 1; wall2?: string; planks?: boolean }> = ({ w, d, h, floor, wall, side = -1, wall2, planks = false }) => (
  <group>
    <Floor color={floor} size={Math.max(w, d) * 3} />
    {planks
      ? Array.from({ length: Math.round((w * 3) / 0.25) }, (_, i) => (
          <mesh key={i} geometry={G.box} material={mat('#' + new THREE.Color(floor).multiplyScalar(0.84).getHexString())} position={[-w * 1.5 + i * 0.25, 0.0005, 0]} scale={[0.004, 0.001, d * 3]} userData={{ noShadow: true }} />
        ))
      : null}
    <Wall color={wall} w={w} h={h} position={[0, 0, -d / 2]} />
    <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, 0.05, -d / 2 + 0.05]} scale={[w, 0.1, 0.03]} />
    {side !== 0 ? (
      <>
        <Wall color={wall2 ?? wall} w={d} h={h} position={[(side * w) / 2, 0, 0]} rotY={Math.PI / 2} />
        <mesh geometry={G.box} material={mat('#fbf8f2')} position={[(side * w) / 2 - side * 0.05, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} scale={[d, 0.1, 0.03]} />
      </>
    ) : null}
  </group>
);

/* Table simple (dessus arrondi + 4 pieds). */
export const Table: React.FC<{ w: number; d: number; h: number; color?: string; position?: V3; cloth?: string }> = ({ w, d, h, color = '#f4c99a', position, cloth }) => (
  <group position={position}>
    <mesh geometry={G.rbox} material={mat(cloth ?? color)} position={[0, h - 0.03, 0]} scale={[w, 0.06, d]} />
    {cloth ? <mesh geometry={G.box} material={mat(cloth)} position={[0, h - 0.12, 0]} scale={[w * 1.01, 0.18, d * 1.01]} /> : null}
    {[
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].map(([sx, sz], i) => (
      <mesh key={i} geometry={G.cylLo} material={mat(color)} position={[sx * (w / 2 - 0.08), (h - 0.06) / 2, sz * (d / 2 - 0.08)]} scale={[0.035, h - 0.06, 0.035]} />
    ))}
  </group>
);

export const Chair: React.FC<{ s?: number; position?: V3; rotY?: number; color?: string }> = ({ s = 1, position, rotY = 0, color = '#ffd166' }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={G.rbox} material={mat(color)} position={[0, 0.45, 0]} scale={[0.44, 0.05, 0.42]} />
    <mesh geometry={G.rbox} material={mat(color)} position={[0, 0.72, -0.2]} scale={[0.44, 0.5, 0.05]} />
    {[
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].map(([sx, sz], i) => (
      <mesh key={i} geometry={G.cylLo} material={mat(color)} position={[sx * 0.18, 0.22, sz * 0.17]} scale={[0.025, 0.45, 0.025]} />
    ))}
  </group>
);

/* Rue (axe z) : chaussée, trottoirs, passage piéton, immeubles pastel des deux côtés, lampadaires, arbres. */
export const Street: React.FC<{ len?: number; road?: number; walk?: number; lit?: number; dusk?: number; seed?: number; trees?: boolean; z0?: number }> = ({
  len = 40,
  road = 6,
  walk = 2.6,
  lit = 0,
  dusk = 0,
  seed = 0,
  trees = true,
  z0 = 0,
}) => {
  const bx = road / 2 + walk;
  const blocks: React.ReactNode[] = [];
  for (let side = -1; side <= 1; side += 2) {
    let z = z0 + 6;
    let i = 0;
    while (z > z0 - len) {
      const w = 4 + 3 * hash(i * 3.3 + side + seed);
      const h = 7 + 9 * hash(i * 1.9 + side * 2 + seed);
      blocks.push(<Building key={`${side}${i}`} w={w} h={h} d={5} color={pastel(Math.floor(hash(i * 5.1 + side + seed) * 12))} position={[side * (bx + 2.5), 0, z - w / 2]} rotY={-side * Math.PI / 2} lit={lit} seed={i * 7 + side} />);
      z -= w + 0.05;
      i++;
    }
  }
  return (
    <group>
      <Floor color={dusk > 0.5 ? '#5a5f86' : '#8e95b8'} size={200} y={-0.001} />
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={G.box} material={mat(dusk > 0.5 ? '#b9b3d6' : '#f1e9dc')} position={[sx * (road / 2 + walk / 2), 0.075, z0 - len / 2 + 6]} scale={[walk, 0.15, len + 20]} />
      ))}
      {/* Passage piéton */}
      {Array.from({ length: 7 }, (_, k) => (
        <mesh key={`c${k}`} geometry={G.box} material={mat('#fbf8f2')} position={[-road / 2 + 0.45 + k * ((road - 0.9) / 6), 0.004, z0 + 1]} scale={[0.45, 0.006, 2.2]} userData={{ noShadow: true }} />
      ))}
      {/* Ligne centrale */}
      {Array.from({ length: Math.round(len / 3) }, (_, k) => (
        <mesh key={`l${k}`} geometry={G.box} material={mat('#ffe08a')} position={[0, 0.003, z0 - 2 - k * 3]} scale={[0.15, 0.004, 1.4]} userData={{ noShadow: true }} />
      ))}
      {blocks}
      {Array.from({ length: Math.round(len / 8) }, (_, k) =>
        [-1, 1].map((sx) => <LampPost key={`p${k}${sx}`} h={4} position={[sx * (road / 2 + 0.4), 0.15, z0 + 2 - k * 8]} on={lit} />),
      )}
      {trees
        ? Array.from({ length: Math.round(len / 8) }, (_, k) =>
            [-1, 1].map((sx) => <Tree key={`t${k}${sx}`} h={3.4 + hash(k + sx) * 0.8} position={[sx * (road / 2 + 0.6), 0.15, z0 - 2 - k * 8]} seed={k * 2 + sx} color={k % 2 ? '#8ed16f' : '#7cc98f'} />),
          )
        : null}
    </group>
  );
};

/* Ciel de dessin animé : nuages blancs (à poser loin). */
export const Sky: React.FC<{ z?: number; y?: number; seed?: number }> = ({ z = -60, y = 14, seed = 0 }) => (
  <group>
    {Array.from({ length: 6 }, (_, i) => (
      <Cloud key={i} s={3 + 2 * hash(i + seed)} position={[(hash(i * 2.3 + seed) - 0.5) * 70, y + 8 * hash(i * 1.1 + seed), z - 10 * hash(i * 4.1)]} />
    ))}
  </group>
);

/* Cuisine : mur, placards et électroménager Kenney contre le mur du fond. */
export const Kitchen: React.FC<{ wall?: string; floor?: string }> = ({ wall = '#ffd6e8', floor = '#fff1d6' }) => (
  <group>
    <Room w={7} d={6} h={3.2} floor={floor} wall={wall} side={-1} wall2="#ffe3ef" />
    {[-2.4, -1.6, -0.8].map((x) => (
      <KP key={x} file="kitchenCabinet" size={0.82} position={[x, 0, -2.6]} recolor={{ wood: '#7fe0c4', woodDark: '#5fc9ad', metal: '#fbf8f2' }} />
    ))}
    <KP file="kitchenStove" size={0.82} position={[0, 0, -2.6]} recolor={{ wood: '#7fe0c4', metal: '#fbf8f2', metalDark: '#3a3647' }} />
    <KP file="kitchenFridge" size={1.9} position={[1.05, 0, -2.55]} recolor={{ metalLight: '#fbf8f2', metal: '#e8e2f2', metalDark: '#b9b3d6' }} />
    {[-2.4, -1.6, -0.8].map((x) => (
      <KP key={`u${x}`} file="kitchenCabinetUpper" size={0.8} position={[x, 1.55, -2.75]} recolor={{ wood: '#7fe0c4', woodDark: '#5fc9ad', metal: '#fbf8f2' }} />
    ))}
    <WindowView w={1.1} h={0.9} position={[2.3, 1.65, -2.95]} />
  </group>
);
