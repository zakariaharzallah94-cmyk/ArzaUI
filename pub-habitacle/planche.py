import sys, glob, os
from PIL import Image, ImageDraw
d = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 6
fs = sorted(glob.glob(f'{d}/f*.jpg'))
ims = [Image.open(f) for f in fs]
w, h = 270, 480
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * (h + 24)), 'white')
dr = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * w, (i // cols) * (h + 24)
    sheet.paste(im.resize((w, h)), (x, y + 24))
    dr.text((x + 6, y + 6), os.path.basename(f)[1:-4], fill='black')
sheet.save(f'{d}/planche.jpg', quality=85)
