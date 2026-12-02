#!/usr/bin/env python3
"""Son du « Gardien du phare » : voix, ambiances et bruitages, mixage à -14 LUFS.
Sans musique depuis le 02/12 (demande de l'utilisateur) ; `mix --avec-musique` la remet.

  python3 son.py prep <voix-brute.mp3|wav>   -> voix.wav (48 kHz mono, démarre à 0,08 s, pauses > 0,9 s réduites)
  python3 timing.py voix.wav --offset 0      -> timing.json
  python3 son.py mix [--avec-musique]        -> out/mix.wav (+ musique.wav avec l'option)
  python3 son.py mux                         -> out/gardien-phare.mp4 (+ copie légère -tiktok.mp4)

Ambiances synthétisées (aucun fichier sous droits) : mer, pluie, vent, tonnerre, allumette, pas dans l'escalier,
crépitement de pellicule ; tic-tac Kenney (CC0). Avec --avec-musique, la musique (tools/make-music.py, FluidR3 GM, licence MIT) passe
du feutré (« nuit ») à la tension pendant la tempête, puis revient au feutré pour la révélation.
"""
import json
import os
import subprocess
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal

import shots as S

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(ROOT)
SR = 48000
OFFSET = 0.08

EXTERIOR = {2, 4, 10, 11, 12, 13, 15, 16, 17, 18, 32, 35}
INTERIOR = {1, 3, 5, 6, 7, 8, 9, 14, 27, 28, 29, 30, 31, 33, 34}
STORM = {19, 20, 21, 22, 23, 24, 25, 26}
STORM_INSIDE = {20, 21, 22, 23, 24}


def load(path):
    y, sr = sf.read(path, always_2d=True)
    y = y.mean(axis=1)
    if sr != SR:
        y = signal.resample_poly(y, SR, sr)
    return y.astype(np.float32)


def db(x):
    return 10 ** (x / 20)


# ------------------------------------------------------------------------------------------------ voix
def prep(path):
    y = load(path)
    env = np.convolve(np.abs(y), np.ones(480) / 480, mode='same')
    thr = max(env.max() * 0.04, 1e-4)
    loud = np.where(env > thr)[0]
    y = y[max(loud[0] - 480, 0):loud[-1] + 4800]
    # pauses trop longues (> 0,9 s) ramenées à 0,9 s : le récit reste posé sans blanc mort
    env = np.convolve(np.abs(y), np.ones(960) / 960, mode='same') > thr
    out, i, n = [], 0, len(y)
    while i < n:
        j = i
        while j < n and not env[j]:
            j += 1
        if j - i > int(0.9 * SR):
            out.append(y[i:i + int(0.45 * SR)])
            out.append(y[j - int(0.45 * SR):j])
        else:
            out.append(y[i:j])
        k = j
        while k < n and env[k]:
            k += 1
        out.append(y[j:k])
        i = k
    y = np.concatenate(out)
    y = np.concatenate([np.zeros(int(OFFSET * SR), np.float32), y])
    y = y / (np.abs(y).max() + 1e-6) * 0.89
    sf.write(os.path.join(ROOT, 'voix.wav'), y, SR, subtype='PCM_24')
    print(f'voix.wav : {len(y) / SR:.2f} s')


# ------------------------------------------------------------------------------------------------ synthèses
RNG = np.random.default_rng(1950)


def noise(n, color='white'):
    w = RNG.normal(0, 1, n).astype(np.float32)
    if color == 'brown':
        w = np.cumsum(w)
        w = signal.sosfilt(signal.butter(1, 20, 'hp', fs=SR, output='sos'), w)
    elif color == 'pink':
        b, a = [0.049922035, -0.095993537, 0.050612699, -0.004408786], [1, -2.494956002, 2.017265875, -0.522189400]
        w = signal.lfilter(b, a, w)
    return (w / (np.abs(w).max() + 1e-6)).astype(np.float32)


def band(x, lo=None, hi=None, order=2):
    if lo and hi:
        sos = signal.butter(order, [lo, hi], 'bp', fs=SR, output='sos')
    elif lo:
        sos = signal.butter(order, lo, 'hp', fs=SR, output='sos')
    else:
        sos = signal.butter(order, hi, 'lp', fs=SR, output='sos')
    return signal.sosfilt(sos, x).astype(np.float32)


def sea(n, muffled=False):
    t = np.arange(n) / SR
    out = []
    for ch in range(2):
        w = band(noise(n, 'brown'), hi=700 if not muffled else 260)
        swell = 0.35 + 0.65 * np.sin(np.pi * t / (7.3 + ch * 0.6) + ch * 1.3) ** 2
        foam = band(noise(n), lo=1800, hi=6000) * (np.sin(np.pi * t / (7.3 + ch * 0.6) + ch * 1.3) ** 8) * (0.0 if muffled else 0.25)
        out.append(w * swell + foam)
    return np.stack(out, 1)


def rain(n, muffled=False):
    out = []
    for ch in range(2):
        r = band(noise(n), lo=1200, hi=7000 if not muffled else 2500)
        flutter = 0.8 + 0.2 * band(noise(n), hi=3)
        out.append(r * flutter)
    return np.stack(out, 1)


def wind(n):
    t = np.arange(n) / SR
    out = []
    for ch in range(2):
        w = band(noise(n, 'pink'), lo=140, hi=900)
        gust = 0.45 + 0.55 * np.clip(np.sin(2 * np.pi * t / (5.1 + ch) + ch) * 0.5 + 0.5, 0, 1) ** 2
        out.append(w * gust)
    return np.stack(out, 1)


def thunder():
    n = int(3.2 * SR)
    t = np.arange(n) / SR
    rumble = band(noise(n, 'brown'), hi=220) * np.exp(-t / 0.9) * (1 - np.exp(-t / 0.05))
    crack = band(noise(n), lo=800) * np.exp(-t / 0.06) * 0.35
    m = rumble + crack
    return np.stack([m, m * 0.92], 1)


def match(ignite=True):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    scratch = band(noise(n), lo=1500, hi=9000) * np.exp(-t / 0.05) * 0.9
    out = scratch
    if ignite:
        whoosh = band(noise(n), lo=200, hi=1600) * (1 - np.exp(-t / 0.03)) * np.exp(-t / 0.25) * 0.8
        crackle = np.zeros(n, np.float32)
        for k in RNG.integers(int(0.08 * SR), int(0.85 * SR), 26):
            crackle[k:k + 60] += np.hanning(60).astype(np.float32) * RNG.uniform(0.2, 0.6)
        out = out + whoosh + band(crackle, lo=1000) * np.exp(-t / 0.4)
    return np.stack([out, out], 1)


def step():
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    thud = band(noise(n), hi=180) * np.exp(-t / 0.05) + np.sin(2 * np.pi * 70 * t) * np.exp(-t / 0.04) * 0.6
    return np.stack([thud, thud], 1) * 0.8


def crackle(n):
    x = np.zeros(n, np.float32)
    for k in RNG.integers(0, n - 100, int(n / SR * 9)):
        x[k:k + 24] += np.hanning(24).astype(np.float32) * RNG.uniform(0.1, 1.0)
    x = band(x, lo=900, hi=6000)
    return np.stack([x, x], 1)


def place(buf, clip, t0, gain):
    i = int(t0 * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(clip))
    buf[i:j] += clip[:j - i] * gain


def shot_curve(spans, members, n, fade=0.35):
    """Courbe 0..1 : 1 pendant les plans de l'ensemble, fondus de 0,35 s aux bords."""
    t = np.arange(n) / SR
    c = np.zeros(n, np.float32)
    for s, (a, b) in zip(S.SHOTS, spans):
        if s['n'] in members:
            c = np.maximum(c, np.clip(np.minimum((t - a + fade) / fade, (b + fade - t) / fade), 0, 1))
    return c[:, None]


# ------------------------------------------------------------------------------------------------ mixage
def mix():
    tm = json.load(open(os.path.join(ROOT, 'timing.json'), encoding='utf-8'))
    dur = tm['duration']
    spans = tm['shots']
    n = int(dur * SR)
    start = {s['n']: spans[i][0] for i, s in enumerate(S.SHOTS)}
    voice = load(os.path.join(ROOT, 'voix.wav'))[:n]
    voice = np.pad(voice, (0, n - len(voice)))
    t = np.arange(n) / SR
    music = np.zeros((n, 2), np.float32)
    if '--avec-musique' in sys.argv:  # 02/12 : musique retirée à la demande de l'utilisateur
        music_path = os.path.join(ROOT, 'musique.wav')
        if '--keep-music' not in sys.argv or not os.path.exists(music_path):  # la musique suit le calage du moment
            parts = f"nuit@0,tension@{start[19]:.2f},nuit@{start[27]:.2f}"
            subprocess.run([sys.executable, os.path.join(REPO, 'tools', 'make-music.py'), music_path, '--duree',
                            f'{dur + 0.5:.2f}', '--parties', parts, '--bpm', '72'], check=True)
        music_y, msr = sf.read(music_path, always_2d=True)
        if msr != SR:
            music_y = signal.resample_poly(music_y, SR, msr, axis=0)
        m = music_y[:n].astype(np.float32)
        music[:len(m)] = m[:, :2] if m.shape[1] >= 2 else np.repeat(m, 2, 1)
        # la musique s'efface sous la voix (enveloppe lissée de la voix)
        env = np.abs(voice)
        env = signal.sosfilt(signal.butter(1, 3, 'lp', fs=SR, output='sos'), env)
        env = np.clip(env / (env.max() + 1e-6) * 3, 0, 1)[:, None]
        music *= (1 - 0.40 * env) * db(-6)
        music *= np.clip((dur - t) / 1.2, 0, 1)[:, None]  # la musique s'éteint avec l'image
    # ambiances
    amb = np.zeros((n, 2), np.float32)
    amb += sea(n) * shot_curve(spans, EXTERIOR, n) * db(-20)
    amb += sea(n, muffled=True) * shot_curve(spans, INTERIOR, n) * db(-27)
    storm_out = shot_curve(spans, STORM - STORM_INSIDE, n)
    storm_in = shot_curve(spans, STORM_INSIDE, n)
    amb += rain(n) * storm_out * db(-21) + rain(n, muffled=True) * storm_in * db(-23)
    amb += wind(n) * (storm_out * db(-19) + storm_in * db(-24))
    amb += sea(n) * storm_out * db(-16)
    amb += crackle(n) * db(-40)
    # bruitages calés sur les plans
    from montage import PARAMS
    place(amb, match(True), start[1] + 0.02, db(-12))
    place(amb, match(False), start[22] + 0.15, db(-16))
    place(amb, match(False), start[22] + 0.75, db(-17))
    place(amb, match(True), start[24] + 0.10, db(-11))
    for s_n in (19, 21):
        for st in PARAMS.get(s_n, {}).get('strikes', []):
            place(amb, thunder(), start[s_n] + st + 0.05, db(-9))
    tick = [load(os.path.join(REPO, 'assets', 'sfx-kenney', f'tick_00{k}.wav')) for k in (1, 2)]
    i7 = [s['n'] for s in S.SHOTS].index(7)
    k = 0
    tt = spans[i7][0] + 0.05
    while tt < spans[i7][1] + 0.4:
        place(amb, np.stack([tick[k % 2]] * 2, 1), tt, db(-14))
        tt += 0.5
        k += 1
    for s_n in (5, 6, 33):
        a, b = spans[[s['n'] for s in S.SHOTS].index(s_n)]
        tt = a + 0.12
        while tt < b - 0.1:
            place(amb, step(), tt, db(-22))
            tt += 0.55
    # somme, loudness -14 LUFS, limiteur doux
    mixdown = np.repeat(voice[:, None], 2, 1) * db(-1) + music + amb
    meter = pyln.Meter(SR)
    loud = meter.integrated_loudness(mixdown)
    mixdown *= db(-14 - loud)
    peak = np.abs(mixdown).max()
    if peak > db(-1.2):  # limiteur doux au-dessus de -1,2 dBFS
        thr = db(-1.2)
        over = np.abs(mixdown) > thr * 0.8
        mixdown[over] = np.sign(mixdown[over]) * (thr * 0.8 + (thr * 0.2) * np.tanh((np.abs(mixdown[over]) - thr * 0.8) / (thr * 0.2)))
    final_loud = meter.integrated_loudness(mixdown)
    os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
    sf.write(os.path.join(ROOT, 'out', 'mix.wav'), mixdown, SR, subtype='PCM_24')
    print(f'out/mix.wav : {dur:.2f} s, {final_loud:.1f} LUFS, crête {20 * np.log10(np.abs(mixdown).max() + 1e-9):.1f} dBFS')


def mux():
    v = os.path.join(ROOT, 'out', 'video-muette.mp4')
    a = os.path.join(ROOT, 'out', 'mix.wav')
    final = os.path.join(ROOT, 'out', 'gardien-phare.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-i', a, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', final], check=True)
    light = final.replace('.mp4', '-tiktok.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', final, '-c:v', 'libx264', '-crf', '23', '-maxrate', '6M',
                    '-bufsize', '12M', '-preset', 'slow', '-tune', 'film', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
                    '-b:a', '192k', '-movflags', '+faststart', light], check=True)
    for p in (final, light):
        size = os.path.getsize(p) / 1e6
        print(f'{os.path.basename(p)} : {size:.1f} Mo')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'prep':
        prep(sys.argv[2])
    elif cmd == 'mix':
        mix()
    elif cmd == 'mux':
        mux()
    else:
        print(__doc__)
