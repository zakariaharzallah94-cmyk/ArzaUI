"""Minutage de « Temps d'écran » : durée de chaque plan, place de chaque réplique, sous-titres mot par mot.

Entrées : public/vo/<id>.wav (voix.py). Sorties :
  src/shots.json  durées des 13 plans (images à 30 i/s)
  src/voice.json  répliques (début/fin en images vidéo), mots (whisper), groupes de sous-titres
  public/voice.wav toutes les voix posées sur la frise (48 kHz)
Les blancs > 0,28 s à l'intérieur d'une réplique sont raccourcis ; le narrateur est accéléré de TEMPO (sans changer la
hauteur). Le script vérifie qu'aucune réplique n'en chevauche une autre et signale les blancs de voix > 0,8 s.
Usage : python3 plan.py
"""
import hashlib
import json
import os
import re
import subprocess
import wave

import numpy as np

FPS = 30
SR = 48000
TEMPO = 1.07  # narrateur un peu plus rapide (rythme TikTok)
TAIL = 15  # images de noir à la fin

# Plans : (id, durée en secondes, description). Durées du brief, allongées seulement là où la voix le demande.
SHOTS = [
    ("E1", 1.4, "Rue : un passant, le compteur au-dessus de sa tête"),
    ("E2", 1.3, "Contre-plongée sur le compteur qui tourne"),
    ("E3", 1.5, "Rue large : des compteurs partout"),
    ("E4", 1.7, "Café : « Moi ? Je lis beaucoup. » 11 h 20"),
    ("E5", 1.3, "Entretien : le patron lève les yeux : 14 h 05"),
    ("E6", 1.5, "Dîner : tous sur leur téléphone, mamie à 0 h"),
    ("E7", 2.4, "Kévin se moque du compteur de son pote"),
    ("E8", 1.5, "« Neuf heures ? Mais t'es malade ! »"),
    ("E9", 2.2, "Le soir, au lit : Léa regarde au-dessus de sa tête"),
    ("E10", 0.7, "« Quoi ? »"),
    ("E11", 0.8, "« Rien. »"),
    ("E12", 2.3, "La caméra monte : son compteur, 17 h 32"),
    ("E13", 2.6, "Et toi… le tien ? Compteur du spectateur"),
]

PLACE = [
    ("n1", "E1", 0.1),
    ("n2", "E3", 0.05),
    ("f1", "E4", 0.1),
    ("b1", "E5", 0.25),
    ("g1", "E6", 0.35),
    ("n3", "E7", 0.05),
    ("k1", "E8", 0.05),
    ("n4", "E9", 0.05),
    ("k2", "E10", 0.1),
    ("l1", "E11", 0.12),
    ("n5", "E12", 0.25),
    ("n6", "E13", 0.1),
]

# Texte affiché (mêmes mots que la voix) : *mot-clé* en couleur ; les personnages entre « ».
DISPLAY = {
    "n1": "IMAGINE… TON *TEMPS D'ÉCRAN* S'AFFICHE AU-DESSUS DE TA *TÊTE.*",
    "n2": "ET TOUT LE MONDE PEUT LE *VOIR.*",
    "f1": "« MOI ? JE *LIS* BEAUCOUP. »",
    "b1": "« ON VOUS *RAPPELLERA.* »",
    "g1": "« QUELQU'UN *M'ÉCOUTE* ? »",
    "n3": "*KÉVIN,* LUI, SE *MOQUAIT* DE TOUT LE MONDE.",
    "k1": "« *NEUF HEURES* ? MAIS T'ES *MALADE* ! »",
    "n4": "MAIS LE SOIR, *LÉA* LE REGARDAIT *BIZARREMENT.*",
    "k2": "« QUOI ? »",
    "l1": "« RIEN. »",
    "n5": "PARCE QUE *LE SIEN…* IL NE LE VOYAIT *JAMAIS.*",
    "n6": "ET TOI… LE TIEN, IL AFFICHE *COMBIEN* ?",
}


ALIAS = {}


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def read(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768


def write(path, x):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def squeeze_pauses(x, max_pause=0.28, keep=0.17):
    """Raccourcit les blancs internes (énergie < seuil pendant plus de max_pause)."""
    hop = int(SR * 0.01)
    e = np.array([np.sqrt(np.mean(x[i : i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    quiet = e < 0.012
    out = []
    i = 0
    n = len(quiet)
    last = 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if i > 0 and j < n and (j - i) * 0.01 > max_pause:
                a = (i + int(keep * 50)) * hop  # garde un peu de queue
                b = (j - int(keep * 50)) * hop
                out.append(x[last:a])
                last = b
            i = j
        else:
            i += 1
    out.append(x[last:])
    y = np.concatenate(out)
    return y


def process(lid, who):
    src = f"public/vo/{ALIAS.get(lid, lid)}.wav"
    os.makedirs("out/vo-proc", exist_ok=True)
    dst = f"out/vo-proc/{lid}.wav"
    x = squeeze_pauses(read(src))
    write(dst, x)
    if who == "N" and TEMPO != 1:
        tmp = dst + ".t.wav"
        run(["rubberband", "-T", str(TEMPO), "-F", dst, tmp])
        os.replace(tmp, dst)
    return dst


def whisper_words(paths):
    """Horodatage des mots de chaque réplique (faster-whisper small), en cache."""
    cache_path = "out/vo-words.json"
    cache = json.load(open(cache_path)) if os.path.exists(cache_path) else {}
    todo = []
    for p in paths:
        h = hashlib.md5(open(p, "rb").read()).hexdigest()
        if h not in cache:
            todo.append((p, h))
    if todo:
        from faster_whisper import WhisperModel

        model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
        for p, h in todo:
            x = read(p).astype(np.float32)
            x16 = x[:: SR // 16000] if SR % 16000 == 0 else x
            segs, _ = model.transcribe(x16, language="fr", word_timestamps=True, vad_filter=False, initial_prompt="Kévin, Léa, écran.")
            ws = [{"w": w.word.strip(), "a": float(w.start), "b": float(w.end)} for s in segs for w in s.words]
            cache[h] = ws
            print("  whisper", os.path.basename(p), " ".join(w["w"] for w in ws))
        json.dump(cache, open(cache_path, "w"), ensure_ascii=False, indent=0)
    return {p: cache[hashlib.md5(open(p, "rb").read()).hexdigest()] for p in paths}


def speech_span(x):
    hop = int(SR * 0.01)
    e = np.array([np.sqrt(np.mean(x[i : i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    on = np.where(e > 0.012)[0]
    if len(on) == 0:
        return 0.0, len(x) / SR
    return on[0] * 0.01, (on[-1] + 1) * 0.01


def tokens(display):
    """Mots affichés (la ponctuation isolée « ! », « ? », « » » colle au mot précédent)."""
    raw = display.split()
    out = []
    for w in raw:
        if re.fullmatch(r"[«»!?:;,.…]+", w) and out:
            out[-1] += " " + w if w in ("!", "?", "»", ":", ";") else w
        elif w == "«":
            out.append(w)
        else:
            if out and out[-1] == "«":
                out[-1] = "« " + w
            else:
                out.append(w)
    return out


def word_times(x, ws, n):
    """n horaires (début, fin) en secondes : whisper si le compte colle, sinon réparti selon la longueur des mots."""
    a0, b0 = speech_span(x)
    # whisper coupe « d'écran » en « d » + « 'écran » et « au-dessus » en « au » + « -dessus » : on recolle ;
    # un « ? » isolé n'est pas un mot
    m = []
    for w in ws:
        if m and (w["w"].startswith("'") or w["w"].startswith("-")):
            m[-1] = {"w": m[-1]["w"] + w["w"], "a": m[-1]["a"], "b": w["b"]}
        elif re.fullmatch(r"[?!.,…]+", w["w"]):
            if m:
                m[-1] = {**m[-1], "b": w["b"]}
        else:
            m.append(dict(w))
    ws = m
    if len(ws) == n and n > 0:
        t = [(max(w["a"], a0 - 0.02), min(w["b"], b0 + 0.05)) for w in ws]
        return t
    return None


def main():
    info = json.load(open("out/vo-durees.json"))
    starts = {}
    acc = 0.0
    frames = []
    for sid, d, _ in SHOTS:
        f = int(round(d * FPS))
        starts[sid] = acc
        frames.append(f)
        acc += f / FPS
    total_frames = sum(frames) + TAIL
    for a, b in ALIAS.items():
        info[a] = info[b]
    procs = {lid: process(lid, info[lid]["who"]) for lid, _, _ in PLACE}
    words = whisper_words(list(procs.values()))
    voice = np.zeros(int(total_frames / FPS * SR) + SR)
    lines = []
    prev_end = 0.0
    prev_id = None
    for lid, sid, off in sorted(PLACE, key=lambda p: starts[p[1]] + p[2]):
        x = read(procs[lid])
        at = starts[sid] + off
        a0, b0 = speech_span(x)
        start = at
        end = at + len(x) / SR
        s_on, s_off = at + a0, at + b0
        if prev_id and s_on < prev_end - 0.02:
            print(f"CHEVAUCHEMENT {prev_id} / {lid} : {prev_end:.2f} > {s_on:.2f}")
        if prev_id and s_on - prev_end > 0.8:
            print(f"blanc {s_on - prev_end:.2f} s avant {lid} ({sid})")
        prev_end, prev_id = s_off, lid
        i = int(start * SR)
        voice[i : i + len(x)] += x * (0.9 if info[lid]["who"] in ("N",) else 0.85)
        disp = tokens(DISPLAY[lid])
        n = len(disp)
        wt = word_times(x, words[procs[lid]], n)
        if wt is None:
            # répartition proportionnelle au nombre de lettres
            L = [max(len(re.sub(r"[^A-Za-zÀ-ÿ]", "", w)), 1) + 1 for w in disp]
            tot = sum(L)
            wt = []
            c = a0
            for l in L:
                dd = (b0 - a0) * l / tot
                wt.append((c, c + dd))
                c += dd
            print(f"  {lid} : {len(words[procs[lid]])} mots whisper / {n} affichés -> répartition")
        ww = []
        for k, (w, (a, b)) in enumerate(zip(disp, wt)):
            ww.append({"w": w.replace("*", ""), "key": "*" in w, "from": int(round((at + a) * FPS)), "to": int(round((at + b) * FPS))})
        lines.append({"id": lid, "who": info[lid]["who"], "shot": sid, "from": int(round(s_on * FPS)), "to": int(round(s_off * FPS)), "words": ww})
    # Groupes de sous-titres : 1 à 3 mots, coupe à la ponctuation, ≥ 10 images à l'écran.
    chunks = []
    for li, L in enumerate(lines):
        ws = L["words"]
        groups = []
        cur = []
        for k, w in enumerate(ws):
            cur.append(w)
            punct = re.search(r"[,.?!…:»]$", w["w"]) is not None
            nxt_key = k + 1 < len(ws) and ws[k + 1]["key"] and w["key"]
            if (len(cur) >= 3 or punct) and not nxt_key:
                groups.append(cur)
                cur = []
            elif len(cur) >= 2 and not w["key"] and k + 1 < len(ws) and ws[k + 1]["key"] and len(ws) - k > 2:
                groups.append(cur)
                cur = []
        if cur:
            groups.append(cur)
        # un groupe trop bref (< 10 images) est rattaché au suivant (≤ 4 mots)
        merged = []
        for g in groups:
            if merged and (merged[-1][-1]["to"] - merged[-1][0]["from"]) < 10 and len(merged[-1]) + len(g) <= 4:
                merged[-1] = merged[-1] + g
            else:
                merged.append(g)
        nxt_line = lines[li + 1]["from"] if li + 1 < len(lines) else total_frames
        for gi, g in enumerate(merged):
            frm = g[0]["from"] - 1
            to = merged[gi + 1][0]["from"] - 1 if gi + 1 < len(merged) else min(g[-1]["to"] + 9, nxt_line - 2)
            to = max(to, frm + 10)
            chunks.append({"from": frm, "to": to, "line": L["id"], "who": L["who"], "words": [{"w": w["w"], "key": w["key"], "at": w["from"] - frm} for w in g]})
    # pas de chevauchement de sous-titres
    for a, b in zip(chunks, chunks[1:]):
        if a["to"] > b["from"]:
            a["to"] = b["from"]
    voice = voice[: int(total_frames / FPS * SR)]
    peak = np.max(np.abs(voice))
    if peak > 0.99:
        voice *= 0.99 / peak
    write("public/voice.wav", voice)
    json.dump({"fps": FPS, "tail": TAIL, "shots": [{"id": s, "dur": f, "label": lab} for (s, _, lab), f in zip(SHOTS, frames)]}, open("src/shots.json", "w"), ensure_ascii=False, indent=1)
    json.dump({"duration": total_frames, "lines": lines, "chunks": chunks}, open("src/voice.json", "w"), ensure_ascii=False, indent=1)
    print(f"durée {total_frames} images = {total_frames / FPS:.2f} s ; {len(lines)} répliques ; {len(chunks)} sous-titres")
    for sid, d, _ in SHOTS:
        pass


if __name__ == "__main__":
    main()
