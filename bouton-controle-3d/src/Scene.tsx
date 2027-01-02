import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Billboard, RoundedBox } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { random, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, WaitForEffects } from './common';
import {
  BG,
  BRAND_RED,
  BUTTON_AT,
  BUTTON_TOP,
  CYAN,
  DESK,
  DESK_TOP,
  GLASS_Z,
  KEY,
  PEDESTAL,
  PED_H,
  PLAN,
  PLUG,
  SEATED,
  SEAT_HIP,
  SOCKET,
  STAND,
  STAND_ROT,
  Vec3,
  cameraVideo,
  handLift,
  hash,
  heldButton,
  isMorning,
  panic,
  pressDepth,
  shotAt,
  springAt,
  warp,
  window01,
} from './timeline';

/*
 * Le décor : bureau d'architecte de luxe, la nuit, baie vitrée sur une ville sous la pluie.
 * Un énorme bouton rouge en métal sur un socle en marbre… relié à rien.
 * Plan 4 : le matin, la pluie s'est arrêtée.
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
      <DepthOfField target={focus} worldFocusRange={range ?? 1.5} bokehScale={bokeh ?? 3.2} resolutionScale={0.5} />
      <Bloom intensity={1.05} luminanceThreshold={0.68} luminanceSmoothing={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette offset={0.2} darkness={0.9} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Textures procédurales (déterministes)                                       */
/* -------------------------------------------------------------------------- */

const canvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

const useTextures = () =>
  useMemo(() => {
    // Bois foncé (noyer) : veines fines, ondulées.
    const wood = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = '#3a2418';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) {
        const x0 = random(`wx${i}`) * 512;
        const a = 0.15 + random(`wa${i}`) * 0.5;
        ctx.strokeStyle = random(`wc${i}`) < 0.5 ? `rgba(20,10,6,${a})` : `rgba(110,70,45,${a * 0.6})`;
        ctx.lineWidth = 0.6 + random(`ww${i}`) * 2.2;
        ctx.beginPath();
        for (let y = 0; y <= 512; y += 8) {
          const x = x0 + Math.sin(y * 0.02 + i) * 4 + Math.sin(y * 0.003 + i * 0.7) * 10;
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });
    // Marbre blanc veiné.
    const marble = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = '#e9e6e1';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = `rgba(80,80,90,${0.15 + random(`ma${i}`) * 0.35})`;
        ctx.lineWidth = 0.5 + random(`mw${i}`) * 2.5;
        ctx.beginPath();
        let x = random(`mx${i}`) * 512;
        let y = 0;
        ctx.moveTo(x, y);
        while (y < 512) {
          y += 6;
          x += (random(`mv${i}-${y}`) - 0.5) * 9 + Math.sin(y * 0.02 + i) * 2;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });
    // Micro-rayures (carte de rugosité) pour le métal.
    const scratches = canvasTex(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#5a5a5a';
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 520; i++) {
          const x = random(`sx${i}`) * 512;
          const y = random(`sy${i}`) * 512;
          const a = random(`sa${i}`) * Math.PI;
          const l = 8 + random(`sl${i}`) * 60;
          ctx.strokeStyle = `rgba(${random(`sc${i}`) < 0.5 ? '200,200,200' : '20,20,20'},${0.25 + random(`so${i}`) * 0.5})`;
          ctx.lineWidth = 0.4 + random(`sw${i}`) * 0.8;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          ctx.stroke();
        }
      },
      false,
    );
    // Fenêtres allumées des immeubles.
    const windows = canvasTex(128, 256, (ctx) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 128, 256);
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 16; x++) {
          const r = random(`win${x}-${y}`);
          if (r < 0.42) continue;
          ctx.fillStyle = r < 0.8 ? `rgba(255,${190 + Math.floor(r * 50)},120,${0.5 + r * 0.5})` : `rgba(170,205,255,${0.4 + r * 0.5})`;
          ctx.fillRect(x * 8 + 2, y * 8 + 2, 4, 5);
        }
    });
    // Plans d'architecte.
    const blueprint = canvasTex(512, 360, (ctx) => {
      ctx.fillStyle = '#123a73';
      ctx.fillRect(0, 0, 512, 360);
      ctx.strokeStyle = 'rgba(160,200,255,0.25)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 512; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 360);
        ctx.stroke();
      }
      for (let i = 0; i < 360; i += 16) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(235,245,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(70, 60, 300, 220);
      ctx.strokeRect(370, 60, 80, 120);
      ctx.beginPath();
      ctx.moveTo(70, 170);
      ctx.lineTo(250, 170);
      ctx.lineTo(250, 280);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(250, 170, 60, Math.PI, Math.PI * 1.5);
      ctx.stroke();
    });
    return { wood, marble, scratches, windows, blueprint };
  }, []);

/* -------------------------------------------------------------------------- */
/*  Ciel (nuit -> matin) et ville                                               */
/* -------------------------------------------------------------------------- */

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FRAG = /* glsl */ `
uniform float uMorning;
varying vec3 vDir;
void main() {
  float h = clamp(vDir.y * 2.0 + 0.15, 0.0, 1.0);
  vec3 nightTop = vec3(0.012, 0.016, 0.03);
  vec3 nightLow = vec3(0.07, 0.06, 0.07);
  vec3 dayTop = vec3(0.2, 0.3, 0.45);
  vec3 dayLow = vec3(0.6, 0.38, 0.25);
  vec3 c = mix(mix(nightLow, nightTop, h), mix(dayLow, dayTop, pow(h, 0.7)), uMorning);
  // Soleil bas, à droite.
  vec3 sun = normalize(vec3(-0.35, 0.05, -1.0));
  float s = max(dot(normalize(vDir), sun), 0.0);
  c += uMorning * (vec3(1.0, 0.75, 0.45) * pow(s, 60.0) * 1.6 + vec3(1.0, 0.6, 0.35) * pow(s, 5.0) * 0.25);
  gl_FragColor = vec4(c, 1.0);
}`;

const Sky: React.FC<{ morning: number }> = ({ morning }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: { uMorning: { value: 0 } }, side: THREE.BackSide, depthWrite: false, fog: false }), []);
  mat.uniforms.uMorning.value = morning;
  return (
    <mesh material={mat} position={[0, 0, -10]}>
      <sphereGeometry args={[140, 48, 24]} />
    </mesh>
  );
};

const BUILDINGS = Array.from({ length: 84 }, (_, i) => {
  const r = (s: string) => random(`b${i}-${s}`);
  // On est en haut d'une tour : les immeubles proches sont sous nos pieds, la ligne d'horizon au loin.
  const z = -26 - r('z') * 80;
  const w = 3 + r('w') * 7;
  const d = 3 + r('d') * 6;
  const top = z > -50 ? -16 + r('h') * 12 : -9 + r('h') * 17;
  return { x: (r('x') - 0.5) * (40 + -z * 1.1), z, w, d, top, beacon: r('b') < 0.18 };
});

const City: React.FC<{ morning: number; vf: number; windows: THREE.Texture }> = ({ morning, vf, windows }) => {
  const mats = useMemo(
    () =>
      BUILDINGS.map((b) => {
        const t = windows.clone();
        t.repeat.set(b.w / 2.2, (b.top + 60) / 4);
        t.needsUpdate = true;
        return t;
      }),
    [windows],
  );
  return (
    <group>
      {BUILDINGS.map((b, i) => (
        <mesh key={i} position={[b.x, (b.top - 60) / 2, b.z]}>
          <boxGeometry args={[b.w, b.top + 60, b.d]} />
          <meshStandardMaterial color={morning ? '#4a4c55' : '#0b0d12'} roughness={0.9} emissive="#ffffff" emissiveMap={mats[i]} emissiveIntensity={morning ? 0.08 : 0.85} />
        </mesh>
      ))}
      {/* Feux d'obstacle rouges qui clignotent lentement */}
      {BUILDINGS.filter((b) => b.beacon).map((b, i) => (
        <mesh key={`bc${i}`} position={[b.x, b.top + 0.4, b.z]}>
          <sphereGeometry args={[0.25, 10, 8]} />
          <meshBasicMaterial color={new THREE.Color(BRAND_RED).multiplyScalar(2 * (0.3 + 0.7 * Math.max(0, Math.sin((vf + i * 13) * 0.11))))} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Pluie dehors et gouttes sur la vitre                                        */
/* -------------------------------------------------------------------------- */

const Rain: React.FC<{ vf: number }> = ({ vf }) => {
  const N = 900;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.42, 0.006), new THREE.MeshBasicMaterial({ color: '#b4c3d8', transparent: true, opacity: 0.32, depthWrite: false }), N);
    m.frustumCulled = false;
    return m;
  }, []);
  const o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const x = (hash(i * 3 + 1) - 0.5) * 12;
    const z = GLASS_Z - 0.3 - hash(i * 3 + 2) * 9;
    const y = 6 - ((hash(i * 3 + 3) * 9 + vf * 0.42) % 9) - 2;
    o.position.set(x, y, z);
    o.rotation.set(0, 0, 0.06);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const Drops: React.FC<{ vf: number }> = ({ vf }) => {
  const N = 460;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 12, 8),
      new THREE.MeshPhysicalMaterial({ color: '#e6eeff', roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.72, emissive: '#8fb0e6', emissiveIntensity: 0.3 }),
      N,
    );
    m.frustumCulled = false;
    return m;
  }, []);
  const o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const r = 0.006 + hash(i * 7 + 1) ** 2 * 0.02;
    const x = (hash(i * 7 + 2) - 0.5) * 6.2;
    const trickle = hash(i * 7 + 3) < 0.16 ? 0.004 + hash(i * 7 + 4) * 0.006 : 0;
    const y = 0.5 + ((hash(i * 7 + 5) * 2.7 - vf * trickle + 27) % 2.7);
    o.position.set(x, y, GLASS_Z - 0.012);
    o.scale.set(r, r * (trickle ? 1.35 : 1), r * 0.35);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/* -------------------------------------------------------------------------- */
/*  Rayons de lumière (volumes additifs) et poussière en suspension            */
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

const useBeamMat = () =>
  useMemo(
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

/** Un rayon : cône ouvert de `from` (étroit) vers `to` (large). */
const Beam: React.FC<{ from: Vec3; to: Vec3; r0: number; r1: number; color: string; opacity: number }> = ({ from, to, r0, r1, color, opacity }) => {
  const mat = useBeamMat();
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

const useDot = () =>
  useMemo(
    () =>
      canvasTex(64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.4, 'rgba(255,255,255,0.4)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
      }),
    [],
  );

const Dust: React.FC<{ vf: number; morning: number }> = ({ vf, morning }) => {
  const tex = useDot();
  const N = 520;
  const { geo, ps } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const ps = Array.from({ length: N }, (_, i) => ({
      x: (hash(i * 11 + 1) - 0.5) * 5.6,
      y: 0.1 + hash(i * 11 + 2) * 2.9,
      z: GLASS_Z + 0.1 + hash(i * 11 + 3) * 4.6,
      f: [hash(i * 11 + 4), hash(i * 11 + 5), hash(i * 11 + 6)].map((q) => 0.004 + q * 0.012),
      p: [hash(i * 11 + 7), hash(i * 11 + 8), hash(i * 11 + 9)].map((q) => q * 6.283),
    }));
    return { geo: g, ps };
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  ps.forEach((p, i) => pos.setXYZ(i, p.x + 0.12 * Math.sin(vf * p.f[0] + p.p[0]), p.y + 0.1 * Math.sin(vf * p.f[1] + p.p[1]) - 0.0004 * vf, p.z + 0.12 * Math.sin(vf * p.f[2] + p.p[2])));
  pos.needsUpdate = true;
  const c = morning ? new THREE.Color(1.6, 1.25, 0.9) : new THREE.Color(0.9, 0.95, 1.1);
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={0.016} sizeAttenuation color={c} transparent opacity={morning ? 0.75 : 0.45} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* -------------------------------------------------------------------------- */
/*  La pièce                                                                    */
/* -------------------------------------------------------------------------- */

const Room: React.FC<{ tx: ReturnType<typeof useTextures> }> = ({ tx }) => {
  const floorTex = useMemo(() => {
    const t = tx.wood.clone();
    t.repeat.set(6, 3);
    t.rotation = Math.PI / 2;
    t.needsUpdate = true;
    return t;
  }, [tx.wood]);
  const slats = Array.from({ length: 16 }, (_, i) => i);
  const books = useMemo(() => {
    const out: { p: Vec3; s: Vec3; c: string; tilt: number }[] = [];
    for (let shelf = 0; shelf < 5; shelf++) {
      let x = -2.3;
      let k = 0;
      while (x < 2.3) {
        const w = 0.03 + random(`bw${shelf}-${k}`) * 0.05;
        const h = 0.22 + random(`bh${shelf}-${k}`) * 0.14;
        if (random(`gap${shelf}-${k}`) < 0.06) {
          x += 0.18;
          k++;
          continue;
        }
        const cols = ['#5b1d1d', '#1f2b3c', '#2d3b2a', '#6b5b45', '#191919', '#7a2a22', '#3b3547', '#a08f72'];
        out.push({ p: [x + w / 2, 0.42 + shelf * 0.5 + h / 2, 3.38], s: [w, h, 0.2], c: cols[Math.floor(random(`bc${shelf}-${k}`) * cols.length)], tilt: random(`bt${shelf}-${k}`) < 0.05 ? 0.25 : 0 });
        x += w + 0.004;
        k++;
      }
    }
    return out;
  }, []);
  return (
    <group>
      {/* Parquet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.2]} receiveShadow>
        <planeGeometry args={[6.6, 7.4]} />
        <meshStandardMaterial map={floorTex} color="#8a6a55" roughness={0.42} metalness={0.05} />
      </mesh>
      {/* Murs latéraux en lames de bois */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * 3.3, 1.6, 0.2]} rotation={[0, -sd * Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[7.4, 3.2]} />
            <meshStandardMaterial map={tx.wood} color="#6e5040" roughness={0.6} />
          </mesh>
          {slats.map((i) => (
            <mesh key={i} position={[sd * 3.26, 1.6, GLASS_Z + 0.35 + i * 0.44]} castShadow receiveShadow>
              <boxGeometry args={[0.06, 3.2, 0.12]} />
              <meshStandardMaterial map={tx.wood} color="#7d5c48" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Bibliothèque au fond */}
      <mesh position={[0, 1.6, 3.55]}>
        <planeGeometry args={[6.6, 3.2]} />
        <meshStandardMaterial map={tx.wood} color="#4a3428" roughness={0.6} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((s) => (
        <mesh key={s} position={[0, 0.4 + s * 0.5, 3.36]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 0.035, 0.32]} />
          <meshStandardMaterial map={tx.wood} color="#6a4b3a" roughness={0.5} />
        </mesh>
      ))}
      {books.map((b, i) => (
        <mesh key={i} position={b.p} rotation={[0, 0, b.tilt]} castShadow>
          <boxGeometry args={b.s} />
          <meshStandardMaterial color={b.c} roughness={0.7} />
        </mesh>
      ))}
      {/* Bas de la baie vitrée, montants, vitre */}
      <mesh position={[0, 0.225, GLASS_Z + 0.02]} receiveShadow>
        <boxGeometry args={[6.6, 0.45, 0.08]} />
        <meshStandardMaterial map={tx.wood} color="#5a4032" roughness={0.6} />
      </mesh>
      {[-3.25, -1.65, 0, 1.65, 3.25].map((x) => (
        <mesh key={x} position={[x, 1.85, GLASS_Z]} castShadow>
          <boxGeometry args={[0.07, 2.8, 0.1]} />
          <meshStandardMaterial color="#121315" roughness={0.4} metalness={0.7} />
        </mesh>
      ))}
      {[0.45, 2.75, 3.22].map((y) => (
        <mesh key={y} position={[0, y, GLASS_Z]} castShadow>
          <boxGeometry args={[6.6, 0.06, 0.1]} />
          <meshStandardMaterial color="#121315" roughness={0.4} metalness={0.7} />
        </mesh>
      ))}
      {/* La prise murale (vide) */}
      <group position={SOCKET}>
        <mesh>
          <boxGeometry args={[0.09, 0.09, 0.012]} />
          <meshStandardMaterial color="#e8e6e0" roughness={0.5} />
        </mesh>
        {[-0.017, 0.017].map((x) => (
          <mesh key={x} position={[x, 0, 0.007]}>
            <circleGeometry args={[0.006, 12]} />
            <meshBasicMaterial color="#111" />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le bureau, la lampe d'architecte, le socle et le bouton                     */
/* -------------------------------------------------------------------------- */

const Metal: React.FC<{ color?: string; rough?: number; tx: ReturnType<typeof useTextures> }> = ({ color = '#9aa0a8', rough = 0.32, tx }) => (
  <meshPhysicalMaterial color={color} metalness={1} roughness={rough} roughnessMap={tx.scratches} clearcoat={0.2} />
);

const ButtonUnit: React.FC<{ depth: number; tx: ReturnType<typeof useTextures> }> = ({ depth, tx }) => (
  <group>
    <mesh position={[0, 0.0175, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.118, 0.124, 0.035, 64]} />
      <Metal tx={tx} />
    </mesh>
    <mesh position={[0, 0.037, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <torusGeometry args={[0.1, 0.012, 16, 64]} />
      <Metal tx={tx} color="#c9ccd2" rough={0.22} />
    </mesh>
    <mesh position={[0, 0.035 - 0.016 * depth, 0]} scale={[1, 0.62, 1]} castShadow>
      <sphereGeometry args={[0.094, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshPhysicalMaterial color="#c8101a" metalness={0.45} roughness={0.28} roughnessMap={tx.scratches} clearcoat={1} clearcoatRoughness={0.15} />
    </mesh>
  </group>
);

const Plug: React.FC<{ tx: ReturnType<typeof useTextures> }> = ({ tx }) => (
  <group>
    <RoundedBox args={[0.07, 0.04, 0.05]} radius={0.01} smoothness={3} castShadow>
      <meshPhysicalMaterial color="#3a3b40" roughness={0.35} clearcoat={0.6} />
    </RoundedBox>
    {[-0.012, 0.012].map((y) => (
      <mesh key={y} position={[0.05, 0, y]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.0035, 0.0035, 0.035, 10]} />
        <Metal tx={tx} color="#c7a86a" rough={0.25} />
      </mesh>
    ))}
  </group>
);

const tube = (pts: Vec3[], r = 0.009) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 140, r, 8, false);
/** Le câble : du socle, sur le bureau, jusqu'au sol… et la prise posée à côté de la prise murale. */
const CABLE: Vec3[] = [
  [PEDESTAL[0], DESK_TOP + PED_H + 0.012, PEDESTAL[2] - 0.11],
  [PEDESTAL[0] + 0.05, DESK_TOP + 0.012, PEDESTAL[2] - 0.2],
  [0.6, DESK_TOP + 0.01, -2.25],
  [0.98, DESK_TOP + 0.005, -2.32],
  [1.06, 0.45, -2.36],
  [1.12, 0.02, -2.4],
  [1.5, 0.012, -2.55],
  [PLUG[0] - 0.06, 0.02, PLUG[2]],
];

const Desk: React.FC<{ f: number; tx: ReturnType<typeof useTextures> }> = ({ f, tx }) => {
  const cable = useMemo(() => tube(CABLE), []);
  const morning = isMorning(f);
  return (
    <group>
      <mesh position={[DESK[0], DESK_TOP - 0.025, DESK[2]]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.05, 0.9]} />
        <meshStandardMaterial map={tx.wood} color="#6b4a38" roughness={0.35} metalness={0.05} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.98, (DESK_TOP - 0.05) / 2, DESK[2]]} castShadow>
          <boxGeometry args={[0.05, DESK_TOP - 0.05, 0.78]} />
          <meshStandardMaterial color="#111214" roughness={0.35} metalness={0.8} />
        </mesh>
      ))}
      {/* Plans d'architecte */}
      <mesh position={[-0.45, DESK_TOP + 0.002, -2.0]} rotation={[-Math.PI / 2, 0, 0.12]} receiveShadow>
        <planeGeometry args={[0.62, 0.44]} />
        <meshStandardMaterial map={tx.blueprint} roughness={0.8} />
      </mesh>
      <mesh position={[0.5, DESK_TOP + 0.003, -1.82]} rotation={[-Math.PI / 2, 0, -0.2]} receiveShadow>
        <planeGeometry args={[0.42, 0.3]} />
        <meshStandardMaterial map={tx.blueprint} roughness={0.8} color="#c8d6ff" />
      </mesh>
      {/* Maquette blanche */}
      {[
        [0.72, 0.12, -2.2, 0.16, 0.24, 0.16],
        [0.86, 0.08, -2.17, 0.12, 0.16, 0.12],
        [0.62, 0.05, -2.08, 0.1, 0.1, 0.1],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, DESK_TOP + y, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#ecebe6" roughness={0.75} />
        </mesh>
      ))}
      {/* Lampe d'architecte */}
      <group position={[-0.78, DESK_TOP, -2.18]}>
        <mesh position={[0, 0.012, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.1, 0.024, 32]} />
          <meshStandardMaterial color="#141416" roughness={0.35} metalness={0.8} />
        </mesh>
        <mesh position={[0.05, 0.25, 0.05]} rotation={[0.35, 0, -0.2]} castShadow>
          <cylinderGeometry args={[0.009, 0.009, 0.5, 10]} />
          <meshStandardMaterial color="#141416" roughness={0.35} metalness={0.8} />
        </mesh>
        <mesh position={[0.2, 0.52, 0.2]} rotation={[-0.4, 0, -1.05]} castShadow>
          <cylinderGeometry args={[0.009, 0.009, 0.42, 10]} />
          <meshStandardMaterial color="#141416" roughness={0.35} metalness={0.8} />
        </mesh>
        <mesh position={[0.36, 0.6, 0.34]} rotation={[0.3, 0, 0.5]} castShadow>
          <coneGeometry args={[0.075, 0.13, 32, 1, true]} />
          <meshStandardMaterial color="#141416" roughness={0.35} metalness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.37, 0.565, 0.355]}>
          <sphereGeometry args={[0.028, 16, 12]} />
          <meshBasicMaterial color={morning ? '#3a3027' : new THREE.Color(2.4, 1.9, 1.2)} toneMapped={false} />
        </mesh>
      </group>
      {/* Socle en marbre */}
      <mesh position={[PEDESTAL[0], DESK_TOP + PED_H / 2, PEDESTAL[2]]} castShadow receiveShadow>
        <boxGeometry args={[0.3, PED_H, 0.3]} />
        <meshPhysicalMaterial map={tx.marble} roughness={0.18} clearcoat={0.6} clearcoatRoughness={0.1} />
      </mesh>
      {/* Câble : dans le plan 4, il est parti avec le bouton */}
      {!morning ? (
        <>
          <mesh geometry={cable} castShadow>
            <meshStandardMaterial color="#3a3b42" roughness={0.28} />
          </mesh>
          <group position={PLUG} rotation={[0, 0.5, 0]} scale={1.5}>
            <Plug tx={tx} />
          </group>
        </>
      ) : null}
    </group>
  );
};

/** Le bouton : sur son socle (plans 1–3), puis dans sa main et par terre (plan 4). */
const TheButton: React.FC<{ f: number; tx: ReturnType<typeof useTextures> }> = ({ f, tx }) => {
  if (!isMorning(f)) {
    return (
      <group position={[PEDESTAL[0], DESK_TOP + PED_H, PEDESTAL[2]]}>
        <ButtonUnit depth={pressDepth(f)} tx={tx} />
      </group>
    );
  }
  const { pos, rot } = heldButton(f);
  // Le câble pend sous le bouton jusqu'au sol, la prise au bout.
  const end: Vec3 = [pos[0] + 0.35, 0.02, pos[2] + 0.2];
  const dangle = tube(
    [
      [pos[0], pos[1] - 0.01, pos[2]],
      [pos[0] + 0.02, Math.max(pos[1] - 0.3, 0.04), pos[2] + 0.04],
      [pos[0] + 0.12, 0.02, pos[2] + 0.12],
      end,
    ],
    0.008,
  );
  return (
    <>
      <group position={pos} rotation={[rot * 0.3, rot, rot]}>
        <ButtonUnit depth={0} tx={tx} />
      </group>
      <mesh geometry={dangle} castShadow>
        <meshStandardMaterial color="#121214" roughness={0.45} />
      </mesh>
      <group position={end} rotation={[0, -0.4, 0]}>
        <Plug tx={tx} />
      </group>
    </>
  );
};

const Chair: React.FC = () => (
  <group position={[SEATED[0], 0, SEATED[2] + 0.02]}>
    <RoundedBox args={[0.52, 0.09, 0.5]} radius={0.04} smoothness={4} position={[0, 0.47, 0]} castShadow receiveShadow>
      <meshPhysicalMaterial color="#1b1b1e" roughness={0.45} sheen={0.4} />
    </RoundedBox>
    <RoundedBox args={[0.5, 0.62, 0.08]} radius={0.04} smoothness={4} position={[0, 0.85, 0.27]} rotation={[0.12, 0, 0]} castShadow>
      <meshPhysicalMaterial color="#1b1b1e" roughness={0.45} sheen={0.4} />
    </RoundedBox>
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.025, 0.025, 0.4, 16]} />
      <meshStandardMaterial color="#9aa0a8" metalness={1} roughness={0.3} />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.16]} rotation={[0, -a, Math.PI / 2]} castShadow>
          <boxGeometry args={[0.03, 0.32, 0.03]} />
          <meshStandardMaterial color="#141416" metalness={0.8} roughness={0.35} />
        </mesh>
      );
    })}
  </group>
);

/* -------------------------------------------------------------------------- */
/*  Lignes rouges d'interface (plan 2) : clignotement doux                      */
/* -------------------------------------------------------------------------- */

const RedUI: React.FC<{ f: number; vf: number }> = ({ f, vf }) => {
  const on = window01(f, KEY.ui, KEY.ui + 8, KEY.uiOff - 6, KEY.uiOff);
  if (on <= 0.01) return null;
  // Clignotement ~2,5 Hz, adouci (pas de flash agressif).
  const blink = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(vf * 0.52), 3);
  const col = new THREE.Color(BRAND_RED).multiplyScalar(1.8 * blink * on);
  const line = (p: Vec3, w: number, h: number, k: string) => (
    <mesh key={k} position={p}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial color={col} transparent opacity={0.9 * on} toneMapped={false} depthWrite={false} />
    </mesh>
  );
  const c = 0.16;
  return (
    <group>
      {/* Crochets autour du bouton */}
      <Billboard position={[BUTTON_AT[0], BUTTON_AT[1] - 0.02, BUTTON_AT[2]]}>
        {[-1, 1].map((sx) =>
          [-1, 1].map((sy) => (
            <group key={`${sx}${sy}`} position={[sx * c, sy * c * 0.7, 0]}>
              {line([-sx * 0.025, 0, 0], 0.05, 0.004, 'h')}
              {line([0, -sy * 0.025, 0], 0.004, 0.05, 'v')}
            </group>
          )),
        )}
        {line([0, -c * 0.7 - 0.03, 0], 0.26 * (0.3 + 0.7 * ((vf * 0.03) % 1)), 0.006, 'bar')}
      </Billboard>
      {/* Lignes de balayage près de son visage */}
      <Billboard position={[SEATED[0] + 0.25, 1.45, SEATED[2] - 0.25]}>
        {[0, 1, 2, 3].map((i) => line([0, i * 0.05 - 0.08, 0], 0.12 + 0.06 * hash(Math.floor(vf / 4) + i), 0.004, `s${i}`))}
      </Billboard>
      <pointLight position={[BUTTON_AT[0], BUTTON_AT[1] + 0.15, BUTTON_AT[2] + 0.2]} color={BRAND_RED} intensity={1.4 * blink * on} distance={1.2} decay={2} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le personnage                                                               */
/* -------------------------------------------------------------------------- */

/** Monde -> repère local du personnage assis (il regarde vers −z). */
const seatedLocal = (p: Vec3) => v(-(p[0] - SEATED[0]), p[1], -(p[2] - SEATED[2]));

const seatedPose = (f: number): ClayPose => {
  const p = panic(f);
  const lift = handLift(f);
  const press = pressDepth(f);
  const pressing = window01(f, PLAN.p2.from, PLAN.p2.from + 10, 1000, 1001);
  const reveal = springAt(f, KEY.whip, 8);
  const blinkT = (f + 11) % 80;
  // Main droite : au-dessus du bouton (hésite en plan 1), frappe en plan 2, reste posée après la révélation.
  const hover = BUTTON_TOP + 0.05 + (0.16 * (1 - pressing) + 0.11 * lift * pressing) * (1 - reveal) - 0.016 * press;
  // À partir du plan 3, la main quitte le bouton et se pose sur le bureau (la macro voit le bouton seul).
  const away = springAt(f, PLAN.p3.from - 6, 10);
  const rHand = seatedLocal([BUTTON_AT[0] + 0.01, hover, BUTTON_AT[2] + 0.02]).lerp(seatedLocal([0.32, DESK_TOP + 0.05, -1.68]), away);
  const lHand = seatedLocal([0.38, DESK_TOP + 0.05, -1.66]);
  const jitter = 0.03 * p * Math.sin(f * 1.7);
  return {
    lHand,
    rHand,
    lFoot: v(-0.16, 0.07, 0.42),
    rFoot: v(0.16, 0.07, 0.42),
    lean: 0.3 + 0.05 * p,
    headPitch: 0.32 + 0.04 * Math.sin(f * 0.9) * p,
    headYaw: jitter,
    headRoll: 0.03 * Math.sin(f * 0.5) * p,
    gaze: [0, -0.6],
    eyeWide: 0.2 + 0.75 * p + 0.3 * reveal,
    frown: 0.35 + 0.6 * p,
    smile: -0.2 - 0.45 * p,
    mouthOpen: 0.25 * p * (0.6 + 0.4 * Math.sin(f * 0.8)) + 0.35 * reveal * (1 - p),
    breathe: 0.5 + 0.5 * Math.sin(f * (0.13 + 0.4 * p)),
    blink: blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0,
  };
};

const standingPose = (f: number): ClayPose => {
  const sigh = window01(f, KEY.sigh, KEY.sigh + 10, KEY.sigh + 22, KEY.sigh + 40);
  const dropped = springAt(f, KEY.drop, 8);
  const look = springAt(f, KEY.look, 30);
  const blinkT = (f + 23) % 84;
  return {
    lHand: v(-0.26, 0.86, 0.06),
    rHand: v(0.27, 0.86 - 0.04 * sigh + 0.02 * dropped, 0.12 - 0.05 * dropped),
    lean: -0.03 * sigh + 0.02,
    headPitch: 0.08 - 0.12 * sigh - 0.05 * look,
    headYaw: 0.18 * look,
    headRoll: 0,
    gaze: [0.4 * look, 0.05],
    eyeWide: 0,
    frown: 0.1 * (1 - look),
    smile: 0.4 * look,
    mouthOpen: 0.32 * sigh,
    breathe: 0.5 + 0.5 * Math.sin(f * 0.11) + 0.9 * sigh,
    blink: Math.max(blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0, 0.55 * sigh, 0.35 * look),
  };
};

/* -------------------------------------------------------------------------- */
/*  Bannière d'abonnement (<Html> de drei)                                      */
/* -------------------------------------------------------------------------- */

const Banner: React.FC<{ f: number }> = ({ f }) => {
  const ban = springAt(f, KEY.banner, 18);
  const shine = ((f - KEY.banner) * 0.025) % 1.6;
  const at: Vec3 = [STAND[0] - 0.45, 1.22, STAND[2] + 0.15];
  return (
    <GatedHtml id="banniere" position={at} visible={ban > 0.001}>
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

const CAMERA_PROPS = { fov: 42, near: 0.02, far: 400, position: [0.9, 1.6, 1.2] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);
const LAMP_HEAD: Vec3 = [-0.78 + 0.37, DESK_TOP + 0.56, -2.18 + 0.355];

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const vf = useCurrentFrame();
  const f = warp(vf);
  const tx = useTextures();
  const morning = isMorning(f) ? 1 : 0;
  const shot = shotAt(vf).id;
  const p = panic(f);
  const sweat = window01(f, 250, 270, KEY.freeze, KEY.freeze + 20) * (1 - morning);
  const behind = shot === 'wideBack' || shot === 'wideHigh' ? 1 : 0;

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[morning ? '#b8917a' : '#05060a', 22, 120]} />

      <Sky morning={morning} />
      <City morning={morning} vf={vf} windows={tx.windows} />
      {!morning ? (
        <>
          <Rain vf={vf} />
          <Drops vf={vf} />
        </>
      ) : null}

      {/* Lumières : la nuit (lampe chaude, lueur froide de la ville) / le matin (soleil bas, chaud) */}
      <ambientLight intensity={morning ? 0.16 : 0.035} color={morning ? '#ffd9b8' : '#9fb3ff'} />
      {!morning ? (
        <>
          <spotLight
            position={LAMP_HEAD}
            angle={0.75}
            penumbra={0.7}
            intensity={9}
            distance={4}
            decay={1.8}
            color="#ffc27a"
            target-position={[0.05, DESK_TOP, -1.95]}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-bias={-0.0004}
            shadow-radius={3}
          />
          <spotLight position={[0.4, 2.6, -6]} angle={0.7} penumbra={1} intensity={4} distance={12} decay={1.6} color="#7d95c8" target-position={[0.8, 0.0, -1.8]} />
          {/* Lueur chaude de la lampe sur son visage, lueur froide au sol (pour voir le câble et la prise) */}
          <pointLight position={[-0.45, 1.6, -2.3]} color="#ffb98a" intensity={0.6} distance={1.8} decay={2} />
          <pointLight position={[0.22, 1.24, -1.78]} color="#ffffff" intensity={0.35} distance={0.4} decay={2} />
          <pointLight position={[1.6, 0.6, -2.45]} color="#b9c9ff" intensity={6} distance={2.4} decay={2} />
          <pointLight position={[1.75, 0.22, -2.5]} color="#ffffff" intensity={1.6} distance={0.9} decay={2} />
          {/* Rim light cyan du héros (côté vitre) ; atténuée quand la caméra est derrière lui */}
          <pointLight position={[0.62, 1.62, -2.5]} color={CYAN} intensity={(1.2 - 0.5 * behind) * (1 - 0.3 * p)} distance={1.6} decay={2} />
          <pointLight position={[-0.6, 1.35, -2.45]} color={CYAN} intensity={0.9 - 0.4 * behind} distance={1.5} decay={2} />
        </>
      ) : (
        <>
          <spotLight
            position={[-3.6, 3.3, -9.5]}
            angle={0.3}
            penumbra={0.5}
            intensity={260}
            distance={30}
            decay={1.6}
            color="#ffb174"
            target-position={[0.3, 1.3, -2.6]}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-bias={-0.0004}
            shadow-radius={2}
          />
          <hemisphereLight args={['#ffd2a8', '#2a1c14', 0.35]} />
        </>
      )}

      {/* Rayons de lumière : cône de la lampe, lueur de la ville / soleil à travers la vitre */}
      {!morning ? (
        <>
          <Beam from={LAMP_HEAD} to={[0.05, DESK_TOP, -1.95]} r0={0.05} r1={0.42} color="#ffc27a" opacity={0.09} />
          {[-1.0, 0.8, 2.2].map((x) => (
            <Beam key={x} from={[x - 0.2, 2.5, GLASS_Z]} to={[x + 0.25, 0.0, -1.0]} r0={0.25} r1={0.6} color="#7fa2ff" opacity={0.03} />
          ))}
        </>
      ) : (
        [-1.6, -0.1, 1.3].map((x) => <Beam key={x} from={[x - 0.5, 2.6, GLASS_Z]} to={[x + 0.6, 0.0, -0.5]} r0={0.35} r1={0.75} color="#ffb57a" opacity={0.07} />)
      )}
      <Dust vf={vf} morning={morning} />
      {/* La vitre (hors du groupe qui projette des ombres : le soleil la traverse) */}
      <mesh position={[0, 1.85, GLASS_Z - 0.005]}>
        <planeGeometry args={[6.6, 2.8]} />
        <meshPhysicalMaterial color="#9fb4c8" transparent opacity={0.07} roughness={0.05} metalness={0} depthWrite={false} />
      </mesh>

      <Shadowed>
        <Room tx={tx} />
        <Desk f={f} tx={tx} />
        <Chair />
        <TheButton f={f} tx={tx} />
        {!morning ? (
          <ClayPerson position={SEATED} rotY={Math.PI} pose={seatedPose(f)} skin="#e9c4a0" shirt="#b3262a" pants="#1d2030" hipY={SEAT_HIP} />
        ) : (
          <ClayPerson position={STAND} rotY={STAND_ROT} pose={standingPose(f)} skin="#e9c4a0" shirt="#b3262a" pants="#1d2030" />
        )}
      </Shadowed>
      {!morning ? <Sweat frame={f} amount={sweat} at={[SEATED[0], SEAT_HIP + 0.8 * Math.cos(0.3) + 0.02, SEATED[2] - 0.8 * Math.sin(0.3)]} rotY={Math.PI} /> : null}
      <RedUI f={f} vf={vf} />
      <Banner f={f} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};

