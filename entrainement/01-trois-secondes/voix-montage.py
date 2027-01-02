"""Prises retenues → public/voix.wav et voix.json (durées, mots). /home/user/voix/venv/bin/python voix-montage.py"""
import json, os, subprocess
import numpy as np, soundfile as sf
os.chdir(os.path.dirname(os.path.abspath(__file__))); D, SR = '/home/user/voix/cache/arza-entrainement/', 48000
PR = json.load(open('prises.json')); J, S = {}, {}
for k, (g, v) in PR.items():
    x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{D}{k}-{g}.wav', '-af', f'highpass=f=75,atempo={v}', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).copy()
    f = np.nonzero(np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')) > .012)[0]; a = max(0, f[0] - 240); x = x[a:f[-1] + 1600]; n = 480; x[:n // 4] *= np.linspace(0, 1, n // 4); x[-n:] *= np.linspace(1, 0, n); x *= .1 / np.sqrt((x[np.abs(x) > .01] ** 2).mean()); S[k] = x
    J[k] = [round(len(x) / SR, 3), {m.lower().strip(' ,!?.…'): round(p / v - a / SR, 3) for m, p, _ in json.load(open(f'{D}{k}-{g}.json'))['mots']}]
json.dump(J, open('voix.json', 'w'), ensure_ascii=False); subprocess.run(['python3', 'temps.py'], check=True); T = json.load(open('temps.json')); o = np.zeros(int(T['fin'] * SR), np.float32)
for k, x in S.items(): a = int(T['voix'][k] * SR); x = x[:len(o) - a]; o[a:a + len(x)] += x
os.makedirs('public', exist_ok=True); sf.write('public/voix.wav', o, SR); print(J)
