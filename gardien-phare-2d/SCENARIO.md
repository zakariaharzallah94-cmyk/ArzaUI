# Le gardien du phare — animation 2D rétro (années 1950), TikTok 9:16, ≥ 60 s, 35 plans

Statut (01/12, 21 h) : scénario validé (« Fait la vidéo »), fiche perso écrite (`shots.py`), moteur de montage, calage
et son prêts et testés de bout en bout avec des images factices. **Bloqué : compte ElevenLabs à 36 crédits sur 10 000**
(images ≈ 100–200 crédits chacune, voix ≈ 900 ; vidéo IA réservée aux forfaits payants). Flux ElevenLabs du projet :
« Le gardien du phare (2D rétro) » (PQXUC04iXYyesc8b5oGC), avec 3 nœuds de test de la fiche perso (seedream, gpt, nano).

## Reprise (dès que les crédits sont là)
1. Fiche perso : lancer les 3 nœuds de test, garder le meilleur modèle, puis 35 nœuds image (9:16, 2K) avec la fiche
   branchée en référence (`refs` de `shots.py`), une prise chacun ; refaire toute image hors style.
   Télécharger dans `img/P01.png` … `img/P35.png`.
2. Voix : Paul (RAFNgKBJ8SavtpwF6uUV), `eleven_v4`, une prise, texte = `python3 shots.py voice`.
   `python3 son.py prep voix-brute.mp3` puis `python3 timing.py voix.wav --offset 0`.
3. Régler `PARAMS` (montage.py : flamme, faisceau, horizon, vapeur) d'après les images ; `python3 montage.py --stills …`.
4. Rendu en 4 parts parallèles (`--part k/4`, ~8 min), concat, `python3 son.py mix`, `python3 son.py mux`.

## Style (mot pour mot dans chaque prompt d'image ou de vidéo)
Nostalgic hand-drawn 2D animation inspired by classic 1940s–1950s fairy-tale films and traditional Japanese animation. Delicate pencil outlines, hand-painted watercolor backgrounds, soft film grain, warm faded colors, expressive characters, poetic atmosphere, fluid animation, vertical 9:16.
Interdits : 3D, rendu photo, personnages ou logos existants, texte dans l'image.

## Idée
Chaque nuit, un vieux gardien allume son phare pour son fils Jules, parti en mer un matin d'orage.
Le narrateur (« je ») le regarde faire depuis dix ans. Twist : Jules est rentré il y a dix ans — c'est le narrateur.
Le père perd la mémoire et l'oublie chaque soir ; alors chaque soir, le fils monte avec lui allumer la lumière.
Fil rouge : l'écharpe rouge (photo, départ, main dans la tempête, révélation).

## Plans (≈ 1,9 s chacun, ≈ 67 s)
### Acte 1 — Le rituel (0–6 s)
1. Gros plan : une allumette s'embrase, la flamme éclaire un vieil œil fatigué. — « Chaque nuit, il allume ce phare… »
2. Plan large : le phare blanc sur son rocher, ciel violet du soir, la lumière s'allume. — « …pour un bateau qui ne viendra jamais. »
3. La lentille du phare tourne, le rayon perce la brume.
4. La mer sombre balayée par le rayon : personne.
### Acte 2 — Le vieil homme (6–20 s)
5. Escalier en colimaçon vu d'en bas : il monte, lanterne à la main. — « Ça fait dix ans que je le regarde monter ces cent douze marches. »
6. Ses vieilles chaussures sur les marches usées.
7. L'horloge du phare : 9 heures pile. — « Neuf heures pile. Jamais une minute de retard. »
8. Il essuie la vitre avec un chiffon et scrute l'horizon.
9. Une photo jaunie au mur : un jeune homme à l'écharpe rouge debout dans une barque. — « Il attend son fils, Jules. »
10. Souvenir (tons sépia) : le jeune homme pousse la barque à l'eau, ciel d'orage. — « Jules est parti en mer un matin d'orage… »
11. Le père, plus jeune, agite la main sur le quai.
12. La barque disparaît dans la brume. — « …et pour lui, il n'est jamais revenu. »
### Acte 3 — Le village (20–31 s)
13. Le village de pêcheurs au pied du phare, petit matin. — « Au village, on dit qu'il est fou. »
14. Deux voisines chuchotent derrière un rideau.
15. Il descend au port d'un pas lent. — « Chaque matin, il descend au port… »
16. Il montre la photo à un vieux pêcheur. — « …et il demande si quelqu'un a vu Jules. »
17. Le pêcheur baisse les yeux. — « Personne n'ose répondre. »
18. Il remonte seul le chemin, silhouette voûtée, mouettes.
### Acte 4 — La tempête (31–46 s)
19. Nuit d'orage : une vague énorme frappe le phare. — « Une nuit, la tempête a tout éteint. »
20. La lampe du phare s'éteint : noir.
21. Éclair : il fouille ses poches, affolé.
22. Ses mains tremblantes n'arrivent pas à craquer l'allumette. — « Ses mains tremblaient. Il ne se souvenait plus comment on fait. »
23. Une main plus jeune, écharpe rouge au poignet, se pose sur la sienne. — « Alors j'ai pris sa main… »
24. Les deux mains craquent l'allumette ensemble : la flamme. — « …et on a rallumé la lumière. »
25. Le rayon repart, puissant, dans la pluie.
26. Au loin, une petite barque tourne vers la lumière. — « Cette nuit-là, une barque est rentrée au port. »
### Acte 5 — Le twist (46–67 s)
27. Le vieil homme se tourne vers le jeune homme (de dos, écharpe rouge). — « Il m'a regardé… »
28. Gros plan : ses yeux perdus, polis, sans le reconnaître. — « …comme chaque soir. Comme un inconnu. »
29. Enfin le visage du jeune homme : l'homme de la photo, l'écharpe rouge. — « Le bateau qu'il attend… est rentré il y a dix ans. »
30. La photo jaunie à côté de son visage : même écharpe. — « Jules… »
31. Le fils sourit, les larmes aux yeux. — « …c'est moi. »
32. Plan large : les deux silhouettes au sommet du phare, le rayon tourne. — « Chaque soir, il m'oublie. »
33. Le soir suivant : ils montent l'escalier bras dessus, bras dessous. — « Alors chaque soir, je monte avec lui… »
34. Deux tasses de thé fumantes sur le rebord, près de la lanterne. — « …et on allume la lumière ensemble. »
35. Le phare sous les étoiles, mer calme, des barques qui rentrent. — « Pour tous ceux qui ne sont pas encore rentrés. »

Voix off : le fils (homme ~30 ans, voix chaude et intime), ≈ 170 mots.
