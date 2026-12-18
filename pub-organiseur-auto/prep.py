"""Prépare public/ : images 1080×1920 (recadrées au centre, agrandies), logo du volant flouté, polices."""
import shutil
from PIL import Image, ImageFilter, ImageDraw

W, H = 1080, 1920
for n in ["p1", "p2", "p3", "p4", "s1", "s2", "s3", "s4"]:
    im = Image.open(f"public/img/{n}.jpg").convert("RGB")
    if n == "s4":  # logo de marque sur le volant
        box = (370 - 30, 600 - 30, 370 + 30, 600 + 30)
        flou = im.crop(box).filter(ImageFilter.GaussianBlur(9))
        m = Image.new("L", flou.size, 0)
        ImageDraw.Draw(m).ellipse((4, 4, 56, 56), fill=255)
        im.paste(flou, box[:2], m.filter(ImageFilter.GaussianBlur(4)))
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    im = im.crop((x, y, x + W, y + H)).filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
    im.save(f"public/{n}.jpg", quality=92)
    print(n, "échelle", round(s, 4), "décalage", x, y)
import numpy as np
a = np.asarray(Image.open("public/img/produit.jpg").convert("RGB")).astype(float) * 255 / 247  # fond 247 → blanc pur
Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save("public/produit.jpg", quality=94)
shutil.os.makedirs("public/fonts", exist_ok=True)
shutil.copy("/usr/share/fonts/opentype/montserrat/Montserrat-Black.otf", "public/fonts/Montserrat-Black.otf")
shutil.copy("../assets/fonts/TikTokSans-700.ttf", "public/fonts/TikTokSans-700.ttf")
