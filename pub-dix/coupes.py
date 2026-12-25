# morceaux du rendu : sous-images là où ça bouge (flou de mouvement), 1 image quand la page est posée dans le téléphone
import re
C = open('src/contenu.ts').read(); T = {a: float(b) for a, b in re.findall(r'(\w+): (\d+\.?\d*)', re.search(r'T = \{(.*?)\}', C, re.S).group(1))}
AV = [float(x) for x in re.search(r'AV = \[(.*?)\]', open('src/Film.tsx').read()).group(1).split(',')]
M = re.findall(r"\{ id: '(\w+)'", C); B = [(0, 4)]
for i, m in enumerate(M):
    if i: a = T['a_' + m]; B += [(a - AV[i], 16), (a + AV[i], 4)]
    B += [(T['r_' + m] - .02, 12), (T['r_' + m] + .2, 4), (T['t_' + m] - .02, 24), (T['t_' + m] + .5, 1)]
B += [(T['a_mur'] - .36, 12), (T['a_mur'] + .4, 6), (T['a_mur'] + .9, 2), (T['prix'] - .3, 6), (T['prix'] + .9, 2), (T['a_fin'] - .32, 12), (T['a_fin'] + .3, 6), (T['a_fin'] + .7, 2), (T['vide'], 6), (T['vide'] + 1.1, 1), (T['boucle'] - .02, 16)]
print(' '.join(f'{round(a * 60)}:{n}' for a, n in B), f"{round(T['fin'] * 60)}:0")
