# morceaux du rendu : sous-images là où ça bouge (flou de mouvement), 1 image quand la page est posée dans le téléphone
import re
C = open('src/contenu.ts').read(); T = {a: float(b) for a, b in re.findall(r'(\w+): (\d+\.?\d*)', re.search(r'T = \{(.*?)\}', C, re.S).group(1))}
AV = [float(x) for x in re.search(r'AV = \[(.*?)\]', open('src/Film.tsx').read()).group(1).split(',')]
M = re.findall(r"\{ id: '(\w+)'", C); B = [(0, 4)]
for i, m in enumerate(M):
    if i: a = T['a_' + m]; B += [(a - AV[i], 6), (a + AV[i], 4)]
    B += [(T['t_' + m] - .02, 10), (T['t_' + m] + .5, 1)]
B += [(T['a_mur'] - .36, 6), (T['a_mur'] + .9, 2), (T['a_fin'] - .32, 5), (T['a_fin'] + .9, 1), (T['boucle'] - .02, 6)]
print(' '.join(f'{round(a * 60)}:{n}' for a, n in B), f"{round(T['fin'] * 60)}:0")
