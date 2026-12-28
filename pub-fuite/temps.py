"""Minutage calé sur les voix : écrit temps.json (secondes). Plans : salon → camion (éclair) → téléphone → matin (le rouge arrive) → fenêtre d'en face → l'adresse sur le camion → téléphone → ton camion → boucle."""
import json, os, random
D = os.path.dirname(os.path.abspath(__file__)) + '/'; V = json.load(open(D + 'voix.json')); r = lambda x: round(x, 3); d = lambda k: round(V[k]['d'], 2) if k == 'F1' else V[k]['d']; m = lambda k, i: V[k]['m'][i]; T = {}; v = {}
v['F1'] = .22; T['zoom'] = r(v['F1'] + m('F1', 1) - .10); T['ploc'] = [.13, r(v['F1'] + m('F1', 2) - .20)]; T['plonge'] = r(T['ploc'][1] - .20)                                  # la goutte est à quelques centimètres de l'eau à l'image 0
T['eclair'] = r(v['F1'] + d('F1') + .02); v['F2'] = T['eclair'] + .22                               # l'éclair montre le camion
T['camion'] = T['eclair']; T['jours'] = [r(v['F2'] + x) for x in (.36, .74, 1.08, 1.42)]       # les jours passent dès « ton camion » : jour, soir, nuit, jour (sans clignoter)
T['tel1'] = r(v['F2'] + m('F2', 2) - .12); T['frappe1'] = r(T['tel1'] + .36); T['cad'] = .070
T['rien'] = r(T['frappe1'] + .070 * 16 + .16); v['C1'] = T['rien'] + .20
v['F3'] = v['C1'] + d('C1') + .14; T['vides'] = [r(v['F3'] + m('F3', i) + .08) for i in (0, 1)]; T['efface'] = r(v['F3'] + m('F3', 2) - .06); T['liste'] = r(T['efface'] + .32); T['defile'] = r(T['liste'] + .22)
v['F4'] = v['F3'] + d('F3') + .16; T['choix'] = r(v['F4'] + .12); T['site2'] = r(T['choix'] + .16); T['photos'] = r(T['site2'] + .40); T['envoyer'] = r(v['F4'] + m('F4', 2) + .10); T['msg'] = r(T['envoyer'] + .16); T['photo'] = r(T['msg'] + .42); T['reponse'] = r(v['F4'] + d('F4') - .06)
v['F5'] = T['reponse'] + 1.11 - 20 / 60; T['matin'] = r(v['F5'] - .10); T['arrive'] = r(v['F5'] + m('F5', 1) - .15); T['gare'] = r(T['arrive'] + 1.0)
v['F6'] = v['F5'] + d('F5') + .22; T['enface'] = r(v['F6'] - .10); T['tasse'] = r(v['F6'] + .92); v['A1'] = v['F6'] + d('F6') + .12 + 2 / 60; T['poing'] = r(v['A1'] - .07)
v['F7'] = v['A1'] + d('A1') + .16; T['adresse'] = r(v['F7'] + m('F7', 1) - .25); T['retour'] = r(v['F7'] - .06)
v['F8'] = v['F7'] + d('F7') + .22; T['tel2'] = r(v['F8'] - .18); T['frappe2'] = r(v['F8'] + .42)
T['oui'] = r(v['F8'] + d('F8') + .16); T['site1'] = r(T['oui'] + .12); v['F9'] = T['site1'] + .22; T['prix'] = r(v['F9'] + m('F9', 1) + .10); T['coches'] = [r(T['site1'] + .30 + .19 * i) for i in range(5)]
v['F10'] = v['F9'] + d('F9') + .56; T['fin3d'] = r(v['F10'] - .50); T['aimant'] = r(T['fin3d'] + .30); T['metiers'] = [r(v['F10'] + m('F10', i) - .13) for i in range(4)]; T['arza'] = r(v['F10'] + m('F10', 3) + .10)
T['noir'] = r(v['F10'] + d('F10') + .85); T['fin'] = round((T['noir'] + .40) * 60) / 60
T['voix'] = {k: r(x) for k, x in v.items()}; json.dump(T, open(D + 'temps.json', 'w'), indent=0); print(json.dumps(T))
