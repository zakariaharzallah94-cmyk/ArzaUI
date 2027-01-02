# Rend un film au défilement fluide : python3 fluide.py <chocolat|tierce> <rendus> <site> <haut|large> [image|video]
# image : quatre images par pas de deux (RIFE 4.9, licence MIT, processeur, ~2 s chacune, reprend seul) ; video : H.264 à clés rapprochées + index lu par WebCodecs dans la page
import sys, os, json, base64, glob, importlib.util, subprocess, struct, time
import numpy as np, cv2
NOM, R, SITE, FMT = sys.argv[1:5]; QUOI = sys.argv[5] if len(sys.argv) > 5 else 'tout'; ICI = os.path.dirname(os.path.abspath(__file__)); D = os.environ.get('DOS', f'{R}/../fluide-{FMT}'); os.makedirs(D, exist_ok=True); PAS = .5; GOP = int(os.environ.get('GOP', '6'))
def images():
    os.environ['Q'] = '101'; sys.argv = ['x', R, SITE, FMT]; m = importlib.util.spec_from_file_location('film', f'{ICI}/{NOM}-film.py'); f = importlib.util.module_from_spec(m); m.loader.exec_module(f); sys.path.insert(0, '/home/user/pub3d/rife'); import rife
    brute = f.lis; memo = {}; ext = lambda p: sorted(int(os.path.basename(q).split('.')[0][-4:]) for q in glob.glob(f'{R}/{p}_{FMT}_*.*')); NB = {p: ext(p) for p in 'AC'}
    def vraie(p, n):
        if (p, n) not in memo:
            for k in [k for k in memo if k[0] == p and k[1] < n - 4]: del memo[k]
            memo[p, n] = brute(p, FMT, n)
        return memo[p, n]
    def lis(p, _, x):  # interpole les rendus bruts, avant l'iris et l'étalonnage
        a = max((n for n in NB[p] if n <= x), default=NB[p][0]); b = min((n for n in NB[p] if n >= x), default=NB[p][-1]); return vraie(p, a) if a == b else rife.entre(vraie(p, a), vraie(p, b), (x - a) / (b - a))
    f.lis = lis
    def rubis(i):  # centre et hauteur du disque rouge
        m = ((i[..., 2] > .45) & (i[..., 1] < .30) & (i[..., 0] < .38)).astype(np.uint8); n, l, st, c = cv2.connectedComponentsWithStats(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((41, 41), np.uint8))); k = 1 + int(st[1:, 4].argmax()); x, y, w, h, _ = st[k]; return x + w / 2, y + h / 2, h
    def plonge(t, a, c):  # du plan A au plan C : un seul zoom continu, flou de vitesse compris
        (xa, ya, ha), (xc, yc, hc) = rubis(a), rubis(c); S = hc / ha; h, w = a.shape[:2]; o = 0
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); b = 1 - np.clip((np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)) - .55) / .45, 0, 1); b = b * b * (3 - 2 * b); K = 17
        for d in np.linspace(-.12, .12, K):
            u = float(np.clip(t + d, 0, 1)); px, py = xa + (xc - xa) * u, ya + (yc - ya) * u; za, zc = S ** u, S ** (u - 1); M = lambda z, x, y: np.array([[z, 0, px - z * x], [0, z, py - z * y]], np.float32)
            A = cv2.warpAffine(a, M(za, xa, ya), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); C = cv2.warpAffine(c, M(zc, xc, yc), (w, h), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)
            k = np.maximum(cv2.warpAffine(b, M(zc, xc, yc), (w, h)) * (u * u * (3 - 2 * u)), u ** 5)[..., None]; o = o + A * (1 - k) + C * k
        return o / K
    if NOM == 'tierce':
        im = f.image; deb = min(NB['C']); fin = max(NB['A'])
        def image(fm, x):
            if not fin < x < deb: return im(fm, x)
            ok, b = cv2.imencode('.webp', (f.etalonne(plonge((x - fin) / (deb - fin), vraie('A', fin), vraie('C', deb))) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 101]); return x, b.tobytes()
        f.image = image
    for i in map(int, os.environ['SEUL'].split(',')) if 'SEUL' in os.environ else range(int(231 / PAS) + 1):
        q = f'{D}/{i:04d}.webp'
        if os.path.exists(q): continue
        cv2.imwrite(q + '.tmp.webp', cv2.imdecode(np.frombuffer(f.image(FMT, i * PAS)[1], np.uint8), 1), [cv2.IMWRITE_WEBP_QUALITY, 96]); os.replace(q + '.tmp.webp', q)
        if i % 20 == 0: print(NOM, FMT, i, time.strftime('%T'), flush=True)
def video():
    L = FMT[0]; n = next(k for k in range(9999) if not os.path.exists(f'{D}/{k:04d}.webp')); S = f'{SITE}/film/{L}.mp4'
    h, w = cv2.imread(f'{D}/0000.webp').shape[:2]; f = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-framerate', '60', '-i', '-', '-vf', 'scale=out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p', '-c:v', 'libx264', '-preset', os.environ.get('PRE', 'slower'), '-crf', os.environ.get('CRF', '20'), '-bf', '0', '-refs', '2', '-g', str(GOP), '-keyint_min', str(GOP), '-sc_threshold', '0', '-aq-mode', '3',
        '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', S], stdin=subprocess.PIPE)
    for k in range(n): f.stdin.write(cv2.imread(f'{D}/{k:04d}.webp').tobytes())
    f.stdin.close(); assert f.wait() == 0
    P = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_packets', '-show_entries', 'packet=pos,size,flags', '-of', 'json', S], capture_output=True, text=True).stdout)['packets']; b = open(S, 'rb').read(); i = b.index(b'avcC'); c = b[i + 4:i - 4 + struct.unpack('>I', b[i - 4:i])[0]]
    assert len(P) == n and all((k % GOP == 0) == ('K' in p['flags']) for k, p in enumerate(P)); j = f'{SITE}/film/{L}.json'; o = json.load(open(j))
    o['video'] = dict(codec='avc1.' + c[1:4].hex(), desc=base64.b64encode(c).decode(), l=w, h=h, pas=PAS, gop=GOP, taille=len(b), debut=int(P[0]['pos']), s=[int(p['size']) for p in P]); assert all(int(P[k + 1]['pos']) == int(P[k]['pos']) + int(P[k]['size']) for k in range(n - 1)); json.dump(o, open(j, 'w')); print(L, n, 'images', round(len(b) / 1e6, 1), 'Mo', o['video']['codec'])
if QUOI in ('image', 'tout'): images()
if QUOI in ('video', 'tout'): video()
