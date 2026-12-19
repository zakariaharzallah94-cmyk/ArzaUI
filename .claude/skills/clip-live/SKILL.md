---
name: clip-live
description: Montage de clips de live de l'utilisateur (style comptes de clips de streamers FR) : son d'origine, blancs coupés, sous-titres sobres, zooms doux. Pas le style ARZA.
---

# Clips de live

## Clips de live (vidéos de l'utilisateur, style comptes de clips de streamers FR) — projet `clip-live/`
- Ce n'est pas le style ARZA : **pas de bruitages ajoutés** (ni boom, ni whoosh, ni pop, ni mèmes), pas d'emojis qui surgissent,
  pas de secousses. L'utilisateur a trouvé la version « pleine d'effets sonores » nulle.
- Son d'origine seul (compressé puis normalisé à −14 LUFS), blancs coupés (`prep.py`, liste `KEEP`), passage en 1080×1920.
- Quelques zooms **doux** sur la facecam pendant les vraies réactions (fou rire, « oh non »), entrée/sortie lissées.
- Sous-titres sobres par petites phrases (2 à 5 mots), Montserrat 900 blanc contour noir, centrés à la jonction
  facecam / jeu, un seul mot-clé en jaune au maximum ; petit titre en haut les 2–3 premières secondes, en minuscules.
- Vérifier la transcription (voix basse = erreurs) et demander à l'utilisateur les phrases douteuses.
