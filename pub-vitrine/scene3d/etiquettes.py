"""Les quatre étiquettes manuscrites du tableau. Usage : etiquettes.py <dossier>"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
I = os.path.dirname(os.path.abspath(__file__))
for i, t in enumerate(('nom', 'photos', 'prix', 'numéro')):
    im = Image.new('RGB', (620, 305), '#efe6cf'); d = ImageDraw.Draw(im); f = ImageFont.truetype(I + '/Main.ttf', 262); w = d.textlength(t, font=f)
    d.text(((620 - w) / 2, 146), t, font=f, fill='#1c2f7a', anchor='lm', stroke_width=3, stroke_fill='#1c2f7a'); im.save(f'{sys.argv[1]}/eti{i}.png')
