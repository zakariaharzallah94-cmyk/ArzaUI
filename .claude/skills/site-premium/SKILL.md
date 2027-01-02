---
name: site-premium
description: Site vitrine premium pour un commerce ou un client à démarcher (restaurant, artisan, salon…) — design « pas IA », photos générées, vérification Playwright sur 5 largeurs, publication en Artifact ou sur Vercel — et méthode pour vendre des sites.
---

# Site premium

- Exemple complet et pièges (polices, photos lazy, thème sombre) : `references/zymi.md`.
- Avant de dessiner et avant de livrer : `references/anti-look-ia.md` (signes d'une page « faite par une IA »). Logo : `references/logo.md`. Textes : `references/textes-naturels.md`.
- Faire : une page forte (accueil photo plein écran, offre, avis réels seulement, horaires, plan, contact) ; polices Google sobres ; photos IA signalées en pied de page ; infos inventées remplacées dès que le client donne les vraies.
- Vérifier : Playwright à 1440, 1024, 700, 400 et 390 px, clair et sombre ; aucune coupure de texte ; Lighthouse si possible.
- Livrer : Artifact (aperçu) puis Vercel (domaine du client), mentions légales et RGPD remplies par le client.
- Vendre : cibler des commerces locaux sans site ou avec un site daté, leur montrer une maquette faite pour eux avant de parler prix, proposer création + petit abonnement d'hébergement et de mises à jour. Prix à vérifier sur le marché (Malt, Codeur.com) avant de les annoncer.

## Offre et prospection (23/12, demande de l'utilisateur)
- Offre : **1 000 € tout compris** (5 pages, 10 fiches, images, domaine et hébergement 1re année), acompte 300 €, solde 700 € avant la mise en ligne ; option 39 €/mois. Toute la France, CA de 0,7 à 2 M€, jamais coiffeurs ni beauté (Planity).
- Niche retenue après contrôle : couvreurs, charpentiers, menuisiers (26/12 : 28 adresses mortes sur 397 sites déclarés, `tools/prospection/declares.py`) ; sites des piscinistes et paysagistes déjà corrects.
- Livraison : compte OVH au nom du client (formule Starter, 22,90 € TTC la 1re année, domaine offert). Pas Vercel gratuit : usage commercial interdit.
- Chaîne `tools/prospection/` : `liste.py <dossier>` (API recherche-entreprises, CA) → `sites.py <dossier>` (téléphones RGE ADEME, état du site) → `verif.py` (4 formes de l'adresse) → `cap.cjs` (capture téléphone) ; puis une recherche web par nom avant d'écrire « pas de site ».
- Suivi des appels (25/12) : `python3 tools/prospection/suivi.py out/projet-sites/choix.json out/projet-sites/Suivi-des-appels.xlsx`, puis `recalc.py` de la skill xlsx. Relances 3, 7 et 14 jours après le premier appel, au jour ouvré, puis on arrête ; messages et réponses dans l’onglet « Messages ». **Relancer le script écrase ce que l’utilisateur a rempli** : partir de son fichier s’il en renvoie un.
- Règles CNIL entre professionnels : message en rapport avec le métier, dire qui on est, refus simple, garder la trace d’un refus 3 ans.
- **Liste d'appels de la semaine (29/12, « 20 appels par jour… d'abord 10 clients qui ont un site, après 10 qui n'ont pas de site », sans maquette)** : par entreprise, seulement nom, patron, CA et année, métier, adresse, numéro, site ou non, problèmes, améliorations.
  `semaine.py` (état des sites) → `defauts.py` (mesures) → `patrons.py` (dirigeants, avec un saut dans la holding) → `voir.cjs` puis `fond.cjs <dossier> <k> <n>` (captures téléphone, liens morts, largeur, poids) → regarder chaque capture et n'écrire que ce qu'elle prouve.
  Avant d'écrire « pas de site » : `autre-adresse.py` (nom de famille + métier, contrôle par le téléphone) a retrouvé le site de 12 entreprises qu'on croyait sans site, puis une recherche web par nom. Écarter les dirigeants « liquidateur » et les procédures collectives du BODACC (API opendatasoft, sans clé).
  Ne jamais écrire « impossible d'appeler d'un doigt » : un iPhone rend souvent cliquable un numéro écrit en texte. Écrire « pas de bouton d'appel » (corrigé le 31/12 sur 29 fiches).
  Codes 403 / 503 ≠ site mort (blocage ou proxy). Page privée et tableau fabriqués dans `out/projet-sites/semaine/` (jamais dans git).
- Dépôt public : ne jamais y mettre la liste des entreprises (elle est dans `out/projet-sites/`, ignoré par git). Ne contacter personne sans l'accord de l'utilisateur.

## Portfolio et sites de démonstration (24/12) — `portfolio-sites/`, `pub-portfolio/`
- Cinq mondes : restaurant, couvreur, hôtel, carrosserie, menuisier + page `portfolio/` (« ARZA Studio », cinq bandes, 1 000 €). Une idée forte par site, jouable (météo du toit, néons à promener, heure de la montagne, meuble à étirer), titres de 3 à 5 mots, entreprises inventées et dites telles en pied de page.
- **Vraie 3D sans 3D dans le navigateur** : Blender rend chaque lampe ou météo à part (groupes de lumière), `tools/*-webp.py` les range en couches légères (racine cubique), la page les mélange en WebGL. 27 néons = 72 Ko à 270 Ko.
- Refaire un site : `tools/pluie.py`, `coupe.py`, `tunnel.py` (rendu), puis `toit-webp.py`, `coupe-webp.py`, `tunnel-webp.py`, `teinte-webp.py`. Bandes du portfolio : `node tools/bandes.cjs garage|couvreur <dossier>`.
- **Filmer une vraie page pour une pub** : `pub-portfolio/filme.cjs <scène> <début> <fin>` pilote l'horloge et les animations, une image exacte par 1/60 s (0,1 à 0,8 s l'image) ; scènes dans `scenes.cjs` (clics, défilement, code remplacé à la volée). Montage Remotion `src/Film.tsx`, instants dans `src/contenu.ts`, bruitages `son.py` calés dessus, rendu `rendre.sh`.
- Photos aériennes utilisables commercialement : IGN, Regione Toscana 2021 et 2023, Sentinel-2 cloudless **2016** seulement (après : usage commercial interdit).

## Vu dans « Créer un site à +10 000 € avec Claude Code » (YouTube, envoyée le 24/12)
- Leur méthode : copier le style d'une grande marque (bibliothèque Refero Styles), un seul prompt, trois retouches, les autres pages, mise en ligne. Bon pour une agence ou un logiciel ; pour un artisan, les vraies photos et la 3D portent mieux.
- À reprendre : une ou deux sections sur fond sombre pour casser un site tout blanc ; à la fin, un **calendrier animé** où un curseur choisit le jour et l'heure (parle à un artisan : « prendre rendez-vous ») ; retouches demandées section par section.
- Refero refuse les robots de Claude (`robots.txt`) : ne pas l'explorer automatiquement ; l'utilisateur peut coller lui-même un style dans la conversation.
- Hébergement : la vidéo est sponsorisée par un lien et un code promo ; les prix d'appel montent nettement au renouvellement. On garde le compte au nom du client.

## Référencement Google du site vendu (24/12, vidéo TikTok « /seo audit », vérifiée dans la doc Google)
- Personne ne peut « forcer » Google ni payer pour mieux se classer : ne jamais promettre la première place à un client.
- Réponses IA de Google : aucun balisage ni fichier spécial n'est demandé ; il faut une page indexée, visible avec un extrait, et un contenu utile.
- Commerce local : la fiche d'établissement Google compte autant que le site (pertinence, distance, notoriété, avis). La faire remplir par le client : catégorie, services, horaires, photos, lien du site.
- À la mise en ligne, avec les vraies données du client : titre « métier + ville », description, nom, adresse et téléphone identiques à la fiche, données structurées `LocalBusiness`, `sitemap.xml`, `robots.txt`, Search Console.
- Contrôle : skill `seo` seul. `AgriciDaniel/claude-seo` (MIT, relu mais pas installé) lance jusqu'à 18 agents à la fois : trop de tokens, et l'utilisateur en veut 2 au plus.

## Nommer le style exactement (25/12, vidéo TikTok « Les designs que tout le monde veut faire »)
- Une demande floue donne un design banal : traduire d'abord la demande ou la capture de l'utilisateur par le nom exact du style, puis travailler avec ce nom.
- **Rébus typographique** : petites images glissées dans la phrase du titre, à la hauteur des lettres. **Glassmorphism** : panneau translucide, fond flouté, liseré clair. **Typographie modulaire** : lettres construites avec un même
  bloc sur une grille (pas « texte pixelisé »). Autres noms utiles : grille bento, brutalisme web, typographie cinétique, duotone, demi-teinte (halftone), éditorial suisse, néomorphisme, dégradé de maille (mesh gradient), isométrie.
- Un seul de ces styles par site, choisi pour le métier ; le glassmorphism partout est devenu un tic de site généré.

## Vendre : ce qui convertit (vidéo TikTok envoyée le 25/12, un vendeur de sites)
- **Montrer avant de parler prix** : maquette de la page d'accueil aux couleurs de l'entreprise, envoyée par lien, puis l'appel (« je vous ai déjà fait la page d'accueil »). Nos 10 sites servent de base : changer nom, textes, photos.
- **Le client hésite : ajouter, ne pas baisser le prix.** Question à poser : « Qu'est-ce qui vous ferait dire oui aujourd'hui ? » Cadeau proposé : un an d'articles. À faire à raison d'un article utile par mois, relu par le client :
  40 à 60 articles générés d'un coup sont ce que Google sanctionne (contenu produit en masse).
- **Ne jamais promettre la première place sur Google.** Promettre ce qu'on contrôle : titre et description par page, ville et métier dans les titres, fiche Google Business, vitesse, données structurées, site sur mobile.

## Note 100/100 et référencement (25/12, vidéo TikTok envoyée : PageSpeed Insights + plugin « Claude SEO »)
- `bash tools/audit-site/audit.sh <adresse>` donne la même note que PageSpeed et la liste exacte des erreurs ; corriger, relancer. À faire avant de livrer chaque site. La vitesse (`perf`) ne se mesure que machine au repos.
- Ce que la note ne voit pas et qui compte : `robots.txt` (« /app » bloque aussi « /apple-icon.png » : écrire `/app$` et `/app/`), plan du site, données structurées (métier, adresse, horaires ou offres, questions), titre qui dit le métier et la ville.
- Une note de 100 en référencement veut dire « rien ne bloque Google », pas « premier sur Google » : ne jamais le promettre à un client. Argument de vente honnête : « votre site passe le contrôle de Google à 100/100 ».
- Plugin de la vidéo : AgriciDaniel/claude-seo (MIT, 30 skills et 20 agents), pas installé : trop gourmand en tokens, et nos skills `seo` et l'agent `seo-specialist` couvrent le besoin.
- **Être trouvé sans payer (vidéo TikTok envoyée le 26/12, avis de son auteur)** : d'abord la fiche Google Business complète et à jour, puis les vrais avis clients et des posts sur la fiche avec la ville ;
  articles LinkedIn et réponses utiles sur Reddit en plus ; forums et Medium en dernier. À proposer avec chaque site d'artisan. Jamais d'avis achetés, jamais de promesse de première place.

## Petits gestes qui changent tout (vidéo TikTok « 10 conseils UX » envoyée par l'utilisateur le 27/12)
À vérifier sur chaque site, avant le relecteur :
1. Réussite confirmée par une petite pulsation du bouton, pas seulement le mot « Envoyé ».
2. L'élément touché grandit et devient l'écran suivant, il n'est pas remplacé par un autre.
3. Une icône change avec un léger flou, jamais d'un coup.
4. Fin de liste ou de carrousel : résistance élastique, pas d'arrêt sec.
5. Entrée d'une image par un masque qui balaie, plutôt qu'un fondu.
6. Un seul point fort animé à la fois, le reste ne bouge pas.
7. Plus un geste est fréquent, moins il est animé (menu, onglets : presque rien).
8. Bouton principal gros et près du pouce ; 9. peu de choix à la fois ; 10. réponse visible en moins de 400 ms.

## Le site d'ARZA Studio (28/12) — `portfolio-sites/arza/`
- **Thème ARZA = noir et rouge, avec une aura** (demande du 28/12 ; le jaune est abandonné). Couleurs : `#0b0808`, `#d9101c`, `#f5f1ee`. Logo : `logo-profil/arza-aura.png` (`node arza-aura.cjs 4`).
- Refusé : rideau de fer, hangar, personnage. Voulu : « un truc pro… comme s'il y avait de l'aura », et un contact « sans galère ».
- `aura.js` : une seule toile fixe pour toute la page. Le « A » 3D (Blender, `tools/bloc.py`) est rendu en une image grise par lumière puis recolorié en direct ; la fumée vient de la distance au bord de la forme.
  Elle passe du « A » au film du site choisi, puis au prix. Toujours donner une `marge` à `forme()` : sans elle, le bord du cadre se voit en fines lignes dans la fumée.
- Contact : le même menu partout (Les sites, Le prix, Rendez-vous), un panneau jour + heure + numéro qui s'ouvre de n'importe où, même depuis un site de démonstration ; le bouton retour du téléphone ferme ce qui est ouvert (`ouvre` / `recule`).
- La demande part par l'e-mail du visiteur tant que `ARZA.serveur` est vide ; avec un vrai hébergement PHP, mettre `rdv.php` (testé) et elle arrive toute seule. E-mail réel seulement dans la version en ligne (`reglages.js`), jamais dans le dépôt.

## Ce que font les agences et les studios qui marchent (étude du 28/12)
- **Qui vend aux artisans** (Simplébo, Linkeo, Kreative Web) : qui et quoi dès la première phrase, prix visible, questions sur la propriété et l'engagement. À ne pas copier : photos de banque d'images, bandeau et bulle de chat qui couvrent la page.
- **Une offre, un prix, un bouton** (Designjoy) : la prise de rendez-vous est à côté du prix. Un bouton d'appel après chaque bloc (Superside).
- **Studios primés** (14islands, Monopo, Obys, Locomotive, basement) : vrais travaux en grand tout de suite, 3 à 5 mots de menu, contact toujours à un clic, une seule idée d'image tenue sur toute la page.
- **Galeries qui s'ouvrent aux outils automatiques**, comme Dribbble : recent.design, minimal.gallery, onepagelove.com, curated.design, cssdesignawards.com, thefwa.com. Fermées : Dribbble, Awwwards, Land-book, Siteinspire, Lapa Ninja.
- **Vitesse** : réponse à un geste en 300 ms, jamais plus de 400 ; une seule chose bouge à la fois.
- **Manque le plus à ARZA** : une photo et un prénom. Ne rien inventer, le proposer à l'utilisateur.

## Boutons (28/12, capture entourée : « j'aime pas ça, change le type de boutons et rajoute des animations très simplistes »)
- **Refusé** : la rangée de petits cadres fins et gris (étiquettes à contour) pour choisir un métier, un filtre ou un jour. À remplacer par les mots écrits en grand, sans cadre, et **un seul** repère plein qui glisse sous le choix (0,34 s).
- Une seule petite animation pour tous les boutons d'un site : ici une lame claire en biais qui remplit le bouton de gauche à droite (0,3 s, dégradé à 105° dont on déplace la position) et un léger enfoncement (0,96). Sur téléphone, il n'y a pas de survol : la jouer au toucher, et sur la carte qui arrive au centre.
- Modèle : `portfolio-sites/arza/style.css` (`.bt`, `.raccourcis i`, `.carte.ici em`).
- **Prospection par e-mail et deuxième rendez-vous** (02/01) : méthode, règles et réponses prêtes dans `references/prospection-mail.md`. À lire avant tout envoi.
- **Maquette au nom d'une entreprise à appeler** (image + vidéo, jamais en ligne) : `references/maquettes.md`, code `portfolio-sites/maquettes/`.
