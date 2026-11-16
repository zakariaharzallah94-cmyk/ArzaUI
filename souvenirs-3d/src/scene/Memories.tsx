import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Easing, random, useCurrentFrame } from 'remotion';
import { Pose, Stickman, v } from './Stickman';
import { CYAN } from './Fx3D';
import { KEY, ORB, ORB_R, S3, lerpClamp, window01 } from '../timeline';

/*
 * La sphère-souvenir (verre physique avec réfraction), son explosion en
 * particules (THREE.Points) qui se rassemblent en une forme déformée, et la
 * dizaine de souvenirs flottants du travelling arrière.
 */

/* -------------------------------------------------------------------------- */
/*  Déformation d'un souvenir                                                   */
/* -------------------------------------------------------------------------- */

/** Rayon déformé (bosses + torsion) pour une direction donnée. amount = 0 : sphère parfaite. */
const deform = (d: THREE.Vector3, amount: number, seed: number): number =>
  1 +
  amount *
    (0.22 * Math.sin(3.1 * d.x + seed) * Math.sin(2.3 * d.y + seed * 0.7) +
      0.14 * Math.sin(4.7 * d.z + seed * 1.3) +
      0.1 * Math.sin(6.0 * d.y + 2.0 * d.x + seed));

const deformedSphere = (amount: number, seed: number, squash = 0): THREE.BufferGeometry => {
  const g = new THREE.SphereGeometry(1, 64, 48);
  const p = g.attributes.position as THREE.BufferAttribute;
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const r = deform(d, amount, seed);
    p.setXYZ(i, d.x * r * (1 + squash * 0.25), d.y * r * (1 - squash * 0.3), d.z * r);
  }
  g.computeVertexNormals();
  return g;
};

/* -------------------------------------------------------------------------- */
/*  Une sphère-souvenir : coque de verre + cœur lumineux + étincelles           */
/* -------------------------------------------------------------------------- */

type OrbLook = { tint: string; core: string; amount: number; seed: number; squash?: number };

const GlassOrb: React.FC<{ look: OrbLook; frame: number; opacity?: number; glow?: number }> = ({ look, frame, opacity = 1, glow = 1 }) => {
  const geo = useMemo(() => deformedSphere(look.amount, look.seed, look.squash ?? 0), [look.amount, look.seed, look.squash]);
  useEffect(() => () => geo.dispose(), [geo]);
  if (opacity <= 0.01) return null;
  return (
    <group>
      {/* Coque de verre : transmission + réfraction (MeshPhysicalMaterial) */}
      <mesh geometry={geo} rotation={[frame * 0.01 + look.seed, frame * 0.013, 0]}>
        <meshPhysicalMaterial
          color={look.tint}
          transmission={1}
          thickness={0.6}
          ior={1.45}
          roughness={0.06}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.05}
          iridescence={0.6}
          iridescenceIOR={1.3}
          attenuationColor={look.tint}
          attenuationDistance={1.2}
          envMapIntensity={1.6}
          transparent={opacity < 1}
          opacity={opacity}
        />
      </mesh>
      {/* Cœur lumineux : le souvenir lui-même */}
      <mesh scale={0.3 + 0.03 * Math.sin(frame * 0.2 + look.seed)}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={look.core} emissive={look.core} emissiveIntensity={1.3 * glow} toneMapped={false} transparent={opacity < 1} opacity={opacity} />
      </mesh>
      {/* Étincelles en orbite */}
      {Array.from({ length: 6 }, (_, k) => {
        const a = frame * (0.05 + k * 0.01) + k * 1.7 + look.seed;
        const r = 0.55 + 0.12 * Math.sin(k * 2.1);
        return (
          <mesh key={k} position={[Math.cos(a) * r, Math.sin(a * 1.3 + k) * 0.35, Math.sin(a) * r]} scale={0.045}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshStandardMaterial color="#ffffff" emissive={look.core} emissiveIntensity={1.8 * glow} toneMapped={false} transparent={opacity < 1} opacity={opacity} />
          </mesh>
        );
      })}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Explosion en particules (THREE.Points)                                     */
/* -------------------------------------------------------------------------- */

const N = 2200;

/* Disque doux pour chaque particule. */
const useDotTexture = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.8)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

/* Pour chaque particule : position dans la sphère, direction d'éjection, position finale (déformée). */
const PARTICLES = (() => {
  const base = new Float32Array(N * 3);
  const out = new Float32Array(N * 3);
  const target = new Float32Array(N * 3);
  const colors = new Float32Array(N * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const d = new THREE.Vector3();
  const cA = new THREE.Color(CYAN);
  const cB = new THREE.Color('#ffffff');
  const cC = new THREE.Color('#c45cff');
  for (let i = 0; i < N; i++) {
    // Répartition régulière sur la sphère (spirale de Fibonacci), un peu de volume.
    const y = 1 - (i / (N - 1)) * 2;
    const rr = Math.sqrt(1 - y * y);
    const th = golden * i;
    d.set(Math.cos(th) * rr, y, Math.sin(th) * rr);
    const depth = random(`p-depth-${i}`) < 0.75 ? 1 : 0.35 + random(`p-d2-${i}`) * 0.6;
    base.set([d.x * depth * ORB_R, d.y * depth * ORB_R, d.z * depth * ORB_R], i * 3);
    // Éjection : vers l'extérieur, avec une part de hasard et un tourbillon.
    const speed = 0.25 + random(`p-s-${i}`) * 0.55;
    const jx = (random(`p-jx-${i}`) - 0.5) * 0.35;
    const jy = (random(`p-jy-${i}`) - 0.5) * 0.35;
    const jz = (random(`p-jz-${i}`) - 0.5) * 0.35;
    out.set([(d.x + jx) * speed, (d.y + jy) * speed, (d.z + jz) * speed], i * 3);
    // Retour : la même direction, mais sur la surface déformée du nouveau souvenir.
    const r = deform(d, 0.85, 2.2) * depth * ORB_R;
    target.set([d.x * r * 1.21, d.y * r * 0.73, d.z * r], i * 3);
    const c = random(`p-c-${i}`);
    const col = c < 0.6 ? cA : c < 0.85 ? cB : cC;
    colors.set([col.r, col.g, col.b], i * 3);
  }
  return { base, out, target, colors };
})();

const Shatter: React.FC<{ frame: number }> = ({ frame }) => {
  const tex = useDotTexture();
  const burst = lerpClamp(frame, [KEY.shatter, KEY.burstEnd], [0, 1], Easing.out(Easing.cubic));
  const back = lerpClamp(frame, [KEY.burstEnd + 2, KEY.reform], [0, 1], Easing.inOut(Easing.cubic));
  const visible = frame >= KEY.shatter - 1 && frame < KEY.reform + 10;

  const geometry = useMemo(() => {
    const pos = new Float32Array(N * 3);
    const swirl = burst * (1 - back) * 1.2;
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      let x = PARTICLES.base[k] + PARTICLES.out[k] * burst;
      let y = PARTICLES.base[k + 1] + PARTICLES.out[k + 1] * burst;
      let z = PARTICLES.base[k + 2] + PARTICLES.out[k + 2] * burst;
      // Tourbillon autour de l'axe vertical pendant le vol.
      const a = swirl * (0.6 + (i % 7) * 0.08);
      const cx = x * Math.cos(a) - z * Math.sin(a);
      const cz = x * Math.sin(a) + z * Math.cos(a);
      x = cx;
      z = cz;
      // Puis tout revient se poser sur la nouvelle forme.
      x += (PARTICLES.target[k] - x) * back;
      y += (PARTICLES.target[k + 1] - y) * back;
      z += (PARTICLES.target[k + 2] - z) * back;
      pos[k] = x;
      pos[k + 1] = y;
      pos[k + 2] = z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(PARTICLES.colors, 3));
    return g;
  }, [burst, back]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  if (!visible) return null;
  const fadeOut = lerpClamp(frame, [KEY.reform, KEY.reform + 10], [1, 0]);
  return (
    <points geometry={geometry} position={ORB}>
      <pointsMaterial
        map={tex}
        vertexColors
        size={0.02 + 0.014 * burst * (1 - back)}
        sizeAttenuation
        transparent
        opacity={fadeOut}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
};

/* -------------------------------------------------------------------------- */
/*  Les souvenirs flottants (S2)                                               */
/* -------------------------------------------------------------------------- */

const FLOATING: (OrbLook & { a: number; r: number; y: number; size: number })[] = [
  { a: -2.4, r: 1.0, y: 2.25, size: 0.15, tint: '#bdf6ff', core: '#7ff3ff', amount: 0, seed: 1 },
  { a: -1.7, r: 1.25, y: 1.55, size: 0.12, tint: '#ffb3f0', core: '#ff4fd8', amount: 0.9, seed: 2 },
  { a: -1.6, r: 1.15, y: 0.75, size: 0.1, tint: '#ffe0a8', core: '#ffae2e', amount: 0.5, seed: 3, squash: 0.6 },
  { a: -0.55, r: 1.3, y: 2.6, size: 0.13, tint: '#c8ffb0', core: '#8dff4a', amount: 1.1, seed: 4 },
  { a: 0.25, r: 1.1, y: 2.45, size: 0.11, tint: '#bdf6ff', core: '#7ff3ff', amount: 0.25, seed: 5 },
  { a: 1.35, r: 1.2, y: 1.05, size: 0.14, tint: '#d6c2ff', core: '#9b5cff', amount: 0.8, seed: 6, squash: -0.5 },
  { a: 1.9, r: 1.3, y: 1.85, size: 0.12, tint: '#bdf6ff', core: '#7ff3ff', amount: 0, seed: 7 },
  { a: 2.05, r: 1.05, y: 2.6, size: 0.1, tint: '#ffc4b0', core: '#ff5a36', amount: 1.0, seed: 8 },
  { a: 2.6, r: 1.25, y: 1.25, size: 0.13, tint: '#b0fff0', core: '#2effc8', amount: 0.6, seed: 9 },
  { a: 3.1, r: 0.9, y: 2.0, size: 0.11, tint: '#ffb3f0', core: '#ff4fd8', amount: 0.35, seed: 10, squash: 0.4 },
];

const FloatingMemories: React.FC<{ frame: number }> = ({ frame }) => (
  <group>
    {FLOATING.map((o, i) => {
      const appear = lerpClamp(frame, [KEY.orbsIn + i * 4, KEY.orbsIn + i * 4 + 22], [0, 1], Easing.out(Easing.back(1.6)));
      if (appear <= 0.01) return null;
      const a = o.a + frame * 0.004;
      const y = o.y + Math.sin(frame * 0.04 + o.seed) * 0.06;
      return (
        <group key={i} position={[Math.sin(a) * o.r, y, Math.cos(a) * o.r]} scale={o.size * appear}>
          <GlassOrb look={o} frame={frame} glow={0.8} />
        </group>
      );
    })}
  </group>
);

/* -------------------------------------------------------------------------- */
/*  Le personnage                                                              */
/* -------------------------------------------------------------------------- */

const holdL = v(-0.115, 1.24, 0.27);
const holdR = v(0.115, 1.24, 0.27);

const heroPose = (f: number): Pose => {
  const touch = window01(f, KEY.touchStart, KEY.touch, KEY.shatter + 6, KEY.shatter + 18);
  const release = lerpClamp(f, [KEY.release, KEY.release + 25], [0, 1]);
  const look = lerpClamp(f, [KEY.lookCam, KEY.lookCam + 12], [0, 1], Easing.out(Easing.cubic));

  // Main droite : vient toucher la sphère avec l'index
  let rHand = holdR.clone().lerp(v(0.085, 1.4, 0.2), touch);
  // Sursaut quand la sphère se brise
  const jolt = window01(f, KEY.shatter, KEY.shatter + 3, KEY.shatter + 8, KEY.shatter + 20);
  rHand.add(v(0.04, 0.05, -0.05).multiplyScalar(jolt));
  let lHand = holdL.clone().add(v(-0.03, 0.02, -0.03).multiplyScalar(jolt));
  // Il lâche le souvenir, les mains redescendent
  rHand = rHand.lerp(v(0.22, 0.98, 0.06), release);
  lHand = lHand.lerp(v(-0.22, 0.98, 0.06), release);
  // S2 : il regarde les souvenirs autour de lui
  const around = window01(f, KEY.release + 10, KEY.release + 30, S3.from - 10, S3.from + 5);
  const lookYaw = Math.sin((f - KEY.release) * 0.035) * 0.6 * around;
  const breathe = Math.sin(f * 0.09) * 0.008;

  return {
    lHand: lHand.add(v(0, breathe, 0)),
    rHand: rHand.add(v(0, breathe, 0)),
    fingerR: touch,
    headPitch: 0.42 * (1 - release) * (1 - look) - 0.12 * around - 0.02 * look - 0.1 * jolt,
    headYaw: lookYaw * (1 - look),
    headRoll: 0.12 * look * window01(f, KEY.lookCam + 20, KEY.lookCam + 35, 600, 601) + Math.sin(f * 0.03) * 0.03,
    lean: -0.06 * jolt,
    chest: 1 + breathe,
    glow: 0.62 + 0.35 * window01(f, KEY.shatter, KEY.shatter + 4, KEY.shatter + 10, KEY.shatter + 30) + 0.2 * look,
    eyeWide: jolt,
    blink: ((f + 23) % 85) < 4 ? Math.sin((((f + 23) % 85) / 4) * Math.PI) : 0,
  };
};

/* -------------------------------------------------------------------------- */
/*  Ensemble                                                                   */
/* -------------------------------------------------------------------------- */

const PURE: OrbLook = { tint: '#c9f7ff', core: '#7ff3ff', amount: 0, seed: 0 };
const ALTERED: OrbLook = { tint: '#e3ccff', core: '#c45cff', amount: 0.85, seed: 2.2, squash: 0 };

export const Memories: React.FC = () => {
  const f = useCurrentFrame();
  const pose = heroPose(f);

  const intact = f < KEY.shatter;
  const reformed = lerpClamp(f, [KEY.reform - 4, KEY.reform + 4], [0, 1]);
  // Une fois lâché, le souvenir déformé monte et rejoint les autres.
  const rise = lerpClamp(f, [KEY.release, KEY.release + 60], [0, 1], Easing.inOut(Easing.cubic));
  const orbPos = v(...ORB).lerp(v(0.55, 2.35, 0.55), rise);
  const touchGlow = 1 + 0.8 * window01(f, KEY.touch - 4, KEY.touch, KEY.shatter, KEY.shatter + 1);
  const flash = window01(f, KEY.shatter, KEY.shatter + 1, KEY.shatter + 2, KEY.shatter + 9);

  return (
    <group>
      <Stickman look="hero" position={[0, 0, 0]} pose={pose} frame={f} />
      <pointLight position={[0, 1.2, 0.5]} color={CYAN} intensity={0.7} distance={3} decay={2} />

      {/* Le souvenir tenu dans les mains : intact, puis déformé */}
      <group position={orbPos} scale={ORB_R}>
        {intact ? <GlassOrb look={PURE} frame={f} glow={1.9 * touchGlow} /> : null}
        {!intact && reformed > 0 ? <GlassOrb look={ALTERED} frame={f} opacity={reformed} /> : null}
      </group>
      <pointLight position={orbPos} color={intact ? '#7ff3ff' : '#c45cff'} intensity={(intact ? 0.9 : 0.9 * reformed) + flash * 4} distance={1.6} decay={2} />

      <Shatter frame={f} />
      {/* Éclair de lumière au moment où la sphère se brise */}
      {flash > 0 ? (
        <mesh position={ORB} scale={ORB_R * (1.2 + (f - KEY.shatter) * 0.5)}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color="#e8fdff" transparent opacity={0.6 * flash} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ) : null}

      <FloatingMemories frame={f} />
    </group>
  );
};
