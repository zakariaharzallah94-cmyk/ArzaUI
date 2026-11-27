# Journal de production ARZA

Une entrée par vidéo : ce qui a été amélioré par rapport à la précédente, défauts restants,
et l'objectif d'amélioration pour la suivante. La vidéo du jour doit corriger les défauts notés ici.

## Ton cerveau te ment — court-métrage (`bouton-controle-3d/`) — 27/11
- Mieux : vrai décor (bureau d'architecte, bibliothèque, baie vitrée, ville, pluie et gouttes sur la vitre), rayons de
  lumière et poussière, mises au point par plan, effets sonores séparés placés dans des <Sequence> par plan, silence
  voulu avant la révélation, passage nuit -> matin, 25 s, rendu en 3 morceaux.
- Défauts : visage surexposé dans les gros plans (lumière d'appoint trop proche) ; la macro du bouton est trop serrée
  (on ne lit pas les rayures) ; l'insert de la main montre surtout une grosse sphère floue ; la ville proche ressemble
  à une mosaïque quand elle est nette.
- À faire ensuite : régler la lumière des gros plans sur la peau (pas de source < 1 m), macro à ~30 cm avec reflets
  rasants, éviter tout objet flou qui occupe plus d'un quart de l'image, ville = bokeh (flou) ou plus lointaine.

## Effet Mandela (`effet-mandela-3d/`) — 26/11
- Mieux : bulles BD 3D, hologramme qui bogue proprement, câble passé par le sol, coupes à chaque phrase.
- Défauts : héros petit dans le plan des bulles (caméra reculée pour tout faire tenir).
- À faire ensuite : garder le héros grand même quand il y a deux éléments à lire (les rapprocher ou les empiler).

## Biais de l'action (`biais-action-3d/`) — 25/11
- Défauts : ballon flou au premier plan du hook ; aura cyan trop présente à la fin ; un `<Html>` hors champ a bloqué un rendu.
- Corrigé depuis : `GatedHtml` n'attend plus indéfiniment ; leçons ajoutées à CLAUDE.md.

## Illusion de contrôle (`illusion-controle-3d/`) — 24/11
- Défauts : objets qui passent devant le visage (hook, 13 s) ; fils trop lumineux au début.
