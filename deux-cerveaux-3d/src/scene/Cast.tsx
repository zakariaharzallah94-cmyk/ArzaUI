import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Blindfold, Pose, Stickman, V, toLocal, v } from './Stickman';
import {
  AngerMark,
  Book,
  CYAN,
  Desk,
  FONT_BOLD,
  FaceCamera,
  MemoryGauge,
  NewsScreen,
  Pen,
  RED,
  Sheet,
  ShoutLines,
  Sweat,
  SyncText,
  ThinkingGears,
  VerifyPanel,
} from './Fx3D';
import { EASE, HERO_X, KEY, SOMN_X, V as VOICE, lerpClamp, warp, window01 } from '../timeline';

/* -------------------------------------------------------------------------- */
/*  Petits outils d'animation par images clés                                   */
/* -------------------------------------------------------------------------- */

type NKey = [number, number];
type VKey = [number, [number, number, number]];

/** Valeur interpolée entre des clés [frame, valeur] (courbe de la DA). */
const kf = (f: number, keys: NKey[]): number => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i][0]) {
      const [fa, a] = keys[i - 1];
      const [fb, b] = keys[i];
      return a + (b - a) * EASE((f - fa) / Math.max(fb - fa, 1));
    }
  }
  return keys[keys.length - 1][1];
};

const kfV = (f: number, keys: VKey[]): V => {
  const out = v(0, 0, 0);
  (['x', 'y', 'z'] as const).forEach((axis, i) => {
    out[axis] = kf(
      f,
      keys.map(([k, p]) => [k, p[i]] as NKey),
    );
  });
  return out;
};

/* Frame vidéo courante : les oscillations (tremblements, balancements) gardent
 * leur vitesse réelle même quand l'horloge d'animation est accélérée. */
let RAW = 0;

const REST_L: [number, number, number] = [-0.22, 0.98, 0.06];
const REST_R: [number, number, number] = [0.22, 0.98, 0.06];
const sway = (f: number, seed: number, amp = 0.012): V =>
  v(Math.sin(RAW * 0.05 + seed) * amp, Math.sin(RAW * 0.07 + seed * 2) * amp, Math.sin(RAW * 0.04 + seed) * amp * 0.5);

const blinkAt = (f: number, offset: number): number => {
  const t = (f + offset) % 96;
  return t < 5 ? Math.sin((t / 5) * Math.PI) : 0;
};

/* Points du décor en coordonnées monde. */
const SHARE_BTN = v(-0.25, 1.45, -0.26);
const DESK_TOP = 0.892;
const DESK_Z = 0.42;

/* -------------------------------------------------------------------------- */
/*  Le Somnambule (gris terne, bandeau noir sur les yeux)                       */
/* -------------------------------------------------------------------------- */

const somnRotY = (f: number) =>
  kf(f, [
    [280, 0],
    [320, 0.55],
    [740, 0.55],
    [780, 0],
    [1290, 0],
    [1320, 0.5],
    [1450, 0.5],
    [1500, -1.0],
  ]);

const somnPose = (f: number): Pose => {
  const rotY = somnRotY(f);
  const pos: [number, number, number] = [SOMN_X, 0, 0];
  const shake = window01(f, 330, 345, 720, 745) + window01(f, 1320, 1330, 1440, 1460);

  // Main droite : poings serrés -> clic sur PARTAGER -> surligneur -> bras croisés
  const btn = toLocal(SHARE_BTN, pos, rotY);
  const press = window01(f, KEY.share - 2, KEY.share + 2, KEY.share + 6, KEY.share + 12);
  const btnPress = btn.clone().add(v(0, 0, -0.035 * press));
  const fistR: [number, number, number] = [0.17, 1.33, 0.22];
  const fistL: [number, number, number] = [-0.17, 1.3, 0.2];
  const scribble = v(0.1 * Math.sin(RAW * 0.85), DESK_TOP + 0.14, DESK_Z - 0.02 + 0.07 * Math.sin(RAW * 0.13));
  const crossR: [number, number, number] = [-0.1, 1.22, 0.17];
  const crossL: [number, number, number] = [0.1, 1.26, 0.15];

  let rHand = kfV(f, [
    [320, REST_R],
    [345, fistR],
    [430, fistR],
    [460, [btn.x, btn.y + 0.04, btn.z + 0.06]],
    [500, [btn.x, btn.y + 0.04, btn.z + 0.06]],
    [530, fistR],
    [740, fistR],
    [780, REST_R],
    [1290, REST_R],
    [1315, crossR],
  ]);
  if (f >= KEY.share - 8 && f <= KEY.share + 20) {
    const t = window01(f, KEY.share - 8, KEY.share - 2, KEY.share + 12, KEY.share + 20);
    rHand = rHand.lerp(btnPress, t);
  }
  let lHand = kfV(f, [
    [320, REST_L],
    [345, fistL],
    [740, fistL],
    [780, REST_L],
    [800, [-0.16, DESK_TOP + 0.05, DESK_Z - 0.06]],
    [1170, [-0.16, DESK_TOP + 0.05, DESK_Z - 0.06]],
    [1190, REST_L],
    [1290, REST_L],
    [1315, crossL],
  ]);
  // Surlignage frénétique pendant la situation 2
  const study = window01(f, 790, 812, 1165, 1185);
  rHand = rHand.lerp(scribble, study);

  // Tremblement de colère
  const jitter = v(Math.sin(RAW * 2.1) * 0.02, Math.sin(RAW * 2.7) * 0.02, 0).multiplyScalar(shake);
  rHand.add(jitter);
  lHand.add(jitter.clone().multiplyScalar(-1));
  rHand.add(sway(f, 1));
  lHand.add(sway(f, 2));

  const shout = window01(f, 1325, 1335, 1435, 1450);
  return {
    rotY,
    lean: kf(f, [[780, 0], [805, 0.22], [1170, 0.22], [1190, 0], [1320, 0], [1335, 0.2], [1440, 0.2], [1490, -0.06]]),
    headPitch:
      kf(f, [[290, 0], [320, -0.12], [740, -0.12], [780, 0], [805, 0.38], [1170, 0.38], [1190, 0], [1450, 0], [1500, 0.32]]) +
      Math.sin(RAW * 0.04) * 0.04,
    headYaw: Math.sin(RAW * 0.031) * 0.06,
    headRoll: Math.sin(RAW * 0.023) * 0.05,
    chest: 1 + Math.sin(RAW * 0.08) * 0.008,
    lHand,
    rHand,
    mouth: Math.max(shout * (0.6 + 0.4 * Math.abs(Math.sin(RAW * 0.6))), window01(f, 335, 350, 720, 745) * 0.45),
    shake,
  };
};

/* -------------------------------------------------------------------------- */
/*  Le Héros (blanc / cyan lumineux, bandeau remonté sur le front)              */
/* -------------------------------------------------------------------------- */

const heroRotY = (f: number) =>
  kf(f, [
    [280, 0],
    [320, -0.55],
    [740, -0.55],
    [780, 0],
    [1290, 0],
    [1330, -0.5],
    [1650, -0.5],
    [1685, 0],
  ]);

const SHEET_POS: [number, number, number] = [-0.07, 0, 0];
const SHEET_LINES = [0.8, 0.62, 0.74, 0.5, 0.7, 0.58];

const heroWriteProgress = (f: number) => lerpClamp(f, [KEY.heroWrite, 1160], [0, 1], null);

const heroPose = (f: number): Pose => {
  const chin: [number, number, number] = [0.07, 1.44, 0.21];
  const elbowRest: [number, number, number] = [-0.06, 1.16, 0.17];

  // Écriture : la pointe du stylo suit les lignes cyan de la feuille
  const p = heroWriteProgress(f);
  const line = Math.min(Math.floor(p * SHEET_LINES.length), SHEET_LINES.length - 1);
  const within = p * SHEET_LINES.length - line;
  const penX = SHEET_POS[0] - 0.095 + 0.19 * SHEET_LINES[line] * within;
  const penZ = DESK_Z - 0.11 + line * 0.042;
  const write = v(penX + 0.03, DESK_TOP + 0.14 + Math.abs(Math.sin(RAW * 1.3)) * 0.008, penZ + 0.02);
  const writing = window01(f, KEY.heroWrite - 15, KEY.heroWrite, 1160, 1180);

  let rHand = kfV(f, [
    [500, REST_R],
    [520, chin],
    [600, chin],
    [630, REST_R],
    [1560, REST_R],
    [1582, chin],
    [1640, chin],
    [1665, REST_R],
    [1688, [0.05, 1.73, 0.17]],
    [KEY.ripBand, [0.05, 1.73, 0.17]],
    [KEY.ripBand + 16, [0.62, 2.02, 0.32]],
    [1745, [0.5, 1.75, 0.3]],
    [1775, REST_R],
  ]);
  rHand = rHand.lerp(write, writing);

  let lHand = kfV(f, [
    [500, REST_L],
    [520, elbowRest],
    [600, elbowRest],
    [630, REST_L],
    // Ferme le livre
    [835, REST_L],
    [855, [0.12, DESK_TOP + 0.06, DESK_Z]],
    [885, [-0.06, DESK_TOP + 0.08, DESK_Z]],
    [905, [-0.2, DESK_TOP + 0.05, DESK_Z - 0.05]],
    // Se gratte la tête : c'est dur
    [1000, [-0.2, DESK_TOP + 0.05, DESK_Z - 0.05]],
    [1018, [-0.17, 1.7, 0.06]],
    [1045, [-0.17, 1.7, 0.06]],
    [1065, [-0.2, DESK_TOP + 0.05, DESK_Z - 0.05]],
    [1165, [-0.2, DESK_TOP + 0.05, DESK_Z - 0.05]],
    [1190, REST_L],
    [1560, REST_L],
    [1582, elbowRest],
    [1640, elbowRest],
    [1665, REST_L],
  ]);
  if (f > 1045 && f < 1060) lHand.add(v(Math.sin(RAW * 1.4) * 0.015, 0, 0));
  // Inspiration : les bras s'ouvrent légèrement
  const inhale = window01(f, KEY.heroInhale, KEY.heroInhale + 30, 1555, 1595);
  lHand.add(v(-0.08, 0.04, 0).multiplyScalar(inhale));
  rHand.add(v(0.08, 0.04, 0).multiplyScalar(inhale * (1 - writing)));
  rHand.add(sway(f, 3, 0.008));
  lHand.add(sway(f, 4, 0.008));

  const verdictShake = f > KEY.heroVerdict && f < KEY.heroVerdict + 45 ? Math.sin((f - KEY.heroVerdict) * 0.45) * 0.28 * (1 - (f - KEY.heroVerdict) / 45) : 0;
  const flare = window01(f, KEY.ripBand - 2, KEY.ripBand + 8, KEY.ripBand + 25, KEY.ripBand + 60);

  return {
    rotY: heroRotY(f),
    lean: kf(f, [[780, 0], [800, 0.08], [905, 0.2], [1165, 0.2], [1190, 0]]),
    headPitch: kf(f, [[290, 0], [320, -0.1], [498, -0.1], [520, 0.05], [600, 0.05], [740, -0.05], [780, 0], [800, 0.3], [1165, 0.34], [1190, 0], [1690, -0.05]]),
    headRoll: kf(f, [[498, 0], [520, 0.3], [600, 0.3], [630, 0], [1560, 0], [1585, 0.22], [1640, 0.22], [1665, 0]]) + Math.sin(RAW * 0.03) * 0.03,
    headYaw: verdictShake + Math.sin(RAW * 0.027) * 0.05,
    chest: 1 + Math.sin(RAW * 0.08) * 0.008 + inhale * 0.11,
    lHand,
    rHand,
    glow: lerpClamp(f, [1650, 1700], [1.25, 0.75]) + window01(f, KEY.heroVerdict, KEY.heroVerdict + 15, 640, 700) * 0.7 + inhale * 1.0 + window01(f, 1140, 1155, 1175, 1200) * 0.6 + flare * 1.1,
    blink: blinkAt(RAW, 17),
  };
};

/* -------------------------------------------------------------------------- */
/*  Le troisième stickman (en colère)                                           */
/* -------------------------------------------------------------------------- */

const ANGRY_Z = -0.35;

const angryState = (f: number): { pos: [number, number, number]; pose: Pose; visible: boolean; anger: number; shout: number } => {
  const walkIn = lerpClamp(f, [KEY.angryIn, 1290], [0, 1]);
  const walkOut = lerpClamp(f, [1645, 1690], [0, 1], null);
  const z = -3.6 + (ANGRY_Z + 3.6) * walkIn - (ANGRY_Z + 3.6) * walkOut;
  const walking = (f >= KEY.angryIn && f < 1285) || (f > 1645 && f < 1690);
  const ph = f * 0.32;
  const step = walking ? 1 : 0;

  const rotY = kf(f, [
    [1285, 0],
    [1300, -0.7],
    [1490, -0.7],
    [1503, 0.7],
    [1630, 0.7],
    [1645, Math.PI],
  ]);
  const anger = Math.min(lerpClamp(f, [1205, 1240], [0.4, 1]), lerpClamp(f, [1596, 1638], [1, 0.15]));
  const pointL = window01(f, 1290, 1302, 1486, 1498);
  const pointR = window01(f, 1500, 1512, 1600, 1632);
  const hip: [number, number, number] = [0.19, 1.0, -0.03];
  const hipL: [number, number, number] = [-0.19, 1.0, -0.03];

  let lHand = v(...REST_L).add(v(0, 0, Math.sin(ph) * 0.12 * step));
  let rHand = v(...REST_R).add(v(0, 0, -Math.sin(ph) * 0.12 * step));
  lHand = lHand.lerp(v(-0.1, 1.46, 0.56), pointL).lerp(v(...hipL), pointR);
  rHand = rHand.lerp(v(...hip), pointL).lerp(v(0.1, 1.46, 0.56), pointR);
  // Doigt qui s'agite en accusant
  lHand.add(v(0, Math.sin(RAW * 0.9) * 0.025 * pointL, 0));
  rHand.add(v(0, Math.sin(RAW * 0.9) * 0.025 * pointR, 0));

  const lFoot = v(-0.13, 0.05 + Math.max(0, Math.sin(ph)) * 0.08 * step, 0.02 + Math.sin(ph) * 0.16 * step);
  const rFoot = v(0.13, 0.05 + Math.max(0, -Math.sin(ph)) * 0.08 * step, 0.02 - Math.sin(ph) * 0.16 * step);
  const shout = Math.max(pointL, pointR) * anger;

  return {
    pos: [0, 0, z],
    visible: f >= 1200 && f < 1690,
    anger,
    shout,
    pose: {
      rotY,
      lean: 0.08 * anger,
      headPitch: -0.05,
      headRoll: kf(f, [[1596, 0], [1634, 0.18]]),
      lHand,
      rHand,
      lFoot,
      rFoot,
      mouth: shout * (0.55 + 0.45 * Math.abs(Math.sin(RAW * 0.55))),
      anger,
      shake: anger * 0.6,
    },
  };
};

/* -------------------------------------------------------------------------- */
/*  Toute la distribution + les effets attachés                                 */
/* -------------------------------------------------------------------------- */

export const Cast: React.FC = () => {
  const raw = useCurrentFrame();
  RAW = raw;
  const f = warp(raw);

  const somn = somnPose(f);
  const hero = heroPose(f);
  const angry = angryState(f);

  /* --- Situation 1 --- */
  const screenIn = Math.min(lerpClamp(f, [KEY.screenIn, KEY.screenIn + 25], [0, 1]), lerpClamp(f, [KEY.screenOut, KEY.screenOut + 15], [1, 0]));
  const news = lerpClamp(f, [KEY.newsIn, KEY.newsIn + 18], [0, 1]);
  const shared = f >= KEY.share + 4 ? 1 : 0;
  const press = window01(f, KEY.share - 2, KEY.share + 2, KEY.share + 6, KEY.share + 12);
  const stamp = lerpClamp(f, [KEY.heroVerdict + 25, KEY.heroVerdict + 38], [0, 1]);
  const somnAnger = window01(f, KEY.somnAngry, KEY.somnAngry + 15, 735, 750) + window01(f, 1320, 1335, 1460, 1490);
  const heroAnger = window01(f, KEY.somnAngry + 5, KEY.somnAngry + 18, 664, 690) * 0.75;
  const verify = window01(f, KEY.heroScan, KEY.heroScan + 20, 715, 738);
  const verdict = lerpClamp(f, [KEY.heroVerdict, KEY.heroVerdict + 18], [0, 1]);

  /* --- Situation 2 --- */
  const desks = Math.min(lerpClamp(f, [KEY.propsIn, KEY.propsIn + 25], [0, 1]), lerpClamp(f, [KEY.propsOut, KEY.propsOut + 15], [1, 0]));
  const highlights = Math.floor(lerpClamp(f, [805, 848], [0, 18], null));
  const heroClose = lerpClamp(f, [858, 886], [0, 1]);
  const heroBookSlide = lerpClamp(f, [886, 905], [0, 1]);
  const sheetIn = lerpClamp(f, [895, 915], [0, 1]);
  const gauges = window01(f, 790, 815, 1170, 1192);
  const somnMem = 0.1 + Math.sin(raw * 0.35) * 0.01;
  const heroMem = 0.1 + 0.12 * lerpClamp(f, [935, 1075], [0, 1], null) + 0.58 * lerpClamp(f, [1075, 1150], [0, 1]);
  const sweat = window01(f, 940, 960, 1140, 1160);

  /* --- Situation 3 --- */
  const gears = window01(f, KEY.gear, KEY.gear + 25, 1630, 1655);
  const doubt = window01(f, 1588, 1598, 1634, 1655);
  const somnShout = window01(f, 1325, 1335, 1435, 1450);

  /* --- Conclusion : le bandeau arraché s'envole --- */
  const ripped = f >= KEY.ripBand;
  const fly = lerpClamp(f, [KEY.ripBand, KEY.ripBand + 34], [0, 1], null);
  const bandPos = v(HERO_X + 0.62, 2.02, 0.32).lerp(v(HERO_X + 1.6, 2.9, 1.0), fly);
  bandPos.y += Math.sin(fly * Math.PI) * 0.25;

  /* --- Intro : étiquettes --- */
  const labels = window01(raw, VOICE.hook2.from - 4, VOICE.hook2.from + 5, VOICE.hook3.to, VOICE.hook3.to + 8);

  const somnPos: [number, number, number] = [SOMN_X, 0, 0];
  const heroPos: [number, number, number] = [HERO_X, 0, 0];
  const heroHand = hero.rHand.clone().applyAxisAngle(v(0, 1, 0), hero.rotY ?? 0).add(v(...heroPos));
  const somnHand = somn.rHand.clone().applyAxisAngle(v(0, 1, 0), somn.rotY ?? 0).add(v(...somnPos));

  return (
    <group>
      <Stickman look="somn" position={somnPos} pose={somn} band="eyes" frame={raw} />
      <Stickman look="hero" position={heroPos} pose={hero} band={ripped ? null : 'forehead'} frame={raw} />
      {angry.visible ? <Stickman look="angry" position={angry.pos} pose={angry.pose} frame={raw} /> : null}

      {/* Lumière portée par le Héros */}
      <pointLight position={[HERO_X, 1.3, 0.35]} color={CYAN} intensity={(hero.glow ?? 1.4) * 0.9} distance={2.6} decay={2} />

      {/* Intro : qui est qui */}
      <FaceCamera frame={raw} position={[SOMN_X, 2.02, 0]} scale={labels}>
        <SyncText fontSize={0.06} color="#9a9a9a" letterSpacing={0.06}>
          PILOTE AUTOMATIQUE
        </SyncText>
      </FaceCamera>
      <FaceCamera frame={raw} position={[HERO_X, 2.02, 0]} scale={labels}>
        <SyncText fontSize={0.06} color={CYAN} letterSpacing={0.06}>
          MÉTACOGNITIF
        </SyncText>
      </FaceCamera>

      {/* ---------------- Situation 1 : l'info choquante ---------------- */}
      <NewsScreen frame={raw} appear={screenIn} news={news} shared={shared} stamp={stamp} press={press} />
      {[
        [SOMN_X - 0.2, 1.98, 0.05, 2.1, 0],
        [SOMN_X + 0.17, 2.08, 0.05, 1.7, 2],
        [SOMN_X - 0.02, 2.26, 0.0, 2.4, 4],
      ].map(([x, y, z, s, seed]) => (
        <FaceCamera key={seed} frame={raw} position={[x, y, z]} scale={s}>
          <AngerMark frame={raw} amount={somnAnger} seed={seed} />
        </FaceCamera>
      ))}
      <FaceCamera frame={raw} position={[HERO_X + 0.16, 2.0, 0.05]} scale={1.8}>
        <AngerMark frame={raw} amount={heroAnger} seed={7} />
      </FaceCamera>
      <FaceCamera frame={raw} position={[HERO_X - 0.05, 2.17, 0.05]} scale={0.9}>
        <VerifyPanel frame={raw} amount={verify} verdict={verdict} />
      </FaceCamera>

      {/* ---------------- Situation 2 : l'étude ---------------- */}
      <Desk x={SOMN_X} appear={desks}>
        <Book highlights={highlights} />
      </Desk>
      <Desk x={HERO_X} appear={desks}>
        <Book close={heroClose} position={[0.17 * heroBookSlide, 0, -0.02 * heroBookSlide]} rotY={0.35 * heroBookSlide} />
        <Sheet appear={sheetIn} progress={heroWriteProgress(f)} position={SHEET_POS} />
      </Desk>
      {desks > 0.5 ? <Pen at={somnHand} color="#d9ff00" thick /> : null}
      {f > 905 && f < 1180 ? <Pen at={heroHand} color="#e8fbff" /> : null}
      <FaceCamera frame={raw} position={[SOMN_X, 2.06, 0.05]} scale={gauges}>
        <MemoryGauge value={somnMem} color="#ff4d4d" amount={1} alarm={raw * 0.01} />
      </FaceCamera>
      <FaceCamera frame={raw} position={[HERO_X, 2.06, 0.05]} scale={gauges}>
        <MemoryGauge value={heroMem} color={CYAN} amount={1} />
      </FaceCamera>
      <FaceCamera frame={raw} position={[HERO_X, 1.6, 0.02]}>
        <Sweat frame={raw} amount={sweat} />
      </FaceCamera>

      {/* ---------------- Situation 3 : le conflit ---------------- */}
      {angry.visible
        ? [
            [-0.14, 2.0, 0],
            [0.15, 2.1, 2],
          ].map(([dx, y, seed]) => (
            <FaceCamera key={seed} frame={raw} position={[angry.pos[0] + dx, y, angry.pos[2]]} scale={1.9}>
              <AngerMark frame={raw} amount={angry.anger} seed={seed + 11} />
            </FaceCamera>
          ))
        : null}
      {angry.visible ? (
        <FaceCamera frame={raw} position={[angry.pos[0], 1.55, angry.pos[2] + 0.25]}>
          <ShoutLines frame={raw} amount={angry.shout} />
        </FaceCamera>
      ) : null}
      <FaceCamera frame={raw} position={[SOMN_X + 0.2, 1.62, 0.18]}>
        <ShoutLines frame={raw} amount={somnShout} />
      </FaceCamera>
      <FaceCamera frame={raw} position={[SOMN_X + 0.05, 2.05, 0.05]} scale={somnShout}>
        <SyncText fontSize={0.12} color={RED}>
          !!!
        </SyncText>
      </FaceCamera>
      <FaceCamera frame={raw} position={[HERO_X, 2.1, 0.0]}>
        <ThinkingGears frame={raw} amount={gears} />
      </FaceCamera>
      <FaceCamera frame={raw} position={[HERO_X - 0.02, 2.36, 0.0]} scale={doubt}>
        <SyncText fontSize={0.06} color={CYAN} letterSpacing={0.03}>
          {"ET SI J'AVAIS TORT ?"}
        </SyncText>
        <SyncText position={[0, -0.075, 0]} fontSize={0.036} color="#9adfea" font={FONT_BOLD}>
          mes biais · mon ego · mes certitudes
        </SyncText>
      </FaceCamera>

      {/* ---------------- Conclusion : le bandeau s'envole ---------------- */}
      {ripped && fly < 1 ? (
        <group position={bandPos} rotation={[fly * 5, fly * 7, fly * 3]} scale={1 - fly * 0.6}>
          <Blindfold onForehead flutter={raw * 0.4} />
        </group>
      ) : null}
    </group>
  );
};

