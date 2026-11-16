"""Fabrique la bande-son (public/sfx.wav, 20 s) par synthèse, sans fichier externe.

- nappe grave et tendue (coupée net pendant l'arrêt du temps) ;
- grondement + cliquetis de rails qui accélèrent quand le train approche ;
- sifflet de train lointain à la frame 150 ;
- silence total de 330 à 450, sauf UN battement de cœur grave ;
- pulsations graves sur le levier rouge pendant le CTA ;
- silence à la coupe au noir (frame 597).
Tout est déterministe (graine fixe).
"""
import wave

import numpy as np

SR = 48000
FPS = 30
N = SR * 20
t = np.arange(N) / SR
rng = np.random.default_rng(11)
f2s = lambda f: f / FPS  # frame -> secondes


def ramp(t0, t1):
    return np.clip((t - t0) / max(t1 - t0, 1e-6), 0, 1)


def lowpass(x, k):
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[k:] - c[:-k]) / k
    return np.pad(y, (k // 2, len(x) - len(y) - k // 2))


def place(buf, sound, at):
    i = int(at * SR)
    j = min(i + len(sound), len(buf))
    if i < len(buf):
        buf[i:j] += sound[: j - i]


# Le monde « tourne » avant l'arrêt du temps et après la reprise.
STOP, RESUME, BLACK = f2s(330), f2s(450), f2s(597)
world = (1 - ramp(STOP - 0.12, STOP)) + ramp(RESUME, RESUME + 0.9)
world *= 1 - ramp(BLACK - 0.03, BLACK)

# --- Nappe grave tendue : deux notes proches qui battent + quinte, trémolo lent ---
drone = np.zeros(N)
for f, a in [(55.0, 1.0), (55.7, 0.8), (82.4, 0.45), (110.4, 0.25), (164.0, 0.12)]:
    drone += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6))
drone *= 0.55 + 0.45 * np.sin(2 * np.pi * 0.13 * t)
drone *= (0.35 + 0.65 * ramp(0, 10)) * ramp(0, 0.6)

# --- Le train : il approche de 150 à 330, repart lentement après 450 ---
approach = ramp(f2s(150), STOP) ** 1.6 * (t < RESUME) + (0.55 + 0.45 * ramp(RESUME, 20)) * (t >= RESUME)
rumble = lowpass(rng.normal(size=N), 400) * 22 * approach
rumble *= 0.75 + 0.25 * np.sin(2 * np.pi * 7 * t)

# Cliquetis de rails : paires « clac-clac » dont l'intervalle se resserre.
def clack(freq):
    d = np.arange(int(0.07 * SR)) / SR
    return (np.sin(2 * np.pi * freq * d) * 0.6 + lowpass(rng.normal(size=d.size), 6) * 0.9) * np.exp(-d * 70)


clicks = np.zeros(N)
at = f2s(150) + 0.4
while at < BLACK:
    if STOP <= at < RESUME:  # rien pendant l'arrêt du temps
        at = RESUME + 0.25
        continue
    k = ramp(f2s(150), STOP)[int(at * SR)] if at < STOP else 0.35 + 0.65 * ramp(RESUME, 20)[int(at * SR)]
    amp = 0.15 + 0.85 * k
    place(clicks, clack(1500) * amp, at)
    place(clicks, clack(1150) * amp * 0.8, at + 0.085)
    at += 0.95 - 0.68 * k  # de 0,95 s à 0,27 s entre deux paires

# Sifflet lointain à 150 : accord de vapeur, feutré, avec un écho.
d = np.arange(int(1.7 * SR)) / SR
whistle = sum(a * np.sin(2 * np.pi * f * (1 - 0.012 * d) * d) for f, a in [(392, 1.0), (494, 0.8), (587, 0.7), (784, 0.25)])
whistle += lowpass(rng.normal(size=d.size), 10) * 1.2
whistle *= np.minimum(d / 0.12, 1) * np.exp(-np.maximum(d - 1.0, 0) * 5)
whistle = lowpass(whistle, 24) * 0.5
sifflet = np.zeros(N)
place(sifflet, whistle, f2s(150))
place(sifflet, whistle * 0.35, f2s(150) + 0.42)

# --- Arrêt du temps : un seul battement de cœur grave (« poum-poum ») ---
def thump(freq, dur, decay):
    d = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * (freq + 30 * np.exp(-d * 30)) * d) * np.exp(-d * decay) * np.minimum(d / 0.008, 1)


heart = np.zeros(N)
place(heart, thump(58, 0.5, 9) * 1.0, STOP + 0.28)
place(heart, thump(50, 0.55, 8) * 0.75, STOP + 0.55)

# --- CTA : pulsations graves du levier, calées sur les pics de la lueur rouge ---
pulses = np.zeros(N)
for frame in (467, 501, 535, 569):
    d = np.arange(int(0.8 * SR)) / SR
    pulses_env = np.sin(np.pi * np.clip(d / 0.5, 0, 1)) ** 2
    place(pulses, np.sin(2 * np.pi * 46 * d) * pulses_env * 0.9, f2s(frame) - 0.25)
pulses *= 1 - ramp(BLACK - 0.03, BLACK)

mix = drone * 0.2 * world + rumble * 0.5 * world + clicks * 0.3 * world + sifflet * 0.35 + heart * 0.9 + pulses * 0.55
mix = np.tanh(mix * 1.2) / np.max(np.abs(np.tanh(mix * 1.2))) * 0.85
mix[int(BLACK * SR):] = 0
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
