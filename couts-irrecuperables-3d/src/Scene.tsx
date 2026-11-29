import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, WaitForEffects } from './common';
import {
  ARRIVE_X,
  BG,
  BRAND_RED,
  COS,
  CYAN,
  DOOR_X,
  ESC_L,
  ESC_SPEED,
  ESC_W,
  GATE_Z,
  KEY,
  PLAT_Y,
  RISE,
  RUN,
  SIDE_X,
  SIN,
  STEP_L,
  S_GATE,
  THETA,
  Vec3,
  WARM,
  cameraVideo,
  exitLight,
  gateOpen,
  hash,
  heroPlacement,
  heroS,
  panic,
  runPhase,
  running,
  shotAt,
  slope,
  springAt,
  stepOffset,
  warp,
  window01,
} from './timeline';

/*
 * Le décor : un parc d'attractions abandonné, la nuit (grande roue éteinte, manège sous une bâche,
 * guirlandes à moitié mortes). Au milieu, un escalator qui descend sans fin vers une enseigne rouge
 * « ENCORE UN TOUR ». À côté, dans le noir, un palier et une porte de sortie… qui s'allume au « ding ».
 */

/* -------------------------------------------------------------------------- */
/*  Post-traitement : mise au point par plan                                    */
/* -------------------------------------------------------------------------- */

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus, range, bokeh } = cameraVideo(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.4} distanceFalloff={0.6} intensity={2} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range ?? 1.5} bokehScale={bokeh ?? 3} resolutionScale={0.5} />
      <Bloom intensity={1.0} luminanceThreshold={0.66} luminanceSmoothing={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette offset={0.2} darkness={0.85} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Textures dessinées (déterministes)                                          */
/* -------------------------------------------------------------------------- */

const canvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

const useTextures = () =>
  useMemo(() => {
    // Marche en aluminium rainuré, usée.
    const tread = canvasTex(256, 256, (ctx) => {
      ctx.fillStyle = '#5c6066';
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 8) {
        ctx.fillStyle = '#2b2e33';
        ctx.fillRect(x, 0, 3, 256);
        ctx.fillStyle = '#7d8289';
        ctx.fillRect(x + 4, 0, 1, 256);
      }
      for (let i = 0; i < 220; i++) {
        ctx.fillStyle = `rgba(20,18,16,${0.05 + hash(i * 3 + 1) * 0.15})`;
        ctx.beginPath();
        ctx.arc(hash(i * 3 + 2) * 256, hash(i * 3 + 3) * 256, 2 + hash(i * 7) * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // Asphalte fissuré.
    const asphalt = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = '#1b1c1f';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5000; i++) {
        const g = 18 + Math.floor(hash(i * 5 + 11) * 30);
        ctx.fillStyle = `rgb(${g},${g},${g + 2})`;
        ctx.fillRect(hash(i * 5 + 12) * 512, hash(i * 5 + 13) * 512, 2, 2);
      }
      ctx.strokeStyle = 'rgba(5,5,6,0.9)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 9; k++) {
        let x = hash(k * 17 + 1) * 512;
        let y = hash(k * 17 + 2) * 512;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let j = 0; j < 14; j++) {
          x += (hash(k * 97 + j * 3) - 0.5) * 60;
          y += (hash(k * 97 + j * 3 + 1) - 0.5) * 60;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });
    asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping;
    asphalt.repeat.set(30, 30);
    // Enseigne néon « ENCORE UN TOUR ».
    const neon = canvasTex(1024, 256, (ctx) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 1024, 256);
      ctx.font = '900 112px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = BRAND_RED;
      ctx.shadowBlur = 30;
      ctx.fillStyle = BRAND_RED;
      ctx.fillText('ENCORE UN TOUR', 512, 134);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff8a8a';
      ctx.fillText('ENCORE UN TOUR', 512, 134);
    });
    // Ticket d'entrée, déchiré à droite.
    const ticket = canvasTex(512, 240, (ctx) => {
      ctx.clearRect(0, 0, 512, 240);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(440, 0);
      for (let y = 0; y <= 240; y += 12) ctx.lineTo(430 + hash(y + 5) * 34, y);
      ctx.lineTo(0, 240);
      ctx.closePath();
      ctx.fillStyle = '#efe3c8';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = BRAND_RED;
      ctx.fillRect(0, 0, 512, 56);
      ctx.fillStyle = '#fff';
      ctx.font = '900 40px Inter, sans-serif';
      ctx.fillText('ENTRÉE', 24, 42);
      ctx.fillStyle = '#1b1b1b';
      ctx.font = '900 72px Inter, sans-serif';
      ctx.fillText('TICKET', 24, 140);
      ctx.font = '700 30px Inter, sans-serif';
      ctx.fillText('1 TOUR · N° 000178', 24, 200);
      ctx.strokeStyle = '#1b1b1b';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(400, 60);
      ctx.lineTo(400, 240);
      ctx.stroke();
      ctx.restore();
    });
    // Panneau « SORTIE » (vert de secours, bonhomme qui court).
    const exitSign = canvasTex(512, 192, (ctx) => {
      ctx.fillStyle = '#12a65a';
      ctx.fillRect(0, 0, 512, 192);
      ctx.fillStyle = '#fff';
      ctx.font = '900 96px Inter, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('SORTIE', 150, 100);
      ctx.beginPath();
      ctx.arc(80, 50, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(70, 75);
      ctx.lineTo(60, 120);
      ctx.lineTo(90, 150);
      ctx.moveTo(60, 120);
      ctx.lineTo(35, 150);
      ctx.moveTo(40, 95);
      ctx.lineTo(70, 80);
      ctx.lineTo(105, 100);
      ctx.stroke();
    });
    // Lumière chaude de l'embrasure (dégradé).
    const doorway = canvasTex(256, 512, (ctx) => {
      const g = ctx.createRadialGradient(128, 300, 10, 128, 300, 300);
      g.addColorStop(0, '#fff3dc');
      g.addColorStop(0.45, '#ffc27e');
      g.addColorStop(1, '#a8541c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 512);
    });
    const dot = canvasTex(64, 64, (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.4, 'rgba(255,255,255,0.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    });
    return { tread, asphalt, neon, ticket, exitSign, doorway, dot };
  }, []);
type Tx = ReturnType<typeof useTextures>;

/* -------------------------------------------------------------------------- */
/*  Ciel, lune, sol                                                              */
/* -------------------------------------------------------------------------- */

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
void main() {
  float h = clamp(vDir.y, -0.1, 1.0);
  vec3 top = vec3(0.012, 0.014, 0.026);
  vec3 hor = vec3(0.12, 0.045, 0.06);
  vec3 c = mix(hor, top, smoothstep(0.0, 0.45, h));
  gl_FragColor = vec4(c, 1.0);
}`;
const Sky: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false }), []);
  return (
    <mesh material={mat}>
      <sphereGeometry args={[150, 32, 16]} />
    </mesh>
  );
};

const Moon: React.FC<{ tx: Tx }> = ({ tx }) => (
  <group position={[-38, 46, -95]}>
    <mesh>
      <circleGeometry args={[3.2, 48]} />
      <meshBasicMaterial color="#e9eef8" toneMapped={false} fog={false} />
    </mesh>
    <sprite scale={[26, 26, 1]}>
      <spriteMaterial map={tx.dot} color="#9fb6e8" transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </sprite>
  </group>
);

const PUDDLES: [number, number, number, number][] = [
  [1.6, 2.6, 1.3, 0.7],
  [-1.9, 1.2, 0.9, 0.5],
  [3.6, -4.5, 1.6, 0.8],
  [-3.4, -7.5, 1.4, 0.6],
];
const Ground: React.FC<{ tx: Tx }> = ({ tx }) => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial map={tx.asphalt} roughness={0.78} metalness={0.05} color="#8a8a90" />
    </mesh>
    {PUDDLES.map(([x, z, rx, rz], i) => (
      <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.004, z]} scale={[rx, rz, 1]} receiveShadow>
        <circleGeometry args={[1, 40]} />
        <meshPhysicalMaterial color="#07080b" roughness={0.04} metalness={0.2} clearcoat={1} clearcoatRoughness={0.02} />
      </mesh>
    ))}
  </>
);

/* -------------------------------------------------------------------------- */
/*  Le parc abandonné (fond)                                                    */
/* -------------------------------------------------------------------------- */

const IRON = '#25282e';
const Iron: React.FC<{ rough?: number }> = ({ rough = 0.55 }) => <meshStandardMaterial color={IRON} roughness={rough} metalness={0.6} />;

const Bulb: React.FC<{ on: number; r?: number }> = ({ on, r = 0.09 }) => (
  <mesh>
    <sphereGeometry args={[r, 10, 8]} />
    <meshStandardMaterial color="#2a2018" emissive="#ffb066" emissiveIntensity={on * 2.2} toneMapped={on < 0.01} />
  </mesh>
);

/** Ampoule de guirlande : certaines mortes, d'autres faibles, une qui grésille. */
const bulbOn = (i: number, vf: number) => {
  const h = hash(i * 31 + 7);
  if (h < 0.45) return 0;
  if (h > 0.93) return 0.35 + 0.65 * (hash(Math.floor(vf / 3) * 13 + i) > 0.35 ? 1 : 0.25);
  return 0.35 + 0.5 * hash(i * 31 + 8);
};

const FerrisWheel: React.FC<{ vf: number }> = ({ vf }) => {
  const R = 8.5;
  const C: Vec3 = [-7.5, 9.2, -19];
  return (
    <group position={C}>
      <mesh>
        <torusGeometry args={[R, 0.13, 8, 96]} />
        <Iron />
      </mesh>
      <mesh>
        <torusGeometry args={[R * 0.9, 0.07, 6, 96]} />
        <Iron />
      </mesh>
      {Array.from({ length: 16 }, (_, k) => {
        const a = (k / 16) * Math.PI * 2;
        return (
          <group key={k}>
            <mesh position={[(Math.cos(a) * R) / 2, (Math.sin(a) * R) / 2, 0]} rotation={[0, 0, a + Math.PI / 2]}>
              <cylinderGeometry args={[0.035, 0.035, R, 5]} />
              <Iron />
            </mesh>
            <group position={[Math.cos(a) * R, Math.sin(a) * R - 0.75, 0]} rotation={[0, 0, 0.05 * Math.sin(k)]}>
              <mesh>
                <boxGeometry args={[1.1, 0.9, 0.9]} />
                <meshStandardMaterial color={k % 3 === 0 ? '#4a1416' : '#1c2a36'} roughness={0.6} metalness={0.3} />
              </mesh>
            </group>
            {[0.25, 0.5, 0.75].map((q) => (
              <group key={q} position={[Math.cos(a + (q * Math.PI * 2) / 16) * (R + 0.18), Math.sin(a + (q * Math.PI * 2) / 16) * (R + 0.18), 0.1]}>
                <Bulb on={bulbOn(k * 3 + q * 4, vf) * 1.3} r={0.12} />
              </group>
            ))}
          </group>
        );
      })}
      <mesh>
        <cylinderGeometry args={[0.6, 0.6, 0.8, 16]} />
        <Iron />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 2.6, -C[1] / 2, 0.9]} rotation={[0.08, 0, s * 0.27]}>
            <boxGeometry args={[0.35, C[1] + 0.6, 0.35]} />
            <Iron />
          </mesh>
          <mesh position={[s * 2.6, -C[1] / 2, -0.9]} rotation={[-0.08, 0, s * 0.27]}>
            <boxGeometry args={[0.35, C[1] + 0.6, 0.35]} />
            <Iron />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Manège recouvert d'une bâche (plis déterministes). */
const useTarp = () =>
  useMemo(() => {
    const g = new THREE.CylinderGeometry(3.5, 3.8, 3.4, 72, 10, true);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const a = Math.atan2(z, x);
      const fold = 0.16 * Math.sin(a * 18 + Math.sin(y * 1.3) * 0.8) * (0.5 - y / 6.8) + 0.06 * Math.sin(a * 7 + 2);
      const k = 1 + fold / 3.6;
      p.setXYZ(i, x * k, y, z * k);
    }
    g.computeVertexNormals();
    return g;
  }, []);
const Carousel: React.FC = () => {
  const tarp = useTarp();
  return (
    <group position={[9.5, 0, -15]}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[3.9, 4.0, 0.5, 48]} />
        <meshStandardMaterial color="#2b2422" roughness={0.8} />
      </mesh>
      <mesh geometry={tarp} position={[0, 2.2, 0]}>
        <meshStandardMaterial color="#2a3442" roughness={0.55} metalness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 4.55, 0]}>
        <coneGeometry args={[4.3, 1.9, 48, 1]} />
        <meshStandardMaterial color="#303b4a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 5.7, 0]}>
        <sphereGeometry args={[0.25, 12, 8]} />
        <meshStandardMaterial color="#4a1416" roughness={0.5} />
      </mesh>
    </group>
  );
};

/** Guirlandes entre des poteaux. */
const POLES: Vec3[] = [
  [-6.5, 0, -6],
  [-3.2, 0, -12],
  [3.6, 0, -10.5],
  [7.2, 0, -5],
  [-7.8, 0, 2.5],
];
const StringLights: React.FC<{ vf: number }> = ({ vf }) => {
  const H = 4.2;
  const links: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [4, 0],
  ];
  return (
    <>
      {POLES.map((p, i) => (
        <mesh key={i} position={[p[0], H / 2, p[2]]}>
          <cylinderGeometry args={[0.06, 0.08, H, 8]} />
          <Iron />
        </mesh>
      ))}
      {links.map(([a, b], li) => {
        const A = POLES[a];
        const B = POLES[b];
        return Array.from({ length: 13 }, (_, k) => {
          const t = (k + 1) / 14;
          const sag = 0.9 * 4 * t * (1 - t);
          const on = bulbOn(li * 20 + k, vf);
          return (
            <group key={`${li}-${k}`} position={[A[0] + (B[0] - A[0]) * t, H - 0.1 - sag, A[2] + (B[2] - A[2]) * t]}>
              <Bulb on={on * 1.25} r={0.075} />
            </group>
          );
        });
      })}
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  L'escalator                                                                  */
/* -------------------------------------------------------------------------- */

/** Normale de la pente (vers le haut). */
const N: Vec3 = [0, COS, SIN];
const along = (s: number, h: number, x = 0): Vec3 => {
  const p = slope(s);
  return [x, p[1] + N[1] * h, p[2] + N[2] * h];
};
const TOP: Vec3 = slope(ESC_L);

/** Une pièce allongée le long de la pente, de s0 à s1, à la hauteur h (perpendiculaire à la pente). */
const Rail: React.FC<{ s0: number; s1: number; h: number; x: number; w: number; t: number; children: React.ReactNode; castShadow?: boolean }> = ({ s0, s1, h, x, w, t, children }) => (
  <mesh position={along((s0 + s1) / 2, h, x)} rotation={[THETA, 0, 0]}>
    <boxGeometry args={[w, t, s1 - s0]} />
    {children}
  </mesh>
);

const Steps: React.FC<{ f: number; tx: Tx }> = ({ f, tx }) => {
  const off = stepOffset(f) % 1;
  const n = Math.ceil(ESC_L / STEP_L) + 3;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const s = (i - off - 1) * STEP_L;
        if (s < -STEP_L || s > ESC_L - STEP_L * 0.2) return null;
        const p = slope(s);
        return (
          <group key={i} position={[0, p[1], p[2]]}>
            <mesh position={[0, RISE / 2, -RUN / 2]} castShadow receiveShadow>
              <boxGeometry args={[ESC_W, RISE, RUN]} />
              <meshStandardMaterial map={tx.tread} roughness={0.42} metalness={0.75} color="#b9bec6" />
            </mesh>
            {/* Liseré de sécurité rouge au nez de la marche */}
            <mesh position={[0, RISE + 0.001, -0.025]}>
              <boxGeometry args={[ESC_W, 0.006, 0.045]} />
              <meshStandardMaterial color={BRAND_RED} emissive={BRAND_RED} emissiveIntensity={0.35} roughness={0.5} />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

/** Main courante en caoutchouc noir, avec des marques claires qui défilent (on voit qu'elle bouge). */
const Handrail: React.FC<{ s0: number; s1: number; x: number; f: number }> = ({ s0, s1, x, f }) => {
  const marks = [] as React.ReactNode[];
  const shift = (f * ESC_SPEED) % 0.6;
  for (let s = s0 + 0.6 - shift; s < s1; s += 0.6) {
    marks.push(
      <mesh key={s} position={along(s, 1.005, x)} rotation={[THETA, 0, 0]}>
        <boxGeometry args={[0.092, 0.003, 0.05]} />
        <meshStandardMaterial color="#4a4d55" roughness={0.6} />
      </mesh>,
    );
  }
  return (
    <>
      <mesh position={along((s0 + s1) / 2, 0.97, x)} rotation={[THETA, 0, 0]}>
        <RoundedBox args={[0.09, 0.07, s1 - s0]} radius={0.03} smoothness={3}>
          <meshPhysicalMaterial color="#0b0b0d" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.3} />
        </RoundedBox>
      </mesh>
      {marks}
    </>
  );
};

const Balustrade: React.FC<{ x: number; f: number; gap?: boolean }> = ({ x, f, gap }) => {
  const parts: [number, number][] = gap ? [[-0.5, S_GATE - 0.5], [S_GATE + 0.5, ESC_L + 0.5]] : [[-0.5, ESC_L + 0.5]];
  return (
    <>
      {/* Jupe en inox (pleine), avec un liseré lumineux froid */}
      <Rail s0={-0.6} s1={ESC_L + 0.6} h={-0.05} x={x} w={0.05} t={0.62}>
        <meshStandardMaterial color="#3a3e45" roughness={0.3} metalness={0.85} />
      </Rail>
      <Rail s0={-0.4} s1={ESC_L + 0.4} h={0.24} x={x - Math.sign(x) * 0.035} w={0.02} t={0.02}>
        <meshStandardMaterial color="#cfefff" emissive="#9fdcff" emissiveIntensity={1.4} toneMapped={false} />
      </Rail>
      {parts.map(([s0, s1]) => (
        <React.Fragment key={s0}>
          <Rail s0={s0} s1={s1} h={0.6} x={x} w={0.02} t={0.68}>
            <meshPhysicalMaterial color="#a9c3d6" transparent opacity={0.14} roughness={0.08} metalness={0} depthWrite={false} />
          </Rail>
          <Handrail s0={s0} s1={s1} x={x} f={f} />
        </React.Fragment>
      ))}
    </>
  );
};

/** Portillon (côté +x) : s'ouvre vers l'extérieur au « ding ». */
const Gate: React.FC<{ f: number }> = ({ f }) => {
  const hinge = along(S_GATE + 0.5, 0.6, SIDE_X);
  const open = gateOpen(f);
  return (
    <group position={hinge} rotation={[0, -1.75 * open, 0]}>
      <group rotation={[THETA, 0, 0]}>
        <mesh position={[0, 0, 0.5]}>
          <boxGeometry args={[0.03, 0.66, 0.98]} />
          <meshPhysicalMaterial color="#a9c3d6" transparent opacity={0.16} roughness={0.08} depthWrite={false} />
        </mesh>
        {[
          [0, 0.34, 0.5, 0.04, 0.04, 1.0],
          [0, -0.34, 0.5, 0.04, 0.04, 1.0],
          [0, 0, 0.02, 0.04, 0.7, 0.04],
          [0, 0, 0.98, 0.04, 0.7, 0.04],
        ].map(([px, py, pz, sx, sy, sz], i) => (
          <mesh key={i} position={[px, py, pz]}>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color="#c9ccd2" roughness={0.3} metalness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const Escalator: React.FC<{ f: number; vf: number; tx: Tx; p: number }> = ({ f, vf, tx, p }) => {
  // L'enseigne grésille un peu pendant la panique (jamais de flash).
  const flick = p > 0.3 && hash(Math.floor(vf / 2) * 7 + 3) > 0.8 ? 0.55 : 1;
  const signZ = TOP[2] - 1.1;
  const signY = TOP[1] + 1.9;
  return (
    <>
      {/* Caisson sous les marches */}
      <Rail s0={-0.8} s1={ESC_L + 0.8} h={-0.62} x={0} w={1.32} t={1.0}>
        <meshStandardMaterial color="#202329" roughness={0.45} metalness={0.7} />
      </Rail>
      <Steps f={f} tx={tx} />
      <Balustrade x={-SIDE_X} f={f} />
      <Balustrade x={SIDE_X} f={f} gap />
      <Gate f={f} />
      {/* Paliers bas et haut (peignes) */}
      <mesh position={[0, RISE / 2 - 0.02, 0.85]} receiveShadow>
        <boxGeometry args={[1.32, RISE + 0.04, 1.75]} />
        <meshStandardMaterial color="#6c7078" roughness={0.35} metalness={0.85} />
      </mesh>
      <mesh position={[0, TOP[1] + RISE / 2 - 0.25, TOP[2] - 1.5]} receiveShadow castShadow>
        <boxGeometry args={[3.6, RISE + 0.5, 3.0]} />
        <meshStandardMaterial color="#2c2f35" roughness={0.6} metalness={0.4} />
      </mesh>
      {/* Piliers sous le palier haut */}
      {[-1.4, 1.4].map((x) => (
        <mesh key={x} position={[x, TOP[1] / 2, TOP[2] - 2.6]}>
          <boxGeometry args={[0.35, TOP[1], 0.35]} />
          <Iron />
        </mesh>
      ))}
      {/* Portique et enseigne « ENCORE UN TOUR » */}
      {[-0.85, 0.85].map((x) => (
        <mesh key={x} position={[x, TOP[1] + 1.1, signZ]}>
          <boxGeometry args={[0.1, 2.2, 0.1]} />
          <Iron />
        </mesh>
      ))}
      <mesh position={[0, signY, signZ - 0.05]}>
        <boxGeometry args={[1.8, 0.48, 0.08]} />
        <meshStandardMaterial color="#0c0c0e" roughness={0.6} />
      </mesh>
      <mesh position={[0, signY, signZ]}>
        <planeGeometry args={[1.62, 0.405]} />
        <meshStandardMaterial map={tx.neon} emissiveMap={tx.neon} emissive="#ffffff" emissiveIntensity={1.3 * flick} transparent toneMapped={false} color="#000" />
      </mesh>
      <pointLight position={[0, signY - 0.3, signZ + 0.6]} color={BRAND_RED} intensity={(2 + 3 * p) * flick} distance={9} decay={1.6} />
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  La sortie : palier, porte, lumière chaude                                   */
/* -------------------------------------------------------------------------- */

const Exit: React.FC<{ f: number; tx: Tx }> = ({ f, tx }) => {
  const L = exitLight(f);
  const doorOpen = springAt(f, KEY.ding, 18);
  const x0 = SIDE_X + 0.04;
  const x1 = DOOR_X + 0.6;
  return (
    <>
      <mesh position={[(x0 + x1) / 2, PLAT_Y / 2, GATE_Z]} receiveShadow castShadow>
        <boxGeometry args={[x1 - x0, PLAT_Y, 2.6]} />
        <meshStandardMaterial color="#4b4a48" roughness={0.85} />
      </mesh>
      {/* Mur de la sortie, embrasure et porte */}
      <mesh position={[DOOR_X + 0.15, PLAT_Y + 1.6, GATE_Z - 1.9]}>
        <boxGeometry args={[0.3, 3.2, 2.6]} />
        <meshStandardMaterial color="#26272b" roughness={0.9} />
      </mesh>
      <mesh position={[DOOR_X + 0.15, PLAT_Y + 1.6, GATE_Z + 1.9]}>
        <boxGeometry args={[0.3, 3.2, 2.6]} />
        <meshStandardMaterial color="#26272b" roughness={0.9} />
      </mesh>
      <mesh position={[DOOR_X + 0.15, PLAT_Y + 2.75, GATE_Z]}>
        <boxGeometry args={[0.3, 0.9, 1.2]} />
        <meshStandardMaterial color="#26272b" roughness={0.9} />
      </mesh>
      <mesh position={[DOOR_X + 0.32, PLAT_Y + 1.15, GATE_Z]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.2, 2.3]} />
        <meshBasicMaterial map={tx.doorway} color={new THREE.Color(0.02, 0.02, 0.02).lerp(new THREE.Color(1.5, 1.5, 1.5), L)} toneMapped={false} />
      </mesh>
      {/* Battant de la porte : fermé dans le noir, il s'ouvre au « ding » */}
      <group position={[DOOR_X + 0.05, PLAT_Y + 1.15, GATE_Z + 0.58]} rotation={[0, -1.9 * doorOpen, 0]}>
        <mesh position={[0, 0, -0.57]}>
          <boxGeometry args={[0.05, 2.28, 1.14]} />
          <meshStandardMaterial color="#3d4047" roughness={0.5} metalness={0.5} />
        </mesh>
      </group>
      {/* Panneau SORTIE */}
      <mesh position={[DOOR_X - 0.02, PLAT_Y + 2.55, GATE_Z]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.9, 0.34]} />
        <meshStandardMaterial map={tx.exitSign} emissiveMap={tx.exitSign} emissive="#ffffff" emissiveIntensity={0.08 + 1.1 * L} toneMapped={false} color="#000" />
      </mesh>
      {/* Lumière chaude qui sort de la porte */}
      <spotLight
        position={[DOOR_X + 0.6, PLAT_Y + 1.9, GATE_Z]}
        angle={0.62}
        penumbra={0.8}
        intensity={55 * L}
        distance={14}
        decay={1.5}
        color={WARM}
        target-position={[0, PLAT_Y + 0.6, GATE_Z]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
        shadow-radius={3}
      />
      <pointLight position={[DOOR_X - 0.6, PLAT_Y + 1.4, GATE_Z]} color={WARM} intensity={3.5 * L} distance={4} decay={2} />
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Rayons de lumière et poussière                                              */
/* -------------------------------------------------------------------------- */

const BEAM_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BEAM_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity;
varying vec2 vUv;
void main() {
  float a = uOpacity * pow(vUv.y, 1.4) * sin(3.14159 * vUv.x);
  gl_FragColor = vec4(uColor * a, a);
}`;
const Beam: React.FC<{ from: Vec3; to: Vec3; r0: number; r1: number; color: string; opacity: number }> = ({ from, to, r0, r1, color, opacity }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERT,
        fragmentShader: BEAM_FRAG,
        uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );
  mat.uniforms.uColor.value.set(color);
  mat.uniforms.uOpacity.value = opacity;
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const d = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().normalize());
  if (opacity <= 0.001) return null;
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} material={mat}>
      <cylinderGeometry args={[r0, r1, d.length(), 32, 1, true]} />
    </mesh>
  );
};

const Dust: React.FC<{ vf: number; tx: Tx; warm: number }> = ({ vf, tx, warm }) => {
  const NP = 420;
  const { geo, ps } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
    const ps = Array.from({ length: NP }, (_, i) => ({
      x: -2.5 + hash(i * 11 + 1) * 9,
      y: 0.1 + hash(i * 11 + 2) * 4.2,
      z: -5 + hash(i * 11 + 3) * 8,
      f: [hash(i * 11 + 4), hash(i * 11 + 5), hash(i * 11 + 6)].map((q) => 0.004 + q * 0.012),
      p: [hash(i * 11 + 7), hash(i * 11 + 8), hash(i * 11 + 9)].map((q) => q * 6.283),
    }));
    return { geo: g, ps };
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  ps.forEach((p, i) => pos.setXYZ(i, p.x + 0.15 * Math.sin(vf * p.f[0] + p.p[0]), p.y + 0.12 * Math.sin(vf * p.f[1] + p.p[1]), p.z + 0.15 * Math.sin(vf * p.f[2] + p.p[2])));
  pos.needsUpdate = true;
  const c = new THREE.Color(0.85, 0.9, 1.1).lerp(new THREE.Color(1.6, 1.15, 0.75), warm);
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tx.dot} size={0.02} sizeAttenuation color={c} transparent opacity={0.42 + 0.3 * warm} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le héros : il court sur place, puis lâche prise                             */
/* -------------------------------------------------------------------------- */

const TAN = Math.tan(THETA);

const heroPose = (f: number, holdTicket = false): ClayPose => {
  const ph = runPhase(f);
  const r = running(f);
  const p = panic(f);
  const turn = springAt(f, KEY.turn, 14);
  const onSlope = 1 - turn;
  const walk = window01(f, KEY.walk, KEY.walk + 6, KEY.arrive - 6, KEY.arrive);
  const amp = 0.2 * r + 0.07 * (1 - r) * (f < KEY.turn ? 1 : 0) + 0.16 * walk;
  const lift = 0.2 * r + 0.06 * (1 - r) + 0.06 * walk;
  const sl = TAN * onSlope;
  const foot = (side: number, phase: number) => {
    const z = amp * Math.sin(phase);
    const y = 0.07 + Math.max(z, -0.1) * sl + lift * Math.max(0, Math.cos(phase));
    return v(side * 0.11, y, z);
  };
  const lFoot = foot(-1, ph);
  const rFoot = foot(1, ph + Math.PI);
  // Bras : balancier opposé aux jambes ; la main droite agrippe la rampe pendant la panique.
  const swing = (0.18 * r + 0.1 * walk) * Math.sin(ph);
  const lHand = v(-0.24, 1.02 + 0.06 * r, 0.16 - (holdTicket ? 0 : swing));
  const grab = f >= KEY.grab && f < KEY.release ? springAt(f, KEY.grab, 6) * (1 - springAt(f, KEY.release, 8)) : 0;
  const rFree = v(0.24, 1.02 + 0.06 * r, 0.16 + swing);
  const rRail = v(0.6, 1.1, 0.06);
  const rHand = rFree.clone().lerp(rRail, grab);
  // Le ticket : la main gauche s'ouvre à « lâche prise » (elle s'écarte un peu).
  const drop = springAt(f, KEY.drop, 10);
  lHand.add(v(-0.04 * drop, -0.05 * drop, 0.05 * drop));
  const look = springAt(f, KEY.look, 16) * (1 - turn);
  const relief = springAt(f, KEY.drop, 20);
  const blinkT = (Math.floor(f) + 17) % 71;
  return {
    lHand,
    rHand,
    lFoot,
    rFoot,
    lean: 0.22 * r + 0.08 * p * r + 0.04,
    headPitch: -0.12 * r - 0.05 * p + 0.05 * (1 - r) * (1 - relief),
    headYaw: -0.75 * look + 0.06 * Math.sin(f * 0.3) * p,
    headRoll: 0.04 * Math.sin(ph) * r,
    gaze: [-0.5 * look, 0.25 * r],
    eyeWide: 0.15 + 0.7 * p + 0.4 * window01(f, KEY.ding, KEY.ding + 8, KEY.look + 20, KEY.look + 40),
    frown: 0.25 + 0.65 * p - 0.6 * relief,
    smile: -0.4 * p + 0.6 * relief,
    mouthOpen: 0.15 * r + 0.45 * p * r + 0.25 * window01(f, KEY.freeze, KEY.freeze + 4, KEY.freeze + 20, KEY.freeze + 34),
    breathe: 0.5 + 0.5 * Math.sin(f * (0.11 + 0.25 * r)) + 0.6 * window01(f, KEY.freeze, KEY.freeze + 4, KEY.freeze + 20, KEY.freeze + 40),
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};

/** Le ticket : dans la main gauche, puis il tombe sur une marche et repart vers le bas. */
const Ticket: React.FC<{ f: number; pose: ClayPose; tx: Tx }> = ({ f, pose, tx }) => {
  const { pos, rotY } = heroPlacement(Math.min(f, KEY.drop));
  if (f < KEY.drop) {
    return (
      <group position={pos} rotation={[0, rotY, 0]}>
        <mesh position={[pose.lHand.x - 0.06, pose.lHand.y + 0.04, pose.lHand.z + 0.07]} rotation={[0.15, -0.785, 0.2]}>
          <planeGeometry args={[0.2, 0.094]} />
          <meshStandardMaterial map={tx.ticket} transparent alphaTest={0.4} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>
    );
  }
  // Position de départ (repère monde) : main gauche au moment du lâcher.
  const start: Vec3 = [pos[0] + 0.26, pos[1] + 1.0, pos[2] - 0.2];
  const t = f - KEY.drop;
  const FALL = 26;
  const sLand = heroS(KEY.drop) + 0.05;
  const land = slope(sLand);
  const landY = land[1] + RISE + 0.005;
  let p: Vec3;
  let rot: Vec3;
  if (t < FALL) {
    const u = t / FALL;
    p = [start[0] + 0.05 * Math.sin(u * 7), start[1] + (landY - start[1]) * u * u, start[2] + (land[2] - start[2]) * u + 0.06 * Math.sin(u * 5)];
    rot = [-0.9 - u * 0.7 + 0.3 * Math.sin(u * 9), 0.25 + u * 1.2, 0.35 + 0.5 * Math.sin(u * 6)];
  } else {
    const s = sLand - (t - FALL) * ESC_SPEED;
    if (s < -0.1) return null;
    const q = slope(s);
    p = [start[0] + 0.05 * Math.sin(7) - 0.05, q[1] + RISE + 0.005, q[2]];
    rot = [-Math.PI / 2, 0, 1.45];
  }
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={[0.17, 0.08]} />
      <meshStandardMaterial map={tx.ticket} transparent alphaTest={0.4} roughness={0.8} side={THREE.DoubleSide} />
    </mesh>
  );
};

/* -------------------------------------------------------------------------- */
/*  Bannière d'abonnement (<Html> de drei)                                      */
/* -------------------------------------------------------------------------- */

const Banner: React.FC<{ f: number; vf: number }> = ({ f, vf }) => {
  const ban = springAt(f, KEY.banner, 18);
  const shine = ((f - KEY.banner) * 0.025) % 1.6;
  const shot = shotAt(vf).id;
  const at: Vec3 = [ARRIVE_X + 0.45, PLAT_Y + 1.1, GATE_Z];
  return (
    <GatedHtml id="banniere" position={at} visible={ban > 0.001 && (shot === 'cta' || shot === 'cta2')}>
      <div
        style={{
          opacity: ban,
          transform: `scale(${0.7 + 0.3 * ban}) translateY(${(1 - ban) * 30}px)`,
          position: 'relative',
          overflow: 'hidden',
          padding: '18px 30px',
          borderRadius: 18,
          background: `linear-gradient(90deg, #b3121b, ${BRAND_RED})`,
          boxShadow: `0 0 40px ${BRAND_RED}88, 0 14px 40px rgba(0,0,0,0.6)`,
          fontFamily: 'Montserrat, Arial, sans-serif',
          fontWeight: 900,
          fontSize: 36,
          color: '#fff',
          letterSpacing: 0.5,
          whiteSpace: 'nowrap',
        }}
      >
        ABONNE-TOI POUR ENLEVER LA BÂCHE 🧠
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${(shine - 0.3) * 100}%`, width: '22%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)', transform: 'skewX(-20deg)' }} />
      </div>
    </GatedHtml>
  );
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 46, near: 0.02, far: 400, position: [0.9, 0.6, 4.4] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const vf = useCurrentFrame();
  const f = warp(vf);
  const tx = useTextures();
  const shot = shotAt(vf).id;
  const p = panic(f);
  const L = exitLight(f);
  const pose = heroPose(f, shot === 'ticket');
  const { pos, rotY } = heroPlacement(f);
  const sweat = window01(f, 230, 250, KEY.drop, KEY.drop + 20);
  const behind = ['behindLow', 'orbitWide', 'reveal', 'feet', 'highWide', 'sideRun', 'wideFront'].includes(shot) ? 1 : 0;
  const head: Vec3 = [pos[0], pos[1] + 0.9 + 0.8 * Math.cos(pose.lean ?? 0), pos[2]];
  const fwd = 0.8 * Math.sin(pose.lean ?? 0);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={['#0c0b12', 14, 75]} />
      <Sky />
      <Moon tx={tx} />

      {/* Lumières : clair de lune froid (ombres), lueur rouge de l'enseigne, liseré cyan, sortie chaude */}
      <ambientLight intensity={0.05} color="#9fb3ff" />
      <hemisphereLight args={['#33406a', '#120c0c', 0.5]} />
      <spotLight
        position={[-7, 13, -5]}
        angle={0.45}
        penumbra={0.6}
        intensity={280}
        distance={40}
        decay={1.6}
        color="#9db4ff"
        target-position={[0.5, 1, -1.5]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={3}
      />
      {/* Projecteur zénithal sur le héros (rouge pendant la panique, éteint quand la sortie s'allume) */}
      <spotLight position={[pos[0], pos[1] + 4.2, pos[2] + 0.4]} angle={0.42} penumbra={0.8} intensity={(18 + 8 * p) * (1 - 0.9 * L) * (1 - 0.55 * behind)} distance={8} decay={1.6} color={new THREE.Color('#d9e2ff').lerp(new THREE.Color('#ff4a4a'), p * 0.45)} target-position={[pos[0], pos[1], pos[2]]} />
      {/* Douce lumière de face sur le visage (peau naturelle, pas toute rouge) */}
      <pointLight position={[head[0] + Math.sin(rotY) * 1.2, head[1] + 0.35, head[2] + Math.cos(rotY) * 1.2]} color="#ffd2b0" intensity={2.1 * (1 - 0.5 * L)} distance={2.6} decay={2} />
      {/* Contre-jour cyan (atténué quand la caméra est derrière lui) */}
      <pointLight position={[pos[0] - 1.0, pos[1] + 1.9, pos[2] + 1.0]} color={CYAN} intensity={2.2 * (1 - 0.7 * behind) * (1 - 0.6 * L)} distance={2.6} decay={2} />
      <pointLight position={[pos[0] + 1.0, pos[1] + 1.7, pos[2] + 1.0]} color={CYAN} intensity={1.4 * (1 - 0.7 * behind) * (1 - 0.6 * L)} distance={2.4} decay={2} />
      {/* Réverbères du parc (un qui grésille) */}
      <pointLight position={[-6.5, 4.0, -6]} color="#ffb066" intensity={6} distance={9} decay={1.8} />
      <pointLight position={[7.2, 4.0, -5]} color="#ffb066" intensity={4 * (hash(Math.floor(vf / 4) * 3) > 0.25 ? 1 : 0.4)} distance={8} decay={1.8} />

      {L > 0.001 ? (
        <>
          <Beam from={[DOOR_X + 0.4, PLAT_Y + 1.3, GATE_Z]} to={[0.6, PLAT_Y + 0.3, GATE_Z]} r0={0.5} r1={1.5} color={WARM} opacity={0.08 * L} />
          <Beam from={[DOOR_X + 0.4, PLAT_Y + 2.0, GATE_Z + 0.3]} to={[1.4, PLAT_Y, GATE_Z + 0.4]} r0={0.3} r1={1.0} color={WARM} opacity={0.05 * L} />
        </>
      ) : null}
      <Beam from={[pos[0], pos[1] + 4.2, pos[2] + 0.4]} to={[pos[0], pos[1] + 0.2, pos[2]]} r0={0.06} r1={0.9} color={p > 0.4 ? '#ff6a6a' : '#cfd8ff'} opacity={0.05 * (1 - L)} />
      <Dust vf={vf} tx={tx} warm={L} />

      <Shadowed>
        <Ground tx={tx} />
        <FerrisWheel vf={vf} />
        <Carousel />
        <StringLights vf={vf} />
        <Escalator f={f} vf={vf} tx={tx} p={p} />
        <Exit f={f} tx={tx} />
        <ClayPerson position={pos} rotY={rotY} pose={pose} skin="#e9c4a0" shirt="#b3262a" pants="#1d2030" />
      </Shadowed>
      <Ticket f={f} pose={pose} tx={tx} />
      <Sweat frame={f} amount={sweat} at={[head[0] + Math.sin(rotY) * fwd, head[1], head[2] + Math.cos(rotY) * fwd]} rotY={rotY} />
      <Banner f={f} vf={vf} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
