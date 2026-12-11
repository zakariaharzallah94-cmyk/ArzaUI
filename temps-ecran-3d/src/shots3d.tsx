import { ShotTime } from './timeline';
import { Scene3D } from './World';
import { SHOTS_E } from './shotsE';

/* « Temps d'écran » : les 13 plans (shotsE.tsx). Les décors et personnages viennent des fichiers de « Monde absurde »
 * (shotsA : rue, shotsD : salon, human.tsx, props.tsx). */
export const SHOTS3D: Record<string, (s: ShotTime) => Scene3D> = SHOTS_E;
