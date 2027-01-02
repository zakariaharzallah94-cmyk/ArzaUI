import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { staticFile } from 'remotion';
import { C, G, V3, capsule, clamp, ease, hash, mat, pastel, win } from './lib';

/*
 * Accessoires du « Monde absurde » : objets Kenney (CC0) en finition mate, textures de texte dessinées dans un canvas
 * (polices système Lilita One / Fredoka / Inter, toujours disponibles), animaux et objets du quotidien en primitives.
 * Convention : tout regarde vers +z (la caméra « de face » est en +z), y vers le haut, tailles en mètres.
 */

/* -------------------------------------------------------------------------- */
/*  Objets Kenney                                                               */
/* -------------------------------------------------------------------------- */

export const KP: React.FC<{ file: string; size: number; position?: V3; rotY?: number; recolor?: Record<string, string>; rough?: number; scaleY?: number }> = ({
  file,
  size,
  position = [0, 0, 0],
  rotY = 0,
  recolor,
  rough = 0.7,
  scaleY = 1,
}) => {
  const { scene } = useGLTF(staticFile(`models/${file}.glb`));
  const key = JSON.stringify(recolor ?? {});
  const { obj, scale, offset } = useMemo(() => {
    const paint: Record<string, string> = JSON.parse(key);
    const o = scene.clone(true);
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      const tint = paint[src.name];
      m.material = new THREE.MeshStandardMaterial({ color: tint ? new THREE.Color(tint) : src.color.clone(), map: tint ? null : src.map, roughness: rough, metalness: 0 });
    });
    const box = new THREE.Box3().setFromObject(o);
    const dim = box.getSize(new THREE.Vector3());
    const k = size / Math.max(dim.x, dim.y, dim.z);
    const ctr = box.getCenter(new THREE.Vector3());
    return { obj: o, scale: k, offset: [-ctr.x * k, -box.min.y * k * scaleY, -ctr.z * k] as V3 };
  }, [scene, size, key, rough, scaleY]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <primitive object={obj} scale={[scale, scale * scaleY, scale]} position={offset} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Textures de texte                                                           */
/* -------------------------------------------------------------------------- */

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/* Texture canvas, redessinée seulement quand `key` change (pendant le rendu : déterministe). */
/* Canvas « logiciel » : sans cette option, Chrome passe un canvas redessiné à chaque image en mode accéléré au bout de
 * quelques images, et le texte y sort plus fin et l'écran plus clair (la graisse changeait d'une image à l'autre). */
const CANVAS_OPTS: CanvasRenderingContext2DSettings = { willReadFrequently: true };
export const useTex = (w: number, h: number, draw: Draw, key: string) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [w, h]);
  const last = useRef<string | null>(null);
  if (last.current !== key) {
    const g = (tex.image as HTMLCanvasElement).getContext('2d', CANVAS_OPTS)!;
    g.clearRect(0, 0, w, h);
    draw(g, w, h);
    tex.needsUpdate = true;
    last.current = key;
  }
  return tex;
};

export const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

/* Texte centré, taille ajustée pour tenir dans la boîte (lignes séparées). */
export const fitText = (g: CanvasRenderingContext2D, lines: string[], cx: number, cy: number, bw: number, bh: number, font = 'Lilita One', color = '#191427', maxPx = 400, stroke?: { color: string; w: number }) => {
  let px = maxPx;
  const lh = 1.08;
  for (; px > 8; px -= 2) {
    g.font = `${px}px "${font}"`;
    const wMax = Math.max(...lines.map((l) => g.measureText(l).width));
    if (wMax <= bw && px * lh * lines.length <= bh) break;
  }
  g.font = `${px}px "${font}"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const y0 = cy - ((lines.length - 1) * px * lh) / 2;
  lines.forEach((l, i) => {
    if (stroke) {
      g.lineJoin = 'round';
      g.strokeStyle = stroke.color;
      g.lineWidth = stroke.w;
      g.strokeText(l, cx, y0 + i * px * lh);
    }
    g.fillStyle = color;
    g.fillText(l, cx, y0 + i * px * lh);
  });
  return px;
};

/* Panneau de texte (plan face +z). */
export const Label: React.FC<{
  lines: string[];
  w: number;
  h: number;
  position?: V3;
  rotation?: V3;
  bg?: string | null;
  fg?: string;
  font?: string;
  border?: string;
  glow?: number;
  res?: number;
  pad?: number;
}> = ({ lines, w, h, position, rotation, bg = '#fbf8f2', fg = '#191427', font = 'Lilita One', border, glow = 0, res = 512, pad = 0.1 }) => {
  const W = res;
  const H = Math.max(16, Math.round((res * h) / w));
  const tex = useTex(
    W,
    H,
    (g) => {
      if (bg) {
        g.fillStyle = bg;
        rr(g, 0, 0, W, H, Math.min(W, H) * 0.12);
        g.fill();
      }
      if (border) {
        g.strokeStyle = border;
        g.lineWidth = Math.min(W, H) * 0.05;
        rr(g, g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth, Math.min(W, H) * 0.1);
        g.stroke();
      }
      fitText(g, lines, W / 2, H / 2 + H * 0.03, W * (1 - 2 * pad), H * (1 - 2 * pad), font, fg);
    },
    `${lines.join('|')}${bg}${fg}${font}${border}`,
  );
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, transparent: !bg, roughness: 0.8, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: glow, alphaTest: bg ? 0 : 0.05 }), [tex, bg, glow]);
  return <mesh geometry={G.plane} material={m} position={position} rotation={rotation} scale={[w, h, 1]} userData={{ noShadow: true }} />;
};

/* Écran (plan) dont l'image est redessinée selon `key` (téléphone, moniteur, appli). Lumineux. */
/* round = rayon des coins de l'écran (fraction de la largeur) : les coins sont découpés dans la texture (alphaTest). */
export const Screen: React.FC<{ w: number; h: number; res?: number; draw: Draw; k: string; position?: V3; rotation?: V3; glow?: number; round?: number }> = ({ w, h, res = 540, draw, k, position, rotation, glow = 0.85, round = 0 }) => {
  const H = Math.round((res * h) / w);
  const drawR: Draw = round > 0
    ? (g, cw, ch) => {
        draw(g, cw, ch);
        g.save();
        g.globalCompositeOperation = 'destination-in';
        g.fillStyle = '#000';
        rr(g, 0, 0, cw, ch, round * cw);
        g.fill();
        g.restore();
      }
    : draw;
  const tex = useTex(res, H, drawR, k);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: glow, roughness: 0.4, alphaTest: round > 0 ? 0.5 : 0 }), [tex, glow, round]);
  return <mesh geometry={G.plane} material={m} position={position} rotation={rotation} scale={[w, h, 1]} />;
};

/* -------------------------------------------------------------------------- */
/*  Animaux                                                                      */
/* -------------------------------------------------------------------------- */

/* Pigeon (L = longueur du corps). walk = phase de marche, flap = battement 0–1, peck = coup de bec 0–1. */
export const Pigeon: React.FC<{ L: number; position?: V3; rotY?: number; walk?: number; flap?: number; peck?: number; blink?: number; tilt?: number }> = ({ L, position = [0, 0, 0], rotY = 0, walk = 0, flap = 0, peck = 0, blink = 0, tilt = 0 }) => {
  const sw = Math.sin(2 * Math.PI * walk);
  const bob = 0.06 * Math.sin(4 * Math.PI * walk);
  const grey = '#9aa3c7';
  const dark = '#6d7598';
  const neck = '#7fc9a8';
  const wingA = 0.25 + 1.1 * flap;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={L}>
      <group position={[0, 0.02 * Math.abs(sw), 0]}>
        <mesh geometry={G.sphere} material={mat(grey)} position={[0, 0.45, -0.02]} rotation={[-0.25, 0, 0]} scale={[0.3, 0.27, 0.48]} />
        <mesh geometry={G.sphere} material={mat('#b4a3d8')} position={[0, 0.5, 0.16]} scale={[0.25, 0.26, 0.26]} />
        <group position={[0, 0.66 + 0.03 * peck, 0.22 + bob + 0.12 * peck]} rotation={[0.9 * peck, 0, tilt]}>
          <mesh geometry={G.sphere} material={mat(neck)} position={[0, 0.04, 0]} scale={[0.15, 0.2, 0.15]} />
          <mesh geometry={G.sphere} material={mat(grey)} position={[0, 0.2, 0.05]} scale={0.13} />
          <mesh geometry={G.cone} material={mat('#f2b134')} position={[0, 0.18, 0.21]} rotation={[Math.PI / 2, 0, 0]} scale={[0.028, 0.1, 0.028]} />
          <mesh geometry={G.sphere} material={mat('#f4f1ea')} position={[0, 0.21, 0.165]} scale={[0.03, 0.018, 0.02]} />
          {[-1, 1].map((sx) => (
            <group key={sx} position={[sx * 0.085, 0.23, 0.1]}>
              <mesh geometry={G.sphere} material={mat('#ff8a3d')} scale={[0.035, 0.035 * (1 - 0.9 * blink), 0.03]} />
              <mesh geometry={G.sphere} material={mat('#0f0b16')} position={[sx * 0.008, 0, 0.012]} scale={[0.02, 0.02 * (1 - 0.9 * blink), 0.02]} />
            </group>
          ))}
        </group>
        {[-1, 1].map((sx) => (
          <group key={`w${sx}`} position={[sx * 0.2, 0.56, 0.05]} rotation={[0, 0, sx * wingA]}>
            <mesh geometry={G.sphere} material={mat(dark)} position={[sx * 0.1, -0.06, -0.12]} rotation={[0.1, 0, 0]} scale={[0.1, 0.2, 0.42]} />
            <mesh geometry={G.box} material={mat('#2b2d3a')} position={[sx * 0.15, -0.05, -0.2]} scale={[0.04, 0.17, 0.05]} />
            <mesh geometry={G.box} material={mat('#2b2d3a')} position={[sx * 0.15, -0.05, -0.32]} scale={[0.04, 0.15, 0.05]} />
          </group>
        ))}
        <mesh geometry={G.rbox} material={mat(dark)} position={[0, 0.42, -0.5]} rotation={[-0.25, 0, 0]} scale={[0.24, 0.05, 0.34]} />
        <mesh geometry={G.box} material={mat('#2b2d3a')} position={[0, 0.39, -0.66]} rotation={[-0.25, 0, 0]} scale={[0.245, 0.052, 0.05]} />
      </group>
      {[-1, 1].map((sx) => (
        <group key={`l${sx}`} position={[sx * 0.08, 0.24, 0.04]} rotation={[sx * 0.5 * sw, 0, 0]}>
          <mesh geometry={G.cylLo} material={mat('#e86a8a')} position={[0, -0.11, 0]} scale={[0.018, 0.22, 0.018]} />
          {[-0.5, 0, 0.5].map((a) => (
            <mesh key={a} geometry={capsule(0.012, 0.07)} material={mat('#e86a8a')} position={[Math.sin(a) * 0.04, -0.215, Math.cos(a) * 0.04]} rotation={[Math.PI / 2, 0, -a]} />
          ))}
        </group>
      ))}
    </group>
  );
};

/* Chat roux (L = longueur du corps). crouch 0–1 (accroupi pour bondir), pupil 0 (fente) → 1 (rond). */
export const Cat: React.FC<{ L: number; position?: V3; rotY?: number; walk?: number; crouch?: number; tail?: number; pupil?: number; mouth?: number; lookY?: number }> = ({
  L,
  position = [0, 0, 0],
  rotY = 0,
  walk = 0,
  crouch = 0,
  tail = 0,
  pupil = 0.3,
  mouth = 0,
  lookY = 0,
}) => {
  const fur = '#ffa95e';
  const furD = '#e8813a';
  const sw = Math.sin(2 * Math.PI * walk);
  const low = -0.08 * crouch;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={L}>
      <mesh geometry={capsule(0.17, 0.42)} material={mat(fur)} position={[0, 0.36 + low, 0]} rotation={[Math.PI / 2 - 0.08 * crouch, 0, 0]} />
      {[-0.12, 0.02, 0.16].map((z) => (
        <mesh key={z} geometry={G.box} material={mat(furD)} position={[0, 0.52 + low, z]} scale={[0.22, 0.03, 0.05]} />
      ))}
      {/* Pattes */}
      {[
        [-0.1, 0.22, 1],
        [0.1, 0.22, -1],
        [-0.1, -0.22, -1],
        [0.1, -0.22, 1],
      ].map(([x, z, ph], i) => (
        <group key={i} position={[x, 0.26 + low, z]} rotation={[ph * 0.45 * sw, 0, 0]}>
          <mesh geometry={capsule(0.05, 0.16 + low)} material={mat(fur)} position={[0, -0.13, 0]} />
          <mesh geometry={G.sphere} material={mat('#fff1e0')} position={[0, -0.25 - low / 2, 0.02]} scale={[0.06, 0.04, 0.07]} />
        </group>
      ))}
      {/* Queue (chaîne de sphères qui ondule) */}
      {Array.from({ length: 9 }, (_, i) => {
        const k = i / 8;
        const a = 0.9 * Math.sin(tail * 6 + k * 3) * k;
        return <mesh key={`q${i}`} geometry={G.sphereLo} material={mat(i % 3 === 2 ? furD : fur)} position={[a * 0.25, 0.42 + low + k * 0.45, -0.38 - k * 0.12 - 0.1 * Math.sin(k * 2)]} scale={0.055 - 0.015 * k} />;
      })}
      {/* Tête */}
      <group position={[0, 0.58 + low * 1.5, 0.34]} rotation={[0, lookY, 0]}>
        <mesh geometry={G.sphere} material={mat(fur)} scale={[0.22, 0.19, 0.19]} />
        <mesh geometry={G.sphere} material={mat('#fff1e0')} position={[0, -0.06, 0.13]} scale={[0.11, 0.07, 0.07]} />
        {[-1, 1].map((sx) => (
          <group key={sx}>
            <mesh geometry={G.cone} material={mat(fur)} position={[sx * 0.12, 0.17, -0.01]} rotation={[0, 0, -sx * 0.3]} scale={[0.075, 0.14, 0.05]} />
            <mesh geometry={G.cone} material={mat('#ff9fb8')} position={[sx * 0.118, 0.16, 0.02]} rotation={[0, 0, -sx * 0.3]} scale={[0.045, 0.1, 0.02]} />
            <mesh geometry={G.sphere} material={mat('#c8f25c', { emissive: '#9ad43a', ei: 0.15 })} position={[sx * 0.085, 0.025, 0.155]} scale={[0.06, 0.065, 0.035]} />
            <mesh geometry={G.sphere} material={mat('#0f0b16')} position={[sx * 0.087, 0.025, 0.182]} scale={[0.012 + 0.035 * pupil, 0.055, 0.015]} />
            {[-1, 0, 1].map((k) => (
              <mesh key={k} geometry={G.cylLo} material={mat('#fbf8f2')} position={[sx * 0.16, -0.05 + k * 0.022, 0.15]} rotation={[0, 0, Math.PI / 2 + sx * k * 0.15]} scale={[0.004, 0.16, 0.004]} />
            ))}
          </group>
        ))}
        <mesh geometry={G.sphere} material={mat('#ff7fa0')} position={[0, -0.025, 0.19]} scale={[0.025, 0.018, 0.015]} />
        {mouth > 0.05 ? <mesh geometry={G.sphere} material={mat('#5a1426')} position={[0, -0.09, 0.17]} scale={[0.05, 0.035 * mouth, 0.03]} /> : null}
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Véhicules                                                                    */
/* -------------------------------------------------------------------------- */

/* Voiture de dessin animé (L = longueur). spin = rotation des roues (rad). */
export const Car: React.FC<{ L: number; color: string; position?: V3; rotY?: number; spin?: number; antenna?: boolean; shine?: number }> = ({ L, color, position = [0, 0, 0], rotY = 0, spin = 0, antenna = false, shine = 0.35 }) => {
  const glass = mat('#2b3f73', { rough: 0.15, metal: 0.2 });
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={L}>
      <mesh geometry={G.rbox} material={mat(color, { rough: shine })} position={[0, 0.2, 0]} scale={[0.46, 0.17, 1]} />
      <mesh geometry={G.rboxSoft} material={mat(color, { rough: shine })} position={[0, 0.34, -0.06]} scale={[0.42, 0.19, 0.55]} />
      <mesh geometry={G.box} material={glass} position={[0, 0.355, 0.215]} rotation={[-0.35, 0, 0]} scale={[0.36, 0.12, 0.01]} />
      <mesh geometry={G.box} material={glass} position={[0, 0.355, -0.335]} rotation={[0.35, 0, 0]} scale={[0.36, 0.12, 0.01]} />
      {/* essuie-glaces couchés au bas du pare-brise : on reconnaît le capot même de très près */}
      {[-1, 1].map((sx) => (
        <group key={`w${sx}`} position={[sx * 0.075, 0.307, 0.231]} rotation={[-0.35, 0, 0]}>
          <mesh geometry={G.rbox} material={mat('#26232f', { rough: 0.5 })} rotation={[0, 0, 0.22]} scale={[0.15, 0.006, 0.007]} />
        </group>
      ))}
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={G.box} material={glass} position={[sx * 0.211, 0.36, -0.06]} scale={[0.01, 0.1, 0.42]} />
      ))}
      {[-1, 1].map((sx) => (
        <group key={`h${sx}`}>
          <mesh geometry={G.sphere} material={mat('#fffbe8', { emissive: '#fff3c0', ei: 0.6 })} position={[sx * 0.16, 0.22, 0.495]} scale={[0.05, 0.04, 0.02]} />
          <mesh geometry={G.sphere} material={mat('#ff4d5e', { emissive: '#ff2d3d', ei: 0.4 })} position={[sx * 0.17, 0.23, -0.497]} scale={[0.04, 0.03, 0.015]} />
        </group>
      ))}
      <mesh geometry={G.rbox} material={mat('#e8e6f0', { rough: 0.3 })} position={[0, 0.13, 0.5]} scale={[0.47, 0.05, 0.04]} />
      <mesh geometry={G.rbox} material={mat('#e8e6f0', { rough: 0.3 })} position={[0, 0.13, -0.5]} scale={[0.47, 0.05, 0.04]} />
      {[
        [-1, 0.31],
        [1, 0.31],
        [-1, -0.31],
        [1, -0.31],
      ].map(([sx, z], i) => (
        <group key={`r${i}`} position={[sx * 0.22, 0.1, z]} rotation={[spin, 0, Math.PI / 2]}>
          <mesh geometry={G.cyl} material={mat('#26232f', { rough: 0.8 })} scale={[0.1, 0.08, 0.1]} />
          <mesh geometry={G.cyl} material={mat('#dcdce6', { rough: 0.3 })} scale={[0.055, 0.085, 0.055]} />
          <mesh geometry={G.box} material={mat('#9a9aab')} scale={[0.08, 0.087, 0.015]} />
        </group>
      ))}
      {antenna ? (
        <group position={[0.15, 0.42, -0.3]}>
          <mesh geometry={G.cylLo} material={mat('#26232f')} position={[0, 0.15, 0]} scale={[0.008, 0.3, 0.008]} />
          <mesh geometry={G.sphereLo} material={mat('#ff3347')} position={[0, 0.31, 0]} scale={0.02} />
        </group>
      ) : null}
    </group>
  );
};

export const Skateboard: React.FC<{ L: number; position?: V3; rotation?: V3; color?: string }> = ({ L, position, rotation, color = '#ffd166' }) => (
  <group position={position} rotation={rotation} scale={L}>
    <mesh geometry={G.rbox} material={mat(color)} position={[0, 0.1, 0]} scale={[0.26, 0.03, 1]} />
    <mesh geometry={G.box} material={mat('#ff6f91')} position={[0, 0.117, 0]} scale={[0.2, 0.004, 0.6]} />
    {[
      [-1, 0.32],
      [1, 0.32],
      [-1, -0.32],
      [1, -0.32],
    ].map(([sx, z], i) => (
      <mesh key={i} geometry={G.cyl} material={mat('#fbf8f2')} position={[sx * 0.1, 0.045, z]} rotation={[0, 0, Math.PI / 2]} scale={[0.045, 0.05, 0.045]} />
    ))}
  </group>
);

/* -------------------------------------------------------------------------- */
/*  Écrans et informatique                                                      */
/* -------------------------------------------------------------------------- */

export const Phone: React.FC<{ h: number; draw: Draw; k: string; position?: V3; rotation?: V3; color?: string }> = ({ h, draw, k, position, rotation, color = '#1d1b26' }) => (
  <group position={position} rotation={rotation} scale={h}>
    <mesh geometry={G.rboxPhone} material={mat(color, { rough: 0.35 })} />
    <Screen w={0.45} h={0.93} draw={draw} k={k} position={[0, 0, 0.031]} res={420} round={0.1} />
  </group>
);

export const Monitor: React.FC<{ w: number; draw: Draw; k: string; position?: V3; rotY?: number }> = ({ w, draw, k, position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={w}>
    <mesh geometry={G.rbox} material={mat('#2a2735', { rough: 0.4 })} position={[0, 0.42, 0]} scale={[1, 0.6, 0.045]} />
    <Screen w={0.94} h={0.54} draw={draw} k={k} position={[0, 0.42, 0.0235]} res={900} />
    <mesh geometry={G.box} material={mat('#3a3647')} position={[0, 0.1, -0.03]} scale={[0.08, 0.2, 0.03]} />
    <mesh geometry={G.cyl} material={mat('#3a3647')} position={[0, 0.006, -0.02]} scale={[0.2, 0.012, 0.14]} />
  </group>
);

const KEY_ROWS = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN,;:!'];

/* Clavier (w = largeur) : touches en relief + lettres. press(i) = enfoncement d'une touche (0–1). */
export const Keyboard: React.FC<{ w: number; position?: V3; rotY?: number; press?: (key: string) => number }> = ({ w, position, rotY = 0, press }) => {
  const k = 1 / 12.4;
  const letters = useTex(
    1024,
    360,
    (g) => {
      g.fillStyle = '#4a4560';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '58px "Fredoka"';
      KEY_ROWS.forEach((row, r) => [...row].forEach((ch, c) => g.fillText(ch, (0.6 + c + r * 0.35 + 0.5) * (1024 / 12.4), (r + 1 + 0.5) * (360 / 4.6))));
    },
    'kb',
  );
  const lm = useMemo(() => new THREE.MeshStandardMaterial({ map: letters, transparent: true, roughness: 0.6, alphaTest: 0.1 }), [letters]);
  const keys: React.ReactNode[] = [];
  KEY_ROWS.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      const p = press ? press(ch) : 0;
      keys.push(<mesh key={`${r}${c}`} geometry={G.rbox} material={mat('#f4f1f8')} position={[-0.5 + (0.6 + c + r * 0.35 + 0.5) * k, 0.03 - 0.008 * p, -0.5 * (4.6 / 12.4) + (r + 1 + 0.5) * k]} scale={[k * 0.84, 0.022, k * 0.84]} />);
    }),
  );
  const top = [...Array(12)].map((_, c) => <mesh key={`f${c}`} geometry={G.rbox} material={mat('#e3dff0')} position={[-0.5 + (0.3 + c + 0.5) * k, 0.028, -0.5 * (4.6 / 12.4) + 0.5 * k]} scale={[k * 0.84, 0.018, k * 0.6]} />);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={w}>
      <mesh geometry={G.rbox} material={mat('#c9c3dc')} position={[0, 0.012, 0]} scale={[1, 0.028, 4.6 / 12.4]} />
      {keys}
      {top}
      <mesh geometry={G.rbox} material={mat('#f4f1f8')} position={[0, 0.03, -0.5 * (4.6 / 12.4) + 4.5 * k]} scale={[k * 5.6, 0.022, k * 0.8]} />
      <mesh geometry={G.plane} material={lm} position={[0, 0.0425, 0.012]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 4.6 / 12.4, 1]} userData={{ noShadow: true }} />
    </group>
  );
};

/* Souris d'ordinateur (L = longueur). */
export const Mouse: React.FC<{ L: number; position?: V3; rotY?: number; click?: number }> = ({ L, position, rotY = 0, click = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={L}>
    <mesh geometry={G.sphere} material={mat('#f4f1f8', { rough: 0.35 })} position={[0, 0.16, 0]} scale={[0.32, 0.2, 0.5]} />
    <mesh geometry={G.box} material={mat('#c9c3dc')} position={[0, 0.3 - 0.02 * click, 0.22]} rotation={[0.35, 0, 0]} scale={[0.008, 0.08, 0.22]} />
    <mesh geometry={G.cyl} material={mat('#8a84a8')} position={[0, 0.33, 0.2]} rotation={[0, 0, Math.PI / 2]} scale={[0.05, 0.03, 0.05]} />
    <mesh geometry={G.cylLo} material={mat('#c9c3dc')} position={[0, 0.06, 0.75]} rotation={[Math.PI / 2, 0, 0]} scale={[0.025, 0.6, 0.025]} />
  </group>
);

/* -------------------------------------------------------------------------- */
/*  Petits objets                                                                */
/* -------------------------------------------------------------------------- */

export const Magnifier: React.FC<{ s: number; position?: V3; rotation?: V3 }> = ({ s, position, rotation }) => {
  const lens = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1 }), []);
  return (
    <group position={position} rotation={rotation} scale={s}>
      <mesh geometry={G.torus} material={mat('#2a2735', { rough: 0.35 })} scale={[0.5, 0.5, 0.35]} />
      <mesh geometry={G.circle} material={lens} scale={0.47} userData={{ noShadow: true }} />
      <mesh geometry={G.cyl} material={mat('#8a4b2a')} position={[0, -0.95, 0]} scale={[0.07, 0.7, 0.07]} />
      <mesh geometry={G.cyl} material={mat('#c9a04a', { metal: 0.6, rough: 0.35 })} position={[0, -0.6, 0]} scale={[0.085, 0.1, 0.085]} />
    </group>
  );
};

export const Tweezers: React.FC<{ L: number; position?: V3; rotation?: V3; open?: number }> = ({ L, position, rotation, open = 0.5 }) => (
  <group position={position} rotation={rotation} scale={L}>
    {[-1, 1].map((sx) => (
      <mesh key={sx} geometry={G.box} material={mat('#d9dbe6', { metal: 0.7, rough: 0.3 })} position={[sx * 0.03 * open, 0, 0.5]} rotation={[0, sx * 0.06 * open, 0]} scale={[0.02, 0.04, 1]} />
    ))}
    <mesh geometry={G.box} material={mat('#d9dbe6', { metal: 0.7, rough: 0.3 })} position={[0, 0, 0.02]} scale={[0.05, 0.045, 0.06]} />
  </group>
);

/* Boîte d'allumettes (L = longueur) ; open = tiroir sorti 0–1. */
export const Matchbox: React.FC<{ L: number; position?: V3; rotY?: number; open?: number }> = ({ L, position, rotY = 0, open = 0.5 }) => {
  const label = useTex(
    512,
    300,
    (g, w, h) => {
      g.fillStyle = '#ff5b4d';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffd166';
      g.beginPath();
      g.ellipse(w * 0.22, h * 0.52, 46, 70, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff6e0';
      g.beginPath();
      g.ellipse(w * 0.22, h * 0.6, 22, 36, 0, 0, Math.PI * 2);
      g.fill();
      fitText(g, ['ALLUMETTES'], w * 0.64, h * 0.5, w * 0.6, h * 0.5, 'Lilita One', '#fff6e0');
    },
    'mb',
  );
  const lm = useMemo(() => new THREE.MeshStandardMaterial({ map: label, roughness: 0.8 }), [label]);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={L}>
      {/* Tiroir */}
      <group position={[0, 0, 0.55 * open]}>
        <mesh geometry={G.box} material={mat('#f2e6cf')} position={[0, 0.04, 0]} scale={[0.6, 0.02, 0.98]} />
        {[-1, 1].map((sx) => (
          <mesh key={sx} geometry={G.box} material={mat('#f2e6cf')} position={[sx * 0.29, 0.13, 0]} scale={[0.02, 0.2, 0.98]} />
        ))}
        <mesh geometry={G.box} material={mat('#f2e6cf')} position={[0, 0.13, 0.48]} scale={[0.6, 0.2, 0.02]} />
        <mesh geometry={G.box} material={mat('#f2e6cf')} position={[0, 0.13, -0.48]} scale={[0.6, 0.2, 0.02]} />
        {[-0.15, -0.05, 0.05, 0.15].map((x) => (
          <group key={x}>
            <mesh geometry={G.box} material={mat('#e8cf9a')} position={[x, 0.07, -0.1]} scale={[0.035, 0.035, 0.6]} />
            <mesh geometry={G.sphereLo} material={mat('#d0384a')} position={[x, 0.07, 0.21]} scale={[0.03, 0.03, 0.05]} />
          </group>
        ))}
      </group>
      {/* Étui */}
      <mesh position={[0, 0.25, 0]} scale={[0.64, 0.025, 1]} geometry={G.box} material={lm} />
      <mesh position={[0, 0.005, 0]} scale={[0.64, 0.02, 1]} geometry={G.box} material={mat('#ff5b4d')} />
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={G.box} material={mat('#7a4a32')} position={[sx * 0.315, 0.13, 0]} scale={[0.02, 0.24, 1]} />
      ))}
    </group>
  );
};

/* Boîte à chaussures transformée en cabinet d'avocats (L = longueur). */
/* Silhouette de basket (profil, talon à gauche) dans la boîte (x, y, w, h) : imprimé de boîte à chaussures. */
const sneakerPrint = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, ink: string) => {
  const P = (u: number, v: number): [number, number] => [x + u * w, y + v * h];
  g.save();
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(...P(0.03, 0.93));
  g.lineTo(...P(0.9, 0.93));
  g.quadraticCurveTo(...P(1.0, 0.93), ...P(1.0, 0.78));
  g.quadraticCurveTo(...P(0.99, 0.6), ...P(0.84, 0.55));
  g.lineTo(...P(0.56, 0.36));
  g.quadraticCurveTo(...P(0.46, 0.08), ...P(0.4, 0.06));
  g.quadraticCurveTo(...P(0.36, 0.05), ...P(0.34, 0.2));
  g.quadraticCurveTo(...P(0.22, 0.3), ...P(0.09, 0.16));
  g.quadraticCurveTo(...P(0.0, 0.2), ...P(0.0, 0.45));
  g.lineTo(...P(0.0, 0.85));
  g.quadraticCurveTo(...P(0.0, 0.93), ...P(0.03, 0.93));
  g.closePath();
  g.fill();
  /* Semelle, lacets, bande latérale (générique, aucune marque) */
  g.strokeStyle = ink;
  g.lineCap = 'round';
  g.lineWidth = Math.max(3, h * 0.05);
  g.beginPath();
  g.moveTo(...P(0.02, 0.78));
  g.lineTo(...P(0.97, 0.78));
  g.stroke();
  g.lineWidth = Math.max(3, h * 0.045);
  for (const k of [0, 1, 2, 3]) {
    const u = 0.47 + k * 0.085;
    const v = 0.25 + k * 0.085;
    g.beginPath();
    g.moveTo(...P(u - 0.035, v - 0.06));
    g.lineTo(...P(u + 0.035, v + 0.06));
    g.stroke();
  }
  g.beginPath();
  g.moveTo(...P(0.14, 0.62));
  g.quadraticCurveTo(...P(0.42, 0.5), ...P(0.7, 0.64));
  g.stroke();
  g.restore();
};

export const Shoebox: React.FC<{ L: number; position?: V3; rotY?: number; t: number }> = ({ L, position, rotY = 0 }) => {
  const front = useTex(
    1024,
    400,
    (g, w, h) => {
      g.fillStyle = '#f08a5d';
      g.fillRect(0, 0, w, h);
      /* Porte et fenêtres découpées */
      g.fillStyle = '#5a2e1c';
      rr(g, w * 0.44, h * 0.48, w * 0.12, h * 0.52, 10);
      g.fill();
      g.fillStyle = '#ffd166';
      g.beginPath();
      g.arc(w * 0.535, h * 0.75, 7, 0, Math.PI * 2);
      g.fill();
      for (const x of [0.1, 0.25, 0.68, 0.83]) {
        g.fillStyle = '#9fd8ff';
        rr(g, w * x, h * 0.55, w * 0.09, h * 0.22, 8);
        g.fill();
        g.strokeStyle = '#fbf8f2';
        g.lineWidth = 6;
        g.stroke();
      }
      /* Imprimé de boîte à chaussures (bande du haut) : une basket blanche à gauche, « POINTURE 43 » à droite. */
      sneakerPrint(g, w * 0.15, h * 0.08, w * 0.27, h * 0.36, '#fbf8f2', '#f08a5d');
      fitText(g, ['POINTURE'], w * 0.76, h * 0.15, w * 0.34, h * 0.13, 'Lilita One', '#fbf8f2', 200);
      fitText(g, ['43'], w * 0.76, h * 0.33, w * 0.3, h * 0.22, 'Lilita One', '#fbf8f2', 200);
    },
    'shoe3',
  );
  const fm = useMemo(() => new THREE.MeshStandardMaterial({ map: front, roughness: 0.85 }), [front]);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={L}>
      <mesh geometry={G.box} material={mat('#f08a5d', { rough: 0.85 })} position={[0, 0.17, 0]} scale={[1, 0.34, 0.55]} />
      <mesh geometry={G.plane} material={fm} position={[0, 0.17, 0.2751]} scale={[1, 0.34, 1]} />
      <mesh geometry={G.box} material={mat('#e07446', { rough: 0.85 })} position={[0, 0.355, 0]} scale={[1.03, 0.05, 0.58]} />
      <Label lines={['CABINET', "D'AVOCATS"]} w={0.46} h={0.2} position={[0, 0.5, 0.08]} rotation={[-0.15, 0, 0]} bg="#191427" fg="#ffd166" border="#ffd166" res={1024} />
      {[-0.17, 0.17].map((x) => (
        <mesh key={x} geometry={G.cylLo} material={mat('#191427')} position={[x, 0.39, 0.08]} scale={[0.006, 0.05, 0.006]} />
      ))}
    </group>
  );
};

/* Crayon à papier posé au sol (repère d'échelle : 17,5 cm), couché selon +x puis tourné de rotY. */
const HEX = new THREE.CylinderGeometry(1, 1, 1, 6);
export const Pencil: React.FC<{ position?: V3; rotY?: number; L?: number }> = ({ position = [0, 0, 0], rotY = 0, L = 0.175 }) => {
  const r = 0.0037;
  const body = L - 0.018 - 0.008 - 0.01;
  return (
    <group position={[position[0], position[1] + r * 0.87, position[2]]} rotation={[0, rotY, 0]}>
      <group rotation={[0, 0, -Math.PI / 2]}>
        <mesh geometry={HEX} material={mat('#ffc21f', { rough: 0.45 })} position={[0, 0, 0]} scale={[r, body, r]} castShadow />
        <mesh geometry={G.cone} material={mat('#f3d2a2', { rough: 0.8 })} position={[0, body / 2 + 0.009, 0]} scale={[r * 0.97, 0.018, r * 0.97]} castShadow />
        <mesh geometry={G.cone} material={mat('#2a2735', { rough: 0.5 })} position={[0, body / 2 + 0.0155, 0]} scale={[r * 0.36, 0.0052, r * 0.36]} />
        <mesh geometry={G.cyl} material={mat('#c9c9d6', { rough: 0.3, metal: 0.6 })} position={[0, -body / 2 - 0.004, 0]} scale={[r * 1.04, 0.008, r * 1.04]} castShadow />
        <mesh geometry={G.cyl} material={mat('#ff8fab', { rough: 0.7 })} position={[0, -body / 2 - 0.013, 0]} scale={[r * 0.98, 0.01, r * 0.98]} castShadow />
      </group>
    </group>
  );
};

/* Micro de journaliste (L = longueur du manche + tête). */
export const HandMic: React.FC<{ L: number; position?: V3; rotation?: V3; flag?: string }> = ({ L, position, rotation, flag = '#ff3347' }) => (
  <group position={position} rotation={rotation} scale={L}>
    <mesh geometry={G.cyl} material={mat('#26232f', { rough: 0.4 })} position={[0, 0.35, 0]} scale={[0.06, 0.7, 0.06]} />
    <mesh geometry={G.box} material={mat(flag)} position={[0, 0.62, 0]} scale={[0.2, 0.14, 0.2]} />
    <mesh geometry={G.sphere} material={mat('#8f8aa3', { rough: 0.5, metal: 0.4 })} position={[0, 0.82, 0]} scale={0.13} />
  </group>
);

/* Micro de radio sur bras articulé + filtre anti-pop. */
export const StudioMic: React.FC<{ s: number; position?: V3; rotY?: number }> = ({ s, position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={G.cyl} material={mat('#26232f')} position={[0, 0.02, 0]} scale={[0.12, 0.04, 0.12]} />
    <mesh geometry={G.cylLo} material={mat('#3a3647')} position={[0, 0.25, 0]} scale={[0.02, 0.5, 0.02]} />
    <mesh geometry={G.cylLo} material={mat('#3a3647')} position={[0, 0.5, 0.15]} rotation={[Math.PI / 2 - 0.3, 0, 0]} scale={[0.018, 0.32, 0.018]} />
    <group position={[0, 0.55, 0.3]} rotation={[0.35, 0, 0]}>
      <mesh geometry={capsule(0.06, 0.14)} material={mat('#2a2735', { rough: 0.45 })} />
      <mesh geometry={G.cyl} material={mat('#8f8aa3', { metal: 0.5, rough: 0.4 })} position={[0, 0.03, 0]} scale={[0.064, 0.12, 0.064]} />
    </group>
    <mesh geometry={G.torus} material={mat('#26232f')} position={[0, 0.58, 0.42]} rotation={[0.2, 0, 0]} scale={[0.1, 0.1, 0.06]} />
  </group>
);

/* Calendrier mural : pages (texte) ; flip = nombre de pages arrachées (fractionnaire = page en train de tourner). */
export const Calendar: React.FC<{ s: number; pages: string[][]; flip: number; position?: V3 }> = ({ s, pages, flip, position }) => {
  const n = pages.length;
  const cur = Math.min(Math.floor(flip), n - 1);
  const frac = flip - Math.floor(flip);
  return (
    <group position={position} scale={s}>
      <mesh geometry={G.rbox} material={mat('#ff6f91')} position={[0, 0.62, -0.02]} scale={[0.86, 0.22, 0.04]} />
      {[-0.25, -0.08, 0.08, 0.25].map((x) => (
        <mesh key={x} geometry={G.torus} material={mat('#c9c3dc', { metal: 0.5, rough: 0.3 })} position={[x, 0.5, 0.01]} rotation={[0, Math.PI / 2, 0]} scale={0.035} />
      ))}
      {/* Page suivante (dessous) puis page courante (qui tourne vers le haut) */}
      {cur + 1 < n ? <CalPage lines={pages[cur + 1]} z={0.004} /> : null}
      <group position={[0, 0.5, 0.012]} rotation={[-Math.PI * ease.inOut(frac) * 0.95, 0, 0]}>
        <group position={[0, -0.5, 0]}>
          <CalPage lines={pages[cur]} z={0} />
        </group>
      </group>
      <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, 0.02, -0.01]} scale={[0.82, 0.96, 0.02]} />
    </group>
  );
};

const CalPage: React.FC<{ lines: string[]; z: number }> = ({ lines, z }) => {
  const red = lines[0].includes('AVRIL');
  const tex = useTex(
    512,
    600,
    (g, w, h) => {
      g.fillStyle = '#fbf8f2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = red ? '#ff3347' : '#6a5cff';
      g.fillRect(0, 0, w, h * 0.2);
      fitText(g, [lines[1]], w / 2, h * 0.1, w * 0.8, h * 0.16, 'Lilita One', '#ffffff');
      fitText(g, [lines[0]], w / 2, h * 0.56, w * 0.86, h * 0.5, 'Lilita One', red ? '#ff3347' : '#191427');
      if (red) {
        /* Petit poisson d'avril */
        g.fillStyle = '#ffa94d';
        g.beginPath();
        g.ellipse(w * 0.46, h * 0.88, 70, 34, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.moveTo(w * 0.6, h * 0.88);
        g.lineTo(w * 0.72, h * 0.82);
        g.lineTo(w * 0.72, h * 0.94);
        g.fill();
        g.fillStyle = '#191427';
        g.beginPath();
        g.arc(w * 0.38, h * 0.87, 7, 0, Math.PI * 2);
        g.fill();
      }
    },
    lines.join('|'),
  );
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide }), [tex]);
  return <mesh geometry={G.plane} material={m} position={[0, 0.02, z]} scale={[0.8, 0.94, 1]} />;
};

/* Poisson d'avril en papier (L = longueur), plat, face +z. */
export const PaperFish: React.FC<{ L: number; position?: V3; rotation?: V3; color?: string }> = ({ L, position, rotation, color = '#ffa94d' }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.5, 0);
    s.quadraticCurveTo(-0.15, 0.32, 0.25, 0.05);
    s.lineTo(0.5, 0.22);
    s.lineTo(0.42, 0);
    s.lineTo(0.5, -0.22);
    s.lineTo(0.25, -0.05);
    s.quadraticCurveTo(-0.15, -0.32, -0.5, 0);
    return new THREE.ShapeGeometry(s, 16);
  }, []);
  return (
    <group position={position} rotation={rotation} scale={L}>
      <mesh geometry={geo} material={mat(color)} />
      <mesh geometry={G.circle} material={mat('#191427')} position={[-0.3, 0.05, 0.002]} scale={0.035} />
      <mesh geometry={G.box} material={mat('#ffffff')} position={[0.05, 0, 0.002]} scale={[0.02, 0.22, 0.001]} />
    </group>
  );
};

export const Gift: React.FC<{ s: number; color: string; ribbon?: string; position?: V3; rotY?: number }> = ({ s, color, ribbon = '#ffd166', position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={G.rbox} material={mat(color)} position={[0, 0.4, 0]} scale={[0.9, 0.8, 0.9]} />
    <mesh geometry={G.box} material={mat(ribbon)} position={[0, 0.4, 0]} scale={[0.18, 0.82, 0.92]} />
    <mesh geometry={G.box} material={mat(ribbon)} position={[0, 0.4, 0]} scale={[0.92, 0.82, 0.18]} />
    {[-1, 1].map((sx) => (
      <mesh key={sx} geometry={G.torus} material={mat(ribbon)} position={[sx * 0.14, 0.88, 0]} rotation={[0, 0, sx * 0.6]} scale={[0.16, 0.11, 0.2]} />
    ))}
  </group>
);

export const Balloon: React.FC<{ s: number; color: string; position?: V3; t: number; seed?: number }> = ({ s, color, position = [0, 0, 0], t, seed = 0 }) => {
  const sway = 0.06 * Math.sin(t * 1.6 + seed);
  return (
    <group position={position} scale={s} rotation={[0, 0, sway]}>
      <mesh geometry={G.sphere} material={mat(color, { rough: 0.3 })} position={[0, 1, 0]} scale={[0.22, 0.27, 0.22]} />
      <mesh geometry={G.cone} material={mat(color, { rough: 0.3 })} position={[0, 0.72, 0]} scale={[0.04, 0.05, 0.04]} />
      <mesh geometry={G.cylLo} material={mat('#fbf8f2')} position={[0, 0.35, 0]} scale={[0.004, 0.72, 0.004]} />
    </group>
  );
};

/* Chaise haute de bébé. */
export const HighChair: React.FC<{ s: number; position?: V3; rotY?: number }> = ({ s, position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={s}>
    {[
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].map(([sx, sz], i) => (
      <mesh key={i} geometry={G.cylLo} material={mat('#fbf8f2')} position={[sx * 0.2, 0.32, sz * 0.2]} rotation={[sz * 0.12, 0, -sx * 0.12]} scale={[0.02, 0.66, 0.02]} />
    ))}
    <mesh geometry={G.rbox} material={mat('#7fe0c4')} position={[0, 0.66, 0]} scale={[0.36, 0.06, 0.34]} />
    <mesh geometry={G.rbox} material={mat('#7fe0c4')} position={[0, 0.92, -0.16]} scale={[0.36, 0.5, 0.05]} />
    <mesh geometry={G.rbox} material={mat('#fbf8f2')} position={[0, 0.82, 0.2]} scale={[0.46, 0.04, 0.22]} />
  </group>
);

/* Pupitre de débat (h = hauteur) avec micro col-de-cygne et logo. */
/* mic = position (repère du pupitre, ×h) de la boule du micro ; la tige part du plateau. */
export const Lectern: React.FC<{ h: number; color: string; position?: V3; rotY?: number; label?: string; mic?: V3 }> = ({ h, color, position, rotY = 0, label, mic = [0.12, 1.17, 0.1] }) => {
  const base: V3 = [mic[0], 0.992, 0.002];
  const dy = mic[1] - base[1];
  const dz = mic[2] - base[2];
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={h}>
      <mesh geometry={G.rbox} material={mat('#fbf8f2')} position={[0, 0.48, 0]} scale={[0.5, 0.96, 0.3]} />
      <mesh geometry={G.rbox} material={mat(color)} position={[0, 0.5, 0.151]} scale={[0.42, 0.3, 0.01]} />
      <mesh geometry={G.rbox} material={mat('#e8e2f2')} position={[0, 0.985, -0.02]} rotation={[0.25, 0, 0]} scale={[0.56, 0.03, 0.38]} />
      {label ? <Label lines={[label]} w={0.38} h={0.14} position={[0, 0.5, 0.158]} bg={null} fg="#ffffff" /> : null}
      <mesh geometry={G.cylLo} material={mat('#26232f')} position={[mic[0], (base[1] + mic[1]) / 2, (base[2] + mic[2]) / 2]} rotation={[Math.atan2(dz, dy), 0, 0]} scale={[0.008, Math.hypot(dy, dz), 0.008]} />
      <mesh geometry={G.sphereLo} material={mat('#26232f')} position={mic} scale={0.022} />
    </group>
  );
};

/* Clous de couleur pour la foule : pancarte « GÉRARD PRÉSIDENT » au bout d'un bâton. */
export const Placard: React.FC<{ s: number; text: string[]; color?: string; position?: V3; rotation?: V3 }> = ({ s, text, color = '#fbf8f2', position, rotation }) => (
  <group position={position} rotation={rotation} scale={s}>
    <mesh geometry={G.cylLo} material={mat('#c58a52')} position={[0, 0.35, -0.01]} scale={[0.02, 0.7, 0.02]} />
    <mesh geometry={G.box} material={mat(color)} position={[0, 0.82, -0.03]} scale={[0.82, 0.46, 0.03]} />
    <Label lines={text} w={0.76} h={0.4} position={[0, 0.82, -0.0135]} bg={color} fg="#2450d8" res={512} />
  </group>
);

/* Barre de tribunal / rambarde. */
export const Rail: React.FC<{ w: number; h: number; position?: V3; rotY?: number; color?: string }> = ({ w, h, position, rotY = 0, color = '#b9774a' }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh geometry={G.rbox} material={mat(color)} position={[0, h, 0]} scale={[w, h * 0.09, h * 0.12]} />
    {Array.from({ length: Math.max(2, Math.round(w / (h * 0.35))) }, (_, i) => i).map((i, _, a) => (
      <mesh key={i} geometry={G.cylLo} material={mat(color)} position={[-w / 2 + (w * (i + 0.5)) / a.length, h / 2, 0]} scale={[h * 0.04, h, h * 0.04]} />
    ))}
  </group>
);

/* Portant de vêtements avec étiquettes de taille. */
export const Rack: React.FC<{ s: number; position?: V3; rotY?: number; items: { size: string; scale: number; color: string }[]; t: number; swing?: number; xs?: number[] }> = ({ s, position, rotY = 0, items, t, swing = 0, xs }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={s}>
    {[-0.8, 0.8].map((x) => (
      <mesh key={x} geometry={G.cylLo} material={mat('#c9c3dc', { metal: 0.6, rough: 0.3 })} position={[x, 0.8, 0]} scale={[0.025, 1.6, 0.025]} />
    ))}
    <mesh geometry={G.cylLo} material={mat('#c9c3dc', { metal: 0.6, rough: 0.3 })} position={[0, 1.6, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.022, 1.62, 0.022]} />
    {items.map((it, i) => {
      const x = xs?.[i] ?? -0.6 + (1.2 * i) / Math.max(1, items.length - 1);
      const a = swing * 0.12 * Math.sin(t * 7 + i) * Math.exp(-2 * t);
      return (
        <group key={i} position={[x, 1.6, 0]} rotation={[0, 0, a]}>
          <mesh geometry={G.torus} material={mat('#8f8aa3')} position={[0, 0.03, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.03, 0.03, 0.02]} />
          <group position={[0, -0.06, 0]} scale={it.scale}>
            <mesh geometry={G.rbox} material={mat(it.color)} position={[0, -0.28, 0]} scale={[0.36, 0.5, 0.05]} />
            {[-1, 1].map((sx) => (
              <mesh key={sx} geometry={G.rbox} material={mat(it.color)} position={[sx * 0.22, -0.1, 0]} rotation={[0, 0, sx * 0.7]} scale={[0.12, 0.2, 0.05]} />
            ))}
          </group>
          {/* Étiquette de taille, bien lisible, qui pend devant le vêtement (centrée sur le cintre) */}
          <mesh geometry={G.cylLo} material={mat('#fbf8f2')} position={[0, -0.13, 0.05]} scale={[0.003, 0.2, 0.003]} />
          <Label lines={[it.size]} w={0.22 + 0.03 * Math.max(0, it.size.length - 3)} h={0.13} position={[0, -0.27, 0.055]} bg="#fbf8f2" fg="#ff3347" border="#ff3347" res={512} />
        </group>
      );
    })}
  </group>
);

/* -------------------------------------------------------------------------- */
/*  Ville                                                                        */
/* -------------------------------------------------------------------------- */

const facadeDraw = (color: string, lit: number, seed: number): Draw => (g, w, h) => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  const cols = 3;
  const rows = 5;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = w * (0.12 + c * 0.29);
      const y = h * (0.06 + r * 0.185);
      const on = hash(r * 7 + c * 3 + seed) < lit;
      g.fillStyle = on ? '#ffe7a8' : '#9fc7ff';
      rr(g, x, y, w * 0.18, h * 0.12, 8);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(x, y + h * 0.12, w * 0.18, h * 0.012);
    }
  g.fillStyle = 'rgba(0,0,0,0.08)';
  g.fillRect(0, 0, w, h * 0.015);
};

/* Immeuble pastel (fenêtres peintes). */
export const Building: React.FC<{ w: number; h: number; d: number; color: string; position?: V3; rotY?: number; lit?: number; seed?: number }> = ({ w, h, d, color, position, rotY = 0, lit = 0, seed = 0 }) => {
  const tex = useTex(256, 512, facadeDraw(color, lit, seed), `${color}${lit}${seed}`);
  const fm = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: new THREE.Color('#ffd58a'), emissiveIntensity: lit > 0 ? 0.0 : 0 }), [tex, lit]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={G.box} material={mat(color, { rough: 0.85 })} position={[0, h / 2, 0]} scale={[w, h, d]} />
      <mesh geometry={G.plane} material={fm} position={[0, h / 2, d / 2 + 0.005]} scale={[w * 0.98, h * 0.98, 1]} />
      <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, h + 0.05, 0]} scale={[w * 1.04, 0.1, d * 1.04]} />
    </group>
  );
};

export const LampPost: React.FC<{ h: number; position?: V3; on?: number }> = ({ h, position, on = 0 }) => (
  <group position={position} scale={h}>
    <mesh geometry={G.cylLo} material={mat('#3a3647')} position={[0, 0.5, 0]} scale={[0.025, 1, 0.025]} />
    <mesh geometry={G.sphere} material={mat('#fff4cf', { emissive: '#ffd98a', ei: 0.3 + 1.2 * on })} position={[0, 1.02, 0]} scale={[0.07, 0.09, 0.07]} />
    <mesh geometry={G.cone} material={mat('#3a3647')} position={[0, 1.11, 0]} scale={[0.09, 0.06, 0.09]} />
  </group>
);

export const Tree: React.FC<{ h: number; position?: V3; color?: string; seed?: number }> = ({ h, position, color = '#8ed16f', seed = 0 }) => (
  <group position={position} scale={h}>
    <mesh geometry={G.cylLo} material={mat('#a8714a')} position={[0, 0.25, 0]} scale={[0.05, 0.5, 0.05]} />
    {[0, 1, 2].map((i) => (
      <mesh key={i} geometry={G.sphere} material={mat(color)} position={[(hash(i + seed) - 0.5) * 0.25, 0.62 + i * 0.12, (hash(i * 3 + seed) - 0.5) * 0.2]} scale={0.24 - i * 0.04} />
    ))}
  </group>
);

/* Vêtements vides au sol (après les poufs) : cravate, chapeau, chemise, chaussures. */
export const EmptyClothes: React.FC<{ s: number; position?: V3; rotY?: number; kind: number; color?: string }> = ({ s, position, rotY = 0, kind, color }) => {
  const c = color ?? pastel(kind * 5 + 2);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      {kind % 4 === 0 ? (
        <>
          <mesh geometry={G.rbox} material={mat(c)} position={[0, 0.02, 0]} scale={[0.5, 0.04, 0.6]} />
          {[-1, 1].map((sx) => (
            <mesh key={sx} geometry={G.rbox} material={mat(c)} position={[sx * 0.33, 0.02, 0.16]} rotation={[0, sx * 0.6, 0]} scale={[0.14, 0.035, 0.32]} />
          ))}
          <mesh geometry={G.cone} material={mat('#ff3347')} position={[0, 0.045, 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.05, 0.3, 0.01]} />
        </>
      ) : null}
      {kind % 4 === 1 ? (
        <>
          <mesh geometry={G.cyl} material={mat('#3a3647')} position={[0, 0.012, 0]} scale={[0.26, 0.02, 0.26]} />
          <mesh geometry={G.cyl} material={mat('#3a3647')} position={[0, 0.1, 0]} scale={[0.15, 0.16, 0.15]} />
          <mesh geometry={G.cyl} material={mat('#ff6f91')} position={[0, 0.05, 0]} scale={[0.155, 0.04, 0.155]} />
        </>
      ) : null}
      {kind % 4 === 2 ? (
        <>
          {[-1, 1].map((sx) => (
            <mesh key={sx} geometry={G.sphere} material={mat('#5a3a2a', { rough: 0.4 })} position={[sx * 0.09, 0.04, sx * 0.03]} rotation={[0, sx * 0.2, 0]} scale={[0.07, 0.05, 0.15]} />
          ))}
        </>
      ) : null}
      {kind % 4 === 3 ? (
        <>
          <mesh geometry={G.rbox} material={mat(c)} position={[0, 0.02, 0]} scale={[0.4, 0.035, 0.42]} rotation={[0, 0.3, 0]} />
          <mesh geometry={G.box} material={mat('#ff3347')} position={[0.05, 0.04, 0.02]} rotation={[0, 0.3, 0]} scale={[0.05, 0.01, 0.35]} />
        </>
      ) : null}
    </group>
  );
};

/* Fenêtre avec volets (vue de la rue) : shut 0 → 1 (volet fermé). */
export const ShutterWindow: React.FC<{ w: number; h: number; shut: number; position?: V3; glow?: number; color?: string }> = ({ w, h, shut, position, glow = 0.9, color = '#5fa8d3' }) => {
  const a = (1 - ease.out(clamp(shut))) * 1.75;
  return (
    <group position={position}>
      <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, 0, 0.01]} scale={[w + 0.08, h + 0.08, 0.04]} />
      <mesh geometry={G.plane} material={mat('#ffd98a', { emissive: '#ffc46b', ei: glow })} position={[0, 0, 0.032]} scale={[w, h, 1]} />
      <mesh geometry={G.box} material={mat('#fbf8f2')} position={[0, 0, 0.04]} scale={[0.025, h, 0.02]} />
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (w / 2 + 0.04), 0, 0.06]} rotation={[0, -sx * a, 0]}>
          <mesh geometry={G.box} material={mat(color)} position={[-sx * (w / 4 + 0.005), 0, 0]} scale={[w / 2 + 0.01, h + 0.04, 0.03]} />
          {[-0.3, -0.1, 0.1, 0.3].map((y) => (
            <mesh key={y} geometry={G.box} material={mat('#' + new THREE.Color(color).multiplyScalar(0.8).getHexString())} position={[-sx * (w / 4 + 0.005), y * h, 0.018]} scale={[w / 2 - 0.04, 0.02, 0.01]} />
          ))}
        </group>
      ))}
    </group>
  );
};

/* Statue (piédestal) : socle en pierre + plaque. */
export const Pedestal: React.FC<{ w: number; h: number; position?: V3; text?: string }> = ({ w, h, position, text }) => (
  <group position={position}>
    <mesh geometry={G.rbox} material={mat('#e9e2d4', { rough: 0.9 })} position={[0, h / 2, 0]} scale={[w, h, w]} />
    <mesh geometry={G.rbox} material={mat('#f4efe4', { rough: 0.9 })} position={[0, h + 0.04, 0]} scale={[w * 1.1, 0.08, w * 1.1]} />
    {text ? <Label lines={[text]} w={w * 0.7} h={h * 0.25} position={[0, h * 0.55, w / 2 + 0.005]} bg="#c9a04a" fg="#3a2a10" /> : null}
  </group>
);

/* Une petite étoile scintillante (pour les yeux émerveillés / l'ambiance). */
export const Sparkle: React.FC<{ s: number; position: V3; t: number; seed?: number; color?: string }> = ({ s, position, t, seed = 0, color = '#ffd34d' }) => {
  const k = 0.6 + 0.4 * Math.sin(t * 9 + seed * 2.3);
  return (
    <group position={position} rotation={[0, 0, t * 2 + seed]} scale={s * k}>
      <mesh geometry={G.box} material={mat(color, { emissive: color, ei: 0.9 })} scale={[1, 0.2, 0.2]} />
      <mesh geometry={G.box} material={mat(color, { emissive: color, ei: 0.9 })} scale={[0.2, 1, 0.2]} />
    </group>
  );
};

export const OnAir: React.FC<{ s: number; position?: V3; on: number }> = ({ s, position, on }) => (
  <group position={position} scale={s}>
    <mesh geometry={G.rbox} material={mat('#26232f')} scale={[1, 0.36, 0.12]} />
    <Label lines={['ON AIR']} w={0.9} h={0.28} position={[0, 0, 0.065]} bg={on > 0.5 ? '#ff3347' : '#5a2430'} fg={on > 0.5 ? '#ffffff' : '#a86a74'} glow={on > 0.5 ? 0.9 : 0.05} />
  </group>
);

/* Bureau en bois pour le juge (h = hauteur). */
export const Bench: React.FC<{ w: number; h: number; position?: V3 }> = ({ w, h, position }) => (
  <group position={position}>
    <mesh geometry={G.rbox} material={mat('#a8693f')} position={[0, h / 2, 0]} scale={[w, h, 0.7]} />
    <mesh geometry={G.rbox} material={mat('#c58a52')} position={[0, h + 0.03, 0.02]} scale={[w * 1.04, 0.06, 0.8]} />
    <mesh geometry={G.rbox} material={mat('#8c5530')} position={[0, h * 0.55, 0.351]} scale={[w * 0.9, h * 0.6, 0.02]} />
    <Label lines={['JUSTICE']} w={Math.min(w * 0.6, 1.1)} h={0.26} position={[0, h * 0.55, 0.365]} bg={null} fg="#ffd166" />
  </group>
);

export const Gavel: React.FC<{ s: number; position?: V3; rotation?: V3 }> = ({ s, position, rotation }) => (
  <group position={position} rotation={rotation} scale={s}>
    <mesh geometry={G.cyl} material={mat('#7a4a2a')} position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.12, 0.42, 0.12]} />
    <mesh geometry={G.cylLo} material={mat('#a8693f')} position={[0, -0.35, 0]} scale={[0.04, 0.6, 0.04]} />
  </group>
);

/* Un nuage de dessin animé (ciel). */
export const Cloud: React.FC<{ s: number; position: V3 }> = ({ s, position }) => (
  <group position={position} scale={s}>
    {[
      [0, 0, 0, 0.5],
      [0.45, -0.08, 0, 0.36],
      [-0.45, -0.1, 0, 0.34],
      [0.2, 0.22, -0.05, 0.36],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} geometry={G.sphereLo} material={mat('#ffffff', { rough: 0.9 })} position={[x, y, z]} scale={r} userData={{ noShadow: true }} />
    ))}
  </group>
);

export const winMix = win;
