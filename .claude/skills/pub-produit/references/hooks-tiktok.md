# Les 3 premières secondes : ce qui marche en France (relevé du 26/12)
Comptes qui vendent des sites, des logiciels ou des clients aux artisans et commerces. Vues publiques, lues sans clé avec yt-dlp ; débuts regardés image par image et phrases transcrites.
61 vidéos choisies : 40 gagnantes et 21 ratées, chacune comparée à la médiane de **son** compte.

## Ce que ces chiffres valent
- Vues ≠ gens qui restent : seul le propriétaire voit la rétention. Petit échantillon, donc des pistes, pas des lois.
- Sous 0,5 % de j'aime, les vues sont sans doute payées (otimo_btp, agenceatomix, une partie de renalto_app) : ne pas les prendre pour un succès naturel.
- **Le même début exact** (kreativeweb.fr, un homme de dos à son bureau) a fait 60 800, 7 899 et 537 vues ; seul le métier de la phrase changeait. Aucun hook n'est sûr : il faut en tester plusieurs.

## Les règles
1. **La voix part à l'image 0.** Avant 0,5 s chez 35 gagnantes sur 40, contre 10 ratées sur 20. Pas de silence, pas de bruit seul en attendant.
2. **La première phrase parle d'eux ou d'une histoire, jamais de nous.** Ratées : « ça fait un moment que j'ai pas posté », « on se retrouve dans cette vidéo pour… », « depuis que je fais mes devis avec [notre appli] ».
3. **Un commerce que tout le monde connaît** : pizzeria, bowling, auto-école, snack. Chez nicodesignn, de mars à juin 2024 : 9 808 vues en médiane sur 20 vidéos, contre 2 517 pour ses 6 autres sujets.
4. **Un jugement dans les 5 premières secondes** : « Ouais, ça pique un peu », « un génie ou un fou furieux », « cette pub est un désastre ». On reste pour savoir si on est d'accord.
5. **Le résultat est promis tout de suite et montré à la fin**, jamais au début.
6. **Pas de comparaison ni de leçon en ouverture** (« un site web, c'est comme une voiture » : 370 vues).
7. Filmer pour de vrai aide à ne pas ressembler à une pub, mais ne suffit pas : beaucoup de ratées sont filmées aussi. Et le motion design sans visage peut marcher : tekiyo_, fond noir et un mot à la fois, 237 600 à 1 000 000 de vues, 9,6 à 20 % de j’aime, parce qu'une voix raconte dès l'image 0.
8. **Le décor choisit le public, la phrase reste large** (vidéo d'ecomcoachsofian vue le 28/12, son avis, sans chiffres) : le client doit reconnaître son lieu ou son outil dès la première image (devanture, toit, camion), pendant que la voix parle d'un problème que tout le monde comprend. Test : couper le son et cacher le texte ; si on ne devine pas à qui la vidéo parle, changer le décor. Contrôle du 28/12 : vitrine, fuite et ardoise passent ; « Cogne » tient seulement par son texte « Artisan ? » ; « Coulisses » vise des curieux, c'est voulu.

## Exemples à revoir
| Vues | Compte | Début |
|---|---|---|
| 1 000 000 | tekiyo_ `…47713` | « Salut. Être une femme, c'est déjà pas facile… » : un problème humain, l'outil arrive après |
| 419 300 | tekiyo_ `7411053302080671009` | « Un client m'a contacté : il veut refaire son site, et il a un très gros budget. » Ancien site critiqué, nouveau à 32 s |
| 352 000 | olivierblz `…66401` | « Si un inspecteur du travail voit cette vidéo… » sur un vrai chantier |
| 253 200 | nicodesignn `7353297617733881120` | « Une pizzeria à Valenciennes. On va checker son site. » Vieux site à 2 s, « ça pique », refait en accéléré, résultat à la fin |
| 98 100 | batappli `…02134` | Une main tient le papier officiel : « C'est fini ! » |

## 3 débuts prêts pour ARZA
### A. « 28 sites n'existent plus » — à faire en premier (100 % code, notre propre chiffre)
- Image 0 : un pouce tape sur un téléphone, les pages d'artisans défilent, compteur en haut. **Voix à 0,0 s : « On a ouvert 397 sites d'artisans. »**
- 1,5 s : une page noire « Ce site est inaccessible », un coup sourd à chaque site mort. « 28 n'existent plus. » 3 s : « Et le tien, il s'ouvre encore ? »
- Suite : le client qui tape l'adresse le soir, puis le site refait (site de démonstration), 1 000 € tout compris, « Écris-moi ton métier ».
- Texte : « 397 sites d'artisans ouverts ». En petit : « Menuisiers, couvreurs, charpentiers · adresses déclarées à l'ADEME · 26/12 ». Aucun vrai nom à l'image.
- **Source du chiffre** : `python3 tools/prospection/declares.py <listes.json>` : 736 entreprises, 397 ont déclaré un site ; 28 adresses mortes (26 supprimées, 2 sans serveur, confirmé à la main par deux services DNS), 4 en erreur,
  5 pages d'attente, 15 qui refusent les robots. À refaire si la pub sort plus d'un mois après.
### B. « On va voir leur site » — la recette la plus prouvée
- Image 0 : main et vrai écran filmés, une recherche s'ouvre. **Voix : « Une pizzeria. On va voir son site. »** 2 s : le vieux site. « Ah ouais. Ça pique. » Puis on le refait en accéléré, résultat à la fin.
- Pizzeria inventée, écrit à l'image, ou vrai client qui a dit oui. **Jamais se moquer d'un vrai commerce sans son accord.** L'utilisateur filme 10 s son écran, Claude fait les deux sites et le montage.
### C. « Arnaque, ou pas ? » — la question qui divise
- Image 0 : un feutre rouge entoure « 1 000 € » sur une feuille, bruit du feutre. **Voix : « Mille euros pour un site. Arnaque, ou pas ? »** Puis tout ce qu'il y a dedans, un objet par seconde ; la réponse est laissée aux commentaires.
- Ne jamais inventer un commentaire pour y « répondre » : seulement de vrais commentaires.

## Pour tester
Même vidéo, trois débuts, un par jour, sans payer. Garder celui que les gens regardent plus de 2 s, et seulement ensuite mettre de l'argent dessus.

## Le hook « coulisses » (vidéo envoyée le 26/12, canette « Éclat », compte tonytuyisenge, publiée le 27/11)
- 53 400 vues, 2 799 j'aime, 1 020 enregistrements, 334 partages (relevés le 26/12). Même sujet que notre Flonflon (167 vues) : une canette en 3D. Différence la plus visible, le début (notre lecture, pas une preuve).
- 0–2 s : son ordinateur portable filmé au téléphone dans un café, la scène ouverte dans le logiciel 3D (traits rouges, barre du temps), texte fixe « Blender + Claude code ». Puis coupe franche sur le film fini, en bande au milieu du noir.
- 2–6 s : une goutte glisse sur une surface qu'on ne reconnaît pas ; la canette n'apparaît qu'à 6 s. Ensuite phrase de 3 mots, lettres et fruits qui explosent, ralenti, canette qui se tord et tourne.
- Ce que ça attire : des gens qui veulent apprendre (un enregistrement pour 52 vues), pas des artisans. Bon pour des abonnés et la preuve du savoir-faire, pas pour vendre un site. Ne remplace pas la pub client.
- À reprendre : montrer le brut (maquette grise, traits) une seconde ou deux, puis la même image finie, au même endroit.
- Même recette chez sam.aion (vidéo envoyée le 26/12, publiée le 06/11) : 184 200 vues, 7 038 j'aime, 3 031 enregistrements. 14 s, un seul plan, **écran filmé au téléphone dans une pièce sombre**, un nuage de points qui bouge
  (carnet de notes Obsidian), une phrase fixe de deux lignes qui pique le spectateur (« Pendant que vous scrollez, mon IA apprend toute seule »), aucune voix. Troisième vidéo de ce type envoyée par l'utilisateur : c'est le format qu'il aime regarder.

## Trouver les pépites soi-même (26/12, idée « /outliers » de melvynx.dev, refaite gratuitement)
- `python3 tools/pepites.py <compte…> [n=60] [min=3] [depuis=AAAAMM]` : vidéos qui font au moins 3 fois la médiane de leur compte, sans clé ni compte à connecter. À lancer avant d'écrire une accroche, puis regarder les 2 ou 3 meilleures avec `regarder-video`.
- Reprendre la **structure** (la situation, l'ordre, le rythme), jamais les phrases ni la marque.
- melvynx.dev `7716899409442737430` (×17, 140 800 vues) : « Dimanche, 22 heures, un client écrit à ton resto… » : une heure précise, un vrai commerce, le client agit pendant que le patron dort. À décliner pour ARZA : « Dimanche, 22 heures. Quelqu'un cherche un couvreur. Il tombe sur qui ? »
- tonytuyisenge : ses 8 meilleures vidéos (×6 à ×32) sont toutes un motion design joué sur son ordinateur, filmé dans le noir, avec une phrase fixe en haut. La meilleure (155 900 vues) montre un **vrai geste** : un cutter rouge découpe des papiers, qui deviennent le logo.
  Public de curieux, pas de clients : bon pour faire connaître le compte, pas pour vendre.
