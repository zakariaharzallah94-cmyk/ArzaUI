import React, { useMemo } from 'react';
import * as THREE from 'three';
import { G, V3, clamp } from './lib';
import { Draw, rr, useTex } from './props';

/*
 * « Temps d'écran » : le compteur qui flotte au-dessus de chaque tête. Pastille colorée (vert < 1 h, orange < 5 h,
 * rouge au-delà), contour blanc, icône de téléphone, « 6 h 42 », petite pointe vers la tête. Matière non éclairée
 * (couleurs fidèles dans tous les décors, pas d'ombre portée), toujours tournée vers la caméra.
 */

export const counterColor = (min: number) => (min < 60 ? '#22b86a' : min < 300 ? '#ff9418' : '#f2304f');
export const fmtMin = (min: number) => `${Math.floor(min / 60)} h ${String(Math.floor(min % 60)).padStart(2, '0')}`;

/* Hauteur du centre de la pastille au-dessus du centre de la tête (m, pour 1,76 m) : assez haut pour qu'un gros plan
 * (haut de l'image à +0,45 m) ne la montre pas. */
export const CTR_UP = 0.58;
export const ctrOf = (h: V3, size = 1.76, up = CTR_UP): V3 => [h[0], h[1] + up * Math.min(size / 1.76, 1.05), h[2]];

const W = 480;
const H = 220;
const PH = 176; // hauteur de la pastille dans la texture (le reste : la pointe)

const drawCounter =
  (txt: string, col: string): Draw =>
  (g, w) => {
    g.clearRect(0, 0, w, H);
    // pointe vers la tête
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(w / 2 - 26, PH - 8);
    g.lineTo(w / 2 + 26, PH - 8);
    g.lineTo(w / 2, H - 6);
    g.closePath();
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#ffffff';
    g.stroke();
    // pastille
    rr(g, 8, 8, w - 16, PH - 16, (PH - 16) / 2);
    g.fillStyle = col;
    g.fill();
    g.stroke();
    // reflet doux en haut
    const grad = g.createLinearGradient(0, 14, 0, PH / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.38)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    rr(g, 22, 16, w - 44, PH / 2 - 14, (PH / 2 - 14) / 2);
    g.fillStyle = grad;
    g.fill();
    // icône de téléphone
    const ix = 70;
    const iy = PH / 2;
    g.lineWidth = 9;
    g.strokeStyle = '#ffffff';
    rr(g, ix - 23, iy - 40, 46, 80, 11);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(ix, iy + 26, 5.5, 0, Math.PI * 2);
    g.fill();
    // texte
    let px = 108;
    g.font = `700 ${px}px Fredoka`;
    const room = w - 132 - 30;
    const tw = g.measureText(txt).width;
    if (tw > room) {
      px = Math.floor((px * room) / tw);
      g.font = `700 ${px}px Fredoka`;
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.fillText(txt, (118 + w - 22) / 2, PH / 2 + 7);
  };

/* Pastille. `min` = minutes affichées (arrondies vers le bas) ; `k` = clé unique (plan + personnage) ;
 * `pop` = apparition (0 → 1) ; `bump` = petit gonflement quand le chiffre change ; `cam` = position de la caméra. */
export const Counter: React.FC<{ min: number; at: V3; cam: V3; k: string; s?: number; pop?: number; bump?: number; col?: string; text?: string }> = ({
  min,
  at,
  cam,
  k,
  s = 1,
  pop = 1,
  bump = 0,
  col,
  text,
}) => {
  const m = Math.floor(min);
  const c = col ?? counterColor(m);
  const txt = text ?? fmtMin(m);
  const tex = useTex(W, H, drawCounter(txt, c), `${k}|${txt}|${c}`);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, toneMapped: true }), [tex]);
  if (pop <= 0.001) return null;
  const dx = cam[0] - at[0];
  const dy = cam[1] - at[1];
  const dz = cam[2] - at[2];
  const yaw = Math.atan2(dx, dz);
  const pitch = -Math.atan2(dy, Math.hypot(dx, dz));
  const w = 0.46 * s * clamp(pop, 0, 1.2) * (1 + 0.12 * bump);
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <group rotation={[pitch, 0, 0]}>
        <mesh geometry={G.plane} material={material} scale={[w, (w * H) / W, 1]} userData={{ noShadow: true }} />
      </group>
    </group>
  );
};

/* Gonflement bref (0 → 1 → 0 en 0,25 s) après chaque changement de minute, pour un compteur qui avance d'une minute
 * toutes les `every` secondes à partir de t0. */
export const tickBump = (t: number, t0: number, every: number) => {
  if (t < t0) return 0;
  const x = ((t - t0) % every) / 0.25;
  return x < 1 ? Math.sin(Math.PI * x) : 0;
};
