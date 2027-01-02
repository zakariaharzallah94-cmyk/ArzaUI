import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { continueRender, delayRender, useCurrentFrame } from 'remotion';
export type Vec3 = [number, number, number];

/*
 * Briques communes aux trois canvas (scène principale + les deux panneaux de
 * l'écran partagé) : caméra pilotée par la frame, attente du post-traitement,
 * <Html> de drei déterministe, ombres.
 */

export type Cam = { pos: Vec3; target: Vec3; fov: number };

/* Place la caméra pour la frame courante, puis lance le rendu WebGL. Doit rester le premier enfant. */
export const CameraRig: React.FC<{ cam: (videoFrame: number) => Cam }> = ({ cam }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    const { pos, target, fov } = cam(frame);
    camera.position.set(...pos);
    camera.lookAt(...target);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    advance(performance.now());
  }, [frame, camera, advance, cam]);
  return null;
};

/* Le post-traitement s'installe de façon asynchrone : on l'attend avant la toute première image. */
export const WaitForEffects: React.FC = () => {
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    const handle = delayRender('Installation du post-traitement');
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        advance(performance.now());
        continueRender(handle);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      continueRender(handle);
    };
  }, [advance]);
  return null;
};

/* Ombres : tous les maillages d'un groupe projettent et reçoivent des ombres douces. */
export const Shadowed: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  });
  return <group ref={ref}>{children}</group>;
};

/* -------------------------------------------------------------------------- */
/*  <Html> de drei, rendu de façon déterministe                                 */
/* -------------------------------------------------------------------------- */

/*
 * <Html> monte son contenu dans une racine React séparée, de façon asynchrone,
 * et la recrée après le premier cycle de chargement du canvas : sans précaution,
 * Remotion photographierait l'image sans le contenu. Donc :
 *  1. on ne monte <Html> qu'une fois la scène stabilisée (quelques images) ;
 *  2. pour chaque frame où il est visible, on bloque l'image (delayRender)
 *     jusqu'à ce que son contenu soit dans la page POUR CETTE frame, puis on
 *     relance un rendu WebGL (qui replace le <Html> avec la caméra de la frame).
 */
export const GatedHtml: React.FC<{ id: string; position: Vec3; visible: boolean; children: React.ReactNode }> = ({ id, position, visible, children }) => {
  const advance = useThree((st) => st.advance);
  const video = useCurrentFrame();
  const handle = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let n = 0;
    let raf = 0;
    const tick = () => {
      if (++n >= 12) setReady(true);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  useLayoutEffect(() => {
    if (!visible) return;
    const h = delayRender(`<Html> ${id} · frame ${video}`, { timeoutInMilliseconds: 60000 });
    handle.current = h;
    return () => {
      if (handle.current === h) {
        continueRender(h);
        handle.current = null;
      }
    };
  }, [video, visible, id]);
  useLayoutEffect(() => {
    if (!visible) return;
    let raf = 0;
    let tries = 0;
    const check = () => {
      const el = document.querySelector(`[data-html="${id}-${video}"]`);
      if (el && el.isConnected && el.getBoundingClientRect().width > 0) {
        advance(performance.now());
        raf = requestAnimationFrame(() => {
          if (handle.current !== null) {
            continueRender(handle.current);
            handle.current = null;
          }
        });
        return;
      }
      // Hors champ (drei le masque) : on n'attend pas indéfiniment.
      if (++tries < 240) raf = requestAnimationFrame(check);
      else if (handle.current !== null) {
        continueRender(handle.current);
        handle.current = null;
      }
    };
    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, [video, visible, advance, id]);
  if (!visible || !ready) return null;
  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <div data-html={`${id}-${video}`}>{children}</div>
    </Html>
  );
};


/* Étiquette (bleue = circonstances, rouge = personnalité). */
export const Tag: React.FC<{ text: string; color: string; s: number; size?: number }> = ({ text, color, s, size = 40 }) => (
  <div
    style={{
      opacity: s,
      transform: `scale(${0.5 + 0.5 * s}) rotate(${(1 - s) * -6}deg)`,
      padding: '14px 24px',
      borderRadius: 16,
      background: color,
      color: '#fff',
      fontFamily: 'Montserrat, Arial, sans-serif',
      fontWeight: 900,
      fontSize: size,
      letterSpacing: -0.3,
      whiteSpace: 'nowrap',
      boxShadow: `0 0 34px ${color}aa, 0 14px 30px rgba(0,0,0,0.6)`,
      border: '3px solid rgba(255,255,255,0.85)',
      textShadow: '0 2px 6px rgba(0,0,0,0.35)',
    }}
  >
    {text}
  </div>
);
