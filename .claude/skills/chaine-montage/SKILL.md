---
name: chaine-montage
description: Chaîne de montage complète d'une vidéo pour l'utilisateur (pub ARZA, Aplomb, client), de l'idée au fichier prêt à poster — neuf étapes, ce que chacune doit produire, l'outil à lancer, le contrôle à passer avant la suivante, et la commande unique de contrôle avant l'envoi. À charger au début de toute vidéo à fabriquer de bout en bout, quand l'utilisateur dit « chaîne de montage », « fais une vidéo de A à Z », « une vidéo par jour », ou quand il faut reprendre une vidéo arrêtée en route.
---

# Chaîne de montage d'une vidéo

Le style et les recettes d'images restent dans les autres skills : `hooks-arza` (débuts), `pub-plongee`, `pub-produit`, `motion-lancement`, `motion-design-2d`, `site-film-3d`. Ici : l'ordre, les contrôles, la reprise.
Règle d'or : **on ne passe pas à l'étape suivante tant que le contrôle de l'étape n'est pas bon**. Refaire une phrase coûte une minute, refaire un rendu coûte des heures.

| # | Étape | Ce qu'elle laisse dans `pub-<nom>/` | Avec quoi | Contrôle avant de continuer |
|---|---|---|---|---|
| 1 | Hook | trois débuts, un choisi | `hooks-arza`, agent `ads-tiktok` mode « accroche » | compris sans le son, pas encore utilisé sur le compte |
| 2 | Texte et temps | phrases mot pour mot, une seconde par événement, la question posée au début et la seconde de sa réponse | — | rien d'inventé (chiffre, avis, prix), offre exacte, un événement par seconde |
| 3 | Voix | `voix.py` → prises, `voix.json` | VoxCPM2, `/home/user/voix/venv` | chaque phrase retranscrite par faster-whisper ; brouillée = reformuler |
| 4 | Temps | `temps.py` → `temps.json`, **seule source des secondes** pour l'image et le son | mots repérés dans les prises | la voix part à l'image 0 |
| 5 | Images | calques, rendus 3D dans `/home/user/pub3d/<nom>/` (hors dépôt) | Blender, `calques.cjs`, `film.py` | une image fixe par plan, au début **et** à la fin, avant tout rendu long |
| 6 | Bruitages | `son.py` : un vrai bruit CC0 par geste, aux secondes de `temps.json` | BigSoundBank, wyzowl | pas de souffle générique, pas de musique |
| 7 | Montage | `rendre.sh <dossier> <mp4>` | reprise automatique par morceaux | planche du début (0 à 3 s) regardée |
| 8 | Contrôle | `python3 tools/controle-video.py <mp4> [dossier]` (10 à 30 s) | format, première image, premier son, volume, crête, blancs, passages figés, éclats, planches | **OK** affiché, et les deux planches regardées |
| 9 | Avis puis envoi | notes, corrections, fichier, légende, hashtags, commentaire épinglé, date | `ads-tiktok` mode « note », puis `relecteur` (3 passages au plus), `SendUserFile`, carnet des pubs | déclarations TikTok : « Votre marque » et « Contenu généré par IA » |

## Pour aller vite
- **Une vidéo ne doit pas se voir « montée par une IA »** (TikTok de Melvynx, 02/01) : une seule police pour tous les sous-titres, sans dernier mot surligné ni en italique ; pas de dégradé décoratif en fond (papier, matière ou couleur unie) ;
  pas de filtre caméra (VHS, faux grain daté) ; pas de cadre de suivi sur un visage ; au moins un ou deux moments où il ne se passe qu'une chose, pour laisser la phrase porter.
- Partir d'un projet qui a déjà le bon décor et ne changer que ce qu'il faut (`temps.json`, voix, calques). Décors prêts : la rue la nuit (`pub-vitrine`), le téléphone devant un mur (`pub-toucher`), les deux mains et le téléphone (`pub-397`, `pub-message`),
  l'établi et le marteau (`pub-marteau`), le toit (`pub-ardoise`), la cuisine sous la pluie (`pub-fuite`), la plongée de site en site (`pub-mer`, outil général `plongee.py`).
- Voix, essais d'images et bruitages avancent en même temps ; les rendus longs en arrière-plan, reprise par morceaux, jamais plus de deux gros calculs à la fois (16 Go de mémoire).
- Reprendre une vidéo arrêtée : lire `temps.json`, regarder ce qui existe dans `out/` et `/home/user/pub3d/<nom>/`, repartir de la première étape dont le contrôle manque.
- `controle-video.py` remplace la mesure à la main de `audit-retention.py` pour les pubs sans coupe ; il ne juge ni l'idée ni la beauté.

## Projets GitHub comparés le 31/12 (lus, rien d'installé)
| Projet | Licence | Ce que c'est | Pour nous |
|---|---|---|---|
| **OpenMontage** (OpenMontageInc, 92 000 étoiles) | AGPL-3.0 | une chaîne en 7 étapes (recherche, proposition, script, plan, images, montage, rendu) pilotée par l'agent, 11 types de vidéo, contrôle avant et après le rendu | la meilleure **méthode** ; repris ici en idées : contrôle à chaque étape, contrôle automatique après le rendu, reprise à l'étape manquante. Ne pas copier son code dans ce dépôt public (AGPL). Ses images viennent surtout de services payants ou de banques |
| **HyperFrames** (heygen-com, 117 000 étoiles) | Apache-2.0 | page HTML → vidéo, avec un catalogue de blocs animés | utile pour un effet tout prêt sur une vidéo **filmée** par l'utilisateur ; fait double emploi avec Remotion |
| **Video Shotcraft** (Vincentwei1021, 30 000 étoiles) | Apache-2.0 | 150 mouvements de caméra prêts pour Remotion, à partir de captures de vraies pages | le plus proche de nos vidéos de sites ; à piocher plan par plan si un mouvement manque (citer la source) |

MoneyPrinterTurbo et ShortGPT : vidéos fabriquées avec des images de banque et une voix de synthèse, exactement ce que l'utilisateur ne veut pas (« images qui bougent bizarrement »).
Installer l'un d'eux demande son accord explicite.

## Principes repris de ces projets, dans nos mots
- Une critique dit **où** (la seconde), **quoi**, et **quoi mettre à la place** ; trouver un défaut oblige à chercher les autres du même type.
- Avant le rendu : si plus de la moitié de la vidéo est une image fixe ou un texte qui apparaît, c'est un diaporama. Refaire le plan.
- Un mouvement remarquable n'est vedette qu'une fois par vidéo. Une information importante reste posée assez longtemps pour être lue.
- L'habillage vient du sujet montré (couleurs, lettres, matières du site), pas d'une peau de « pub » ajoutée par-dessus.

## Carnet d'entraînement
- `references/entrainement.md` : vidéos fabriquées pour progresser (jamais envoyées), technique « deux images 3D par lumière », et les erreurs trouvées par le relecteur. À lire avant toute vidéo avec un téléphone, un doigt, de la craie ou un chronomètre.
