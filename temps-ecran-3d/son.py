#!/usr/bin/env python3
"""Bande-son de « Temps d'écran » : voix (public/voice.wav, plan.py), bruitages et musique, mixés en public/mix.wav.

- Bruitages : synthèse maison (souffles de coupe, montée, cliquetis), sons Kenney (CC0, ../assets/sfx-kenney) :
  tic de chaque compteur qui avance, petit « pop » quand on le découvre, déclencheur photo, impact de la révélation.
- Musique : ../tools/make-music.py (fluidsynth + soundfont FluidR3, licence MIT) : « doux » le jour, « nuit » sur le
  canapé, « tension » à la révélation (out/son/musique-base.wav).
- Mixage : musique baissée sous la voix (compresseur piloté par la voix), le tout à -14 LUFS, limiteur à -1 dB.
Usage : python3 son.py
"""
import json
import os
import subprocess
import tempfile

import numpy as np
import pretty_midi
import pyloudnorm as pyln
import soundfile as sf
from pedalboard import Compressor, HighpassFilter, PeakFilter, Pedalboard, Reverb
from scipy.signal import butter, istft, sosfilt, stft

SR = 48000
FPS = 30
SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
KENNEY = "../assets/sfx-kenney"
TMP = "out/son"
os.makedirs(TMP, exist_ok=True)

SHOTS = json.load(open("src/shots.json"))["shots"]
ST = {}
_acc = 0
for _s in SHOTS:
    ST[_s["id"]] = _acc
    _acc += _s["dur"]
END_SHOTS = _acc
VO = json.load(open("src/voice.json"))
TOTAL = VO["duration"]
DUR = TOTAL / FPS
LN = {l["id"]: l for l in VO["lines"]}


def S(p, sec=0.0):
    """Début du plan p (secondes vidéo) + sec."""
    return ST[p] / FPS + sec


def LS(i, sec=0.0):
    return LN[i]["from"] / FPS + sec


def LE(i, sec=0.0):
    return LN[i]["to"] / FPS + sec


def W(i, k, sec=0.0):
    return LN[i]["words"][k]["from"] / FPS + sec


def F(f):
    return f / FPS


# --------------------------------------------------------------------------------------------------------------
#  Outils de synthèse
# --------------------------------------------------------------------------------------------------------------


def T(d):
    return np.arange(int(round(d * SR))) / SR


def rng(seed):
    return np.random.default_rng(seed)


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, btype=kind, fs=SR, output="sos"), x)


def env_ad(t, a, tau):
    return np.minimum(t / max(a, 1e-5), 1.0) * np.exp(-np.maximum(t - a, 0) / tau)


def edges(x, a=0.002, b=0.01):
    x = x.copy()
    ia, ib = min(int(a * SR), len(x)), min(int(b * SR), len(x))
    if ia:
        x[:ia] *= np.linspace(0, 1, ia)
    if ib:
        x[-ib:] *= np.linspace(1, 0, ib)
    return x


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1.0
    return x / m * peak


def sweep(x, fc, bw=0.9):
    """Bruit filtré par une bande qui se déplace (fc : fonction du temps en s -> Hz, bw en octaves)."""
    f, tt, Z = stft(x, fs=SR, nperseg=1024, noverlap=768)
    lf = np.log2(np.maximum(f, 1.0))[:, None]
    c = np.log2(np.maximum(fc(tt), 20.0))[None, :]
    M = np.exp(-0.5 * ((lf - c) / (bw / 2.355)) ** 2)
    _, y = istft(Z * M, fs=SR, nperseg=1024, noverlap=768)
    y = y[: len(x)]
    return np.pad(y, (0, len(x) - len(y)))


def tone(t, f):
    return 2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape)) / SR


# --------------------------------------------------------------------------------------------------------------
#  Bruitages synthétisés
# --------------------------------------------------------------------------------------------------------------


def pouf(seed=1, size=1.0, muffle=False):
    """Bouffée de fumée de dessin animé : souffle doux + « whomp » grave + trois petits tintements (les étoiles)."""
    r = rng(seed)
    d = 0.3 + 0.2 * min(size, 1.6)
    t = T(d)
    n = r.normal(size=len(t))
    body = filt(n, "bandpass", [170, 1500 + 700 * r.random()]) * env_ad(t, 0.004, 0.06 + 0.05 * size)
    air = filt(n, "highpass", 2600) * env_ad(t, 0.002, 0.025) * 0.22
    f = 60 + 120 * np.exp(-t * 10)
    whomp = np.sin(tone(t, f)) * env_ad(t, 0.003, 0.05 + 0.03 * size) * 0.9
    x = body + air + whomp
    for k in range(3):
        f0 = 3100 + 2600 * r.random()
        at = 0.05 + 0.04 * k + 0.012 * r.random()
        tt = np.maximum(t - at, 0)
        x += (t >= at) * np.sin(2 * np.pi * f0 * tt) * np.exp(-tt / 0.045) * 0.08
    if muffle:
        x = filt(x, "lowpass", 900)
    return edges(norm(x), 0.001, 0.03)


def balloon(seed=1, d=0.42, f0=760.0, f1=220.0, sputter=0.6):
    """Ballon qui se dégonfle : anche nasillarde (onde à impulsions), hauteur qui tombe en tremblotant, crachotis final."""
    r = rng(seed)
    t = T(d)
    u = t / d
    walk = filt(r.normal(size=len(t)), "lowpass", 14, 1)
    walk = walk / (np.max(np.abs(walk)) or 1)
    f = f1 + (f0 - f1) * (1 - u) ** 1.35
    f = f * (1 + 0.065 * np.sin(2 * np.pi * (6 + 3 * r.random()) * t + 6 * r.random()) + 0.05 * walk)
    f = f * (1 - 0.3 * np.clip((u - 0.78) / 0.22, 0, 1))
    ph = tone(t, f)
    x = np.zeros_like(t)
    duty = 0.3
    for k in range(1, 30):
        a = np.sin(np.pi * k * duty) / k**1.05
        x += a * np.sin(k * ph) * ((k * f) < SR * 0.42)
    x *= 1 + 0.25 * np.sin(ph / 2)
    start = 1 - 0.35 * sputter
    sp = np.clip((u - start) / (1 - start + 1e-6), 0, 1)
    gate = (np.sin(2 * np.pi * 23 * t + 4 * walk) > 0).astype(float)
    x *= (1 - sp) + sp * gate
    x = filt(x, "highpass", 230) + 0.6 * filt(x, "bandpass", [850, 1800])
    air = filt(r.normal(size=len(t)), "bandpass", [1200, 6000]) * 0.07
    e = np.minimum(t / 0.012, 1) * (1 - 0.3 * u) * np.minimum((d - t) / 0.03, 1)
    return edges(norm((x + air) * e), 0.002, 0.02)


def shrink(seed, size=1.0, big=False, muffle=False, high=1.0):
    """Le « pouf » du brief : bouffée + ballon qui se dégonfle (plus long et plus grave pour un grand rétrécissement)."""
    d = 0.55 if big else 0.26 + 0.12 * min(size, 1.4)
    f0 = (950 if big else 820) * high
    f1 = (170 if big else 300) * high
    b = balloon(seed, d=d, f0=f0, f1=f1)
    p = pouf(seed + 50, size=1.3 if big else size, muffle=muffle)
    n = max(len(b) + int(0.01 * SR), len(p))
    x = np.zeros(n)
    x[: len(p)] += p * 0.95
    x[int(0.01 * SR) : int(0.01 * SR) + len(b)] += b * (0.55 if not muffle else 0.4)
    return norm(x)


def whoosh(seed=1, d=0.4, f0=350, f1=2600, peak=0.55, bw=1.1):
    r = rng(seed)
    t = T(d)
    x = sweep(r.normal(size=len(t)), lambda tt: f0 * (f1 / f0) ** np.clip(tt / d, 0, 1), bw)
    u = t / d
    e = np.where(u < peak, (u / peak) ** 2, ((1 - u) / (1 - peak)) ** 1.6)
    return edges(norm(x * e))


def slide(d=0.6, f0=1900, f1=330):
    """Sifflet à coulisse qui descend."""
    t = T(d)
    u = t / d
    f = f0 * (f1 / f0) ** (u**0.85) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t))
    ph = tone(t, f)
    x = np.sin(ph) + 0.12 * np.sin(2 * ph) + 0.04 * np.sin(3 * ph)
    x += 0.03 * filt(rng(3).normal(size=len(t)), "bandpass", [1500, 6000])
    e = np.minimum(t / 0.02, 1) * np.minimum((d - t) / 0.06, 1)
    return edges(norm(x * e))


def click(f=2600, d=0.035, seed=1, q=0.6):
    t = T(d)
    n = filt(rng(seed).normal(size=len(t)), "bandpass", [f * 0.6, min(f * 1.8, 20000)])
    s = np.sin(2 * np.pi * f * 0.5 * t)
    return edges(norm((q * n + (1 - q) * s) * env_ad(t, 0.0005, d / 5)), 0.0003, 0.004)


def thud(f0=95, f1=42, d=0.35, seed=1, soft=False):
    t = T(d)
    f = f1 + (f0 - f1) * np.exp(-t * 22)
    x = np.sin(tone(t, f)) * env_ad(t, 0.002, 0.09 if not soft else 0.07)
    n = filt(rng(seed).normal(size=len(t)), "lowpass", 280 if soft else 1100) * env_ad(t, 0.001, 0.03) * (1.2 if soft else 0.9)
    return edges(norm(x + n))


def clap(seed=1):
    r = rng(seed)
    t = T(0.2)
    n = filt(r.normal(size=len(t)), "bandpass", [850, 3300])
    e = np.zeros_like(t)
    for k, at in enumerate((0.0, 0.008, 0.017)):
        tt = t - at
        e += (tt >= 0) * np.exp(-np.maximum(tt, 0) / 0.004) * (0.7 if k < 2 else 1.0)
    tt = t - 0.017
    e += (tt >= 0) * np.exp(-np.maximum(tt, 0) / 0.045) * 0.45
    return edges(norm(n * e))


def cricket(chirps=2, f=4600):
    t = T(0.42 * chirps + 0.1)
    x = np.zeros_like(t)
    for c in range(chirps):
        for p in range(3):
            at = c * 0.42 + p * 0.048
            tt = t - at
            m = (tt >= 0) & (tt < 0.032)
            x += m * np.sin(np.pi * np.clip(tt / 0.032, 0, 1))
    x = x * np.sin(2 * np.pi * f * t) * (1 + 0.35 * np.sin(2 * np.pi * 95 * t))
    return edges(norm(x))


def coo(seed=1):
    """Roucoulement : « rou-cou-couuu » grave, gorge qui roule."""
    segs = [(0.0, 0.2, 360, 330), (0.24, 0.16, 410, 350), (0.44, 0.34, 390, 300)]
    t = T(0.85)
    x = np.zeros_like(t)
    for at, dd, fa, fb in segs:
        tt = t - at
        m = (tt >= 0) & (tt < dd)
        u = np.clip(tt / dd, 0, 1)
        f = fa + (fb - fa) * u
        ph = tone(t, f * m)
        s = np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
        s *= 0.65 + 0.35 * np.sin(2 * np.pi * 27 * t)
        x += m * s * np.sin(np.pi * u) ** 0.7
    return edges(norm(filt(x, "lowpass", 1300)))


def wings(d=0.6, rate=9.0, seed=1):
    r = rng(seed)
    t = T(d)
    n = filt(r.normal(size=len(t)), "bandpass", [300, 2400])
    beat = np.maximum(0, np.sin(2 * np.pi * rate * t)) ** 3
    e = np.minimum(t / 0.05, 1) * np.minimum((d - t) / 0.1, 1)
    return edges(norm(n * beat * e))


def motor(d=1.2):
    """Petite voiture télécommandée qui passe : moteur électrique qui grésille, plus aigu en passant."""
    t = T(d)
    u = t / d
    f = 105 + 70 * np.sin(np.pi * np.clip(u * 1.1, 0, 1))
    ph = tone(t, f)
    x = sum(np.sin(k * ph) / k for k in range(1, 20))
    x = x * (1 + 0.25 * np.sin(2 * np.pi * 33 * t))
    x += 0.2 * np.sin(tone(t, f * 17))
    x = filt(x, "bandpass", [140, 4500])
    e = np.sin(np.pi * np.clip(u, 0, 1)) ** 1.1
    return edges(norm(x * e))


def hiss(d=0.45, seed=4):
    t = T(d)
    n = filt(rng(seed).normal(size=len(t)), "bandpass", [2500, 9500])
    return edges(norm(n * np.minimum(t / 0.03, 1) * np.minimum((d - t) / 0.14, 1)))


def crunch(d=0.3, seed=1):
    """Croûte brûlée sous la dent."""
    r = rng(seed)
    t = T(d)
    x = np.zeros_like(t)
    n = r.normal(size=len(t))
    for _ in range(45):
        at = r.random() * d * 0.85
        tt = t - at
        x += (tt >= 0) * np.exp(-np.maximum(tt, 0) / (0.003 + 0.005 * r.random())) * (0.3 + 0.7 * r.random()) * np.roll(n, r.integers(len(t)))
    return edges(norm(filt(x, "bandpass", [600, 7000])))


def rip(d=0.28, seed=1):
    """Page arrachée."""
    r = rng(seed)
    t = T(d)
    n = filt(r.normal(size=len(t)), "bandpass", [1200, 8000])
    grain = filt(np.abs(r.normal(size=len(t))), "lowpass", 90)
    grain = grain / (np.max(grain) or 1)
    e = np.minimum(t / 0.02, 1) * np.minimum((d - t) / 0.05, 1)
    return edges(norm(n * (0.35 + grain) * e))


def tape(seed=2):
    t = T(0.12)
    n = filt(rng(seed).normal(size=len(t)), "bandpass", [2500, 9000])
    return edges(norm(n * (0.5 + 0.5 * np.sin(2 * np.pi * 70 * t)) * np.sin(np.pi * t / 0.12)))


def rattle(d=0.5, n=9, seed=1):
    """Volets qui se ferment : lattes de bois qui claquent de plus en plus vite, puis le loquet."""
    r = rng(seed)
    t = T(d + 0.25)
    x = np.zeros_like(t)
    for k in range(n):
        at = d * (k / n) ** 0.7
        c = click(f=900 + 900 * r.random(), d=0.05, seed=seed + k, q=0.8) * (0.4 + 0.4 * k / n)
        i = int(at * SR)
        x[i : i + len(c)] += c[: len(x) - i]
    c = thud(160, 70, 0.2, seed=seed, soft=False) * 0.8
    i = int(d * SR)
    x[i : i + len(c)] += c[: len(x) - i]
    c = click(2200, 0.03, seed=seed + 99)
    i = int((d + 0.04) * SR)
    x[i : i + len(c)] += c[: len(x) - i] * 0.6
    return norm(x)


def ting(f=2093.0, d=0.9):
    """Tintement brillant (clin d'œil) : partiels de cloche."""
    t = T(d)
    x = np.zeros_like(t)
    for m, a, tau in ((1, 1.0, 0.5), (2.756, 0.45, 0.25), (5.404, 0.25, 0.12), (8.933, 0.12, 0.06)):
        x += a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / tau)
    return edges(norm(x * np.minimum(t / 0.002, 1)))


def sparkle(n=6, seed=3, d=0.6):
    r = rng(seed)
    t = T(d)
    x = np.zeros_like(t)
    for k in range(n):
        at = 0.02 + (d - 0.25) * k / n + 0.03 * r.random()
        tt = np.maximum(t - at, 0)
        x += (t >= at) * np.sin(2 * np.pi * (2600 + 2400 * r.random()) * tt) * np.exp(-tt / 0.07) * (1 - 0.5 * k / n)
    return edges(norm(x))


def power_down(d=0.7):
    t = T(d)
    f = 35 + 260 * np.exp(-t * 6)
    x = (np.sin(tone(t, f)) + 0.3 * np.sin(2 * tone(t, f))) * np.exp(-t / 0.25)
    return edges(norm(x))


def riser(d=1.4, f0=250, f1=4500):
    t = T(d)
    u = t / d
    n = sweep(rng(11).normal(size=len(t)), lambda tt: f0 * (f1 / f0) ** np.clip(tt / d, 0, 1), 1.3)
    s = np.sin(tone(t, 180 * (4.0 ** u))) * 0.25
    e = u**1.8
    return edges(norm((n + s) * e), 0.01, 0.04)


def party_horn(d=0.55):
    """Langue de belle-mère : anche qui monte en se déroulant."""
    t = T(d)
    u = t / d
    f = 330 + 120 * np.clip(u * 3, 0, 1) + 8 * np.sin(2 * np.pi * 9 * t)
    ph = tone(t, f)
    x = sum(np.sin(k * ph) / k for k in range(1, 22))
    x = filt(x, "bandpass", [300, 5000]) * np.minimum(t / 0.03, 1) * np.minimum((d - t) / 0.06, 1)
    return edges(norm(x))


def glass_clink(seed=1):
    r = rng(seed)
    f = 2400 + 900 * r.random()
    t = T(0.6)
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / tau) for m, a, tau in ((1, 1, 0.25), (2.32, 0.5, 0.12), (4.1, 0.25, 0.05)))
    return edges(norm(x * np.minimum(t / 0.001, 1)))


def typing(d=1.0, seed=1, rate=11):
    r = rng(seed)
    t = T(d)
    x = np.zeros_like(t)
    at = 0.0
    while at < d - 0.05:
        c = click(f=2000 + 2500 * r.random(), d=0.025, seed=int(at * 1000) + seed, q=0.7) * (0.4 + 0.6 * r.random())
        i = int(at * SR)
        x[i : i + len(c)] += c[: len(x) - i]
        at += (0.4 + 1.2 * r.random()) / rate
    return norm(x)


def ambience(d, seed=1, lo=60, hi=500, level=1.0):
    t = T(d)
    n = filt(rng(seed).normal(size=len(t)), "bandpass", [lo, hi])
    return edges(norm(n), 0.15, 0.2) * level


def wind(d=1.2, seed=5):
    r = rng(seed)
    t = T(d)
    x = sweep(r.normal(size=len(t)), lambda tt: 520 + 260 * np.sin(2 * np.pi * 0.7 * tt + 1.0), 0.45)
    x += 0.5 * filt(r.normal(size=len(t)), "lowpass", 220)
    return edges(norm(x), 0.2, 0.3)


def flash_hit():
    """Ouverture (noir → flash) : petit coup grave + éclat d'air."""
    t = T(0.5)
    low = np.sin(tone(t, 48 + 70 * np.exp(-t * 14))) * env_ad(t, 0.002, 0.12)
    air = filt(rng(21).normal(size=len(t)), "highpass", 3000) * env_ad(t, 0.001, 0.05) * 0.35
    return edges(norm(low + air))


def kenney(name):
    x, sr = sf.read(f"{KENNEY}/{name}.wav", always_2d=True)
    x = x.mean(axis=1)
    assert sr == SR, (name, sr)
    return norm(x)


def gm_render(tracks, extra=1.5):
    """Rend des notes General MIDI (liste de pistes : (programme, batterie?, notes [(hauteur, début, durée, vélocité)],
    réverbération)) avec fluidsynth ; renvoie un tableau stéréo."""
    pm = pretty_midi.PrettyMIDI(initial_tempo=120)
    end = 0.0
    for prog, drum, notes, rev in tracks:
        ins = pretty_midi.Instrument(program=prog, is_drum=drum)
        for cc, v in ((7, 112), (91, rev), (93, 0)):
            ins.control_changes.append(pretty_midi.ControlChange(number=cc, value=v, time=0))
        for p, s, d, v in notes:
            ins.notes.append(pretty_midi.Note(velocity=int(np.clip(v, 1, 127)), pitch=int(p), start=s, end=s + d))
            end = max(end, s + d)
        pm.instruments.append(ins)
    pm.instruments[0].control_changes.append(pretty_midi.ControlChange(number=7, value=112, time=end + extra))
    with tempfile.TemporaryDirectory() as tmp:
        mid, raw = os.path.join(tmp, "m.mid"), os.path.join(tmp, "m.wav")
        pm.write(mid)
        subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.7", "-r", str(SR), "-F", raw, SF2, mid], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x, sr = sf.read(raw, always_2d=True)
    assert sr == SR
    return x


def gm_one(prog, notes, drum=False, rev=40):
    x = gm_render([(prog, drum, notes, rev)])
    return norm(x.mean(axis=1))


# --------------------------------------------------------------------------------------------------------------
#  Placement des bruitages
# --------------------------------------------------------------------------------------------------------------

SFX = np.zeros((int(DUR * SR) + SR, 2))
EVENTS = []


def ev(at, x, db=0.0, pan=0.0, name=""):
    """Pose un son mono (ou stéréo) à `at` secondes, gain en dB, panoramique -1 (gauche) … 1 (droite)."""
    g = 10 ** (db / 20)
    i = int(round(at * SR))
    if i < 0:
        x = x[-i:]
        i = 0
    if x.ndim == 1:
        th = (np.clip(pan, -1, 1) + 1) * np.pi / 4
        st = np.stack([x * np.cos(th), x * np.sin(th)], axis=1) * np.sqrt(2)
    else:
        st = x
    j = min(i + len(st), len(SFX))
    SFX[i:j] += st[: j - i] * g
    EVENTS.append((round(at * FPS, 1), name, db))


def build_sfx():
    K = {n: kenney(n) for n in ("tick_001", "tick_002", "pluck_001", "pluck_002", "click_003", "question_001", "scratch_001",
                                "impactBell_heavy_000", "maximize_002", "drop_002", "bong_001", "glass_002")}
    W1 = [whoosh(s, d=0.34, f0=500, f1=2400) for s in range(4)]

    # souffle très léger sur chaque coupe
    for k, s in enumerate(SHOTS[1:]):
        ev(S(s["id"], -0.06), W1[k % 4], -27, pan=0.25 * ((k % 3) - 1), name="coupe")

    # rumeur de rue (E1–E4, E7–E8), bureau calme (E5), cuisine (E6), salon la nuit (E9–E13)
    def amb(a, b, db, lo, hi, seed):
        d = b - a
        x = ambience(d + 0.2, seed=seed, lo=lo, hi=hi)
        x = x * np.minimum(1, np.minimum(T(d + 0.2) / 0.08, (d + 0.2 - T(d + 0.2)) / 0.08))
        ev(a, x, db, name="ambiance")
    amb(0.0, S("E5"), -30, 180, 2600, 3)
    amb(S("E7"), S("E9"), -30, 180, 2600, 4)
    amb(S("E5"), S("E6"), -36, 80, 900, 5)
    amb(S("E6"), S("E7"), -33, 150, 2200, 6)
    amb(S("E9"), DUR, -38, 60, 500, 7)

    # E1 : le compteur est là dès l'image 0 (petit pop), puis il avance d'une minute (tic)
    ev(0.0, K["pluck_001"], -20, name="pop compteur")
    ev(S("E1", 0.85), K["tick_001"], -16, pan=0.1, name="tic")
    # E2 : contre-plongée, tic + pop sur 6 h 44
    ev(S("E2", 0.5), K["tick_002"], -14, name="tic")
    ev(S("E2", 0.5), K["pluck_002"], -24, name="pop")
    # E3 : la rue, tous les compteurs qui avancent en cascade
    for i in range(7):
        ev(S("E3", 0.35 + 0.17 * i), K["tick_001" if i % 2 else "tick_002"], -22, pan=0.6 * ((i % 3) - 1), name="tic")
    # E4 : « Je lis beaucoup. » → le compteur avance pile sur « lis »
    ev(W("f1", 2), K["tick_002"], -15, name="tic lis")
    ev(W("f1", 2, 0.02), K["question_001"], -24, name="question")
    # E5 : le patron lève les yeux vers le compteur du candidat
    ev(S("E5", 0.04), K["scratch_001"], -24, name="regard")
    # E6 : le dîner (verres), trois compteurs qui avancent toutes les 0,5 s
    ev(S("E6", 0.08), glass_clink(2), -24, name="verres")
    for k in (0.5, 1.0):
        ev(S("E6", k), K["tick_001"], -20, pan=-0.3, name="tic")
    # E7 : le doigt pointé
    ev(S("E7", 0.22), K["drop_002"], -22, name="pointé")
    # E8 : Kévin prend son pote en photo (déclencheur) à la fin de sa réplique
    ev(LE("k1", 0.08), K["click_003"], -14, name="photo")
    # E9 : Léa lève les yeux
    ev(S("E9", 0.55), K["question_001"], -22, pan=-0.2, name="question")
    # E12 : la caméra monte (montée), le compteur apparaît (impact), puis file (tics rapides)
    ev(S("E12", 0.08), riser(d=1.0, f0=220, f1=2600), -22, name="montée")
    ev(S("E12", 1.0), K["impactBell_heavy_000"], -17, name="révélation")
    t = S("E12", 1.0)
    end_tic = W("n6", 6) - 0.05
    k = 0
    while t < end_tic:
        ev(t, K["tick_001" if k % 2 else "tick_002"], -24 if t < S("E13") else -27, pan=0.15 * (k % 2 * 2 - 1), name="tic")
        t += 0.16
        k += 1
    # E13 : « combien ? » → la pastille du spectateur (chiffres qui défilent)
    ev(W("n6", 6, -0.07), K["maximize_002"], -18, name="pastille")
    ev(W("n6", 6, -0.02), rattle(d=0.9, n=14, seed=3), -19, name="machine à sous")
    ev(F(END_SHOTS) - 0.45, K["bong_001"], -22, name="fin")


def limit(x, thr_db=-1.0, look=0.004, rel=0.06):
    """Limiteur de crêtes avec anticipation (4 ms) et relâche douce : aucune crête au-dessus de thr_db."""
    from scipy.ndimage import minimum_filter1d
    from scipy.signal import lfilter

    thr = 10 ** (thr_db / 20)
    g = np.minimum(1.0, thr / np.maximum(np.max(np.abs(x), axis=1), 1e-9))
    n = int(look * SR)
    gm = minimum_filter1d(g, size=2 * n + 1)
    a = np.exp(-1 / (rel * SR))
    gs = lfilter([1 - a], [1, -a], gm - 1.0) + 1.0
    return x * np.minimum(gs, g)[:, None]


def lufs(x):
    return pyln.Meter(SR).integrated_loudness(x)


def main():
    voice, sr = sf.read("public/voice.wav", always_2d=True)
    assert sr == SR
    voice = voice.mean(axis=1)
    fx = Pedalboard([HighpassFilter(75), Compressor(threshold_db=-21, ratio=2.5, attack_ms=4, release_ms=90),
                     PeakFilter(3300, 2.0, 0.8), PeakFilter(260, -1.5, 1.0), Reverb(room_size=0.16, damping=0.6, wet_level=0.05, dry_level=1.0, width=0.5)])
    v = fx(voice.astype(np.float32), SR).astype(np.float64)
    n = int(DUR * SR)
    v = np.pad(v, (0, max(0, n - len(v))))[:n]

    build_sfx()
    sfx = SFX[:n]
    music, msr = sf.read(f"{TMP}/musique-base.wav", always_2d=True)
    assert msr == SR, msr
    if music.shape[1] == 1:
        music = np.repeat(music, 2, axis=1)
    music = np.pad(music, ((0, max(0, n - len(music))), (0, 0)))[:n]
    # fondu de sortie de la musique sur le noir final
    fo = int(0.6 * SR)
    e0 = int(F(END_SHOTS) * SR) - fo
    env = np.ones(n)
    env[e0 : e0 + fo] = np.linspace(1, 0, fo)
    env[e0 + fo :] = 0
    music = music * env[:, None]

    # Musique baissée sous la voix : enveloppe de la voix (attaque 30 ms, relâche 350 ms) -> jusqu'à -8 dB
    hop = 240
    rms = np.sqrt(np.convolve(v**2, np.ones(hop) / hop, mode="same"))
    key = np.clip(rms / 0.045, 0, 1)
    sm = np.zeros_like(key)
    a_up, a_dn = 1 - np.exp(-1 / (0.03 * SR)), 1 - np.exp(-1 / (0.35 * SR))
    acc = 0.0
    for i in range(0, len(key), hop):
        k = key[i]
        acc += (k - acc) * (1 - (1 - (a_up if k > acc else a_dn)) ** hop)
        sm[i : i + hop] = acc
    duck = 10 ** (-8 * sm / 20)
    music = music * duck[:, None]

    V = np.stack([v, v], axis=1)
    gv, gm, gs = 1.0, 10 ** (1.0 / 20), 10 ** (1 / 20)
    print(f"voix {lufs(V * gv):.1f} LUFS | musique {lufs(music * gm):.1f} | bruitages {lufs(sfx * gs):.1f}")
    mix = V * gv + music * gm + sfx * gs
    L0 = lufs(mix)
    mix *= 10 ** ((-14.2 - L0) / 20)
    mix = limit(mix, -1.0)
    print(f"mixage {lufs(mix):.2f} LUFS, crête {20 * np.log10(np.max(np.abs(mix))):.2f} dBFS, {len(mix) / SR:.2f} s")
    sf.write("public/mix.wav", mix, SR, subtype="PCM_16")
    with open(f"{TMP}/evenements.txt", "w") as fh:
        for f, name, db in sorted(EVENTS):
            fh.write(f"{f:7.1f}  {name}  {db} dB\n")
    print(f"{len(EVENTS)} bruitages")


if __name__ == "__main__":
    main()
