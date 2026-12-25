# Pub « Le prix rayé » : plans 3D calés sur src/crayon.json → src/plans-crayon.json, puis public/crayon/*.mp4 (30 i/s, images intermédiaires RIFE).
# python3 scene3d/rendu-crayon.py plans | rendre [V1 …] | video [V1 …]
import json, math, os, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = '/home/user/pub3d/crayon/seq'; IPS = 15
D = json.load(open(f'{R}/src/crayon.json')); L = D['lignes']; app, prix, carton = L[8]['a'] - 14, L[11]['a'] - 22, L[12]['a'] - 14
bornes = [('V1', 0, app), ('V2', prix, carton)]; json.dump(dict(app=app, prix=prix, carton=carton), open(f'{R}/src/plans-crayon.json', 'w'))
mode, choix = sys.argv[1], sys.argv[2:]
for n, a, b in bornes:
    if choix and n not in choix: continue
    nb = math.ceil((b - a) / 60 * IPS) + 2
    if mode == 'plans': print(n, a, b, f'{(b - a) / 60:.2f} s', nb, 'images')
    if mode == 'rendre': subprocess.run(['blender', '-b', '--factory-startup', '-P', f'{R}/scene3d/crayon.py', '--', '--plan', n, '--duree', f'{(b - a) / 60:.4f}', '--ips', str(IPS), '--echelle', '0.667', '--ech', '9', '--sortie', S, '--reprise'], check=True)
    if mode == 'video':
        sys.path.insert(0, '/home/user/pub3d/rife'); import rife, cv2, numpy as np
        os.makedirs(f'{R}/public/crayon', exist_ok=True); lis = lambda k: cv2.imread(f'{S}/{n}_{k:04d}.jpg').astype(np.float32) / 255; h, w = lis(0).shape[:2]
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '30', '-i', '-', '-vf', 'eq=contrast=1.07:saturation=1.12:gamma=1.03,scale=1080:1920:flags=lanczos,unsharp=5:5:0.45', '-c:v', 'libx264', '-crf', '13', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{R}/public/crayon/{n}.mp4'], stdin=subprocess.PIPE)
        x = lis(0); o = lambda i: p.stdin.write((np.clip(i, 0, 1) * 255 + .5).astype(np.uint8).tobytes())
        for k in range(nb - 1): y = lis(k + 1); o(x); m = f'{S}/{n}_{k:04d}m.jpg'; os.path.exists(m) or cv2.imwrite(m, np.clip(rife.entre(x, y, .5), 0, 1) * 255, [cv2.IMWRITE_JPEG_QUALITY, 96]); o(cv2.imread(m).astype(np.float32) / 255); x = y
        o(x); p.stdin.close(); p.wait(); print(n, 'ok', flush=True)
