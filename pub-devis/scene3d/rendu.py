# Plans 3D calés sur src/soiree.json → src/plans.json, puis rendu à 15 i/s et fluidification à 60 i/s.
# python3 scene3d/rendu.py plans | rendre [n° de lot] | video
import json, math, os, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = '/home/user/pub3d/seq'; IPS = 15; PAS = 60 // IPS
D = json.load(open(f'{R}/src/soiree.json')); L = D['lignes']
allume, tel, fin3d = 20, L[5]['a'] - 24, L[9]['a'] - 10
coupe, carton = L[10]['b'] + 14, L[11]['a'] - 14
bornes = [('P1', 0, L[2]['a'] - 6), ('P2', L[2]['a'] - 6, L[3]['a'] - 6), ('P3', L[3]['a'] - 6, L[4]['a'] - 6), ('P4', L[4]['a'] - 6, tel), ('P6', fin3d, carton)]
OPT = {'P1': ['--allume', str(allume // PAS)], 'P6': ['--heure', 'h2249', '--ecran', 'fini', '--lum', '1.3', '--coupe', str((coupe - fin3d) // PAS)]}
plans = [('P1a', 0, allume)] + [('P1b' if n == 'P1' else n, allume if n == 'P1' else a, b) for n, a, b in bornes[:-1]] + [('P6a', fin3d, coupe), ('P6b', coupe, carton)]
json.dump({'allume': allume, 'tel': tel, 'fin3d': fin3d, 'coupe': coupe, 'carton': carton, 'plans': [dict(nom=n, a=a, b=b) for n, a, b in plans]}, open(f'{R}/src/plans.json', 'w'), indent=1)
nb = lambda a, b: math.ceil((b - a) / PAS) + 2
mode = sys.argv[1]
if mode == 'plans':
    for n, a, b in bornes: print(n, a, b, f'{(b - a) / 60:.2f} s', nb(a, b), 'images')
    print('total', D['duree'] / 60, 's ;', sum(nb(a, b) for _, a, b in bornes), 'images')
elif mode == 'rendre':
    for n, a, b in bornes:
        if len(sys.argv) > 2 and n not in sys.argv[2:]: continue
        t = nb(a, b)
        subprocess.run(['blender', '-b', '--factory-startup', '-P', f'{R}/scene3d/scene.py', '--', '--plan', n, '--images', f'0-{t - 1}', '--total', str(t), '--echelle', '0.667' if n == 'P1' else '0.6', '--ech', '12', '--sortie', S, '--reprise', *OPT.get(n, [])], check=True)
elif mode == 'video':
    os.makedirs(f'{R}/public/nuit', exist_ok=True)
    for nom, a, b in plans:
        n = nom[:2]; a0 = next(x[1] for x in bornes if x[0] == n); d = (a - a0) // PAS; dern = (b - a0) // PAS if nom in ('P1a', 'P6a') else 9999
        nbi = min(dern - d, len([x for x in os.listdir(S) if x.startswith(n + '_')]) - d)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(IPS), '-start_number', str(d), '-i', f'{S}/{n}_%04d.png', '-frames:v', str(b - a), '-vf',
                        f'trim=end_frame={nbi},tpad=stop_mode=clone:stop_duration=0.4,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,scale=1080:1920:flags=lanczos,unsharp=5:5:0.5', '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{R}/public/nuit/{nom}.mp4'], check=True)
        print(nom, b - a)
