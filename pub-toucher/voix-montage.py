"""Prises retenues → voix.json (durée ; geste / second = début de la deuxième moitié de la phrase) puis, après temps.py, public/voix.wav. voix-montage.py [pose]. Avec /home/user/voix/venv/bin/python"""
import json, os, re, sys
import numpy as np, soundfile as sf
S = open('/home/user/ArzaUI/pub-vitrine/voix-montage.py').read(); ICI = os.path.dirname(os.path.abspath(__file__)) + '/'
exec(S[S.index('import json'):S.index('Y, M = {}, {}')].replace('arza-vitrine', 'arza-toucher').replace("os.path.dirname(os.path.abspath(__file__)) + '/'", 'ICI'))
Y, M = {}, {}; AVANCE = .14
for n, (b, g, v, ec) in PR.items():   # phrase : [bloc, graine, vitesse, silence gardé entre les deux moitiés (null = phrase d'un seul élan, .62 de sa durée)]
    x = lit(b, g, v)
    if isinstance(ec, list):   # trois morceaux : « Ton site ? » « Mille euros, » « tout compris. »
        AV = int(.055 * SR); c = [0] + [z for q in coupe(x, 3) for z in q[1:]] + [len(x)]; y = bords(x[:c[1]]); m = []
        # « site » y sortait à l'anglaise : « Ton site » vient de la pub « La vitrine éteinte » (même voix), jusqu'au « t » final ; il part AVANCE plus tôt, « mille euros » ne bouge pas
        q = lit('V5', 42, 1.12); q = np.pad(q, (int(.012 * SR), 0))[:int(.64 * SR)]; q = bords(q); y = np.concatenate([q, np.zeros(max(0, len(y) + int(ec[0] * SR) + int(AVANCE * SR) - len(q) - 0), np.float32)]); ec = [0, ec[1]]
        y = y[:len(y) - AV]
        for i, g_ in zip((1, 2), ec): y = np.concatenate([y, np.zeros(max(0, int(g_ * SR) - AV), np.float32)]); m.append(round((len(y) + AV) / SR - AVANCE, 3)); y = np.concatenate([y, bords(x[c[2 * i] - AV:c[2 * i + 1]])])
        Y[n] = y; M[n] = dict(d=round(len(y) / SR - AVANCE, 3), prix=m[0], compris=m[1]); continue
    if ec is None: Y[n] = bords(x); d = len(x) / SR; M[n] = dict(d=round(d, 3), second=round(d * .60, 3)); continue
    _, i, j = coupe(x, 2)[0]; AV = int(.055 * SR); a, c = bords(x[:i]), bords(x[j - AV:]); Y[n] = np.concatenate([a, np.zeros(int(ec * SR) - AV, np.float32), c]); q = len(a) / SR + ec; M[n] = dict(d=round(len(Y[n]) / SR, 3), second=round(q, 3), geste=round(q + .12, 3))
json.dump(M, open(ICI + 'voix.json', 'w'), indent=0); print(M)
if 'pose' in sys.argv:
    T = json.load(open(ICI + 'temps.json')); p = np.zeros(int(T['fin'] * SR) + SR)
    for n, y in Y.items(): j = int((T['voix'][n] - (AVANCE if n == 'W5' else 0)) * SR); p[j:j + len(y)] += y
    sf.write(ICI + 'public/voix.wav', p[:int(T['fin'] * SR)], SR); print('voix.wav', T['fin'])
