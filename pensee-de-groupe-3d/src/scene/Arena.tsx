import React from 'react';
import * as THREE from 'three';
import { random, useCurrentFrame } from 'remotion';
import { Pose, Stickman, V, toLocal, v } from './Stickman';
import { CYAN, FaceCamera, Sweat } from './Fx3D';
import { CENTER, CROWD, DOUBTER, HERO_CHEST, KEY, Member, S1, S2, S4, lerpClamp, window01 } from '../timeline';

/*
 * L'arène : une foule de stickmen gris aux yeux bandés en arc de cercle,
 * le stickman qui doute (S1), et le Héros cyan qui apparaît au centre (S2).
 */

const RED = '#ff2a1f';
const REST_L: [number, number, number] = [-0.22, 0.98, 0.06];
const REST_R: [number, number, number] = [0.22, 0.98, 0.06];
const SHOULDER_R = v(0.075, 1.33, 0);
const SHOULDER_L = v(-0.075, 1.33, 0);

const Glow: React.FC<{ color: string; intensity?: number; opacity?: number }> = ({ color, intensity = 2.5, opacity = 1 }) => (
  <meshStandardMaterial
    color={color}
    emissive={color}
    emissiveIntensity={intensity}
    toneMapped={false}
    transparent={opacity < 1}
    opacity={opacity}
    depthWrite={opacity >= 1}
  />
);

const toWorld = (local: V, m: { x: number; z: number; rotY: number }): V =>
  local.clone().applyAxisAngle(v(0, 1, 0), m.rotY).add(v(m.x, 0, m.z));

/** Main tendue vers un point du monde, à portée de bras. */
const reachToward = (shoulder: V, world: V, m: Member): V => {
  const local = toLocal(world, [m.x, 0, m.z], m.rotY);
  const dir = local.sub(shoulder).normalize();
  return shoulder.clone().add(dir.multiplyScalar(0.56));
};

/* -------------------------------------------------------------------------- */
/*  Poses                                                                      */
/* -------------------------------------------------------------------------- */

/** Combien la foule crie (S0, S1, début de S2). */
const screamAt = (f: number) => window01(f, -1, 0, S2.from + 30, S2.from + 45);
/** Combien la foule pointe le Héros (S2 -> fin). */
const pointAt = (f: number) => lerpClamp(f, [KEY.pointStart, KEY.pointStart + 12], [0, 1]);

const crowdPose = (m: Member, i: number, f: number): Pose => {
  const ph = f * 0.42 + m.seed * 2.3;
  const scream = screamAt(f);
  const point = pointAt(f);
  const pump = Math.abs(Math.sin(ph));
  const bothFists = i % 3 === 0;

  // Cri : poings levés qui frappent l'air
  const fistR = v(0.2, 1.62 + pump * 0.14, 0.14);
  const fistL = bothFists ? v(-0.2, 1.6 + Math.abs(Math.sin(ph + 1.4)) * 0.14, 0.14) : v(...REST_L);
  let rHand = v(...REST_R).lerp(fistR, scream);
  let lHand = v(...REST_L).lerp(fistL, scream);

  // Accusation : bras tendu vers le Héros, l'autre poing serré
  const target = v(...HERO_CHEST).add(v(0, 0.15, 0));
  const aimR = reachToward(SHOULDER_R, target, m).add(v(0, Math.sin(f * 0.8 + m.seed) * 0.02, 0));
  rHand = rHand.lerp(aimR, point);
  lHand = lHand.lerp(v(-0.16, 1.22, 0.16), point * 0.8);

  return {
    lHand,
    rHand,
    headPitch: -0.18 * scream - 0.05 * point + Math.sin(ph) * 0.05 * scream,
    headYaw: Math.sin(f * 0.05 + m.seed) * 0.08,
    lean: 0.06 * point,
    mouth: scream * (0.55 + 0.45 * pump) + point * 0.5 * (0.6 + 0.4 * Math.abs(Math.sin(f * 0.5 + m.seed))),
    shake: 0.5 * scream + 0.3 * point,
    fingerR: point,
    chest: 1 + Math.sin(f * 0.1 + m.seed) * 0.01,
  };
};

/* Le stickman qui doute : soulève son bandeau, regarde, panique, le remet. */
const doubterState = (m: Member, f: number): { pose: Pose; lift: number; panic: number } => {
  const base = crowdPose(m, DOUBTER, f);
  const active = window01(f, S1.from + 25, S1.from + 30, S1.to - 8, S1.to);
  if (active <= 0) return { pose: base, lift: 0, panic: 0 };

  const lift = Math.min(lerpClamp(f, [KEY.liftStart, KEY.liftEnd], [0, 1]), lerpClamp(f, [KEY.putBackStart, KEY.putBackEnd], [1, 0]));
  const handOnBand = window01(f, KEY.liftStart - 10, KEY.liftStart, KEY.liftEnd, KEY.liftEnd + 8) + window01(f, KEY.putBackStart - 8, KEY.putBackStart, KEY.putBackEnd, KEY.putBackEnd + 6);
  const panic = window01(f, KEY.panic - 12, KEY.panic, KEY.putBackStart, KEY.putBackEnd);
  const look = window01(f, KEY.lookFrom, KEY.lookFrom + 6, KEY.lookTo, KEY.lookTo + 6);

  // La main suit le bandeau (du niveau des yeux au front)
  const bandHand = v(0.06, 1.62 + lift * 0.1, 0.2);
  const calm = v(...REST_R);
  let rHand = calm.clone().lerp(bandHand, Math.min(handOnBand * 1.4, 1));
  // Panique : mains contre les joues
  rHand = rHand.lerp(v(0.15, 1.52, 0.12), panic * (1 - handOnBand));
  const lHand = v(...REST_L).lerp(v(-0.15, 1.52, 0.12), panic);
  rHand.add(v(Math.sin(f * 2.3) * 0.012, Math.sin(f * 2.9) * 0.012, 0).multiplyScalar(panic));

  // Regarde à gauche, à droite, de plus en plus vite
  const yaw = look * (Math.sin((f - KEY.lookFrom) * 0.16 + (f - KEY.lookFrom) * (f - KEY.lookFrom) * 0.0012) * 0.75);

  const pose: Pose = {
    ...base,
    lHand: base.lHand.clone().lerp(lHand, active),
    rHand: base.rHand.clone().lerp(rHand, active),
    headYaw: base.headYaw! * (1 - active) + yaw,
    headPitch: base.headPitch! * (1 - active) + 0.04 * active,
    mouth: base.mouth! * (1 - active) + panic * 0.75,
    shake: base.shake! * (1 - active) + panic * 0.9,
    eyeWide: Math.max(lift, panic),
    lean: -0.08 * panic,
    fingerR: 0,
  };
  return { pose, lift, panic };
};

/* Le Héros : apparaît au centre, encaisse, s'illumine, check à la caméra. */
const heroPose = (f: number): Pose => {
  const hit = window01(f, KEY.boltsStart, KEY.boltsStart + 6, 470, KEY.boltsEnd);
  const glow = lerpClamp(f, [KEY.glowStart, KEY.glowStart + 45], [0, 1]);
  const bump = window01(f, KEY.bumpStart, KEY.bumpHit, KEY.bumpHit + 16, KEY.bumpHit + 34);

  // Se protège pendant l'attaque, puis ouvre les bras dans la lumière
  const guardL = v(-0.08, 1.46, 0.24);
  const guardR = v(0.08, 1.5, 0.24);
  const openL = v(-0.42, 1.22, 0.14);
  const openR = v(0.42, 1.22, 0.14);
  let lHand = v(...REST_L).lerp(guardL, hit).lerp(openL, glow * (1 - lerpClamp(f, [S4.from, S4.from + 14], [0, 1])));
  let rHand = v(...REST_R).lerp(guardR, hit).lerp(openR, glow * (1 - lerpClamp(f, [S4.from, S4.from + 14], [0, 1])));
  // Check : poing tendu vers la caméra
  rHand = rHand.lerp(v(0.17, 1.28, 0.55), bump);
  const jitter = Math.sin(f * 2.2) * 0.02 * hit;
  lHand = lHand.add(v(jitter, 0, 0));
  rHand = rHand.add(v(-jitter, 0, 0));

  const blinkT = (f + 11) % 90;
  return {
    lHand,
    rHand,
    lean: -0.12 * hit + 0.05 * bump,
    headPitch: 0.12 * hit - 0.12 * glow * (1 - lerpClamp(f, [S4.from, S4.from + 10], [0, 1])),
    headYaw: Math.sin(f * 0.05) * 0.05 * (1 - glow),
    headRoll: 0,
    chest: 1 + glow * 0.06 + Math.sin(f * 0.1) * 0.008,
    glow: 0.85 + glow * 0.35 + bump * 0.25,
    shake: hit * 0.8,
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};

/* -------------------------------------------------------------------------- */
/*  Effets : ondes sonores, éclairs, halo                                      */
/* -------------------------------------------------------------------------- */

/* Ondes rouges qui sortent de la bouche (anneaux qui grandissent vers l'avant). */
const SoundWaves: React.FC<{ m: Member; f: number; amount: number }> = ({ m, f, amount }) => {
  if (amount <= 0.01) return null;
  const mouth = toWorld(v(0, 1.54, 0.17), m);
  return (
    <group position={mouth} rotation={[-0.15, m.rotY, 0]}>
      {[0, 1, 2].map((k) => {
        const t = ((f + k * 6 + m.seed * 7) % 18) / 18;
        const r = 0.04 + t * 0.17;
        return (
          <mesh key={k} position={[0, 0, 0.03 + t * 0.32]}>
            <torusGeometry args={[r, 0.005 + (1 - t) * 0.005, 6, 32]} />
            <Glow color={RED} intensity={2.2} opacity={(1 - t) * amount * 0.6} />
          </mesh>
        );
      })}
    </group>
  );
};

/* Éclair rouge entre deux points : zigzag recalculé toutes les 2 images. */
const Bolt: React.FC<{ from: V; to: V; seed: string; f: number; amount: number }> = ({ from, to, seed, f, amount }) => {
  if (amount <= 0.01) return null;
  const N = 9;
  const tick = Math.floor(f / 2);
  const dir = to.clone().sub(from);
  const side = new THREE.Vector3().crossVectors(dir, v(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(side, dir).normalize();
  const reach = amount; // l'éclair s'étire de la main vers la cible
  const pts: V[] = [];
  for (let k = 0; k <= N; k++) {
    const t = (k / N) * reach;
    const p = from.clone().add(dir.clone().multiplyScalar(t));
    if (k > 0 && k < N) {
      const j = 0.09 * Math.sin((k / N) * Math.PI);
      p.add(side.clone().multiplyScalar((random(`${seed}-${tick}-${k}-s`) - 0.5) * 2 * j));
      p.add(up.clone().multiplyScalar((random(`${seed}-${tick}-${k}-u`) - 0.5) * 2 * j));
    }
    pts.push(p);
  }
  const flicker = 0.75 + 0.25 * random(`${seed}-${tick}-f`);
  return (
    <group>
      {pts.slice(1).map((b, k) => {
        const a = pts[k];
        const d = b.clone().sub(a);
        const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.clone().normalize());
        return (
          <mesh key={k} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q}>
            <cylinderGeometry args={[0.006, 0.006, d.length(), 5]} />
            <Glow color="#ff2a1f" intensity={2.2 * flicker} />
          </mesh>
        );
      })}
      {/* Impact */}
      {reach > 0.98 ? (
        <mesh position={pts[N]}>
          <sphereGeometry args={[0.035 * flicker, 10, 10]} />
          <Glow color="#ffb09a" intensity={5} />
        </mesh>
      ) : null}
    </group>
  );
};

/* Halo cyan autour du Héros (S3) : sphère additive + rayons. */
const Aura: React.FC<{ f: number; amount: number }> = ({ f, amount }) => {
  if (amount <= 0.01) return null;
  return (
    <group position={[CENTER[0], 1.2, CENTER[2]]}>
      <mesh scale={0.9 + amount * 0.25 + Math.sin(f * 0.15) * 0.03}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.02 * amount} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} />
      </mesh>
      {Array.from({ length: 10 }, (_, k) => {
        const a = (k / 10) * Math.PI * 2 + f * 0.01;
        return (
          <mesh key={k} rotation={[0, a, 0.35]} position={[0, 0.2, 0]}>
            <boxGeometry args={[0.02, 2.6 * amount, 0.02]} />
            <meshBasicMaterial color={CYAN} transparent opacity={0.08 * amount} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* Onde de choc du check. */
const Shockwave: React.FC<{ at: V; f: number }> = ({ at, f }) => {
  const t = lerpClamp(f, [KEY.bumpHit, KEY.bumpHit + 16], [0, 1], null);
  if (f < KEY.bumpHit || t >= 1) return null;
  return (
    <mesh position={at}>
      <torusGeometry args={[0.06 + t * 0.55, 0.012 * (1 - t) + 0.002, 8, 48]} />
      <Glow color={CYAN} intensity={3} opacity={1 - t} />
    </mesh>
  );
};

/* -------------------------------------------------------------------------- */
/*  L'arène                                                                    */
/* -------------------------------------------------------------------------- */

export const Arena: React.FC = () => {
  const f = useCurrentFrame();
  const scream = screamAt(f);
  const point = pointAt(f);
  const bolts = window01(f, KEY.boltsStart, KEY.boltsStart + 8, KEY.glowStart, KEY.boltsEnd);
  const heroIn = lerpClamp(f, [KEY.heroIn, KEY.heroIn + 10], [0, 1]);
  const hero = heroPose(f);
  const glow = lerpClamp(f, [KEY.glowStart, KEY.glowStart + 45], [0, 1]);
  const heroChest = v(...HERO_CHEST);

  return (
    <group>
      {CROWD.map((m, i) => {
        const isDoubter = i === DOUBTER;
        const d = isDoubter ? doubterState(m, f) : null;
        const pose = d ? d.pose : crowdPose(m, i, f);
        // Le stickman qui doute arrête de crier pendant son moment de lucidité.
        const waves = isDoubter ? scream * (1 - window01(f, S1.from + 20, S1.from + 30, S1.to - 10, S1.to)) : scream;
        const fingerTip = toWorld(
          (() => {
            const dir = pose.rHand.clone().sub(SHOULDER_R).normalize();
            return pose.rHand.clone().add(dir.multiplyScalar(0.09));
          })(),
          m,
        );
        return (
          <group key={i}>
            <Stickman look="somn" position={[m.x, 0, m.z]} pose={{ ...pose, rotY: m.rotY }} bandLift={d ? d.lift : 0} frame={f + i * 13} />
            <SoundWaves m={m} f={f} amount={waves} />
            {/* La moitié de la foule envoie des éclairs (la rangée de derrière est trop loin) */}
            {m.row === 0 || i % 2 === 0 ? (
              <Bolt from={fingerTip} to={heroChest.clone().add(v((random(`t${i}`) - 0.5) * 0.25, (random(`ty${i}`) - 0.5) * 0.3, 0))} seed={`b${i}`} f={f} amount={bolts * point * lerpClamp(f, [KEY.boltsStart + (i % 5) * 3, KEY.boltsStart + (i % 5) * 3 + 6], [0, 1], null)} />
            ) : null}
            {d && d.panic > 0 ? (
              <FaceCamera frame={f} position={[m.x, 1.62, m.z]}>
                <Sweat frame={f} amount={d.panic} />
              </FaceCamera>
            ) : null}
          </group>
        );
      })}

      {/* Le Héros apparaît au centre de l'arène */}
      <Stickman look="hero" position={CENTER} pose={hero} frame={f} scale={heroIn} />
      <pointLight position={[CENTER[0], 1.4, CENTER[2] + 0.4]} color={CYAN} intensity={heroIn * (1.0 + glow * 1.5)} distance={4} decay={2} />
      <Aura f={f} amount={glow} />
      <Shockwave at={v(CENTER[0] + 0.17, 1.28, CENTER[2] + 0.62)} f={f} />
      {/* Flash d'apparition */}
      {f >= KEY.heroIn && f < KEY.heroIn + 10 ? (
        <mesh position={[CENTER[0], 1.0, CENTER[2]]} scale={0.3 + (f - KEY.heroIn) * 0.18}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.5 * (1 - (f - KEY.heroIn) / 10)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ) : null}
      {/* Lumière rouge de menace tant que la foule crie / attaque */}
      <pointLight position={[0, 2.6, -1.4]} color={RED} intensity={1.6 * Math.max(scream, bolts) * (0.85 + 0.15 * Math.sin(f * 0.7))} distance={6} decay={1.6} />
    </group>
  );
};
