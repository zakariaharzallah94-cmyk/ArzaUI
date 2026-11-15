"""Cale la voix off (public/voix-off.mp3) sur les sous-titres et la mixe avec le son du rendu.

Usage : python3 mix-voix.py out/deux-cerveaux-9x16.mp4 out/deux-cerveaux-9x16-voix.mp4
Chaque entrée : (début, fin) du morceau dans la voix off, instant (s) où il démarre dans la vidéo.
Les découpes tombent au milieu des silences repérés avec ffmpeg silencedetect.
"""
import subprocess
import sys

SEGMENTS = [
    (0.10, 1.36, 0.38),   # La métacognition,
    (1.36, 2.76, 2.45),   # ce n'est pas un mot compliqué.
    (2.76, 4.18, 4.32),   # C'est juste la différence...
    (4.18, 5.48, 6.15),   # entre ces deux cerveaux.
    (5.48, 6.82, 10.05),  # Le premier réagit.
    (6.82, 8.11, 16.72),  # Le second se demande :
    (8.11, 9.12, 19.72),  # « Est-ce que c'est vrai ? »
    (9.12, 10.68, 26.38),  # Le premier relit bêtement.
    (10.68, 11.90, 30.88),  # Le second se teste...
    (11.90, 12.85, 33.72),  # pour voir ce qu'il a...
    (12.85, 14.00, 36.55),  # vraiment retenu.
    (14.00, 15.62, 43.38),  # Le premier défend son ego.
    (15.62, 16.70, 48.38),  # Le second doute...
    (16.70, 18.12, 51.05),  # de sa propre réalité.
    (18.12, 19.45, 55.22),  # C'est ça, l'éveil.
    (19.45, 21.20, 57.22),  # Abonne-toi pour enlever ta bâche.
]

TEMPO = 1.22  # voix accélérée (plus dynamique), sans changer sa hauteur

src, dst = sys.argv[1], sys.argv[2]
parts, labels = [], []
for i, (a, b, t) in enumerate(SEGMENTS):
    ms = int(t * 1000)
    parts.append(
        f"[1:a]atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={TEMPO},afade=t=in:d=0.02,"
        f"afade=t=out:st={(b - a) / TEMPO - 0.04:.3f}:d=0.04,adelay={ms}|{ms}[v{i}]"
    )
    labels.append(f"[v{i}]")
graph = (
    ";".join(parts)
    + ";"
    + "".join(labels)
    + f"amix=inputs={len(SEGMENTS)}:normalize=0,volume=1.6,aresample=48000[voice];"
    + "[0:a]volume=0.55,aresample=48000[sfx];[voice][sfx]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]"
)
subprocess.run(
    ["ffmpeg", "-v", "error", "-y", "-i", src, "-i", "public/voix-off.mp3", "-filter_complex", graph,
     "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
     "-movflags", "+faststart", dst],
    check=True,
)
print("ok", dst)
