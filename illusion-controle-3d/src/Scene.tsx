import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { random, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, WaitForEffects } from './common';
import {
  BG,
  BRAND_RED,
  CYAN,
  KEY,
  OBJECTS,
  Vec3,
  cameraVideo,
  chaos,
  dofAt,
  fallen,
  handLocal,
  handWorld,
  heroHip,
  heroRot,
  holo,
  lerp,
  objectPos,
  objectSpin,
  springAt,
  stormTime,
  threadFrom,
  threadOn,
  warp,
  window01,
} from './timeline';

/*
 * La scène 3D : le héros, au centre d'une tempête de particules et d'objets
 * (livres, téléphones, notes de musique), tire sur les fils qui les retiennent.
 * Il lâche un fil, souffle ; un hologramme de son cerveau montre un engrenage
 * qui tourne à vide. Puis il s'assoit et laisse tout flotter.
 */

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus } = cameraVideo(frame);
  const { range, bokeh } = dofAt(warp(frame));
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.45} distanceFalloff={0.6} intensity={2.2} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range} bokehScale={bokeh} resolutionScale={0.5} />
      <Bloom intensity={1.1} luminanceThreshold={0.7} luminanceSmoothing={0.25} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette offset={0.22} darkness={0.85} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Boutons et bannière (<Html> de drei)                                        */
/* -------------------------------------------------------------------------- */

const ButtonCard: React.FC<{ n: string; text: string; s: number; accent: string }> = ({ n, text, s, accent }) => (
  <div
    style={{
      transform: `scale(${0.6 + s * 0.4}) translateY(${(1 - s) * 40}px)`,
      opacity: s,
      display: 'flex',
      alignItems: 'center',
      gap: 22,
      width: 900,
      padding: '18px 28px',
      borderRadius: 30,
      background: 'rgba(10,10,10,0.86)',
      border: `3px solid ${accent}`,
      boxShadow: `0 20px 60px rgba(0,0,0,0.7), 0 0 34px ${accent}55`,
      fontFamily: 'Montserrat, Arial, sans-serif',
      fontWeight: 900,
      color: '#fff',
      fontSize: 46,
      letterSpacing: -0.5,
      whiteSpace: 'nowrap',
    }}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 82, height: 82, borderRadius: 22, background: accent, color: '#0D0D0D', fontSize: 56 }}>{n}</span>
    {text}
  </div>
);

const UI_AT: Vec3 = [0, 0.5, 1.0];

const Interface: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const ban = springAt(frame, KEY.banner, 18);
  const shine = ((frame - KEY.banner) * 0.025) % 1.6;
  return (
    <GatedHtml id="interface" position={UI_AT} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <ButtonCard n="1" text="JE STRESSE POUR TOUT" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="JE LÂCHE PRISE" s={b2} accent="#ffffff" />
        {/* Bannière d'abonnement, avec un reflet qui la traverse */}
        <div
          style={{
            marginTop: 14,
            opacity: ban,
            transform: `scale(${0.7 + 0.3 * ban}) translateY(${(1 - ban) * 30}px)`,
            position: 'relative',
            overflow: 'hidden',
            padding: '16px 28px',
            borderRadius: 18,
            background: `linear-gradient(90deg, #b3121b, ${BRAND_RED})`,
            boxShadow: `0 0 40px ${BRAND_RED}88, 0 14px 40px rgba(0,0,0,0.6)`,
            fontFamily: 'Montserrat, Arial, sans-serif',
            fontWeight: 900,
            fontSize: 34,
            color: '#fff',
            letterSpacing: 0.5,
            whiteSpace: 'nowrap',
          }}
        >
          ABONNE-TOI POUR LA TECHNIQUE DE DEMAIN 🧠
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${(shine - 0.3) * 100}%`, width: '22%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)', transform: 'skewX(-20deg)' }} />
        </div>
      </div>
    </GatedHtml>
  );
};

/* -------------------------------------------------------------------------- */
/*  Particules lumineuses (mouvement brownien fluide, déterministe)             */
/* -------------------------------------------------------------------------- */

const useDotTexture = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

const Particles: React.FC<{ frame: number; count: number; size: number; seed: string; bright: number }> = ({ frame, count, size, seed, bright }) => {
  const tex = useDotTexture();
  const { geo, params } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const cyan = new THREE.Color(CYAN);
    const red = new THREE.Color(BRAND_RED);
    const white = new THREE.Color('#ffffff');
    const ps = [];
    for (let i = 0; i < count; i++) {
      const r = (s: string) => random(`${seed}-${i}-${s}`);
      const c = r('c') < 0.62 ? cyan : r('c') < 0.86 ? white : red;
      col.set([c.r * bright, c.g * bright, c.b * bright], i * 3);
      ps.push({
        R: 0.35 + Math.pow(r('R'), 0.7) * 2.3,
        a: r('a') * 6.283,
        y: 0.05 + r('y') * 3.0,
        w: (0.006 + r('w') * 0.02) * (r('d') < 0.8 ? 1 : -1),
        f: [0, 1, 2].map((ax) => [0, 1, 2].map((o) => [0.02 + r(`f${ax}${o}`) * 0.05 * (o + 1), r(`p${ax}${o}`) * 6.283])),
      });
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { geo: g, params: ps };
  }, [count, seed, bright]);
  const T = stormTime(frame);
  const amp = 0.1 + 0.14 * chaos(frame);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  params.forEach((p, i) => {
    const off = p.f.map((oct) => oct.reduce((s, [fr, ph], o) => s + Math.sin(T * fr + ph) / (o + 1), 0) / 1.83);
    const a = p.a + p.w * T * (1 + 0.6 / p.R);
    pos.setXYZ(i, Math.sin(a) * p.R + off[0] * amp, p.y + off[1] * amp, Math.cos(a) * p.R * 0.9 + off[2] * amp);
  });
  pos.needsUpdate = true;
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={size} sizeAttenuation vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* -------------------------------------------------------------------------- */
/*  Les objets : téléphones, livres, notes de musique                           */
/* -------------------------------------------------------------------------- */

const Clay: React.FC<{ color: string }> = ({ color }) => <meshPhysicalMaterial color={color} roughness={0.55} sheen={0.5} sheenRoughness={0.45} sheenColor="#ffffff" clearcoat={0.08} />;

const Phone: React.FC<{ color: string }> = ({ color }) => (
  <group scale={1.35}>
    <mesh>
      <boxGeometry args={[0.08, 0.16, 0.013]} />
      <meshStandardMaterial color="#141519" roughness={0.35} metalness={0.3} />
    </mesh>
    <mesh position={[0, 0, 0.0068]}>
      <planeGeometry args={[0.069, 0.145]} />
      <meshStandardMaterial color="#000" emissive={color} emissiveIntensity={1.5} toneMapped={false} />
    </mesh>
    {/* Notification */}
    <mesh position={[0.026, 0.06, 0.009]}>
      <circleGeometry args={[0.011, 20]} />
      <meshBasicMaterial color={BRAND_RED} toneMapped={false} />
    </mesh>
  </group>
);

const Book: React.FC<{ color: string }> = ({ color }) => (
  <group scale={1.3}>
    <mesh>
      <boxGeometry args={[0.17, 0.036, 0.23]} />
      <Clay color={color} />
    </mesh>
    <mesh position={[0.008, 0, 0]}>
      <boxGeometry args={[0.162, 0.028, 0.222]} />
      <meshStandardMaterial color="#f3ead8" roughness={0.8} />
    </mesh>
  </group>
);

const Note: React.FC<{ color: string }> = ({ color }) => (
  <group scale={1.5}>
    <mesh rotation={[0, 0, 0.45]} scale={[0.042, 0.03, 0.026]}>
      <sphereGeometry args={[1, 24, 16]} />
      <meshStandardMaterial color="#000" emissive={color} emissiveIntensity={1.4} toneMapped={false} />
    </mesh>
    <mesh position={[0.036, 0.075, 0]}>
      <cylinderGeometry args={[0.0065, 0.0065, 0.15, 10]} />
      <meshStandardMaterial color="#000" emissive={color} emissiveIntensity={1.4} toneMapped={false} />
    </mesh>
    <mesh position={[0.056, 0.13, 0]} rotation={[0, 0, -0.75]}>
      <boxGeometry args={[0.055, 0.014, 0.012]} />
      <meshStandardMaterial color="#000" emissive={color} emissiveIntensity={1.4} toneMapped={false} />
    </mesh>
  </group>
);

const ObjectMesh: React.FC<{ k: number }> = ({ k }) => {
  const o = OBJECTS[k];
  return o.kind === 'phone' ? <Phone color={o.color} /> : o.kind === 'book' ? <Book color={o.color} /> : <Note color={o.color} />;
};

const Objects: React.FC<{ frame: number }> = ({ frame }) => {
  const fl = fallen(frame);
  return (
    <>
      {OBJECTS.map((_, k) => {
        if (k === 0 && fl) {
          if (fl.s <= 0.01) return null;
          return (
            <group key={k} position={fl.pos} rotation={objectSpin(KEY.release, k)} scale={fl.s}>
              <ObjectMesh k={k} />
            </group>
          );
        }
        return (
          <group key={k} position={objectPos(frame, k)} rotation={objectSpin(frame, k)}>
            <ObjectMesh k={k} />
          </group>
        );
      })}
    </>
  );
};

/** Petite gerbe d'étincelles quand l'objet lâché disparaît. */
const Vanish: React.FC<{ frame: number }> = ({ frame }) => {
  const fl = fallen(frame);
  const t = frame - KEY.land;
  if (!fl || t < 0 || t > 30) return null;
  const o = lerp(frame, [KEY.land, KEY.land + 4, KEY.land + 30], [0, 1, 0], null);
  return (
    <group position={[fl.pos[0], 0.08, fl.pos[2]]}>
      {Array.from({ length: 14 }, (_, i) => {
        const a = random(`sp-${i}`) * 6.283;
        const sp = 0.4 + random(`sv-${i}`) * 0.6;
        const tt = t / 30;
        return (
          <mesh key={i} position={[Math.cos(a) * sp * tt * 0.5, (0.6 + random(`sh-${i}`)) * tt * 0.5 - tt * tt * 0.2, Math.sin(a) * sp * tt * 0.5]} scale={0.012 * (1 - tt)}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color={CYAN} transparent opacity={o} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Les fils (lumineux, à peine visibles) — certains s'enroulent autour de lui  */
/* -------------------------------------------------------------------------- */

const UP = new THREE.Vector3(0, 1, 0);
const Segment: React.FC<{ a: Vec3; b: Vec3; o: number }> = ({ a, b, o }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  return (
    <mesh position={va.clone().add(vb).multiplyScalar(0.5)} quaternion={q}>
      <cylinderGeometry args={[0.0022, 0.0022, Math.max(d.length(), 0.001), 6, 1, true]} />
      <meshBasicMaterial color={new THREE.Color(1.05, 1.3, 1.4)} transparent opacity={0.5 * o} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

const Threads: React.FC<{ frame: number }> = ({ frame }) => {
  const rot = heroRot(frame);
  return (
    <>
      {OBJECTS.map((ob, k) => {
        const on = threadOn(frame, k);
        if (on <= 0.01) return null;
        const h = handWorld(frame, ob.hand);
        const o = objectPos(frame, k);
        // Les fils arrivés tard passent autour de son corps : il s'emmêle.
        const wrap = k >= 5 ? springAt(frame, threadFrom(k), 20) : 0;
        if (wrap > 0.01) {
          const ph = random(`wrap-${k}`) * 6.283;
          const local: Vec3 = [Math.cos(ph) * 0.27, 0.95 + random(`wy-${k}`) * 0.5, Math.sin(ph) * 0.22];
          const w: Vec3 = [local[0] * Math.cos(rot) + local[2] * Math.sin(rot), local[1], -local[0] * Math.sin(rot) + local[2] * Math.cos(rot)];
          const mid: Vec3 = [h[0] + (w[0] - h[0]) * wrap, h[1] + (w[1] - h[1]) * wrap, h[2] + (w[2] - h[2]) * wrap];
          return (
            <group key={k}>
              <Segment a={h} b={mid} o={on} />
              <Segment a={mid} b={o} o={on} />
            </group>
          );
        }
        return <Segment key={k} a={h} b={o} o={on} />;
      })}
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Hologramme du cerveau : un engrenage qui tourne à vide                      */
/* -------------------------------------------------------------------------- */

const useHemisphere = () =>
  useMemo(() => {
    const g = new THREE.SphereGeometry(1, 30, 22);
    const pos = g.attributes.position;
    const p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      const n = Math.sin(9 * p.x + 3 * Math.sin(7 * p.y)) * Math.sin(8.5 * p.z + 2.5 * Math.sin(7 * p.x + 2));
      p.multiplyScalar(1 + 0.06 * n);
      if (p.x < 0) p.x *= 0.45;
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);

const useGear = (teeth: number, r: number) =>
  useMemo(() => {
    const s = new THREE.Shape();
    const n = teeth * 4;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = i % 4 < 2 ? r : r * 0.78;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: r * 0.22, bevelEnabled: false, curveSegments: 16 });
    g.translate(0, 0, -r * 0.11);
    return g;
  }, [teeth, r]);

const Hologram: React.FC<{ frame: number }> = ({ frame }) => {
  const h = holo(frame);
  const hemi = useHemisphere();
  const gear = useGear(10, 0.075);
  const gear2 = useGear(8, 0.05);
  if (h <= 0.002) return null;
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;
  const y = 2.3 + 0.015 * Math.sin(frame * 0.12);
  return (
    <group>
      {/* Faisceau qui monte de sa tête */}
      <mesh position={[0, 2.08, 0]}>
        <cylinderGeometry args={[0.2 * h, 0.06, 0.3, 32, 1, true]} />
        <meshBasicMaterial {...add} color={CYAN} opacity={0.05 * h} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, y, 0]} scale={h} rotation={[0, Math.sin(frame * 0.03) * 0.3, 0]}>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.085, 0, 0]} scale={[sd * 0.1, 0.13, 0.19]}>
            <mesh geometry={hemi}>
              <meshBasicMaterial {...add} color={CYAN} wireframe opacity={0.5} />
            </mesh>
            <mesh geometry={hemi}>
              <meshBasicMaterial {...add} color={CYAN} opacity={0.07} />
            </mesh>
          </group>
        ))}
        {/* L'engrenage tourne vite… à vide : il ne touche pas l'autre */}
        <mesh geometry={gear} position={[-0.02, 0.01, 0.22]} rotation={[0, 0, frame * 0.32]}>
          <meshBasicMaterial {...add} color={new THREE.Color(1.6, 2.4, 2.6)} opacity={0.95} />
        </mesh>
        <mesh geometry={gear2} position={[0.13, -0.05, 0.22]} rotation={[0, 0, 0.2]}>
          <meshBasicMaterial {...add} color={CYAN} opacity={0.55} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3, 0.003, 6, 64]} />
          <meshBasicMaterial {...add} color={CYAN} opacity={0.4} />
        </mesh>
      </group>
      <pointLight position={[0, y + 0.1, -0.2]} color={CYAN} intensity={0.8 * h} distance={1.6} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le héros                                                                   */
/* -------------------------------------------------------------------------- */

const heroPose = (f: number): ClayPose => {
  const hip = heroHip(f);
  const sit = springAt(f, KEY.sit, 40);
  const letGo = springAt(f, KEY.letGo, 18);
  const exhale = window01(f, KEY.exhale, KEY.exhale + 8, KEY.exhale + 26, KEY.exhale + 40);
  const rel = springAt(f, KEY.release, 10);
  const calm = springAt(f, KEY.exhale, 30);
  const look = holo(f);
  const tired = 1 - springAt(f, KEY.letGo, 40);
  const blinkT = (f + 15) % 70;
  let lHand = v(...handLocal(f, 0));
  let rHand = v(...handLocal(f, 1));
  // Il lâche le fil : la main droite s'ouvre et retombe un peu ; puis les épaules descendent.
  rHand = rHand.lerp(v(0.3, 1.02, 0.24), 0.6 * rel);
  lHand = lHand.lerp(v(-0.3, 1.06, 0.26), 0.35 * calm);
  // Il lâche tout, puis s'assoit, les mains sur les genoux.
  lHand = lHand.lerp(v(-0.27, hip - 0.04, 0.08), letGo * (1 - sit));
  rHand = rHand.lerp(v(0.27, hip - 0.04, 0.08), letGo * (1 - sit));
  lHand = lHand.lerp(v(-0.22, 0.5, 0.34), sit);
  rHand = rHand.lerp(v(0.22, 0.5, 0.34), sit);
  const pant = (0.5 + 0.5 * Math.sin(f * 0.6)) * tired * (1 - calm);
  return {
    lHand,
    rHand,
    lFoot: v(-0.16, 0.07, 0.03).lerp(v(-0.26, 0.07, 0.5), sit),
    rFoot: v(0.16, 0.07, 0.03).lerp(v(0.26, 0.07, 0.5), sit),
    lean: 0.1 * tired * (1 - calm) + 0.03 * sit,
    headPitch: 0.1 * tired * (1 - calm) - 0.22 * look,
    headYaw: 0.08 * Math.sin(f * 0.11) * tired * (1 - calm),
    headRoll: 0.05 * Math.sin(f * 0.07) * tired * (1 - calm),
    gaze: [0, 0.75 * look],
    eyeWide: 0.15 * look,
    frown: 0.5 * tired * (1 - 0.6 * calm),
    smile: -0.35 * tired * (1 - calm) + 0.5 * sit,
    mouthOpen: Math.max(0.12 + 0.2 * pant, 0) * (1 - calm) + 0.5 * exhale,
    breathe: 0.5 + 0.5 * Math.sin(f * (0.13 + 0.25 * tired * (1 - calm))) + 0.6 * exhale,
    // Paupières lourdes (épuisé) ; yeux fermés quand il souffle ; serein à la fin.
    blink: Math.max(blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0, 0.28 * tired * (1 - calm), 0.9 * exhale, 0.5 * sit),
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 44, near: 0.05, far: 60, position: [0, 1.45, 3.7] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const hip = heroHip(frame);
  const sit = springAt(frame, KEY.sit, 40);
  const sweat = window01(frame, 20, 40, KEY.exhale, KEY.exhale + 20);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 5, 13]} />

      <ambientLight intensity={0.05} />
      {/* Projecteur zénithal : ombres marquées */}
      <spotLight
        position={[0.2, 4.8, 1.4]}
        angle={0.42}
        penumbra={0.5}
        intensity={20}
        distance={9}
        decay={1.6}
        color="#f4f6ff"
        target-position={[0, 0.8, 0]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={2}
      />
      {/* Rim light cyan du héros */}
      <pointLight position={[0.62, hip + 0.85, -0.45]} color={CYAN} intensity={3.6} distance={1.6} decay={2} />
      <pointLight position={[-0.62, hip + 0.45, -0.4]} color={CYAN} intensity={3} distance={1.5} decay={2} />
      {/* Contre-jour rouge lointain (chaos), qui s'éteint quand il lâche prise */}
      <pointLight position={[0, 2.4, -1.6]} color={BRAND_RED} intensity={4 * (1 - 0.7 * sit)} distance={3.5} decay={2} />
      {/* Fin : lumière douce de face */}
      <spotLight position={[0, 2.4, 3.4]} angle={0.5} penumbra={0.9} intensity={6 * sit} distance={7} decay={1.6} color="#ffe9d6" target-position={[0, 0.7, 0]} />

      <mesh position={[0, 2, -3.4]}>
        <planeGeometry args={[14, 5]} />
        <meshStandardMaterial color="#121216" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#151518" roughness={0.5} metalness={0.2} />
      </mesh>

      <Shadowed>
        <ClayPerson position={[0, 0, 0]} rotY={heroRot(frame)} pose={heroPose(frame)} skin="#edc7a2" shirt="#e8322f" pants="#1f2335" hipY={hip} />
        <Objects frame={frame} />
      </Shadowed>
      <Sweat frame={frame} amount={sweat} at={[0, hip + 0.82, 0]} rotY={heroRot(frame)} />
      <Threads frame={frame} />
      <Vanish frame={frame} />
      <Particles frame={frame} count={520} size={0.028} seed="pa" bright={1.3} />
      <Particles frame={frame} count={70} size={0.06} seed="pb" bright={1.6} />
      <Hologram frame={frame} />
      <Interface frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
