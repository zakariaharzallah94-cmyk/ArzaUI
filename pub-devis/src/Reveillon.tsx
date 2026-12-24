import { creerPub } from './Histoire';
import { K } from './Pub';
import D from './reveillon.json';
import P from './plans-reveillon.json';

// Pub « La place vide » (24/12) : Bruno, menuisier, finit un devis à l'atelier pendant que sa famille l'attend pour le réveillon.
export const DUREE_REVEILLON = D.duree;
export const PubReveillon = creerPub({
  D, P, ecrans: 'menuisier', plans: 'reveillon', son: 'mix-reveillon.wav', total: 2332, haut: 3252, signature: 2495, dySigne: 0, fondLum: 0.9, cadrage: 'bas', envoi: ['Devis placard', '20:47'], coupeCarton: true,
  rangs: [[1093, 1193], [1198, 1298], [1303, 1403], [1407, 1505], [1510, 1610]],
  perso: { A: { nom: 'Bruno, menuisier', init: 'B', fond: K.blanc, txt: '#12211c', av: '#ffc53d', ini: '#12211c' }, B: { nom: 'Samir, au téléphone', init: 'S', fond: '#0f4c3a', txt: K.blanc, av: K.blanc, ini: '#0f4c3a' } },
});
