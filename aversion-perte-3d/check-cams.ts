// Vérifie le cadrage de chaque plan : position à l'écran (en % de la largeur / hauteur) de la tête, de la pièce et des plateaux.
// Usage : npx ts-node -T -O '{"module":"commonjs","moduleResolution":"node","resolveJsonModule":true,"esModuleInterop":true}' check-cams.ts
import { SHOTS, VIDEO_DURATION, project, setAt, HERO_HEAD, HERO_AT, CTA_HEAD, coinAir, panAt, Vec3 } from './src/timeline';
const pct = (p: Vec3, vf: number) => {
  const q = project(p, vf);
  return q.visible ? `${String(Math.round((q.x / 1080) * 100)).padStart(3)}%x ${String(Math.round((q.y / 1920) * 100)).padStart(3)}%y ${q.depth.toFixed(2)}m` : '   (derrière)      ';
};
for (let i = 0; i < SHOTS.length; i++) {
  const a = SHOTS[i].from;
  const b = SHOTS[i + 1]?.from ?? VIDEO_DURATION;
  const m = Math.round((a + b) / 2);
  const cta = setAt(m) === 'cta';
  const pts: Record<string, Vec3> = cta ? { crane: [CTA_HEAD[0], CTA_HEAD[1] + 0.3, CTA_HEAD[2]] as Vec3 } : { crane: [HERO_HEAD[0], HERO_HEAD[1] + 0.3, HERO_HEAD[2]] as Vec3, tete: HERO_HEAD, piece: coinAir(m), main: [HERO_AT[0] + 0.3, 1.15, HERO_AT[2] + 0.25] as Vec3, gain: panAt(-1, m), perte: panAt(1, m) };
  console.log(`${SHOTS[i].id.padEnd(9)} ${String(a).padStart(4)}-${String(b).padStart(4)}  ` + Object.entries(pts).map(([k, p]) => `${k}: ${pct(p, m)}`).join(' | '));
}
