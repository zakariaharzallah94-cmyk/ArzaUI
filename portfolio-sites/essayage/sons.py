"""Les bruits de « L'essayage », les mêmes que dans la pub « Tape le nom de ta boîte » → img/bruits.mp3 (positions dans index.html). À lancer avec /home/user/voix/venv/bin/python ou le python de son.py."""
import os, subprocess, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(ICI, '../../pub-marteau/'); os.chdir(P); __file__ = os.path.abspath('son.py')
s = open('son.py').read(); exec(s[:s.index("\nh = T['h']")])
for i in range(6): frappe(.02 + .5 * i, i, .9)
pose(b('0461', 19.16, .8, 1.1, .3), 3.05, .5); pose(k('foley-wood-touch', 1.3), 3.02, .5)
gr = b('3053', .30, .75, .80, .2, 200, 9000); pose(b('3053', .62, .30, 1.05, .1), 4.02, .8, 0, .05); pose(b('1299', 3.72, .3, .9, .12), 4.12, 1., 0, .05); pose(k('foley-fabric-slide', .8), 4.3, .4); pose(b('1500', .92, .36, .82, .12), 4.75, .7, 0, .1)
pose(k('impact-heavy-hard'), 6.02, .6, 0, .1); pose(coup(46), 6.02, .5); pose(k('foley-glass-touch', .8), 6.05, .4)
email(7.02, .7, 0, 1.1); rabot(8.05, .55, 0)
rv = Pedalboard([Reverb(room_size=.4, damping=.6, wet_level=1.0, dry_level=0.0)]); x = (sec + rv(mouille.T.astype(np.float32), SR).T[:N] * .4)[:int(9.2 * SR)]
x = np.tanh(x / np.abs(x).max() * 1.6) * .8; sf.write('/tmp/essai-bruits.wav', x, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/essai-bruits.wav', '-ac', '1', '-ar', '44100', '-b:a', '96k', os.path.join(ICI, 'img/bruits.mp3')], check=True); os.remove('/tmp/essai-bruits.wav'); print('ok', round(len(x) / SR, 2))
