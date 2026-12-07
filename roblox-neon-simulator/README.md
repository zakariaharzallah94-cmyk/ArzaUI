# Néon Simulator (Roblox) — étape 1 : version minimale jouable

Simulateur multijoueur (10 joueurs, PC + mobile), style néon de nuit :
**mine les cristaux → vends ton énergie sur la zone verte → achète Puissance et Sac → rebirth (gains ×2, ×3…)**.
Map, objets et interface sont créés par code ; la progression est sauvegardée (DataStoreService).

## Où mettre chaque fichier dans Roblox Studio

| Fichier | Type | Emplacement (nom exact) |
|---|---|---|
| `ReplicatedStorage/GameConfig.luau` | ModuleScript | ReplicatedStorage > **GameConfig** |
| `ServerScriptService/DataManager.luau` | ModuleScript | ServerScriptService > **DataManager** |
| `ServerScriptService/MapBuilder.luau` | ModuleScript | ServerScriptService > **MapBuilder** |
| `ServerScriptService/GameServer.server.luau` | Script | ServerScriptService > **GameServer** |
| `StarterPlayer/StarterPlayerScripts/ClientUI.client.luau` | LocalScript | StarterPlayer > StarterPlayerScripts > **ClientUI** |

Les extensions `.server.luau` / `.client.luau` ne servent qu'à Rojo : dans Studio, le nom est seulement
`GameServer` ou `ClientUI`. Remplacer tout le contenu par défaut (`print("Hello world!")`) par le code du fichier.
Le dossier `ReplicatedStorage > Remotes` et la map (`Workspace > NeonMap`) sont créés par le serveur au lancement :
ne pas les créer à la main.

## Réglages Studio
1. Publier la place : *File > Publish to Roblox* (sans publication, pas de DataStore).
2. *Game Settings > Security > Enable Studio Access to API Services* : activé (sauvegarde en test).
3. Appareils : ordinateur, téléphone, tablette ; 10 joueurs maximum par serveur (réglage de la place).

Sans les points 1 et 2, le jeu marche quand même mais ne sauvegarde pas (une notification le signale).

## Tester
- *Play* (F5) : un joueur.
- *Test > Clients and Servers* : 2 joueurs + serveur (vérifier que chacun a ses propres pièces).
- Émulateur d'appareil (téléphone) : bouton MINER au-dessus du bouton de saut.
- Sauvegarde : gagner des pièces, Stop, Play : les pièces sont revenues.

## Rojo (facultatif)
`default.project.json` reproduit la même arborescence : `rojo serve` puis connexion depuis le plugin Rojo.
