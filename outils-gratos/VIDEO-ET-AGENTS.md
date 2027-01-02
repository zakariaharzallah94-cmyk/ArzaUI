# Vidéo gratuite + agent IA gratuit : ce qu'il y a de mieux en open source (19/12)

Nombre d'étoiles GitHub au 19/12 (plus il y en a, plus le projet est utilisé et suivi).

## 1. L'agent en « H » : Hermes Agent (Nous Research)

- https://github.com/NousResearch/hermes-agent — 274 000 étoiles, licence MIT, mis à jour chaque jour.
- Sur gratos.app, il remplace ChatGPT Plus, Claude Pro et Cursor.
- C'est un agent comme moi (terminal, fichiers, web, sous-agents en parallèle), mais il marche avec **n'importe quel modèle**.
  Branché sur un modèle gratuit, il ne coûte rien.

**L'idée « moi = chef, Hermes = ouvriers gratuits »**
1. FreeLLMAPI (déjà préparé dans `freellmapi/`) regroupe les offres gratuites de dizaines de fournisseurs derrière une seule
   adresse. Sans aucune clé, il utilise déjà Kilo Gateway, OVH et AI Horde (lents mais gratuits). Avec des clés gratuites
   (Google AI Studio, Groq, Cerebras…), la réserve est bien plus grande.
2. Hermes est réglé sur cette adresse : `provider: custom`, `base_url: http://localhost:3001/v1`, `model: auto`.
3. Je lui donne des tâches avec `hermes chat -q "…" --oneshot`. Il fait le gros travail avec les modèles gratuits, et moi
   je ne relis que son résultat.

**Ce qu'il faut savoir**
- Mes tokens servent encore à donner l'ordre et à relire. Ce qui devient gratuit, c'est le gros du travail : lire des
  dizaines de fichiers, chercher sur le web, écrire du code simple.
- Les modèles gratuits sont moins bons que moi et ont des limites de débit. À réserver aux tâches simples : recherches,
  résumés, code répétitif, traductions. Je garde le contrôle et la vérification.
- État ici : le dépôt est cloné (lecture seule) dans `/home/user/nousresearch/hermes-agent`. L'installation sur ma machine
  cloud attend ton accord.

**Autres agents gratuits du même genre** : OpenCode (234 000 étoiles, MIT), Codex d'OpenAI (139 000, Apache-2.0 : l'outil est
open source, mais ses modèles sont payants), Aider (50 000), Qwen Code (31 000), Crush (30 000).

## 2. Créer des vidéos gratuitement

### A. Générer des plans vidéo par IA (texte ou image → vidéo)
Ces modèles tournent sur **ton** ordinateur, sans abonnement. Il faut une carte graphique NVIDIA ; ma machine cloud n'en a pas.

| Projet | Étoiles | Pour quoi | Matériel |
| --- | --- | --- | --- |
| **Wan 2.2** (Alibaba) | 20 000 | Le plus complet : texte → vidéo, image → vidéo, 720p | Version 5B : une RTX 4090 (24 Go) ; version 14B : carte pro |
| **LTX-2** (Lightricks) | 10 700 | Vidéo **avec le son** généré en même temps, rapide | Grosse carte |
| **FramePack** | 17 500 | Image → vidéo longue, même sur un PC portable | **6 Go** suffisent |
| **SkyReels-V2** | 7 900 | Vidéos très longues (films) | Grosse carte |
| **ComfyUI** | 152 000 | L'interface pour faire tourner tous ces modèles | — |

MiniMax H3 (sur gratos.app) : sa licence **interdit l'usage dans l'Union européenne** → à éviter en France.

### B. Vidéos courtes automatiques (TikTok, Shorts), sans carte graphique
| Projet | Étoiles | Ce qu'il fait |
| --- | --- | --- |
| **MoneyPrinterTurbo** | 150 000 | Un sujet → script, images d'archives libres, voix, sous-titres, musique : vidéo prête en 1 clic |
| **AI YouTube Shorts Generator** | (gratos.app) | Découpe une longue vidéo en extraits verticaux (remplace OpusClip) |
| **ShortGPT** | 8 300 | Automatise une chaîne Shorts/TikTok (moins suivi depuis 2025) |

### C. Montage et motion design (ce qui donne la qualité « pro »)
| Projet | Étoiles | Ce qu'il fait |
| --- | --- | --- |
| **HyperFrames** (HeyGen) | 110 000 | Vidéo en HTML, pensé pour être piloté par un agent IA ; Apache-2.0 |
| **Remotion** (ce qu'on utilise déjà) | 80 000 | Vidéo en React ; gratuit pour toi seul ou une boîte de 3 personnes max |
| **OpenCut** | 100 000 | Remplace CapCut (montage à la main, dans le navigateur) |
| **FilmCraft** | 20 000 | Remplace Premiere Pro |
| **Motion Canvas** | 21 000 | Animations explicatives en code |
| **OpenFilm** | 10 900 | Transforme un agent de code (comme Hermes) en monteur vidéo |

## Mon conseil
1. **Qualité TikTok, sans carte graphique** : garder Remotion (nos vidéos ARZA) et ajouter **HyperFrames** pour aller plus vite.
2. **Volume** (beaucoup de vidéos simples, pubs Habitacle) : **MoneyPrinterTurbo**.
3. **Plans filmés par IA de grande qualité** : **Wan 2.2** ou **LTX-2** dans **ComfyUI**, sur un PC avec carte NVIDIA
   (ou une carte louée à l'heure). Ça remplace Kie.ai, Kling ou Seedance, sans crédits.
4. **Agent gratuit** : Hermes + FreeLLMAPI, une fois que tu as validé l'installation.

## Cinq outils Blender vus sur TikTok (22/12, captures envoyées par l'utilisateur)
- **EL4CTEO/blender-skills** (MIT) : guides lus (lumière, matières, cadrage, rendu), clonés dans `/home/user/el4cteo/blender-skills`. Scripts non lancés.
  Retenu : poussière sur les faces du dessus et brillance irrégulière → notre `pub-devis/scene3d/patine.py` ; grande source douce + cartons
  sombres pour les reflets ; rendre d'abord une zone à 100 % avant un long rendu.
- **achimala/dream-loop** (MIT) : image cible générée, puis rendu → comparaison → correction, 3 tours. Utile pour la méthode ; il
  demande une image cible (génération payante, ou photo de l'utilisateur) et des sous-agents (coûteux en tokens).
- **Blender MCP** (GPLv3) : relie Claude à Blender ouvert sur un ordinateur. Inutile ici, Blender est déjà piloté par scripts.
- **Hunyuan3D-2.1** : 10 à 29 Go de carte graphique, et **licence interdite dans l'Union européenne** : ne pas l'utiliser pour les pubs.
- **UniRig** : squelette automatique pour personnages, carte graphique de 8 Go minimum. Pas utile pour les pubs sans personnages.
