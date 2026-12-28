"""Minutage commun à film.js, gestes.py et son.py → temps.json. Les voix d'abord, les images calées dessus."""
import json, os
ICI = os.path.dirname(os.path.abspath(__file__)) + '/'
J = json.load(open(ICI + 'voix.json')); J.setdefault('S', dict(d=2.6, m=[0, .8, 1.6]))
m = lambda b, i=0: J[b]['m'][i]; d = lambda b: J[b]['d']; r = lambda x: round(x, 3)
T = {}; V = {}
V['H'] = .04; T['mort'] = r(V['H'] + m('H', len(J['H']['m']) - 1) - .06 if len(J['H']['m']) > 1 else .80); T['descend'] = r(max(V['H'] + d('H') - .02, T['mort'] + .34)); T['recul'] = T['descend']
V['N'] = r(T['descend'] + .12); T['compte'] = V['N'] + .12; T['arret'] = r(V['N'] + m('N', 1) - .88); n1 = V['N'] + m('N', 1); T['clacs'] = [r(n1 + x) for x in (-.74, -.52, -.34, -.19, -.08, .01, .08, .14, .19)]
V['C'] = r(max(V['N'] + d('N') + .28, T['clacs'][-1] + .84)); T['monte'] = r(V['C'] - .30); T['tape'] = r(V['C'] + .34); T['glisse'] = r(V['C'] + m('C', 1) + .05); T['pose2'] = r(V['C'] + d('C') + .10)
V['T'] = r(T['pose2'] + .08); T['rates'] = [r(V['T'] + m('T', 1) + .20), r(V['T'] + m('T', 1) + .66)]; T['vol'] = [T['pose2'] - .05, r(V['T'] + m('T', 1) + .05)]; T['allume'] = r(V['T'] + m('T', 2) + .42)
V['S'] = r(max(V['T'] + d('T') + .20, T['allume'] + .42)); T['nom'] = r(V['S'] + .38); T['photos'] = r(V['S'] + m('S', 1) + .12); T['numero'] = r(V['S'] + m('S', 2) + .28)
V['P'] = r(V['S'] + d('S') + .16); T['prix'] = r(V['P'] - .20); T['compris'] = r(V['P'] + m('P', 1))
V['M'] = r(V['P'] + d('P') + .22); T['metiers'] = [r(V['M'] + m('M', i) + .04) for i in range(3)]; T['ecris'] = r(V['M'] + m('M', 3)); T['remonte'] = r(V['M'] + d('M') + .60); T['fin'] = r(T['remonte'] + .85)
T['fin'] = r(round(T['fin'] * 60) / 60); T['voix'] = V; json.dump(T, open(ICI + 'temps.json', 'w'), indent=0); print(json.dumps(T))
