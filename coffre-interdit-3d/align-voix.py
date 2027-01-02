"""Cale la voix off sur la vidéo, mot par mot.

1. Transcrit la voix (faster-whisper) pour connaître l'instant de chaque mot.
2. Associe ces mots aux phrases de src/script.json.
3. Découpe la voix en 5 parties (hook, 3 situations, conclusion) qui s'enchaînent
   sans temps mort : c'est la voix qui fixe la durée de la vidéo.
4. Écrit public/voix/partN.mp3 et src/voice.json (phrases + groupes de mots, en frames).

Usage : python3 align-voix.py chemin/vers/voix.mp3
"""
import difflib
import json
import re
import subprocess
import sys
import unicodedata

import numpy as np
from faster_whisper import WhisperModel

FPS = 30
N_SECTIONS = 4  # forêt, pouvoir, chaos, choix
TEMPO = 1.06  # voix légèrement accélérée (hauteur conservée)
LEAD = 4  # frames de silence avant la voix, au tout début
GAP = 14  # frames de pause entre deux scènes (« pause 1 s » du script, raccourcie)
END_HOLD = 45  # frames après la dernière phrase

FAKE = sys.argv[1] == "--fake"
FIT = json.load(open(sys.argv[3])) if len(sys.argv) > 3 and sys.argv[2] == "--fit" else None
src = sys.argv[1]
script = json.load(open("src/script.json"))


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


# --- 2. association aux mots du script ---
words = []  # (phrase, mot affiché, mot normalisé)
for i, s in enumerate(script):
    for w in s["text"].split():
        if norm(w):
            words.append([i, w, norm(w), None, None])
        elif words:  # ponctuation isolée (« ? », « : ») collée au mot précédent
            words[-1][1] += " " + w

if FAKE:  # timings estimés, pour travailler avant d'avoir la voix
    t = 0.0
    for k, w in enumerate(words):
        if k and words[k - 1][0] != w[0]:
            t += 0.3
        w[3], w[4] = t, t + 0.09 + 0.06 * len(w[2])
        t = w[4] + 0.03
    total = t
else:
    # --- 1. transcription mot par mot ---
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, dtype=np.float32)
    total = len(audio) / 16000
    model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
    segs, _ = model.transcribe(audio, language="fr", word_timestamps=True, vad_filter=False,
                               initial_prompt="La métacognition. Le cheat code du cerveau. Léo et Tom.")
    heard = [(norm(w.word), float(w.start), float(w.end)) for s in segs for w in s.words]
    heard = [h for h in heard if h[0]]

    # Whisper découpe « c'est » en « c » + « est » : on compare sur des suites de lettres.
    a = [w[2] for w in words]
    b = [h[0] for h in heard]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                words[i1 + k][3], words[i1 + k][4] = heard[j1 + k][1], heard[j1 + k][2]
        elif j2 > j1 and i2 > i1:  # mots mal entendus : on répartit le temps au prorata des lettres
            t0, t1 = heard[j1][1], heard[j2 - 1][2]
            n = sum(len(words[i][2]) for i in range(i1, i2))
            acc = 0
            for i in range(i1, i2):
                words[i][3] = t0 + (t1 - t0) * acc / n
                acc += len(words[i][2])
                words[i][4] = t0 + (t1 - t0) * acc / n
    # mots sans aucun équivalent entendu : interpolation entre voisins
    for i, w in enumerate(words):
        if w[3] is None:
            prev = next((words[j][4] for j in range(i - 1, -1, -1) if words[j][4] is not None), 0.0)
            nxt = next((words[j][3] for j in range(i + 1, len(words)) if words[j][3] is not None), total)
            w[3], w[4] = prev, nxt
    matched = sum(1 for t, *_ in sm.get_opcodes() if t == "equal" for _ in [0])
    ratio = sm.ratio()
    print(f"mots du script : {len(a)}, mots entendus : {len(b)}, ressemblance : {ratio:.2f}")


# --- 3. découpe par partie : les parties s'enchaînent sans temps mort ---
out = {"sentences": {}, "chunks": [], "parts": [], "sections": []}
subprocess.run(["mkdir", "-p", "public/voix"], check=True)
cursor = 0
ends = []
for sec in range(N_SECTIONS):
    ws = [w for w in words if script[w[0]]["section"] == sec]
    t0 = max(ws[0][3] - 0.06, 0)
    nxt = [w for w in words if script[w[0]]["section"] == sec + 1]
    t1 = min(ws[-1][4] + 0.25, nxt[0][3] - 0.03 if nxt else total)
    tempo = TEMPO
    if FIT:  # la partie doit tenir dans la scène déjà animée
        slot_from = FIT["sections"][sec]["from"] + (LEAD if sec == 0 else GAP)
        slot_to = FIT["parts_end"][sec] if "parts_end" in FIT else FIT["sections"][sec]["to"]
        tempo = min(max((t1 - t0) / ((slot_to - slot_from) / FPS), 0.85), 1.35)
    dur = (t1 - t0) / tempo
    fade = max(dur - 0.05, 0)
    if not FAKE:
      subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-to", f"{t1:.3f}", "-i", src,
                    "-af", f"atempo={tempo:.4f},afade=t=in:d=0.02,afade=t=out:st={fade:.3f}:d=0.05",
                    "-ar", "48000", "-b:a", "192k", f"public/voix/part{sec}.mp3"], check=True)
    start = (FIT["sections"][sec]["from"] if FIT else cursor) + (LEAD if sec == 0 else GAP)
    end = start + round(dur * FPS)
    if not FAKE:
        out["parts"].append({"file": f"voix/part{sec}.mp3", "from": start, "frames": round(dur * FPS)})
    out["sections"].append({"from": cursor, "to": end})
    ends.append(end)
    print(f"partie {sec} : frames {cursor}-{end} ({dur:5.2f} s de voix)")
    for w in ws:
        w[3] = start + (w[3] - t0) / tempo * FPS
        w[4] = start + (w[4] - t0) / tempo * FPS
    cursor = end
out["sections"][-1]["to"] = cursor + END_HOLD
out["duration"] = cursor + END_HOLD
out["parts_end"] = ends
if FIT:
    out["sections"], out["duration"] = FIT["sections"], FIT["duration"]
print("durée totale :", out["duration"], "frames =", round(out["duration"] / FPS, 1), "s")

# --- 4. phrases + groupes de mots pour les sous-titres ---
for i, s in enumerate(script):
    ws = [w for w in words if w[0] == i]
    out["sentences"][s["id"]] = {"from": round(ws[0][3]), "to": round(ws[-1][4]), "text": s["text"]}
    group = []
    for k, w in enumerate(ws):
        group.append(w)
        text = " ".join(g[1] for g in group)
        last = k == len(ws) - 1
        strong = re.search(r"[.?!:]$", w[1]) is not None
        soft = w[1].endswith(",")
        nxt_len = len(ws[k + 1][1]) if not last else 0
        if last or strong or (soft and len(text) >= 9) or len(group) >= 4 or len(text) + nxt_len > 17:
            out["chunks"].append({"from": round(group[0][3]), "to": round(group[-1][4]), "text": text, "sentence": s["id"]})
            group = []
# chaque groupe reste affiché jusqu'au suivant (sauf long silence)
ch = out["chunks"]
for k, c in enumerate(ch):
    nxt = ch[k + 1]["from"] if k + 1 < len(ch) else out["duration"]
    c["to"] = nxt if nxt - c["to"] < 20 else c["to"] + 8
    c["from"] = max(c["from"] - 1, 0)
json.dump(out, open("src/voice.json", "w"), ensure_ascii=False, indent=1)
print("ok :", len(ch), "groupes de mots")
