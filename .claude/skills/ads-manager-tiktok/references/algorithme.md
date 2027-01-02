# L'algorithme TikTok : ce qui est sûr, ce qui est mesuré, ce qui est inventé (relevé du 27/12/2026)

## 1. Ce que TikTok dit lui-même
| Fait | Source |
|---|---|
| Trois familles de signaux : ce que la personne fait (aimer, partager, commenter, regarder en entier ou passer), la vidéo (son, hashtags, vues, pays de publication), l'appareil (langue, lieu, heure, type). « Pour la plupart des gens, les interactions, dont le temps passé à regarder, pèsent plus que le reste » | support.tiktok.com, « How TikTok recommends content » |
| Le système prédit : aimer, partager, commenter, « pas intéressé », suivre l'auteur, aller sur son profil, regarder un certain temps ; il additionne ces scores et montre les meilleurs | tiktok.com/transparency, « Introduction to the recommendation system » |
| Regarder une vidéo longue du début à la fin est un signal fort ; être dans le même pays est un signal faible. Le nombre d'abonnés et les succès passés ne sont pas des facteurs directs | newsroom.tiktok.com, 18/06/2020 |
| Vidéos prises surtout dans les 90 derniers jours ; laisser la vidéo quelques jours ; aucun chiffre n'est à lui seul plus important ; #FYP n'a pas d'effet spécial ; le nombre de vidéos postées ne change pas la recommandation | newsroom.tiktok.com, 30/07/2020 (texte ancien) |
| Deux vidéos trop semblables à la suite (même son, par exemple) : l'une est remplacée | transparency |
| Contenu repris sans rien de nouveau : écarté du « Pour toi » | Règles de la communauté, « Integrity and Authenticity » |
| Toute vidéo qui fait la promotion de sa marque doit être déclarée ; sinon visibilité réduite, retrait du « Pour toi », puis restrictions | Règles de la communauté ; aide Ads, 09/2025 et 01/2026 |
| Déclarer le contenu commercial ne change pas la diffusion (comparaison de près de 2 millions de vidéos par TikTok, Indonésie et Pakistan, 2023) | aide Ads, 09/2025 |
| Le réglage « Contenu généré par IA » ne change pas la diffusion ; il est exigé pour une image, un son ou une vidéo IA réaliste | support.tiktok.com, « About AI-generated content » |
| En direct (LIVE), pousser à acheter hors de TikTok réduit la visibilité là où TikTok Shop existe | Règles de la communauté, « Accounts and Features » |
| Acheter des vues ou des j'aime, automatiser : interdit, compte limité ou banni | Règles de la communauté |
| Promouvoir une vidéo ne fait pas baisser les autres | blog TikTok for Business, « 3 common questions about Promote » |

« 5 hashtags au maximum » : limite vue dans l'appli depuis août 2025 et rapportée par la presse (searchengineland.com, socialmediatoday.com), sans annonce officielle trouvée.

## 2. Ce que disent les grandes études (corrélations, pas des lois)
- **Durée** : Socialinsider (2026, 6 à 8 millions de vidéos de marques) : 15 à 30 s = plus d'engagement (6 %), 2 à 3 minutes = le plus de vues. Buffer (03/2025) : plus de 60 s = 43 % de portée de plus que 30 à 60 s, 70 % de plus que 10 à 30 s.
- **Rythme** : Buffer (11,4 millions de vidéos, 150 000 comptes) : passer d'une vidéo à 2 à 5 par semaine donne jusqu'à 17 % de vues en plus par vidéo. La médiane reste vers 500 vues : ce sont les meilleures vidéos qui montent, pas la vidéo moyenne.
- **Heure** : Buffer (7,1 millions) : dimanche 9 h, lundi 13 h, dimanche 13 h. Public mondial, effet faible : « pas une solution miracle » selon l'étude elle-même.
- **Hook** (pubs de grandes marques, États-Unis, Royaume-Uni, Golfe) : 90 % de l'effet sur la mémoire se joue dans les 6 premières secondes ; suspense au début = +16 % de temps regardé (TikTok, Creative Codes, 2023). VidMob, 1 678 pubs : une personne ordinaire à l'écran accroche 1,7 fois plus ;
  face caméra +14 % à 2 s ; produit montré seul +17 % à 6 s ; simple logo posé au début −14 % ; tourné dehors −26 %.

## 3. Notre étude en France (27/12, `tools/etude-tiktok.py`)
1 596 vidéos de 19 comptes français qui vendent des sites, des logiciels ou des clients aux artisans et commerces. Chaque vidéo comparée aux 30 voisines du même compte ; « réussite » = au moins 3 fois cette médiane. Vidéos sans doute payées écartées.

| Durée | Vidéos | Indice médian | Réussites |
|---|---|---|---|
| 10 à 20 s | 207 | 0,91 | 10,1 % |
| 20 à 30 s | 219 | 0,91 | 10,5 % |
| 30 à 45 s | 258 | 0,94 | 12,8 % |
| **45 à 60 s** | 227 | **1,07** | **21,6 %** |
| 60 à 90 s | 385 | 0,97 | 16,4 % |
| 90 à 180 s | 165 | 1,08 | 23,6 % |

- L'écart tient aussi compte par compte (21 % contre 11 % en moyenne). Mais une vidéo longue est souvent une vidéo où quelqu'un raconte : c'est peut-être l'histoire qui marche, pas la durée. Allonger une vidéo vide ne servira à rien.
- **Heure de Paris** : de 0,85 (11 h à 13 h) à 1,13 (22 h à minuit, 77 vidéos et surtout 3 comptes, donc fragile). 17 h à 22 h : 0,97 à 0,98. Les réussites vont de 11 % (6 h à 9 h) à 31 % (22 h à minuit), mais sur trop peu de vidéos et de comptes pour conclure.
- **Jour** : 0,93 à 1,05. **Hashtags** : 3 à 5 = 1,05 et 20 % de réussites ; aucun = 0,94 et 14 %. **Écart entre deux vidéos** : aucun effet visible.

## 4. À ne pas répéter comme des vérités
« Il faut 70 % de fin de vidéo », « un partage vaut 10 points », « TikTok teste sur 300 personnes », « modèle de rétention qualifiée de janvier 2026 », « il faut chauffer le compte », « supprimer et reposter relance » : blogs et vendeurs de formation, aucune source TikTok trouvée.
Le passage par petits groupes de spectateurs de plus en plus grands est décrit par Buffer et d'autres, pas par les pages officielles lues.

## 5. Conséquences pour ARZA (nos déductions)
- Prochaine vidéo : une histoire de 45 à 60 s, voix à l'image 0, question ouverte, réponse après 40 s. Comparer à une version de 15 s du même sujet.
- Le compte a aussi des vidéos de métacognition : officiellement ça ne pénalise pas une vidéo, mais un artisan qui ouvre le profil doit comprendre en 2 s ce qu'on vend. Épingler trois vidéos sur les sites, bio claire.
- Une personne ordinaire face caméra accroche plus dans les chiffres de VidMob. Ça ne prouve rien pour une main ou un écran filmé : à tester, si l'utilisateur veut bien filmer 2 à 3 s (jamais une fausse personne présentée comme vraie).
