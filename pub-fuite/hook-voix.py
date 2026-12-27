"""Le hook : « Ta voisine a une fuite. » (F1b-42) + « Elle t'appellera… pas ! » (F1c-7), mis au même niveau → F1z-1.wav"""
import subprocess, numpy as np, soundfile as sf
D = '/home/user/voix/cache/arza-fuite/'; SR = 48000
def lit(n, a, b, v, st=0): return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', str(a), '-to', str(b), '-i', f'{D}{n}.wav', '-af', f'highpass=f=75,rubberband=tempo={v}:pitch={2 ** (st / 12)}', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).copy()
def pose(x, r=.11): n = 300; x = x / np.sqrt((x[np.abs(x) > .02 * np.abs(x).max() / .3] ** 2).mean()) * r; x[:n] *= np.linspace(0, 1, n); x[-1200:] *= np.linspace(1, 0, 1200); return x
z = lambda s: np.zeros(int(s * SR), np.float32)
def net(x, g=1.0):   # le « p » de « pas » était presque muet : on lui rend l'attaque de « Pas un site » (même voix, F3-21)
    p = lit('F3-21', .084, .112, 1.0, .6); p = p / np.abs(p).max() * np.abs(x[:9600]).max() * g; n = 240; p[-n:] *= np.linspace(1, 0, n); x = x[1084:].copy(); x[:n] *= np.linspace(0, 1, n); y = np.zeros(len(p) - n + len(x), np.float32); y[:len(p)] += p; y[len(p) - n:] += x; return y
y = np.concatenate([pose(lit('F1b-42', .07, 1.06, 1.04)), z(.20), pose(lit('F1c-7', .03, .84, 1.14, .6)), z(.20), net(pose(lit('F1c-7', 1.14, 1.56, 1.0, .6), .13), float(__import__('os').environ.get('ATT', 1.0))), z(.1)])
sf.write(D + 'F1z-1.wav', y, SR); print(len(y) / SR)
