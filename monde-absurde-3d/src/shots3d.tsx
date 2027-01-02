import React from 'react';
import { ShotTime } from './timeline';
import { Scene3D } from './World';
import { Gerard, Human, KEVIN, LEA, extra } from './human';
import { G, V3, mat, orbit } from './lib';
import { KP } from './props';
import { SHOTS_A } from './shotsA';
import { SHOTS_B } from './shotsB';
import { SHOTS_C } from './shotsC';
import { SHOTS_D } from './shotsD';

/* Essai des personnages « presque humains » : f < 10 plan à deux, 10–19 gros plan Kévin, 20–29 gros plan Léa,
 * 30–39 Gérard et un mini sur une table à côté d'une tasse. */
const test = (s: ShotTime): Scene3D => {
  const shot = Math.min(Math.floor(s.f / 10), 3);
  const cams: { pos: V3; target: V3; fov: number }[] = [
    { pos: orbit([0, 1.1, 0], 3.7, 0.12, 0.06), target: [0, 1.06, 0], fov: 34 },
    { pos: orbit([-0.36, 1.62, 0], 0.95, 0.3, 0.03), target: [-0.36, 1.6, 0], fov: 30 },
    { pos: orbit([0.36, 1.52, 0], 0.92, -0.3, 0.03), target: [0.36, 1.5, 0], fov: 30 },
    { pos: orbit([0.2, 1.15, 0], 4.6, -0.25, 0.08), target: [0.2, 1.12, 0], fov: 36 },
  ];
  const cam = cams[shot];
  return {
    cam,
    focus: shot === 3 ? [0, 1.5, 0] : cam.target,
    range: shot === 0 ? 1.4 : shot === 3 ? 2.2 : 0.3,
    bg: '#ffd6e8',
    fog: [12, 40],
    light: { center: [0, 1, 0], size: 2.6 },
    node: (
      <group>
        <mesh geometry={G.plane} material={mat('#ffe3c8', { rough: 0.9 })} rotation={[-Math.PI / 2, 0, 0]} scale={60} />
        {shot < 3 ? (
          <>
            <Human size={1.78} look={KEVIN} position={[-0.36, 0, 0]} rotY={0.28} pose={{ smile: 0.55, rHand: [0.3, 1.02, 0.22], rFist: 0.15, rPalm: -0.6, yaw: 0.12, gaze: [0.25, 0.05] }} />
            <Human size={1.66} look={LEA} position={[0.36, 0, 0.05]} rotY={-0.3} pose={{ smile: 0.8, lHand: [-0.24, 1.0, 0.16], lPalm: 0.5, brows: 0.3, yaw: -0.08, gaze: [-0.2, 0.05] }} />
          </>
        ) : (
          <>
            <Gerard position={[-0.25, 0, 0]} rotY={0.25} />
            <mesh geometry={G.rbox} material={mat('#ffb38a')} position={[0.75, 0.37, 0.25]} scale={[0.7, 0.74, 0.6]} />
            <KP file="cup-coffee" size={0.13} position={[0.62, 0.74, 0.32]} />
            <Human size={0.2} look={extra(3)} position={[0.85, 0.74, 0.32]} rotY={-0.5} pose={{ smile: 0.4, rHand: [0.3, 1.45, 0.1], rFist: 0 }} />
          </>
        )}
      </group>
    ),
  };
};

/* Plans écrits (actes 1–6) ; les autres affichent la scène d'essai en attendant. */
const ALL: Record<string, (s: ShotTime) => Scene3D> = { ...SHOTS_A, ...SHOTS_B, ...SHOTS_C, ...SHOTS_D };
export const SHOTS3D: Record<string, (s: ShotTime) => Scene3D> = new Proxy(ALL, { get: (o, k: string) => o[k] ?? test });
