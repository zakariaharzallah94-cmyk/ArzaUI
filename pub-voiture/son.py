#!/usr/bin/env python3
"""son.py <dossier son> <sortie.wav> : moteur (enregistrements CC0 BigSoundBank 0600 et 0534), impacts, souffles, vent. Pas de musique."""
import sys, numpy as np, scipy.io.wavfile as wf, scipy.signal as sg
from scipy.ndimage import maximum_filter1d, gaussian_filter1d
from pedalboard import Pedalboard, Reverb
from sequence import *
SR = 48000; D, S = sys.argv[1], sys.argv[2]; T = N / FPS; n = int(T * SR); t = np.arange(n) / SR; rg = np.random.default_rng(5)
at = lambda plan, f=0: SEQ.index((plan, f)) / FPS
def lis_(x, a, b): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def pts(*p): return np.interp(t, [a for a, _ in p], [b for _, b in p])
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sg.sosfilt(sg.butter(o, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sg.sosfilt(sg.butter(o, hi, 'lp', fs=SR, output='sos'), x)
    return x
def charge(f): r, x = wf.read(f'{D}/{f}.wav'); x = x.astype(np.float64).mean(1) / 32768; return x
A, V8 = charge('0600'), charge('0534')
sec, tun, air = (np.zeros((n + SR * 4, 2)) for _ in range(3))  # direct, tunnel, grand espace
def pose(bus, x, t0, g=1., pan=0.):
    i = int(t0 * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:len(bus) - i]; p = np.broadcast_to(pan, len(x)) if np.ndim(pan) == 0 else pan[:len(x)]
    bus[i:i + len(x), 0] += g * x * np.sqrt((1 - p) / 2) * 1.414; bus[i:i + len(x), 1] += g * x * np.sqrt((1 + p) / 2) * 1.414


# --- moteur : grains de la vraie accélération, choisis selon le régime voulu ---
i0, i1 = int(.95 * SR), int(2.95 * SR); src = filt(A, 45)[i0 - 4000:i1 + 6000]; H = np.arange(0, i1 - i0, 480)
def f0(x):
    x = x * np.hanning(len(x)); F = np.abs(np.fft.rfft(x, 1 << 16)); q = np.fft.rfftfreq(1 << 16, 1 / SR); return q, F
F_ = []; pre = 138.
for h in H:
    q, F = f0(src[h:h + 8000]); m = (q > pre * .97) & (q < pre * 1.05); pre = q[m][F[m].argmax()]; F_.append(pre)
F_ = np.maximum.accumulate(gaussian_filter1d(np.array(F_), 4)) + np.arange(len(H)) * 1e-4; rms = np.sqrt(np.convolve(src ** 2, np.ones(4800) / 4800, 'same')) + 1e-4; src = src / rms * .1
def moteur(f, a):
    """f : fréquence du régime (Hz, 90 à 330) ; a : volume, à chaque instant"""
    y = np.zeros(n + 9600); L = 3840; w = np.hanning(L); pas = L // 2; prec = None
    for k in range(0, n - L, pas):
        ft = f[k + L // 2]
        if a[max(0, k):k + L].max() < 1e-3: prec = None; continue
        c = np.clip(ft, F_[0] + 1, F_[-1] - 1); p = np.interp(c, F_, H) + rg.uniform(-500, 500); r = ft / c; M = int(L * r) + 2; p = int(np.clip(p, 0, len(src) - M - 1500))
        if prec is not None:
            cand = [np.interp(np.arange(0, pas, 6) * r, np.arange(M), src[p + d:p + d + M]) for d in range(0, 700, 14)]; ref = prec[::6][:len(cand[0])]; p += 14 * int(np.argmax([np.dot(u[:len(ref)], ref) for u in cand]))
        g = np.interp(np.arange(L) * r, np.arange(M), src[p:p + M]); y[k:k + L] += g * w; prec = g[pas:]
    return y[:n] * a


# --- éléments ---
def boum(f=62, d=.5, clic=.5): u = np.arange(int(SR * d * 3)) / SR; ph = 2 * np.pi * np.cumsum(f * (.55 + 1.3 * np.exp(-u * 26))) / SR; x = np.sin(ph) * np.exp(-u / d * 2.4); return np.tanh(1.7 * x) + clic * filt(rg.normal(0, 1, len(u)), 900, 6500) * np.exp(-u * 150) * .6
def relais(p=1., d=.10):
    u = np.arange(int(SR * .9)) / SR; x = sum(a * np.sin(2 * np.pi * f * p * u + k) * np.exp(-u / (d * b)) for k, (f, a, b) in enumerate(((412, .5, 1), (873, .4, .6), (1490, .33, .4), (2310, .28, .25), (3720, .18, .14)))); return x * .55 + filt(rg.normal(0, 1, len(u)), 1800) * np.exp(-u * 210) * .9 + .7 * np.pad(boum(74 * p, .20, 0), (0, len(u)))[:len(u)]
def souffle(d, fa, fb, pic=.5, q=1.2):
    m = int(d * SR); x = rg.normal(0, 1, m); u = np.arange(m) / m; f = fa * (fb / fa) ** u; y = np.zeros(m); lo = bp = 0.; g = 2 * np.sin(np.pi * np.minimum(f, 7000) / SR)
    for i in range(m): lo += g[i] * bp; hp = x[i] - lo - bp / q; bp += g[i] * hp; y[i] = bp
    e = np.where(u < pic, (u / pic) ** 2.2, ((1 - u) / (1 - pic)) ** 1.8); return y * e / (np.abs(y).std() * 4 + 1e-9)
bruit = lambda lo, hi: filt(rg.normal(0, 1, n), lo, hi)
nor = lambda x: x / (np.std(x) + 1e-9)

# --- 1. ouverture ---
O, G1, G2, G3, TU, CO, DE, NE, NU, FI = (at(p) for p, _ in PLANS); fr = 1 / FPS
sec[:n] += (nor(bruit(30, 130)) * .022 * pts((0, .4), (TU, 1), (CO, 0), (FI, 0), (FI + .6, .9), (T - .5, .5), (T, 0)))[:, None]
for f, g, p in ((4, .5, 1.3), (8, .8, 1.0)): pose(tun, relais(p), f * fr, g)
v = filt(V8, 40)[int(1.0 * SR):int(3.6 * SR)].copy(); v *= np.minimum(1, np.arange(len(v)) / (.05 * SR)) * lis_(np.arange(len(v)) / SR, 2.6, 1.7); pose(tun, v, 9 * fr, .20); pose(sec, v, 9 * fr, .30)
for i, f in enumerate((16, 21, 26, 31, 35, 39, 42, 45, 47, 49, 51)): pose(tun, relais(.86 + .035 * i), f * fr, .55 + .035 * i, pan=(-.35, .35)[i % 2]); pose(sec, relais(.86 + .035 * i), f * fr, .55 + .03 * i, pan=(-.35, .35)[i % 2]); pose(sec, boum(58 + i, .20, .5), f * fr, .55)
pose(tun, souffle(1.0, 220, 3800, .93), G1 - .95, .5)
# --- 2. gros plans : basses lentes, lumières qui glissent ---
for k, (g, f) in enumerate(((G1, 48), (G2, 52), (G3, 56))): pose(tun, boum(f, .85, .35), g, .85); pose(sec, boum(f, .85, .2), g, .75); pose(tun, souffle(.95, 900, 260, .35), g + .02, .42, pan=np.linspace(-.8, .8, int(.95 * SR)) * (1, -1, 1)[k])
pose(sec, np.sin(2 * np.pi * np.cumsum(41 + 6 * np.arange(int((TU - G1) * SR)) / SR) / SR) * np.minimum(1, np.arange(int((TU - G1) * SR)) / 9000), G1, .16); pose(tun, souffle(1.1, 180, 5200, .96), TU - 1.06, .8)
# --- régime et volume du moteur sur tout le film ---
reg = pts((0, 90), (G1 - .5, 96), (G1 - .05, 205), (G1, 62), (TU - .02, 66), (TU, 168), (TU + 1.15, 232), (TU + 1.25, 178), (TU + 2.6, 262), (CO, 270), (CO + .1, 186), (CO + 1.7, 236), (CO + 1.8, 184), (DE - .5, 214), (DE - .02, 226), (DE, 150), (DE + .4, 196), (DE + 1.7, 244), (DE + 1.82, 192), (NE, 236), (NE + .02, 200), (NE + 2.2, 226), (NE + 2.85, 214), (NU, 92), (NU + .45, 100), (NU + .62, 172), (NU + 1.35, 248), (NU + 1.47, 180), (NU + 2.35, 252), (NU + 2.47, 190), (FI, 262), (T, 90))
vol = np.where((t > CO) & (t < FI), 1.45, 1.) * pts((0, 0), (1.2, 0), (G1 - .8, .10), (G1 - .06, .62), (G1, .10), (TU - .3, .13), (TU, .95), (CO - .25, 1.05), (CO + .06, .10), (CO + .5, .42), (CO + 2.2, .85), (DE - .7, .75), (DE - .12, .18), (DE, .10), (DE + .4, .55), (DE + 1.7, .95), (NE - .1, .75), (NE, .16), (NE + 1.5, .30), (NE + 2.5, 1.0), (NE + 2.9, .55), (NU, .12), (NU + .45, .18), (NU + .62, .95), (NU + 1.6, .62), (FI - .12, .20), (FI, .05), (FI + .3, 0), (T, 0))
M = moteur(reg, np.where(vol > .002, 1., 0)); grave = moteur(reg * .5, np.where(vol > .002, 1., 0)); M = nor(M) * .16 + nor(filt(grave, 40, 420)) * .10
loin = filt(M, 60, 1500); pr = np.clip(vol / 1.2, 0, 1); M = (M * pr + loin * (1 - pr)) * vol; dans = pts((0, 1), (CO - .02, 1), (CO + .15, 0), (FI - .1, 0), (FI, 1))
pan = pts((0, 0), (TU, -.3), (TU + 1.4, .3), (CO, 0), (CO + 1.5, .25), (DE, -.2), (DE + 1.6, .1), (DE + 3.4, .4), (NE, -.4), (NE + 2.8, .2), (NU, 0), (T, 0)); pose(sec, M, 0, .95, pan); pose(tun, M * dans, 0, .60, -pan); pose(air, M * (1 - dans), 0, .22, -pan)
# --- 3. tunnel : souffle des arches (une tous les 9 m) ---
d = CO - TU; m = int(d * SR); u = np.arange(m) / SR; vit = np.interp(u, [0, d], [6.2, 6.8]); ph = np.cumsum(vit) / SR; puls = np.exp(-((ph % 1) - .5) ** 2 / .018); w = nor(filt(rg.normal(0, 1, m), 260, 3400)) * puls * np.minimum(1, u / .08); pose(tun, w, TU, .11, pan=np.sin(ph * np.pi) * .6); pose(sec, w, TU, .06)
pose(sec, boum(50, .9, .6), TU, 1.0); pose(tun, boum(50, .9, .6), TU, .7); pose(tun, souffle(1.35, 300, 6500, .97), CO - 1.30, 1.0)
# --- 4 à 7. grands espaces ---
vent = nor(bruit(170, 1500)) * (1 + .35 * nor(filt(rg.normal(0, 1, n), None, 1.2, 1))).clip(.3, 2); aigu = nor(bruit(1800, 6500))
sec[:n] += (vent * .050 * pts((0, 0), (CO - .05, 0), (CO + .03, 1.9), (CO + .9, .8), (DE - .2, .9), (DE, .7), (NE, 1), (NE + .3, 1.15), (NU - .1, .8), (NU, .16), (NU + .6, .2), (NU + 1.2, .9), (FI - .06, .8), (FI, 0), (T, 0)))[:, None]
mer = nor(bruit(300, 2600)) * (.6 + .4 * np.sin(2 * np.pi * .36 * t)); sec[:n, 0] += mer * .035 * pts((CO, 0), (CO + .5, 1), (DE - .5, .8), (DE, 0)); pneu = nor(bruit(700, 4200)); sec[:n] += (pneu * .040 * pts((0, 0), (NU, 0), (NU + .5, 0), (NU + .8, 1), (FI - .08, .9), (FI, 0), (T, 0)))[:, None]
pose(sec, boum(44, 1.1, .4), CO, .8); pose(air, boum(44, 1.1, .4), CO, .5)
pose(air, souffle(.85, 240, 5200, .97), DE - .80, .85); pose(sec, souffle(.80, 240, 4200, .97), DE - .76, .6); pose(sec, boum(47, .8, .3), DE, .85); pose(air, souffle(.7, 3800, 260, .08), DE, .6)
q = .72; pose(sec, souffle(q, 420, 3000, .58), NE - q * .55, 1.15, pan=np.linspace(-.9, .9, int(q * SR))); pose(air, souffle(q, 420, 3000, .58), NE - q * .55, .6)
pose(sec, boum(52, .5, .3), NE, .55); pose(sec, souffle(.8, 500, 2600, .5), NE + 2.45, .95, pan=np.linspace(-.7, .7, int(.8 * SR))); pose(air, souffle(.9, 2200, 240, .3), NU - .35, .55)
# --- nuit : départ ---
acc = filt(A, 45)[int(.9 * SR):int(3.3 * SR)].copy(); acc *= np.minimum(1, np.arange(len(acc)) / 2400) * lis_(np.arange(len(acc)) / SR, 2.4, 1.9); pose(sec, acc, NU + .52, .85); pose(air, acc, NU + .52, .35); pose(sec, boum(46, 1.0, .5), NU + .62, 1.0); pose(air, souffle(1.1, 420, 5200, .12), NU + .60, .8); pose(air, souffle(1.0, 260, 5600, .97), FI - .96, .75)
# --- final : silence, les arches s'éteignent, le nom ---
pose(tun, boum(42, 1.5, .5), FI, 1.0); pose(sec, boum(42, 1.4, .3), FI, .8)
for i in range(9): pose(tun, relais(.98 - .035 * i, .16), FI + (77 + i * 2.1) * fr, .42 - .028 * i, pan=(.4, -.4)[i % 2])
pose(tun, boum(40, 1.6, .15), TITRE * fr, .75); pose(sec, boum(40, 1.6, .1), TITRE * fr, .7); pose(tun, souffle(1.6, 1500, 5200, .4), TITRE * fr, .13); pose(tun, boum(36, 1.5, .0), SLOGAN * fr, .5)
for f, g, p in ((0, .8, .95), (5, .55, .8)): pose(tun, relais(p), (NOIR + f) * fr, g)

R1 = Pedalboard([Reverb(room_size=.86, damping=.35, wet_level=1, dry_level=0, width=1)]); R2 = Pedalboard([Reverb(room_size=.55, damping=.6, wet_level=1, dry_level=0, width=1)])
rev = lambda P, b, lo, g: g * np.stack([filt(c, lo) for c in P(b.T.astype(np.float32), SR)], 1)
print('moteur', [round(float(F_[i])) for i in (0, len(F_) // 2, -1)]); X = sec + .35 * tun + rev(R1, tun, 120, .40) + .4 * air + rev(R2, air, 140, .40); X = X[:n]; X = np.stack([filt(c, 28) for c in X.T], 1)
import pyloudnorm as pl
me = pl.Meter(SR); lim = 10 ** (-1.3 / 20)
for _ in range(5):
    X *= 10 ** ((-14 - me.integrated_loudness(X)) / 20); p = np.abs(X).max(1); g = np.minimum(1, lim / np.maximum(maximum_filter1d(p, 480), 1e-9)); X *= np.minimum(gaussian_filter1d(g, 90), lim / np.maximum(p, 1e-9)).clip(None, 1)[:, None]
X[-1200:] *= np.linspace(1, 0, 1200)[:, None]; print('LUFS', round(me.integrated_loudness(X), 1), 'pic', round(20 * np.log10(np.abs(X).max()), 1), 'durée', round(len(X) / SR, 2)); wf.write(S, SR, (X * 32767).astype(np.int16))
