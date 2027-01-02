# Maquettes pour les entreprises à appeler (02/01, « créer les maquettes ou démo des sites que j'appelle »)

Une page d'accueil par entreprise, à son nom, avec ses vrais métiers, son numéro et les communes autour de chez elle. L'utilisateur envoie une image et une vidéo de 18 s pendant l'appel.

## Règles
- **Jamais en ligne** : une page au nom d'une vraie entreprise ne se publie pas (ni Artifact, ni Vercel, ni dépôt). Seulement des fichiers envoyés à l'utilisateur, avec le bandeau « Maquette pour …, par ARZA Studio » toujours visible.
- Uniquement des faits vérifiés (site de l'entreprise, annuaire public, liste RGE de l'ADEME). Ni avis, ni chiffres, ni prix, ni « gratuit » s'ils ne le disent pas. Photos marquées « Photo d'exemple ». Le numéro tapé dans la vidéo est un numéro de fiction (06 39 98 …).
- Les notes au patron (zone, photos, teintes) portent toutes le même petit point rouge : il distingue la page de nos remarques.
- Données, photos, rendus et vidéos dans `out/maquettes/` (jamais dans git) ; seul le code est dans `portfolio-sites/maquettes/`.

## Chaîne
1. `scenes.py` (Blender) : une ouverture 3D par métier, rendue une fois et reprise pour toutes : `volet`, `ardoise`, `tuile`, `zinc`, `parquet`, `ossature`, `etanche`. Finale en 1080 px / 22 échantillons (1 à 2 min),
   mouvement de 48 images en 576 px / 9 échantillons (~10 s l'image, 28 s pour le volet). `--masque 1` = le cadre de la fenêtre seul, pour le reteinter ; `--jusqua t` = les pièces parties avant t sont posées, les autres absentes (étapes de chantier).
2. `out/maquettes/donnees.py` : une ligne par entreprise (titre, services, outil, couleur, photo dans la vitre) → `donnees.js`. `out/maquettes/geo/carte.py` : contours des vraies communes (geo.api.gouv.fr, licence ouverte).
3. `prep.py photos scenes volet-<teinte>…` : recadrages, teintes de menuiserie, images prêtes. `paysage.py` pose la charpente et le toit-terrasse (rendus sur fond transparent, sol = capteur d'ombre) devant une vraie photo.
4. `node filme.cjs page <dossier> <ids>` (signale tout débordement), `ouv` (premier écran), `t=0,1.5,…` (images de la vidéo), `film` (mp4). Planche : coller les images côte à côte et regarder.

## Ce qui marche
- Trois familles de dessin (toit, fenêtre, bois) + jardin : lettrage, matière et disposition des services différents ; l'outil change selon le métier (teinte de la fenêtre, ardoise / tuile / zinc, étapes de la maison, couches du toit-terrasse, essences, saisons).
- La première image de la vidéo est la page finie : c'est elle qu'on voit dans WhatsApp avant d'appuyer.
- Titre court, concret et vrai (une vérité du lieu ou de l'entreprise : la pluie en Bretagne, le nombre de compagnons, l'année de création).
- Texte sur une scène qui s'assombrit : le volet s'arrête à mi-fenêtre (`bas = 27`), sans aucun filtre. Plus bas, le mur s'éteint et l'éclaircir brûle les taches de soleil : elles ressemblent à un défaut. Changer la couleur du titre en route le fait disparaître une image sur deux.
- Pièces qui volent près du titre : redessiner le ciel vide par-dessus, sous le texte (`voile()`), pour qu'elles sortent de sous les mots.
- Adresse du site de l'entreprise et adresse du registre parfois différentes : suivre le site, et recentrer la carte.
- Herbe et horizon en 3D simple = tout de suite faux : rendre l'objet seul et le poser sur une photo, horizon calé à la même hauteur, ciel prolongé avec les couleurs de la photo, brins d'herbe devant le bas de la dalle, ombre au contact.
- Images intermédiaires calculées (RIFE) : correctes sur un plan calme, mauvaises dès que des pièces volent ou que des lamelles fines bougent (le fond ondule). Les rendre vraiment.
- Cadre reteinté : il faut le masque de **chaque** image, sinon un liseré clair apparaît (48 masques = 3 min).
- Un film entier : ~40 s de calcul, 5 à 9 Mo. Tout refaire pour 33 entreprises prend une quinzaine de minutes, deux à la fois.
- **Chaque photo doit montrer exactement ce que dit sa légende** (premier avis du relecteur, 7,4/10) : un volet roulant n'est pas un volet battant, une porte blindée n'est pas une porte de maison anglaise. Un poseur le voit en une seconde.
- Paysage dans la vitre = celui du coin (plaine en Artois, monts en Savoie).
- « Photos d'exemple, en attendant les vôtres » sous le titre des services **et** sur l'écran de fin : le pied de page n'est jamais vu dans la vidéo.
- Entreprise sans site : ses vraies spécialités sont dans la liste RGE de l'ADEME (`data.ademe.fr`, jeu `liste-des-entreprises-rge-2`, recherche `siret:<siren>*`, champs `domaine` et `nom_qualification`). « Menuisier » au registre peut cacher un couvreur.
- Une création au 1er janvier dans le registre est souvent approximative : ne pas écrire « depuis … » dans ce cas.
- Le formulaire reprend **tous** les services affichés plus haut (un métier absent = le patron se dit que sa page est fausse). Essences, teintes, photos : toujours écrire « d'exemple ».
- Isolation = montrer de l'isolant (laine entre montants, laine en façade), jamais une charpente. Terrasse bois = du bois, portail = un portail, store = un store.
- Une pièce vide fait inachevé : un buffet, une plante et un tabouret posés à la fin du parquet suffisent, et le meuble est le métier de l'agenceur.
- Cercle du doigt : 38 px, sur la case à cocher et non sur le mot, disparu 0,2 s après le geste. Écran de fin tenu 3 s.
- Salle d'exposition, agence, dépôt : vérifier dans quelle commune ils sont avant de les citer.
- Envoi pendant l'appel : vidéo par WhatsApp ; par SMS, l'image seule (une vidéo de 7 Mo peut être refusée).
