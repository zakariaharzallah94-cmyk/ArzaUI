/*
 * Nouvelle identité « studio premium » : trois pistes de couleurs, à comparer sur la même scène.
 * Chaque palette décrit le studio 3D (fond arrondi, lumières) et le motion design 2D (textes, pastilles, jauge).
 */
export type Palette = {
  name: string;
  /** Fond du studio (cyclo) : couleur de base, et teinte du haut (dégradé du brouillard). */
  bg: string;
  bgTop: string;
  /** Lumières : principale (softbox), contre-jour, débouchage. */
  key: string;
  rim: string;
  fill: string;
  /** Halo peint sur le fond, derrière le personnage. */
  halo: string;
  /** Couleur d'accent (mots-clés, pastilles, jauge) et secondaire (formes). */
  accent: string;
  accent2: string;
  accent3: string;
  /** Textes : couleur principale et contour/ombre. */
  ink: string;
  inkShadow: string;
  /** Personnage. */
  skin: string;
  hair: string;
  hoodie: string;
  pants: string;
  shoe: string;
};

export const PALETTES: Record<string, Palette> = {
  // Crème & corail : clair, chaleureux, « studio produit » (Apple, Headspace).
  creme: {
    name: 'Crème & Corail',
    bg: '#f3e6d6',
    bgTop: '#fbf4ea',
    key: '#fff4e6',
    rim: '#ffd0b8',
    fill: '#d9e4ff',
    halo: '#fff8ef',
    accent: '#ff5a4e',
    accent2: '#ffc65c',
    accent3: '#7fc8a9',
    ink: '#1d1a2b',
    inkShadow: 'rgba(29,26,43,0.18)',
    skin: '#f1c7a5',
    hair: '#3a2820',
    hoodie: '#ff6b5c',
    pants: '#2b2f4a',
    shoe: '#fbfaf7',
  },
  // Nuit & Or : sombre mais riche (bleu nuit, lumière ambrée), cinéma de luxe.
  nuit: {
    name: 'Nuit & Or',
    bg: '#1d2850',
    bgTop: '#121a38',
    key: '#ffd7a1',
    rim: '#7fb2ff',
    fill: '#4f66c9',
    halo: '#4f66c9',
    accent: '#f2b544',
    accent2: '#ff8a5c',
    accent3: '#7fb2ff',
    ink: '#fbf6ea',
    inkShadow: 'rgba(5,8,20,0.55)',
    skin: '#f0c4a0',
    hair: '#2a1d18',
    hoodie: '#f4ead8',
    pants: '#26305a',
    shoe: '#fbfaf7',
  },
  // Indigo pop : coloré et moderne (indigo / violet), accents menthe et jaune.
  indigo: {
    name: 'Indigo Pop',
    bg: '#4b37d6',
    bgTop: '#2a1f8a',
    key: '#fff1e2',
    rim: '#5ff2c8',
    fill: '#9b7dff',
    halo: '#a98bff',
    accent: '#ffd84d',
    accent2: '#5ff2c8',
    accent3: '#ff7ab6',
    ink: '#ffffff',
    inkShadow: 'rgba(20,10,70,0.45)',
    skin: '#f3c9a8',
    hair: '#2b1d2e',
    hoodie: '#ffd84d',
    pants: '#231a5e',
    shoe: '#fbfaf7',
  },
};
