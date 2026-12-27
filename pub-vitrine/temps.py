"""Minutage de la pub, calé sur les voix : écrit temps.json (secondes). Les quatre « clac » tombent juste avant chaque mot."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'; V = json.load(open(D + 'voix.json')) if os.path.exists(D + 'voix.json') else dict(V1=dict(d=1.9), V2=dict(d=.9), V3=dict(d=3.6, m=[.0, 1.0, 1.95, 2.8]), V4=dict(d=.8), V5=dict(d=1.7), V6=dict(d=1.35), V7=dict(d=1.5))
d = lambda k: V[k]['d']; r = lambda x: round(x, 3); T = {}
v = {'V1': .10}; v['V3'] = v['V1'] + d('V1') + .32; m = [v['V3'] + x for x in V['V3']['m']]
for i in range(4): T[f'c{i + 1}'] = r(m[i] - .13)
v['V4'] = v['V3'] + d('V3') + .42; v['V5'] = v['V4'] + d('V4') + .40; v['V6'] = v['V5'] + d('V5') + .55; v['V7'] = v['V6'] + d('V6') + .55
T['tab'] = r(v['V3'] - .62); T['tabfin'] = r(v['V3'] + d('V3') + .12); T['tel'] = r(v['V5'] + .30); T['telfin'] = r(v['V6'] - .36); T['prix'] = r(v['V6'] - .02); T['doigt'] = r(T['tel'] + .98); T['signe'] = r(v['V7'] + .10)
T['coupure'] = .20; T['noir'] = r(v['V7'] + d('V7') + .62); T['fin'] = round((T['noir'] + .42) * 60) / 60
T['def'] = [[T['tel'] + .34, T['tel'] + .68, T['telfin'] - .16, T['telfin'] + .06], [0, 1240, 1300, 0]]
T['textes'] = [['t0', -1, T['c1']], ['t2', T['c1'] + .05, T['c2']], ['t3', T['c2'] + .05, T['c3']], ['t4', T['c3'] + .05, T['c4']], ['t5', T['c4'] + .05, T['tabfin'] + .1], ['t6', r(v['V4'] - .03), T['tel'] + .1], *[[n, r(T['prix'] + a), r(v['V7'] - .05)] for n, a in (('t7', .22), ('t71', .62), ('t72', .92), ('t73', 1.22))], *[[n, r(v['V7'] + a), r(v['V7'] + b)] for n, a, b in (('t8', -.02, 1.02), ('t81', 1.02, 1.26), ('t82', 1.26, 1.50), ('t83', 1.50, 1.74))], ['t8', r(v['V7'] + 1.74), T['noir']], ['t0', T['noir'] + .10, 99]]
T['pas'] = 1.21; T['passants'] = [[0, -.9, 2.4, 2.33, 1.42, 6.3, -1, None], [3, r(v['V4'] - 1.25), r(T['tel'] + .9), 2.75, 1.45, 7.3, -1, 1.15], [0, r(T['fin'] - .9), 99, 2.33, 1.42, 6.3, -1, None]]
T['cam'] = [[0, T['tab'], T['c4'], v['V4'], T['tel'], T['telfin'] + .4, T['noir'] - .8, T['fin'] - .02, T['fin'] + 1], [.50, .62, 1.18, 1.40, 1.50, 1.45, 1.20, .50, .50], [80, 80, 60, 60, 60, 70, 80, 80, 80]]
T['ardoise'] = [[72, 529], [152, 528], [153.5, 646], [72, 648]]
T['voix'] = {k: r(x) for k, x in v.items()}; json.dump(T, open(D + 'temps.json', 'w'), indent=0); print(T['fin'], T['voix'], {k: T[k] for k in ('tab', 'c1', 'c2', 'c3', 'c4', 'tabfin', 'tel', 'telfin', 'prix', 'noir')})
