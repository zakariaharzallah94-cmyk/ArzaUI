"""Cale la voix off sur les 5 parties de la vidéo, mot par mot.

1. Transcrit la voix (faster-whisper) pour connaître l'instant de chaque mot.
2. Associe ces mots aux phrases de src/script.json.
3. Découpe la voix en 5 parties et accélère chaque partie juste ce qu'il faut
   pour qu'elle tienne dans son créneau (hauteur de voix conservée).
4. Écrit public/voix/partN.mp3 et src/voice.json (groupes de mots, en frames).

Usage : python3 align-voix.py public/voix-off.mp3
        python3 align-voix.py --fake      (timings estimés, sans audio, pour les tests)
"""
import difflib
import json
import re
import subprocess
import sys
import unicodedata

FPS = 30
SECTIONS = [(0, 120), (120, 300), (300, 480), (480, 630), (630, 750)]  # frames, comme timeline.ts
LEAD = 3  # frames avant la voix dans chaque partie
TAIL = 6  # frames de marge à la fin de chaque partie
MIN_TEMPO, MAX_TEMPO = 1.0, 1.5
FAKE = sys.argv[1] == "--fake"
script = json.load(open("src/script.json"))


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


words = []  # [phrase, mot affiché, mot normalisé, début (s), fin (s)]
for i, s in enumerate(script):
    for w in s["text"].split():
        if norm(w):
            words.append([i, w, norm(w), None, None])
        elif words:  # ponctuation isolée (« ? », « : ») collée au mot précédent
            words[-1][1] += " " + w

if FAKE:
    t = 0.0
    for k, w in enumerate(words):
        if k and words[k - 1][0] != w[0]:
            t += 0.25
        w[3], w[4] = t, t + 0.08 + 0.055 * len(w[2])
        t = w[4] + 0.02
    total = t
else:
    import numpy as np
    from faster_whisper import WhisperModel

    src = sys.argv[1]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, dtype=np.float32)
    total = len(audio) / 16000
    model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
    segs, _ = model.transcribe(audio, language="fr", word_timestamps=True, vad_filter=False,
                               initial_prompt="La pensée de groupe. L'attaque ad hominem. Enlève ta bâche.")
    heard = [(norm(w.word), float(w.start), float(w.end)) for s in segs for w in s.words]
    heard = [h for h in heard if h[0]]
    a = [w[2] for w in words]
    b = [h[0] for h in heard]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                words[i1 + k][3], words[i1 + k][4] = heard[j1 + k][1], heard[j1 + k][2]
        elif j2 > j1 and i2 > i1:  # mots mal entendus : temps réparti au prorata des lettres
            t0, t1 = heard[j1][1], heard[j2 - 1][2]
            n = sum(len(words[i][2]) for i in range(i1, i2))
            acc = 0
            for i in range(i1, i2):
                words[i][3] = t0 + (t1 - t0) * acc / n
                acc += len(words[i][2])
                words[i][4] = t0 + (t1 - t0) * acc / n
    for i, w in enumerate(words):  # mots sans équivalent : interpolation entre voisins
        if w[3] is None:
            prev = next((words[j][4] for j in range(i - 1, -1, -1) if words[j][4] is not None), 0.0)
            nxt = next((words[j][3] for j in range(i + 1, len(words)) if words[j][3] is not None), total)
            w[3], w[4] = prev, nxt
    print(f"mots du script : {len(a)}, mots entendus : {len(b)}, ressemblance : {sm.ratio():.2f}")

# --- découpe par partie + tempo ---
out = {"chunks": [], "parts": []}
subprocess.run(["mkdir", "-p", "public/voix"], check=True)
for sec, (f0, f1) in enumerate(SECTIONS):
    ws = [w for w in words if script[w[0]]["section"] == sec]
    t0 = max(ws[0][3] - 0.05, 0)
    nxt = [w for w in words if script[w[0]]["section"] == sec + 1]
    t1 = min(ws[-1][4] + 0.2, nxt[0][3] - 0.03 if nxt else total)
    slot = (f1 - f0 - LEAD - TAIL) / FPS
    tempo = min(max((t1 - t0) / slot, MIN_TEMPO), MAX_TEMPO)
    dur = (t1 - t0) / tempo
    if not FAKE:
        fade = max(dur - 0.05, 0)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-to", f"{t1:.3f}", "-i", sys.argv[1],
                        "-af", f"atempo={tempo:.4f},afade=t=in:d=0.02,afade=t=out:st={fade:.3f}:d=0.05",
                        "-ar", "48000", "-b:a", "192k", f"public/voix/part{sec}.mp3"], check=True)
        out["parts"].append({"file": f"voix/part{sec}.mp3", "from": f0 + LEAD, "frames": round(dur * FPS)})
    print(f"partie {sec} : {t1 - t0:5.2f} s de voix pour {slot:5.2f} s -> tempo {tempo:.2f}" + ("" if dur <= slot + 0.02 else "  !! DÉPASSE"))
    for w in ws:
        w[3] = f0 + LEAD + (w[3] - t0) / tempo * FPS
        w[4] = f0 + LEAD + (w[4] - t0) / tempo * FPS

# --- groupes de 1 à 3 mots, coupés sur la ponctuation ---
for i, s in enumerate(script):
    ws = [w for w in words if w[0] == i]
    group = []
    for k, w in enumerate(ws):
        group.append(w)
        text = " ".join(g[1] for g in group)
        last = k == len(ws) - 1
        punct = re.search(r"[.?!:,]$", w[1]) is not None
        nxt_len = len(ws[k + 1][1]) if not last else 0
        tiny = len(text) <= 4 and not punct  # un mot isolé très court reste collé au suivant
        if last or punct or len(group) >= 3 or (len(text) + nxt_len > 14 and not tiny):
            out["chunks"].append({"from": round(group[0][3]), "to": round(group[-1][4]), "text": text, "sentence": s["id"]})
            group = []
ch = out["chunks"]
for k, c in enumerate(ch):
    nxt = ch[k + 1]["from"] if k + 1 < len(ch) else SECTIONS[-1][1]
    c["to"] = nxt if nxt - c["to"] < 18 else c["to"] + 8
    c["from"] = max(c["from"] - 1, 0)
json.dump(out, open("src/voice.json", "w"), ensure_ascii=False, indent=1)
print("ok :", len(ch), "groupes de mots")
