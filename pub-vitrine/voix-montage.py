"""Prises retenues → public/voix.wav + voix.json (durées, débuts des quatre mots). À lancer après temps.py : voix-montage.py mesure | pose. Avec /home/user/voix/venv/bin/python"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
D, SR, ICI = '/home/user/voix/cache/arza-vitrine/', 48000, os.path.dirname(os.path.abspath(__file__)) + '/'
PR = json.load(open(ICI + 'prises.json'))   # phrase : [bloc, graine, vitesse, nombre de morceaux]
def lit(b, g, v):
    x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{D}{b}-{g}.wav', '-af', f'highpass=f=75,atempo={v}', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).copy()
    f = np.nonzero(np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')) > .012)[0]; return x[max(0, f[0] - 200):f[-1] + 1500]
def bords(y): n = 480; y = y.copy(); y[:n // 2] *= np.linspace(0, 1, n // 2); y[-n:] *= np.linspace(1, 0, n); return y / np.sqrt((y[np.abs(y) > .02] ** 2).mean()) * .16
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
QU = int(.10 * SR); AV = int(.055 * SR)   # le début des « t » est très faible : on garde 55 ms avant chaque morceau, sans déplacer les mots
Y, M = {}, {}
for n, (b, g, v, k, *_) in PR.items():
    x = lit(b, g, v)
    if k == 1:
        if b == 'V1c':   # « Sur internet… » [la coupure] « t'es la vitrine éteinte. » : le silence est ramené à .16 s
            _, i, j = coupe(x, 2)[0]; x = np.concatenate([bords(x[:i]), np.zeros(int(.16 * SR) - AV, np.float32), bords(x[j - AV:])]); Y[n] = x; M[n] = dict(d=round(len(x) / SR, 3), pause=round(i / SR + .05, 3)); continue
        Y[n] = bords(x); M[n] = dict(d=round(len(x) / SR, 3)); continue
    c = [0] + [z for q in coupe(x, k) for z in q[1:]] + [len(x)]; P = [bords(x[c[2 * i]:c[2 * i + 1]]) for i in range(k)]; Q = [bords(x[max(0, c[2 * i] - (AV if i else 0)):c[2 * i + 1] + (QU if i < k - 1 else 0)]) for i in range(k)]
    for i, (b2, g2) in (PR[n][6] if len(PR[n]) > 6 else {}).items(): x2 = lit(b2, g2, v); c2 = [0] + [z for q in coupe(x2, k) for z in q[1:]] + [len(x2)]; P[int(i)] = bords(x2[c2[2 * int(i)]:c2[2 * int(i) + 1]]); Q[int(i)] = bords(x2[max(0, c2[2 * int(i)] - (AV if int(i) else 0)):c2[2 * int(i) + 1] + (QU if int(i) < k - 1 else 0)])
    t = 0; m = []; ec = .62 if len(PR[n]) < 5 else PR[n][4]
    if True:
        for i, p in enumerate(P): m.append(round(t, 3)); Y[f'{n}.{i}'] = Q[i]; t += max(ec + .25, len(p) / SR + .16)
    M[n] = dict(d=round(m[-1] + len(P[-1]) / SR, 3), m=m, l=[round(len(p) / SR, 2) for p in P])
json.dump(M, open(ICI + 'voix.json', 'w'), indent=0); print(M)
if 'pose' in sys.argv:
    T = json.load(open(ICI + 'temps.json')); p = np.zeros(int(T['fin'] * SR) + SR)
    for n, y in Y.items(): q, _, i = n.partition('.'); a = T['voix'][q] + (M[q]['m'][int(i)] if i else 0); j = int(a * SR) - (AV if i and int(i) else 0); p[j:j + len(y)] += y * (PR[q][5] if len(PR[q]) > 5 else 1) * (1.25 if n == 'V3.0' else 1)
    sf.write(ICI + 'public/voix.wav', p[:int(T['fin'] * SR)], SR); print('voix.wav', T['fin'])
