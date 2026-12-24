// Tout ce qui change d'une vidéo à l'autre est ici.
export const DUREE = 11.2;
export const COUL = { fond: '#0B0708', halo: '226,78,44', accent: '#FF6B3D', accent2: '#D9341F' };

export const ACCROCHE = 'Tout part d’une idée.';
export const TITRE = { debut: 'Nos ', mot1: 'projets', mot2: 'mondes' };
export const PARAGRAPHE = ['Une idée, une lumière,', 'une caméra qui bouge.', 'Image par image.'];
export const BOUTON = 'Voir les projets';
export const ONGLETS = ['Tout', 'Vidéos', 'Jeux 3D'];
export const PHRASES = ['Zéro caméra.', 'Que du code.'];
export const MARQUE = 'ARZA';

export type Tuile = { img: string; nom: string; type: string };
const T = (img: string, nom: string, type: string): Tuile => ({ img, nom, type });

// 5 ronds : le 3e est celui en quoi la pilule se transforme.
export const RONDS = [T('noctere-3', 'Noctère', 'Voiture'), T('habitacle-1', 'Habitacle', 'Pub'), T('bois-2', 'Bois-l’Abbé', 'Jeu 3D'), T('aplomb-1', 'Aplomb', 'Logiciel'), T('motion-1', 'Showreel', 'Motion')];
export const FLOTTANTES = [T('noctere-1', 'Noctère', 'Le tunnel'), T('bois-1', 'Bois-l’Abbé', 'La nuit rouge'), T('habitacle-4', 'Habitacle', 'Le rangement'), T('aplomb-1', 'Aplomb', 'Le logiciel')];
export const HEROS = T('bois-2', 'Bois-l’Abbé', 'La nuit de la lune rouge');
export const COULOIR = [T('noctere-2', 'Noctère', 'Feux arrière'), T('habitacle-2', 'Habitacle', 'Pub'), T('bois-3', 'Bois-l’Abbé', 'Jeu 3D'), T('motion-2', 'Showreel', 'Motion'), T('noctere-6', 'Noctère', 'Sous la pluie'), T('aplomb-2', 'Aplomb', 'Le chantier'), T('noctere-4', 'Noctère', 'Le désert'), T('habitacle-3', 'Habitacle', 'Détail'), T('motion-3', 'Showreel', '100 % code'), T('bois-1', 'Bois-l’Abbé', 'Le gardien'), T('noctere-7', 'Noctère', 'La nuit avance'), T('aplomb-3', 'Aplomb', 'Le devis'), T('noctere-3', 'Noctère', 'Le canyon'), T('motion-1', 'Showreel', 'Typo')];
export const MUR = ['noctere-1', 'aplomb-1', 'bois-1', 'habitacle-1', 'motion-1', 'noctere-3', 'bois-3', 'aplomb-2', 'noctere-5', 'habitacle-4', 'motion-2', 'noctere-2', 'aplomb-3', 'bois-2', 'noctere-6', 'habitacle-2', 'motion-3', 'noctere-4', 'aplomb-4', 'habitacle-3', 'noctere-7'];
