"""Minutage de la pub « L'ardoise », calé sur les voix (voix.json) → temps.json (secondes)"""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
V = json.load(open(D + 'voix.json')) if os.path.exists(D + 'voix.json') else dict(W1=dict(d=2.3, m=[0, .62, 1.35]), W2=dict(d=1.15, m=[0]), W3=dict(d=2.4, m=[0, .62, 1.24, 1.82]), W4=dict(d=2.0, m=[0, 1.06]), W5=dict(d=2.2, m=[0, .72, 1.40]), W6=dict(d=2.0, m=[0, .95]))
q = lambda x: round(round(x * 60) / 60, 4); d = lambda k: V[k]['d']; m = lambda k, i: V[k]['m'][i]; T = {}; v = {}
T['choc'] = q(.10); v['W1'] = .20
v['W2'] = v['W1'] + d('W1') + .10; T['rond'] = [q(v['W1'] + m('W1', 2) + .02), q(v['W1'] + m('W1', 2) + .46)]; T['toque'] = q(v['W2'] + .04)
v['W3'] = v['W2'] + d('W2') + .10; v['W4'] = v['W3'] + d('W3') + .14
T['pose'] = [q(v['W3'] + m('W3', i) + .10) for i in range(4)] + [q(v['W4'] + m('W4', i) + .10) for i in range(2)]   # chaque ardoise claque sur son mot
T['ecrit'] = T['pose'][:4]; T['pose'][:4] = [q(x) for x in (.72, 1.26, T['toque'] + .40, T['toque'] + .92)]; T['ecrit'] = [q(x - .10) for x in T['ecrit']]; T['pose'][5] = q(T['pose'][5] - .42); T['point'] = q(T['pose'][4] + .16); f4 = v['W4'] + d('W4')
T['reste'] = q(T['pose'][5] + .34); T['leve'] = q(T['reste'] + .10); T['vague'] = q(T['reste'] + .42); T['net'] = q(T['vague'] + .62); T['anime'] = q(T['net'] + .04)
v['W5'] = max(T['net'] + 1.12, f4 + .25); T['choc2'] = q(v['W5'] + m('W5', 0) + .06); T['prix'] = q(v['W5'] + m('W5', 1) - .03); T['compris'] = q(v['W5'] + m('W5', 2) - .02)
v['W6'] = v['W5'] + d('W5') + .24; T['tourne'] = q(v['W6'] - .10); T['metier'] = q(v['W6'] + m('W6', 3) - .04)
T['fin'] = q(v['W6'] + d('W6') + 1.30); T['metiers'] = [q(v['W6'] + m('W6', i) - .05) for i in (1, 2, 3)]; T['glisse'] = q(T['fin'] - 1.02); T['saute'] = q(T['fin'] - .42); T['barre'] = [q(T['fin'] - .50), .022]   # l'adresse se retape dans la barre pendant que le toit glisse : elle est entière dès la première image
T['voix'] = {k: round(x, 3) for k, x in v.items()}; json.dump(T, open(D + 'temps.json', 'w'), indent=0); print(T, round(T['fin'] * 60))
