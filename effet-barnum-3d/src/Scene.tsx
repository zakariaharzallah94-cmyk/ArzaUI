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
import { Gold } from './props';
import {
  A_CTA,
  CATCH_T,
  CTA_HEAD,
  HEIGHT,
  HERO_AT,
  HERO_HEAD,
  KEY,
  MACHINE_AT,
  MACHINE_ROT,
  N1_AT,
  N2_AT,
  NEIGH_IN,
  P,
  POP_T,
  RAIN_N,
  SLOT_LOCAL,
  TICKET_H,
  TICKET_W,
  TICKET_WORDS,
  TOSS,
  WIDTH,
  Vec3,
  cameraVideo,
  heroRot,
  heroTicketLocal,
  lerp,
  neighRot,
  neighVisible,
  popAt,
  project,
  rainLaunch,
  setAt,
  shotAt,
  warp,
  window01,
} from './timeline';

RectAreaLightUniformsLib.init();

/*
 * « L'effet Barnum » — studio premium (Indigo Pop).
 * Une machine à portraits (dôme de verre, boule de cristal, enseigne à ampoules) fait jaillir un ticket ; le texte
 * est dans la texture 3D et ses mots s'allument avec la voix. Puis elle en crache des dizaines, tous identiques.
 */

const col = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(Math.max(t, 0), 1));
type V = THREE.Vector3;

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

const Glossy: React.FC<{ color: string; glow?: number }> = ({ color, glow = 0.2 }) => (
  <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} metalness={0.05} />
);

/** Formes « motion design » qui flottent : étoiles dorées et billes aux couleurs de la palette. */
const FLOAT_AT: Vec3[] = [
  [-1.75, 2.0, -1.6],
  [1.75, 2.45, -1.4],
  [1.6, 0.75, -0.6],
  [-1.95, 0.85, -0.7],
  [-1.2, 2.55, -2.2],
  [2.1, 1.5, -2.2],
];
/** Distance à l'écran (fraction de la largeur) entre un point projeté et la tête du voisin le plus proche. */
const nearNeighbour = (p: { x: number; y: number }, vf: number) => {
  if (!neighVisible(vf)) return 1;
  return Math.min(
    ...[N1_AT, N2_AT].map((a) => {
      const q = project([a[0], 1.64, a[2]], vf);
      return Math.hypot(p.x - q.x, p.y - q.y) / WIDTH;
    }),
  );
};
const Floaters: React.FC<{ f: number; vf: number }> = ({ f, vf }) => {
  const bob = (k: number) => 0.07 * Math.sin(f * 0.045 + k * 1.7);
  const pop = (k: number) => {
    const p = project(FLOAT_AT[k], vf);
    const x = p.x / WIDTH;
    const head = project(setAt(vf) === 'cta' ? CTA_HEAD : HERO_HEAD, vf);
    const nearHead = Math.hypot(p.x - head.x, p.y - head.y) / WIDTH;
    const clear =
      lerp(p.y / HEIGHT, [0.22, 0.3], [0, 1], null) *
      lerp(x, [0.05, 0.12], [0, 1], null) *
      lerp(x, [0.8, 0.86], [1, 0], null) *
      lerp(p.y / HEIGHT, [0.7, 0.76], [1, 0], null) *
      lerp(nearHead, [0.36, 0.44], [0, 1], null) *
      lerp(nearNeighbour(p, vf), [0.2, 0.28], [0, 1], null);
    return popAt(f, 2 + k * 4, 18) * clear;
  };
  const at = (k: number): Vec3 => [FLOAT_AT[k][0], FLOAT_AT[k][1] + bob(k), FLOAT_AT[k][2]];
  return (
    <>
      <mesh position={at(0)} rotation={[0.4, f * 0.02, 0.3]} scale={pop(0)}>
        <octahedronGeometry args={[0.11, 0]} />
        <Gold glow={0.5} />
      </mesh>
      <mesh position={at(1)} rotation={[0.9, f * 0.018, 0.4]} scale={pop(1)}>
        <octahedronGeometry args={[0.09, 0]} />
        <Gold glow={0.5} />
      </mesh>
      <mesh position={at(2)} scale={pop(2)}>
        <sphereGeometry args={[0.11, 32, 24]} />
        <Glossy color={P.accent3} />
      </mesh>
      <mesh position={at(3)} scale={pop(3)}>
        <sphereGeometry args={[0.07, 32, 24]} />
        <Glossy color={P.accent2} />
      </mesh>
      <mesh position={at(4)} rotation={[0.3, 0.5 + f * 0.012, 0.2]} scale={pop(4)}>
        <octahedronGeometry args={[0.1, 0]} />
        <Gold glow={0.5} />
      </mesh>
      <mesh position={at(5)} rotation={[0.6, f * 0.012, 0.3]} scale={pop(5)}>
        <boxGeometry args={[0.18, 0.18, 0.18]} />
        <Glossy color={P.accent} />
      </mesh>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le ticket : texte dessiné dans une texture (les mots s'allument, puis ondulent) */
/* -------------------------------------------------------------------------- */

const FONT = 'Outfit, Inter, sans-serif';
const TW = 896;
const TH = 1232;
const INK = '#1a1248';
const LINES: string[][] = [['TU', 'VEUX'], ["QU'ON", "T'AIME…"], ['MAIS', 'TU'], ['DOUTES'], ['DE', 'TOI.']];

type TicketLook = { hi: number[]; wave: number; t: number; hiA?: number };
const drawTicket = (ctx: CanvasRenderingContext2D, look: TicketLook) => {
  // papier crème, cadre doré, petites étoiles
  const g = ctx.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, '#fff9ee');
  g.addColorStop(1, '#f6e8cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TW, TH);
  ctx.strokeStyle = '#d99a2b';
  ctx.lineWidth = 22;
  ctx.strokeRect(26, 26, TW - 52, TH - 52);
  ctx.lineWidth = 5;
  ctx.strokeRect(54, 54, TW - 108, TH - 108);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4b37d6';
  ctx.font = `900 74px ${FONT}`;
  ctx.fillText('✦ TON PORTRAIT ✦', TW / 2, 150);
  ctx.fillStyle = '#8a6a2a';
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText('100 % PERSONNALISÉ', TW / 2, 214);
  ctx.fillStyle = '#d99a2b';
  ctx.fillRect(TW / 2 - 230, 262, 460, 6);
  // texte principal : une taille commune qui tient dans la largeur
  let size = 132;
  ctx.font = `900 ${size}px ${FONT}`;
  const maxW = Math.max(...LINES.map((l) => ctx.measureText(l.join(' ')).width));
  if (maxW > TW - 150) size = Math.floor((size * (TW - 150)) / maxW);
  ctx.font = `900 ${size}px ${FONT}`;
  const lh = size * 1.08;
  const y0 = 300 + (TH - 300 - 150 - lh * LINES.length) / 2 + lh / 2;
  let k = 0;
  LINES.forEach((line, li) => {
    const space = ctx.measureText(' ').width;
    const widths = line.map((w) => ctx.measureText(w).width);
    const total = widths.reduce((a, b) => a + b, 0) + space * (line.length - 1);
    let x = TW / 2 - total / 2;
    const y = y0 + li * lh;
    line.forEach((w, wi) => {
      const h = look.hi[k] ?? 0;
      if (h > 0.01) {
        // surligneur jaune qui balaie le mot de gauche à droite
        ctx.fillStyle = '#ffc21f';
        const pad = size * 0.08;
        ctx.globalAlpha = look.hiA ?? 1;
        ctx.beginPath();
        ctx.roundRect(x - pad, y - size * 0.46, (widths[wi] + 2 * pad) * h, size * 0.92, size * 0.16);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = INK;
      if (look.wave > 0.001) {
        // texte « vague » : chaque lettre ondule
        let lx = x;
        ctx.textAlign = 'left';
        for (const ch of w) {
          const cw = ctx.measureText(ch).width;
          const dy = look.wave * size * 0.16 * Math.sin(lx * 0.022 + look.t * 0.42 + li * 1.3);
          const dx = look.wave * size * 0.04 * Math.sin(lx * 0.05 + look.t * 0.3);
          ctx.fillText(ch, lx + dx, y + dy);
          lx += cw;
        }
        ctx.textAlign = 'center';
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(w, x, y);
        ctx.textAlign = 'center';
      }
      x += widths[wi] + space;
      k++;
    });
  });
  ctx.fillStyle = '#d99a2b';
  ctx.font = `900 46px ${FONT}`;
  ctx.fillText('★  ★  ★', TW / 2, TH - 120);
};

const makeTex = () => {
  const c = document.createElement('canvas');
  c.width = TW;
  c.height = TH;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { c, t };
};

/** Ticket imprimé, sans surligneur (les tickets de la pluie, ceux des voisins). */
const usePlainTicket = () =>
  useMemo(() => {
    const { c, t } = makeTex();
    drawTicket(c.getContext('2d')!, { hi: [], wave: 0, t: 0 });
    t.needsUpdate = true;
    return t;
  }, []);

/** Ticket du héros : redessiné à chaque image (mots qui s'allument avec la voix, texte qui ondule sur « vagues »). */
const useLiveTicket = (f: number) => {
  const tex = useMemo(() => makeTex(), []);
  const fade = 1 - lerp(f, [KEY.toi + 24, KEY.toi + 36], [0, 1]);
  const hi = TICKET_WORDS.map((wf) => lerp(f, [wf - 1, wf + 4], [0, 1]));
  const wave = lerp(f, [KEY.vagues - 8, KEY.vagues + 2], [0, 1]) * (1 - lerp(f, [KEY.collent + 6, KEY.collent + 16], [0, 1]));
  drawTicket(tex.c.getContext('2d')!, { hi, wave, t: f, hiA: fade });
  tex.t.needsUpdate = true;
  return tex.t;
};

const PaperEdge: React.FC<{ attach: string; lite?: boolean }> = ({ attach, lite }) =>
  lite ? <meshLambertMaterial attach={attach} color="#f3dfb8" /> : <meshStandardMaterial attach={attach} color="#f3dfb8" roughness={0.8} />;
/** Ticket : carton fin, le même texte des deux côtés (lisible de face comme de dos). Centre à l'origine, face +z.
 * Papier mat assombri (tint) : sous le projecteur doré et la lumière de face, un papier blanc « brûle » et le texte se délave.
 * lite : matière Lambert (sans le calcul du panneau RectAreaLight) pour les tickets qui tourbillonnent : vus par la tranche,
 * le calcul « standard » peut sortir un pixel NaN que le bloom étale sur toute l'image (images noires, 04/12). */
const Ticket: React.FC<{ tex: THREE.Texture; light?: number; tint?: string; lite?: boolean }> = ({ tex, light = 0.06, tint = '#d2c9bc', lite }) => (
  <mesh castShadow>
    <boxGeometry args={[TICKET_W, TICKET_H, 0.005]} />
    <PaperEdge attach="material-0" lite={lite} />
    <PaperEdge attach="material-1" lite={lite} />
    <PaperEdge attach="material-2" lite={lite} />
    <PaperEdge attach="material-3" lite={lite} />
    {lite ? (
      <>
        <meshLambertMaterial attach="material-4" color={tint} map={tex} emissive="#ffd29a" emissiveMap={tex} emissiveIntensity={light} />
        <meshLambertMaterial attach="material-5" color={tint} map={tex} emissive="#ffd29a" emissiveMap={tex} emissiveIntensity={light} />
      </>
    ) : (
      <>
        <meshStandardMaterial attach="material-4" color={tint} map={tex} roughness={0.85} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={light} />
        <meshStandardMaterial attach="material-5" color={tint} map={tex} roughness={0.85} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={light} />
      </>
    )}
  </mesh>
);

/* -------------------------------------------------------------------------- */
/*  La machine à portraits                                                       */
/* -------------------------------------------------------------------------- */

const useSignTex = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 600;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#2a1f8a');
    g.addColorStop(1, '#1a1460');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 600);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd84d';
    ctx.font = `900 150px ${FONT}`;
    ctx.fillText('TON', 512, 170);
    ctx.font = `900 170px ${FONT}`;
    ctx.fillText('PORTRAIT', 512, 330);
    ctx.fillStyle = '#5ff2c8';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('✦ 100 % PERSONNALISÉ ✦', 512, 480);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

const BULBS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let k = 0; k < 6; k++) out.push([-0.27 + (k * 0.54) / 5, 0.8]);
  for (let k = 0; k < 6; k++) out.push([0.27 - (k * 0.54) / 5, 0.38]);
  out.push([-0.31, 0.59], [0.31, 0.59]);
  return out;
})();

/** Repère : sol à y = 0, face avant vers +z. La fente est sur la corniche (y = 0,99), devant le dôme. */
const Machine: React.FC<{ f: number; sign: THREE.Texture; burst: number }> = ({ f, sign, burst }) => {
  const swirl = 0.5 + 0.5 * Math.sin(f * 0.07);
  const ball = col('#b48cff', '#5ff2c8', swirl);
  return (
    <group>
      {/* socle */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.44, 0.46, 0.08, 48]} />
        {/* pas de vernis (clearcoat) ici : vu d'en haut, le bord du socle sortait un pixel NaN que le bloom étalait (images noires) */}
        <meshStandardMaterial color="#1d1660" roughness={0.45} />
      </mesh>
      {/* caisson */}
      <RoundedBox args={[0.72, 0.9, 0.5]} radius={0.06} smoothness={4} position={[0, 0.53, 0]}>
        <meshPhysicalMaterial color="#3b2cc0" roughness={0.3} clearcoat={1} clearcoatRoughness={0.1} />
      </RoundedBox>
      {/* enseigne lumineuse + cadre doré */}
      <mesh position={[0, 0.59, 0.257]}>
        <planeGeometry args={[0.56, 0.33]} />
        <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.59, 0.251]}>
        <boxGeometry args={[0.6, 0.37, 0.004]} />
        <Gold glow={0.2} />
      </mesh>
      {/* ampoules qui chenillent */}
      {BULBS.map(([x, y], k) => {
        const on = ((Math.floor(f / 3) + k) % 4) < 2 ? 1 : 0.25;
        return (
          <mesh key={k} position={[x, y, 0.262]}>
            <sphereGeometry args={[0.018, 14, 10]} />
            <meshStandardMaterial color="#fff1c2" emissive="#ffcf5c" emissiveIntensity={1.6 * on + 1.2 * burst} toneMapped={false} />
          </mesh>
        );
      })}
      {/* corniche dorée et fente */}
      <mesh position={[0, 0.985, 0]}>
        <boxGeometry args={[0.78, 0.05, 0.56]} />
        <Gold glow={0.14} />
      </mesh>
      <mesh position={[SLOT_LOCAL[0], 1.012, SLOT_LOCAL[2]]}>
        <boxGeometry args={[0.38, 0.012, 0.05]} />
        <meshStandardMaterial color="#120d3a" roughness={0.6} />
      </mesh>
      {/* dôme de verre et boule de cristal */}
      <mesh position={[0, 1.13, -0.1]}>
        <sphereGeometry args={[0.115, 48, 32]} />
        <meshPhysicalMaterial color={ball} emissive={ball} emissiveIntensity={1.1 + 0.8 * burst} roughness={0.16} clearcoat={1} clearcoatRoughness={0.16} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.01, -0.1]}>
        <cylinderGeometry args={[0.08, 0.11, 0.05, 32]} />
        <Gold glow={0.2} />
      </mesh>
      <mesh position={[0, 1.01, -0.1]}>
        <sphereGeometry args={[0.2, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#cfe8ff" transparent opacity={0.18} roughness={0.12} clearcoat={1} clearcoatRoughness={0.14} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.01, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.012, 10, 64]} />
        <Gold glow={0.2} />
      </mesh>
      <mesh position={[0, 1.23, -0.1]}>
        <sphereGeometry args={[0.022, 16, 12]} />
        <Gold glow={0.3} />
      </mesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Trajectoires des tickets                                                    */
/* -------------------------------------------------------------------------- */

/** Repère → monde (rotation autour de Y). */
const toWorld = (p: V | Vec3, at: Vec3, rot: number): Vec3 => {
  const [x, y, z] = Array.isArray(p) ? p : [p.x, p.y, p.z];
  return [at[0] + x * Math.cos(rot) + z * Math.sin(rot), at[1] + y, at[2] - x * Math.sin(rot) + z * Math.cos(rot)];
};
/** Ticket qui sort de la fente (h = −1 : dedans, 1 : posé sur la fente). */
const slotTicket = (h: number): Vec3 => toWorld([SLOT_LOCAL[0], SLOT_LOCAL[1] + (TICKET_H / 2) * h, SLOT_LOCAL[2]], MACHINE_AT, MACHINE_ROT);

type Pose6 = { pos: Vec3; rot: [number, number, number] };

/** Le ticket du héros : jaillit de la fente (déjà à moitié sorti à la 1re image), vole jusque dans ses mains. */
const heroTicket = (f: number): Pose6 => {
  const rot = heroRot(f);
  const held = heroTicketLocal(f);
  const inHand: Pose6 = { pos: toWorld(held.p, HERO_AT, rot), rot: [held.tilt, rot, 0] };
  if (f >= CATCH_T) return inHand;
  const out = slotTicket(lerp(f, [0, POP_T], [0.15, 1], (t) => 1 - (1 - t) * (1 - t)));
  if (f < POP_T) return { pos: out, rot: [0, MACHINE_ROT, 0] };
  const u = (f - POP_T) / (CATCH_T - POP_T);
  const e = u * u * (3 - 2 * u);
  const arc = 0.42 * Math.sin(Math.PI * u);
  const tgt = toWorld(heroTicketLocal(CATCH_T).p, HERO_AT, heroRot(CATCH_T));
  return {
    pos: [out[0] + (tgt[0] - out[0]) * e, out[1] + (tgt[1] - out[1]) * e + arc, out[2] + (tgt[2] - out[2]) * e],
    rot: [held.tilt * e + 0.5 * Math.sin(Math.PI * u), MACHINE_ROT + (rot - MACHINE_ROT) * e, 0.25 * Math.sin(Math.PI * u)],
  };
};

/** Pluie de tickets : lancés de la fente vers le haut et vers l'arrière, ils retombent à plat derrière les personnages. */
const G = 9.8;
const rainTicket = (i: number, f: number): Pose6 | null => {
  const t0 = rainLaunch(i);
  if (f < t0) return null;
  const h1 = (k: number) => {
    let x = Math.imul(i * 7919 + k * 104729, 0x9e3779b1) >>> 0;
    x ^= x >>> 15;
    x = Math.imul(x, 0x85ebca6b) >>> 0;
    x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
  };
  const start = slotTicket(0.9);
  const vy = 3.4 + 1.1 * h1(1);
  const ang = -Math.PI * 0.95 + Math.PI * 0.9 * h1(2); // vers l'arrière et les côtés (jamais vers la caméra)
  const sp = 0.7 + 1.1 * h1(3);
  const vx = Math.cos(ang) * sp;
  const vz = Math.sin(ang) * sp * 0.85 - 0.15;
  const y0 = start[1];
  const tLand = (vy + Math.sqrt(vy * vy + 2 * G * (y0 - 0.006))) / G;
  const t = Math.min((f - t0) / 30, tLand);
  const flat = lerp(t / tLand, [0.72, 1], [0, 1]);
  const spin = 6 + 8 * h1(4);
  const yaw = h1(5) * Math.PI * 2;
  return {
    pos: [start[0] + vx * t, y0 + vy * t - 0.5 * G * t * t, start[2] + vz * t],
    rot: [(1 - flat) * spin * t * (h1(6) > 0.5 ? 1 : -1) + flat * -Math.PI / 2, yaw + (1 - flat) * 3 * t, (1 - flat) * 2.4 * t],
  };
};

/* -------------------------------------------------------------------------- */
/*  Poses                                                                       */
/* -------------------------------------------------------------------------- */

const blinkAt = (f: number, seed: number) => {
  const t = (Math.floor(f) + seed) % 72;
  return t < 4 ? Math.sin((t / 4) * Math.PI) : 0;
};
const nod = (f: number, at: number, len = 14) => (f >= at && f < at + len ? 0.12 * Math.sin(((f - at) / len) * Math.PI * 2) : 0);

/**
 * Le héros : guette la machine, attrape le ticket au vol, le lit (ébloui), main sur le cœur ; surpris par la pluie
 * de tickets ; écoute ; regard entendu ; le texte ondule ; paume levée (« avant d'y croire ») ; se tapote la tempe ;
 * se tourne vers son voisin et compare.
 */
const poseHero = (f: number): PoseV2 => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  const T = heroTicketLocal(f);
  const tp = v(...T.p);
  const reading = 1 - lerp(f, [KEY.toi + 2, KEY.toi + 12], [0, 1]);
  const catching = lerp(f, [POP_T - 2, CATCH_T], [0, 1]);
  const wow = window01(f, KEY.parfait - 4, KEY.parfait + 4, KEY.toi - 2, KEY.toi + 4);
  const heart = window01(f, KEY.toi, KEY.toi + 8, KEY.normal - 4, KEY.normal + 2);
  const surprise = window01(f, KEY.normal - 2, KEY.normal + 4, KEY.c3 - 6, KEY.c3);
  const lookL = window01(f, NEIGH_IN + 2, NEIGH_IN + 8, NEIGH_IN + 14, NEIGH_IN + 20);
  const lookR = window01(f, NEIGH_IN + 16, NEIGH_IN + 22, KEY.c3 - 4, KEY.c3 + 2);
  const knowing = window01(f, KEY.barnum - 10, KEY.barnum, KEY.c5 - 4, KEY.c5 + 4);
  const doubt = window01(f, KEY.vagues - 6, KEY.vagues + 2, KEY.collent + 2, KEY.collent + 10);
  const stop = window01(f, KEY.c6 - 2, KEY.c6 + 6, KEY.demande - 6, KEY.demande - 1);
  const tap = window01(f, KEY.demande - 4, KEY.demande + 4, KEY.aussi - 4, KEY.aussi + 4);
  const show = window01(f, KEY.aussi + 2, KEY.aussi + 12, 99998, 99999);
  const amused = window01(f, KEY.voisin - 4, KEY.voisin + 6, 99998, 99999);
  // mains : le ticket à deux mains pour lire, puis tenu de la main gauche
  const lRead = tp.clone().add(v(-0.15, -0.09, -0.02));
  const rRead = tp.clone().add(v(0.15, -0.09, -0.02));
  const lHold = tp.clone().add(v(0, -0.2, -0.02));
  let lHand = lRead.clone().lerp(lHold, 1 - reading);
  let rHand = rRead.clone().lerp(v(0.27, 0.86 + 0.01 * breathe, 0.06), 1 - reading);
  if (f < CATCH_T) {
    // avant d'attraper : les mains se tendent vers le ticket qui arrive
    const wait = v(0.26, 1.02, 0.2);
    lHand = v(-0.2, 1.0, 0.24).lerp(lRead, catching);
    rHand = wait.lerp(rRead, catching);
  }
  rHand = rHand.lerp(v(-0.07, 1.25, 0.2), heart); // main sur le cœur (paume ouverte)
  rHand = rHand.lerp(v(0.26, 1.43, 0.44), stop); // paume levée : « stop »
  rHand = rHand.lerp(v(0.18, 1.69 + 0.016 * Math.sin(f * 0.9), 0.12), tap); // se tapote la tempe
  rHand = rHand.lerp(v(0.27, 0.86 + 0.01 * breathe, 0.06), show);
  const upAtMachine = 1 - catching;
  return {
    lHand,
    rHand,
    rOpen: Math.max(heart, stop, 0.6 * (1 - catching) * (f < CATCH_T ? 1 : 0)),
    lOpen: f < CATCH_T ? 0.6 * (1 - catching) : 0,
    lean: 0.02 + 0.03 * wow - 0.03 * surprise,
    headPitch: -0.06 * upAtMachine + 0.2 * reading * (f >= CATCH_T ? 1 : 0) - 0.12 * surprise + 0.24 * doubt + 0.03 * stop + nod(f, KEY.meme - 2) + nod(f, KEY.plus) + nod(f, KEY.plus + 14),
    headYaw: 0.32 * upAtMachine - 0.45 * lookL + 0.4 * lookR + 0.25 * surprise - 0.1 * knowing + 0.12 * tap + 0.15 * amused,
    headRoll: 0.08 * wow + 0.1 * heart - 0.08 * knowing + 0.06 * doubt,
    gaze: [0.35 * upAtMachine - 0.5 * lookL + 0.45 * lookR + 0.2 * surprise, 0.25 * upAtMachine - 0.35 * reading * (f >= CATCH_T ? 1 : 0) + 0.3 * surprise - 0.3 * doubt],
    blink: Math.max(blinkAt(f, 11) * (1 - wow), 0.55 * heart),
    brows: 0.6 * wow + 0.2 * heart + 0.9 * surprise + 0.5 * knowing - 0.6 * doubt + 0.2 * stop + 0.55 * tap + 0.3 * amused,
    smile: 0.3 + 0.55 * wow + 0.5 * heart - 0.55 * surprise + 0.25 * knowing - 0.6 * doubt + 0.1 * stop + 0.2 * tap + 0.5 * amused,
    mouthOpen: 0.18 * wow + 0.3 * surprise + 0.12 * amused,
    breathe,
  };
};

/** Les voisins : ils montrent leur ticket (le même), hochent la tête ; le voisin de droite se tourne vers le héros. */
const poseNeighbour = (k: 1 | 2, f: number): PoseV2 => {
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1 + k);
  const show = window01(f, KEY.aussi + 2, KEY.aussi + 12, 99998, 99999) * (k === 2 ? 1 : 0);
  const tc = v(0, 1.18, 0.36).lerp(v(-0.12, 1.42, 0.42), show);
  return {
    lHand: tc.clone().add(v(-0.15, -0.1, -0.02)),
    rHand: tc.clone().add(v(0.15, -0.1, -0.02)),
    lean: 0.02,
    headPitch: 0.1 + nod(f, KEY.meme - 2 + k * 2) + nod(f, KEY.plus + k * 3) + nod(f, KEY.plus + 14 + k * 3),
    headYaw: (k === 1 ? 0.18 : -0.2) * Math.sin(f * 0.03 + k),
    headRoll: 0.06 * (k === 1 ? 1 : -1),
    gaze: [0, -0.1],
    blink: blinkAt(f, 23 * k),
    brows: 0.45,
    smile: 0.8,
    mouthOpen: 0.1,
    breathe,
  };
};
const neighTicketLocal = (k: 1 | 2, f: number): Vec3 => {
  const show = window01(f, KEY.aussi + 2, KEY.aussi + 12, 99998, 99999) * (k === 2 ? 1 : 0);
  return [0 - 0.12 * show, 1.18 + 0.24 * show, 0.36 + 0.06 * show];
};

/** Fin : debout, face à nous, son ticket contre la poitrine ; il salue (main ouverte), montre les boutons. */
const poseCta = (f: number): PoseV2 => {
  const wave = window01(f, KEY.cta + 2, KEY.cta + 8, KEY.cta + 40, KEY.cta + 48);
  const point = window01(f, KEY.cta + 44, KEY.cta + 54, 9000, 9001);
  const look = window01(f, TOSS - 4, TOSS + 2, 9000, 9001);
  const breathe = 0.5 + 0.5 * Math.sin(f * 0.1);
  let rHand = v(0.27, 0.86 + 0.01 * breathe, 0.06);
  rHand = rHand.lerp(v(0.34 + 0.06 * Math.sin(f * 0.5), 1.6, 0.14), wave);
  rHand = rHand.lerp(v(0.16, 1.2, 0.42), point);
  return {
    lHand: v(-0.24, 1.0, 0.32),
    rHand,
    rOpen: Math.max(wave, 0.7 * point),
    lean: 0.02,
    headPitch: 0.04 - 0.08 * look,
    headYaw: 0.05 * Math.sin(f * 0.04) + 0.25 * look,
    headRoll: 0.04,
    gaze: [0.3 * look, 0.05 + 0.2 * look],
    blink: blinkAt(f, 5),
    brows: 0.35 + 0.3 * look,
    smile: 0.85,
    mouthOpen: 0.1 * look,
    breathe,
  };
};
const CTA_TICKET: Vec3 = [-0.24, 1.2, 0.34];

/* -------------------------------------------------------------------------- */
/*  La scène                                                                    */
/* -------------------------------------------------------------------------- */

const LOOK_HERO: LookV2 = { skin: P.skin, hair: P.hair, hoodie: '#5ff2c8', pants: '#26305a', shoe: '#fbfaf7', accent: '#ffd166' };
const LOOK_N1: LookV2 = { skin: '#e2ab84', hair: '#2a1c14', hoodie: '#ff7a6b', pants: '#2c2f55', shoe: '#fbfaf7', accent: '#ffd166' };
const LOOK_N2: LookV2 = { skin: '#f6d2b4', hair: '#b8642a', hoodie: '#ffd166', pants: '#3a2f6e', shoe: '#fbfaf7', accent: '#5ff2c8' };

export const Scene: React.FC = () => {
  const vf = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = warp(vf);
  const cta = setAt(vf) === 'cta';
  const cyclo = useCyclo();
  const glowMat = useGlowMat();
  const sign = useSignTex();
  const plain = usePlainTicket();
  const live = useLiveTicket(f);

  // lumières d'histoire : projecteur doré sur lui (« c'est moi ! »), coupé quand on apprend que c'est le même pour tous
  const special = (1 - lerp(f, [KEY.normal - 2, KEY.normal + 8], [0, 1])) * (cta ? 0 : 1);
  const burst = window01(f, KEY.normal - 3, KEY.normal + 1, KEY.meme, KEY.meme + 12) * (cta ? 0 : 1);
  const mint = window01(f, KEY.c6 - 4, KEY.c6 + 8, 99998, 99999) * (cta ? 0 : 1);
  const halo = col(P.halo, '#ffd27a', 0.3 * special).lerp(new THREE.Color('#7ff5d6'), 0.25 * mint);
  glowMat.uniforms.uColor.value.copy(halo);
  glowMat.uniforms.uOpacity.value = 0.8;

  const hero = heroTicket(f);
  const slotDim = 1 - 0.75 * Math.max(1 - lerp(f, [POP_T, POP_T + 8], [0, 1]), cta ? window01(f, TOSS - 2, TOSS, TOSS + 12, TOSS + 20) : 0);
  const insert = !cta && (shotAt(vf).id === 'ticket' || shotAt(vf).id === 'vague');
  const ctaPop = cta && f >= TOSS ? slotTicket(lerp(f, [TOSS, TOSS + 10], [-1, 0.2], (t) => 1 - (1 - t) * (1 - t))) : null;
  const nIn = (k: number) => popAt(f, NEIGH_IN + (k - 1) * 3, 16);
  const showN = neighVisible(vf);

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 200, position: [0, 1.5, 3] }} gl={{ antialias: true }} dpr={1} shadows>
      <CameraRig cam={cameraVideo} />
      <color attach="background" args={[P.bg]} />
      <fog attach="fog" args={[P.bgTop, 9, 26]} />
      <mesh geometry={cyclo} material={glowMat} renderOrder={1} />
      <mesh geometry={cyclo} receiveShadow>
        <meshStandardMaterial color={P.bg} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Éclairage de photo produit : softbox chaude, grand panneau de face, contre-jours */}
      <hemisphereLight args={['#8a7cff', '#1d1660', 0.8]} />
      <spotLight position={[-2.6, 4.6, 3.2]} angle={0.6} penumbra={1} intensity={70} distance={14} decay={1.6} color={P.key} target-position={[0, 1, 0]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.015} shadow-radius={8} />
      <rectAreaLight position={[1.8, 1.9, 2.8]} width={2.6} height={2.4} intensity={3.0} color={P.fill} onUpdate={(l) => l.lookAt(0, 1.2, 0)} />
      <spotLight position={[2.4, 2.8, -2.2]} angle={0.6} penumbra={1} intensity={30} distance={8} decay={1.6} color={P.rim} target-position={[0.6, 1.3, -0.5]} />
      <spotLight position={[-2.4, 2.2, -2.2]} angle={0.6} penumbra={1} intensity={20} distance={8} decay={1.6} color={P.rim} target-position={[-0.6, 1.2, 0]} />
      <spotLight position={[0, 0.6, -1.4]} angle={0.75} penumbra={1} intensity={45} distance={10} decay={1.4} color={P.fill} target-position={[0, 2.4, -5.2]} />
      {/* projecteur doré « rien que pour toi » (hook), coupé sur « Normal » */}
      <spotLight position={[HERO_AT[0] - 0.4, 4.2, HERO_AT[2] + 1.2]} angle={0.32} penumbra={0.9} intensity={38 * special} distance={8} decay={1.5} color="#ffc66b" target-position={[HERO_AT[0], 1.1, HERO_AT[2]]} />
      {/* la boule de cristal éclaire la machine (plus fort quand elle crache les tickets) */}
      <pointLight position={toWorld([0, 1.2, 0.25], MACHINE_AT, MACHINE_ROT)} color="#b48cff" intensity={(1.4 + 3 * burst) * slotDim} distance={2.2} decay={2} />
      {/* douce lumière de face (de l'autre côté du héros : le ticket ne renvoie pas un reflet blanc) */}
      <pointLight position={cta ? [A_CTA[0] - 0.4, 1.85, A_CTA[2] + 1.0] : [HERO_AT[0] - 0.55, 1.8, HERO_AT[2] + 0.9]} color="#ffd2b0" intensity={cta ? 1.3 : 1.8} distance={4} decay={2} />

      <Shadowed>
        <group position={MACHINE_AT} rotation={[0, MACHINE_ROT, 0]}>
          <Machine f={f} sign={sign} burst={burst} />
        </group>
        {!cta ? (
          <>
            <group position={HERO_AT} rotation={[0, heroRot(f), 0]}>
              <ClayV2 position={[0, 0, 0]} pose={poseHero(f)} look={LOOK_HERO} />
            </group>
            {showN
              ? ([1, 2] as const).map((k) => {
                  const at = k === 1 ? N1_AT : N2_AT;
                  const r = neighRot(k, f);
                  const s = nIn(k);
                  const tl = neighTicketLocal(k, f);
                  return (
                    <group key={k} position={at} rotation={[0, r, 0]} scale={Math.max(s, 0.001)}>
                      <ClayV2 position={[0, 0, 0]} pose={poseNeighbour(k, f)} look={k === 1 ? LOOK_N1 : LOOK_N2} />
                      <group position={tl} rotation={[-0.12, 0, 0]}>
                        <Ticket tex={plain} />
                      </group>
                    </group>
                  );
                })
              : null}
          </>
        ) : (
          <ClayV2 position={A_CTA} rotY={0} pose={poseCta(f)} look={LOOK_HERO} />
        )}
        {/* le ticket du héros */}
        <group position={cta ? toWorld(CTA_TICKET, A_CTA, 0) : hero.pos} rotation={cta ? [-0.16, 0, 0] : hero.rot}>
          <Ticket tex={live} light={insert ? 0.02 : 0.05} tint={insert ? '#a99f93' : '#cdc4b7'} />
        </group>
        {/* la pluie de tickets identiques (ils restent au sol) */}
        {Array.from({ length: RAIN_N }, (_, i) => {
          const r = rainTicket(i, f);
          return r ? (
            <group key={i} position={r.pos} rotation={r.rot}>
              <Ticket tex={plain} light={0.16} lite tint="#e2cfb4" />
            </group>
          ) : null;
        })}
        {/* fin : la machine refait jaillir un ticket (boucle avec l'ouverture) */}
        {ctaPop ? (
          <group position={ctaPop} rotation={[0, MACHINE_ROT, 0]}>
            <Ticket tex={plain} />
          </group>
        ) : null}
        <Floaters f={f} vf={vf} />
      </Shadowed>

      <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.45} far={2.2} resolution={1024} color="#000000" />
      <Effects eve={0.3} />
      <WaitForEffects />
    </ThreeCanvas>
  );
};
