# Dialogue à deux voix (VoxCPM2, local, gratuit) → public/dialogue.wav + src/<sortie>.json (débuts/fins à 60 i/s).
# Usage : /home/user/voix/venv/bin/python dialogue.py dialogue-src.json
import difflib, hashlib, json, os, re, subprocess, sys
import numpy as np
import soundfile as sf
import torch
from faster_whisper import WhisperModel
from voxcpm import VoxCPM

REFS = {
    "B": ("/home/user/voix/ref.wav", "(A young French man, warm, confident and energetic voice, fast-paced social media ad tone)Salut ! Je te montre un petit accessoire pour ta voiture. Franchement, il change tout au quotidien."),
    "A": ("/home/user/voix/ref2.wav", "(A French man in his fifties, deep, tired, slightly gravelly voice, skeptical and blunt)Franchement, je suis crevé. Encore une journée sur le chantier et maintenant la paperasse."),
}
src = json.load(open(sys.argv[1]))
base = src.get("sortie", "dialogue")
cache = f"/home/user/voix/cache/{src['nom']}"
os.makedirs(cache, exist_ok=True)
manque = any(not os.path.exists(f"{cache}/{hashlib.md5((q + t).encode()).hexdigest()[:10]}.wav.txt") for q, t, *_ in src["lignes"])
model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False) if manque else None  # tout en cache : pas de modèle à charger
sr = model.tts_model.sample_rate if model else 48000

oreille = None
NB = {"2014": "deux mille 14", "1000": "mille", "quatorze": "14", "deux": "2", "cents": "", "sans": "", "cent": "", "100": "", "200": "2", "trois": "3"}
UN = dict(zip("23456789", "deux trois quatre cinq six sept huit neuf".split()))
chiffres = lambda t: re.sub(r"\b1[ .\u202f\u00a0]?([2-9])00\b", lambda m: f"mille {UN[m[1]]} cents", re.sub(r"\b2[ .\u202f\u00a0]?000\b", "deux mille", t)).replace("€", " euros").replace("m²", "mètres carrés").replace("18", "dix huit")
norme = lambda t: " ".join(NB.get(m, m).rstrip("s") for m in re.findall(r"[a-zà-ÿœ0-9]+", re.sub(r"\bde[sx]? vies?\b|\bdevise\b", "devis", chiffres(t.lower()))))


def clarte(wav, texte):  # ce que faster-whisper comprend, comparé au texte voulu (0 à 1)
    global oreille
    oreille = oreille or WhisperModel("small", compute_type="int8")
    sf.write("/tmp/prise.wav", wav, sr)
    a = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", "/tmp/prise.wav", "-f", "f32le", "-ac", "1", "-ar", "16000", "-"]), np.float32)
    lu = " ".join(x.text for x in oreille.transcribe(a, language="fr", beam_size=3)[0])
    note = difflib.SequenceMatcher(None, norme(lu), norme(texte)).ratio()
    return note - sum(0.2 for m in ("devis", "plomb") if m in norme(texte) and m[:4] not in norme(lu)), lu.strip()


for qui, (ref, phrase) in REFS.items():
    if not os.path.exists(ref):
        torch.manual_seed(7)
        sf.write(ref, model.generate(text=phrase, cfg_value=2.0, inference_timesteps=10), sr)

coupe = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
t, temps, entrees, filtres = src.get("debut", 0.15), [], [], []
for i, (qui, texte, *extra) in enumerate(src["lignes"]):
    cle = qui + texte
    h = hashlib.md5(cle.encode()).hexdigest()[:10]
    brut, net = f"{cache}/{h}.wav", f"{cache}/{h}n.wav"
    if not os.path.exists(brut) or not os.path.exists(brut + ".txt") or open(brut + ".txt").read() != cle:
        ton = "(friendly, casual conversation between colleagues)" if qui == "B" else "(tired, weary, casual conversation)"
        mieux = (-1, None)
        for graine in [7, 21, 42, 99][: src.get("prises", 4)]:  # on garde la prise la plus claire
            torch.manual_seed(graine)
            wav = model.generate(text=ton + texte, reference_wav_path=REFS[qui][0], cfg_value=2.0, inference_timesteps=10)
            note, lu = clarte(wav, texte)
            print(f"   prise {graine} : {note:.2f} « {lu} »", flush=True)
            if note > mieux[0]:
                mieux = (note, wav)
            if note > 0.9:
                break
        sf.write(brut, mieux[1], sr)
        open(brut + ".txt", "w").write(cle)
    vitesse = src.get("vitesse", 1.08)
    vitesse = vitesse[qui] if isinstance(vitesse, dict) else vitesse
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", brut, "-af", f"{coupe},atempo={vitesse}", net], check=True)
    d = sf.info(net).duration
    temps.append({"qui": qui, "texte": texte, "a": round(t * 60), "b": round((t + d) * 60)})
    ms = int(t * 1000)
    entrees += ["-i", net]
    filtres.append(f"[{i}:a]adelay={ms}|{ms}[v{i}]")
    print(f"{i + 1} {qui} {d:.2f} s  {texte}")
    t += d + src.get("pause", 0.22) + (extra[0] if extra else 0)

fin = t + src.get("fin", 2.0)
mix = "".join(f"[v{i}]" for i in range(len(temps)))
filtres.append(f"{mix}amix=inputs={len(temps)}:normalize=0,apad=whole_dur={fin},loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000")
subprocess.run(["ffmpeg", "-v", "error", "-y", *entrees, "-filter_complex", ";".join(filtres), "-ac", "2", "-t", str(fin), f"public/{base}.wav"], check=True)
json.dump({"duree": round(fin * 60), "lignes": temps}, open(f"src/{base}.json", "w"), ensure_ascii=False, indent=1)
print("durée", round(fin, 2), "s")
