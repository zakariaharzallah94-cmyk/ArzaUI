// Table bâtiment → façade, établie d'après les photos de rue. Couleurs réelles ; trame commune de 2,94 m, étage de 2,78 m.
// Colonnes de la palette : 0 mur, 1 accent, 2 encadrement, 3 menuiserie, 4 volet, 5 garde-corps/porte, 6 soubassement, 7 allège, 8 [cadre, volets, linteau, saleté], 9 [allège, stores, allège pleine, garde-corps 1 croix 2 barreaux]
const st = (mur, accent, cadre, men, volet, gc, soub, all, p, q) => ({ pal: [mur, accent, cadre, men, volet, gc, soub, all, p, q] });
export const STYLES = {
  rodin: st(['#cfd2d3', 10], ['#b9c6d3', 6], ['#e8e9e8', 10], ['#e6e8e8'], ['#dfe0de'], ['#3a3d43'], ['#8d8b86', 0], ['#eae8e2'], [0, 0, 0, .55], [.92, .16, 1, 0]),
  bordeaux: st(['#c9c2b4', 2], ['#4b505c', 3], ['#7c2731', 10], ['#e8e6df'], ['#e4e1d8'], ['#7c2731', 10], ['#aaa396', 0], ['#e9e6de'], [.13, 1, .2, .8], [.9, .1, 1, 1]),
  beige: st(['#c9b797', 1], ['#d8c7a6', 0], ['#a89a80', 0], ['#e3e0d6'], ['#d9d3c2'], ['#6d5a48', 10], ['#b7a88c', 0], ['#dcd0b2'], [0, 1, 0, .9], [.95, .12, 1, 2]),
  saumon: st(['#cdbd9f', 0], ['#d97f66', 7], ['#d97f66', 7], ['#e6e3da'], ['#e2ddd0'], ['#8b4336', 10], ['#a99c86', 0], ['#6f8496'], [0, 1, 0, .85], [.95, .1, 1, 1]),
  cannele: st(['#cdbb9a', 1], ['#c4502f', 5], ['#c4502f', 5], ['#e4e1d8'], ['#dcd8cb'], ['#5f768d', 10], ['#b3a588', 0], ['#5f768d'], [0, 1, 0, .85], [.95, .1, 1, 2]),
  blanchi: st(['#bdb3a1', 0], ['#cfc6b4', 7], ['#d8d4ca', 10], ['#e9e8e3'], ['#e2dfd6'], ['#8a8a88', 10], ['#c9bd9f', 7], ['#dedbd2'], [0, 1, 0, 1], [.95, .1, 1, 2]),
  rose: st(['#dca78f', 7], ['#c98a45', 7], ['#e6d9c6', 10], ['#3f6c9f'], ['#dcdad2'], ['#3f6c9f', 10], ['#5d7d9c', 7], ['#3f6c9f'], [.09, 1, .1, .7], [.95, .1, 1, 2]),
  renove: st(['#dedbd3', 7], ['#cc6b39', 4], ['#3a3d43', 10], ['#3a3d43'], ['#c9c8c4'], ['#3a3d43', 10], ['#cc6b39', 4], ['#55585f'], [0, 1, 0, .5], [.95, .1, 1, 2]),
  terre: st(['#c98e76', 2], ['#d9cfc0', 7], ['#e2ddd2', 10], ['#40699a'], ['#e2ded4'], ['#40699a', 10], ['#a5988a', 0], ['#e4e1d9'], [.08, 1, .1, .75], [.95, .1, 1, 2]),
  creme: st(['#d9cba8', 7], ['#d0793a', 7], ['#e6dfcb', 10], ['#e5e2d9'], ['#e0dccf'], ['#7a5b41', 10], ['#a89a7e', 0], ['#ddd3b6'], [0, 1, 0, .8], [.95, .1, 1, 2]),
  tour: st(['#bfb39c', 1], ['#5e7f9a', 10], ['#d4cab4', 0], ['#e3e1d9'], ['#dcd8cc'], ['#5c5f63', 10], ['#9e937e', 0], ['#5e7f9a'], [0, 1, 0, .9], [.95, .1, 1, 2]),
  tourverte: st(['#d8cca9', 7], ['#4c8c6c', 10], ['#4c8c6c', 10], ['#e5e3da'], ['#dedacd'], ['#4c8c6c', 10], ['#cf9383', 7], ['#4c8c6c'], [.09, 1, .1, .8], [.95, .1, 1, 2]),
  plot: st(['#d0c0a0', 7], ['#c96e3d', 4], ['#e2dac6', 10], ['#e6e3da'], ['#e0dccf'], ['#5a6b70', 10], ['#c96e3d', 4], ['#dcd6c6'], [0, 1, 0, .75], [.95, .1, 1, 2]),
  plotblanc: st(['#dad7ce', 2], ['#b9573a', 5], ['#c9c5ba', 10], ['#eceae4'], ['#e8e6df'], ['#7d8790', 10], ['#b9573a', 5], ['#dedbd2'], [.08, 1, .1, .7], [.95, .1, 1, 2]),
  plotgris: st(['#d5d6d3', 2], ['#6b8296', 10], ['#eceae4', 10], ['#5f768b'], ['#eeece6'], ['#6b8296', 10], ['#9d9a93', 0], ['#6b8296'], [0, 1, 0, .7], [.95, .1, 1, 2]),
  moderouge: st(['#d9532f', 7], ['#e6e4de', 7], ['#53565c', 10], ['#53565c'], ['#b9b8b4'], ['#53565c', 10], ['#8b8984', 0], ['#53565c'], [.05, 1, .06, .4], [.95, .1, 1, 2]),
  modeblanc: st(['#e0ddd4', 7], ['#c8a063', 9], ['#6a5f55', 10], ['#53565c'], ['#c9c5bc'], ['#8a6a43', 9], ['#a59d90', 0], ['#c8a063'], [0, 1, 0, .45], [.95, .1, 1, 2]),
  modebeige: st(['#cbbda5', 7], ['#b98645', 9], ['#6a5f55', 10], ['#e2dfd6'], ['#d9d4c8'], ['#b98645', 9], ['#8f8474', 5], ['#b98645'], [0, 1, 0, .6], [.95, .1, 1, 2]),
  ecole: st(['#d2cab9', 7], ['#2f7f86', 10], ['#d2cab9', 10], ['#5a6068'], ['#b9bcbd'], ['#2f6f86', 10], ['#8f8b84', 0], ['#38507c'], [0, 0, 0, .6], [.95, .1, 1, 2]),
};
const COUR = 'FFWWCWfF', RUE = 'FfFfLL';
// s style, c motif cour, r motif rue, az azimut (horaire) de la face cour, pg pignon, ar ardoise (2 derniers étages), pas passages sous l'immeuble
export const BATIMENTS = {
  1673: { s: 'rodin', tour: 1 },
  1481: { s: 'bordeaux', az: 318, c: COUR, r: 'FfFfLL', ar: 1, grille: 1 }, 1451: { s: 'bordeaux', az: 222, c: COUR, r: 'FfFfLL', ar: 1, grille: 1, lierre: 132, tuiles: 1 }, 1483: { s: 'bordeaux', c: COUR, r: 'FfFfLL', ar: .5 },
  2256: { s: 'beige', az: 318, c: COUR, r: 'FfFfLL', ventelles: 1, pas: [[8.3, -160.6, 1.2, -168.4, 4]], lierre: 42 },
  2258: { s: 'cannele', az: 48, c: COUR, r: 'FfFfLL', shops: 48, pas: null, pilier: 1, pgAccent: 132, tuiles: 1 },
  1850: { s: 'saumon', az: 318, c: COUR, r: 'FfFfLL', pgAccent: 48, tuiles: 1 }, 1854: { s: 'blanchi', c: 'FWLWfW', r: 'FWLWfW', pg: 'S', leve: 4 },
  1452: { s: 'renove', c: COUR, r: 'FfFfLL' }, 1482: { s: 'terre', c: COUR, r: 'FfFfLL' }, 1479: { s: 'terre', c: COUR, r: 'FfFfLL' }, 1609: { s: 'creme', c: COUR, r: 'FfOFfO', haut: 1 },
  1447: { s: 'beige', c: COUR, r: RUE }, 1450: { s: 'saumon', c: COUR, r: RUE }, 1863: { s: 'saumon', c: COUR, r: RUE },
  989: { s: 'rose', c: COUR, r: 'FfFfLL', fronton: 1 }, 1676: { s: 'rose', c: COUR, r: 'FfFfLL', fronton: 1, pas: [[-99.7, -264.1, -91.9, -256.7, 7], [-88.4, -259.8, -96.1, -267.4, 7]] },
  1674: { s: 'rose', c: COUR, r: 'FfFfLL', fronton: 1 }, 1675: { s: 'rose', c: COUR, r: 'FfFfLL', fronton: 1 }, 1680: { s: 'rose', c: COUR, r: 'FfFfLL', fronton: 1 }, 1681: { s: 'rose', c: COUR, r: 'FfFfLL', fronton: 1 },
  33: { s: 'moderouge', m: 1 }, 35: { s: 'moderouge', m: 1 }, 70: { s: 'moderouge', m: 1 }, 49: { s: 'modeblanc', m: 1 }, 68: { s: 'modeblanc', m: 1 }, 86: { s: 'modeblanc', m: 1 },
  111: { s: 'modebeige', m: 1 }, 118: { s: 'modebeige', m: 1 }, 108: { s: 'modebeige', m: 1 }, 138: { s: 'modebeige', m: 1 }, 837: { s: 'ecole', ec: 1 }, 838: { s: 'ecole', ec: 1 }, 1462: { s: 'ecole', ec: 1 }, 1485: { s: 'ecole', ec: 1 },
};
for (const i of [1851, 1852, 1335, 1616, 1446, 1448, 1465, 1466]) BATIMENTS[i] = { s: 'tour', t47: 1 };
for (const i of [1480, 1484]) BATIMENTS[i] = { s: 'tourverte', t47: 1 };
for (const i of [813, 815, 820, 826, 827]) BATIMENTS[i] = { s: 'plotblanc', plot: 1 };
for (const i of [802, 803, 805, 806, 809]) BATIMENTS[i] = { s: 'plotgris', plot: 1 };
export const defaut = (b, n) => { const h = (b.i * 7919) % 100; if (n >= 10 && b.surf < 700) return { s: 'plot', plot: 1 }; if (b.cat === 'tour') return { s: 'tour', t47: 1 }; if (b.cat === 'barre') return { s: ['beige', 'creme', 'saumon', 'terre'][h % 4], c: COUR, r: RUE }; return { s: ['creme', 'modebeige', 'modeblanc', 'plot'][h % 4], m: 1 }; };
export const HALLS = [[2.9, 231.86], [-25.33, 237.66], [-82.7, 253.2], [-197.73, 234.61], [-136.2, 197.7], [-189.87, 206.31], [-387.87, 105.06], [-416.05, 89.5], [-358.04, 291.35], [-260.43, 189.25], [-251.32, 164.47], [-274.26, 157.01], [-284.38, 181.9], [-297.1, 74.05], [-295.93, 55.26], [-307.89, 41.55], [-358.36, -12.11], [-371.5, -.4], [-374.06, 37.01], [-358.04, 54.69], [-345.97, 68.02], [310.01, 190.43]];
