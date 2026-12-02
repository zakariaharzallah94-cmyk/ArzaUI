// Vérifie le cadrage de chaque plan : position à l'écran (en % de la hauteur / largeur) des têtes et de la maquette.
// Usage : npx ts-node -T -O '{"module":"commonjs","moduleResolution":"node","resolveJsonModule":true,"esModuleInterop":true}' check-cams.ts
import { SHOTS, VIDEO_DURATION, project, setAt, GEN_HEAD, WALD_HEAD, HERO_HEAD, PLANE_BASE, TOY_AT, Vec3 } from './src/timeline';
const pct = (p: Vec3, vf: number) => {
  const q = project(p, vf);
  return q.visible ? `${String(Math.round((q.x / 1080) * 100)).padStart(3)}%x ${String(Math.round((q.y / 1920) * 100)).padStart(3)}%y ${q.depth.toFixed(2)}m` : '   (derrière)      ';
};
for (let i = 0; i < SHOTS.length; i++) {
  const a = SHOTS[i].from;
  const b = SHOTS[i + 1]?.from ?? VIDEO_DURATION;
  const m = Math.round((a + b) / 2);
  const set = setAt(m);
  const pts: Record<string, Vec3> =
    set === 'qg' ? { gen: GEN_HEAD, wald: WALD_HEAD, avion: PLANE_BASE } : set === 'room' ? { tete: HERO_HEAD, maquette: TOY_AT } : { tete: [0, 1.64, 0.02] };
  console.log(`${SHOTS[i].id.padEnd(11)} ${String(a).padStart(4)}  ` + Object.entries(pts).map(([k, p]) => `${k}: ${pct(p, m)}`).join(' | '));
}
