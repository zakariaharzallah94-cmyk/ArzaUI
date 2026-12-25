# Monte un film au défilement : python3 film10.py <nom> <haut|large> <rendus> <site> [image|video|tout]
# rendus/<fmt>_NNNN.webp (tous les 3 pas) -> images intermédiaires RIFE (quatre fois plus) -> H.264 à clés rapprochées + index lu par film.js
import sys, os, json, glob, base64, struct, subprocess, time
import numpy as np, cv2
NOM, FMT, R, SITE = sys.argv[1:5]; QUOI = sys.argv[5] if len(sys.argv) > 5 else 'tout'; ICI = os.path.dirname(os.path.abspath(__file__)); C = json.load(open(f'{ICI}/films/films.json')).get(NOM, {}); D = f'{R}/flu-{FMT}'; os.makedirs(D, exist_ok=True); GOP = 6
N = sorted({float(os.path.basename(p)[len(FMT) + 1:-5]): p for p in glob.glob(f'{R}/{FMT}_????.webp') + glob.glob(f'{R}/{FMT}_????.??.webp')}.items()); FICH = dict(N); N = [n for n, _ in N]; FIN = N[-1]; PAS = float(C.get('pas', .75)); COUPES = C.get('coupes', []); memo = {}
def ss(a, b, x): u = min(1, max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u)
def brute(n):
    if n not in memo:
        for k in sorted(memo)[:-5]: del memo[k]
        memo[n] = cv2.imread(FICH[n]).astype(np.float32) / 255
    return memo[n]
def lis(x):
    a = max((n for n in N if n <= x + 1e-6), default=N[0]); b = min((n for n in N if n >= x - 1e-6), default=N[-1])
    if a == b: return brute(a)
    import rife; return rife.entre(brute(a), brute(b), (x - a) / (b - a))
def zoom(i, z):
    if z <= 1.0005: return i
    h, w = i.shape[:2]; M = np.array([[z, 0, w / 2 * (1 - z)], [0, z, h / 2 * (1 - z)]], np.float32); return cv2.warpAffine(i, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def image(x):
    for a, b, l, *z in COUPES:  # a : dernière image avant la coupe, b : première après, l : durée du fondu de chaque côté
        if a - l < x < b + l: k = ss(a - l, b + l, x); q = z[0] if z else 0; return zoom(lis(min(x, a)), 1 + q * k) * (1 - k) + zoom(lis(max(x, b)), 1 + q * (1 - k) * (z[1] if len(z) > 1 else 1)) * k
    return lis(x)
def fini(i):  # légère netteté, aucun autre effet
    g = cv2.GaussianBlur(i, (0, 0), 1.1); i = i + (i - g) * float(C.get('net', .35)); l = (i @ np.array([.0722, .7152, .2126], np.float32))[..., None]; return np.clip(l + (i - l) * float(C.get('sat', 1)), 0, 1)
def images():
    sys.path.insert(0, '/home/user/pub3d/rife'); n = int(FIN / PAS + 1e-6) + 1
    for k in range(n):
        q = f'{D}/{k:04d}.webp'
        if os.path.exists(q): continue
        cv2.imwrite(q + '.tmp.webp', (fini(image(min(FIN, k * PAS))) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 95]); os.replace(q + '.tmp.webp', q)
    print('FLU', NOM, FMT, n, time.strftime('%T'), flush=True)
def video():
    F = f'{SITE}/film'; os.makedirs(F, exist_ok=True); l = FMT[0]; n = next(k for k in range(9999) if not os.path.exists(f'{D}/{k:04d}.webp')); S = f'{F}/{l}.mp4'; i0 = cv2.imread(f'{D}/0000.webp'); h, w = i0.shape[:2]; w2 = int(C.get('l', {}).get(FMT, w)); h2 = round(h * w2 / w / 2) * 2
    f = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-framerate', '60', '-i', '-', '-vf', f'scale={w2}:{h2}:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(C.get('crf', 21)), '-bf', '0', '-refs', '2', '-g', str(GOP), '-keyint_min', str(GOP), '-sc_threshold', '0', '-aq-mode', '3', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', S], stdin=subprocess.PIPE)
    for k in range(n): f.stdin.write(cv2.imread(f'{D}/{k:04d}.webp').tobytes())
    f.stdin.close(); assert f.wait() == 0
    P = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_packets', '-show_entries', 'packet=pos,size,flags', '-of', 'json', S], capture_output=True, text=True).stdout)['packets']; b = open(S, 'rb').read(); i = b.index(b'avcC'); c = b[i + 4:i - 4 + struct.unpack('>I', b[i - 4:i])[0]]
    assert len(P) == n and all((k % GOP == 0) == ('K' in p['flags']) for k, p in enumerate(P)) and all(int(P[k + 1]['pos']) == int(P[k]['pos']) + int(P[k]['size']) for k in range(n - 1))
    o = dict(fin=(n - 1) * PAS, video=dict(codec='avc1.' + c[1:4].hex(), desc=base64.b64encode(c).decode(), l=w2, h=h2, pas=PAS, gop=GOP, taille=len(b), debut=int(P[0]['pos']), s=[int(p['size']) for p in P])); q = f'{R}/reperes-{FMT}.json'
    if COUPES: o['coupes'] = [[round(max(0, z[0] - z[2] * .7), 2), round(z[1] + z[2] * .7, 2)] for z in COUPES]  # à l'arrêt, le film ne reste jamais au milieu d'un fondu
    if FMT in C.get('reperes', {}): o['reperes'] = C['reperes'][FMT]
    elif os.path.exists(q): o['reperes'] = json.load(open(q))
    json.dump(o, open(f'{F}/{l}.json', 'w'), separators=(',', ':')); cv2.imwrite(f'{F}/{l}-0.webp', cv2.resize(i0, (w2, h2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82]); print('VIDEO', NOM, l, n, 'images', round(len(b) / 1e6, 1), 'Mo', flush=True)
if QUOI in ('image', 'tout'): images()
if QUOI in ('video', 'tout'): video()
