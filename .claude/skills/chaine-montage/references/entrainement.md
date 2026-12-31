# Carnet d'entraînement (vidéos fabriquées pour progresser, jamais envoyées)

Demande du 31/12 : « fais des fausses vidéos, tu me les envoies pas, tu t'entraînes, le correcteur te note, tu améliores ». Code dans `entrainement/<n°-nom>/`, images et vidéos hors git. Le relecteur juge chaque version, 3 passages au plus.

## 01 « Trois secondes » (hook n° 1, le défi chronométré)
Ardoise de couvreur vue du dessus, chronomètre chromé, téléphone : on a trois secondes pour trouver le numéro sur un vieux site, puis sur un site d'ARZA.

### Technique à reprendre : deux images 3D par lumière
- `scene.py` calcule chaque lumière deux fois : matières réelles (« noir »), puis table et cadran blancs (« blanc »). La différence divisée par 0,8 = la lumière reçue par la surface.
- `film.py` peint ensuite ce qu'on veut dessus (craie, cadran, aiguille) : `image = noir + couleur × lumière`. Ombres et reflets justes, tout se change sans recalculer la 3D. Six images 3D suffisent pour toute la vidéo (8 à 10 min), caméra comprise.
- Main ou objet en mouvement : trois rendus à fond transparent (`doigt.py`, une image par lumière), posés dans le plan de l'écran avec une ombre portée et une ombre de contact qui se resserre à l'appui.
- Texte à la craie : bords mangés + grain + hachures ; il s'écrit ligne par ligne, de gauche à droite. Effacement en 0,1 s, jamais de lettre coupée en deux.
- Noirs propres : multiplier l'image par `l / (l + 0,04)` (l = canal le plus clair) avant la courbe. La pierre gris mauve devient noire, les reflets restent.

### Erreurs trouvées par le relecteur, à ne plus refaire
- **Un défi doit être vrai** : le numéro existe, il est lisible en mettant sur pause, et on montre où il était après « Raté ». Un temps affiché est mesuré à l'image.
- **Rien de vide** : pas d'écran noir entre deux scènes ; la suivante recouvre la précédente.
- **Le moment fort est une coupe nette** : à la sonnerie, le mot, le cercle et la page changent en moins de 0,1 s (pas de poussière, pas de fondu).
- **La fin dit ce qui est vendu** : nom, prix, « tout compris », une seule action, écrits et dits par la voix avant l'appel à commenter.
- **Peau** : lumière blanche dominante, le rouge en liseré seulement (un quart), sinon le doigt a l'air en plastique. Baisser le blanc des écrans à 0,66, sinon l'ombre du doigt ne se voit pas.
- **Couleur** : un seul gros aplat rouge à la fois ; fond rouge + cadran rouge + mot rouge = illisible.
- **Un objet sans rôle s'enlève** (bâton de craie, miettes).
- **Bruits** : le tic-tac monte et double dans la dernière seconde ; un site où il pleut a un vrai bruit de pluie ; aucun trou sous −30 dB.
- **Numéros affichés** : seulement les tranches réservées à la fiction (01 99 00, 02 61 91, 03 53 01, 04 65 71, 05 36 49, 06 39 98), même pour des chiffres qui défilent.
