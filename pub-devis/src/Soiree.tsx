import { creerPub } from './Histoire';
import { K } from './Pub';
import D from './soiree.json';
import P from './plans.json';

// Pub « 22 h 47 » (21/12) : Marc, plombier, perd un client parce qu'il fait ses devis le soir.
export const DUREE_SOIREE = D.duree;
export const PubSoiree = creerPub({
  D, P, ecrans: 'plomb', plans: 'nuit', son: 'mix-soiree.wav', total: 882.2, haut: 3252, signature: 2446,
  rangs: [[1093, 1194], [1198, 1299], [1303, 1404], [1408, 1506], [1510, 1611]],
  perso: { A: { nom: 'Marc, plombier', init: 'M', fond: K.blanc, txt: K.encre, av: '#E8590C', ini: K.blanc }, B: { nom: 'Samir, au téléphone', init: 'S', fond: K.bleu, txt: K.blanc, av: K.blanc, ini: K.bleu } },
});
