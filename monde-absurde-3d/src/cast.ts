import { HLook, KEVIN, LEA } from './human';

/* Distribution : personnages récurrents et figurants nommés (les foules viennent de `extra()` dans human.tsx). */

export { KEVIN, LEA };

/* P1–P2 : le menteur du hook (polo jaune). */
export const HOOK: HLook = { skin: '#d49a72', hair: '#2a1d18', style: 'short', iris: '#5a3a20', top: '#ffd166', bottom: '#3a3f6b', shoes: '#2a1d18' };
/* P10–P13 : celui qui « a lu les conditions » (sweat lilas, lunettes). */
export const TECH: HLook = { skin: '#f3cdb0', hair: '#e3c27a', style: 'short', iris: '#4a6fa5', top: '#b79cff', bottom: '#3a3f6b', shoes: '#fbf8f2', specs: '#2a2735' };
/* P8–P9 : l'enfant aux miettes et sa mère. */
export const KID: HLook = { skin: '#f3cdb0', hair: '#a86a3a', style: 'curly', iris: '#3f6f4a', top: '#ff8a8a', bottom: '#2c46a8', shoes: '#fbf8f2', child: 1, crumbs: true };
export const MOM: HLook = { skin: '#e8b48f', hair: '#5a3a22', style: 'bun', iris: '#5a3a20', top: '#7cc8ff', bottom: '#3a3f6b', shoes: '#2a1d18', female: true };
/* P7 : Kévin en pyjama. */
export const KEVIN_PJ: HLook = { ...KEVIN, jacket: undefined, tie: undefined, top: '#9ad7ff', bottom: '#9ad7ff', hat: 'nightcap', hatColor: '#7cc8ff', shoes: '#9ad7ff' };
/* Bureau, tribunal, télé, radio. */
export const BOSS: HLook = { skin: '#e8b48f', hair: '#8a8f9a', style: 'short', iris: '#4a3020', top: '#fbf8f2', jacket: '#5f6b8a', tie: '#ffd166', bottom: '#3a3f55', shoes: '#2a1d18', mustache: '#8a8f9a' };
export const JUDGE: HLook = { skin: '#d49a72', hair: '#fbf8f2', style: 'curly', iris: '#3a2418', top: '#fbf8f2', bottom: '#191427', shoes: '#191427', robe: '#2a2440', specs: '#c9a04a' };
export const ACCUSED: HLook = { skin: '#f3cdb0', hair: '#c0502a', style: 'short', iris: '#4a6fa5', top: '#ff9b42', bottom: '#ff9b42', shoes: '#fbf8f2' };
export const HOST: HLook = { skin: '#b97a55', hair: '#1a1414', style: 'bob', iris: '#3a2418', top: '#fbf8f2', jacket: '#ff6f91', bottom: '#3a3f55', shoes: '#191427', female: true };
export const SELLER: HLook = { skin: '#e8b48f', hair: '#1a1414', style: 'quiff', iris: '#3a2418', top: '#fbf8f2', jacket: '#ffd166', tie: '#ff3347', bottom: '#3a3f55', shoes: '#2a1d18' };
export const RADIO: HLook = { skin: '#8d5a3c', hair: '#1a1414', style: 'short', iris: '#2a1d18', top: '#7fe0c4', bottom: '#3a3f55', shoes: '#2a1d18', headset: true, beard: '#1a1414' };
export const BABY: HLook = { skin: '#f3cdb0', hair: '#e3c27a', style: 'baby', iris: '#4a6fa5', top: '#fff1a8', bottom: '#fdfbf6', shoes: '#fff1a8', child: 1.25, diaper: true, bib: '#9ad7ff' };
export const DAD: HLook = { skin: '#f3cdb0', hair: '#e3c27a', style: 'short', iris: '#4a6fa5', top: '#b8e06a', bottom: '#3a3f6b', shoes: '#2a1d18', beard: '#c9a050' };
export const MUM2: HLook = { skin: '#f3cdb0', hair: '#1a1414', style: 'long', iris: '#3a2418', top: '#d0a8ff', bottom: '#3a3f6b', shoes: '#2a1d18', female: true };
export const JOURNO: HLook = { skin: '#e8b48f', hair: '#5a3a22', style: 'ponytail', iris: '#3f6f4a', top: '#fbf8f2', jacket: '#5fd3d0', bottom: '#3a3f55', shoes: '#191427', female: true };
