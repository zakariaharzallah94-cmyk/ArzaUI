import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { random } from 'remotion';
import { GOLD, GOLDEN, worldTime } from '../timeline';

/*
 * Particules (THREE.Points), entièrement déterministes : chaque particule
 * tire ses paramètres de random(seed) de Remotion, et sa position ne dépend
 * que de l'horloge du monde — elles se figent donc avec le temps.
 */

const useDot = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

type Spec = { count: number; seed: string; position: (i: number, t: number) => [number, number, number] };

const Cloud: React.FC<{ frame: number; spec: Spec; color: string; size: number; opacity: number }> = ({ frame, spec, color, size, opacity }) => {
  const tex = useDot();
  const t = worldTime(frame);
  const geometry = useMemo(() => {
    const pos = new Float32Array(spec.count * 3);
    for (let i = 0; i < spec.count; i++) pos.set(spec.position(i, t), i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [spec, t]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry}>
      <pointsMaterial map={tex} color={color} size={size} sizeAttenuation transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* Quelques particules dorées qui montent en spirale autour du personnage doré. */
const GOLD_SPEC: Spec = {
  count: 46,
  seed: 'gold',
  position: (i, t) => {
    const r = (k: string) => random(`gold-${i}-${k}`);
    const a = r('a') * Math.PI * 2 + t * (0.012 + r('s') * 0.018);
    const radius = 0.3 + r('r') * 0.45;
    const y = ((r('y') * 2.1 + t * (0.004 + r('v') * 0.006)) % 2.1) + 0.1;
    return [GOLDEN[0] + Math.cos(a) * radius, y, GOLDEN[2] + Math.sin(a) * radius];
  },
};

/* Poussière en suspension dans tout le décor (profondeur). */
const DUST_SPEC: Spec = {
  count: 260,
  seed: 'dust',
  position: (i, t) => {
    const r = (k: string) => random(`dust-${i}-${k}`);
    return [(r('x') - 0.5) * 14 + Math.sin(t * 0.01 + i) * 0.2, 0.2 + r('y') * 5 + Math.sin(t * 0.008 + i * 2.3) * 0.15, 8 - r('z') * 40];
  },
};

export const GoldParticles: React.FC<{ frame: number; boost: number }> = ({ frame, boost }) => (
  <Cloud frame={frame} spec={GOLD_SPEC} color={GOLD} size={0.07 + boost * 0.03} opacity={0.75 + boost * 0.25} />
);

export const Dust: React.FC<{ frame: number }> = ({ frame }) => <Cloud frame={frame} spec={DUST_SPEC} color="#9fb6c8" size={0.05} opacity={0.35} />;
