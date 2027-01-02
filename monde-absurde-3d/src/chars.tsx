import React, { useMemo } from 'react';
import * as THREE from 'three';
import { C, G, V3, capsule, clamp, ease, mat, mix, noise, win, wobble } from './lib';

/*
 * Les bonshommes : corps capsule, grosse tête ronde, yeux noirs ronds, petits bras et jambes (look jouet mat).
 * Tout est dessiné pour une taille de 1 (pieds à 0, haut du crâne à 1), puis mis à l'échelle (`size`, en mètres).
 * Kévin : bleu, cravate rouge. Léa : rose, queue de cheval. Gérard : grand, trench beige, chapeau, lunettes noires.
 */

export type Look = {
  body: string;
  head?: string;
  feet?: string;
  tie?: string;
  ponytail?: string;
  hair?: string;
  apron?: string;
  diaper?: boolean;
  glasses?: number; // 0 : non, 1 : sur les yeux, 2 : descendues sur le nez
  hat?: boolean;
  sash?: boolean;
  wig?: boolean;
  bowtie?: string;
  headset?: boolean;
  crumbs?: boolean;
  mustache?: string;
  cheeks?: boolean;
};

export type Pose = {
  walk?: number; // phase de marche (en pas)
  walkAmp?: number;
  armL?: [number, number]; // [vers l'avant, sur le côté] en radians
  armR?: [number, number];
  lean?: number;
  twist?: number;
  turn?: number;
  nod?: number;
  tilt?: number;
  look?: [number, number];
  blink?: number;
  wink?: number;
  mouth?: number;
  smile?: number;
  brow?: number;
  shock?: number;
  sq?: number; // écrasement / étirement (1 = normal)
  hop?: number; // saut (en tailles)
  sit?: number;
};

export const KEVIN: Look = { body: C.kevin, head: C.kevinHead, tie: C.tie, feet: '#2a3a7a' };
export const LEA: Look = { body: C.lea, head: C.leaHead, hair: C.leaHair, ponytail: C.leaHair, feet: '#a8346c' };

const darker = (c: string, k = 0.75) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
const blush = (c: string) => `#${new THREE.Color(c).lerp(new THREE.Color('#ff5d8f'), 0.45).getHexString()}`;

/* Bouche : sourire fermé (arc) ou ouverte (ovale sombre + langue). */
const Mouth: React.FC<{ open: number; smile: number }> = ({ open, smile }) => {
  if (open > 0.06) {
    return (
      <group position={[0, -0.075, 0.19]}>
        <mesh geometry={G.sphere} material={mat('#3a0b1c', { rough: 0.5 })} scale={[0.05 + 0.01 * open, 0.012 + 0.05 * open, 0.03]} />
        {open > 0.3 ? <mesh geometry={G.sphere} material={mat('#ff6f91')} position={[0, -0.012 - 0.025 * open, 0.012]} scale={[0.03, 0.014, 0.02]} /> : null}
      </group>
    );
  }
  const s = Math.abs(smile) < 0.05 ? 0.05 : smile;
  return (
    <mesh
      geometry={G.smile}
      material={mat('#2a0d1a', { rough: 0.5 })}
      position={[0, -0.07 + (s > 0 ? 0.012 : -0.01), 0.198]}
      rotation={[0, 0, s > 0 ? Math.PI : 0]}
      scale={[0.042, 0.042 * Math.min(Math.abs(s), 1), 0.042]}
    />
  );
};

const Eye: React.FC<{ x: number; look: [number, number]; close: number; shock: number }> = ({ x, look, close, shock }) => {
  const k = 1 + 0.35 * shock;
  return (
    <group position={[x + look[0] * 0.03, 0.035 + look[1] * 0.02, 0.183]}>
      <mesh geometry={G.sphere} material={mat('#0f0b16', { rough: 0.25 })} scale={[0.036 * k, 0.04 * k * (1 - 0.93 * close), 0.02]} />
      {close < 0.5 ? (
        <mesh geometry={G.sphereLo} material={mat('#ffffff', { emissive: '#ffffff', ei: 0.9 })} position={[0.012 * k, 0.016 * k, 0.016]} scale={0.0105 * k} />
      ) : null}
    </group>
  );
};

/* Chapeau mou (feutre) : bord, calotte, ruban. Coordonnées « tête » (rayon 0,21). */
export const Fedora: React.FC<{ color?: string }> = ({ color = '#6e5a44' }) => (
  <group position={[0, 0.15, 0.005]} rotation={[-0.12, 0, 0.04]}>
    <mesh geometry={G.cyl} material={mat(color)} scale={[0.27, 0.014, 0.27]} castShadow />
    <mesh geometry={G.cyl} material={mat('#2b2018')} position={[0, 0.025, 0]} scale={[0.17, 0.032, 0.17]} />
    <mesh geometry={G.cyl} material={mat(color)} position={[0, 0.085, 0]} scale={[0.155, 0.12, 0.155]} />
    <mesh geometry={G.sphere} material={mat(color)} position={[0, 0.142, 0]} scale={[0.155, 0.04, 0.155]} />
  </group>
);

/* Lunettes noires : 1 = sur les yeux, 2 = descendues sur le bout du nez. */
export const Shades: React.FC<{ mode: number }> = ({ mode }) => {
  const low = mode === 2;
  return (
    <group position={[0, low ? -0.025 : 0.035, low ? 0.215 : 0.208]} rotation={[low ? 0.25 : 0, 0, 0]}>
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={G.rboxSoft} material={mat('#0b0b10', { rough: 0.18, metal: 0.2 })} position={[sx * 0.075, 0, 0]} scale={[0.1, 0.07, 0.022]} />
      ))}
      <mesh geometry={G.box} material={mat('#0b0b10', { rough: 0.3 })} position={[0, 0.012, 0]} scale={[0.06, 0.012, 0.012]} />
      {[-1, 1].map((sx) => (
        <mesh key={`b${sx}`} geometry={G.box} material={mat('#0b0b10')} position={[sx * 0.13, 0.01, -0.07]} rotation={[0, sx * 0.35, 0]} scale={[0.01, 0.012, 0.15]} />
      ))}
    </group>
  );
};

/* Écharpe tricolore (bleu, blanc, rouge) en bandoulière. */
const useTricolor = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 96;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    ['#2450d8', '#ffffff', '#e8283a'].forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(0, i * 32, 8, 32);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
  }, []);

export const Sash: React.FC<{ r?: number; y?: number }> = ({ r = 0.185, y = 0.42 }) => {
  const m = useTricolor();
  return (
    <mesh position={[0, y, 0]} rotation={[0.15, 0, 0.75]} scale={[r, r * 1.35, r]} material={m}>
      <torusGeometry args={[1, 0.17, 10, 48]} />
    </mesh>
  );
};

export type BonhommeProps = {
  size: number;
  look: Look;
  pose?: Pose;
  position?: V3;
  rotY?: number;
  handR?: React.ReactNode;
  handL?: React.ReactNode;
  visible?: boolean;
};

/* Le bonhomme complet. */
export const Bonhomme: React.FC<BonhommeProps> = ({ size, look, pose = {}, position = [0, 0, 0], rotY = 0, handR, handL, visible = true }) => {
  if (!visible || size <= 0) return null;
  const head = look.head ?? look.body;
  const feet = look.feet ?? darker(look.body, 0.6);
  const walk = pose.walk ?? 0;
  const amp = pose.walkAmp ?? (pose.walk !== undefined ? 0.55 : 0);
  const sw = Math.sin(2 * Math.PI * walk);
  const sq = pose.sq ?? 1;
  const hop = (pose.hop ?? 0) + (amp > 0 ? 0.025 * Math.abs(Math.cos(2 * Math.PI * walk)) : 0);
  const sit = pose.sit ?? 0;
  const armL = pose.armL ?? [amp * 0.8 * sw, 0.12];
  const armR = pose.armR ?? [-amp * 0.8 * sw, 0.12];
  const legL = -amp * sw - 1.45 * sit;
  const legR = amp * sw - 1.45 * sit;
  const look2: [number, number] = pose.look ?? [0, 0];
  const blink = pose.blink ?? 0;
  const xz = 1 / Math.sqrt(Math.max(sq, 0.2));
  const cheeks = look.cheeks ?? true;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <group scale={[size * xz, size * sq, size * xz]} position={[0, hop * size, 0]}>
        {/* Jambes et pieds */}
        {[
          [-0.075, legL],
          [0.075, legR],
        ].map(([x, a]) => (
          <group key={x} position={[x, 0.22, 0]} rotation={[a, 0, 0]}>
            <mesh geometry={capsule(0.046, 0.1)} material={mat(look.body)} position={[0, -0.1, 0]} castShadow />
            <mesh geometry={G.sphere} material={mat(feet)} position={[0, -0.19, 0.028]} scale={[0.06, 0.036, 0.085]} castShadow />
          </group>
        ))}
        {look.diaper ? <mesh geometry={G.sphere} material={mat('#fdfbf6')} position={[0, 0.2, 0]} scale={[0.2, 0.12, 0.19]} castShadow /> : null}
        {/* Haut du corps (pivote aux hanches) */}
        <group position={[0, 0.22, 0]} rotation={[pose.lean ?? 0, pose.twist ?? 0, 0]}>
          <mesh geometry={capsule(0.17, 0.2)} material={mat(look.body)} position={[0, 0.2, 0]} castShadow receiveShadow />
          {look.apron ? (
            <group>
              <mesh geometry={G.rbox} material={mat(look.apron)} position={[0, 0.14, 0.158]} scale={[0.25, 0.3, 0.03]} castShadow />
              <mesh geometry={G.rbox} material={mat(darker(look.apron, 0.9))} position={[0, 0.08, 0.178]} scale={[0.13, 0.09, 0.03]} />
            </group>
          ) : null}
          {look.tie ? (
            <group>
              <mesh geometry={G.box} material={mat(look.tie)} position={[0, 0.39, 0.148]} rotation={[0.35, 0, 0]} scale={[0.05, 0.036, 0.03]} castShadow />
              <mesh geometry={G.cone} material={mat(look.tie)} position={[0, 0.28, 0.172]} rotation={[Math.PI, Math.PI / 4, 0]} scale={[0.048, 0.19, 0.048 * 0.35]} castShadow />
            </group>
          ) : null}
          {look.bowtie ? (
            <group position={[0, 0.38, 0.152]}>
              {[-1, 1].map((sx) => (
                <mesh key={sx} geometry={G.cone} material={mat(look.bowtie!)} position={[sx * 0.03, 0, 0]} rotation={[0, 0, (sx * Math.PI) / 2]} scale={[0.026, 0.05, 0.016]} />
              ))}
            </group>
          ) : null}
          {look.sash ? <Sash /> : null}
          {/* Bras */}
          {[
            [-1, armL, handL],
            [1, armR, handR],
          ].map(([sx, a, hand]) => {
            const s = sx as number;
            const [fwd, side] = a as [number, number];
            return (
              <group key={s} position={[s * 0.155, 0.37, 0]} rotation={[-fwd, 0, s * side]}>
                <mesh geometry={capsule(0.04, 0.11)} material={mat(look.body)} position={[0, -0.085, 0]} castShadow />
                <mesh geometry={G.sphere} material={mat(head)} position={[0, -0.18, 0]} scale={0.05} castShadow />
                {hand ? <group position={[0, -0.18, 0]}>{hand as React.ReactNode}</group> : null}
              </group>
            );
          })}
          {/* Tête */}
          <group position={[0, 0.57, 0]} rotation={[pose.nod ?? 0, pose.turn ?? 0, pose.tilt ?? 0]}>
            <mesh geometry={G.sphere} material={mat(head)} scale={0.212} castShadow receiveShadow />
            {cheeks ? (
              <>
                <mesh geometry={G.sphereLo} material={mat(blush(head))} position={[-0.125, -0.035, 0.155]} scale={[0.036, 0.024, 0.02]} />
                <mesh geometry={G.sphereLo} material={mat(blush(head))} position={[0.125, -0.035, 0.155]} scale={[0.036, 0.024, 0.02]} />
              </>
            ) : null}
            <Eye x={-0.072} look={look2} close={blink} shock={pose.shock ?? 0} />
            <Eye x={0.072} look={look2} close={Math.max(blink, pose.wink ?? 0)} shock={pose.shock ?? 0} />
            {pose.brow !== undefined ? (
              <>
                <mesh geometry={capsule(0.011, 0.04)} material={mat('#1a1222')} position={[-0.072, 0.105 + 0.015 * Math.abs(pose.brow), 0.178]} rotation={[0, 0, Math.PI / 2 - 0.45 * pose.brow]} />
                <mesh geometry={capsule(0.011, 0.04)} material={mat('#1a1222')} position={[0.072, 0.105 + 0.015 * Math.abs(pose.brow), 0.178]} rotation={[0, 0, Math.PI / 2 + 0.45 * pose.brow]} />
              </>
            ) : null}
            <Mouth open={pose.mouth ?? 0} smile={pose.smile ?? 0.6} />
            {look.crumbs
              ? [0, 1, 2, 3, 4].map((k) => (
                  <mesh key={k} geometry={G.sphereLo} material={mat('#b97a3c')} position={[-0.05 + k * 0.025, -0.1 - 0.012 * (k % 2), 0.19 - 0.01 * Math.abs(k - 2)]} scale={0.009 + 0.003 * (k % 2)} />
                ))
              : null}
            {look.mustache ? <mesh geometry={capsule(0.016, 0.07)} material={mat(look.mustache)} position={[0, -0.04, 0.2]} rotation={[0, 0, Math.PI / 2]} /> : null}
            {look.hair ? <mesh geometry={G.sphere} material={mat(look.hair)} position={[0, 0.026, -0.032]} scale={[0.224, 0.222, 0.222]} castShadow /> : null}
            {look.ponytail ? (
              <group position={[0, 0.07, -0.2]} rotation={[0.5 + 0.08 * Math.sin(walk * 6.28 + 1), 0, 0]}>
                <mesh geometry={G.torus} material={mat('#ffd166')} scale={0.035} rotation={[Math.PI / 2, 0, 0]} />
                <mesh geometry={G.sphere} material={mat(look.ponytail)} position={[0, -0.1, -0.02]} scale={[0.065, 0.13, 0.065]} castShadow />
              </group>
            ) : null}
            {look.wig
              ? [-1, 1].flatMap((sx) =>
                  [0, 1, 2].map((k) => (
                    <mesh key={`${sx}${k}`} geometry={G.sphere} material={mat('#f4f1ea')} position={[sx * 0.19, 0.05 - k * 0.08, -0.03]} scale={0.065} />
                  )),
                )
              : null}
            {look.wig ? <mesh geometry={G.sphere} material={mat('#f4f1ea')} position={[0, 0.12, -0.02]} scale={[0.2, 0.12, 0.2]} /> : null}
            {look.headset ? (
              <group>
                <mesh geometry={G.torus} material={mat('#26232f')} position={[0, 0.02, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.225, 0.225, 0.08]} />
                {[-1, 1].map((sx) => (
                  <mesh key={sx} geometry={G.cyl} material={mat('#26232f')} position={[sx * 0.21, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.065, 0.04, 0.065]} />
                ))}
              </group>
            ) : null}
            {look.glasses ? <Shades mode={look.glasses} /> : null}
            {look.hat ? <Fedora /> : null}
          </group>
        </group>
      </group>
    </group>
  );
};

/* Mini simplifié pour les foules (moins de maillages) : corps, tête, yeux, bras. */
export const Mini: React.FC<{ size: number; color: string; position: V3; rotY?: number; t: number; seed: number; mode?: 'idle' | 'cheer' | 'run' | 'panic' | 'walk'; arms?: number; sign?: React.ReactNode; shock?: number }> = ({
  size,
  color,
  position,
  rotY = 0,
  t,
  seed,
  mode = 'idle',
  arms,
  sign,
  shock = 0,
}) => {
  const ph = t * (mode === 'run' || mode === 'panic' ? 7 : mode === 'cheer' ? 3.2 : 2) + seed * 0.37;
  const hop = mode === 'cheer' ? 0.12 * Math.abs(Math.sin(Math.PI * ph)) : mode === 'run' || mode === 'panic' ? 0.06 * Math.abs(Math.sin(Math.PI * ph)) : 0.01 * Math.sin(ph);
  const sq = 1 + (mode === 'cheer' ? 0.1 * Math.cos(2 * Math.PI * ph) : 0.03 * Math.sin(ph * 2));
  const rock = mode === 'walk' || mode === 'run' || mode === 'panic' ? 0.12 * Math.sin(Math.PI * ph) : 0.04 * noise(t, seed);
  const up = arms ?? (mode === 'cheer' || mode === 'panic' ? 2.5 + 0.35 * Math.sin(ph * 6.28) : 0.15);
  const xz = 1 / Math.sqrt(sq);
  return (
    <group position={position} rotation={[0, rotY, rock]}>
      <group scale={[size * xz, size * sq, size * xz]} position={[0, hop * size, 0]}>
        <mesh geometry={capsule(0.2, 0.22)} material={mat(color)} position={[0, 0.34, 0]} castShadow />
        <mesh geometry={G.sphere} material={mat(color)} position={[0, 0.76, 0]} scale={0.23} castShadow />
        {[-1, 1].map((sx) => (
          <group key={sx} position={[sx * 0.075, 0.79, 0.192]}>
            <mesh geometry={G.sphereLo} material={mat('#0f0b16', { rough: 0.25 })} scale={[0.04 * (1 + 0.4 * shock), 0.046 * (1 + 0.4 * shock), 0.02]} />
          </group>
        ))}
        {[-1, 1].map((sx) => (
          <group key={`a${sx}`} position={[sx * 0.19, 0.5, 0]} rotation={[0, 0, sx * (up + (mode === 'panic' ? 0.4 * Math.sin(ph * 9 + sx) : 0))]}>
            <mesh geometry={capsule(0.045, 0.12)} material={mat(color)} position={[0, -0.1, 0]} />
          </group>
        ))}
        {[-1, 1].map((sx) => (
          <mesh key={`l${sx}`} geometry={capsule(0.05, 0.08)} material={mat(darker(color, 0.7))} position={[sx * 0.08, 0.08 + (mode === 'run' || mode === 'panic' ? 0.04 * Math.sin(Math.PI * 2 * ph + sx) : 0), 0]} />
        ))}
        {sign ? <group position={[0, 1.0, 0.05]}>{sign}</group> : null}
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Gérard (2,1 m) : trench beige, chapeau, lunettes noires, gants noirs.        */
/*  Sa tête est celle de Kévin (bleue) — le spectateur attentif peut le voir.   */
/* -------------------------------------------------------------------------- */

export type GerardPose = { walk?: number; armL?: number; armR?: number; turn?: number; nod?: number; mouth?: number; sq?: number; coat?: number; unbutton?: number };

export const Gerard: React.FC<{ position?: V3; rotY?: number; pose?: GerardPose; scale?: number }> = ({ position = [0, 0, 0], rotY = 0, pose = {}, scale = 1 }) => {
  const walk = pose.walk ?? 0;
  const moving = pose.walk !== undefined;
  const sw = moving ? Math.sin(2 * Math.PI * walk) : 0;
  const coat = pose.coat ?? 1; // 1 = porté, 0 = tombé (géré par la scène de la chute)
  const sq = pose.sq ?? 1;
  const bob = moving ? 0.03 * Math.abs(Math.cos(2 * Math.PI * walk)) : 0;
  const open = clamp(pose.unbutton ?? 0);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={[scale / Math.sqrt(sq), scale * sq, scale / Math.sqrt(sq)]}>
      <group position={[0, bob, 0]}>
        {/* Jambes de pantalon et chaussures (qui dépassent du trench) */}
        {[-1, 1].map((sx) => (
          <group key={sx} position={[sx * 0.12, 0.6, 0]} rotation={[sx * 0.4 * sw, 0, 0]}>
            <mesh geometry={capsule(0.075, 0.45)} material={mat('#3b3a4a')} position={[0, -0.3, 0]} castShadow />
            <mesh geometry={G.sphere} material={mat('#3a2418', { rough: 0.4 })} position={[0, -0.57, 0.06]} scale={[0.095, 0.06, 0.16]} castShadow />
          </group>
        ))}
        {coat > 0 ? (
          <group>
            {/* Bas du trench, évasé */}
            <mesh geometry={G.cyl} material={mat(C.trench)} position={[0, 0.98, 0]} scale={[0.36, 0.82, 0.3]} castShadow receiveShadow />
            <mesh geometry={G.cone} material={mat(C.trench)} position={[0, 0.98, 0]} rotation={[Math.PI, 0, 0]} scale={[0.37, 0.0001, 0.31]} />
            {/* Haut du corps */}
            <mesh geometry={capsule(0.27, 0.36)} material={mat(C.trench)} position={[0, 1.55, 0]} scale={[1.08, 1, 0.86]} castShadow receiveShadow />
            {/* Ceinture et boucle */}
            <mesh geometry={G.torus} material={mat(C.trenchDark)} position={[0, 1.33, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.315, 0.27, 0.22]} />
            <mesh geometry={G.rbox} material={mat('#5b4630')} position={[0, 1.33, 0.27]} scale={[0.08, 0.06, 0.02]} />
            {/* Revers, croisure et boutons (s'ouvrent quand il déboutonne) */}
            {[-1, 1].map((sx) => (
              <mesh key={`r${sx}`} geometry={G.box} material={mat(C.trenchDark)} position={[sx * (0.08 + 0.06 * open), 1.62, 0.235]} rotation={[0.2, sx * 0.3, sx * 0.35]} scale={[0.1, 0.3, 0.02]} />
            ))}
            {[0, 1, 2].flatMap((k) =>
              [-1, 1].map((sx) => (
                <mesh key={`b${k}${sx}`} geometry={G.cyl} material={mat('#3b2a1c', { rough: 0.35 })} position={[sx * (0.085 + 0.05 * open), 1.48 - k * 0.15 + (k > 0 ? 0 : 0.04), 0.252 - 0.01 * k]} rotation={[Math.PI / 2, 0, 0]} scale={[0.022, 0.012, 0.022]} />
              )),
            )}
            {/* Col relevé */}
            <mesh material={mat(C.trench)} position={[0, 1.86, 0]} castShadow>
              <cylinderGeometry args={[0.17, 0.2, 0.16, 28, 1, true, -2.6, 5.2]} />
            </mesh>
            {/* Manches + gants noirs */}
            {[
              [-1, pose.armL ?? 0.06 + 0.25 * sw],
              [1, pose.armR ?? 0.06 - 0.25 * sw],
            ].map(([sx, a]) => (
              <group key={`m${sx}`} position={[sx * 0.33, 1.74, 0]} rotation={[-(a as number), 0, sx * 0.1]}>
                <mesh geometry={capsule(0.085, 0.5)} material={mat(C.trench)} position={[0, -0.32, 0]} castShadow />
                <mesh geometry={G.sphere} material={mat('#16141c', { rough: 0.35 })} position={[0, -0.64, 0.01]} scale={[0.075, 0.09, 0.07]} castShadow />
              </group>
            ))}
          </group>
        ) : null}
        {/* La tête (celle de Kévin), lunettes noires, chapeau */}
        <group position={[0, 2.0, 0.01]} rotation={[pose.nod ?? 0, pose.turn ?? 0, 0]} scale={0.62}>
          <mesh geometry={G.sphere} material={mat(C.kevinHead)} scale={0.212} castShadow />
          <Mouth open={pose.mouth ?? 0} smile={-0.15} />
          <Shades mode={1} />
          <Fedora />
        </group>
      </group>
    </group>
  );
};

/* Courbe de rétrécissement « pouf » : taille (interpolée en échelle log, petit dépassement) + écrasement. */
export const shrink = (t: number, t0: number, s0: number, s1: number, d = 0.22) => {
  if (t <= t0) return { s: s0, sq: 1 + 0.18 * ease.sine(win(t, t0 - 0.08, t0)) };
  const k = clamp((t - t0) / d);
  const s = s0 * Math.pow(s1 / s0, ease.back(k));
  const sq = 1 + (t - t0 < d ? -0.28 * Math.sin(Math.PI * k) : 0) + wobble(t, t0 + d, 0.18, 5, 8);
  return { s, sq };
};

/* Petite parole : ouverture de bouche syllabe par syllabe entre a et b (secondes). */
export const talk = (t: number, a: number, b: number, rate = 9) => (t < a || t > b ? 0 : clamp(0.25 + 0.75 * Math.abs(Math.sin(Math.PI * rate * (t - a))) * ease.sine(win(t, a, a + 0.05)) * (1 - win(t, b - 0.05, b))));

/* Clignement naturel (déterministe). */
export const blinkAt = (t: number, seed = 0) => {
  const period = 2.6 + 0.7 * Math.sin(seed);
  const ph = (t + seed * 0.53) % period;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
};

export const lerpPose = (a: Pose, b: Pose, k: number): Pose => {
  const out: Pose = { ...a, ...b };
  (Object.keys(b) as (keyof Pose)[]).forEach((key) => {
    const va = a[key];
    const vb = b[key];
    if (typeof va === 'number' && typeof vb === 'number') (out as Record<string, unknown>)[key] = mix(va, vb, k);
    else if (Array.isArray(va) && Array.isArray(vb)) (out as Record<string, unknown>)[key] = [mix(va[0], vb[0], k), mix(va[1], vb[1], k)];
  });
  return out;
};
