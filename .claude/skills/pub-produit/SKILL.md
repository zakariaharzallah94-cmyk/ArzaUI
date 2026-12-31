---
name: pub-produit
description: Pub vidéo verticale d'un produit e-commerce de l'utilisateur à partir de sa photo (situation sans / avec le produit, besoin montré, packshot premium, appel à l'action), images IA fidèles au produit puis montage Remotion 2D, son à -14 LUFS.
---

# Pub produit

**Pubs ARZA : noir et rouge depuis le 28/12** (`#0b0808`, `#d9101c`, `#f5f1ee`), avec l'aura et le « A » du site `portfolio-sites/arza/` ; plus de jaune.

1. Angles qui montrent un vrai besoin : vue du conducteur (POV) qui galère, ce qui s'accumule (sous le siège), version luxe sans visage (détails, matières). 12–20 s, un plan toutes les ~1 s.
2. Images : le produit doit rester identique à la photo → génération **avec la photo en référence** (Kie.ai `nano-banana-2`, 8 crédits ; ou Canva `generate-image` avec `imageReferences`). Les scènes sans produit : Canva, Kie.ai `nano-banana` (4 crédits) ou Gemini via Composio (carré seulement, 2K à 0,05 $, recadré en 9:16).
3. Vidéo IA : Canva `create-video` exige un forfait payant pour le moteur avancé ; Gemini Omni via Composio ≈ 0,10 $/s en 1080p (texte seul). Annoncer le coût avant.
4. Montage : copier `pub-organiseur-auto/` (`src/Pub.tsx` : `Photo`, `Titre`, `Cercle`, `Fleche`, `Etiquette`, `AppelAction` ; `audio.py`, `prep.py`), rendu `npm run render`.
5. Pas de faux avis, de faux stock ni de chiffre inventé ; crash test `tools/audit-retention.py` avant l'envoi.

Exemple complet : `references/organiseur-auto.md`.

## Une pub par jour (organiseur auto, 19/12)
- `pub-organiseur-auto/pub-du-jour.sh` rend la prochaine variante non faite de `src/variantes.json` (ou `./pub-du-jour.sh N`) dans `out/pubs/` en ~1 min.
- Une variante = textes (`*mot*` = pastille rouge), ordre des 4 plans « sans » (p1–p4), titre de révélation, appel à l'action ; montage et son identiques. Le titre rétrécit seul si la ligne est longue.
- Quand la liste est épuisée : écrire 10 nouvelles variantes (angles différents, aucune promesse ni chiffre inventé), contrôler une planche de 6 images.
- Voix off gratuite : VoxCPM2 (OpenBMB, Apache-2.0) dans `/home/user/voix/venv` (torch **2.11.0+cpu** : 2.16 casse `torch.jit.script` ; pas de `seed=` → `torch.manual_seed`).
  `voix.py N` dit les 9 phrases du champ `voix` (une par plan), avec la même voix de référence `/home/user/voix/ref.wav`, met en cache les phrases
  (`/home/user/voix/cache/<nom>/`, seules les phrases modifiées sont refaites), cale chacune au début de son plan, −14 LUFS → `public/voix/<nom>.wav` (~2 min).
  `pub-du-jour.sh` l'appelle tout seul si la variante a un champ `voix` ; pas de musique dans ce cas. Contrôle : transcription faster-whisper `small` (charger
  l'audio en tableau numpy : `av` refuse `metadata_errors`). Une phrase brouillée → la reformuler et relancer.

## Pub en motion design 100 % code (19/12) — `pub-motion/`
- Quand l'IA vidéo n'est pas possible : schémas animés (coupe siège/console, objets qui tombent), photo produit détourée
  (`public/produit.png`), titres Anton, 6 scènes à 60 i/s (20 s), une transition différente par scène.
- Voix : `python3 ../pub-organiseur-auto/voix.py voix.json public/voix.wav` (plans en images à 30 i/s) ;
  son : `python3 make-audio.py` (bruitages + voix, pas de musique, −14 LUFS) ; rendu ~1 min 30.
- Piège : `Reveal` doit pousser le texte caché à 140 % (à 115 %, le bas d'un surlignage dépasse du masque).

## Pub 3D réaliste gratuite (22/12) — `pub-habitacle/` (organiseur dans une voiture, 33 s)
- Produit refait en 3D d'après la photo (`scene3d/scene.py` : `produit()`), habitacle complet, plans dans `plans.py`, voix `voix-src.json` via `../pub-devis/dialogue.py`.
- `rendu.py rendre [plans]` (~6 à 12 s par image, 0,52 d'échelle, 9 échantillons, ~500 images ≈ 1 h 20) puis `rendu.py video` (60 i/s) ; essais : `essai.sh "A1:0.2,1"`.
- Ordre fixe des plans dans `rendre`. Un essai par plan au **début et à la fin** avant le rendu long : macro à f/14 (sinon floue), packshot sans toucher les bords.
- Ombres trop noires : `OMBRES` (courbe ffmpeg) évite un nouveau rendu. Contrôle : `COMPO=PubHabitacle node stills.mjs`.
- L'habitacle sert aussi à d'autres pubs : `scene.py --jour --ciel konigsallee.hdr --plans <fichier>` (voir `pub-devis/scene3d/plans-camion.py`).

Payer, régler ou comprendre pourquoi une vidéo ne décolle pas : skill `ads-manager-tiktok`.

## Débuts et fabrication
- Quinze débuts prêts : skill `hooks-arza`. Ordre des étapes et contrôle avant l'envoi : skill `chaine-montage` (`python3 tools/controle-video.py <mp4>`).

## Accroche (vidéo TikTok envoyée par l'utilisateur le 25/12, sur la taille du marché)
- Ouvrir large (un problème que tout le monde reconnaît), puis resserrer sur le métier visé : la première phrase ne doit pas nommer la niche, sinon la vidéo n'est montrée qu'à elle.
- **Recherche du 26/12 (61 vidéos françaises comparées) : `references/hooks-tiktok.md`**, à lire avant toute pub. L'essentiel : voix à l'image 0, première phrase sur eux, un jugement avant 5 s, le résultat à la fin, plusieurs débuts à tester.

## Faire rester jusqu'au bout (demande du 25/12 : « un bon hook… un moment où le personnage écrit… l'emmener jusqu'à la fin »)
- **Durée libre** (25 à 35 s en général), rythme tranquille : une situation qu'on regarde se dérouler vaut mieux qu'une suite d'arguments. Pas de musique.
- **1. L'accroche** : dès la première image, un geste déjà commencé et une phrase de moins de 12 mots qui annonce ce qui va se passer sans dire comment (« Regarde-le perdre 600 € avec un crayon »).
  Écrire 10 accroches, garder celle que la vidéo tient vraiment. Pas de logo, pas de nom de produit, pas de présentation avant le problème.
- **2. Quelqu'un écrit** : crayon sur un devis, message tapé puis effacé, « écrit… ». Le spectateur lit au même rythme et attend la suite du mot : ne jamais montrer la phrase finie d'un coup.
  Hésitations, ratures et effacements disent l'émotion à la place de la voix off ; le son du crayon ou du clavier suffit.
- **3. L'escalier** : chaque étape aggrave la précédente (1 800, 1 600, 1 400…), toutes les 2 à 3 s. On reste pour savoir où ça s'arrête.
- **4. La chute avant le produit** : l'information qui change le sens de ce qu'on vient de voir (la cliente avait prévu plus). Elle arrive vers la moitié, jamais dès l'accroche.
- **5. Le produit répare la scène exacte** : même objet, même nombre, même personne ; une démonstration de 8 à 10 s, une seule promesse.
- **6. La fin répond à l'accroche** et reboucle sur la première image (même cadre, même geste).
- Contrôle : couper le son et lire seulement les images ; puis se demander à 1 s, 3 s, 10 s et à la moitié « qu'est-ce que j'attends encore ? ». Sans réponse, la scène est à refaire.

## Pub « quelqu'un écrit » (25-26/12, demande : « un moment où le personnage écrit… rester, puis l'emmener jusqu'à la fin »)
- Deux modèles : `pub-devis/` « Le prix rayé » (main et crayon en 3D sur un bloc) et `pub-message/` « Le message effacé » (deux mains qui tapent sur un téléphone, vu par la personne).
- Pourquoi on reste : on lit ce qui s'écrit et on veut connaître la suite (le prix va-t-il encore baisser ? va-t-il envoyer le message ?). Écrire dès l'image 0, ne jamais montrer la fin d'une phrase avant qu'elle soit tapée.
- Pourquoi on va au bout : un retournement au milieu (la cliente avait prévu plus ; le client a tout effacé), puis la même scène rejouée avec le produit, et une dernière image identique à la première.
- Mains : maillage « generic-hand » des WebXR Input Profiles (MIT, à créditer), poses calculées par moindres carrés (`scene3d/pouces.py`, `main-crayon.py`). Rendre **les mains seules sur fond transparent** (WebP) et poser l'écran
  dessous dans Remotion : on peut changer tout le contenu de l'écran sans refaire la 3D.
- Texte à l'écran = exactement ce que dit la voix ou ce que montre l'appli ; garder libres la droite et le bas (boutons et légende TikTok).
- Après tout long rendu 3D : `python3 tools/images-noires.py <dossier>`. Le 26/12, 31 images de mains toutes noires (0,8 à 1,8 s, en pleine accroche) sur 471, sans aucune erreur affichée par Blender ; la luminance d'ensemble ne les montrait pas.
- Objet flou en arrière-plan : le regarder en vignette de 200 px. Rond + long manche = loupe ; faitout à deux anses, corps visible sous le bord = de l'eau dans une casserole au premier coup d'œil.
- Site filmé dans une pub : associer le temps aux images par clés (`Cles` dans `pub-message/src/Film.tsx`), tenir un titre net, passer vite les fondus ; bulle dans une zone vide, réglée site par site.
- **Son dès la première image (26/12, « un bon hook… de bons sound effects dès le début, pas forcément les whoosh »)** : à 0 s, un vrai son d'objet que tout le monde reconnaît et qui agit sur l'image
  (toquer à l'écran et l'image tremble, canette qu'on ouvre, stylo qui raye), puis l'événement principal avant 0,6 s. Titre lisible dès l'image 0.
  Presque aucun « whoosh » : chaque geste a le son de l'objet (pièce qui tourne, toile qui claque, glaçons, bouchon, clic, papier). Sources CC0 : `https://bigsoundbank.com/search?q=<mot anglais>`, puis
  `/UPLOAD/mp3/<numéro>.mp3` ; `pub-flonflon/scene3d/oreille.py` donne l'instant et la force de chaque attaque. Vérifier que les 0,5 premières secondes sont parmi les plus fortes du film. Exemple : `pub-flonflon/son.py`.
- **Chiffres réels (26/12, pub « Le message effacé », 40 s, 2 h après publication)** : 167 vues, 2,7 s regardées en moyenne, 0 % jusqu'au bout. Donc : 15 s au plus pour TikTok, image claire et colorée dès l'image 0
  (pas de téléphone sombre où l'on attend qu'un message s'écrive), l'idée comprise avant 2,5 s, le prix avant 10 s. Une version longue peut exister à côté (site, Instagram).
  Modèle : `pub-flonflon/src/Court.tsx` (mêmes scènes que le film long, table `COURT`, `./rendre.sh <mp4> Court`, `son.py court`).

## Couverture sur le profil TikTok (26/12, capture du profil ARZA)
- La grille du profil recadre la couverture en 3:4 : sur 1080×1920, seul y 240 à 1680 se voit, et le bandeau « Épinglé » cache le coin en haut à gauche. « TON SITE » (y 278) y est coupé.
  L'image de couverture doit avoir son titre entre y 330 et 1600, compris sans le reste de la vidéo.

## Agent « ads-tiktok » et vrais résultats (26/12)
- Lancer `ads-tiktok` avant de produire (« accroche »), avant d'envoyer (« note », une note par partie) et à chaque capture de statistiques (« bilan »). Chiffres dans `references/resultats-tiktok.md`, à compléter à chaque relevé.
- **Le sujet doit se voir dès la première image, sans lire.** Le relecteur juge la fabrication, pas l'accroche.

## Pub courte à voix « Suivant » (26/12, version finale 15,2 s) — `pub-message/src/Suivant.tsx`
- Modèle pour la règle « dynamique, très bon hook, des voix » : la même personne juge le vieux site (chrono réel à l'écran, 3,0 s pile sur « Trois secondes »), puis le nouveau, puis un métier par mot, le prix, « Écris-moi SITE », boucle.
- Chaîne : `voix-suivant.py` (VoxCPM2 : dire des **blocs entiers**, les phrases de deux mots sortent fausses ; vérifiées par transcription, 2 bonnes prises puis arrêt) → `suivant.py` (coupe les blocs mot par mot,
  écrit le minutage `src/suivant.json`) → `son-suivant.py` → `rendre-suivant.sh <mp4>` (~4 min, avec vrai flou de mouvement). Un seul modèle de voix à la fois : deux en parallèle = plus de mémoire.
- **Version finale** : décompte « Ta cliente quitte ton site dans 3,0 s » visible dès l'image 0, puis deux moitiés en miroir (« Cliente perdue » : le message part chez le concurrent ; nouveau site : « Elle t'écrit »), « Et ça coûte combien ? » affiché jusqu'au prix. Toute l'histoire se comprend sans le son.
- Flou de mouvement : seuls les passages rapides sont rendus à 480 i/s puis moyennés, et recollés image brute par image brute (`assemble-flou.py`). Le filtre `overlay` de ffmpeg ne posait que la première image de chaque passage (flashs gris).
- Ne pas écrire « Cliente gagnée » (promesse de ventes) ; mention « site de démonstration » dès le premier site montré ; textes à gauche de x = 940.
- Agent `ads-tiktok` : 7,0 → 7,9 → 7,95 → 8,3 → 8,4 → 8,1/10. **Le 9 demandé n'a pas été atteint**, et la note varie d'environ 0,3 d'un passage à l'autre : au-delà de 8, seuls les vrais chiffres départagent. Ce qui a fait monter : page qui défile dès la première image, cercle rouge pendant « 2014 ?! », aucun moment immobile de plus de 0,2 s, titres décalés des boutons de droite, fin tenue 1,5 s.

## Traduire les adjectifs en mesures (26/12, d'après une vidéo envoyée, « ugoki.ai ») — à écrire avant de coder une pub
- **Premium** : deux couleurs exactes + un accent, une seule police, matières et lumières réelles.
- **Dynamique** : un événement par seconde environ, entrées en 0,25 à 0,4 s qui freinent à l'arrivée, coupes calées sur la voix, rien d'immobile plus de 0,2 s.
- **Épuré** : **une seule chose à regarder par plan**. C'est le défaut du « Suivant » de 6 à 8 s (étiquettes + bulle + titre + voix en même temps, montage 7,5/10) : quand un élément arrive, l'ancien part.
- **Très bon hook** : sujet compris sur l'image 0, sans le son.
- **Interdits** : mouvement à vitesse constante, dégradé décoratif, logo géant au milieu, musique, souffle générique, texte à droite de x = 940, promesse de ventes, vraie marque.

## Motion design avec de vrais objets, en un seul plan (26/12, « fais du motion design bien réaliste avec des trucs de la vraie vie… pas juste un montage ») — `pub-marteau/`
- Principe : le mur d'un atelier descend comme une page web, une seule caméra, aucune coupe. Chaque phrase de la voix déclenche un vrai geste d'outil : marteau qui « tape » les lettres, plaques qui claquent, pancarte qui
  tombe de son clou, rabot qui épluche l'ancien site, mètre qui file jusqu'au prix. Outils 3D Poly Haven (CC0), textures en HTML (`textures/faire.cjs`), sons BigSoundBank (CC0).
- Ordre : `voix.py` → `prises.json` (prise, vitesse, découpe) → `temps.py` + `pose.py` (la voix fixe l'instant de chaque geste, `src/temps.json`) → `scene.py` (décor, 2 s) qui lit `anime.py` (mouvements écrits en secondes)
  → `rendu.py` (reprend seul) → `son.py` → `montage.sh`. Changer une phrase recale tout.
- Toujours faire d'abord un **brouillon complet** (30 %, 4 échantillons, une image sur deux : ~4 min) avec le son, le faire noter, corriger, et seulement ensuite lancer le vrai rendu (62 %, ~10 s par image).
- Ce que la note a appris (6,7/10 au premier brouillon) : le **problème doit être visible dès l'image 0** au-dessus de y = 1500 (la pancarte « site en construction »), pas en bas du cadre ; un choc ne tombe jamais sur un mot (0,1 s avant) ;
  étiqueter un site montré en exemple (« Ton nouveau site, exemple : un couvreur ») ; ouvrir une question avant le prix (« devine combien ça coûte ») et faire tomber les chiffres un par un ; dire « un vrai site » et non « refait ».
- Contrôle de la voix sous les bruits : transcrire le mélange final et le comparer à la voix seule ; si un mot change, baisser le bruit à cet endroit.
- **Recalculer seulement ce qui a changé** : garder l'ancien `.blend`, lancer `scene3d/differences.py` sur les deux (position de chaque objet, image par image) et ne rendre que les images qui diffèrent. Un objet ajouté qui tire au sort (`random`)
  décale tout le décor qui suit : sauver puis rendre l'état du tirage. Relier les images inchangées par liens durs (`os.link`), pas de copie.
- Ce que le relecteur a trouvé (8/10) : entre deux coups éloignés, l'outil doit **sortir du champ** au lieu de flotter devant les mots ; aucun objet n'attend sa réplique dans le cadre ; un copeau est un ruban dont les tours s'écartent, pas un rouleau ;
  montrer le suspense à l'image aussi (« ? ? ? ? € »), pas seulement à la voix.
- Maquette à arêtes (`scene3d/maquette.py`) : même scène, une seule matière grise et le nœud Wireframe ; aucune carte graphique nécessaire.
- **Qualité d'image (26/12, « je veux la même qualité d'image », puis « c'est les ombres et lumière »)** : c'est la lumière qui fait la qualité, pas la définition. Une lampe rasante d'un seul côté (`scene3d/lampe.py`), un mur assez clair pour que les ombres se voient (sur du noir, les objets ressemblent à des autocollants), des titres en lettres épaisses plutôt que peintes, la lampe qui se balance et tremble aux coups.
  Rendre un peu sombre puis remonter au montage (`etalonnage.txt`) : les rouges et l'orange restent francs. Acier : lumières visibles seulement dans les reflets. Contrôler tout le film à 22 % et 4 échantillons (72 images en ~50 s) avant le long rendu.
  1080×1920 natif, 60 i/s : ~5 h pour 14 s (`rendre-nuit.sh`, images paires d'abord, à relancer toutes les 2 h). Montrer un avant / après **avant** de lancer le long calcul.
  Lumière de face **sans reflet** (`visible_glossy = False`), sinon les rouges et le prix pâlissent ; le métal reçoit deux lumières réservées aux reflets. Contrôle : recompresser un extrait en HEVC 900 kbit/s et regarder un détail à 100 %. À la publication, activer l'envoi en haute qualité.


## Décor 3D fixe, montage calculé : « La vitrine éteinte » et « Cogne » (27/12) — `pub-vitrine/`, `pub-toucher/`
- **Une image 3D par lumière**, additionnées par `film.py` (numpy + OpenCV) : on change l'éclairage, le minutage et les textes sans recalculer la 3D. Tout le film (13 s à 60 i/s) sort en ~4 min au lieu de 5 h. À préférer dès que le décor ne bouge pas.
- Voix d'abord (`voix.py` → `prises.json` → `voix-montage.py` → `temps.py`), puis images : une nouvelle prise recale tout.
- **Le geste arrive avant 0,6 s** : rue sombre sans rien qui se passe entre 0,7 et 1,4 s = décrochage (6,7/10). L'état « problème » doit être là dès les premières images (barre rouge « hors ligne »).
- Le prix est toujours affiché **à côté du mot « site »**, la liste des choses comprises reste au moins 1,5 s, et la dernière phrase dit où écrire (« en commentaire »).
- Mention « site de démonstration » : en haut du téléphone, dans une étiquette lisible, jamais sous y = 1450.
- Passants : une silhouette plate fait autocollant (7,5/10). `scene3d/passants.py` rend de vrais personnages Rocketbox (MIT) avec deux lumières ; `film.py` dose chaque lumière selon la rue filmée derrière eux, ajoute ombre de contact, reflet mouillé et flou de marche. 48 poses par cycle.
- Une enseigne qui change se coupe net (clignotement), jamais en fondu : deux mots mélangés font une bouillie de lettres.
- « Cogne » : ce qu'on touche dans le téléphone déborde dans la pièce (sac de boxe three.js découpé au plan de l'écran, fumée multipliée sur toute l'image, carreaux posés sur le vrai mur, ampoule qui s'allume). Pages filmées par **état** (avant / après le geste), donc le minutage peut changer sans refilmer. Main trop courte : `manche.py` allonge la manche.
- Voix découpée en morceaux : garder 55 ms avant chaque morceau (le « t » initial est presque muet et disparaît sinon), sans déplacer les mots. Un gros choc sur un mot l'efface : raccourcir le choc ou l'avancer de 30 ms. Contrôle : transcrire le **mixage final**, pas la voix seule.
- Mémoire : VoxCPM2 prend ~10,5 Go au chargement puis 6,6 Go ; aucun gros Blender ne doit tourner pendant le chargement.
- Personnage Rocketbox à l'arrêt : son animation d'attente écrase la rotation de l'objet ; tourner un parent vide.

## « L'ardoise » (27/12, idée tirée de « Voici un SaaS à 4 000 € ») — `pub-ardoise/`
- 16,3 s. La liste de l'offre devient un geste : une ardoise posée = une chose comprise dans les 1 000 €, puis le toit se retourne et devient la page. `plan.py` donne la position de chaque pièce, à la 3D comme au montage.
- Les pièces qui volent sont découpées dans le rendu du toit fini (couleur, ombre portée et relief), donc aucune image 3D par image animée : 14 rendus fixes pour 976 images.
- Matière qui reçoit du texte : garder un rendu **sans** la craie (`LISSE`) pour le relief de la page, sinon les anciens mots se voient en fantôme dessous.
- Voix : chaque réplique courte se contrôle **dans le mixage final** par transcription. Couper un silence peut manger la dernière consonne (« site » devient « six ») : garder 55 ms avant et 100 ms après.
- Fin : « ton métier ? », la consigne « écris-le en commentaire » et « ARZA Studio » en grand, lisibles au moins 2 s. Trop petite ou trop courte, c'est la première remarque des deux relecteurs.

## Ce que les relecteurs ont trouvé sur « Cogne » (6,3 et 7,5 au premier passage)
- Moins d'une seconde sans événement, même dans le noir (l'ampoule grésille avant de s'allumer) ; la main touche vraiment ce qui réagit ; flou de mouvement : 12 à 18 sous-images sur les gestes rapides, à 5 on voit des copies.
- Ampoule : filament fin de 1,7 px dessiné au montage, tiges fines, halo doux ; celui de la 3D donnait un gros zigzag noir, puis une tache blanche.
- Dire à qui on parle dès la première image (« Artisan ? Commerçant ? ») quand le hook lui-même ne le dit pas.

## Référence à garder : « Voici un SaaS à 4 000 € » (andromis.com, 51 s, 20 000 vues, 985 enregistrements, envoyée le 27/12)
- Prix dit dès la première seconde, compteur qui monte (3 000 → 4 000), étapes numérotées 1/7, écran de l'appli en haut, code tapé en bas. Attire surtout des curieux et des développeurs. Idée à faire : « Voici un site à 1 000 € » avec nos vrais sites.

## Leçons des seconds passages (27/12, « Cogne » 7,3 / 7,8, « L'ardoise » 7,3 / 8, « Tape le nom » 8,1 / 9)
- Tout ce qui arrive à l'écran dans l'accroche doit **se poser et rester** : des ardoises qui traversent et ressortent font « défaut ». Pièces posées nues d'abord, puis écrites à la craie avec la voix.
- Une barre d'adresse visible dès la première image fait comprendre « site » sans lire ; à la fin elle tape d'autres métiers (`ton-nom-macon.fr`…) : chacun se reconnaît et la fin bouge.
- Après la dernière phrase : 1,3 s au plus. Un geste revient (le gant), jamais une image qui attend. Noir complet : 1 s au plus.
- Fumée ou poudre sur un mur : volume coloré qui prend la lumière de la pièce, pas une multiplication (tache sombre). Ombre d'un objet haut : la diluer avec la hauteur, sinon on voit une tache sans objet.
- Flou par sous-images captées : combler entre deux sous-images par petites translations / échelles (`comble`, `lisse` dans `pub-toucher/film.py`) au lieu d'en capter trois fois plus.
- **Derniers passages (« Cogne » 8 / 7,1, « L'ardoise » 8,6 / 7,2) : ce que l'agent TikTok demande à chaque fois.** Le prix écrit dès la première seconde ; dire l'objet avec le prix (« Ton site ? Mille euros »), jamais le chiffre seul ;
  la question de fin nomme d'abord le métier visé (« Couvreur ? Maçon ? Peintre ? »), jamais « t'es pas couvreur ? » ; « ARZA Studio » visible avant la fin ; titres dans le carré 3:4 du profil (y 240 à 1680).
- Un nettoyage d'image (gouttes, bruit) ne doit jamais passer sur du texte : masquer la zone des titres d'abord, puis regarder la page à taille réelle.
- Caméra lente (`ZO` dans `pub-ardoise/film.py`) : une petite avance entre les gestes et 1 % de zoom sec sur chaque mot écrit ; sans ça, les moments posés paraissent figés.
- Changer une phrase au milieu : décaler tout le reste d'un **nombre entier d'images**, puis renuméroter les images déjà captées au lieu de les refaire.
- Avant de monter : lire **chaque** image (`lum3.py` dans le même esprit) ; un rendu coupé laisse des fichiers vides de 0 octet que la reprise saute.

## « Ta voisine a une fuite » (27/12, « fais une vidéo mais avec un très bon hook ») — `pub-fuite/`
- 28,6 s. Histoire vue des deux côtés de la rue : goutte dans la casserole → ton camion qu'elle voit tous les jours → elle tape ton nom, rien → un autre se gare devant le tien → tu le regardes monter avec ta tasse « Meilleur couvreur du quartier » → il a juste un site.
- Ordre : `voix.py` → `hook-voix.py` → `temps.py` → `voix-montage.py pose` → `gestes.py` → `ecran.cjs` → `calques.cjs` → `son.py` ; 3D : `scene3d/passes.sh` puis `passes2.sh` (~1 h) ; `bash rendre.sh <mp4>` (aucune image sur le disque).
- Images 3D en EXR « DWAA » (dix fois plus légères) : ffmpeg les lit **toutes noires**, passer par le module Python `OpenEXR`.
- Lettrages de camion, aimant : posés au montage dans la perspective de la tôle (`poser`), donc modifiables sans recalculer la 3D.
- **Écouter le mot clé du hook à part** : « pas » durait 0,08 s, et une syllabe parasite mangeait le début. Transcrire chaque morceau seul, puis assembler deux prises avec un vrai temps avant le mot qui claque.
- **Un mot qui s'entend seul mais pas dans le mixage** (« pas » lu « Ah ») : regarder l'énergie par tranches de 5 ms ; le « p » n'avait pas d'attaque. On greffe celle d'une autre prise de la même voix (28 ms), et aucun bruitage sur la consonne : le clic .13 s avant.
- **Un événement toutes les secondes dès le début** : plan large → on fonce sur le camion (« Elle ») → on plonge sur la casserole, grosse goutte juste avant « pas ». Un seul rendu refait en double définition (`gros/`) suffit pour ces deux gros plans.
- Changer un temps sans refaire les mains : décaler par trentièmes de seconde entiers, puis recopier les images sous leurs nouveaux numéros.
- Avancée de caméra par la profondeur : profondeur très floutée et petite avance, sinon l'objet proche se dédouble. Gouttes sur une vitre : elles prennent la couleur de ce qui est derrière (rouge = sang), corriger au montage.
- **Flou de mouvement : jamais de copies décalées** (dédoublent les lettres). Noyau continu et doux (cloche) sur l'objet qui bouge, ou 30 sous-images et plus, pondérées en cloche.
- Un objet qui passe devant un lettrage posé au montage : masque tiré du rapport entre les deux rendus (avec et sans l'objet), jamais une limite droite.
- Vue de téléphone en plusieurs écrans : une seule barre d'heure au-dessus de tout, et chaque réponse arrive **après** le message auquel elle répond.
- **Ce que dit la voix doit se voir à la même seconde** : un zoom avait sorti la tache du plafond du cadre pendant « Ta voisine a une fuite ». Ancrer le zoom sur ce qu'on nomme, et rejouer le geste (deuxième goutte) sur la phrase.
- Jours qui passent : trois bascules par seconde au plus, sinon ça pique les yeux.

## Version « coulisses » (27/12) — `pub-marteau/coulisses.py`
- Première image : le réel **et** la maquette ensemble, coupés par une ligne. La maquette seule d'abord = 5/10 en hook ; plaques sombres derrière le titre et effet posé sur le prix ou l'appel final = refusés.
- Temps figé (la caméra tourne autour du marteau arrêté) en plein milieu, puis un seul passage de la ligne qui rend tout réel. Rien par-dessus la fin.

## « Ton site, il s'ouvre encore ? » (28/12, noir et rouge, un vrai relevé) — `pub-397/`
- 17 s, une seule prise : un téléphone en main, la page meurt, on recule entre des écrans géants en feu posés sur l'eau, « 397 ouverts », « 28 n'existent plus » (les écrans s'éteignent et tombent à l'eau), une cliente passe au suivant, on rallume, 1 000 €.
- **Décor calculé par une formule** (`salle.js`, WebGL 2 dans le navigateur de test, sans Blender) : écrans, reflets, flammes au bord des objets, flou de mouvement par sous-images, 1 s environ par image 1080×1920. On change tout en quelques secondes. Le même moteur sert à la page « La salle ARZA » (`portfolio-sites/salle/`) et aux fiches à faire défiler.
- Seules les mains viennent de Blender (`scene3d/mains.py`, lumière rouge, poses uniques seulement : `gestes.py`).
- Ordre : `voix.py` → `prises.json` → `voix-montage.py mesure` → `temps.py` → `voix-montage.py pose` → `gestes.py` → mains → `son.py` → `rendre.sh <mp4>` ; essai : `node film.cjs essai <dossier> 0,1.5,3 .5`.
- **Un chiffre à nous** (relevé fait par nos outils) avec sa source à l'écran vaut mieux qu'une statistique trouvée ; ne jamais lui faire dire plus (« n'existent plus » = l'adresse ne répond plus, pas « ont fermé »).
- Texte rouge sur flammes rouges = illisible : voile sombre dégradé derrière les titres, bandeau sombre derrière les petites lignes.
- `whisper` se trompe sur les groupes de deux mots (« Ton nom. ») : faire une phrase complète (« Avec ton nom, tes chantiers… ») puis la découper.
- Première version (19,4 s) notée 7 et 7,6, corrigée ainsi : **un gros prix ne se pose jamais devant ce qu'on vend** (le mettre plus près de la caméra et dessous) ; rien d'important à droite de x = 940 (boutons TikTok) ;
  **le chiffre affiché tombe sur le mot prononcé** (heures des mots par `faster-whisper`, `word_timestamps`), donc les écrans commencent à s'éteindre avant la phrase ; un passage sombre de plus d'une seconde reçoit un événement
  (l'écran essaie deux fois de repartir et crache des étincelles, elle appuie sur « Réessayer ») ; à la fin, le prix replonge et la page demande « Ton métier ? » ; dire **où** écrire (« en message ou en commentaire »).
- **Pas plus de trois éclairs par seconde** (gêne et risque pour les personnes photosensibles) : un raté d'écran = un seul éclair qui retombe doucement. Contrôle : `signalstats` image par image, chercher les allers-retours de luminance.
- Objet en feu posé devant une page = page teintée de rose : baisser sa `vie` (`PRIX`, .19) pour que ses flammes ne dépassent pas sa hauteur.
- Version 2 : 9/10 (relecteur) et 7,3 (TikTok) ; dernières corrections : **la panne tombe dans le silence entre « Ton site, » et « il s'ouvre encore ? »** (0,44 s), petites lignes à 44 px au moins (34 pour une source), eau calmée sous le prix (`calme`),
  écran blanc quand on appuie sur « Réessayer », flou de mouvement à 1,3 px par sous-image (à 2,6 les textes font des rayures), même adresse partout. Photos de chantier de maçon : `scene3d/macon.py` (maison en pierre, 4 vues, 12 s d'essai).
- Compter les secondes mortes entre deux phrases : réduire les silences dans `prises.json` a fait gagner plus de deux secondes sans toucher aux voix.
- **Post à faire défiler** : `node fiches.cjs [n°]` → `out/post/01…12.jpg`. Une question par image, le défaut montré en grand, un geste à faire ce soir, et un score à donner en commentaire.
