# Monte le film « Tierce » : python3 tierce-film.py <rendus> <site> [large|haut …] ; étalonnage, paquets JSON d'images webp (du plus grossier au plus fin), boucle vidéo du balancier
import sys, os, json, base64, subprocess, tempfile
import numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
R, SITE = sys.argv[1], sys.argv[2]; FMTS = sys.argv[3:] or ['haut', 'large']; os.makedirs(f'{SITE}/film', exist_ok=True); N = 232; Q = int(os.environ.get('Q', '84')); PAR = 10; COUPE = 102
def lis(p, f, n):
    q = f'{R}/{p}_{f}_{n:04d}.webp'; i = cv2.imread(q) if os.path.exists(q) else None; return None if i is None else i.astype(np.float32) / 255
def etalonne(i):
    h, w = i.shape[:2]; p = cv2.resize(i, (w // 4, h // 4), interpolation=cv2.INTER_AREA); l = np.clip((p.max(2, keepdims=True) - .86) / .14, 0, 1) ** 1.5 * p; g = cv2.GaussianBlur(l, (0, 0), w / 4 * .010) * .16
    i = np.clip(i + cv2.resize(g, (w, h)), 0, 1); s = i * i * (3 - 2 * i); i = i * .52 + s * .48; m = i.mean(2, keepdims=True); i = m + (i - m) * 1.10; i = np.clip(i, 0, 1) ** np.array((1.02, 1., .975), np.float32); return np.clip(i, 0, 1)
def image(f, n):
    i = lis('A' if n <= COUPE else 'C', f, n)
    if i is None: return None
    ok, b = cv2.imencode('.webp', (etalonne(i) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, Q]); return n, b.tobytes()
if __name__ == '__main__':
    for f in FMTS:
        with ThreadPoolExecutor(3) as ex: D = dict(x for x in ex.map(lambda n: image(f, n), range(N)) if x)
        ordre = sorted(D, key=lambda n: (0 if n % 16 == 0 or n in (N - 1, N - 2) else 1 if n % 8 == 0 else 2 if n % 4 == 0 else 3 if n % 2 == 0 else 4, n)); L = f[0]
        P = [ordre[i:i + PAR] for i in range(0, len(ordre), PAR)]
        for k, l in enumerate(P): json.dump({str(n): base64.b64encode(D[n]).decode() for n in l}, open(f'{SITE}/film/{L}-{k:02d}.json', 'w'))
        if 0 in D: open(f'{SITE}/film/{L}-0.webp', 'wb').write(D[0])
        b = [x for x in (lis('B', f, n) for n in range(8)) if x is not None]
        if len(b) == 8:
            t = tempfile.mkdtemp(); [cv2.imwrite(f'{t}/{i:03d}.png', etalonne(b[i % 8]) * 255) for i in range(48)]
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '24', '-i', f'{t}/%03d.png', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-crf', '19', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', f'{SITE}/film/{L}-boucle.mp4'], check=True)
        e = f'{R}/etiquettes-{f}.json'; et = json.load(open(e)) if os.path.exists(e) else {}
        print(f, len(D), 'images', len(P), 'paquets', round(sum(map(len, D.values())) / 1e6, 1), 'Mo'); json.dump(dict(paquets=len(P), etiquettes={k: v for k, v in et.items() if int(k) >= 198}, boucle=os.path.exists(f'{SITE}/film/{L}-boucle.mp4')), open(f'{SITE}/film/{L}.json', 'w'))
