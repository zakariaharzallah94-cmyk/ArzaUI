"""jeu-sons.py <dossier des mp3 bruts BigSoundBank (CC0)> : découpe et prépare les sons -> public/assets/son/son-*.mp3 + son-index.json
Bruts : https://bigsoundbank.com/UPLOAD/mp3/<numéro>.mp3 (licence CC0 1.0, page licenses.html)."""
import sys, json, subprocess, pathlib, numpy as np
from scipy.signal import butter, sosfiltfilt
B = pathlib.Path(sys.argv[1]); O = pathlib.Path(__file__).resolve().parent.parent / 'public/assets/son'; SR = 44100
def lit(n):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', B / f'{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)
def ecrit(nom, x, debit=64):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{debit}k', O / f'son-{nom}.mp3'], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
def filtre(x, f, t): return sosfiltfilt(butter(2, f, t, fs=SR, output='sos'), x)
def env(x, ms=10):
    n = int(SR * ms / 1000); y = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')); return y
def fondu(x, a=.004, b=.05):
    x = x.copy(); na, nb = int(a * SR), int(b * SR); x[:na] *= np.linspace(0, 1, na); x[-nb:] *= np.linspace(1, 0, nb) ** 1.5; return x
def boucle(x, d, fond=1.5):
    """boucle sans couture : la fin se fond dans ce qui précède le début"""
    n, f = int(d * SR), int(fond * SR); y = x[f:f + n].copy(); w = np.sin(np.linspace(0, np.pi / 2, f)); y[-f:] = y[-f:] * np.cos(np.linspace(0, np.pi / 2, f)) + x[:f] * w; return y
def calme(x, d, lo, hi, pas=2.):
    """morceau de d secondes le plus régulier (pas d'oiseau, pas de voiture) dans la bande lo-hi"""
    e = np.log(env(filtre(x, [lo, hi], 'band'), 60)[::441] + 1e-6); n = int(d * 100); best = min(range(0, len(e) - n, int(pas * 100)), key=lambda i: np.percentile(e[i:i + n], 99) - np.percentile(e[i:i + n], 20)); return x[best * 441:best * 441 + int(d * SR)], best / 100
rms = lambda x, v: x * v / np.sqrt((x * x).mean())
pic = lambda x, v: x * v / np.abs(x).max()
I = {}
# fonds en boucle
v, t = calme(filtre(lit('0904'), 90, 'high'), 26, 2200, 7000); print('vent dans les arbres : début', t); ecrit('vent', rms(boucle(sosfiltfilt(butter(6, 5600, 'low', fs=SR, output='sos'), v), 24), .09), 56)  # sans les oiseaux (> 7 kHz)
f, t = calme(lit('0147'), 18, 300, 1500); print('sifflement : début', t); ecrit('siffle', rms(boucle(filtre(f, 160, 'high'), 16), .08), 48)
f = lit('0987'); ecrit('feu', rms(boucle(filtre(f, 110, 'high'), 14), .08), 64)
# planche de sons courts : [début, durée] dans son-court.mp3
P, pos = [], 0
def ajoute(nom, x):
    global pos
    I.setdefault(nom, []).append([round(pos / SR, 4), round(len(x) / SR, 4)]); P.append(x); P.append(np.zeros(int(.12 * SR))); pos += len(x) + int(.12 * SR)
def cris(n, seuil=.12, avant=.03, apres=.35, mini=.15):
    x = filtre(lit(n), 350, 'high'); e = env(x, 20); on = e > seuil * e.max(); i = np.flatnonzero(on); g = np.split(i, np.flatnonzero(np.diff(i) > .45 * SR) + 1)
    return [x[max(0, a[0] - int(avant * SR)):a[-1] + int(apres * SR)] for a in g if (a[-1] - a[0]) / SR > mini]
for n in ('3461', '3462', '3463', '3465'):
    for c in cris(n)[:2]: ajoute('corbeau', pic(fondu(c[:int(2.8 * SR)], .01, .2), .7))
for n in ('1763',): 
    for c in cris(n, .1, .05, .5)[:2]: ajoute('chouette', pic(fondu(c[:int(3.5 * SR)], .02, .3), .6))
def pas(nom, n, combien, duree, mini, coupe):
    x = filtre(lit(n), coupe, 'high'); e = env(x, 12); k = []; w = int(mini * SR)
    for i in np.argsort(-e[::200])[:6000] * 200:
        if all(abs(i - j) > w for j in k) and i > .2 * SR and i < len(x) - duree * SR: k.append(int(i))
        if len(k) > combien * 4: break
    m = np.median([e[j] for j in k]); k = sorted(k, key=lambda j: abs(np.log(e[j] / m)))[:combien]
    for j in sorted(k):
        s = j; 
        while s > j - .09 * SR and e[s] > .12 * e[j]: s -= 50
        ajoute(nom, rms(fondu(x[s:s + int(duree * SR)], .003, .12), .11))
pas('dur', '0514', 8, .30, .35, 70)
pas('herbe', '0854', 7, .38, .45, 120)
pas('gravier', '1117', 7, .34, .4, 120)
pas('feuilles', '0137', 7, .40, .45, 150)
ajoute('cloche', pic(fondu(lit('3446'), .003, 1.2), .8))
ajoute('tambour', pic(fondu(lit('2338'), .001, .4), .9))
x = np.concatenate(P); ecrit('court', np.tanh(x * 1.02), 72)
(O / 'son-index.json').write_text(json.dumps(I, separators=(',', ':')))
print({k: len(v) for k, v in I.items()}, f'{pos / SR:.1f} s'); [print(p.name, p.stat().st_size) for p in sorted(O.glob('son-*'))]
