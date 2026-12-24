// Pub « 786 » à Ormesson-sur-Marne : montage. Secondes du film ; `de` = image de départ dans public/clips/<clip> (24 i/s d'origine).
// `v` = vitesse (1.25 : 30 images d'origine par seconde, une image sur deux à 60 i/s ; 1.1 : plans où elle parle, synchro avec la voix).
export const T = { hook: 0, suivez: 1.1, marche: 1.75, bienvenue: 2.55, logo: 3.55, ville: 4.4, pince: 5.48, plats: 6.1, bao: 8.42, smash: 9.72, korean: 11.34, escalope: 12.64, bavette: 15.6, encore: 17.86, gourmands: 20.0, magistral: 21.3, vote: 22.86, adresse: 24.96 };
export const DUREE = 27.6;

export type Plan = { t: number; clip: string; de: number; v: number; z?: [number, number]; o?: [number, number]; dy?: number; mat?: number; titre?: [string, string]; num?: number; taille?: [number, number]; haut?: number };
// o = point visé par le zoom (en %), dy = image descendue (px, le mur flou est prolongé en haut), mat = 1re image du détourage
export const PLANS: Plan[] = [
  { t: 0, clip: 'gratine', de: 58, v: 1.25, z: [1.42, 1.3], o: [48, 42] },
  { t: 0.38, clip: 'smash', de: 34, v: 1.25, z: [1.5, 1.36], o: [45, 50] },
  { t: 0.74, clip: 'magistral', de: 10, v: 1.25, z: [1.5, 1.38], o: [55, 52] },
  { t: T.suivez, clip: 'porte', de: 8.5, v: 1.1, z: [1.16, 1.2], o: [42, 26] },
  { t: T.marche, clip: 'porte', de: 25.6, v: 2.75, z: [1.06, 1.12], o: [50, 40] },
  { t: T.bienvenue, clip: 'enseigne', de: 7.8, v: 1.1, z: [1, 1.03], o: [50, 40] },
  { t: T.logo, clip: 'enseigne', de: 34.2, v: 1.1, z: [1.34, 1.42], o: [58, 14] },
  { t: T.ville, clip: 'enseigne', de: 56.6, v: 1.1, z: [1.12, 1.18], o: [52, 42] },
  { t: T.plats, clip: 'gratine', de: 46, v: 1.25, z: [1.02, 1.07], o: [50, 60], dy: 120, mat: 44, titre: ['CHEDDAR', 'BACON'], num: 1, taille: [236, 236], haut: 196 },
  { t: 6.98, clip: 'gratine', de: 84, v: 1.25, z: [1.5, 1.42], o: [30, 78] },
  { t: 7.42, clip: 'pan1', de: 2, v: 1.25, z: [1.5, 1.34], o: [22, 74] },
  { t: T.bao, clip: 'bao', de: 5, v: 1.05, z: [1.05, 1.1], o: [80, 58], dy: 190, mat: 4, titre: ['BAO', 'CHEESE'], num: 2, taille: [262, 262], haut: 176 },
  { t: T.smash, clip: 'smash', de: 13, v: 1.25, z: [1.02, 1.08], o: [45, 55], dy: 90, mat: 12, titre: ['SMASH', 'SMOKY BEEF'], num: 3, taille: [280, 226], haut: 184 },
  { t: 10.86, clip: 'smash', de: 46, v: 1.25, z: [1.62, 1.5], o: [42, 56] },
  { t: T.korean, clip: 'korean', de: 4, v: 1.25, z: [1.02, 1.07], o: [50, 45], dy: 250, mat: 2, titre: ['KOREAN', 'BOWL'], num: 4, taille: [262, 262], haut: 172 },
  { t: T.escalope, clip: 'escalope', de: 3, v: 1.25, z: [1.02, 1.06], o: [50, 50], dy: 330, mat: 2, titre: ['ESCALOPE', 'NORMANDE'], num: 5, taille: [230, 230], haut: 180 },
  { t: 14.36, clip: 'escalope', de: 24, v: 1.25, z: [1.6, 1.44], o: [68, 28] },
  { t: T.bavette, clip: 'bavette', de: 8, v: 1.25, z: [1.02, 1.06], o: [50, 50], dy: 330, mat: 6, titre: ['BAVETTE', 'À POINT'], num: 6, taille: [248, 248], haut: 176 },
  { t: 16.62, clip: 'bavette', de: 56, v: 1.25, z: [1.3, 1.18], o: [52, 42] },
  { t: T.encore, clip: 'naan', de: 8, v: 1.25, z: [1.3, 1.2], o: [65, 62] },
  { t: 18.22, clip: 'sesame', de: 4, v: 1.25, z: [1.34, 1.24], o: [62, 60] },
  { t: 18.58, clip: 'crepe', de: 12, v: 1.25, z: [1.3, 1.2], o: [45, 50] },
  { t: 18.94, clip: 'pates', de: 12, v: 1.25, z: [1.36, 1.24], o: [52, 42] },
  { t: 19.3, clip: 'rouge', de: 6, v: 1.25, z: [1.3, 1.2], o: [70, 34] },
  { t: 19.65, clip: 'steakpan', de: 10, v: 1.25, z: [1.28, 1.2], o: [55, 55] },
  { t: T.gourmands, clip: 'magistral', de: 44, v: 1, z: [1.95, 1.7], o: [42, 47] },
  { t: T.magistral, clip: 'magistral', de: 6, v: 1.25, z: [1.03, 1.1], o: [50, 55], dy: 130, mat: 4, titre: ['LE', 'MAGISTRAL'], num: 7, taille: [226, 226], haut: 178 },
  { t: T.adresse - 0.3, clip: 'enseigne', de: 44, v: 0.4, z: [1.08, 1.02], o: [50, 20] },
];

// Sous-titres : [début, fin, mots avec leur instant, mot fort]
export type Mot = [string, number];
export const TEXTES: { t: number; f: number; mots: Mot[]; fort?: number[] }[] = [
  { t: 1.1, f: 1.75, mots: [['SUIVEZ-MOI !', 1.1]], fort: [0] },
  { t: 2.98, f: 3.55, mots: [['BIENVENUE', 3.0], ['AU', 3.3], ['NOUVEAU', 3.41]] },
  { t: 6.1, f: 6.9, mots: [['ALORS LÀ,', 6.14], ['NOUS AVONS', 6.46]] },
  { t: 6.9, f: 7.42, mots: [['FRITES', 6.94], ['MAISON', 7.17]], fort: [1] },
  { t: 7.42, f: 8.42, mots: [['CHEDDAR,', 7.42], ['BACON', 7.6]], fort: [0, 1] },
  { t: 13.6, f: 14.34, mots: [['ACCOMPAGNÉE', 13.64], ['DE SON', 14.1]] },
  { t: 14.34, f: 15.6, mots: [['RIZ', 14.38], ['SAUCE', 14.62], ['CHAMPIGNONS', 14.8]], fort: [2] },
  { t: 16.45, f: 17.34, mots: [['AVEC SON', 16.49], ['ACCOMPAGNEMENT', 16.82]] },
  { t: 17.34, f: 17.86, mots: [['AU', 17.38], ['CHOIX', 17.47]], fort: [1] },
  { t: 20.06, f: 20.56, mots: [['ET', 20.1], ['ENFIN…', 20.2]] },
  { t: 20.56, f: 21.3, mots: [['POUR LES', 20.6], ['PLUS', 20.73], ['GOURMANDS', 20.86]], fort: [2] },
];
export const VOIX: [string, number][] = [['v0', 1.05], ['v1', 2.55], ['v2a', 6.1], ['v2b', 6.72], ['v3', 8.46], ['v4', 9.36], ['v5', 11.3], ['v6', 12.22], ['v7', 15.6], ['v8', 19.68]];
export const VOTE: [string, number][] = [['gratine', 70], ['bao', 14], ['smash', 40], ['korean', 40], ['escalope', 30], ['bavette', 30], ['magistral', 30]];
