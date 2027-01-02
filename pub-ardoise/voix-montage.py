"""Prises retenues → voix.json (durée ; m = début de chaque morceau) puis, après temps.py, public/voix.wav. voix-montage.py [pose]. Avec /home/user/voix/venv/bin/python"""
import json, os, sys
import numpy as np, soundfile as sf
S = open('/home/user/ArzaUI/pub-vitrine/voix-montage.py').read(); ICI = os.path.dirname(os.path.abspath(__file__)) + '/'
exec(S[S.index('import json'):S.index('AV = int(')].replace('arza-vitrine', 'arza-ardoise').replace("os.path.dirname(os.path.abspath(__file__)) + '/'", 'ICI'))
AV = int(.055 * SR); Y, M = {}, {}
for n, (b, g, v, k, ec) in PR.items():   # phrase : [bloc, graine, vitesse, nombre de morceaux, silence entre deux morceaux]
    x = lit(b, g, v); c = [0] + [z for q in (coupe(x, k) if k > 1 else []) for z in q[1:]] + [len(x)]; y = np.zeros(0, np.float32); m = []
    for i in range(k):
        p = bords(x[max(0, c[2 * i] - (AV if i else 0)):c[2 * i + 1] + (min(int(.09 * SR), max(0, c[2 * i + 2] - c[2 * i + 1] - AV)) if i < k - 1 else 0)])
        if i: y = np.concatenate([y, np.zeros(max(0, int(ec * SR) - AV), np.float32)]); m.append(round((len(y) + AV) / SR, 3))
        else: m.append(0.)
        y = np.concatenate([y, p])
    Y[n] = y; M[n] = dict(d=round(len(y) / SR, 3), m=m)
json.dump(M, open(ICI + 'voix.json', 'w'), indent=0); print(M)
if 'pose' in sys.argv:
    T = json.load(open(ICI + 'temps.json')); p = np.zeros(int(T['fin'] * SR) + SR)
    for n, y in Y.items(): j = int(T['voix'][n] * SR); p[j:j + len(y)] += y
    sf.write(ICI + 'public/voix.wav', p[:int(T['fin'] * SR)], SR); print('voix.wav', T['fin'])
