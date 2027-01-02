// Vérifie le cadrage de chaque plan : position à l'écran (en % de la largeur / hauteur) du crâne, du menton, des deux
// plaques du pupitre (« 90 % SURVIE » / « 10 % MORTALITÉ »), du bandeau du panneau et de ses coins.
// Usage : npx ts-node -T -O '{"module":"commonjs","moduleResolution":"node","resolveJsonModule":true,"esModuleInterop":true}' check-cams.ts
import { SHOTS, VIDEO_DURATION, project, HERO_HEAD, CONSOLE_AT, boardWorld, boardVisible, Vec3 } from './src/timeline';
const pct = (p: Vec3, vf: number) => {
  const q = project(p, vf);
  return q.visible ? `${String(Math.round((q.x / 1080) * 100)).padStart(3)}%x ${String(Math.round((q.y / 1920) * 100)).padStart(3)}%y` : '  (derrière) ';
};
const up = (p: Vec3, d: number): Vec3 => [p[0], p[1] + d, p[2]];
for (let i = 0; i < SHOTS.length; i++) {
  const a = SHOTS[i].from;
  const b = SHOTS[i + 1]?.from ?? VIDEO_DURATION;
  for (const m of [a + 1, Math.round((a + b) / 2), b - 1]) {
    const pts: Record<string, Vec3> = {
      crane: up(HERO_HEAD, 0.3),
      menton: up(HERO_HEAD, -0.22),
      plaqueG: [CONSOLE_AT[0] - 0.245, 0.81, CONSOLE_AT[2] + 0.15],
      plaqueD: [CONSOLE_AT[0] + 0.245, 0.81, CONSOLE_AT[2] + 0.15],
      ...(boardVisible(m)
        ? { bandeau: boardWorld([0, -0.657, 0], m), hautG: boardWorld([-0.51, 0.54, 0], m), grilleHD: boardWorld([0.37, 0.38, 0], m), basD: boardWorld([0.48, -0.77, 0], m) }
        : {}),
    };
    console.log(`${SHOTS[i].id.padEnd(9)} ${String(m).padStart(4)}  ` + Object.entries(pts).map(([k, p]) => `${k}: ${pct(p, m)}`).join(' | '));
  }
}
