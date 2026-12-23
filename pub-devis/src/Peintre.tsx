import { creerPub } from './Histoire';
import { K } from './Pub';
import D from './peintre.json';
import P from './plans-peintre.json';

// Pub « Depuis lundi » (23/12) : Alain, peintre, perd une cliente parce que son devis attend depuis lundi.
export const DUREE_PEINTRE = D.duree;
export const PubPeintre = creerPub({
  D, P, ecrans: 'peintre', plans: 'salon', son: 'mix-peintre.wav', total: 1402.5, haut: 3252, signature: 2495, dySigne: 0, fondLum: 0.8, cadrage: 'bas',
  rangs: [[1093, 1193], [1198, 1298], [1303, 1403], [1407, 1505], [1510, 1610]],
  perso: { A: { nom: 'Alain, peintre', init: 'A', fond: K.blanc, txt: '#12211c', av: '#ffc53d', ini: '#12211c' }, B: { nom: 'Samir, au téléphone', init: 'S', fond: '#0f4c3a', txt: K.blanc, av: K.blanc, ini: '#0f4c3a' } },
});
