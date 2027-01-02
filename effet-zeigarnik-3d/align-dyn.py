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
TEMPO = 1.07  # voix locale (piper) : légèrement accélérée, rythme TikTok
LEAD = 3  # la voix démarre à la frame 3 : le hook parle tout de suite
GAP = 5  # les phrases s'enchaînent (rythme TikTok)
CTA_HOLD = 50  # la fin reste à l'écran (boutons, bannière, jauge qui se valide) — courte : on décroche quand l'histoire est finie
MIN_FRAMES = 0
FUNCTION_WORDS = {"le", "la", "les", "l", "un", "une", "des", "du", "de", "d", "ce", "cet", "cette", "ces", "ton", "ta", "tes", "mon", "ma", "mes", "son", "sa", "ses", "au", "aux", "a", "en", "et", "sur", "pour", "par", "dans", "qui", "que", "qu", "il", "tu", "je"}
MAX_PAUSE = 0.26  # blanc maximal gardé tel quel à l'intérieur d'une phrase (au-delà : raccourci)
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
    audio, language="fr", word_timestamps=True, vad_filter=False, initial_prompt="L'effet Zeigarnik. Deux cafés, un croissant, un jus.")
heard = [(norm(w.word), float(w.start), float(w.end)) for s in segs for w in s.words]
heard = [h for h in heard if h[0]]

# Mots du texte affiché (avec * pour les mots-clés) alignés sur les mots entendus.
words = []
for i, s in enumerate(script):
    disp = s["display"].replace("👇", "").split()
    spoken = [norm(w) for w in s["spoken"].split() if norm(w)]
    # On affiche le texte écrit ; le texte dit sert seulement au calage (même nombre de mots ici, sinon on répartit).
    inside = False  # dans un mot-clé *…* (qui peut couvrir plusieurs mots)
    j = 0  # rang du mot parmi les vrais mots (la ponctuation isolée ne compte pas)
    for k, w in enumerate(disp):
        kw = inside or "*" in w
        if w.count("*") % 2 == 1:
            inside = not inside
        clean = w.replace("*", "")
        if norm(clean):
            words.append({"s": i, "text": f"*{clean}*" if kw else clean, "n": spoken[min(j, len(spoken) - 1)] if spoken else norm(clean), "t0": None, "t1": None})
            j += 1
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
    # Blancs à l'intérieur de la phrase (« : », virgules) raccourcis : une pause > MAX_PAUSE ne garde que ~0,15 s.
    # Les points de suspension (« … ») sont des silences voulus (chute, suspense) : on les garde.
    segs, a = [], t0
    for k in range(len(ws) - 1):
        gap = ws[k + 1]["t0"] - ws[k]["t1"]
        if gap > MAX_PAUSE and not re.search(r"(…|\.\.\.)\*?$", ws[k]["text"]):
            segs.append((a, ws[k]["t1"] + 0.09))
            a = ws[k + 1]["t0"] - 0.06
    segs.append((a, t1))

    def squeeze(t):
        """Temps source -> temps dans la phrase raccourcie (secondes depuis t0)."""
        acc = 0.0
        for sa, sb in segs:
            if t <= sb:
                return acc + max(t - sa, 0.0)
            acc += sb - sa
        return acc

    dur = squeeze(t1) / TEMPO
    cursor += s.get("pause", 0)  # silence voulu avant cette phrase (frames)
    start = cursor
    ms = round(start / FPS * 1000)
    for j, (sa, sb) in enumerate(segs):
        parts.append(f"[0:a]atrim={sa:.3f}:{sb:.3f},asetpts=PTS-STARTPTS[p{i}_{j}]")
    joined = "".join(f"[p{i}_{j}]" for j in range(len(segs)))
    parts.append(f"{joined}concat=n={len(segs)}:v=0:a=1,atempo={TEMPO},afade=t=in:d=0.015,afade=t=out:st={max(dur - 0.04, 0):.3f}:d=0.04,adelay={ms}|{ms}[v{i}]")
    labels.append(f"[v{i}]")
    for w in ws:
        w["f0"] = start + squeeze(w["t0"]) / TEMPO * FPS
        w["f1"] = start + squeeze(w["t1"]) / TEMPO * FPS
    end = start + round(dur * FPS)
    out["sentences"][s["id"]] = {"from": start, "to": end}
    cursor = end + GAP
duration = max(out["sentences"][script[-1]["id"]]["to"] + CTA_HOLD, MIN_FRAMES)
out["duration"] = duration
graph = ";".join(parts) + ";" + "".join(labels) + f"amix=inputs={len(labels)}:normalize=0,apad,atrim=0:{duration / FPS:.3f},aresample=48000[a]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex", graph, "-map", "[a]", "-ac", "1", "public/voice.wav"], check=True)

# Sous-titres : 1 à 3 mots, coupés sur la ponctuation. Le CTA final reste un bloc.
for i, s in enumerate(script):
    ws = [w for w in words if w["s"] == i]
    if s["kind"] in ("cta", "title"):
        end = duration if s["kind"] == "cta" else round(ws[-1]["f1"]) + 4
        out["chunks"].append({"from": max(round(ws[0]["f0"]) - 1, 0), "to": end, "text": s["display"], "kind": s["kind"], "sentence": s["id"]})
        continue
    group = []
    for k, w in enumerate(ws):
        group.append(w)
        text = " ".join(g["text"] for g in group)
        last = k == len(ws) - 1
        punct = re.search(r"[.?!:,]\*?$", w["text"]) is not None
        plain = text.replace("*", "")
        nxt_len = len(ws[k + 1]["text"]) if not last else 0
        is_kw = "*" in w["text"]
        nxt_kw = (not last) and "*" in ws[k + 1]["text"]
        in_span = is_kw and nxt_kw and not punct and len(group) < 4
        nxt2_kw = k + 2 < len(ws) and "*" in ws[k + 2]["text"]
        # Jamais un petit mot (article, déterminant, préposition) en fin de groupe : « NOTE JUSTE LA » se lirait « là ».
        # On coupe AVANT lui quand il précède un mot-clé : « NOTE JUSTE » / « LA PROCHAINE ÉTAPE ».
        dangling = (not last) and not punct and norm(w["text"]) in FUNCTION_WORDS
        pre_dangle = (not last) and not is_kw and norm(ws[k + 1]["text"]) in FUNCTION_WORDS and nxt2_kw and len(group) >= 1
        span_starts = (not last) and nxt_kw and not is_kw and not dangling and nxt2_kw
        cut = last or punct or span_starts or pre_dangle or (not in_span and (len(group) >= 3 or len(plain) + nxt_len > 15))
        if dangling and not (last or punct):
            cut = False
        if cut:
            out["chunks"].append({"from": max(round(group[0]["f0"]) - 1, 0), "to": round(group[-1]["f1"]), "text": text, "kind": "word", "sentence": s["id"]})
            group = []


# Groupe trop bref à l'écran (< 10 images, ex. « C'EST », « SUR », « SAIS » devant un mot-clé) : illisible, il est
# rattaché au groupe suivant de la même phrase s'il reste ≤ 4 mots (le mot-clé garde sa pastille ; le coup de zoom
# reste sur le mot-clé grâce à "kw"). Jamais à travers une fin de phrase.
def nwords(t):
    return len([x for x in t.split() if re.search(r"\w", x)])


merged = []
for c in out["chunks"]:
    p = merged[-1] if merged else None
    if (p and p["kind"] == "word" and c["kind"] == "word" and p["sentence"] == c["sentence"]
            and c["from"] - p["from"] < 10 and not re.search(r"[.?!]\*?$", p["text"])
            and nwords(p["text"] + " " + c["text"]) <= 4):
        if "*" in c["text"] and "*" not in p["text"]:
            p["kw"] = c["from"]
        p["text"] += " " + c["text"]
        p["to"] = c["to"]
    else:
        merged.append(c)
out["chunks"] = merged
ch = out["chunks"]
for k, c in enumerate(ch):
    if c["kind"] == "word":
        nxt = ch[k + 1]["from"] if k + 1 < len(ch) else duration
        c["to"] = nxt if nxt - c["to"] < 20 else c["to"] + 8
# Mots-clés (*…*) : un coup de zoom quand ils tombent.
out["punches"] = [c.get("kw", c["from"]) + 2 for c in ch if c["kind"] == "word" and "*" in c["text"]]
# Coupes de caméra : une à chaque groupe de mots, au moins 26 frames d'écart (~0,9 s).
cuts, last = [0], 0
for c in ch:
    if c["from"] - last >= 22:
        cuts.append(c["from"])
        last = c["from"]
# Pendant l'appel à l'action, on change encore de plan toutes les ~1,3 s.
last_from = out["sentences"][script[-1]["id"]]["from"]
cuts += [last_from + 48, last_from + 96]
cuts += [v["from"] for v in out["sentences"].values()]  # une coupe à chaque phrase
cuts = sorted(set(cuts))
out["cuts"] = [c for k, c in enumerate(cuts) if k == 0 or c - cuts[k - 1] >= 12]


def at(sid, needle=None):
    if needle:
        c = next((c for c in ch if c["sentence"] == sid and needle in c["text"].lower()), None)
        if c:
            return c["from"]
    return out["sentences"][sid]["from"]


def atw(sid, needle):
    """Frame vidéo du premier mot de la phrase qui contient needle (calage au mot près)."""
    i = next(k for k, s in enumerate(script) if s["id"] == sid)
    w = next((w for w in words if w["s"] == i and needle in w["text"].lower()), None)
    return round(w["f0"]) if w else out["sentences"][sid]["from"]


S = out["sentences"]
# Correspondance frame vidéo -> frame d'animation (src/timeline.ts, KEY).
out["anchors"] = [
    [0, 0],  # hook : les commandes apparaissent une à une
    [atw("c1", "croissant"), 22],
    [atw("c1", "jus"), 38],
    [atw("c1", "retient"), 48],
    [atw("c1", "noter"), 62],
    [S["c1"]["to"], 92],
    [S["c2"]["from"], 96],  # le client paie, les boucles se ferment, pouf, tête vide
    [atw("c2", "paie"), 108],
    [atw("c2", "pouf"), 150],
    [atw("c2", "oubli"), 172],
    [S["c2"]["to"], 200],
    [S["c3"]["from"], 205],  # l'effet Zeigarnik : une boucle fermée s'efface, l'ouverte reste
    [atw("c3", "zeig"), 214],
    [atw("c3", "fini"), 248],
    [atw("c3", "ouvert"), 266],
    [S["c3"]["to"], 300],
    [S["c4"]["from"], 305],  # la nuit : ses tâches tournent au-dessus de lui
    [atw("c4", "révisions"), 326],
    [atw("c4", "message"), 346],
    [atw("c4", "dossier"), 364],
    [atw("c4", "tournent"), 388],
    [S["c4"]["to"], 430],
    [S["c5"]["from"], 436],  # il note la prochaine étape : quoi, quand
    [atw("c5", "note"), 452],
    [atw("c5", "quoi"), 486],
    [atw("c5", "quand"), 502],
    [S["c5"]["to"], 520],
    [S["c6"]["from"], 526],  # « c'est prévu » : les boucles se posent, l'aube, il s'endort
    [atw("c6", "prévu"), 552],
    [atw("c6", "dormir"), 578],
    [S["c6"]["to"], 600],
    [S["c7"]["from"], 606],  # « Et toi ? » : boutons, bannière, jauge
    [duration, 750],
]
json.dump(out, open("src/voice.json", "w"), ensure_ascii=False, indent=1)
print(f"durée : {duration} frames = {duration / FPS:.1f} s, {len(ch)} sous-titres, {len(cuts)} plans")
