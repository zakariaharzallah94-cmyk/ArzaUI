---
name: site-film-3d
description: Images 3D photoréalistes de produit (chocolat, liquide qui coule, tourbillon, ingrédients qui flottent, bouchée enrobée puis ouverte en couches, packshots, boîte à composer) faites gratuitement sous Blender, et site « film au défilement » qui les fait avancer quand on fait défiler la page, façon sites à 2 500 $ vus sur TikTok. À utiliser quand l'utilisateur demande « des images comme ça », « cette qualité de site », un site cinéma, un site qui plonge dans le produit, ou un packshot 3D de nourriture ou de produit.
---

# Site-film 3D et ses images

Demande du 24/12 (vidéo TikTok « Client paid 2500 $ », site de café) : « Cette qualité de site aussi », puis « les images comme ça, sauvegarde-les en skill ».
Modèle : `portfolio-sites/tools/chocolat.py` (tout est modelé en code, aucun modèle téléchargé) et le site `portfolio-sites/chocolatier/` (« Vesprée », nom inventé).

## Ce qui fait la qualité
- **Un seul plan sans coupe** : la caméra part du produit, plonge dedans, traverse la matière, ressort sur un seul objet, qui s'ouvre. Chaque étape = une phrase courte.
- Une **vraie idée du métier** comme fil conducteur, avec des chiffres vrais (ici la courbe de tempérage : 50 °C, 28 °C, 31 °C). Ne pas recopier le produit ni les textes de la référence.
- Fond presque noir, une seule famille de lumière (or chaud), un accent de matière (cuivre, marbre noir veiné d'or), objets flous devant et derrière.
- Peu de texte, et un lettrage choisi pour le métier (voir « Pas trop IA »).

## Recettes d'images (Blender, Cycles sur processeur)
- **Chocolat, laque, liquide sombre** : couleur de base très foncée (0,04 / 0,013 / 0,006), rugosité 0,13 à 0,20, vernis 0,35. C'est le reflet qui dessine la forme : 2 bandes lumineuses étroites sur les côtés, 1 fenêtre en haut, 1 liseré derrière.
- **Reflets interdits** : un carré au centre (lumière de face) et un arc en bas entre deux bandes, qui dessine un visage souriant. Lumières de face et du dessous avec `visible_glossy = False`.
- **Tourbillon** : grille polaire recalculée à chaque image ; attribut `sw` = (cos a, sin a, ln r) avec a = angle + k·ln r + rotation, lu par un bruit → rubans en spirale ; entonnoir par la hauteur. Baisser la grande lumière quand la caméra passe au-dessus (sinon tout devient blanc) et cacher le bol quand il sort du cadre (l'entonnoir le traverse).
- **Coulée** : tube dont le rayon ondule avec une période de 48 images (boucle parfaite), évasé en bas, puis sa queue tombe avant que la caméra passe.
- **Milieu liquide (caramel, miel, ambre)** : dégradé radial dans le fond, brume par matière selon la distance (`voile`, 0,74 au plus), bulles IOR 1,12, paillettes d'or. Pas de Voronoï : on dirait des cellules.
- **Noisette, fève** : sphère déformée + bruit très étiré le long des méridiens ; base claire et rugueuse. **Feuille d'or** : grille froissée, bords irréguliers (plusieurs harmoniques, jamais une seule, sinon trèfle ou chauve-souris), métal 0,86.
- **Enrobage** : sphère dont le rayon passe de l'intérieur à la couche selon une limite qui descend, avec lèvre et coulures. **Vue éclatée** : demi-coques tournées sur le même axe ; axe en travers sur ordinateur, vertical sur téléphone.
- **Packshots 4:5** : papier ivoire courbé, grande lumière en haut à gauche, 56 à 60 mm. Objets détourés pour la page : fond transparent, caméra orthographique inclinée de 20°.
- Rendu : AgX contraste moyen-haut, 16 échantillons + débruitage, flou de mouvement réel (3 clés autour de l'image), 1600×900 et 810×1440.

## Méthode
1. Essais à 800 px, 8 échantillons (5 à 10 s par image), 5 ou 6 images clés par passage, dans les deux formats ; regarder, corriger, deux ou trois fois.
2. Rendu en arrière-plan, reprise automatique, **une image sur deux d'abord** (le site marche déjà), puis les autres. Téléphone d'abord : c'est là que l'utilisateur regarde.
3. Pendant ce temps : la page et les produits.
4. Page : copier `chocolatier/index.html` (moteur complet, voir « Fluidité ») ; `python3 tools/chocolat-film.py <rendus> <site> [haut|large]` monte les images (transition, halo, paquets JSON du plus grossier au plus fin, boucle vidéo du premier écran) ; `node tools/essai-film.cjs <site> <dossier> 1440x810 "0,40,.iv+-200,#boite+187"` capture à des moments précis.
5. Bord liquide entre deux sections : vraie coulure rendue (`--voir coulure --l 2400 --ech 24`, 25 s), étirée de 30 à 100 % en hauteur au défilement. Le tracé SVG plat faisait dessin animé.

## Fluidité (demande du 24/12 : « améliore la fluidité des 2 sites »)
- **Images intermédiaires calculées, pas fondues** : `python3 tools/fluide.py chocolat|tierce <rendus> <site> haut|large` part d'une image rendue sur deux et en fait quatre fois plus avec RIFE 4.9
  (licence MIT, `/home/user/pub3d/rife/`, processeur) : 37 à 39 dB contre 25 à 33 pour un fondu. Il interpole les rendus bruts, avant iris et étalonnage : inutile de rendre les images impaires sous Blender.
- **Une vidéo H.264 au lieu de paquets d'images** (clé toutes les 6 images, sans image B), lue image par image par WebCodecs ; à défaut un `<video>` qu'on déplace. Moteur commun : `tools/moteur-film.js`.
- Le film suit la page en deux temps (deux lissages à la suite) et se cale sur une image entière à l'arrêt ; la toile ne dépasse pas la définition du film ; positions des sections mesurées une fois, jamais pendant le défilement.
- Sur téléphone : pas de `mix-blend-mode` plein écran, pas de flou animé ; photos décodées d'avance une fois le film chargé.
- Mesure : `node tools/fluidite.cjs <adresse> 390x844 4` (défilement réel, processeur quatre fois plus lent). Rien d'autre ne doit calculer pendant la mesure.

## Pas trop IA (demande du 24/12 : « attention aux petits détails, aux typographies »)
- **À éviter, ce sont les tics des sites générés** : gros titre large mêlé à un mot en italique, mots géants en contour vide, boutons en pilule, cartes très arrondies, petite icône devant le logo, phrases à deux temps (« Rien à cacher. », « À vous. »), Archivo, Fraunces, Inter.
- **Choisir le lettrage sur la vraie image** : comparer 5 ou 6 polices dans le même cadre (ici Rozha One + Jost, esprit boîte de chocolats) ; une seule police de titre, une de texte ; logo en tracé avec un détail à lui (l'accent de Vesprée est une goutte dorée).
- **Détail du métier dans chaque bouton ou cadre** : double filet comme une étiquette de boîte. Grands mots : dans la matière (`mix-blend-mode: overlay` + copie à 10 % pour le noir), pas posés dessus.
- **Typographie française** : espaces insécables avant « : ; ? % € °C » et entre nombre et unité, `text-wrap: balance` / `pretty`, aucune fin de ligne d'un seul mot, chiffres qui défilent en largeur fixe, interligne identique entre deux lignes d'un titre découpé.
- **Phrases concrètes, avec un peu d'humour vrai** (« Ce n'est pas le moment de répondre au téléphone. ») ; dire dès le premier écran ce que c'est, où, et combien (« Chocolatier à Rennes », « 9 chocolats, 17,10 € »).
- Vérifier à 1440, 1024, 700 et 390 : débordement en largeur, mots collés quand un `<br>` disparaît, boutons qui passent seuls à la ligne, textes de moins de 15 px.

## Autre voie vue sur TikTok (letsunami35, « Site animé avec GPT 6 Astra », 20 min)
- Image du premier écran → vidéo IA de 9 s en 1080p (Seedance, payant) → découpée et pilotée par le défilement ; puis annotations sur la page et une relecture « est-ce que ça fait acheter ? ». Même principe que le nôtre ; ici les images 3D sont gratuites et exactes d'une image à l'autre.
- À garder : la relecture finale (cohérence des étiquettes, sous-titre concret, une destination à l'envie d'acheter).

## Second modèle : « Tierce », montre de luxe (24/12, « façon marque de luxe », « comment ça se fait qu'il ne coûte que 1 000 balles ? ») — `portfolio-sites/horloger/`
- Chaîne : `python3 tools/tierce-pieces.py <travail>` (shapely : roues, ponts, ancre, guilloché, gravures → `pieces.json`, `.npy`, `.png` ; il faut `Federo.ttf` dans le dossier)
  → `blender … -P tools/tierce.py -- --travail <travail> --plan A|C --fmt haut|large --images 0-102:2 --l 810|1600 --ech 14 --sortie <film>` (images en webp, 100 à 300 Ko)
  → `Q=84 python3 tools/tierce-film.py <film> horloger haut large`. Photos fixes : `--plan P --voir montre|loupe|fond|pieces`, `--cadran saumon|nuit|celadon`, puis `tools/tierce-photos.py`.
- Objet mécanique = dessiner les pièces plates en 2D (shapely : union, congés par `buffer`), les extruder avec un biseau (`forme`), matière différente sur le biseau (anglage poli). Tout devient crédible d'un coup.
- Fond clair : le mettre dans Blender (rayons caméra → dégradé, `Is Camera Ray`), pas en transparence : le débruiteur ne nettoie pas les bords transparents flous.
- Métal sur fond clair : le ciel du studio doit avoir une bande presque noire à l'horizon, sinon l'acier est gris et plat. Reflet blanc rectangulaire sur l'émail → rugosité du vernis .20.
- Raccord : finir un plan au plus près d'un objet (rubis) et commencer le suivant au plus près d'un objet identique ailleurs ; aucun effet à fabriquer.
- Vue éclatée : étiquettes en colonne à droite sur téléphone, au-dessus / au-dessous sur ordinateur ; points projetés par Blender (`etiquettes-*.json`).
- Détails qui font monter la valeur perçue : bouton qui bleuit comme l'acier chauffé (dégradé large qu'on déplace), compteur de battements depuis l'arrivée, son du mouvement synthétisé, loupe avec
  commentaire selon la zone visée, initiales gravées sur le fond, planche de toutes les pièces rangées qui défile de côté, cartels de musée au lieu de texte sur l'image, titres qui font la mise au point (flou → net).
- Polices : une linéale à empattements discrets (Federo) + un elzévir au plomb (Linden Hill, italique pour les étiquettes) + une anglaise pour la gravure (Pinyon Script). Une paire différente par site.

## Troisième modèle : « Renfort », agence, plongée dans un tourbillon de points en direct (24/12, site pour un ami de l'utilisateur) — `portfolio-sites/agence/`
- Ici pas de film : `tourbillon.js` calcule tout dans la page (WebGL sans bibliothèque, ~145 000 points, 83 000 sur téléphone). `Tourbillon.cible.p` de 0 à 1 suit le défilement ; `nuit`, `perso`, `calme`, `actif`.
- Silhouettes : maillages Rocketbox (MIT) réduits → `hommes.json` (`tools/silhouettes.py`) ; marche en 24 images → `img/marche.webp`. Une ombre suffit, jamais de visage.
- Objets en pointillés : rendu Blender (`tools/objets.py`) → `tools/pointille.py` (points répartis selon la lumière, appariés d'un objet au suivant pour la métamorphose) → `objets.json`.
- Paysage gravé : `ECH=.5 python3 tools/dunes.py <image> <crête>` pour un essai (25 s), sans `ECH` pour le final (1 min) ; la crête sert de chemin aux marcheurs.
- Reprendre pour un autre client : garder la matière unique (les points) du premier écran au pied de page, changer objets, teinte et textes. Images de cartes = captures du même moteur en version nuit.
- Pièges : première image d'une boucle `requestAnimationFrame` antérieure à `performance.now()` = durée négative (borner à 0) ; voile sombre sur du blanc = gris sale, préférer `mix-blend-mode: multiply` avec un bleu ;
  titre à placer selon l'horizon : vérifier aussi 820×1180 et 844×390.
- **Retour de l'utilisateur (24/12, 8/10)** : « les écrits font très site de mairie » → linéale fine + empattements clairs + « nous installons… chaque pôle » = administration. Corrigé par une linéale grasse
  (Schibsted Grotesk 620, serrée), un mot en couleur, « on » au lieu de « nous », une phrase d'accroche qui parle de l'image (« Il vous manque quelqu'un. On vous l'amène. »).
  « Les 6 étapes stoppent le client » → **une seule section bloquée par site (l'entrée)** ; le reste défile librement, les objets changent seuls ou au doigt (1 écran au lieu de 5,6).
- Touches façon Dribbble, à petite dose : étiquettes d'interface flottantes autour du sujet qui racontent le service (place vide → remplie), lumière et inclinaison légère des cartes sous la souris, menu à repère glissant.

## Quatrième modèle : dix sites d'un coup avec un moteur commun (25/12, « remplace ce que tu as déjà fait… très fluide… intuitif… que le client ne s'ennuie pas »)
- `portfolio-sites/commun/` : `base.css` (en-tête, menu plein écran, barre du bas à deux gros boutons sur téléphone, section film collée) et `film.js` (lecture image par image, chapitres qu'on peut toucher, étiquettes qui suivent l'objet, `data-h="début fin"` = autre moment sur téléphone).
- Un film = un seul mouvement continu de 0 à 160, une image rendue sur trois (55 images) → RIFE → 214 images → `film/h.mp4` ou `l.mp4` (≈ 3 Mo). Scène : `tools/films/<site>.py`, étalonnage et étiquettes : `tools/films/films.json`, montage : `tools/film10.py`.
  Essais : 5 ou 6 images clés par format, regarder, corriger. Rythme mesuré : 12,5 s par image rendue, 5,5 min de montage par film. File de calcul qui reprend seule : `/home/user/pub3d/dix/file.sh`.
- **Un seul film bloquant, un seul outil utile par site** (réserver, trouver son problème de toit, montrer la bosse, régler l'escalier, choisir la couleur, dessiner le bassin, essayer le verre) : c'est lui qu'on montre dans la pub.
- Idées de films qui marchent : la matière en très gros plan, sans dire ce que c'est, puis on recule jusqu'à l'objet entier (tissage → cape, copeau → escalier, jaune d'œuf → assiette).
- Contrôle avec le vrai film en 390×844, 360×640, 768×1024 et 1440×900 : titres par-dessus l'objet et étiquettes hors cadre ne se voient qu'à ce moment-là (`tools/essai10.cjs`, `tools/coup.cjs`).
- Pièges trouvés sur ces films : `use_persistent_data` fait perdre la matière d'un tissu animé (images noires : `noir.py`) ; mise au point à 0 à une clé et réglée à une autre = image toute floue entre les deux ;
  arrêt au milieu d'un fondu = image rayée (`coupes` dans le json, le film se cale sur une image nette) ; sur téléphone, remonter le film (`.scene>canvas{transform:translateY(-12%)}`) pour que le texte ne cache pas l'objet.
- **Relecteur (25/12, 7/10)** : jamais plus de 400 px de défilement sans texte sur téléphone ; un texte sombre posé sur l'image reçoit un cartouche ou un voile ; la tournure « X, pas Y » une fois par site au plus,
  et jamais la même formule sur deux sites ; relire les phrases fabriquées par le code (« on sort la sapin ») avec toutes les valeurs possibles ; jours fériés à retirer des dates proposées.
- **2e avis (25/12, 8/10)** : classe `voile` + `--vo` (couleur du fond) sur `.scene` = voile latéral derrière le texte sur ordinateur ; texte en filigrane retiré sur téléphone (coupé, il ressemble à un bug) ;
  étiquettes de chapitres en `flex:1 1 auto` ; « regardez là » = montrer du doigt (cercle `data-rep`). Aplat de matière vide = y poser le geste du métier : tracé de patron à la craie (`tools/craie.py`, dessiné sur les images intermédiaires, sans refaire la 3D).
- Image refaite après coup : supprimer les `flu-*` voisines avant `film10.py` (il garde celles qui existent). Pièce sortie toute noire malgré sa matière : `tools/broche.py` la repeint.
- Pub filmée dans ces pages : flou de mouvement calculé une fois par image vidéo (`pub-dix/flou.py`, flux optique) au lieu de sous-images du film ; trous carrés pendant une transition = le navigateur saute les zones cachées, `opacity:.999` sur chaque plan ;
- **Où l'interpolation bave** (objets nombreux qui volent, découpe, rideau, zoom rapide) : comparer la netteté de l'image interpolée à celle de ses deux voisines rendues, par zones de 60 px ; au-delà de 35 % de perte, calculer de vraies images 3D
  à ces positions (`tools/vraies-images.sh <site> 114-141:0.75 7 [haut|large]`, ~11 s chacune ; `atelier.py` et `film10.py` acceptent les positions à virgule). Ardoises du couvreur : de la bouillie avant, nettes après.
  `python3 tools/nettete.py [site…]` (`FM=haut` pour le téléphone) donne la liste des positions à refaire ; **lignes fines et régulières** (plancher, barreaux, pâtes, ardoises qui tournent) = toujours de vraies images au pas de 0,75.
- **Contrôle propre à l'ordinateur** (25/12) : menu et chapitres lisibles à chaque position du film, pas seulement à la première (dégradé fixe derrière le menu, fond plein sous les chapitres) ; étiquettes gardées dans le cadre (`data-bord`) ;
  titre à côté du détail qu'il montre, jamais dessus ; voile de texte allégé (`--vf`) quand il efface l'objet ; point noir au pôle d'une sphère = le retoucher sur les images rendues.
- Texte qui file dans une pub : jamais de copies empilées (« code-barres »). Flouter chaque sous-image de l'écart jusqu'à la suivante (`Glisse` dans `pub-dix/src/Film.tsx`) : 16 sous-images suffisent alors. Mieux encore (3e avis, 8/10) : ne pas faire filer le texte du tout. La page est posée à sa place et c'est l'image qui se lève comme un store ; un mur d'écrans arrive de près (340 px, pas 1 500).
  bruitages = vrais enregistrements CC0 (BigSoundBank, Kenney, foley sur GitHub), un son par geste visible, presque aucun « whoosh ».
- **Paysage qui ne fait pas jouet (3e avis, 8/10)** : `tools/films/paysage.py` (arbres en milliers de vraies feuilles, haie, lavande, herbe en brins, le tout instancié). Boules de feuillage bien imbriquées, sinon une cime flotte.
  En-tête de couleur pleine plutôt que voile ou brume sur l'image ; `scroll-padding-top:0` si l'en-tête se cache, pour que le menu tombe pile sur la section. Image refaite : remettre aussi les vraies images intermédiaires, sinon les ardoises ondulent.

## « Du plan au réel » (27/12, Renfort version 3) — la même scène dessinée, puis vraie
- L'animation doit raconter le métier : place vide en pointillés → la ligne passe → quelqu'un est là. La deuxième phrase du titre n'apparaît que lorsque la ligne la touche.
- WebGL : deux dessins de la même caméra séparés par `gl.scissor` (réel sous la ligne, plan au-dessus), aucun calcul en double hors de la ligne ; `Tourbillon.L` de -0,04 à 1,1, `Tourbillon.vers(valeur, ms, courbe, fin)`.
  Contour vide : silhouette d'abord dans le stencil (hachures), puis la même gonflée de 2 px le long des normales, en tirets. Lignes nettes au sol : `fwidth` (OES_standard_derivatives), effacées quand elles se serrent.
- Remettre l'alpha de la toile à 1 dans la zone du plan (`clearColor` avec alpha), sinon le fond CSS s'ajoute et le bleu devient électrique.
- Même effet en HTML : un clone « plan » posé dessus, découpé par une variable `@property --y` partagée avec la ligne ; deux transitions séparées se décalent de 10 px.
- La ligne ralentit sur la personne (`u + .115·sin(2πu)`), se termine en 0,3 s dès qu'on défile, et ne se rejoue seule que deux fois.
- Avant d'ajouter une classe CSS sur une page existante, chercher si son nom y sert déjà (`.place` a cassé toute la section des métiers) ; puis revoir **toute** la page, pas seulement la partie modifiée.
- Contrôle sans carte graphique : poser `T.L` à la main et photographier, puis un déroulé réel (clic, défilement en plein milieu, arrivée sur une ancre, animations réduites).

## Vraie mer dans la page, sans vidéo (27/12, « presque vraiment de l'eau… on plonge, un peu d'écume, ça bascule dedans ») — `agence/tourbillon.js`
- Matière : `python3 tools/eau.py img` (3 s) calcule `eau.webp` (pentes et hauteur), `ecume.webp` (dentelle égalisée : un seuil = une surface couverte ; bulles ; grandes taches) et `frange.webp` (bord d'écume de la page), toutes raccordables.
- Mer : courant plus rapide au centre (deux temps fondus), deux bras en spirale logarithmique (montée douce, chute raide), écume échantillonnée dans le repère du tourbillon (angle + k·ln r), sinon elle fait des plaques.
  Reflet du ciel selon l'angle, traînée de lumière tenue près des textes, reflet de la personne coupé par les vagues. Le doigt fait des ronds dans l'eau.
- Bascule : une ligne d'eau (somme de sinus) monte à l'écran au début du défilement ; au-dessus la mer, dessous les bulles, les rayons et les voiles. L'écume épaisse suit la ligne.
- Sous l'eau, des milliers de points font de la neige (relecteur, 8/10) : en garder 6 %, en bulles creuses qui montent, et donner la matière à la paroi (`voile()` : dentelle étirée par le courant). Garder ces filets jusque dans le blanc final. 9,1/10 ensuite. Boutons : l'eau monte dedans (`.btn .eau`), gouttes au toucher.
- Élément ajouté en premier dans un bouton : pas un `<span>` si le code cherche `span` pour changer le texte. Lune dans une image de fond : vérifier à 1920 qu'elle ne passe pas sous le titre.
- Paysages avec personnes et vraies ombres : `tools/nuit.py`.

## Contrôles à faire sur un site à grande image d'ouverture (24/12, trouvés par le relecteur sur « Renfort »)
- Tailles : 320×568, 360×640, 375×553, 390×844, 667×375, 768×1024, 1024×768, 1280×561, 1280×640, 1440×900. Mesurer les chevauchements (titre, boutons, étiquettes, en-tête), ne pas se fier à l'œil.
- Formulaire ou schéma : tout cocher, puis vérifier de 320 à 1440 px, surtout entre 1021 et 1279 (`minmax(0,1fr)`, jamais `1fr` seul).
- Canevas 3D collé en haut (`sticky`) puis recouvert par une section blanche opaque : le navigateur de test n'affiche plus la partie haute du canevas. Rendre le canevas transparent ne fait que cacher le trou ; fond de la section à 0,996 d'opacité = réglé.
- Fin de plongée : le blanc s'ouvre depuis le centre et la section suivante entre au même moment (0,73 de la course), sinon écran vide.
- Sans WebGL et avec animations réduites : l'en-tête doit quand même changer de couleur.

## Entrées variées et outils à manipuler (25/12, « alterne, ça plaît », « rajoute du dribbble dans les sites »)
- L'utilisateur trouvait que toutes les entrées se ressemblaient (défilement partout) : l'entrée change d'un site à l'autre. **Bouton puis animation** (voiture, menuiserie, chocolat), **on manipule**
  (hôtel : on tire le soleil ; piscine : on maintient pour remplir), **rien à passer** (couture : vestiaire de six capes ; lunettes : texte net à travers les verres), **défilement** (montre, toiture).
  Le restaurant reste dans sa première version : ne plus y toucher.
- Moteur `commun/film.js` : `<section id="film" data-mode="clic|glisse|seul" data-vitesse="21">`, `Film.vers(pos, secondes?)` joue, `Film.fixe(pos)` suit le doigt, `Film.suit(cb)`. Film en « tuile » plus bas dans la page :
  mettre `data-haut` sur la première section (couleur de l'en-tête, barre du téléphone).
- Chocolatier, moteur à lui : `Film.plonge()`, 10 s avec départ et arrivée doux (`elan`), textes de deux ou trois mots, « Passer » toujours visible, Échap, animation finie d'office si on défile, réglage « animations réduites » respecté.
- Un petit outil vrai par métier, dessiné dans le style du site : cuve à régler, fournée au vrai compte à rebours, huit tabliers ; couronne à remonter (heure d'arrêt réelle), pied à coulisse, cadran de 60 numéros ;
  ardoises qu'on retire (le prix suit) puis « Reposer », semaine de chantier où l'on met la pluie. Jamais de carte de statistiques inventées.
- Contrôle : `tools/cartes-direct.cjs` filme une vraie page image par image pour les vignettes du portfolio. Un SVG dans une grille CSS sans hauteur fixe déborde : `position:absolute;inset:0;margin:auto`.
- Relecteur (25/12, 8/10) : pendant une animation plein écran, bloquer molette, doigt et flèches, puis revenir en haut ; cacher les boutons dès que « Passer » arrive ; film introuvable → `lache()` après 5 s
  (image de fin `film/{h,l}-fin.webp` ou première image, textes et page continuent). Essai : couper `film/*.mp4|json` dans Playwright. Vignette d'une rafale : finir sur 2 s d'image calme.
- Film qui finit au milieu de l'écran alors que le texte arrive à gauche : reculer l'image vers la droite dans le moteur (`pose()`, bords fondus dans le fond) plutôt que de recalculer sous Blender.
- Lancer `tools/chocolat-film.py` réécrit `film/l.json` sans la vidéo : la page n'a plus de film tant que `tools/fluide.py … video` n'a pas fini.
- **Téléphone tenu en largeur (25/12, 3e passage du relecteur)** : 844×390, 667×375, 932×430. Bloc `<style id="paysage">` par site (`max-height:500px` et `min-aspect-ratio:5/4`) : barre du bas masquée, chapitres collés en bas, texte à gauche en 45 % de large, aucun `min-height` en pixels.
- **Vignettes du portfolio** : jamais de texte filmé dedans (nom en double, bouts de phrase) ; `tools/cartes-direct.cjs`, `tools/carte-lagrive.cjs`.
- **Premier écran d'un film** : `data-debl="12"` fait commencer le film plus loin sur ordinateur quand sa première image est floue (remplacer aussi `l-0.webp`).

## Cinquième modèle : quatre sites où l'image se calcule en direct (nuit du 27/12) — `portfolio-sites/{electricien,bains,parfum,boxe}/`
Aucun film ici : une image 3D fixe (ou un vrai objet 3D) que le visiteur transforme lui-même. Plus léger qu'un film (0,5 à 2 Mo), fluide au doigt, et chaque site a sa propre première action.
- **Lumières additionnées (électricien « Delombre »)** : un rendu Blender par circuit de lampes (`circuits.py` : EXR → webp 8 bits, racine 2,4), la page les additionne avec niveau, teinte et raté d'allumage. Passe sombre
  (lune) : plafond `M` 0,2 + tramage, sinon des carrés apparaissent. `profondeur.webp` (passe `--prof 1`) = parallaxe au doigt. Le titre change avec la lumière (« Il fait noir chez vous ? » → « Là, on y voit clair. »).
- **Carrelage posé en direct (salles de bains « Cressane »)** : par lumière, trois passes (carreaux noirs mats, blancs mats, noirs brillants) → image = b + couleur·e + brillance ; la position au mur se retrouve par le rayon de caméra (`camera.json`).
  Formats, couleurs, joints et poses sont du GLSL (`carreaux.js`) ; un mot tapé s'écrit en carreaux, sur deux rangs s'il est long. Combler la passe brillante derrière les objets (`comble`), sinon reflets fantômes.
- **Fumée (parfumeur « Sillane »)** : simulation de fluide WebGL2 en encre soustractive, le nom du parfum naît dans la fumée ; garder un cœur de lettres net par-dessus, sinon le nom ne se lit pas. Tourbillons trop forts = mousse verte.
- **Objet qu'on frappe (boxe « Salle Bastide »)** : three.js, physique à pas fixe (1/120 s), peau du sac déformée par le coup, lettres du titre poussées par le sac. Sur téléphone, réserver une colonne au sac et limiter son balancement.
- Commun : `commun/page.js` (menu, dates ouvrées, bruitages, formulaire de démonstration), contrôle `tools/nuit.cjs <site> <dossier> <LxH> '[["nom","script",ms]]'`.
- **Défauts trouvés par le relecteur, à vérifier d'office** : en-tête transparent illisible quand on remonte (lui donner un fond dès qu'on quitte le haut) ; total qui ne tombe pas juste avec les lignes affichées ; mot rogné sur 390 px ;
  réglage oui/non = deux boutons, jamais un curseur ; libellé différent pour la même chose à deux endroits ; bande noire = élément opaque pleine largeur sur un canevas collé (fond `…fe`).
- Vu dans les vidéos et études de cas regardées cette nuit : une idée visuelle par site et tout le reste au service de cette idée ; mouvement dans le canevas, texte en HTML ; une seule valeur 0→1 pour tout le jour/nuit ; qualité réglée par paliers et densité de pixels plafonnée.

## Sixième modèle : la matière calculée en direct (28/12, « un site très impressionnant ») — `portfolio-sites/verre/` (verrerie inventée « Onze Cents »)
- **Une seule action, tout le site en dépend** : le visiteur souffle son verre (maintenir), le déforme au doigt, choisit forme, torsade et oxyde, le laisse refroidir ; la pièce, sa couleur et ses cotes suivent dans toute la page (accent, plan coté, lampe du soir, formulaire).
- `verre.js` : WebGL2 sans bibliothèque. Profil de révolution (volume conservé, paroi qui s'amincit) → deux champs de distance dans une texture 88×208 → rayons réfractés dans l'épaisseur ; **vraie lumière traversante** : grille de rayons partie du soleil
  ou de l'ampoule, posée sur table et mur, intensité = rapport des surfaces, trois indices pour l'arc-en-ciel. Côtes torsadées = normale extérieure ondulée (`E.cotes` .085 au soleil, .12 pour la lampe) : c'est ce qui dessine les rayons au mur.
- Le chiffre peint au mur est la vraie température, plus gras quand il fait chaud, vu à travers le verre : information et décor à la fois. Une section où le défilement est le thermostat, une autre avec un cordon à tirer.
- Fluidité : tout en RGBA16F (lissage permis partout), finesse adaptée à la cadence, image nette recalculée quand plus rien ne bouge, aucun calcul si rien ne change, première image fixe pendant la compilation (`img/attente.webp`, aussi sans WebGL).
- Catalogue calculé par le même moteur (`tools/catalogue.cjs`), donc mêmes verres que ceux du visiteur, 35 à 60 Ko l'image.
- **Tester avec de vrais gestes** (`tools/geste.cjs`) : il a trouvé un bouton qui n'apparaissait jamais ; et une liste choisie par son texte échoue à cause des espaces insécables, la choisir par son rang. Texte pendant un passage nuit → jour : le masquer au milieu, sinon gris sur gris.
- Sons : souffle = ballon qu'on gonfle (BigSoundBank CC0) mis en boucle, verre posé, interrupteur ; un seul bruit par geste.
- Verre fin : la couleur pâlit trop ; densité × (5,4 / épaisseur en mm), entre 1 et 2,5. Refroidissement : lever le jour **avant** d'éteindre le four, sinon l'écran est noir au milieu.
- Par-dessus une toile fixe, pas de bloc `sticky` plein écran : grand carré noir à l'entrée et à la sortie (navigateur de test) → section d'un écran, enfants en `absolute`. Un objet à tirer et sa consigne doivent tenir sur le même écran de téléphone.
- **Image nette et réaliste (28/12, « améliore la qualité du site »)** : ce qui a compté le plus, dans l'ordre :
  1. **À l'arrêt, additionner 44 images** décalées d'une fraction de pixel, à la définition de l'écran (jusqu'à 3 sur téléphone), puis ne plus rien calculer ; en mouvement, mélange avec l'image précédente (historique borné par la variance), part de l'image neuve plus forte quand la température ou la caméra change vite (sinon chiffres fantômes).
  2. **Une vraie petite fenêtre à croisillons qui se reflète** sur le verre (2 × 3 carreaux ; une grande grille fait autocollant), le reflet de la pièce dans la table cirée, la lueur du four sur le mur et la table.
  3. Verre brûlant : la teinte s'efface au-dessus de 420 °C, la paroi fine rougit d'abord, le bord brille.
  4. Courbe du profil lissée (table de 160 points) : sans cela le reflet casse au ventre du vase.
  5. **Pièce chaude fermée par une calotte prise à la canne** (`serre` dans `profil()`), ouverte seulement au refroidissement, comme dans un vrai atelier : une canne posée au milieu d'un vase ouvert flotte. Vérifier aussi la canne quand le rayon entre par le dessus de la boîte englobante (tranche manquante).
  6. Reflet de fenêtre : bords flous, croisillons à moitié effacés, moitié moins fort, sinon autocollant. Four : lueur rouge sombre visible dès 650 °C et forme qui s'affaisse au même moment que le texte.
  7. Chiffre animé derrière un objet lissé dans le temps : renouveler vite **seulement** les pixels du chiffre (marqués dans l'alpha), sinon tous les bords repassent en escalier à chaque changement.
  8. Forme fermée à facettes (toupie) : lisser la courbe par une moyenne pondérée **par la longueur**, pas par le numéro de point ; lèvre épaissie pendant l'ouverture, sinon elle est dentelée.
  9. Le four se reflète comme une lueur sans bord (`pow` d'un cosinus), jamais comme une pastille nette. Phrase affichée pendant un passage nuit → jour : lui donner un fond, sinon gris sur gris.
- Une animation à durée fixe se règle sur le temps réel (`reel`, plafond 0,3 s), pas sur le pas de calcul plafonné à 0,05 s : sinon elle dure une minute sur un appareil lent.
- **Finesse réglée par essai** : essayer plus fin, garder si la cadence tient. Un réglage par seuil reste bloqué bas sur un écran à 60 Hz et s'effondre en économie de batterie (30 images/s imposées). Vérifier la règle avec un faux téléphone (`mesure()` rejouée avec un coût simulé).
- Chiffre affiché deux fois (carte et mur) : le défilement marque des paliers, sinon les deux se contredisent. Mesures recalculées aussi pendant que la forme change.

## Référence « galerie d'écrans » (TikTok @novaforvision, envoyé le 28/12 : 71 600 vues, 6 163 j'aime, 2 689 enregistrements en 5 jours) — pas encore construit
- Site d'agence sombre en three.js, filmé sur un ordinateur portable dans le noir, titre fixe, 30 s, sans voix. Déroulé : des points forment le logo (étoile) → le logo devient une lampe néon dans la brume → **il s'ouvre et on passe
  à travers** → long hangar de béton au sol mouillé, chaque projet joue sur un écran géant posé au sol, nom couché par terre, reflet dans l'eau, la salle prend la couleur de l'écran → liste des clients qui défile, une ligne allumée à la fois
  → phrase géante en cascade de lumière → autre vue : les écrans en cercle, on fait tourner.
- Ce qui fait l'effet : **un seul lieu** pour tout le site, très peu de texte, la lumière vient seulement du contenu, l'emblème sert de porte.
- Chez nous : les vraies pages filmées de nos sites sur les écrans (gratuit), jamais de marque réelle ni de faux client. Téléphone : une seule vidéo jouée à la fois (l'écran le plus proche), les autres en image fixe.

## Contrôle des animations avant de livrer (28/12, d'après une vidéo « 7 skills de motion design » ; rien d'installé)
- Réponse à un clic : 300 ms environ. Plus long seulement pour une image qui se révèle ou une entrée de site voulue.
- Rebond réservé aux objets qui rebondissent vraiment (sac, balle) ; menu, bouton, panneau : ressort amorti.
- Le fond arrive avant le texte ; plusieurs éléments partent en cascade, jamais tous ensemble ; une seule courbe par site ; « réduire les animations » respecté (`commun/base.css`).
- Relevé du 28/12 sur nos sites : tout est bon sauf le vestiaire de `cape/` (0,95 s à chaque clic, viser 0,45 s), à corriger à la prochaine mise à jour du portfolio (public, accord à demander).
