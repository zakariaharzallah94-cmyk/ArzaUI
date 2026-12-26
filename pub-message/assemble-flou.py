"""assemble-flou.py <sortie.mp4> a:b a:b… : remplace dans out/s/v.mp4 les images a..b par la moyenne des sous-images de out/s/f<i>.mp4 (480 i/s, obturateur 270°), puis ajoute grain et son."""
import os, subprocess, sys
O = 1080 * 1920 * 3 // 2; lit = lambda f, vf=[]: subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f, *vf, '-vsync', '0', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], stdout=subprocess.PIPE, bufsize=O)
seg = {int(s.split(':')[0]): (int(s.split(':')[1]), i + 1) for i, s in enumerate(sys.argv[2:])}
base = lit('out/s/v.mp4'); sortie = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', '1080x1920', '-r', '60', '-i', '-', '-i', 'public/son-suivant.wav', '-vf', 'noise=alls=3:allf=t', '-c:v', 'libx264', '-crf', os.environ.get('CRF', '18'), '-preset', 'medium', '-pix_fmt', 'yuv420p', '-af', 'aresample=192000,alimiter=limit=0.63:level=false:attack=2:release=60,aresample=48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', sys.argv[1]], stdin=subprocess.PIPE)
flou, fin, n, mis = None, -1, 0, 0
while len(im := base.stdout.read(O)) == O:
    if n in seg: fin, i = seg[n]; flou = lit(f'out/s/f{i}.mp4', ['-vf', "tmix=frames=6:weights='1 1 1 1 1 1',select='eq(mod(n\\,8)\\,5)'"])
    if flou:
        x = flou.stdout.read(O)
        if len(x) == O: im = x; mis += 1
        if n >= fin: flou.kill(); flou = None
    sortie.stdin.write(im); n += 1
sortie.stdin.close(); sortie.wait(); print(n, 'images, dont', mis, 'avec flou')
