# Journal de production ARZA

Une entrée par vidéo : ce qui a été amélioré par rapport à la précédente, défauts restants,
et l'objectif d'amélioration pour la suivante. La vidéo du jour doit corriger les défauts notés ici.

## Effet de cadrage (`effet-cadrage-3d/`) — 07/12 (non livrée)
- Couche 3D entièrement rendue (5 morceaux de 150 images, `out/part1–5.mp4`) après correction de la planche (caméras,
  lumières des boutons, héros masqué dans les plans du panneau, carte « 90 % = 10 % », grand « ? », polaroïd), mais
  `finish.sh` n'a jamais été lancé : l'utilisateur a **arrêté les vidéos le 07/12** pour ne faire que le jeu Roblox.
- Pour la finir un jour : `CHUNK=150 ./finish.sh` (~10 min) ; `out/` n'étant pas versionné, une machine neuve doit
  refaire le rendu 3D (~1 h 15).

## Le biais d'optimisme (`biais-optimisme-3d/`) — 05–06/12 (production quotidienne ; Indigo Pop ; 21,8 s)
- Mieux : **une météo de pâte à modeler** comme métaphore unique : un nuage-personnage (yeux, sourcils, bouche qui
  boude ou rigole, badge « 90 % » écrit dans la 3D) pleut d'abord sur le voisin, puis **saute au-dessus du héros** qui a
  repoussé le parapluie → averse ; **vraie pluie 3D** (260 gouttes instanciées, ronds d'éclaboussure au sol, gouttes
  arrêtées par les parapluies, la tête et les épaules ; flaque qui grandit) ; **il devient trempé** (sweat et cheveux
  foncent) ; **lumières d'histoire** : projecteur doré « soleil » qui s'éteint quand le nuage arrive, lumière froide bleue
  pendant l'averse, le soleil revient quand il ouvre son parapluie ; **défaut d'hier réglé : des doigts repliés autour
  du manche** (`lGrip` / `rGrip` de `ClayV2`) au lieu de mains-boules ; voisins hilares sous leurs parapluies ; bulle de
  pensée « 🌧️ 90 % » barré au feutre → « MOI : 0 % 😎 » ; Baker & Emery 1993 (polaroïd) + carte « 1 sur 2 divorcent »
  + tampon « EUX : 0 % » ; bulle du cerveau (le soleil grossit, le nuage rétrécit) ; son : pluie d'ambiance dont le volume
  suit l'averse, crépitement sur les parapluies, froissement de toile à chaque ouverture ; fin en boucle (la pluie
  revient, fondu dans l'accent) ; critique 7/10 → 13 corrections avant le rendu (badge lisible, nuage monté hors champ
  dans les gros plans au lieu d'être coupé sous les sous-titres, voisins qui rient au lieu d'avoir la bouche en « o »,
  pluie plus fine en gros plan, manches penchés vers l'extérieur, parapluie fermé visible à la fin, plan `cta3`, tampon
  déplacé, titre sur plaque sombre) ; couverture faite par `make-cover.mjs` (gros plan trempé + « 90 % DE PLUIE… »).
- Défauts : voix de secours piper (ElevenLabs payant sans accord) ; **un jour de retard** (session interrompue le 05/12
  avant le rendu, reprise par la tâche du 06/12) ; un 1er rendu arrêté au bout de 14 min pour appliquer la critique ;
  vus sur la planche finale et corrigés en relançant seulement `finish.sh` (~6 min) : le polaroïd cachait le visage du
  voisin, le tampon « EUX : 0 % » couvrait « DIVORCENT » ; restent : un blanc de voix de 0,8 s à 10,1 s (le tampon tombe
  dans le silence avant « C'est le biais d'optimisme ») ; le bas du nuage dépasse encore en haut de deux plans (`title`,
  `parapluie`) ; des voisins en demi-visage collés aux bords (« reste optimiste », « prends le parapluie ») ; le manche
  du parapluie fermé frôle la joue du héros (≈ image 490) ; le « 90 % » de la bulle du cerveau est petit ; fin 3,9 s (18 %).
- Bilan : **crash test 92/100** (texte image 2, voix image 0, 19 plans de 1,15 s, plan le plus sombre 90/255 — Barnum :
  53), −14,3 LUFS, vrai pic −0,2 dBFS ; 653 images, 0 noire. **Livrée le 06/12 à 15h25** (un jour de retard).
- À faire ensuite : effet de cadrage (#10), accroche en mini-test à deux boutons (« 90 % de survie ou 10 % de
  mortalité : lequel tu choisis ? ») ; obtenir l'accord pour la voix ElevenLabs ; aucun blanc > 0,33 s, même sous un
  bruitage ; tester chaque élément 2D contre **toutes** les têtes projetées (voisins compris) ; objets au-dessus du héros
  (nuage) entièrement hors champ dans les plans serrés ; personnages de fond entre 8 et 92 % de la largeur ou cachés ;
  bulles de pensée plus grandes (texte ≥ 48 px).

## L'effet Barnum (`effet-barnum-3d/`) — 04/12 (production quotidienne ; Indigo Pop ; 22,2 s)
- Mieux : accroche à la 2e personne « Ce ticket te décrit parfaitement » avec **le texte écrit dans la 3D** : le ticket qui
  jaillit d'une machine à portraits « 100 % personnalisé » est une texture canvas **redessinée à chaque image** — ses mots
  se surlignent au rythme de la voix (karaoké), puis les lettres ondulent sur « vagues » ; **main ouverte** de `ClayV2`
  (défaut d'hier réglé : main sur le cœur, paume « stop », salut final, doigts en éventail) ; **twist visuel** sur
  « Normal » : le projecteur doré « rien que pour toi » s'éteint, la machine crache 26 tickets identiques (trajectoires
  balistiques, ils restent au sol), deux voisins (corail, jaune) surgissent avec le même ticket, signes « = » ; Forer 1948
  (polaroïd), note « ça me décrit » 4,3/5 avec étoiles qui se remplissent ; titre EFFET BARNUM en haut du cadre ;
  « C'EST MOI ! » au-dessus des trois têtes ; il se tapote la tempe puis compare avec son voisin ; fin en boucle (la
  machine refait jaillir un ticket, fondu dans l'accent) ; cadrages vérifiés par le calcul (`check-cams.ts`) avant la
  planche ; critique 7,5/10 → corrections pendant le rendu (ouverture centrée entre visage et fente : visage lisible dès
  l'image 0, sous-titres ≤ 16 signes sur une ligne, titre en haut, bulles et emojis hors des visages, étoiles dorées,
  surligneur en fondu, plan « vagues » sans demi-visages, ticket de fin entier) ; `finish.sh` détecte les images noires.
- Défauts : voix de secours piper (ElevenLabs : 404 crédits, ~0,04 $, sans accord) ; **images noires** vues sur la planche
  (pixel NaN du socle vernis sous la boule de cristal, étalé par le bloom) → corrigé, mais ~20 min de rendu perdues
  (morceau 1 refait) ; les tickets au sol restent un peu verts (contre-jours menthe) ; un ticket tiré de la fente est
  minuscule à l'écran ; les mains fermées en gros plan (insert du ticket) sont deux boules floues.
- Bilan : **crash test 90/100** (texte frame 2, voix frame 0, 19 plans de 1,17 s, fin 16 %), −14,4 LUFS ; défauts du
  crash test : plan « Normal » trop sombre (53/255 à 6,6 s, projecteur doré éteint), un blanc de voix de 0,63 s (10,7 s),
  un plan de 2 s. **Livrée le 05/12 à 13h25** (un jour de retard : la machine a redémarré après le rendu 3D, avant
  l'assemblage ; la session n'a repris qu'à la tâche programmée du lendemain).
- À faire ensuite : biais d'optimisme (#9) ; mains qui tiennent un objet = doigts repliés autour (pas des boules) ;
  tickets/papier au sol éclairés par une lumière chaude dédiée ; garder `check-cams.ts` + planche à jour + `check-black`.

## L'aversion à la perte (`aversion-perte-3d/`) — 03/12 (production quotidienne ; Indigo Pop ; 22,2 s)
- Mieux : **accroche « pari » à la 2e personne** dès l'image 0 (« Pile, tu gagnes 15 €. Face, tu en perds 10. Tu
  joues ? ») avec une **pièce géante dont les montants sont écrits dans la 3D** (faces en texture canvas : PILE +15 € /
  FACE −10 €, elle se retourne, il la relance hors champ, elle retombe dans sa main) : le défaut d'hier (prix 2D qui
  flottent) est réglé ; choix « 🪙 JE JOUE / ✋ JE PASSE » qui se sélectionne pendant qu'il hésite ; calcul « en moyenne
  +2,50 € » ; **une seule métaphore** : une balance à plateaux géante, cachée au hook, **tombe du plafond** sur « Parce
  qu'une perte… » (+10 € à gauche, −10 € à droite), un poids « ×2 » s'abat sur la perte et tout bascule ; **lumières
  d'histoire** (rouge quand la perte écrase, menthe quand l'équilibre revient) ; Kahneman & Tversky 1979 (polaroïd) ;
  « GAGNER 20 € = PERDRE 10 € » ; la peur repérée fait s'envoler le poids, la balance penche côté gain ; fin en boucle
  (il relance la pièce) ; **phrases plus serrées** (GAP 4 images, fins de phrase à +0,09 s) ; critique 7/10 → une
  vingtaine de corrections avant le rendu (haut du crâne à ≥ 30 % dans tous les gros plans, pièce ×0,75 en main puis
  rangée pendant les gros plans, pièce hors des icônes TikTok, balance révélée au lieu d'être visible dès le hook, plans
  larges sous des angles variés, titre sans doublon, coupures de lignes équilibrées, pièce dorée au lieu de délavée) ;
  couverture TikTok « FACE : −10 € / TU JOUES ? » sur l'image du hook ; −14,4 LUFS ; crash test non lancé (arrêté
  à la demande de l'utilisateur) ; vidéo envoyée le 04/12 à 13h15.
- Défauts : voix de secours piper (ElevenLabs : 36 crédits) ; le « non » de la main reste un poing (la main de
  `ClayV2` ne s'ouvre pas) ; la pièce traverse brièvement la zone des sous-titres quand elle retombe ; la machine a
  redémarré pendant le rendu (12 min perdues) → rendu relancé en morceaux de 150 images (`CHUNK=150`). Vus sur la planche
  finale : la pièce relancée à la fin passe derrière la question « TU JOUES OU PAS ? » ; sur « PÈSE DEUX FOIS », la pièce
  −10 € tout juste tombée est à moitié cachée par le bord du plateau.
- À faire ensuite : effet Barnum (#8) ; donner à `ClayV2` une main ouverte (paume, doigts) pour les gestes « non » /
  « stop » ; garder les morceaux de 150 images (5 morceaux = 68 min pour 667 images, assemblage 4 min).

## L'effet d'ancrage (`effet-ancrage-3d/`) — 02/12 (production quotidienne ; Indigo Pop ; 27,6 s)
- Mieux : **retour au format court** (27,6 s, l'objectif noté hier) avec une **accroche mini-test** (« Retiens ce
  chiffre : 1 299. Ce t-shirt, il coûte combien ? ») ; **une seule métaphore qui se lit sans le son** : une ancre dorée
  géante gravée « 1 299 » s'abat dans le studio, sa chaîne s'accroche à l'étiquette de prix (son jugement) et la tire
  vers le haut (25 € → 129 €), il tire de tout son poids et elle ne redescend qu'à 99 € ; la plaque se retourne en
  « 199 € » barré, puis « 79 € » sur une grosse pastille ; science nommée (Tversky & Kahneman 1974, roue truquée arrêtée
  sur 65, en 3D) ; chaque plan d'objet a **son propre angle** (contre-plongée sur la plaque, macro de l'étiquette, plan
  vertical plaque/chaîne/étiquette, roue de face) ; prix écrits « sur » l'étiquette 3D à la bonne taille (pixels par
  mètre au point projeté) ; tracés à la main (≠, soulignement du titre, cercle sur le 65), minuteur « TON PRIX ? »,
  emoji Noto ; **lumière de face réduite à la fin** (le visage n'est plus pâle) ; critique 6,5/10 → 10 corrections
  avant le rendu ; **crash test 91/100** (texte frame 2, voix frame 1, 24 plans de 1,15 s, fin 17 %, −14,3 LUFS,
  plan le plus sombre 90/255) ; rendu 3D d'une traite (3 morceaux, ~1 h 40 en tout).
- Défauts : voix de secours (ElevenLabs : 36 crédits, la prise de Paul est refusée faute de crédits) ; trois blancs de
  voix de 0,37–0,40 s (fins de phrases de la voix locale) ; le prix 2D ne suit pas la perspective quand l'étiquette
  tourne (léger flottement en plan rasant) ; les noms du modèle restaient dans `assemble.sh`/`package.json`
  (BiaisSurvivant) → `finish.sh` a échoué une fois.
- À faire ensuite : en copiant le modèle, remplacer aussi le nom de la composition dans `assemble.sh`, `package.json`
  et `stills.mjs` ; écrire les prix/chiffres qui tournent avec l'objet dans une texture 3D (canvas) plutôt qu'en 2D ;
  viser 92+ au crash test en resserrant les fins de phrases (pause ≤ 0,3 s).

## Le biais du survivant (`biais-survivant-3d/`) — 01/12 (brief : « storytelling, bon hook, 1 min » ; Nuit & Or)
- Mieux : **premier vrai récit** (60,0 s pile, la voix remplit la minute : `TEMPO` 1,035) en deux époques reliées par un
  objet fil rouge (la maquette d'avion de 1943 revient sur sa table), avec un retournement (« blindez là où il n'y a aucun
  trou ») ; deux nouveaux personnages (le général : képi, médailles, moustache ; Abraham Wald : lunettes, nœud papillon) ;
  tout se comprend sans le son (tampon « 1943 », impacts qui criblent la maquette, tableau « impacts comptés », plaques
  de blindage qui volent vers les moteurs, places vides sur la carte, impacts qui virent au vert, cartes du fil d'actu,
  mur de cartes grises, polaroïd « A. Wald · 1943 ») ; **musique à vrais instruments** (tension → doré → doux → feutré) ;
  objets Kenney (table d'appoint, lampe, plante, tapis, livres) ; **cadrages calculés** (`aim()` + `check-cams.ts` : têtes à 40–46 %, jamais
  sous les sous-titres) ; découpage des sous-titres maîtrisé (repères `~` et `|`) ; critique 7/10 → 20 corrections ;
  **crash test 97/100** (record ; Zeigarnik 96) : texte et voix frame 2, 7 événements en 3 s, 54 plans de 1,11 s en
  moyenne, plus long blanc 0,37 s (le « … » voulu du hook), fin 9 %, −14,3 LUFS, plan le plus sombre 80/255.
- Défauts : voix de secours (ElevenLabs toujours déconnecté) ; 1 min = rendu 3D de ~5 h (6 morceaux, et la session
  est restée inactive 9 h la nuit entre deux morceaux → lancer tous les morceaux d'une traite) ; quelques plans d'objets
  se ressemblent encore (maquette au téléobjectif) ; à la fin, le visage du héros est un peu pâle (lumière de face trop
  forte) ; sur la planche finale, des cartes grises 2D passaient devant le visage (46–49 s : la carte réduite ×0,36
  n'était pas où le calcul la croyait) → corrigé avant l'envoi en ne refaisant que la couche 2D.
- À faire ensuite : garder le format récit quand le brief le demande, sinon revenir à 20–30 s (les formats courts sont
  les plus vus) ; préparer les caméras avec `check-cams.ts` dès le premier jet (gain de 2 planches) ; lancer la critique
  avant tout rendu (elle a trouvé le bandeau de képi vertical : un tore three.js est vertical par défaut).

## Effet Zeigarnik (`effet-zeigarnik-3d/`) — 30/11 (production quotidienne ; Indigo Pop)
- Mieux : une histoire en 3 décors posés dans le studio (le café : serveur + client + mange-debout ; la chambre de nuit :
  lit, oreillers, lampe de chevet, lune et étoiles ; le lit vu du dessus pour l'endormissement), une seule métaphore visuelle
  qui raconte tout sans le son (boucle ouverte = pas fini, boucle fermée = fini : liste de commandes cochée et barrée,
  FINI / PAS FINI, tâches qui tournent avec une traîne, boucles qui se ferment quand il écrit), lumière qui raconte
  (jour → nuit bleutée → aube), **voix resserrée** (pauses > 0,26 s raccourcies : 29 s → 24,9 s, plus aucun blanc),
  fin plus courte (16 %), **fin en boucle** (fondu jaune = début de l'ouverture), **vrais bruitages** (Kenney CC0 : pièces,
  tintements de verre, tampon, horloge, couette, papier), sous-titres sans article en fin de groupe, critique 7/10 →
  13 corrections avant le rendu, **crash test** de rétention **96/100** (halo : 83 ; accroche : texte frame 2, voix frame 5, 6 événements
  en 3 s ; 24 plans de 1,04 s en moyenne ; plus long blanc de voix 0,33 s ; −14,2 LUFS), couverture TikTok faite automatiquement.
- Défauts : voix de secours (connecteur ElevenLabs à reconnecter + crédits) ; le moment « le client paie… et pouf » reste
  très rapide (0,8 s) car la voix l'enchaîne vite ; plans de nuit un peu sombres sur téléphone en plein jour ;
  seul défaut du crash test : un plan de 2,9 s (le post-it : 3 coupes au même téléobjectif, vues comme un seul plan → changer
  vraiment d'angle) ; le post-it 2D cachait la bouche (vu sur la planche finale, descendu sous le menton avant l'envoi) ;
  rendu 3D plus lent que prévu (1 h 54 pour 748 images, ~45 min par morceau de 300) → lancer le rendu avant 14h30.
- À faire ensuite : accroche « situation vécue » ou mini-test (voir SUJETS.md) ; lancer `tools/audit-retention.py` avant
  chaque envoi (viser ≥ 90) ; essayer les emoji animés Noto (Lottie) et les surlignages dessinés (`@remotion/rough-notation`).

## L'effet de halo (`effet-halo-3d/`) — préparée le 29/11 au soir pour le 30/11, livrée le 30/11 à 0h27 (1re vidéo « studio premium », Indigo Pop, 26,7 s, −14,3 LUFS)
- Mieux : nouveau style complet (studio cyclo indigo, éclairage photo produit, personnages v2 très expressifs, auréole
  dorée avec bloom), moment « tout devient doré » (le studio entier passe à l'or), l'or qui « déteint » sur A (sweat,
  pantalon, baskets), motion design 2D **accroché aux personnages** (projection 3D -> écran : cartes, bulles, badges,
  pastilles qui suivent la caméra et ne sortent jamais du cadre), sous-titres Outfit avec mot-clé sur pastille (mots-clés
  de plusieurs mots regroupés), musique pop douce baissée sous la voix + bruitages (pop, scintillement, ding, « uh-oh »),
  fin variée (3 angles), critique 7/10 -> corrections appliquées avant le rendu.
- Défauts : voix de secours (piper) — ElevenLabs toujours à 36 crédits ; quelques groupes de sous-titres très courts
  (« C'EST », « SUR », « SAIS » : 5–7 images) ; le plan « golden » garde un léger effet filtre jaune.
- À faire ensuite : garder ce niveau (mots isolés très courts : réglé le soir même dans le modèle, `align-dyn.py`
  rattache un groupe resté < 10 images au groupe suivant de la phrase, ≤ 4 mots, zoom gardé sur le mot-clé) ;
  essayer un décor léger posé dans le studio quand le sujet s'y prête (objets en pâte brillante aux couleurs de la palette).

## Coûts irrécupérables (`couts-irrecuperables-3d/`) — 29/11 (dernière vidéo en rouge et noir)
- Mieux : un vrai décor (parc d'attractions abandonné : grande roue, manège sous bâche, guirlandes à moitié mortes,
  flaques), un accessoire qui raconte l'histoire (le ticket « N° 000178 » qu'il serre puis lâche), un escalator qui
  descend en continu (marches, mains courantes qui défilent), une révélation par la lumière (silence, « ding », la porte
  chaude s'allume juste à côté), lumière de face douce sur les visages (fini les visages tout rouges), critique de la
  planche appliquée avant le rendu (têtes hors de la zone des sous-titres, inserts lisibles), 21 plans.
- Défauts : voix de secours (piper) car ElevenLabs n'a plus que 36 crédits ; l'insert « main sur la rampe » reste
  moyen (bras très présent) ; la tête vue de dos, éclairée par la lune, paraît blanche en plongée (révélation).
- À faire ensuite : passer au nouveau style « studio premium » (`studio-premium/`, demandé par l'utilisateur le 29/11) ;
  inserts de main : caméra à plus de 1 m avec focale serrée plutôt que tout près ; recharger ElevenLabs.

## Pub ARZA — 3D Blender (`pub-arza-blender/`) — 28/11
- Mieux : premier vrai rendu Blender / Cycles (lumière volumétrique, reflets sur sol laqué, cerveau à sillons lumineux,
  logo ARZA 3D avec balayage de lumière), 7 plans calés sur la voix, carrousel des vraies vidéos de la chaîne,
  bulles de demandes, compteur 10 000, carte de fin avec bouton pressé. Bande-son faite maison, −14 LUFS.
- Défauts rencontrés : plan du carrousel presque noir (vignettes sombres sans bord, cartes trop espacées, titre hors champ),
  teinte violette à l'encodage (fondu « screen » appliqué en YUV), script de rendu arrêté par un `grep` vide
  (`pipefail`). Corrigés : liseré rouge + vignettes recadrées et éclaircies, fond rouge doux, `format=gbrp` avant le
  bloom, `|| true` après le filtre du log.
- À faire ensuite : vérifier chaque plan sur une image test **en pleine définition** avant de lancer le rendu complet ;
  le logo officiel de l'utilisateur (PNG) à mettre à la place du texte 3D s'il en a un.

## Effet Dunning-Kruger (`dunning-kruger-3d/`) — 28/11 (production quotidienne, livrée à 14h36)
- Mieux qu'hier : idée visuelle forte (la courbe devient le décor : montagne d'argile + crête néon qui se dessine),
  visages bien exposés (aucune source à < 1 m), pas d'objet flou en premier plan, crête au vrai rouge de marque
  (néon non tonemappé à ×1,35), relecture par l'agent critique avant le rendu (6/10 -> corrections).
- Défauts : dans le plan large C, « MONT STUPIDE » et « LA VRAIE EXPERTISE » se chevauchent ; l'expert est un peu
  coupé à droite dans le plan de la vallée ; extrémités plates du décor visibles dans les plans larges ; sous-titre
  long qui déborde pendant son « pop » d'entrée (« SOUVENT LEUR »).
- À faire ensuite : étiquettes placées pour ne jamais se chevaucher dans les plans larges ; prolonger les décors
  hors cadre ; limiter le « pop » des sous-titres pour les mots longs (taille calculée avec l'échelle d'entrée).

## Ton cerveau te ment — court-métrage (`bouton-controle-3d/`) — 27/11
- Mieux : vrai décor (bureau d'architecte, bibliothèque, baie vitrée, ville, pluie et gouttes sur la vitre), rayons de
  lumière et poussière, mises au point par plan, effets sonores séparés placés dans des <Sequence> par plan, silence
  voulu avant la révélation, passage nuit -> matin, 25 s, rendu en 3 morceaux.
- Défauts : visage surexposé dans les gros plans (lumière d'appoint trop proche) ; la macro du bouton est trop serrée
  (on ne lit pas les rayures) ; l'insert de la main montre surtout une grosse sphère floue ; la ville proche ressemble
  à une mosaïque quand elle est nette.
- À faire ensuite : régler la lumière des gros plans sur la peau (pas de source < 1 m), macro à ~30 cm avec reflets
  rasants, éviter tout objet flou qui occupe plus d'un quart de l'image, ville = bokeh (flou) ou plus lointaine.

## Effet Mandela (`effet-mandela-3d/`) — 26/11
- Mieux : bulles BD 3D, hologramme qui bogue proprement, câble passé par le sol, coupes à chaque phrase.
- Défauts : héros petit dans le plan des bulles (caméra reculée pour tout faire tenir).
- À faire ensuite : garder le héros grand même quand il y a deux éléments à lire (les rapprocher ou les empiler).

## Biais de l'action (`biais-action-3d/`) — 25/11
- Défauts : ballon flou au premier plan du hook ; aura cyan trop présente à la fin ; un `<Html>` hors champ a bloqué un rendu.
- Corrigé depuis : `GatedHtml` n'attend plus indéfiniment ; leçons ajoutées à CLAUDE.md.

## Illusion de contrôle (`illusion-controle-3d/`) — 24/11
- Défauts : objets qui passent devant le visage (hook, 13 s) ; fils trop lumineux au début.
