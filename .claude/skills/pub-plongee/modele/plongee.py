"""Une plongée sans coupe d'une image à l'autre : un objet de la scène s'ouvre et devient la scène suivante (d'après pub-mer/film.py).
plongee.py <scenario.json> grille <dossier>            une image quadrillée par scène, pour lire les coordonnées de départ et d'arrivée
plongee.py <scenario.json> planche <jpg>               cinq instants de chaque passage, à regarder avant le rendu
plongee.py <scenario.json> film <mp4> [crf]            le film complet, morceaux en parallèle, repris s'ils existent
scenario.json : { "l": 1080, "h": 1920, "ips": 60, "fin": 6.2, "son": "son.wav", "boucle": true,
  "scenes": [ { "images": "mer/%04d.jpg", "de": 0, "ips": 60 }, { "image": "affiche.jpg", "avance": 0.05 } ],
  "passages": [ { "a": 2.0, "z": 2.55, "A": [540, 1196], "r": 200, "F": [540, 1010], "effet": "miroir" } ],   A, r : l'objet qui s'ouvre ; F : où l'on arrive
  "chocs": [ [0.84, 9] ] }   secousses : [seconde, force en pixels]
effets : trou, miroir, lumiere, surface, tourbillon, loupe, hexagone. Les chemins partent du dossier du scénario."""
import hashlib, json, os, subprocess, sys
from multiprocessing import Pool
import cv2, numpy as np
cv2.setNumThreads(1); SC = json.load(open(sys.argv[1])); DOS = os.path.dirname(os.path.abspath(sys.argv[1])) + '/'
L, H, IPS, S, P = SC.get('l', 1080), SC.get('h', 1920), SC.get('ips', 60), SC['scenes'], SC.get('passages', []); K = H / 1920
born = lambda x, a=0., b=1.: min(b, max(a, x)); dou = lambda x: (lambda u: u * u * (3 - 2 * u))(born(x)); YY, XX = np.mgrid[0:H, 0:L].astype(np.float32); CACHE = {}

def lit(c):
    if c not in CACHE:
        while len(CACHE) > 20: CACHE.pop(next(iter(CACHE)))
        I = cv2.imread(DOS + c)
        if I is None: raise SystemExit(f'image introuvable : {DOS + c}')
        h, l = I.shape[:2]; k = max(L / l, H / h)
        if abs(k - 1) > 1e-3: I = cv2.resize(I, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
        y, x = (I.shape[0] - H) // 2, (I.shape[1] - L) // 2; CACHE[c] = np.ascontiguousarray(I[y:y + H, x:x + L])
    return CACHE[c]
def page(i, t):   # la scène i au temps t (elle vit déjà pendant le passage qui y mène)
    s = S[i % len(S)]; t0 = P[i - 1]['a'] if 0 < i <= len(P) else 0.
    if i >= len(S): t0 = t   # retour à la première image : la boucle
    if 'images' in s:
        n = int(s.get('de', 0) + max(0., t - t0) * s.get('ips', 60)); m = s.get('a')
        if m is None:
            m = n
            while m > s.get('de', 0) and not os.path.exists(DOS + s['images'] % m): m -= 1
        I = lit(s['images'] % min(n, m))
    else: I = lit(s['image'])
    z = 1 + s.get('avance', 0) * dou((t - t0) / 2.5)   # une image fixe n'est jamais tout à fait immobile
    return I if z == 1 else cv2.warpAffine(I, np.float32([[z, 0, L / 2 * (1 - z)], [0, z, H / 2 * (1 - z)]]), (L, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)

def plein(F): return max(np.hypot(F[0] - x, F[1] - y) for x in (0, L) for y in (0, H)) + 30
def allure(u): u = born(u); return u ** 3 * (u * (6 * u - 15) + 10) * .55 + (1 - (1 - u) ** 2.2) * .45 * dou(u * 1.6) if u < 1 else 1.
def etat(p, t):   # le rayon grandit en proportion (jamais en pixels) : c'est ce qui donne l'impression de tomber dedans
    u = born((t - p['a']) / (p['z'] - p['a'])); e = allure(u); Rf = plein(p['F']) * 1.02; r = p['r'] * (Rf / p['r']) ** e; q = e ** 1.6; R1 = p.get('taille', 590.) * K
    return u, e, r / p['r'], r, [p['A'][k] + (p['F'][k] - p['A'][k]) * q for k in (0, 1)], (1 + (R1 / r) ** 4) ** -.25 / (1 + (R1 / Rf) ** 4) ** -.25
def zoom(I, s, A, c, rot=0.):   # le point A de l'image va en c, à l'échelle s
    M = cv2.getRotationMatrix2D((float(A[0]), float(A[1])), rot, s); M[0, 2] += c[0] - A[0]; M[1, 2] += c[1] - A[1]
    if s < .55: k = 2 if s > .27 else 4; I = cv2.resize(I, (L // k, H // k), interpolation=cv2.INTER_AREA); M[:, :2] *= k; M[:, 2] += M[:, :2] @ np.array([.5, .5]) * (1 - 1 / k)
    return cv2.warpAffine(I, M, (L, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
gau = lambda x: np.exp(-x ** 2)[..., None]
def passage(i, t):
    p = P[i]; u, e, g, r, c, s = etat(p, t); f = p.get('effet', 'trou'); O, N = page(i, t), page(i + 1, t); dx, dy = XX - c[0], YY - c[1]; d = np.hypot(dx, dy); tour = f == 'tourbillon'
    if f == 'hexagone': a = np.float32(.35 * (1 - e)); x, y = np.abs(dx * np.cos(a) + dy * np.sin(a)), np.abs(-dx * np.sin(a) + dy * np.cos(a)); d = np.maximum(y, x * .866 + y * .5) / .866
    O = zoom(O, g ** (.8 if tour else 1), p['A'], c, -150 * e if tour else 0).astype(np.float32); N = zoom(N, s, p['F'], c, 240 * (1 - e) ** 2 if tour else 0).astype(np.float32)
    if tour: d = d * (1 + .30 * (1 - e) * ((np.arctan2(dy, dx) / 6.2832 + np.log(d / r + .2) * .6 + 3 * e) % 1 - .5))
    m = np.clip((r - d) / ({'surface': .16, 'lumiere': .42, 'tourbillon': .10, 'miroir': .012}.get(f, .02) * r + 1.2) + .5, 0, 1)[..., None]
    if f == 'miroir':   # il reflète d'abord la scène suivante, un éclat glisse sur le verre
        k = dou((u + .02) / .22); return O * (1 - m * k) + N * m * k + gau((dx * .8 + dy * .6 - r * (3.9 * u - 1.2)) / (.16 * r + 4)) * m * 70 * (1 - e)
    if f == 'lumiere':   # la lampe déborde, puis on voit au travers
        k = 1 - dou((u - .42) / .5); I = O * (1 - m) + (N * (1 - k) + np.float32(p.get('couleur', [190, 236, 255])) * k) * m; return I + (np.float32(p.get('couleur', [126, 215, 255])) - I) * np.clip(np.exp(-(d / (1.35 * r + 10)) ** 1.6)[..., None] * 1.15 * (1 - dou((u - .48) / .5)), 0, 1)
    if f == 'surface':   # on traverse l'eau : liseré d'écume, blanc, puis la suite
        k = 1 - dou((u - .16) / .5); I = O * (1 - m) + (N * (1 - k) + np.float32([255, 252, 246]) * k) * m; return I + (255 - I) * gau((d - r) / (.20 * r + 6)) * .75 * (1 - e ** 3)
    if f == 'loupe':   # une pierre ou une lentille teintée, puis la scène dedans
        r2 = r * dou((u - .16) / .62) ** 1.4 * 1.05; w = np.clip((r2 - d) / (.05 * r2 + 1.5) + .5, 0, 1)[..., None]; q = d / r; b = (.74 + .30 * np.exp(-((q - .62) / .035) ** 2) - .30 * np.exp(-((q - 1) / .10) ** 2))[..., None]; N = N * w + np.float32(p.get('couleur', [38, 14, 205])) * b * (1 - w); return O * (1 - m) + N * m + gau((d - r) / (.035 * r + 2)) * 60 * (1 - e)
    return (O * (1 - m) + N * m) * (1 - .55 * gau((d - r) / (.09 * r + 3)) * (1 - e ** 4))   # l'ombre au bord du creux
def scene(t):
    for i, p in enumerate(P):
        if p['a'] <= t < p['z']: return passage(i, t)
    return page(sum(t >= p['z'] for p in P), t).astype(np.float32)
def sous(t):   # plus ça va vite, plus on calcule de sous-images : le vrai flou de mouvement
    for p in P:
        if p['a'] - .01 <= t < p['z']: q = etat(p, max(p['a'], t)), etat(p, min(p['z'], t + .55 / IPS)); return int(born(1000 * abs(np.log(q[1][2] / q[0][2])) / 6, 1, 15))
    return 1
GR = [np.random.default_rng(i).normal(0, 1, (H // 2, L // 2)).astype(np.float32) for i in range(6)]
def rend(t):
    n = sous(t); I = np.ascontiguousarray(sum(scene(min(t + k / n * .55 / IPS, SC['fin'])) for k in range(n)) / n, np.float32); q = sum(np.exp(-(t - c) * 18) * np.sin((t - c) * 88) * f for c, f in SC.get('chocs', []) if t >= c)
    if abs(q) > .3: I = cv2.warpAffine(I, np.float32([[1.012, 0, q - .006 * L], [0, 1.012, q * .6 - .006 * H]]), (L, H), borderMode=cv2.BORDER_REPLICATE)
    return np.clip(I + cv2.resize(GR[int(t * 30) % 6], (L, H))[..., None] * 1.5, 0, 255).astype(np.uint8)
def morceau(x):
    a, b, o = x
    if os.path.exists(o): return o
    f = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{L}x{H}', '-r', str(IPS), '-i', '-', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-threads', '1', '-pix_fmt', 'yuv420p', o + '.tmp.mp4'], stdin=subprocess.PIPE)
    for n in range(a, b): f.stdin.write(rend(n / IPS).tobytes())
    f.stdin.close(); f.wait(); os.rename(o + '.tmp.mp4', o); return o

if __name__ == '__main__':
    quoi, o = sys.argv[2:4]
    if quoi == 'grille':
        os.makedirs(o, exist_ok=True)
        for i in range(len(S)):
            I = page(i, P[i]['a'] if i < len(P) else SC['fin']).copy()
            for x in range(0, L, 100): cv2.line(I, (x, 0), (x, H), (0, 255, 255), 1); cv2.putText(I, str(x), (x + 3, 22), 0, .7, (0, 0, 255), 2)
            for y in range(0, H, 100): cv2.line(I, (0, y), (L, y), (0, 255, 255), 1); cv2.putText(I, str(y), (3, y - 4), 0, .7, (0, 0, 255), 2)
            cv2.imwrite(f'{o}/scene-{i}.jpg', I)
    elif quoi == 'planche':
        cv2.imwrite(o, np.vstack([np.hstack([cv2.resize(rend(p['a'] + (p['z'] - p['a']) * k), (270, round(270 * H / L)), interpolation=cv2.INTER_AREA) for k in (.02, .3, .5, .7, .97)]) for p in P]), [1, 90])
    else:   # le nom des morceaux contient l'empreinte du scénario : un scénario modifié ne reprend jamais d'anciens morceaux
        d = '/tmp/plongee-' + hashlib.md5(json.dumps(SC).encode()).hexdigest()[:10]; os.makedirs(d, exist_ok=True); n = round(SC['fin'] * IPS); X = [(a, min(n, a + 30), f'{d}/{a:05d}.mp4') for a in range(0, n, 30)]
        with Pool(min(4, os.cpu_count())) as p: R = p.map(morceau, X, 1)
        open(d + '/liste.txt', 'w').write(''.join(f"file '{r}'\n" for r in R)); son = ['-i', DOS + SC['son'], '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k'] if SC.get('son') else []
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', d + '/liste.txt', *son, '-c:v', 'libx264', '-preset', 'slow', '-crf', sys.argv[4] if len(sys.argv) > 4 else '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-t', str(SC['fin']), o]); print(o, n, 'images')
