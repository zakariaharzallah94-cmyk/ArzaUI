# HeliosGen — installation pas à pas (débutant)

HeliosGen (trouvé sur gratos.app) : une appli qui génère des images et des vidéos IA, installée chez toi.
L'appli est gratuite ; chaque image ou vidéo est payée à Kie.ai (le service qui fait le calcul).

## Testé le 18/12 sur ma machine cloud
- Installation, lancement et interface OK (http://127.0.0.1:3017).
- 1re image (« boulangerie française au lever du soleil », Nano Banana, 1024×1024) : environ 1 min, **4 crédits Kie.ai**
  (80 → 76).

## Est-ce sûr ? (analyse du code, version 1.2.1)
- ✅ Code lisible. Aucun script caché ne se lance à l'installation. Pas de mouchard (aucune statistique envoyée).
- ✅ L'appli contacte seulement : Kie.ai (tes générations), GitHub (vérifier les mises à jour), des vidéos d'exemple
  hébergées par l'auteur, et Replicate ou Azure seulement si tu les configures.
- ⚠️ **Tes prompts et tes images de référence partent chez Kie.ai**. Les images envoyées restent 3 jours sur leur
  serveur de fichiers. N'y mets pas de photos privées.
- ⚠️ **45 failles connues dans les briques utilisées** (5 critiques, surtout Next.js 16.2.12). Elles comptent surtout si
  l'appli est ouverte sur Internet. Règle : l'utiliser **seulement sur ton ordi**, lancée avec `-H 127.0.0.1` (sinon
  n'importe qui sur ton Wi-Fi peut ouvrir l'appli et dépenser tes crédits).
- ⚠️ Pas de fichier de licence dans le dépôt : usage perso OK, pas pour revendre l'appli.
- ⚠️ L'appli Mac n'est pas signée par Apple : tu fais confiance au développeur.

## Sur Mac (le plus simple)
1. Va sur https://github.com/SegFault42/HeliosGen/releases et télécharge `HeliosGen_<version>_aarch64.dmg` (Mac M1/M2/M3/M4).
2. Glisse l'appli dans Applications. 1re ouverture : **clic droit → Ouvrir** (Apple bloque les applis non signées).
3. Passe directement à « Ta clé Kie.ai » plus bas.

## Sur Windows ou Linux (pas encore d'appli toute prête : on lance le code)
1. Installe **Node.js 22 ou plus** (https://nodejs.org, bouton « LTS ») et **Git** (https://git-scm.com).
2. Ouvre un terminal (Windows : « PowerShell ») et tape, ligne par ligne :
   ```
   git clone https://github.com/SegFault42/HeliosGen
   cd HeliosGen
   npm install -g pnpm
   pnpm install
   ```
   `git clone` télécharge le projet, `pnpm install` télécharge les briques dont il a besoin (le projet utilise pnpm,
   un cousin de npm). Optionnel, plus prudent : `pnpm install --ignore-scripts` (aucun script de ces briques ne s'exécute ;
   c'est ce que j'ai fait, et tout a marché).
3. Copie le fichier de réglages d'exemple :
   - Windows : `copy .env.example .env.local`
   - Mac / Linux : `cp .env.example .env.local`
4. Lance l'appli : `pnpm dev -H 127.0.0.1`, puis ouvre **http://127.0.0.1:3000** dans ton navigateur.
   Pour l'arrêter : `Ctrl + C` dans le terminal.

## Ta clé Kie.ai
1. Crée un compte sur https://kie.ai, achète quelques crédits, puis copie ta clé dans la page « API Key ».
2. Le plus simple : dans HeliosGen, **Settings → API Keys**, colle la clé. Elle reste sur ton ordi.
   Autre solution : dans `.env.local`, ligne `KIE_API_KEY=` → colle la clé après le `=`, puis relance l'appli.
3. Les autres réglages de `.env.local` sont facultatifs : `AZURE_API_KEY` seulement pour GPT Image via Azure,
   `NEXT_PUBLIC_DEBUG` pour des messages techniques. Laisse-les vides.
4. Ne donne jamais ta clé à personne et ne la colle pas dans un chat.

## 1re image de test
1. Le bandeau rouge « No Kie.ai API key configured » doit avoir disparu, et ton solde de crédits s'affiche en bas à gauche.
2. Écris une description en bas (ex. « A cozy French bakery storefront at sunrise, photorealistic »), garde
   **Nano Banana**, puis clique la flèche d'envoi (ou `Ctrl + Entrée`, `⌘ + Entrée` sur Mac).
3. Environ 1 minute plus tard, l'image apparaît. Elle est enregistrée sur ton ordi, dans le dossier de l'appli.

## Autres outils de gratos.app utiles pour toi (pas encore installés)
- Vidéos : **VoiceStudio** (voix clonée, remplace ElevenLabs), **AI YouTube Shorts Generator** (remplace OpusClip),
  **OpenCut** (remplace CapCut), **Postiz** (programme tes publications sur les réseaux).
- Devis Express : **DocuSeal** (signature électronique), **Plausible** (statistiques de visite sans cookies),
  **Twenty** (fichier clients / CRM).
