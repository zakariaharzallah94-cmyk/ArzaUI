"""Passe d'éclairage EXR vers webp 8 bits (racine 2,4 ; plafond M), pour additionner les lumières en direct dans la page.
python3 circuits.py <dossier exr> <site/img> <M> nom1 nom2 …   écrit <nom>.webp (1920) et <nom>-m.webp (1280)"""
import subprocess, sys, numpy as np
from PIL import Image
def lis(p):
    w, h = map(int, subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip().split(',')[:2])
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'rawvideo', '-pix_fmt', 'gbrpf32le', '-'], capture_output=True).stdout, np.float32).reshape(3, h, w)[[2, 0, 1]].transpose(1, 2, 0)
if __name__ == '__main__':
    d, s, M = sys.argv[1], sys.argv[2], float(sys.argv[3])
    for n in sys.argv[4:]:
        x = np.clip(np.nan_to_num(lis(f'{d}/{n}.exr')) / M, 0, 1) ** (1 / 2.4); im = Image.fromarray((x * 255 + .5).astype(np.uint8))
        for suf, L, q in (('', 1920, 86), ('-m', 1280, 82)):
            (im if im.width <= L else im.resize((L, im.height * L // im.width), Image.LANCZOS)).save(f'{s}/{n}{suf}.webp', quality=q, method=6)
