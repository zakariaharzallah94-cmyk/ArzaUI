// Vérifie le cadrage de chaque plan : position à l'écran (en % de la largeur / hauteur) des crânes, du ticket et de la machine.
// Usage : npx ts-node -T -O '{"module":"commonjs","moduleResolution":"node","resolveJsonModule":true,"esModuleInterop":true}' check-cams.ts
import { SHOTS, VIDEO_DURATION, project, setAt, HERO_HEAD, CTA_HEAD, N1_HEAD, N2_HEAD, SLOT, heroTicketWorld, neighVisible, Vec3, TICKET_H } from './src/timeline';
const pct = (p: Vec3, vf: number) => {
  const q = project(p, vf);
  return q.visible ? `${String(Math.round((q.x / 1080) * 100)).padStart(3)}%x ${String(Math.round((q.y / 1920) * 100)).padStart(3)}%y` : '  (derrière) ';
};
const up = (p: Vec3, d: number): Vec3 => [p[0], p[1] + d, p[2]];
for (let i = 0; i < SHOTS.length; i++) {
  const a = SHOTS[i].from;
  const b = SHOTS[i + 1]?.from ?? VIDEO_DURATION;
  for (const m of [a + 1, Math.round((a + b) / 2), b - 1]) {
    const cta = setAt(m) === 'cta';
    const t = heroTicketWorld(m);
    const pts: Record<string, Vec3> = cta
      ? { crane: up(CTA_HEAD, 0.3), fente: SLOT }
      : { crane: up(HERO_HEAD, 0.3), menton: up(HERO_HEAD, -0.22), tkHaut: up(t, TICKET_H / 2), tkBas: up(t, -TICKET_H / 2), fente: SLOT, ...(neighVisible(m) ? { n1: up(N1_HEAD, 0.3), n2: up(N2_HEAD, 0.3) } : {}) };
    console.log(`${SHOTS[i].id.padEnd(9)} ${String(m).padStart(4)}  ` + Object.entries(pts).map(([k, p]) => `${k}: ${pct(p, m)}`).join(' | '));
  }
}
