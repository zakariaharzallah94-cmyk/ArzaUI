import React from 'react';
import * as THREE from 'three';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import { BRAND_RED, HEIGHT, KEY, Vec3, WIDTH, cameraVideo, springAt, warp } from '../timeline';

const { fontFamily } = loadFont('normal', { weights: ['900'], subsets: ['latin', 'latin-ext'] });

/*
 * Les deux boutons d'interface, ancrés à un point 3D devant le héros.
 * (Le <Html> de drei se positionne de façon asynchrone et n'apparaît pas de
 * façon fiable au rendu image par image : on projette donc nous-mêmes le point
 * 3D avec exactement la même caméra que la scène.)
 */
const ANCHOR: Vec3 = [0, 1.08, 0.75];

const project = (frame: number): [number, number] => {
  const { pos, target, fov } = cameraVideo(frame);
  const cam = new THREE.PerspectiveCamera(fov, WIDTH / HEIGHT, 0.05, 60);
  cam.position.set(...pos);
  cam.lookAt(...target);
  cam.updateMatrixWorld();
  const p = new THREE.Vector3(...ANCHOR).project(cam);
  return [((p.x + 1) / 2) * WIDTH, ((1 - p.y) / 2) * HEIGHT];
};

const Card: React.FC<{ n: string; text: string; s: number; accent: string }> = ({ n, text, s, accent }) => (
  <div
    style={{
      transform: `scale(${0.6 + s * 0.4}) translateY(${(1 - s) * 40}px)`,
      opacity: s,
      display: 'flex',
      alignItems: 'center',
      gap: 22,
      width: 820,
      padding: '20px 28px',
      borderRadius: 30,
      background: 'rgba(10,10,10,0.85)',
      border: `3px solid ${accent}`,
      boxShadow: `0 20px 60px rgba(0,0,0,0.7), 0 0 34px ${accent}55`,
      fontFamily,
      fontWeight: 900,
      color: '#fff',
      fontSize: 50,
      letterSpacing: -0.5,
      whiteSpace: 'nowrap',
    }}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 86, height: 86, borderRadius: 22, background: accent, color: '#0D0D0D', fontSize: 58 }}>{n}</span>
    {text}
  </div>
);

export const Buttons: React.FC = () => {
  const video = useCurrentFrame();
  const f = warp(video);
  // Apparitions au ressort damping 200, l'une après l'autre.
  const b1 = springAt(f, KEY.buttons, 16);
  const b2 = springAt(f, KEY.buttons + 8, 16);
  if (b1 <= 0.001) return null;
  const [x, y] = project(video);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <Card n="1" text="OUI, J'AURAIS CÉDÉ" s={b1} accent={BRAND_RED} />
        <Card n="2" text="NON, J'AURAIS RÉSISTÉ" s={b2} accent="#ffffff" />
      </div>
    </AbsoluteFill>
  );
};
