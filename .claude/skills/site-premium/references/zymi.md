# Exemple : site Zymi

## Site « Zymi » (13/12, demande : restaurant de « pâté » d'origine grecque, « pas trop IA », « très premium ») — `site-zymi/`
- Compris « pâtes » : restaurant fictif de pâtes grecques faites main (Ζύμη = « la pâte »), rue Saint-Maur à Paris. Nom,
  histoire (Eleni, Despina, Olympos de Karpathos), adresse, téléphone (01 99 00 27 14, plage réservée à la fiction) et prix
  inventés, signalés en pied de page : les remplacer dès que l'utilisateur donne les vrais.
- Artifact : https://claude.ai/artifact/TmbWksR92sSfPuMwuZVtAN — republier `site-zymi/index.html` (même chemin) pour garder le lien.
- Version 1 (13/12) : une seule page sans photo, drap brodé et pâtes dessinés en SVG par le script. GFS Didot + Commissioner
  (Google Fonts) ; statut « ouvert / fermé » à l'heure de Paris (`Intl.DateTimeFormat`).
- **Version 2 (14/12, demande : « plus beau, plus pro, tu dois générer les images »)** : 7 photos (mains qui roulent les
  makarounes en plein écran, hilopites qui sèchent, village, salle, makarounes, giouvetsi, mezze), recadrées en WebP dans
  `site-zymi/img/` (2,1 Mo) et publiées avec `files` (`img/…`). En-tête transparent sur la photo d'accueil, lin ensuite
  (IntersectionObserver) ; photo verticale sur téléphone et écran portrait. Pied de page : « les photos sont générées par IA ».
- Génération d'images : **Gemini Nano Banana 3 via Composio** (`GEMINI_GENERATE_IMAGE`, compte instantané payé sur le
  portefeuille Composio : 0,47 $ les 7 ; images carrées seulement, 4K pour l'accueil, 2K pour les autres, puis recadrage).
  Canva génère bien mais refuse l'export en haute définition (« Not allowed to access design ») ; ElevenLabs n'a plus de crédits.
- Vérification locale : Playwright avec les polices Google servies depuis le disque (`page.route`), largeurs 1440, 1024, 700,
  400 et 390, thème clair et sombre. Défaut corrigé : la queue du « η » de Didot touchait le texte sous le titre (marge ≥ 34 px).
  Photos en `loading="lazy"` : dans une capture pleine page, forcer `loading = 'eager'` et `decoding = 'sync'` puis attendre
  `img.decode()`, sinon les cadres sortent vides.
