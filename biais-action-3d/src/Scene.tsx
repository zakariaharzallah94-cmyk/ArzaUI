import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { random, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayPerson, ClayPose, Sweat, v } from './components/Clay';
import { CameraRig, GatedHtml, Shadowed, Tag, WaitForEffects } from './common';
import {
  BG,
  BRAND_RED,
  CYAN,
  KEEPER_Z,
  KEY,
  Vec3,
  ballPos,
  ballSpin,
  calm,
  cameraVideo,
  dive,
  dofAt,
  frozen,
  keeperHead,
  keeperTransform,
  lerp,
  netBulge,
  panic,
  springAt,
  warp,
  window01,
  worldTime,
} from './timeline';

/*
 * La scène 3D : un gardien sur un terrain stylisé ; le ballon arrive au ralenti.
 * Il panique (aura rouge), plonge… et le ballon passe pile là où il était.
 * Le temps se fige, l'aura devient cyan ; il se relève, calme.
 */

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus } = cameraVideo(frame);
  const f = warp(frame);
  const { range, bokeh } = dofAt(f);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.45} distanceFalloff={0.6} intensity={2.2} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range} bokehScale={bokeh} resolutionScale={0.5} />
      <Bloom intensity={1.1} luminanceThreshold={0.7} luminanceSmoothing={0.25} mipmapBlur />
      {/* Temps figé : les couleurs pâlissent légèrement */}
      <HueSaturation saturation={-0.35 * frozen(f)} />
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

const UI_AT: Vec3 = [-0.4, 1.2, KEEPER_Z + 0.55];

const Interface: React.FC<{ frame: number }> = ({ frame }) => {
  const b1 = springAt(frame, KEY.buttons, 16);
  const b2 = springAt(frame, KEY.buttons + 8, 16);
  const ban = springAt(frame, KEY.banner, 18);
  const shine = ((frame - KEY.banner) * 0.025) % 1.6;
  return (
    <GatedHtml id="interface" position={UI_AT} visible={b1 > 0.001}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <ButtonCard n="1" text="JE PANIQUE ET J'AGIS VITE" s={b1} accent={BRAND_RED} />
        <ButtonCard n="2" text="JE PRENDS DU RECUL" s={b2} accent="#ffffff" />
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

/** « JE SUIS RESTÉ AU CENTRE », au-dessus de sa tête. */
const Thought: React.FC<{ frame: number }> = ({ frame }) => {
  const s = springAt(frame, KEY.label, 16) * (1 - springAt(frame, KEY.resume + 4, 12));
  const h = keeperHead(frame);
  return (
    <GatedHtml id="pensee" position={[h[0] + 0.1, h[1] + 0.48, h[2]]} visible={s > 0.01 && frame < KEY.resume}>
      <Tag text="JE SUIS RESTÉ AU CENTRE" color="#0b8fa6" s={s} size={54} />
    </GatedHtml>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le terrain, le but, le stade                                                */
/* -------------------------------------------------------------------------- */

const Line: React.FC<{ a: [number, number]; b: [number, number] }> = ({ a, b }) => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  return (
    <mesh position={[(a[0] + b[0]) / 2, 0.004, (a[1] + b[1]) / 2]} rotation={[-Math.PI / 2, 0, -Math.atan2(dz, dx)]}>
      <planeGeometry args={[len, 0.06]} />
      <meshStandardMaterial color="#000" emissive="#e8f4ff" emissiveIntensity={0.55} toneMapped={false} />
    </mesh>
  );
};

const GOAL_W = 2.3;
const GOAL_H = 2.3;
const NET_Z = -0.95;
const NET_TILT = Math.atan2(-NET_Z / 2, GOAL_H / 2);

const Pitch: React.FC = () => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color="#0f1d14" roughness={0.85} />
    </mesh>
    {/* Bandes de tonte */}
    {Array.from({ length: 8 }, (_, i) => (
      <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 1 + i * 2.4]} receiveShadow>
        <planeGeometry args={[30, 1.2]} />
        <meshStandardMaterial color="#122419" roughness={0.85} />
      </mesh>
    ))}
    <Line a={[-8, 0]} b={[8, 0]} />
    <Line a={[-3.2, 0]} b={[-3.2, 1.9]} />
    <Line a={[3.2, 0]} b={[3.2, 1.9]} />
    <Line a={[-3.2, 1.9]} b={[3.2, 1.9]} />
    <Line a={[-6, 0]} b={[-6, 5.6]} />
    <Line a={[6, 0]} b={[6, 5.6]} />
    <Line a={[-6, 5.6]} b={[6, 5.6]} />
    <mesh position={[0, 0.005, 8.5]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.09, 20]} />
      <meshStandardMaterial color="#000" emissive="#e8f4ff" emissiveIntensity={0.55} toneMapped={false} />
    </mesh>
  </>
);

const Post: React.FC<{ a: Vec3; b: Vec3; r?: number }> = ({ a, b, r = 0.055 }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={va.clone().add(vb).multiplyScalar(0.5)} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, d.length(), 20]} />
      <meshPhysicalMaterial color="#f4f6fa" roughness={0.3} clearcoat={0.6} />
    </mesh>
  );
};

/** Filet en mailles carrées (segments), déformable : le ballon le creuse. */
const useNet = (w: number, h: number, nu: number, nv: number, tri = false) =>
  useMemo(() => {
    const pts: number[] = [];
    const uv: number[] = [];
    const seg = (u0: number, v0: number, u1: number, v1: number) => {
      if (tri && (v0 > 1 - u0 + 1e-6 || v1 > 1 - u1 + 1e-6)) return;
      push(u0, v0);
      push(u1, v1);
    };
    const push = (u: number, v: number) => {
      uv.push(u, v);
      pts.push((u - 0.5) * w, (v - 0.5) * h, 0);
    };
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) seg(i / nu, j / nv, (i + 1) / nu, j / nv);
    for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) seg(i / nu, j / nv, i / nu, (j + 1) / nv);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
    return { g, uv };
  }, [w, h, nu, nv, tri]);

const NetMat: React.FC = () => <lineBasicMaterial color="#cfd9e4" transparent opacity={0.22} />;

const Goal: React.FC<{ frame: number }> = ({ frame }) => {
  const backH = Math.hypot(GOAL_H, NET_Z);
  const back = useNet(GOAL_W * 2, backH, 40, 22);
  const side = useNet(-NET_Z, GOAL_H, 8, 20, true);
  // Le filet se creuse là où le ballon le touche.
  const bulge = netBulge(frame);
  const pos = back.g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = (back.uv[i * 2] - 0.5) * GOAL_W * 2;
    const y = (back.uv[i * 2 + 1] - 0.5) * backH;
    pos.setZ(i, -0.45 * bulge * Math.exp(-(x * x + (y - 0.07) ** 2) / 0.35));
  }
  pos.needsUpdate = true;
  return (
    <group>
      <Post a={[-GOAL_W, 0, 0]} b={[-GOAL_W, GOAL_H, 0]} />
      <Post a={[GOAL_W, 0, 0]} b={[GOAL_W, GOAL_H, 0]} />
      <Post a={[-GOAL_W - 0.055, GOAL_H, 0]} b={[GOAL_W + 0.055, GOAL_H, 0]} />
      <Post a={[-GOAL_W, GOAL_H, 0]} b={[-GOAL_W, 0, NET_Z]} r={0.022} />
      <Post a={[GOAL_W, GOAL_H, 0]} b={[GOAL_W, 0, NET_Z]} r={0.022} />
      <Post a={[-GOAL_W, 0, NET_Z]} b={[GOAL_W, 0, NET_Z]} r={0.022} />
      {/* Filet du fond, incliné de la barre transversale au sol */}
      <lineSegments geometry={back.g} position={[0, GOAL_H / 2, NET_Z / 2]} rotation={[NET_TILT, 0, 0]}>
        <NetMat />
      </lineSegments>
      {/* Filets latéraux (seulement la partie sous la diagonale) */}
      {[-1, 1].map((sd) => (
        <lineSegments key={sd} geometry={side.g} position={[sd * GOAL_W, GOAL_H / 2, NET_Z / 2]} rotation={[0, Math.PI / 2, 0]} scale={[1, 1, 1]}>
          <NetMat />
        </lineSegments>
      ))}
    </group>
  );
};

/** Projecteurs du stade au loin (flou d'arrière-plan). */
const Stadium: React.FC = () => (
  <>
    {Array.from({ length: 22 }, (_, i) => {
      const x = -11 + i * 1.05;
      const y = 5.2 + 0.5 * Math.sin(i * 1.7) + (i % 3) * 0.25;
      return (
        <mesh key={i} position={[x, y, -11 + random(`st-${i}`) * 0.5]}>
          <sphereGeometry args={[0.11, 12, 8]} />
          <meshStandardMaterial color="#000" emissive={i % 5 === 0 ? '#ffd7a8' : '#eaf2ff'} emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
      );
    })}
    <mesh position={[0, 3, -12]}>
      <planeGeometry args={[40, 8]} />
      <meshStandardMaterial color="#0c0f12" roughness={1} />
    </mesh>
  </>
);

/* -------------------------------------------------------------------------- */
/*  Le ballon (texture déterministe : taches noires sur les 12 pentagones)      */
/* -------------------------------------------------------------------------- */

const useBallTexture = () =>
  useMemo(() => {
    const W = 512;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(W, H);
    const phi = (1 + Math.sqrt(5)) / 2;
    const verts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ].map((p) => new THREE.Vector3(...p).normalize());
    const d = new THREE.Vector3();
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const u = (x / W) * Math.PI * 2;
        const vv = (y / H) * Math.PI;
        d.set(-Math.cos(u) * Math.sin(vv), Math.cos(vv), Math.sin(u) * Math.sin(vv));
        let best = 0;
        for (const p of verts) best = Math.max(best, d.dot(p));
        const k = (y * W + x) * 4;
        const black = best > 0.95;
        const seam = !black && best > 0.94;
        const val = black ? 22 : seam ? 120 : 240;
        img.data[k] = val;
        img.data[k + 1] = val;
        img.data[k + 2] = val + (black ? 0 : 6);
        img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

const Ball: React.FC<{ frame: number }> = ({ frame }) => {
  const tex = useBallTexture();
  const p = ballPos(frame);
  const spin = ballSpin(frame);
  const fz = frozen(frame);
  return (
    <>
      <mesh position={p} rotation={[spin, spin * 0.35, 0]} castShadow>
        <sphereGeometry args={[0.15, 48, 32]} />
        <meshPhysicalMaterial map={tex} roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.3} />
      </mesh>
      {/* Traînée du ralenti */}
      {[1, 2, 3, 4, 5].map((k) => {
        const q = ballPos(frame - k * 3);
        const o = 0.14 * (1 - k / 6) * (1 - fz) * (1 - springAt(frame, KEY.resume + 30, 10));
        if (o <= 0.005) return null;
        return (
          <mesh key={k} position={q}>
            <sphereGeometry args={[0.15 * (1 - k * 0.08), 24, 16]} />
            <meshBasicMaterial color="#e9f3ff" transparent opacity={o} depthWrite={false} />
          </mesh>
        );
      })}
      {/* Temps figé : un anneau se propage autour du ballon */}
      {fz > 0.01 ? (
        <mesh position={p}>
          <torusGeometry args={[0.2 + 0.9 * lerp(frame, [KEY.freeze, KEY.freeze + 26], [0, 1]), 0.006, 8, 64]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.6 * window01(frame, KEY.freeze, KEY.freeze + 4, KEY.freeze + 14, KEY.freeze + 26)} toneMapped={false} />
        </mesh>
      ) : null}
    </>
  );
};

/** Là où il se tenait : un cercle cyan au sol et une colonne de lumière (le ballon passe pile là). */
const Center: React.FC<{ frame: number }> = ({ frame }) => {
  const s = springAt(frame, KEY.freeze + 10, 18) * (1 - springAt(frame, KEY.resume, 14));
  if (s <= 0.005) return null;
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;
  return (
    <group position={[0, 0, KEEPER_Z]}>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34 * s, 0.38 * s, 64]} />
        <meshBasicMaterial {...add} color={CYAN} opacity={0.9} />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 2.4, 40, 1, true]} />
        <meshBasicMaterial {...add} color={CYAN} opacity={0.07 * s} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Poussière lumineuse (figée avec le temps)                                   */
/* -------------------------------------------------------------------------- */

const useDotTexture = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

const Dust: React.FC<{ frame: number }> = ({ frame }) => {
  const tex = useDotTexture();
  const N = 260;
  const { geo, ps } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const ps = Array.from({ length: N }, (_, i) => {
      const r = (s: string) => random(`du-${i}-${s}`);
      return { x: (r('x') - 0.5) * 8, y: r('y') * 3.2, z: -0.8 + r('z') * 8, f: [r('a'), r('b'), r('c')].map((q) => 0.01 + q * 0.03), p: [r('d'), r('e'), r('g')].map((q) => q * 6.283) };
    });
    return { geo: g, ps };
  }, []);
  const T = worldTime(frame);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  ps.forEach((p, i) => pos.setXYZ(i, p.x + 0.15 * Math.sin(T * p.f[0] + p.p[0]), p.y + 0.12 * Math.sin(T * p.f[1] + p.p[1]) + 0.0006 * T, p.z + 0.15 * Math.sin(T * p.f[2] + p.p[2])));
  pos.needsUpdate = true;
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={0.035} sizeAttenuation color={new THREE.Color(1.2, 1.3, 1.4)} transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* -------------------------------------------------------------------------- */
/*  L'aura (fresnel) : rouge -> cyan, en douceur                                */
/* -------------------------------------------------------------------------- */

const AURA_VERT = /* glsl */ `
varying vec3 vN; varying vec3 vV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const AURA_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAmt; uniform float uFill;
varying vec3 vN; varying vec3 vV;
void main() {
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float a = (f * 1.5 + uFill) * uAmt;
  gl_FragColor = vec4(uColor * a, a);
}`;

const RED_C = new THREE.Color(BRAND_RED);
const CYAN_C = new THREE.Color(CYAN);
export const auraColor = (f: number) => RED_C.clone().lerp(CYAN_C, calm(f));

const Aura: React.FC<{ frame: number }> = ({ frame }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: AURA_VERT,
        fragmentShader: AURA_FRAG,
        uniforms: { uColor: { value: new THREE.Color() }, uAmt: { value: 0 }, uFill: { value: 0.06 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const amt = (0.75 * panic(frame) + 0.15 * Math.sin(frame * 0.5) * panic(frame) * (1 - calm(frame))) * (1 - 0.7 * springAt(frame, KEY.getUp + 16, 30));
  if (amt <= 0.005) return null;
  mat.uniforms.uColor.value.copy(auraColor(frame));
  mat.uniforms.uAmt.value = amt;
  const b = 1 + 0.03 * Math.sin(frame * 0.3);
  return (
    <mesh material={mat} position={[0, 1.0, 0]} scale={[0.62 * b, 1.08 * b, 0.55 * b]}>
      <sphereGeometry args={[1, 56, 40]} />
    </mesh>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le gardien                                                                 */
/* -------------------------------------------------------------------------- */

const keeperHip = (f: number) => {
  const d = dive(f);
  return 0.8 + 0.1 * Math.max(d, springAt(f, KEY.getUp, 34));
};

const keeperPose = (f: number): ClayPose => {
  const p = panic(f) * (1 - springAt(f, KEY.dive, 10));
  const d = dive(f);
  const c = calm(f);
  const up = springAt(f, KEY.getUp, 34);
  const hip = keeperHip(f);
  const shake = 0.012 * Math.sin(f * 2.3) * p;
  const blinkT = (f + 17) % 74;
  // Garde : mains devant ; panique : mains près du visage ; plongée : bras tendus au-dessus de la tête ; debout, détendu.
  let lHand = v(-0.32, 1.1, 0.32);
  let rHand = v(0.32, 1.1, 0.32);
  lHand = lHand.lerp(v(-0.2 + shake, 1.48, 0.3), p);
  rHand = rHand.lerp(v(0.2 + shake, 1.5, 0.3), p);
  lHand = lHand.lerp(v(-0.12, 1.85, 0.1), d);
  rHand = rHand.lerp(v(0.1, 1.86, 0.1), d);
  lHand = lHand.lerp(v(-0.27, hip - 0.05, 0.08), up);
  rHand = rHand.lerp(v(0.27, hip - 0.05, 0.08), up);
  const stance = (1 - d) * (1 - up);
  // Au sol, figé : yeux plissés, puis il se détend.
  const squint = window01(f, KEY.dive + 6, KEY.dive + 14, KEY.calm, KEY.calm + 30);
  return {
    lHand,
    rHand,
    lFoot: v(-0.26 * stance - 0.08 * (1 - stance) - 0.1 * up + 0.08 * up, 0.07, 0.04),
    rFoot: v(0.26 * stance + 0.08 * (1 - stance) + 0.1 * up - 0.08 * up, 0.07, 0.04),
    lean: 0.14 * stance * (1 - p * 0.5) + shake,
    headPitch: 0.08 * stance - 0.1 * d * (1 - c),
    headYaw: 0.04 * Math.sin(f * 0.9) * p,
    headRoll: 0.18 * d * c,
    gaze: [0, 0],
    eyeWide: 0.2 * stance + 0.85 * p + 0.1 * c,
    frown: 0.25 * stance + 0.7 * p + 0.6 * squint * (1 - c),
    smile: -0.55 * p - 0.2 * squint + 0.65 * c,
    mouthOpen: 0.5 * p * (0.7 + 0.3 * Math.sin(f * 0.8)),
    breathe: 0.5 + 0.5 * Math.sin(f * (0.13 + 0.35 * p)),
    blink: Math.max(blinkT < 4 ? Math.sin((blinkT / 4) * Math.PI) : 0, 0.85 * squint * (1 - c)),
  };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                   */
/* -------------------------------------------------------------------------- */

const CAMERA_PROPS = { fov: 44, near: 0.05, far: 80, position: [0.6, 1.5, 9] as [number, number, number] };
const GL_PROPS = { antialias: true, powerPreference: 'high-performance' as const };
const DPR = Number(process.env.REMOTION_DPR ?? 1);

export const Scene: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = warp(useCurrentFrame());
  const { pos, roll } = keeperTransform(frame);
  const col = auraColor(frame);
  const p = panic(frame);
  const c = calm(frame);
  const sweat = window01(frame, KEY.panic + 10, KEY.panic + 24, KEY.dive, KEY.dive + 4);

  return (
    <ThreeCanvas width={width} height={height} camera={CAMERA_PROPS} gl={GL_PROPS} dpr={DPR} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 9, 22]} />

      <ambientLight intensity={0.05} />
      {/* Projecteur du stade : ombres marquées */}
      <spotLight
        position={[1.2, 7, 4]}
        angle={0.42}
        penumbra={0.55}
        intensity={46}
        distance={16}
        decay={1.6}
        color="#eef3ff"
        target-position={[0, 0.6, 1.5]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={2}
      />
      <spotLight position={[-3, 5, 7]} angle={0.5} penumbra={0.8} intensity={10} distance={14} decay={1.6} color="#dbe6ff" target-position={[0, 1, 4]} />
      {/* Rim light du gardien : rouge (stress) -> cyan (calme), et sa lumière d'aura */}
      <pointLight position={[pos[0] + 0.6, pos[1] + 1.8, KEEPER_Z - 0.5]} color={col} intensity={4.2} distance={1.8} decay={2} />
      <pointLight position={[pos[0] - 0.6, pos[1] + 1.2, KEEPER_Z - 0.45]} color={col} intensity={3.4} distance={1.6} decay={2} />
      <pointLight position={[pos[0], pos[1] + 1.0, KEEPER_Z + 0.6]} color={col} intensity={2.2 * Math.max(p, c)} distance={1.6} decay={2} />
      {/* Fin : lumière douce de face */}
      <spotLight position={[-0.3, 2.5, 3.6]} angle={0.5} penumbra={0.9} intensity={5 * springAt(frame, KEY.getUp, 30)} distance={7} decay={1.6} color="#ffe9d6" target-position={[-0.3, 1.2, KEEPER_Z]} />

      <Stadium />
      <Pitch />
      <Goal frame={frame} />
      <Shadowed>
        <group position={pos} rotation={[0, 0, roll]}>
          <ClayPerson position={[0, 0, 0]} pose={keeperPose(frame)} skin="#edc7a2" shirt="#22252d" pants="#15161b" hipY={keeperHip(frame)} />
        </group>
      </Shadowed>
      <group position={pos} rotation={[0, 0, roll]}>
        <Aura frame={frame} />
      </group>
      <Sweat frame={frame} amount={sweat} at={[pos[0], pos[1] + 1.72, KEEPER_Z]} />
      <Ball frame={frame} />
      <Center frame={frame} />
      <Dust frame={frame} />
      <Thought frame={frame} />
      <Interface frame={frame} />

      <Effects />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
