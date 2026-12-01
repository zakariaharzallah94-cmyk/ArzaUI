#!/usr/bin/env python3
"""Musique de fond jouée par de vrais instruments échantillonnés (soundfont General MIDI FluidR3, licence MIT,
paquet `fluid-soundfont-gm`) : composée en MIDI (pretty_midi) puis rendue par fluidsynth. 100 % déterministe.

Usage :
  python3 tools/make-music.py <sortie.wav> --duree 25 [--bpm 96] [--parties "doux@0,nuit@10.3,dore@18.4"] [--lufs -20]

Humeurs (une par passage, changement à la mesure la plus proche du temps donné, en secondes de vidéo) :
  doux    pop douce : piano électrique, nappe chaude, basse au doigt, batterie légère (clap, charleston), marimba
  nuit    feutré : nappe + cordes, piano acoustique en arpèges lents, célesta qui scintille, pas de batterie
  dore    lumineux : glockenspiel + cordes + piano électrique, batterie complète (dénouement, révélation)
  tension accords mineurs tenus, basse qui pulse, pas de mélodie (suspense, piège, biais qui se referme)
La sortie est en stéreo 48 kHz, normalisée (LUFS intégré, -20 par défaut : on la baisse encore sous la voix).
"""
import argparse
import os
import random
import subprocess
import sys
import tempfile

import numpy as np
import pretty_midi
import pyloudnorm as pyln
import soundfile as sf

SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
# Progressions (accords en notes MIDI, basse = fondamentale grave).
MAJ = [  # Fa maj7, Sol 6, Mi m7, La m7 (la couleur « ARZA » de make-audio.py)
    ([53, 57, 60, 64], 41),
    ([55, 59, 62, 64], 43),
    ([52, 55, 59, 62], 40),
    ([57, 60, 64, 67], 45),
]
MIN = [  # La m(add9), Fa maj7, Ré m7, Mi 7 (tension qui appelle la résolution)
    ([57, 60, 64, 71], 45),
    ([53, 57, 60, 64], 41),
    ([50, 53, 57, 60], 38),
    ([52, 56, 59, 62], 40),
]
# Programmes General MIDI (0-127).
EP, PIANO, CELESTA, GLOCK, MARIMBA, BASS, STRINGS, PAD = 4, 0, 8, 9, 12, 33, 48, 89
KICK, SIDE, CLAP, HAT, OHAT, SHAKER = 36, 37, 39, 42, 46, 82


def parse_parts(s):
    parts = []
    for item in s.split(","):
        mood, _, t = item.strip().partition("@")
        parts.append((float(t or 0), mood))
    return sorted(parts)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--duree", type=float, required=True, help="durée en secondes")
    ap.add_argument("--bpm", type=float, default=96)
    ap.add_argument("--parties", default="doux@0")
    ap.add_argument("--lufs", type=float, default=-20)
    ap.add_argument("--graine", type=int, default=7)
    a = ap.parse_args()

    rnd = random.Random(a.graine)  # humanisation déterministe (vélocités, micro-décalages)
    beat = 60.0 / a.bpm
    bar = 4 * beat
    nbars = int(a.duree / bar) + 2
    parts = parse_parts(a.parties)

    def mood_at(t):
        m = parts[0][1]
        for t0, mo in parts:
            if t + 1e-6 >= t0 - bar / 2:  # change à la mesure la plus proche
                m = mo
        return m

    pm = pretty_midi.PrettyMIDI(initial_tempo=a.bpm)
    inst = {}

    def track(prog, drum=False, rev=50, cho=20, vol=100):
        key = ("d" if drum else "") + str(prog)
        if key not in inst:
            i = pretty_midi.Instrument(program=prog, is_drum=drum)
            for cc, v in ((7, vol), (91, rev), (93, cho)):
                i.control_changes.append(pretty_midi.ControlChange(number=cc, value=v, time=0))
            inst[key] = i
            pm.instruments.append(i)
        return inst[key]

    def note(prog, pitch, start, dur, vel, drum=False, **kw):
        v = max(1, min(127, int(vel + rnd.uniform(-6, 6))))
        s = max(0.0, start + rnd.uniform(-0.008, 0.008))
        track(prog, drum, **kw).notes.append(pretty_midi.Note(velocity=v, pitch=pitch, start=s, end=s + dur))

    for b in range(nbars):
        t = b * bar
        mood = mood_at(t)
        chord, root = (MIN if mood == "tension" else MAJ)[b % 4]
        first = b == 0
        if mood == "doux":
            for p in chord:
                note(PAD, p, t, bar, 38, rev=70, vol=80)
            for off in (0, 1.5, 3):  # piano électrique : petites touches syncopées
                for p in chord[1:]:
                    note(EP, p + 12, t + off * beat, beat * 0.9, 58)
            note(BASS, root, t, beat * 1.6, 78)
            note(BASS, root + 7, t + 2 * beat, beat * 0.9, 66)
            note(BASS, root + 12, t + 3.5 * beat, beat * 0.4, 58)
            if not first:
                for k in range(8):
                    note(HAT, HAT, t + k * beat / 2, 0.05, 52 if k % 2 else 64, drum=True)
                for k in (0, 2):
                    note(KICK, KICK, t + k * beat, 0.1, 82, drum=True)
                for k in (1, 3):
                    note(CLAP, CLAP, t + k * beat, 0.1, 58, drum=True)
            if b % 2 == 1:  # marimba : motif de 3 notes, une mesure sur deux
                for k, p in enumerate((chord[3] + 12, chord[2] + 12, chord[1] + 12)):
                    note(MARIMBA, p, t + (2.5 + k * 0.5) * beat, beat * 0.5, 62)
        elif mood == "nuit":
            for p in chord:
                note(PAD, p, t, bar, 44, rev=90, vol=85)
                note(STRINGS, p - 12 if p > 60 else p, t, bar, 34, rev=90, vol=70)
            for k in range(8):  # arpège lent, doux
                p = chord[k % 4] + (12 if k >= 4 else 0)
                note(PIANO, p, t + k * beat / 2, beat * 1.2, 40, rev=90)
            note(BASS, root, t, bar * 0.95, 50, rev=60, vol=80)
            if b % 2 == 0:
                for k in (0, 1):
                    note(CELESTA, chord[3] + 24 - 5 * k, t + (1 + 2 * k) * beat, beat, 36, rev=100)
        elif mood == "dore":
            for p in chord:
                note(STRINGS, p, t, bar, 56, rev=70)
                note(PAD, p, t, bar, 36, rev=70, vol=80)
            for off in (0, 1, 1.5, 2.5, 3):
                for p in chord[1:]:
                    note(EP, p + 12, t + off * beat, beat * 0.45, 56)
            for k, p in enumerate((chord[3] + 24, chord[2] + 24, chord[3] + 24, chord[1] + 24)):
                note(GLOCK, p, t + k * beat, beat * 0.8, 58, rev=80)
            note(BASS, root, t, beat * 0.9, 84)
            note(BASS, root, t + 1.5 * beat, beat * 0.4, 70)
            note(BASS, root + 7, t + 2 * beat, beat * 0.9, 76)
            note(BASS, root + 12, t + 3 * beat, beat * 0.9, 70)
            for k in range(8):
                note(HAT, HAT, t + k * beat / 2, 0.05, 56 if k % 2 else 70, drum=True)
            for k in (0, 1.5, 2):
                note(KICK, KICK, t + k * beat, 0.1, 88, drum=True)
            for k in (1, 3):
                note(CLAP, CLAP, t + k * beat, 0.1, 66, drum=True)
            note(SHAKER, SHAKER, t + 3.5 * beat, 0.1, 50, drum=True)
        elif mood == "tension":
            for p in chord:
                note(PAD, p, t, bar, 46, rev=80, vol=85)
                note(STRINGS, p, t, bar, 40, rev=80, vol=75)
            for k in range(8):
                note(BASS, root, t + k * beat / 2, beat * 0.4, 64 if k % 2 == 0 else 50)
            note(KICK, KICK, t, 0.1, 70, drum=True)
            note(SIDE, SIDE, t + 3.5 * beat, 0.1, 40, drum=True)
        else:
            sys.exit(f"humeur inconnue : {mood}")

    with tempfile.TemporaryDirectory() as tmp:
        mid, raw = os.path.join(tmp, "m.mid"), os.path.join(tmp, "m.wav")
        pm.write(mid)
        subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.6", "-r", "48000", "-F", raw, SF2, mid], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        # Coupe à la durée, gain constant vers le LUFS visé (pas de compression qui pompe), crête ≤ −2 dBFS, fondu de fin.
        x, sr = sf.read(raw, always_2d=True)
        n = int(a.duree * sr)
        x = np.pad(x[:n], ((0, max(0, n - len(x))), (0, 0)))
        x = x * 10 ** ((a.lufs - pyln.Meter(sr).integrated_loudness(x)) / 20)
        x = x * min(1.0, 10 ** (-2 / 20) / max(np.abs(x).max(), 1e-9))
        fade = int(0.6 * sr)
        x[-fade:] *= np.linspace(1, 0, fade)[:, None]
        sf.write(a.out, x, sr, subtype="PCM_16")
    print(f"musique : {a.out} ({a.duree:.1f} s, {a.bpm:g} BPM, {len(pm.instruments)} instruments, parties {a.parties})")


if __name__ == "__main__":
    main()
