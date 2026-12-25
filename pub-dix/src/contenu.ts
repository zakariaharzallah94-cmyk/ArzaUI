export const SEQ = 'http://127.0.0.1:8126';
export const JAUNE = '#ffd61f', NOIR = '#101010';
// Secondes du film. son.py lit les mêmes valeurs : début de chaque monde (a_), réponse (r_), téléphone (t_).
export const T = {
  a_cape: 0, r_cape: 1.4, t_cape: 2.3, a_lunettes: 4.75, r_lunettes: 5.6, t_lunettes: 6.15, a_trattoria: 7.5, r_trattoria: 8.3, t_trattoria: 8.9, a_vauquelot: 10.2, r_vauquelot: 11.05, t_vauquelot: 11.6,
  a_choco: 13.0, r_choco: 13.85, t_choco: 14.4, a_tierce: 15.75, r_tierce: 16.75, t_tierce: 17.25, a_lormeau: 18.6, r_lormeau: 19.4, t_lormeau: 19.95, a_lagrive: 21.3, r_lagrive: 22.2, t_lagrive: 22.75,
  a_altana: 24.05, r_altana: 24.85, t_altana: 25.4, a_piscine: 26.7, r_piscine: 27.6, t_piscine: 28.15, a_mur: 29.6, prix: 31.0, a_fin: 33.0, vide: 35.12, boucle: 37.3, fin: 37.8,
};
export const DUREE = 37.8;
type K = [number, number][];
// q : question, r : réponse dans la police du site, s : ce que fait le client, f : temps du film 3D (secondes depuis a_ → image du film), d : doigt sur la page (image filmée, x, y, clic)
export type Monde = { id: string; q: string; r: string; s: string; pol: string; corps: number; enc: string; fond: string; txt: string; lux?: boolean; f: K; d: [number, number, number, number?][]; ry: number; yq?: number; enr?: string };
export const MONDES: Monde[] = [
  { id: 'cape', q: 'Devine le métier.', r: 'Couture', s: 'Et ça, c’est son site.', pol: 'Josefin', corps: 210, enc: '#fff', fond: '#e9e2d8', txt: '#2a0f1e', f: [[0, 17], [1.15, 38], [1.4, 50], [1.85, 84], [2.4, 106], [2.9, 112]], d: [[0, 820, 1560], [28, 456, 1349, 1], [54, 624, 1349, 1], [80, 820, 1600]], ry: -9 },
  { id: 'lunettes', q: 'Et là ?', r: 'Lunetier', s: 'Le client essaie.', pol: 'Hepta', corps: 190, enc: '#fff', fond: '#b9b2d6', txt: '#241a3a', f: [[0, 0], [0.75, 15], [1.0, 60], [1.45, 112], [2.2, 150]], d: [[0, 747, 640], [34, 347, 800], [70, 773, 1067], [96, 453, 1253]], ry: 8 },
  { id: 'trattoria', q: 'Facile.', r: 'Restaurant', s: 'Il réserve.', pol: 'Caprasimo', corps: 178, enc: '#fff3df', fond: '#b8230c', txt: '#fff3df', f: [[0, 0], [0.7, 22], [0.75, 72], [0.85, 92], [1.15, 124], [1.5, 152], [2.2, 160]], d: [[0, 980, 700], [20, 894, 311, 1], [38, 723, 799, 1], [56, 696, 1287, 1], [80, 760, 1420]], ry: -7 },
  { id: 'vauquelot', q: 'Et ça ?', r: 'Menuisier', s: 'Il règle son escalier.', pol: 'Besley', corps: 178, enc: '#fff', fond: '#7d957c', txt: '#fff', f: [[0, 22], [0.72, 40], [0.95, 78], [1.25, 118], [1.6, 150], [2.2, 160]], d: [[0, 481, 956], [16, 481, 956], [44, 873, 956], [56, 510, 1217], [86, 866, 1217]], ry: 7 },
  { id: 'choco', q: 'Tu salives ?', r: 'Chocolatier', s: 'Il remplit sa boîte.', pol: 'Rozha', corps: 176, enc: '#fbf3e4', fond: '#2a1108', txt: '#fbf3e4', lux: true, f: [[0, 66], [0.75, 90], [0.95, 150], [1.3, 190], [1.7, 226]], d: [[0, 540, 1750], [18, 214, 1429, 1], [32, 866, 1429, 1], [46, 540, 1404, 1], [60, 214, 1429, 1]], ry: -8 },
  { id: 'tierce', q: 'Écoute.', r: 'Horloger', s: 'Il choisit son cadran.', pol: 'Federo', corps: 190, enc: '#fff', enr: '#141a29', yq: 1046, fond: '#d8d0c6', txt: '#141a29', lux: true, f: [[0, 109], [0.82, 103], [1.2, 44], [1.6, 20], [2.2, 8]], d: [[0, 800, 1700], [22, 540, 1594, 1], [54, 540, 1368, 1]], ry: 8 },
  { id: 'lormeau', q: 'Il pleut…', r: 'Couvreur', s: 'Il a sa réponse.', pol: 'Sofia', corps: 260, enc: '#1a2735', enr: '#fff', fond: '#0f6875', txt: '#fff', f: [[0, 0], [0.68, 14], [0.9, 118], [1.4, 142], [2, 160]], d: [[0, 800, 1000], [22, 540, 619, 1], [52, 540, 381, 1], [80, 840, 900]], ry: -8 },
  { id: 'lagrive', q: 'Regarde bien.', r: 'Carrossier', s: 'Il montre la bosse.', pol: 'Saira', corps: 220, enc: '#fff', fond: '#f6b900', txt: '#161718', f: [[0, 8], [0.75, 50], [0.95, 74], [1.25, 112], [2, 150]], d: [[0, 760, 900], [22, 868, 507, 1], [52, 540, 1088, 1], [80, 840, 1400]], ry: 8 },
  { id: 'altana', q: 'Là-haut ?', r: 'Hôtel', s: 'Il choisit sa chambre.', pol: 'Tenor', corps: 220, enc: '#fff', fond: '#0b1a33', txt: '#fff', f: [[0, 20], [0.7, 60], [1.3, 142], [2, 160]], d: [[0, 860, 1600], [20, 540, 1307, 1], [44, 540, 1055, 1], [70, 860, 1300]], ry: -8 },
  { id: 'piscine', q: 'Dernier.', r: 'Pisciniste', s: 'Il dessine son bassin.', pol: 'Philosopher', corps: 196, enc: '#0a333b', fond: '#0b5561', txt: '#fff', f: [[0, 4], [0.7, 48], [1.25, 94], [1.9, 100]], d: [[0, 651, 1355], [14, 651, 1355], [42, 928, 1355], [54, 540, 1627], [82, 873, 1627]], ry: 7 },
];
