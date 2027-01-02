// Cadrage : position à l'écran (% largeur, % hauteur) des points nommés (`marks`) de chaque plan, avec alertes.
// Usage : npx ts-node -T -O '{"module":"commonjs","moduleResolution":"node","resolveJsonModule":true,"esModuleInterop":true,"jsx":"react-jsx"}' check-cams.ts 446 476 …
// Sans argument : l'image du milieu de chaque plan. Zones : sous-titres y < 25 %, légende TikTok y > 80 %, icônes x > 77 % (35–85 % y).
import * as THREE from 'three';
import { SHOTS3D } from './src/shots3d';
import { SHOTS, START, shotAt } from './src/timeline';

const W = 1080;
const H = 1920;
const frames = process.argv.slice(2).map(Number);
const list = frames.length ? frames : SHOTS.map((s, i) => START[i] + Math.floor(s.dur / 2));
for (const vf of list) {
  const st = shotAt(vf);
  const sc = SHOTS3D[st.id](st);
  const c = new THREE.PerspectiveCamera(sc.cam.fov, W / H, 0.001, 1000);
  c.position.set(...sc.cam.pos);
  c.up.set(0, 1, 0);
  c.lookAt(...sc.cam.target);
  if (sc.cam.roll) c.rotateZ(sc.cam.roll);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  const out: string[] = [];
  for (const [k, p] of Object.entries(sc.marks ?? {})) {
    const v = new THREE.Vector3(...p);
    const depth = v.clone().applyMatrix4(c.matrixWorldInverse).z;
    v.project(c);
    const x = ((v.x + 1) / 2) * 100;
    const y = ((1 - v.y) / 2) * 100;
    let warn = '';
    if (depth > 0) warn = ' DERRIÈRE';
    else if (x < 0 || x > 100 || y < 0 || y > 100) warn = ' HORS-CHAMP';
    else {
      if (y < 25 && !k.startsWith('_')) warn += ' sous-titres';
      if (y > 80 && !k.startsWith('_')) warn += ' légende';
      if (x > 77 && y > 35 && y < 85 && !k.startsWith('_')) warn += ' icônes';
    }
    out.push(`${k} ${Math.round(x)}%x ${Math.round(y)}%y${warn ? ' ⚠' + warn : ''}`);
  }
  console.log(`${st.id.padEnd(4)} f${String(vf).padStart(4)} t${st.t.toFixed(2)}  ${out.join(' | ') || '(pas de repères)'}`);
}
