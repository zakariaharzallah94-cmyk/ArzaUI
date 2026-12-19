# Exemple : pub organiseur de console

## Pub « organiseur de console » (18/12, demande : pub sans / avec le produit, pièces qui tombent) — `pub-organiseur-auto/`
- Produit de l'utilisateur (photo `public/img/produit.jpg`) : accoudoir matelassé noir à passepoil rouge, double porte-gobelet,
  fente téléphone, boîte à mouchoirs, poche latérale qui bouche l'espace siège/console. Pas de nom de marque donné.
- Images IA par l'API Kie.ai (`gen.py shots.json <ids>`, clé ajoutée par le proxy) : « galère » en `google/nano-banana` (4 crédits),
  plans produit en `nano-banana-2` (8 crédits) avec la photo du produit en référence (`image_input` = URL publique raw GitHub,
  le dépôt est public) → produit fidèle. Arrêter un lot en cours coûte la tâche déjà lancée (8 crédits perdus le 18/12).
- `prep.py` (1080×1920, logo du volant flouté sur `s4`, fond du packshot 247 → blanc pur pour le `multiply`), `audio.py`
  (musique `make-music.py` tension → doré, pièces synthétisées, Kenney, −14 LUFS), Remotion 2D `src/Pub.tsx`, rendu 50 s.
- Crash test 80/100 (pas de voix : l'outil ne compte pas les titres ; plans sombres voulus : sous le siège, nuit).
