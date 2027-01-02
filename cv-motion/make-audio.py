"""Bande-son de cv-motion : musique 120 BPM + sound design calé à l'image (60 i/s). Sortie public/mix.wav, -14 LUFS."""
import numpy as np
import soundfile as sf
import pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from pedalboard import Pedalboard, Reverb, Compressor, Delay, HighpassFilter

SR = 48000
DUR = 15.0
N = int(SR * DUR)
rng = np.random.default_rng(42)
KEN = '../assets/sfx-kenney/'


def fr(f):
    return f / 60.0


def t_(d):
    return np.arange(int(d * SR)) / SR


def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def bp(x, lo, hi, o=2):
    return sosfilt(butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def hp(x, c, o=2):
    return sosfilt(butter(o, c, 'highpass', fs=SR, output='sos'), x)


def lp(x, c, o=2):
    return sosfilt(butter(o, c, 'lowpass', fs=SR, output='sos'), x)


def svf(x, fc, q=0.7, mode='bp'):
    """Filtre à variable d'état, fréquence de coupure variable échantillon par échantillon."""
    out = np.zeros_like(x)
    lo = ba = 0.0
    k = 1.0 / q
    g = np.tan(np.pi * np.clip(fc, 20, SR * 0.45) / SR)
    for i in range(len(x)):
        hi_ = (x[i] - (k + g[i]) * ba - lo) / (1 + g[i] * (k + g[i]))
        b = g[i] * hi_ + ba
        l_ = g[i] * b + lo
        ba = g[i] * hi_ + b
        lo = g[i] * b + l_
        out[i] = b if mode == 'bp' else (l_ if mode == 'lp' else hi_)
    return out


class Bus:
    def __init__(self):
        self.x = np.zeros((N, 2))

    def add(self, s, t, g=1.0, pan=0.0):
        if s.ndim == 1:
            s = np.stack([s * np.sqrt((1 - pan) / 2) * 1.414, s * np.sqrt((1 + pan) / 2) * 1.414], 1)
        i = int(t * SR)
        if i < 0:
            s, i = s[-i:], 0
        n = min(len(s), N - i)
        if n > 0:
            self.x[i:i + n] += s[:n] * g


def ken(name):
    x, sr = sf.read(KEN + name + '.wav', always_2d=True)
    x = x.mean(1)
    if sr != SR:
        x = resample_poly(x, SR, sr)
    return x / (np.abs(x).max() + 1e-9)


# ---------- instruments ----------
def kick():
    t = t_(0.45)
    f = 44 + 120 * np.exp(-t / 0.032)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.2)
    x += hp(rng.standard_normal(len(t)), 2500) * np.exp(-t / 0.004) * 0.35
    return np.tanh(x * 1.6)


def clap():
    t = t_(0.35)
    n = bp(rng.standard_normal(len(t)), 900, 3200)
    e = np.zeros_like(t)
    for d in (0, 0.011, 0.022):
        e += (t >= d) * np.exp(-(t - d).clip(0) / 0.007)
    e += (t >= 0.03) * np.exp(-(t - 0.03).clip(0) / 0.11) * 0.8
    return n * e * 1.2


def hat(open_=False):
    t = t_(0.3 if open_ else 0.06)
    return hp(rng.standard_normal(len(t)), 7500, 4) * np.exp(-t / (0.09 if open_ else 0.018))


def saw(f, t, det=0.0):
    ph = (f * (1 + det)) * t
    return 2 * (ph - np.floor(ph + 0.5))


def bass(n, d):
    t = t_(d)
    f = hz(n)
    x = saw(f, t) * 0.6 + np.sin(2 * np.pi * f * t) * 0.8
    x = lp(x, 520)
    return np.tanh(x * 1.4) * np.minimum(1, t / 0.004) * np.exp(-t / 0.22)


def pluck(n, d=0.35, bright=2800):
    t = t_(d)
    f = hz(n)
    x = saw(f, t) + saw(f, t, 0.006) * 0.6
    x = svf(x, 300 + bright * np.exp(-t / 0.06), 0.9, 'lp')
    return x * np.exp(-t / 0.12) * np.minimum(1, t / 0.002)


def mallet(n, d=0.6):
    t = t_(d)
    f = hz(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.22) + 0.35 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t / 0.05)
    return x * np.minimum(1, t / 0.0015)


def pad(notes, d, cut=1400):
    t = t_(d)
    x = np.zeros_like(t)
    for n in notes:
        for det in (-0.007, 0, 0.0065):
            x += saw(hz(n), t + rng.random(), det)
    x = lp(x, cut, 2) / (len(notes) * 3)
    a = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.2)
    return x * a


def thump(f0=90, d=0.25):
    t = t_(d)
    f = f0 * 0.55 + f0 * np.exp(-t / 0.04)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09)


def whoosh(d, f0=300, f1=4000, peak=0.6, q=1.2, rev=False):
    t = t_(d)
    u = t / d
    fc = f0 * (f1 / f0) ** u
    x = svf(rng.standard_normal(len(t)), fc, q)
    e = np.sin(np.pi * np.clip(u / peak, 0, 1) / 2) ** 2 * np.where(u > peak, np.exp(-(u - peak) / (1 - peak) * 3), 1)
    if rev:
        e = u ** 3
    return x * e


def riser(d, f0=180, f1=1500):
    t = t_(d)
    u = t / d
    f = f0 * (f1 / f0) ** (u ** 1.5)
    x = saw(1, np.cumsum(f) / SR) * 0.25 + svf(rng.standard_normal(len(t)), 500 + 7000 * u ** 2, 1.5) * 0.9
    return x * u ** 2.2


def hit():
    t = t_(1.6)
    boom = np.sin(2 * np.pi * np.cumsum(38 + 80 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.5)
    crash = hp(rng.standard_normal(len(t)), 4000) * np.exp(-t / 0.32) * 0.28
    return np.tanh(boom * 1.5) + crash


def sparkle(d, dens=40, lo=84, hi=100):
    out = np.zeros(int(d * SR) + SR // 2)
    penta = [0, 2, 4, 7, 9]
    k = int(dens * d)
    for _ in range(k):
        st = rng.random() ** 0.7 * d
        n = lo + 12 * rng.integers(0, 2) + penta[rng.integers(0, 5)]
        n = min(n, hi)
        s = mallet(n, 0.25) * (0.3 + 0.7 * st / d)
        i = int(st * SR)
        out[i:i + len(s)] += s[: len(out) - i]
    return out


def chute(d=0.28):
    t = t_(d)
    f = 1500 * (480 / 1500) ** (t / d) * (1 + 0.01 * np.sin(2 * np.pi * 9 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.02) * 0.6


# ---------- musique ----------
mus = Bus()
drums = Bus()
sfx = Bus()
BEAT = 0.5
FIN = fr(856)
A, F_, C_, G_ = 57, 53, 48, 55
ACC = {A: [57, 60, 64, 69], F_: [53, 57, 60, 65], C_: [48, 52, 55, 60], G_: [55, 59, 62, 67]}
PROG = [A, F_, C_, G_, A, F_, A]
kicks = []

# intro : nappe douce
mus.add(pad(ACC[A], 2.1, 900), 0, 0.3)

for b in range(4, 30):
    t0 = b * BEAT
    if t0 >= FIN:
        break
    kicks.append(t0)
    drums.add(kick(), t0, 0.9)
    if b % 2 == 1:
        drums.add(clap(), t0, 0.32, 0.05)
    drums.add(hat(), t0 + BEAT / 2, 0.22, 0.3)
    drums.add(hat(), t0 + BEAT * 0.75, 0.08, -0.3)
    if b % 4 == 3:
        drums.add(hat(True), t0 + BEAT / 2, 0.12, 0.2)

for bar, root in enumerate(PROG):
    t0 = 2.0 + bar * 2.0
    if t0 >= FIN:
        break
    d = min(2.0, FIN - t0)
    mus.add(pad(ACC[root], d + 0.15, 1600 if bar else 2200), t0, 0.42)
    for e in range(int(d / 0.25)):
        n = root - 24 + (12 if e % 4 == 3 else 0)
        mus.add(bass(n, 0.24), t0 + e * 0.25 + 0.0, 0.42)
    if t0 >= 4.0:
        arp = ACC[root] + [ACC[root][1] + 12]
        for s in range(int(d / 0.125)):
            n = arp[(s * 3) % len(arp)] + 12
            mus.add(pluck(n, 0.2, 2200), t0 + s * 0.125, 0.11, 0.5 if s % 2 else -0.5)

# pompage : la nappe et la basse s'effacent à chaque grosse caisse
tt = np.arange(N) / SR
duck = np.ones(N)
for k in kicks:
    m = tt >= k
    duck[m] = np.minimum(duck[m], 1 - 0.6 * np.exp(-(tt[m] - k) / 0.11))
mus.x *= duck[:, None]

# ---------- sound design (images) ----------
# Scène 1 : rebonds mélodiques, lettres en arpège, montée vers le drop
for f, n in ((0, 69), (34, 72), (60, 76)):
    sfx.add(thump(110, 0.25), fr(f), 0.55)
    sfx.add(mallet(n, 0.7), fr(f), 0.4)
for i, n in enumerate((81, 84, 88, 93, 96, 100)):
    sfx.add(mallet(n, 0.4), fr(61 + 2 * i), 0.18, -0.6 + i * 0.24)
sfx.add(ken('click_002'), fr(80), 0.35)
sfx.add(mallet(57, 0.8), fr(80), 0.25)
sfx.add(whoosh(0.45, 2000, 6000, 0.3, 2), fr(84), 0.12)
sfx.add(riser(fr(120 - 92), 160, 1800), fr(92), 0.32)
sfx.add(whoosh(fr(16), 200, 5000, 0.9, 1.4, rev=True), fr(104), 0.35)
sfx.add(hit(), fr(120), 0.75)

# Scène 2 : fente à mots
sfx.add(ken('pluck_001'), fr(128), 0.3)
for f in (150, 172, 194):
    sfx.add(ken('tick_001'), fr(f), 0.35, 0.2)
    sfx.add(ken('tick_002'), fr(f + 3), 0.22, -0.2)
    sfx.add(whoosh(0.16, 1500, 5000, 0.4, 2), fr(f), 0.1)
    sfx.add(ken('pluck_002'), fr(f + 1), 0.16, 0.6)
sfx.add(mallet(88, 0.5), fr(194), 0.18)
for i in range(10):
    sfx.add(whoosh(0.2, 600, 3500, 0.7, 1.6), fr(220 + i * 1.3), 0.05, -0.8 if i % 2 else 0.8)
sfx.add(ken('card-slide-1'), fr(222), 0.25)

# Scène 3 : compétences
for f in (240, 300, 360, 420):
    sfx.add(thump(140, 0.18), fr(f), 0.35)
    sfx.add(ken('select_002'), fr(f + 3), 0.18)
t = t_(fr(20))
u = t / t[-1]
glis = np.sin(2 * np.pi * np.cumsum(300 * (3.2 ** (1 - (1 - u) ** 3))) / SR) * np.sin(np.pi * u) * 0.5
sfx.add(glis, fr(242), 0.18)
sfx.add(ken('click_001'), fr(250), 0.3, -0.3)
sfx.add(ken('click_001'), fr(253), 0.3, 0.3)
sfx.add(whoosh(0.5, 300, 2500, 0.6, 1.3), fr(262), 0.15)
sfx.add(mallet(79, 0.6), fr(282), 0.25)
for f, n in ((304, 64), (319, 67), (334, 72)):
    sfx.add(whoosh(0.3, 200, 2400, 0.35, 4), fr(f), 0.2)
    sfx.add(pluck(n + 12, 0.4, 3500), fr(f), 0.2)
for i, f in enumerate((366, 381, 394, 406)):
    sfx.add(ken('switch_002'), fr(f), 0.35, 0.3 if i % 2 else -0.3)
    sfx.add(thump(70, 0.2), fr(f), 0.4)
sfx.add(sparkle(fr(20), 60, 84, 100), fr(423), 0.12)
sfx.add(mallet(93, 1.0), fr(444), 0.2)
sfx.add(mallet(88, 1.0), fr(444), 0.15)
sfx.add(whoosh(fr(16), 400, 6000, 0.95, 1.5, rev=True), fr(463), 0.3)
sfx.add(hit(), fr(480), 0.4)

# Scène 4 : parcours
for i, f in enumerate((496, 518, 540, 562)):
    sfx.add(ken('drop_002'), fr(f - 2), 0.32)
    sfx.add(ken('card-slide-1'), fr(f), 0.2, 0.4)
    sfx.add(mallet((69, 72, 76, 81)[i], 0.5), fr(f), 0.2)
for i in range(4):
    sfx.add(ken('glass_001'), fr(584 + i * 6), 0.06, -0.5 + i * 0.33)
for i in range(16):
    sfx.add(ken('chip-lay-1'), fr(618 + i * 2), 0.05 + 0.01 * (i % 3), -0.7 + i * 0.09)
sfx.add(riser(fr(42), 220, 2000), fr(618), 0.25)
sfx.add(hit(), fr(660), 0.7)

# Scène 5 : 100 % code
prev = 0
for f in range(662, 695):
    v = round(100 * float(1 - (1 - min(1, (f - 662) / 32)) ** 3))
    if v - prev >= 5 or (v == 100 and prev != 100):
        sfx.add(ken('tick_002'), fr(f), 0.14, 0.2)
        prev = v
sfx.add(ken('pluck_001'), fr(678), 0.3)
sfx.add(mallet(81, 0.6), fr(694), 0.22)
for i, f in enumerate(range(696, 748, 2)):
    sfx.add(ken(('click_001', 'click_002', 'click_003')[i % 3]), fr(f) + rng.random() * 0.01, 0.08, (rng.random() - 0.5) * 0.4)
sfx.add(riser(fr(40), 200, 2200), fr(740), 0.3)
sfx.add(whoosh(fr(17), 300, 5000, 0.95, 1.4, rev=True), fr(760), 0.35)
sfx.add(hit(), fr(780), 0.85)
mus.add(pad(ACC[A], 1.2, 3000), fr(780), 0.35)

# Scène 6 : carte finale puis boucle
for i in range(6):
    sfx.add(thump(150 + 18 * i, 0.16), fr(785 + 1.6 * i), 0.3)
sfx.add(ken('maximize_002'), fr(796), 0.12)
for i in range(5):
    sfx.add(ken('pluck_002'), fr(800 + 3 * i), 0.2, -0.5 + i * 0.25)
    sfx.add(mallet((81, 84, 88, 91, 93)[i], 0.35), fr(800 + 3 * i), 0.1)
sfx.add(ken('confirmation_002'), fr(820), 0.3)
sfx.add(whoosh(fr(24), 5000, 250, 0.2, 1.2), fr(860), 0.3)
sfx.add(pad(ACC[A], fr(900 - 856) + 0.05, 900), fr(856), 0.4)
sfx.add(chute(fr(17)), fr(883), 0.12)

# ---------- mixage ----------
verb = Pedalboard([Reverb(room_size=0.55, damping=0.5, wet_level=0.22, dry_level=0.85, width=1.0)])
dly = Pedalboard([Delay(delay_seconds=0.375, feedback=0.25, mix=0.18)])
mus_x = verb(dly(mus.x.T.astype(np.float32), SR), SR).T
sfx_x = Pedalboard([Reverb(room_size=0.35, wet_level=0.12, dry_level=0.95)])(sfx.x.T.astype(np.float32), SR).T
dr_x = Pedalboard([HighpassFilter(30)])(drums.x.T.astype(np.float32), SR).T
mix = mus_x * 0.9 + dr_x * 1.0 + sfx_x * 1.15
master = Pedalboard([Compressor(threshold_db=-16, ratio=2.5, attack_ms=8, release_ms=140)])
mix = master(mix.T.astype(np.float32), SR).T.astype(np.float64)


def limite(x, plafond=10 ** (-1.0 / 20), rel=0.06):
    """Limiteur de crête avec anticipation de 2 ms (le Limiter de pedalboard ajoute du gain)."""
    from scipy.ndimage import minimum_filter1d
    look = int(0.002 * SR)
    g = np.minimum(1.0, plafond / (np.abs(x).max(1) + 1e-12))
    g = minimum_filter1d(g, 2 * look + 1)
    g = np.concatenate([g[look:], np.ones(look)])
    a = np.exp(-1 / (rel * SR))
    out = np.empty_like(g)
    cur = 1.0
    for i, v in enumerate(g):
        cur = v if v < cur else v + (cur - v) * a
        out[i] = cur
    return x * out[:, None]


meter = pyln.Meter(SR)
for _ in range(4):
    mix = mix * 10 ** ((-14.0 - meter.integrated_loudness(mix)) / 20)
    mix = limite(mix)
print('LUFS', round(meter.integrated_loudness(mix), 2), 'crête', round(20 * np.log10(np.abs(mix).max()), 2), 'dB')
sf.write('public/mix.wav', mix.astype(np.float32), SR, subtype='PCM_24')
