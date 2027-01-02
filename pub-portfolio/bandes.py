"""Après bandes.cjs : efface sur chaque bande le reste de la section voisine (raccords propres pendant le défilement)."""
from PIL import Image, ImageDraw
D = '/home/user/pub3d/portfolio/bandes/'
for n, zones in {'carte': [(0, 135, 400)], 'salle': [(0, 60, 150)], 'fuite': [(0, 20, 60), (1500, 2160, 1480)], 'mat': [(0, 125, 200)]}.items():
    im = Image.open(D + n + '.jpg').convert('RGB'); d = ImageDraw.Draw(im)
    for a, b, ref in zones:
        c = im.getpixel((4, ref))
        if n == 'fuite' and a: 
            a = next(y for y in range(1300, 2100) if im.getpixel((4, y))[0] > 200) + 4; c = im.getpixel((4, a + 10))
        d.rectangle((0, a, 1080, b), fill=c)
    im.save(D + n + '.jpg', quality=95); print(n, c)
