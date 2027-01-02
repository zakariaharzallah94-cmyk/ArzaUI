"""Cale la voix off sur la timeline fixe de 20 s (600 frames).

1. Transcrit la voix (faster-whisper) : instant de chaque mot.
2. Associe les mots aux 12 phrases de src/script.json et découpe chaque phrase.
3. Cherche le plus petit tempo (hauteur conservée) pour que chaque phrase démarre
   près de son repère (« anchor », en frames) et que tout tienne en 20 s.
4. Écrit public/voice.wav (20 s pile) et src/captions.json (frames d'affichage).

Usage : python3 align-voix.py public/voix-brute.mp3
        python3 align-voix.py --vide     (aucun TTS : voice.wav silencieux, textes aux repères)
"""
import difflib
import json
import re
import subprocess
import sys
import unicodedata

FPS = 30
DURATION = 600
END = 594  # la voix se tait avant la coupe au noir
GAP = 2  # frames entre deux phrases
EMPTY = sys.argv[1] == "--vide"
script = json.load(open("src/script.json"))


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


def schedule(durs, tempo):
    """Phrases posées l'une après l'autre, jamais avant leur repère."""
    starts, cursor = [], 0
    for s, d in zip(script, durs):
        start = max(s["anchor"], cursor)
        starts.append(start)
        cursor = start + round(d / tempo * FPS) + GAP
    return starts, cursor - GAP


if EMPTY:
    starts = [s["anchor"] for s in script]
    ends = [min(a + 6 + round(len(norm(s["spoken"])) * 1.55), DURATION) for a, s in zip(starts, script)]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", "20", "public/voice.wav"], check=True)
    tempo = None
else:
    import numpy as np
    from faster_whisper import WhisperModel

    src = sys.argv[1]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, dtype=np.float32)
    total = len(audio) / 16000
    model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
    segs, _ = model.transcribe(audio, language="fr", word_timestamps=True, vad_filter=False, initial_prompt="Le levier. La victime identifiable. Tape un, tape deux.")
    heard = [(norm(w.word), float(w.start), float(w.end)) for s in segs for w in s.words]
    heard = [h for h in heard if h[0]]
    words = [[i, norm(w), None, None] for i, s in enumerate(script) for w in s["spoken"].split() if norm(w)]
    sm = difflib.SequenceMatcher(None, [w[1] for w in words], [h[0] for h in heard], autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                words[i1 + k][2], words[i1 + k][3] = heard[j1 + k][1], heard[j1 + k][2]
        elif j2 > j1 and i2 > i1:
            t0, t1 = heard[j1][1], heard[j2 - 1][2]
            n = sum(len(words[i][1]) for i in range(i1, i2))
            acc = 0
            for i in range(i1, i2):
                words[i][2] = t0 + (t1 - t0) * acc / n
                acc += len(words[i][1])
                words[i][3] = t0 + (t1 - t0) * acc / n
    for i, w in enumerate(words):
        if w[2] is None:
            prev = next((words[j][3] for j in range(i - 1, -1, -1) if words[j][3] is not None), 0.0)
            nxt = next((words[j][2] for j in range(i + 1, len(words)) if words[j][2] is not None), total)
            w[2], w[3] = prev, nxt
    print(f"mots du script : {len(words)}, mots entendus : {len(heard)}, ressemblance : {sm.ratio():.2f}")

    # Bornes de chaque phrase dans l'enregistrement (coupe au milieu du silence qui suit).
    cuts = []
    for i in range(len(script)):
        ws = [w for w in words if w[0] == i]
        nxt = [w for w in words if w[0] == i + 1]
        t0 = max(ws[0][2] - 0.05, 0)
        t1 = min(ws[-1][3] + 0.16, (ws[-1][3] + nxt[0][2]) / 2 if nxt else total)
        cuts.append((t0, max(t1, ws[-1][3] + 0.04)))
    durs = [b - a for a, b in cuts]

    # Plus petit tempo qui respecte les repères.
    tempo = 1.0
    while tempo < 1.7:
        starts, end = schedule(durs, tempo)
        late = max(st - s["anchor"] - s["tol"] for st, s in zip(starts, script))
        if late <= 0 and end <= END:
            break
        tempo += 0.01
    starts, end = schedule(durs, tempo)
    ends = [st + round(d / tempo * FPS) for st, d in zip(starts, durs)]
    print(f"tempo : x{tempo:.2f} — fin de la voix à la frame {end}")
    for s, st, en in zip(script, starts, ends):
        print(f"  {s['id']:>4} {st:4d}-{en:4d} (repère {s['anchor']})")

    parts, labels = [], []
    for i, ((a, b), st) in enumerate(zip(cuts, starts)):
        ms = round(st / FPS * 1000)
        d = (b - a) / tempo
        parts.append(f"[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,atempo={tempo:.3f},afade=t=in:d=0.015,afade=t=out:st={max(d - 0.04, 0):.3f}:d=0.04,adelay={ms}|{ms}[v{i}]")
        labels.append(f"[v{i}]")
    graph = ";".join(parts) + ";" + "".join(labels) + f"amix=inputs={len(parts)}:normalize=0,apad,atrim=0:20,aresample=48000[a]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex", graph, "-map", "[a]", "-ac", "1", "public/voice.wav"], check=True)

# Affichage : chaque texte reste jusqu'au suivant du même emplacement.
cards = []
for i, s in enumerate(script):
    nxt = next((starts[j] for j in range(i + 1, len(script)) if script[j]["kind"] == s["kind"]), None)
    if s["kind"] == "top":
        # Sans texte suivant en haut : il s'efface quand le premier choix du CTA apparaît.
        first_choice = next((starts[j] for j in range(i + 1, len(script)) if script[j]["kind"] != "top"), 450)
        to = nxt - 1 if nxt is not None else max(first_choice - 3, 450)
        if to - ends[i] > 45:  # long silence après la phrase : le texte s'efface avant
            to = ends[i] + 30
    else:
        to = 597  # les choix et l'annonce restent jusqu'à la coupe au noir
    cards.append({"id": s["id"], "kind": s["kind"], "after": s.get("after"), "from": max(starts[i] - 2, 0), "to": to, "display": s["display"]})
json.dump({"tempo": tempo, "cards": cards}, open("src/captions.json", "w"), ensure_ascii=False, indent=1)
print("ok :", len(cards), "textes")
