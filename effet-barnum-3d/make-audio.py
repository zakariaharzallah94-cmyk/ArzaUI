"""Bande-son de « L'effet Zeigarnik » (style studio premium) : musique légère + effets, par synthèse, déterministe.

public/sfx/*.wav, placés par des <Sequence> dans Composition.tsx :
music (pop douce à 96 BPM, accords Fmaj7 / G6 / Em7 / Am7, arpège pincé, pad, petit kick, shaker),
pop (étiquette), blip, ding / ding2 / ding3 (une boucle se ferme, de plus en plus aigu), kaching (le client paie),
stamp (tampon « PAYÉ »), poof (les anneaux éclatent), uhoh (tête vide), tick (horloge de nuit), spin (les boucles
tournent), scribble (il écrit), chime (le cerveau lâche prise), sparkle, whoosh (coupe), click + success (abonnement).
"""
import json
import os
import wave

import numpy as np

SR = 48000
FPS = 30
V = json.load(open("src/voice.json"))
DUR = V["duration"] / FPS
rng = np.random.default_rng(5)
os.makedirs("public/sfx", exist_ok=True)


def seg(d):
    return np.arange(int(d * SR)) / SR


def lowpass(x, k):
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[k:] - c[:-k]) / k
    return np.pad(y, (k // 2, len(x) - len(y) - k // 2))


def noise(n):
    return rng.normal(size=n)


def env(x, a, d):
    return np.minimum(x / max(a, 1e-4), 1) * np.exp(-x * d)


def save(name, y, peak=0.9):
    y = np.asarray(y, dtype=np.float64)
    m = np.max(np.abs(y)) or 1
    y = y / m * peak
    with wave.open(f"public/sfx/{name}.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    print("ok", name, f"{len(y) / SR:.2f} s")


def place(buf, s, at, g=1.0):
    i = int(at * SR)
    j = min(i + len(s), len(buf))
    if 0 <= i < len(buf):
        buf[i:j] += s[: j - i] * g


def note(f0, d, decay=6.0, bright=0.35):
    """Note pincée (corde / marimba douce) : fondamentale + harmoniques qui s'éteignent vite."""
    x = seg(d)
    y = np.sin(2 * np.pi * f0 * x) + bright * np.sin(2 * np.pi * 2 * f0 * x) * np.exp(-x * 8) + 0.12 * np.sin(2 * np.pi * 3 * f0 * x) * np.exp(-x * 14)
    return y * env(x, 0.004, decay)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


# ------------------------------------------------------------------ musique
BPM = 96
beat = 60 / BPM
bar = 4 * beat
CHORDS = [[53, 57, 60, 64], [55, 59, 62, 64], [52, 55, 59, 62], [57, 60, 64, 67]]  # Fmaj7 G6 Em7 Am7
x = seg(DUR + 1)
music = np.zeros(len(x))
t = 0.0
k = 0
while t < DUR + 1:
    ch = CHORDS[k % 4]
    # pad doux (accord tenu, attaque lente)
    xx = seg(bar)
    pad = sum(np.sin(2 * np.pi * hz(m) * xx + i) for i, m in enumerate(ch)) * np.minimum(xx / 0.4, 1) * np.minimum((bar - xx) / 0.3, 1)
    place(music, lowpass(pad, 6) * 0.05, t)
    # basse
    place(music, note(hz(ch[0] - 24), beat * 1.8, 2.5, 0.1) * 0.22, t)
    place(music, note(hz(ch[0] - 24), beat * 1.8, 2.5, 0.1) * 0.16, t + 2 * beat)
    # arpège pincé en croches
    arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12, ch[2] + 12]
    for i, m in enumerate(arp):
        place(music, note(hz(m), 0.5, 7, 0.45) * (0.075 if i % 2 == 0 else 0.055), t + i * beat / 2)
    # petit kick + shaker
    for b in range(4):
        xx = seg(0.25)
        if b in (0, 2):
            place(music, np.sin(2 * np.pi * (45 + 60 * np.exp(-xx * 35)) * xx) * env(xx, 0.002, 14) * 0.3, t + b * beat)
        for h in (0, 0.5):
            xx = seg(0.06)
            place(music, (noise(xx.size) - lowpass(noise(xx.size), 2)) * env(xx, 0.001, 70) * (0.035 if h else 0.02), t + (b + h) * beat)
    t += bar
    k += 1
music *= np.minimum(x / 0.6, 1)
save("music", music[: int(DUR * SR)], 0.8)

# ------------------------------------------------------------------ effets
x = seg(0.25)
save("pop", np.sin(2 * np.pi * np.cumsum(500 + 900 * np.exp(-x * 40)) / SR) * env(x, 0.002, 22))
x = seg(0.18)
save("blip", np.sin(2 * np.pi * np.cumsum(700 + 500 * (1 - np.exp(-x * 30))) / SR) * env(x, 0.002, 25))
x = seg(1.6)
save("ding", sum(a * np.sin(2 * np.pi * f * x) * env(x, 0.002, d) for f, a, d in [(1760, 1.0, 3.2), (2637, 0.5, 4.5), (3520, 0.25, 6), (880, 0.3, 2.5)]), 0.7)
# Scintillement doré : arpège montant très rapide + poussière aiguë
sh = np.zeros(int(1.8 * SR))
for i, m in enumerate([72, 76, 79, 83, 84, 88, 91, 95, 96]):
    place(sh, note(hz(m), 1.0, 5, 0.3), i * 0.045, 0.5)
xx = seg(1.8)
sh += (noise(xx.size) - lowpass(noise(xx.size), 2)) * np.exp(-xx * 3) * 0.06 * (np.sin(2 * np.pi * 22 * xx) > 0.6)
save("shimmer", sh, 0.75)
sp = np.zeros(int(0.8 * SR))
for i, m in enumerate([96, 100, 103]):
    place(sp, note(hz(m), 0.5, 9, 0.2), i * 0.06, 0.6)
save("sparkle", sp, 0.6)
uh = np.zeros(int(0.9 * SR))
place(uh, note(hz(67), 0.5, 6, 0.6), 0.0)
place(uh, note(hz(62), 0.6, 5, 0.6), 0.2)
save("uhoh", uh, 0.7)
x = seg(1.2)
lift = lowpass(noise(x.size), 4) * np.sin(np.pi * x / 1.2) ** 2 * 0.6 + np.sin(2 * np.pi * np.cumsum(600 + 900 * x) / SR) * np.sin(np.pi * x / 1.2) ** 2 * 0.25
save("lift", lift, 0.7)
x = seg(0.9)
save("whoosh", lowpass(noise(x.size), 6) * np.sin(np.pi * np.clip(x / 0.8, 0, 1)) ** 2)
x = seg(0.12)
save("click", (noise(x.size) - lowpass(noise(x.size), 2)) * env(x, 0.0005, 90) * 0.6 + np.sin(2 * np.pi * 1900 * x) * env(x, 0.0005, 60) * 0.5)
su = np.zeros(int(1.4 * SR))
place(su, note(hz(84), 1.0, 4, 0.3), 0)
place(su, note(hz(91), 1.2, 3.5, 0.3), 0.11)
save("success", su, 0.7)

# --- Effets propres à l'effet Zeigarnik ----------------------------------------------------------------
x = seg(1.4)
for name, k in (("ding2", 2 ** (4 / 12)), ("ding3", 2 ** (7 / 12))):
    save(name, sum(a * np.sin(2 * np.pi * f * k * x) * env(x, 0.002, d) for f, a, d in [(1760, 1.0, 3.4), (2637, 0.45, 4.8), (3520, 0.2, 6), (880, 0.3, 2.6)]), 0.7)
kc = np.zeros(int(1.2 * SR))
xx = seg(0.05)
place(kc, (noise(xx.size) - lowpass(noise(xx.size), 2)) * env(xx, 0.0005, 80) * 0.6, 0.0)
place(kc, note(hz(88), 0.9, 4, 0.5), 0.05, 0.8)
place(kc, note(hz(93), 1.0, 3.5, 0.5), 0.14, 0.8)
save("kaching", kc, 0.7)
x = seg(0.35)
save("stamp", np.sin(2 * np.pi * np.cumsum(70 + 160 * np.exp(-x * 30)) / SR) * env(x, 0.001, 16) + lowpass(noise(x.size), 3) * env(x, 0.001, 40) * 0.5, 0.85)
po = np.zeros(int(1.2 * SR))
xx = seg(0.5)
place(po, lowpass(noise(xx.size), 3) * env(xx, 0.004, 9) * 0.7, 0.0)
for i, m in enumerate([96, 91, 100, 95, 103]):
    place(po, note(hz(m), 0.4, 10, 0.2), 0.02 + i * 0.035, 0.35)
save("poof", po, 0.7)
x = seg(0.09)
tk = (noise(x.size) - lowpass(noise(x.size), 2)) * env(x, 0.0004, 120) * 0.5 + np.sin(2 * np.pi * 2400 * x) * env(x, 0.0004, 90) * 0.4
tick = np.zeros(int(2.2 * SR))
for i in range(4):
    place(tick, tk * (1.0 if i % 2 == 0 else 0.7), i * 0.5)
save("tick", tick, 0.6)
x = seg(1.1)
sp = lowpass(noise(x.size), 5) * np.sin(np.pi * x / 1.1) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * x)) + np.sin(2 * np.pi * np.cumsum(300 + 500 * x) / SR) * np.sin(np.pi * x / 1.1) ** 2 * 0.15
save("spin", sp, 0.6)
x = seg(1.3)
sc = np.zeros(x.size)
for i in range(9):
    xx = seg(0.09 + 0.04 * rng.random())
    place(sc, (noise(xx.size) - lowpass(noise(xx.size), 3)) * np.sin(np.pi * xx / xx[-1]) * 0.5, 0.02 + i * 0.13 + 0.03 * rng.random())
save("scribble", sc, 0.5)
ch = np.zeros(int(2.0 * SR))
for i, m in enumerate([72, 76, 79, 84, 88]):
    place(ch, note(hz(m), 1.4, 2.6, 0.3), i * 0.09, 0.55)
save("chime", ch, 0.7)
