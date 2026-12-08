"""Minutage de « Monde absurde » : durée de chaque plan, place de chaque réplique, sous-titres mot par mot.

Entrées : public/vo/<id>.wav (voix.py). Sorties :
  src/shots.json  durées des 56 plans (images à 30 i/s)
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
    ("P1", 1.0, "Gros plan bouche : « Promis »"),
    ("P2", 1.35, "Pouf, il rétrécit, caméra suit"),
    ("P3", 1.35, "Rue : gens de toutes tailles"),
    ("P4", 1.0, "Cuisine : Léa sert le gratin brûlé"),
    ("P5", 1.0, "Kévin goûte, grimace cachée"),
    ("P6", 1.2, "« J'adore. » Pouf, -10 cm"),
    ("P7", 1.4, "Au lit : « Je suis en route. » Pouf"),
    ("P8", 1.0, "Enfant, miettes : « C'est pas moi. » Pouf"),
    ("P9", 1.0, "Mère qui cherche, il est dans sa poche"),
    ("P10", 1.0, "Case « J'ai lu les conditions ». Clic"),
    ("P11", 1.1, "Pouf énorme : taille fourmi"),
    ("P12", 1.0, "Debout sur le clavier, perdu"),
    ("P13", 1.0, "La souris le pousse. Clic"),
    ("P14", 1.0, "Texte : « Alors les gens se sont adaptés. »"),
    ("P15", 1.0, "Boutique : XS, XXS, XXXXXS"),
    ("P16", 1.0, "Débat : candidats minuscules"),
    ("P17", 1.0, "Présentateur tend une loupe"),
    ("P18", 1.75, "Vendeur fourmi sur le capot"),
    ("P19", 0.9, "Lundi, open space : « Ça va ? »"),
    ("P20", 1.2, "« Ça va ! » pouf collectif"),
    ("P21", 1.15, "Tribunal : « Je suis innocent. » Pouf"),
    ("P22", 1.85, "Le juge le prend à la pince à épiler"),
    ("P23", 1.25, "Appli : 1m80 contre 4 cm"),
    ("P24", 1.25, "Swipe à gauche sur le 4 cm"),
    ("P25", 1.15, "Minis à dos de pigeon"),
    ("P26", 1.15, "Mini en skate sur une voiture télécommandée"),
    ("P27", 1.0, "Un chat arrive, panique"),
    ("P28", 1.0, "Refuge dans une boîte d'allumettes"),
    ("P29", 1.0, "« Cabinet d'avocats » sur une boîte à chaussures"),
    ("P30", 1.0, "Bébé : « Pas moi. » Pouf"),
    ("P31", 1.15, "Anniversaire : « J'adore le cadeau ! » Pouf"),
    ("P32", 0.95, "La moitié des invités sur la table"),
    ("P33", 1.2, "Calendrier : 1er AVRIL"),
    ("P34", 1.15, "Poisson dans le dos. Pouf"),
    ("P35", 1.2, "Ville : poufs en cascade"),
    ("P36", 1.0, "Rues vides, vêtements au sol"),
    ("P37", 1.0, "Foule de minis sous un pigeon géant"),
    ("P38", 1.1, "Radio : « …plus de blagues. » Pouf"),
    ("P39", 0.8, "Le micro reste seul. Silence"),
    ("P40", 1.3, "Whip pan : « Mais un homme… »"),
    ("P41", 1.85, "Contre-plongée : Gérard parmi les minis"),
    ("P42", 0.9, "Les minis s'écartent : « Gérard. »"),
    ("P43", 1.35, "Texte : « 0 mensonge. Jamais. »"),
    ("P44", 1.0, "Foule : GÉRARD PRÉSIDENT"),
    ("P45", 1.0, "Élu : écharpe, confettis"),
    ("P46", 1.0, "Statue géante inaugurée"),
    ("P47", 1.0, "Journaliste mini : « Vous avez déjà menti ? »"),
    ("P48", 1.05, "Gros plan : « Jamais. »"),
    ("P49", 1.0, "Foule en délire"),
    ("P50", 1.0, "Le soir, il rentre seul, ferme la porte"),
    ("P51", 1.0, "Il ferme les volets"),
    ("P52", 1.0, "Il déboutonne son trench"),
    ("P53", 1.5, "Le trench tombe : 40 minis empilés"),
    ("P54", 1.0, "La pile s'écroule, high-fives"),
    ("P55", 1.55, "Il enlève le chapeau : Kévin"),
    ("P56", 1.5, "Clin d'œil, lunettes sur le nez. Noir"),
]

# Répliques : (id, plan, décalage dans le plan en secondes). L'ordre est celui de la frise.
PLACE = [
    ("k1", "P1", 0.1),
    ("n1", "P1", 0.5),
    ("n2", "P2", 0.17),
    ("n3", "P2", 1.12),
    ("l1", "P4", 0.05),
    ("n4", "P4", 0.62),
    ("k2", "P6", 0.03),
    ("n5", "P6", 0.52),
    ("k3", "P7", 0.4),
    ("c1", "P8", 0.07),
    ("m1", "P9", 0.08),
    ("n6", "P9", 0.6),
    ("k4", "P12", 0.12),
    ("k5", "P13", 0.5),
    ("n7", "P14", 0.04),
    ("n8", "P16", 0.0),
    ("n9", "P18", 0.04),
    ("b1", "P19", 0.06),
    ("o1", "P20", 0.07),
    ("a1", "P21", 0.04),
    ("n10", "P22", 0.03),
    ("n11", "P23", 0.02),
    ("n12", "P25", 0.02),
    ("p1", "P27", 0.38),
    ("p2", "P28", 0.12),
    ("p3", "P29", 0.45),
    ("y1", "P30", 0.12),
    ("l2", "P31", 0.04),
    ("n13", "P33", 0.0),
    ("r1", "P36", 0.3),
    ("n14", "P40", 0.08),
    ("n15", "P41", 0.0),
    ("n16", "P42", 0.1),
    ("n17", "P43", 0.02),
    ("ch", "P44", 0.05),
    ("j1", "P47", 0.06),
    ("g1", "P48", 0.12),
    ("ch2", "P49", 0.05),
    ("p4", "P52", 0.45),
    ("p5", "P54", 0.3),
    ("n18", "P53", 0.1),
    ("n19", "P55", 0.02),
]

# Texte affiché (mêmes mots que la voix) : *mot-clé* en couleur ; les personnages entre « ».
DISPLAY = {
    "k1": "« *PROMIS.* »",
    "n1": "IMAGINE…",
    "n2": "CHAQUE *MENSONGE*…",
    "n3": "TE FAIT *RÉTRÉCIR.*",
    "l1": "« TADAA ! »",
    "n4": "UN PETIT *MENSONGE* ?",
    "k2": "« J'ADORE. »",
    "n5": "QUELQUES *CENTIMÈTRES.*",
    "k3": "« J'SUIS EN *ROUTE* ! »",
    "c1": "« C'EST PAS *MOI.* »",
    "m1": "« LUCAS ? »",
    "n6": "ET LE PLUS *GROS* *MENSONGE* DU MONDE…",
    "k4": "« ALLÔ ? »",
    "k5": "« AÏE AÏE ! »",
    "n7": "ALORS LES GENS SE SONT *ADAPTÉS.*",
    "n8": "LES *POLITICIENS* ? PLUS PERSONNE LES VOIT.",
    "n9": "LES *VENDEURS* *DE* *VOITURES,* N'EN PARLONS PAS.",
    "b1": "« ÇA VA ? »",
    "o1": "« ÇA *VA* ! »",
    "a1": "« JE SUIS *INNOCENT.* »",
    "n10": "AU *TRIBUNAL,* C'EST RAPIDE.",
    "n11": "SUR LES APPLIS, LA *TAILLE,* ÇA VEUT TOUT DIRE.",
    "n12": "LES MENTEURS ONT DÛ TROUVER D'AUTRES *TRANSPORTS.*",
    "p1": "« AAAAH ! »",
    "p2": "« VITE ! »",
    "p3": "« ENTREZ ! »",
    "y1": "« PAS *MOI* ! »",
    "l2": "« J'ADORE LE *CADEAU* ! »",
    "n13": "ET PUIS IL Y A LE JOUR LE PLUS *DANGEREUX* DE L'ANNÉE.",
    "r1": "« LES AUTORITÉS DEMANDENT DE NE PLUS FAIRE DE *BLAGUES.* »",
    "n14": "MAIS UN HOMME, LUI,",
    "n15": "N'A JAMAIS PERDU UN SEUL *CENTIMÈTRE.*",
    "n16": "*GÉRARD.*",
    "n17": "L'HOMME LE PLUS *HONNÊTE* DU MONDE.",
    "ch": "« *GÉRARD* ! *GÉRARD* ! »",
    "j1": "« VOUS AVEZ DÉJÀ *MENTI* ? »",
    "g1": "« *JAMAIS.* »",
    "ch2": "« *GÉRARD* ! *GÉRARD* ! »",
    "p4": "« PFIOU… »",
    "p5": "« OUAIS ! »",
    "n18": "GÉRARD A *JAMAIS* MENTI…",
    "n19": "PARCE QUE GÉRARD *EXISTE* *PAS.*",
}


ALIAS = {"ch2": "ch"}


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
            segs, _ = model.transcribe(x16, language="fr", word_timestamps=True, vad_filter=False, initial_prompt="Gérard, mensonge, Kévin.")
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
