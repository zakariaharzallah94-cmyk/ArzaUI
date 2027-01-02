# ArzaUI — projets de l'utilisateur (vidéos, jeux, sites, SaaS)

## Skills du projet (`.claude/skills/`) — charger celui du sujet AVANT de commencer
- `videos-arza` : toute vidéo TikTok ARZA ou vidéo 3D à personnages (règles, rendu, leçons) ; `motion-design-2d` : showreel 2D ;
  `motion-lancement` : « lancement d'appli » sans coupe avec mur d'images 3D (modèle testé `motion-lancement/`, d'après la vidéo envoyée le 24/12).
- `pub-plongee` : pub sans coupe où un objet de chaque scène ouvre la suivante (« C'est pas la mer », jugée « très bien faite » le 28/12) ; outil général `modele/plongee.py`.
- `chaine-montage` : une vidéo de l'idée à l'envoi en neuf étapes, contrôle avant envoi `tools/controle-video.py` ; trois projets GitHub comparés (OpenMontage, HyperFrames, Video Shotcraft : lus, rien d'installé) (31/12).
  **Entraînement** (31/12, « fais des fausses vidéos, tu me les envoies pas… tu dois viser 9 minimum ») : `entrainement/`, notées par `relecteur` jusqu'à 9/10, jamais envoyées ; n° 1 « Trois secondes » 9/10 le 02/01. Leçons : `references/entrainement.md` du skill.
- `hooks-arza` : quinze débuts de vidéo tous différents, prêts pour ARZA, avec leurs preuves et ceux déjà utilisés (31/12).
- `pub-produit` : pub vidéo d'un produit e-commerce ; `clip-live` : clips de live de l'utilisateur.
- `ads-manager-tiktok` : algorithme TikTok, réglages de publication, Promouvoir et Ads Manager, budgets, plan pub ARZA (27/12, documentation officielle lue + étude de 1 596 vidéos françaises).
- `film-narratif` : film 2D rétro ou 3D Blender ; `jeu-web-3d` : jeu three.js en Artifact ; `jeu-roblox` : code Roblox.
- `site-film-3d` : images 3D de produit photoréalistes sous Blender et site « film au défilement » (niveau « 2 500 $ » demandé le 24/12) ; modèle « Vesprée ».
- `site-premium` : site vitrine premium et vente de sites ; `remotion-*` : documentation Remotion officielle.
- `regarder-video` : regarder un lien TikTok / YouTube ou un fichier vidéo (planches d'images + texte de la voix), sans clé.
- `deleguer-ouvrier` : faire faire les tâches simples par l'agent gratuit Hermes (économie de tokens).
- **ECC** (22/12, demande de l'utilisateur, affaan-m/ECC v2.2.3, MIT, licence dans `.claude/ecc/`) : sélection de 10 skills (`video-editing`, `taste`,
  `short-video-distribution`, `blender-motion-state-inspection`, `make-interfaces-feel-better`, `frontend-design-direction`, `production-audit`,
  `browser-qa`, `seo`, `marketing-campaign`) et 6 agents (`planner`, `security-reviewer`, `database-reviewer`, `performance-optimizer`,
  `seo-specialist`, `marketing-agent`, à lancer seulement si l'utilisateur le demande, malgré leur « PROACTIVELY »). Hooks non installés.
  Le reste (329 skills, 72 agents) est lisible dans le clone `/home/user/affaan-m/ecc`. En ajouter : `node …/ecc/scripts/install-apply.js --target claude-project
  --skills <noms> --no-hooks`, puis supprimer le `.claude/settings.json` qu'il crée (il coupe la mention Co-Authored-By).

## Façon de travailler (24/12, « garde le meilleur de tout », deux vidéos TikTok vérifiées dans la doc officielle)
- Partir du but, des contraintes et de ce qui fait que c'est réussi, puis choisir soi-même la méthode. Ne poser des questions sur une idée que s'il le demande.
- Capture entourée ou annotée = corriger exactement ce qui est entouré, rien d'autre.
- Tester ce qui vient d'être modifié, puis un seul contrôle complet à la fin.
- **Relecteur (24/12, « un agent qui te note et qui trouve les erreurs… et qui te dit de refaire »)** : lancer l'agent `relecteur` (`.claude/agents/`) à la fin de chaque étape importante
  (mode « étape ») et de chaque projet (mode « final »), avant de livrer. Lui donner la demande mot pour mot, où voir le résultat et le dossier temporaire, jamais mon avis ni ce que je crois réussi.
  Corriger, puis le relancer jusqu'à 9/10, **3 passages au plus** ; ensuite livrer en disant la note et ce qui reste. Pas pour une petite retouche ou une réponse. Vérifier ses erreurs avant de corriger : il peut se tromper.
- **Pubs TikTok (26/12, « un agent spécial ads TikTok »)** : agent `ads-tiktok`, à lancer avant de produire (3 accroches), avant d'envoyer (une note par partie : hook, envie de rester, montage, fin…) et à chaque capture de statistiques (bilan).
  **Règle de l'utilisateur (26/12) : « DYNAMIQUE ET TRÈS BON HOOK et rajoute des voix »** : toute pub a des voix naturelles, un nouvel événement toutes les secondes environ, et un hook compris dès la première image. Toujours pas de musique.
  Vrais chiffres : `.claude/skills/pub-produit/references/resultats-tiktok.md`. Il passe **avant** le relecteur, qui ne juge que la fabrication.
- Nouveau projet : 2 ou 3 lignes ici, tout le détail dans le skill du sujet.

## Production quotidienne (demandée par l'utilisateur)
- **Arrêtée le 24/12 à la demande de l'utilisateur** (« arrête le fait de faire une vidéo de pub pour Aplomb ») : tâche `trig_01B5VzXJhzB81PKxxg5Wxj7q` en pause, à réactiver seulement
  s'il le redemande. « La place vide » (menuisier, réveillon), reprise à sa demande pour le 24/12 seulement ; la tâche quotidienne reste en pause.
- **Pub Aplomb du jour (21/12), en pause** : tâche `trig_01B5VzXJhzB81PKxxg5Wxj7q`, 12h38 Paris (préparation), publication 17:00 via
  TikTok (Composio, compte à connecter) sinon envoi du fichier. Gratuit par défaut (pub-devis/) ; vraies vidéos IA possibles via Higgsfield
  (instant Composio : Soul / images avec références 9:16, Seedance 2.5 image→vidéo ≈ 2,14 $ / 100 k jetons, refus au-delà de 2,50 $) : budget à valider.
- **Arrêtée le 07/12 à la demande de l'utilisateur** (« Fait plus de vidéo fait que le jeu ») : plus de vidéos, seulement
  le jeu Roblox (section suivante). La tâche programmée « Vidéo ARZA du jour » (`trig_01VcUYVaNbQTz7Cqakb7ws9E`) est
  **en pause**, pas supprimée : ne la réactiver que si l'utilisateur redemande des vidéos. Le reste de cette section ne vaut
  que dans ce cas.
- Une nouvelle vidéo **chaque jour avant 17h50 (heure de Paris)**, du même style et **meilleure que la précédente**.
  Une tâche programmée relance cette session à 13h14 (Paris) : il faut ~4 h (scène + planche ~1 h, rendu ~2,5–3 h).
- Sujet : brief de l'utilisateur s'il y en a un, sinon le premier sujet non fait de `SUJETS.md`.
- `JOURNAL.md` : après chaque vidéo, noter ce qui est mieux, les défauts restants et l'objectif du lendemain ;
  la vidéo suivante corrige d'abord ces défauts.
- Agents d'aide (`.claude/agents/`) : `scenariste-arza` (sujet + script + mise en scène) et `critique-planche`
  (relit la planche d'images et liste les défauts avec corrections). Toujours faire critiquer la planche avant le rendu.

## SaaS « Aplomb », ex-« Devis Express » (16/12) — dépôt `zakariaharzallah94-cmyk/devis-artisans`, branche `claude/premium-tous-metiers`
- **Nouveau nom (21/12, « un truc un peu plus pro »)** : **Aplomb**, logo fil à plomb (`components/Logo.tsx`). **En production** depuis le 21/12 (accord de
  l'utilisateur, d8a4462 sur `main`), avec le robot de relance (n'envoie rien sans les clés Brevo) ; Libres le 21/12 : `aplomb-devis.fr` et `.com` ; `aplomb.app` / `.pro` pris.
  Aucun logiciel de devis de ce nom trouvé sur le web, mais la marque n'a pas été vérifiée à l'INPI.
- **Adresse (22/12)** : https://aplombdevis.vercel.app (`aplomb`, `aplomb-devis`, `aplomb-app`.vercel.app étaient pris) ; Supabase (site_url, retours) mis à jour.
  Ne pas supprimer ni rediriger devis-express-phi.vercel.app : le webhook Stripe pointe dessus.
- **Accueil refait, en ligne depuis le 22/12 (accord de l'utilisateur, ff95979 sur `main`) (« change les couleurs, plus pro, inspire-toi de Dribbble »)** : vert sapin `#0f4c3a` / `#0a3226` + jaune chantier `#ffc53d`
  (jetons `marque`, `accent` dans `app/globals.css`), composants `components/accueil/`, images `public/accueil/` (captures par
  `pub-devis/capture-plombier.cjs`, photos Blender de la pub « Le tableau oublié »). Les prochaines pubs reprennent ces couleurs et ce logo.
- **Mentions légales (22/12)** : page `/mentions-legales`, identité dans `lib/editeur.ts` (dépôt privé ; ne pas recopier l'adresse ici, dépôt public).
  En ligne depuis le 22/12 (e16de9b sur `main`, coordonnées données par l'utilisateur).
- **Conditions de vente (22/12)** : page `/conditions-de-vente`, **pas de remboursement** (décision de l'utilisateur ; exceptions : erreur, double prélèvement, panne durable),
  arrêt à tout moment. Rappel des 3 derniers jours d'essai : bandeau dans l'app + e-mail (`lib/essai.ts`, même cron que les relances, attend les clés Brevo).
  En ligne depuis le 22/12 (d5265ea sur `main`). En passant Stripe en mode réel, refaire le portail : arrêt `at_period_end`, `trial_update_behavior` = `continue_trial`.
- Tous les métiers (bâtiment, auto avec véhicule, services), tarifs de l'artisan, dictée, signature au doigt, relances,
  abonnement Stripe (essai 14 j sans carte, puis 19,99 €/mois ; variables dans `.env.example`), vrai PDF (@react-pdf/renderer).
  Pas encore fusionné dans `main` (attendre l'accord de l'utilisateur). Mode éco demandé : agent unique, réponses courtes.
- Aperçu cliquable : https://claude.ai/artifact/BXbn2Za7ZqvQhGWAnVBAvf — la vraie app regroupée par esbuild avec un chiffrage
  de démonstration (`devis-express-apercu/` : `next build` dans le dépôt pour le CSS, puis `node build.mjs`, test `node smoke.js <dossier>`).
  pdfkit exige `import.meta.url` (défini à `document.baseURI`) ; le bac à sable bloque téléchargement, partage, micro et `confirm`.
- Trois offres (16/12, « fais trois offres, inspire-toi de Dribbble ») : Essentiel 9,99 € (15 devis/mois), Pro 19,99 € (50),
  Illimité 29,99 € — prix proposés par Claude, à confirmer — dans `lib/offre.ts`. Un chiffrage IA = un devis, compté côté serveur
  (`compterDevis`, colonnes `offre`, `mois`, `devis_mois`) ; 3 prix Stripe (`STRIPE_PRICE_ESSENTIEL` / `_PRO` / `_ILLIMITE`), changement
  d'offre par le portail Stripe. Grille façon Dribbble : `components/Offres.tsx` (carte du milieu sombre « Recommandé »).
- **En ligne (18/12)** : `main` fusionné (82c8af7), Vercel `devis-express` (team `zakariaharzallah94-cmyks-projects`) →
  https://devis-express-phi.vercel.app (push sur `main` = déploiement). IA via `AI_GATEWAY_API_KEY`. Stripe relié en connecteur
  claude.ai (compte de **test** « SkinEssentiel » seulement) : 3 produits/prix EUR mensuels, webhook `customer.subscription.*`,
  portail par défaut (changement d'offre), `STRIPE_PRICE_*` et `STRIPE_WEBHOOK_SECRET` dans Vercel. Manquent : `STRIPE_SECRET_KEY`
  (l'API ne la donne pas : à coller par l'utilisateur dans Vercel).
- **Supabase (19/12)** : connecteur Composio actif ; projet `devis-express` (ref `yyqtsehcbhitniicvasb`, Paris `eu-west-3`, gratuit),
  `supabase/schema.sql` appliqué (migration `schema_initial` : devis, profils, abonnements), site_url `…/app` + liste de retours
  Vercel ; `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (sensible) dans Vercel.
  E-mails de confirmation = SMTP de Supabase (limité à quelques envois/heure) : brancher un vrai SMTP avant les vrais clients.
- **Robot de relance (21/12)** : e-mail du client + interrupteur et rythme (1/3/7/14 j, 5 max) sur le devis ; `/api/relances` chaque matin
  (Vercel Cron, `vercel.json`, `CRON_SECRET` posé en prod) renvoie le PDF par Brevo (`BREVO_API_KEY`, `RELANCE_EXPEDITEUR` à ajouter
  par l'utilisateur) ; colonnes `relance_nb/derniere/stop` (migration `robot_relance`). En production depuis le 21/12 ; test d'envoi réel à faire
  quand les clés Brevo seront posées, et ne pas le montrer dans les pubs avant.

- **« Mes prix » et référencement (26/12)** : en ligne (b4e3188 sur `main`, accord de l'utilisateur). Les vrais devis échouent encore (502) : l'AI Gateway de Vercel exige une carte bancaire
  (`customer_verification_required`), à ajouter par l'utilisateur ; ensuite refaire un vrai devis de contrôle. Pas de pub Aplomb avant.

## Showreel « CV » en motion design (17/12, demande : « 15 s de motion design comme pour ton CV ») — `cv-motion/`
- Remotion 2D pur (DOM + SVG, pas de 3D WebGL) : 1080×1920, 60 i/s, 900 images, 120 BPM (un temps = 30 images). Rendu ~3 min
  (`npx remotion render src/index.ts CvMotion out/cv-motion.mp4 --concurrency=4 --crf=16 --x264-preset=slow --browser-executable=/opt/pw-browsers/chromium_headless_shell`).
- `./prep.sh` refait `public/` (polices, grain, `make-audio.py`) ; contrôle : `node stills.mjs out/x <images…>` puis `python3 planche.py out/x`.
- 6 scènes : balle qui rebondit → « CLAUDE. » (le point = la balle) ; fente à mots ; 4 compétences (courbe d'easing, morphing
  120 points, cube CSS 3D ombré par calcul, particules « CODE ») ; parcours (vrais projets) ; « 100 % CODE » ; fin qui se referme
  sur la balle (boucle). Chaque fin de scène = une transition différente (cercle, stores, ligne, tuiles, pastille).
- `Limiter` de pedalboard **ajoute du gain** (+5 à +10 dB) : limiteur maison à anticipation dans `make-audio.py`.
- Crash test : 80/100 (l'outil compte les volets comme un seul plan et le fond noir comme « sombre » ; pensé pour les vidéos à voix).

## Fausse pub de voiture « Noctère » (livrée le 22/12) — `pub-voiture/`
- Demande : supercar noir mat, tunnel dont les lumières se reflètent dessus, deux feux rouges, beaux paysages, belles transitions, « le max ». 29 s, 10 plans, sans musique
  (moteur réel découpé, CC0). Modèle 3D `CarConcept` (Khronos, **CC-BY 4.0 : crédit à mettre dans la description**), décors Poly Haven et sons BigSoundBank CC0.
- Chaîne : `rendu.sh .667 5 <rendus> <plans>` (Cycles CPU, ~4 h pour 650 images, deux séries en parallèle, à relancer toutes les 2 h : reprend seul) → `comp.py`
  → `son.py` → `montage.sh <comp> <son> <mp4> [crf]` (22 = 36 Mo, 18 = 124 Mo). Ordre et durées dans `sequence.py`. Rendus hors dépôt : `/home/user/pub3d/voiture/`.
- Leçons : en plein soleil le noir mat vire à l'argenté → `film.py --masque` (2,5 s/image) puis assombrir au montage ; après un changement de `comp.py`, refaire **toutes**
  les images concernées ; toujours mesurer la luminance image par image (a révélé 3 rochers traversés par la caméra) ; reflets au sol bruités : les lisser au montage.

## Outils de gratos.app (18/12, demande : « va sur gratos.app, utilise tout ce qui peut être bien », sans questions)
- gratos.app = bibliothèque de 67 logiciels open source qui remplacent des logiciels payants, chacun avec un prompt d'installation.
- **HeliosGen** (images/vidéos IA via Kie.ai) : clone dans `/home/user/segfault42/heliosgen` (hors dépôt), `pnpm install
  --frozen-lockfile --ignore-scripts`, `NODE_USE_ENV_PROXY=1 pnpm exec next dev -H 127.0.0.1 -p 3017`. Clé Kie.ai = secret
  réseau de l'environnement (proxy, hôte `api.kie.ai`) + `KIE_API_KEY=proxy-injected` dans `.env.local`. Sans
  `NODE_USE_ENV_PROXY=1`, le `fetch` de Node ne passe pas par le proxy → Kie.ai répond « Unauthorized ». Image Nano Banana = 4 crédits.
  Guide débutant + analyse de sécurité : `outils-gratos/HELIOSGEN.md`. L'ordinateur de l'utilisateur n'était pas relié (Remote Control).
- **Hermes Agent** (19/12, l'outil « en H » de gratos.app : NousResearch/hermes-agent, MIT) : agent comme Claude Code, branchable sur
  FreeLLMAPI (`provider: custom`, `base_url: http://localhost:3001/v1`, `model: auto`) pour servir d'ouvrier gratuit
  (`hermes chat -q "…" --oneshot`). Cloné dans `/home/user/nousresearch/hermes-agent`, installé (accord de l'utilisateur, 19/12) dans
  `/home/user/nousresearch/hermes-venv` (`bin/hermes`, Python 3.14, 166 Mo). FreeLLMAPI lancé (`freellmapi/install.sh`, accord de l'utilisateur)
  et Hermes réglé dessus (`~/.hermes/config.yaml`, clé dans `~/.hermes/.env`). **Marche sans clé (19/12)** :
  modèle `nvidia/nemotron-3-ultra-550b-a55b:free` (passerelle Kilo, sans clé, appels d'outils OK, `context_length` 200000) ;
  `auto` (26 k) et `qwen3.8-flash-next` (pas d'outils, HTTP 422) ne vont pas. Kilo refuse une fausse clé : passer par FreeLLMAPI
  (qui n'en envoie pas). Serveur arrêté → `bash freellmapi/install.sh --apply`. Test : Hermes a créé puis relu un fichier. Clé Gemini refusée par l'utilisateur
  le 19/12 : ne pas la redemander. Chaque installation d'agent passe par son accord explicite (« Undermining Oversight »). Projets vidéo libres :
  `outils-gratos/VIDEO-ET-AGENTS.md`.
- **9router** (20/12, decolua/9router, MIT) : routeur d'IA à bascule automatique, installé hors dépôt dans `/home/user/9router`,
  relancé et branché sur FreeLLMAPI par `bash tools/9router.sh` (modèle `free/nvidia/nemotron-3.5-lightning:free`). Ses modèles
  gratuits intégrés (OpenCode Free) répondaient « Model is unavailable » le 20/12. Il ne peut pas faire basculer cette session cloud.

## Jeux sur téléphone (26/12, « trouve une solution pour améliorer nos jeux sur mobile »)
- `bois-labbe/src/telephone.js`, commun à tous nos jeux : épreuve de la puce au premier lancement, netteté réglée pendant la partie, qualité corrigée au lancement suivant, retour en « Fluide » après un plantage. Détails : skill `jeu-web-3d`.

## Outils 3D gratuits (23/12, demande : « Installe », captures TikTok « 5 outils gratuits pour que Claude construise en 3D ») — `outils-gratos/OUTILS-3D.md`
- Dans `/home/user/outils3d` (réinstaller : `bash tools/3d/install.sh`) : `carte3d.py` (MapAnything : photos d'un lieu → 3D), `photo3d.py` (TripoSR : photo d'objet → GLB),
  `squelette.sh` (UniRig : modèle → os et poids). Tout tourne sur processeur. Hunyuan3D **non installé : licence interdite dans l'Union européenne**.

## Jeu 3D « Bois-l'Abbé : La nuit de la lune rouge » (créé le 23/12) — `bois-labbe/`
- Demande : le vrai quartier du Bois-l'Abbé (Champigny) à explorer, « comme si j'y étais », mélange dark fantasy et clan japonais ; MUWWEIZ dit seulement « Bienvenue au Bois-l'Abbé ».
  Artifact privé : https://claude.ai/artifact/76zwYYqPG3ARW751CpBpr8 (republier les fichiers de `dist-final/`, liste par `list_files`).
- Données réelles : IGN (immeubles, relief, arbres), OpenStreetMap (rues, noms), photos Panoramax regardées seulement ; jamais d'images Google. Aucun symbole ni nom Uchiwa/Naruto.
- **Appli (23/12, « une application que j'ouvre sur mon téléphone »)** : https://bois-labbe.vercel.app (projet Vercel `bois-labbe`, séparé d'Aplomb, non référencé par les moteurs). Installable
  sur l'écran d'accueil, plein écran, jouable sans réseau (`public/app/` : manifest, `sw.js`, `app.js`). Mise à jour : pousser la branche, puis `create_deployment` (gitSource, `target: production`) ;
  le téléphone prend la nouvelle version à l'ouverture suivante. Test : `node tools/build.mjs dist-app && node tools/jeu-app.mjs dist-app`. Icône : `tools/icone3d.py` (Blender, ~3 min) puis `tools/icone.mjs`.
- Netteté sur téléphone : scène calculée à 1,25–2,3 × puis remontée à la définition de l'écran (`ctx.echelle`, passe « EASU » dans `ambiance-rendu.js`) ; feuilles en `alphaToCoverage`.
- Règles communes dans `CONTRAT.md`, un fichier `src/<module>.js` par sujet, crédits dans `CREDITS-*.md` (`node tools/jeu-credits.mjs` avant de construire).
- Chaîne : `node tools/build.mjs dist-final` ; images `tools/vue.mjs` ; partie complète `tools/jeu-partie.mjs <dist> <dossier> parties=pc|paysage|portrait` ; jeu réel sans mode test
  `tools/jeu-reel.mjs` ; carte des endroits accessibles à pied `tools/jeu-acces.mjs`. Deux navigateurs à la fois au plus.
- Leçons : pas de GPU ici, donc fluidité à mesurer sur un vrai appareil ; le verrouillage de la souris ne marche pas dans le navigateur de test ; lumière très vive = pixels infinis, plafonner avant
  le filtre de netteté ; sol trop clair au loin = reflet rasant du ciel. **2 agents au plus** (demande de l'utilisateur : ils consomment trop de tokens).

## Idée mise de côté : interface vocale « façon Jarvis » (24/12, l'utilisateur en reparle « demain ou quand tu pourras »)
- D'après une vidéo TikTok envoyée (assistant « Zero » : cerveau lumineux 3D qui réagit à la voix, états « Listening » / « Thinking », panneaux de chiffres qui s'ouvrent).
  Avis donné : page web à part (l'écran vocal de Claude ne se change pas), lune rouge à particules plutôt que le cerveau, en français, d'abord branchée sur Aplomb. **Rien à construire avant qu'il en reparle.**

## Portfolio de sites à vendre et sa pub (23-24/12) — `portfolio-sites/`, `pub-portfolio/`
- Portfolio « ARZA Studio » : https://claude.ai/artifact/JuKnGoiVEe79fCHiN8qpsF ; restaurant TZR7VJk2yY2EA4Z4w8WeiC, couvreur UtVjvohdN9zjCymCWGw7yE, hôtel KQj8X7CExLrrNvCYWKCMfk,
  carrosserie NECMzjj6NNTfWonqFXCSrg, menuisier B9MURPWevbXWdgGxxD3njs (même adresse, privés : seul l'utilisateur peut les partager). Voiture et toit refaits le 24/12 à sa demande.
  Contact affiché (25/12) : **e-mail seulement, pas de téléphone**. L'adresse est dans `const CONTACT` de la version en ligne, jamais dans ce dépôt public (vide ici) : modifier `index.html` par `edit_version`, sinon la remettre. Niches à démarcher : `portfolio-sites/NICHES.md`.
- Depuis le 25/12 : **10 sites** dans le portfolio (section suivante) ; un seul lien à partager, tous les sites s'ouvrent dedans. Sans contact renseigné, la page invite à écrire « là où vous avez trouvé cette page ».
- **Linktree de l'utilisateur (25/12)** : branchement officiel `https://mcp.linktr.ee/mcp` (connecteur personnalisé claude.ai, réservé aux offres payantes de Linktree). Nom, bio, liens et images prêts dans `out/linktree/` ; photo `logo-profil/arza-studio-profil.png`.
- Pub verticale (53 s depuis le 24/12 : « montrer plus » restaurant, hôtel et toiture, très bref ; visites `Tour*` de `Film.tsx`, `bandes.cjs` + `bandes.py`, scènes `journee` et `carte` en sous-images ; sans voix ni musique) : Terre → Lucques → chaque transition change de monde (assiette = soleil, fenêtre = lucarne, ardoise = nuit, peinture = mur lilas, étagères = cinq mondes).
  Crédits obligatoires en description : `pub-portfolio/CREDITS.md`. Méthode : skill `site-premium`.

## Portfolio à 10 sites et pub « Devine le métier » (25/12) — `portfolio-sites/`, `pub-dix/`
- Demande : refaire les 5 premiers sites avec de la vraie 3D, garder Vesprée et Tierce (navigation plus simple), en ajouter 3 (Roncière couture `cape/`, Aiguevive piscines `piscine/`, lunetier `lunettes/`). « Renfort » n'est pas compté.
- Règles : images fluides sur téléphone et ordinateur, navigation évidente (menu + barre de 2 boutons sur téléphone, chapitres cliquables), une seule section bloquée par site, un vrai outil par métier. Commun : `commun/base.css`, `commun/film.js`.
- Méthode et outils : skill `site-film-3d`, « Quatrième modèle ». Rendus hors dépôt : `/home/user/pub3d/dix/` (`file.sh` = file de calcul, reprend seule ; `controle.sh <site> "<positions>"` ; `noir.py` = images à matière perdue).
- **Entrées variées (25/12, « alterne, ça plaît »)** : bouton (voiture, menuiserie, chocolat), à manipuler (hôtel, piscine), sans animation (couture, lunettes), défilement (montre, toiture) ; petits outils façon Dribbble
  sur 9 sites. **Restaurant = première version, ne plus y toucher.** La pub `pub-dix/` montre encore les sites d'avant.
- Pub `pub-dix/` (37,8 s, envoyée le 25/12, vertical, vrais bruitages CC0, sans musique) : `prep.py` → `filme-tout.sh` → `mini.py` → `son.py` → `rendre.sh <mp4>`.

## Sites « film au défilement » : Vesprée et Tierce (24/12) — `portfolio-sites/chocolatier/`, `portfolio-sites/horloger/`
- Demande : « cette qualité de site », puis « façon marque de luxe », valeur perçue de 2 500 € pour un site vendu 1 000 €. Méthode complète : skill `site-film-3d`.
- Vesprée (chocolatier à Rennes) et Tierce (horloger à Besançon) sont des marques inventées ; numéros pris dans la tranche réservée à la fiction. Toutes les images sont modelées sous Blender, sans rien payer.
- Vesprée : https://claude.ai/artifact/Mq2CA9P5XzQHpLFGcVv8MK ; Tierce : https://claude.ai/artifact/K72tVzDso6g1hE2UD3EaXg (privés ; films téléphone définitifs le 24/12, films ordinateur ensuite).
- Rendus hors dépôt : `/home/user/pub3d/choco/`, `/home/user/pub3d/tierce/` (`file.sh` = file de calcul des deux films, reprend seule). Dribbble bloque les visites automatiques.

## Site d'ARZA Studio, « l'aura » (28/12, « il faut un site du coup Arza, pour prendre rendez-vous ») — `portfolio-sites/arza/`
- **Thème ARZA = noir et rouge avec une aura** (« pro », pas de rideau, de hangar ni de personnage), pour le site, le portfolio, les pubs et le logo (`logo-profil/arza-aura.png`). Le jaune est abandonné.
- https://claude.ai/artifact/JRsGHiogoZrNSjFUmN5UcB (privé) : slogan « Votre métier, en grand » (29/12 ; « Un site qui a de l'aura » refusé), le « A » de laque sur l'eau rouge, quinze sites à essayer, le prix, les paiements, le rendez-vous. Méthode et étude des agences : skill `site-premium`.
- **La salle ARZA** (`portfolio-sites/salle/`) : quinze écrans géants en feu sur une eau noire, boucle de 24 s, à filmer en plein écran dans le noir. https://claude.ai/artifact/6cRdoLhFatscyCoTR7ZHBV (privé).
- **Pub « Ton site, il s'ouvre encore ? »** (`pub-397/`, 397 sites ouverts, 28 n'existent plus), définitive envoyée le 28/12 (17 s ; relecteur 9/10, TikTok 7,3, leurs remarques corrigées ensuite), à poster le 03/01, et **post à faire défiler « 10 choses à vérifier sur ton site ce soir »** (`fiches.cjs`) : même décor. Méthode : skill `pub-produit`. Carnet des pubs passé en noir et rouge, avec les textes YouTube Shorts.
- Carnet des 67 TikTok envoyés : `.claude/skills/regarder-video/references/carnet-tiktok.md`, à lire avant d'en regarder un nouveau.

## Pub des deux sites de luxe (24/12, « fais une pub à la fin ») — `pub-luxe/`
- Livrée le 24/12 : 27 s, vertical, bruitages seuls. « Devine le prix de ce site » → la page dans un téléphone → le tourbillon de chocolat devient le cadran guilloché → rouages, vue éclatée →
  gravure des initiales → une aiguille balaie l'écran → 1 000 € tout compris → la coulure de chocolat reboucle.
- Chaîne : `images.py choco|tierce` (images 3D étalonnées) → `../pub-portfolio/filme.cjs` avec `SCENES=./scenes.cjs` (les vraies pages, image par image) → `son.py` → `./rendre.sh <mp4>` (~6 min si rien d'autre
  ne calcule ; mettre Blender en pause par `pkill -STOP -x blender`, reprendre par `-CONT`). Contrôle : `planche.mjs Vertical <jpg> <secondes…>`.
- Filmer les pages révèle leurs défauts (fondus de textes, cadran transparent, cuivre au centre du tourbillon) : corriger le site, puis refilmer. Limiter la crête avant l'AAC (il dépasse de 3 dB sinon).

## Site de l'agence d'un ami : « Renfort » (24/12, « tout ce qu'il a envoyé à son Claude… améliore tout ») — `portfolio-sites/agence/`
- https://claude.ai/artifact/AazSebqz4gfKqAJDG4jZjo (privé). Une silhouette au centre d'un tourbillon bleu et blanc, on plonge dedans pour entrer dans le site. Méthode : skill `site-film-3d`, troisième modèle.
- Version 2 (24/12, retour « 8/10 ») : écriture plus directe (Schibsted Grotesk), les 6 métiers ne bloquent plus le défilement, petites touches façon Dribbble.
- Relecteur (24/12) : 5/10, 7/10 puis 8/10 ; ses dernières remarques corrigées après la 3e note, sans nouvelle note.
- Version 3 (27/12, « avec la même animation », « accentue la philosophie ») : la page s'ouvre en plan d'architecte, la place est vide en pointillés, la ligne de lumière monte et la personne est là ; on choisit le métier qui manque.
  Relecteur : 5/10 (classe CSS en double, corrigée) puis 9,2/10. Le lien d'origine est **public** : la nouvelle version est à part (privée), https://claude.ai/artifact/4Uouw4GX4Ct21SwbFHYhL3 ; ne remplacer la page publique qu'avec son accord.
- Version 4 (27/12, « vraiment de l'eau… ça bascule dedans ») : vraie mer au premier écran, écume, passage sous la surface, boutons qui se remplissent d'eau ; relecteur 8/10 puis 9,1/10 (validé) ; sur le lien privé seulement. Recette : skill `site-film-3d`, « Vraie mer ».
- **Provisoire** : le nom « Renfort » et l'e-mail (vide) sont en haut de `page.js` ; pôles marketing, finance et opérations proposés par Claude (son texte ne cite que sales, juridique, stratégie). Ni faux avis, ni faux logos clients, ni chiffres.

## Pub « 786 », fast-food façon « bonne adresse » TikTok (24/12) — `pub-786/`
- Demande : reprendre la pub déjà tournée d'un client (restaurant 786, Ormesson-sur-Marne) dans le style des « adresses » TikTok. Livré : 27,6 s (au lieu de 49), accroche
  « T'es dans le 94 ? », 7 plats numérotés, titres qui passent **derrière** les assiettes, « Tu prends lequel ? Ton numéro en commentaire », carte d'adresse, « Enregistre l'adresse ».
- Chaîne : `outils/prep.py` (étalonnage + agrandissement image par image) → `outils/detourage.py` (SAM 2, boîte suivie par flux optique, ~13 min pour 316 images) → `outils/bords.py` →
  `outils/voix.py` (DeepFilterNet, niveau par phrase, ×1,1) → `son.py` → `bash rendre.sh` (~4 min). Vidéo du client et clips jamais dans git. Reprendre pour un autre restaurant : tout est dans `src/contenu.ts`.
- Ne rien inventer (prix, nom de plat, « halal », avis). Couleurs prises dans le lieu. Pas de musique : conseiller un son TikTok tendance à faible volume.

## Pubs « quelqu'un écrit » (25-26/12, « un moment où le personnage écrit… l'emmener jusqu'à la fin ») — `pub-devis/` (PubCrayon), `pub-message/`
- Aplomb « Le prix rayé » (45 s, envoyée le 26/12, 8/10) : un carreleur baisse son prix tout seul au crayon. ARZA « Le message effacé » (40 s, 26/12, 8/10) : un client écrit, voit le vieux site, efface tout. Méthode : skill `pub-produit`.
- **Aplomb ne connaît que le taux horaire et le déplacement** : les prix au m² sont des estimations du marché. Ne jamais dire « tes prix » dans une pub.

## Pub « Flonflon » (26/12, « pub premium hyper parfaite… montre tes qualités de motion design en montrant des sites ») — `pub-flonflon/`
- 30,6 s, vertical, une seule prise : la vidéo est elle-même un site qui défile (limonade inventée en 3D Blender), puis les dix sites deviennent une canette ARZA à 1 000 €. Bruitages seuls. Méthode : skill `motion-lancement`, « Deuxième modèle ».
- Leçon : ne jamais montrer de commande ou de paiement en ligne dans une pub ARZA, l'offre à 1 000 € n'en comprend pas (« il t'écrit », « Nouvelle demande »).
- **Version de 15 s** (`Court`, `./rendre.sh <mp4> Court`), à publier en premier : 8,8/10 au dernier avis, puis ses remarques corrigées. « J'aime bcp les sfx » (26/12) : reprendre cette bande-son comme base (un vrai bruit par geste, jamais de souffle générique).

## Pub « Tape le nom de ta boîte » (26/12, « fais du motion design bien réaliste avec des trucs de la vraie vie… pas juste un montage ») — `pub-marteau/`
- 14,4 s, vertical, un seul plan : le mur d'un atelier 3D (Blender) descend comme une page web, chaque phrase déclenche un vrai geste d'outil (marteau, rabot, mètre, plaques émaillées). Voix dès la première image, un vrai bruit par geste.
- Version définitive envoyée le 27/12, à poster le soir même vers 20 h : 8,1/10 (TikTok), 9/10 (fabrication, validée). **Version définitive = `--lampe`** (lampe rasante, vraies ombres, 1080p à 60 i/s, après son retour « c'est les ombres et lumière »). Méthode : skill `pub-produit`. Version « coulisses » (définitive envoyée le 27/12, 9/10 et 7,7, à poster le 07/01 : écran coupé réel / maquette, marteau figé) : `coulisses.py`, pour attirer des curieux, pas des clients.

## Nuit du 27/12 (« fais beaucoup de travail… quand je me lève je dois me dire waouh »)
- **Quatre sites de plus** : `portfolio-sites/electricien/` (Delombre, la page s'allume au disjoncteur), `bains/` (Cressane, carreaux posés en direct), `parfum/` (Sillane, fumée au doigt), `boxe/` (Salle Bastide, vrai sac à frapper).
  Page privée : https://claude.ai/artifact/5jYHj5WNeHDj5ZdhXbN2h5. Méthode : skill `site-film-3d`, « Cinquième modèle ». **Portfolio en ligne à 15 sites depuis le 28/12** (la verrerie ajoutée avec son accord) ; il est public : demander avant chaque nouvelle modification.
- **« L'essayage »** (`portfolio-sites/essayage/`) : la pub « Tape le nom de ta boîte » jouable. On tape son nom, un marteau cloue les lettres 3D, la vieille planche tombe, son site apparaît (13 métiers, 3 styles). Pièces 3D : `pub-marteau/scene3d/web.py` puis `pieces.py`.
- **Pub « La seule vitrine éteinte de la rue »** (`pub-vitrine/`) : une image 3D par circuit de lumière, additionnées par `film.py`, donc l'éclairage se règle après coup ; `rendre.sh <dossier> <mp4>`. **Carnet des pubs** : `carnet-pubs/` (`remplir.py`, aperçus dans `v/`), https://claude.ai/artifact/Fzqz9jYFKn8oSTkKQryKwP (privé).
- **Pub « C'est un site. Cogne. »** (`pub-toucher/`, définitive envoyée le 27/12, à poster le 30/12) : un téléphone posé devant un vrai mur ; le sac de boxe, la fumée, les carreaux et la lumière des quatre sites en sortent. Même méthode que `pub-vitrine/` : skill `pub-produit`.
- **Pub « L'ardoise »** (`pub-ardoise/`, définitive envoyée le 27/12, à poster le 05/01 ; idée tirée de « Voici un SaaS à 4 000 € ») : le site d'un couvreur posé ardoise par ardoise sur un vrai toit 3D, puis tout le toit se retourne et devient la page. Même méthode ; `plan.py` = plan commun à la 3D et au montage.
- **Pub « Ta voisine a une fuite »** (`pub-fuite/`, demandée le 27/12 : « une vidéo mais avec un très bon hook ») : une goutte tombe chez la voisine, elle voit ton camion tous les jours, elle tape ton nom et ne trouve rien ; un autre se gare devant. 28,7 s, définitive envoyée le 28/12 (7,8 TikTok, 7,5 relecteur, corrections faites ensuite), à poster le 02/01. Détails : skill `pub-produit`.
- **Pub « C'est pas la mer. C'est un site. »** (`pub-mer/`, 28/12) : 18 s, une plongée sans coupe à travers six sites, la mer du site du pote en ouverture (demander son accord), « Devine le prix » jusqu'à la fin ; définitive envoyée le 28/12 (9,1/10), postée le 28/12 dans l'après-midi (annoncé par l'utilisateur ; « très bien faite »).
  Il a refusé avant elle « 4 tests » (`pub-quatre/`, téléphone 3D) et voulait le site du couvreur hors de la vidéo. Méthode : skill `pub-plongee`.
- **« Onze Cents »** (`portfolio-sites/verre/`, 28/12, « un site très impressionnant ») : verrerie inventée à Autun, on souffle son propre verre, calculé en direct. https://claude.ai/artifact/PkTRUBqhb8oV4AyRK6FZcw (privé ; relecteur 8/10 à la première version). Image refaite le 28/12 (« améliore la qualité du site ») : 7,5 puis 8,8/10, ses six derniers détails corrigés ensuite. Dans le portfolio public depuis le 28/12 (dossier `sites/verre/`) : toute correction est à faire aux deux adresses. Méthode : skill `site-film-3d`, « Sixième modèle ».
- **Carnet du premier client** (`carnet-client/`) : treize réponses à copier, la fiche, le devis, les étapes. https://claude.ai/artifact/DuYY3GEsvrXEpQVwm1tjyW (privé). L'essayage : https://claude.ai/artifact/H3gu2KuKAkN6u2ngw8SYAf (privé).
- **« Cent appels »** (29/12) : 100 couvreurs et menuisiers, 20 par jour du 4 au 8 janvier, 10 avec un site à refaire puis 10 sans site. Page « Cent appels » (adresse à retrouver par `list_artifacts`, jamais ici : noms et numéros ; vue publique le 31/12, dit à l'utilisateur). Méthode : skill `site-premium` ; données hors git.
- **Prospection à sa place** (02/01, « envoie à partir du Gmail de ARZA », « je veux des deuxièmes rdv ») : 67 e-mails écrits un par un (relecteur 7/10 puis corrigés), 14 par jour à partir du 4 janvier, page privée « Ma prospection ARZA » (adresse par `list_artifacts`), réponses préparées, lui ne fait que le deuxième rendez-vous au téléphone. **14 premiers envoyés le 02/01** par le connecteur Gmail de claude.ai, la suite programmée du 4 au 7 janvier ; jamais d'adresse de site dans le texte d'un e-mail (l'outil la remplace par un lien google.com). Données hors git ; méthode : skill `site-premium`, `references/prospection-mail.md`.
- **Maquettes des entreprises à appeler** (02/01, « créer les maquettes ou démo des sites que j'appelle ») : `portfolio-sites/maquettes/` (code seul), une page d'accueil par entreprise → image + vidéo de 18 s, **jamais mises en ligne**. Méthode : skill `site-premium`, `references/maquettes.md`.
- **Aplomb** : page `/devis-en-regle` (13 mentions à cocher) et taux horaire TTC sur le devis, sur `claude/premium-tous-metiers`, pas en ligne (accord à demander). Même branche (27/12) : serveur placé à Paris (`regions: cdg1`), il tournait à Washington alors que la base est à Paris.

## Rendre un Artifact public (13/12, demande : « rend le jeu public sans besoin de se connecter »)
- Claude ne peut pas changer le partage d'un Artifact : seul le propriétaire le fait, dans un navigateur (pas depuis l'appli
  Claude iOS/Android), avec « Share » en haut de la page → « Who has access » → « Anyone with the link ». Le lien s'ouvre
  alors sans compte Claude. Ensuite, Claude doit demander l'accord de l'utilisateur avant de modifier l'Artifact (une fois par
  conversation). Les Artifacts qui se connectent à d'autres sites ne peuvent pas être partagés ainsi.
- Autre solution : le dépôt GitHub est public. GitHub Pages serait gratuit, mais l'API Pages est bloquée par le proxy :
  l'utilisateur doit l'activer lui-même dans les réglages du dépôt.
