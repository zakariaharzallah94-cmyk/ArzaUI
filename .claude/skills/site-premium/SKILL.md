---
name: site-premium
description: Site vitrine premium pour un commerce ou un client à démarcher (restaurant, artisan, salon…) — design « pas IA », photos générées, vérification Playwright sur 5 largeurs, publication en Artifact ou sur Vercel — et méthode pour vendre des sites.
---

# Site premium

- Exemple complet et pièges (polices, photos lazy, thème sombre) : `references/zymi.md`.
- Faire : une page forte (accueil photo plein écran, offre, avis réels seulement, horaires, plan, contact) ; polices Google sobres ; photos IA signalées en pied de page ; infos inventées remplacées dès que le client donne les vraies.
- Vérifier : Playwright à 1440, 1024, 700, 400 et 390 px, clair et sombre ; aucune coupure de texte ; Lighthouse si possible.
- Livrer : Artifact (aperçu) puis Vercel (domaine du client), mentions légales et RGPD remplies par le client.
- Vendre : cibler des commerces locaux sans site ou avec un site daté, leur montrer une maquette faite pour eux avant de parler prix, proposer création + petit abonnement d'hébergement et de mises à jour. Prix à vérifier sur le marché (Malt, Codeur.com) avant de les annoncer.

## Offre et prospection (23/12, demande de l'utilisateur)
- Offre : **1 000 € tout compris** (5 pages, 10 fiches, images, domaine et hébergement 1re année), acompte 300 €, solde 700 € avant la mise en ligne ; option 39 €/mois. Toute la France, CA de 0,7 à 2 M€, jamais coiffeurs ni beauté (Planity).
- Niche retenue après contrôle : couvreurs, charpentiers, menuisiers (une trentaine d'adresses web mortes sur ~500) ; sites des piscinistes et paysagistes déjà corrects.
- Livraison : compte OVH au nom du client (formule Starter, 22,90 € TTC la 1re année, domaine offert). Pas Vercel gratuit : usage commercial interdit.
- Chaîne `tools/prospection/` : `liste.py <dossier>` (API recherche-entreprises, CA) → `sites.py <dossier>` (téléphones RGE ADEME, état du site) → `verif.py` (4 formes de l'adresse) → `cap.cjs` (capture téléphone) ; puis une recherche web par nom avant d'écrire « pas de site ».
- Dépôt public : ne jamais y mettre la liste des entreprises (elle est dans `out/projet-sites/`, ignoré par git). Ne contacter personne sans l'accord de l'utilisateur.
