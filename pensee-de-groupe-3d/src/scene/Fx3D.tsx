import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import { continueRender, delayRender, random, staticFile } from 'remotion';
import { cameraAt, lerpClamp } from '../timeline';

export const FONT_BLACK = staticFile('Montserrat-Black.woff');
export const FONT_BOLD = staticFile('Montserrat-Bold.woff');
export const CYAN = '#19e6ff';
export const RED = '#ff3b30';
export const YELLOW = '#f5c542';

/* -------------------------------------------------------------------------- */
/*  Text de drei, rendu déterministe                                           */
/* -------------------------------------------------------------------------- */

/*
 * <Text> (troika) calcule ses glyphes en asynchrone. Pour Remotion, on bloque
 * l'image (delayRender) tant que le texte n'est pas prêt, puis on relance un
 * rendu WebGL avant de libérer l'image.
 */
type SyncTextProps = React.ComponentProps<typeof Text> & { children: string };

type TroikaMesh = THREE.Mesh & { _isSyncing?: boolean; _needsSync?: boolean; textRenderInfo?: unknown; sync: () => void };

export const SyncText: React.FC<SyncTextProps> = ({ children, font = FONT_BLACK, ...rest }) => {
  const advance = useThree((s) => s.advance);
  const mesh = useRef<TroikaMesh | null>(null);
  const key = `${children}|${font}|${rest.fontSize}|${rest.maxWidth}|${rest.letterSpacing}`;

  /*
   * On écoute l'événement « synccomplete » de troika plutôt que le onSync de
   * drei : un rendu lancé avant cet effet peut démarrer la synchro sans
   * callback, et onSync ne serait alors jamais appelé.
   */
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const ready = () => !m._isSyncing && !m._needsSync && !!m.textRenderInfo;
    if (ready()) return;
    const h = delayRender(`Texte 3D « ${children} »`, { timeoutInMilliseconds: 120000 });
    let done = false;
    const finish = () => {
      if (done || !ready()) return;
      done = true;
      m.removeEventListener('synccomplete' as never, finish);
      advance(performance.now());
      continueRender(h);
    };
    m.addEventListener('synccomplete' as never, finish);
    if (m._needsSync && !m._isSyncing) m.sync();
    return () => {
      if (!done) {
        done = true;
        m.removeEventListener('synccomplete' as never, finish);
        continueRender(h);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Text ref={mesh as any} font={font} anchorX="center" anchorY="middle" {...rest}>
      {children}
    </Text>
  );
};

/*
 * Billboard piloté par la frame : le <Billboard> de drei s'oriente dans un
 * useFrame, qui ne tourne pas pendant un rendu Remotion. Ici on copie
 * l'orientation de la caméra calculée pour cette image.
 */
export const FaceCamera: React.FC<{ frame: number; position: [number, number, number]; scale?: number; children: React.ReactNode }> = ({
  frame,
  position,
  scale = 1,
  children,
}) => {
  const { pos, target } = cameraAt(frame);
  const q = useMemo(() => {
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...pos), new THREE.Vector3(...target), new THREE.Vector3(0, 1, 0));
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }, [pos[0], pos[1], pos[2], target[0], target[1], target[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={position} quaternion={q} scale={scale} visible={scale > 0.001}>
      {children}
    </group>
  );
};

const Glow: React.FC<{ color: string; intensity?: number; opacity?: number }> = ({ color, intensity = 2.2, opacity = 1 }) => (
  <meshStandardMaterial
    color={color}
    emissive={color}
    emissiveIntensity={intensity}
    toneMapped={false}
    transparent={opacity < 1}
    opacity={opacity}
  />
);

/* -------------------------------------------------------------------------- */
/*  Symboles de colère (style manga) + traits de cri                           */
/* -------------------------------------------------------------------------- */

export const AngerMark: React.FC<{ frame: number; amount: number; seed: number }> = ({ frame, amount, seed }) => {
  if (amount <= 0.001) return null;
  const pulse = 1 + Math.sin(frame * 0.55 + seed) * 0.18;
  return (
    <group scale={amount * pulse} rotation={[0, 0, Math.sin(frame * 0.3 + seed) * 0.25]}>
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0]} rotation={[0, 0, a + Math.PI * 0.75]}>
            <torusGeometry args={[0.03, 0.01, 8, 16, Math.PI / 2]} />
            <Glow color="#ff1f1f" intensity={1.5} />
          </mesh>
        );
      })}
    </group>
  );
};

export const ShoutLines: React.FC<{ frame: number; amount: number }> = ({ frame, amount }) => {
  if (amount <= 0.001) return null;
  return (
    <group>
      {[-0.5, 0, 0.5].map((a, i) => {
        const len = (0.1 + 0.06 * Math.abs(Math.sin(frame * 0.7 + i * 2))) * amount;
        return (
          <mesh key={i} rotation={[0, 0, a]} position={[Math.sin(a) * -0.12, Math.cos(a) * 0.12, 0]}>
            <boxGeometry args={[0.014, len, 0.014]} />
            <Glow color={RED} intensity={2.4} />
          </mesh>
        );
      })}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Écran 3D : la news choquante                                               */
/* -------------------------------------------------------------------------- */

export const NewsScreen: React.FC<{ frame: number; appear: number; news: number; shared: number; stamp: number; press: number }> = ({
  frame,
  appear,
  news,
  shared,
  stamp,
  press,
}) => {
  const flicker = news > 0 && news < 1 ? 0.6 + 0.4 * Math.sin(frame * 2.3) : 1;
  return (
    <group position={[0, 1.95, -0.3]} scale={[appear, appear, appear]} visible={appear > 0.001}>
      <RoundedBox args={[1.1, 1.3, 0.05]} radius={0.04} smoothness={4}>
        <meshPhysicalMaterial color="#15171c" roughness={0.25} metalness={0.6} clearcoat={1} />
      </RoundedBox>
      {/* Dalle de l'écran */}
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[1.02, 1.22]} />
        <meshStandardMaterial color="#07080b" emissive="#0d1017" emissiveIntensity={1} />
      </mesh>
      <group position={[0, 0, 0.03]} scale={news * flicker}>
        {/* En-tête */}
        <mesh position={[-0.4, 0.53, 0]}>
          <circleGeometry args={[0.018, 16]} />
          <Glow color={RED} intensity={2 + Math.sin(frame * 0.4)} />
        </mesh>
        <SyncText position={[-0.22, 0.53, 0]} fontSize={0.045} color={RED} letterSpacing={0.08}>
          FLASH INFO
        </SyncText>
        <SyncText position={[0.36, 0.53, 0]} fontSize={0.032} color="#6e7480" font={FONT_BOLD}>
          il y a 2 min
        </SyncText>
        {/* Visuel « choc » */}
        <mesh position={[0, 0.25, 0]}>
          <planeGeometry args={[0.92, 0.42]} />
          <meshStandardMaterial color="#3a0d0a" emissive="#ff3b1f" emissiveIntensity={0.35 + 0.15 * Math.sin(frame * 0.5)} />
        </mesh>
        <SyncText position={[0, 0.25, 0.002]} fontSize={0.2} color="#ffffff" letterSpacing={0.05}>
          !!!
        </SyncText>
        {/* Titre */}
        <SyncText position={[0, -0.12, 0]} fontSize={0.072} maxWidth={0.9} textAlign="center" lineHeight={1.05} color="#ffffff">
          {"ILS T'ONT MENTI : LA VÉRITÉ QU'ON TE CACHE"}
        </SyncText>
        <SyncText position={[-0.27, -0.35, 0]} fontSize={0.032} color="#8a909c" font={FONT_BOLD}>
          12 403 partages
        </SyncText>
        {/* Bouton PARTAGER */}
        <group position={[-0.25, -0.5, 0]} scale={1 - press * 0.12}>
          <RoundedBox args={[0.4, 0.11, 0.02]} radius={0.05} smoothness={4}>
            <meshStandardMaterial
              color={shared ? '#2a2d33' : RED}
              emissive={shared ? '#000000' : RED}
              emissiveIntensity={shared ? 0 : 0.9 + press * 2}
              toneMapped={!!shared}
            />
          </RoundedBox>
          <SyncText position={[0, 0, 0.015]} fontSize={0.045} color="#ffffff" visible={!shared}>
            PARTAGER
          </SyncText>
          <SyncText position={[0, 0, 0.015]} fontSize={0.045} color="#9aa0aa" visible={!!shared}>
            PARTAGÉ !
          </SyncText>
        </group>
        <group position={[0.25, -0.5, 0]}>
          <RoundedBox args={[0.4, 0.11, 0.02]} radius={0.05} smoothness={4}>
            <meshStandardMaterial color="#1f2229" />
          </RoundedBox>
          <SyncText position={[0, 0, 0.015]} fontSize={0.04} color="#9aa0aa" font={FONT_BOLD}>
            SOURCE ?
          </SyncText>
        </group>
      </group>
      {/* Tampon posé par le Héros */}
      <group position={[0, 0.25, 0.05]} rotation={[0, 0, 0.12]} scale={stamp > 0 ? 1 + (1 - stamp) * 1.6 : 0} visible={stamp > 0}>
        <mesh>
          <planeGeometry args={[0.86, 0.2]} />
          <meshBasicMaterial color="#03161b" transparent opacity={0.92 * stamp} />
        </mesh>
        {[0.098, -0.098].map((y) => (
          <mesh key={y} position={[0, y, 0.002]}>
            <boxGeometry args={[0.86, 0.012, 0.002]} />
            <Glow color={CYAN} intensity={2.4} opacity={stamp} />
          </mesh>
        ))}
        <SyncText position={[0, 0, 0.004]} fontSize={0.075} color={CYAN} fillOpacity={stamp} letterSpacing={0.04}>
          NON VÉRIFIÉ
        </SyncText>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Le Héros vérifie : lignes de code cyan + loupe                             */
/* -------------------------------------------------------------------------- */

const CODE_LINES = Array.from({ length: 9 }, (_, i) => ({
  w: 0.12 + random(`code-${i}`) * 0.26,
  x: -0.2 + random(`code-x-${i}`) * 0.06,
  indent: Math.floor(random(`code-i-${i}`) * 3) * 0.04,
}));

export const VerifyPanel: React.FC<{ frame: number; amount: number; verdict: number }> = ({ frame, amount, verdict }) => {
  const scroll = (frame * 0.006) % 0.07;
  const mx = Math.sin(frame * 0.07) * 0.12;
  const my = Math.cos(frame * 0.11) * 0.06;
  return (
    <group scale={amount} visible={amount > 0.001}>
      {CODE_LINES.map((l, i) => {
        const y = 0.16 - i * 0.04 + scroll;
        const fade = THREE.MathUtils.clamp(1 - Math.abs(y) / 0.17, 0, 1);
        return (
          <mesh key={i} position={[l.x + l.indent + l.w / 2, y, 0]}>
            <boxGeometry args={[l.w, 0.011, 0.004]} />
            <Glow color={i % 3 === 0 ? '#ffffff' : CYAN} intensity={1.8} opacity={fade * (1 - verdict * 0.7)} />
          </mesh>
        );
      })}
      {/* Loupe */}
      <group position={[mx * (1 - verdict), my * (1 - verdict), 0.04]} rotation={[0, 0, -0.6]} scale={1 - verdict}>
        <mesh>
          <torusGeometry args={[0.075, 0.012, 12, 40]} />
          <meshPhysicalMaterial color="#dffbff" emissive={CYAN} emissiveIntensity={1.6} toneMapped={false} metalness={0.4} roughness={0.2} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.072, 32]} />
          <meshPhysicalMaterial color="#bff6ff" transparent opacity={0.18} roughness={0} />
        </mesh>
        <mesh position={[0, -0.13, 0]}>
          <capsuleGeometry args={[0.014, 0.08, 6, 12]} />
          <meshStandardMaterial color="#1a2a30" roughness={0.4} />
        </mesh>
      </group>
      <SyncText position={[0, 0.27, 0]} fontSize={0.05} color={CYAN} fillOpacity={1 - verdict}>
        {"C'EST VRAI ?"}
      </SyncText>
      <group scale={verdict} visible={verdict > 0.001}>
        <RoundedBox args={[0.5, 0.13, 0.01]} radius={0.03} smoothness={4}>
          <meshStandardMaterial color="#071318" transparent opacity={0.85} />
        </RoundedBox>
        <SyncText position={[0, 0.025, 0.01]} fontSize={0.035} color="#9adfea" font={FONT_BOLD}>
          SOURCE :
        </SyncText>
        <SyncText position={[0, -0.025, 0.01]} fontSize={0.042} color={YELLOW}>
          NON VÉRIFIÉE
        </SyncText>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Jauge « MÉMOIRE » au-dessus d'une tête                                     */
/* -------------------------------------------------------------------------- */

export const MemoryGauge: React.FC<{ value: number; color: string; amount: number; alarm?: number }> = ({ value, color, amount, alarm = 0 }) => {
  const pct = Math.round(value * 100);
  return (
    <group scale={amount} visible={amount > 0.001}>
      <RoundedBox args={[0.62, 0.2, 0.012]} radius={0.04} smoothness={4}>
        <meshStandardMaterial color="#0b0c10" transparent opacity={0.82} />
      </RoundedBox>
      <SyncText position={[-0.13, 0.045, 0.01]} fontSize={0.045} color="#ffffff" letterSpacing={0.04}>
        MÉMOIRE
      </SyncText>
      <SyncText position={[0.2, 0.045, 0.01]} fontSize={0.05} color={color}>
        {`${pct} %`}
      </SyncText>
      <mesh position={[0, -0.045, 0.008]}>
        <boxGeometry args={[0.52, 0.035, 0.004]} />
        <meshStandardMaterial color="#26282e" />
      </mesh>
      <mesh position={[-0.26 + (0.52 * value) / 2, -0.045, 0.011]} scale={[Math.max(value, 0.001), 1, 1]}>
        <boxGeometry args={[0.52, 0.035, 0.004]} />
        <Glow color={color} intensity={1.6 + alarm * Math.abs(Math.sin(alarm * 40))} />
      </mesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Étude : pupitre, livre, surligneur, feuille blanche, gouttes de sueur        */
/* -------------------------------------------------------------------------- */

export const Desk: React.FC<{ x: number; appear: number; children?: React.ReactNode }> = ({ x, appear, children }) => (
  <group position={[x, 0, 0.42]} scale={[1, appear, 1]} visible={appear > 0.001}>
    <mesh position={[0, 0.44, 0]}>
      <boxGeometry args={[0.6, 0.88, 0.36]} />
      <meshPhysicalMaterial color="#1b1b1e" roughness={0.35} metalness={0.3} clearcoat={0.7} />
    </mesh>
    <mesh position={[0, 0.885, 0]}>
      <boxGeometry args={[0.64, 0.012, 0.4]} />
      <meshPhysicalMaterial color="#2a2a2f" roughness={0.2} metalness={0.5} clearcoat={1} />
    </mesh>
    <group position={[0, 0.892, 0]}>{children}</group>
  </group>
);

const PAGE_W = 0.19;
const PAGE_D = 0.26;

/** Livre ouvert ; close = 0 ouvert -> 1 fermé ; highlights = nombre de lignes surlignées. */
export const Book: React.FC<{ close?: number; highlights?: number; position?: [number, number, number]; rotY?: number }> = ({
  close = 0,
  highlights = 0,
  position = [0, 0, 0],
  rotY = 0,
}) => {
  const rows = 9;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Couverture côté gauche + page gauche */}
      <mesh position={[-PAGE_W / 2, 0.006, 0]}>
        <boxGeometry args={[PAGE_W + 0.01, 0.01, PAGE_D + 0.02]} />
        <meshStandardMaterial color="#6b1f2a" roughness={0.6} />
      </mesh>
      <mesh position={[-PAGE_W / 2, 0.016, 0]} rotation={[0, 0, 0.05]}>
        <boxGeometry args={[PAGE_W, 0.012, PAGE_D]} />
        <meshStandardMaterial color="#efe9dc" roughness={0.9} />
      </mesh>
      {/* Page droite + couverture : pivote autour du dos pour fermer le livre */}
      <group rotation={[0, 0, close * Math.PI * 0.985]}>
        <mesh position={[PAGE_W / 2, 0.016, 0]} rotation={[0, 0, -0.05]}>
          <boxGeometry args={[PAGE_W, 0.012, PAGE_D]} />
          <meshStandardMaterial color="#efe9dc" roughness={0.9} />
        </mesh>
        <mesh position={[PAGE_W / 2, 0.006, 0]}>
          <boxGeometry args={[PAGE_W + 0.01, 0.01, PAGE_D + 0.02]} />
          <meshStandardMaterial color="#6b1f2a" roughness={0.6} />
        </mesh>
      </group>
      {/* Lignes de texte + surlignage fluo */}
      {close < 0.05
        ? Array.from({ length: rows * 2 }, (_, i) => {
            const side = i < rows ? -1 : 1;
            const r = i % rows;
            const z = -PAGE_D / 2 + 0.03 + r * 0.025;
            const lit = i < highlights;
            return (
              <group key={i} position={[side * PAGE_W * 0.5, 0.024, z]}>
                <mesh>
                  <boxGeometry args={[PAGE_W * 0.78, 0.001, 0.004]} />
                  <meshBasicMaterial color="#5c5a55" />
                </mesh>
                {lit ? (
                  <mesh position={[0, 0.001, 0]}>
                    <boxGeometry args={[PAGE_W * 0.82, 0.001, 0.016]} />
                    <meshStandardMaterial color="#e8ff3a" emissive="#d9ff00" emissiveIntensity={0.7} transparent opacity={0.85} />
                  </mesh>
                ) : null}
              </group>
            );
          })
        : null}
    </group>
  );
};

/** Feuille blanche sur laquelle le Héros réécrit de mémoire (lignes cyan). */
export const Sheet: React.FC<{ appear: number; progress: number; position: [number, number, number] }> = ({ appear, progress, position }) => {
  const lines = [0.8, 0.62, 0.74, 0.5, 0.7, 0.58];
  return (
    <group position={position} scale={appear} visible={appear > 0.001}>
      <mesh position={[0, 0.003, 0]}>
        <boxGeometry args={[0.24, 0.003, 0.3]} />
        <meshStandardMaterial color="#f7f7f4" roughness={0.85} />
      </mesh>
      {lines.map((w, i) => {
        const p = THREE.MathUtils.clamp(progress * lines.length - i, 0, 1);
        const len = 0.19 * w * p;
        return p > 0 ? (
          <mesh key={i} position={[-0.095 + len / 2, 0.006, -0.11 + i * 0.042]}>
            <boxGeometry args={[len, 0.002, 0.007]} />
            <Glow color={CYAN} intensity={1.8} />
          </mesh>
        ) : null;
      })}
    </group>
  );
};

/** Surligneur / stylo tenu dans la main (posé à la position de la main, pointe vers le bas). */
export const Pen: React.FC<{ at: THREE.Vector3; color: string; thick?: boolean }> = ({ at, color, thick }) => (
  <group position={at} rotation={[0.5, 0, 0.25]}>
    <mesh position={[0, -0.03, 0]}>
      <cylinderGeometry args={[thick ? 0.02 : 0.009, thick ? 0.02 : 0.009, 0.15, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={thick ? 0.4 : 1.2} toneMapped={!thick ? false : true} />
    </mesh>
    <mesh position={[0, -0.115, 0]}>
      <coneGeometry args={[thick ? 0.018 : 0.009, 0.03, 12]} />
      <meshStandardMaterial color="#202020" />
    </mesh>
  </group>
);

/** Gouttes de sueur qui perlent puis tombent, en boucle. */
export const Sweat: React.FC<{ frame: number; amount: number }> = ({ frame, amount }) => {
  if (amount <= 0.001) return null;
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const period = 34;
        const t = ((frame + i * 11) % period) / period;
        const side = i % 2 === 0 ? 1 : -1;
        const y = 0.06 - t * t * 0.32;
        const s = Math.min(t * 5, 1) * (1 - Math.max(t - 0.75, 0) * 4) * amount;
        return (
          <group key={i} position={[side * (0.16 + i * 0.01), y, 0.08]} scale={s}>
            <mesh>
              <sphereGeometry args={[0.022, 16, 12]} />
              <meshPhysicalMaterial color="#cdf6ff" emissive="#7fe9ff" emissiveIntensity={0.8} roughness={0} clearcoat={1} />
            </mesh>
            <mesh position={[0, 0.026, 0]}>
              <coneGeometry args={[0.0205, 0.035, 16]} />
              <meshPhysicalMaterial color="#cdf6ff" emissive="#7fe9ff" emissiveIntensity={0.8} roughness={0} clearcoat={1} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Engrenage 3D (le Héros réfléchit)                                          */
/* -------------------------------------------------------------------------- */

const Gear: React.FC<{ r: number; teeth: number; angle: number }> = ({ r, teeth, angle }) => (
  <group rotation={[0, 0, angle]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r, r, 0.03, 40]} />
      <meshPhysicalMaterial color="#dffbff" emissive={CYAN} emissiveIntensity={1.4} toneMapped={false} metalness={0.5} roughness={0.25} />
    </mesh>
    <mesh position={[0, 0, 0.017]}>
      <circleGeometry args={[r * 0.35, 24]} />
      <meshStandardMaterial color="#0a1d22" />
    </mesh>
    {Array.from({ length: teeth }, (_, i) => {
      const a = (i / teeth) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * (r + 0.018), Math.sin(a) * (r + 0.018), 0]} rotation={[0, 0, a]}>
          <boxGeometry args={[0.04, 0.032, 0.03]} />
          <meshPhysicalMaterial color="#dffbff" emissive={CYAN} emissiveIntensity={1.4} toneMapped={false} metalness={0.5} roughness={0.25} />
        </mesh>
      );
    })}
  </group>
);

export const ThinkingGears: React.FC<{ frame: number; amount: number }> = ({ frame, amount }) => {
  const a = frame * 0.05;
  return (
    <group scale={amount} visible={amount > 0.001}>
      <Gear r={0.1} teeth={10} angle={a} />
      <group position={[0.165, 0.08, 0]}>
        <Gear r={0.06} teeth={6} angle={-a * 1.66 + 0.3} />
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Poussières lumineuses au fond : bokeh dans la profondeur de champ          */
/* -------------------------------------------------------------------------- */

export const Dust: React.FC<{ frame: number }> = ({ frame }) => {
  const dots = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        x: (random(`dx${i}`) - 0.5) * 9,
        y: 0.3 + random(`dy${i}`) * 4,
        z: -2.5 - random(`dz${i}`) * 6,
        s: 0.02 + random(`ds${i}`) * 0.035,
        c: random(`dc${i}`) < 0.6 ? '#ffb46b' : CYAN,
        sp: 0.3 + random(`dsp${i}`),
      })),
    [],
  );
  return (
    <group>
      {dots.map((d, i) => (
        <mesh key={i} position={[d.x + Math.sin(frame * 0.01 * d.sp + i) * 0.15, d.y + Math.sin(frame * 0.013 * d.sp + i * 3) * 0.1, d.z]}>
          <sphereGeometry args={[d.s, 10, 10]} />
          <Glow color={d.c} intensity={1.2 + 0.6 * Math.sin(frame * 0.05 + i)} />
        </mesh>
      ))}
    </group>
  );
};

export { lerpClamp };
