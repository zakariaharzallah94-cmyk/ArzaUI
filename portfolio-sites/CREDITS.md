# Les 10 sites (25/12)
Huit entreprises inventées + Vesprée et Tierce. Numéros pris dans les plages réservées à la fiction. Chaque film est modelé et calculé dans Blender (`tools/films/<site>.py`),
images intermédiaires RIFE 4.9 (MIT), lu image par image (`commun/film.js`). Photos fixes Unsplash : mêmes auteurs que les anciennes versions, listés plus bas.
- **Quattro Piatti** (restaurant), **Lormeau** (toiture), **Altana** (hôtel ; relief réel IGN RGE ALTI, Licence ouverte 2.0), **Lagrive** (carrosserie ; voiture CarConcept, Khronos Group d'après Unity Fan, **CC BY 4.0**, crédit en pied de page),
  **Vauquelot** (menuiserie), **Roncière** (couture ; tissu simulé), **Aiguevive** (piscines), **Cillard** (lunettes).
- Matières et ciels Poly Haven (CC0) : aerial_grass_rock, caban, concrete_floor_02, leafy_grass, marble_01, oak_veneer_01, rock_wall_10, rough_linen, slate_floor_03, walnut_veneer, white_maple_veneer ;
  belfast_sunset, industrial_sunset, kloofendal_43d_clear, kloofendal_overcast, kloppenheim_07, qwantani_dawn (puresky).
- Pub « Devine le métier » (`../pub-dix/`) : bruitages wyzowl/sfx-kit et constructive-io/media-engine-library-foley (CC0), Kenney (CC0), Joseph Sardin, BigSoundBank n° 8, 48, 50, 150, 492, 1022, 1104, 1188, 1190, 1335, 1384, 1529, 1721, 1771, 1776, 2531 et 2655 (CC0).

# Versions d'avant : photos (licence Unsplash, usage commercial permis)
## restaurant
Aleksandra Tanasiienko (0y6eMd8vevA), Natalia Y. (ljVSRqHCP2U), Danijela Prijovic (qits91IZv1o), Rodrigo Lezcano (iZQPLaerwos),
Jorge Zapata (4nXkhLCrkLo), takahiro taguchi (8l_RuuZrOyY), Anima Visual (RAw5_TwkaBI), Jahanzeb Ahsan (nMwm6JeNxTI), Victoria Aleksandrova (XKzfIg-LVcU)

## Hôtel de montagne (Altana, nom inventé)
Photos Unsplash (licence Unsplash) : montagne Stefano Bazzoli (6bav58U0kIU), découpée et rééclairée en quatre lumières par `tools/heures.py` ;
balcon, bassin, sauna, chambres et salon Andreas Conrad / FrontRowSociety (01vAG5YsKgw, vIqSiFOtQ8g, IyhJouAn8fU, xVnHLX40qtg, q0A5P3yMrdw, Xs_SejNp_ew) ;
osso buco Max Griss (x_ObRUc51S0). Le petit hôtel dans la forêt est dessiné par le script. Polices Marcellus et Karla (OFL).

## Garage (Lagrive, carrosserie, nom inventé)
Voiture 3D : CarConcept, Khronos Group, CC BY 4.0 (d'après un modèle CC0 de Unity Fan), repeinte et éclairée dans Blender (`tools/tunnel.py`, `tools/appret.py`) ; crédit en pied de page.
Photos Unsplash : cabine Dylan Calluy, lustrage Vitali Adutskevich, finition Vladyslav Lytvyshchenko. Police Mona Sans (OFL).

## Couvreur (Lormeau, nom inventé)
Toit, neige, pluie et coupe en six couches faits pour le site (`tools/pluie.py`, `tools/coupe.py`, Blender) ; matières et ciels Poly Haven (CC0).
Photo aérienne et contours des toits d'Angers : IGN, BD ORTHO et BD TOPO, Licence ouverte 2.0 (`tools/angers.py`). Sons : Joseph Sardin, BigSoundBank n° 1289 et 3114 (CC0).
Photos Unsplash : ardoise DDP (6ZaSS7e0T-4), tuile Matthew Harris (D_R405s8tUM), zinc Meg (YldJ2NIz1Yo). Police Familjen Grotesk (OFL).

## Menuisier (Vauquelot, nom inventé)
Bibliothèque et assemblage à queues d'aronde en 3D temps réel faits pour le site (`menuisier/src/meuble.js`, three.js, licence MIT ; construire : `node tools/meuble-build.mjs`).
Bois Poly Haven (CC0) : oak_veneer_01, walnut_veneer (assombri), white_maple_veneer. Photos Unsplash : cuisine GoodLifeConstruction (Jl5BfxX089Q), escalier Alex Shu (WzRAL_jsb2k),
portes Clay Banks (tN1oFRA5saY), rabot Minh Đức (P4mxT-OgYho, cadré sur les mains). Polices Besley et Hanken Grotesk (OFL).

## Chocolatier (Vesprée, nom inventé)
Toutes les images et tout le film sont modelés en code et calculés dans Blender pour ce site (`tools/chocolat.py`, montage `tools/chocolat-film.py`, essai `tools/essai-film.cjs`) ; aucun modèle ni photo extérieurs.
Numéro de téléphone pris dans la plage réservée à la fiction (02 61 91). Polices Archivo et Fraunces (OFL).

## Portfolio « ARZA Studio » (`portfolio/`)
Reprend les images des six sites ; bibliothèque et voiture capturées depuis les sites menuisier et garage. `portfolio/sites` est un lien vers `..` : à la publication, chaque site va dans `sites/<nom>/`. Police Archivo (OFL).
