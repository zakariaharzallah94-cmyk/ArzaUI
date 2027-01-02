#!/usr/bin/env python3
"""Bande-son de « Monde absurde » : voix (public/voice.wav, plan.py), bruitages et musique, mixés en public/mix.wav.

- Bruitages : synthèse maison (pouf, ballon qui se dégonfle, souffles, chocs, grillon…), sons Kenney (CC0,
  ../assets/sfx-kenney) et quelques sons General MIDI (soundfont FluidR3, licence MIT : applaudissements, oiseaux).
  Chaque bruitage est calé sur le plan (mêmes formules que les plans 3D : fin de réplique + décalage, etc.).
- Musique : partition écrite ici (pretty_midi), jouée par fluidsynth, une piste par instrument :
  thème de Kévin (pizzicati, tuba, xylophone, batterie légère, 112 BPM) → 1er avril (ostinato mineur, horloge)
  → silence (P39) → Gérard (cordes, cors, chœur, timbales) → élection (fanfare, caisse claire) → suspense (trémolo,
  coupé net sur « Jamais. », un grillon) → la nuit (pizzicati à pas de loup) → retour du thème de Kévin, coups sur
  « EXISTE / PAS », accord final sur le noir.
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
    K = {n: kenney(n) for n in ("click_001", "click_002", "click_003", "toggle_001", "open_002", "glass_001", "glass_002", "cloth1", "cloth2",
                                "bookFlip1", "bookFlip2", "impactPunch_medium_000", "impactSoft_medium_001", "confirmation_001",
                                "question_002", "switch_002", "pluck_001", "pluck_002", "drop_002", "card-slide-1", "scratch_001",
                                "impactBell_heavy_000", "maximize_002", "drop_004")}
    W1 = [whoosh(s, d=0.34, f0=500, f1=2400) for s in range(4)]

    # Souffle très léger sur chaque coupe (sauf là où un son plus fort la marque déjà)
    loud_cuts = {"P2", "P11", "P33", "P39", "P40", "P43", "P44", "P49", "P53", "P54"}
    for k, s in enumerate(SHOTS[1:]):
        if s["id"] in loud_cuts:
            continue
        ev(S(s["id"], -0.06), W1[k % 4], -27, pan=0.25 * ((k % 3) - 1), name="coupe")

    # P1 : noir → flash, « Promis. »
    ev(0.0, flash_hit(), -6, name="flash")
    ev(F(1), sparkle(4, seed=8, d=0.4), -24, name="éclat")
    # P2 : pouf (il rétrécit jusqu'à la taille d'une canette) + sifflet qui descend
    ev(S("P2", 0.1), shrink(2, size=1.0, big=True), -5, name="pouf P2")
    ev(S("P2", 0.14), slide(0.62, 1700, 300), -17, name="sifflet")
    # P3 : rue, gens de toutes tailles (oiseaux, rumeur de ville)
    ev(S("P3"), ambience(1.4, 3, 70, 420), -24, name="rue")
    birds = gm_one(123, [(84, 0.05, 0.25, 70), (88, 0.45, 0.2, 60), (86, 0.8, 0.3, 64)], rev=60)
    ev(S("P3", 0.05), birds, -26, pan=0.4, name="oiseaux")
    # P4 : « Tadaa ! » le plat posé ; le gratin fume
    ev(S("P4", 0.22), K["impactSoft_medium_001"], -15, name="plat")
    ev(S("P4", 0.25), filt(rng(5).normal(size=int(0.9 * SR)), "highpass", 3500) * np.exp(-T(0.9) / 0.4) * 0.3, -20, name="grésille")
    # P5 : il croque la croûte brûlée ; sourire forcé « ting »
    ev(S("P5", 0.07), crunch(0.3, 7), -12, name="croque")
    ev(S("P5", 0.62), ting(2637, 0.6), -22, pan=0.2, name="sourire")
    # P6 : « J'adore. » → pouf, -10 cm
    ev(LE("k2", 0.04), shrink(6, size=0.6), -7, name="pouf P6")
    # P7 : sous la couette, « J'suis en route ! » → pouf étouffé
    ev(S("P7", 0.05), K["cloth1"], -18, name="couette")
    ev(LE("k3", 0.03), shrink(7, size=0.7, muffle=True), -5, name="pouf P7")
    ev(LE("k3", 0.08), K["cloth2"], -16, name="couette 2")
    # P8 : l'enfant, « C'est pas moi. » → pouf
    ev(LE("c1", 0.04), shrink(8, size=0.7, high=1.25), -7, name="pouf P8")
    # P9 : il sort de la poche du tablier
    ev(S("P9", 0.32), K["pluck_001"], -16, name="coucou")
    # P10 : le curseur, la case cochée (clic)
    ev(S("P10", 0.68), K["click_001"], -8, name="clic")
    ev(S("P10", 0.71), K["toggle_001"], -14, name="coche")
    # P11 : pouf énorme (taille fourmi) ; la chaise vide tourne
    ev(S("P11", 0.14), shrink(11, size=1.2, big=True), -3, name="pouf P11")
    ev(S("P11", 0.16), slide(0.85, 2100, 230), -15, name="sifflet")
    ev(S("P11", 0.55), K["scratch_001"], -22, name="chaise")
    # P12 : debout sur le clavier, perdu
    ev(S("P12"), ambience(1.0, 12, 90, 300), -30, name="ronron")
    # P13 : la souris arrive (énorme pour lui), clic, il est poussé
    hit = LS("k5", -0.04)
    ev(hit - 0.25, whoosh(13, 0.3, 300, 1200, 0.8), -22, name="souris")
    ev(hit, K["click_002"], -5, name="clic souris")
    ev(hit, thud(120, 60, 0.25, 13), -12, name="choc")
    # P14 : titre « Alors les gens se sont adaptés. » (les portes s'ouvrent)
    ev(S("P14", 0.0), whoosh(14, 0.35, 700, 3000, 0.3), -18, name="titre")
    ev(S("P14", 0.05), K["open_002"], -16, name="portes")
    # P15 : le portant, cintres qui tintent (XS, XXS…)
    for k, tt in enumerate((0.35, 0.5, 0.64, 0.77, 0.88)):
        ev(S("P15", tt), click(3000 + 400 * k, 0.05, 150 + k, q=0.3), -22 - k, pan=-0.3 + 0.15 * k, name="cintre")
    # P16 : le candidat minuscule crie sous le micro géant (petite voix aiguë, très bas sous le narrateur)
    ev(S("P16", 0.05), K["drop_002"], -22, name="micro")
    # P17 : la loupe qui brille
    ev(S("P17", 0.42), sparkle(5, 17, 0.5), -18, name="loupe")
    # P18 : la caméra fonce sur le capot ; clin d'œil du vendeur fourmi
    ev(S("P18", 0.14), whoosh(18, 0.7, 250, 2200, 0.7), -20, name="travelling")
    ev(S("P18", 1.15), ting(3136, 0.5), -18, pan=0.15, name="clin d'œil")
    # P19 : lundi, open space (clavier)
    ev(S("P19"), typing(0.9, 19), -27, pan=-0.3, name="clavier")
    # P20 : « Ça va ! » → pouf collectif (quatre poufs en cascade)
    t0 = LE("o1", 0.03)
    for i, (sz, hi, pan) in enumerate(((1.0, 0.9, -0.35), (0.8, 1.05, 0.35), (0.5, 1.3, -0.05), (0.3, 1.6, 0.15))):
        ev(t0 + 0.04 * i, shrink(200 + i, size=sz, high=hi), -8 - 1.5 * i, pan=pan, name="pouf P20")
    # P21 : « Je suis innocent. » → pouf (7 cm)
    ev(LE("a1", -0.18), shrink(21, size=0.9), -6, name="pouf P21")
    # P22 : la pince à épiler se referme ; il tombe dans le bocal ; couvercle
    ev(S("P22", 0.0), whoosh(22, 0.45, 400, 1600, 0.7), -24, name="pince")
    ev(S("P22", 0.5), click(5200, 0.03, 22, q=0.4), -13, name="pince clac")
    ev(S("P22", 0.62), whoosh(23, 0.4, 600, 2000, 0.5), -24, name="soulève")
    ev(S("P22", 1.42), K["glass_001"], -12, name="bocal")
    ev(S("P22", 1.63), K["glass_002"], -16, name="couvercle")
    # P23 : glisse à droite (OUI)
    ev(S("P23", 0.42), K["card-slide-1"], -13, pan=0.3, name="swipe")
    ev(S("P23", 0.7), K["confirmation_001"], -15, pan=0.3, name="oui")
    # P24 : glisse à gauche (NON)
    ev(S("P24", 0.45), K["card-slide-1"], -13, pan=-0.3, name="swipe")
    ev(S("P24", 0.74), K["question_002"], -17, pan=-0.3, name="non")
    # P25 : caravane de pigeons
    ev(S("P25", 0.05), coo(25), -18, pan=0.2, name="roucoule")
    ev(S("P25", 0.1), wings(0.9, 8, 25), -26, pan=-0.2, name="ailes")
    # P26 : voiture télécommandée
    ev(S("P26"), motor(1.25), -16, pan=0.0, name="moteur")
    # P27 : le chat (grondement, souffle) ; « Aaaah ! »
    ev(S("P27", 0.0), filt(rng(27).normal(size=int(0.4 * SR)), "lowpass", 350) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * T(0.4))) * np.sin(np.pi * T(0.4) / 0.4), -20, name="grondement")
    ev(LS("p1", 0.12), hiss(0.5, 27), -14, name="feulement")
    # P28 : « Vite ! » sauts, le tiroir de la boîte d'allumettes se referme
    ev(S("P28", 0.68), K["scratch_001"], -16, name="tiroir")
    ev(S("P28", 0.92), click(1400, 0.05, 28, q=0.7), -11, name="clac")
    # P29 : le cabinet d'avocats (petite clochette de porte)
    bell = gm_one(9, [(96, 0.0, 0.3, 70), (100, 0.07, 0.3, 60)], rev=50)
    ev(S("P29", 0.12), bell, -20, pan=0.3, name="clochette")
    # P30 : bébé, « Pas moi ! » → pouf
    ev(LE("y1", 0.03), shrink(30, size=0.5, high=1.4), -7, name="pouf P30")
    # P31 : papier cadeau ; « J'adore le cadeau ! » → pouf
    ev(S("P31", 0.0), K["bookFlip1"], -20, name="papier")
    ev(LE("l2", -0.12), shrink(31, size=0.8, high=1.1), -6, name="pouf P31")
    # P32 : la fête (langue de belle-mère, verres)
    ev(S("P32", 0.05), party_horn(0.5), -20, pan=-0.3, name="langue")
    for k, tt in enumerate((0.3, 0.55, 0.7)):
        ev(S("P32", tt), glass_clink(320 + k), -22, pan=0.3 - 0.25 * k, name="verres")
    # P33 : deux pages arrachées… 1er AVRIL
    ev(S("P33", 0.1), rip(0.26, 33), -14, pan=-0.2, name="page")
    ev(S("P33", 0.5), rip(0.3, 34), -13, pan=0.2, name="page")
    # P34 : le poisson collé (scotch), rire étouffé… pouf sur « dangereux »
    ev(S("P34", 0.32), tape(34), -16, name="scotch")
    ev(W("n13", 9, -0.03), shrink(34, size=0.9), -6, name="pouf P34")
    # P35 : seize poufs en cascade, du fond vers la caméra
    xs = [-0.8, 0.9, -0.1, 1.15, -1.25, 0.4, -0.7, 0.95, -1.05, 0.2, 0.75, -0.6, 0.45, -0.85, 0.05, 0.6]
    for i, x in enumerate(xs):
        ev(S("P35", 0.12 + 0.05 * i), shrink(350 + i, size=0.6, high=0.85 + 0.5 * ((i * 7) % 5) / 4), -19 + 0.65 * i, pan=0.5 * x, name="pouf P35")
    # P36 : rues vides, vent
    ev(S("P36"), wind(1.15, 36), -18, name="vent")
    # P37 : le pigeon géant pique du bec ; les minis détalent
    ev(S("P37", 0.05), coo(37), -16, pan=0.25, name="roucoule")
    ev(S("P37", 0.58), click(700, 0.06, 37, q=0.85), -11, name="bec")
    ev(S("P37", 0.64), wings(0.5, 10, 37), -24, name="ailes")
    # P38 : clin d'œil du présentateur… pouf
    ev(S("P38", 0.33), ting(3136, 0.45), -19, pan=0.1, name="clin d'œil")
    ev(S("P38", 0.62), shrink(38, size=0.8), -6, name="pouf P38")
    # P39 : silence ; le voyant ON AIR s'éteint
    ev(S("P39", 0.45), K["switch_002"], -15, name="on air")
    ev(S("P39", 0.47), power_down(0.6), -24, name="extinction")
    # P40 : panoramique filé
    ev(S("P40", 0.22), whoosh(40, 0.5, 300, 3200, 0.45, 1.3), -9, name="filé")
    # P41 : la caméra remonte le long de Gérard
    ev(S("P41", 0.3), riser(W("n15", 5) - S("P41", 0.3), 200, 4000), -22, name="montée")
    # P42 : « Gérard. »
    ev(LS("n16", -0.02), thud(70, 34, 1.2, 42), -10, name="boum")
    # P43 : titre « 0 MENSONGE. » puis « JAMAIS. » (tampons)
    ev(S("P43", F(2)), K["impactPunch_medium_000"], -8, name="tampon 1")
    ev(S("P43", F(19)), K["impactPunch_medium_000"], -7, name="tampon 2")
    # P44–P46, P49 : foule, applaudissements
    applause = gm_render([(126, False, [(60, 0.0, 3.1, 100), (64, 0.05, 3.1, 90)], 50)]).mean(axis=1)
    applause = norm(applause[: int(3.0 * SR)]) * np.minimum(T(3.0) / 0.15, 1) * np.minimum((3.0 - T(3.0)) / 0.12, 1)
    ev(S("P44"), applause, -16, name="foule")
    ev(S("P44", 0.6), coo(44), -26, pan=0.3, name="pigeon")
    # P45 : élu, confettis (canons)
    ev(S("P45", 0.0), K["drop_004"], -12, pan=-0.3, name="canon")
    ev(S("P45", 0.06), K["drop_002"], -12, pan=0.3, name="canon")
    ev(S("P45", 0.05), sparkle(8, 45, 0.9), -20, name="confettis")
    # P46 : la statue ; le pigeon sur le chapeau
    ev(S("P46", 0.65), coo(46), -20, pan=0.1, name="pigeon")
    # P47 : la journaliste tend le micro (la foule se tait)
    ev(S("P47", 0.18), K["drop_002"], -22, name="micro")
    # P48 : « Jamais. » … rien. Un grillon.
    ev(LE("g1", 0.06), cricket(1), -22, pan=0.35, name="grillon")
    # P49 : délire de la foule
    ev(S("P49"), applause[: int(1.2 * SR)] * np.minimum((1.2 - T(1.2)) / 0.3, 1), -13, name="foule")
    ev(S("P49", 0.02), K["drop_004"], -12, pan=-0.3, name="canon")
    ev(S("P49", 0.08), K["drop_002"], -12, pan=0.35, name="canon")
    # P50 : la nuit ; trois pas lourds ; la porte se referme
    ev(S("P50"), cricket(3, 4300) * 0.6, -28, pan=-0.4, name="nuit")
    for k, tt in enumerate((0.08, 0.3, 0.52)):
        ev(S("P50", tt), thud(110, 55, 0.25, 500 + k, soft=True), -17 - 2 * k, name="pas")
    ev(S("P50", 0.88), thud(130, 60, 0.4, 501), -10, name="porte")
    ev(S("P50", 0.9), K["click_003"], -14, name="loquet")
    # P51 : les volets
    ev(S("P51", 0.25), rattle(0.5, 9, 51), -10, name="volets")
    # P52 : il défait les boutons ; « Pfiou… »
    for k, tt in enumerate((0.15, 0.4, 0.65)):
        ev(S("P52", tt), click(2300 + 300 * k, 0.04, 520 + k, q=0.5), -15, name="bouton")
    # P53 : le trench tombe (froissement, flop) ; « ta-da »
    ev(S("P53", 0.0), K["cloth2"], -10, name="trench")
    ev(S("P53", 0.0), whoosh(53, 0.34, 1500, 300, 0.7), -16, name="chute")
    ev(S("P53", 0.32), thud(85, 45, 0.3, 53, soft=True), -10, name="flop")
    # P54 : il saute ; la pile s'écroule dans le canapé ; tope-là
    ev(S("P54", 0.0), whoosh(54, 0.3, 500, 2200, 0.6), -18, name="saut")
    for k in range(9):
        ev(S("P54", 0.3 + 0.045 * k), thud(100 - 4 * k, 50, 0.22, 540 + k, soft=True), -16 - 0.5 * k, pan=(-0.5 + 0.12 * k) * (1 if k % 2 else -1), name="pomf")
    for k, tt in enumerate((0.6, 0.72, 0.84, 0.95)):
        ev(S("P54", tt), clap(550 + k), -13 - k, pan=0.4 * ((k % 2) * 2 - 1), name="tope")
    # P55 : il retire le chapeau
    ev(S("P55", 0.24), whoosh(55, 0.25, 900, 3500, 0.5), -16, name="chapeau")
    # P56 : les lunettes glissent ; clin d'œil ; noir
    ev(S("P56", 0.28), whoosh(56, 0.14, 2500, 6000, 0.6, 0.9), -18, name="lunettes")
    ev(S("P56", 0.66), ting(2093, 1.0), -14, name="clin d'œil")
    ev(S("P56", 0.68), sparkle(6, 56, 0.7), -22, name="étincelles")
    ev(F(END_SHOTS), thud(60, 30, 1.3, 99), -9, name="noir")


# --------------------------------------------------------------------------------------------------------------
#  Musique (partition)
# --------------------------------------------------------------------------------------------------------------

PIZZ, STR, TREM, CHOIR, OOHS, OHIT, TPT, TBN, TUBA, HORN, TIMP = 45, 48, 44, 52, 53, 55, 56, 57, 58, 60, 47
CELESTA, GLOCK, XYLO, BSN, PAD, HARP = 8, 9, 13, 70, 89, 46
DRUM = "drum"
KICK, SNARE, CLAP, HAT, OHAT, CRASH, SHAKER, TOM_L, TOM_M, TOM_H, WOOD_H, WOOD_L, TRI, STICK, RIDE = 36, 38, 39, 42, 46, 49, 82, 45, 47, 50, 76, 77, 81, 37, 51

TR = {}
CC = {}
REV = {PIZZ: 35, STR: 60, TREM: 55, CHOIR: 75, OOHS: 70, OHIT: 40, TPT: 45, TBN: 45, TUBA: 25, HORN: 60, TIMP: 50,
       CELESTA: 70, GLOCK: 55, XYLO: 35, BSN: 30, PAD: 70, HARP: 50, DRUM: 25}
GAIN = {PIZZ: 0, STR: -2, TREM: -1, CHOIR: -3, OOHS: -2, OHIT: -4, TPT: -3, TBN: -4, TUBA: -1, HORN: -3, TIMP: -2,
        CELESTA: -6, GLOCK: -8, XYLO: -5, BSN: -4, PAD: -10, HARP: -4, DRUM: -2}


def N(prog, pitch, t, d, vel, until=None):
    if until is not None:
        if t >= until - 0.01:
            return
        d = min(d, until - t)
    TR.setdefault(prog, []).append((pitch, t, d, vel))


def D(pitch, t, vel, until=None):
    N(DRUM, pitch, t, 0.12, vel, until)


def expr(prog, t0, t1, v0, v1, step=0.04):
    """Crescendo / decrescendo (expression, CC11) entre t0 et t1."""
    k = 0
    n = max(1, int((t1 - t0) / step))
    for k in range(n + 1):
        CC.setdefault(prog, []).append((11, int(round(v0 + (v1 - v0) * k / n)), t0 + (t1 - t0) * k / n))


CH = {
    "C": ([48, 52, 55], 36), "Am": ([45, 48, 52], 33), "F": ([41, 45, 48], 29), "G7": ([43, 47, 50, 53], 31),
    "G": ([43, 47, 50], 31), "Em": ([40, 43, 47], 28), "Dm": ([38, 41, 45], 26), "E": ([40, 44, 47], 28),
}


def kevin_theme(t0, until, level=1.0, start_bar=0, full=True):
    """Thème de Kévin : oum-pa de tuba, pizzicati à contretemps, xylophone, batterie légère (112 BPM)."""
    b = 60 / 112
    bar = 4 * b
    loop = ["C", "Am", "F", "G7", "C", "Am", "F", "G7", "F", "G", "Em", "Am", "F", "G", "C", "G7"]
    nb = int(np.ceil((until - t0) / bar)) + 1
    for k in range(nb):
        kb = start_bar + k
        tb = t0 + k * bar
        if tb >= until:
            break
        chord, root = CH[loop[kb % 16]]
        fifth = root + 7 if root <= 33 else root - 5
        v = level
        N(TUBA, root, tb, b * 0.85, 84 * v, until)
        N(TUBA, fifth, tb + 2 * b, b * 0.85, 74 * v, until)
        if kb % 4 == 3:
            N(TUBA, fifth + 2, tb + 3.5 * b, b * 0.4, 64 * v, until)
        for off in (1, 3):
            for p in chord[:3]:
                N(PIZZ, p + 12, tb + off * b, 0.2, 76 * v, until)
        if kb % 2 == 1:
            for j, p in enumerate((chord[2] + 24, chord[1] + 24, chord[0] + 24, chord[1] + 24)):
                N(XYLO, p, tb + (2.5 + 0.5 * j) * b, b * 0.45, 66 * v, until)
        D(KICK, tb, 84 * v, until)
        D(KICK, tb + 2 * b, 76 * v, until)
        if kb % 2 == 1:
            D(KICK, tb + 2.5 * b, 56 * v, until)
        D(SNARE, tb + b, 50 * v, until)
        D(SNARE, tb + 3 * b, 56 * v, until)
        if full or k >= 2:
            for j in range(8):
                D(HAT, tb + j * b / 2, (46 if j % 2 else 56) * v, until)
            D(SHAKER, tb + 3.5 * b, 44 * v, until)
        if kb % 8 == 7:
            for j, p in enumerate((TOM_H, TOM_M, TOM_L)):
                D(p, tb + (3 + j / 3) * b, 70 * v, until)


def build_score():
    # -- Ouverture : un pincement + glockenspiel sur le flash
    N(PIZZ, 60, 0.0, 0.3, 90)
    N(PIZZ, 67, 0.0, 0.3, 80)
    N(GLOCK, 84, 0.0, 0.5, 70)
    # -- Thème de Kévin, du pouf du plan 2 jusqu'au calendrier (P33)
    kevin_theme(S("P2", 0.1), S("P33"), level=1.0)
    # -- 1er avril (P33–P38) : ostinato mineur, horloge, caisse claire qui monte pendant les poufs en cascade
    t0, t1 = S("P33"), S("P39")
    b = 60 / 128
    bar = 4 * b
    prog = [("Am", 45), ("F", 41), ("Dm", 38), ("E", 40)]
    N(OHIT, 57, t0, 0.4, 90)
    N(OHIT, 64, t0, 0.4, 80)
    N(TIMP, 33, t0, 0.6, 100)
    for k in range(4):
        tb = t0 + k * bar
        name, root = prog[k]
        chord = CH[name][0]
        for j in range(8):
            N(STR, root - 12 + (12 if j % 2 else 0), tb + j * b / 2, b * 0.35, 74 + 6 * k, t1)
        for p in chord:
            N(TREM, p + 12, tb, bar, 60 + 8 * k, t1)
        N(TIMP, root - 12 if root - 12 >= 33 else root, tb, 0.5, 92, t1)
        for j in range(4):
            D(WOOD_H if j % 2 == 0 else WOOD_L, tb + j * b, 70, t1)
    t = S("P35", 0.0)
    while t < S("P35", 1.1):
        D(SNARE, t, 30 + 60 * (t - S("P35")) / 1.1, t1)
        t += 0.045
    N(OHIT, 57, S("P38", 0.62), 0.5, 100, t1)
    N(OHIT, 52, S("P38", 0.62), 0.5, 90, t1)
    D(CRASH, S("P38", 0.62), 90, t1)
    N(TIMP, 33, S("P38", 0.62), 0.6, 110, t1)
    # -- P39 : silence. P40–P43 : Gérard (cordes graves, cors, chœur, roulement de timbales, accord majeur sur « Gérard. »)
    g0 = S("P40", 0.42)
    gA = S("P41")
    gB = S("P41", 1.05)
    gC = LS("n16", -0.02)
    gEnd = S("P44")
    N(TIMP, 36, g0, 0.8, 104)
    for p in (36, 43, 48):
        N(STR, p, g0, gA - g0 + 0.1, 70)
    for p in (48, 55):
        N(HORN, p, g0, gA - g0 + 0.1, 62)
    for p in (60, 63, 67):
        N(CHOIR, p, g0, gA - g0 + 0.1, 54)
    for p in (32, 39, 44):
        N(STR, p, gA, gB - gA + 0.1, 78)
    for p in (44, 51, 60):
        N(HORN, p, gA, gB - gA + 0.1, 70)
    for p in (56, 60, 63):
        N(CHOIR, p, gA, gB - gA + 0.1, 62)
    for p in (34, 41, 46):
        N(STR, p, gB, gC - gB + 0.1, 86)
    for p in (46, 53, 62):
        N(HORN, p, gB, gC - gB + 0.1, 78)
    for p in (58, 62, 65):
        N(CHOIR, p, gB, gC - gB + 0.1, 70)
    t = gB - 0.4
    while t < gC - 0.02:
        N(TIMP, 31, t, 0.08, 40 + 70 * (t - gB + 0.4) / (gC - gB + 0.4))
        t += 0.055
    for p in (36, 43, 48, 52):
        N(STR, p, gC, gEnd - gC, 100)
    for p in (48, 55, 64):
        N(HORN, p, gC, gEnd - gC, 92)
    for p in (60, 64, 67, 72):
        N(TPT, p, gC, 0.9, 96)
    for p in (60, 64, 67, 72):
        N(CHOIR, p, gC, gEnd - gC, 84)
    for p in (55, 60, 64):
        N(OOHS, p, gC, gEnd - gC, 76)
    N(TIMP, 36, gC, 1.0, 120)
    D(CRASH, gC, 104)
    expr(STR, gC + 0.6, gEnd - 0.1, 127, 80)
    expr(HORN, gC + 0.6, gEnd - 0.1, 127, 75)
    expr(CHOIR, gC + 0.6, gEnd - 0.1, 127, 70)
    expr(OOHS, gC + 0.6, gEnd - 0.1, 127, 70)
    expr(STR, gEnd, gEnd + 0.05, 80, 127)
    expr(HORN, gEnd, gEnd + 0.05, 75, 127)
    expr(CHOIR, gEnd, gEnd + 0.05, 70, 127)
    expr(OOHS, gEnd, gEnd + 0.05, 70, 127)
    # -- Élection (P44–P46) : fanfare en do majeur, marche (120 BPM)
    m0, m1 = S("P44"), S("P47")
    b = 0.5
    fan = [(67, 0, 0.5), (72, 0.5, 0.5), (76, 1.0, 0.5), (79, 1.5, 1.0), (76, 2.5, 0.5), (79, 3.0, 0.9),
           (84, 4.0, 1.4), (79, 5.5, 0.5)]
    below = {67: 64, 72: 67, 76: 72, 79: 76, 84: 79}  # seconde trompette : tierce / quarte en dessous, en do majeur
    for p, bt, dd in fan:
        N(TPT, p, m0 + bt * b, dd * b * 0.92, 100, m1)
        N(TPT, below[p], m0 + bt * b, dd * b * 0.92, 80, m1)
    for bt, name in enumerate(["C", "C", "Am", "Am", "C", "G7"]):
        chord, root = CH[name]
        tb = m0 + bt * b
        N(TUBA, root if bt % 2 == 0 else (root + 7 if root <= 33 else root - 5), tb, b * 0.85, 92 if bt % 2 == 0 else 84, m1)
        for p in chord[:3]:
            N(TBN, p, tb + 0.5 * b, b * 0.4, 84, m1)
    for bt in range(6):
        tb = m0 + bt * b
        D(KICK, tb, 92 if bt % 2 == 0 else 70, m1)
        for j in range(4):
            D(SNARE, tb + j * b / 4, (86 if j == 0 else 48 + 10 * (j % 2)), m1)
    for t in (m0, S("P45"), S("P46")):
        D(CRASH, t, 104, m1)
    for p in (48, 55, 60, 64):
        N(OHIT, p, S("P46"), 0.6, 96, m1)
    N(TIMP, 36, S("P46"), 0.7, 112, m1)
    # -- Suspense (P47–P48) : trémolo qui monte, roulement doux ; coupé net à la fin de « Jamais. »
    s0, s1 = S("P47"), LE("g1", 0.02)
    for p in (47, 50, 53, 56):
        N(TREM, p, s0, s1 - s0, 80)
    N(STR, 35, s0, s1 - s0, 60)
    expr(TREM, s0, s1 - 0.1, 50, 127)
    t = s0 + 0.3
    while t < s1 - 0.05:
        N(TIMP, 31, t, 0.07, 30 + 50 * (t - s0) / (s1 - s0))
        t += 0.06
    # -- P49 : la foule en délire, la fanfare reprend ff
    r0, r1 = S("P49"), S("P50", 0.15)
    D(CRASH, r0, 112, r1)
    N(TIMP, 36, r0, 0.6, 118, r1)
    for j, p in enumerate((72, 76, 79, 84)):
        N(TPT, p, r0 + 0.12 * j, 0.5 if j < 3 else 0.6, 104, r1)
        N(TPT, {72: 67, 76: 72, 79: 76, 84: 79}[p], r0 + 0.12 * j, 0.5 if j < 3 else 0.6, 84, r1)
    for p in (48, 52, 55, 60):
        N(TBN, p - 12, r0 + 0.48, 0.5, 96, r1)
    N(TUBA, 36, r0, 0.45, 96, r1)
    N(TUBA, 31, r0 + 0.5, 0.45, 90, r1)
    for j in range(8):
        D(SNARE, r0 + j * 0.125, 60 + 4 * j, r1)
    # -- La nuit (P50–P53) : pizzicati et basson à pas de loup (mi mineur, 96 BPM), célesta
    n0, n1 = S("P50", 0.1), S("P54")
    b = 60 / 96
    walk = [40, None, 43, None, 45, 46, 47, None, 40, None, 43, None, 47, 46, 45, None]
    k = 0
    t = n0
    while t < n1:
        p = walk[k % 16]
        lvl = 1.0 if t < S("P53") else 0.75
        if p is not None:
            N(PIZZ, p, t, 0.18, 74 * lvl, n1)
            N(BSN, p - 12, t, 0.16, 66 * lvl, n1)
        if k % 8 == 0:
            N(CELESTA, 83 if (k // 8) % 2 == 0 else 79, t + 0.02, 0.6, 50 * lvl, n1)
        if k % 4 == 2:
            D(STICK, t, 34 * lvl, n1)
        k += 1
        t += b / 2
    N(PAD, 52, n0, n1 - n0, 34)
    N(PAD, 59, n0, n1 - n0, 30)
    # le trench tombe : « ta-DA » des cuivres
    td = S("P53", 0.3)
    N(TPT, 71, td - 0.12, 0.11, 92)
    N(TPT, 76, td, 0.7, 104)
    N(TPT, 80, td, 0.7, 92)
    N(OHIT, 64, td, 0.5, 96)
    D(CRASH, td, 96)
    # -- Retour du thème de Kévin (« Ouais ! ») ; coupure, coups sur « EXISTE » / « PAS », reprise ; accord final
    stop = W("n19", 3, -0.07)
    kevin_theme(LS("p5"), stop, level=1.0, start_bar=0)
    for at, big in ((W("n19", 3), False), (W("n19", 4), True)):
        for p in ((36, 48, 52, 55) if big else (36, 48, 55)):
            N(OHIT, p + (12 if p > 40 else 0), at, 0.5, 110 if big else 96)
        N(TUBA, 36 if big else 31, at, 0.5, 110)
        N(TIMP, 36 if big else 31, at, 0.7, 120 if big else 100)
        D(KICK, at, 110)
        if big:
            D(CRASH, at, 100)
    kevin_theme(S("P56"), F(END_SHOTS) - 0.03, level=0.95, start_bar=12)
    for p, v in ((60, 90), (64, 80), (67, 80), (72, 90)):
        N(GLOCK, p + 12, S("P56", 0.66), 0.8, v - 10)
    fin = F(END_SHOTS)
    for p in (36, 48, 52, 55, 60):
        N(PIZZ, p + 12, fin, 0.5, 100)
        N(OHIT, p + 12, fin, 0.6, 96)
    N(TUBA, 36, fin, 0.6, 104)
    N(TIMP, 36, fin, 1.0, 112)
    N(GLOCK, 84, fin, 0.8, 80)
    D(CRASH, fin, 100)
    D(KICK, fin, 110)


def render_music():
    total = np.zeros((int(DUR * SR) + SR, 2))
    for prog, notes in TR.items():
        drum = prog == DRUM
        pm = pretty_midi.PrettyMIDI(initial_tempo=120)
        ins = pretty_midi.Instrument(program=0 if drum else prog, is_drum=drum)
        for cc, v in ((7, 110), (91, REV[prog]), (93, 10)):
            ins.control_changes.append(pretty_midi.ControlChange(number=cc, value=v, time=0))
        for num, v, tt in CC.get(prog, []):
            ins.control_changes.append(pretty_midi.ControlChange(number=num, value=int(np.clip(v, 0, 127)), time=max(tt, 0)))
        rr = rng(999 if drum else prog + 7)
        for p, s, d, v in notes:
            vv = int(np.clip(v + rr.uniform(-5, 5), 1, 127))
            ss = max(0.0, s + rr.uniform(-0.006, 0.006))
            ins.notes.append(pretty_midi.Note(velocity=vv, pitch=int(p), start=ss, end=ss + max(d, 0.03)))
        end = max(s + d for _, s, d, _ in notes)
        ins.control_changes.append(pretty_midi.ControlChange(number=7, value=110, time=end + 2.0))
        pm.instruments.append(ins)
        with tempfile.TemporaryDirectory() as tmp:
            mid, raw = os.path.join(tmp, "m.mid"), os.path.join(tmp, "m.wav")
            pm.write(mid)
            subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.5", "-r", str(SR), "-F", raw, SF2, mid], check=True,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            x, _ = sf.read(raw, always_2d=True)
        n = min(len(x), len(total))
        total[:n] += x[:n] * 10 ** (GAIN[prog] / 20)
    # Coupures franches : le silence de P39 (le micro reste seul) et celui d'après « Jamais. »
    t = np.arange(len(total)) / SR
    g = np.ones(len(total))

    def hole(a, b, fa=0.03, fb=0.03):
        g[:] *= 1 - np.clip((t - a) / fa, 0, 1) * np.clip((b - t) / fb, 0, 1)

    hole(S("P39"), S("P40", 0.4), 0.04, 0.02)
    hole(LE("g1", 0.04), S("P49") - 0.005, 0.05, 0.005)
    hole(W("n19", 3, -0.06), W("n19", 3, -0.005), 0.03, 0.005)
    total *= g[:, None]
    return total


# --------------------------------------------------------------------------------------------------------------
#  Mixage
# --------------------------------------------------------------------------------------------------------------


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
    build_score()
    music = render_music()[:n]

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
    gv, gm, gs = 1.0, 10 ** (2.5 / 20), 10 ** (1 / 20)
    print(f"voix {lufs(V * gv):.1f} LUFS | musique {lufs(music * gm):.1f} | bruitages {lufs(sfx * gs):.1f}")
    mix = V * gv + music * gm + sfx * gs
    L0 = lufs(mix)
    mix *= 10 ** ((-14.2 - L0) / 20)
    mix = limit(mix, -1.0)
    print(f"mixage {lufs(mix):.2f} LUFS, crête {20 * np.log10(np.max(np.abs(mix))):.2f} dBFS, {len(mix) / SR:.2f} s")
    sf.write("public/mix.wav", mix, SR, subtype="PCM_16")
    sf.write(f"{TMP}/musique.wav", music * gm, SR, subtype="PCM_16")
    sf.write(f"{TMP}/bruitages.wav", sfx * gs, SR, subtype="PCM_16")
    with open(f"{TMP}/evenements.txt", "w") as fh:
        for f, name, db in sorted(EVENTS):
            fh.write(f"{f:7.1f}  {name}  {db} dB\n")
    print(f"{len(EVENTS)} bruitages, {sum(len(v) for v in TR.values())} notes de musique")


if __name__ == "__main__":
    main()
