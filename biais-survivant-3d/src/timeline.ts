import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';
import { PALETTES } from './theme';

/*
 * « Le biais du survivant » — studio premium, palette Nuit & Or, 60 s, storytelling.
 * 1943 (salle de crise) : une maquette d'avion criblée d'impacts ; les généraux veulent blinder les ailes,
 * Abraham Wald dit : blindez les moteurs — les avions touchés aux moteurs ne sont jamais rentrés.
 * Aujourd'hui (sa chambre) : le fil d'actu ne montre que les gagnants ; les milliers d'autres sont invisibles.
 * La maquette (fil rouge) revient sur sa table : « où sont ceux qui ne sont pas revenus ? ». Fin : « Et toi ? ».
 *
 * Ici l'animation suit directement les frames vidéo (warp = identité) : les temps forts sont lus mot à mot
 * dans src/voice.json (align-dyn.py) avec W("c4", "ailes").
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const P = PALETTES.nuit;

export type Vec3 = [number, number, number];
export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number => Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
/** Ressort amorti (damping 200) qui démarre à « at ». */
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });
/** Ressort avec un léger rebond (apparitions « pop » du motion design). */
export const popAt = (frame: number, at: number, frames = 16) => spring({ frame: frame - at, fps: FPS, config: { damping: 12, stiffness: 170, mass: 0.6 }, durationInFrames: frames });
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Hachage entier déterministe -> [0, 1). */
export const hash = (n: number) => {
  let x = (Math.floor(n) | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};

/* -------------------------------------------------------------------------- */
/*  La voix donne le tempo                                                       */
/* -------------------------------------------------------------------------- */

export const VIDEO_DURATION: number = voice.duration;
export const CHUNKS: { from: number; to: number; text: string; kind: string; sentence: string; kw?: number }[] = voice.chunks;
export const SENTENCES = voice.sentences as Record<string, { from: number; to: number }>;
export const PUNCHES: number[] = voice.punches;
const WORDS = voice.words as { s: string; t: string; f: number }[];
/** Frame vidéo du premier mot de la phrase sid qui contient needle. */
export const W = (sid: string, needle: string, nth = 0): number => {
  const hits = WORDS.filter((w) => w.s === sid && w.t.toLowerCase().includes(needle));
  return hits[Math.min(nth, hits.length - 1)]?.f ?? SENTENCES[sid].from;
};
export const warp = (vf: number) => vf;
export const unwarp = (f: number) => Math.round(f);
const S = SENTENCES;
export const CTA_FROM = S.c15.from;

export const KEY = {
  hook: 0,
  aucun: W('c1', 'aucun'),
  y1943: W('c2', '1943'),
  maths: W('c2', 'mathématicien'),
  armee: W('c2', 'armée'),
  raison: W('c2', 'raison'),
  rentrent: W('c3', 'rentrent'),
  cribles: W('c3', 'criblés'),
  compte: W('c4', 'compte'),
  ailes: W('c4', 'ailes'),
  queue: W('c4', 'queue'),
  fuselage: W('c4', 'fuselage'),
  rien: W('c4', 'rien'),
  moteurs4: W('c4', 'moteurs'),
  generaux: W('c5', 'généraux'),
  renforce: W('c5', 'renforce'),
  touches: W('c5', 'touchés'),
  wald: W('c6', 'wald'),
  secoue: W('c6', 'secoue'),
  non: W('c6', 'non'),
  renforcez: W('c6', 'renforcez'),
  moteurs6: W('c6', 'moteurs'),
  regardent: W('c7', 'regardent'),
  fou: W('c7', 'fou'),
  parce: W('c8', 'parce'),
  touchesMot: W('c8', 'touchés'),
  jamais: W('c8', 'jamais'),
  compte8: W('c8', 'compte'),
  trous: W('c9', 'trous'),
  fragile: W('c9', 'fragile'),
  ils: W('c9', 'ils'),
  touche9: W('c9', 'touché'),
  rentrer: W('c9', 'rentrer'),
  biais: W('c10', 'biais'),
  lecons: W('c10', 'leçons'),
  restes: W('c10', 'restés'),
  oublie: W('c10', 'oublie'),
  disparu: W('c10', 'disparu'),
  toi: S.c11.from,
  jours: W('c11', 'jours'),
  mec: W('c12', 'mec'),
  seize: W('c12', '16'),
  devenu: W('c12', 'devenu'),
  million: W('c12', 'millionnaire'),
  partout: W('c12', 'partout'),
  milliers: W('c13', 'milliers'),
  galerent: W('c13', 'galèrent'),
  personne: W('c13', 'personne'),
  alors: W('c14', 'alors'),
  reussite: W('c14', 'réussite'),
  question: W('c14', 'question'),
  ou: W('c14', 'où'),
  revenus: W('c14', 'revenus'),
  cta: CTA_FROM,
};

/** Décor visible (change pile sur les coupes de début de phrase). */
export type SetId = 'qg' | 'room' | 'cta';
export const setAt = (vf: number): SetId => (vf < S.c11.from ? 'qg' : vf < S.c15.from ? 'room' : 'cta');

/* -------------------------------------------------------------------------- */
/*  Décors                                                                       */
/* -------------------------------------------------------------------------- */

/** 1943 : la table des cartes (plateau à y = 0,8), le général à gauche, Abraham Wald à droite. */
export const TABLE_AT: Vec3 = [0, 0, -0.1];
export const TABLE_TOP = 0.8;
export const TABLE_SIZE: [number, number] = [1.5, 0.86];
export const GEN_AT: Vec3 = [-0.66, 0, -0.8];
export const GEN_ROT = 0.36;
export const WALD_AT: Vec3 = [0.66, 0, -0.8];
export const WALD_ROT = -0.36;
export const GEN_HEAD: Vec3 = [-0.66, 1.64, -0.8];
export const WALD_HEAD: Vec3 = [0.66, 1.64, -0.8];
export const LAMP_AT: Vec3 = [0, 2.02, -0.12];

/** La maquette : centre du fuselage, posée sur un pied ; nez vers l'avant droit. */
export const PLANE_BASE: Vec3 = [0, TABLE_TOP + 0.13, -0.1];
export const PLANE_YAW = 0.55;
/** Elle se soulève (« rentrer quand même ») puis devient la survivante (« biais du survivant »). */
export const planeLift = (f: number) => {
  const up = lerp(f, [KEY.rentrer - 2, KEY.rentrer + 16], [0, 1]) * (1 - lerp(f, [KEY.lecons, KEY.lecons + 18], [0, 1]));
  const hero = window01(f, KEY.biais - 6, KEY.biais + 10, KEY.lecons - 4, KEY.lecons + 14);
  const bank = Math.sin(f * 0.12) * 0.12 * up;
  return { y: 0.1 * up + 0.16 * hero, bank, pitch: -0.12 * up, spin: 0.9 * hero * lerp(f, [KEY.biais - 6, KEY.lecons + 14], [0, 1], null) };
};
export const planePose = (f: number) => {
  const l = planeLift(f);
  return { at: [PLANE_BASE[0], PLANE_BASE[1] + l.y, PLANE_BASE[2]] as Vec3, yaw: PLANE_YAW + l.spin, bank: l.bank, pitch: l.pitch };
};
/** Point du repère de la maquette (nez +z, ailes selon x) -> monde (sans roulis : pour les étiquettes). */
export const planeToWorld = (p: Vec3, f: number): Vec3 => {
  const { at, yaw } = planePose(f);
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [at[0] + p[0] * c + p[2] * s, at[1] + p[1], at[2] - p[0] * s + p[2] * c];
};

/** Moteurs (nacelles sous les ailes) et zones comptées, en repère maquette. */
export const ENGINES: Vec3[] = [
  [-0.27, -0.03, 0.07],
  [-0.14, -0.03, 0.075],
  [0.14, -0.03, 0.075],
  [0.27, -0.03, 0.07],
];
export const ZONES: Record<'ailes' | 'queue' | 'fuselage' | 'moteurs', Vec3> = {
  ailes: [-0.36, 0.0, 0.03],
  queue: [0, 0.07, -0.29],
  fuselage: [0, 0.06, -0.08],
  moteurs: [0.2, -0.03, 0.12],
};

/** Impacts : ailes, queue, fuselage ; jamais les moteurs ni le cockpit. normal = direction de la surface. */
export type Hole = { p: Vec3; n: Vec3; zone: 'ailes' | 'queue' | 'fuselage'; k: number };
export const HOLES: Hole[] = (() => {
  const out: Hole[] = [];
  let seed = 11;
  const r = () => hash(seed++);
  // Ailes (dessus) : hors des nacelles (|x| ≈ 0,14 et 0,27).
  while (out.filter((h) => h.zone === 'ailes').length < 16) {
    const x = (r() < 0.5 ? -1 : 1) * (0.06 + 0.34 * r());
    const ax = Math.abs(x);
    if (Math.abs(ax - 0.14) < 0.05 || Math.abs(ax - 0.27) < 0.05) continue;
    const z = -0.02 + 0.09 * r();
    out.push({ p: [x, 0.008, z], n: [0, 1, 0], zone: 'ailes', k: out.length });
  }
  // Queue : empennage horizontal + dérive.
  for (let i = 0; i < 5; i++) out.push({ p: [-0.13 + 0.26 * r(), 0.017, -0.305 + 0.05 * r()], n: [0, 1, 0], zone: 'queue', k: out.length });
  for (let i = 0; i < 3; i++) {
    const side = i % 2 ? 1 : -1;
    out.push({ p: [side * 0.008, 0.035 + 0.07 * r(), -0.3 + 0.05 * r()], n: [side, 0, 0], zone: 'queue', k: out.length });
  }
  // Fuselage : dessus et flancs, entre la queue et le cockpit.
  for (let i = 0; i < 11; i++) {
    const a = -1.2 + 2.4 * r();
    const z = -0.2 + 0.3 * r();
    out.push({ p: [Math.sin(a) * 0.057, Math.cos(a) * 0.057, z], n: [Math.sin(a), Math.cos(a), 0], zone: 'fuselage', k: out.length });
  }
  return out;
})();
export const COUNTS = { ailes: 16, queue: 8, fuselage: 11, moteurs: 0 };

/** Apparition d'un impact : déjà là au hook, effacés pendant « 1943 », puis ils « criblent » la maquette. */
export const holeState = (h: Hole, f: number) => {
  const hookOn = 1 - lerp(f, [KEY.y1943 - 6, KEY.y1943 + 2], [0, 1]);
  const t0 = KEY.cribles - 6 + (h.k % 35) * 0.9;
  const s = Math.max(hookOn, popAt(f, t0, 10));
  const zoneAt = { ailes: KEY.ailes, queue: KEY.queue, fuselage: KEY.fuselage }[h.zone];
  const pulse = window01(f, zoneAt - 2, zoneAt + 3, zoneAt + 10, zoneAt + 18);
  // « rentrer quand même » : les impacts virent au vert menthe (zones où l'on survit).
  const heal = lerp(f, [KEY.touche9 + (h.k % 9) * 1.2, KEY.touche9 + 8 + (h.k % 9) * 1.2], [0, 1]) * (1 - lerp(f, [KEY.biais + 30, KEY.lecons + 10], [0, 1]));
  return { s: s * (1 + 0.6 * pulse), heal, pulse };
};

/** Plaques de blindage : sur les zones touchées (« on renforce »), puis elles volent vers les moteurs. */
export const PLATES: { from: Vec3; size: [number, number, number] }[] = [
  { from: [-0.35, 0.016, 0.03], size: [0.11, 0.012, 0.12] },
  { from: [0.35, 0.016, 0.03], size: [0.11, 0.012, 0.12] },
  { from: [0, 0.03, -0.285], size: [0.22, 0.012, 0.075] },
  { from: [0, 0.066, -0.06], size: [0.07, 0.012, 0.2] },
];
export const plateState = (k: number, f: number) => {
  const on = popAt(f, KEY.renforce + k * 3, 12);
  const fly = lerp(f, [KEY.renforcez + k * 2, KEY.renforcez + 14 + k * 2], [0, 1]);
  const eng = ENGINES[k];
  const to: Vec3 = [eng[0], eng[1] + 0.045, eng[2]];
  const arc = Math.sin(fly * Math.PI) * 0.14;
  const p = mix3(PLATES[k].from, to, fly);
  return { at: [p[0], p[1] + arc, p[2]] as Vec3, s: on, fly, size: PLATES[k].size };
};
/** Moteurs dorés : au hook (« aucun trou »), protégés (« renforcez les moteurs »), alerte (« fragile »). */
export const engineGlow = (f: number) => {
  const hook = window01(f, 0, 1, KEY.y1943 - 8, KEY.y1943);
  const zero = window01(f, KEY.moteurs4 - 2, KEY.moteurs4 + 6, KEY.generaux - 2, KEY.generaux + 6);
  const armor = window01(f, KEY.moteurs6 - 4, KEY.moteurs6 + 4, KEY.fou, KEY.fou + 8);
  const fragile = window01(f, KEY.fragile - 4, KEY.fragile + 4, KEY.ils + 6, KEY.ils + 14);
  return { gold: Math.max(hook, zero, armor), red: fragile };
};

/** Pistes du terrain sur la carte : 8 places ; 5 avions rentrés, 3 manquants (fantômes qui s'effacent). */
export const SPOTS: Vec3[] = Array.from({ length: 8 }, (_, i) => [-0.6 + i * 0.163, TABLE_TOP + 0.004, 0.25] as Vec3);
export const RETURNED = [0, 1, 3, 4, 6];
export const MISSING = [2, 5, 7];
export const tokenState = (i: number, f: number) => {
  const k = RETURNED.indexOf(i);
  const arrive = lerp(f, [KEY.rentrent - 10 + k * 5, KEY.rentrent + 14 + k * 5], [0, 1]);
  const start: Vec3 = [-0.7, TABLE_TOP + 0.05, 0.05 + 0.05 * k];
  const p = mix3(start, SPOTS[i], arrive);
  return { at: [p[0], p[1] + 0.02 * Math.sin(arrive * Math.PI), p[2]] as Vec3, s: arrive > 0.001 ? 1 : 0, yaw: -Math.PI / 2 + (1 - arrive) * 0.5 };
};
export const ghostTokenState = (i: number, f: number) => {
  const k = MISSING.indexOf(i);
  const on = window01(f, KEY.touchesMot - 2 + k * 3, KEY.touchesMot + 6 + k * 3, KEY.jamais + 4 + k * 3, KEY.jamais + 20 + k * 3);
  const drift = lerp(f, [KEY.jamais, KEY.jamais + 22], [0, 1]);
  return { at: [SPOTS[i][0], SPOTS[i][1] + 0.03 + 0.1 * drift, SPOTS[i][2] - 0.05 * drift] as Vec3, o: on };
};
/** Places vides qui clignotent (« jamais rentrés »). */
export const spotBlink = (f: number) => window01(f, KEY.jamais - 4, KEY.jamais + 2, KEY.trous - 6, KEY.trous) * (0.6 + 0.4 * Math.sin(f * 0.5));

/** Avions fantômes (ceux qui ont disparu) en cercle autour de la survivante, puis effacés (« on oublie »). */
export const ghostRing = (f: number) =>
  window01(f, KEY.biais - 4, KEY.biais + 14, KEY.oublie, KEY.oublie + 26);

/** Aujourd'hui : sa chambre. Fauteuil (assise à 0,45 m), table d'appoint avec la lampe et la maquette. */
export const CHAIR_AT: Vec3 = [0, 0, -0.32];
export const HERO_SIT: Vec3 = [0, -0.34, -0.3];
export const HERO_HEAD: Vec3 = [0, 1.31, -0.36];
export const SIDE_AT: Vec3 = [0.66, 0, -0.34];
export const SIDE_TOP = 0.56;
export const TOY_AT: Vec3 = [0.6, SIDE_TOP + 0.06, -0.24];
export const TOY_SCALE = 0.36;
export const A_CTA: Vec3 = [0, 0, 0];
const CTA_HEAD: Vec3 = [0, 1.64, 0.02];
/** Il pose son téléphone sur la table d'appoint (« alors »). */
export const phoneDown = (f: number) => lerp(f, [KEY.alors - 4, KEY.alors + 18], [0, 1]);
/** Avions fantômes au-dessus de lui (« ceux qui ne sont pas revenus »). */
export const roomGhosts = (f: number) => window01(f, KEY.ou - 6, KEY.ou + 10, CTA_FROM - 6, CTA_FROM);

/* -------------------------------------------------------------------------- */
/*  Découpage : un plan par groupe de mots, une coupe à chaque phrase             */
/* -------------------------------------------------------------------------- */

const C = (sid: string, needle: string) => CHUNKS.find((c) => c.sentence === sid && c.text.toLowerCase().includes(needle))?.from ?? S[sid].from;

export type ShotId =
  | 'hook' | 'hookWide' | 'engine' | 'room' | 'wald' | 'general' | 'raison'
  | 'map' | 'holes' | 'count' | 'tail' | 'nothing' | 'engines'
  | 'generals' | 'renforce' | 'touches' | 'waldIntro' | 'shake' | 'non' | 'moteurs'
  | 'stare' | 'stare2' | 'fou' | 'because' | 'hitEngines' | 'never' | 'counted'
  | 'holesNot' | 'fragile' | 'ils' | 'touche' | 'rentrer' | 'biais' | 'lecons' | 'restes' | 'oublie'
  | 'toi' | 'jours' | 'feed' | 'seize' | 'devenu' | 'million' | 'partout' | 'milliers' | 'lache' | 'galerent' | 'personne'
  | 'alors' | 'reussite' | 'question' | 'ou' | 'revenus'
  | 'cta' | 'cta2' | 'cta3';

export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'hook' },
  { from: C('c1', 'là où'), id: 'hookWide' },
  { from: C('c1', 'aucun'), id: 'engine' },
  { from: S.c2.from, id: 'room' },
  { from: C('c2', 'mathématicien'), id: 'wald' },
  { from: C('c2', 'conseil'), id: 'general' },
  { from: C('c2', 'raison'), id: 'raison' },
  { from: S.c3.from, id: 'map' },
  { from: C('c3', 'criblés'), id: 'holes' },
  { from: S.c4.from, id: 'count' },
  { from: C('c4', 'queue'), id: 'tail' },
  { from: C('c4', 'presque'), id: 'nothing' },
  { from: C('c4', 'moteurs'), id: 'engines' },
  { from: S.c5.from, id: 'generals' },
  { from: C('c5', 'renforce'), id: 'renforce' },
  { from: C('c5', 'touchés'), id: 'touches' },
  { from: S.c6.from, id: 'waldIntro' },
  { from: C('c6', 'secoue'), id: 'shake' },
  { from: C('c6', 'non'), id: 'non' },
  { from: C('c6', 'moteurs'), id: 'moteurs' },
  { from: S.c7.from, id: 'stare' },
  { from: C('c7', 'regardent'), id: 'stare2' },
  { from: C('c7', 'fou'), id: 'fou' },
  { from: S.c8.from, id: 'because' },
  { from: C('c8', 'touchés'), id: 'hitEngines' },
  { from: C('c8', 'jamais'), id: 'never' },
  { from: C('c8', 'compte'), id: 'counted' },
  { from: S.c9.from, id: 'holesNot' },
  { from: C('c9', 'fragile'), id: 'fragile' },
  { from: C('c9', 'ils'), id: 'ils' },
  { from: C('c9', 'touché'), id: 'touche' },
  { from: C('c9', 'rentrer'), id: 'rentrer' },
  { from: S.c10.from, id: 'biais' },
  { from: C('c10', 'leçons'), id: 'lecons' },
  { from: C('c10', 'restés'), id: 'restes' },
  { from: C('c10', 'oublie'), id: 'oublie' },
  { from: S.c11.from, id: 'toi' },
  { from: C('c11', 'jours'), id: 'jours' },
  { from: S.c12.from, id: 'feed' },
  { from: C('c12', '16'), id: 'seize' },
  { from: C('c12', 'devenu'), id: 'devenu' },
  { from: C('c12', 'millionnaire'), id: 'million' },
  { from: C('c12', 'partout'), id: 'partout' },
  { from: S.c13.from, id: 'milliers' },
  { from: C('c13', 'lâché'), id: 'lache' },
  { from: C('c13', 'galèrent'), id: 'galerent' },
  { from: C('c13', 'personne'), id: 'personne' },
  { from: S.c14.from, id: 'alors' },
  { from: C('c14', 'réussite'), id: 'reussite' },
  { from: C('c14', 'question'), id: 'question' },
  { from: C('c14', 'où sont'), id: 'ou' },
  { from: C('c14', 'revenus'), id: 'revenus' },
  { from: S.c15.from, id: 'cta' },
  { from: S.c15.from + 48, id: 'cta2' },
  { from: S.c15.from + 96, id: 'cta3' },
];
export const CUTS: number[] = SHOTS.map((s) => s.from);
export const shotAt = (vf: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k].from <= vf) i = k;
  return { i, id: SHOTS[i].id, t: vf - SHOTS[i].from, len: (SHOTS[i + 1]?.from ?? VIDEO_DURATION) - SHOTS[i].from };
};

/* -------------------------------------------------------------------------- */
/*  Caméra                                                                      */
/* -------------------------------------------------------------------------- */

export type Cam = { pos: Vec3; target: Vec3; focus: Vec3; fov: number; range?: number };
const orbit = (c: Vec3, r: number, az: number, h: number): Vec3 => [c[0] + Math.sin(az) * r, h, c[2] + Math.cos(az) * r];
/** Caméra qui s'approche doucement d'une cible : départ -> arrivée, même visée. */

/**
 * Vise un sujet : renvoie la cible de la caméra placée en pos pour que le point p tombe à (xFrac, yFrac) de l'écran
 * (yFrac 0,4 = tête sous les sous-titres ; 0,56 = objet un peu sous le centre).
 */
const aim = (pos: Vec3, p: Vec3, yFrac: number, fov: number, xFrac = 0.5): Vec3 => {
  const dx = p[0] - pos[0];
  const dy = p[1] - pos[1];
  const dz = p[2] - pos[2];
  const dh = Math.hypot(dx, dz);
  const D = Math.hypot(dh, dy);
  const t = Math.tan((fov * Math.PI) / 360);
  const e = Math.atan2(dy, dh) - Math.atan((0.5 - yFrac) * 2 * t);
  const th = Math.atan2(dx, dz) + Math.atan((xFrac - 0.5) * 2 * t * (WIDTH / HEIGHT));
  return [pos[0] + D * Math.sin(th) * Math.cos(e), pos[1] + D * Math.sin(e), pos[2] + D * Math.cos(th) * Math.cos(e)];
};
/** Plan fixe qui se rapproche un peu (push) : de a vers b, sujet p à (xFrac, yFrac). */
const shot = (a: Vec3, b: Vec3, p: Vec3, u: number, fov: number, yFrac: number, xFrac = 0.5, focus: Vec3 = p, range = 1.2): Cam => {
  const pos = mix3(a, b, u);
  return { pos, target: aim(pos, p, yFrac, fov, xFrac), focus, fov, range };
};
/** Plan sur un visage : à dist mètres, azimut az par rapport à l'orientation du personnage, hauteur relative dh. */
const face = (head: Vec3, rot: number, dist: number, az: number, dh: number, fov: number, u: number, yFrac = 0.42, xFrac = 0.5): Cam => {
  const at = (d: number): Vec3 => [head[0] + Math.sin(rot + az) * d, head[1] + dh, head[2] + Math.cos(rot + az) * d];
  return shot(at(dist), at(dist - 0.1), head, u, fov, yFrac, xFrac, head, 0.9);
};
/** Objet vu à distance dist, azimut az (0 = depuis +z), élévation el (rad). */
const obj = (p: Vec3, dist: number, az: number, el: number, fov: number, u: number, yFrac = 0.56, drift = 0.08, xFrac = 0.5): Cam => {
  const at = (d: number): Vec3 => [p[0] + Math.sin(az) * Math.cos(el) * d, p[1] + Math.sin(el) * d, p[2] + Math.cos(az) * Math.cos(el) * d];
  return shot(at(dist), at(dist - drift), p, u, fov, yFrac, xFrac, p, Math.max(0.5, dist * 0.6));
};
const HEADS_MID: Vec3 = [0, 1.64, -0.8];

const shotCam = (id: ShotId, t: number, len: number, vf: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  const PL = planePose(vf).at;
  const eng = planeToWorld(ENGINES[2], vf);
  const engs = mix3(planeToWorld(ENGINES[1], vf), eng, 0.5);
  const wingL = planeToWorld([-0.3, 0, 0.03], vf);
  const tail = planeToWorld([0, 0.05, -0.29], vf);
  const toy = TOY_AT;
  const G = GEN_HEAD;
  const Wd = WALD_HEAD;
  const H = HERO_HEAD;
  switch (id) {
    /* --- 1943 : la salle de crise --- */
    case 'hook': // dans l'axe Wald -> maquette : la maquette criblée devant, Wald derrière (contre-plongée)
      return shot([-1.3, 1.2, 1.28], [-1.2, 1.2, 1.18], Wd, u, 44, 0.35, 0.55, PL, 2.2);
    case 'hookWide': // les deux hommes de part et d'autre de la table
      return shot([-0.5, 1.55, 3.3], [-0.42, 1.55, 3.18], HEADS_MID, u, 44, 0.38, 0.5, PL, 2.6);
    case 'engine': // téléobjectif : un moteur sans aucun trou (doré)
      return obj(eng, 1.2, 0.55, 0.3, 24, u, 0.56);
    case 'room': // plan d'ensemble : 1943, la table des cartes sous la lampe
      return shot([0, 1.9, 4.2], [0, 1.88, 4.05], HEADS_MID, u, 44, 0.4, 0.5, PL, 3);
    case 'wald': // Wald, le mathématicien
      return face(Wd, WALD_ROT, 1.7, -0.35, -0.05, 36, u);
    case 'general': // le général, sceptique
      return face(G, GEN_ROT, 1.8, 0.35, -0.05, 36, u);
    case 'raison': // Wald sourit : il a raison
      return face(Wd, WALD_ROT, 1.45, -0.12, 0, 34, u, 0.43);
    case 'map': // en plongée : les avions rentrent se garer sur la carte
      return shot([-0.1, 2.3, 1.05], [-0.08, 2.22, 1.0], [-0.05, TABLE_TOP, 0.22], u, 40, 0.62, 0.5, [-0.05, TABLE_TOP, 0.22], 1.2);
    case 'holes': // la maquette se crible d'impacts
      return obj(PL, 1.3, -0.65, 0.48, 34, u);
    case 'count': // on compte : les ailes
      return obj(wingL, 1.1, -0.6, 0.5, 30, u, 0.58);
    case 'tail': // la queue, le fuselage
      return obj(mix3(tail, PL, 0.3), 1.05, -1.1, 0.45, 32, u, 0.56);
    case 'nothing': // on glisse le long de l'aile jusqu'aux moteurs
      return shot(add(eng, [0.95, 0.5, 0.8]), add(eng, [0.68, 0.38, 0.66]), eng, u, 30, 0.56);
    case 'engines': // téléobjectif : les moteurs, intacts
      return obj(engs, 1.15, 0.35, 0.28, 24, u, 0.56);
    case 'generals': // contre-plongée : les généraux sont formels
      return face(G, GEN_ROT, 1.6, 0.15, -0.5, 36, u, 0.4);
    case 'renforce': // il montre les ailes : les plaques de blindage se posent
      return shot([1.3, 1.25, 1.28], [1.2, 1.25, 1.18], G, u, 44, 0.35, 0.45, PL, 2.2);
    case 'touches': // les plaques sur les zones touchées
      return obj(wingL, 1.1, -0.55, 0.48, 30, u, 0.58);
    case 'waldIntro': // Abraham Wald
      return face(Wd, WALD_ROT, 1.55, -0.08, 0, 34, u, 0.43);
    case 'shake': // il secoue la tête (trois quarts profil)
      return face(Wd, WALD_ROT, 1.6, -0.95, 0, 34, u, 0.43);
    case 'non': // « renforcez les moteurs » : les plaques s'envolent vers les moteurs
      return shot([-1.35, 1.5, 1.4], [-1.25, 1.5, 1.3], Wd, u, 44, 0.34, 0.55, PL, 2.2);
    case 'moteurs': // les moteurs blindés, dorés
      return obj(engs, 1.15, 0.6, 0.32, 24, u, 0.56);
    case 'stare': // les généraux le dévisagent
      return shot([-0.35, 1.6, 3.2], [-0.3, 1.6, 3.08], HEADS_MID, u, 44, 0.4, 0.5, G, 2.4);
    case 'stare2': // le général, sourcils levés
      return face(G, GEN_ROT, 1.45, 0.22, 0, 34, u, 0.43);
    case 'fou': // Wald, imperturbable
      return face(Wd, WALD_ROT, 1.35, -0.2, 0.02, 32, u, 0.43);
    case 'because': // plongée sur le terrain : 5 avions garés, 3 places vides
      return shot([0.0, 2.25, 1.1], [0.0, 2.18, 1.04], [0, TABLE_TOP, 0.22], u, 40, 0.6, 0.5, [0, TABLE_TOP, 0.25], 1.2);
    case 'hitEngines': // les fantômes sur les places vides
      return shot([0.35, 1.75, 0.95], [0.32, 1.7, 0.9], SPOTS[5], u, 32, 0.58, 0.5, SPOTS[5], 0.8);
    case 'never': // ils s'effacent : jamais rentrés
      return shot([-0.35, 1.85, 1.05], [-0.3, 1.8, 1.0], SPOTS[2], u, 34, 0.58, 0.5, SPOTS[2], 0.9);
    case 'counted': // ils ne sont pas dans les comptes
      return shot([0, 1.35, 2.4], [0, 1.35, 2.28], HEADS_MID, u, 42, 0.38, 0.5, PL, 2.2);
    case 'holesNot': // les trous ne montrent pas…
      return obj(PL, 1.25, 2.4 - 0.15 * u, 0.42, 32, 0, 0.56);
    case 'fragile': // … où l'avion est fragile : les moteurs en alerte
      return obj(engs, 1.2, 0.45, 0.3, 24, u, 0.56);
    case 'ils': // les impacts, de près
      return obj(wingL, 1.15, -0.7, 0.45, 30, u, 0.58);
    case 'touche': // ils virent au vert : touché… mais rentré
      return obj(PL, 1.3, 0.9 + 0.1 * u, 0.42, 32, 0, 0.56);
    case 'rentrer': // la maquette décolle : elle rentre quand même
      return obj(PL, 1.35, 0.85, 0.12, 30, u, 0.52);
    case 'biais': // contre-plongée : la survivante, entourée des avions disparus
      return shot([0, 1.0, 2.0], [0, 1.0, 1.88], add(PL, [0, 0.15, 0]), u, 40, 0.52, 0.5, PL, 1.8);
    case 'lecons': // les deux hommes autour de la survivante
      return shot([0, 1.85, 3.6], [0, 1.83, 3.45], HEADS_MID, u, 42, 0.38, 0.5, PL, 3);
    case 'restes': // la survivante brille
      return obj(PL, 1.1, 0.5, 0.32, 30, u, 0.54);
    case 'oublie': // on recule : les fantômes s'effacent dans le noir
      return shot([0, 2.0, 2.6], [0, 2.4, 3.8], PL, u, 40, 0.68, 0.5, PL, 2.6);

    /* --- Aujourd'hui : sa chambre --- */
    case 'toi': // dans son fauteuil, le téléphone à la main
      return shot([0, 1.35, 2.0], [0, 1.35, 1.88], H, u, 40, 0.4, 0.5, H, 1.4);
    case 'jours': // son visage éclairé par l'écran
      return face(H, 0, 1.3, 0.25, -0.08, 32, u, 0.42);
    case 'feed': // le fil : « il a lâché l'école à 16 ans »
      return shot([-0.75, 1.4, 1.6], [-0.7, 1.4, 1.5], H, u, 38, 0.36, 0.5, H, 1.3);
    case 'seize': // ses yeux s'écarquillent
      return face(H, 0, 1.25, 0, 0, 30, u, 0.4);
    case 'devenu':
      return shot([0.8, 1.35, 1.6], [0.74, 1.35, 1.5], H, u, 38, 0.36, 0.5, H, 1.3);
    case 'million': // légère contre-plongée : impressionné
      return shot([-0.2, 1.0, 1.5], [-0.18, 1.0, 1.4], H, u, 36, 0.38, 0.5, H, 1.2);
    case 'partout': // on recule : les réussites partout autour de lui
      return shot([0, 1.5, 2.6], [0, 1.55, 2.9], H, u, 40, 0.45, 0.5, H, 2);
    case 'milliers': // encore plus loin : les milliers d'autres
      return shot([0, 2.2, 3.8], [0, 2.25, 4.0], H, u, 44, 0.48, 0.5, H, 3);
    case 'lache':
      return shot([1.4, 1.35, 1.3], [1.3, 1.35, 1.22], H, u, 38, 0.42, 0.5, H, 1.6);
    case 'galerent': // il fronce les sourcils
      return face(H, 0, 1.3, -0.3, 0, 32, u, 0.42);
    case 'personne': // il baisse le téléphone
      return shot([0, 1.42, 1.9], [0, 1.42, 1.78], H, u, 40, 0.4, 0.5, H, 1.4);
    case 'alors': // il pose le téléphone, se tourne vers la maquette
      return shot([-0.45, 1.35, 1.75], [-0.4, 1.35, 1.65], H, u, 40, 0.4, 0.4, H, 1.5);
    case 'reussite': // le téléphone posé à côté de la maquette
      return obj(mix3(toy, [SIDE_AT[0] - 0.05, SIDE_TOP, SIDE_AT[2] + 0.06], 0.5), 1.0, 0.3, 0.38, 26, u, 0.56);
    case 'question': // la maquette : la question de Wald
      return obj(toy, 0.95, -0.42, 0.2, 24, u, 0.52);
    case 'ou': // il réfléchit
      return face(H, 0, 1.35, -0.3, 0.02, 32, u, 0.45);
    case 'revenus': // les avions fantômes au-dessus de lui
      return shot([0, 1.55, 2.6], [0, 1.55, 2.45], [0, 1.55, -0.5], u, 42, 0.42, 0.5, H, 2);

    /* --- Fin --- */
    case 'cta':
    case 'cta2':
    case 'cta3': {
      const az = id === 'cta' ? mixN(0.25, 0.2, u) : id === 'cta2' ? mixN(-0.25, -0.3, u) : mixN(0.03, -0.03, u);
      const h = id === 'cta' ? 1.45 : id === 'cta2' ? 1.85 : 1.6;
      return { pos: orbit([0, 0, 0], 3.3, az, h), target: [0, 1.4, 0], focus: CTA_HEAD, fov: 44, range: 1.6 };
    }
  }
};

/** Plans « à lire » (bulles, cartes, étiquettes) : coups de zoom atténués. */
const SOFT: ShotId[] = ['room', 'map', 'count', 'tail', 'engines', 'because', 'hitEngines', 'never', 'feed', 'seize', 'devenu', 'million', 'partout', 'milliers', 'lache', 'galerent', 'personne', 'cta', 'cta2', 'cta3'];

/** Caméra en temps vidéo : petit « snap » d'entrée de plan et coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): Cam => {
  const { id, t, len } = shotAt(videoFrame);
  const base = shotCam(id, t, len, videoFrame);
  const soft = SOFT.includes(id) ? 0.2 : 1;
  let punch = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) punch += 0.035 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  const snap = videoFrame === 0 ? 0 : 0.03 * Math.exp(-t / 4);
  const k = (punch + snap) * soft;
  const [tx, ty, tz] = base.target;
  const pos: Vec3 = [base.pos[0] + (tx - base.pos[0]) * k, base.pos[1] + (ty - base.pos[1]) * k, base.pos[2] + (tz - base.pos[2]) * k];
  return { ...base, pos };
};

/**
 * Projette un point 3D à l'écran (pixels) pour la caméra de la frame vidéo : les éléments 2D du motion design
 * (étiquettes, bulles, pastilles) suivent ainsi le décor. depth = distance à la caméra (pour l'échelle).
 */
export const project = (p: Vec3, videoFrame: number): { x: number; y: number; depth: number; visible: boolean } => {
  const { pos, target, fov } = cameraVideo(videoFrame);
  const f = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  const fw = [f[0] / fl, f[1] / fl, f[2] / fl];
  let r = [-fw[2], 0, fw[0]];
  const rl = Math.hypot(r[0], r[2]) || 1;
  r = [r[0] / rl, 0, r[2] / rl];
  const up = [r[1] * fw[2] - r[2] * fw[1], r[2] * fw[0] - r[0] * fw[2], r[0] * fw[1] - r[1] * fw[0]];
  const d = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]];
  const xc = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
  const yc = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
  const zc = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2];
  const ty = Math.tan(((fov * Math.PI) / 180) / 2);
  const tx = ty * (WIDTH / HEIGHT);
  return { x: ((xc / (zc * tx)) * 0.5 + 0.5) * WIDTH, y: (0.5 - (yc / (zc * ty)) * 0.5) * HEIGHT, depth: zc, visible: zc > 0.1 };
};
