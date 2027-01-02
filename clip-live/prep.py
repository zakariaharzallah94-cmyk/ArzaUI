"""Clip de live « à la française » : coupe les blancs, passe en 1080×1920 (lanczos + netteté),
et écrit src/clip.json (durée, sous-titres recalés, coups de zoom, coupes, effets sonores).
Les temps des sous-titres viennent d'une transcription faster-whisper (modèle medium) relue à la main."""
import json
import subprocess

FPS = 30
SRC = "src_in/source.mov"
# Passages gardés (secondes de la vidéo d'origine) : on enlève les temps morts.
KEEP = [(1.45, 5.5), (6.9, 7.95), (8.5, 9.5), (11.05, 14.3), (18.2, 19.6)]
# Sous-titres (temps d'origine) : 1 à 3 mots, *mot-clé* en jaune.
CAPS = [
    (2.16, 2.96, "BAH VOILÀ"),
    (2.98, 3.27, "J'ME DIS"),
    (3.28, 3.9, "T'ES EN TRAIN"),
    (3.92, 4.25, "DE JOUER À UN JEU"),
    (4.26, 4.41, "OÙ FAUT"),
    (4.42, 4.76, "*PÉTER* 💨"),
    (4.78, 5.07, "MAIS T'ES"),
    (5.08, 5.5, "*FOU* OU QUOI ?! 😭"),
    (7.0, 7.95, "IL EST *DRÔLE* 😂"),
    (8.55, 9.5, "*OH NON* 😭"),
    (11.3, 11.54, "OUAIS"),
    (11.54, 12.06, "JE TE CASSE"),
    (12.06, 12.95, "LES *C•UILLES* 💀"),
    (13.0, 14.3, "😭😭😭"),
    (18.6, 19.6, "*ALLEZ* !"),
]
# Temps forts (d'origine) : zoom sec sur la facecam ; "shake" = secousse ; sfx = effet sonore.
HITS = [
    (2.5, "laugh", "boom"),
    (4.42, "zoom", "fart"),
    (5.08, "zoom", "boom"),
    (8.6, "shake", "boom"),
    (12.06, "zoom", "boom"),
]


def remap(t):
    acc = 0.0
    for a, b in KEEP:
        if t < a:
            return acc
        if t <= b:
            return acc + (t - a)
        acc += b - a
    return acc


parts = []
for i, (a, b) in enumerate(KEEP):
    parts.append(f"[0:v]trim={a}:{b},setpts=PTS-STARTPTS[v{i}];[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b - a - 0.03:.3f}:d=0.03[a{i}]")
labels = "".join(f"[v{i}][a{i}]" for i in range(len(KEEP)))
graph = ";".join(parts) + f";{labels}concat=n={len(KEEP)}:v=1:a=1[v][a];[v]scale=1080:1920:flags=lanczos,unsharp=5:5:0.6:5:5:0.0,fps={FPS}[vo]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-filter_complex", graph, "-map", "[vo]", "-map", "[a]", "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "public/cut.mp4"], check=True)

dur = sum(b - a for a, b in KEEP)
f = lambda t: round(remap(t) * FPS)
cuts = []
acc = 0.0
for a, b in KEEP[:-1]:
    acc += b - a
    cuts.append(round(acc * FPS))
out = {
    "duration": round(dur * FPS),
    "captions": [{"from": f(a), "to": f(b), "text": t} for a, b, t in CAPS],
    "hits": [{"at": f(t), "kind": k, "sfx": s} for t, k, s in HITS],
    "cuts": cuts,
}
json.dump(out, open("src/clip.json", "w"), ensure_ascii=False, indent=1)
print(f"durée {dur:.2f} s = {out['duration']} images ; coupes {cuts}")
