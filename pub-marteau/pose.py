# Exécuté par temps.py : V = début de chaque phrase, T = instant de chaque geste (secondes)
T = {}
V['B60'] = 0.; V['B61'] = fin('B60') + .13
T['h'] = [.08, .30, .52, .74, fin('B60') + .02]   # « tape le nom de ta boîte » dès la première image, un coup par syllabe forte
V['B80'] = fin('B61') + .15; T['p1'] = V['B80'] - .12
V['B81'] = fin('B80') + .13; T['p2'] = V['B81'] - .09
V['B82'] = fin('B81') + .10; T['toi'] = V['B82'] + .02
V['B83'] = fin('B82') + .26; T['aie'] = V['B83'] - .02; T['pose'] = T['aie'] + .48
V['B90'] = T['pose'] + .15; V['B91'] = fin('B90') + .04; T['rd'] = .27
T['r'] = [V['B90'] + .26 + .40 * k for k in range(3)]; T['neuf'] = T['r'][2] + T['rd'] + .04
V['B92'] = max(fin('B91') + .06, T['neuf'] - .06); T['titre'] = V['B92'] + .02; V['B93'] = T['neuf'] + 1.02; T['dep'] = V['B93'] + .18; T['desc'] = T['dep'] + .40   # le nouveau site reste 1,2 s, la caméra descend sur « combien », les « ???? » sont là sur « coûte »
V['B40'] = fin('B93') + .24
for k in range(1, 5): V[f'B4{k}'] = fin(f'B4{k - 1}') + (.14 if k < 3 else .12)
T['et'] = [V['B40'] + .06, V['B41'] + .06, mot('B42', 'nom')]; T['prix'] = V['B43'] + .04; T['compris'] = V['B44'] + .06
T['retour'] = fin('B44') + .12; V['B50'] = T['retour'] + .30; V['B51'] = fin('B50') + .12
T['f0'] = V['B50'] + .03; T['offre'] = V['B51'] - .06; T['g'] = [mot('B51', 'ton'), mot('B51', 'métier') + .02, mot('B51', 'métier') + .24]
T['boum'] = fin('B51') + .74; T['fin'] = round((T['boum'] + .46) * 30) / 30
