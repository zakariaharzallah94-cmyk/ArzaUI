# Vignettes du portfolio : r-<site>.webp (rébus), w-<site>.webp + w-<site>.mp4 (carte animée), depuis film/h.mp4 (ou des images d'essai avec --essai)
import subprocess, sys, glob, os, json
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = S + '/portfolio/img/'; E = '/home/user/pub3d/dix/essai/'
# site : image du rébus et son centre vertical, image de la carte, cadrage vertical de la carte (sur 160, ou 231 pour les deux de luxe)
R = dict(trattoria=(160, .42, 160, .30), lormeau=(150, .40, 160, .35), cape=(160, .36, 160, .28), altana=(20, .32, 20, .25), lagrive=(160, .52, 160, .45), chocolatier=(190, .40, 6, .30), piscine=(92, .50, 92, .45), lunettes=(160, .36, 160, .26), vauquelot=(160, .40, 160, .30), horloger=(2, .66, 2, .75))
from PIL import Image
import cv2
def prise(n, f):
    v = f'{S}/{n}/film/h.mp4'
    if os.path.exists(v):
        c = cv2.VideoCapture(v); N = int(c.get(7)); c.set(1, min(N - 1, round(f / (231 if n in ('chocolatier', 'horloger') else 160) * (N - 1)))); ok, im = c.read(); return Image.fromarray(im[..., ::-1])
    g = sorted(glob.glob(f'/home/user/pub3d/dix/rendus/{n}/haut_*.webp') + glob.glob(E + n + '/haut_*.webp'), key=lambda p: abs(int(p[-9:-5]) - f)); return Image.open(g[0]).convert('RGB') if g else None
for n in sys.argv[1:] or R:
    a, y, b, z = R[n]; im = prise(n, a)
    if im is None: print('rien', n); continue
    w, h = im.size; k = round(w * .531); t = round((h - k) * y); im.crop((0, t, w, t + k)).resize((400, 212), 3).save(O + f'r-{n}.webp', quality=84)
    im = prise(n, b); k = min(h, round(w * 1.4333)); t = round((h - k) * z); im.crop((0, t, w, t + k)).resize((480, 688), 3).save(O + f'w-{n}.webp', quality=80)
    v = f'{S}/{n}/film/h.mp4'
    if os.path.exists(v): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-vf', f'crop=iw:iw*1.4333:0:(ih-oh)*{z},scale=480:688,fps=30,setpts=PTS*1.0', '-an', '-c:v', 'libx264', '-crf', '29', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', O + f'w-{n}.mp4'])
    print(n, w, h, os.path.exists(v))
