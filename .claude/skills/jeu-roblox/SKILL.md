---
name: jeu-roblox
description: Code de jeu Roblox (Luau) pour l'utilisateur : règles imposées (client/serveur, Instance.new, DataStore dans pcall, mobile, code complet commenté en français) et méthode une étape à la fois. Projet roblox-neon-simulator/.
---

# Jeu Roblox

## Jeu Roblox « Néon Simulator » (priorité unique depuis le 07/12) — projet `roblox-neon-simulator/`
- Demande : jeu Roblox complet et fonctionnel ; simulateur, style néon, multijoueur (10 joueurs), PC + mobile.
- Règles de l'utilisateur, dans chaque fichier : Luau moderne ; séparation client/serveur (le serveur valide tout,
  RemoteEvents dans ReplicatedStorage) ; map, objets et interface créés en code (`Instance.new`) ; DataStoreService dans des
  `pcall`, sauvegarde à `PlayerRemoving` et `BindToClose` ; boutons mobiles ; code complet, jamais « ... » ; commentaires en français.
- Format : pour chaque fichier, nom, type, emplacement et code complet ; puis arborescence Explorer, réglages Studio, étapes
  de test, erreurs fréquentes et corrections.
- Méthode : une étape à la fois, **attendre le retour de l'utilisateur avant d'ajouter des fonctionnalités** ; une erreur de
  la fenêtre Output → corriger le fichier entier et le renvoyer complet.
- Pas de Roblox Studio ici (Linux) : le jeu ne peut pas être lancé, le code se relit à la main.
- Étape 1 (MVP) livrée le 07/12 : miner les cristaux → vendre l'énergie sur la zone verte → acheter Puissance et Sac →
  rebirth (gains ×2, ×3…).
