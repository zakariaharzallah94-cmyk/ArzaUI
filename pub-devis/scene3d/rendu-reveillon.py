# Pub « La place vide » : plans 3D calés sur src/reveillon.json → src/plans-reveillon.json, puis public/reveillon/*.mp4 à 60 i/s.
# python3 scene3d/rendu-reveillon.py plans | rendre [V1 …] | video [V1 …]
import json, math, os, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = '/home/user/pub3d/seqr'
D = json.load(open(f'{R}/src/reveillon.json')); L = D['lignes']
quand = lambda i, m: L[i]['a'] + (L[i]['b'] - L[i]['a']) * L[i]['texte'].index(m) / len(L[i]['texte'])
tel, fin3d, carton = L[5]['a'] - 24, L[9]['a'] - 10, L[11]['a'] - 14
bornes = [('V1', 0, L[2]['a'] - 6), ('V2', L[2]['a'] - 6, L[4]['a'] - 6), ('V4', L[4]['a'] - 6, tel), ('V5', fin3d, carton)]
IPS = dict.fromkeys(['V1', 'V2', 'V4', 'V5'], 15)
s = lambda n, i: f"{(n - dict((x[0], x[1]) for x in bornes)[i]) / 60:.3f}"
OPT = {'V2': ['--m2', s(quand(2, 'Ils sont') - 4, 'V2'), '--m3', s(quand(2, "Ils m'att") + 16, 'V2')]}
json.dump({'tel': tel, 'fin3d': fin3d, 'carton': carton, 'plans': [dict(nom=n, a=a, b=b) for n, a, b in bornes]}, open(f'{R}/src/plans-reveillon.json', 'w'), indent=1)
mode, choix = sys.argv[1], sys.argv[2:]
for n, a, b in bornes:
    if choix and n not in choix: continue
    nb = math.ceil((b - a) / 60 * IPS[n]) + 2
    if mode == 'plans': print(n, a, b, f'{(b - a) / 60:.2f} s', nb, 'images')
    if mode == 'rendre':
        subprocess.run(['blender', '-b', '--factory-startup', '-P', f'{R}/scene3d/reveillon.py', '--', '--plan', n, '--duree', f'{(b - a) / 60:.4f}', '--ips', str(IPS[n]), '--echelle', '0.667', '--ech', '12', '--sortie', S, '--reprise', *OPT.get(n, [])], check=True)
    if mode == 'video':
        os.makedirs(f'{R}/public/reveillon', exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(IPS[n]), '-i', f'{S}/{n}_%04d.png', '-frames:v', str(b - a), '-vf', 'tpad=stop_mode=clone:stop_duration=0.3,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,eq=contrast=1.06:saturation=1.16,colorbalance=rm=0.02:bm=-0.02,scale=1080:1920:flags=lanczos,unsharp=5:5:0.5', '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{R}/public/reveillon/{n}.mp4'], check=True); print(n, b - a, flush=True)
