---
name: motion-lancement
description: Vidéo de motion design « lancement d'appli » sans aucune coupe (≈ 11 s en boucle) — icône qui tombe, pilule qui se referme, rangée de ronds, mur d'images 3D, onglets, phrases choc, logo — avec vrai flou de mouvement. À utiliser quand l'utilisateur demande « une vidéo comme celle de Tony B / Motion IA », « une masterclass motion », un showreel ou une pub d'appli, de logiciel ou de marque dans ce style, en plein écran ou à filmer sur un ordinateur.
---

# Motion « lancement » sans coupe

Modèle prêt et testé : `motion-lancement/` (Remotion, DOM + CSS 3D, 60 i/s, vertical et paysage). Le copier, ne pas repartir de zéro.
Style voisin mais différent (interface verte, voix off) : plugin `motion-ui-launch`. Showreel à scènes très colorées : `motion-design-2d`.

## La référence (vidéo envoyée par l'utilisateur le 24/12, TikTok « Tony B », 12 s)
Un motion design paysage joué en plein écran sur un ordinateur portable, filmé au téléphone dans une pièce sombre à lumière violette.
Titre fixe en haut, deux lignes, toute la vidéo : ce qui a été utilisé + une phrase de fierté. 567 j'aime et 330 enregistrements : on l'enregistre pour refaire pareil.

| Temps | Ce qu'on voit | Comment on passe à la suite |
|---|---|---|
| 0–0,6 s | L'icône tombe, un halo s'ouvre en deux taches de lumière, l'accroche s'écrit lettre par lettre | Une pilule lumineuse entoure le tout |
| 0,6–0,9 | La pilule se referme, l'icône mange le texte | Le rond obtenu **devient** la vignette du milieu |
| 0,9–1,6 | Quatre autres ronds sortent de lui, à gauche et à droite, titre en haut | Un mot du titre change lettre par lettre, les ronds s'effacent de haut en bas |
| 1,6–2,8 | Trois lignes de texte, un bouton, des cartes qui flottent en profondeur | Clic : onde, les cartes se rangent en liste avec leurs noms |
| 3–3,4 | Fouet vertical très flou | Tout part vers le haut, le mur arrive dans le même élan |
| 3,4–4,8 | Mur d'une centaine d'images en 3D, freinage sur **une** carte, tenue ~0,6 s | La caméra repart vers le bas, le mur devient plafond |
| 4,8–6,6 | Couloir : les cartes passent à gauche et à droite, lueur au sol | Une bille monte du sol |
| 6,6–7,9 | La bille devient 3 onglets, la sélection glisse, les autres sont avalés | L'onglet restant explose en cadre flou |
| 7,9–9,8 | Phrase 1, qui s'écrase en trait ; phrase 2 sort du trait | La phrase file vers le haut, l'icône arrive d'en bas |
| 9,8–10,9 | L'icône glisse et découvre le nom en capitales espacées | Noir très court, l'icône retombe : boucle |

## Les 7 règles qui font l'effet
1. **Aucune coupe ni fondu** : chaque objet devient le suivant (icône → rond → vignette ; bille → onglet → cadre → phrase).
2. **Vite, puis posé** : 0,15 à 0,35 s par mouvement, 0,4 à 0,9 s de tenue. Jamais plus de ~1,3 s sur un même tableau, sauf le vol 3D (3,5 s).
3. **Flou de mouvement réel** (rendu en sous-images, voir plus bas). Sans lui, le fouet et le mur saccadent et l'effet tombe.
4. **Jamais tout à fait immobile** : pendant les tenues, échelle qui bouge de 3 à 5 %, cartes qui dérivent, halos qui se déplacent.
5. **Presque noir + une seule couleur** : deux grosses taches floues et l'accent. Les images du mur apportent le reste des couleurs.
6. **Très peu de mots** : 2 à 4 par tableau, blanc, gras (Inter 700–800), interlettrage serré ; seul le nom final est espacé.
7. **Un moment de spectacle** au milieu (le mur 3D), qui montre de **vrais** travaux.

## Faire une nouvelle vidéo
1. `mkdir <projet> && cp -r motion-lancement/{src,images,prep.sh,rendre.sh,planche.mjs,son.py,package.json,tsconfig.json,.gitignore} <projet>/`, puis `./prep.sh`.
2. Images : 18 à 24 carrés 512×512 en webp dans `images/`, tirés des vrais projets du client, sans texte coupé. Varier les couleurs.
3. Tout le contenu est dans `src/contenu.ts` (accroche, titre à deux mots, paragraphe, bouton, onglets, phrases, marque, couleurs, listes d'images). Le logo est `Icone` dans `src/Film.tsx`.
   Textes courts : accroche ≤ 21 caractères, phrases ≤ 13, sinon ça déborde en vertical. Ne rien affirmer de faux, ne pas reprendre les phrases ni le logo de la référence.
4. Contrôle : `node planche.mjs Vertical out/v.jpg 0 .55 .88 1.4 1.8 2.5 3.02 3.25 3.7 4.4 5.2 5.8 6.4 6.9 7.4 7.95 8.3 8.8 9.85 10.3 10.7 11.15` (~20 s), pareil avec `Paysage`.
5. Rendu : `./rendre.sh Vertical out/<nom>.mp4` (~5 min mesurées par format, en arrière-plan). Reprend les morceaux déjà faits dans `out/r-<format>/` : **vider ce dossier après un changement**.
6. Son : `son.py` pose un bruitage par mouvement, aux mêmes secondes que `Film.tsx` (changer les deux ensemble). Pas de musique : choisir un son TikTok à la publication (celui de la référence tourne vers 105 BPM, estimation).

## Technique
- Tout est écrit en **secondes** (`t = image / fps`) : on peut donc rendre à 240 ou 480 i/s puis faire la moyenne (`tmix`) des 3/4 des sous-images = obturateur 270°.
  4 sous-images suffisent partout, 8 pour le mur, 16 pour le fouet (à 8, le texte se dédouble). Le grain s'ajoute **après** la moyenne, sinon il disparaît ; il évite aussi les bandes dans les dégradés sombres.
- Mur 3D en CSS : `perspective` sur le parent, puis caméra = `translateZ(persp) rotateZ rotateX translate3d(-cx,-cy,-cz)`. Distance pour qu'une carte de taille C fasse L pixels : `persp × C / L`.
  Mur → plafond : `rotateX(84deg)` autour de son bord bas. Cacher les cartes à moins de 130 px de la caméra, les faire disparaître au loin (opacité = brouillard).
- Fouet : la page et le mur utilisent **le même** décalage vertical, sinon le mur se superpose au texte.
- Changement de mot : l'ancien sort vers le haut en 0,14 s, le nouveau monte en 0,22 s, décalage 0,032 s par lettre, dans la couleur d'accent puis blanc.
- Boucle : l'état de la dernière image doit être celui de la première (icône posée, halo plein).

## Deux façons de publier
- **Plein écran** : `Vertical`, plus lisible, à préférer pour une pub.
- **Filmé sur l'ordinateur**, comme la référence : `Paysage` en plein écran et en boucle, pièce sombre, une LED de couleur derrière, téléphone à la main avec un léger mouvement, exposition verrouillée sur l'écran ;
  titre fixe de deux lignes ajouté dans TikTok. C'est l'utilisateur qui filme. Ça fait « preuve » et ça marche pour montrer un savoir-faire.

## Analyser une autre vidéo de référence
Enregistrement d'écran d'iPhone = HDR, donc sombre : `eq=gamma=1.9` avant de regarder. Recadrer sur l'écran, planche à 8 images/s avec l'heure incrustée (`drawtext %{pts}`), puis 16 images/s sur chaque transition.

## Deuxième modèle : `pub-flonflon/` (26/12, pub ARZA « la vidéo est un site qui défile »)
- Idée : l'accroche dit « Ne scrolle pas. Ce site le fait pour toi. » et tout le film est une page : la barre de défilement avance pour de vrai, chaque section est un métier du site (regarder, choisir, écrire), puis tout tient dans un téléphone.
- Mélange 3D et 2D : images Blender transparentes numérotées (`Seq`, servies par un petit serveur local) posées dans la page Remotion ; les objets passent de l'une à l'autre au même endroit (étiquette déroulée → page, dessus de caisse → bouton, anneau de sites → canette).
- Rythme : `RYTHME` (temps du film → temps de la scène) change la durée d'un passage sans toucher aux animations ; `film3d.py` et `son.py` suivent la même table. À régler **avant** les images 3D finales.
- Ordre qui fait gagner du temps : brouillon complet en 270 px une image sur trois → montage → relecteur sur le brouillon → corrections → images finales (une sur deux, impaires seulement dans les gestes rapides, le reste par `intercale.py`).
- Réglages Cycles sans carte graphique : 6 échantillons + débruitage, peu de rebonds, données persistantes, pas de diffusion sous la surface (invisible ici, 30 % plus rapide), un seul rendu à la fois.
- Lettres élastiques (`Ligne`, police à largeur variable Anybody) : entrée en 0,2 s, jamais figées, arrêt net au même instant que la 3D pour le « temps qui s'arrête ».

## Troisième modèle : `pub-mer/` (28/12, « des transitions entre les sites que j'ai faits, comme celui de mon pote »)
- Une seule plongée sans coupe à travers six vrais sites : à la fin de chacun, **un objet de la page s'ouvre sur la page suivante** (miroir → lampe du « o » → tourbillon de chocolat → rubis de la montre → vitre cassée par le gant → plafond de néons hexagonal), puis la boucle revient à la mer.
- `film.py` : pages filmées image par image (`scenes.cjs`, `film-mer.cjs`), passages calculés (`PA` : point de départ, rayon, point d'arrivée ; échelle continue de part et d'autre du bord), flou par sous-images. Tous les temps dans `temps.py`, partagés par l'image, les voix et les bruits.
- Tenir jusqu'à la fin : une question posée tôt (« Devine le prix », dite et écrite en grand, puis rangée dans la barre d'adresse) et la réponse seulement à la fin.
- Retours appliqués : la première image bouge déjà ; ne montrer ni menu ni boutons de démonstration ; couleur de bandeau jamais tirée d'une image qui s'allume ; étiquettes hors des textes des sites ; rien d'éteint et d'illisible sous le prix.
- Rendu : `bash rendre.sh <mp4>` (~9 min, par morceaux ; déplacer un morceau de `/home/user/pub3d/mer/m4/` suffit à ne refaire que lui).

## Autre référence du même auteur : objet 3D qui tombe du ciel (26/12, 13 s, 29 900 vues et 1 998 j'aime le 26/12)
- Bande horizontale blanche très fine au milieu d'un écran noir, avec un point au centre → la bande s'ouvre en plein cadre pendant que le point grossit et tourne (0 à 3,5 s) : c'est une voiture, avec un panneau tenu sur le toit.
  Puis presque immobile 2,5 s, gros plan du personnage, gros plan du panneau (le message, 1,2 s), dessous de la voiture, phare, vue du dessus.
- Ce qui accroche : on veut savoir ce qu'est le point. Ce qui vend : le message est **un objet de la scène** (le panneau), jamais un texte posé dessus.
- Texte fixe pendant toute la vidéo (« Il y a plus de limite… » / « Le pire c'est que je vous apprends à faire pareil »), écran d'ordinateur filmé dans une pièce à lumière rouge.
- À refaire sans marque ni héros connu (la sienne montre une BMW et Spider-Man) : un objet à nous, sous Blender, comme `pub-voiture/`.
