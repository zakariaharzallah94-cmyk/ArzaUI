# Monte le film « Vesprée » : python3 chocolat-film.py <rendus> <site> [large|haut …] ; passage A → C par un iris liquide, halo, paquets JSON d'images webp (du plus grossier au plus fin)
import sys, os, json, base64, subprocess, tempfile
import numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
R, SITE = sys.argv[1], sys.argv[2]; FMTS = sys.argv[3:] or ['haut', 'large']; os.makedirs(f'{SITE}/film', exist_ok=True); NUIT = np.array((3, 5, 11), np.float32) / 255; N = 232; Q = int(os.environ.get('Q', '74')); PAR = 10
def lis(p, f, n):
    q = f'{R}/{p}_{f}_{n:04d}.png'; i = cv2.imread(q) if os.path.exists(q) else None; return None if i is None else i.astype(np.float32) / 255
def teinte(n): t = float(np.clip((n - 95) / 19, 0, 1)); return np.array((.28, .50, .80), np.float32) * (1 - t) + t
def iris(a, c, n):
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = (x - w / 2), (y - h / 2); d = np.hypot(X, Y); t = np.arctan2(Y, X); rm = np.hypot(w, h) / 2; u = (n - 90) / 18
    r = rm * 1.12 * u ** 1.7 * (1 + .035 * np.sin(2 * t + n * .13) + .03 * np.sin(3 * t - n * .1)) + 1; e = np.clip((d - r) / (rm * .012 + 1.5), -1, 1); k = (.5 - .5 * np.sin(e * np.pi / 2))[..., None]
    z = np.clip(d / r, 0, 1); f = (1 - .30 * z ** 6); C = cv2.remap(c, (w / 2 + X * f).astype(np.float32), (h / 2 + Y * f).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); C = C * teinte(n)
    an = np.exp(-((d - r) / (rm * .022 + 2)) ** 2)[..., None] * np.array((.03, .20, .62), np.float32) * (.55 * (1 - u) + .10); om = 1 - .55 * np.exp(-np.clip(d - r, 0, None) / (rm * .10))[..., None]
    return a * om * (1 - k) + C * k + an
def fini(i, n):
    h, w = i.shape[:2]; p = cv2.resize(i, (w // 4, h // 4), interpolation=cv2.INTER_AREA); l = np.clip((p.max(2, keepdims=True) - .62) / .38, 0, 1) ** 1.5 * p * (.35 if 90 < n < 150 else 1); g = cv2.GaussianBlur(l, (0, 0), w / 4 * .012) * .30 + cv2.GaussianBlur(l, (0, 0), w / 4 * .05) * .22
    i = i + cv2.resize(g, (w, h)) * np.array((.55, .80, 1.), np.float32); i = np.clip(i, 0, 1); m = i.mean(2, keepdims=True); i = m + (i - m) * 1.08; i = np.clip(i, 0, 1); i = i * i * (3 - 2 * i) * .22 + i * .78
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); s = np.clip((n - 140) / 20, 0, 1) if n > 140 else np.clip(1 - n / 40, 0, 1) * .6
    v = np.minimum(np.clip(y / (h * .16), 0, 1), np.clip((h - y) / (h * .16), 0, 1)) * np.minimum(np.clip(x / (w * .10), 0, 1), np.clip((w - x) / (w * .10), 0, 1)); v = (1 - s * (1 - v * v * (3 - 2 * v)) * .9)[..., None]
    return np.clip(np.maximum(i * v, NUIT), 0, 1)
def image(f, n):
    a = lis('A', f, n) if n <= 108 else None; c = lis('C', f, n) if n >= 90 else None
    if 90 < n < 108: i = None if a is None or c is None else iris(a, c, n)
    else: i = a if n <= 90 else None if c is None else c * teinte(n)
    if i is None: return None
    if f == 'haut' and n < 58:  # fond l'arête de la table dans le noir (elle descend avec la caméra)
        e = np.interp(n, (0, 12, 18, 24, 30, 36, 42, 48, 58), (.64, .65, .666, .686, .71, .735, .76, .785, .825)); q = np.clip((np.linspace(0, 1, i.shape[0], dtype=np.float32) - e + .17) / .165, 0, 1); q = q * q * (3 - 2 * q) * np.clip((58 - n) / 10, 0, 1); i = i * (1 - q)[:, None, None]
    ok, b = cv2.imencode('.webp', (fini(i, n) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, Q]); return n, b.tobytes()
if __name__ == '__main__':
    for f in FMTS:
        with ThreadPoolExecutor(3) as ex: D = dict(x for x in ex.map(lambda n: image(f, n), range(N)) if x)
        ordre = sorted(D, key=lambda n: (0 if n % 16 == 0 or n == N - 1 else 1 if n % 8 == 0 else 2 if n % 4 == 0 else 3 if n % 2 == 0 else 4, n)); L = f[0]
        P = [ordre[i:i + PAR] for i in range(0, len(ordre), PAR)]
        for k, l in enumerate(P): json.dump({str(n): base64.b64encode(D[n]).decode() for n in l}, open(f'{SITE}/film/{L}-{k:02d}.json', 'w'))
        if 0 in D: open(f'{SITE}/film/{L}-0.webp', 'wb').write(D[0])
        if 60 in D and f == 'large': open(f'{SITE}/img/cuve.webp', 'wb').write(D[60])
        b = [lis('B', f, n) for n in range(0, 48)]; b = [x for x in b if x is not None]
        if len(b) in (24, 48):
            t = tempfile.mkdtemp(); [cv2.imwrite(f'{t}/{i:03d}.png', fini(x, 0) * 255) for i, x in enumerate(b + b[:2] if len(b) == 24 else b)]; vf = 'minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:vsbmc=1,trim=end_frame=48,setpts=PTS-STARTPTS' if len(b) == 24 else 'null'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(len(b) // 2), '-i', f'{t}/%03d.png', '-vf', vf + ',scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-crf', '21', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', f'{SITE}/film/{L}-boucle.mp4'], check=True)
        e = f'{R}/etiquettes-{f}.json'; et = json.load(open(e)) if os.path.exists(e) else {}
        print(f, len(D), 'images', len(P), 'paquets', round(sum(map(len, D.values())) / 1e6, 1), 'Mo'); json.dump(dict(paquets=len(P), etiquettes={k: v for k, v in et.items() if int(k) >= 204}, boucle=os.path.exists(f'{SITE}/film/{L}-boucle.mp4')), open(f'{SITE}/film/{L}.json', 'w'))
