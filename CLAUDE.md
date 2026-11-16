# ArzaUI — vidéos TikTok ARZA (métacognition)

Règles à appliquer à CHAQUE nouvelle vidéo, sans qu'on ait à les redemander.

## Rythme TikTok (le plus important)
- **La voix donne le tempo.** Pas de durée fixe imposée si elle crée des blancs : les phrases s'enchaînent
  (≈ 5 frames entre deux phrases), et l'animation est calée sur la voix (horloge `warp()`).
  Si le brief impose une durée, on remplit avec la voix, jamais avec du silence.
- **Hook dès la frame 0** : action déjà en cours, texte à l'écran à la frame 2–3, voix à la frame 3.
- **Un plan toutes les ~0,8 à 1,5 s.** Coupe franche à chaque groupe de mots (≥ 22 frames d'écart),
  avec un autre angle à chaque coupe (orbite, rapprochement, plongée).
- **Coups de zoom** brefs sur chaque mot-clé, **petit « snap »** d'entrée de plan.
- **Sous-titres mot par mot** : 1 à 3 mots à la fois, gros (Montserrat 900, majuscules, contour noir),
  qui claquent pile sur le mot prononcé (spring damping 200, 5 frames). Mots-clés en couleur de marque.
- **Son sur chaque coupe** (souffle très léger) et sur chaque temps fort. Voix + bande-son à **-14 LUFS**.
- Vérifier une planche d'images clés avant chaque rendu complet ; corriger cadrage et lisibilité.

## Identité ARZA
- Couleurs : **rouge et noir** (rouge de marque `#FF2B2B`, fond `#0D0D0D`). Mots-clés en rouge.
- Jauge **ROAD TO 1000** aux couleurs rouge et noir, avec le nombre d'abonnés actuel : **158**.
- Pas de glitch, pas de flash agressif, pas de violence montrée.

## Technique (machine sans GPU)
- Remotion 4 + React Three Fiber. Animation 100 % déterministe (`useCurrentFrame`, `interpolate` borné,
  `random(seed)` de Remotion, jamais `Math.random`).
- Rendu en deux couches : `REMOTION_LAYER=3d` (scène, `--scale=0.75 --gl=swangle`) puis `REMOTION_LAYER=overlay`
  (textes + audio, ProRes 4444 transparent), assemblés avec `assemble.sh`. Sur une machine avec GPU, `npm run render`.
- Voix : ElevenLabs (voix « Paul » RAFNgKBJ8SavtpwF6uUV), alignée mot par mot avec faster-whisper.
  Si ElevenLabs est saturé : voix de secours locale (piper `fr_FR-tom-medium`), remplacée dès que possible.
- Projet modèle le plus récent : `effet-projecteur-3d/` (`align-dyn.py`, `timeline.ts` avec `warp`/`cameraVideo`).
