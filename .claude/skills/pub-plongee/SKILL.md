---
name: pub-plongee
description: Pub vidéo verticale « plongée sans coupe » — un objet de chaque scène (miroir, ampoule, tourbillon, pierre, écran) s'ouvre et devient la scène suivante, avec voix à deux, un vrai bruit par geste, une question posée au début et sa réponse à la fin. C'est le savoir-faire de « C'est pas la mer. C'est un site. », la pub que l'utilisateur a jugée « très bien faite » (28/12). À utiliser pour montrer plusieurs sites, produits, plats, lieux ou projets dans une seule pub, ou quand l'utilisateur demande « des transitions », « comme la pub de la mer », « refais-moi une pub comme celle-là ».
---

# Pub « plongée sans coupe »

**Mot de l'utilisateur (28/12) : « la pub est très bien faite, garde ce talent en skill ».** Relecteur : 9,1/10. Modèle complet : `pub-mer/` (18,25 s, 60 i/s, 1080×1920).
Outil général, essayé sur d'autres images que celles de la pub : `modele/plongee.py` (images ou suites d'images → film, sept effets, flou réel, boucle).

## Pourquoi elle marche (à refaire à chaque fois)
1. **La première image ment, la voix la corrige.** On voit une vraie mer, on entend « Ça, c'est pas la mer. C'est un site. » : surprise comprise en 1 s, sans connaître le métier. Autres départs du même genre : « C'est pas une photo », « C'est pas un restaurant », « Personne n'a filmé ça ».
2. **Une question posée à 1,5 s, la réponse à 80 % du film** (« Devine le prix »). Dite, écrite en grand, puis **rangée dans un coin qui reste visible** (ici la barre d'adresse). On reste pour savoir.
3. **Un objet de la scène ouvre la suivante**, jamais un effet posé dessus : miroir → reflet du site suivant ; lampe → on entre dans la lumière ; cuve de chocolat → cadran ; rubis → sac de boxe ; vitre → brisée par le gant ; plafond de néons → trois cadres.
4. **Un geste par scène, choisi pour son bruit** : carreaux qui se retournent, disjoncteurs, chocolat, tic-tac, trois coups, néons. Environ un événement par seconde.
5. **Deux voix qui jouent au ping-pong** : lui nomme (« Horloger ? »), elle répond par ce qu'on voit (« Ça tourne. »). Deux à quatre mots, jamais une description.
6. **La fin est la plus belle image** (vrai décor 3D éclairé circuit par circuit), le prix s'allume, puis une question facile (« C'est quoi, ton métier ? »), et l'objet de fin replonge dans la première image : la boucle.

## Découpage type (18 s)
| Temps | Ce qui se passe |
|---|---|
| 0 à 1,5 s | image spectaculaire qui bouge déjà, phrase-surprise, le cadre du site claque à 0,8 s |
| 1,5 à 2 s | la question, en grand, puis elle se range |
| 2 à 13 s | six scènes de 1,2 à 2 s, passage de 0,55 s entre deux, un geste chacune |
| 11 s | le moment fort au deux tiers : quelque chose **casse** (vitre), silence très court avant |
| 14 à 16 s | décor de fin, réponse, offre en trois mots |
| 16 à 18 s | question au spectateur, retour à la première image |

## Fabriquer
1. **Scènes** : filmer les vraies pages image par image (`pub-portfolio/filme.cjs` avec un `scenes.cjs`, voir `pub-mer/scenes.cjs`), ou photos et rendus Blender. Cacher menus, aides et boutons de démonstration avant de filmer.
2. `python3 modele/plongee.py scenario.json grille g/` : lire sur la grille le centre `A` et le rayon `r` de l'objet qui s'ouvre, et le point `F` où l'on arrive.
3. `… planche p.jpg` (~15 s) : cinq instants par passage. Vérifier que l'objet s'ouvre **exactement sur son bord**. Corriger, puis `… film out.mp4`.
4. **Voix** : `pub-mer/voix.py` (VoxCPM, deux voix, plusieurs mots par prise) → `voix-montage.py mesure`, puis `pose`. Les voix d'abord : les passages se calent dessus.
5. **Un seul fichier de temps** (`temps.py` → `temps.json`) lu par l'image, les voix et les bruits : on déplace une scène, tout suit.
6. **Son** : `pub-mer/son.py`. Un vrai bruit par geste (sons CC0), jamais de souffle générique ni de musique ; la voix baisse les bruits de moitié sauf sur les impacts ; −14 LUFS, crête sous −1 dB **avant** l'AAC.
7. Texte, barre et étiquettes : fonctions `barre`, `titre`, `etiquette`, `enseigne` de `pub-mer/film.py`.

## Les effets de `plongee.py`
`miroir` (verre, écran, vitre), `lumiere` (lampe, soleil, flamme), `surface` (eau), `tourbillon` (liquide, tasse, roue), `loupe` (pierre, bouton, œil de porte ; `couleur` en bleu-vert-rouge), `hexagone` (néons, carrelage), `trou` (tout le reste). **Ne jamais répéter un effet dans la même vidéo.**

## Réglages qui font la qualité
- Le rayon grandit **en proportion** (`r = r0 × (R/r0)^e`), pas en pixels : c'est ce qui donne l'impression de tomber dedans. Dedans et dehors zooment ensemble au bord.
- Durée d'un passage : 0,55 s. Plus court, on ne comprend pas ; plus long, on voit le trucage.
- Flou de mouvement par sous-images (1 à 15 selon la vitesse), pas de filtre de flou.
- La matière se fige sous le zoom si l'objet bouge, et la scène suivante **vit déjà** pendant qu'on y tombe.
- Léger grain par-dessus tout : il soude des images d'origines différentes.

## Erreurs déjà faites
- Montrer les sites dans un téléphone 3D (« 4 tests ») : refusé. Plein écran, sinon rien.
- Un site jugé moins impressionnant (le couvreur) : il a demandé de l'enlever. Ne garder que les scènes les plus fortes, même si on en a d'autres.
- Texte prolongé par reflet au-dessus d'une page (menu à l'envers) ; étiquette posée sur un titre du site ; point de contact qui efface une lettre ; lettres éteintes et illisibles avant l'allumage : regarder chaque scène en grand, pas en planche.
- Site d'un proche ou d'un client : cacher son nom et demander son accord avant de poster. Modèles 3D sous licence CC BY : crédit dans la légende.
- Ne pas montrer de commande ni de paiement en ligne (l'offre à 1 000 € n'en comprend pas).

## Avant d'envoyer
Agent `ads-tiktok` avant de produire (3 accroches), puis `relecteur` (3 passages au plus). Livrer avec : légende, 5 hashtags, commentaire à épingler, date et heure, « Votre marque » et « Contenu généré par IA » à cocher. Vrais résultats à noter dans `pub-produit/references/resultats-tiktok.md`.
