export const SEQ = 'http://127.0.0.1:8124';
export const JAUNE = '#ffd61f', NOIR = '#101010';
// Secondes du film. Chaque site est une suite d'images de la vraie page (filme.cjs), jouée à partir de l'instant indiqué.
export const T = { plat: 6.92, envol: 10.08, hotel: 10.8, zoomHotel: 15.72, toit: 16.28, zoomToit: 24.5, auto: 25.05, teinte: 30.72, flot: 32.92, bois: 33.25, casiers: 35.8, plonge: 36.1, lampe: 38.05, jaune: 39.05, prix: 40.05, marque: 41.65, ferme: 43.85 };
export const DUREE = 44.5;
export const MONDES: { nom: string; seq: string; de: number; n: number; y: number }[] = [
  { nom: 'Restaurant', seq: 'resto', de: 34, n: 60, y: 1328 },
  { nom: 'Hôtel', seq: 'hotel', de: 90, n: 130, y: 640 },
  { nom: 'Toiture', seq: 'toit', de: 96, n: 85, y: 1120 },
  { nom: 'Carrosserie', seq: 'auto', de: 90, n: 75, y: 1080 },
  { nom: 'Menuiserie', seq: 'bois', de: 60, n: 100, y: 940 },
];
