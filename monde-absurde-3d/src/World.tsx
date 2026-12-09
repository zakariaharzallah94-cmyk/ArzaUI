import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import { DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { DepthOfFieldEffect, ToneMappingMode } from 'postprocessing';
import { continueRender, delayRender, useCurrentFrame } from 'remotion';
import { Cam, V3, clamp } from './lib';
import { HEIGHT, WIDTH, shotAt } from './timeline';
import { SHOTS3D } from './shots3d';

/*
 * Le monde 3D : un seul canvas, la scène du plan en cours (shots3d.tsx), éclairage doux (ciel pastel + soleil qui
 * projette des ombres douces, ajusté à l'échelle du plan), caméra pilotée par l'image, profondeur de champ serrée
 * (effet maquette « tilt-shift ») et tone mapping neutre (couleurs pastel fidèles).
 * REMOTION_FX : full (occlusion + flou), dof (flou seul), min (ni l'un ni l'autre) — pour mesurer le temps de rendu.
 */

const FX = process.env.REMOTION_FX ?? 'dof';

export type Light = {
  center: V3; // centre de la zone d'ombres
  size: number; // demi-largeur de la zone d'ombres (m)
  dir?: V3; // direction du soleil (du centre vers la lumière)
  key?: number;
  keyColor?: string;
  sky?: string;
  ground?: string;
  hemi?: number;
  fill?: number;
  rim?: number;
  rimColor?: string;
  points?: { at: V3; color: string; i: number; d: number }[];
};

export type Scene3D = {
  cam: Cam & { near?: number };
  focus: V3;
  range: number; // plage nette autour du point de mise au point (m)
  bokeh?: number;
  bg: string;
  fog?: [number, number];
  light: Light;
  node: React.ReactNode;
  marks?: Record<string, V3>; // points nommés (têtes, objets) pour vérifier le cadrage (check-cams.ts)
};

/* Caméra : position, visée, focale et roulis de l'image courante, puis rendu WebGL. Dernier enfant du canvas. */
const CameraRig: React.FC<{ cam: Cam & { near?: number }; dof: React.RefObject<DepthOfFieldEffect | null> }> = ({ cam, dof }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    camera.position.set(...cam.pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(...cam.target);
    if (cam.roll) camera.rotateZ(cam.roll);
    const d = Math.hypot(cam.pos[0] - cam.target[0], cam.pos[1] - cam.target[1], cam.pos[2] - cam.target[2]);
    camera.near = cam.near ?? clamp(d * 0.02, 0.002, 0.25);
    camera.far = camera.near * 40000;
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    /* Le flou de profondeur copie near/far UNE fois (à sa création) : sans cette recopie, il lisait la profondeur
       avec les réglages de la première image de l'onglet → netteté et graisse du texte différentes d'un onglet à l'autre. */
    dof.current?.cocMaterial.adoptCameraSettings(camera); // = copyCameraSettings (nom attendu par les types)
    advance(performance.now());
  });
  return null;
};

/* Le post-traitement s'installe de façon asynchrone : on l'attend avant la toute première image. */
const WaitForEffects: React.FC = () => {
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    const handle = delayRender('Installation du post-traitement');
    let raf2 = 0;
    let raf3 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        /* Deux rendus : le tout premier passage du post-traitement d'un onglet n'a pas encore tout son état
           (la 1re image de chaque onglet sortait un peu plus nette que les autres). */
        advance(performance.now());
        raf3 = requestAnimationFrame(() => {
          advance(performance.now());
          continueRender(handle);
        });
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      cancelAnimationFrame(raf3);
      continueRender(handle);
    };
  }, [advance]);
  return null;
};

/* Ombres : tous les maillages projettent et reçoivent des ombres (sauf ceux marqués userData.noShadow). */
const Shadowed: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && !o.userData.noShadow) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  });
  return <group ref={ref}>{children}</group>;
};

const Lights: React.FC<{ l: Light }> = ({ l }) => {
  const key = useMemo(() => {
    const d = new THREE.DirectionalLight();
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    return d;
  }, []);
  const fill = useMemo(() => new THREE.DirectionalLight(), []);
  const rim = useMemo(() => new THREE.DirectionalLight(), []);
  const s = l.size;
  const dir = new THREE.Vector3(...(l.dir ?? [-0.55, 1, 0.75])).normalize();
  const c = new THREE.Vector3(...l.center);
  key.position.copy(c).addScaledVector(dir, s * 3);
  key.target.position.copy(c);
  key.intensity = l.key ?? 2.6;
  key.color.set(l.keyColor ?? '#fff1dc');
  const cam = key.shadow.camera;
  cam.left = -s;
  cam.right = s;
  cam.top = s;
  cam.bottom = -s;
  cam.near = s * 0.2;
  cam.far = s * 7;
  cam.updateProjectionMatrix();
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = s * 0.006;
  key.shadow.radius = 4;
  /* Lumière de remplissage de l'autre côté (pas d'ombre), contre-jour derrière */
  fill.position.set(c.x - dir.x * s * 3, c.y + s * 1.5, c.z + Math.abs(dir.z) * s * 3);
  fill.target.position.copy(c);
  fill.intensity = l.fill ?? 0.9;
  fill.color.set('#dfe8ff');
  rim.position.set(c.x + dir.x * s * 2, c.y + s * 2.5, c.z - s * 3);
  rim.target.position.copy(c);
  rim.intensity = l.rim ?? 1.2;
  rim.color.set(l.rimColor ?? '#ffe3f4');
  return (
    <>
      <hemisphereLight args={[l.sky ?? '#cfe0ff', l.ground ?? '#ffd9c2', l.hemi ?? 1.15]} />
      <primitive object={key} />
      <primitive object={key.target} />
      <primitive object={fill} />
      <primitive object={fill.target} />
      <primitive object={rim} />
      <primitive object={rim.target} />
      {(l.points ?? []).map((p, i) => (
        <pointLight key={i} position={p.at} color={p.color} intensity={p.i} distance={p.d} decay={2} />
      ))}
    </>
  );
};

const Effects: React.FC<{ focus: V3; range: number; bokeh: number; ao: number; dof: React.RefObject<DepthOfFieldEffect | null> }> = ({ focus, range, bokeh, ao, dof }) => {
  const camera = useThree((s) => s.camera);
  const list: React.ReactElement[] = [];
  if (FX === 'full') list.push(<N8AO key="ao" aoRadius={ao} distanceFalloff={1} intensity={1.6} quality="low" color="#2a1838" />);
  if (FX !== 'min') list.push(<DepthOfField key="dof" ref={dof} target={focus} focusRange={range} bokehScale={bokeh} resolutionScale={0.5} />);
  list.push(<ToneMapping key="tm" mode={ToneMappingMode.NEUTRAL} />);
  list.push(<SMAA key="aa" />);
  return (
    <EffectComposer camera={camera} multisampling={0} enableNormalPass={false}>
      {list}
    </EffectComposer>
  );
};

export const World: React.FC = () => {
  const vf = useCurrentFrame();
  const st = shotAt(vf);
  const def = SHOTS3D[st.id](st);
  const dof = useRef<DepthOfFieldEffect | null>(null);
  return (
    <ThreeCanvas width={WIDTH} height={HEIGHT} camera={{ fov: 40, near: 0.05, far: 400, position: [0, 1.5, 4] }} gl={{ antialias: false }} dpr={1} shadows>
      <color attach="background" args={[def.bg]} />
      {def.fog ? <fog attach="fog" args={[def.bg, def.fog[0], def.fog[1]]} /> : null}
      <Lights l={def.light} />
      <Shadowed key={st.id}>{def.node}</Shadowed>
      <Effects focus={def.focus} range={def.range} bokeh={def.bokeh ?? 3} ao={def.light.size * 0.12} dof={dof} />
      <WaitForEffects />
      {/* En dernier : son rendu (dans useLayoutEffect) passe après les ombres et le post-traitement de l'image. */}
      <CameraRig cam={def.cam} dof={dof} />
    </ThreeCanvas>
  );
};
