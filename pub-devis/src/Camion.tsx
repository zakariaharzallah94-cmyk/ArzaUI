import { creerPub } from './Histoire';
import { K } from './Pub';
import D from './camion.json';
import P from './plans-camion.json';

// Pub « Le tableau oublié » (22/12) : Nico, électricien, a oublié le tableau électrique dans son devis et le paie de sa poche.
export const DUREE_CAMION = D.duree;
export const PubCamion = creerPub({
  D, P, ecrans: 'camion', plans: 'jour', son: 'mix-camion.wav', total: 1251.8, haut: 3309, signature: 2550, dySigne: -20, vedette: 3, fondLum: 1.15,
  rangs: [[1093, 1194], [1198, 1299], [1303, 1404], [1408, 1506], [1510, 1611], [1615, 1716]],
  perso: { A: { nom: 'Nico, électricien', init: 'N', fond: K.blanc, txt: K.encre, av: '#F08C00', ini: K.blanc }, B: { nom: 'Samir, au téléphone', init: 'S', fond: K.bleu, txt: K.blanc, av: K.blanc, ini: K.bleu } },
});
