# Plans 3D calés sur src/habitacle.json → src/plans.json, rendu à 15 i/s (A1 : 30), fluidité à 60 i/s.
# python3 scene3d/rendu.py plans | rendre [A1 …] | video [A1 …]
import json, math, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = '/home/user/pub3d/seqh'
D = json.load(open(f'{R}/src/habitacle.json')); L = D['lignes']
quand = lambda i, m: round(L[i]['a'] + (L[i]['b'] - L[i]['a']) * L[i]['texte'].index(m) / len(L[i]['texte']))
debuts = [('A1', 0), ('A4', L[1]['a'] - 10), ('A2', L[3]['a'] - 12), ('A3', L[4]['a'] - 10), ('B1', L[5]['a'] - 14), ('B2', quand(5, 'Ça') - 6), ('B7', L[6]['a'] - 14), ('B3', L[7]['a'] - 34), ('B4', quand(7, 'téléphone') - 6), ('B5', L[8]['a'] - 12), ('B6', L[9]['a'] - 12), ('B8', L[10]['a'] - 14), ('STUDIO', L[11]['a'] - 12)]
bornes = [(n, a, (debuts + [('', D['duree'])])[i + 1][1]) for i, (n, a) in enumerate(debuts)]
frein = L[9]['b'] + 22  # coup de frein du plan B6
OMBRES = {n: "curves=all='0/0 0.05/0.11 0.12/0.22 0.30/0.40 0.65/0.70 1/1'," for n in ('B1', 'B2')}  # poche sombre : on ouvre les ombres
IPS = {'A1': 30, 'A4': 10, 'A2': 12, 'A3': 10, 'B7': 24, 'B5': 10, 'B8': 10, 'STUDIO': 10}; OPT = {'B6': ['--frein', f"{(frein - dict(debuts)['B6']) / 60:.3f}"]}
json.dump({'frein': frein, 'plans': [dict(nom=n, a=a, b=b) for n, a, b in bornes]}, open(f'{R}/src/plans.json', 'w'), indent=1)
mode, choix = sys.argv[1], sys.argv[2:]
bornes = [x for x in bornes if not choix or x[0] in choix]
if mode == 'plans':
    for n, a, b in bornes: print(n, a, b, f'{(b - a) / 60:.2f} s', math.ceil((b - a) / 60 * IPS.get(n, 15)) + 2)
    print(sum(math.ceil((b - a) / 60 * IPS.get(n, 15)) + 2 for n, a, b in bornes), 'images')
elif mode == 'rendre':
    for n, a, b in bornes:
        subprocess.run(['blender', '-b', '--factory-startup', '-P', f'{R}/scene3d/scene.py', '--', '--plan', n, '--duree', f'{(b - a) / 60:.4f}', '--ips', str(IPS.get(n, 15)), '--echelle', '0.52', '--ech', '9', '--sortie', S, '--reprise', *OPT.get(n, [])], check=True)
elif mode == 'video':
    os.makedirs(f'{R}/public/nuit', exist_ok=True)

    def un(x):
        n, a, b = x
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(IPS.get(n, 15)), '-i', f'{S}/{n}_%04d.png', '-frames:v', str(b - a), '-vf', OMBRES.get(n, '') + 'tpad=stop_mode=clone:stop_duration=0.3,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,scale=1080:1920:flags=lanczos,unsharp=5:5:0.5', '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{R}/public/nuit/{n}.mp4'], check=True); print(n, b - a, flush=True)
    with ThreadPoolExecutor(2) as ex: list(ex.map(un, bornes))
