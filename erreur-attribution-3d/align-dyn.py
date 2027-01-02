"""Version TikTok « dynamique » : c'est la voix qui donne le tempo.

1. Transcrit la voix (faster-whisper) : instant de chaque mot.
2. Enchaîne les phrases presque sans silence (voix un peu accélérée).
3. Fait correspondre chaque frame vidéo à l'horloge de l'animation (src/timeline.ts,
   frames 0–720) : chaque geste tombe sur le mot qui le raconte, les temps morts sautent.
4. Écrit public/voice.wav, et src/voice.json : durée, phrases, groupes de 1 à 3 mots
   (sous-titres), coupes de caméra, coups de zoom, correspondance vidéo -> animation.

Usage : python3 align-dyn.py public/voix-brute.mp3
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
TEMPO = 1.075  # voix légèrement accélérée (hauteur conservée)
LEAD = 3  # la voix démarre à la frame 3 : le hook parle tout de suite
GAP = 5  # frames de respiration entre deux phrases
CTA_HOLD = 45  # la fin reste à l'écran le temps du clic sur ABONNÉ
src = sys.argv[1]
script = json.load(open("src/script.json"))


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
audio = np.frombuffer(raw, dtype=np.float32)
total = len(audio) / 16000
segs, _ = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4).transcribe(
    audio, language="fr", word_timestamps=True, vad_filter=False, initial_prompt="L'erreur fondamentale d'attribution. Hypocrite. Tape un, tape deux.")
heard = [(norm(w.word), float(w.start), float(w.end)) for s in segs for w in s.words]
heard = [h for h in heard if h[0]]

# Mots du texte affiché (avec * pour les mots-clés) alignés sur les mots entendus.
words = []
for i, s in enumerate(script):
    disp = s["display"].replace("👇", "").split()
    spoken = [norm(w) for w in s["spoken"].split() if norm(w)]
    # On affiche le texte écrit ; le texte dit sert seulement au calage (même nombre de mots ici, sinon on répartit).
    inside = False  # dans un mot-clé *…* (qui peut couvrir plusieurs mots)
    for k, w in enumerate(disp):
        kw = inside or "*" in w
        if w.count("*") % 2 == 1:
            inside = not inside
        clean = w.replace("*", "")
        if norm(clean):
            words.append({"s": i, "text": f"*{clean}*" if kw else clean, "n": spoken[min(k, len(spoken) - 1)] if spoken else norm(clean), "t0": None, "t1": None})
        elif words:
            w = clean
            words[-1]["text"] += " " + w
sm = difflib.SequenceMatcher(None, [w["n"] for w in words], [h[0] for h in heard], autojunk=False)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1):
            words[i1 + k]["t0"], words[i1 + k]["t1"] = heard[j1 + k][1], heard[j1 + k][2]
    elif j2 > j1 and i2 > i1:
        a, b = heard[j1][1], heard[j2 - 1][2]
        for k, i in enumerate(range(i1, i2)):
            words[i]["t0"] = a + (b - a) * k / (i2 - i1)
            words[i]["t1"] = a + (b - a) * (k + 1) / (i2 - i1)
for i, w in enumerate(words):
    if w["t0"] is None:
        prev = next((words[j]["t1"] for j in range(i - 1, -1, -1) if words[j]["t1"] is not None), 0.0)
        nxt = next((words[j]["t0"] for j in range(i + 1, len(words)) if words[j]["t0"] is not None), total)
        w["t0"], w["t1"] = prev, nxt
print(f"ressemblance texte / voix : {sm.ratio():.2f}")

# Phrases enchaînées.
out = {"sentences": {}, "chunks": []}
parts, labels, cursor = [], [], LEAD
for i, s in enumerate(script):
    ws = [w for w in words if w["s"] == i]
    nxt = [w for w in words if w["s"] == i + 1]
    t0 = max(ws[0]["t0"] - 0.04, 0)
    t1 = min(ws[-1]["t1"] + 0.12, nxt[0]["t0"] - 0.02 if nxt else total)
    dur = (t1 - t0) / TEMPO
    start = cursor
    ms = round(start / FPS * 1000)
    parts.append(f"[0:a]atrim={t0:.3f}:{t1:.3f},asetpts=PTS-STARTPTS,atempo={TEMPO},afade=t=in:d=0.015,afade=t=out:st={max(dur - 0.04, 0):.3f}:d=0.04,adelay={ms}|{ms}[v{i}]")
    labels.append(f"[v{i}]")
    for w in ws:
        w["f0"] = start + (w["t0"] - t0) / TEMPO * FPS
        w["f1"] = start + (w["t1"] - t0) / TEMPO * FPS
    end = start + round(dur * FPS)
    out["sentences"][s["id"]] = {"from": start, "to": end}
    cursor = end + GAP
duration = max(out["sentences"][script[-1]["id"]]["to"] + CTA_HOLD, 600)  # 20 s minimum
out["duration"] = duration
graph = ";".join(parts) + ";" + "".join(labels) + f"amix=inputs={len(parts)}:normalize=0,apad,atrim=0:{duration / FPS:.3f},aresample=48000[a]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex", graph, "-map", "[a]", "-ac", "1", "public/voice.wav"], check=True)

# Sous-titres : 1 à 3 mots, coupés sur la ponctuation. Le CTA final reste un bloc.
for i, s in enumerate(script):
    ws = [w for w in words if w["s"] == i]
    if s["kind"] == "cta":
        out["chunks"].append({"from": round(ws[0]["f0"]) - 1, "to": duration, "text": s["display"], "kind": "cta", "sentence": s["id"]})
        continue
    group = []
    for k, w in enumerate(ws):
        group.append(w)
        text = " ".join(g["text"] for g in group)
        last = k == len(ws) - 1
        punct = re.search(r"[.?!:,]\*?$", w["text"]) is not None
        plain = text.replace("*", "")
        nxt_len = len(ws[k + 1]["text"]) if not last else 0
        if last or punct or len(group) >= 3 or len(plain) + nxt_len > 15:
            out["chunks"].append({"from": max(round(group[0]["f0"]) - 1, 0), "to": round(group[-1]["f1"]), "text": text, "kind": "word", "sentence": s["id"]})
            group = []
ch = out["chunks"]
for k, c in enumerate(ch):
    if c["kind"] == "word":
        nxt = ch[k + 1]["from"] if k + 1 < len(ch) else duration
        c["to"] = nxt if nxt - c["to"] < 20 else c["to"] + 8
# Mots-clés (*…*) : un coup de zoom quand ils tombent.
out["punches"] = [c["from"] + 2 for c in ch if c["kind"] == "word" and "*" in c["text"]]
# Coupes de caméra : une à chaque groupe de mots, au moins 26 frames d'écart (~0,9 s).
cuts, last = [0], 0
for c in ch:
    if c["from"] - last >= 22:
        cuts.append(c["from"])
        last = c["from"]
# Pendant l'appel à l'action, on change encore de plan toutes les ~1,3 s.
last_from = out["sentences"][script[-1]["id"]]["from"]
cuts += [last_from + 40, last_from + 80]
out["cuts"] = sorted(set(cuts))


def at(sid, needle=None):
    if needle:
        c = next((c for c in ch if c["sentence"] == sid and needle in c["text"].lower()), None)
        if c:
            return c["from"]
    return out["sentences"][sid]["from"]


S = out["sentences"]
# Correspondance frame vidéo -> frame d'animation (src/timeline.ts).
out["anchors"] = [
    [0, 6],  # il se regarde déjà dans le miroir
    [S["c1"]["to"], 60],
    [S["c2"]["from"], 64],  # le reflet sourit, plus sympa que lui
    [S["c2"]["to"], 112],
    [S["c3"]["from"], 122],  # écran partagé : les bouchons | le pote en retard
    [at("c3", "faute"), 170],  # étiquette bleue : « C'EST LES BOUCHONS »
    [S["c3"]["to"], 200],
    [S["c4"]["from"], 206],
    [at("c4", "pote"), 214],  # le pote arrive en courant
    [at("c4", "mal"), 250],  # il le pointe du doigt, étiquette rouge
    [S["c4"]["to"], 296],
    [S["c5"]["from"], 302],  # zoom sur son cerveau
    [at("c5", "circonstances"), 330],  # étiquette bleue
    [at("c5", "personnalit"), 372],  # étiquette rouge
    [S["c5"]["to"], 396],
    [S["c6"]["from"], 402],
    [S["c6"]["to"], 446],
    [S["c7"]["from"], 452],  # regard caméra, les boutons
    [S["c8"]["from"], 520],  # la bannière
    [duration, 600],
]
json.dump(out, open("src/voice.json", "w"), ensure_ascii=False, indent=1)
print(f"durée : {duration} frames = {duration / FPS:.1f} s, {len(ch)} sous-titres, {len(cuts)} plans")
