"""Voix de « Monde absurde » (voix locales gratuites piper) : une prise par réplique dans public/vo/<id>.wav.

Narrateur : fr_FR-tom (ton conteur, un peu rapide pour TikTok). Personnages : upmc (pierre, jessica), siwis, mls,
avec un léger changement de hauteur (rubberband, sans changer la vitesse) ; la radio passe par un filtre « poste ».
Usage : python3 voix.py            -> génère les répliques manquantes et affiche leur durée
        python3 voix.py --force    -> régénère tout
"""
import json
import os
import subprocess
import sys
import wave

V = "/opt/piper-voices"
OUT = "public/vo"
SR = 48000

# qui -> (modèle, locuteur, vitesse (length_scale), demi-tons, filtre)
VOICES = {
    "N": ("tom", None, 0.9, 0, None),  # narrateur
    "K": ("upmc", 1, 0.92, 1, None),  # Kévin
    "L": ("upmc", 0, 0.92, 0, None),  # Léa
    "E": ("siwis", None, 0.9, 5, None),  # enfant
    "M": ("siwis", None, 0.95, -1, None),  # mère
    "B": ("upmc", 1, 0.95, -4, None),  # chef de bureau
    "A": ("tom", None, 0.88, 3, None),  # accusé
    "Y": ("siwis", None, 1.1, 4, None),  # bébé
    "R": ("upmc", 0, 0.8, 0, "radio"),  # présentatrice radio
    "J": ("siwis", None, 0.88, 4, None),  # journaliste mini
    "G": ("tom", None, 1.25, -5, None),  # Gérard (voix grave et lente)
    "T": ("upmc", 1, 0.9, 6, None),  # Kévin minuscule (voix aiguë)
    "t": ("siwis", None, 0.92, 4, None),  # mini (voix aiguë)
}

# Le choeur « Ça va ! » : plusieurs voix superposées, légèrement décalées
CHORUS = [("upmc", 1, 0.9, 0), ("upmc", 0, 0.9, 1), ("siwis", None, 0.9, 2), ("tom", None, 0.9, 2), ("upmc", 1, 0.92, -3), ("siwis", None, 0.95, 4)]

LINES = [
    ("k1", "K", "Promis.", {"scale": 0.95}),
    ("n1", "N", "Imagine…"),
    ("n2", "N", "chaque mensonge…"),
    ("n3", "N", "te fait rétrécir."),
    ("l1", "L", "Tadaa !"),
    ("n4", "N", "Un petit mensonge ?"),
    ("k2", "K", "J'adore.", {"scale": 1.0}),
    ("n5", "N", "Quelques centimètres."),
    ("k3", "K", "J'suis en route !", {"scale": 0.95}),
    ("c1", "E", "C'est pas moi."),
    ("m1", "M", "Lucas ?"),
    ("n6", "N", "Et le plus gros mensonge du monde…"),
    ("k4", "T", "Allô ?"),
    ("k5", "T", "Aïe aïe !"),
    ("n7", "N", "Alors les gens se sont adaptés."),
    ("n8", "N", "Les politiciens ? Plus personne les voit."),
    ("n9", "N", "Les vendeurs de voitures, n'en parlons pas."),
    ("b1", "B", "Ça va ?"),
    ("o1", "*", "Ça va !"),
    ("a1", "A", "Je suis innocent."),
    ("n10", "N", "Au tribunal, c'est rapide."),
    ("n11", "N", "Sur les applis, la taille, ça veut tout dire."),
    ("n12", "N", "Les menteurs ont dû trouver d'autres transports."),
    ("p1", "*T", "Aaaah !"),
    ("p2", "t", "Vite !"),
    ("p3", "t", "Entrez !"),
    ("y1", "Y", "Pas moi !"),
    ("l2", "L", "J'adore le cadeau !"),
    ("n13", "N", "Et puis, il y a le jour le plus dangereux de l'année."),
    ("r1", "R", "Les autorités demandent de ne plus faire de blagues."),
    ("n14", "N", "Mais un homme, lui,", {"scale": 0.95}),
    ("n15", "N", "n'a jamais perdu un seul centimètre."),
    ("n16", "N", "Gérard."),
    ("n17", "N", "L'homme le plus honnête du monde."),
    ("ch", "*", "Gérard ! Gérard !"),
    ("j1", "J", "Vous avez déjà menti ?"),
    ("g1", "G", "Jamais."),
    ("p4", "t", "Pfiou..."),
    ("p5", "*T", "Ouais !"),
    ("n18", "N", "Gérard a jamais menti…"),
    ("n19", "N", "parce que Gérard existe pas."),
]


def run(cmd, **kw):
    subprocess.run(cmd, check=True, **kw)


def piper(text, model, speaker, scale, dst):
    cmd = ["piper", "-m", f"{V}/fr_FR-{model}-medium.onnx", "-f", dst, "--length-scale", str(scale), "--sentence-silence", "0.05"]
    if speaker is not None:
        cmd += ["-s", str(speaker)]
    run(cmd, input=text.encode(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def finish(src, dst, semis, filt):
    """48 kHz mono, hauteur, filtre, silences coupés au début et à la fin (sox), crête -1 dBFS."""
    tmp = dst + ".tmp.wav"
    run(["sox", src, "-r", str(SR), "-c", "1", tmp], stderr=subprocess.DEVNULL)
    if semis:
        tmp2 = dst + ".p.wav"
        run(["rubberband", "-p", str(semis), "-F", tmp, tmp2], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        os.replace(tmp2, tmp)
    fx = ["silence", "1", "0.02", "0.5%", "reverse", "silence", "1", "0.02", "0.5%", "reverse"]
    if filt == "radio":
        fx += ["highpass", "450", "lowpass", "3200", "overdrive", "6", "compand", "0.01,0.1", "-60,-60,-30,-12,0,-6", "0", "-90", "0.05"]
    run(["sox", tmp, dst] + fx + ["gain", "-n", "-1"], stderr=subprocess.DEVNULL)
    os.remove(tmp)


def dur(path):
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()


def main():
    force = "--force" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    tmpd = "out/vo-tmp"
    os.makedirs(tmpd, exist_ok=True)
    info = {}
    for entry in LINES:
        lid, who, text = entry[:3]
        opt = entry[3] if len(entry) > 3 else {}
        dst = f"{OUT}/{lid}.wav"
        if force or not os.path.exists(dst):
            if who.startswith("*"):
                up = 7 if who == "*T" else 0
                parts = []
                for i, (model, spk, scale, semis) in enumerate(CHORUS):
                    raw = f"{tmpd}/{lid}-{i}.raw.wav"
                    piper(text, model, spk, scale, raw)
                    p = f"{tmpd}/{lid}-{i}.wav"
                    finish(raw, p, semis + up, None)
                    parts.append(p)
                # décalages de 0 à 70 ms : un vrai choeur de bureau
                mixed = f"{tmpd}/{lid}-mix.wav"
                args = ["sox", "-m"]
                for i, p in enumerate(parts):
                    d = f"{tmpd}/{lid}-{i}-d.wav"
                    run(["sox", p, d, "pad", str(0.014 * ((i * 5) % 6))], stderr=subprocess.DEVNULL)
                    args.append(d)
                run(args + [mixed], stderr=subprocess.DEVNULL)
                run(["sox", mixed, dst, "gain", "-n", "-1"], stderr=subprocess.DEVNULL)
            else:
                model, spk, scale, semis, filt = VOICES[who]
                scale = opt.get("scale", scale)
                semis = opt.get("semis", semis)
                raw = f"{tmpd}/{lid}.raw.wav"
                piper(text, model, spk, scale, raw)
                finish(raw, dst, semis, filt)
        info[lid] = {"who": who, "text": text, "dur": round(dur(dst), 3)}
        print(f"{lid:4} {who} {info[lid]['dur']:5.2f} s  {text}")
    json.dump(info, open("out/vo-durees.json", "w"), ensure_ascii=False, indent=1)
    print("total", round(sum(v["dur"] for v in info.values()), 2), "s")


if __name__ == "__main__":
    main()
