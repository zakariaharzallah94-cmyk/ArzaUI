"""Voix retenues (voix.json) → temps.json : départ de chaque phrase et instant de chaque geste. Tout le reste (3D, son) lit ce fichier."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
EST = dict(H=(2.1, [0, 1.0]), T1=(2.6, [0, .45, 1.9]), R1=(.8, [0, .35]), T2=(2.2, [0, .5, 1.2]), R2=(1.1, [0]), T3=(3., [0, .5, 1.7, 2.1]), R3=(1., [0]), T4=(2.5, [0, .5, 1.8]), R4=(.8, [0]), S1=(1.9, [0, 1.1]), S2=(2.8, [0, .5, 1.6]), E=(3., [0, .9, 2.0]))
V = json.load(open(D + 'voix.json')) if os.path.exists(D + 'voix.json') else {k: dict(d=a, m=b) for k, (a, b) in EST.items()}
r = lambda x: round(x, 3); v, T, t = {}, {}, .16
for k, g in (('H', .10), ('T1', .10), ('R1', .14), ('T2', .10), ('R2', .14), ('T3', .10), ('R3', .14), ('T4', .22), ('R4', .22), ('S1', .16), ('S2', .14), ('E', .62)): v[k] = r(t); t += V[k]['d'] + g
m = lambda k, i: r(v[k] + V[k]['m'][i])
T['voix'] = v; T['choc'] = .14; T['t'] = [r(v[f'T{i}'] - .06) for i in (1, 2, 3, 4)]; T['croix'] = [r(v['R1'] + V['R1']['m'][-1] + .05)] + [r(v[f'R{i}'] + .25) for i in (2, 3, 4)]
T['tape'] = m('T1', 1); T['sors'] = m('T1', 2); T['ouvre'] = m('T2', 1); T['zoom'] = m('T2', 2); T['adresse'] = m('T3', 1); T['cadenas'] = m('T3', 3); T['appuie'] = m('T4', 1); T['sonne'] = m('T4', 2); T['chute'] = r(v['R4'] + .05)
T['bon'] = v['S1']; T['touche'] = m('S1', 1); T['sinon'] = r(v['S2'] - .03); T['neuf'] = m('S2', 1); T['prix'] = m('S2', 2); T['offre'] = r(T['prix'] + .55); T['liste'] = r(v['E'] - .05); T['score'] = m('E', 1); T['com'] = m('E', 2); T['fin'] = r(t)
json.dump(T, open(D + 'temps.json', 'w'), indent=0); print(json.dumps(T))
