import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { ContactShadows, RoundedBox } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ClayV2, LookV2, PoseV2, v } from './components/ClayV2';
import { CameraRig, Shadowed, WaitForEffects } from './common';
import { KenneyProp } from './kit-3d';
import {
  A_CTA,
  CHAIR_AT,
  CTA_FROM,
  ENGINES,
  GEN_AT,
  GEN_ROT,
  HEIGHT,
  HERO_SIT,
  HOLES,
  KEY,
  LAMP_AT,
  MISSING,
  P,
  PLANE_BASE,
  PLATES,
  RETURNED,
  SIDE_AT,
  SPOTS,
  TABLE_AT,
  TABLE_SIZE,
  TABLE_TOP,
  TOY_AT,
  TOY_SCALE,
  Vec3,
  WALD_AT,
  WALD_ROT,
  cameraVideo,
  engineGlow,
  ghostRing,
  ghostTokenState,
  hash,
  holeState,
  lerp,
  phoneDown,
  planePose,
  plateState,
  popAt,
  project,
  roomGhosts,
  setAt,
  springAt,
  spotBlink,
  tokenState,
  warp,
  window01,
} from './timeline';

RectAreaLightUniformsLib.init();

/*
 * « Le biais du survivant » — studio premium (Nuit & Or).
 * 1943 : la salle de crise (table des cartes sous une lampe), la maquette d'avion criblée d'impacts, le général
 * et Abraham Wald. Aujourd'hui : sa chambre (fauteuil, table d'appoint, la maquette en fil rouge). Fin : debout.
 */

const col = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(Math.max(t, 0), 1));
const hex = (a: string, b: string, t: number) => `#${col(a, b, t).getHexString()}`;
type V3 = [number, number, number];

/* -------------------------------------------------------------------------- */
/*  Post-traitement                                                             */
/* -------------------------------------------------------------------------- */

const Effects: React.FC<{ eve: number }> = ({ eve }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const { focus, range } = cameraVideo(frame);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.5} distanceFalloff={0.8} intensity={1.5} quality="medium" color="#000000" />
      <DepthOfField target={focus} worldFocusRange={range ?? 1.5} bokehScale={2.4} resolutionScale={0.5} />
      <Bloom intensity={0.55 + 0.25 * eve} luminanceThreshold={0.78 - 0.1 * eve} luminanceSmoothing={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
      <Vignette offset={0.32} darkness={0.4} />
    </EffectComposer>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le studio                                                                    */
/* -------------------------------------------------------------------------- */

const useCyclo = () =>
  useMemo(() => {
    const prof: [number, number][] = [];
    for (let z = 10; z > -2; z -= 0.5) prof.push([0, z]);
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * (Math.PI / 2);
      prof.push([3.2 - 3.2 * Math.cos(t), -2 - 3.2 * Math.sin(t)]);
    }
    for (let y = 3.7; y <= 16; y += 0.6) prof.push([y, -5.2]);
    const W = 40;
    const pos: number[] = [];
    const idx: number[] = [];
    prof.forEach(([y, z]) => pos.push(-W / 2, y, z, W / 2, y, z));
    for (let i = 0; i < prof.length - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);

const GLOW_VERT = /* glsl */ `
varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor; uniform vec3 uCenter; uniform float uRadius; uniform float uOpacity;
varying vec3 vW;
void main() {
  float d = distance(vW * vec3(1.0, 0.8, 1.0), uCenter * vec3(1.0, 0.8, 1.0));
  float a = uOpacity * pow(1.0 - smoothstep(0.0, uRadius, d), 1.6);
  gl_FragColor = vec4(uColor, a);
}`;
const useGlowMat = () =>
  useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GLOW_VERT,
        fragmentShader: GLOW_FRAG,
        uniforms: { uColor: { value: new THREE.Color(P.halo) }, uCenter: { value: new THREE.Vector3(0, 2.3, -5.2) }, uRadius: { value: 5.6 }, uOpacity: { value: 0.75 } },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide,
      }),
    [],
  );

const useDot = () =>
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

const Glossy: React.FC<{ color: string; glow?: number }> = ({ color, glow = 0.2 }) => (
  <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} metalness={0.05} />
);
/** Pâte satinée pour les décors (même famille que les personnages). */
const Clay: React.FC<{ color: string; rough?: number; emissive?: string; glow?: number }> = ({ color, rough = 0.6, emissive, glow = 0 }) => (
  <meshPhysicalMaterial color={color} roughness={rough} metalness={0} sheen={0.6} sheenRoughness={0.4} sheenColor="#ffffff" clearcoat={0.1} clearcoatRoughness={0.5} emissive={emissive ?? '#000000'} emissiveIntensity={glow} />
);

/** Formes « motion design » qui flottent derrière les personnages. */
const FLOAT_AT: Vec3[] = [
  [-1.7, 1.95, -1.6],
  [1.45, 2.15, -1.2],
  [1.35, 0.75, -0.6],
  [-1.3, 0.85, -0.4],
  [-1.75, 1.45, -2.0],
  [1.9, 1.5, -2.2],
];
const Floaters: React.FC<{ f: number; vf: number; dim: number }> = ({ f, vf, dim }) => {
  const bob = (k: number) => 0.07 * Math.sin(f * 0.045 + k * 1.7);
  const pop = (k: number) => {
    const p = project(FLOAT_AT[k], vf);
    const clear = lerp(p.y / HEIGHT, [0.22, 0.3], [0, 1], null);
    return popAt(f, 2 + k * 4, 18) * clear * (1 - 0.6 * dim);
  };
  return (
    <>
      <mesh position={[-1.7, 1.95 + bob(0), -1.6]} rotation={[0.9, f * 0.01, 0.4]} scale={pop(0)}>
        <capsuleGeometry args={[0.1, 0.24, 16, 32]} />
        <Glossy color={P.accent} />
      </mesh>
      <mesh position={[1.45, 2.15 + bob(1), -1.2]} rotation={[0.3, 0.4, 0.9 + f * 0.006]} scale={pop(1)}>
        <capsuleGeometry args={[0.09, 0.26, 16, 32]} />
        <Glossy color={P.accent2} />
      </mesh>
      <mesh position={[1.35, 0.75 + bob(2), -0.6]} scale={pop(2)}>
        <sphereGeometry args={[0.12, 32, 24]} />
        <Glossy color={P.accent3} />
      </mesh>
      <mesh position={[-1.3, 0.85 + bob(3), -0.4]} scale={pop(3)}>
        <sphereGeometry args={[0.07, 32, 24]} />
        <Glossy color={P.accent} />
      </mesh>
      <mesh position={[-1.75, 1.45 + bob(4), -2.0]} rotation={[0.2, 0.5 + f * 0.008, 0.2]} scale={pop(4)}>
        <boxGeometry args={[0.22, 0.22, 0.22]} />
        <Glossy color={P.accent3} />
      </mesh>
      <mesh position={[1.9, 1.5 + bob(5), -2.2]} rotation={[0.6, f * 0.012, 0.3]} scale={pop(5)}>
        <boxGeometry args={[0.2, 0.2, 0.2]} />
        <Glossy color={P.accent} />
      </mesh>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  1943 : la table des cartes, la lampe                                        */
/* -------------------------------------------------------------------------- */

const [TW, TD] = TABLE_SIZE;
/** Carte d'état-major dessinée (canvas) : quadrillage, côtes, routes de vol, rose des vents, terrain et piste. */
const useMapTex = () =>
  useMemo(() => {
    const W = 2048;
    const H = Math.round((W * TD) / TW);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#2b3b7a');
    bg.addColorStop(1, '#223069');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // Terres (formes douces, un ton plus clair)
    g.fillStyle = 'rgba(160,190,255,0.12)';
    [[260, 220, 300, 160], [900, 160, 380, 140], [1500, 330, 330, 190], [520, 560, 420, 170]].forEach(([x, y, rx, ry]) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
      g.fill();
    });
    // Quadrillage
    g.strokeStyle = 'rgba(160,190,255,0.22)';
    g.lineWidth = 3;
    for (let x = 0; x <= W; x += 128) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, H);
      g.stroke();
    }
    for (let y = 0; y <= H; y += 128) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    // Routes de vol (pointillés dorés) depuis le fond vers la piste
    g.strokeStyle = 'rgba(242,181,68,0.75)';
    g.lineWidth = 7;
    g.setLineDash([26, 22]);
    [[300, 40], [1000, 30], [1750, 60]].forEach(([x0, y0], i) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(1024 + (i - 1) * 300, H * 0.5, 360 + i * 620, H * 0.78);
      g.stroke();
    });
    g.setLineDash([]);
    // Piste et taxiway (bande claire au bord avant)
    g.fillStyle = 'rgba(244,234,216,0.2)';
    g.fillRect(40, H * 0.8, W - 80, H * 0.18);
    g.strokeStyle = 'rgba(244,234,216,0.6)';
    g.lineWidth = 6;
    g.strokeRect(40, H * 0.8, W - 80, H * 0.18);
    // Rose des vents
    const rx = W - 230;
    const ry = 220;
    g.strokeStyle = 'rgba(242,181,68,0.9)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(rx, ry, 120, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(242,181,68,0.9)';
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      g.beginPath();
      g.moveTo(rx + Math.cos(a) * 150, ry + Math.sin(a) * 150);
      g.lineTo(rx + Math.cos(a + 0.35) * 40, ry + Math.sin(a + 0.35) * 40);
      g.lineTo(rx + Math.cos(a - 0.35) * 40, ry + Math.sin(a - 0.35) * 40);
      g.fill();
    }
    g.font = '900 64px Inter';
    g.fillText('N', rx - 22, ry - 165);
    // Inscriptions
    g.fillStyle = 'rgba(244,234,216,0.75)';
    g.font = '900 70px Inter';
    g.fillText('OPÉRATION 1943', 90, 130);
    g.font = '800 46px Inter';
    g.fillText('BASE ALLIÉE · PISTE 7', 90, H * 0.8 - 30);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

const MapTable: React.FC<{ tex: THREE.Texture }> = ({ tex }) => (
  <group position={TABLE_AT}>
    <RoundedBox args={[TW + 0.08, 0.06, TD + 0.08]} radius={0.025} smoothness={3} position={[0, TABLE_TOP - 0.035, 0]}>
      <Clay color="#6b4632" rough={0.45} />
    </RoundedBox>
    <mesh position={[0, TABLE_TOP + 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[TW, TD]} />
      <meshStandardMaterial map={tex} roughness={0.75} />
    </mesh>
    {[
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ].map(([sx, sz], i) => (
      <mesh key={i} position={[sx * (TW / 2 - 0.08), (TABLE_TOP - 0.06) / 2, sz * (TD / 2 - 0.08)]}>
        <cylinderGeometry args={[0.035, 0.03, TABLE_TOP - 0.06, 20]} />
        <Clay color="#5a3a29" rough={0.5} />
      </mesh>
    ))}
  </group>
);

/** Suspension au-dessus de la table : abat-jour, ampoule qui rayonne, fil qui monte hors champ. */
const PendantLamp: React.FC<{ tex: THREE.Texture }> = ({ tex }) => (
  <group position={LAMP_AT}>
    <mesh position={[0, 0.7, 0]}>
      <cylinderGeometry args={[0.006, 0.006, 1.3, 8]} />
      <meshStandardMaterial color="#141a33" />
    </mesh>
    <mesh>
      <cylinderGeometry args={[0.05, 0.2, 0.17, 40, 1, true]} />
      <meshStandardMaterial color="#26305a" roughness={0.4} metalness={0.3} side={THREE.FrontSide} />
    </mesh>
    <mesh>
      <cylinderGeometry args={[0.049, 0.198, 0.168, 40, 1, true]} />
      <meshStandardMaterial color="#ffe2b0" emissive="#ffc879" emissiveIntensity={1.4} side={THREE.BackSide} toneMapped={false} />
    </mesh>
    <mesh position={[0, -0.06, 0]}>
      <sphereGeometry args={[0.045, 20, 14]} />
      <meshBasicMaterial color="#fff2d6" toneMapped={false} />
    </mesh>
    <sprite position={[0, -0.08, 0]} scale={[0.7, 0.7, 1]}>
      <spriteMaterial map={tex} color="#ffcf8a" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
  </group>
);

/* -------------------------------------------------------------------------- */
/*  La maquette d'avion                                                          */
/* -------------------------------------------------------------------------- */

const SAND = '#efe3c8';
const NAVY = '#26305a';
const RED = new THREE.Color('#ff3b3b');
const MINT = new THREE.Color('#5ff2c8');
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Bombardier quadrimoteur stylisé (repère : nez +z, ailes selon x, centre du fuselage à l'origine).
 * ghost = opacité d'un avion fantôme (disparu) : tout en verre bleuté, sans impacts.
 */
const Bomber: React.FC<{ f: number; ghost?: number; withHoles?: boolean; withPlates?: boolean; tex: THREE.Texture; gold?: number }> = ({ f, ghost, withHoles, withPlates, tex, gold }) => {
  const holeQ = useMemo(() => HOLES.map((h) => new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...h.n).normalize())), []);
  if (ghost !== undefined && ghost < 0.01) return null;
  const glow = ghost !== undefined ? { gold: 0, red: 0 } : gold !== undefined ? { gold, red: 0 } : engineGlow(f);
  const pulse = 0.65 + 0.35 * Math.sin(f * 0.35);
  // Matière (fonction, pas composant : sinon React recréerait les matériaux à chaque image).
  const mat = (color: string, rough?: number, e?: string, g?: number) =>
    ghost !== undefined ? (
      <meshBasicMaterial color="#cfe0ff" transparent opacity={ghost} depthWrite={false} toneMapped={false} />
    ) : (
      <Clay color={color} rough={rough} emissive={e} glow={g} />
    );
  const engColor = glow.red > 0.01 ? '#ff6b5c' : glow.gold > 0.05 ? hex('#c9cdd6', '#f2b544', Math.min(glow.gold * 1.2, 1)) : '#c9cdd6';
  const engE = glow.red > 0.01 ? '#ff3b3b' : '#f2b544';
  const engG = glow.red > 0.01 ? 1.2 * glow.red * pulse : 0.9 * glow.gold * pulse;
  return (
    <group>
      {/* Fuselage, nez vitré, cockpit */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.057, 0.5, 12, 28]} />
        {mat(SAND, 0.5)}
      </mesh>
      <mesh position={[0, 0.035, 0.19]} scale={[1, 0.7, 1.3]}>
        <sphereGeometry args={[0.038, 20, 14]} />
        {ghost !== undefined ? mat("#7fb2ff") : <meshPhysicalMaterial color="#8fc0ff" roughness={0.1} clearcoat={1} metalness={0.1} emissive="#3f6fcf" emissiveIntensity={0.25} />}
      </mesh>
      {/* Ailes, bouts marine */}
      <RoundedBox args={[0.84, 0.016, 0.13]} radius={0.007} smoothness={2} position={[0, -0.005, 0.03]}>
        {mat(SAND, 0.5)}
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.06, 0.018, 0.131]} radius={0.007} smoothness={2} position={[s * 0.39, -0.005, 0.03]}>
          {mat(NAVY, 0.45)}
        </RoundedBox>
      ))}
      {/* Empennage */}
      <RoundedBox args={[0.3, 0.012, 0.075]} radius={0.005} smoothness={2} position={[0, 0.005, -0.28]}>
        {mat(SAND, 0.5)}
      </RoundedBox>
      <RoundedBox args={[0.012, 0.12, 0.085]} radius={0.005} smoothness={2} position={[0, 0.062, -0.275]}>
        {mat(NAVY, 0.45)}
      </RoundedBox>
      {/* Bande dorée sur le fuselage */}
      <mesh position={[0, 0, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0585, 0.0585, 0.025, 28, 1, true]} />
        {ghost !== undefined ? mat("#f2b544") : <meshStandardMaterial color="#f2b544" metalness={0.7} roughness={0.3} />}
      </mesh>
      {/* Moteurs : nacelle, capot, hélice tripale */}
      {ENGINES.map((e, i) => (
        <group key={i} position={e}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.026, 0.13, 20]} />
            {mat(engColor, 0.35, engE, engG)}
          </mesh>
          <mesh position={[0, 0, 0.068]}>
            <sphereGeometry args={[0.016, 14, 10]} />
            {mat(NAVY, 0.4)}
          </mesh>
          <group position={[0, 0, 0.074]} rotation={[0, 0, f * 0.35 + i]}>
            {[0, 1, 2].map((b) => (
              <mesh key={b} rotation={[0, 0, (b * Math.PI * 2) / 3]} position={[Math.cos((b * Math.PI * 2) / 3) * 0.032, Math.sin((b * Math.PI * 2) / 3) * 0.032, 0]}>
                <boxGeometry args={[0.064, 0.012, 0.004]} />
                {mat("#2a2f45", 0.4)}
              </mesh>
            ))}
          </group>
          {ghost === undefined && engG > 0.05 ? (
            <sprite scale={[0.2, 0.2, 1]}>
              <spriteMaterial map={tex} color={glow.red > 0.01 ? '#ff5a4e' : '#ffcf6a'} transparent opacity={Math.min(engG, 1) * 0.6} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
            </sprite>
          ) : null}
        </group>
      ))}
      {/* Impacts : rouges, puis verts (« touché… et rentré quand même ») */}
      {withHoles && ghost === undefined
        ? HOLES.map((h, i) => {
            const st = holeState(h, f);
            if (st.s < 0.02) return null;
            const c = RED.clone().lerp(MINT, st.heal);
            const r = 0.0105 * st.s;
            return (
              <mesh key={i} position={h.p} quaternion={holeQ[i]} scale={[r, r * 0.45, r]}>
                <sphereGeometry args={[1, 14, 10]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.35 + 0.8 * st.pulse} roughness={0.4} />
              </mesh>
            );
          })
        : null}
      {/* Plaques de blindage : sur les zones touchées, puis sur les moteurs */}
      {withPlates && ghost === undefined
        ? PLATES.map((_, k) => {
            const st = plateState(k, f);
            if (st.s < 0.02) return null;
            const onEngine = st.fly;
            return (
              <RoundedBox key={k} args={st.size} radius={0.004} smoothness={2} position={st.at} rotation={[0, 0, 0]} scale={[st.s * (1 - 0.45 * onEngine), st.s, st.s * (1 - 0.35 * onEngine)]}>
                <meshStandardMaterial color="#aeb7c9" metalness={0.75} roughness={0.3} emissive="#f2b544" emissiveIntensity={0.5 * onEngine} />
              </RoundedBox>
            );
          })
        : null}
    </group>
  );
};

/** La maquette posée sur son pied, au centre de la table. */
const PlaneOnStand: React.FC<{ f: number; vf: number; tex: THREE.Texture }> = ({ f, vf, tex }) => {
  const { at, yaw, bank, pitch } = planePose(f);
  void vf;
  return (
    <>
      <mesh position={[PLANE_BASE[0], TABLE_TOP + 0.004, PLANE_BASE[2]]}>
        <cylinderGeometry args={[0.07, 0.08, 0.012, 32]} />
        <meshStandardMaterial color="#c9a04a" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[PLANE_BASE[0], TABLE_TOP + 0.06, PLANE_BASE[2]]}>
        <cylinderGeometry args={[0.008, 0.008, 0.11, 10]} />
        <meshStandardMaterial color="#c9a04a" metalness={0.8} roughness={0.3} />
      </mesh>
      <group position={at} rotation={[pitch, yaw, bank, 'YXZ']}>
        <Bomber f={f} withHoles withPlates tex={tex} />
      </group>
    </>
  );
};

/** Petits avions (pions) sur la carte : les rentrés se garent ; les disparus sont des fantômes qui s'effacent. */
const Token: React.FC<{ at: Vec3; yaw: number; ghost?: number }> = ({ at, yaw, ghost }) => {
  const m =
    ghost !== undefined ? (
      <meshBasicMaterial color="#cfe0ff" transparent opacity={ghost} depthWrite={false} toneMapped={false} />
    ) : (
      <Clay color={SAND} rough={0.45} />
    );
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.011, 0.085, 6, 12]} />
        {m}
      </mesh>
      <mesh position={[0, 0, 0.008]}>
        <boxGeometry args={[0.13, 0.006, 0.026]} />
        {m}
      </mesh>
      <mesh position={[0, 0.002, -0.05]}>
        <boxGeometry args={[0.05, 0.005, 0.016]} />
        {m}
      </mesh>
      {ghost !== undefined
        ? [-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.04, 0.006, 0.01]}>
              <sphereGeometry args={[0.009, 10, 8]} />
              <meshBasicMaterial color="#ff5a4e" transparent opacity={Math.min(ghost * 1.6, 1)} depthWrite={false} toneMapped={false} />
            </mesh>
          ))
        : null}
    </group>
  );
};
/** Places de parking dessinées en relief (cadres fins) ; les places vides clignotent. */
const Spot: React.FC<{ at: Vec3; hot: number }> = ({ at, hot }) => {
  const s = 0.13;
  const w = 0.006;
  const c = hot > 0.01 ? '#ff8a5c' : '#f2b544';
  return (
    <group position={at}>
      {[
        [0, s / 2, s, w],
        [0, -s / 2, s, w],
        [s / 2, 0, w, s],
        [-s / 2, 0, w, s],
      ].map(([x, z, a, b], i) => (
        <mesh key={i} position={[x, 0.002, z]}>
          <boxGeometry args={[a, 0.004, b]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25 + 1.6 * hot} toneMapped={hot < 0.01} />
        </mesh>
      ))}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Personnages et accessoires                                                   */
/* -------------------------------------------------------------------------- */

/** Moustache : deux boudins presque horizontaux sous le nez, pointes légèrement tombantes. */
const Mustache: React.FC<{ color: string; w?: number }> = ({ color, w = 1 }) => (
  <>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.03 * w, -0.06, 0.226]} rotation={[0, s * -0.35, s * (Math.PI / 2 - 0.28)]}>
        <capsuleGeometry args={[0.0125, 0.042 * w, 6, 12]} />
        <Clay color={color} rough={0.6} />
      </mesh>
    ))}
  </>
);
/** Casquette d'officier : calot kaki, bandeau doré, visière sombre, insigne. */
const OfficerCap: React.FC = () => (
  <group position={[0, 0.16, 0.01]} rotation={[-0.12, 0, 0]}>
    <mesh position={[0, 0.06, 0]}>
      <cylinderGeometry args={[0.27, 0.235, 0.12, 40]} />
      <Clay color="#6f6a3e" rough={0.55} />
    </mesh>
    <mesh position={[0, 0.123, 0]} scale={[1, 0.18, 1]}>
      <sphereGeometry args={[0.27, 32, 16]} />
      <Clay color="#6f6a3e" rough={0.55} />
    </mesh>
    <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.238, 0.016, 10, 48]} />
      <meshStandardMaterial color="#f2b544" metalness={0.75} roughness={0.3} />
    </mesh>
    <mesh position={[0, -0.005, 0.2]} rotation={[0.25, 0, 0]} scale={[1, 0.12, 0.75]}>
      <cylinderGeometry args={[0.15, 0.15, 0.1, 32, 1, false, -Math.PI / 2, Math.PI]} />
      <Clay color="#1d1a12" rough={0.3} />
    </mesh>
    <mesh position={[0, 0.07, 0.262]}>
      <sphereGeometry args={[0.026, 16, 12]} />
      <meshStandardMaterial color="#f2b544" metalness={0.8} roughness={0.25} />
    </mesh>
  </group>
);
/** Médailles et boutons dorés (repère du buste). */
const Medals: React.FC = () => (
  <>
    {[
      ['#c0392b', -0.12],
      ['#f2b544', -0.085],
      ['#4f66c9', -0.05],
    ].map(([c, x], i) => (
      <mesh key={i} position={[x as number, 0.11, 0.163]}>
        <boxGeometry args={[0.03, 0.018, 0.008]} />
        <meshStandardMaterial color={c as string} roughness={0.4} />
      </mesh>
    ))}
    {[0.05, -0.02, -0.09].map((y, i) => (
      <mesh key={i} position={[0.03, y, 0.166]}>
        <sphereGeometry args={[0.011, 10, 8]} />
        <meshStandardMaterial color="#f2b544" metalness={0.8} roughness={0.3} />
      </mesh>
    ))}
  </>
);
/** Lunettes rondes (repère de la tête). */
const Glasses: React.FC = () => (
  <group position={[0, 0.03, 0.238]}>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.083, 0, 0]} rotation={[0, s * 0.3, 0]}>
        <torusGeometry args={[0.04, 0.0055, 10, 32]} />
        <meshStandardMaterial color="#1c1a22" metalness={0.5} roughness={0.3} />
      </mesh>
    ))}
    <mesh position={[0, 0.006, 0.006]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.004, 0.004, 0.05, 6]} />
      <meshStandardMaterial color="#1c1a22" metalness={0.5} roughness={0.3} />
    </mesh>
  </group>
);
/** Nœud papillon (repère du buste). */
const BowTie: React.FC<{ color: string }> = ({ color }) => (
  <group position={[0, 0.245, 0.15]}>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.032, 0, 0]} rotation={[0, 0, s * (Math.PI / 2)]}>
        <coneGeometry args={[0.028, 0.056, 16]} />
        <Clay color={color} rough={0.4} />
      </mesh>
    ))}
    <mesh>
      <sphereGeometry args={[0.015, 12, 10]} />
      <Clay color={color} rough={0.4} />
    </mesh>
  </group>
);

/** Le téléphone (dos sombre, écran lumineux tourné vers lui). */
const Phone: React.FC<{ at: Vec3; rot: Vec3; s?: number }> = ({ at, rot, s = 1 }) => (
  <group position={at} rotation={rot} scale={s}>
    <RoundedBox args={[0.078, 0.155, 0.012]} radius={0.01} smoothness={3}>
      <meshPhysicalMaterial color="#1b1e2e" roughness={0.3} clearcoat={1} />
    </RoundedBox>
    <mesh position={[0, 0, 0.0065]}>
      <planeGeometry args={[0.068, 0.142]} />
      <meshStandardMaterial color="#cfe8ff" emissive="#a9d6ff" emissiveIntensity={1.1} toneMapped={false} />
    </mesh>
  </group>
);

/** Fauteuil en pâte (assise à 0,45 m), tourné vers nous. */
const Armchair: React.FC = () => (
  <group position={CHAIR_AT}>
    <RoundedBox args={[0.78, 0.2, 0.66]} radius={0.08} smoothness={4} position={[0, 0.35, 0.02]}>
      <Clay color={P.accent2} rough={0.7} />
    </RoundedBox>
    <RoundedBox args={[0.78, 0.62, 0.18]} radius={0.08} smoothness={4} position={[0, 0.66, -0.29]} rotation={[-0.12, 0, 0]}>
      <Clay color={P.accent2} rough={0.7} />
    </RoundedBox>
    {[-1, 1].map((s) => (
      <RoundedBox key={s} args={[0.15, 0.36, 0.66]} radius={0.06} smoothness={4} position={[s * 0.43, 0.46, 0.02]}>
        <Clay color={hex(P.accent2, '#ffffff', 0.12)} rough={0.7} />
      </RoundedBox>
    ))}
    {[
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ].map(([sx, sz], i) => (
      <mesh key={i} position={[sx * 0.36, 0.1, -0.02 + sz * 0.25]}>
        <cylinderGeometry args={[0.025, 0.02, 0.2, 12]} />
        <Clay color="#6b4632" rough={0.5} />
      </mesh>
    ))}
  </group>
);

/* -------------------------------------------------------------------------- */
/*  Poses                                                                       */
/* -------------------------------------------------------------------------- */

const blinkAt = (f: number, seed: number) => {
  const t = (Math.floor(f) + seed) % 72;
  return t < 4 ? Math.sin((t / 4) * Math.PI) : 0;
};
/** Point du monde -> repère d'un personnage (position, rotation y). */
const toLocal = (p: Vec3, at: Vec3, rot: number) => {
  const dx = p[0] - at[0];
  const dz = p[2] - at[2];
  const c = Math.cos(-rot);
  const s = Math.sin(-rot);
  return v(dx * c + dz * s, p[1] - at[1], -dx * s + dz * c);
};
/** Main tendue vers un point (le bras se tend dans sa direction, sans le toucher). */
const reach = (target: Vec3, at: Vec3, rot: number, side: 1 | -1, amount = 0.92) => {
  const shoulder = v(side * 0.2, 1.42, 0);
  const t = toLocal(target, at, rot);
  const dir = t.clone().sub(shoulder).normalize();
  return shoulder.clone().add(dir.multiplyScalar(0.49 * amount));
};

const wingWorld = (f: number): Vec3 => {
  const { at, yaw } = planePose(f);
  return [at[0] - 0.3 * Math.cos(yaw), at[1], at[2] + 0.3 * Math.sin(yaw)];
};
const engWorld = (f: number): Vec3 => {
  const { at, yaw } = planePose(f);
  const e = ENGINES[2];
  return [at[0] + e[0] * Math.cos(yaw) + e[2] * Math.sin(yaw), at[1] + e[1], at[2] - e[0] * Math.sin(yaw) + e[2] * Math.cos(yaw)];
};

/** Le général : mains dans le dos ; il montre les ailes (« on renforce ») ; dévisage Wald (« fou »). */
const poseGeneral = (f: number): PoseV2 => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1 + 0.7);
  const point = window01(f, KEY.renforce - 4, KEY.renforce + 4, KEY.wald - 2, KEY.wald + 8);
  const stare = window01(f, KEY.regardent - 22, KEY.regardent - 14, KEY.parce, KEY.parce + 8);
  const lookPlane = Math.max(window01(f, KEY.compte - 6, KEY.compte + 4, KEY.generaux - 2, KEY.generaux + 4), window01(f, KEY.biais - 6, KEY.biais + 6, KEY.toi - 4, KEY.toi));
  const sure = window01(f, KEY.generaux - 4, KEY.generaux + 4, KEY.wald, KEY.wald + 6);
  const skeptic = window01(f, KEY.maths - 2, KEY.maths + 6, KEY.raison + 10, KEY.raison + 18);
  let rHand = v(0.12, 0.95, -0.17);
  let lHand = v(-0.12, 0.95, -0.17);
  rHand = rHand.lerp(reach(wingWorld(f), GEN_AT, GEN_ROT, 1, 0.95), point);
  lHand = lHand.lerp(v(-0.24, 0.9, 0.12), point);
  const toWald = -0.55;
  return {
    lHand,
    rHand,
    lean: 0.04 + 0.05 * point,
    headPitch: 0.04 + 0.22 * lookPlane + 0.1 * point - 0.06 * stare,
    headYaw: toWald * stare + 0.25 * point,
    headRoll: 0.08 * skeptic,
    gaze: [toWald * stare * 0.8 + 0.3 * point, -0.4 * lookPlane],
    blink: blinkAt(f, 23) * (1 - stare),
    brows: -0.55 * sure - 0.35 * skeptic + 0.95 * stare,
    smile: -0.25 * sure - 0.15 * skeptic - 0.1 * stare,
    mouthOpen: 0.3 * window01(f, KEY.renforce - 2, KEY.renforce + 2, KEY.touches + 8, KEY.touches + 14) + 0.22 * stare,
    breathe,
  };
};

/** Abraham Wald : montre les moteurs (hook) ; sourit (« raison ») ; secoue la tête, « non », montre les moteurs. */
const poseWald = (f: number): PoseV2 => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  const hook = window01(f, 24, 32, KEY.y1943 - 10, KEY.y1943 - 2); // le geste démarre au 2e plan (au hook, le bras passerait flou devant)
  const shake = window01(f, KEY.secoue - 2, KEY.secoue + 4, KEY.non - 2, KEY.non + 2);
  const finger = window01(f, KEY.non - 3, KEY.non + 2, KEY.renforcez, KEY.renforcez + 4);
  const point = Math.max(hook, window01(f, KEY.renforcez - 2, KEY.renforcez + 5, KEY.regardent, KEY.regardent + 8), window01(f, KEY.fragile - 4, KEY.fragile + 4, KEY.ils, KEY.ils + 8));
  const smile = Math.max(window01(f, KEY.raison - 4, KEY.raison + 4, KEY.raison + 24, KEY.raison + 30), window01(f, KEY.fou - 6, KEY.fou + 2, KEY.parce + 10, KEY.parce + 20), window01(f, KEY.biais - 4, KEY.biais + 6, KEY.toi - 4, KEY.toi));
  const explain = window01(f, KEY.trous - 4, KEY.trous + 6, KEY.biais - 6, KEY.biais);
  const lookPlane = Math.max(window01(f, KEY.compte - 6, KEY.compte + 4, KEY.generaux - 2, KEY.generaux + 4), window01(f, KEY.biais - 6, KEY.biais + 6, KEY.toi - 4, KEY.toi));
  let rHand = v(0.24, 0.9, 0.12);
  let lHand = v(-0.24, 0.9, 0.12);
  rHand = rHand.lerp(reach(engWorld(f), WALD_AT, WALD_ROT, -1, 0.95), point);
  rHand = rHand.lerp(v(0.22, 1.62, 0.22), finger);
  lHand = lHand.lerp(v(-0.2 + 0.04 * Math.sin(f * 0.2), 1.12, 0.3), explain * (1 - point));
  return {
    lHand,
    rHand,
    lean: 0.03,
    headPitch: 0.03 + 0.2 * lookPlane + 0.08 * point,
    headYaw: 0.32 * Math.sin((f - KEY.secoue) * 0.55) * shake - 0.15 * point,
    headRoll: 0.05 * smile,
    gaze: [-0.25 * point, -0.35 * lookPlane - 0.2 * point],
    blink: blinkAt(f, 41),
    brows: 0.15 + 0.25 * finger - 0.1 * shake,
    smile: 0.15 + 0.7 * smile,
    mouthOpen: 0.25 * window01(f, KEY.non - 2, KEY.non + 2, KEY.non + 8, KEY.non + 12) + 0.12 * explain * Math.abs(Math.sin(f * 0.4)),
    breathe,
  };
};

/** Dans son fauteuil : il fait défiler son fil ; impressionné ; il fronce les sourcils ; pose le téléphone ; réfléchit. */
const poseHero = (f: number): { pose: PoseV2; phone: Vec3; phoneRot: Vec3; phoneOn: boolean } => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.09);
  const down = phoneDown(f);
  const lower = window01(f, KEY.personne - 4, KEY.personne + 8, KEY.alors - 4, KEY.alors);
  const wow = window01(f, KEY.seize - 4, KEY.seize + 2, KEY.milliers - 6, KEY.milliers);
  const frown = window01(f, KEY.milliers + 4, KEY.galerent - 4, KEY.alors - 4, KEY.alors + 4);
  const think = window01(f, KEY.ou - 6, KEY.ou + 4, 5000, 5001);
  const lookToy = window01(f, KEY.alors + 8, KEY.reussite - 4, KEY.ou - 4, KEY.ou + 4);
  const lookUp = window01(f, KEY.revenus - 10, KEY.revenus - 2, 5000, 5001);
  const scroll = Math.max(0, Math.sin(f * 0.45)) * (1 - lower) * (1 - down);
  let lHand = v(-0.065, 1.1 - 0.12 * lower, 0.3);
  let rHand = v(0.065, 1.1 - 0.12 * lower + 0.012 * scroll, 0.31);
  // Il pose le téléphone sur la table d'appoint (à sa gauche, à droite de l'image), puis la main gauche revient.
  rHand = rHand.lerp(v(0.44, 0.92, 0.14), window01(f, KEY.alors - 4, KEY.alors + 10, KEY.reussite, KEY.reussite + 10));
  lHand = lHand.lerp(v(-0.3, 0.88, 0.12), down);
  rHand = rHand.lerp(v(0.3, 0.88, 0.14), lerp(f, [KEY.reussite, KEY.reussite + 10], [0, 1]));
  rHand = rHand.lerp(v(0.06, 1.5, 0.2), think);
  const phone: Vec3 = down < 0.5 ? [(lHand.x + rHand.x) / 2, (lHand.y + rHand.y) / 2 + 0.05, (lHand.z + rHand.z) / 2 + 0.01] : [0, 0, 0];
  return {
    phone,
    phoneRot: [-2.15, 0, 0],
    phoneOn: down < 0.5,
    pose: {
      lHand,
      rHand,
      lFoot: v(-0.13, 0.42, 0.44),
      rFoot: v(0.13, 0.42, 0.46),
      lean: -0.08,
      headPitch: 0.3 * (1 - down) * (1 - lower) - 0.25 * lookUp + 0.1 * lookToy,
      headYaw: 0.45 * lookToy - 0.1 * think,
      headRoll: 0.08 * think,
      gaze: [0.4 * lookToy, -0.55 * (1 - down) * (1 - lower) + 0.6 * lookUp],
      blink: blinkAt(f, 13) * (1 - wow),
      brows: 0.85 * wow - 0.5 * frown + 0.3 * think,
      smile: 0.35 * wow - 0.3 * frown + 0.1 * think,
      mouthOpen: 0.28 * window01(f, KEY.million - 4, KEY.million + 2, KEY.partout, KEY.partout + 6),
      breathe,
    },
  };
};

/** Fin : debout, il salue puis montre les boutons. */
const poseCta = (f: number): PoseV2 => {
  const wave = window01(f, KEY.cta + 4, KEY.cta + 10, KEY.cta + 58, KEY.cta + 68);
  const point = window01(f, KEY.cta + 64, KEY.cta + 74, 9000, 9001);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  let lHand = v(-0.27, 0.86 + 0.01 * breathe, 0.06);
  let rHand = v(0.27, 0.86, 0.06);
  rHand = rHand.lerp(v(0.3 + 0.06 * Math.sin(f * 0.5), 1.58, 0.12), wave);
  rHand = rHand.lerp(v(0.18, 1.2, 0.42), point);
  lHand = lHand.lerp(v(-0.24, 0.93, -0.04), point);
  return { lHand, rHand, lean: 0.02, headPitch: 0.04, headYaw: 0.05 * Math.sin(f * 0.04), headRoll: 0.04, gaze: [0, 0.05], blink: blinkAt(f, 5), brows: 0.3, smile: 0.85, mouthOpen: 0, breathe };
};

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

const LOOK_GEN: LookV2 = { skin: '#efc39f', hair: '#d8d1c4', hoodie: '#77714a', pants: '#3f3c26', shoe: '#221d14', accent: '#f2b544' };
const LOOK_WALD: LookV2 = { skin: '#f0c4a0', hair: '#2a1d18', hoodie: '#9a8062', pants: '#3a2f25', shoe: '#2a2018', accent: '#c0392b' };
const LOOK_HERO: LookV2 = { skin: P.skin, hair: P.hair, hoodie: P.accent, pants: '#26305a', shoe: '#fbfaf7', accent: P.accent2 };

/** Cercle de fantômes autour de la survivante (« ceux qui ont disparu »). */
const GhostRing: React.FC<{ f: number; tex: THREE.Texture }> = ({ f, tex }) => {
  const o = ghostRing(f);
  if (o < 0.01) return null;
  return (
    <>
      {Array.from({ length: 5 }, (_, i) => {
        // Au-dessus de la table, entre les deux hommes (jamais devant leurs bustes).
        const a = (i / 5) * Math.PI * 2 + f * 0.012;
        const p: Vec3 = [PLANE_BASE[0] + Math.sin(a) * 0.4, PLANE_BASE[1] + 0.36 + 0.1 * Math.sin(i * 2.1 + f * 0.05), PLANE_BASE[2] + Math.cos(a) * 0.32];
        return (
          <group key={i} position={p} rotation={[0, a + Math.PI / 2, 0.15 * Math.sin(f * 0.07 + i)]} scale={0.42}>
            <Bomber f={f} ghost={o * (0.22 + 0.08 * hash(i))} tex={tex} />
          </group>
        );
      })}
    </>
  );
};
/** Fantômes au-dessus de lui, dans sa chambre. */
const RoomGhosts: React.FC<{ f: number; tex: THREE.Texture }> = ({ f, tex }) => {
  const o = roomGhosts(f);
  if (o < 0.01) return null;
  return (
    <>
      {[
        [-0.72, 1.72, -0.95],
        [-0.28, 1.9, -1.25],
        [0.34, 1.86, -1.15],
        [0.78, 1.68, -0.9],
      ].map((p, i) => (
        <group key={i} position={[p[0], p[1] + 0.04 * Math.sin(f * 0.06 + i), p[2]]} rotation={[0.1, 0.6 + i * 0.7 + f * 0.008, 0.1]} scale={0.55}>
          <Bomber f={f} ghost={o * 0.45} tex={tex} />
        </group>
      ))}
    </>
  );
};

export const Scene: React.FC = () => {
  const vf = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = warp(vf);
  const set = setAt(vf);
  const cyclo = useCyclo();
  const glowMat = useGlowMat();
  const dot = useDot();
  const mapTex = useMapTex();
  const room = set === 'room' ? 1 : 0;
  glowMat.uniforms.uColor.value.copy(col(P.halo, '#6b5cc9', room * 0.5));
  glowMat.uniforms.uOpacity.value = 0.8;
  const hero = poseHero(f);
  const blink = spotBlink(f);
  const toyOn = set === 'room';

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 200, position: [0, 1.5, 3] }} gl={{ antialias: true }} dpr={1} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[P.bg]} />
      <fog attach="fog" args={[P.bgTop, 9, 26]} />
      <mesh geometry={cyclo} material={glowMat} renderOrder={1} />
      <mesh geometry={cyclo} receiveShadow>
        <meshStandardMaterial color={hex(P.bg, '#2c3a78', 0.5)} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Éclairage de photo produit : softbox chaude, grand panneau de face, contre-jours bleutés */}
      <hemisphereLight args={['#5a6fc0', '#141a33', 0.75]} />
      <spotLight position={[-2.6, 4.6, 3.2]} angle={0.6} penumbra={1} intensity={70} distance={14} decay={1.6} color={P.key} target-position={[0, 1, 0]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.015} shadow-radius={8} />
      <rectAreaLight position={[1.8, 1.9, 2.8]} width={2.6} height={2.4} intensity={3.2} color={hex(P.fill, '#ffffff', 0.35)} onUpdate={(l) => l.lookAt(0, 1.2, 0)} />
      <spotLight position={[2.2, 2.6, -2.4]} angle={0.6} penumbra={1} intensity={28} distance={8} decay={1.6} color={P.rim} target-position={[0, 1.3, 0]} />
      <spotLight position={[-2.4, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={20} distance={8} decay={1.6} color={P.rim} target-position={[-0.5, 1.2, 0]} />
      <spotLight position={[0, 0.6, -1.4]} angle={0.75} penumbra={1} intensity={45} distance={10} decay={1.4} color={P.fill} target-position={[0, 2.4, -5.2]} />
      {/* Douce lumière de face sur les visages (à plus d'1 m : la peau ne brûle pas) */}
      <pointLight position={set === 'room' ? [0.15, 1.55, 0.9] : [0, 1.85, 0.6]} color="#ffd2b0" intensity={set === 'room' ? 1.6 : 2.2} distance={4} decay={2} />

      <Shadowed>
        {set === 'qg' ? (
          <>
            <MapTable tex={mapTex} />
            <PlaneOnStand f={f} vf={vf} tex={dot} />
            {SPOTS.map((p, i) => (
              <Spot key={i} at={p} hot={MISSING.includes(i) ? blink : 0} />
            ))}
            {RETURNED.map((i) => {
              const st = tokenState(i, f);
              return st.s ? <Token key={i} at={st.at} yaw={st.yaw} /> : null;
            })}
            <group position={GEN_AT} rotation={[0, GEN_ROT, 0]}>
              <ClayV2 position={[0, 0, 0]} pose={poseGeneral(f)} look={LOOK_GEN} noHair head={<><OfficerCap /><Mustache color="#d8d1c4" w={1.1} /></>} torso={<Medals />} />
            </group>
            <group position={WALD_AT} rotation={[0, WALD_ROT, 0]}>
              <ClayV2 position={[0, 0, 0]} pose={poseWald(f)} look={LOOK_WALD} head={<><Glasses /><Mustache color="#2a1d18" w={0.8} /></>} torso={<BowTie color="#c0392b" />} />
            </group>
          </>
        ) : null}
        {set === 'room' ? (
          <>
            <KenneyProp file="rugRounded.glb" size={2.1} position={[0, 0, -0.15]} recolor={{ carpet: '#2f3d7a', carpetDarker: '#26305a' }} />
            <Armchair />
            <KenneyProp file="sideTable.glb" size={0.78} position={SIDE_AT} rotationY={0} recolor={{ wood: '#f4ead8', _defaultMat: '#d9cdb5' }} />
            <KenneyProp file="lampSquareTable.glb" size={0.45} position={[SIDE_AT[0] + 0.16, 0.56, SIDE_AT[2] - 0.05]} recolor={{ lamp: '#fff1d6', metal: P.accent }} />
            <KenneyProp file="books.glb" size={0.22} position={[SIDE_AT[0] - 0.22, 0.56, SIDE_AT[2] - 0.04]} rotationY={0.4} />
            <KenneyProp file="pottedPlant.glb" size={1.0} position={[-0.85, 0, -0.75]} />
            <group position={HERO_SIT}>
              <ClayV2 position={[0, 0, 0]} pose={hero.pose} look={LOOK_HERO} />
              {hero.phoneOn ? <Phone at={hero.phone} rot={hero.phoneRot} /> : null}
            </group>
            {!hero.phoneOn ? <Phone at={[SIDE_AT[0] - 0.05, 0.567, SIDE_AT[2] + 0.06]} rot={[-Math.PI / 2, 0, 0.3]} /> : null}
            {toyOn ? (
              <>
                <mesh position={[TOY_AT[0], 0.566, TOY_AT[2]]}>
                  <cylinderGeometry args={[0.04, 0.045, 0.008, 24]} />
                  <meshStandardMaterial color="#c9a04a" metalness={0.8} roughness={0.3} />
                </mesh>
                <mesh position={[TOY_AT[0], 0.59, TOY_AT[2]]}>
                  <cylinderGeometry args={[0.004, 0.004, 0.05, 8]} />
                  <meshStandardMaterial color="#c9a04a" metalness={0.8} roughness={0.3} />
                </mesh>
                <group position={TOY_AT} rotation={[0, -0.7, 0.05]} scale={TOY_SCALE}>
                  <Bomber f={f} tex={dot} gold={window01(f, KEY.question - 4, KEY.question + 6, CTA_FROM - 6, CTA_FROM)} />
                </group>
              </>
            ) : null}
          </>
        ) : null}
        {set === 'cta' ? <ClayV2 position={A_CTA} rotY={0} pose={poseCta(f)} look={LOOK_HERO} /> : null}
        <Floaters f={f} vf={vf} dim={0.2 * room} />
      </Shadowed>

      {set === 'qg' ? (
        <>
          <PendantLamp tex={dot} />
          <pointLight position={[LAMP_AT[0], LAMP_AT[1] - 0.15, LAMP_AT[2]]} color="#ffc98a" intensity={4.4} distance={3.4} decay={2} />
          {MISSING.map((i) => {
            const g = ghostTokenState(i, f);
            return g.o > 0.01 ? <Token key={i} at={g.at} yaw={-Math.PI / 2} ghost={g.o * 0.55} /> : null;
          })}
          <GhostRing f={f} tex={dot} />
        </>
      ) : null}
      {set === 'room' ? (
        <>
          <pointLight position={[SIDE_AT[0] + 0.16, 0.95, SIDE_AT[2] - 0.05]} color="#ffb86b" intensity={1.6} distance={2.6} decay={2} />
          <RoomGhosts f={f} tex={dot} />
        </>
      ) : null}
      <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.45} far={2.2} resolution={1024} color="#000000" />
      <Effects eve={room * 0.6} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
