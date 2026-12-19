# Voix off d'une variante avec VoxCPM2 (local, gratuit) : une phrase par plan, calée sur le début du plan.
# Usage : /home/user/voix/venv/bin/python voix.py N   → public/voix/<nom>.wav (variante N de src/variantes.json)
import json, os, subprocess, sys, tempfile
import soundfile as sf
import torch
from voxcpm import VoxCPM

FPS = 30
PLANS = [(0, 48), (48, 96), (96, 150), (150, 204), (204, 258), (258, 306), (306, 363), (363, 456), (456, 570)]
VOIX = "(A young French man, warm, confident and energetic voice, fast-paced social media ad tone)"
REF = "/home/user/voix/ref.wav"  # même voix pour toutes les pubs

ici = os.path.dirname(os.path.abspath(__file__))
# Argument : numéro de variante, ou fichier JSON {nom, voix, plans?} (+ chemin de sortie facultatif).
if sys.argv[1].endswith(".json"):
    v = json.load(open(sys.argv[1]))
else:
    v = json.load(open(os.path.join(ici, "src/variantes.json")))[int(sys.argv[1]) - 1]
PLANS = [tuple(p) for p in v.get("plans", PLANS)]
lignes = v["voix"]
assert len(lignes) == len(PLANS), "il faut une phrase par plan (9)"
model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False)
sr = model.tts_model.sample_rate
tmp = tempfile.mkdtemp()
cache = f"/home/user/voix/cache/{v['nom']}"
os.makedirs(cache, exist_ok=True)


def dire(texte, chemin):
    torch.manual_seed(7)
    if not os.path.exists(REF):
        phrase = "Salut ! Je te montre un petit accessoire pour ta voiture. Franchement, il change tout au quotidien."
        sf.write(REF, model.generate(text=VOIX + phrase, cfg_value=2.0, inference_timesteps=10), sr)
        torch.manual_seed(7)
    wav = model.generate(text="(fast, energetic)" + texte, reference_wav_path=REF, cfg_value=2.0, inference_timesteps=10)
    sf.write(chemin, wav, sr)


def duree(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))


entrees, filtres = [], []
for i, (texte, (a, b)) in enumerate(zip(lignes, PLANS)):
    brut, net = f"{cache}/{i}.wav", f"{tmp}/{i}n.wav"
    if not os.path.exists(brut) or open(brut + ".txt").read() != texte:  # ne refait que les phrases changées
        dire(texte, brut)
        open(brut + ".txt", "w").write(texte)
    coupe = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", brut, "-af", coupe, net], check=True)
    place = (b - a) / FPS - 0.12
    vitesse = min(1.3, max(1.0, duree(net) / place))
    debut = int((a / FPS + (0.05 if i == 0 else 0.08)) * 1000)
    entrees += ["-i", net]
    filtres.append(f"[{i}:a]atempo={vitesse:.3f},adelay={debut}|{debut}[v{i}]")
    print(f"plan {i + 1} : {duree(net):.2f} s pour {place:.2f} s → x{vitesse:.2f}")

os.makedirs(os.path.join(ici, "public/voix"), exist_ok=True)
sortie = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ici, f"public/voix/{v['nom']}.wav")
mix = "".join(f"[v{i}]" for i in range(len(PLANS)))
filtres.append(f"{mix}amix=inputs={len(PLANS)}:normalize=0,apad=whole_dur={PLANS[-1][1] / FPS},loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000")
subprocess.run(["ffmpeg", "-v", "error", "-y", *entrees, "-filter_complex", ";".join(filtres), "-ac", "2", sortie], check=True)
print(sortie)
