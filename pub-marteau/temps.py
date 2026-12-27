"""Voix → minutage : découpe les prises retenues mot à mot, pose les phrases, en déduit l'instant de chaque geste. → src/temps.json + public/voix.wav. À lancer avec /home/user/voix/venv/bin/python"""
import json, os, subprocess
import numpy as np, soundfile as sf
D, SR, ICI = '/home/user/voix/cache/arza-marteau/', 48000, os.path.dirname(os.path.abspath(__file__)) + '/'
PRISES = json.load(open(ICI + 'prises.json'))   # bloc : [graine, vitesse, [premier mot de chaque morceau]]
M = {}
for B, (g, v, tete) in PRISES.items():
    x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{D}{B}-{g}.wav', '-af', 'highpass=f=75', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).copy()
    w = json.load(open(f'{D}{B}-{g}.json'))['mots']; e = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, 'same')); idx = []
    for q in tete: idx.append(next(i for i, m in enumerate(w) if i > (idx[-1] if idx else -1) and m[0].lower().startswith(q)))
    cr = [0 if not idx[0] else int((w[idx[0]][1] - .05) * SR)]
    for i in idx[1:]: a, b = int((w[i - 1][2] + .02) * SR), int((w[i][1] + .10) * SR); b = max(b, a + 4000); cr.append(a + int(np.argmin(np.convolve(e, np.ones(2880) / 2880, 'same')[a:b])))
    cr.append(len(x))
    for k, (i, a, b) in enumerate(zip(idx, cr, cr[1:])):
        y = x[a:b]; f = np.nonzero(np.sqrt(np.convolve(y ** 2, np.ones(480) / 480, 'same')) > .012)[0]; d0, d1 = max(0, f[0] - 200), min(len(y), f[-1] + 1500); y = y[d0:d1]
        y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={v}', '-f', 'f32le', '-'], input=y.tobytes(), capture_output=True).stdout, np.float32).copy(); n = 480; y[:n // 2] *= np.linspace(0, 1, n // 2); y[-n:] *= np.linspace(1, 0, n)
        fin = idx[k + 1] if k + 1 < len(idx) else len(w); M[f'{B}{k}'] = dict(y=y, L=len(y) / SR, mots=[(m[0].lower(), round(max(0, m[1] - (a + d0) / SR) / v, 3)) for m in w[i:fin]])
V, mot = {}, lambda n, q: V[n] + next(t for m, t in M[n]['mots'] if m.startswith(q)); fin = lambda n: V[n] + M[n]['L']
exec(open(ICI + 'pose.py').read())
piste = np.zeros(int((T['fin'] + .5) * SR))
for n, a in V.items(): y = M[n]['y']; niv = np.sqrt((y[np.abs(y) > .02] ** 2).mean()); i = int(a * SR); piste[i:i + len(y)] += y * .16 / niv * {'B80': 1.4, 'B81': 1.4, 'B90': 1.2, 'B91': 1.1}.get(n, 1)
piste = piste[:int(T['fin'] * SR)]; sf.write(ICI + 'public/voix.wav', piste, SR); json.dump(dict({k: ([round(float(x), 3) for x in v] if isinstance(v, list) else round(float(v), 3)) for k, v in T.items()}), open(ICI + 'src/temps.json', 'w'), indent=1)
json.dump({n: [round(V[n], 3), round(fin(n), 3), ' '.join(m for m, _ in M[n]['mots'])] for n in V}, open(ICI + 'src/voix.json', 'w'), indent=1, ensure_ascii=False); print(open(ICI + 'src/temps.json').read()); print({n: (round(V[n], 2), round(fin(n), 2)) for n in V})
