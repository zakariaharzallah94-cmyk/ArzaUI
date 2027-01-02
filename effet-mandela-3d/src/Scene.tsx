import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { random, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, WaitForEffects } from './common';
import {
  BG,
  BRAIN_AT,
  BRAND_RED,
  BUBBLE_L,
  BUBBLE_R,
  C,
  CYAN,
  HEAD,
  HIP,
  KEY,
  TV_Z,
  Vec3,
  cameraVideo,
  dofAt,
  glitch,
  hash,
  heroRot,
  springAt,
  warp,
  window01,
} from './timeline';

/*
 * La scène 3D : il est assis devant une télé rétro qui grésille, un câble relie
 * sa tête à l'écran. Deux bulles : « LUKE, JE SUIS TON PÈRE » (le faux souvenir)
 * et « NON, JE SUIS TON PÈRE » (la vraie réplique). Son cerveau (hologramme)
 * bogue comme un disque dur, puis les fils se reconnectent.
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
      fontSize: 44,
      letterSpacing: -0.5,
      whiteSpace: 'nowrap',
    }}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 82, height: 82, borderRadius: 22, background: accent, color: '#0D0D0D', fontSize: 56 }}>{n}</span>
    {text}
  </div>
);

const TURN_DIR: Vec3 = [Math.sin(2.25), 0, Math.cos(2.25)];
const UI_AT: Vec3 = [TURN_DIR[0] * 0.62, 0.92, TURN_DIR[2] * 0.62];

const Interface: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const ban = springAt(frame, KEY.banner, 18);
  const shine = ((frame - KEY.banner) * 0.025) % 1.6;
  return (
    <GatedHtml id="interface" position={UI_AT} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <ButtonCard n="1" text="JE ME SUIS FAIT AVOIR" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="J'ÉTAIS AU COURANT" s={b2} accent="#ffffff" />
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
          ABONNE-TOI POUR PIRATER TON CERVEAU 🧠
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${(shine - 0.3) * 100}%`, width: '22%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)', transform: 'skewX(-20deg)' }} />
        </div>
      </div>
    </GatedHtml>
  );
};

/* -------------------------------------------------------------------------- */
/*  La télé rétro qui grésille (bruit déterministe, recalculé à chaque frame)   */
/* -------------------------------------------------------------------------- */

const SW = 128;
const SH = 96;

const useStatic = (frame: number) => {
  const tex = useMemo(() => {
    const t = new THREE.DataTexture(new Uint8Array(SW * SH * 4), SW, SH, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    return t;
  }, []);
  const data = tex.image.data as Uint8Array;
  const f = Math.floor(frame);
  const band = (f * 1.7) % SH; // bande qui défile lentement
  for (let y = 0; y < SH; y++) {
    const dy = Math.abs(y - band);
    const roll = dy < 6 ? 0.35 * (1 - dy / 6) : 0;
    const scan = y % 2 === 0 ? 1 : 0.78;
    for (let x = 0; x < SW; x++) {
      const n = hash(f * 131071 + y * 1031 + x * 7);
      const l = Math.min(1, (0.18 + 0.72 * n * n + roll) * scan);
      const k = (y * SW + x) * 4;
      data[k] = 255 * l * 0.86;
      data[k + 1] = 255 * l * 0.93;
      data[k + 2] = 255 * l;
      data[k + 3] = 255;
    }
  }
  tex.needsUpdate = true;
  return tex;
};

const Clay: React.FC<{ color: string; rough?: number }> = ({ color, rough = 0.6 }) => (
  <meshPhysicalMaterial color={color} roughness={rough} sheen={0.5} sheenRoughness={0.45} sheenColor="#ffffff" clearcoat={0.08} />
);

const TV: React.FC<{ frame: number }> = ({ frame }) => {
  const tex = useStatic(frame);
  const flick = 0.85 + 0.15 * hash(frame * 3 + 1);
  return (
    <group position={[0, 0, TV_Z]}>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.4, 0.16, sz * 0.24]} rotation={[sz * 0.12, 0, -sx * 0.12]}>
            <cylinderGeometry args={[0.025, 0.018, 0.34, 12]} />
            <Clay color="#2a1c15" />
          </mesh>
        )),
      )}
      <RoundedBox args={[1.08, 0.8, 0.72]} radius={0.09} smoothness={5} position={[0, 0.72, 0]} castShadow>
        <Clay color="#6b4128" rough={0.5} />
      </RoundedBox>
      {/* Façade et écran bombé */}
      <mesh position={[-0.1, 0.72, 0.362]}>
        <planeGeometry args={[0.82, 0.66]} />
        <meshStandardMaterial color="#1a1614" roughness={0.6} />
      </mesh>
      <mesh position={[-0.1, 0.72, 0.366]} scale={[1, 1, 0.12]}>
        <sphereGeometry args={[0.48, 48, 32, Math.PI / 2 - 0.82, 1.64, Math.PI / 2 - 0.62, 1.24]} />
        <meshStandardMaterial color="#000" emissive="#ffffff" emissiveMap={tex} emissiveIntensity={1.35 * flick} roughness={0.15} toneMapped={false} />
      </mesh>
      {/* Boutons */}
      {[0.12, -0.04].map((y, i) => (
        <mesh key={i} position={[0.42, 0.72 + y, 0.37]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.04, 20]} />
          <Clay color="#c9b28e" />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.42, 0.5 - i * 0.035, 0.365]}>
          <boxGeometry args={[0.12, 0.012, 0.01]} />
          <meshStandardMaterial color="#0e0b0a" />
        </mesh>
      ))}
      {/* Antenne « oreilles de lapin » */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[0, 1.12, -0.05]} rotation={[0, 0, sx * -0.85]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.4, 8]} />
            <meshStandardMaterial color="#b9bcc4" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.4, 0]}>
            <sphereGeometry args={[0.02, 12, 8]} />
            <meshStandardMaterial color="#b9bcc4" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.13, -0.05]} scale={[1, 0.5, 1]}>
        <sphereGeometry args={[0.07, 20, 12]} />
        <Clay color="#2a1c15" />
      </mesh>
      {/* La lumière de l'écran sur son visage */}
      <pointLight position={[-0.1, 0.75, 0.48]} color="#c4dcff" intensity={2.2 * flick * (1 - 0.4 * springAt(frame, KEY.turn, 30))} distance={3.2} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le câble entre sa tête et l'écran (impulsions lumineuses)                    */
/* -------------------------------------------------------------------------- */

const Cable: React.FC<{ frame: number }> = ({ frame }) => {
  const rot = heroRot(frame);
  const back: Vec3 = [-Math.sin(rot) * 0.16, HEAD[1] + 0.12, -Math.cos(rot) * 0.16];
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(...back),
    new THREE.Vector3(back[0] * 1.8, HEAD[1] - 0.1, back[2] * 1.8 + 0.06),
    new THREE.Vector3(0.18, 0.55, 0.5),
    new THREE.Vector3(0.42, 0.02, 0.62),
    new THREE.Vector3(0.62, 0.02, -0.2),
    new THREE.Vector3(0.6, 0.02, TV_Z - 0.1),
    new THREE.Vector3(0.3, 0.05, TV_Z - 0.5),
    new THREE.Vector3(0.1, 0.55, TV_Z - 0.37),
  ]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 120, 0.013, 8, false), [rot]); // eslint-disable-line react-hooks/exhaustive-deps
  const speed = 0.012 + 0.03 * window01(frame, C.from, C.from + 6, KEY.stable, KEY.stable + 10);
  return (
    <>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#141418" roughness={0.45} metalness={0.2} />
      </mesh>
      {/* La prise derrière sa tête */}
      <mesh position={back}>
        <sphereGeometry args={[0.03, 16, 12]} />
        <meshStandardMaterial color="#000" emissive={CYAN} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      {[0, 1, 2, 3, 4].map((k) => {
        const t = (frame * speed + k / 5) % 1;
        return (
          <mesh key={k} position={curve.getPointAt(1 - t)}>
            <sphereGeometry args={[0.018, 12, 8]} />
            <meshBasicMaterial color={new THREE.Color(0.6, 2.2, 2.6)} toneMapped={false} />
          </mesh>
        );
      })}
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Bulles de BD en 3D (ressort damping 200)                                    */
/* -------------------------------------------------------------------------- */

const roundRect = (w: number, h: number, r: number, tail: number) => {
  const s = new THREE.Shape();
  const x0 = -w / 2;
  const y0 = -h / 2;
  s.moveTo(x0 + r, y0);
  // Bord du bas avec la pointe (vers sa tête)
  const t0 = tail > 0 ? 0.06 : -0.22;
  s.lineTo(t0, y0);
  s.lineTo(tail * 0.34, y0 - 0.17);
  s.lineTo(t0 + 0.16, y0);
  s.lineTo(x0 + w - r, y0);
  s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  s.lineTo(x0 + w, y0 + h - r);
  s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h);
  s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
};

const useBubbleText = (lines: string[]) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#121212';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 124px Inter, "DejaVu Sans", sans-serif';
    lines.forEach((l, i) => ctx.fillText(l, 512, 256 + (i - (lines.length - 1) / 2) * 150));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [lines]);

const LINES_L = ['« LUKE, JE SUIS', 'TON PÈRE »'];
const LINES_R = ['« NON, JE SUIS', 'TON PÈRE »'];

const Bubble: React.FC<{ frame: number; at: Vec3; appear: number; lines: string[]; tail: number; wrong?: boolean }> = ({ frame, at, appear, lines, tail, wrong }) => {
  const W = 0.86;
  const H = 0.42;
  const shape = useMemo(() => roundRect(W, H, 0.13, tail), [tail]);
  const outline = useMemo(() => roundRect(W + 0.05, H + 0.05, 0.155, tail), [tail]);
  const geo = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 10 }), [shape]);
  const geoO = useMemo(() => new THREE.ShapeGeometry(outline, 10), [outline]);
  const tex = useBubbleText(lines);
  const s = springAt(frame, appear, 14) * (1 - springAt(frame, C.from + 6, 12));
  if (s <= 0.005) return null;
  const bad = wrong ? springAt(frame, KEY.wrong, 12) : 0;
  const good = !wrong ? springAt(frame, KEY.wrong + 6, 14) : 0;
  const shake = wrong ? 0.06 * Math.sin((frame - KEY.wrong) * 1.4) * window01(frame, KEY.wrong, KEY.wrong + 2, KEY.wrong + 10, KEY.wrong + 18) : 0;
  const bob = 0.012 * Math.sin(frame * 0.09 + (tail > 0 ? 0 : 2));
  return (
    // Les bulles regardent la caméra (vers −z).
    <group position={[at[0], at[1] + bob, at[2]]} rotation={[0.08, Math.PI, shake]} scale={s}>
      <mesh geometry={geoO} position={[0, 0, -0.012]}>
        <meshStandardMaterial color="#000" emissive={good > 0 ? CYAN : '#000'} emissiveIntensity={1.6 * good} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo}>
        <meshPhysicalMaterial color={new THREE.Color('#f6f2ea').lerp(new THREE.Color('#8d8a86'), 0.5 * bad)} roughness={0.55} sheen={0.4} emissive="#ffffff" emissiveIntensity={0.18 * (1 - 0.6 * bad)} />
      </mesh>
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[W * 0.95, H * 0.95]} />
        <meshBasicMaterial map={tex} transparent opacity={1 - 0.35 * bad} />
      </mesh>
      {/* Barré en rouge : le faux souvenir */}
      {bad > 0.01
        ? [1, -1].map((d) => (
            <mesh key={d} position={[0, 0, 0.07]} rotation={[0, 0, d * 0.42]} scale={[bad, 1, 1]}>
              <boxGeometry args={[W * 1.02, 0.045, 0.02]} />
              <meshStandardMaterial color="#000" emissive={BRAND_RED} emissiveIntensity={1.8} toneMapped={false} />
            </mesh>
          ))
        : null}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  L'hologramme du cerveau : « bug » propre (tranches, décalage RVB), disque   */
/*  dur qui tourne, fils qui se reconnectent                                    */
/* -------------------------------------------------------------------------- */

const EnableClipping: React.FC = () => {
  const gl = useThree((s) => s.gl);
  gl.localClippingEnabled = true;
  return null;
};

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

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;

const BrainShell: React.FC<{ color: THREE.Color | string; opacity: number; fill: number; planes?: THREE.Plane[] }> = ({ color, opacity, fill, planes }) => {
  const hemi = useHemisphere();
  return (
    <>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.085, 0, 0]} scale={[sd * 0.1, 0.13, 0.19]}>
          <mesh geometry={hemi}>
            <meshBasicMaterial {...ADD} color={color} wireframe opacity={opacity} clippingPlanes={planes ?? null} />
          </mesh>
          <mesh geometry={hemi}>
            <meshBasicMaterial {...ADD} color={color} opacity={fill} clippingPlanes={planes ?? null} />
          </mesh>
        </group>
      ))}
    </>
  );
};

/** Fils : deux moitiés séparées par un trou ; ils se rejoignent l'un après l'autre (ressort). */
const WIRES = Array.from({ length: 7 }, (_, i) => {
  const r = (s: string) => random(`w-${i}-${s}`);
  const pt = (s: string): Vec3 => [(r(`${s}x`) - 0.5) * 0.3, (r(`${s}y`) - 0.5) * 0.2, (r(`${s}z`) - 0.5) * 0.3];
  return { a: pt('a'), b: pt('b') };
});

const WireSeg: React.FC<{ a: Vec3; b: Vec3; color: THREE.Color; o: number }> = ({ a, b, color, o }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  if (d.length() < 1e-4) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={va.clone().add(vb).multiplyScalar(0.5)} quaternion={q}>
      <cylinderGeometry args={[0.0035, 0.0035, d.length(), 6]} />
      <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} />
    </mesh>
  );
};

const Hologram: React.FC<{ frame: number }> = ({ frame }) => {
  const h = springAt(frame, KEY.brain, 16) * (1 - springAt(frame, KEY.turn + 18, 16));
  if (h <= 0.003) return null;
  const g = glitch(frame);
  const healed = springAt(frame, KEY.stable, 20);
  const flick = g > 0 ? 0.55 + 0.45 * hash(frame * 13 + 5) : 1;
  const y = BRAIN_AT[1] + 0.012 * Math.sin(frame * 0.1);
  // Tranches horizontales, décalées pendant le bug (plans de coupe en coordonnées monde).
  const bands = 5;
  const y0 = y - 0.16;
  const bh = 0.32 / bands;
  const main = new THREE.Color(CYAN).multiplyScalar(1 + 0.6 * healed);
  return (
    <group>
      <EnableClipping />
      {/* Faisceau depuis sa tête */}
      <mesh position={[0, HEAD[1] + 0.27, 0]}>
        <cylinderGeometry args={[0.17 * h, 0.06, 0.18, 32, 1, true]} />
        <meshBasicMaterial {...ADD} color={CYAN} opacity={0.05 * h * flick} side={THREE.DoubleSide} />
      </mesh>
      <group scale={h}>
        {Array.from({ length: bands }, (_, i) => {
          const lo = y0 + i * bh;
          const planes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -lo), new THREE.Plane(new THREE.Vector3(0, -1, 0), lo + bh)];
          const off = g > 0 ? (hash(Math.floor(frame / 2) * 17 + i * 3) - 0.5) * 0.09 * g : 0;
          return (
            <group key={i} position={[BRAIN_AT[0] + off, y, BRAIN_AT[2]]} rotation={[0, Math.sin(frame * 0.03) * 0.3, 0]}>
              <BrainShell color={main} opacity={0.55 * flick} fill={0.07 * flick} planes={planes} />
            </group>
          );
        })}
        {/* Décalage RVB, seulement pendant le bug */}
        {g > 0
          ? [
              ['#ff3b5c', -1],
              ['#3be7ff', 1],
            ].map(([c, sd]) => (
              <group key={c as string} position={[BRAIN_AT[0] + (sd as number) * 0.022 * g, y + 0.004 * (sd as number), BRAIN_AT[2]]} rotation={[0, Math.sin(frame * 0.03) * 0.3, 0]}>
                <BrainShell color={c as string} opacity={0.28 * g} fill={0.03 * g} />
              </group>
            ))
          : null}
        {/* Fils qui se reconnectent */}
        <group position={[BRAIN_AT[0], y, BRAIN_AT[2]]} rotation={[0, Math.sin(frame * 0.03) * 0.3, 0]}>
          {WIRES.map((w, i) => {
            const join = springAt(frame, KEY.rewire + i * 5, 10);
            const gap = 0.42 * (1 - join) * (1 + 0.15 * Math.sin(frame * 0.7 + i));
            const m: Vec3 = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2, (w.a[2] + w.b[2]) / 2];
            const ea: Vec3 = [w.a[0] + (m[0] - w.a[0]) * (1 - gap), w.a[1] + (m[1] - w.a[1]) * (1 - gap), w.a[2] + (m[2] - w.a[2]) * (1 - gap)];
            const eb: Vec3 = [w.b[0] + (m[0] - w.b[0]) * (1 - gap), w.b[1] + (m[1] - w.b[1]) * (1 - gap), w.b[2] + (m[2] - w.b[2]) * (1 - gap)];
            const col = new THREE.Color(join > 0.98 ? '#bff8ff' : CYAN).multiplyScalar(1.4 + 0.8 * join);
            const spark = join < 0.98 ? 0.5 + 0.5 * hash(frame * 7 + i) : window01(frame, KEY.rewire + i * 5 + 8, KEY.rewire + i * 5 + 10, KEY.rewire + i * 5 + 14, KEY.rewire + i * 5 + 22);
            return (
              <group key={i}>
                <WireSeg a={w.a} b={ea} color={col} o={0.9 * flick} />
                <WireSeg a={w.b} b={eb} color={col} o={0.9 * flick} />
                {[join < 0.98 ? ea : m, join < 0.98 ? eb : m].map((p, k) => (
                  <mesh key={k} position={p} scale={0.006 + 0.008 * spark}>
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshBasicMaterial color={new THREE.Color(2, 2.4, 2.6)} transparent opacity={spark} toneMapped={false} />
                  </mesh>
                ))}
              </group>
            );
          })}
        </group>
        {/* Disque dur : plateau qui tourne, bras de lecture qui cherche */}
        <group position={[BRAIN_AT[0], y - 0.22, BRAIN_AT[2]]} rotation={[-Math.PI / 2 + 0.25, 0, 0]}>
          {[0.1, 0.16, 0.22].map((r, i) => (
            <mesh key={r} rotation={[0, 0, frame * (0.3 + i * 0.05)]}>
              <torusGeometry args={[r, 0.003, 6, 72, Math.PI * 1.6]} />
              <meshBasicMaterial {...ADD} color={CYAN} opacity={0.5 * flick} />
            </mesh>
          ))}
          <mesh position={[0.2, 0.06, 0.01]} rotation={[0, 0, 2.4 + (g > 0 ? (hash(Math.floor(frame / 3)) - 0.5) * 0.8 : 0.2 * Math.sin(frame * 0.05))]}>
            <boxGeometry args={[0.16, 0.012, 0.004]} />
            <meshBasicMaterial {...ADD} color="#e8fdff" opacity={0.8} />
          </mesh>
        </group>
      </group>
      <pointLight position={[0, y + 0.1, -0.35]} color={CYAN} intensity={0.6 * h * flick} distance={1.4} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le héros                                                                   */
/* -------------------------------------------------------------------------- */

const heroPose = (f: number): ClayPose => {
  const lookL = springAt(f, KEY.lookL, 12) * (1 - springAt(f, KEY.lookR, 10));
  const lookR = springAt(f, KEY.lookR, 10) * (1 - springAt(f, C.from, 14));
  const shock = springAt(f, KEY.lookR, 6) * (1 - springAt(f, KEY.turn, 20));
  const cheeks = springAt(f, KEY.wrong, 10) * (1 - springAt(f, C.from + 6, 14));
  const up = springAt(f, KEY.brain, 14) * (1 - springAt(f, KEY.turn, 16));
  const turn = springAt(f, KEY.turn + 6, 20);
  const g = glitch(f);
  const hypno = 1 - springAt(f, KEY.lookL, 10);
  const blinkT = (f + 9) % 72;
  let lHand = v(-0.18, HIP + 0.15, 0.3);
  let rHand = v(0.18, HIP + 0.15, 0.3);
  lHand = lHand.lerp(v(-0.16, HEAD[1] - 0.06, 0.15), cheeks);
  rHand = rHand.lerp(v(0.16, HEAD[1] - 0.06, 0.15), cheeks);
  return {
    lHand,
    rHand,
    lFoot: v(-0.17, 0.07, 0.45),
    rFoot: v(0.17, 0.07, 0.45),
    lean: 0.12 * hypno + 0.04,
    headPitch: 0.05 * hypno - 0.22 * (lookL + lookR) - 0.12 * up,
    // Bulle de gauche à l'écran = côté +x du monde = côté −x pour lui (il regarde vers −z).
    headYaw: -0.5 * lookL + 0.5 * lookR + 0.02 * Math.sin(f * 0.6) * shock,
    headRoll: 0.06 * g * (hash(f) - 0.5),
    gaze: [-0.6 * lookL + 0.6 * lookR, 0.5 * (lookL + lookR) + 0.8 * up],
    eyeWide: 0.9 * shock + 0.3 * up * (1 - turn) + 0.1 * turn,
    frown: 0.2 * cheeks,
    smile: -0.2 * shock + 0.6 * turn,
    mouthOpen: 0.08 * hypno + 0.55 * shock * (1 - 0.6 * up) * (1 - turn),
    breathe: 0.5 + 0.5 * Math.sin(f * 0.13),
    // Hypnotisé : paupières lourdes ; ses yeux clignotent avec le bug.
    blink: Math.max(blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0, 0.35 * hypno, g > 0 ? 0.7 * hash(f * 5 + 2) : 0),
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 44, near: 0.05, far: 60, position: [0.5, 1.45, 1.5] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const rot = heroRot(frame);
  const end = springAt(frame, KEY.turn, 30);
  // Caméra derrière lui (hook) : le contre-jour lui brûlerait la nuque, on l'atténue.
  const rimK = frame < KEY.side ? 0.4 : 1;

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 4, 11]} />

      <ambientLight intensity={0.05} />
      {/* Lumière de plafond, douce : une pièce sombre */}
      <spotLight
        position={[0.6, 4.2, 0.9]}
        angle={0.5}
        penumbra={0.7}
        intensity={10}
        distance={8}
        decay={1.6}
        color="#e9eeff"
        target-position={[0, 0.6, -0.6]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={2}
      />
      {/* Rim light cyan du héros (derrière lui) */}
      <pointLight position={[0.5, 1.5, 0.55]} color={CYAN} intensity={3.4 * rimK} distance={1.5} decay={2} />
      <pointLight position={[-0.5, 1.1, 0.5]} color={CYAN} intensity={2.8 * rimK} distance={1.4} decay={2} />
      {/* Fin : lumière douce de face */}
      <spotLight position={[TURN_DIR[0] * 3, 2.4, TURN_DIR[2] * 3]} angle={0.5} penumbra={0.9} intensity={6 * end} distance={7} decay={1.6} color="#ffe9d6" target-position={[0, 1.1, 0]} />

      {/* La pièce : sol, tapis, mur du fond */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#17120f" roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -0.6]} scale={[1.5, 1.05, 1]} receiveShadow>
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial color="#2a1e1f" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, -3.4]}>
        <planeGeometry args={[12, 5]} />
        <meshStandardMaterial color="#131217" roughness={0.9} />
      </mesh>

      <Shadowed>
        {/* Le pouf */}
        <mesh position={[0, 0.25, 0.02]} scale={[0.36, 0.27, 0.36]}>
          <sphereGeometry args={[1, 40, 28]} />
          <Clay color="#3b2b31" />
        </mesh>
        <ClayPerson position={[0, 0, 0]} rotY={rot} pose={heroPose(frame)} skin="#edc7a2" shirt="#e8322f" pants="#1f2335" hipY={HIP} />
        <TV frame={frame} />
      </Shadowed>
      <Cable frame={frame} />
      <Bubble frame={frame} at={BUBBLE_L} appear={KEY.bubbleL} lines={LINES_L} tail={1} wrong />
      <Bubble frame={frame} at={BUBBLE_R} appear={KEY.bubbleR} lines={LINES_R} tail={-1} />
      <Hologram frame={frame} />
      <Interface frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};

