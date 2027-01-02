"""Prises retenues → public/voix.wav + voix.json (durée et début de chaque morceau). voix-montage.py mesure | pose, avec /home/user/voix/venv/bin/python"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
D, SR, ICI = '/home/user/voix/cache/arza-397/', 48000, os.path.dirname(os.path.abspath(__file__)) + '/'
PR = json.load(open(ICI + 'prises.json'))   # phrase : [bloc, graine, vitesse, nombre de morceaux, silences gardés entre eux]
def lit(b, g, v):
    x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{D}{b}-{g}.wav', '-af', f'highpass=f=75,atempo={v}', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).copy()
    f = np.nonzero(np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')) > .012)[0]; return x[max(0, f[0] - 200):f[-1] + 1500]
def bords(y): n = 480; y = y.copy(); y[:n // 2] *= np.linspace(0, 1, n // 2); y[-n:] *= np.linspace(1, 0, n); return y
def coupe(x, n):
    e = np.sqrt(np.convolve(x ** 2, np.ones(1440) / 1440, 'same')); s = e < .16 * e.max(); T = []; i = 0
    while i < len(s):
        if s[i]:
            j = i
            while j < len(s) and s[j]: j += 1
            if i > 4000 and j < len(s) - 4000: T.append((j - i, i, j))
            i = j
        else: i += 1
    return sorted(sorted(T)[-(n - 1):], key=lambda q: q[1])
AV, AP = int(.055 * SR), int(.09 * SR); Y, M = {}, {}
for n, (b, g, v, k, *ec) in PR.items():   # k : nombre de morceaux (coupe automatique) ou liste [début, fin du silence, silence gardé]
    x = lit(b, g, v); x = x / np.sqrt((x[np.abs(x) > .02] ** 2).mean()) * .16
    if k == 1: Y[n] = [(0, bords(x))]; M[n] = dict(d=round(len(x) / SR, 3), m=[0.]); continue
    if isinstance(k, list): q = [(int((z - a) / v * SR), int(a / v * SR), int(z / v * SR)) for a, z, _ in k]; ec = [e for *_, e in k]; k = len(k) + 1
    else: q = coupe(x, k); ec = ec[0]
    c = [0] + [z for p in q for z in p[1:]] + [len(x)]; t = 0; Y[n] = []; m = []
    for i in range(k):
        a, z = c[2 * i], c[2 * i + 1]; av = (AV if n != '-' else int(.12 * SR)) if i else 0; ap = AP if i < k - 1 else 0; Y[n].append((t - av / SR, bords(x[max(0, a - av):z + ap]))); m.append(round(t, 3)); t += (z - a) / SR + (ec[i] if i < k - 1 else 0)
    M[n] = dict(d=round(t, 3), m=m, vrais=[round(p[0] / SR, 2) for p in q])
json.dump(M, open(ICI + 'voix.json', 'w'), indent=0); print(M)
if 'pose' in sys.argv:
    T = json.load(open(ICI + 'temps.json')); p = np.zeros(int(T['fin'] * SR) + SR)
    for n, L in Y.items():
        for i, (a, y) in enumerate(L):
            if n not in T['voix'] and f'{n}{i}' not in T['voix']: continue
            j = max(0, int((T['voix'][n] + a if n in T['voix'] else T['voix'][f'{n}{i}'] - (AV / SR if i else 0)) * SR)); p[j:j + len(y)] += y * (1.12 if n == '-' else 1)
    os.makedirs(ICI + 'public', exist_ok=True); sf.write(ICI + 'public/voix.wav', p[:int(T['fin'] * SR)], SR); print('voix.wav', T['fin'])
